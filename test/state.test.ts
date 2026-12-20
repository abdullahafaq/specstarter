import { describe, expect, it } from "vitest";
import { APP_TYPES, CUSTOM_STACK_ID, getAppType, PICK_FOR_ME_ID } from "../src/data";
import {
  addCustomEntity,
  addCustomNote,
  addCustomPage,
  applyAppType,
  cleanCustomList,
  cleanText,
  clearState,
  decodeState,
  defaultState,
  encodeState,
  LIMITS,
  loadState,
  removeCustomEntity,
  removeCustomNote,
  removeCustomPage,
  type SpecState,
  STORAGE_KEY,
  sanitizeState,
  saveState,
  setCustomStackPart,
} from "../src/state";

/** A tiny in-memory stand-in for localStorage. */
function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
  };
}

/** Storage that throws on every call, like Safari private mode or a full quota. */
const brokenStorage = {
  getItem: (): string | null => {
    throw new Error("denied");
  },
  setItem: (): void => {
    throw new Error("QuotaExceededError");
  },
  removeItem: (): void => {
    throw new Error("denied");
  },
};

/** URL-safe base64 without padding, the format share strings use. */
function bytesToBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

const textToBase64Url = (text: string): string => bytesToBase64Url(new TextEncoder().encode(text));

function base64UrlToText(encoded: string): string {
  const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/** Encodes any JSON value the same way `encodeState` does, to build hostile share strings. */
const encodeRaw = (value: unknown): string => textToBase64Url(JSON.stringify(value));

function filledState(): SpecState {
  return {
    ...applyAppType(defaultState(), "web-app"),
    idea: "Track habits with friends ✨ and keep streaks",
    audience: ["students", "friends-family"],
    customPages: [
      { name: "Streaks", does: "Shows my current and longest streak", access: "signed-in" },
      { name: "Year in review", does: "", access: "everyone" },
    ],
    suggestPages: true,
    suggestData: true,
    customStack: { frontend: "Svelte", backend: "", database: "SQLite", auth: "", hosting: "Fly.io" },
    customEntities: [{ name: "Reminder", fields: "time, message" }],
    customNotBuild: [{ name: "Dark mode", note: "Later, once the basics work" }],
    projectName: "Habitly",
  };
}

describe("defaultState", () => {
  it("starts empty, with single accounts and pick-for-me", () => {
    expect(defaultState()).toEqual({
      appType: null,
      idea: "",
      audience: [],
      accountMode: "single",
      pages: [],
      customPages: [],
      suggestPages: false,
      entities: [],
      customEntities: [],
      suggestData: false,
      stack: PICK_FOR_ME_ID,
      customStack: { frontend: "", backend: "", database: "", auth: "", hosting: "" },
      notBuild: [],
      customNotBuild: [],
      projectName: "",
    });
  });

  it("returns a fresh object every time", () => {
    const a = defaultState();
    a.pages.push("landing");
    expect(defaultState().pages).toEqual([]);
  });
});

describe("applyAppType", () => {
  it("pre-ticks every suggestion of each app type", () => {
    for (const appType of APP_TYPES) {
      const state = applyAppType(defaultState(), appType.id);
      expect(state.appType).toBe(appType.id);
      expect(state.accountMode).toBe(appType.accountMode);
      expect(state.pages).toEqual(appType.suggestedPages);
      expect(state.entities).toEqual(appType.suggestedEntities);
      expect(state.notBuild).toEqual(appType.suggestedNotBuild);
      expect(state.stack).toBe(appType.recommendedStack);
    }
  });

  it("copies the suggestion arrays instead of sharing them with the catalogue", () => {
    const state = applyAppType(defaultState(), "web-app");
    state.pages.push("pricing");
    expect(getAppType("web-app")?.suggestedPages).not.toContain("pricing");
  });

  it("keeps what the user typed", () => {
    const before: SpecState = {
      ...defaultState(),
      idea: "my idea",
      audience: ["students"],
      projectName: "Mine",
      customPages: [{ name: "A", does: "", access: "everyone" as const }],
      customEntities: [{ name: "B", fields: "" }],
      customNotBuild: [{ name: "C", note: "" }],
    };
    const after = applyAppType(before, "portfolio");
    expect(after.idea).toBe("my idea");
    expect(after.audience).toEqual(["students"]);
    expect(after.projectName).toBe("Mine");
    expect(after.customPages).toEqual(before.customPages);
    expect(after.customEntities).toEqual(before.customEntities);
    expect(after.customNotBuild).toEqual(before.customNotBuild);
  });

  it("replaces the previous app type's suggestions", () => {
    const state = applyAppType(applyAppType(defaultState(), "marketplace"), "portfolio");
    expect(state.pages).toEqual(getAppType("portfolio")?.suggestedPages);
  });

  it("does not change the state it is given", () => {
    const before = defaultState();
    applyAppType(before, "web-app");
    expect(before).toEqual(defaultState());
  });

  it("ignores an unknown app type", () => {
    const before = defaultState();
    expect(applyAppType(before, "nope")).toBe(before);
  });
});

describe("encodeState and decodeState", () => {
  it("round-trips a full state", () => {
    const state = filledState();
    expect(decodeState(encodeState(state))).toEqual(state);
  });

  it("round-trips the default state and every app type", () => {
    expect(decodeState(encodeState(defaultState()))).toEqual(defaultState());
    for (const appType of APP_TYPES) {
      const state = applyAppType(defaultState(), appType.id);
      expect(decodeState(encodeState(state))).toEqual(state);
    }
  });

  it("round-trips non-ASCII text", () => {
    const state = { ...defaultState(), idea: "Café für Schüler, 日本語, emoji 🎉", projectName: "Ünïcode" };
    expect(decodeState(encodeState(state))).toEqual(state);
  });

  it("is URL-safe and deterministic", () => {
    const encoded = encodeState(filledState());
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(encodeState(filledState())).toBe(encoded);
  });

  it("leaves empty fields out, so the default state stays short", () => {
    const json = base64UrlToText(encodeState(defaultState()));
    expect(JSON.parse(json)).toEqual({ v: 2, m: "single", s: PICK_FOR_ME_ID });
  });

  it("sanitizes before encoding", () => {
    const dirty = { ...defaultState(), pages: ["landing", "nope", "landing"], idea: "  hi  " };
    expect(decodeState(encodeState(dirty))).toEqual({ ...defaultState(), pages: ["landing"], idea: "hi" });
  });

  it("accepts a leading # and s=, as in a raw location.hash", () => {
    const state = filledState();
    const encoded = encodeState(state);
    expect(decodeState(`#${encoded}`)).toEqual(state);
    expect(decodeState(`#s=${encoded}`)).toEqual(state);
    expect(decodeState(`s=${encoded}`)).toEqual(state);
    expect(decodeState(`  ${encoded}\n`)).toEqual(state);
  });

  it("fills in defaults for missing fields", () => {
    expect(decodeState(encodeRaw({ v: 1 }))).toEqual(defaultState());
  });
});

describe("decodeState with bad input", () => {
  const valid = encodeState(filledState());

  const garbage: [string, unknown][] = [
    ["empty string", ""],
    ["just a hash", "#"],
    ["just s=", "#s="],
    ["whitespace", "   "],
    ["not base64", "hello world!"],
    ["base64 with padding chars", "abc="],
    ["impossible base64 length", "a"],
    ["truncated share string", valid.slice(0, valid.length - 7)],
    ["truncated to one char past a block", valid.slice(0, 4 * 10 + 1)],
    ["invalid UTF-8", bytesToBase64Url(new Uint8Array([0xff, 0xfe, 0xfd]))],
    ["not JSON", textToBase64Url("{not json")],
    ["JSON array", encodeRaw([1, 2, 3])],
    ["JSON string", encodeRaw("hello")],
    ["JSON number", encodeRaw(42)],
    ["JSON null", encodeRaw(null)],
    ["missing version", encodeRaw({ a: "web-app" })],
    ["wrong version", encodeRaw({ v: 3, a: "web-app" })],
    ["version as string", encodeRaw({ v: "1", a: "web-app" })],
    ["oversized input", "A".repeat(LIMITS.encoded + 1)],
    ["a number", 123],
    ["null", null],
    ["undefined", undefined],
    ["an object", { v: 1 }],
  ];

  for (const [name, input] of garbage) {
    it(`returns null for ${name}`, () => {
      expect(() => decodeState(input as string)).not.toThrow();
      expect(decodeState(input as string)).toBeNull();
    });
  }

  it("drops wrongly typed fields instead of failing", () => {
    const decoded = decodeState(
      encodeRaw({
        v: 1,
        a: 42,
        i: { text: "hi" },
        u: "students",
        m: ["roles"],
        p: [1, null, "landing", { id: "dashboard" }, "landing"],
        P: [5, "  Streaks ", ["x"], ""],
        e: "item",
        E: null,
        s: true,
        n: [false],
        N: "not a list",
        t: 123,
      }),
    );
    expect(decoded).toEqual({
      ...defaultState(),
      pages: ["landing"],
      customPages: [{ name: "Streaks", does: "", access: "signed-in" }],
    });
  });

  it("drops unknown ids from every catalogue field", () => {
    const decoded = decodeState(
      encodeRaw({
        v: 1,
        a: "spaceship",
        u: ["aliens", "students"],
        m: "everyone",
        p: ["warp-drive", "landing"],
        e: ["laser", "item"],
        s: "cobol-mainframe",
        n: ["time-travel", "payments"],
      }),
    );
    expect(decoded).toEqual({
      ...defaultState(),
      audience: ["students"],
      pages: ["landing"],
      entities: ["item"],
      notBuild: ["payments"],
    });
  });

  it("ignores prototype keys and unknown keys", () => {
    const json = `{"v":1,"__proto__":{"a":"web-app"},"constructor":"x","zzz":1,"t":"Ok"}`;
    const decoded = decodeState(textToBase64Url(json));
    expect(decoded).toEqual({ ...defaultState(), projectName: "Ok" });
    expect(({} as Record<string, unknown>).a).toBeUndefined();
  });

  it("accepts input right at the length limit", () => {
    const padded = encodeRaw({ v: 1, t: "x".repeat(LIMITS.encoded) }).slice(0, LIMITS.encoded);
    expect(padded.length).toBe(LIMITS.encoded);
    expect(() => decodeState(padded)).not.toThrow();
  });
});

describe("sanitizeState limits", () => {
  it("caps the idea and project name", () => {
    const state = sanitizeState({ idea: "x".repeat(LIMITS.idea + 50), projectName: "y".repeat(500) });
    expect(state.idea).toHaveLength(LIMITS.idea);
    expect(state.projectName).toHaveLength(LIMITS.projectName);
  });

  it("caps custom items in length and number", () => {
    const many = Array.from({ length: LIMITS.customItems + 10 }, (_, i) => `Item ${i}`);
    const state = sanitizeState({ customPages: many, customEntities: ["z".repeat(LIMITS.customItem + 20)] });
    expect(state.customPages).toHaveLength(LIMITS.customItems);
    expect(state.customPages[0]?.name).toBe("Item 0");
    expect(state.customEntities[0]?.name).toHaveLength(LIMITS.customItem);
  });

  it("removes duplicate ids and case-insensitive duplicate custom items", () => {
    const state = sanitizeState({
      pages: ["landing", "dashboard", "landing"],
      customNotBuild: ["Dark mode", "dark MODE", " Dark   mode "],
    });
    expect(state.pages).toEqual(["landing", "dashboard"]);
    expect(state.customNotBuild).toEqual([{ name: "Dark mode", note: "" }]);
  });

  it("keeps the order ids were given in", () => {
    expect(sanitizeState({ audience: ["team", "students"] }).audience).toEqual(["team", "students"]);
  });

  it("falls back to defaults for invalid single values", () => {
    const state = sanitizeState({ appType: "nope", accountMode: "nope", stack: "nope" });
    expect(state.appType).toBeNull();
    expect(state.accountMode).toBe("single");
    expect(state.stack).toBe(PICK_FOR_ME_ID);
  });

  it("returns a valid state for an empty object", () => {
    expect(sanitizeState({})).toEqual(defaultState());
  });

  it("keeps a valid state as it is", () => {
    expect(sanitizeState(filledState())).toEqual(filledState());
  });
});

describe("cleanText", () => {
  it("trims and collapses whitespace, newlines and control characters", () => {
    expect(cleanText("  a \n\n b\t\u0000c\u007f  ", 100)).toBe("a b c");
  });

  it("returns an empty string for anything that isn't a string", () => {
    for (const value of [null, undefined, 42, {}, [], true]) expect(cleanText(value, 10)).toBe("");
  });

  it("counts emoji as one character and never splits them", () => {
    expect(cleanText("🎉🎉🎉", 2)).toBe("🎉🎉");
  });

  it("does not end with a space after cutting", () => {
    expect(cleanText("abc def", 4)).toBe("abc");
  });
});

describe("cleanCustomList", () => {
  it("drops empty and non-string entries", () => {
    expect(cleanCustomList(["", "  ", 5, null, "Real"])).toEqual(["Real"]);
  });

  it("returns an empty list for anything that isn't a list", () => {
    expect(cleanCustomList("Streaks")).toEqual([]);
    expect(cleanCustomList(undefined)).toEqual([]);
  });
});

describe("loadState, saveState and clearState", () => {
  it("saves under the storage key and loads it back", () => {
    const storage = fakeStorage();
    const state = filledState();
    expect(saveState(state, storage)).toBe(true);
    expect(storage.data.get(STORAGE_KEY)).toBe(encodeState(state));
    expect(loadState(storage)).toEqual(state);
  });

  it("returns null when nothing is saved", () => {
    expect(loadState(fakeStorage())).toBeNull();
  });

  it("returns null when the saved value is corrupt", () => {
    expect(loadState(fakeStorage({ [STORAGE_KEY]: "garbage!!" }))).toBeNull();
    expect(loadState(fakeStorage({ [STORAGE_KEY]: "" }))).toBeNull();
  });

  it("clears only its own key", () => {
    const storage = fakeStorage({ other: "keep me" });
    saveState(filledState(), storage);
    clearState(storage);
    expect(storage.data.has(STORAGE_KEY)).toBe(false);
    expect(storage.data.get("other")).toBe("keep me");
    expect(loadState(storage)).toBeNull();
  });

  it("never throws when storage is missing or broken", () => {
    expect(loadState(null)).toBeNull();
    expect(saveState(filledState(), null)).toBe(false);
    expect(() => clearState(null)).not.toThrow();

    expect(loadState(brokenStorage)).toBeNull();
    expect(saveState(filledState(), brokenStorage)).toBe(false);
    expect(() => clearState(brokenStorage)).not.toThrow();
  });
});

describe("custom item details", () => {
  it("clamps does, fields, note and every custom stack part to the detail limit", () => {
    const long = "w".repeat(LIMITS.customDetail + 80);
    const state = sanitizeState({
      customPages: [{ name: "P", does: long, access: "admin" }],
      customEntities: [{ name: "E", fields: long }],
      customNotBuild: [{ name: "N", note: long }],
      customStack: { frontend: long, backend: long, database: long, auth: long, hosting: long },
    });
    expect(state.customPages[0]?.does).toHaveLength(LIMITS.customDetail);
    expect(state.customEntities[0]?.fields).toHaveLength(LIMITS.customDetail);
    expect(state.customNotBuild[0]?.note).toHaveLength(LIMITS.customDetail);
    for (const part of Object.values(state.customStack)) expect(part).toHaveLength(LIMITS.customDetail);
  });

  it("falls back to a safe access for an unknown value, and keeps valid ones", () => {
    const state = sanitizeState({
      customPages: [
        { name: "A", access: "root" },
        { name: "B", access: "admin" },
        { name: "C", access: "everyone" },
      ],
    });
    expect(state.customPages.map((page) => page.access)).toEqual(["signed-in", "admin", "everyone"]);
  });

  it("ignores wrongly typed detail values and non-object stacks", () => {
    const state = sanitizeState({
      customPages: [{ name: "A", does: 5 }],
      customEntities: [{ name: "E", fields: ["x"] }],
      customStack: "svelte",
      suggestPages: "yes",
      suggestData: 1,
    });
    expect(state.customPages[0]?.does).toBe("");
    expect(state.customEntities[0]?.fields).toBe("");
    expect(state.customStack).toEqual(defaultState().customStack);
    expect(state.suggestPages).toBe(false);
    expect(state.suggestData).toBe(true);
  });

  it("round-trips details, suggest flags and the custom stack through a share link", () => {
    const state = { ...filledState(), stack: CUSTOM_STACK_ID };
    expect(decodeState(encodeState(state))).toEqual(sanitizeState(state));
    const decoded = decodeState(encodeState(state));
    expect(decoded?.customStack.database).toBe("SQLite");
    expect(decoded?.suggestPages).toBe(true);
  });

  it("leaves out empty details, false flags and an empty custom stack from the link", () => {
    const json = JSON.parse(base64UrlToText(encodeState(defaultState())));
    expect(json).toEqual({ v: 2, m: "single", s: PICK_FOR_ME_ID });
  });
});

describe("migrating v1 saved state and share links", () => {
  const v1 = {
    v: 1,
    a: "web-app",
    m: "single",
    p: ["landing"],
    P: ["Streaks", "  Year   in review "],
    E: ["Reminder"],
    N: ["Dark mode"],
  };

  it("turns plain-string custom items into objects with empty details", () => {
    const decoded = decodeState(encodeRaw(v1));
    expect(decoded?.customPages).toEqual([
      { name: "Streaks", does: "", access: "signed-in" },
      { name: "Year in review", does: "", access: "signed-in" },
    ]);
    expect(decoded?.customEntities).toEqual([{ name: "Reminder", fields: "" }]);
    expect(decoded?.customNotBuild).toEqual([{ name: "Dark mode", note: "" }]);
    expect(decoded?.suggestPages).toBe(false);
    expect(decoded?.suggestData).toBe(false);
    expect(decoded?.customStack).toEqual(defaultState().customStack);
  });

  it("gives migrated pages 'everyone' access when the app has no accounts", () => {
    const decoded = decodeState(encodeRaw({ ...v1, m: "none" }));
    expect(decoded?.customPages.every((page) => page.access === "everyone")).toBe(true);
  });

  it("still rejects unknown format versions", () => {
    expect(decodeState(encodeRaw({ ...v1, v: 3 }))).toBeNull();
    expect(decodeState(encodeRaw({ ...v1, v: 0 }))).toBeNull();
  });

  it("loads old saved state from the same storage key", () => {
    const storage = fakeStorage({ [STORAGE_KEY]: encodeRaw(v1) });
    expect(loadState(storage)?.customPages[0]).toEqual({ name: "Streaks", does: "", access: "signed-in" });
  });
});

describe("editing helpers", () => {
  it("adds and removes custom pages without changing the original state", () => {
    const start = { ...defaultState(), accountMode: "none" };
    const added = addCustomPage(start, { name: "  Pricing ", does: "Shows plans" });
    expect(start.customPages).toEqual([]);
    expect(added.customPages).toEqual([{ name: "Pricing", does: "Shows plans", access: "everyone" }]);
    expect(removeCustomPage(added, 0).customPages).toEqual([]);
    expect(removeCustomPage(added, 5).customPages).toHaveLength(1);
  });

  it("ignores empty and duplicate names, and stops at the limit", () => {
    let state = addCustomPage(defaultState(), { name: "A" });
    expect(addCustomPage(state, { name: "   " })).toBe(state);
    expect(addCustomPage(state, { name: "a" })).toBe(state);
    for (let i = 0; i < LIMITS.customItems + 5; i++) state = addCustomPage(state, { name: `Page ${i}` });
    expect(state.customPages).toHaveLength(LIMITS.customItems);
  });

  it("adds and removes data and notes", () => {
    let state = addCustomEntity(defaultState(), { name: "Habit", fields: "title, done" });
    state = addCustomNote(state, { name: "Payments", note: "Later" });
    expect(state.customEntities).toEqual([{ name: "Habit", fields: "title, done" }]);
    expect(state.customNotBuild).toEqual([{ name: "Payments", note: "Later" }]);
    state = removeCustomNote(removeCustomEntity(state, 0), 0);
    expect(state.customEntities).toEqual([]);
    expect(state.customNotBuild).toEqual([]);
  });

  it("sets one custom stack part, cleaned and capped", () => {
    const state = setCustomStackPart(defaultState(), "database", `  Postgres\n${"x".repeat(500)}`);
    expect(state.customStack.database).toHaveLength(LIMITS.customDetail);
    expect(state.customStack.database.startsWith("Postgres x")).toBe(true);
    expect(state.customStack.frontend).toBe("");
  });
});
