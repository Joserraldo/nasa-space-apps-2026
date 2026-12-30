/** Line icons from the UI v2 mockups (24x24 viewBox, stroke 2, colored with currentColor). */
const SVG_NS = "http://www.w3.org/2000/svg";

/** Mission map place icons (docs/diseno-ui-v2/mapa-sw). */
export const MAP_ICONS: Record<string, string> = {
  orbita: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-20 12 12)"/>',
  sitio: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  aterrizar: '<path d="M8 4h8l2 8H6z"/><path d="M6 12l-3 7M18 12l3 7M12 12v5"/><path d="M2 21h20"/>',
  habitat: '<path d="M3 19a9 9 0 0118 0z"/><path d="M12 10v9M7 13l10 0"/><path d="M1 19h22"/>',
  refugio: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>',
  antena: '<path d="M12 12v10M8 22h8"/><circle cx="12" cy="10" r="2"/>'
    + '<path d="M7.8 5.8a6 6 0 000 8.4M16.2 5.8a6 6 0 010 8.4M5 3a10 10 0 000 14M19 3a10 10 0 010 14"/>',
  nave: '<path d="M12 2c3 3 4 7 4 11l-4 4-4-4c0-4 1-8 4-11z"/><circle cx="12" cy="10" r="2"/>'
    + '<path d="M8 13l-3 4h4M16 13l3 4h-4M10 19l2 3 2-3"/>',
  tripulacion: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/>'
    + '<path d="M2 20a6 6 0 0112 0M10 20a6 6 0 0112 0"/>',
  agua: '<path d="M12 2s7 8 7 13a7 7 0 01-14 0c0-5 7-13 7-13z"/>',
  semilla: '<path d="M12 22V12"/><path d="M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 14c0-3-2-5-6-5 0 4 2 5 6 5z"/>',
  brote: '<path d="M12 22v-9"/><path d="M12 13c-5 0-7-3-7-7 4 0 7 2 7 7zM12 13c5 0 7-3 7-7-4 0-7 2-7 7z"/>'
    + '<path d="M6 22h12"/>',
  cosecha: '<path d="M4 12h16l-2 9H6z"/><path d="M8 12c0-4 2-7 4-8 2 1 4 4 4 8"/>',
};

export type StepState = "done" | "now" | "next";

/** Objective pills: check (done), play (now), ring (next). */
export const STEP_ICONS: Record<StepState, string> = {
  done: '<path d="M5 12l5 5 9-10" stroke-width="3"/>',
  now: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
  next: '<circle cx="12" cy="12" r="6" stroke-width="2.5"/>',
};

export const STAR_ICON = '<path d="M12 2l3 7h5l-4 4 1 7-5-3-5 3 1-7-4-4h5z" fill="currentColor" stroke="none"/>';

/** Decorative icon (aria-hidden). Paths are static strings from this module, never data. */
export function lineIcon(paths: string, className?: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);
  svg.innerHTML = paths;
  return svg;
}
