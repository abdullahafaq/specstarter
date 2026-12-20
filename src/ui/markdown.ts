/**
 * A small, safe Markdown renderer for the spec document.
 *
 * It understands only what the generator writes: headings, paragraphs, bold,
 * inline code, italics, tables, bullet, numbered and `- [ ]` task lists
 * (nested by indentation), block quotes, fenced code and rules. Everything is
 * built as DOM nodes from text, never with innerHTML, so whatever a person
 * typed into the wizard can only ever appear as text.
 *
 * The result is split into sections, one per `## ` heading (plus an intro for
 * the title and opening lines), so the preview can tell which part of the
 * document changed.
 */

import { h } from "./dom";

export interface DocSection {
  /** Stable name: the heading text, lower-cased ("intro" for the part before the first `##`). */
  key: string;
  /** The Markdown this section was made from. Two equal sources render identically. */
  source: string;
  /** The heading text, or an empty string for the intro. */
  heading: string;
  el: HTMLElement;
}

const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|(?<![*\w])\*[^*\s][^*\n]*?\*(?![*\w]))/g;

/** Inline formatting: **bold**, `code` and *italic*. Anything else stays text. */
export function inlineNodes(value: string): Node[] {
  const out: Node[] = [];
  let last = 0;
  for (const match of value.matchAll(INLINE)) {
    const index = match.index ?? 0;
    const token = match[0];
    if (index > last) out.push(document.createTextNode(value.slice(last, index)));
    if (token.startsWith("**")) out.push(h("strong", null, ...inlineNodes(token.slice(2, -2))));
    else if (token.startsWith("`")) out.push(h("code", null, token.slice(1, -1)));
    else out.push(h("em", null, token.slice(1, -1)));
    last = index + token.length;
  }
  if (last < value.length) out.push(document.createTextNode(value.slice(last)));
  return out;
}

function splitRow(line: string): string[] {
  let body = line.trim();
  if (body.startsWith("|")) body = body.slice(1);
  if (body.endsWith("|") && !body.endsWith("\\|")) body = body.slice(0, -1);
  return body.split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, "|").trim());
}

const isSeparator = (line: string): boolean => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

interface Item {
  indent: number;
  ordered: boolean;
  text: string;
}

function buildList(items: Item[]): HTMLElement {
  const root = items[0];
  const rootIndent = root?.indent ?? 0;
  const ordered = root?.ordered ?? false;
  const task = items.every((item) => item.indent > rootIndent || /^\[[ xX]\]\s/.test(item.text));
  const list = h(ordered ? "ol" : "ul", task && !ordered ? { class: "tasks" } : null);

  let i = 0;
  while (i < items.length) {
    const item = items[i] as Item;
    const children: Item[] = [];
    i += 1;
    while (i < items.length && (items[i] as Item).indent > rootIndent) {
      children.push(items[i] as Item);
      i += 1;
    }
    const checkbox = /^\[([ xX])\]\s+(.*)$/.exec(item.text);
    const li = h("li", checkbox && !ordered ? { class: "task" } : null);
    if (checkbox && !ordered) {
      const checked = checkbox[1] !== " ";
      li.append(
        h("span", { class: `task__box${checked ? " is-checked" : ""}`, "aria-hidden": "true" }),
        h("span", { class: "visually-hidden" }, checked ? "Done: " : "To do: "),
        h("span", null, ...inlineNodes(checkbox[2] ?? "")),
      );
    } else {
      li.append(...inlineNodes(item.text));
    }
    if (children.length > 0) li.appendChild(buildList(children));
    list.appendChild(li);
  }
  return list;
}

/** Renders Markdown lines to block elements. */
function renderBlocks(lines: string[]): HTMLElement[] {
  const blocks: HTMLElement[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const fence = /^\s*```/.exec(line);
    if (fence) {
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !/^\s*```/.test(lines[i] ?? "")) {
        body.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      blocks.push(h("pre", null, h("code", null, body.join("\n"))));
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = Math.min(heading[1]?.length ?? 1, 3) as 1 | 2 | 3;
      blocks.push(h(`h${level}` as "h1" | "h2" | "h3", null, ...inlineNodes(heading[2] ?? "")));
      i += 1;
      continue;
    }

    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push(h("hr"));
      i += 1;
      continue;
    }

    if (/^\s*\|/.test(line) && isSeparator(lines[i + 1] ?? "")) {
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i] ?? "")) {
        rows.push(splitRow(lines[i] ?? ""));
        i += 1;
      }
      blocks.push(
        h(
          "div",
          { class: "table-wrap" },
          h(
            "table",
            null,
            h(
              "thead",
              null,
              h("tr", null, ...head.map((cell) => h("th", { scope: "col" }, ...inlineNodes(cell)))),
            ),
            h(
              "tbody",
              null,
              ...rows.map((row) => h("tr", null, ...row.map((cell) => h("td", null, ...inlineNodes(cell))))),
            ),
          ),
        ),
      );
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i] ?? "")) {
        quoted.push((lines[i] ?? "").replace(/^\s*>\s?/, ""));
        i += 1;
      }
      blocks.push(h("blockquote", null, ...renderBlocks(quoted)));
      continue;
    }

    if (LIST_ITEM.test(line)) {
      const items: Item[] = [];
      while (i < lines.length) {
        const current = lines[i] ?? "";
        const match = LIST_ITEM.exec(current);
        if (match) {
          items.push({
            indent: (match[1] ?? "").replace(/\t/g, "  ").length,
            ordered: /^\d/.test(match[2] ?? ""),
            text: match[3] ?? "",
          });
          i += 1;
        } else if (/^\s+\S/.test(current) && items.length > 0) {
          // A wrapped line belongs to the item above.
          const last = items[items.length - 1] as Item;
          last.text = `${last.text} ${current.trim()}`;
          i += 1;
        } else {
          break;
        }
      }
      blocks.push(buildList(items));
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length) {
      const current = lines[i] ?? "";
      if (
        current.trim() === "" ||
        /^(#{1,6}\s|\s*```|\s*>|\s*\|)/.test(current) ||
        LIST_ITEM.test(current) ||
        /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(current)
      ) {
        break;
      }
      paragraph.push(current.trim());
      i += 1;
    }
    if (paragraph.length === 0) {
      i += 1;
      continue;
    }
    blocks.push(h("p", null, ...inlineNodes(paragraph.join(" "))));
  }
  return blocks;
}

/** Splits Markdown into sections at each `## ` heading and renders every one. */
export function renderSections(markdown: string): DocSection[] {
  const groups: { heading: string; lines: string[] }[] = [{ heading: "", lines: [] }];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    const match = !inFence ? /^##\s+(.*)$/.exec(line) : null;
    if (match) groups.push({ heading: (match[1] ?? "").trim(), lines: [line] });
    else (groups[groups.length - 1] as { lines: string[] }).lines.push(line);
  }

  const seen = new Map<string, number>();
  const sections: DocSection[] = [];
  for (const group of groups) {
    if (group.heading === "" && group.lines.every((l) => l.trim() === "")) continue;
    const base = group.heading === "" ? "intro" : group.heading.toLowerCase();
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const el = h(
      "section",
      { class: "doc-section", "data-heading": group.heading },
      ...renderBlocks(group.lines),
    );
    sections.push({
      key: count === 0 ? base : `${base}#${count}`,
      source: group.lines.join("\n").trim(),
      heading: group.heading,
      el,
    });
  }
  return sections;
}
