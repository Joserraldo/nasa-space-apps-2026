import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createHudChoice, createHudHoldGate, createHudStepper, createSettingsMenu, createUIRegistry } from "../../src/ui";
import { DEFAULT_SETTINGS, detectLanguage, effectiveDifficulty, loadSettings, loadStartupSettings, resetProgress, saveSettings, setSetting, stepSetting } from "../../src/ui/state/settings";
import { fireDomEvent, installDomShim } from "./helpers/dom-shim";

function memoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() { return entries.size; },
    clear: () => entries.clear(),
    getItem: key => entries.get(key) ?? null,
    key: index => [...entries.keys()][index] ?? null,
    removeItem: key => { entries.delete(key); },
    setItem: (key, value) => { entries.set(key, value); },
  };
}

describe("settings state", () => {
  it("suggests the first supported browser language in order", () => {
    expect(detectLanguage(["es-CO", "en"])).toBe("es");
    expect(detectLanguage(["fr", "en-GB"])).toBe("en");
    expect(detectLanguage(["fr"])).toBe("en");
    expect(detectLanguage([])).toBe("en");
    expect(detectLanguage(["en", "es"])).toBe("en");
  });

  it("prompts without a valid saved language and does not remember the suggestion", () => {
    const storage = memoryStorage();
    expect(loadStartupSettings(storage, "", ["es-CO"])).toMatchObject({ chooseLanguage: true, settings: { language: "es" } });
    expect(storage.length).toBe(0);
    storage.setItem("colonia.settings.v1", '{"voice":2,"language":"fr"}');
    expect(loadStartupSettings(storage, "?lang=es-CO", ["en"])).toMatchObject({ chooseLanguage: true, settings: { language: "en", voice: 2 } });
  });

  it("remembers legacy choices unless a supported URL override replaces them", () => {
    const storage = memoryStorage();
    storage.setItem("colonia.settings.v1", '{"language":"en","music":0}');
    expect(loadStartupSettings(storage, "", ["es"])).toMatchObject({ chooseLanguage: false, settings: { language: "en", music: 0 } });
    expect(loadStartupSettings(storage, "?lang=es", ["en"])).toMatchObject({ chooseLanguage: false, settings: { language: "es", music: 0 } });
    expect(loadSettings(storage)).toMatchObject({ language: "es", music: 0 });
    storage.clear();
    expect(loadStartupSettings(storage, "?lang=en", ["es"])).toMatchObject({ chooseLanguage: false, settings: { language: "en" } });
    expect(loadStartupSettings(storage, "", ["es"])).toMatchObject({ chooseLanguage: false, settings: { language: "en" } });
  });

  it("bounds volume steps without mutating the state", () => {
    expect(stepSetting(DEFAULT_SETTINGS, "voice", 1)).toEqual(DEFAULT_SETTINGS);
    expect(stepSetting(DEFAULT_SETTINGS, "music", -9)).toMatchObject({ music: 0 });
    expect(stepSetting(DEFAULT_SETTINGS, "sound", 1)).toMatchObject({ sound: 3 });
    expect(stepSetting(DEFAULT_SETTINGS, "voice", 1)).not.toBe(DEFAULT_SETTINGS);
  });

  it("ignores invalid values without mutating the state", () => {
    for (const [key, value] of [["music", 4.5], ["voice", -1], ["sound", "3"], ["difficulty", "hardcore"], ["bigText", 1], ["joystickSide", "up"]] as const) {
      expect(setSetting(DEFAULT_SETTINGS, key, value)).toEqual(DEFAULT_SETTINGS);
    }
    expect(setSetting(DEFAULT_SETTINGS, "bigText", true)).toMatchObject({ bigText: true });
  });

  it("defaults absent, malformed, inaccessible and invalid stored fields independently", () => {
    const storage = memoryStorage();
    expect(loadSettings(storage)).toMatchObject({ music: 2, voice: 4, sound: 2, readAloud: false });
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
    storage.setItem("colonia.settings.v1", "{broken");
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
    storage.setItem("colonia.settings.v1", '{"music":99,"voice":0,"hardcore":"true","readAloud":"true"}');
    expect(loadSettings(storage)).toEqual({ ...DEFAULT_SETTINGS, voice: 0 });
    storage.getItem = () => { throw new Error("unavailable"); };
    expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
  });

  it("preserves existing volumes and defaults the new preference without rewriting storage", () => {
    const storage = memoryStorage();
    const saved = '{"music":3,"voice":1,"sound":0,"language":"es"}';
    storage.setItem("colonia.settings.v1", saved);
    expect(loadSettings(storage)).toMatchObject({ music: 3, voice: 1, sound: 0, language: "es", readAloud: false });
    expect(storage.getItem("colonia.settings.v1")).toBe(saved);
  });

  it("round-trips preferences and resets only progress entries", () => {
    const storage = memoryStorage();
    const state = setSetting({ ...DEFAULT_SETTINGS, music: 1, joystickSide: "right" }, "readAloud", true);
    storage.setItem("colonia.progress.c1", "a");
    saveSettings(storage, state);
    storage.setItem("colonia.progress.c2", "b");
    storage.setItem("colonia.progression", "keep");
    resetProgress(storage);
    expect(storage.length).toBe(2);
    expect(storage.getItem("colonia.progression")).toBe("keep");
    expect(loadSettings(storage)).toEqual(state);
    expect(loadSettings(storage).readAloud).toBe(true);
  });

  it("starts and changes language when the browser lets it read but not write", () => {
    const storage = Object.assign(memoryStorage(), { setItem: () => { throw new Error("QuotaExceededError"); } }) as Storage;
    expect(() => saveSettings(storage, DEFAULT_SETTINGS)).not.toThrow();
    expect(loadStartupSettings(storage, "?lang=es", ["en"])).toMatchObject({ settings: { language: "es" }, chooseLanguage: false });
  });

  it("uses hardcore only as an override", () => {
    const state = setSetting(DEFAULT_SETTINGS, "difficulty", "medium");
    expect(effectiveDifficulty(state)).toBe("medium");
    expect(effectiveDifficulty(setSetting(state, "hardcore", true))).toBe("hardcore");
    expect(state.difficulty).toBe("medium");
  });
});

function visibleText(root: HTMLElement): HTMLElement[] {
  if (root.hidden) return [];
  if (root.getAttribute("aria-hidden") === "true") return [];
  const children = Array.from(root.children) as HTMLElement[];
  return children.length ? children.flatMap(visibleText) : root.textContent?.trim() ? [root] : [];
}

describe("settings controls", () => {
  beforeEach(() => { installDomShim(); });

  it("enforces stepper endpoints and exposes the real level and Off label", () => {
    const step = vi.fn();
    const control = createHudStepper({ label: "Music", glyph: "music", level: 0, onStep: step });
    const [minus, plus] = Array.from(control.root.querySelectorAll<HTMLButtonElement>("button"));
    const meter = control.root.querySelector('[role="meter"]')!;
    expect(minus.disabled).toBe(true);
    expect(plus.disabled).toBe(false);
    expect(meter.getAttribute("aria-valuenow")).toBe("0");
    expect(meter.getAttribute("aria-valuetext")).toBe("Off");
    expect(meter.querySelectorAll(".is-on")).toHaveLength(0);
    plus.click();
    expect(step).toHaveBeenCalledWith(1);
    control.setLevel(4);
    expect(minus.disabled).toBe(false);
    expect(plus.disabled).toBe(true);
    expect(meter.getAttribute("aria-valuenow")).toBe("4");
    expect(meter.querySelectorAll(".is-on")).toHaveLength(5);
  });

  it("keeps only the chosen option pressed and reports changes", () => {
    const change = vi.fn();
    const control = createHudChoice({
      label: "Big text", glyph: "text", value: false, onChange: change,
      options: [{ value: false, label: "Off" }, { value: true, label: "On" }],
    });
    const [off, on] = Array.from(control.root.querySelectorAll("button"));
    expect(off.getAttribute("aria-pressed")).toBe("true");
    expect(on.getAttribute("aria-pressed")).toBe("false");
    expect(off.querySelector(".ui-settings__check")?.hasAttribute("hidden")).toBe(false);
    expect(on.querySelector(".ui-settings__check")?.hasAttribute("hidden")).toBe(true);
    on.click();
    expect(change).toHaveBeenCalledWith(true);
    control.setValue(true);
    expect(off.getAttribute("aria-pressed")).toBe("false");
    expect(on.getAttribute("aria-pressed")).toBe("true");
    expect(on.querySelector(".ui-settings__check")?.hasAttribute("hidden")).toBe(false);
  });

  it("cancels early holds and unlocks once after a full keyboard hold", () => {
    vi.useFakeTimers();
    try {
      const unlock = vi.fn();
      const { button } = createHudHoldGate(unlock);
      button.click();
      fireDomEvent(button, "keydown", { key: " " });
      vi.advanceTimersByTime(2999);
      fireDomEvent(button, "keyup", { key: " " });
      vi.advanceTimersByTime(1000);
      expect(unlock).not.toHaveBeenCalled();
      fireDomEvent(button, "keydown", { key: "Enter" });
      vi.advanceTimersByTime(3000);
      fireDomEvent(button, "keyup", { key: "Enter" });
      expect(unlock).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the opt-in voice text available in every tab and subview", () => {
    vi.useFakeTimers();
    try {
      const menu = createSettingsMenu(DEFAULT_SETTINGS);
      const tabs = Array.from(menu.dialog.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
      const panels = Array.from(menu.dialog.querySelectorAll<HTMLElement>('[role="tabpanel"]'));
      const checkText = () => {
        const texts = visibleText(menu.dialog);
        expect(texts.length).toBeGreaterThan(4);
        for (const el of texts) {
          expect(el.dataset.voiceLine, el.textContent ?? "").toBeTruthy();
          expect(el.dataset.voiceLine?.trim().split(/\s+/).length).toBeLessThanOrEqual(12);
        }
      };
      expect(tabs.map(tab => tab.textContent)).toEqual(["Sound", "See and read", "Controls", "Language"]);
      for (const tab of tabs) {
        tab.click();
        expect(panels.filter(panel => !panel.hidden)).toHaveLength(1);
        expect(tab.getAttribute("aria-selected")).toBe("true");
        checkText();
      }
      tabs[2]!.click();
      const gate = menu.dialog.querySelector(".ui-hud-hold-gate__button")!;
      fireDomEvent(gate, "keydown", { key: " " });
      vi.advanceTimersByTime(3000);
      checkText();
      const action = (label: string) => Array.from(menu.dialog.querySelectorAll("button")).find(button => button.textContent?.trim() === label)!;
      action("Reset progress").click();
      expect(document.activeElement).toBe(action("Keep my game"));
      checkText();
      action("Keep my game").click();
      action("Credits").click();
      checkText();
      const source = readFileSync(new URL("../../CREDITS.md", import.meta.url), "utf8");
      const credits = menu.dialog.querySelector(".ui-v2-credits")!;
      const attributions = [...source.matchAll(/by ([A-Za-z]+(?: Games)?)(?= \[| \()/g)].map(match => match[1]);
      const licenses = [...source.matchAll(/CC-BY|CC0(?: 1\.0)?/g)].map(match => match[0]);
      for (const value of [...attributions, ...licenses]) expect(credits.textContent).toContain(value);
      const links = [...credits.querySelectorAll("a")].map(link => link.href);
      expect(links).toHaveLength(12);
      expect(links).toContain("https://trek.nasa.gov/mars/");
      expect(links.some(url => url.startsWith("https://visualization.osdr.nasa.gov/radlab/api/"))).toBe(true);
      expect(panels.map(panel => panel.querySelectorAll(".ui-v2-row").length)).toEqual([3, 3, 3, 1]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("binds every control to the real settings state and explains the active row", () => {
    const onChange = vi.fn();
    const menu = createSettingsMenu(DEFAULT_SETTINGS, { onChange });
    const row = (id: string) => Array.from(menu.dialog.querySelectorAll<HTMLElement>(".ui-v2-row")).find(node => node.dataset.row === id)!;
    const flip = row("bigText").querySelector<HTMLElement>('[role="switch"]')!;
    expect(flip.getAttribute("aria-checked")).toBe("false");
    flip.click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ bigText: true }));
    row("reducedMotion").querySelector<HTMLElement>("button")!.click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ reducedMotion: true, bigText: true }));
    const level = row("voice").querySelector<HTMLElement>('[role="slider"]')!;
    expect(level.getAttribute("aria-valuenow")).toBe("4");
    fireDomEvent(level, "keydown", { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ voice: 3 }));
    const [easy, medium] = Array.from(row("difficulty").querySelectorAll<HTMLElement>('[role="radio"]'));
    expect(easy!.getAttribute("aria-checked")).toBe("true");
    medium!.click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ difficulty: "medium" }));
    const [, spanish] = Array.from(row("language").querySelectorAll<HTMLElement>('[role="radio"]'));
    spanish!.click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ language: "es" }));
    menu.setState({ ...DEFAULT_SETTINGS, bigText: true });
    expect(flip.getAttribute("aria-checked")).toBe("true");
    fireDomEvent(row("bigText"), "focusin");
    expect(menu.dialog.querySelector(".ui-v2-explain__title")?.textContent).toBe("Easier-to-read letters");
    expect(row("bigText").classList.contains("is-explained")).toBe(true);
  });

  it("only previews committed music and effects changes; tabs, switches, voice and close are quiet", () => {
    const onPreview = vi.fn();
    const onChange = vi.fn();
    const menu = createSettingsMenu(DEFAULT_SETTINGS, { onPreview, onChange });
    Object.assign(menu.dialog, {
      open: true,
      close() { fireDomEvent(menu.dialog, "close"); },
    });
    const [sound, view] = Array.from(menu.dialog.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const row = (id: string) => Array.from(menu.dialog.querySelectorAll<HTMLElement>(".ui-v2-row")).find(node => node.dataset.row === id)!;
    const segments = (id: string) => row(id).querySelectorAll<HTMLElement>(".ui-v2-levels__segment");
    view!.click();
    expect(row("readAloud").querySelector(".ui-v2-row__label")?.textContent).toBe("Read buttons aloud");
    row("readAloud").querySelector<HTMLElement>("button")!.click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ readAloud: true }));
    sound!.click();
    segments("voice")[0]!.click();
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ voice: 1 }));
    expect(onPreview).not.toHaveBeenCalled();
    segments("music")[2]!.click();
    segments("sound")[0]!.click();
    menu.dialog.querySelector<HTMLButtonElement>(".ui-v2-settings__done")!.click();
    expect(onPreview.mock.calls).toEqual([["music"], ["sound"]]);
  });

  it("registers all new Settings kit components", () => {
    expect(createUIRegistry().ids()).toEqual(expect.arrayContaining([
      "UI-MOLECULE-HUD-STEPPER", "UI-MOLECULE-HUD-CHOICE", "UI-MOLECULE-HUD-HOLD-GATE", "UI-ORGANISM-SETTINGS-MENU",
    ]));
  });
});
