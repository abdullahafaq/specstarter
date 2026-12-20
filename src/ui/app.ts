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
import { copyText, downloadText, specFilename } from "./files";
import { countWords } from "./highlight";
import { icon } from "./icons";
import { createPreview } from "./preview";
import { ideaPlaceholder, STEPS } from "./steps";

const TARGET_KEY = "specstarter:target";
const MOBILE_QUERY = "(max-width: 63.99rem)";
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
  // True once "Finish" is pressed: the question area shows the "Your spec is ready" panel.
  let finished = false;
  // A step only shows its tick once you've seen it, so pre-ticked suggestions don't look like your answers.
  const seen = new Set<number>([0]);
  let lastHash = "";
  let saveTimer = 0;
  let previewFrame = 0;
  // Set when something other than an answer rewrote the spec (a new target), so no section is highlighted.
  let skipFlash = false;

  // ---- Wizard: step list, one step at a time, then Back / Next in the footer ----
  const railList = h("ol", { class: "rail__list" });
  const rail = h(
    "nav",
    { class: "rail", "aria-label": "Steps" },
    railList,
    h("div", { class: "rail__foot" }, quietRow()),
  );
  const stepperList = h("ol");
  const stepper = h("nav", { class: "stepper", "aria-label": "Steps" }, stepperList);
  const tray = h("div", { class: "tray", "data-step": "1" });
  const navSlot = h("div", { class: "step-nav-slot" });
  const scrollArea = h("div", { class: "wizard__scroll" }, h("div", { class: "wizard__inner" }, tray));
  const wizard = h(
    "section",
    { class: "wizard", "aria-labelledby": "wizard-title" },
    h(
      "h1",
      { class: "visually-hidden", id: "wizard-title" },
      "Turn an app idea into a spec your AI can build",
    ),
    h("div", { class: "wizard__top" }, stepper),
    scrollArea,
    h("div", { class: "wizard__foot" }, navSlot, h("div", { class: "wizard__quiet" }, quietRow())),
  );

  /** Start over, and the sister projects. It sits in the step list on wide screens and under the questions elsewhere. */
  function quietRow(): HTMLElement {
    return h(
      "div",
      { class: "quiet-row" },
      h(
        "button",
        { type: "button", class: "btn btn--quiet", onclick: () => startOver() },
        icon("reset"),
        "Start over",
      ),
      h(
        "div",
        { class: "quiet-row__links" },
        h("a", { href: "https://howtovibe.iabd.dev", rel: "noopener" }, "howtovibe"),
        h("a", { href: "https://github.com/abdullahafaq/groundwork", rel: "noopener" }, "groundwork"),
        h("a", { href: "https://github.com/abdullahafaq/vibepatrol", rel: "noopener" }, "vibepatrol"),
      ),
    );
  }

  // ---- Preview ----
  const preview = createPreview(target, {
    onTarget: (next) => changeTarget(next),
    onCopy: () => void copySpec(),
    onDownloadSpec: () => downloadSpec(),
    onDownloadAgents: () => downloadAgents(),
    onShare: () => void shareLink(),
    onClose: () => closeSheet(),
  });

  // ---- Mobile bar and sheet ----
  const showLabel = h("span", null, "View spec");
  const showCount = h("span", { class: "mobile-bar__count" }, "0 words");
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
      "Copy spec",
    ),
  );
  const scrim = h("div", { class: "scrim", "aria-hidden": "true", onclick: () => closeSheet() });

  main.replaceChildren(h("div", { class: "workspace" }, rail, wizard, preview.el));
  document.body.append(mobileBar, scrim);

  // ---- Rendering ----

  function isAnswered(i: number): boolean {
    const step = STEPS[i];
    return finished || (step !== undefined && seen.has(i) && step.isDone(state));
  }

  function renderStepper(): void {
    railList.replaceChildren();
    stepperList.replaceChildren();
    for (const [i, step] of STEPS.entries()) {
      const done = isAnswered(i);
      const current = i === stepIndex && !finished;
      const raw = step.summary(state);
      // Pre-ticked suggestions are labelled as such until you've visited the step.
      const summary =
        !raw || (!seen.has(i) && state.appType === null)
          ? finished
            ? "Skipped"
            : "Not answered"
          : seen.has(i) || finished
            ? raw
            : `Suggested: ${raw}`;
      const status = done ? ", answered" : "";
      const flags = `${done ? " is-done" : ""}${current ? " is-current" : ""}`;
      const circle = () =>
        h("span", { class: "step-dot", "aria-hidden": "true" }, done ? icon("check") : String(i + 1));

      railList.appendChild(
        h(
          "li",
          null,
          h(
            "button",
            {
              type: "button",
              class: `rail__btn${flags}`,
              "aria-current": current ? "step" : null,
              onclick: () => goTo(i, true),
            },
            circle(),
            h(
              "span",
              { class: "rail__text" },
              h("span", { class: "rail__name" }, step.name),
              h("span", { class: "rail__summary" }, summary),
            ),
            h("span", { class: "visually-hidden" }, `, step ${i + 1} of ${STEPS.length}${status}`),
          ),
        ),
      );

      const linked = i > 0 && isAnswered(i - 1);
      stepperList.appendChild(
        h(
          "li",
          { class: linked ? "is-linked" : "" },
          h(
            "button",
            {
              type: "button",
              class: `stepper__btn${flags}`,
              "aria-current": current ? "step" : null,
              onclick: () => goTo(i, true),
            },
            circle(),
            h("span", { class: "stepper__name" }, step.name),
            h("span", { class: "visually-hidden" }, `, step ${i + 1} of ${STEPS.length}${status}`),
          ),
        ),
      );
    }
  }

  function finishPanel(): HTMLElement {
    const copyLabel = h("span", null, "Copy spec");
    const copyBtn = h(
      "button",
      {
        type: "button",
        class: "btn btn--primary btn--lg",
        onclick: () => {
          void copySpec().then((ok) => {
            if (!ok) return;
            copyLabel.textContent = "Copied";
            window.setTimeout(() => {
              copyLabel.textContent = "Copy spec";
            }, 1800);
          });
        },
      },
      icon("copy"),
      copyLabel,
    );
    const uiFirst = target === "lovable" || target === "bolt";
    const steps = uiFirst
      ? [
          `Start a new project in ${target === "lovable" ? "Lovable" : "Bolt"}.`,
          "Paste the spec as your first message. It may ask you up to 3 questions first.",
          "Check the screens it builds with placeholder data. Then ask it to connect real data one page at a time, in the order of the Pages table. Keep each change small.",
        ]
      : [
          "Make an empty folder and open your coding agent there.",
          "Paste the spec as your first message. It saves it as SPEC.md and asks you a few questions.",
          "Then say \u201CDo T1\u201D, review it, commit, start a fresh session, and say \u201CDo T2\u201D. Carry on like that.",
        ];
    return h(
      "div",
      { class: "finish" },
      h(
        "div",
        { class: "finish__actions" },
        copyBtn,
        h(
          "div",
          { class: "finish__more" },
          h(
            "button",
            { type: "button", class: "btn", onclick: () => downloadSpec() },
            icon("download"),
            uiFirst ? "Download .md" : "Download SPEC.md",
          ),
          uiFirst
            ? null
            : h(
                "button",
                { type: "button", class: "btn", onclick: () => downloadAgents() },
                icon("fileText"),
                "AGENTS.md",
              ),
        ),
        h(
          "div",
          { class: "finish__target" },
          h("label", { class: "finish__target-label", for: "finish-target" }, "Written for"),
          h(
            "span",
            { class: "finish__target-control" },
            h(
              "select",
              {
                id: "finish-target",
                onchange: (event: Event) => changeTarget((event.target as HTMLSelectElement).value as Target),
              },
              TARGETS.map((option) =>
                h("option", { value: option.id, selected: option.id === target }, option.label),
              ),
            ),
            icon("chevronUp", "finish__target-chevron"),
          ),
        ),
      ),
      h(
        "div",
        { class: "finish__how" },
        h("h3", { class: "finish__how-title" }, "How to use it"),
        h(
          "ol",
          { class: "finish__steps" },
          steps.map((text, i) =>
            h(
              "li",
              null,
              h("span", { class: "step-dot", "aria-hidden": "true" }, String(i + 1)),
              h("span", null, text),
            ),
          ),
        ),
        uiFirst
          ? null
          : h(
              "p",
              { class: "finish__next" },
              "Optional: for a fuller kickoff with a PRD, threat model and CI, run ",
              h("a", { href: "https://github.com/abdullahafaq/groundwork", rel: "noopener" }, "groundwork"),
              ". It imports SPEC.md.",
            ),
      ),
      h(
        "button",
        { type: "button", class: "btn btn--ghost finish__edit", onclick: () => goTo(STEPS.length - 1, true) },
        icon("arrowLeft"),
        "Edit answers",
      ),
    );
  }

  function renderStep(focus: boolean): void {
    const step = STEPS[stepIndex];
    if (!step) return;
    const number = stepIndex + 1;
    tray.dataset.step = finished ? "done" : String(number);

    let section: HTMLElement;
    let title: HTMLElement;
    if (finished) {
      title = h("h2", { class: "step__title", id: "step-title", tabindex: -1 }, "Your spec is ready");
      section = h(
        "div",
        {
          class: `step${focus && !prefersReducedMotion() ? " is-entering" : ""}`,
          role: "group",
          "aria-labelledby": "step-title",
        },
        h(
          "div",
          { class: "step__head" },
          h("p", { class: "step__count" }, "All 6 steps done"),
          title,
          h("p", { class: "step__hint" }, "Take it with you, then hand it to your AI."),
        ),
        finishPanel(),
      );
      navSlot.replaceChildren();
    } else {
      title = h("h2", { class: "step__title", id: "step-title", tabindex: -1 }, step.title);
      const body = step.render({
        state,
        update: (patch) => setState({ ...state, ...patch }, { rerender: false }),
        chooseAppType: (id) => chooseAppType(id),
        announce: feedback.announce,
      });

      const isLast = stepIndex === STEPS.length - 1;
      const next = STEPS[stepIndex + 1];
      navSlot.replaceChildren(
        h(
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
            isLast ? "Finish" : `Next: ${next?.name ?? ""}`,
            icon(isLast ? "check" : "arrowRight"),
          ),
        ),
      );

      section = h(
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
          h("p", { class: "step__hint" }, step.hint),
          stepIndex === 0
            ? h("p", { class: "step__promise" }, "No AI, no account, nothing leaves your browser.")
            : null,
        ),
        body,
      );
    }
    tray.replaceChildren(section);

    if (focus) {
      // Let the preview follow along: show the part of the spec this step fills in.
      if (!finished) window.requestAnimationFrame(() => preview.reveal(step.sections));
      title.focus({ preventScroll: true });
      if (mobile.matches) {
        const top = stepper.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * 0.6) {
          stepper.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
        }
      } else {
        scrollArea.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
    }
  }

  function renderPreview(): void {
    previewFrame = 0;
    const markdown = generateSpec(state, target);
    preview.render(markdown, {
      filename: specFilename(target, state.projectName),
      empty: state.appType === null,
      flash: !skipFlash,
    });
    skipFlash = false;
    const count = countWords(markdown);
    showCount.textContent = `${count.toLocaleString("en-GB")} words`;
  }

  function schedulePreview(flash = true): void {
    if (!flash) skipFlash = true;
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

  function changeTarget(next: Target): void {
    target = next;
    writeTarget(next);
    preview.setTarget(next);
    schedulePreview(false);
    // The Finish steps and the AGENTS.md button depend on the target, so redraw them.
    if (finished) {
      const hadFocus = tray.contains(document.activeElement);
      renderStep(false);
      if (hadFocus) tray.querySelector<HTMLSelectElement>("#finish-target")?.focus({ preventScroll: true });
    }
  }

  function goTo(index: number, focus: boolean): void {
    if (index < 0 || index >= STEPS.length) return;
    stepIndex = index;
    finished = false;
    seen.add(index);
    renderStepper();
    renderStep(focus);
  }

  function finish(): void {
    finished = true;
    for (const i of STEPS.keys()) seen.add(i);
    renderStepper();
    renderStep(true);
    feedback.announce("Your spec is ready. Copy it, download it or share a link.");
  }

  function startOver(): void {
    const before = state;
    const beforeStep = stepIndex;
    const beforeFinished = finished;
    const beforeSeen = new Set(seen);
    clearState();
    stepIndex = 0;
    finished = false;
    seen.clear();
    seen.add(0);
    skipFlash = true;
    setState(defaultState(), { rerender: true });
    closeSheet();
    feedback.toast("Started over with a blank spec.", {
      label: "Undo",
      run: () => {
        stepIndex = beforeStep;
        finished = beforeFinished;
        for (const i of beforeSeen) seen.add(i);
        setState(before, { rerender: true });
        feedback.announce("Undone. Your answers are back.");
      },
    });
  }

  // ---- Actions ----

  async function copySpec(): Promise<boolean> {
    const ok = await copyText(generateSpec(state, target));
    if (ok) {
      preview.showCopied();
      feedback.announce("Spec copied. Paste it into your AI tool as your first message.");
    } else {
      feedback.toast("Couldn't reach the clipboard. Select the text in the preview and copy it by hand.");
    }
    return ok;
  }

  function downloadSpec(): void {
    downloadText(specFilename(target, state.projectName), generateSpec(state, target));
    feedback.announce(`Downloaded ${specFilename(target, state.projectName)}.`);
  }

  function downloadAgents(): void {
    downloadText("AGENTS.md", generateAgentsMd(state));
    feedback.toast("Downloaded AGENTS.md. Put it in the root of your project folder.");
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
    [document.querySelector(".site-header"), wizard, mobileBar].filter((el): el is Element => el !== null);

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
    finished = false;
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
