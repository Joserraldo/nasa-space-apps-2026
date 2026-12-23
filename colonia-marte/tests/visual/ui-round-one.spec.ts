import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { contrast, fixed, fixedNames, monitorMotion, motionResults } from "./round-one-accessibility";
import { measureRoundOneFrames } from "./round-one-frames";
import { hook, openGame } from "./round-one-game";

const viewports = [[1280, 720], [1024, 768], [812, 375], [667, 375]];
const states = ["idle", "popup", "hint", "map"] as const;
type State = typeof states[number];

async function mount(page: Page, baseURL: string, lang: "en" | "es") {
  await page.goto(`${baseURL}/docs/diseno-ui/guia/index.html`);
  await page.evaluate(async lang => {
    const fromDevServer = (file: string) => `/src/${file}`;
    await import(fromDevServer("style.css"));
    const ui = await import(fromDevServer("ui/index.ts")) as typeof import("../../src/ui");
    const { getUiStrings } = await import(fromDevServer("ui/i18n/index.ts")) as typeof import("../../src/ui/i18n");
    const es = lang === "es";
    const strings = getUiStrings(lang);
    document.documentElement.lang = lang;
    document.head.querySelectorAll("style,link[rel=stylesheet]").forEach(node => {
      if (!node.hasAttribute("data-vite-dev-id")) node.remove();
    });
    document.body.style.cssText = "margin:0;background:#754e45";
    const hud = ui.createGameHud({
      ...ui.CANTEEN_HUD_STATE,
      objective: { title: es ? "Prepara el refugio" : "Prepare the shelter" },
      interaction: { target: es ? "Refugio" : "Shelter", action: es ? "Ir a" : "Go to" },
    }, () => {
      const line = es ? "Una tormenta solar se acerca. Vamos al refugio." : "A solar storm is coming. Let’s go to the shelter.";
      const popup = ui.createCrewDialogue({
        speaker: { id: "tess", name: "Tess", role: es ? "Ingeniera" : "Engineer", portrait: "/ui/portraits/tess.webp", accent: "" },
        line, voiceLine: line,
        replies: [{ id: "next", label: es ? "Seguir" : "Next", glyph: "next", voiceLine: "" }],
      }, () => {
        popup.root.remove();
        hud.setMode("explore");
      }, strings);
      hud.layer.append(popup.root);
      hud.setMode("dialogue");
    }, undefined, strings);
    document.body.replaceChildren(hud.layer);
    await document.fonts.ready;
  }, lang);
}

async function expectLayout(page: Page, state: State, height: number) {
  const extra = { idle: null, popup: "crew-popup", hint: "iris-hint", map: "map-dialog" }[state];
  const selector = extra ? `${fixed},${hook(extra)}` : fixed;
  const issues = await page.locator(selector).evaluateAll((elements, { height, state }) => {
    const issues: string[] = [];
    const visible = (el: Element) => el.getClientRects().length > 0;
    const boxes = elements.filter(visible).map(el => [el, el.getBoundingClientRect()] as const);
    for (const [i, [el, box]] of boxes.entries()) {
      const id = el.getAttribute("data-ui");
      if (box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1) issues.push(`${id} offscreen`);
      if (height === 375 && id === "crew-popup" && box.height >= .35 * height) issues.push("crew popup exceeds 35%");
      for (const [other, b] of boxes.slice(i + 1)) {
        if (Math.min(box.right, b.right) - Math.max(box.left, b.left) > 1
          && Math.min(box.bottom, b.bottom) - Math.max(box.top, b.top) > 1) issues.push(`${id} overlaps ${other.getAttribute("data-ui")}`);
      }
      const text = [el, ...el.querySelectorAll("*")].filter(node => node instanceof HTMLElement && visible(node)
        && [...node.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()));
      if (text.some(node => parseFloat(getComputedStyle(node).fontSize) < 14)) issues.push(`${id} text below 14px`);
      if (height === 375 && id === "mission" && text.some(node => parseFloat(getComputedStyle(node).fontSize) < 20)) issues.push("mission below 20px");
      for (const heading of ["crew-speaker"]) {
        const node = el.querySelector(`[data-ui="${heading}"]`);
        if (node && (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1)) issues.push(`${heading} clipped`);
      }
      if (height === 375 && id === "crew-popup") {
        for (const name of ["crew-speaker", "crew-line"]) {
          const node = el.querySelector(`[data-ui="${name}"]`);
          if (!node || parseFloat(getComputedStyle(node).fontSize) < 20) issues.push(`${name} below 20px`);
        }
      }
      const controls = [el, ...el.querySelectorAll("button")].filter(node => node instanceof HTMLButtonElement && visible(node));
      if (controls.some(button => {
        const { width, height } = button.getBoundingClientRect();
        return Math.min(width, height) < 44;
      })) issues.push(`${id} target below 44px`);
      if (id === "map-dialog" && el.scrollHeight > el.clientHeight + 1) issues.push("map sheet scrolls");
      // A child must never need a scrollbar: text is paged or shortened, not scrolled.
      for (const node of [el, ...el.querySelectorAll("*")]) {
        if (!(node instanceof HTMLElement) || !visible(node)) continue;
        const overflow = getComputedStyle(node).overflowY;
        if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight + 1) {
          issues.push(`${id} has a scrollbar on ${node.getAttribute("data-ui") ?? node.className}`);
        }
        if (node instanceof HTMLButtonElement && node.disabled) issues.push(`${id} has a disabled (dead) button ${node.getAttribute("data-ui")}`);
      }
    }
    const fixedIds = ["mission", "map-button", "pause-button", "vitals"];
    for (const name of fixedIds) {
      const element = elements.find(el => el.getAttribute("data-ui") === name);
      if (!element || !visible(element)) { issues.push(`${name} missing`); continue; }
      for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
        if (Number(getComputedStyle(ancestor).opacity) !== 1) issues.push(`${name} is dimmed`);
      }
    }
    for (const name of ["beacon", "iris-hint"]) {
      const button = document.querySelector(`[data-ui="${name}"]`);
      if (!button || !visible(button) || state === "map") continue;
      const box = button.getBoundingClientRect();
      if (Math.min(box.width, box.height) < 44) issues.push(`${name} target below 44px`);
      if (box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight) issues.push(`${name} offscreen`);
      if (parseFloat(getComputedStyle(button.lastElementChild ?? button).fontSize) < 14) issues.push(`${name} text below 14px`);
    }
    if (document.documentElement.scrollWidth > innerWidth) issues.push("horizontal overflow");
    return issues;
  }, { height, state });
  return issues;
}

const settled = (page: Page) => page.evaluate(async () => {
  await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished));
});

async function inspect(page: Page, state: State, height: number) {
  const issues = await expectLayout(page, state, height);
  const pairs = await contrast(page, state);
  for (const { id, kind, ratio, minimum } of pairs.results) {
    if (ratio < minimum) issues.push(`${id} ${kind} ${ratio.toFixed(2)} < ${minimum}`);
  }
  // axe cannot measure contrast against the rendered 3D canvas; computed pairs are DOM-only.
  const axe = await new AxeBuilder({ page }).setLegacyMode()
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"]).analyze();
  return { issues: [...new Set(issues)], pairs, axe: axe.violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)]) };
}

async function tabSequence(page: Page, first: string, next: string[]) {
  await page.locator(hook(first)).focus();
  const actual = [];
  for (const name of next) {
    await page.keyboard.press("Tab");
    const focus = await page.evaluate(() => document.activeElement?.getAttribute("data-ui"));
    if (focus !== name) actual.push(`expected ${name}, got ${focus ?? "unlabelled"}`);
  }
  return actual;
}

function summarize(readings: Awaited<ReturnType<typeof inspect>>[]) {
  const samples = readings.flatMap(r => r.pairs.results);
  const minimum = (kind: string) => +Math.min(...samples.filter(x => x.kind === kind).map(x => x.ratio)).toFixed(2);
  return {
    states: readings.length, samples: samples.length, textMinimum: minimum("text"),
    graphicMinimum: minimum("graphic"), focusMinimum: minimum("focus ring"),
    unresolvedPairs: [...new Set(readings.flatMap(r => r.pairs.uncertain))],
  };
}

export async function auditRoundOne(page: Page, baseURL: string) {
  const problems = [];
  const readings = [];
  await page.clock.install();
  for (const [width, height] of viewports) for (const lang of ["en", "es"] as const) {
    await page.setViewportSize({ width, height });
    for (const state of states) {
      await mount(page, baseURL, lang);
      await monitorMotion(page);
      await settled(page);
      if (state === "popup") {
        await page.locator(hook("beacon")).focus();
        await page.keyboard.press("Enter");
        await expect(page.locator(hook("crew-popup"))).toBeVisible();
      } else if (state === "hint") {
        await page.clock.fastForward(15_100);
        await expect(page.locator(hook("iris-hint"))).toBeVisible();
      } else if (state === "map") {
        const map = page.locator(hook("map-dialog"));
        await page.keyboard.press("m");
        await expect(map).toBeVisible();
        expect(await map.evaluate(el => el.getAnimations().length)).toBe(0);
      }
      await settled(page);
      const reading = await inspect(page, state, height);
      readings.push(reading);
      if (state === "popup") {
        const next = page.locator(hook("crew-reply"));
        await next.focus();
        await page.keyboard.press(lang === "es" ? "Space" : "Enter");
        await expect(page.locator(hook("crew-popup"))).toHaveCount(0);
      } else if (state === "map") {
        await page.keyboard.press("Escape");
        await expect(page.locator(hook("map-button"))).toBeFocused();
      }
      const motion = await motionResults(page);
      if (reading.issues.length || reading.axe.length || motion.issues.length) {
        problems.push({ width, height, lang, state, issues: [...reading.issues, ...motion.issues], violations: reading.axe });
      }
    }
  }
  return { problems, coverage: summarize(readings) };
}

export async function auditLiveRoundOne(page: Page, baseURL: string, onlyWidth?: number, withReduced = true) {
  const problems = [];
  const readings = [];
  const sizes = onlyWidth ? viewports.filter(([width]) => width === onlyWidth) : viewports;
  await page.clock.install();
  for (const [width, height] of sizes) for (const lang of ["en", "es"] as const) for (const chapter of [1, 2] as const) {
    await page.setViewportSize({ width, height });
    const scene = await openGame(page, baseURL, lang, chapter);
    await monitorMotion(page);
    await settled(page);
    for (const state of ["idle", "map", "hint", "popup"] as const) {
      const keyboard: string[] = [];
      if (state === "idle") {
        keyboard.push(...await tabSequence(page, fixedNames[0], ["map-button", "pause-button", "beacon"]));
        await expect(page.locator(hook("vital"))).toHaveCount(3);
        await expect(page.locator(hook("dose"))).toHaveCount(0);
      } else if (state === "map") {
        await page.locator(hook("map-button")).click();
        await expect(page.locator(hook("map-dialog"))).toBeVisible();
        keyboard.push(...await tabSequence(page, "map-close", ["map-misiones"]));
        if (chapter === 2) await expect(page.locator(hook("jezero-chart"))).toHaveAttribute("aria-label", lang === "es" ? /Sitios de aterrizaje/ : /Landing sites/);
      } else if (state === "hint") {
        await page.clock.fastForward(15_100);
        await expect(page.locator(hook("iris-hint"))).toBeVisible();
        keyboard.push(...await tabSequence(page, "beacon", ["iris-hint"]));
      } else {
        await page.locator(hook("beacon")).focus();
        await page.keyboard.press("Enter");
        await expect(page.locator(hook("crew-popup"))).toBeVisible();
        const next = await page.locator(hook("crew-next")).isVisible() ? "crew-next" : "crew-reply";
        keyboard.push(...await tabSequence(page, "pause-button", ["crew-replay", "crew-body", next]));
      }
      await settled(page);
      const reading = await inspect(page, state, height);
      readings.push(reading);
      if (state === "map") {
        await page.keyboard.press("Escape");
        await expect(page.locator(hook("map-button"))).toBeFocused();
      }
      const motion = await motionResults(page);
      if (reading.issues.length || reading.axe.length || motion.issues.length || keyboard.length) {
        problems.push({ width, height, lang, chapter, scene, state, issues: [...reading.issues, ...motion.issues, ...keyboard], violations: reading.axe });
      }
    }
  }
  if (!withReduced) return { problems, coverage: summarize(readings), reduced: [], reducedIssues: [] };
  return { problems, coverage: summarize(readings), ...await auditReducedMotion(page, baseURL) };
}

async function auditReducedMotion(page: Page, baseURL: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openGame(page, baseURL, "en", 1);
  await settled(page);
  await monitorMotion(page);
  await page.locator(hook("beacon")).press("Enter");
  await expect(page.locator(hook("crew-popup"))).toBeVisible();
  await settled(page);
  await page.locator(hook("map-button")).click();
  await expect(page.locator(hook("map-dialog"))).toBeVisible();
  await settled(page);
  const reduced = await motionResults(page, true);
  const reducedIssues = [...reduced.issues];
  if (!reduced.entries.some(e => e.id === "crew-popup" && e.properties.includes("opacity"))) {
    reducedIssues.push("crew popup did not fade with reduced motion");
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("m");
  expect(await page.locator(hook("map-dialog")).evaluate(el => el.getAnimations().length)).toBe(0);
  await page.keyboard.press("Escape");
  await expect(page.locator(hook("map-button"))).toBeFocused();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  return { reduced: reduced.entries, reducedIssues };
}

async function auditDose(page: Page, baseURL: string, evidence?: TestInfo) {
  const results = [];
  for (const [width, height] of viewports) for (const dose of ["event", "high"] as const) {
    await page.setViewportSize({ width, height });
    await openGame(page, baseURL, "es", 1, dose);
    const cue = page.locator(hook("dose"));
    await expect(cue).toBeVisible();
    await expect(cue).toHaveAttribute("aria-label", /.+/);
    await expect(cue.locator(hook("vital-pips"))).toHaveCount(0);
    await expect(page.locator(hook("vital-pips"))).toHaveCount(3);
    await settled(page);
    const appearance = await cue.evaluate(element => {
      const style = getComputedStyle(element);
      return { color: style.color, radius: style.borderRadius };
    });
    expect(appearance).toEqual(dose === "high"
      ? { color: "rgb(242, 181, 68)", radius: "4px" }
      : { color: "rgb(141, 176, 208)", radius: "50%" });
    const reading = await inspect(page, "idle", height);
    expect(reading.issues).toEqual([]);
    expect(reading.axe).toEqual([]);
    if (evidence && width === 812) {
      await page.screenshot({ path: evidence.outputPath(`live-c1-es-dose-${dose}.png`) });
    }
    await page.locator(hook("beacon")).press("Enter");
    await expect(page.locator(hook("crew-popup"))).toBeVisible();
    await settled(page);
    expect(await expectLayout(page, "popup", height)).toEqual([]);
    results.push({ width, height, dose, ...appearance });
  }
  return results;
}

async function auditZoom(page: Page, baseURL: string) {
  const issues: string[] = [];
  await page.clock.install();
  for (const [width, height] of [[640, 360], [512, 384], [320, 256]]) {
    await page.setViewportSize({ width, height });
    for (const lang of ["en", "es"] as const) for (const chapter of [1, 2] as const) {
      await openGame(page, baseURL, lang, chapter);
      const check = async (state: State, focus: string) => {
        const target = page.locator(hook(focus));
        await target.focus();
        const failures = await expectLayout(page, state, height);
        const reachable = await target.evaluate(element => {
          const { x, y, width, height } = element.getBoundingClientRect();
          return element.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        });
        if (!reachable) failures.push(`${focus} is obscured`);
        if (failures.length) issues.push(`${width}x${height} ${lang} C${chapter} ${state}: ${failures.join(", ")}`);
      };
      await settled(page);
      await check("idle", "beacon");
      await page.clock.fastForward(15_100);
      await settled(page);
      await check("hint", "iris-hint");
      await page.keyboard.press("m");
      await settled(page);
      await check("map", "map-close");
      await page.keyboard.press("Escape");
      await settled(page);
      await page.locator(hook("beacon")).press("Enter");
      await settled(page);
      await check("popup", await page.locator(hook("crew-next")).isVisible() ? "crew-next" : "crew-reply");
    }
  }
  return issues;
}

// Each phase is its own test so a slow scene reload in one cannot hide the results of another.
test.describe("round one", () => {
  test.setTimeout(300_000);

  test("frame intervals (only with ROUND_ONE_EVIDENCE=1)", async ({ page, baseURL }) => {
    test.skip(process.env.ROUND_ONE_EVIDENCE !== "1");
    console.log("Round 1 frame intervals:", JSON.stringify(await measureRoundOneFrames(page, baseURL!)));
  });

  test("fixture matrix", async ({ page, baseURL }) => {
    const fixture = await auditRoundOne(page, baseURL!);
    console.log("Round 1 fixture coverage:", JSON.stringify(fixture.coverage));
    expect(fixture.problems).toEqual([]);
  });

  test("contextual dose", async ({ page, baseURL }, testInfo) => {
    const dose = await auditDose(page, baseURL!, process.env.ROUND_ONE_EVIDENCE ? testInfo : undefined);
    console.log("Round 1 contextual dose:", JSON.stringify(dose));
  });

  for (const [width] of viewports) {
    test(`real game matrix at ${width}px wide`, async ({ page, baseURL }) => {
      const live = await auditLiveRoundOne(page, baseURL!, width, false);
      console.log(`Round 1 live coverage ${width}:`, JSON.stringify(live.coverage));
      expect(live.problems).toEqual([]);
    });
  }

  test("reduced motion", async ({ page, baseURL }) => {
    const reduced = await auditReducedMotion(page, baseURL!);
    console.log("Round 1 reduced motion:", JSON.stringify(reduced.reduced));
    expect(reduced.reducedIssues).toEqual([]);
  });

  // One game load, many landscape sizes: catches layouts that only break between the fixed viewports.
  test("responsive sweep of landscape sizes", async ({ page, baseURL }) => {
    test.setTimeout(240_000);
    await page.clock.install();
    await openGame(page, baseURL!, "es", 1);
    const widths = [568, 640, 667, 740, 812, 896, 932, 1024, 1180, 1280, 1440, 1920];
    const heights = [320, 360, 375, 414, 500, 600, 720, 768, 900, 1080];
    const sizes = widths.flatMap(w => heights.filter(h => w >= h * 1.2).map(h => [w, h] as const));
    const failures: string[] = [];
    const belowFloor: string[] = [];
    // Supported floor: 667x375, the smallest landscape phone still in use. Smaller sizes are reported, not failed.
    const pass = async (state: State) => {
      for (const [w, h] of sizes) {
        await page.setViewportSize({ width: w, height: h });
        await settled(page);
        for (const issue of await expectLayout(page, state, h)) (w < 667 || h < 375 ? belowFloor : failures).push(`${w}x${h} ${state}: ${issue}`);
      }
    };
    await pass("idle");
    await page.keyboard.press("m");
    await expect(page.locator(hook("map-dialog"))).toBeVisible();
    await pass("map");
    await page.keyboard.press("Escape");
    await page.locator(hook("beacon")).press("Enter");
    await expect(page.locator(hook("crew-popup"))).toBeVisible();
    await pass("popup");
    console.log(`Responsive sweep: ${sizes.length} sizes x 3 states, ${failures.length} failures at or above 667x375, ${belowFloor.length} below the floor`);
    console.log("Below the floor:", JSON.stringify(belowFloor));
    expect(failures).toEqual([]);
  });

  test("desktop zoom viewport and reflow", async ({ page, baseURL }) => {
    const zoomIssues = await auditZoom(page, baseURL!);
    expect(zoomIssues, "Round 1 desktop 200% viewport and 320px reflow").toEqual([]);
  });
});
