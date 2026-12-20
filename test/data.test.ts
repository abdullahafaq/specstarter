import { describe, expect, it } from "vitest";
import {
  ACCOUNT_MODES,
  APP_TYPES,
  AUDIENCES,
  allOptions,
  appliesTo,
  CUSTOM_STACK_ID,
  ENTITIES,
  getAppType,
  getEntity,
  getNotBuild,
  getPage,
  getStack,
  NOT_BUILD,
  optionsFor,
  PAGES,
  PICK_FOR_ME_ID,
  STACKS,
} from "../src/data";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const catalogues: [string, readonly { id: string }[]][] = [
  ["APP_TYPES", APP_TYPES],
  ["AUDIENCES", AUDIENCES],
  ["ACCOUNT_MODES", ACCOUNT_MODES],
  ["PAGES", PAGES],
  ["ENTITIES", ENTITIES],
  ["STACKS", STACKS],
  ["NOT_BUILD", NOT_BUILD],
];

const appTypeIds = new Set(APP_TYPES.map((appType) => appType.id));

describe("catalogues", () => {
  for (const [name, list] of catalogues) {
    it(`${name} is not empty and has unique kebab-case ids`, () => {
      expect(list.length).toBeGreaterThan(0);
      const ids = list.map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(KEBAB);
    });
  }

  it("has at least 11 app types", () => {
    expect(APP_TYPES.length).toBeGreaterThanOrEqual(11);
  });

  it("has the three account modes", () => {
    expect(ACCOUNT_MODES.map((mode) => mode.id)).toEqual(["none", "single", "roles"]);
  });

  it("gives every page a short, observable doneWhen without dashes", () => {
    for (const page of PAGES) {
      expect(page.doneWhen.trim(), page.id).not.toBe("");
      expect(page.doneWhen.split(/\s+/).length, page.id).toBeLessThanOrEqual(20);
      expect(page.doneWhen, page.id).not.toMatch(/[\u2013\u2014]|\.$/);
    }
  });

  it("gives every real stack default commands, and pick-for-me none", () => {
    for (const stack of STACKS) {
      const commands = Object.values(stack.commands);
      if (stack.id === PICK_FOR_ME_ID) expect(commands).toEqual([]);
      else expect(stack.commands.run?.trim()).toBeTruthy();
      for (const command of commands) expect(command.trim()).not.toBe("");
    }
  });

  it("puts pick-for-me first in the stacks, and offers a custom stack", () => {
    expect(STACKS[0]?.id).toBe(PICK_FOR_ME_ID);
    const custom = STACKS.find((stack) => stack.id === CUSTOM_STACK_ID);
    expect(custom?.label).toBe("Choose my own");
    expect(custom?.summary).toBe("Type your own tools for each part.");
  });

  it("covers the common beginner pages and data", () => {
    for (const id of [
      "search-results",
      "notifications",
      "onboarding",
      "pricing",
      "contact",
      "about",
      "privacy-terms",
      "help-faq",
      "checkout",
      "admin-users",
      "team",
    ])
      expect(getPage(id), `page ${id}`).toBeDefined();
    for (const id of [
      "tag",
      "comment",
      "message",
      "notification",
      "invite",
      "workspace",
      "payment-record",
      "settings",
    ])
      expect(getEntity(id), `entity ${id}`).toBeDefined();
  });

  it("allOptions lists every option in catalogue order, whatever the app type", () => {
    expect(allOptions(PAGES).map((page) => page.id)).toEqual(PAGES.map((page) => page.id));
    expect(allOptions(PAGES)).not.toBe(PAGES);
    expect(allOptions(ENTITIES)).toHaveLength(ENTITIES.length);
  });

  it("contains no em dashes in any user-facing text", () => {
    const text = JSON.stringify({ APP_TYPES, AUDIENCES, ACCOUNT_MODES, PAGES, ENTITIES, STACKS, NOT_BUILD });
    expect(text).not.toContain("\u2014");
  });

  it("has no empty labels or descriptions", () => {
    for (const item of [...AUDIENCES, ...ACCOUNT_MODES, ...NOT_BUILD]) {
      expect(item.label.trim()).not.toBe("");
      expect(item.description.trim()).not.toBe("");
    }
    for (const page of PAGES) expect(page.purpose.trim()).not.toBe("");
    for (const stack of STACKS) {
      expect(stack.accessControl.trim()).not.toBe("");
      for (const part of Object.values(stack.parts)) expect(part.trim()).not.toBe("");
    }
  });
});

describe("app type suggestions", () => {
  for (const appType of APP_TYPES) {
    describe(appType.id, () => {
      it("only suggests pages that exist and apply to it", () => {
        for (const id of appType.suggestedPages) {
          const page = getPage(id);
          expect(page, `page "${id}"`).toBeDefined();
          if (page) expect(appliesTo(page, appType.id), `page "${id}" applies`).toBe(true);
        }
      });

      it("only suggests entities that exist and apply to it", () => {
        for (const id of appType.suggestedEntities) {
          const entity = getEntity(id);
          expect(entity, `entity "${id}"`).toBeDefined();
          if (entity) expect(appliesTo(entity, appType.id), `entity "${id}" applies`).toBe(true);
        }
      });

      it("only suggests out-of-scope items that exist", () => {
        for (const id of appType.suggestedNotBuild)
          expect(getNotBuild(id), `not-build "${id}"`).toBeDefined();
      });

      it("recommends a stack that exists and a valid account mode", () => {
        expect(getStack(appType.recommendedStack)).toBeDefined();
        expect(ACCOUNT_MODES.map((mode) => mode.id)).toContain(appType.accountMode);
      });

      it("has no duplicate suggestions", () => {
        for (const list of [appType.suggestedPages, appType.suggestedEntities, appType.suggestedNotBuild]) {
          expect(new Set(list).size).toBe(list.length);
        }
      });

      it("has the text the UI and prompt need", () => {
        expect(appType.label.trim()).not.toBe("");
        expect(appType.blurb.trim()).not.toBe("");
        expect(appType.noun).toMatch(/^(a|an) /);
        expect(appType.examples.length).toBeGreaterThanOrEqual(2);
        expect(appType.testFocus.trim()).not.toBe("");
      });

      it("doesn't suggest putting accounts out of scope when it has accounts", () => {
        if (appType.accountMode !== "none") expect(appType.suggestedNotBuild).not.toContain("accounts");
      });
    });
  }
});

describe("cross references", () => {
  it("every appliesTo list names real app types", () => {
    for (const item of [...PAGES, ...ENTITIES]) {
      if (item.appliesTo === "all") continue;
      expect(item.appliesTo.length, item.id).toBeGreaterThan(0);
      for (const id of item.appliesTo) expect(appTypeIds.has(id), `${item.id} -> ${id}`).toBe(true);
    }
  });

  it("every entity belongsTo points at a real, different entity", () => {
    for (const entity of ENTITIES) {
      for (const parent of entity.belongsTo) {
        expect(getEntity(parent), `${entity.id} -> ${parent}`).toBeDefined();
        expect(parent).not.toBe(entity.id);
      }
    }
  });
});

describe("lookups", () => {
  it("finds items by id and returns undefined otherwise", () => {
    expect(getAppType("web-app")?.id).toBe("web-app");
    expect(getAppType(null)).toBeUndefined();
    expect(getAppType(undefined)).toBeUndefined();
    expect(getAppType("nope")).toBeUndefined();
    expect(getPage("nope")).toBeUndefined();
  });

  it("appliesTo is true for everything when no app type is picked", () => {
    for (const page of PAGES) expect(appliesTo(page, null)).toBe(true);
  });

  it("optionsFor keeps catalogue order and keeps selected items visible", () => {
    const forGame = optionsFor(PAGES, "game");
    expect(forGame.every((page) => appliesTo(page, "game"))).toBe(true);
    expect(forGame.map((page) => page.id)).toEqual(
      PAGES.filter((page) => appliesTo(page, "game")).map((page) => page.id),
    );

    const offList = PAGES.find((page) => !appliesTo(page, "game"));
    expect(offList).toBeDefined();
    if (offList) expect(optionsFor(PAGES, "game", [offList.id]).map((page) => page.id)).toContain(offList.id);
  });
});
