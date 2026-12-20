import { describe, expect, it } from "vitest";
import {
  APP_TYPES,
  AUDIENCES,
  CUSTOM_STACK_ID,
  ENTITIES,
  getPage,
  NOT_BUILD,
  PAGES,
  PICK_FOR_ME_ID,
  STACKS,
} from "../src/data";
import { escapeCell, generateAgentsMd, generateSpec, TARGETS, type Target, TIP_LINE } from "../src/generator";
import { applyAppType, type CustomAccess, type CustomPage, defaultState, type SpecState } from "../src/state";

/** A state with nothing picked except an app type and its suggestions. */
function stateFor(appTypeId: string, overrides: Partial<SpecState> = {}): SpecState {
  return { ...applyAppType(defaultState(), appTypeId), ...overrides };
}

/** A state that fills every section, so each one has something to say. */
function page(name: string, does = "", access: CustomAccess = "signed-in"): CustomPage {
  return { name, does, access };
}

function fullState(overrides: Partial<SpecState> = {}): SpecState {
  return stateFor("web-app", {
    idea: "a habit tracker for students",
    audience: ["students"],
    customPages: [{ name: "Streaks", does: "", access: "signed-in" }],
    customEntities: [{ name: "Reminder", fields: "" }],
    customNotBuild: [{ name: "dark mode", note: "" }],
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
  "Build plan",
  "Non-negotiables",
  "Definition of done (v1)",
];

/** Everything except the Build plan, which Lovable and Bolt don't get. */
const UI_FIRST_SECTIONS = ALL_SECTIONS.filter((title) => title !== "Build plan");

/** The `- **T3: Name.** ...` lines of the Build plan. */
function tasks(markdown: string): string[] {
  return sectionBody(markdown, "Build plan")
    .split("\n")
    .filter((line) => /^- \*\*T\d+: /.test(line));
}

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
      "Build plan",
      "Non-negotiables",
      "Definition of done (v1)",
    ]);
    expect(output).toContain("ask me for one in your first questions");
  });

  it("shows a custom page even when no catalogue page is ticked", () => {
    const output = generateSpec(fullState({ pages: [], customPages: [page("Streaks")] }));
    expect(headings(output)).toContain("Pages");
    expect(output).toContain("| Streaks | Signed-in users |");
    expect(tasks(output).join("\n")).toContain("Propose what goes here and ask me.");
  });

  it("shows a custom entity even when no catalogue entity is ticked", () => {
    const output = generateSpec(
      fullState({ entities: [], customEntities: [{ name: "Reminder", fields: "" }] }),
    );
    expect(sectionBody(output, "Data model")).toContain(
      "- **Reminder**\n  - Fields: propose a minimal set and ask me",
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
    expect(tasks(output).join("\n")).toContain("user A cannot read or change user B's data");
  });

  it("drops the access test from the security pass when there are no accounts", () => {
    const output = generateSpec(fullState({ accountMode: "none", entities: ["item"] }));
    const security = tasks(output).find((task) => task.includes("Security pass")) ?? "";
    expect(security).toContain("`npx vibepatrol` shows no high findings");
    expect(security).not.toContain("user A");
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

  it("keeps the definition of done short and checkable, without repeating the build plan", () => {
    const done = sectionBody(generateSpec(fullState({ pages: ["dashboard"] })), "Definition of done (v1)");
    expect(done).toContain("- [ ] Every task in the Build plan is done.");
    expect(done).toContain("- [ ] Lint, typecheck and tests pass, and the tests cover");
    expect(done).toContain("- [ ] It's deployed and works at a public URL.");
    expect(done).toContain("- [ ] Nothing from Out of scope for v1 was built.");
    expect(done).not.toContain("**Dashboard**");
    for (const line of done.split("\n").filter((l) => l.startsWith("- "))) expect(line).toMatch(/^- \[ \] /);
  });

  it("calls them endpoints for an API", () => {
    const output = generateSpec(stateFor("api"));
    expect(headings(output)).toContain("Endpoints");
    expect(headings(output)).not.toContain("Pages");
    expect(output).toContain("| Endpoint | Who can see it |");
    expect(output).toContain("the health check returns 200");
  });

  it("uses platform-specific wording for mobile apps and extensions", () => {
    expect(generateSpec(stateFor("mobile-app"))).toContain("run it on a real phone");
    expect(generateSpec(stateFor("browser-extension"))).toContain("load it as an unpacked extension");
  });
});

describe("build plan", () => {
  it("numbers tasks T1, T2 ... in order: setup, skeleton, one per page, security, deploy", () => {
    const state = fullState({ pages: ["landing", "dashboard"] });
    const list = tasks(generateSpec(state));
    expect(
      list.map((task) =>
        task
          .match(/^- \*\*(T\d+): ([^.]+)\./)
          ?.slice(1, 3)
          .join(" "),
      ),
    ).toEqual([
      "T1 Project setup",
      "T2 Walking skeleton",
      "T3 Home",
      "T4 Dashboard",
      "T5 Streaks",
      "T6 Security pass",
      "T7 Deploy",
    ]);
    for (const task of list) expect(task).toMatch(/Done when: .+/);
  });

  it("tells the agent to do one task at a time", () => {
    expect(sectionBody(generateSpec(fullState()), "Build plan")).toContain(
      "Do one task at a time. I'll say which one.",
    );
  });

  it("sets up the repo with SPEC.md, TODO.md, a pointer file, commands, .env.example and .gitignore", () => {
    const setup = tasks(generateSpec(fullState()))[0] ?? "";
    for (const text of [
      "SPEC.md",
      "TODO.md",
      "run, lint, typecheck, test and build",
      ".env.example",
      ".gitignore",
    ])
      expect(setup).toContain(text);
  });

  it("states each page's purpose once: in its task, not in the Pages table", () => {
    const output = generateSpec(fullState({ pages: ["landing"] }));
    const purpose = "Explains what it does in one screen and points people to the main action.";
    expect(output.split(purpose).length - 1).toBe(1);
    expect(tasks(output).join("\n")).toContain(
      `T3: Home.** ${purpose} Done when: ${getPage("landing")?.doneWhen}.`,
    );
    expect(sectionBody(output, "Pages")).toContain("| Page | Who can see it |");
  });

  it("covers loading, empty and error states once, and only where a page loads data", () => {
    const withData = sectionBody(generateSpec(fullState()), "Build plan");
    expect(withData).toContain("loading, empty and error states");
    expect(sectionBody(generateSpec(fullState()), "Non-negotiables")).not.toContain(
      "loading, empty and error",
    );
    const noData = sectionBody(generateSpec(fullState({ entities: [], customEntities: [] })), "Build plan");
    expect(noData).not.toContain("loading, empty and error states");
  });

  it("adds a core features task when there are no pages", () => {
    const list = tasks(generateSpec(fullState({ pages: [], customPages: [] })));
    expect(list.map((task) => task.split("**")[1])).toEqual([
      "T1: Project setup.",
      "T2: Walking skeleton.",
      "T3: Core features.",
      "T4: Security pass.",
      "T5: Deploy.",
    ]);
  });

  it("is left out for Lovable and Bolt", () => {
    for (const target of ["lovable", "bolt"] as const) {
      const output = generateSpec(fullState(), target);
      expect(headings(output)).toEqual(UI_FIRST_SECTIONS);
      expect(output).not.toContain("T1:");
    }
  });

  it("uses the stack's hosting for the skeleton, and the API health check for an API", () => {
    expect(tasks(generateSpec(fullState()))[1]).toContain("deploy it to Vercel");
    expect(tasks(generateSpec(stateFor("api")))[1]).toContain("see the health check return 200");
  });
});

describe("how to work", () => {
  const body = sectionBody(generateSpec(fullState()), "How to work");

  it("is the loop: ask, list files, smallest change, checks, stop for review, TODO.md, stuck rule", () => {
    expect(body).toContain("Before T1, ask me up to 5 clarifying questions");
    expect(body).toContain("list the files you'll touch and wait for my OK");
    expect(body).toContain("plan mode");
    expect(body).toContain("smallest change that finishes the task");
    expect(body).toContain("Run lint, typecheck, tests and the app");
    expect(body).toContain("Summarise the diff and stop");
    expect(body).toContain("Keep TODO.md up to date");
    expect(body).toContain("fresh session for each task");
    expect(body).toContain("If the same error comes back twice, stop");
  });

  it("no longer carries steps that now live in the Build plan or Definition of done", () => {
    expect(body).not.toContain("README");
    expect(body).not.toContain("small commits");
    expect(body).not.toContain("walking skeleton");
    expect(body).not.toContain("Write tests");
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
        expect(found.includes("Build plan")).toBe(!["lovable", "bolt"].includes(target.id));
        // Each heading appears once and has content under it.
        expect(new Set(found).size).toBe(found.length);
        for (const title of found) expect(sectionBody(output, title).trim()).not.toBe("");

        // No rendering leftovers.
        expect(output).not.toMatch(/\bundefined\b|\bnull\b|\[object Object\]|\bNaN\b/);
        expect(output).not.toMatch(/\n{3,}/);
        expect(output).not.toMatch(/[ \t]+\n/);
        expect(output).not.toMatch(/[\u2013\u2014]/);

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

  it("asks coding agents to save the spec as SPEC.md in the repo, with a short pointer file", () => {
    const pointers: [Target, string][] = [
      ["generic", "AGENTS.md"],
      ["claude-code", "AGENTS.md"],
      ["codex", "AGENTS.md"],
      ["cursor", "AGENTS.md"],
    ];
    for (const [target, file] of pointers) {
      const setup = tasks(spec(target))[0] ?? "";
      expect(setup).toContain("saved as SPEC.md (so every new session starts from it), plus a TODO.md and");
      expect(setup).toContain(`a short ${file} that points to both`);
    }
    expect(tasks(spec("codex"))[0]).not.toContain("CLAUDE.md");
  });

  it("has Claude Code import AGENTS.md from CLAUDE.md, and no other target mention it", () => {
    expect(tasks(spec("claude-code"))[0]).toContain("CLAUDE.md that starts with the line `@AGENTS.md`");
    for (const target of ["generic", "codex", "cursor"] as const)
      expect(tasks(spec(target))[0]).not.toContain("@AGENTS.md");
  });

  it("makes the Deploy task deploy and check the live URL", () => {
    const list = tasks(spec("generic"));
    const deploy = list[list.length - 1] ?? "";
    expect(deploy).toContain("Deploy v1 to Vercel");
    expect(deploy).toContain("the live URL loads and the main flow works there");
  });

  it("makes a static site's skeleton one page at the live URL, with no record", () => {
    const skeleton = tasks(generateSpec(stateFor("portfolio", { entities: ["showcase"] })))[1] ?? "";
    expect(skeleton).toContain("I can open one page at the live URL");
    expect(skeleton).not.toContain("save one record");
  });

  it("adds endpoint, key auth and usage tasks for an API", () => {
    const list = tasks(generateSpec(stateFor("api")));
    const text = list.join("\n");
    expect(text).toContain("API key auth");
    expect(text).toContain("Item endpoints");
    expect(text).toContain("Usage recording");
    expect(text).toContain("a request with no key or a wrong key gets 401");
    const names = list.map((task) => task.split("**")[1]?.replace(/^T\d+: /, ""));
    expect(names.indexOf("Item endpoints.")).toBeGreaterThan(names.indexOf("Health check."));
  });

  it("words the list view check without accounts", () => {
    expect(getPage("list")?.doneWhen).not.toContain("account");
  });

  it("no longer asks for PLAN.md: the Build plan replaces it", () => {
    for (const target of TARGETS) expect(spec(target.id)).not.toContain("PLAN.md");
  });

  it("offers Grok Build the old Cursor rule file as an alternative", () => {
    const setup = tasks(spec("cursor"))[0] ?? "";
    expect(setup).toContain(".cursor/rules/spec.mdc");
    expect(setup).toContain("alwaysApply: true");
    expect(spec("generic")).not.toContain(".cursor/rules");
  });

  it("keeps the generic target neutral", () => {
    const output = spec("generic");
    expect(output).not.toContain("CLAUDE.md");
    expect(output).not.toContain(".cursor/rules");
    expect(sectionBody(output, "How to work")).toContain("ask me up to 5 clarifying questions");
  });

  it("has the six targets, with Grok Build keeping the id cursor", () => {
    expect(TARGETS.map((t) => t.id)).toEqual([
      "generic",
      "claude-code",
      "codex",
      "cursor",
      "lovable",
      "bolt",
    ]);
    expect(TARGETS.map((t) => t.label)).toEqual([
      "Any AI",
      "Claude Code",
      "Codex",
      "Grok Build",
      "Lovable",
      "Bolt",
    ]);
  });

  it("makes Lovable and Bolt UI-first and shorter, but keeps the non-negotiables", () => {
    for (const target of ["lovable", "bolt"] as const) {
      const output = spec(target);
      expect(output).toContain("Build the screens with placeholder data");
      expect(output).toContain("ask me up to 3 questions");
      expect(output).not.toContain("up to 5 clarifying questions");
      expect(output).toContain("suggest the closest option you support");
      expect(headings(output)).toContain("Non-negotiables");
      expect(sectionBody(output, "Non-negotiables")).toContain("Never put secrets");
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
        customPages: [page("   Streaks   "), page("  ")],
        customNotBuild: [{ name: "  dark   mode ", note: "" }],
      }),
    );
    expect(output.startsWith("# Habitly: build spec\n")).toBe(true);
    expect(output).toContain("A habit tracker for students.");
    expect(output).toContain("| Streaks |");
    expect(output).toContain("- Dark mode.");
    expect(output).not.toContain("|  |");
  });

  it("escapes pipes in table cells so user text can't break the table", () => {
    const output = generateSpec(fullState({ pages: [], customPages: [page("Billing | invoices")] }));
    expect(output).toContain("| Billing \\| invoices | Signed-in users |");
    const row = output.split("\n").find((line) => line.startsWith("| Billing"));
    expect(row && unescapedPipes(row)).toBe(3);
    const lovable = generateSpec(
      fullState({ pages: [], customPages: [page("Billing | invoices")] }),
      "lovable",
    );
    const lovableRow = lovable.split("\n").find((line) => line.startsWith("| Billing"));
    expect(lovableRow && unescapedPipes(lovableRow)).toBe(4);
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
  const lineCount = (text: string) => text.trimEnd().split("\n").length;

  it("follows the AGENTS.md shape: read first, stack, commands, how to work, rules, scope, done, unsure", () => {
    const output = generateAgentsMd(fullState());
    expect(
      output.startsWith(
        "# AGENTS.md: Habitly\n\nStanding rules for AI coding agents working on Habitly, a web app.",
      ),
    ).toBe(true);
    expect(headings(output)).toEqual([
      "Read first",
      "Stack",
      "Commands",
      "How to work",
      "Rules",
      "Scope",
      "Done when",
      "When unsure",
    ]);
    expect(sectionBody(output, "Read first")).toContain("SPEC.md");
    expect(sectionBody(output, "Read first")).toContain("TODO.md");
  });

  it("keeps pages, data and the build plan in SPEC.md, not here", () => {
    const output = generateAgentsMd(fullState());
    expect(output).not.toContain("## Pages");
    expect(output).not.toContain("## Data model");
    expect(output).not.toContain("T1");
    expect(output).not.toContain("Streaks");
    expect(output).not.toContain(TIP_LINE);
  });

  it("puts the out-of-scope list on one line", () => {
    const scope = sectionBody(generateAgentsMd(fullState()), "Scope").trim();
    expect(scope.split("\n")).toHaveLength(1);
    expect(scope).toContain("Build only the current task. Out of scope for v1: Payments");
    expect(scope).not.toContain("ai features");
    expect(scope).toContain("dark mode.");
  });

  it("says so when nothing is out of scope", () => {
    const scope = sectionBody(generateAgentsMd(fullState({ notBuild: [], customNotBuild: [] })), "Scope");
    expect(scope).toContain("Only build what SPEC.md describes; ask before adding anything else.");
  });

  it("lists default commands for the stack, marked as updatable", () => {
    const commands = sectionBody(generateAgentsMd(fullState()), "Commands");
    expect(commands).toContain("Update these if they differ.");
    expect(commands).toContain("| Run | `npm run dev` |");
    expect(commands).toContain("| Typecheck | `npm run typecheck` |");
  });

  it("leaves out commands a stack doesn't have", () => {
    const commands = sectionBody(generateAgentsMd(fullState({ stack: "streamlit" })), "Commands");
    expect(commands).toContain("| Run | `streamlit run app.py` |");
    expect(commands).not.toContain("Typecheck");
    expect(commands).not.toContain("Build");
  });

  it("keeps at most five rules, secrets first", () => {
    const rules = sectionBody(generateAgentsMd(fullState()), "Rules")
      .split("\n")
      .filter((line) => line.startsWith("- "));
    expect(rules.length).toBeGreaterThan(0);
    expect(rules.length).toBeLessThanOrEqual(5);
    expect(rules[0]).toContain("Never put secrets");
  });

  it("records that the stack and commands aren't chosen yet for pick-for-me", () => {
    const output = generateAgentsMd(fullState({ stack: PICK_FOR_ME_ID }));
    expect(sectionBody(output, "Stack")).toContain("Not chosen yet.");
    expect(sectionBody(output, "Stack")).toContain("record it here");
    expect(sectionBody(output, "Commands")).toContain("Not set yet.");
  });

  it("describes a chosen stack in one paragraph", () => {
    const stack = sectionBody(generateAgentsMd(fullState()), "Stack").trim();
    expect(stack.split("\n")).toHaveLength(1);
    expect(stack).toContain("Next.js + Supabase.");
    expect(stack).toContain("Hosting: Vercel.");
  });

  it("adds the tip only when asked", () => {
    expect(generateAgentsMd(fullState(), { includeTip: true })).toContain(TIP_LINE);
    expect(generateAgentsMd(fullState())).not.toContain(TIP_LINE);
  });

  it("uses a plain title without a project name", () => {
    expect(generateAgentsMd(defaultState()).startsWith("# AGENTS.md\n\n")).toBe(true);
  });

  it("works for every app type, under 60 lines", () => {
    for (const appType of APP_TYPES) {
      const output = generateAgentsMd(stateFor(appType.id));
      expect(output).toContain(appType.noun);
      expect(output).not.toMatch(/\bundefined\b|\bnull\b|\n{3,}/);
      expect(output).not.toContain("PLAN.md");
      expect(output).not.toMatch(/[\u2013\u2014]/);
      expect(lineCount(output)).toBeLessThan(60);
    }
  });

  it("stays under 60 lines for the largest possible selection, on every stack", () => {
    for (const stack of STACKS) {
      for (const appType of APP_TYPES) {
        const state = stateFor(appType.id, {
          stack: stack.id,
          accountMode: "roles",
          idea: "x".repeat(300),
          projectName: "A very long project name indeed",
          audience: AUDIENCES.map((a) => a.id),
          pages: PAGES.map((p) => p.id),
          entities: ENTITIES.map((e) => e.id),
          notBuild: NOT_BUILD.map((n) => n.id),
          customPages: Array.from({ length: 20 }, (_, i) => page(`Page ${i}`, "d".repeat(200))),
          customEntities: Array.from({ length: 20 }, (_, i) => ({
            name: `Thing ${i}`,
            fields: "f".repeat(200),
          })),
          suggestPages: true,
          suggestData: true,
          customStack: { frontend: "a", backend: "b", database: "c", auth: "d", hosting: "e" },
          customNotBuild: Array.from({ length: 20 }, (_, i) => ({
            name: `Extra ${i}`,
            note: "n".repeat(200),
          })),
        });
        expect(lineCount(generateAgentsMd(state, { includeTip: true }))).toBeLessThan(60);
      }
    }
  });
});

describe("Lovable and Bolt keep the UI-first flow", () => {
  it("keeps the purpose column and a per-page definition of done, with no build plan or SPEC.md", () => {
    const output = generateSpec(fullState({ pages: ["dashboard"] }), "lovable");
    expect(output).toContain("| Page | Purpose | Who can see it |");
    expect(output).toContain("- [ ] **Dashboard**:");
    expect(output).toContain("- [ ] **Streaks** works as we agreed.");
    expect(output).not.toContain("SPEC.md");
    expect(output).not.toContain("TODO.md");
    expect(sectionBody(output, "Non-negotiables")).toContain("loading, empty and error states");
  });
});

describe("custom pages, data and notes with details", () => {
  it("uses does in the table, the build task and Done when, and maps access to who-can-see wording", () => {
    const state = fullState({
      pages: [],
      accountMode: "roles",
      customPages: [
        page("Streaks", "Shows my current streak.", "everyone"),
        page("Insights", "Charts my week", "signed-in"),
        page("Moderation", "Lets admins hide posts", "admin"),
      ],
    });
    const output = generateSpec(state);
    expect(output).toContain("| Streaks | Everyone |");
    expect(output).toContain("| Insights | Signed-in users |");
    expect(output).toContain("| Moderation | Admins only |");
    const list = tasks(output).join("\n");
    expect(list).toContain("Shows my current streak.");
    expect(list).toContain("Done when: Shows my current streak, checked by clicking through it.");
    expect(list).toContain("Done when: Charts my week, checked by clicking through it.");
    const lovable = generateSpec(state, "lovable");
    expect(lovable).toContain("| Streaks | Shows my current streak. | Everyone |");
    expect(lovable).toContain("- [ ] **Insights**: Charts my week.");
  });

  it("says Only me for admin pages when there is no roles model, and Everyone when there are no accounts", () => {
    const admin = generateSpec(
      fullState({ pages: [], accountMode: "single", customPages: [page("X", "d", "admin")] }),
    );
    expect(admin).toContain("| X | Only me (the owner) |");
    const none = generateSpec(
      fullState({ pages: [], accountMode: "none", customPages: [page("X", "d", "signed-in")] }),
    );
    expect(none).toContain("| X | Everyone |");
  });

  it("lists fields for custom data, and notes for Not now items", () => {
    const output = generateSpec(
      fullState({
        customEntities: [{ name: "Habit", fields: "title, due date, done." }],
        customNotBuild: [
          { name: "Payments", note: "Add them after launch" },
          { name: "Dark mode", note: "" },
        ],
      }),
    );
    expect(sectionBody(output, "Data model")).toContain("- **Habit**\n  - Fields: title, due date, done");
    const scope = sectionBody(output, "Out of scope for v1");
    expect(scope).toContain("- **Payments**: Add them after launch.");
    expect(scope).toContain("- Dark mode.");
  });
});

describe("suggest what I missed", () => {
  const stepOne = (output: string): string =>
    sectionBody(output, "How to work")
      .split("\n")
      .find((line) => line.startsWith("1. ")) ?? "";

  it("adds nothing when both switches are off", () => {
    const output = generateSpec(fullState());
    expect(output).not.toContain("I may have missed");
  });

  it("adds one sentence to the questions step for pages, data, or both", () => {
    const pages = stepOne(generateSpec(fullState({ suggestPages: true })));
    expect(pages).toContain(
      "Also suggest up to 3 pages I may have missed, one line each with why. Don't add them until I agree.",
    );
    const data = stepOne(generateSpec(fullState({ suggestData: true })));
    expect(data).toContain("Also suggest up to 3 data types I may have missed");
    const both = stepOne(generateSpec(fullState({ suggestPages: true, suggestData: true })));
    expect(both).toContain(
      "Also suggest up to 3 pages and up to 3 data types I may have missed, one line each with why.",
    );
    expect(both.match(/Also suggest/g)).toHaveLength(1);
    expect(both).toContain("ask me up to 5 clarifying questions");
  });

  it("does the same for Lovable and Bolt", () => {
    for (const target of ["lovable", "bolt"] as const) {
      const step = stepOne(generateSpec(fullState({ suggestPages: true, suggestData: true }), target));
      expect(step).toContain("ask me up to 3 questions");
      expect(step).toContain("Also suggest up to 3 pages and up to 3 data types I may have missed");
    }
  });

  it("says endpoints for an API", () => {
    const step = stepOne(generateSpec(stateFor("api", { suggestPages: true })));
    expect(step).toContain("up to 3 endpoints");
  });
});

describe("Choose my own stack", () => {
  const own = {
    frontend: "SvelteKit",
    backend: "Hono",
    database: "SQLite",
    auth: "Lucia",
    hosting: "Fly.io",
  };

  it("renders the five parts in the stack table with the exactly-this-stack rule", () => {
    const output = generateSpec(
      fullState({ stack: CUSTOM_STACK_ID, customStack: own, accountMode: "single" }),
    );
    const stack = sectionBody(output, "Stack");
    expect(stack).toContain("Use exactly this stack (my own choices).");
    expect(stack).toContain("| Frontend | SvelteKit |");
    expect(stack).toContain("| Backend | Hono |");
    expect(stack).toContain("| Database | SQLite |");
    expect(stack).toContain("| Auth | Lucia |");
    expect(stack).toContain("| Hosting | Fly.io |");
  });

  it("turns empty parts into a suggest-and-ask line, and drops auth when there are no accounts", () => {
    const output = generateSpec(
      fullState({
        stack: CUSTOM_STACK_ID,
        customStack: { ...own, database: "", auth: "" },
        accountMode: "none",
      }),
    );
    const stack = sectionBody(output, "Stack");
    expect(stack).toContain("| Database | Your choice: suggest one and ask me |");
    expect(stack).toContain("| Auth | None (no accounts in v1) |");
    expect(output).toContain("deploy it to Fly.io");
  });

  it("puts the parts and generic commands in AGENTS.md, marked as defaults to update", () => {
    const agents = generateAgentsMd(fullState({ stack: CUSTOM_STACK_ID, customStack: own }));
    expect(agents).toContain(
      "Frontend: SvelteKit. Backend: Hono. Database: SQLite. Auth: Lucia. Hosting: Fly.io.",
    );
    expect(agents).toContain("Generic defaults, not tied to your tools. Update these to match your stack.");
    expect(agents).toContain("| Run | `npm run dev` |");
  });

  it("escapes pipes in custom stack parts", () => {
    const output = generateSpec(
      fullState({ stack: CUSTOM_STACK_ID, customStack: { ...own, frontend: "A | B" } }),
    );
    expect(output).toContain("| Frontend | A \\| B |");
  });
});
