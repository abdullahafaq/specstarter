/**
 * The wizard's state, plus everything needed to save it (localStorage) and share it (URL hash).
 *
 * Share links are untrusted input, so `decodeState` validates everything: unknown ids are dropped, text
 * is trimmed and length-capped, and bad input returns `null` instead of throwing.
 */
import {
  ACCOUNT_MODES,
  APP_TYPES,
  AUDIENCES,
  ENTITIES,
  getAppType,
  NOT_BUILD,
  PAGES,
  PICK_FOR_ME_ID,
  STACKS,
} from "./data";

export interface SpecState {
  /** Step 1: an id from APP_TYPES, or null before one is picked. */
  appType: string | null;
  /** Step 1: an optional one-sentence description of the idea. */
  idea: string;
  /** Step 2: ids from AUDIENCES. */
  audience: string[];
  /** Step 2: an id from ACCOUNT_MODES. */
  accountMode: string;
  /** Step 3: ids from PAGES, plus free-text pages the user added. */
  pages: string[];
  customPages: string[];
  /** Step 4: ids from ENTITIES, plus free-text entities the user added. */
  entities: string[];
  customEntities: string[];
  /** Step 5: an id from STACKS. */
  stack: string;
  /** Step 6: ids from NOT_BUILD, plus free-text items the user added. */
  notBuild: string[];
  customNotBuild: string[];
  /** Optional name, editable at the end. */
  projectName: string;
}

/** localStorage key. Bump the version if the saved format ever changes incompatibly. */
export const STORAGE_KEY = "specstarter:v1";

/** Limits applied to anything typed by the user (and to anything read from a share link). */
export const LIMITS = {
  idea: 500,
  projectName: 80,
  customItem: 100,
  customItems: 20,
  /** Longest encoded string `decodeState` will even look at. */
  encoded: 16_000,
} as const;

const FORMAT_VERSION = 1;

export function defaultState(): SpecState {
  return {
    appType: null,
    idea: "",
    audience: [],
    accountMode: "single",
    pages: [],
    customPages: [],
    entities: [],
    customEntities: [],
    stack: PICK_FOR_ME_ID,
    notBuild: [],
    customNotBuild: [],
    projectName: "",
  };
}

/**
 * Picks an app type and pre-ticks its suggestions (pages, data, stack, account model and "not building").
 * Keeps what the user typed: the idea, audience, project name and any custom items.
 */
export function applyAppType(state: SpecState, appTypeId: string): SpecState {
  const appType = getAppType(appTypeId);
  if (!appType) return state;
  return {
    ...state,
    appType: appType.id,
    accountMode: appType.accountMode,
    pages: [...appType.suggestedPages],
    entities: [...appType.suggestedEntities],
    stack: appType.recommendedStack,
    notBuild: [...appType.suggestedNotBuild],
  };
}

// ---------------------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------------------

const ids = (list: readonly { id: string }[]): ReadonlySet<string> => new Set(list.map((item) => item.id));

const KNOWN = {
  appType: ids(APP_TYPES),
  audience: ids(AUDIENCES),
  accountMode: ids(ACCOUNT_MODES),
  pages: ids(PAGES),
  entities: ids(ENTITIES),
  stack: ids(STACKS),
  notBuild: ids(NOT_BUILD),
};

/** Collapses whitespace (including newlines and control characters), trims and caps the length. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  // biome-ignore lint/suspicious/noControlCharactersInRegex: stripping control characters is the point.
  const collapsed = value.replace(/[\s\u0000-\u001f\u007f]+/g, " ").trim();
  return Array.from(collapsed).slice(0, max).join("").trim();
}

/** Keeps known ids only, without duplicates, in the order given. */
function knownIds(value: unknown, known: ReadonlySet<string>): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && known.has(item) && !out.includes(item)) out.push(item);
  }
  return out;
}

/** Cleans free-text items: trimmed, non-empty, capped, and without case-insensitive duplicates. */
export function cleanCustomList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const text = cleanText(item, LIMITS.customItem);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= LIMITS.customItems) break;
  }
  return out;
}

/**
 * Turns anything into a valid SpecState: unknown ids are dropped, missing fields get defaults, text is
 * cleaned. Never throws.
 */
export function sanitizeState(input: Partial<Record<keyof SpecState, unknown>>): SpecState {
  const base = defaultState();
  const appType =
    typeof input.appType === "string" && KNOWN.appType.has(input.appType) ? input.appType : null;
  const accountMode =
    typeof input.accountMode === "string" && KNOWN.accountMode.has(input.accountMode)
      ? input.accountMode
      : base.accountMode;
  const stack = typeof input.stack === "string" && KNOWN.stack.has(input.stack) ? input.stack : base.stack;
  return {
    appType,
    idea: cleanText(input.idea, LIMITS.idea),
    audience: knownIds(input.audience, KNOWN.audience),
    accountMode,
    pages: knownIds(input.pages, KNOWN.pages),
    customPages: cleanCustomList(input.customPages),
    entities: knownIds(input.entities, KNOWN.entities),
    customEntities: cleanCustomList(input.customEntities),
    stack,
    notBuild: knownIds(input.notBuild, KNOWN.notBuild),
    customNotBuild: cleanCustomList(input.customNotBuild),
    projectName: cleanText(input.projectName, LIMITS.projectName),
  };
}

// ---------------------------------------------------------------------------------------------------
// Encoding (share links)
// ---------------------------------------------------------------------------------------------------

/** Short keys keep share links short. Never reuse a key for something else. */
const KEYS = {
  appType: "a",
  idea: "i",
  audience: "u",
  accountMode: "m",
  pages: "p",
  customPages: "P",
  entities: "e",
  customEntities: "E",
  stack: "s",
  notBuild: "n",
  customNotBuild: "N",
  projectName: "t",
} as const satisfies Record<keyof SpecState, string>;

const FIELD_ORDER = Object.keys(KEYS) as (keyof SpecState)[];

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded) || encoded.length % 4 === 1) return null;
  try {
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Encodes state as URL-safe base64 (no padding) of compact JSON. Empty fields are left out, and the
 * output is deterministic: the same state always gives the same string.
 */
export function encodeState(state: SpecState): string {
  const clean = sanitizeState(state);
  const compact: Record<string, unknown> = { v: FORMAT_VERSION };
  for (const field of FIELD_ORDER) {
    const value = clean[field];
    const isEmpty = value === null || value === "" || (Array.isArray(value) && value.length === 0);
    if (!isEmpty) compact[KEYS[field]] = value;
  }
  return toBase64Url(JSON.stringify(compact));
}

/**
 * Decodes a string made by `encodeState`. Accepts it bare, or with a leading `#` and/or `s=` (so a raw
 * `location.hash` works). Returns null for anything that isn't a valid share string. Never throws.
 */
export function decodeState(input: string): SpecState | null {
  if (typeof input !== "string") return null;
  const encoded = input.trim().replace(/^#/, "").replace(/^s=/, "");
  if (!encoded || encoded.length > LIMITS.encoded) return null;

  const json = fromBase64Url(encoded);
  if (json === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;

  const compact = parsed as Record<string, unknown>;
  if (compact.v !== FORMAT_VERSION) return null;

  const expanded: Partial<Record<keyof SpecState, unknown>> = {};
  for (const field of FIELD_ORDER) {
    const key = KEYS[field];
    if (Object.hasOwn(compact, key)) expanded[field] = compact[key];
  }
  return sanitizeState(expanded);
}

// ---------------------------------------------------------------------------------------------------
// Persistence (localStorage)
// ---------------------------------------------------------------------------------------------------

type ReadableStorage = Pick<Storage, "getItem">;
type WritableStorage = Pick<Storage, "setItem" | "removeItem">;

/** localStorage, or null when it isn't available (private modes and sandboxed frames can throw). */
function defaultStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Loads the saved state, or null if there's nothing valid saved. Never throws. */
export function loadState(storage: ReadableStorage | null = defaultStorage()): SpecState | null {
  if (!storage) return null;
  try {
    const saved = storage.getItem(STORAGE_KEY);
    return saved ? decodeState(saved) : null;
  } catch {
    return null;
  }
}

/** Saves the state. Returns false if storage isn't available or is full. Never throws. */
export function saveState(state: SpecState, storage: WritableStorage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, encodeState(state));
    return true;
  } catch {
    return false;
  }
}

/** Removes the saved state ("Start over"). Never throws. */
export function clearState(storage: WritableStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing useful to do: the app keeps working without storage.
  }
}
