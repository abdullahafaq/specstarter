/**
 * Shapes for everything in `src/data`. The catalogues are plain arrays, so adding an app type,
 * page, entity, stack or "not building" item is a matter of adding one object. See docs/CUSTOMISING.md.
 */

/** A generic selectable option: audiences, account modes and "not building" items use this shape. */
export interface Option {
  /** Stable, kebab-case id. It ends up in share links, so never rename one that has shipped. */
  id: string;
  /** Short label shown on chips and cards. */
  label: string;
  /** One plain-English sentence. It's shown in the UI and copied into the generated prompt. */
  description: string;
}

/** Icon names the UI knows how to draw. Each app type picks one. */
export type IconName =
  | "app-window"
  | "store"
  | "users"
  | "id-card"
  | "table"
  | "sparkles"
  | "puzzle"
  | "smartphone"
  | "server"
  | "gamepad"
  | "graduation-cap"
  | "wrench";

/** Where the finished thing runs. It decides which quality rules apply (an API has no forms, and so on). */
export type Platform = "web" | "mobile" | "extension" | "api";

/** Ids of the three account models in `ACCOUNT_MODES`. */
export type AccountModeId = "none" | "single" | "roles";

export interface AppType {
  id: string;
  label: string;
  icon: IconName;
  /** One line under the label on the card. */
  blurb: string;
  /** Two or three concrete examples, so people recognise their idea. */
  examples: string[];
  /** How the prompt refers to it after "You're helping me build ...", with the article: "a web app". */
  noun: string;
  platform: Platform;
  /** The account model that usually fits. Applied when the app type is picked; the user can change it. */
  accountMode: AccountModeId;
  /** Page ids pre-ticked in step 3. */
  suggestedPages: string[];
  /** Entity ids pre-ticked in step 4. */
  suggestedEntities: string[];
  /** "Not building" ids pre-ticked in step 6. */
  suggestedNotBuild: string[];
  /** Stack id pre-selected in step 5. */
  recommendedStack: string;
  /** What the tests should focus on, finishing the sentence "Write tests for the core logic: ...". */
  testFocus: string;
  /** Extra non-negotiables that only make sense for this kind of app. */
  extraRules: string[];
  /** True when an admin creates every account, so pages must not describe public sign-up. */
  inviteOnly?: boolean;
}

/** Who can open a page. Turned into words ("Everyone", "Signed-in users", ...) using the account model. */
export type PageAccess = "public" | "signed-in" | "admin";

/** Either a list of app type ids or "all" (relevant to every app type). */
export type AppliesTo = string[] | "all";

export interface PageOption {
  id: string;
  label: string;
  /** What the page is for. Also used as its "definition of done" check, so write it as an outcome. */
  purpose: string;
  access: PageAccess;
  /** One short, observable check, written to follow "Done when:". Under about 20 words, plain English. */
  doneWhen: string;
  /** Replaces `doneWhen` when the app has no accounts, so a check never mentions signing in. */
  doneWhenNoAccounts?: string;
  /** Replaces `purpose` and `doneWhen` when an admin creates every account (no public sign-up). */
  inviteOnly?: { label?: string; purpose: string; doneWhen: string };
  appliesTo: AppliesTo;
}

export interface EntityOption {
  id: string;
  label: string;
  /** Fields beyond `id`, `created_at` and `updated_at`, which every table gets. Hints go in brackets. */
  fields: string[];
  /** True when each row belongs to the user who created it (an `owner_id`). Ignored when there are no accounts. */
  ownedByUser: boolean;
  /** Entity ids this one points to (a `<id>_id` column). Only rendered when both entities are selected. */
  belongsTo: string[];
  /** Optional extra rule or hint for this entity. */
  note?: string;
  appliesTo: AppliesTo;
}

export interface StackParts {
  frontend: string;
  backend: string;
  database: string;
  auth: string;
  hosting: string;
}

/** The commands an agent runs to check its work. Defaults for the stack: the repo's real scripts win. */
export type CommandName = "run" | "lint" | "typecheck" | "test" | "build";

export interface StackOption {
  id: string;
  label: string;
  /** One line on the card. */
  summary: string;
  parts: StackParts;
  goodFor: string;
  notFor: string;
  beginnerFriendly: boolean;
  /** True when there is server code you write or control (so "validate on the server" makes sense). */
  hasBackend: boolean;
  /** True when there is a real database (not just files or browser storage). */
  hasDatabase: boolean;
  /** Sensible default commands for this stack. Leave one out when the stack has no such step. */
  commands: Partial<Record<CommandName, string>>;
  /** How per-user access must be enforced on this stack. Used in the non-negotiables. */
  accessControl: string;
}
