import { afterEach, describe, expect, it, vi } from "vitest";
import { geminiGenerate } from "../../src/lib/grading/gemini";
import type { GenerateRequest } from "../../src/lib/grading/generate";

const sampleRequest = (signal?: AbortSignal): GenerateRequest => ({
  label: "test-call",
  model: "gemini-3.8-flash",
  system: "Return JSON.",
  parts: [{ text: "hello" }],
  jsonSchema: { type: "object" },
  thinking: "LOW",
  signal,
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("geminiGenerate abort handling", () => {
  it("rejects immediately without calling fetch when the signal is already aborted", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const controller = new AbortController();
    controller.abort();

    const generate = geminiGenerate("test-key");
    await expect(generate(sampleRequest(controller.signal))).rejects.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("forwards the abort signal to fetch and cancels an in-flight request", async () => {
    let fetchSignal: AbortSignal | undefined;
    let started: () => void = () => {};
    const fetchStarted = new Promise<void>((resolve) => {
      started = resolve;
    });
    const fetchSpy = vi.fn((_url: unknown, init?: RequestInit) => {
      fetchSignal = init?.signal ?? undefined;
      started();
      return new Promise<Response>((_resolve, reject) => {
        fetchSignal?.addEventListener(
          "abort",
          () => reject(new DOMException("Aborted", "AbortError")),
          { once: true },
        );
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const controller = new AbortController();
    const generate = geminiGenerate("test-key");
    const pending = generate(sampleRequest(controller.signal));
    await fetchStarted;

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSignal).toBeDefined();
    expect(fetchSignal?.aborted).toBe(false);

    controller.abort();
    expect(fetchSignal?.aborted).toBe(true);
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  });

  it("cancels retry backoff immediately and makes no second fetch when aborted", async () => {
    vi.useFakeTimers();
    const fetchSpy = vi.fn(async () => {
      return new Response(
        JSON.stringify({ error: { code: 503, message: "unavailable" } }),
        { status: 503, headers: { "content-type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchSpy);

    const controller = new AbortController();
    const generate = geminiGenerate("test-key");
    const pending = generate(sampleRequest(controller.signal));
    // Attach a rejection handler before aborting so Vitest does not flag an unhandled rejection.
    const outcome = pending.then(
      () => ({ ok: true as const }),
      (error) => ({ ok: false as const, error }),
    );

    await vi.waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(1);
    });

    controller.abort();
    const result = await outcome;
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect((result.error as { name?: string }).name).toBe("AbortError");
    }
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
