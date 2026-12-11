import * as z from "zod/mini";
import { GRADER_MODEL } from "./config";
import type { Generate } from "./generate";
import {
  AUDIO_TYPES,
  PASSCODE_HEADER,
  isConfigured,
  passcodeMatches,
  type GradeDeps,
} from "./server";

z.config({ jitless: true });

export const IPA_COACH_LIMITS = {
  /** Max 2 MB per short pronunciation clip (typical 1–12s clip is 15–150 KB). */
  maxBytes: 2 * 1024 * 1024,
  minBytes: 400,
  maxTargetChars: 240,
  maxIpaChars: 200,
  maxSymbolChars: 24,
} as const;

export const ipaAiIssueSchema = z.object({
  sound: z.string().check(z.minLength(1), z.maxLength(32)),
  detail: z.string().check(z.minLength(1), z.maxLength(240)),
  fix: z.string().check(z.minLength(1), z.maxLength(260)),
});

export const ipaAiReviewSchema = z.object({
  status: z.union([z.literal("reviewed"), z.literal("silent")]),
  verdict: z.union([
    z.literal("chuan"),
    z.literal("gan-chuan"),
    z.literal("can-chinh"),
  ]),
  clarityScore: z.number().check(z.minimum(1), z.maximum(10)),
  heardAs: z.string().check(z.maxLength(260)),
  praise: z.string().check(z.minLength(1), z.maxLength(320)),
  issues: z.array(ipaAiIssueSchema).check(z.maxLength(3)),
  nextStep: z.string().check(z.minLength(1), z.maxLength(280)),
});

export type IpaAiCoachReview = z.infer<typeof ipaAiReviewSchema>;

const ipaCoachMetaSchema = z.object({
  mode: z.union([z.literal("word"), z.literal("sentence")]),
  target: z
    .string()
    .check(z.minLength(1), z.maxLength(IPA_COACH_LIMITS.maxTargetChars)),
  ipa: z.optional(z.string().check(z.maxLength(IPA_COACH_LIMITS.maxIpaChars))),
  soundSymbol: z.optional(
    z.string().check(z.maxLength(IPA_COACH_LIMITS.maxSymbolChars)),
  ),
});

const IPA_COACH_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "status",
    "verdict",
    "clarityScore",
    "heardAs",
    "praise",
    "issues",
    "nextStep",
  ],
  properties: {
    status: { type: "string", enum: ["reviewed", "silent"] },
    verdict: { type: "string", enum: ["chuan", "gan-chuan", "can-chinh"] },
    clarityScore: { type: "integer", minimum: 1, maximum: 10 },
    heardAs: { type: "string" },
    praise: { type: "string" },
    issues: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["sound", "detail", "fix"],
        properties: {
          sound: { type: "string" },
          detail: { type: "string" },
          fix: { type: "string" },
        },
      },
    },
    nextStep: { type: "string" },
  },
};

const IPA_COACH_SYSTEM = [
  "Bạn là Mây — giáo viên luyện phát âm tiếng Anh cực kỳ ấm áp, kiên nhẫn và thực tế dành cho người Việt (gọi học viên là Gùa) đang ôn thi VSTEP B1–B2.",
  "Bạn sẽ nghe trực tiếp file âm thanh người học vừa đọc từ hoặc câu mục tiêu.",
  "Quy tắc cốt lõi:",
  "1. Trung thực tuyệt đối với âm thanh thật: nếu file im lặng, chỉ có tạp âm hoặc không nghe thấy tiếng nói tiếng Anh rõ ràng, đặt status='silent', verdict='can-chinh', clarityScore=1, issues=[] và nhắc nhẹ kiểm tra micro.",
  "2. Chấm theo độ dễ hiểu chuẩn VSTEP (chấp nhận cả giọng Anh-Anh lẫn Anh-Mỹ nếu rõ ràng, không soi mói chất giọng vùng miền). Tập trung vào các điểm làm giám khảo dễ hiểu hoặc dễ mất điểm: phụ âm cuối (-s/-es/-ed/t/d/k/p/θ/v/z), độ dài nguyên âm (/iː/ vs /ɪ/, /uː/ vs /ʊ/, /ɜː/ vs /ɔː/, /æ/ vs /e/), âm gió (/θ, ð, ʃ, tʃ, dʒ, ʒ/), và trọng âm từ dài.",
  "3. Luôn mở đầu bằng lời khen thật lòng, cụ thể điều người học đã làm được trong audio (praise), không dùng từ ngữ nặng nề hay làm nản lòng.",
  "4. Chỉ ra tối đa 2 lỗi quan trọng nhất thực sự nghe thấy trong audio (issues), dùng ngôn ngữ khẩu hình đời thường dễ làm theo (đầu lưỡi, chu môi, hạ cằm, sờ cổ họng rung/không rung) — KHÔNG dùng thuật ngữ giải phẫu khó hiểu như ngạc cứng/ngạc mềm/gờ lợi.",
  "5. Đưa ra 1 bước luyện lại cụ thể làm được ngay trong 10 giây (nextStep). Nếu người học đọc rõ chuẩn, để issues=[] và verdict='chuan'.",
  "Trả về đúng JSON theo schema, mọi giải thích viết bằng tiếng Việt tự nhiên.",
].join("\n");

function json(body: unknown, status = 200, extra?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra,
    },
  });
}

async function readBoundedBytes(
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

export async function reviewIpaAudio(
  input: {
    mode: "word" | "sentence";
    target: string;
    ipa?: string;
    soundSymbol?: string;
    audio: { mimeType: string; base64: string };
  },
  generate: Generate,
  signal?: AbortSignal,
): Promise<IpaAiCoachReview> {
  const safeTarget = input.target.replaceAll("===", "---");
  const safeIpa = (input.ipa ?? "").replaceAll("===", "---");
  const safeSym = (input.soundSymbol ?? "").replaceAll("===", "---");

  const promptText = [
    `Chế độ luyện: ${input.mode === "word" ? "Đọc 1 từ mẫu" : "Đọc 1 câu Speaking VSTEP ngắn"}`,
    `Mục tiêu cần đọc: "${safeTarget}"`,
    safeIpa ? `Phiên âm chuẩn (Anh-Anh): ${safeIpa}` : "",
    safeSym ? `Âm IPA trọng tâm đang luyện: /${safeSym}/` : "",
    "Hãy nghe kỹ đoạn ghi âm đính kèm và trả về phiếu nhận xét ngắn gọn, ấm áp, cụ thể theo đúng JSON schema.",
  ]
    .filter(Boolean)
    .join("\n");

  const raw = await generate({
    label: "ipa-coach",
    model: GRADER_MODEL,
    thinking: "LOW",
    system: IPA_COACH_SYSTEM,
    jsonSchema: IPA_COACH_JSON_SCHEMA,
    signal,
    parts: [{ text: promptText }, { audio: input.audio }],
  });

  const parsed = z.parse(ipaAiReviewSchema, raw);
  return {
    ...parsed,
    clarityScore: Math.max(1, Math.min(10, Math.round(parsed.clarityScore))),
  };
}

/**
 * Passcode-gated, rate-limited server handler for real-audio IPA pronunciation
 * feedback on `/ipa`. Never logs learner audio or text.
 */
export async function handleIpaCoach(
  request: Request,
  deps: GradeDeps,
): Promise<Response> {
  if (!isConfigured(deps.env)) return json({ error: "not-configured" }, 503);
  const wait = deps.limiter.locked();
  if (wait) {
    return json({ error: "rate", retryAfter: wait }, 429, {
      "retry-after": String(wait),
    });
  }
  const given = request.headers.get(PASSCODE_HEADER);
  if (!given) return json({ error: "passcode" }, 401);
  if (!passcodeMatches(given, deps.env.GRADER_PASSCODE)) {
    deps.limiter.miss();
    return json({ error: "passcode" }, 401);
  }

  const maxEnvelope = IPA_COACH_LIMITS.maxBytes + 32 * 1024;
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxEnvelope) return json({ error: "too-large" }, 413);
  const bodyBytes = await readBoundedBytes(request, maxEnvelope);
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

  let meta: z.infer<typeof ipaCoachMetaSchema>;
  try {
    const rawMeta = form.get("meta");
    if (typeof rawMeta !== "string") throw new Error("missing meta");
    meta = z.parse(ipaCoachMetaSchema, JSON.parse(rawMeta));
  } catch {
    return json({ error: "invalid" }, 400);
  }

  const file = form.get("audio");
  if (!(file instanceof File)) return json({ error: "invalid" }, 400);
  if (file.size > IPA_COACH_LIMITS.maxBytes)
    return json({ error: "too-large" }, 413);
  if (file.size < IPA_COACH_LIMITS.minBytes)
    return json({ error: "invalid" }, 400);

  const mimeType = file.type.split(";")[0].trim().toLowerCase();
  if (!(AUDIO_TYPES as readonly string[]).includes(mimeType)) {
    return json({ error: "unsupported-audio" }, 415);
  }

  const slot = deps.limiter.take();
  if ("retryAfter" in slot) {
    return json({ error: "rate", retryAfter: slot.retryAfter }, 429, {
      "retry-after": String(slot.retryAfter),
    });
  }

  const controller = new AbortController();
  const onRequestAbort = () => controller.abort(request.signal.reason);
  if (request.signal.aborted) controller.abort(request.signal.reason);
  else request.signal.addEventListener("abort", onRequestAbort, { once: true });

  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const generate = deps.generate();
    const review = await reviewIpaAudio(
      {
        mode: meta.mode,
        target: meta.target,
        ipa: meta.ipa,
        soundSymbol: meta.soundSymbol,
        audio: { mimeType, base64 },
      },
      (req) => generate({ ...req, signal: controller.signal }),
      controller.signal,
    );
    deps.log?.(`ipa-coach:${review.status}:${review.verdict}`);
    return json({ review });
  } catch (error) {
    const status =
      error && typeof error === "object"
        ? (error as { status?: number }).status
        : undefined;
    const name = error instanceof Error && error.name ? error.name : "Error";
    deps.log?.(`ipa-coach-error:${status ?? name}`);
    return json(
      {
        error: "model",
        detail: status ? `Gemini trả về HTTP ${status}` : name,
      },
      502,
    );
  } finally {
    controller.abort();
    request.signal.removeEventListener("abort", onRequestAbort);
    slot.release();
  }
}
