import { createHash, timingSafeEqual } from "node:crypto";
import * as z from "zod/mini";
import type { Generate, OnProgress } from "./generate";
import { requirementsFor } from "./requirements";
import { AUDIO_LIMITS } from "./audio-limits";
import { MIN_PASSCODE_LENGTH } from "./config";
import { gradeSpeaking, type SpeakingGrade } from "./speaking";
import { gradeWriting, type WritingGrade } from "./writing";

/**
 * The server side of grading: who may ask, what may be sent, how often, and
 * what is said back. Kept apart from the route file so each rule can be tested
 * without a server. Nothing here writes the learner's text anywhere: errors
 * are reported by kind, never with the content.
 */

z.config({ jitless: true });

export const REQUEST_LIMITS = {
  /** One essay; Task 2 asks for 250 words, so this is several times that. */
  text: 8000,
  prompt: 4000,
  slotId: 120,
  samples: 3,
  sample: 3000,
  /** The whole request body, in bytes (JSON of the fields above, with room). */
  body: 48 * 1024,
} as const;

export const PASSCODE_HEADER = "x-grader-passcode";

const requestSchema = z.object({
  task: z.union([z.literal(1), z.literal(2)]),
  slotId: z.string().check(z.minLength(1), z.maxLength(REQUEST_LIMITS.slotId)),
  prompt: z.string().check(z.minLength(10), z.maxLength(REQUEST_LIMITS.prompt)),
  text: z.string().check(z.maxLength(REQUEST_LIMITS.text)),
  samples: z.optional(
    z
      .array(z.string().check(z.maxLength(REQUEST_LIMITS.sample)))
      .check(z.maxLength(REQUEST_LIMITS.samples)),
  ),
});

export type GradeEnv = { GEMINI_API_KEY?: string; GRADER_PASSCODE?: string };

/** The feature is on only when the key is set and the passcode is long enough. */
export function isConfigured(env: GradeEnv) {
  return Boolean(
    env.GEMINI_API_KEY &&
    env.GRADER_PASSCODE &&
    env.GRADER_PASSCODE.length >= MIN_PASSCODE_LENGTH,
  );
}

/** A passcode is set but too short: the feature is off, and the owner can be told why. */
export function passcodeTooShort(env: GradeEnv) {
  return Boolean(
    env.GEMINI_API_KEY &&
    env.GRADER_PASSCODE &&
    env.GRADER_PASSCODE.length < MIN_PASSCODE_LENGTH,
  );
}

/** Compares without leaking how much of the passcode was right. */
export function passcodeMatches(
  given: string | null | undefined,
  expected: string | undefined,
) {
  if (!expected || !given) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Per-instance limits: a few gradings an hour and two at a time. Serverless
 * instances do not share memory, so this is a brake against a loop or a stuck
 * button, not a security boundary; the passcode and the budget alert on the
 * Google side are those.
 */
export class GradeLimiter {
  private stamps: number[] = [];
  private active = 0;
  private misses: number[] = [];
  constructor(
    private readonly perHour = 20,
    private readonly concurrent = 2,
    private readonly now: () => number = Date.now,
  ) {}
  /** Wrong passcodes: ten in a quarter of an hour lock the door for the rest of it. */
  locked(): number {
    const now = this.now();
    this.misses = this.misses.filter((at) => now - at < 900_000);
    return this.misses.length >= 10
      ? Math.ceil((900_000 - (now - this.misses[0])) / 1000)
      : 0;
  }
  miss() {
    this.misses.push(this.now());
  }
  /** Returns a release function, or the seconds to wait. */
  take(): { release: () => void } | { retryAfter: number } {
    const now = this.now();
    this.stamps = this.stamps.filter((at) => now - at < 3_600_000);
    if (this.active >= this.concurrent) return { retryAfter: 15 };
    if (this.stamps.length >= this.perHour)
      return {
        retryAfter: Math.ceil((3_600_000 - (now - this.stamps[0])) / 1000),
      };
    this.stamps.push(now);
    this.active++;
    let released = false;
    return {
      release: () => {
        if (!released) {
          released = true;
          this.active--;
        }
      },
    };
  }
}

/** Shared per-instance limiter across Writing and Speaking routes. */
export const sharedGradeLimiter = new GradeLimiter();

export type GradeDeps = {
  env: GradeEnv;
  generate: () => Generate;
  limiter: GradeLimiter;
  log?: (event: string) => void;
};

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "no-store", ...headers },
  });

export type GradeFailure =
  | "not-configured"
  | "passcode"
  | "invalid"
  | "too-large"
  | "no-requirements"
  | "unsupported-audio"
  | "rate"
  | "model";

export type GradeReply =
  { grade: WritingGrade } | { error: GradeFailure; retryAfter?: number };
export type SpeakingReply =
  { grade: SpeakingGrade } | { error: GradeFailure; retryAfter?: number };

/** A client that asks for `application/x-ndjson` gets progress as it happens. */
function wantsStream(request: Request) {
  return (request.headers.get("accept") ?? "").includes("application/x-ndjson");
}

/** How often a quiet stream says it is still alive, so no hop in between closes it. */
export const HEARTBEAT_MS = 10_000;

type Slot = { release: () => void };

/**
 * Runs a grading and answers it. For a plain request the answer is one JSON
 * body when the work ends. For a streaming one it is a line of JSON at a time:
 * `progress` as stages finish, `ping` every few seconds, then one `grade` or
 * `error`. A grading takes minutes; a connection that carries nothing for that
 * long is the first thing a proxy or a browser drops, and a learner looking at
 * a button cannot tell a long wait from a dead page.
 */
async function readBodyBytes(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array | null> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

async function finish(
  request: Request,
  deps: GradeDeps,
  slot: Slot,
  work: (onProgress: OnProgress, signal: AbortSignal) => Promise<unknown>,
): Promise<Response> {
  const controller = new AbortController();
  const onRequestAbort = () => controller.abort(request.signal.reason);
  if (request.signal.aborted) controller.abort(request.signal.reason);
  else request.signal.addEventListener("abort", onRequestAbort, { once: true });

  /** What kind of failure, never what was being graded: the model's own status code, or the error's name. */
  const failed = (error: unknown) => {
    const status =
      error && typeof error === "object"
        ? (error as { status?: number }).status
        : undefined;
    const name = error instanceof Error && error.name ? error.name : "Error";
    deps.log?.(`model-error:${status ?? name}`);
    return status ? `Gemini trả về HTTP ${status}` : name;
  };
  if (!wantsStream(request)) {
    try {
      const grade = await work(() => {}, controller.signal);
      return json({ grade });
    } catch (error) {
      return json({ error: "model", detail: failed(error) }, 502);
    } finally {
      controller.abort();
      request.signal.removeEventListener("abort", onRequestAbort);
      slot.release();
    }
  }
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | undefined;
  return new Response(
    new ReadableStream({
      async start(streamController) {
        const send = (event: object) => {
          try {
            streamController.enqueue(
              encoder.encode(`${JSON.stringify(event)}\n`),
            );
          } catch {
            // The reader has gone away; cancel any remaining model work.
            clearInterval(timer);
            controller.abort();
          }
        };
        send({ type: "progress", stage: "started" });
        timer = setInterval(() => send({ type: "ping" }), HEARTBEAT_MS);
        try {
          const grade = await work(
            (progress) => send({ type: "progress", ...progress }),
            controller.signal,
          );
          send({ type: "grade", grade });
        } catch (error) {
          send({ type: "error", error: "model", detail: failed(error) });
        } finally {
          clearInterval(timer);
          controller.abort();
          request.signal.removeEventListener("abort", onRequestAbort);
          slot.release();
          try {
            streamController.close();
          } catch {
            // Already closed by a reader that left.
          }
        }
      },
      cancel() {
        clearInterval(timer);
        controller.abort();
      },
    }),
    {
      headers: {
        "content-type": "application/x-ndjson; charset=utf-8",
        "cache-control": "no-store",
        "x-accel-buffering": "no",
      },
    },
  );
}

/**
 * The checks every grading request passes first: switched on, not locked out,
 * and the right passcode. Returns the refusal to send, or null to go on.
 */
function guard(request: Request, deps: GradeDeps): Response | null {
  if (!isConfigured(deps.env)) return json({ error: "not-configured" }, 503);
  const wait = deps.limiter.locked();
  if (wait)
    return json({ error: "rate", retryAfter: wait }, 429, {
      "retry-after": String(wait),
    });
  const given = request.headers.get(PASSCODE_HEADER);
  if (!given) return json({ error: "passcode" }, 401);
  if (!passcodeMatches(given, deps.env.GRADER_PASSCODE)) {
    deps.limiter.miss();
    return json({ error: "passcode" }, 401);
  }
  return null;
}

function generateWithSignal(deps: GradeDeps, signal: AbortSignal): Generate {
  const base = deps.generate();
  return (req) => base({ ...req, signal: req.signal ?? signal });
}

export async function handleGradeWriting(
  request: Request,
  deps: GradeDeps,
): Promise<Response> {
  const refused = guard(request, deps);
  if (refused) return refused;

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > REQUEST_LIMITS.body) return json({ error: "too-large" }, 413);
  const bytes = await readBodyBytes(request, REQUEST_LIMITS.body);
  if (bytes === null) return json({ error: "too-large" }, 413);
  const raw = new TextDecoder().decode(bytes);
  let parsed: z.infer<typeof requestSchema>;
  try {
    parsed = z.parse(requestSchema, JSON.parse(raw));
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const requirements = requirementsFor(parsed.slotId, parsed.prompt);
  if (!requirements) return json({ error: "no-requirements" }, 422);

  const slot = deps.limiter.take();
  if ("retryAfter" in slot)
    return json({ error: "rate", retryAfter: slot.retryAfter }, 429, {
      "retry-after": String(slot.retryAfter),
    });
  return finish(request, deps, slot, (onProgress, signal) =>
    gradeWriting(
      {
        task: parsed.task,
        prompt: parsed.prompt,
        requirements,
        text: parsed.text,
        samples: parsed.samples,
      },
      { generate: generateWithSignal(deps, signal), onProgress },
    ).then((grade) => {
      deps.log?.(`graded:${grade.status}`);
      return grade;
    }),
  );
}

export function handleStatus(env: GradeEnv) {
  return json({
    available: isConfigured(env),
    ...(passcodeTooShort(env) ? { weakPasscode: true } : {}),
  });
}

/* ---------------- Speaking ---------------- */

/** Container types Gemini reads. The `;codecs=` part is dropped before the check. */
export const AUDIO_TYPES = [
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
] as const;

const speakingMeta = z.object({
  parts: z
    .array(
      z.object({
        id: z.string().check(z.minLength(1), z.maxLength(AUDIO_LIMITS.id)),
        title: z.string().check(z.maxLength(AUDIO_LIMITS.title)),
        prompt: z.string().check(z.maxLength(AUDIO_LIMITS.prompt)),
        durationSeconds: z
          .number()
          .check(z.minimum(1), z.maximum(AUDIO_LIMITS.seconds)),
      }),
    )
    .check(z.minLength(1), z.maxLength(AUDIO_LIMITS.parts)),
});

/**
 * Grades a Speaking performance from recordings sent as a multipart form: a
 * `meta` field (JSON: the parts, their questions and lengths) and one file per
 * part, `audio0`, `audio1`… Sent as binary, not base64, so more fits the limit.
 */
export async function handleGradeSpeaking(
  request: Request,
  deps: GradeDeps,
): Promise<Response> {
  const refused = guard(request, deps);
  if (refused) return refused;

  const declared = Number(request.headers.get("content-length") ?? 0);
  const maxEnvelope = AUDIO_LIMITS.bytes + 64 * 1024;
  if (declared > AUDIO_LIMITS.bytes + 16 * 1024)
    return json({ error: "too-large" }, 413);
  const bodyBytes = await readBodyBytes(request, maxEnvelope);
  if (bodyBytes === null) return json({ error: "too-large" }, 413);
  let form: FormData;
  try {
    const bounded = new Request(request.url, {
      method: request.method,
      headers: request.headers,
      body: Buffer.from(bodyBytes),
    });
    form = await bounded.formData();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  let meta: z.infer<typeof speakingMeta>;
  try {
    const field = form.get("meta");
    if (typeof field !== "string") throw new Error("no meta");
    meta = z.parse(speakingMeta, JSON.parse(field));
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const files: File[] = [];
  let total = 0;
  for (let i = 0; i < meta.parts.length; i++) {
    const file = form.get(`audio${i}`);
    if (!(file instanceof File)) return json({ error: "invalid" }, 400);
    total += file.size;
    files.push(file);
  }
  if (total > AUDIO_LIMITS.bytes) return json({ error: "too-large" }, 413);
  for (const file of files) {
    const type = file.type.split(";")[0].trim().toLowerCase();
    if (!(AUDIO_TYPES as readonly string[]).includes(type))
      return json({ error: "unsupported-audio" }, 415);
    if (file.size < AUDIO_LIMITS.minBytes)
      return json({ error: "invalid" }, 400);
  }

  const slot = deps.limiter.take();
  if ("retryAfter" in slot)
    return json({ error: "rate", retryAfter: slot.retryAfter }, 429, {
      "retry-after": String(slot.retryAfter),
    });
  return finish(request, deps, slot, async (onProgress, signal) => {
    const inputs = await Promise.all(
      meta.parts.map(async (part, i) => ({
        id: part.id,
        title: part.title,
        prompt: part.prompt,
        durationSeconds: part.durationSeconds,
        audio: {
          mimeType: files[i].type.split(";")[0].trim().toLowerCase(),
          base64: Buffer.from(await files[i].arrayBuffer()).toString("base64"),
        },
      })),
    );
    const grade = await gradeSpeaking(inputs, {
      generate: generateWithSignal(deps, signal),
      onProgress,
    });
    deps.log?.(`graded-speaking:${grade.status}`);
    return grade;
  });
}

export { AUDIO_LIMITS };
