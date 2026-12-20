import { describe, expect, it } from "vitest";
import { APP_TYPES, CUSTOM_STACK_ID } from "../src/data";
import { generateSpec, TARGETS } from "../src/generator";
import { applyAppType, defaultState, type SpecState } from "../src/state";
import { specFilename } from "../src/ui/files";

function stateFor(id: string, overrides: Partial<SpecState> = {}): SpecState {
  return { ...applyAppType(defaultState(), id), ...overrides };
}

describe("every preset reads consistently", () => {
  for (const appType of APP_TYPES) {
    for (const target of TARGETS) {
      it(`${appType.id} / ${target.id}`, () => {
        const output = generateSpec(stateFor(appType.id), target.id);
        const lower = output.toLowerCase();

        if (appType.accountMode === "none") {
          // No accounts: no page check may ask for signing in or an account.
          const plan = output.slice(output.indexOf("## Build plan"));
          if (output.includes("## Build plan")) expect(plan).not.toMatch(/sign(ed)?[ -](up|in|out)|account/i);
          expect(output).not.toMatch(/sent to sign in|signed-out visitor/i);
        }

        if (appType.inviteOnly) {
          expect(lower).toContain("no public sign-up");
          expect(lower).not.toContain("i can sign up");
          expect(lower).not.toContain("create an account");
          expect(output).not.toContain("Sign up and sign in");
        }

        if (appType.platform === "api") {
          // An API is itself the public API, and its examples include a webhook receiver.
          expect(output).not.toContain("No API for other developers");
          expect(output).not.toMatch(/no webhooks/i);
        }
      });
    }
  }

  it("keeps sign-up wording for apps where anyone can sign up", () => {
    expect(generateSpec(stateFor("web-app"), "claude-code")).toContain("I can sign up, sign out");
  });
});

describe("hosting wording", () => {
  it("never leaks the custom stack placeholder into the deploy sentence", () => {
    const state = stateFor("web-app", { stack: CUSTOM_STACK_ID });
    for (const target of TARGETS) {
      const output = generateSpec(state, target.id);
      expect(output).not.toMatch(/deploy(ed)? (it )?to Your choice/i);
    }
    expect(generateSpec(state, "generic")).toContain("a host you suggest and I approve");
  });
});

describe("download filename", () => {
  it("is SPEC.md for every coding target, whatever the project is called", () => {
    for (const target of ["generic", "claude-code", "codex", "cursor"]) {
      expect(specFilename(target, "")).toBe("SPEC.md");
      expect(specFilename(target, "My Cool App")).toBe("SPEC.md");
    }
  });

  it("keeps a project-based name for Lovable and Bolt", () => {
    expect(specFilename("lovable", "My Cool App")).toBe("my-cool-app-spec.md");
    expect(specFilename("bolt", "")).toBe("spec.md");
  });

  it("matches what the spec itself tells coding targets to save", () => {
    expect(generateSpec(stateFor("web-app"), "claude-code")).toContain("saved as SPEC.md");
    expect(generateSpec(stateFor("web-app"), "lovable")).not.toContain("SPEC.md");
  });
});
