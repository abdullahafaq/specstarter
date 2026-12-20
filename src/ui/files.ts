/** Clipboard and download helpers. Both work entirely in the browser. */

/** Copies text, falling back to a hidden textarea where the Clipboard API is unavailable (old browsers, file://). */
export async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Fall through to the older method below.
  }
  const area = document.createElement("textarea");
  area.value = value;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

/** Saves text as a file using a temporary object URL. Nothing is uploaded anywhere. */
export function downloadText(filename: string, value: string): void {
  const blob = new Blob([value], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The name a downloaded spec gets. Coding targets save it as SPEC.md, which is what the spec, AGENTS.md
 * and groundwork all expect. Lovable and Bolt specs never mention SPEC.md (you paste them), so those keep
 * a name taken from the project.
 */
export function specFilename(target: string, projectName: string): string {
  if (target !== "lovable" && target !== "bolt") return "SPEC.md";
  const slug = slugify(projectName);
  return slug ? `${slug}-spec.md` : "spec.md";
}

/** Turns a project name into a safe file name: "My Cool App!" becomes "my-cool-app". Empty if nothing usable is left. */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}
