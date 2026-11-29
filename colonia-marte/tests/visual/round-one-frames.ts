import { expect, type Page } from "@playwright/test";
import { hook, openGame } from "./round-one-game";

const cases = ["idle", "popup", "map"] as const;

export async function measureRoundOneFrames(page: Page, baseURL: string) {
  const cdp = await page.context().newCDPSession(page);
  const readings = [];
  await page.setViewportSize({ width: 812, height: 375 });
  try {
    for (const chapter of [1, 2] as const) {
      const trials = { idle: [] as number[][], popup: [] as number[][], map: [] as number[][] };
      for (let rotation = 0; rotation < cases.length; rotation++) {
        for (const state of [...cases.slice(rotation), ...cases.slice(0, rotation)]) {
          await openGame(page, baseURL, "es", chapter);
          await expect(page.locator(hook("scene-3d"))).toBeVisible();
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
          const intervals = await page.evaluate(async state => {
            const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve));
            for (let i = 0; i < 16; i++) await frame();
            let previous = await frame();
            const opener = state === "popup" ? "beacon" : state === "map" ? "map-button" : null;
            if (opener) document.querySelector<HTMLElement>(`[data-ui="${opener}"]`)!.click();
            const intervals = [];
            for (let i = 0; i < 54; i++) {
              const now = await frame();
              intervals.push(now - previous);
              previous = now;
            }
            return intervals;
          }, state);
          await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
          if (state !== "idle") await expect(page.locator(hook(state === "popup" ? "crew-popup" : "map-dialog"))).toBeVisible();
          trials[state].push(intervals);
        }
      }
      for (const state of cases) {
        readings.push({ chapter, state, ...stats(trials[state].flat()), first12: stats(trials[state].flatMap(trial => trial.slice(0, 12))) });
      }
    }
  } finally {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await cdp.detach();
  }
  return readings;
}

function stats(intervals: number[]) {
  const sorted = [...intervals].sort((a, b) => a - b);
  const percentile = (p: number) => Number(sorted[Math.ceil(sorted.length * p) - 1].toFixed(1));
  return { p50: percentile(.50), p95: percentile(.95), slow: sorted.filter(ms => ms > 25).length };
}
