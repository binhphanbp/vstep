import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { freshState } from "../../src/lib/learning";
let values: Map<string, string>;
beforeEach(() => {
  vi.resetModules();
  values = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  vi.stubGlobal("window", new EventTarget());
});
afterEach(() => vi.unstubAllGlobals());

function saveFromAnotherTab(raw: string) {
  const key = "may-study-v1";
  values.set(key, raw);
  window.dispatchEvent(
    Object.assign(new Event("storage"), { key, newValue: raw }),
  );
}

it("backs up a newer tab update even before its storage event arrives", async () => {
  const store = await import("../../src/lib/study-store");
  const stop = store.subscribe(() => {});
  const newer = freshState();
  newer.updatedAt = "2030-01-01T00:00:00.000Z";
  newer.drafts["writing-email"] =
    "Work saved while the cloud request was pending";
  values.set("may-study-v1", JSON.stringify(newer));
  expect(store.currentBackupState().drafts["writing-email"]).toBe(
    newer.drafts["writing-email"],
  );
  stop();
});
it("notifies subscribers when a no-op updater picks up a newer tab save", async () => {
  const initial = freshState();
  initial.updatedAt = "2025-01-01T00:00:00.000Z";
  values.set("may-study-v1", JSON.stringify(initial));
  const store = await import("../../src/lib/study-store");
  const listener = vi.fn(store.getSnapshot);
  const stop = store.subscribe(listener);
  const newer = {
    ...initial,
    updatedAt: "2025-01-02T00:00:00.000Z",
    drafts: { a: "from the other tab" },
  };
  const raw = JSON.stringify(newer);
  values.set("may-study-v1", raw);

  store.updateStudy((state) => state);
  store.updateStudy((state) => state);

  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveReturnedWith(store.getSnapshot());
  expect(store.getSnapshot().state).toEqual(newer);
  expect(values.get("may-study-v1")).toBe(raw);
  stop();
});
it("does not re-validate the whole profile when nothing has changed", async () => {
  // The practice page writes once every ten seconds and reads far more often.
  // Re-parsing 500 KiB of history on a call that changes nothing is time the
  // learner pays for on a phone.
  const store = await import("../../src/lib/study-store");
  const stop = store.subscribe(() => {});
  store.updateStudy((state) => ({ ...state, drafts: { a: "1" } }));
  const parse = JSON.parse;
  JSON.parse = () => {
    throw Error("the unchanged text must not be parsed again");
  };
  try {
    store.updateStudy((state) => ({ ...state, drafts: { a: "2" } }));
  } finally {
    JSON.parse = parse;
  }
  expect(store.getSnapshot().storageError).toBe("");
  expect(store.getSnapshot().state.drafts.a).toBe("2");
  // A write from another tab is still picked up: the text differs from the one
  // this tab last saw.
  const newer = freshState();
  newer.updatedAt = "2030-01-01T00:00:00.000Z";
  newer.drafts.a = "from the other tab";
  values.set("may-study-v1", JSON.stringify(newer));
  store.updateStudy((state) => state);
  expect(store.getSnapshot().state.drafts.a).toBe("from the other tab");
  stop();
});
it("personalizes an untouched legacy profile without replacing a chosen name", async () => {
  const legacy = freshState();
  legacy.profile = { ...legacy.profile, name: "bạn", onboarded: false };
  values.set("may-study-v1", JSON.stringify(legacy));
  const store = await import("../../src/lib/study-store");
  const stop = store.subscribe(() => {});
  expect(store.getSnapshot().state.profile.name).toBe("Gùa");

  store.replaceStudy({
    ...legacy,
    profile: { ...legacy.profile, name: "Mai", onboarded: true },
  });
  expect(store.getSnapshot().state.profile.name).toBe("Mai");
  stop();
});
it("preserves data that becomes corrupt while the app is open", async () => {
  const store = await import("../../src/lib/study-store");
  const stop = store.subscribe(() => {});
  store.updateStudy((s) => ({ ...s, profile: { ...s.profile, name: "Mai" } }));
  values.set("may-study-v1", "corrupt-external-data");
  store.updateStudy((s) => ({
    ...s,
    profile: { ...s.profile, name: "New name" },
  }));
  expect(values.get("may-study-v1")).toBe("corrupt-external-data");
  expect(store.getSnapshot().storageError).toBeTruthy();
  expect(store.getSnapshot().storageCorrupt).toBe(true);
  expect(store.getSnapshot().state.profile.name).toBe("New name");
  stop();
});
it("recovers from unreadable storage when another tab saves valid data", async () => {
  values.set("may-study-v1", "corrupt-external-data");
  const store = await import("../../src/lib/study-store");
  const listener = vi.fn(store.getSnapshot);
  const stop = store.subscribe(listener);
  expect(store.getSnapshot().storageError).toBeTruthy();

  saveFromAnotherTab("{}");
  expect(store.getSnapshot().storageError).toBeTruthy();
  expect(listener).not.toHaveBeenCalled();

  const restored = freshState();
  restored.updatedAt = new Date(
    Date.parse(store.getSnapshot().state.updatedAt) - 1,
  ).toISOString();
  restored.drafts.a = "restored in the other tab";
  saveFromAnotherTab(JSON.stringify(restored));

  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener).toHaveReturnedWith({
    state: restored,
    ready: true,
    storageError: "",
    storageCorrupt: false,
    recoveryBackups: [],
  });
  store.updateStudy((state) => ({
    ...state,
    drafts: { ...state.drafts, b: "saved after recovery" },
  }));
  expect(JSON.parse(values.get("may-study-v1")!).drafts).toEqual({
    a: "restored in the other tab",
    b: "saved after recovery",
  });
  stop();
});
it("keeps an exportable copy of unsaved edits when another tab repairs storage", async () => {
  const initial = freshState();
  saveFromAnotherTab(JSON.stringify(initial));
  const store = await import("../../src/lib/study-store");
  const stop = store.subscribe(() => {});
  saveFromAnotherTab("corrupt");
  store.updateStudy((state) => ({
    ...state,
    drafts: { ...state.drafts, a: "only in this tab" },
  }));

  const restored = { ...initial, drafts: { b: "from the restored copy" } };
  const raw = JSON.stringify(restored);
  saveFromAnotherTab(raw);

  expect(store.getSnapshot()).toMatchObject({
    state: restored,
    storageCorrupt: false,
    storageError: "",
    recoveryBackups: [{ drafts: { a: "only in this tab" } }],
  });
  expect(values.get("may-study-v1")).toBe(raw);
  store.updateStudy((state) => ({
    ...state,
    drafts: { ...state.drafts, c: "saved in the repaired profile" },
  }));
  expect(JSON.parse(values.get("may-study-v1")!).drafts).toEqual({
    b: "from the restored copy",
    c: "saved in the repaired profile",
  });
  expect(store.getSnapshot().recoveryBackups).toHaveLength(1);
  stop();
});
it("restoring an older backup advances the current local revision", async () => {
  const initial = freshState();
  initial.updatedAt = "2030-01-01T00:00:00.000Z";
  values.set("may-study-v1", JSON.stringify(initial));
  const store = await import("../../src/lib/study-store");
  const stop = store.subscribe(() => {});
  const backup = freshState();
  backup.updatedAt = "2025-01-01T00:00:00.000Z";
  store.replaceStudy(backup);
  expect(store.getSnapshot().state.updatedAt > initial.updatedAt).toBe(true);
  stop();
});
it("does not lose in-memory data when storage is full and restore fails", async () => {
  const store = await import("../../src/lib/study-store");
  const stop = store.subscribe(() => {});
  vi.stubGlobal("localStorage", {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
  });
  store.updateStudy((s) => ({
    ...s,
    profile: { ...s.profile, name: "Keep me" },
  }));
  expect(store.getSnapshot().state.profile.name).toBe("Keep me");
  expect(store.getSnapshot().storageError).toBeTruthy();
  const newer = freshState();
  newer.updatedAt = new Date(
    Date.parse(store.getSnapshot().state.updatedAt) + 1,
  ).toISOString();
  saveFromAnotherTab(JSON.stringify(newer));
  expect(store.getSnapshot().state.profile.name).toBe("Keep me");
  expect(store.getSnapshot().storageError).toBeTruthy();
  expect(store.getSnapshot().storageCorrupt).toBe(false);
  expect(() => store.replaceStudy(freshState())).toThrow();
  expect(store.getSnapshot().state.profile.name).toBe("Keep me");
  // Once space returns, the next mutation succeeds and clears the quota warning.
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  store.updateStudy((s) => ({
    ...s,
    profile: { ...s.profile, name: "Saved again" },
  }));
  expect(store.getSnapshot().storageError).toBe("");
  expect(store.getSnapshot().state.profile.name).toBe("Saved again");
  stop();
});

it("reads sizes a person can read, and measures the real stored bytes", async () => {
  const store = await import("../../src/lib/study-store");
  expect(store.formatBytes(0)).toBe("0 B");
  expect(store.formatBytes(1023)).toBe("1023 B");
  expect(store.formatBytes(2048)).toBe("2 KB");
  expect(store.formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
  // Vietnamese text is multi-byte, so counting characters would under-report
  // what the browser is actually holding.
  values.set("may-study-v1", "ừ");
  expect(store.studyDataBytes()).toBe(3);
  // A browser that refuses to hand over storage reports nothing, not a guess.
  vi.stubGlobal("localStorage", {
    getItem: () => {
      throw new Error("blocked");
    },
  });
  expect(store.studyDataBytes()).toBe(0);
});
