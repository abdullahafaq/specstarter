/**
 * The app controller. It owns the state, renders the wizard and the preview,
 * and keeps three copies of your answers in step:
 *
 *   1. in memory (the source of truth while the page is open),
 *   2. in localStorage, so a refresh picks up where you left off,
 *   3. in the URL hash, so "Share link" is just the current address.
 *
 * A share link wins over localStorage when the page loads.
 */

import { getAppType } from "../data/index";
import { generateAgentsMd, generateSpec, TARGETS, type Target } from "../generator";
import {
  applyAppType,
  clearState,
  decodeState,
  defaultState,
  encodeState,
  loadState,
  type SpecState,
  saveState,
} from "../state";
import { h, prefersReducedMotion } from "./dom";
import { createFeedback } from "./feedback";
import { copyText, downloadText, slugify } from "./files";
import { countWords } from "./highlight";
import { icon } from "./icons";
import { createPreview } from "./preview";
import { ideaPlaceholder, STEPS } from "./steps";

const TARGET_KEY = "specstarter:target";
const MOBILE_QUERY = "(max-width: 60rem)";
const SAVE_DELAY_MS = 150;

function readTarget(): Target {
  try {
    const saved = localStorage.getItem(TARGET_KEY);
    const match = TARGETS.find((t) => t.id === saved);
    return match ? match.id : "generic";
  } catch {
    return "generic";
  }
}

function writeTarget(target: Target): void {
  try {
    localStorage.setItem(TARGET_KEY, target);
  } catch {
    // Storage unavailable: the choice still applies for this visit.
  }
}

function sameState(a: SpecState, b: SpecState): boolean {
  return encodeState(a) === encodeState(b);
}

function isBlank(state: SpecState): boolean {
  return sameState(state, defaultState());
}

export function mountApp(main: HTMLElement): void {
  const feedback = createFeedback(document.body);
  const mobile = window.matchMedia(MOBILE_QUERY);

  // ---- Initial state: share link first, then the saved session, then a blank one ----
  let state: SpecState = defaultState();
  let brokenLink = false;
  const hash = window.location.hash.slice(1);
  if (hash) {
    const fromLink = decodeState(hash);
    if (fromLink) state = fromLink;
    else brokenLink = true;
  }
  if (!hash || brokenLink) state = loadState() ?? defaultState();

  let target: Target = readTarget();
  let stepIndex = 0;
  // A step only shows its tick once you've seen it, so pre-ticked suggestions don't look like your answers.
  const seen = new Set<number>([0]);
  let lastHash = "";
  let saveTimer = 0;
  let previewFrame = 0;

  // ---- Wizard ----
  const stepperList = h("ol");
  const stepper = h("nav", { class: "stepper", "aria-label": "Steps" }, stepperList);
  const tray = h("div", { class: "tray", "data-step": "1" });
  const wizard = h(
    "section",
    { class: "wizard", "aria-labelledby": "wizard-title" },
    h(
      "div",
      { class: "wizard__intro" },
      h(
        "h1",
        { class: "wizard__title", id: "wizard-title" },
        "Turn your app idea into a spec your AI can build",
      ),
      h(
        "p",
        { class: "wizard__lede" },
        "Six short steps, mostly clicks. The spec writes itself as you go, ready to paste into any AI coding tool.",
      ),
    ),
    stepper,
    tray,
  );

  // ---- Preview ----
  const preview = createPreview(target, {
    onTarget: (next) => {
      target = next;
      writeTarget(next);
      preview.setTarget(next);
      schedulePreview();
    },
    onCopy: () => void copySpec(),
    onDownloadSpec: () => {
      downloadText(specFilename(), generateSpec(state, target));
      feedback.announce(`Downloaded ${specFilename()}.`);
    },
    onDownloadAgents: () => {
      downloadText("AGENTS.md", generateAgentsMd(state));
      feedback.toast("Downloaded AGENTS.md. Put it in the root of your project folder.");
    },
    onShare: () => void shareLink(),
    onReset: () => startOver(),
    onClose: () => closeSheet(),
  });

  // ---- Mobile bar and sheet ----
  const showLabel = h("span", null, "Show spec");
  const showCount = h("span", { class: "count tag" }, "0 words");
  const showButton = h(
    "button",
    {
      type: "button",
      class: "btn mobile-bar__show",
      "aria-controls": "preview",
      "aria-expanded": "false",
      onclick: () => openSheet(showButton),
    },
    h("span", { class: "mobile-bar__label" }, icon("eye"), showLabel),
    showCount,
  );
  const mobileBar = h(
    "div",
    { class: "mobile-bar" },
    showButton,
    h(
      "button",
      { type: "button", class: "btn btn--primary", onclick: () => void copySpec() },
      icon("copy"),
      "Copy",
    ),
  );
  const scrim = h("div", { class: "scrim", "aria-hidden": "true", onclick: () => closeSheet() });

  main.replaceChildren(h("div", { class: "workspace" }, wizard, preview.el));
  document.body.append(mobileBar, scrim);

  // ---- Rendering ----

  function specFilename(): string {
    const slug = slugify(state.projectName);
    return slug ? `${slug}-spec.md` : "spec.md";
  }

  function renderStepper(): void {
    stepperList.replaceChildren();
    for (const [i, step] of STEPS.entries()) {
      const done = seen.has(i) && step.isDone(state);
      const current = i === stepIndex;
      stepperList.appendChild(
        h(
          "li",
          { "data-step": i + 1 },
          h(
            "button",
            {
              type: "button",
              class: `stepper__btn${done ? " is-done" : ""}`,
              "aria-current": current ? "step" : null,
              onclick: () => goTo(i, true),
            },
            h("span", { class: "stepper__num", "aria-hidden": "true" }, done ? icon("check") : String(i + 1)),
            h("span", { class: "stepper__name" }, step.name),
            h(
              "span",
              { class: "visually-hidden" },
              `, step ${i + 1} of ${STEPS.length}${done ? ", answered" : ""}`,
            ),
          ),
        ),
      );
    }
  }

  function renderStep(focus: boolean): void {
    const step = STEPS[stepIndex];
    if (!step) return;
    const number = stepIndex + 1;
    tray.dataset.step = String(number);

    const title = h("h2", { class: "step__title", id: "step-title", tabindex: -1 }, step.title);
    const body = step.render({
      state,
      update: (patch) => setState({ ...state, ...patch }, { rerender: false }),
      chooseAppType: (id) => chooseAppType(id),
      announce: feedback.announce,
    });

    const isLast = stepIndex === STEPS.length - 1;
    const next = STEPS[stepIndex + 1];
    const nav = h(
      "div",
      { class: "step-nav" },
      stepIndex > 0
        ? h(
            "button",
            { type: "button", class: "btn btn--back", onclick: () => goTo(stepIndex - 1, true) },
            icon("arrowLeft"),
            "Back",
          )
        : h("span", { class: "step-nav__spacer" }),
      h(
        "button",
        {
          type: "button",
          class: "btn btn--next",
          onclick: () => (isLast ? finish() : goTo(stepIndex + 1, true)),
        },
        isLast ? "See your spec" : `Next: ${next?.name ?? ""}`,
        icon(isLast ? "eye" : "arrowRight"),
      ),
    );

    const section = h(
      "div",
      {
        class: `step${focus && !prefersReducedMotion() ? " is-entering" : ""}`,
        role: "group",
        "aria-labelledby": "step-title",
      },
      h(
        "div",
        { class: "step__head" },
        h("p", { class: "step__count" }, `Step ${number} of ${STEPS.length}`),
        title,
        h("p", { class: "step__hint" }, icon("info"), step.hint),
      ),
      body,
      nav,
    );
    tray.replaceChildren(section);

    if (focus) {
      // Let the preview follow along: show the part of the spec this step fills in.
      window.requestAnimationFrame(() => preview.reveal(step.sections));
      title.focus({ preventScroll: true });
      const top = stepper.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) {
        stepper.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      }
    }
  }

  function renderPreview(): void {
    previewFrame = 0;
    const markdown = generateSpec(state, target);
    preview.render(markdown, { filename: specFilename(), empty: state.appType === null });
    const count = countWords(markdown);
    showCount.textContent = `${count.toLocaleString("en-GB")} words`;
  }

  function schedulePreview(): void {
    if (previewFrame) return;
    previewFrame = window.requestAnimationFrame(renderPreview);
  }

  // ---- State changes ----

  function persist(): void {
    saveTimer = 0;
    saveState(state);
    const encoded = isBlank(state) ? "" : encodeState(state);
    if (encoded === lastHash) return;
    lastHash = encoded;
    const url = `${window.location.pathname}${window.location.search}${encoded ? `#${encoded}` : ""}`;
    window.history.replaceState(null, "", url);
  }

  function schedulePersist(): void {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(persist, SAVE_DELAY_MS);
  }

  function setState(next: SpecState, opts: { rerender: boolean }): void {
    state = next;
    renderStepper();
    if (opts.rerender) renderStep(false);
    schedulePreview();
    schedulePersist();
  }

  function chooseAppType(id: string): void {
    const before = state;
    const next = applyAppType(state, id);
    // Step 1 stays as it is (so focus stays on the card); only the later steps change.
    setState(next, { rerender: false });
    const idea = tray.querySelector<HTMLTextAreaElement>("textarea[name='idea']");
    if (idea) idea.placeholder = ideaPlaceholder(next);
    const type = getAppType(id);
    const hadAnswers =
      before.appType !== null || before.pages.length + before.entities.length + before.notBuild.length > 0;
    if (type && hadAnswers && before.appType !== id) {
      feedback.toast(
        `Switched to ${type.label.toLowerCase()}. Pages, data, stack and limits now use its suggestions.`,
        {
          label: "Undo",
          run: () => {
            setState(before, { rerender: true });
            feedback.announce("Undone. Your earlier answers are back.");
          },
        },
      );
    }
  }

  function goTo(index: number, focus: boolean): void {
    if (index < 0 || index >= STEPS.length) return;
    stepIndex = index;
    seen.add(index);
    renderStepper();
    renderStep(focus);
  }

  function finish(): void {
    if (mobile.matches) {
      openSheet(null);
    } else {
      preview.copyButton.focus();
      feedback.announce("Your spec is ready. Copy it, download it or share a link.");
    }
  }

  function startOver(): void {
    const before = state;
    const beforeStep = stepIndex;
    const beforeSeen = new Set(seen);
    clearState();
    stepIndex = 0;
    seen.clear();
    seen.add(0);
    setState(defaultState(), { rerender: true });
    closeSheet();
    feedback.toast("Started over with a blank spec.", {
      label: "Undo",
      run: () => {
        stepIndex = beforeStep;
        for (const i of beforeSeen) seen.add(i);
        setState(before, { rerender: true });
        feedback.announce("Undone. Your answers are back.");
      },
    });
  }

  // ---- Actions ----

  async function copySpec(): Promise<void> {
    const ok = await copyText(generateSpec(state, target));
    if (ok) {
      preview.showCopied();
      feedback.announce("Spec copied. Paste it into your AI tool as your first message.");
    } else {
      feedback.toast("Couldn't reach the clipboard. Select the text in the preview and copy it by hand.");
    }
  }

  async function shareLink(): Promise<void> {
    window.clearTimeout(saveTimer);
    persist();
    if (isBlank(state)) {
      feedback.toast("Answer a step or two first, then there's something to share.");
      return;
    }
    const ok = await copyText(window.location.href);
    feedback.toast(
      ok
        ? "Link copied. Your answers live in the link itself, not on a server."
        : "Couldn't reach the clipboard. Copy the address from your browser's address bar instead.",
    );
  }

  // ---- Mobile sheet ----

  let opener: HTMLElement | null = null;
  const inertTargets = (): Element[] =>
    [
      document.querySelector(".site-header"),
      document.querySelector(".site-footer"),
      wizard,
      mobileBar,
    ].filter((el): el is Element => el !== null);

  function openSheet(from: HTMLElement | null): void {
    if (!mobile.matches) return;
    opener = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    preview.el.classList.add("is-open");
    preview.el.setAttribute("role", "dialog");
    preview.el.setAttribute("aria-modal", "true");
    scrim.classList.add("is-visible");
    showButton.setAttribute("aria-expanded", "true");
    for (const el of inertTargets()) el.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    preview.title.focus({ preventScroll: true });
  }

  function closeSheet(): void {
    if (!preview.el.classList.contains("is-open")) return;
    preview.el.classList.remove("is-open");
    preview.el.removeAttribute("role");
    preview.el.removeAttribute("aria-modal");
    scrim.classList.remove("is-visible");
    showButton.setAttribute("aria-expanded", "false");
    for (const el of inertTargets()) el.removeAttribute("inert");
    document.body.style.overflow = "";
    const back = opener && document.contains(opener) ? opener : showButton;
    opener = null;
    if (mobile.matches) back.focus({ preventScroll: true });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && preview.el.classList.contains("is-open")) {
      event.preventDefault();
      closeSheet();
    }
  });

  mobile.addEventListener("change", () => {
    if (!mobile.matches) closeSheet();
  });

  // ---- A share link pasted into this tab ----
  window.addEventListener("hashchange", () => {
    const value = window.location.hash.slice(1);
    if (value === lastHash) return;
    const fromLink = value ? decodeState(value) : null;
    if (value && !fromLink) {
      feedback.toast("That link couldn't be read, so nothing changed.");
      return;
    }
    lastHash = value;
    stepIndex = 0;
    markAllSeen(fromLink);
    setState(fromLink ?? defaultState(), { rerender: true });
    feedback.announce("Loaded the answers from the link.");
  });

  function markAllSeen(from: SpecState | null): void {
    if (!from || isBlank(from)) return;
    for (const i of STEPS.keys()) seen.add(i);
  }

  // ---- First paint ----
  markAllSeen(state);
  lastHash = window.location.hash.slice(1);
  renderStepper();
  renderStep(false);
  renderPreview();
  schedulePersist();
  if (brokenLink) {
    feedback.toast("That share link couldn't be read, so you're seeing your last saved answers instead.");
  }
}
