import type { Page } from "@playwright/test";
import { hook } from "./round-one-game";

export const fixedNames = ["mission", "map-button", "pause-button", "vitals"];
export const fixed = fixedNames.map(hook).join(",");
const panels = ["beacon", "iris-hint", "crew-popup", "map-dialog"];
export const roundPieces = [fixed, ...panels.map(hook)].join(",");

export async function contrast(page: Page, state: string) {
  return page.locator(state === "map" ? `${fixed},${hook("map-dialog")}` : roundPieces).evaluateAll(roots => {
    type Color = number[];
    const rgba = (value: string): Color | undefined => {
      if (/^#[\da-f]{6}$/i.test(value)) return [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16)).concat(1);
      if (!/^(rgb|color\(srgb)/.test(value)) return;
      const values = Array.from(value.matchAll(/-?[\d.]+/g), match => Number(match[0]));
      if (value.startsWith("color(")) values.splice(0, 3, ...values.slice(0, 3).map(x => x * 255));
      return [...values.slice(0, 3), values[3] ?? 1];
    };
    const over = (a: Color, b: Color): Color => {
      const alpha = a[3] + b[3] * (1 - a[3]);
      return alpha === 0 ? [0, 0, 0, 0] : [
        ...a.slice(0, 3).map((x, i) => (x * a[3] + b[i] * b[3] * (1 - a[3])) / alpha), alpha,
      ];
    };
    const luminance = (rgb: Color) => rgb.slice(0, 3).reduce((sum, x, i) => {
      const srgb = x / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4);
    }, 0);
    const score = (fg: Color, bg: Color) => {
      const a = luminance(over(fg, bg)) + .05;
      const b = luminance(bg) + .05;
      return Math.max(a, b) / Math.min(a, b);
    };
    const visible = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
    const color = (value: string) => rgba(value) ?? [0, 0, 0, 0];
    const surfaces = (el: Element | null): Color[] => {
      let pending: Color[] = [[0, 0, 0, 0]];
      // Visible HUD materials are opaque; evaluate the endpoints of the panel's single linear gradient.
      for (let node = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        const after = getComputedStyle(node, "::after");
        const fill = node.getAttribute("data-ui") === "crew-panel"
          ? color(style.getPropertyValue("--ui-hud-panel").trim())
          : color(after.backgroundColor);
        const gradient = Array.from(after.backgroundImage.matchAll(/rgba?\([^)]*\)/g), match => color(match[0]));
        const layers = [fill, ...gradient.map(stop => over(stop, fill))].map(face => over(color(style.backgroundColor), face));
        pending = pending.flatMap(fg => layers.map(bg => over(fg, bg)));
        if (pending.every(x => x[3] >= 0.999)) return pending;
      }
      return [];
    };
    const results: { id: string; kind: string; ratio: number; minimum: number }[] = [];
    const uncertain: string[] = [];
    const check = (el: Element, kind: string, foreground: string, background: Color[], minimum: number) => {
      const id = el.closest("[data-ui]")?.getAttribute("data-ui") ?? "?";
      const fg = rgba(foreground);
      if (!fg || !background.length) {
        uncertain.push(`${id} ${kind}`);
        return;
      }
      results.push({ id, kind, ratio: Math.min(...background.map(bg => score(fg, bg))), minimum });
    };
    for (const root of roots.filter(visible)) {
      for (const el of [root, ...root.querySelectorAll("*")].filter(visible)) {
        const css = getComputedStyle(el);
        if (el instanceof HTMLElement && [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())) {
          check(el, "text", css.color, surfaces(el), parseFloat(css.fontSize) >= 18 && Number(css.fontWeight) >= 700 ? 3 : 4.5);
        }
        if (el instanceof SVGElement && ["path", "line", "circle", "rect", "polyline", "polygon"].includes(el.localName)) {
          for (const paint of [css.fill, css.stroke].filter(value => value !== "none")) {
            check(el, "graphic", paint, surfaces(el.parentElement), 3);
          }
        }
        if (el instanceof HTMLElement && el.closest('[data-ui="vital-pips"],[data-ui="mission-steps"]') && css.borderTopStyle !== "none") {
          check(el, "pip", css.backgroundColor === "rgba(0, 0, 0, 0)" ? css.borderTopColor : css.backgroundColor, surfaces(el.parentElement), 3);
        }
        if (el instanceof HTMLButtonElement && !el.disabled && css.borderTopStyle !== "none") {
          // Controls can border the 3D canvas; also check the stroke against their known inner fill.
          check(el, "button stroke", css.borderTopColor, surfaces(el).length ? surfaces(el) : surfaces(el.parentElement), 3);
        }
        if (el.matches(":focus-visible") && css.outlineStyle !== "none") {
          check(el, "focus ring", css.outlineColor, surfaces(el.parentElement).length ? surfaces(el.parentElement) : surfaces(el), 3);
        }
      }
    }
    return { results, uncertain: [...new Set(uncertain)] };
  });
}

export async function monitorMotion(page: Page) {
  await page.evaluate(selector => {
    const readings = new Set<string>();
    const frame = () => {
      for (const animation of document.getAnimations()) {
        const effect = animation.effect;
        if (!(effect instanceof KeyframeEffect) || !(effect.target instanceof Element)) continue;
        const target = effect.target;
        const root = target.closest(selector);
        if (!root && !target.closest('[data-ui="loading-bar"]')) continue;
        const properties = [...new Set(effect.getKeyframes().flatMap(keyframe => Object.keys(keyframe)))]
          .filter(key => !["offset", "computedOffset", "easing", "composite"].includes(key));
        const record = {
          id: root?.getAttribute("data-ui") ?? "loading-bar",
          properties,
          duration: Number(effect.getTiming().duration),
          infinite: effect.getTiming().iterations === Infinity,
        };
        readings.add(JSON.stringify(record));
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    Object.assign(document, { roundMotion: readings });
  }, roundPieces);
}

export async function motionResults(page: Page, reduced = false) {
  return page.evaluate(({ selector, reduced }) => {
    const entries = [...(document as Document & { roundMotion: Set<string> }).roundMotion]
      .map(value => JSON.parse(value) as { id: string; properties: string[]; duration: number; infinite: boolean });
    const issues = [];
    for (const { id, properties, duration, infinite } of entries) {
      for (const key of properties) {
        const visual = /^(transform|translate|scale|rotate|opacity|.*color|fill|stroke)$/i.test(key);
        // Native dialog bookkeeping retains the top layer at close; these values do not interpolate.
        const discrete = id === "map-dialog" && ["display", "overlay"].includes(key);
        if (!visual && !discrete) issues.push(`${id} animates ${key}`);
        if (reduced && /^(transform|translate|scale|rotate)$/i.test(key)) issues.push(`${id} moves with reduced motion`);
      }
      if (infinite && id !== "loading-bar") issues.push(`${id} repeats infinitely`);
      if (reduced && duration > 160) issues.push(`${id} reduced duration is ${duration}`);
    }
    for (const el of document.querySelectorAll(selector)) {
      for (const child of [el, ...el.querySelectorAll("*")]) {
        for (const pseudo of [null, "::before", "::after"]) {
          const css = getComputedStyle(child, pseudo);
          const durations = css.transitionDuration.split(",").map(parseFloat);
          if (css.transitionProperty.split(",").some((prop, i) => prop.trim() === "all" && durations[i % durations.length] > 0)) {
            issues.push(`${el.getAttribute("data-ui")} uses transition: all`);
          }
        }
      }
    }
    return { entries, issues: [...new Set(issues)] };
  }, { selector: roundPieces, reduced });
}
