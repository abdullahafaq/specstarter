/**
 * The building blocks every step is made from. Each one is a real form control
 * underneath (radio buttons, checkboxes, a text input), so keyboard use and
 * screen readers work the way people already expect.
 */

import { type Child, h, uid } from "./dom";
import { icon } from "./icons";

export interface CardOption {
  id: string;
  label: string;
  blurb?: string;
  icon?: string;
  /** Extra content inside the card under the blurb, such as a parts list. Shown only while the card is picked when `cardClass` says so. */
  extra?: Child | Child[];
  /** Content under the card that holds its own form controls. It can't live inside the card's label. Shown while picked. */
  panel?: HTMLElement | null;
}

/** A one-from-many choice drawn as cards. Arrow keys move between them, Enter or Space picks. */
export function radioCards(opts: {
  name: string;
  legend: string;
  legendHidden?: boolean;
  help?: string;
  options: CardOption[];
  value: string | null;
  onChange: (id: string) => void;
  /** "grid" is two columns, "wide" and "three" are one column. */
  variant?: "grid" | "wide" | "three";
  /** "compact" puts the icon beside the label. */
  compact?: boolean;
  cardClass?: string;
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

    const classes = ["card", opts.compact ? "card--compact" : "", opts.cardClass ?? ""].filter(Boolean);
    list.appendChild(
      h(
        "div",
        { class: "card-wrap" },
        h(
          "label",
          { class: classes.join(" ") },
          input,
          h(
            "span",
            { class: "card__top" },
            option.icon ? icon(option.icon, "card__icon") : null,
            h("span", { class: "card__label", id: labelId }, option.label),
            h("span", { class: "card__tick" }, icon("check")),
          ),
          option.blurb ? h("span", { class: "card__blurb", id: blurbId }, option.blurb) : null,
          option.extra ?? null,
        ),
        option.panel ? h("div", { class: "card-panel" }, option.panel) : null,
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

/**
 * A checklist with one row per item, for pages, data and "not now". `items` are the relevant ones;
 * `moreItems` (the rest of the catalogue) sit behind a "Show all" button.
 */
export function checklist(opts: {
  legend: string;
  help?: string;
  items: CheckItem[];
  moreItems?: CheckItem[];
  /** Completes "Show all N ...", for example "pages". */
  moreNoun?: string;
  values: string[];
  onChange: (values: string[]) => void;
}): HTMLFieldSetElement {
  const helpId = opts.help ? uid("help") : null;
  const more = opts.moreItems ?? [];
  const all = [...opts.items, ...more];
  const selected = new Set(opts.values);
  const known = new Set(all.map((i) => i.id));
  const extras = opts.values.filter((id) => !known.has(id));
  const moreIds = new Set(more.map((i) => i.id));

  const buildRow = (item: CheckItem): HTMLElement => {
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
          all
            .map((i) => i.id)
            .filter((id) => selected.has(id))
            .concat(extras),
        );
        syncToggle();
      },
    });
    return h(
      "label",
      { class: "check-row" },
      input,
      h("span", { class: "chip__box" }, icon("check")),
      h(
        "span",
        { class: "check-row__text" },
        h(
          "span",
          { class: "check-row__head" },
          h("span", { class: "check-row__label", id: labelId }, item.label),
          item.suggested ? h("span", { class: "tag tag--accent" }, "suggested") : null,
        ),
        descId
          ? h(
              "span",
              { id: descId, class: "check-row__text" },
              item.description ? h("span", { class: "check-row__desc" }, item.description) : null,
              item.detail ? h("span", { class: "check-row__fields" }, item.detail) : null,
            )
          : null,
      ),
    );
  };

  const list = h("div", { class: "checklist" }, opts.items.map(buildRow));
  const moreId = uid("more");
  const moreList = h(
    "div",
    { class: "checklist checklist--more", id: moreId, hidden: true },
    more.length > 0 ? h("p", { class: "checklist__sub" }, "Everything else") : null,
    more.map(buildRow),
  );
  let open = false;
  const toggle = h("button", {
    type: "button",
    class: "btn btn--ghost show-all",
    "aria-controls": moreId,
    "aria-expanded": "false",
    onclick: () => {
      open = !open;
      moreList.hidden = !open;
      syncToggle();
    },
  });
  function syncToggle(): void {
    const picked = [...moreIds].filter((id) => selected.has(id)).length;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open
      ? "Show fewer"
      : `Show all ${all.length} ${opts.moreNoun ?? "options"}${picked > 0 ? ` (${picked} picked inside)` : ""}`;
    toggle.prepend(icon(open ? "chevronUp" : "chevronDown"));
  }
  syncToggle();

  return h(
    "fieldset",
    { class: "field-group", "aria-describedby": helpId },
    h("legend", { class: "field-group__label" }, opts.legend),
    opts.help ? h("p", { class: "field-group__help", id: helpId }, opts.help) : null,
    list,
    more.length > 0 ? [toggle, moreList] : null,
  );
}

export interface OwnField {
  key: string;
  label: string;
  kind: "text" | "select";
  placeholder?: string;
  help?: string;
  maxLength?: number;
  required?: boolean;
  options?: { value: string; label: string }[];
}

type Values = Record<string, string>;

/**
 * "Add your own": a bordered form with labelled fields, and the items added so far as editable rows.
 * Edit loads a row back into the form; Remove deletes it. `read` and `make` convert between an item and
 * its form values, and `make` returns null when the values aren't valid.
 */
export function ownList<T>(opts: {
  title: string;
  /** Singular, for "Add page", "Edit page". */
  noun: string;
  intro?: string;
  fields: OwnField[];
  items: T[];
  max: number;
  read: (item: T) => Values;
  make: (values: Values) => T | null;
  /** The line under a row's name. */
  detail: (item: T) => string;
  onChange: (items: T[]) => void;
  announce: (message: string) => void;
}): HTMLElement {
  let items = [...opts.items];
  let editing = -1;
  const name = opts.fields[0]?.key ?? "name";
  const listId = uid("own-list");
  const list = h("ul", { class: "own-rows", id: listId, "aria-label": "Added by you" });
  const heading = h("h3", { class: "own-form__title" }, opts.title);
  const message = h("p", { class: "own-form__message", role: "status" });
  const controls = new Map<string, HTMLInputElement | HTMLSelectElement>();

  const fieldEls = opts.fields.map((field) => {
    const id = uid(`own-${field.key}`);
    const helpId = field.help ? uid("own-help") : null;
    const control =
      field.kind === "select"
        ? h(
            "select",
            { class: "input select", id, "aria-describedby": helpId },
            (field.options ?? []).map((o) => h("option", { value: o.value }, o.label)),
          )
        : h("input", {
            class: "input",
            id,
            type: "text",
            autocomplete: "off",
            maxlength: field.maxLength,
            placeholder: field.placeholder,
            "aria-describedby": helpId,
            "aria-required": field.required ? "true" : null,
            onkeydown: (event: Event) => {
              if ((event as KeyboardEvent).key === "Enter") {
                event.preventDefault();
                submit();
              }
            },
          });
    controls.set(field.key, control);
    return h(
      "div",
      { class: "field" },
      h(
        "label",
        { class: "field__label", for: id },
        field.label,
        field.required ? "" : h("span", { class: "field__opt" }, " (optional)"),
      ),
      control,
      field.help ? h("p", { class: "field__help", id: helpId }, field.help) : null,
    );
  });

  const submitBtn = h("button", { type: "button", class: "btn btn--primary", onclick: () => submit() });
  const cancelBtn = h(
    "button",
    { type: "button", class: "btn btn--ghost", hidden: true, onclick: () => resetForm() },
    "Cancel",
  );

  function setSubmitLabel(): void {
    submitBtn.replaceChildren(
      icon(editing >= 0 ? "check" : "plus"),
      editing >= 0 ? "Save changes" : `Add ${opts.noun}`,
    );
    heading.textContent = editing >= 0 ? `Edit ${opts.noun}` : opts.title;
    cancelBtn.hidden = editing < 0;
  }

  function resetForm(): void {
    editing = -1;
    for (const control of controls.values())
      control.value = control instanceof HTMLSelectElement ? (control.options[0]?.value ?? "") : "";
    message.textContent = "";
    setSubmitLabel();
    renderRows();
  }

  function values(): Values {
    const out: Values = {};
    for (const [key, control] of controls) out[key] = control.value.replace(/\s+/g, " ").trim();
    return out;
  }

  function submit(): void {
    const v = values();
    const nameControl = controls.get(name);
    if (!v[name]) {
      message.textContent = `Give the ${opts.noun} a name first.`;
      nameControl?.focus();
      return;
    }
    if (editing < 0 && items.length >= opts.max) {
      message.textContent = `That's the limit of ${opts.max}. Remove one to add another.`;
      return;
    }
    const clash = items.some(
      (item, i) =>
        i !== editing && (opts.read(item)[name] ?? "").toLowerCase() === (v[name] ?? "").toLowerCase(),
    );
    if (clash) {
      message.textContent = `"${v[name]}" is already on your list.`;
      nameControl?.focus();
      return;
    }
    const made = opts.make(v);
    if (!made) {
      message.textContent = "That didn't look right. Check the fields and try again.";
      return;
    }
    const wasEditing = editing >= 0;
    items = wasEditing ? items.map((item, i) => (i === editing ? made : item)) : [...items, made];
    opts.onChange(items);
    opts.announce(`${wasEditing ? "Saved" : "Added"} ${v[name]}.`);
    resetForm();
    nameControl?.focus();
  }

  function edit(index: number): void {
    const item = items[index];
    if (item === undefined) return;
    editing = index;
    const v = opts.read(item);
    for (const [key, control] of controls) control.value = v[key] ?? "";
    message.textContent = "";
    setSubmitLabel();
    renderRows();
    controls.get(name)?.focus();
    controls.get(name)?.scrollIntoView({ block: "nearest" });
  }

  function remove(index: number): void {
    const item = items[index];
    if (item === undefined) return;
    const label = opts.read(item)[name] ?? opts.noun;
    items = items.filter((_, i) => i !== index);
    if (editing === index) editing = -1;
    else if (editing > index) editing -= 1;
    opts.onChange(items);
    opts.announce(`Removed ${label}.`);
    if (editing < 0) resetForm();
    else renderRows();
    controls.get(name)?.focus();
  }

  function renderRows(): void {
    list.replaceChildren();
    for (const [index, item] of items.entries()) {
      const label = opts.read(item)[name] ?? "";
      const detail = opts.detail(item);
      list.appendChild(
        h(
          "li",
          { class: `own-row${index === editing ? " is-editing" : ""}` },
          h(
            "span",
            { class: "own-row__text" },
            h("span", { class: "own-row__name" }, label),
            detail ? h("span", { class: "own-row__detail" }, detail) : null,
          ),
          h(
            "span",
            { class: "own-row__actions" },
            h(
              "button",
              {
                type: "button",
                class: "btn btn--quiet",
                "aria-label": `Edit ${label}`,
                onclick: () => edit(index),
              },
              "Edit",
            ),
            h(
              "button",
              {
                type: "button",
                class: "btn btn--quiet",
                "aria-label": `Remove ${label}`,
                onclick: () => remove(index),
              },
              "Remove",
            ),
          ),
        ),
      );
    }
    list.hidden = items.length === 0;
  }

  setSubmitLabel();
  renderRows();

  return h(
    "div",
    { class: "own-panel", role: "group", "aria-label": opts.title },
    heading,
    opts.intro ? h("p", { class: "own-panel__intro" }, opts.intro) : null,
    list,
    h(
      "div",
      { class: "own-form" },
      fieldEls,
      message,
      h("div", { class: "own-form__actions" }, submitBtn, cancelBtn),
    ),
  );
}

/** A checkbox drawn as a card, with a one-line explanation. */
export function toggleCard(opts: {
  label: string;
  help: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}): HTMLElement {
  const labelId = uid("toggle");
  const helpId = uid("toggle-help");
  const input = h("input", {
    type: "checkbox",
    checked: opts.checked,
    "aria-labelledby": labelId,
    "aria-describedby": helpId,
    onchange: () => opts.onChange(input.checked),
  });
  return h(
    "label",
    { class: "toggle-card" },
    input,
    h("span", { class: "chip__box" }, icon("check")),
    h(
      "span",
      { class: "check-row__text" },
      h("span", { class: "check-row__label", id: labelId }, opts.label),
      h("span", { class: "check-row__desc", id: helpId }, opts.help),
    ),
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
