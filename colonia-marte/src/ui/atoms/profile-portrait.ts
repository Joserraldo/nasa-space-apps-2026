/** The explorer portrait (illustrated astronaut) over a radial tint chosen from the profile colors. */
export function createProfilePortrait(tint: string, className = "") {
  const frame = document.createElement("span");
  frame.className = `ui-portrait ${className}`.trim();
  frame.style.setProperty("--tint", tint);
  const image = document.createElement("img");
  Object.assign(image, { src: "/ui/letra/nino.webp", alt: "", width: 256, height: 256, decoding: "async" });
  frame.append(image);
  return frame;
}

/** Earned patches (images) and empty dashed slots, as in the mockup credential. */
export interface PatchImage { src: string; label: string }

export function createPatchRow(patches: readonly (PatchImage | null)[], emptyLabel: string, className = "") {
  const row = document.createElement("span");
  row.className = `ui-patches ${className}`.trim();
  for (const patch of patches) {
    if (patch) {
      const image = document.createElement("img");
      Object.assign(image, { src: patch.src, alt: patch.label, width: 42, height: 42, decoding: "async" });
      row.append(image);
    } else {
      const slot = document.createElement("i");
      slot.setAttribute("role", "img");
      slot.setAttribute("aria-label", emptyLabel);
      row.append(slot);
    }
  }
  return row;
}
