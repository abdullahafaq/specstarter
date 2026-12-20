// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { decodeState, defaultState, encodeState, type SpecState, STORAGE_KEY } from "../src/state";
import { mountApp } from "../src/ui/app";

function stubBrowser(): void {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
}

function mount(state: SpecState): HTMLElement {
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, encodeState(state));
  window.history.replaceState(null, "", "/");
  document.body.innerHTML = '<header class="site-header"></header><main id="main"></main>';
  const main = document.querySelector<HTMLElement>("#main") as HTMLElement;
  mountApp(main);
  return main;
}

function click(el: Element | null | undefined): void {
  if (!el) throw new Error("element not found");
  (el as HTMLElement).click();
}

function railStep(name: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(".rail__btn")].find((b) =>
    b.querySelector(".rail__name")?.textContent?.includes(name),
  );
}

function savedState(): SpecState {
  const raw = localStorage.getItem(STORAGE_KEY);
  const state = raw ? decodeState(raw) : null;
  if (!state) throw new Error("no saved state");
  return state;
}

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

beforeEach(() => {
  stubBrowser();
});

describe("finish screen", () => {
  const base = { ...defaultState(), appType: "web-app", accountMode: "single", projectName: "Habitly" };

  it("updates 'How to use it' when the target changes, and drops AGENTS.md for Lovable", () => {
    mount(base);
    click(document.querySelector(".btn--next")); // step 1 -> 2
    for (let i = 0; i < 5; i++) click(document.querySelector(".btn--next"));
    expect(document.querySelector(".finish")).not.toBeNull();
    expect(document.querySelector(".finish__steps")?.textContent).toContain("SPEC.md");
    expect(document.querySelector(".finish__more")?.textContent).toContain("Download SPEC.md");
    expect(document.querySelector(".finish__more")?.textContent).toContain("AGENTS.md");
    expect(document.querySelector(".finish__next")?.textContent).toContain("groundwork");

    const select = document.querySelector<HTMLSelectElement>("#finish-target");
    if (!select) throw new Error("no target select on the finish screen");
    select.value = "lovable";
    select.dispatchEvent(new Event("change", { bubbles: true }));

    expect(document.querySelector(".finish__steps")?.textContent).toContain("Start a new project in Lovable");
    expect(document.querySelector(".finish__steps")?.textContent).not.toContain("SPEC.md");
    expect(document.querySelector(".finish__more")?.textContent).not.toContain("AGENTS.md");
    expect(document.querySelector(".finish__next")).toBeNull();
    expect(document.querySelector<HTMLSelectElement>("#finish-target")?.value).toBe("lovable");
  });

  it("links howtovibe in the footer", () => {
    mount(base);
    const hrefs = [...document.querySelectorAll<HTMLAnchorElement>(".quiet-row__links a")].map((a) => a.href);
    expect(hrefs).toContain("https://howtovibe.iabd.dev/");
  });
});

describe("custom pages when the account model changes", () => {
  it("never turns an admin-only page public when it is edited under one kind of user", async () => {
    mount({
      ...defaultState(),
      appType: "web-app",
      accountMode: "roles",
      customPages: [{ name: "Staff area", does: "", access: "admin" }],
    });
    click(railStep("Who"));
    const single = document.querySelector<HTMLInputElement>("input[name='account-mode'][value='single']");
    click(single);
    click(railStep("Pages"));
    click(document.querySelector("button[aria-label='Edit Staff area']"));
    // "admin" is not offered under one kind of user, so the form shows the safe default instead of a blank.
    const access = document.querySelector<HTMLSelectElement>("select[id^='own-access']");
    expect(access?.value).toBe("signed-in");
    click(
      [...document.querySelectorAll<HTMLButtonElement>("button")].find((b) =>
        b.textContent?.includes("Save changes"),
      ),
    );
    await wait();
    expect(savedState().customPages[0]?.access).toBe("signed-in");
  });
});
