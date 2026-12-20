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
  getAppType,
  NOT_BUILD,
  optionsFor,
  PAGES,
  PICK_FOR_ME_ID,
  STACKS,
  type StackOption,
} from "../data/index";
import { LIMITS, type SpecState } from "../state";
import { type CheckItem, checklist, chipGroup, ownItems, radioCards, textField } from "./controls";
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
  /** Short name in the stepper. */
  name: string;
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

/** "Pick for me" first, then the stack suggested for the app type, then the rest in catalogue order. */
function orderedStacks(recommended: string | undefined): StackOption[] {
  const rank = (stack: StackOption) => (stack.id === PICK_FOR_ME_ID ? 0 : stack.id === recommended ? 1 : 2);
  return [...STACKS].sort((a, b) => rank(a) - rank(b));
}

function group(...children: HTMLElement[]): HTMLElement {
  return h("div", { class: "step__body" }, ...children);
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
    h("span", null, h("strong", null, "Good for: "), stack.goodFor),
    h("span", null, h("strong", null, "Not for: "), stack.notFor),
    stack.beginnerFriendly
      ? h("span", { class: "card__meta" }, h("span", { class: "tag tag--accent" }, "Beginner friendly"))
      : null,
  );
}

export const STEPS: StepDef[] = [
  {
    name: "What",
    sections: ["Product"],
    title: "What are you building?",
    hint: "The type sets sensible defaults for every later step. You can change any of them.",
    isDone: (state) => state.appType !== null,
    render: (ctx) => {
      return group(
        radioCards({
          name: "app-type",
          legend: "Kind of app",
          legendHidden: true,
          options: APP_TYPES.map((t) => ({ id: t.id, label: t.label, blurb: t.blurb, icon: t.icon })),
          value: ctx.state.appType,
          onChange: (id) => ctx.chooseAppType(id),
        }),
        textField({
          label: "Describe it in one sentence (optional)",
          help: "Plain words are best. Say what it does and for whom.",
          name: "idea",
          multiline: true,
          maxLength: LIMITS.idea,
          value: ctx.state.idea,
          placeholder: ideaPlaceholder(ctx.state),
          onInput: (idea) => ctx.update({ idea }),
        }),
      );
    },
  },
  {
    name: "Who",
    sections: ["Product"],
    title: "Who is it for?",
    hint: "Saying who it's for stops the AI building for everyone and pleasing no one.",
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
    isDone: (state) => state.pages.length + state.customPages.length > 0,
    render: (ctx) => {
      const suggested = new Set(currentAppType(ctx.state)?.suggestedPages ?? []);
      const items: CheckItem[] = optionsFor(PAGES, ctx.state.appType, ctx.state.pages).map((page) => ({
        id: page.id,
        label: page.label,
        description: page.purpose,
        suggested: suggested.has(page.id),
      }));
      return group(
        checklist({
          legend: "Pages for version one",
          help: ctx.state.appType
            ? "The suggested ones are ticked already. Untick anything you can live without."
            : undefined,
          items,
          values: ctx.state.pages,
          onChange: (pages) => ctx.update({ pages }),
        }),
        ownItems({
          label: "Add your own page",
          placeholder: "For example: Leaderboard",
          items: ctx.state.customPages,
          onChange: (customPages) => ctx.update({ customPages }),
          announce: ctx.announce,
        }),
      );
    },
  },
  {
    name: "Data",
    sections: ["Data model"],
    title: "What does it need to remember?",
    hint: "Naming your data up front means the AI designs the database once, not five times.",
    isDone: (state) => state.entities.length + state.customEntities.length > 0,
    render: (ctx) => {
      const suggested = new Set(currentAppType(ctx.state)?.suggestedEntities ?? []);
      const items: CheckItem[] = optionsFor(ENTITIES, ctx.state.appType, ctx.state.entities).map(
        (entity) => ({
          id: entity.id,
          label: entity.label,
          description: entity.note,
          detail: entity.fields.join(", "),
          suggested: suggested.has(entity.id),
        }),
      );
      return group(
        checklist({
          legend: "Things it stores",
          help: "Each one becomes a table. The fields are a starting point; the AI can adjust them.",
          items,
          values: ctx.state.entities,
          onChange: (entities) => ctx.update({ entities }),
        }),
        ownItems({
          label: "Add your own",
          placeholder: "For example: Recipe (title, steps, cooking time)",
          items: ctx.state.customEntities,
          onChange: (customEntities) => ctx.update({ customEntities }),
          announce: ctx.announce,
        }),
      );
    },
  },
  {
    name: "Stack",
    sections: ["Stack"],
    title: "What should it be built with?",
    hint: "Pick one you've heard of, or let the AI choose something boring. Boring is good.",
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
            extra: stack.id === PICK_FOR_ME_ID ? null : stackExtra(stack),
          })),
          value: ctx.state.stack,
          onChange: (stack) => ctx.update({ stack }),
          variant: "wide",
          cardClass: "card--stack",
          labelInTop: true,
        }),
      );
    },
  },
  {
    name: "Not building",
    sections: ["Out of scope"],
    title: "What are you not building yet?",
    hint: "AIs overbuild. Telling it what not to build saves you hours.",
    isDone: (state) => state.notBuild.length + state.customNotBuild.length > 0,
    render: (ctx) =>
      group(
        chipGroup({
          legend: "Leave these out of version one",
          help: "Each one is a whole project on its own. You can add it later.",
          options: NOT_BUILD.map((item) => ({
            id: item.id,
            label: item.label,
            description: item.description,
          })),
          values: ctx.state.notBuild,
          onChange: (notBuild) => ctx.update({ notBuild }),
        }),
        ownItems({
          label: "Add your own",
          placeholder: "For example: Comments on posts",
          items: ctx.state.customNotBuild,
          onChange: (customNotBuild) => ctx.update({ customNotBuild }),
          announce: ctx.announce,
        }),
        h("hr", { class: "divider" }),
        textField({
          label: "Project name (optional)",
          help: "Used as the title of the spec and the file name when you download it.",
          name: "project-name",
          maxLength: LIMITS.projectName,
          value: ctx.state.projectName,
          placeholder: "For example: Flatmate Chores",
          onInput: (projectName) => ctx.update({ projectName }),
        }),
      ),
  },
];
