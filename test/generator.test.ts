import { describe, expect, it } from "vitest";
import { APP_TYPES, getAppType, PICK_FOR_ME_ID } from "../src/data";
import { escapeCell, generateAgentsMd, generateSpec, TARGETS, type Target, TIP_LINE } from "../src/generator";
import { applyAppType, defaultState, type SpecState } from "../src/state";

/** A state with nothing picked except an app type and its suggestions. */
function stateFor(appTypeId: string, overrides: Partial<SpecState> = {}): SpecState {
  return { ...applyAppType(defaultState(), appTypeId), ...overrides };
}

/** A state that fills every section, so each one has something to say. */
function fullState(overrides: Partial<SpecState> = {}): SpecState {
  return stateFor("web-app", {
    idea: "a habit tracker for students",
    audience: ["students"],
    customPages: ["Streaks"],
    customEntities: ["Reminder"],
    customNotBuild: ["dark mode"],
    projectName: "Habitly",
    ...overrides,
  });
}

/** The `## ` headings, in order. */
function headings(markdown: string): string[] {
  return markdown
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => line.slice(3));
}

/** The body of one `## ` section, up to the next heading or the footer rule. */
function sectionBody(markdown: string, title: string): string {
  const start = markdown.indexOf(`## ${title}\n`);
  if (start === -1) return "";
  const rest = markdown.slice(start + title.length + 4);
  const end = rest.search(/\n(## |---\n)/);
  return end === -1 ? rest : rest.slice(0, end);
}

/** Counts the column separators in a table row, ignoring escaped pipes. */
function unescapedPipes(row: string): number {
  return row.replace(/\\\\/g, "").replace(/\\\|/g, "").split("|").length - 1;
}

const ALL_SECTIONS = [
  "Product",
  "Pages",
  "Data model",
  "Stack",
  "Out of scope for v1",
  "How to work",
  "Non-negotiables",
  "Definition of done (v1)",
];

describe("generateSpec sections", () => {
  it("includes every section, in order, when every step has content", () => {
    const output = generateSpec(fullState());
    expect(output.startsWith("# Habitly: build spec\n\nYou're helping me build Habitly, a web app.")).toBe(
      true,
    );
    expect(headings(output)).toEqual(ALL_SECTIONS);
    expect(output).toContain(`---\n\n${TIP_LINE}`);
  });

  it("leaves out Pages, Data model and Out of scope when they have nothing in them", () => {
    const output = generateSpec(fullState({ pages: [], customPages: [], entities: [], customEntities: [] }));
    expect(headings(output)).not.toContain("Pages");
    expect(headings(output)).not.toContain("Data model");

    const noScope = generateSpec(fullState({ notBuild: [], customNotBuild: [] }));
    expect(headings(noScope)).not.toContain("Out of scope for v1");
    expect(noScope).not.toContain("Nothing from Out of scope for v1 was built.");
  });

  it("still produces the always-on sections from a blank state", () => {
    const output = generateSpec(defaultState());
    expect(output.startsWith("# Build spec\n\nYou're helping me build a new app.")).toBe(true);
    expect(headings(output)).toEqual([
      "Product",
      "Stack",
      "How to work",
      "Non-negotiables",
      "Definition of done (v1)",
    ]);
    expect(output).toContain("ask me for one in your first questions");
  });

  it("shows a custom page even when no catalogue page is ticked", () => {
    const output = generateSpec(fullState({ pages: [], customPages: ["Streaks"] }));
    expect(headings(output)).toContain("Pages");
    expect(output).toContain("| Streaks | My own addition: propose what goes here in your plan. | Ask me |");
  });

  it("shows a custom entity even when no catalogue entity is ticked", () => {
    const output = generateSpec(fullState({ entities: [], customEntities: ["Reminder"] }));
    expect(sectionBody(output, "Data model")).toContain(
      "- **Reminder**\n  - Fields: propose a minimal set in your plan.",
    );
  });

  it("lists the audience and the account model in Product", () => {
    const product = sectionBody(generateSpec(fullState()), "Product");
    expect(product).toContain("A habit tracker for students.");
    expect(product).toContain("**Who it's for:**");
    expect(product).toContain("- Students:");
    expect(product).toContain("**Accounts:**");
  });

  it("renders relationships only when both entities are picked", () => {
    const both = sectionBody(generateSpec(fullState({ entities: ["project", "task"] })), "Data model");
    expect(both).toContain("Belongs to a Project (`project_id`).");
    expect(both).toContain("Has many: Task.");
    expect(both).toContain("Belongs to the user who created it (`owner_id`).");

    const taskOnly = sectionBody(generateSpec(fullState({ entities: ["task"] })), "Data model");
    expect(taskOnly).not.toContain("project_id");
  });

  it("drops ownership and the access-control rule when there are no accounts", () => {
    const output = generateSpec(fullState({ accountMode: "none", entities: ["item"] }));
    expect(output).not.toContain("owner_id");
    expect(output).not.toContain("Row Level Security");
    expect(output).not.toContain("one user can't read or change another user's data");
    expect(sectionBody(output, "Stack")).toContain("| Auth | None (no accounts in v1) |");
  });

  it("adds the per-user access rule from the stack when there are accounts and data", () => {
    const output = generateSpec(fullState({ entities: ["item"] }));
    expect(sectionBody(output, "Non-negotiables")).toContain("Row Level Security");
    expect(output).toContain("A test proves that one user can't read or change another user's data.");
  });

  it("adds the file upload rule only when files are stored", () => {
    expect(generateSpec(fullState({ entities: ["item", "file"] }))).toContain("Check file type and size");
    expect(generateSpec(fullState({ entities: ["item"] }))).not.toContain("Check file type and size");
  });

  it("uses the exact stack table for a chosen stack", () => {
    const stack = sectionBody(generateSpec(fullState()), "Stack");
    expect(stack).toContain("Use exactly this stack (Next.js + Supabase).");
    expect(stack).toContain("| Part | Choice |");
    for (const part of ["Frontend", "Backend", "Database", "Auth", "Hosting"]) {
      expect(stack).toContain(`| ${part} |`);
    }
  });

  it("asks the AI to pick and justify a stack for pick-for-me", () => {
    const stack = sectionBody(generateSpec(fullState({ stack: PICK_FOR_ME_ID })), "Stack");
    expect(stack).toContain("I haven't picked a stack.");
    expect(stack).toContain("justify it in 3 lines, then wait for my OK");
    expect(stack).toContain("If you're unsure, Next.js + Supabase");
    expect(stack).not.toContain("| Part | Choice |");
  });

  it("phrases the out-of-scope list firmly and includes custom items as sentences", () => {
    const scope = sectionBody(generateSpec(fullState()), "Out of scope for v1");
    expect(scope).toContain("Do not build these, even if it seems helpful.");
    expect(scope).toContain("- **Payments**");
    expect(scope).toContain("- Dark mode.");
  });

  it("builds the definition of done from the picked pages", () => {
    const done = sectionBody(generateSpec(fullState({ pages: ["dashboard"] })), "Definition of done (v1)");
    expect(done).toContain("- [ ] **Dashboard**:");
    expect(done).toContain("- [ ] **Streaks** works as we agreed in the plan.");
    expect(done).toContain("- [ ] It's deployed and works at a public URL.");
  });

  it("calls them endpoints for an API", () => {
    const output = generateSpec(stateFor("api"));
    expect(headings(output)).toContain("Endpoints");
    expect(headings(output)).not.toContain("Pages");
    expect(output).toContain("| Endpoint | Purpose | Who can see it |");
    expect(output).toContain("the health check returns 200");
  });

  it("uses platform-specific wording for mobile apps and extensions", () => {
    expect(generateSpec(stateFor("mobile-app"))).toContain("running on a real phone");
    expect(generateSpec(stateFor("browser-extension"))).toContain("loaded as an unpacked extension");
  });
});

describe("generateSpec for every app type and target", () => {
  for (const appType of APP_TYPES) {
    for (const target of TARGETS) {
      it(`${appType.id} / ${target.id}`, () => {
        const output = generateSpec(stateFor(appType.id), target.id);

        expect(output.startsWith("# Build spec\n\nYou're helping me build")).toBe(true);
        expect(output).toContain(appType.noun);
        expect(output.endsWith(`${TIP_LINE}\n`)).toBe(true);

        // Always-on sections are there.
        const found = headings(output);
        for (const title of [
          "Product",
          "Stack",
          "How to work",
          "Non-negotiables",
          "Definition of done (v1)",
        ]) {
          expect(found).toContain(title);
        }
        // Each heading appears once and has content under it.
        expect(new Set(found).size).toBe(found.length);
        for (const title of found) expect(sectionBody(output, title).trim()).not.toBe("");

        // No rendering leftovers.
        expect(output).not.toMatch(/\bundefined\b|\bnull\b|\[object Object\]|\bNaN\b/);
        expect(output).not.toMatch(/\n{3,}/);
        expect(output).not.toMatch(/[ \t]+\n/);
        expect(output).not.toContain("\u2014");

        // Every table row has as many columns as its header.
        const lines = output.split("\n");
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i] ?? "";
          const previous = lines[i - 1] ?? "";
          if (line.startsWith("|") && !previous.startsWith("|")) {
            const columns = unescapedPipes(line);
            for (let j = i + 1; (lines[j] ?? "").startsWith("|"); j++) {
              expect(unescapedPipes(lines[j] ?? "")).toBe(columns);
            }
          }
        }

        // The secrets rule survives every target, including the shorter UI-first ones.
        expect(output).toContain("Never put secrets");
      });
    }
  }
});

describe("target wording", () => {
  const state = fullState();
  const spec = (target: Target) => generateSpec(state, target);

  it("asks Claude Code to plan in PLAN.md and mentions plan mode", () => {
    const output = spec("claude-code");
    expect(output).toContain("PLAN.md");
    expect(output).toContain("plan mode");
    expect(output).toContain("SPEC.md");
    expect(output).toContain("CLAUDE.md");
    expect(output).toContain("Plan before you build");
  });

  it("asks Cursor to save the spec as a project rule or AGENTS.md", () => {
    const output = spec("cursor");
    expect(output).toContain(".cursor/rules/spec.mdc");
    expect(output).toContain("alwaysApply: true");
    expect(output).toContain("AGENTS.md");
    expect(output).not.toContain("PLAN.md");
  });

  it("keeps the generic target neutral", () => {
    const output = spec("generic");
    expect(output).not.toContain("PLAN.md");
    expect(output).not.toContain(".cursor/rules");
    expect(output).not.toContain("CLAUDE.md");
    expect(output).toContain("Ask me up to 5 clarifying questions");
  });

  it("makes Lovable and Bolt UI-first and shorter, but keeps the non-negotiables", () => {
    for (const target of ["lovable", "bolt"] as const) {
      const output = spec(target);
      expect(output).toContain("Build the screens with placeholder data");
      expect(output).toContain("ask me up to 3 questions");
      expect(output).not.toContain("Ask me up to 5 clarifying questions");
      expect(output).toContain("suggest the closest option you support");
      expect(headings(output)).toContain("Non-negotiables");
      expect(sectionBody(output, "Non-negotiables")).toBe(sectionBody(spec("generic"), "Non-negotiables"));
      expect(sectionBody(output, "How to work").length).toBeLessThan(
        sectionBody(spec("generic"), "How to work").length,
      );
    }
    expect(spec("lovable")).toBe(spec("bolt"));
  });

  it("falls back to generic for an unknown target", () => {
    expect(generateSpec(state, "nope" as Target)).toBe(spec("generic"));
  });
});

describe("determinism", () => {
  it("returns the same output every time", () => {
    const state = fullState();
    const first = generateSpec(state, "claude-code");
    for (let i = 0; i < 5; i++) expect(generateSpec(state, "claude-code")).toBe(first);
    expect(generateAgentsMd(state)).toBe(generateAgentsMd(state));
  });

  it("does not depend on the order things were clicked in", () => {
    const state = fullState({ audience: ["students", "just-me"] });
    const shuffled: SpecState = {
      ...state,
      audience: [...state.audience].reverse(),
      pages: [...state.pages].reverse(),
      entities: [...state.entities].reverse(),
      notBuild: [...state.notBuild].reverse(),
    };
    expect(generateSpec(shuffled)).toBe(generateSpec(state));
  });

  it("does not change the state it is given", () => {
    const state = fullState();
    const copy = structuredClone(state);
    generateSpec(state, "cursor");
    generateAgentsMd(state);
    expect(state).toEqual(copy);
  });

  it("ignores unknown ids", () => {
    const state = fullState();
    const withJunk: SpecState = {
      ...state,
      audience: [...state.audience, "nope"],
      pages: [...state.pages, "nope"],
      entities: [...state.entities, "nope"],
      notBuild: [...state.notBuild, "nope"],
    };
    expect(generateSpec(withJunk)).toBe(generateSpec(state));
  });
});

describe("user text", () => {
  it("trims and collapses whitespace in the idea, name and custom items", () => {
    const output = generateSpec(
      fullState({
        idea: "   a habit\n\ntracker   for students  ",
        projectName: "  Habitly  ",
        customPages: ["   Streaks   ", "  "],
        customNotBuild: ["  dark   mode "],
      }),
    );
    expect(output.startsWith("# Habitly: build spec\n")).toBe(true);
    expect(output).toContain("A habit tracker for students.");
    expect(output).toContain("| Streaks |");
    expect(output).toContain("- Dark mode.");
    expect(output).not.toContain("|  |");
  });

  it("escapes pipes in table cells so user text can't break the table", () => {
    const output = generateSpec(fullState({ pages: [], customPages: ["Billing | invoices"] }));
    expect(output).toContain("| Billing \\| invoices | My own addition");
    const row = output.split("\n").find((line) => line.startsWith("| Billing"));
    expect(row && unescapedPipes(row)).toBe(4);
  });

  it("does not crash on missing optional arrays", () => {
    const partial = { ...defaultState(), pages: undefined } as unknown as SpecState;
    expect(() => generateSpec(partial)).not.toThrow();
  });
});

describe("escapeCell", () => {
  it("escapes pipes", () => {
    expect(escapeCell("a|b")).toBe("a\\|b");
    expect(escapeCell("|")).toBe("\\|");
  });

  it("escapes backslashes first, so an escaped pipe can't be undone", () => {
    expect(escapeCell("a\\|b")).toBe("a\\\\\\|b");
    expect(escapeCell("C:\\path")).toBe("C:\\\\path");
  });

  it("collapses whitespace and newlines and trims", () => {
    expect(escapeCell("  one\n two\tthree  ")).toBe("one two three");
  });

  it("leaves plain text alone", () => {
    expect(escapeCell("Sign up and sign in")).toBe("Sign up and sign in");
  });
});

describe("tip line", () => {
  it("is on by default, as the last line after a rule", () => {
    const output = generateSpec(fullState());
    expect(output.endsWith(`\n\n---\n\n${TIP_LINE}\n`)).toBe(true);
  });

  it("can be turned off", () => {
    const output = generateSpec(fullState(), "generic", { includeTip: false });
    expect(output).not.toContain(TIP_LINE);
    expect(output).not.toContain("\n---\n");
    expect(output.endsWith("\n")).toBe(true);
    expect(output.endsWith("\n\n")).toBe(false);
  });

  it("mentions vibepatrol and groundwork", () => {
    expect(TIP_LINE).toContain("npx vibepatrol");
    expect(TIP_LINE).toContain("groundwork");
  });
});

describe("generateAgentsMd", () => {
  it("is shaped as standing instructions with the same spec sections", () => {
    const output = generateAgentsMd(fullState());
    expect(
      output.startsWith(
        "# AGENTS.md: Habitly\n\nInstructions for AI coding agents working on Habitly, a web app.",
      ),
    ).toBe(true);
    expect(headings(output)).toEqual([
      "Product",
      "Pages",
      "Data model",
      "Stack",
      "Out of scope for v1",
      "How to work in this repo",
      "Non-negotiables",
      "Definition of done (v1)",
    ]);
    expect(output).not.toContain("## How to work\n");
    expect(output).toContain("Keep TODO.md up to date");
    expect(output).toContain(getAppType("web-app")?.testFocus ?? "missing");
    expect(output.endsWith(`${TIP_LINE}\n`)).toBe(true);
  });

  it("uses a plain title without a project name", () => {
    expect(generateAgentsMd(defaultState()).startsWith("# AGENTS.md\n\n")).toBe(true);
  });

  it("records that the stack isn't chosen yet for pick-for-me", () => {
    const stack = sectionBody(generateAgentsMd(fullState({ stack: PICK_FOR_ME_ID })), "Stack");
    expect(stack).toContain("Not chosen yet.");
    expect(stack).toContain("record the choice here");
  });

  it("uses the stack table for a chosen stack", () => {
    expect(sectionBody(generateAgentsMd(fullState()), "Stack")).toContain("| Part | Choice |");
  });

  it("can leave out the tip", () => {
    expect(generateAgentsMd(fullState(), { includeTip: false })).not.toContain(TIP_LINE);
  });

  it("works for every app type", () => {
    for (const appType of APP_TYPES) {
      const output = generateAgentsMd(stateFor(appType.id));
      expect(output).toContain(appType.noun);
      expect(output).not.toMatch(/\bundefined\b|\bnull\b|\n{3,}/);
      expect(output).not.toContain("PLAN.md");
    }
  });
});
