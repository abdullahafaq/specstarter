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
  CUSTOM_STACK_ID,
  ENTITIES,
  getAppType,
  NOT_BUILD,
  PAGES,
  PICK_FOR_ME_ID,
  STACKS,
} from "./data";

export { CUSTOM_STACK_ID };

/** Who can open a page the user added themselves. */
export type CustomAccess = "everyone" | "signed-in" | "admin";
export const CUSTOM_ACCESS: readonly CustomAccess[] = ["everyone", "signed-in", "admin"];

/** A page the user added: a name, what it does and who can see it. */
export interface CustomPage {
  name: string;
  does: string;
  access: CustomAccess;
}

/** A data type the user added. `fields` is free text, for example "title, due date, done". */
export interface CustomEntity {
  name: string;
  fields: string;
}

/** A "Not now" item the user added, with an optional note on why. */
export interface CustomNote {
  name: string;
  note: string;
}

/** The user's own tool for each part of the stack. Used when `stack` is `CUSTOM_STACK_ID`. */
export interface CustomStack {
  frontend: string;
  backend: string;
  database: string;
  auth: string;
  hosting: string;
}

export type CustomStackPart = keyof CustomStack;
export const CUSTOM_STACK_PARTS: readonly CustomStackPart[] = [
  "frontend",
  "backend",
  "database",
  "auth",
  "hosting",
];

export interface SpecState {
  /** Step 1: an id from APP_TYPES, or null before one is picked. */
  appType: string | null;
  /** Step 1: an optional one-sentence description of the idea. */
  idea: string;
  /** Optional name, editable at the end. */
  projectName: string;
  /** Step 2: ids from AUDIENCES. */
  audience: string[];
  /** Step 2: an id from ACCOUNT_MODES. */
  accountMode: string;
  /** Step 3: ids from PAGES, pages the user added, and whether the AI should suggest missing ones. */
  pages: string[];
  customPages: CustomPage[];
  suggestPages: boolean;
  /** Step 4: ids from ENTITIES, data the user added, and whether the AI should suggest missing ones. */
  entities: string[];
  customEntities: CustomEntity[];
  suggestData: boolean;
  /** Step 5: an id from STACKS. When it is `CUSTOM_STACK_ID`, `customStack` holds the user's tools. */
  stack: string;
  customStack: CustomStack;
  /** Step 6: ids from NOT_BUILD, plus items the user added (with an optional note). */
  notBuild: string[];
  customNotBuild: CustomNote[];
}

/** localStorage key. Kept across format versions: `decodeState` still reads the old (v1) saved strings. */
export const STORAGE_KEY = "specstarter:v1";

/** Limits applied to anything typed by the user (and to anything read from a share link). */
export const LIMITS = {
  idea: 500,
  projectName: 80,
  customItem: 100,
  /** Longest "what it does", "fields", "note" or custom stack part. */
  customDetail: 200,
  customItems: 20,
  /** Longest encoded string `decodeState` will even look at. */
  encoded: 64_000,
} as const;

/** Share format. 2 added item details, suggest flags and a custom stack. Version 1 links still decode. */
const FORMAT_VERSION = 2;

export function defaultState(): SpecState {
  return {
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
    customStack: emptyCustomStack(),
    notBuild: [],
    customNotBuild: [],
    projectName: "",
  };
}

export function emptyCustomStack(): CustomStack {
  return { frontend: "", backend: "", database: "", auth: "", hosting: "" };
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

/** Reads the name out of a custom item, which is a plain string in old saved state and an object now. */
function itemName(item: unknown): string {
  if (typeof item === "string") return cleanText(item, LIMITS.customItem);
  if (typeof item === "object" && item !== null && !Array.isArray(item)) {
    return cleanText((item as Record<string, unknown>).name, LIMITS.customItem);
  }
  return "";
}

function detail(item: unknown, key: string): string {
  if (typeof item !== "object" || item === null || Array.isArray(item)) return "";
  return cleanText((item as Record<string, unknown>)[key], LIMITS.customDetail);
}

/** Cleans a list of custom items: non-empty names, capped in number, no case-insensitive duplicate names. */
function cleanItems<T extends { name: string }>(
  value: unknown,
  build: (item: unknown, name: string) => T,
): T[] {
  if (!Array.isArray(value)) return [];
  const out: T[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    const name = itemName(item);
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(build(item, name));
    if (out.length >= LIMITS.customItems) break;
  }
  return out;
}

/** Cleans free-text names: trimmed, non-empty, capped, and without case-insensitive duplicates. */
export function cleanCustomList(value: unknown): string[] {
  return cleanItems(value, (_item, name) => ({ name })).map((item) => item.name);
}

/** The access a custom page gets when it was saved before access existed (a plain string). */
export function defaultCustomAccess(accountMode: string): CustomAccess {
  return accountMode === "none" ? "everyone" : "signed-in";
}

function cleanAccess(value: unknown, fallback: CustomAccess): CustomAccess {
  return typeof value === "string" && (CUSTOM_ACCESS as readonly string[]).includes(value)
    ? (value as CustomAccess)
    : fallback;
}

export function cleanCustomPages(value: unknown, accountMode: string = "single"): CustomPage[] {
  const fallback = defaultCustomAccess(accountMode);
  return cleanItems(value, (item, name) => ({
    name,
    does: detail(item, "does"),
    access: cleanAccess(
      typeof item === "object" && item !== null ? (item as CustomPage).access : null,
      fallback,
    ),
  }));
}

export function cleanCustomEntities(value: unknown): CustomEntity[] {
  return cleanItems(value, (item, name) => ({ name, fields: detail(item, "fields") }));
}

export function cleanCustomNotes(value: unknown): CustomNote[] {
  return cleanItems(value, (item, name) => ({ name, note: detail(item, "note") }));
}

export function cleanCustomStack(value: unknown): CustomStack {
  const out = emptyCustomStack();
  if (typeof value !== "object" || value === null || Array.isArray(value)) return out;
  for (const part of CUSTOM_STACK_PARTS) out[part] = detail(value, part);
  return out;
}

const asBool = (value: unknown): boolean => value === true || value === 1;

/**
 * Turns anything into a valid SpecState: unknown ids are dropped, missing fields get defaults, text is
 * cleaned. Never throws. Old shapes (custom items as plain strings) are converted.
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
    customPages: cleanCustomPages(input.customPages, accountMode),
    suggestPages: asBool(input.suggestPages),
    entities: knownIds(input.entities, KNOWN.entities),
    customEntities: cleanCustomEntities(input.customEntities),
    suggestData: asBool(input.suggestData),
    stack,
    customStack: cleanCustomStack(input.customStack),
    notBuild: knownIds(input.notBuild, KNOWN.notBuild),
    customNotBuild: cleanCustomNotes(input.customNotBuild),
    projectName: cleanText(input.projectName, LIMITS.projectName),
  };
}

// ---------------------------------------------------------------------------------------------------
// Editing helpers (pure: they return a new state and never change the one passed in)
// ---------------------------------------------------------------------------------------------------

function withItem<T extends { name: string }>(list: readonly T[], item: T): T[] | null {
  const name = cleanText(item.name, LIMITS.customItem);
  if (!name || list.length >= LIMITS.customItems) return null;
  if (list.some((existing) => existing.name.toLowerCase() === name.toLowerCase())) return null;
  return [...list, { ...item, name }];
}

const without = <T>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index);

/** Adds a custom page. Returns the state unchanged for an empty or duplicate name, or when the list is full. */
export function addCustomPage(state: SpecState, page: Partial<CustomPage> & { name: string }): SpecState {
  const next = withItem(state.customPages, {
    name: page.name,
    does: cleanText(page.does, LIMITS.customDetail),
    access: cleanAccess(page.access, defaultCustomAccess(state.accountMode)),
  });
  return next ? { ...state, customPages: next } : state;
}

export function removeCustomPage(state: SpecState, index: number): SpecState {
  return { ...state, customPages: without(state.customPages, index) };
}

export function addCustomEntity(
  state: SpecState,
  entity: Partial<CustomEntity> & { name: string },
): SpecState {
  const next = withItem(state.customEntities, {
    name: entity.name,
    fields: cleanText(entity.fields, LIMITS.customDetail),
  });
  return next ? { ...state, customEntities: next } : state;
}

export function removeCustomEntity(state: SpecState, index: number): SpecState {
  return { ...state, customEntities: without(state.customEntities, index) };
}

export function addCustomNote(state: SpecState, note: Partial<CustomNote> & { name: string }): SpecState {
  const next = withItem(state.customNotBuild, {
    name: note.name,
    note: cleanText(note.note, LIMITS.customDetail),
  });
  return next ? { ...state, customNotBuild: next } : state;
}

export function removeCustomNote(state: SpecState, index: number): SpecState {
  return { ...state, customNotBuild: without(state.customNotBuild, index) };
}

/** Sets one part of the user's own stack (cleaned and capped). */
export function setCustomStackPart(state: SpecState, part: CustomStackPart, value: string): SpecState {
  if (!CUSTOM_STACK_PARTS.includes(part)) return state;
  return { ...state, customStack: { ...state.customStack, [part]: cleanText(value, LIMITS.customDetail) } };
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
  suggestPages: "g",
  suggestData: "d",
  customStack: "k",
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
    const isEmpty =
      value === null ||
      value === "" ||
      value === false ||
      (Array.isArray(value) && value.length === 0) ||
      (field === "customStack" && Object.values(value as CustomStack).every((part) => part === ""));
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
  // Version 1 links (custom items as plain strings, no suggest flags or custom stack) still decode.
  if (compact.v !== FORMAT_VERSION && compact.v !== 1) return null;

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
