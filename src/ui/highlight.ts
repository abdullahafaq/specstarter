/**
 * Light Markdown tinting for the preview.
 *
 * The preview shows the prompt as plain text (that is what you paste), with
 * headings, bold text, inline code, list markers and table pipes tinted so
 * the structure is easy to scan. It is line based and builds text nodes only,
 * so anything typed by the user is shown as text, never parsed as HTML.
 */

import { h } from "./dom";

const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g;

function inline(textValue: string): Node[] {
  const out: Node[] = [];
  let last = 0;
  for (const match of textValue.matchAll(INLINE)) {
    const index = match.index ?? 0;
    const token = match[0];
    if (index > last) out.push(document.createTextNode(textValue.slice(last, index)));
    if (token.startsWith("**")) {
      out.push(
        h(
          "span",
          { class: "md-strong" },
          h("span", { class: "md-mark" }, "**"),
          token.slice(2, -2),
          h("span", { class: "md-mark" }, "**"),
        ),
      );
    } else {
      out.push(h("span", { class: "md-code" }, token));
    }
    last = index + token.length;
  }
  if (last < textValue.length) out.push(document.createTextNode(textValue.slice(last)));
  return out;
}

function line(raw: string): Node[] {
  const heading = /^(#{1,6})(\s+)(.*)$/.exec(raw);
  if (heading) {
    const level = Math.min(heading[1]?.length ?? 1, 3);
    return [
      h(
        "span",
        { class: `md-h${level}` },
        h("span", { class: "md-mark" }, `${heading[1] ?? ""}${heading[2] ?? ""}`),
        ...inline(heading[3] ?? ""),
      ),
    ];
  }

  if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(raw)) {
    return [h("span", { class: "md-rule" }, raw)];
  }

  if (/^\s*\|/.test(raw)) {
    // Table row: tint the pipes and the separator row, keep the cells readable.
    if (/^[\s|:-]+$/.test(raw)) return [h("span", { class: "md-mark" }, raw)];
    const parts = raw.split(/(?<!\\)(\|)/);
    return [
      h(
        "span",
        { class: "md-table" },
        ...parts.flatMap((part) => (part === "|" ? [h("span", { class: "md-mark" }, "|")] : inline(part))),
      ),
    ];
  }

  if (/^\s*>/.test(raw)) {
    return [h("span", { class: "md-quote" }, ...inline(raw))];
  }

  const list = /^(\s*)([-*+]|\d+\.)(\s+\[[ xX]\])?(\s+)(.*)$/.exec(raw);
  if (list) {
    return [
      document.createTextNode(list[1] ?? ""),
      h("span", { class: "md-mark" }, `${list[2] ?? ""}${list[3] ?? ""}${list[4] ?? ""}`),
      ...inline(list[5] ?? ""),
    ];
  }

  return inline(raw);
}

/** Renders Markdown source as tinted plain text inside `target`. */
export function renderMarkdown(target: HTMLElement, source: string): void {
  const frag = document.createDocumentFragment();
  const lines = source.split("\n");
  lines.forEach((raw, i) => {
    for (const node of line(raw)) frag.appendChild(node);
    if (i < lines.length - 1) frag.appendChild(document.createTextNode("\n"));
  });
  target.replaceChildren(frag);
}

/** Counts words the way a person would: runs of letters or digits. */
export function countWords(source: string): number {
  const matches = source.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);
  return matches ? matches.length : 0;
}
