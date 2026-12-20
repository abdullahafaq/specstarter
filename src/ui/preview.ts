/**
 * The right column: the spec as a readable document, with the actions that
 * belong to it (target tool, copy, downloads, share) in a toolbar above it.
 * A "Document / Markdown" toggle switches between the rendered page and the
 * raw, tinted Markdown you actually paste. On small screens the same panel
 * becomes a bottom sheet; app.ts handles opening and closing it.
 */

import { TARGETS, type Target } from "../generator";
import { h, prefersReducedMotion, uid } from "./dom";
import { countWords, renderMarkdown } from "./highlight";
import { icon } from "./icons";
import { type DocSection, renderSections } from "./markdown";

export interface PreviewHandlers {
  onTarget: (target: Target) => void;
  onCopy: () => void;
  onDownloadSpec: () => void;
  onDownloadAgents: () => void;
  onShare: () => void;
  onClose: () => void;
}

export interface RenderOptions {
  filename: string;
  empty: boolean;
  /** Highlight the sections that changed since the last render. Off when the whole spec is rewritten (a new target). */
  flash: boolean;
}

export interface Preview {
  el: HTMLElement;
  title: HTMLHeadingElement;
  copyButton: HTMLButtonElement;
  render: (markdown: string, opts: RenderOptions) => void;
  setTarget: (target: Target) => void;
  showCopied: () => void;
  /** Scrolls the document to the first heading that starts with one of `headings`. */
  reveal: (headings: string[]) => void;
}

type View = "document" | "markdown";

const VIEW_KEY = "specstarter:view";
const COPIED_MS = 1800;

function readView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "markdown" ? "markdown" : "document";
  } catch {
    return "document";
  }
}

function writeView(view: View): void {
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    // Storage unavailable: the choice still applies for this visit.
  }
}

export function createPreview(target: Target, handlers: PreviewHandlers): Preview {
  const titleId = uid("preview-title");
  const noteId = uid("target-note");
  const selectId = uid("target");
  let view: View = readView();

  const title = h("h2", { class: "preview__title", id: titleId, tabindex: -1 }, "Your spec");
  const words = h("span", { class: "count" }, "0 words");

  // ---- Document / Markdown toggle ----
  const viewToggle = h(
    "fieldset",
    { class: "view-toggle" },
    h("legend", { class: "visually-hidden" }, "View as"),
  );
  for (const [id, label] of [
    ["document", "Document"],
    ["markdown", "Markdown"],
  ] as const) {
    viewToggle.appendChild(
      h(
        "label",
        { class: "view-toggle__option" },
        h("input", {
          type: "radio",
          name: "spec-view",
          value: id,
          checked: id === view,
          onchange: () => setView(id),
        }),
        h("span", null, label),
      ),
    );
  }

  const close = h(
    "button",
    {
      type: "button",
      class: "icon-btn preview__close",
      "aria-label": "Close the spec",
      onclick: handlers.onClose,
    },
    icon("x"),
  );

  // ---- Target picker: a native select, so six options stay compact and keyboard friendly ----
  const select = h(
    "select",
    {
      id: selectId,
      "aria-describedby": noteId,
      onchange: () => handlers.onTarget(select.value as Target),
    },
    TARGETS.map((option) => h("option", { value: option.id, selected: option.id === target }, option.label)),
  );
  const picker = h(
    "div",
    { class: "target-picker" },
    h("label", { class: "target-picker__label", for: selectId }, "Written for"),
    h("span", { class: "target-picker__control" }, select, icon("chevronUp", "target-picker__chevron")),
  );
  const note = h("p", { class: "target-note", id: noteId });

  // ---- Actions ----
  const copyButton = h(
    "button",
    { type: "button", class: "btn btn--primary copy-btn", onclick: handlers.onCopy },
    icon("copy", "icon-copy"),
    icon("check", "icon-check"),
    h("span", { class: "copy-btn__label" }, "Copy spec"),
  );
  // Secondary actions keep an accessible name when their text label is hidden on narrow panels.
  const secondary = (label: string, iconName: string, onclick: () => void) =>
    h(
      "button",
      { type: "button", class: "btn btn--quiet", "aria-label": label, title: label, onclick },
      icon(iconName),
      h("span", { class: "btn__label", "aria-hidden": "true" }, label),
    );
  const agentsButton = secondary("AGENTS.md", "fileText", handlers.onDownloadAgents);
  const downloadSpec = secondary("Download .md", "download", handlers.onDownloadSpec);
  const actions = h(
    "div",
    { class: "preview__actions" },
    downloadSpec,
    agentsButton,
    secondary("Share link", "link", handlers.onShare),
  );

  // ---- The document and the raw view ----
  const empty = h(
    "div",
    { class: "sheet__empty" },
    h("strong", null, "This fills in as you go."),
    h("span", null, "Pick what you're building in step 1 and the spec takes shape here."),
  );
  const doc = h("article", { class: "doc", "aria-label": "Spec document" });
  const code = h("code");
  const pre = h("pre", { class: "md" }, code);
  const scroll = h(
    "div",
    { class: "sheet__scroll", tabindex: 0, role: "region", "aria-label": "Spec preview" },
    empty,
    doc,
    pre,
  );

  const el = h(
    "aside",
    { class: "preview", id: "preview", "aria-labelledby": titleId },
    h(
      "div",
      { class: "preview__bar" },
      h(
        "div",
        { class: "preview__head" },
        h("div", { class: "preview__title-row" }, title, words),
        copyButton,
        close,
      ),
      h("div", { class: "preview__tools" }, picker, actions),
      h("div", { class: "preview__meta" }, note, viewToggle),
    ),
    scroll,
  );

  let copiedTimer = 0;
  let lastSource: string | null = null;
  let drawn: { view: View; source: string } | null = null;
  let previous = new Map<string, string>();

  function setTarget(next: Target): void {
    select.value = next;
    note.textContent = TARGETS.find((t) => t.id === next)?.description ?? "";
    // Lovable and Bolt specs don't use an AGENTS.md, so don't offer one.
    agentsButton.hidden = next === "lovable" || next === "bolt";
  }

  function setView(next: View): void {
    view = next;
    writeView(next);
    for (const input of viewToggle.querySelectorAll<HTMLInputElement>("input"))
      input.checked = input.value === next;
    draw(false);
  }

  function draw(flash: boolean): void {
    if (lastSource === null) return;
    doc.hidden = view !== "document";
    pre.hidden = view !== "markdown";
    if (drawn && drawn.view === view && drawn.source === lastSource) return;
    drawn = { view, source: lastSource };
    const top = scroll.scrollTop;

    if (view === "markdown") {
      renderMarkdown(code, lastSource);
    } else {
      const sections: DocSection[] = renderSections(lastSource);
      const animate = flash && previous.size > 0 && !prefersReducedMotion();
      for (const section of sections) {
        if (animate && previous.get(section.key) !== section.source) section.el.classList.add("is-changed");
      }
      doc.replaceChildren(...sections.map((s) => s.el));
      previous = new Map(sections.map((s) => [s.key, s.source]));
    }
    scroll.scrollTop = top;
  }

  function render(markdown: string, opts: RenderOptions): void {
    downloadSpec.title = `Download ${opts.filename}`;
    downloadSpec.setAttribute("aria-label", `Download ${opts.filename}`);
    empty.hidden = !opts.empty;
    if (markdown === lastSource) return;
    lastSource = markdown;
    const count = countWords(markdown);
    words.textContent = `${count.toLocaleString("en-GB")} ${count === 1 ? "word" : "words"}`;
    if (view === "markdown") {
      // Keep the section memory current so switching back to the document doesn't flash everything.
      previous = new Map(renderSections(markdown).map((s) => [s.key, s.source]));
    }
    draw(opts.flash);
  }

  function showCopied(): void {
    const label = copyButton.querySelector(".copy-btn__label");
    copyButton.classList.add("is-copied");
    if (label) label.textContent = "Copied";
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => {
      copyButton.classList.remove("is-copied");
      if (label) label.textContent = "Copy spec";
    }, COPIED_MS);
  }

  function reveal(headings: string[]): void {
    const wanted = headings.map((heading) => heading.toLowerCase());
    const candidates =
      view === "document"
        ? [...doc.querySelectorAll<HTMLElement>(".doc-section[data-heading]")]
        : [...code.querySelectorAll<HTMLElement>(".md-h2")];
    for (const candidate of candidates) {
      const textValue = (
        view === "document"
          ? (candidate.dataset.heading ?? "")
          : (candidate.textContent ?? "").replace(/^#+\s*/, "")
      ).toLowerCase();
      if (textValue !== "" && wanted.some((heading) => textValue.startsWith(heading))) {
        const offset = candidate.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
        scroll.scrollTo({
          top: Math.max(0, scroll.scrollTop + offset - 16),
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
        return;
      }
    }
  }

  setTarget(target);
  doc.hidden = view !== "document";
  pre.hidden = view !== "markdown";

  return { el, title, copyButton, render, setTarget, showCopied, reveal };
}
