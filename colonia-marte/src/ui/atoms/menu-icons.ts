/** Line icons of the UI v2 pause / settings / exit screens (docs/diseno-ui-v2/pausa), 24x24, currentColor. */
const SVG_NS = "http://www.w3.org/2000/svg";

interface MenuIcon {
  paths: string;
  stroke?: number;
  fill?: boolean;
}

export const MENU_ICONS = {
  play: { paths: '<path d="M7 4l14 8-14 8z"/>', fill: true },
  map: { paths: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>' },
  gear: {
    paths:
      '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    stroke: 2.5,
  },
  exit: { paths: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', stroke: 2.5 },
  back: { paths: '<path d="M15 6l-6 6 6 6"/>', stroke: 2.5 },
  check: { paths: '<path d="M5 12l5 5 9-10"/>', stroke: 3 },
  text: { paths: '<path d="M4 19L9 5l5 14M6 14h6M15 19l3-8 3 8"/>', stroke: 2.5 },
  motion: { paths: '<path d="M4 12h4l3-6 3 12 3-6h3"/>' },
  voice: { paths: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/>' },
  music: { paths: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>' },
  sound: { paths: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>' },
  read: { paths: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M9 8h6M9 12h6"/>' },
  level: { paths: '<path d="M5 21V4M5 4h12l-3 4 3 4H5"/>' },
  joystick: { paths: '<circle cx="12" cy="8" r="4"/><path d="M12 12v6M7 21h10"/>' },
  bolt: { paths: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>' },
  language: { paths: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>' },
  trash: { paths: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>' },
  heart: { paths: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6-8 11-8 11z"/>' },
  shield: { paths: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>' },
} satisfies Record<string, MenuIcon>;

export type MenuIconName = keyof typeof MENU_ICONS;

/** Decorative icon (aria-hidden). Paths are static strings from this module, never data. */
export function menuIcon(name: MenuIconName, className?: string): SVGSVGElement {
  const { paths, stroke = 2, fill = false } = MENU_ICONS[name] as MenuIcon;
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", fill ? "currentColor" : "none");
  if (!fill) svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", String(stroke));
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  if (className) svg.setAttribute("class", className);
  svg.innerHTML = paths;
  return svg;
}
