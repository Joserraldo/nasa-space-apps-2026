import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { TEXTOS_VIAJE_MARTE } from "../../missions/src/textos.ts";

const load = async path => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
const dimensions = [[1280, 800, 64], [1024, 768, 64], [375, 812, 48]];
const languageScreen = "dialog.ui-language-screen[open]";
const menuScreen = "dialog.ui-main-menu[open]";
const introScreen = ".ui-intro";
const currentPanel = ".ui-intro__panel--current";
const preloadPanel = ".ui-intro__panel--preload";
const storyLine = ".ui-intro__line";

async function capture(page, selector, imageSelector, name, target, audit, output) {
  const images = imageSelector && page.locator(imageSelector);
  if (images) await images.first().waitFor();
  const pictures = images ? await images.evaluateAll(elements => Promise.all(elements.map(async image => {
    await image.decode();
    return {
      width: image.getAttribute("width"),
      height: image.getAttribute("height"),
      chosen: image.currentSrc,
      webp: image.srcset,
      avif: image.previousElementSibling.srcset,
    };
  }))) : [];
  for (const picture of pictures) {
    assert.equal(picture.width, "1600");
    assert.equal(picture.height, "900");
    assert.match(picture.chosen, /\.avif$/);
    assert.match(picture.webp, /\.webp 960w, .*\.webp 1600w/);
    assert.match(picture.avif, /\.avif 960w, .*\.avif 1600w/);
  }
  assert.equal(await page.locator(".juego__3d canvas").count(), 0);
  const transition = page.locator(currentPanel);
  if (await transition.count()) {
    await transition.evaluate(panel => Promise.all(panel.getAnimations().map(animation => animation.finished)));
  }
  if (!images) {
    await page.locator(selector).evaluate(screen =>
      Promise.allSettled(screen.getAnimations({ subtree: true }).map(animation => animation.finished)));
  }
  const shots = [];
  await audit(page, selector, name, target, shots, true);
  await writeFile(join(output, `${name}.png`), Buffer.from(shots[0].png, "base64"));
}

async function checkMenuSurface(page, selector) {
  const screen = page.locator(selector);
  await screen.waitFor();
  assert.equal(await screen.locator("img, canvas, .ui-cover-art").count(), 0);
  assert.equal(await screen.locator(".ui-pause__slab").count(), 1);
  assert.equal(await screen.evaluate(node => getComputedStyle(node, "::backdrop").backdropFilter), "none");
}

async function checkMenuMotion(page, button) {
  const menu = page.locator(menuScreen);
  const delays = await menu.locator(".ui-pause__title, .ui-pause__list, .ui-main-menu__language").evaluateAll(
    nodes => nodes.map(node => getComputedStyle(node).animationDelay),
  );
  assert.deepEqual(delays, ["0s", "0.05s", "0.09s"]);
  assert.match(await menu.evaluate(node => getComputedStyle(node).transitionDuration), /^0\.25s/);
  await menu.evaluate(node => node.addEventListener("transitionrun", event => {
    if (event.target === node && event.propertyName === "opacity" && !node.open) {
      window.phaseTwoMenuExit = getComputedStyle(node).transitionDuration;
    }
  }));
  await button.hover();
  await page.mouse.down();
  await page.waitForFunction(() => {
    const pressed = document.querySelector(".ui-main-menu .ui-pause__item:active");
    return pressed && getComputedStyle(pressed).transform.startsWith("matrix(0.97,");
  });
  await page.mouse.up();
}

async function inspectLine(page, entry, panel, strings, recordings, heard) {
  const text = strings[entry.linea];
  const clip = recordings[text];
  assert.ok(clip, `No recording mapped for ${entry.linea}`);
  const line = page.locator(storyLine).filter({ hasText: text });
  await line.waitFor({ timeout: 6000 });
  assert.equal(await line.getAttribute("data-voice-line"), text);
  assert.equal(await line.evaluate(node => node.closest("[data-hablante]")?.dataset.hablante ?? null), entry.hablante);
  assert.equal(await page.locator(currentPanel).getAttribute("data-panel"), panel);
  await page.waitForFunction(clip => window.phaseTwoPlayed.includes(clip), `/audio/${clip}`, { timeout: 6000 });
  assert.ok(heard.has(`/audio/${clip}`), `Recording did not load for ${entry.linea}`);
}

export async function auditPhaseTwo({ browser, base, output, audit, report }) {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.bringToFront();
  await page.addInitScript(() => {
    const language = new URLSearchParams(location.search).get("auditLocale");
    if (!language) return;
    localStorage.clear();
    Object.defineProperty(navigator, "languages", { get: () => [language] });

    // Track actual playback while preserving the real fetch and Web Audio behavior.
    const paths = new WeakMap();
    const buffers = new WeakMap();
    const fetchAudio = window.fetch;
    const arrayBuffer = Response.prototype.arrayBuffer;
    const decode = BaseAudioContext.prototype.decodeAudioData;
    const start = AudioBufferSourceNode.prototype.start;
    window.phaseTwoPlayed = [];
    window.fetch = async (...args) => {
      const response = await fetchAudio(...args);
      const path = new URL(response.url).pathname;
      if (path.startsWith("/audio/voz/")) paths.set(response, path);
      return response;
    };
    Response.prototype.arrayBuffer = async function () {
      const data = await arrayBuffer.call(this);
      if (paths.has(this)) paths.set(data, paths.get(this));
      return data;
    };
    BaseAudioContext.prototype.decodeAudioData = async function (data, ...args) {
      const decoded = await decode.call(this, data, ...args);
      if (paths.has(data)) buffers.set(decoded, paths.get(data));
      return decoded;
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args);
      if (buffers.has(this.buffer)) window.phaseTwoPlayed.push(buffers.get(this.buffer));
    };
  });
  const story = await load("../data/story/intro.json");
  const { voz } = await load("../src/audio/archivos.json");
  const heard = new Set();
  const art = new Set();
  page.on("response", response => {
    if (response.ok()) heard.add(new URL(response.url()).pathname);
  });
  page.on("request", request => {
    const panel = new URL(request.url()).pathname.match(/\/(intro-0[1-7])[-.]/)?.[1];
    if (panel) art.add(panel);
  });

  for (const language of ["en", "es"]) {
    const strings = { ...TEXTOS_VIAJE_MARTE[language], ...await load(`../data/story/i18n/${language}.json`) };
    const action = page.locator(".ui-intro__actions button");
    const dialogue = page.locator(storyLine);
    const skip = page.locator(".ui-intro__skip");
    for (const [width, height, target] of dimensions) {
      const prefix = `${language}-${width}x${height}`;
      try {
        heard.clear();
        art.clear();
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto(`${base}/play?auditLocale=${language}`);
        await checkMenuSurface(page, languageScreen);
        const snap = (selector, imageSelector, name) =>
          capture(page, selector, imageSelector, `${prefix}-${name}`, target, audit, output);
        await snap(languageScreen, null, "idioma");
        const full = width === 1280;
        if (full) await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.getByRole("button", { name: language === "en" ? "English" : "Español", exact: true }).click();
        await checkMenuSurface(page, menuScreen);
        const segments = page.locator(".ui-main-menu__language button");
        assert.equal(await segments.count(), 2);
        const selected = page.locator(".ui-main-menu__language [aria-pressed=true]");
        assert.equal(await selected.getAttribute("lang"), language);
        const rowSizes = await page.locator(".ui-pause__list button, .ui-main-menu__language").evaluateAll(
          nodes => nodes.map(node => node.getBoundingClientRect().height),
        );
        assert.ok(rowSizes.every(height => Math.abs(height - rowSizes[0]) < 1), `Menu row heights: ${rowSizes}`);
        const newGame = page.getByRole("button", { name: language === "en" ? "New game" : "Nueva partida", exact: true });
        await snap(menuScreen, null, "menu");
        if (full) {
          await checkMenuMotion(page, newGame);
        } else {
          await segments.filter({ hasText: language === "en" ? "ES" : "EN" }).press("Enter");
          assert.notEqual(await selected.getAttribute("lang"), language);
          assert.equal(await selected.evaluate(node => document.activeElement === node), true);
          await segments.filter({ hasText: language.toUpperCase() }).press("Enter");
          await newGame.click();
        }
        await page.locator(`${preloadPanel} img`).evaluate(image => image.decode());
        if (full) assert.match(await page.evaluate(() => window.phaseTwoMenuExit), /^0\.18s/);
        assert.deepEqual([...art].sort(), ["intro-01", "intro-02"]);
        assert.equal(await page.locator(preloadPanel).getAttribute("data-panel"), "intro-02");

        const lines = story.tomas.flatMap((take, index) =>
          take.lineas.map(entry => ({ entry, panel: `intro-0${index + 1}` })));
        const check = ({ entry, panel }) => inspectLine(page, entry, panel, strings, voz[language], heard);
        await check(lines[0]);
        for (const [index, expected] of lines.slice(1, full ? undefined : 3).entries()) {
          if (index === 0) await page.locator(introScreen).click({ position: { x: 20, y: 90 } });
          else await action.click();
          if (index === 0 && full) {
            const blur = await page.locator(currentPanel).evaluate(panel => {
              const effect = panel.getAnimations().find(animation => animation.animationName === "ui-intro-crossfade")?.effect;
              return effect && { duration: effect.getTiming().duration, filter: effect.getKeyframes()[0].filter };
            });
            assert.deepEqual(blur, { duration: 300, filter: "blur(2px)" });
            await page.emulateMedia({ reducedMotion: "reduce" });
          }
          await check(expected);
          if (expected.entry.linea === "intro.iris") {
            const layers = page.locator(`${currentPanel} picture`);
            assert.equal(await layers.count(), 2);
            const transforms = () => layers.evaluateAll(elements => elements.map(element => getComputedStyle(element).transform));
            assert.deepEqual(await transforms(), ["none", "none"]);
            if (full) {
              await page.emulateMedia({ reducedMotion: "no-preference" });
              await page.waitForFunction(() => {
                const layers = document.querySelectorAll(".ui-intro__panel--current picture");
                return layers.length === 2 && getComputedStyle(layers[0]).transform !== getComputedStyle(layers[1]).transform;
              });
              await page.emulateMedia({ reducedMotion: "reduce" });
            }
            await snap(introScreen, `${currentPanel} img`, "intro");
          }
        }
        if (!full) {
          await skip.click();
          await check(lines.at(-1));
        }
        const options = story.tomas.at(-1).decision;
        assert.deepEqual(await action.allTextContents(), options.map(option => strings[option.texto]));
        await snap(introScreen, `${currentPanel} img`, "decision");
        if (full) {
          const plan = options[language === "en" ? 0 : 1];
          const ready = page.waitForFunction(() => performance.getEntriesByName("escenario:preparar:nw-16").length > 0, null, { timeout: 30_000 });
          await ready;
          await action.filter({ hasText: strings[plan.texto] }).click();
          for (const entry of [...story.despues[plan.id], ...story.despues.cierre]) {
            await check({ entry, panel: "intro-07" });
            await action.click();
          }
          const elapsed = await page.waitForFunction(() => performance.getEntriesByName("intro:cierre-a-c1")[0]?.duration, null, { timeout: 60_000 });
          const saved = await page.evaluate(() => localStorage.getItem("colonia.progress.partida"));
          assert.match(saved, new RegExp(`"plan"\\s*:\\s*"${plan.id}"`));
          assert.equal(await dialogue.count(), 0);
          report(prefix, "story/recordings/decision/C1", [], `${(await elapsed.jsonValue()).toFixed(0)} ms to first C1 frame`);
        } else {
          report(prefix, "story/recordings/Skip/reduced motion", []);
        }
      } catch (error) {
        report(prefix, "browser flow", [error.message]);
      }
    }
  }
}
