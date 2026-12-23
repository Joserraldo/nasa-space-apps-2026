/**
 * Full-screen native modal shell of the start screens. The stage keeps the 16:9 frame of the mockups
 * (`--u` = one mockup pixel); backgrounds bleed to the edges of the real screen.
 * `onCancel` runs on Escape; without it Escape does nothing (the title has nowhere to go back to).
 */
export function createInicioDialog(label: string, variant: string, onCancel?: () => void) {
  const dialog = document.createElement("dialog");
  dialog.className = `ui-inicio ui-inicio--${variant}`;
  dialog.setAttribute("aria-label", label);
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    onCancel?.();
  });
  const stage = document.createElement("div");
  stage.className = "ui-inicio__stage";
  dialog.append(stage);
  return { dialog, stage };
}
