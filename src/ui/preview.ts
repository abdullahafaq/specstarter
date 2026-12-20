/**
 * The preview panel: the target tool picker, the live prompt on its sheet,
 * and the actions (copy, download, share, start over). On small screens the
 * same panel becomes a bottom sheet; app.ts handles opening and closing it.
 */

import { TARGETS, type Target } from "../generator";
import { h, prefersReducedMotion, uid } from "./dom";
import { countWords, renderMarkdown } from "./highlight";
import { icon } from "./icons";

export interface PreviewHandlers {
  onTarget: (target: Target) => void;
  onCopy: () => void;
  onDownloadSpec: () => void;
  onDownloadAgents: () => void;
  onShare: () => void;
  onReset: () => void;
  onClose: () => void;
}

export interface Preview {
  el: HTMLElement;
  title: HTMLHeadingElement;
  copyButton: HTMLButtonElement;
  render: (markdown: string, opts: { filename: string; empty: boolean }) => void;
  setTarget: (target: Target) => void;
  showCopied: () => void;
  /** Scrolls the sheet to the first heading that starts with one of `headings`. */
  reveal: (headings: string[]) => void;
}

const COPIED_MS = 1800;

export function createPreview(target: Target, handlers: PreviewHandlers): Preview {
  const titleId = uid("preview-title");
  const noteId = uid("target-note");

  const title = h("h2", { class: "preview__title", id: titleId, tabindex: -1 }, "Your spec");

  const track = h("div", { class: "segmented__track" });
  for (const option of TARGETS) {
    track.appendChild(
      h(
        "label",
        { class: "segmented__option" },
        h("input", {
          type: "radio",
          name: "target",
          value: option.id,
          checked: option.id === target,
          "aria-describedby": noteId,
          onchange: () => handlers.onTarget(option.id),
        }),
        h("span", null, option.label),
      ),
    );
  }
  const segmented = h(
    "fieldset",
    { class: "segmented" },
    h("legend", { class: "visually-hidden" }, "Shape the spec for"),
    track,
  );
  const note = h("p", { class: "target-note", id: noteId });

  const fileName = h("span", { class: "sheet__filename" }, "spec.md");
  const words = h("span", { class: "count" }, "0 words");
  const empty = h(
    "div",
    { class: "sheet__empty" },
    h("strong", null, "This fills in as you go."),
    h("span", null, "Pick what you're building in step 1 and the spec takes shape here."),
  );
  const code = h("code");
  const pre = h("pre", { class: "md" }, code);
  const scroll = h(
    "div",
    { class: "sheet__scroll", tabindex: 0, role: "region", "aria-label": "Spec preview (Markdown)" },
    empty,
    pre,
  );
  const stamp = h(
    "div",
    { class: "stamp", "aria-hidden": "true" },
    "Copied",
    h("small", null, "ready to paste"),
  );

  const sheet = h(
    "div",
    { class: "sheet" },
    h(
      "div",
      { class: "sheet__stub" },
      h("span", { class: "sheet__file" }, icon("fileText"), fileName),
      words,
    ),
    scroll,
    stamp,
  );

  const specLabel = h("span", null, "spec.md");
  const copyButton = h(
    "button",
    { type: "button", class: "btn btn--primary copy-btn", onclick: handlers.onCopy },
    icon("copy", "icon-copy"),
    icon("check", "icon-check"),
    h("span", { class: "copy-btn__label" }, "Copy spec"),
  );

  const actions = h(
    "div",
    { class: "preview__actions" },
    copyButton,
    h(
      "button",
      { type: "button", class: "btn", onclick: handlers.onDownloadSpec },
      icon("download"),
      h("span", { class: "visually-hidden" }, "Download "),
      specLabel,
    ),
    h(
      "button",
      { type: "button", class: "btn", onclick: handlers.onDownloadAgents },
      icon("download"),
      h("span", { class: "visually-hidden" }, "Download "),
      "AGENTS.md",
    ),
    h("button", { type: "button", class: "btn", onclick: handlers.onShare }, icon("link"), "Share link"),
    h(
      "button",
      { type: "button", class: "btn btn--ghost btn--reset", onclick: handlers.onReset },
      icon("reset"),
      "Start over",
    ),
  );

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

  const el = h(
    "aside",
    { class: "preview", id: "preview", "aria-labelledby": titleId },
    h("div", { class: "preview__head" }, h("div", { class: "preview__title-row" }, title, close), segmented),
    note,
    sheet,
    actions,
  );

  let copiedTimer = 0;
  let lastSource = "";

  function setTarget(next: Target): void {
    for (const input of track.querySelectorAll<HTMLInputElement>("input"))
      input.checked = input.value === next;
    note.textContent = TARGETS.find((t) => t.id === next)?.description ?? "";
  }

  function render(markdown: string, opts: { filename: string; empty: boolean }): void {
    fileName.textContent = opts.filename;
    specLabel.textContent = opts.filename;
    empty.hidden = !opts.empty;
    if (markdown === lastSource) return;
    lastSource = markdown;
    renderMarkdown(code, markdown);
    const count = countWords(markdown);
    words.textContent = `${count.toLocaleString("en-GB")} ${count === 1 ? "word" : "words"}`;
  }

  function showCopied(): void {
    const label = copyButton.querySelector(".copy-btn__label");
    copyButton.classList.add("is-copied");
    if (label) label.textContent = "Copied";
    stamp.classList.add("is-visible");
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => {
      copyButton.classList.remove("is-copied");
      if (label) label.textContent = "Copy spec";
      stamp.classList.remove("is-visible");
    }, COPIED_MS);
  }

  function reveal(headings: string[]): void {
    const wanted = headings.map((heading) => heading.toLowerCase());
    for (const el of code.querySelectorAll<HTMLElement>(".md-h2")) {
      const textValue = (el.textContent ?? "").replace(/^#+\s*/, "").toLowerCase();
      if (wanted.some((heading) => textValue.startsWith(heading))) {
        scroll.scrollTo({
          top: Math.max(0, el.offsetTop - 16),
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
        return;
      }
    }
  }

  setTarget(target);

  return { el, title, copyButton, render, setTarget, showCopied, reveal };
}
