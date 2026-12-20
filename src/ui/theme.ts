/**
 * Light and dark theme. The page follows your system setting until you press
 * the toggle; after that your choice is remembered in localStorage.
 * A small inline script in index.html applies the theme before first paint,
 * so there is no flash of the wrong colours.
 */

export const THEME_KEY = "specstarter:theme";

type Theme = "light" | "dark";

function stored(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function system(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function apply(theme: Theme, button: HTMLButtonElement | null): void {
  document.documentElement.dataset.theme = theme;
  if (button) {
    const next = theme === "dark" ? "light" : "dark";
    button.setAttribute("aria-label", `Switch to ${next} theme`);
    button.title = `Switch to ${next} theme`;
  }
}

export function initTheme(button: HTMLButtonElement | null): void {
  apply(stored() ?? system(), button);

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (!stored()) apply(system(), button);
  });

  if (!button) return;
  button.hidden = false;
  button.addEventListener("click", () => {
    const next: Theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode or storage disabled: the toggle still works for this visit.
    }
    apply(next, button);
  });
}
