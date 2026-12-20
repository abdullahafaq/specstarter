/**
 * The six steps. Each one has a short name for the stepper, a question as its
 * title, a one-line hint about why it matters, a test for "done", and a
 * render function that builds its controls from the data files.
 */

import {
  ACCOUNT_MODES,
  APP_TYPES,
  AUDIENCES,
  ENTITIES,
  getAccountMode,
  getAppType,
  getStack,
  NOT_BUILD,
  optionsFor,
  PAGES,
  PICK_FOR_ME_ID,
  STACKS,
  type StackOption,
} from "../data/index";
import {
  CUSTOM_ACCESS,
  CUSTOM_STACK_ID,
  type CustomAccess,
  type CustomEntity,
  type CustomNote,
  type CustomPage,
  type CustomStack,
  defaultCustomAccess,
  LIMITS,
  type SpecState,
} from "../state";
import { type CheckItem, checklist, chipGroup, ownList, radioCards, textField, toggleCard } from "./controls";
import { h } from "./dom";

export interface StepContext {
  state: SpecState;
  /** Saves a change. The step keeps its own controls in sync, so nothing is re-rendered. */
  update: (patch: Partial<SpecState>) => void;
  /** Picks an app type and pre-ticks its suggestions in the later steps. */
  chooseAppType: (id: string) => void;
  announce: (message: string) => void;
}

export interface StepDef {
  /** Short name in the step list. */
  name: string;
  /** A few words on the current answer, for the step list. Empty when nothing is answered. */
  summary: (state: SpecState) => string;
  title: string;
  hint: string;
  /** Headings in the generated spec that this step fills in. The preview scrolls to the first one found. */
  sections: string[];
  isDone: (state: SpecState) => boolean;
  render: (ctx: StepContext) => HTMLElement;
}

function currentAppType(state: SpecState) {
  return getAppType(state.appType) ?? null;
}

/** The idea box shows examples for the chosen app type, so people recognise their own idea. */
export function ideaPlaceholder(state: SpecState): string {
  const examples = currentAppType(state)?.examples.slice(0, 2) ?? ["A chore rota my flatmates and I share"];
  return `For example: ${examples.join(", or ").toLowerCase()}`;
}

/** "Pick for me" and "Choose my own" first, then the stack suggested for the app type, then the rest. */
function orderedStacks(recommended: string | undefined): StackOption[] {
  const rank = (stack: StackOption) =>
    stack.id === PICK_FOR_ME_ID ? 0 : stack.id === CUSTOM_STACK_ID ? 1 : stack.id === recommended ? 2 : 3;
  return [...STACKS].sort((a, b) => rank(a) - rank(b));
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** Splits a catalogue into what's relevant now (shown first) and everything else (behind "Show all"). */
function splitRelevant<T extends { id: string; label: string }>(
  all: readonly T[],
  relevant: readonly T[],
  extraIds: readonly string[],
): { first: T[]; rest: T[] } {
  const keep = new Set([...relevant.map((i) => i.id), ...extraIds]);
  return {
    first: all.filter((i) => keep.has(i.id)),
    rest: all.filter((i) => !keep.has(i.id)).sort((a, b) => a.label.localeCompare(b.label, "en-GB")),
  };
}

function group(...children: HTMLElement[]): HTMLElement {
  return h("div", { class: "step__body" }, ...children);
}

const ACCESS_LABELS: Record<CustomAccess, string> = {
  everyone: "Everyone",
  "signed-in": "Signed-in users",
  admin: "Admins only",
};

/** The five inputs for "Choose my own". Blank ones are left for the AI to suggest. */
function customStackForm(ctx: StepContext): HTMLElement {
  const current: CustomStack = { ...ctx.state.customStack };
  const fields: [keyof CustomStack, string, string][] = [
    ["frontend", "Frontend", "For example: React with Vite"],
    ["backend", "Backend", "For example: Node with Express"],
    ["database", "Database", "For example: PostgreSQL"],
    ["auth", "Sign-in", "For example: Clerk, or email and password"],
    ["hosting", "Hosting", "For example: Vercel"],
  ];
  return h(
    "div",
    { class: "own-panel own-panel--stack" },
    h("h3", { class: "own-form__title" }, "Your tools"),
    h("p", { class: "own-panel__intro" }, "Leave any blank and the AI will suggest one."),
    h(
      "div",
      { class: "own-form" },
      fields.map(([key, label, placeholder]) =>
        textField({
          label,
          name: `stack-${key}`,
          maxLength: LIMITS.customDetail,
          value: current[key],
          placeholder,
          onInput: (value) => {
            current[key] = value;
            ctx.update({ customStack: { ...current } });
          },
        }),
      ),
    ),
  );
}

function stackExtra(stack: StackOption): HTMLElement {
  const parts: [string, string][] = [
    ["Frontend", stack.parts.frontend],
    ["Backend", stack.parts.backend],
    ["Database", stack.parts.database],
    ["Sign-in", stack.parts.auth],
    ["Hosting", stack.parts.hosting],
  ];
  return h(
    "span",
    { class: "stack-fit" },
    h(
      "dl",
      { class: "stack-parts" },
      parts
        .filter(([, value]) => value.trim() !== "")
        .map(([term, value]) => h("div", null, h("dt", null, term), h("dd", null, value))),
    ),
    h("span", { class: "stack-fit__line" }, h("strong", null, "Good for: "), stack.goodFor),
    h("span", { class: "stack-fit__line" }, h("strong", null, "Not for: "), stack.notFor),
    stack.beginnerFriendly ? h("span", { class: "tag tag--accent" }, "Beginner friendly") : null,
  );
}

export const STEPS: StepDef[] = [
  {
    name: "What",
    sections: ["Product"],
    title: "What are you building?",
    hint: "Name it, describe it in a sentence, then pick the closest kind. That sets sensible defaults for every later step.",
    summary: (state) => getAppType(state.appType)?.label ?? "",
    isDone: (state) => state.appType !== null,
    render: (ctx) =>
      group(
        h(
          "div",
          { class: "step__group" },
          textField({
            label: "Project name",
            help: "Optional. It titles the spec.",
            name: "project-name",
            maxLength: LIMITS.projectName,
            value: ctx.state.projectName,
            placeholder: "For example: Flatmate Chores",
            onInput: (projectName) => ctx.update({ projectName }),
          }),
          textField({
            label: "Your idea in one sentence",
            help: "Optional. Say what it does and for whom, in plain words.",
            name: "idea",
            multiline: true,
            maxLength: LIMITS.idea,
            value: ctx.state.idea,
            placeholder: ideaPlaceholder(ctx.state),
            onInput: (idea) => ctx.update({ idea }),
          }),
        ),
        radioCards({
          name: "app-type",
          legend: "Closest kind of app",
          options: APP_TYPES.map((t) => ({ id: t.id, label: t.label, blurb: t.blurb, icon: t.icon })),
          value: ctx.state.appType,
          onChange: (id) => ctx.chooseAppType(id),
          compact: true,
        }),
      ),
  },
  {
    name: "Who",
    sections: ["Product"],
    title: "Who is it for?",
    hint: "Saying who it's for stops the AI building for everyone and pleasing no one.",
    summary: (state) => {
      if (state.audience.length === 0) return "";
      const mode = getAccountMode(state.accountMode)?.label ?? "";
      return `${mode}, ${plural(state.audience.length, "audience", "audiences")}`;
    },
    isDone: (state) => state.audience.length > 0,
    render: (ctx) =>
      group(
        chipGroup({
          legend: "Who will use it?",
          help: "Pick everyone who applies.",
          options: AUDIENCES.map((a) => ({ id: a.id, label: a.label, description: a.description })),
          values: ctx.state.audience,
          onChange: (audience) => ctx.update({ audience }),
        }),
        radioCards({
          name: "account-mode",
          legend: "Do people need accounts?",
          options: ACCOUNT_MODES.map((m) => ({ id: m.id, label: m.label, blurb: m.description })),
          value: ctx.state.accountMode,
          onChange: (accountMode) => ctx.update({ accountMode }),
          variant: "three",
        }),
      ),
  },
  {
    name: "Pages",
    sections: ["Pages", "Endpoints", "Screens"],
    title: "Which pages does it need?",
    hint: "A page list is the quickest way to stop the AI inventing screens you never asked for.",
    summary: (state) => {
      const n = state.pages.length;
      const c = state.customPages.length;
      if (n + c === 0) return "";
      if (n === 0) return `${c} of yours`;
      return `${plural(n, "page", "pages")}${c > 0 ? ` + ${c} of yours` : ""}`;
    },
    isDone: (state) => state.pages.length + state.customPages.length > 0,
    render: (ctx) => {
      const suggested = new Set(currentAppType(ctx.state)?.suggestedPages ?? []);
      const relevant = optionsFor(PAGES, ctx.state.appType, ctx.state.pages);
      const { first, rest } = splitRelevant(PAGES, relevant, []);
      const toItem = (page: (typeof PAGES)[number]): CheckItem => ({
        id: page.id,
        label: page.label,
        description: page.purpose,
        suggested: suggested.has(page.id),
      });
      const mode = ctx.state.accountMode;
      const accessOptions: { value: string; label: string }[] =
        mode === "none"
          ? []
          : CUSTOM_ACCESS.filter((a) => a !== "admin" || mode === "roles").map((a) => ({
              value: a,
              label: ACCESS_LABELS[a],
            }));
      return group(
        ownList<CustomPage>({
          title: "Add your own page",
          noun: "page",
          intro: "Missing something? Describe it so the AI builds the right thing.",
          fields: [
            {
              key: "name",
              label: "Page name",
              kind: "text",
              placeholder: "For example: Leaderboard",
              maxLength: LIMITS.customItem,
              required: true,
            },
            {
              key: "does",
              label: "What it does",
              kind: "text",
              placeholder: "For example: Shows the top ten players this week",
              maxLength: LIMITS.customDetail,
            },
            ...(accessOptions.length > 0
              ? [
                  {
                    key: "access",
                    label: "Who can see it",
                    kind: "select" as const,
                    options: accessOptions,
                    required: true,
                  },
                ]
              : []),
          ],
          items: ctx.state.customPages,
          max: LIMITS.customItems,
          // An access level the current account model no longer offers (admin after switching to single)
          // shows as the safe default, never blank and never public.
          read: (page) => ({
            name: page.name,
            does: page.does,
            access: accessOptions.some((o) => o.value === page.access)
              ? page.access
              : defaultCustomAccess(mode),
          }),
          make: (v) => {
            const access = accessOptions.some((o) => o.value === v.access)
              ? (v.access as CustomAccess)
              : defaultCustomAccess(mode);
            return { name: v.name ?? "", does: v.does ?? "", access };
          },
          detail: (page) =>
            [page.does, mode === "none" ? "" : ACCESS_LABELS[page.access]].filter(Boolean).join(" · "),
          onChange: (customPages) => ctx.update({ customPages }),
          announce: ctx.announce,
        }),
        toggleCard({
          label: "Ask the AI to suggest what I'm missing",
          help: "It suggests up to 3 more pages and waits for your OK.",
          checked: ctx.state.suggestPages,
          onChange: (suggestPages) => ctx.update({ suggestPages }),
        }),
        checklist({
          legend: "Pages for version one",
          help: ctx.state.appType
            ? "The suggested ones are ticked already. Untick anything you can live without."
            : "Pick a kind of app in step 1 and the likely pages are ticked for you.",
          items: first.map(toItem),
          moreItems: rest.map(toItem),
          moreNoun: "pages",
          values: ctx.state.pages,
          onChange: (pages) => ctx.update({ pages }),
        }),
      );
    },
  },
  {
    name: "Data",
    sections: ["Data model"],
    title: "What does it need to remember?",
    hint: "Naming your data up front means the AI designs the database once, not five times.",
    summary: (state) => {
      const total = state.entities.length + state.customEntities.length;
      return total === 0 ? "" : plural(total, "thing", "things");
    },
    isDone: (state) => state.entities.length + state.customEntities.length > 0,
    render: (ctx) => {
      const suggested = new Set(currentAppType(ctx.state)?.suggestedEntities ?? []);
      const relevant = optionsFor(ENTITIES, ctx.state.appType, ctx.state.entities);
      const { first, rest } = splitRelevant(ENTITIES, relevant, []);
      const toItem = (entity: (typeof ENTITIES)[number]): CheckItem => ({
        id: entity.id,
        label: entity.label,
        description: entity.note,
        detail: entity.fields.join(", "),
        suggested: suggested.has(entity.id),
      });
      return group(
        ownList<CustomEntity>({
          title: "Add your own data",
          noun: "data type",
          intro:
            "Something it needs to remember that isn't in the list below? Name it and list what it holds.",
          fields: [
            {
              key: "name",
              label: "Name",
              kind: "text",
              placeholder: "For example: Recipe",
              maxLength: LIMITS.customItem,
              required: true,
            },
            {
              key: "fields",
              label: "What it stores",
              kind: "text",
              placeholder: "title, steps, cooking time (minutes), photo",
              help: "Fields, separated by commas.",
              maxLength: LIMITS.customDetail,
            },
          ],
          items: ctx.state.customEntities,
          max: LIMITS.customItems,
          read: (entity) => ({ name: entity.name, fields: entity.fields }),
          make: (v) => ({ name: v.name ?? "", fields: v.fields ?? "" }),
          detail: (entity) => entity.fields,
          onChange: (customEntities) => ctx.update({ customEntities }),
          announce: ctx.announce,
        }),
        toggleCard({
          label: "Ask the AI to suggest what I'm missing",
          help: "It suggests up to 3 more kinds of data and waits for your OK.",
          checked: ctx.state.suggestData,
          onChange: (suggestData) => ctx.update({ suggestData }),
        }),
        checklist({
          legend: "Things it stores",
          help: "Each one becomes a table. The fields are a starting point; the AI can adjust them.",
          items: first.map(toItem),
          moreItems: rest.map(toItem),
          moreNoun: "kinds of data",
          values: ctx.state.entities,
          onChange: (entities) => ctx.update({ entities }),
        }),
      );
    },
  },
  {
    name: "Stack",
    sections: ["Stack"],
    title: "What should it be built with?",
    hint: "Pick one you've heard of, or let the AI choose something boring. Boring is good.",
    summary: (state) => {
      if (state.stack === PICK_FOR_ME_ID) return "AI picks";
      if (state.stack === CUSTOM_STACK_ID) return "Your own";
      return getStack(state.stack)?.label ?? "";
    },
    isDone: (state) => state.stack !== "",
    render: (ctx) => {
      const recommended = currentAppType(ctx.state)?.recommendedStack;
      return group(
        radioCards({
          name: "stack",
          legend: "Tech stack",
          help: "Pick one to see what's in it. Beginner-friendly stacks have the most tutorials and help online.",
          options: orderedStacks(recommended).map((stack) => ({
            id: stack.id,
            label: stack.id === recommended ? `${stack.label} (suggested)` : stack.label,
            blurb: stack.summary,
            extra: stack.id === PICK_FOR_ME_ID || stack.id === CUSTOM_STACK_ID ? null : stackExtra(stack),
            panel: stack.id === CUSTOM_STACK_ID ? customStackForm(ctx) : null,
          })),
          value: ctx.state.stack,
          onChange: (stack) => ctx.update({ stack }),
          variant: "wide",
          cardClass: "card--stack",
        }),
      );
    },
  },
  {
    name: "Not now",
    sections: ["Out of scope"],
    title: "What are you not building yet?",
    hint: "AIs overbuild. Telling it what not to build saves you hours.",
    summary: (state) => {
      const total = state.notBuild.length + state.customNotBuild.length;
      return total === 0 ? "" : `${total} skipped`;
    },
    isDone: (state) => state.notBuild.length + state.customNotBuild.length > 0,
    render: (ctx) => {
      const type = currentAppType(ctx.state);
      const relevant = type ? NOT_BUILD.filter((n) => type.suggestedNotBuild.includes(n.id)) : NOT_BUILD;
      const { first, rest } = splitRelevant(NOT_BUILD, relevant, ctx.state.notBuild);
      const suggested = new Set(type?.suggestedNotBuild ?? []);
      const toItem = (item: (typeof NOT_BUILD)[number]): CheckItem => ({
        id: item.id,
        label: item.label,
        description: item.description,
        suggested: suggested.has(item.id),
      });
      return group(
        ownList<CustomNote>({
          title: "Add your own",
          noun: "item",
          intro: "Anything else the AI shouldn't build yet.",
          fields: [
            {
              key: "name",
              label: "What to leave out",
              kind: "text",
              placeholder: "For example: Comments on posts",
              maxLength: LIMITS.customItem,
              required: true,
            },
            {
              key: "note",
              label: "Why or note",
              kind: "text",
              placeholder: "For example: Maybe in version two",
              maxLength: LIMITS.customDetail,
            },
          ],
          items: ctx.state.customNotBuild,
          max: LIMITS.customItems,
          read: (item) => ({ name: item.name, note: item.note }),
          make: (v) => ({ name: v.name ?? "", note: v.note ?? "" }),
          detail: (item) => item.note,
          onChange: (customNotBuild) => ctx.update({ customNotBuild }),
          announce: ctx.announce,
        }),
        checklist({
          legend: "Leave these out of version one",
          help: "Each one is a whole project on its own. You can add it later.",
          items: first.map(toItem),
          moreItems: rest.map(toItem),
          moreNoun: "things to skip",
          values: ctx.state.notBuild,
          onChange: (notBuild) => ctx.update({ notBuild }),
        }),
      );
    },
  },
];
