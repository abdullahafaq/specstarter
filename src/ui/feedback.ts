/**
 * Feedback for things that happen out of sight: a polite live region for
 * screen readers, and small toasts (some with an Undo button) for everyone.
 */

import { h } from "./dom";

const TOAST_MS = 6000;

export interface Feedback {
  /** Says something to screen reader users without moving focus. */
  announce: (message: string) => void;
  /** Shows a short toast. With an action, the toast stays a little longer and offers a button. */
  toast: (message: string, action?: { label: string; run: () => void }) => void;
}

export function createFeedback(root: HTMLElement): Feedback {
  const live = h("div", {
    class: "visually-hidden",
    role: "status",
    "aria-live": "polite",
    "aria-atomic": "true",
  });
  const region = h("div", { class: "toast-region" });
  root.append(live, region);

  let clearTimer = 0;
  let toastTimer = 0;

  function announce(message: string): void {
    // Clear first so the same message twice in a row is still read out.
    live.textContent = "";
    window.clearTimeout(clearTimer);
    window.requestAnimationFrame(() => {
      live.textContent = message;
    });
    clearTimer = window.setTimeout(() => {
      live.textContent = "";
    }, 4000);
  }

  function toast(message: string, action?: { label: string; run: () => void }): void {
    window.clearTimeout(toastTimer);
    region.replaceChildren();
    const el = h(
      "div",
      { class: action ? "toast" : "toast toast--plain" },
      h("span", null, message),
      action
        ? h(
            "button",
            {
              type: "button",
              class: "toast__action",
              onclick: () => {
                window.clearTimeout(toastTimer);
                region.replaceChildren();
                action.run();
              },
            },
            action.label,
          )
        : null,
    );
    region.appendChild(el);
    announce(action ? `${message} ${action.label} is available.` : message);
    toastTimer = window.setTimeout(() => region.replaceChildren(), action ? TOAST_MS + 2000 : TOAST_MS / 2);
  }

  return { announce, toast };
}
