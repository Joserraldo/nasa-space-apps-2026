import type { UIRegistry } from "../registry";
import { asRecord, pickBoolean, pickEnum, pickNumber, pickString } from "../types";

const svg = (body: string, viewBox = "0 0 24 24") =>
  `<svg viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

export const HUD_GLYPHS = {
  canteen: svg('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 1.5-2.5 4-2.5 7h2.5v11"/>'),
  objective: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>'),
  battery: svg('<rect x="3" y="7" width="16" height="10" rx="1"/><path d="M21 10.5v3M7 10v4M10.5 10v4M14 10v4"/>'),
  solar: svg('<path d="M5.5 8h13l2.5 10H3zM4.4 13h15.2M10 8l-.7 10m4.7-10 .7 10M12 18v3m-4 0h8M12 3v2M7 4l1 1.5M17 4l-1 1.5"/>'),
  water: svg('<path d="M12 3c-2 4-6 7.4-6 11a6 6 0 0 0 12 0c0-3.6-4-7-6-11Z"/><path d="M9 14a3 3 0 0 0 3 3"/>'),
  power: svg('<path d="m13 2-8 12h6l-1 8 9-12h-6z"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>'),
  air: svg('<circle cx="9" cy="14" r="5"/><circle cx="16.5" cy="7.5" r="3"/><circle cx="18.5" cy="16" r="1.6"/>'),
  shield: svg('<path d="M12 2.5 20 6v6c0 4.6-3.3 8.2-8 9.5C7.3 20.2 4 16.6 4 12V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
  radiation: svg('<circle cx="12" cy="12" r="2"/><path d="M9 7 7 3a10 10 0 0 1 10 0l-2 4M6 12H2a10 10 0 0 0 5 9l2-4m6 0 2 4a10 10 0 0 0 5-9h-4"/>'),
  iris: svg('<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M8.5 9.5h1M14.5 9.5h1M9.5 12c1.5 1 3.5 1 5 0M7 15v3M17 15v3M4.5 20.5h15"/>'),
  tap: svg('<circle cx="12" cy="9" r="3.4"/><path d="M12 12.4V21M8 17l4 4 4-4"/>'),
  map: svg('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z"/>'),
  pause: svg('<path d="M8 5v14M16 5v14"/>'),
  chevron: svg('<path d="m9 5 7 7-7 7"/>'),
  close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
  backpack: svg('<path d="M6 8h12l1 12H5zM9 8V6a3 3 0 0 1 6 0v2"/>'),
  team: svg('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20a6 6 0 0 1 12 0m1-6a5 5 0 0 1 5 5"/>'),
  plant: svg('<path d="M12 21V11m0 2c-6 0-7-5-7-8 5 0 7 3 7 8Zm0 2c0-3 2-6 7-6 0 3-1 6-7 6Z"/>'),
  radio: svg('<path d="M5 9a10 10 0 0 1 14 0M8 12.5a6 6 0 0 1 8 0M11 16a2 2 0 0 1 2 0"/><circle cx="12" cy="19" r="1"/>'),
  gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'),
  next: svg('<path d="M5 12h13M13 6l6 6-6 6"/>'),
  wrench: svg('<path d="M14.5 6.5a4.5 4.5 0 0 0 5.6 5.6l-2.4-2.4.5-2.6 2.6-.5-2.4-2.4a4.5 4.5 0 0 0-5.6 5.6L4.6 17.9a1.9 1.9 0 0 0 2.7 2.7l8.1-8.1"/>'),
  soup: svg('<path d="M3 12h18a9 9 0 0 1-18 0zM8 20.5h8"/><path d="M8 3.5c1 1-1 2 0 3M12 3.5c1 1-1 2 0 3M16 3.5c1 1-1 2 0 3"/>'),
  robot: svg('<rect x="5" y="7.5" width="14" height="11" rx="2.5"/><path d="M12 7.5V4.5M3 12v3M21 12v3"/><circle cx="12" cy="3.5" r="1"/><circle cx="9.5" cy="12" r="1"/><circle cx="14.5" cy="12" r="1"/><path d="M9.8 15.2c1.3.9 3.1.9 4.4 0"/>'),
  home: svg('<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5"/>'),
  music: svg('<path d="M9 17V5l11-2v12M9 8l11-2"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>'),
  voice: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11v1a6 6 0 0 0 12 0v-1M12 18v3M9 21h6"/>'),
  sound: svg('<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
  text: svg('<path d="m3 19 6-14 6 14M5 15h8M16 12h5M18.5 12v7"/>'),
  language: svg('<path d="M11 20a8.5 8.5 0 1 1 7.5-12M3.5 12h8M12 3.5c-3.8 3.4-4.4 11-.8 16.5M4.7 8h13.8"/><path d="M15 11h5a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2.5L14 21l.5-3a2 2 0 0 1-1.5-2v-3a2 2 0 0 1 2-2zM16.5 14.5h2"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  plus: svg('<path d="M5 12h14M12 5v14"/>'),
  back: svg('<path d="M19 12H5m6-6-6 6 6 6"/>'),
  check: svg('<path d="m5 12 4 4L19 6"/>'),
  rocket: svg('<path d="M9 16 8 12c2-5 6-8 12-8 0 6-3 10-8 12l-4-1M8 12H5l-2 5 5-1m4 0v3l-5 2 1-5m-3 3-2 2"/><circle cx="15.5" cy="8.5" r="1.5"/>'),
} as const;
export type UIHudGlyph = keyof typeof HUD_GLYPHS;
const GLYPHS = Object.keys(HUD_GLYPHS) as UIHudGlyph[];

function node<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  return element;
}

/** Text with a narration hook (R1). The voice line defaults to the visible text. */
export function voiceText<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text: string, voiceLine = text) {
  const element = node(tag, className);
  element.textContent = text;
  element.dataset.voiceLine = voiceLine;
  return element;
}

export function updateVoiceText(element: HTMLElement, text: string, voiceLine = text) {
  if (element.textContent !== text) element.textContent = text;
  if (element.dataset.voiceLine !== voiceLine) element.dataset.voiceLine = voiceLine;
}

export function createHudGlyph(name: UIHudGlyph, className = "ui-hud-glyph") {
  const element = node("span", className);
  element.innerHTML = HUD_GLYPHS[name];
  return Object.assign(element, {
    updateGlyph(next: UIHudGlyph) {
      if (name === next) return;
      name = next;
      element.innerHTML = HUD_GLYPHS[name];
    },
  });
}

export function createHudReplay(label: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-hud-replay";
  button.setAttribute("aria-label", label);
  const glyph = createHudGlyph("sound");
  glyph.setAttribute("aria-hidden", "true");
  button.append(glyph);
  button.addEventListener("click", onClick);
  return button;
}

// --- Frame ----------------------------------------------------------------------------------
export const FRAME_CORNERS = ["top-left", "top-right", "bottom-right", "octagon", "none"] as const;
export interface UIHudFrameParams {
  corner: (typeof FRAME_CORNERS)[number]; double: boolean; accentEdge: boolean;
  /** Restrained detailing from the HUD frame reference: side tabs, offset bracket and a ruler strip. */
  detail: boolean;
}
export function parseHudFrameParams(input: unknown): UIHudFrameParams {
  const rec = asRecord(input);
  return {
    corner: pickEnum(rec.corner, FRAME_CORNERS, "top-left", "corner"),
    double: pickBoolean(rec.double, true, "double"),
    accentEdge: pickBoolean(rec.accentEdge, false, "accentEdge"),
    detail: pickBoolean(rec.detail, true, "detail"),
  };
}
/**
 * Panel with a continuous outline that follows the chamfer: the stroke is a clipped layer behind a
 * clipped fill (a CSS border would be cut off by clip-path on the diagonal). Optional hairline inset.
 */
export function createHudFrame(params: Partial<UIHudFrameParams> = {}): HTMLElement {
  const parsed = parseHudFrameParams(params);
  const frame = node("div", `ui-hud-frame ui-hud-frame--${parsed.corner}`);
  if (parsed.accentEdge) frame.classList.add("ui-hud-frame--accent");
  frame.append(node("span", "ui-hud-frame__stroke"), node("span", "ui-hud-frame__fill"));
  if (parsed.double) frame.append(node("span", "ui-hud-frame__inset"));
  if (parsed.detail) {
    frame.classList.add("ui-hud-frame--detail");
    frame.append(node("span", "ui-hud-frame__bracket"), node("span", "ui-hud-frame__tabs"), node("span", "ui-hud-frame__ruler"));
  }
  const content = node("div", "ui-hud-frame__content");
  frame.append(content);
  return frame;
}
export const hudFrameContent = (frame: HTMLElement) => frame.querySelector<HTMLElement>(".ui-hud-frame__content")!;

// --- Tab ------------------------------------------------------------------------------------
export interface UIHudTabParams { label: string; glyph: UIHudGlyph | "none" }
export function parseHudTabParams(input: unknown): UIHudTabParams {
  const rec = asRecord(input);
  return {
    label: pickString(rec.label, "Objective", "label"),
    glyph: pickEnum(rec.glyph, [...GLYPHS, "none"] as const, "none", "glyph"),
  };
}
export function createHudTab(params: Partial<UIHudTabParams> = {}): HTMLElement {
  const parsed = parseHudTabParams(params);
  const tab = node("header", "ui-hud-tab");
  if (parsed.glyph !== "none") tab.append(createHudGlyph(parsed.glyph, "ui-hud-tab__glyph"));
  tab.append(voiceText("span", "ui-hud-tab__label", parsed.label));
  tab.append(node("span", "ui-hud-tab__rule"));
  return tab;
}

// --- Hex badge ------------------------------------------------------------------------------
export interface UIHudHexParams { glyph: UIHudGlyph; size: "Medium" | "Large" }
export function parseHudHexParams(input: unknown): UIHudHexParams {
  const rec = asRecord(input);
  return {
    glyph: pickEnum(rec.glyph, GLYPHS, "canteen", "glyph"),
    size: pickEnum(rec.size, ["Medium", "Large"] as const, "Large", "size"),
  };
}
export function createHudHex(params: Partial<UIHudHexParams> = {}) {
  const parsed = parseHudHexParams(params);
  const hex = node("span", `ui-hud-hex ui-hud-hex--${parsed.size.toLowerCase()}`);
  hex.innerHTML = svg('<path class="ui-hud-hex__shape" d="M27 3 49 15.5v25L27 53 5 40.5v-25z"/>', "0 0 54 56");
  const glyph = createHudGlyph(parsed.glyph, "ui-hud-hex__glyph");
  hex.append(glyph);
  return Object.assign(hex, { updateGlyph: glyph.updateGlyph });
}

// --- Segmented meter ------------------------------------------------------------------------
export interface UIHudMeterParams { level: number; cells: number; tone: "Accent" | "Ink" | "Warning" }
export function parseHudMeterParams(input: unknown): UIHudMeterParams {
  const rec = asRecord(input);
  return {
    level: pickNumber(rec.level, 0.6, "level", 0, 1),
    cells: pickNumber(rec.cells, 8, "cells", 3, 16),
    tone: pickEnum(rec.tone, ["Accent", "Ink", "Warning"] as const, "Accent", "tone"),
  };
}
/** Resource as an object (R2): slanted cells, no number. */
export function createHudMeter(params: Partial<UIHudMeterParams> = {}) {
  const parsed = parseHudMeterParams(params);
  const meter = node("span", `ui-hud-meter ui-hud-meter--${parsed.tone.toLowerCase()}`);
  meter.style.setProperty("--cells", String(parsed.cells));
  let lit = Math.round(parsed.level * parsed.cells);
  let tone = parsed.tone;
  const cells = Array.from({ length: parsed.cells }, (_, i) => node("i", i < lit ? "is-on" : ""));
  meter.append(...cells);
  return Object.assign(meter, {
    updateMeter(level: number, nextTone: UIHudMeterParams["tone"]) {
      const nextLit = Math.round(level * parsed.cells);
      for (let i = Math.min(lit, nextLit); i < Math.max(lit, nextLit); i++) {
        cells[i].className = i < nextLit ? "is-on" : "";
      }
      lit = nextLit;
      if (tone === nextTone) return;
      meter.classList.remove(`ui-hud-meter--${tone.toLowerCase()}`);
      meter.classList.add(`ui-hud-meter--${nextTone.toLowerCase()}`);
      tone = nextTone;
    },
  });
}

// --- Ring -----------------------------------------------------------------------------------
export interface UIHudRingParams { level: number; glyph: UIHudGlyph }
export function parseHudRingParams(input: unknown): UIHudRingParams {
  const rec = asRecord(input);
  return { level: pickNumber(rec.level, 0.72, "level", 0, 1), glyph: pickEnum(rec.glyph, GLYPHS, "iris", "glyph") };
}
export function createHudRing(params: Partial<UIHudRingParams> = {}) {
  const parsed = parseHudRingParams(params);
  const ring = node("span", "ui-hud-ring");
  const arc = (r: number, from: number, to: number) => {
    const p = (deg: number) => { const a = (deg - 90) * Math.PI / 180; return `${(60 + r * Math.cos(a)).toFixed(2)} ${(60 + r * Math.sin(a)).toFixed(2)}`; };
    return `M${p(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}`;
  };
  // Broken outer arcs + fine tick band + level arc + core, as in the reference gauge.
  const outer = [[-60, 20], [32, 112], [124, 204], [216, 290]].map(([a, b]) => `<path class="ui-hud-ring__outer" d="${arc(56, a, b)}"/>`).join("");
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2, r1 = 49, r2 = i % 4 === 0 ? 45 : 47;
    return `<line x1="${(60 + Math.sin(t) * r1).toFixed(2)}" y1="${(60 - Math.cos(t) * r1).toFixed(2)}" x2="${(60 + Math.sin(t) * r2).toFixed(2)}" y2="${(60 - Math.cos(t) * r2).toFixed(2)}"/>`;
  }).join("");
  ring.innerHTML = svg(`${outer}<g class="ui-hud-ring__ticks">${ticks}</g>
    <circle class="ui-hud-ring__track" cx="60" cy="60" r="40"/>
    <path class="ui-hud-ring__arc" d="${arc(40, 0, Math.max(1, parsed.level * 359.9))}"/>
    <circle class="ui-hud-ring__core" cx="60" cy="60" r="32"/>`, "0 0 120 120");
  ring.append(createHudGlyph(parsed.glyph, "ui-hud-ring__glyph"));
  let level = parsed.level;
  const levelArc = ring.querySelector(".ui-hud-ring__arc");
  return Object.assign(ring, {
    updateLevel(next: number) {
      if (level === next) return;
      level = next;
      levelArc?.setAttribute("d", arc(40, 0, Math.max(1, level * 359.9)));
    },
  });
}

// --- Reticle --------------------------------------------------------------------------------
export function createHudReticle(): HTMLElement {
  const reticle = node("span", "ui-hud-reticle");
  reticle.innerHTML = svg(`<circle class="outer" cx="32" cy="32" r="27"/><circle class="inner" cx="32" cy="32" r="19"/>
    <path class="ticks" d="M32 1v8M32 55v8M1 32h8M55 32h8"/><circle class="dot" cx="32" cy="32" r="4"/>`, "0 0 64 64");
  return reticle;
}

// --- Action button (tap target >= 64px) -----------------------------------------------------
export interface UIHudActionParams { label: string; glyph: UIHudGlyph; voiceLine: string }
export function parseHudActionParams(input: unknown): UIHudActionParams {
  const rec = asRecord(input);
  const label = pickString(rec.label, "Tap to use", "label");
  return { label, glyph: pickEnum(rec.glyph, GLYPHS, "tap", "glyph"), voiceLine: pickString(rec.voiceLine, label, "voiceLine") };
}
export function createHudAction(params: Partial<UIHudActionParams> = {}): HTMLButtonElement {
  const parsed = parseHudActionParams(params);
  const button = node("button", "ui-hud-action");
  button.type = "button";
  button.dataset.voiceLine = parsed.voiceLine;
  button.append(createHudGlyph(parsed.glyph, "ui-hud-action__glyph"), voiceText("span", "ui-hud-action__label", parsed.label, parsed.voiceLine));
  return button;
}

export function registerHudAtoms(registry: UIRegistry): void {
  const meta = (name: string, description: string) => ({ layer: "atom" as const, name, figmaNodeId: "1:12", description });
  registry.register<UIHudFrameParams>("UI-ATOM-HUD-FRAME", {
    metadata: meta("HUD frame", "Chamfered dark panel with continuous outline and hairline inset."),
    variants: { "Top-left chamfer": { corner: "top-left", double: true, accentEdge: false, detail: true },
      "Top-right accent": { corner: "top-right", double: true, accentEdge: true, detail: false } },
    parse: parseHudFrameParams,
    render: params => { const f = createHudFrame(params); f.style.cssText = "position:relative;width:260px;height:110px"; return f; },
  });
  registry.register("UI-ATOM-HUD-TAB", {
    metadata: meta("HUD tab", "Title tab with glyph and trailing rule."),
    variants: { Objective: { label: "Objective", glyph: "objective" }, Plain: { label: "Habitat deck 1", glyph: "none" } } as const,
    parse: parseHudTabParams, render: createHudTab,
  });
  registry.register("UI-ATOM-HUD-HEX", {
    metadata: meta("HUD hex badge", "Hexagonal zone badge with glyph."),
    variants: { Canteen: { glyph: "canteen", size: "Large" }, Map: { glyph: "map", size: "Medium" } } as const,
    parse: parseHudHexParams, render: createHudHex,
  });
  registry.register("UI-ATOM-HUD-METER", {
    metadata: meta("HUD meter", "Segmented slanted meter without numbers (R2)."),
    variants: { Power: { level: 0.75, cells: 8, tone: "Accent" }, Shield: { level: 0.5, cells: 8, tone: "Ink" },
      Low: { level: 0.25, cells: 8, tone: "Warning" } } as const,
    parse: parseHudMeterParams, render: createHudMeter,
  });
  registry.register("UI-ATOM-HUD-RING", {
    metadata: meta("HUD ring", "Companion ring with ticks and level arc."),
    variants: { Iris: { level: 0.72, glyph: "iris" } } as const,
    parse: parseHudRingParams, render: createHudRing,
  });
  registry.register("UI-ATOM-HUD-RETICLE", {
    metadata: meta("HUD reticle", "Diegetic target reticle."),
    variants: { Default: {} } as const, parse: () => ({}), render: () => createHudReticle(),
  });
  registry.register("UI-ATOM-HUD-ACTION", {
    metadata: meta("HUD action", "Large chamfered action button, 64px target."),
    variants: { Use: { label: "Tap to use", glyph: "tap", voiceLine: "Tap to use" } } as const,
    parse: parseHudActionParams, render: createHudAction,
  });
}
