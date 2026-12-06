/** The one seam between the grading code and a model. Tests pass a fake. */
export type Part =
  { text: string } | { audio: { mimeType: string; base64: string } };

export type Thinking = "LOW" | "MEDIUM" | "HIGH";

export type GenerateRequest = {
  /** For logs and tests only; never sent to the model. */
  label: string;
  model: string;
  system: string;
  parts: Part[];
  jsonSchema: object;
  thinking: Thinking;
  /** Cancels an in-flight model call when the caller or a sibling run stops. */
  signal?: AbortSignal;
};

/** Returns the reply already parsed from JSON; the caller validates the values. */
export type Generate = (request: GenerateRequest) => Promise<unknown>;

/**
 * Creates a local AbortController that aborts whenever `parent` aborts.
 * Call `dispose` in `finally` so no listener stays attached to `parent`.
 */
export function linkAbort(parent?: AbortSignal) {
  const controller = new AbortController();
  if (!parent) return { controller, dispose: () => {} };
  if (parent.aborted) {
    controller.abort(parent.reason);
    return { controller, dispose: () => {} };
  }
  const onAbort = () => controller.abort(parent.reason);
  parent.addEventListener("abort", onAbort, { once: true });
  return {
    controller,
    dispose: () => parent.removeEventListener("abort", onAbort),
  };
}

/**
 * Runs tasks in parallel and aborts `controller` the moment any branch fails,
 * then waits for every started task to settle before propagating the failure.
 */
export async function allOrAbort<T>(
  controller: AbortController,
  tasks: (() => Promise<T>)[],
): Promise<T[]> {
  const { signal } = controller;
  signal.throwIfAborted();
  const pending = tasks.map(async (task) => {
    try {
      signal.throwIfAborted();
      return await task();
    } catch (error) {
      controller.abort(error);
      throw error;
    }
  });
  try {
    return await Promise.all(pending);
  } catch (error) {
    await Promise.allSettled(pending);
    throw signal.reason ?? error;
  }
}

/** A hash that stands for "this exact grading request", for caching results. */
export async function gradeKey(parts: (string | number)[]) {
  const data = new TextEncoder().encode(JSON.stringify(parts));
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

/** How far a grading has got, for the screen to show while it works. */
export type GradeProgress = {
  stage: "transcribe" | "runs" | "extra";
  done: number;
  total: number;
};
export type OnProgress = (progress: GradeProgress) => void;
