/**
 * The building blocks every step is made from. Each one is a real form control
 * underneath (radio buttons, checkboxes, a text input), so keyboard use and
 * screen readers work the way people already expect.
 */

import { LIMITS } from "../state";
import { type Child, h, uid } from "./dom";
import { icon } from "./icons";

export interface CardOption {
  id: string;
  label: string;
  blurb?: string;
  icon?: string;
  /** Extra content under the blurb, such as tags or a parts list. */
  extra?: Child | Child[];
}

/** A one-from-many choice drawn as big cards. Arrow keys move between them, Enter or Space picks. */
export function radioCards(opts: {
  name: string;
  legend: string;
  legendHidden?: boolean;
  help?: string;
  options: CardOption[];
  value: string | null;
  onChange: (id: string) => void;
  variant?: "grid" | "wide" | "three";
  cardClass?: string;
  /** Put the label on the icon row (used by the wide stack cards). */
  labelInTop?: boolean;
}): HTMLFieldSetElement {
  const helpId = opts.help ? uid("help") : null;
  const variantClass =
    opts.variant === "wide" ? " cards--wide" : opts.variant === "three" ? " cards--three" : "";
  const list = h("div", { class: `cards${variantClass}` });

  for (const option of opts.options) {
    const input = h("input", {
      type: "radio",
      name: opts.name,
      value: option.id,
      checked: option.id === opts.value,
      onchange: () => opts.onChange(option.id),
      onkeydown: (event: Event) => {
        if ((event as KeyboardEvent).key === "Enter") {
          event.preventDefault();
          input.click();
        }
      },
    });
    const labelId = uid("card");
    const blurbId = option.blurb ? uid("card-blurb") : null;
    input.setAttribute("aria-labelledby", labelId);
    if (blurbId) input.setAttribute("aria-describedby", blurbId);

    list.appendChild(
      h(
        "label",
        { class: `card${opts.cardClass ? ` ${opts.cardClass}` : ""}` },
        input,
        h(
          "span",
          { class: "card__top" },
          option.icon ? icon(option.icon, "card__icon") : null,
          opts.labelInTop ? h("span", { class: "card__label", id: labelId }, option.label) : null,
          h("span", { class: "card__tick" }, icon("check")),
        ),
        opts.labelInTop ? null : h("span", { class: "card__label", id: labelId }, option.label),
        option.blurb ? h("span", { class: "card__blurb", id: blurbId }, option.blurb) : null,
        option.extra ?? null,
      ),
    );
  }

  return h(
    "fieldset",
    { class: "field-group", "aria-describedby": helpId },
    h("legend", { class: `field-group__label${opts.legendHidden ? " visually-hidden" : ""}` }, opts.legend),
    opts.help ? h("p", { class: "field-group__help", id: helpId }, opts.help) : null,
    list,
  );
}

export interface ChipOption {
  id: string;
  label: string;
  description?: string;
}

/** A many-from-many choice drawn as pill-shaped chips. */
export function chipGroup(opts: {
  legend: string;
  help?: string;
  options: ChipOption[];
  values: string[];
  onChange: (values: string[]) => void;
}): HTMLFieldSetElement {
  const helpId = opts.help ? uid("help") : null;
  const selected = new Set(opts.values);
  // Values that are not in the option list (for example from an older shared link) are kept as they are.
  const known = new Set(opts.options.map((o) => o.id));
  const extras = opts.values.filter((id) => !known.has(id));
  const list = h("div", { class: "chips" });

  for (const option of opts.options) {
    const input = h("input", {
      type: "checkbox",
      value: option.id,
      checked: selected.has(option.id),
      title: option.description,
      onchange: () => {
        if (input.checked) selected.add(option.id);
        else selected.delete(option.id);
        // Keep the order of the option list, so the output is stable.
        opts.onChange(
          opts.options
            .map((o) => o.id)
            .filter((id) => selected.has(id))
            .concat(extras),
        );
      },
    });
    list.appendChild(
      h("label", { class: "chip" }, input, h("span", { class: "chip__box" }, icon("check")), option.label),
    );
  }

  return h(
    "fieldset",
    { class: "field-group", "aria-describedby": helpId },
    h("legend", { class: "field-group__label" }, opts.legend),
    opts.help ? h("p", { class: "field-group__help", id: helpId }, opts.help) : null,
    list,
  );
}

export interface CheckItem {
  id: string;
  label: string;
  description?: string;
  /** Shown in a monospace line, for data fields. */
  detail?: string;
  suggested?: boolean;
}

/** A checklist with one row per item, for pages and data. */
export function checklist(opts: {
  legend: string;
  help?: string;
  items: CheckItem[];
  values: string[];
  onChange: (values: string[]) => void;
}): HTMLFieldSetElement {
  const helpId = opts.help ? uid("help") : null;
  const selected = new Set(opts.values);
  const known = new Set(opts.items.map((i) => i.id));
  const extras = opts.values.filter((id) => !known.has(id));
  const list = h("div", { class: "checklist" });

  for (const item of opts.items) {
    const labelId = uid("row");
    const descId = item.description || item.detail ? uid("row-desc") : null;
    const input = h("input", {
      type: "checkbox",
      value: item.id,
      checked: selected.has(item.id),
      "aria-labelledby": labelId,
      "aria-describedby": descId,
      onchange: () => {
        if (input.checked) selected.add(item.id);
        else selected.delete(item.id);
        opts.onChange(
          opts.items
            .map((i) => i.id)
            .filter((id) => selected.has(id))
            .concat(extras),
        );
      },
    });
    list.appendChild(
      h(
        "label",
        { class: "check-row" },
        input,
        h("span", { class: "chip__box" }, icon("check")),
        h(
          "span",
          { class: "check-row__text" },
          h("span", { class: "check-row__label", id: labelId }, item.label),
          descId
            ? h(
                "span",
                { id: descId, class: "check-row__text" },
                item.description ? h("span", { class: "check-row__desc" }, item.description) : null,
                item.detail ? h("span", { class: "check-row__fields" }, item.detail) : null,
              )
            : null,
        ),
        item.suggested ? h("span", { class: "tag tag--accent" }, "suggested") : h("span"),
      ),
    );
  }

  return h(
    "fieldset",
    { class: "field-group", "aria-describedby": helpId },
    h("legend", { class: "field-group__label" }, opts.legend),
    opts.help ? h("p", { class: "field-group__help", id: helpId }, opts.help) : null,
    list,
  );
}

const MAX_OWN_ITEMS = LIMITS.customItems;
const MAX_OWN_LENGTH = LIMITS.customItem;

/** "Add your own": a small input that adds free-text items, each removable. */
export function ownItems(opts: {
  label: string;
  placeholder: string;
  items: string[];
  onChange: (items: string[]) => void;
  announce: (message: string) => void;
}): HTMLElement {
  let items = [...opts.items];
  const inputId = uid("own");
  const helpId = uid("own-help");
  const list = h("ul", { class: "own__list", "aria-label": opts.label });
  const help = h("p", { class: "field__help", id: helpId });
  const input = h("input", {
    class: "input",
    id: inputId,
    type: "text",
    name: inputId,
    autocomplete: "off",
    maxlength: MAX_OWN_LENGTH,
    placeholder: opts.placeholder,
    "aria-describedby": helpId,
    onkeydown: (event: Event) => {
      if ((event as KeyboardEvent).key === "Enter") {
        event.preventDefault();
        add();
      }
    },
  });
  const addBtn = h("button", { type: "button", class: "btn", onclick: () => add() }, icon("plus"), "Add");

  function setHelp(): void {
    help.textContent =
      items.length >= MAX_OWN_ITEMS ? `That's the limit of ${MAX_OWN_ITEMS}. Remove one to add another.` : "";
  }

  function renderList(): void {
    list.replaceChildren();
    for (const [index, item] of items.entries()) {
      list.appendChild(
        h(
          "li",
          { class: "own-item" },
          h("span", { class: "own-item__text", title: item }, item),
          h(
            "button",
            {
              type: "button",
              class: "own-item__remove",
              "aria-label": `Remove ${item}`,
              onclick: () => remove(index),
            },
            icon("x"),
          ),
        ),
      );
    }
    list.hidden = items.length === 0;
    setHelp();
  }

  function add(): void {
    const value = input.value.replace(/\s+/g, " ").trim();
    if (!value) {
      input.focus();
      return;
    }
    if (items.length >= MAX_OWN_ITEMS) {
      setHelp();
      return;
    }
    if (items.some((item) => item.toLowerCase() === value.toLowerCase())) {
      help.textContent = `"${value}" is already on the list.`;
      return;
    }
    items = [...items, value];
    input.value = "";
    opts.onChange(items);
    renderList();
    opts.announce(`Added ${value}.`);
    input.focus();
  }

  function remove(index: number): void {
    const removed = items[index];
    items = items.filter((_, i) => i !== index);
    opts.onChange(items);
    renderList();
    if (removed) opts.announce(`Removed ${removed}.`);
    input.focus();
  }

  renderList();

  return h(
    "div",
    { class: "own" },
    h("label", { class: "field__label", for: inputId }, opts.label),
    h("div", { class: "own__form" }, input, addBtn),
    help,
    list,
  );
}

/** A labelled single-line or multi-line text field. */
export function textField(opts: {
  label: string;
  help?: string;
  value: string;
  placeholder?: string;
  multiline?: boolean;
  maxLength: number;
  name: string;
  autocomplete?: string;
  onInput: (value: string) => void;
}): HTMLElement {
  const id = uid(opts.name);
  const helpId = opts.help ? uid("help") : null;
  const attrs = {
    id,
    name: opts.name,
    class: opts.multiline ? "textarea" : "input",
    placeholder: opts.placeholder,
    maxlength: opts.maxLength,
    autocomplete: opts.autocomplete ?? "off",
    "aria-describedby": helpId,
    value: opts.value,
    oninput: (event: Event) => opts.onInput((event.target as HTMLInputElement | HTMLTextAreaElement).value),
  };
  const control = opts.multiline
    ? h("textarea", { ...attrs, rows: 3 })
    : h("input", { ...attrs, type: "text" });
  return h(
    "div",
    { class: "field" },
    h("label", { class: "field__label", for: id }, opts.label),
    control,
    opts.help ? h("p", { class: "field__help", id: helpId }, opts.help) : null,
  );
}
