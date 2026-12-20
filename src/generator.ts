/**
 * Turns the wizard's answers into a spec prompt (or an AGENTS.md file).
 *
 * Everything here is pure and deterministic: the same state and target always give the same Markdown,
 * with selections in catalogue order no matter what order they were clicked in. Sections with nothing to
 * say are left out. docs/PROMPT-DESIGN.md explains why each section exists.
 */
import {
  ACCOUNT_MODES,
  type AccountModeId,
  type AppType,
  AUDIENCES,
  ENTITIES,
  type EntityOption,
  getAppType,
  getStack,
  NOT_BUILD,
  type Option,
  PAGES,
  type PageAccess,
  type PageOption,
  PICK_FOR_ME_ID,
  type Platform,
  type StackOption,
} from "./data";
import { cleanCustomList, cleanText, LIMITS, type SpecState } from "./state";

/** The AI tool the prompt is written for. Each gets small wording changes; the substance stays the same. */
export type Target = "generic" | "claude-code" | "cursor" | "lovable" | "bolt";

export interface TargetOption {
  id: Target;
  label: string;
  description: string;
}

/** For the target selector in the UI, in display order. */
export const TARGETS: readonly TargetOption[] = [
  { id: "generic", label: "Any AI", description: "Neutral wording that works in any chat or coding tool." },
  {
    id: "claude-code",
    label: "Claude Code",
    description: "Asks for a written plan in PLAN.md first, plus a SPEC.md and CLAUDE.md in the repo.",
  },
  {
    id: "cursor",
    label: "Cursor",
    description: "Asks Cursor to save the spec as a project rule so every chat can see it.",
  },
  {
    id: "lovable",
    label: "Lovable",
    description: "Shorter and UI-first: screens with placeholder data, then real data page by page.",
  },
  {
    id: "bolt",
    label: "Bolt",
    description: "Shorter and UI-first: screens with placeholder data, then real data page by page.",
  },
];

export interface GenerateOptions {
  /** Adds the closing tip line about vibepatrol and groundwork. Default: true. */
  includeTip?: boolean;
}

/** The closing tip line. Exported so the UI and tests can refer to it. */
export const TIP_LINE =
  "Tip: run `npx vibepatrol` in the project before you ship, to catch leaked keys and missing access rules. For a full project kickoff (PRD, architecture, threat model), see groundwork: https://github.com/abdullahafaq/groundwork";

// ---------------------------------------------------------------------------------------------------
// Resolving the state into something easy to render
// ---------------------------------------------------------------------------------------------------

interface Context {
  target: Target;
  /** Lovable and Bolt get the shorter, UI-first wording. */
  uiFirst: boolean;
  name: string;
  idea: string;
  appType: AppType | undefined;
  platform: Platform;
  accountMode: AccountModeId;
  hasAccounts: boolean;
  audiences: Option[];
  pages: PageOption[];
  customPages: string[];
  entities: EntityOption[];
  customEntities: string[];
  stack: StackOption;
  pickForMe: boolean;
  notBuild: Option[];
  customNotBuild: string[];
}

/** Keeps catalogue order (so output doesn't depend on click order) and drops unknown ids. */
function pick<T extends { id: string }>(catalogue: readonly T[], selected: readonly string[]): T[] {
  const wanted = new Set(selected);
  return catalogue.filter((item) => wanted.has(item.id));
}

function resolve(state: SpecState, target: Target): Context {
  const appType = getAppType(state.appType);
  const accountMode = (ACCOUNT_MODES.find((mode) => mode.id === state.accountMode)?.id ??
    appType?.accountMode ??
    "single") as AccountModeId;
  const stack = getStack(state.stack) ?? (getStack(PICK_FOR_ME_ID) as StackOption);
  return {
    target,
    uiFirst: target === "lovable" || target === "bolt",
    name: cleanText(state.projectName, LIMITS.projectName),
    idea: cleanText(state.idea, LIMITS.idea),
    appType,
    platform: appType?.platform ?? "web",
    accountMode,
    hasAccounts: accountMode !== "none",
    audiences: pick(AUDIENCES, state.audience ?? []),
    pages: pick(PAGES, state.pages ?? []),
    customPages: cleanCustomList(state.customPages),
    entities: pick(ENTITIES, state.entities ?? []),
    customEntities: cleanCustomList(state.customEntities),
    stack,
    pickForMe: stack.id === PICK_FOR_ME_ID,
    notBuild: pick(NOT_BUILD, state.notBuild ?? []),
    customNotBuild: cleanCustomList(state.customNotBuild),
  };
}

// ---------------------------------------------------------------------------------------------------
// Small text helpers
// ---------------------------------------------------------------------------------------------------

/** Makes user text safe inside a Markdown table cell. */
export function escapeCell(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
}

/** Capitalises the first letter and makes sure it ends with sentence punctuation. */
function asSentence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  const capitalised = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`;
}

function table(headers: string[], rows: string[][]): string {
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  return [line(headers), line(headers.map(() => "---")), ...rows.map(line)].join("\n");
}

function numbered(items: string[]): string {
  return items.map((item, index) => `${index + 1}. ${item}`).join("\n");
}

function bullets(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

function section(title: string, ...blocks: (string | null | undefined | false)[]): string {
  return [`## ${title}`, ...blocks.filter((block): block is string => Boolean(block))].join("\n\n");
}

/** "a web app", or the project name, for the opening line. */
function whatWeAreBuilding(ctx: Context): string {
  if (ctx.name && ctx.appType) return `${ctx.name}, ${ctx.appType.noun}`;
  if (ctx.name) return ctx.name;
  return ctx.appType?.noun ?? "a new app";
}

function whoCanSee(access: PageAccess, mode: AccountModeId): string {
  if (access === "admin") return mode === "roles" ? "Admins only" : "Only me (the owner)";
  if (access === "signed-in" && mode !== "none") return "Signed-in users";
  return "Everyone";
}

/** Plain words for the stack's hosting, for "deployed to ...". */
function deployTarget(ctx: Context): string {
  return ctx.pickForMe ? "the host you chose" : ctx.stack.parts.hosting;
}

function hasPages(ctx: Context): boolean {
  return ctx.pages.length > 0 || ctx.customPages.length > 0;
}

function hasData(ctx: Context): boolean {
  return ctx.entities.length > 0 || ctx.customEntities.length > 0;
}

function hasOutOfScope(ctx: Context): boolean {
  return ctx.notBuild.length > 0 || ctx.customNotBuild.length > 0;
}

/** An API has endpoints rather than pages; everything else (including app screens) says "pages". */
function pageWord(ctx: Context): { one: string; many: string; title: string } {
  if (ctx.platform === "api") return { one: "endpoint", many: "endpoints", title: "Endpoints" };
  return { one: "page", many: "pages", title: "Pages" };
}

// ---------------------------------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------------------------------

function openingLine(ctx: Context): string {
  const what = whatWeAreBuilding(ctx);
  if (ctx.uiFirst) {
    return `You're helping me build ${what}. Read the whole spec first. Build the screens with placeholder data, then make them work one ${pageWord(ctx).one} at a time. If something is unclear, ask me instead of guessing.`;
  }
  const base = `You're helping me build ${what}. Read the whole spec before you write any code. If something is unclear or contradicts itself, ask me instead of guessing.`;
  if (ctx.target === "claude-code")
    return `${base} Plan before you build: the first steps are in How to work.`;
  return base;
}

function productSection(ctx: Context): string {
  const summary: string[] = [];
  if (ctx.idea) summary.push(asSentence(ctx.idea));
  if (ctx.appType)
    summary.push(
      `It's ${ctx.appType.noun}: ${ctx.appType.blurb.charAt(0).toLowerCase()}${ctx.appType.blurb.slice(1)}`,
    );
  if (!ctx.idea)
    summary.push("I haven't written a one-line description yet, so ask me for one in your first questions.");

  const audience =
    ctx.audiences.length > 0
      ? `**Who it's for:**\n\n${bullets(ctx.audiences.map((a) => `${a.label}: ${a.description}`))}`
      : null;

  const mode = ACCOUNT_MODES.find((m) => m.id === ctx.accountMode);
  const accounts = mode ? `**Accounts:** ${mode.label}. ${mode.description}` : null;

  return section("Product", summary.join(" "), audience, accounts);
}

function pagesSection(ctx: Context): string | null {
  if (!hasPages(ctx)) return null;
  const words = pageWord(ctx);
  const rows = ctx.pages.map((page) => [
    escapeCell(page.label),
    escapeCell(page.purpose),
    whoCanSee(page.access, ctx.accountMode),
  ]);
  for (const custom of ctx.customPages) {
    rows.push([
      escapeCell(custom),
      "My own addition: propose what goes here in your plan.",
      ctx.hasAccounts ? "Ask me" : "Everyone",
    ]);
  }
  const intro = `Build these ${words.many} and no others. If you think one is missing, ask me first.`;
  return section(
    words.title,
    intro,
    table([words.title.replace(/s$/, ""), "Purpose", "Who can see it"], rows),
  );
}

/** Relationship lines for one entity, limited to entities that are also selected. */
function relations(entity: EntityOption, ctx: Context): string[] {
  const selected = new Map(ctx.entities.map((e) => [e.id, e]));
  const lines: string[] = [];
  if (ctx.hasAccounts && entity.ownedByUser) {
    lines.push("Belongs to the user who created it (`owner_id`).");
  }
  for (const parentId of entity.belongsTo) {
    const parent = selected.get(parentId);
    if (parent)
      lines.push(
        `Belongs to ${/^[aeiou]/i.test(parent.label) ? "an" : "a"} ${parent.label} (\`${parent.id.replace(/-/g, "_")}_id\`).`,
      );
  }
  const children = ctx.entities.filter((child) => child.belongsTo.includes(entity.id));
  if (children.length > 0) {
    lines.push(`Has many: ${children.map((child) => child.label).join(", ")}.`);
  }
  return lines;
}

function dataSection(ctx: Context): string | null {
  if (!hasData(ctx)) return null;
  const intro = [
    "Every table also gets `id`, `created_at` and `updated_at`. Treat these fields as a starting point: suggest changes in your plan, but don't add tables or fields I haven't agreed to.",
  ];
  if (ctx.hasAccounts && ctx.entities.some((entity) => entity.ownedByUser)) {
    intro.push(
      "Where something belongs to a user, only that user can read or change it unless a page above is public.",
    );
  }

  const blocks = ctx.entities.map((entity) => {
    const details: string[] = [];
    details.push(
      entity.fields.length > 0 ? `Fields: ${entity.fields.join(", ")}` : "Fields: only the links below.",
    );
    details.push(...relations(entity, ctx));
    if (entity.note) details.push(entity.note);
    return `- **${entity.label}**\n${details.map((detail) => `  - ${detail}`).join("\n")}`;
  });
  for (const custom of ctx.customEntities) {
    blocks.push(`- **${custom}**\n  - Fields: propose a minimal set in your plan.`);
  }
  return section("Data model", intro.join(" "), blocks.join("\n"));
}

function stackSection(ctx: Context): string {
  const toolNote = ctx.uiFirst
    ? "If any part of this isn't something you can build here, tell me and suggest the closest option you support."
    : null;

  if (ctx.pickForMe) {
    const hint = ctx.appType ? getStack(ctx.appType.recommendedStack) : undefined;
    const lines = [
      "I haven't picked a stack. Choose the most boring, well-documented option that fits this spec: the one with the most tutorials and the fewest moving parts. Free tiers should be enough for v1.",
      `Before writing any code, tell me your choice for frontend, backend, database, auth and hosting, justify it in 3 lines, then wait for my OK.${
        ctx.hasAccounts ? "" : " There are no accounts, so don't add auth."
      }`,
    ];
    if (hint && hint.id !== PICK_FOR_ME_ID) {
      lines.push(
        `If you're unsure, ${hint.label} (${hint.parts.frontend}; ${hint.parts.database}) is a sensible default.`,
      );
    }
    return section("Stack", lines.join("\n\n"), toolNote);
  }

  const parts = ctx.stack.parts;
  const auth = ctx.hasAccounts ? parts.auth : "None (no accounts in v1)";
  const rows = [
    ["Frontend", parts.frontend],
    ["Backend", parts.backend],
    ["Database", parts.database],
    ["Auth", auth],
    ["Hosting", parts.hosting],
  ].map(([part, choice]) => [part as string, escapeCell(choice as string)]);
  return section(
    "Stack",
    `Use exactly this stack (${ctx.stack.label}). Don't add other frameworks, libraries or services without asking me first.`,
    table(["Part", "Choice"], rows),
    toolNote,
  );
}

function outOfScopeSection(ctx: Context): string | null {
  if (!hasOutOfScope(ctx)) return null;
  const items = [
    ...ctx.notBuild.map((item) => `**${item.label}**: ${item.description}`),
    ...ctx.customNotBuild.map((item) => asSentence(item)),
  ];
  return section(
    "Out of scope for v1",
    "Do not build these, even if it seems helpful. If you think v1 can't work without one, stop and ask me.",
    bullets(items),
  );
}

/** What the first, thinnest end-to-end version should prove. */
function skeleton(ctx: Context): string {
  const data = hasData(ctx);
  let proves: string;
  if (ctx.platform === "api")
    proves = "one real endpoint that reads from the database, plus the health check";
  else if (ctx.hasAccounts && data) proves = "sign up, sign in, save one record and read it back";
  else if (data) proves = "save one record and read it back";
  else proves = `one real ${pageWord(ctx).one} with real content`;

  let where: string;
  if (ctx.platform === "mobile") where = "running on a real phone";
  else if (ctx.platform === "extension") where = "loaded as an unpacked extension in the browser";
  else where = `deployed to ${deployTarget(ctx)}. Show me the live URL before adding features`;

  return `Build a walking skeleton first: the thinnest version that works end to end (${proves}), ${where}.`;
}

function testFocus(ctx: Context): string {
  return ctx.appType?.testFocus ?? "data rules, permissions and any calculations";
}

function howToWorkSection(ctx: Context): string {
  const words = pageWord(ctx);
  const order = hasPages(ctx)
    ? `Then build one ${words.one} at a time, in the order of the ${words.title} table. After each one, tell me how to check it works, then stop and wait.`
    : "Then build one feature at a time. After each one, tell me how to check it works, then stop and wait.";
  const stuck =
    "If the same error comes back twice, stop. Explain what you tried and ask me before trying a third fix.";

  if (ctx.uiFirst) {
    return section(
      "How to work",
      numbered([
        "If anything important is unclear, ask me up to 3 questions before you start.",
        hasPages(ctx)
          ? `Build the layout and navigation for every ${words.one} first, with realistic placeholder data, so I can click through it.`
          : "Build the main layout first, with realistic placeholder data, so I can click through it.",
        hasPages(ctx)
          ? `Then connect real data${ctx.hasAccounts ? " and sign-in" : ""} one ${words.one} at a time, in the order of the ${words.title} table.`
          : `Then connect real data${ctx.hasAccounts ? " and sign-in" : ""} one feature at a time.`,
        "Keep each change small. If something breaks, fix it before adding anything new.",
        stuck,
      ]),
    );
  }

  const steps: string[] = [];
  if (ctx.target === "cursor") {
    steps.push(
      "Save this whole spec as `.cursor/rules/spec.mdc` with `alwaysApply: true` in its front matter, so it's included in every chat. (Saving it as AGENTS.md in the repo root also works.)",
    );
  }
  if (ctx.target === "claude-code") {
    steps.push(
      "Save this spec as SPEC.md in the repo root, and create a short CLAUDE.md that points to SPEC.md and lists the commands to run, test and lint the project.",
    );
  }
  steps.push(
    "Ask me up to 5 clarifying questions before you start. Only ask about things that would change what you build, then wait for my answers.",
  );
  steps.push(
    ctx.target === "claude-code"
      ? "Write your plan (file and folder structure, data model, build order) to PLAN.md, then wait for my OK. If you're in plan mode, show me the plan first and write PLAN.md once I approve it."
      : "Propose a file and folder structure and a short build plan, then wait for my OK.",
  );
  steps.push(skeleton(ctx));
  steps.push(order);
  steps.push(
    "Keep a TODO.md in the repo root: what's done, what's next and any open questions. Update it after every step.",
  );
  steps.push("Make small commits, one change each, with clear messages.");
  steps.push(
    "Write a README.md that explains how to install, set up environment variables, run it locally, run the tests and deploy.",
  );
  steps.push(`Write tests for the core logic: ${testFocus(ctx)}. Don't chase 100% coverage.`);
  steps.push(stuck);
  return section("How to work", numbered(steps));
}

/** Security and quality basics. Each rule only appears when it applies to this app and stack. */
function nonNegotiables(ctx: Context): string[] {
  const rules: string[] = [];
  const data = hasData(ctx);
  const ui = ctx.platform !== "api";
  const serverSide = ctx.stack.hasBackend;

  rules.push(
    "Never put secrets (API keys, database passwords, service keys) in frontend code or commit them. Read them from environment variables in a `.env` file that is listed in `.gitignore`, and commit a `.env.example` with placeholder values.",
  );
  if (ctx.hasAccounts && data) rules.push(ctx.stack.accessControl);
  rules.push(
    serverSide
      ? "Validate every input on the server (type, length and format), even when the form already checks it."
      : "Validate and clean every input before you use or save it.",
  );
  if (ctx.stack.hasDatabase && data) {
    rules.push(
      "Never build SQL by joining strings. Use parameterised queries or the database library's query builder.",
    );
  }
  if (ui && data)
    rules.push("Show text that people typed as plain text. Never insert it into the page as raw HTML.");
  if (ctx.entities.some((entity) => entity.id === "file")) {
    rules.push(
      "Check file type and size on the server, and keep uploaded files private unless a page above is public.",
    );
  }
  rules.push(...(ctx.appType?.extraRules ?? []));
  if (ui) rules.push(`Every ${pageWord(ctx).one} that loads data handles loading, empty and error states.`);
  if (ctx.platform === "web" || ctx.platform === "extension") {
    rules.push(
      "Forms are accessible: every input has a visible label, everything works with the keyboard, focus is visible, and errors are written in text, not shown only with colour.",
    );
  }
  if (ctx.platform === "mobile") {
    rules.push(
      "Every control has an accessible label and works with VoiceOver and TalkBack, and tap targets are at least 44 points.",
    );
  }
  if (ctx.platform === "web")
    rules.push("The layout works on a phone (360 pixels wide) up to a large desktop screen.");
  rules.push(
    "Use well-known, maintained packages only, and don't add a dependency for something a few lines of code can do.",
  );
  return rules;
}

function nonNegotiablesSection(ctx: Context): string {
  return section(
    "Non-negotiables",
    "These apply to every change, including small ones.",
    bullets(nonNegotiables(ctx)),
  );
}

function doneItems(ctx: Context): string[] {
  const items: string[] = [];
  for (const page of ctx.pages) items.push(`**${page.label}**: ${page.purpose}`);
  for (const custom of ctx.customPages) items.push(`**${custom}** works as we agreed in the plan.`);

  const words = pageWord(ctx);
  if (ctx.platform === "web") {
    items.push(`Every ${words.one} works on a phone and a desktop, with loading, empty and error states.`);
  } else if (ctx.platform === "mobile") {
    items.push(`Every ${words.one} works on small and large phones, with loading, empty and error states.`);
  } else if (ctx.platform === "extension") {
    items.push(`Every ${words.one} handles loading, empty and error states.`);
  }
  if (ctx.hasAccounts && hasData(ctx)) {
    items.push("A test proves that one user can't read or change another user's data.");
  }
  items.push("No secrets are in the repo or the frontend code, and `.env.example` lists every variable.");
  items.push("Tests for the core logic pass.");
  items.push("Someone can clone the repo and run it by following the README.");
  if (ctx.platform === "mobile") items.push("It runs on a real iPhone or Android phone.");
  else if (ctx.platform === "extension")
    items.push("A packaged build installs and works in a fresh browser profile.");
  else if (ctx.platform === "api")
    items.push("It's deployed, and the health check returns 200 at the public URL.");
  else items.push("It's deployed and works at a public URL.");
  if (hasOutOfScope(ctx)) items.push("Nothing from Out of scope for v1 was built.");
  return items;
}

function definitionOfDoneSection(ctx: Context): string {
  return section(
    "Definition of done (v1)",
    "v1 is finished when every box can be ticked.",
    doneItems(ctx)
      .map((item) => `- [ ] ${item}`)
      .join("\n"),
  );
}

function footer(options: GenerateOptions): string | null {
  return options.includeTip === false ? null : `---\n\n${TIP_LINE}`;
}

function join(blocks: (string | null)[]): string {
  return `${blocks.filter((block): block is string => Boolean(block)).join("\n\n")}\n`;
}

// ---------------------------------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------------------------------

/** Builds the spec prompt as Markdown. Pure and deterministic. */
export function generateSpec(
  state: SpecState,
  target: Target = "generic",
  options: GenerateOptions = {},
): string {
  const ctx = resolve(state, TARGETS.some((t) => t.id === target) ? target : "generic");
  const title = ctx.name ? `# ${ctx.name}: build spec` : "# Build spec";
  return join([
    title,
    openingLine(ctx),
    productSection(ctx),
    pagesSection(ctx),
    dataSection(ctx),
    stackSection(ctx),
    outOfScopeSection(ctx),
    howToWorkSection(ctx),
    nonNegotiablesSection(ctx),
    definitionOfDoneSection(ctx),
    footer(options),
  ]);
}

function agentsWorkingRules(ctx: Context): string {
  const words = pageWord(ctx);
  return section(
    "How to work in this repo",
    bullets([
      "Read this file before every task. If a request conflicts with it, say so before doing anything.",
      "When something is unclear, ask instead of guessing.",
      "Plan before you code: for anything bigger than a small fix, list the files you'll touch and wait for an OK.",
      hasPages(ctx)
        ? `Build in small steps: one ${words.one} or feature at a time, in the order of the ${words.title} table.`
        : "Build in small steps: one feature at a time.",
      "Keep TODO.md up to date: what's done, what's next and any open questions.",
      "Make small commits, one change each, with clear messages.",
      "Keep README.md accurate: install, environment variables, run, test and deploy.",
      `Write or update tests for the core logic (${testFocus(ctx)}) with every change, and run them before saying a task is done.`,
      "If the same error comes back twice, stop and explain what you tried instead of guessing again.",
    ]),
  );
}

function agentsStackSection(ctx: Context): string {
  if (!ctx.pickForMe) return stackSection(ctx);
  return section(
    "Stack",
    "Not chosen yet. Before writing any code, propose the most boring, well-documented stack that fits this file (frontend, backend, database, auth, hosting), justify it in 3 lines and wait for an OK. Then record the choice here.",
  );
}

/**
 * Builds the same spec shaped as an AGENTS.md file: standing instructions that coding agents read at the
 * start of every session, rather than a one-off prompt.
 */
export function generateAgentsMd(state: SpecState, options: GenerateOptions = {}): string {
  const ctx = resolve(state, "generic");
  const intro = `Instructions for AI coding agents working on ${whatWeAreBuilding(ctx)}. This is the source of truth for what to build and how. Read it before every task, and keep it up to date when we agree on changes.`;
  return join([
    ctx.name ? `# AGENTS.md: ${ctx.name}` : "# AGENTS.md",
    intro,
    productSection(ctx),
    pagesSection(ctx),
    dataSection(ctx),
    agentsStackSection(ctx),
    outOfScopeSection(ctx),
    agentsWorkingRules(ctx),
    nonNegotiablesSection(ctx),
    definitionOfDoneSection(ctx),
    footer(options),
  ]);
}
