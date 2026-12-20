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
  CUSTOM_STACK_ID,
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
import {
  CUSTOM_STACK_PARTS,
  type CustomAccess,
  type CustomEntity,
  type CustomNote,
  type CustomPage,
  cleanCustomEntities,
  cleanCustomNotes,
  cleanCustomPages,
  cleanCustomStack,
  cleanText,
  LIMITS,
  type SpecState,
} from "./state";

/** The AI tool the prompt is written for. Each gets small wording changes; the substance stays the same. */
export type Target = "generic" | "claude-code" | "codex" | "cursor" | "lovable" | "bolt";

export interface TargetOption {
  id: Target;
  label: string;
  description: string;
}

/**
 * For the target selector in the UI, in display order. The id "cursor" is now labelled Grok Build: it stays
 * "cursor" so saved state and share links keep working.
 */
export const TARGETS: readonly TargetOption[] = [
  {
    id: "generic",
    label: "Any AI",
    description: "Neutral wording for any chat or coding tool. Saves the spec as SPEC.md in the repo.",
  },
  {
    id: "claude-code",
    label: "Claude Code",
    description:
      "Saves the spec as SPEC.md with a short AGENTS.md that CLAUDE.md imports, then works one task per session.",
  },
  {
    id: "codex",
    label: "Codex",
    description: "Saves the spec as SPEC.md with a short AGENTS.md that points to it, and plans before code.",
  },
  {
    id: "cursor",
    label: "Grok Build",
    description: "Saves the spec as SPEC.md with a short AGENTS.md or rule file that points to it.",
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
  "Tip: run `npx vibepatrol` before you ship, to catch leaked keys and missing access rules. For a full project kickoff (PRD, architecture, threat model), see groundwork: https://github.com/abdullahafaq/groundwork";

// ---------------------------------------------------------------------------------------------------
// Resolving the state into something easy to render
// ---------------------------------------------------------------------------------------------------

interface Context {
  target: Target;
  /** Lovable and Bolt get the shorter, UI-first wording and no build plan. */
  uiFirst: boolean;
  name: string;
  idea: string;
  appType: AppType | undefined;
  platform: Platform;
  accountMode: AccountModeId;
  hasAccounts: boolean;
  audiences: Option[];
  pages: PageOption[];
  customPages: CustomPage[];
  suggestPages: boolean;
  entities: EntityOption[];
  customEntities: CustomEntity[];
  suggestData: boolean;
  stack: StackOption;
  pickForMe: boolean;
  notBuild: Option[];
  customNotBuild: CustomNote[];
}

/** Keeps catalogue order (so output doesn't depend on click order) and drops unknown ids. */
function pick<T extends { id: string }>(catalogue: readonly T[], selected: readonly string[]): T[] {
  const wanted = new Set(selected);
  return catalogue.filter((item) => wanted.has(item.id));
}

/** What a custom stack part says when the user left it empty. */
const CUSTOM_PART_FALLBACK = "Your choice: suggest one and ask me";

/** The chosen stack. For "Choose my own", the user's five parts replace the placeholders. */
function resolveStack(state: SpecState): StackOption {
  const stack = getStack(state.stack) ?? (getStack(PICK_FOR_ME_ID) as StackOption);
  if (stack.id !== CUSTOM_STACK_ID) return stack;
  const custom = cleanCustomStack(state.customStack);
  const parts = { ...stack.parts };
  for (const part of CUSTOM_STACK_PARTS) parts[part] = custom[part] || CUSTOM_PART_FALLBACK;
  return { ...stack, parts };
}

function resolve(state: SpecState, target: Target): Context {
  const appType = getAppType(state.appType);
  const accountMode = (ACCOUNT_MODES.find((mode) => mode.id === state.accountMode)?.id ??
    appType?.accountMode ??
    "single") as AccountModeId;
  const stack = resolveStack(state);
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
    customPages: cleanCustomPages(state.customPages, accountMode),
    suggestPages: state.suggestPages === true,
    entities: pick(ENTITIES, state.entities ?? []),
    customEntities: cleanCustomEntities(state.customEntities),
    suggestData: state.suggestData === true,
    stack,
    pickForMe: stack.id === PICK_FOR_ME_ID,
    notBuild: pick(NOT_BUILD, state.notBuild ?? []),
    customNotBuild: cleanCustomNotes(state.customNotBuild),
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

function customAccess(access: CustomAccess): PageAccess {
  return access === "everyone" ? "public" : access;
}

const CUSTOM_PAGE_FALLBACK = "Propose what goes here and ask me.";

/** Removes closing punctuation so a sentence can be continued after a comma. */
function stripEnd(text: string): string {
  return text.replace(/[.!?\s]+$/, "");
}

/** Plain words for the stack's hosting, for "deployed to ...". */
function deployTarget(ctx: Context): string {
  if (ctx.pickForMe) return "the host you chose";
  if (ctx.stack.parts.hosting === CUSTOM_PART_FALLBACK) return "a host you suggest and I approve";
  return ctx.stack.parts.hosting;
}

/** A page's purpose and check, worded for the account model (no accounts, or invite-only). */
function pageText(page: PageOption, ctx: Context): { label: string; purpose: string; doneWhen: string } {
  if (ctx.appType?.inviteOnly && ctx.hasAccounts && page.inviteOnly)
    return { ...page.inviteOnly, label: page.inviteOnly.label ?? page.label };
  if (!ctx.hasAccounts && page.doneWhenNoAccounts)
    return { label: page.label, purpose: page.purpose, doneWhen: page.doneWhenNoAccounts };
  return { label: page.label, purpose: page.purpose, doneWhen: page.doneWhen };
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
  return `You're helping me build ${what}. Read the whole spec before you write any code. If something is unclear or contradicts itself, ask me instead of guessing.`;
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
  // With a build plan each purpose is stated once, as that task's text, so the table only says who can see it.
  const withPurpose = !hasBuildPlan(ctx);
  const rows = ctx.pages.map((page) => {
    const cells = [escapeCell(pageText(page, ctx).label)];
    if (withPurpose) cells.push(escapeCell(pageText(page, ctx).purpose));
    cells.push(whoCanSee(page.access, ctx.accountMode));
    return cells;
  });
  for (const custom of ctx.customPages) {
    const cells = [escapeCell(custom.name)];
    if (withPurpose) cells.push(escapeCell(custom.does || CUSTOM_PAGE_FALLBACK));
    cells.push(whoCanSee(customAccess(custom.access), ctx.accountMode));
    rows.push(cells);
  }
  const intro = `Build these ${words.many} and no others. If you think one is missing, ask me first.`;
  const head = [words.title.replace(/s$/, ""), ...(withPurpose ? ["Purpose"] : []), "Who can see it"];
  return section(words.title, intro, table(head, rows));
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
  const intro =
    "Every table also gets `id`, `created_at` and `updated_at`. Treat these fields as a starting point: suggest changes, but don't add tables or fields I haven't agreed to.";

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
    const fields = custom.fields ? stripEnd(custom.fields) : "propose a minimal set and ask me";
    blocks.push(`- **${custom.name}**\n  - Fields: ${fields}`);
  }
  return section("Data model", intro, blocks.join("\n"));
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
    `Use exactly this stack${ctx.stack.id === CUSTOM_STACK_ID ? " (my own choices)" : ` (${ctx.stack.label})`}. Don't add other frameworks, libraries or services without asking me first.`,
    table(["Part", "Choice"], rows),
    toolNote,
  );
}

function outOfScopeSection(ctx: Context): string | null {
  if (!hasOutOfScope(ctx)) return null;
  const items = [
    ...ctx.notBuild.map((item) => `**${item.label}**: ${item.description}`),
    ...ctx.customNotBuild.map((item) =>
      item.note ? `**${item.name}**: ${asSentence(item.note)}` : asSentence(item.name),
    ),
  ];
  return section(
    "Out of scope for v1",
    "Do not build these, even if it seems helpful. If you think v1 can't work without one, stop and ask me.",
    bullets(items),
  );
}

/** True for the coding-agent targets, which get a build plan and one-task-per-session wording. */
function hasBuildPlan(ctx: Context): boolean {
  return !ctx.uiFirst;
}

function testFocus(ctx: Context): string {
  return ctx.appType?.testFocus ?? "data rules, permissions and any calculations";
}

/** Static sites (like a portfolio) have no data store, so nothing is saved or read back. */
function isStaticSite(ctx: Context): boolean {
  return ctx.appType?.id === "portfolio" || (!ctx.pickForMe && ctx.stack.id === "astro-static");
}

/** The first, thinnest end-to-end version: what to build, where it runs and what I should be able to do. */
function skeletonTask(ctx: Context): { build: string; done: string } {
  const data = hasData(ctx);
  let proves: string;
  if (!data || isStaticSite(ctx)) {
    // No data store: the skeleton is one deployed page, with no record to save.
    if (ctx.platform === "mobile")
      return { build: "run it on a real phone", done: "I can see one real screen on the phone" };
    if (ctx.platform === "extension")
      return { build: "load it as an unpacked extension", done: "I can see it working in the browser" };
    if (ctx.platform !== "api")
      return {
        build: `deploy it to ${deployTarget(ctx)}`,
        done: `I can open one page at the live URL and it loads with real content`,
      };
  }
  if (ctx.platform === "api")
    proves = "call one real endpoint that reads from the database and see the health check return 200";
  else if (ctx.hasAccounts && data)
    proves = `${ctx.appType?.inviteOnly ? "sign in as the first admin" : "sign up, sign in"}, save one record and read it back`;
  else if (data) proves = "save one record and read it back";
  else proves = `see one real ${pageWord(ctx).one} with real content`;

  if (ctx.platform === "mobile")
    return { build: "run it on a real phone", done: `I can ${proves} on the phone` };
  if (ctx.platform === "extension")
    return { build: "load it as an unpacked extension", done: `I can ${proves} in the browser` };
  return { build: `deploy it to ${deployTarget(ctx)}`, done: `I can ${proves} at the live URL` };
}

/** The "also suggest what I missed" sentence, or null when neither switch is on. */
function suggestLine(ctx: Context): string | null {
  const words = pageWord(ctx);
  let what: string;
  if (ctx.suggestPages && ctx.suggestData) what = `up to 3 ${words.many} and up to 3 data types`;
  else if (ctx.suggestPages) what = `up to 3 ${words.many}`;
  else if (ctx.suggestData) what = "up to 3 data types";
  else return null;
  return `Also suggest ${what} I may have missed, one line each with why. Don't add them until I agree.`;
}

function howToWorkSection(ctx: Context): string {
  const words = pageWord(ctx);
  const suggest = suggestLine(ctx);
  const withSuggest = (step: string) => (suggest ? `${step} ${suggest}` : step);
  const stuck = "If the same error comes back twice, stop and explain what you tried.";

  if (ctx.uiFirst) {
    return section(
      "How to work",
      numbered([
        withSuggest("If anything important is unclear, ask me up to 3 questions before you start."),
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

  return section(
    "How to work",
    numbered([
      withSuggest(
        "Before T1, ask me up to 5 clarifying questions. Only ask about things that change what gets built, then wait for my answers.",
      ),
      "Before each task, list the files you'll touch and wait for my OK. Use plan mode if your tool has it.",
      "Make the smallest change that finishes the task. Run lint, typecheck, tests and the app.",
      "Summarise the diff and stop, so I can review and commit.",
      "Keep TODO.md up to date: done, next and open questions. I start a fresh session for each task, so SPEC.md and TODO.md must hold everything you need.",
      stuck,
    ]),
  );
}

function buildPlanSection(ctx: Context): string | null {
  if (!hasBuildPlan(ctx)) return null;
  const tasks: string[] = [];
  const add = (name: string, body: string, done: string) => {
    tasks.push(`- **T${tasks.length + 1}: ${name}.** ${body ? `${body} ` : ""}Done when: ${done}`);
  };

  const pointer =
    ctx.target === "cursor"
      ? "a short AGENTS.md that points to both (or `.cursor/rules/spec.mdc` with `alwaysApply: true`)"
      : "a short AGENTS.md that points to both";
  add(
    "Project setup",
    `Create the repo with this spec saved as SPEC.md (so every new session starts from it), plus a TODO.md and ${pointer} and lists the commands.${
      ctx.target === "claude-code"
        ? " Also add a CLAUDE.md that starts with the line `@AGENTS.md`, so Claude Code imports it instead of duplicating it."
        : ""
    } Get run, lint, typecheck, test and build working. Add \`.env.example\` and \`.gitignore\`.`,
    "all five commands run on the empty project.",
  );

  const skeleton = skeletonTask(ctx);
  add(
    "Walking skeleton",
    `Build the thinnest version that works end to end, then ${skeleton.build}.`,
    `${skeleton.done}.`,
  );

  for (const page of ctx.pages) {
    const text = pageText(page, ctx);
    add(text.label, text.purpose, `${text.doneWhen}.`);
  }
  if (ctx.platform === "api") {
    const resources = [
      ...ctx.entities.filter((e) => e.id !== "api-key" && e.id !== "usage").map((e) => e.label),
      ...ctx.customEntities.map((e) => e.name),
    ].map((label) => label.replace(/\s*\(.*\)\s*$/, ""));
    if (ctx.entities.some((e) => e.id === "api-key"))
      add(
        "API key auth",
        "Add the key check on every endpoint except the health check, with a command-line script that creates a key and shows it once. Store only a hash.",
        "a request with no key or a wrong key gets 401, and a request with a valid key goes through.",
      );
    for (const resource of resources)
      add(
        `${resource} endpoints`,
        `Add create, read, list, update and delete endpoints for ${resource}, with input validation and consistent JSON errors.`,
        "each endpoint returns the right success status and the right error status for bad input or a missing record, shown with an example request.",
      );
    if (ctx.entities.some((e) => e.id === "usage"))
      add(
        "Usage recording",
        "Record one usage record per key per day for every authenticated request, and enforce the rate limit from it.",
        "calling an endpoint raises today's request count, and going over the limit returns 429.",
      );
  }
  for (const custom of ctx.customPages) {
    add(
      custom.name,
      custom.does ? asSentence(custom.does) : CUSTOM_PAGE_FALLBACK,
      custom.does
        ? `${stripEnd(custom.does)}, checked by clicking through it.`
        : "it works the way we agreed in your questions.",
    );
  }
  if (!hasPages(ctx)) {
    add(
      "Core features",
      "List the features as separate tasks in TODO.md.",
      "I've approved the list. Then build them one task at a time.",
    );
  }

  add(
    "Security pass",
    ctx.hasAccounts && hasData(ctx)
      ? "Test the access rules, then scan the project with `npx vibepatrol`."
      : "Scan the project with `npx vibepatrol`.",
    ctx.hasAccounts && hasData(ctx)
      ? "user A cannot read or change user B's data, and `npx vibepatrol` shows no high findings."
      : "`npx vibepatrol` shows no high findings.",
  );
  add(
    "Deploy",
    ctx.platform === "mobile" || ctx.platform === "extension"
      ? "Finish README.md: install, environment variables, run, test and how to publish."
      : `Deploy v1 to ${deployTarget(ctx)}, check the live URL, and finish README.md: install, environment variables, run, test and deploy.`,
    ctx.platform === "mobile" || ctx.platform === "extension"
      ? "someone who has never seen the project can follow the README and run it."
      : "the live URL loads and the main flow works there, and the README lets a stranger run it locally.",
  );

  return section(
    "Build plan",
    [
      "Do one task at a time. I'll say which one. Stop when its Done when is true.",
      ctx.platform !== "api" && hasData(ctx)
        ? "A page that loads data also needs its loading, empty and error states working."
        : null,
    ]
      .filter(Boolean)
      .join(" "),
    tasks.join("\n"),
  );
}

/** Security and quality basics, most important first. Each rule only appears when it applies to this app and stack. */
function nonNegotiables(ctx: Context): string[] {
  const rules: string[] = [];
  const data = hasData(ctx);
  const ui = ctx.platform !== "api";
  const serverSide = ctx.stack.hasBackend;

  rules.push(
    "Never put secrets (API keys, database passwords, service keys) in frontend code or commit them. Read them from environment variables, keep `.env` in `.gitignore` and list every variable in `.env.example`.",
  );
  if (ctx.hasAccounts && data) rules.push(ctx.stack.accessControl);
  rules.push(...(ctx.appType?.extraRules ?? []));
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
  // With a build plan, loading, empty and error states are checked in each page's Done when.
  if (ui && !hasBuildPlan(ctx))
    rules.push(`Every ${pageWord(ctx).one} that loads data handles loading, empty and error states.`);
  if (ctx.platform === "web" || ctx.platform === "extension") {
    rules.push(
      "Forms are accessible: visible labels, full keyboard use, visible focus, and errors in text, not only colour.",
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

/** What "finished" means for the platform. */
function platformDone(ctx: Context): string {
  if (ctx.platform === "mobile") return "It runs on a real iPhone or Android phone.";
  if (ctx.platform === "extension") return "A packaged build installs and works in a fresh browser profile.";
  if (ctx.platform === "api") return "It's deployed, and the health check returns 200 at the public URL.";
  return "It's deployed and works at a public URL.";
}

function doneItems(ctx: Context): string[] {
  const items: string[] = [];
  if (hasBuildPlan(ctx)) {
    // The pages, states, access test and README are checked task by task in the Build plan.
    items.push("Every task in the Build plan is done.");
    items.push(`Lint, typecheck and tests pass, and the tests cover ${testFocus(ctx)}.`);
    items.push(platformDone(ctx));
  } else {
    for (const page of ctx.pages) {
      const text = pageText(page, ctx);
      items.push(`**${text.label}**: ${text.purpose}`);
    }
    for (const custom of ctx.customPages)
      items.push(
        custom.does
          ? `**${custom.name}**: ${asSentence(custom.does)}`
          : `**${custom.name}** works as we agreed.`,
      );
    const words = pageWord(ctx);
    if (ctx.platform !== "api")
      items.push(
        `Every ${words.one} works${ctx.platform === "web" ? " on a phone and a desktop" : ""}, with loading, empty and error states.`,
      );
    if (ctx.hasAccounts && hasData(ctx)) {
      items.push("A test proves that one user can't read or change another user's data.");
    }
    items.push("No secrets are in the repo or the frontend code.");
    items.push(`Tests cover ${testFocus(ctx)} and pass.`);
    items.push(platformDone(ctx));
  }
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
    buildPlanSection(ctx),
    nonNegotiablesSection(ctx),
    definitionOfDoneSection(ctx),
    footer(options),
  ]);
}

/** The commands table, or a note to fill it in when the stack isn't chosen. */
function agentsCommands(ctx: Context): string {
  const labels: [keyof StackOption["commands"], string][] = [
    ["run", "Run"],
    ["lint", "Lint"],
    ["typecheck", "Typecheck"],
    ["test", "Test"],
    ["build", "Build"],
  ];
  const rows = labels.flatMap(([key, label]) => {
    const command = ctx.stack.commands[key];
    return command ? [[label, `\`${command}\``]] : [];
  });
  if (rows.length === 0)
    return section(
      "Commands",
      "Not set yet. Once the stack is chosen, list the real run, lint, typecheck, test and build commands here.",
    );
  return section(
    "Commands",
    ctx.stack.id === CUSTOM_STACK_ID
      ? "Generic defaults, not tied to your tools. Update these to match your stack."
      : "Defaults for this stack. Update these if they differ.",
    table(["Task", "Command"], rows),
  );
}

function agentsStack(ctx: Context): string {
  if (ctx.pickForMe)
    return section(
      "Stack",
      "Not chosen yet. Propose the most boring, well-documented stack that fits SPEC.md, justify it in 3 lines and wait for an OK. Then record it here.",
    );
  const parts = ctx.stack.parts;
  const auth = ctx.hasAccounts ? parts.auth : "none";
  const line = `${ctx.stack.label}. Frontend: ${parts.frontend}. Backend: ${parts.backend}. Database: ${parts.database}. Auth: ${auth}. Hosting: ${parts.hosting}.`;
  return section("Stack", `${line} Don't add other frameworks, libraries or services without asking.`);
}

/**
 * Builds a short AGENTS.md: standing rules that coding agents read at the start of every session. It loads
 * into every session and costs context, so pages, data and the build plan stay in SPEC.md. Under 60 lines.
 */
export function generateAgentsMd(state: SpecState, options: GenerateOptions = {}): string {
  const ctx = resolve(state, "generic");
  const scope = hasOutOfScope(ctx)
    ? `Out of scope for v1: ${[
        ...ctx.notBuild.map((item) => item.label),
        ...ctx.customNotBuild.map((item) => item.name.replace(/[.!?]+$/, "")),
      ].join(", ")}.`
    : "Only build what SPEC.md describes; ask before adding anything else.";
  return join([
    ctx.name ? `# AGENTS.md: ${ctx.name}` : "# AGENTS.md",
    `Standing rules for AI coding agents working on ${whatWeAreBuilding(ctx)}. Detail lives in SPEC.md, not here.`,
    section(
      "Read first",
      bullets(["SPEC.md: pages, data model and the build plan.", "TODO.md: done, next and open questions."]),
    ),
    agentsStack(ctx),
    agentsCommands(ctx),
    section(
      "How to work",
      bullets([
        "Do one task at a time from the Build plan, and only the one I name.",
        "Before editing, list the files you'll touch and wait for my OK (plan mode if your tool has it).",
        "Make the smallest change that finishes the task, then run lint, typecheck and tests.",
        "Summarise the diff and stop so I can review and commit. Update TODO.md.",
        "If the same error comes back twice, stop and explain what you tried.",
      ]),
    ),
    section("Rules", bullets(nonNegotiables(ctx).slice(0, 5))),
    section("Scope", `Build only the current task. ${scope}`),
    section("Done when", "Lint, typecheck and tests pass, the app runs and TODO.md is updated."),
    section("When unsure", "Ask a short question instead of guessing."),
    options.includeTip === true ? footer(options) : null,
  ]);
}
