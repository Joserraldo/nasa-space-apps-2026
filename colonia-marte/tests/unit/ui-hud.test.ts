import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CANTEEN_HUD_STATE, createGameHud, createHudFrame, createHudMeter, createHudResource, createHudZone, createUIRegistry,
  type GameHudState,
} from "../../src/ui";
import { installDomShim } from "./helpers/dom-shim";

const tokens = readFileSync(new URL("../../src/ui/foundation/tokens.css", import.meta.url), "utf8");
function token(name: string): number[] {
  const match = tokens.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`missing token ${name}`);
  const value = match[1].trim();
  if (value.startsWith("#")) return [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
  const rgb = value.match(/rgb\((\d+) (\d+) (\d+)/);
  if (!rgb) throw new Error(`unparsed ${name}: ${value}`);
  return rgb.slice(1, 4).map(Number);
}
const luminance = ([r, g, b]: number[]) => {
  const lin = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** Tree walk (the DOM shim only supports simple selectors). */
function walk(root: Element): HTMLElement[] {
  const out: HTMLElement[] = [];
  const visit = (el: Element) => { out.push(el as HTMLElement); for (const child of Array.from(el.children)) visit(child); };
  visit(root);
  return out;
}

describe("UI v3 game HUD", () => {
  beforeEach(() => { installDomShim(); });

  it("can focus the new scene's interaction button after a reply", () => {
    const next = createGameHud(CANTEEN_HUD_STATE);
    next.placeInteraction({ x: 400, y: 300 });
    next.focusInteraction();
    expect(document.activeElement?.getAttribute("data-ui")).toBe("beacon");
  });

  it("updates content, preserving the nodes and leaving an equal update untouched", () => {
    const hud = createGameHud(CANTEEN_HUD_STATE);
    const title = hud.layer.querySelector<HTMLElement>(".ui-round-hud__title")!;
    const step = hud.layer.querySelector(".ui-round-hud__steps")!;
    const pause = hud.layer.querySelector<HTMLButtonElement>(".ui-hud-pause")!;
    pause.focus();
    hud.update({
      objective: { title: CANTEEN_HUD_STATE.objective.title },
      zone: { name: CANTEEN_HUD_STATE.zone.name },
      interaction: { action: CANTEEN_HUD_STATE.interaction.action },
    });
    expect(title.dataset.voiceLine).toBe(CANTEEN_HUD_STATE.objective.voiceLine);
    expect(hud.layer.querySelector<HTMLElement>('[data-ui="beacon"]')?.dataset.voiceLine)
      .toBe(CANTEEN_HUD_STATE.interaction.voiceLine);
    const update = {
      objective: { title: "Open the door", step: "Step 2 of 3" },
      progress: { current: 2, total: 3 },
      status: { resources: [{ glyph: "battery", label: "Power", level: .1, tone: "Accent" }] as GameHudState["status"]["resources"] },
    };
    hud.update(update);
    expect(title.textContent).toBe("Open the door");
    expect(step.getAttribute("aria-label")).toBe("Step 2 of 3");
    expect(walk(step).filter(node => node.classList.contains("is-on"))).toHaveLength(2);
    const resource = hud.layer.querySelector(".ui-round-hud__vital")!;
    expect(resource.getAttribute("aria-label")).toBe("Power: 1 of 5");
    expect(hud.layer.querySelector(".ui-round-hud__title")).toBe(title);
    expect(document.activeElement).toBe(pause);
    expect(title.getAttribute("aria-live")).toBe("polite");
    expect(step.getAttribute("aria-live")).toBe("polite");
    const writes = vi.spyOn(resource, "setAttribute");
    const before = walk(hud.layer);
    hud.update(structuredClone(update));
    expect(writes).not.toHaveBeenCalled();
    walk(hud.layer).forEach((node, index) => expect(node).toBe(before[index]));
  });

  it("keeps HUD text and accent above WCAG AA on the panel colour", () => {
    // The panel is 84 % opaque near-black; contrast is checked against the solid panel tone (worst realistic case
    // is checked in the browser capture script over the white canteen).
    const panel = token("ui-hud-panel-solid");
    expect(contrast(token("ui-hud-ink"), panel)).toBeGreaterThanOrEqual(7);
    expect(contrast(token("ui-hud-accent"), panel)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token("ui-hud-warning"), panel)).toBeGreaterThanOrEqual(4.5);
    // Action button: dark text on ink.
    expect(contrast(token("ui-hud-panel-solid"), token("ui-hud-ink"))).toBeGreaterThanOrEqual(7);
  });

  it("registers the HUD atoms, molecules and organism in the kit registry", () => {
    const ids = createUIRegistry().ids();
    for (const id of ["UI-ATOM-HUD-FRAME", "UI-ATOM-HUD-TAB", "UI-ATOM-HUD-HEX", "UI-ATOM-HUD-METER", "UI-ATOM-HUD-RING",
      "UI-ATOM-HUD-RETICLE", "UI-ATOM-HUD-ACTION", "UI-MOLECULE-HUD-OBJECTIVE", "UI-MOLECULE-HUD-RESOURCE",
      "UI-MOLECULE-HUD-STATUS", "UI-MOLECULE-HUD-ZONE", "UI-MOLECULE-HUD-MINIMAP", "UI-MOLECULE-HUD-INTERACTION",
      "UI-ORGANISM-GAME-HUD"]) expect(ids).toContain(id);
  });

  it("draws the frame outline as a clipped layer so the chamfer keeps its stroke", () => {
    const frame = createHudFrame({ corner: "top-right" });
    expect(frame.classList.contains("ui-hud-frame--top-right")).toBe(true);
    expect(frame.querySelector(".ui-hud-frame__stroke")).not.toBeNull();
    expect(frame.querySelector(".ui-hud-frame__fill")).not.toBeNull();
    expect(frame.querySelector(".ui-hud-frame__inset")).not.toBeNull();
  });

  it("shows resources as objects: meters without numbers, exposed to assistive tech, warning when low (R2)", () => {
    const meter = createHudMeter({ level: 0.5, cells: 8 });
    expect(Array.from(meter.children).filter(cell => cell.className === "is-on")).toHaveLength(4);
    expect(meter.textContent).toBe("");
    const low = createHudResource({ glyph: "air", label: "Air", level: 0.2 });
    expect(low.getAttribute("role")).toBe("meter");
    expect(low.getAttribute("aria-valuenow")).toBe("20");
    expect(walk(low).some(el => el.classList?.contains("ui-hud-meter--warning"))).toBe(true);
  });

  it("gives every visible text a narration hook (R1)", () => {
    const hud = createGameHud(CANTEEN_HUD_STATE);
    const wanted = ["ui-round-hud__title", "ui-world-beacon__label", "ui-hud-pause", "ui-world-hint"];
    const texts = walk(hud.layer).filter(el => wanted.some(name => el.classList?.contains(name)));
    expect(texts).toHaveLength(4);
    for (const text of texts) expect(text.dataset.voiceLine, text.className).toBeTruthy();
    expect(createHudZone({ name: "Canteen" }).querySelector<HTMLElement>(".ui-hud-zone__name")!.dataset.voiceLine)
      .toBe("You are in the canteen.");
  });

  it("mounts the four fixed modules separately from the beacon and native map", () => {
    const hud = createGameHud(CANTEEN_HUD_STATE);
    const hooks = walk(hud.layer).map(node => node.dataset.ui).filter(Boolean);
    expect(hooks.filter(hook => ["mission", "map-button", "pause-button", "vitals", "beacon", "iris-hint", "map-dialog"].includes(hook!)))
      .toEqual(["mission", "map-button", "pause-button", "vitals", "beacon", "iris-hint", "map-dialog"]);
    expect(hud.layer.querySelector('[data-ui="map-dialog"]')?.tagName.toLowerCase()).toBe("dialog");
    hud.placeInteraction(null);
    expect(hud.layer.querySelector<HTMLElement>('[data-ui="beacon"]')!.hidden).toBe(true);
  });

  it.each([[0, "Ink"], [1, "Warning"]] as const)("keeps dose %s out of the good-is-full pip rows", (level, tone) => {
    const hud = createGameHud(CANTEEN_HUD_STATE);
    const resources = CANTEEN_HUD_STATE.status.resources!;
    hud.update({ status: { resources: [...resources, { glyph: "radiation", label: "Radiation", level, tone }] } });
    const panel = walk(hud.layer).find(node => node.dataset.ui === "vitals")!;
    const dose = walk(panel).find(node => node.dataset.ui === "dose")!;
    expect(walk(panel).filter(node => node.dataset.ui === "vital-pips").length).toBe(3);
    expect(walk(dose).some(node => node.dataset.ui === "vital-pips")).toBe(false);
    expect(dose.getAttribute("aria-label")).toContain("Radiation");
    expect(dose.classList.contains("is-alert")).toBe(tone === "Warning");
    hud.update({ status: { resources } });
    expect(walk(panel).some(node => node.dataset.ui === "dose")).toBe(false);
  });

  it("restores the beacon at an explicit anchor after it went off screen", () => {
    const hud = createGameHud(CANTEEN_HUD_STATE);
    const beacon = hud.layer.querySelector<HTMLElement>('[data-ui="beacon"]')!;
    hud.placeInteraction(null);
    hud.placeInteraction({ x: 187.5, y: 406 });
    expect(beacon.hidden).toBe(false);
    expect(beacon.style.getPropertyValue("--beacon-x")).toBe("187.5px");
  });
});

describe("UI v2 pause menu", () => {
  beforeEach(() => { installDomShim(); });

  it("uses a native dialog with four voiced pills in a fixed order and ignores unknown options (R1)", async () => {
    const { createPauseMenu, DEFAULT_PAUSE_STATE } = await import("../../src/ui");
    const many = { ...DEFAULT_PAUSE_STATE, items: [...DEFAULT_PAUSE_STATE.items, { id: "extra", label: "Extra", glyph: "map" as const, voiceLine: "Extra" }] };
    const menu = createPauseMenu(many);
    expect(menu.dialog.tagName.toLowerCase()).toBe("dialog");
    const items = walk(menu.dialog).filter(el => el.dataset?.pauseAction);
    expect(items.map(item => item.dataset.pauseAction)).toEqual(["resume", "map", "settings", "menu"]);
    expect(items.map(item => item.textContent)).toEqual(["Resume", "Map", "Settings", "Exit"]);
    for (const item of items) expect(item.dataset.voiceLine).toBeTruthy();
    expect(menu.dialog.dataset.voiceLine).toBe("The game is paused.");
  });

  it("reports the chosen option and asks before exiting", async () => {
    const { createPauseMenu, DEFAULT_PAUSE_STATE } = await import("../../src/ui");
    const chosen: string[] = [];
    const menu = createPauseMenu(DEFAULT_PAUSE_STATE, id => chosen.push(id));
    const pill = (id: string) => walk(menu.dialog).find(el => el.dataset?.pauseAction === id)!;
    pill("settings").click();
    pill("map").click();
    expect(chosen).toEqual(["settings", "map"]);
    const exit = walk(menu.dialog).find(el => el.dataset?.exitAction === "exit")!;
    Object.assign(menu.dialog.querySelector(".ui-v2-sheet--exit")!, { open: true, close() {} });
    pill("menu").click();
    expect(chosen).toEqual(["settings", "map"]);
    exit.click();
    expect(chosen).toEqual(["settings", "map", "menu"]);
  });

  it("shows the real recap: chapter, steps with the current one marked, and the current objective", async () => {
    const { createPauseMenu, DEFAULT_PAUSE_STATE } = await import("../../src/ui");
    const menu = createPauseMenu({ ...DEFAULT_PAUSE_STATE, recap: {
      chapterNumber: 2, area: "Jezero", title: "Arrival", patch: "/ui/v2/parche-c2.webp", current: 3, total: 5,
    } });
    const recap = walk(menu.dialog).find(el => el.classList?.contains("ui-v2-recap"))!;
    const steps = walk(recap).filter(el => el.tagName === "I");
    expect(steps.map(step => step.className)).toEqual(["is-done", "is-done", "is-now", "", ""]);
    expect(recap.textContent).toContain("Mission 2 · Jezero");
    expect(recap.textContent).toContain("Now: Get lunch for the crew");
  });
});

describe("UI v3 crew dialogue", () => {
  beforeEach(() => { installDomShim(); });

  it("shows the speaker, one voiced line and at most three icon-led replies (R1, R6, R9)", async () => {
    const { createCrewDialogue, TESS_DISPENSER_DIALOGUE } = await import("../../src/ui");
    const extra = { ...TESS_DISPENSER_DIALOGUE, replies: [...TESS_DISPENSER_DIALOGUE.replies, { id: "x", label: "X", glyph: "map" as const, voiceLine: "X" }] };
    const dialogue = createCrewDialogue(extra);
    const nodes = walk(dialogue.root);
    const replies = nodes.filter(el => el.classList?.contains("ui-hud-reply") && !el.classList.contains("ui-crew-dialogue__next"));
    expect(replies).toHaveLength(3);
    // Icon first: every reply leads with a glyph (kids read icons before words).
    for (const reply of replies) expect(walk(reply).some(el => el.classList?.contains("ui-hud-reply__glyph"))).toBe(true);
    for (const reply of replies) expect(reply.dataset.voiceLine).toBeTruthy();
    const line = nodes.find(el => el.classList?.contains("ui-crew-dialogue__line"))!;
    expect(line.dataset.voiceLine).toBe(TESS_DISPENSER_DIALOGUE.voiceLine);
    const portrait = nodes.find(el => el.tagName?.toLowerCase() === "img") as HTMLImageElement;
    expect(portrait.getAttribute("alt")).toBe("Tess, Engineer");
  });

  it("reports the chosen reply to the container", async () => {
    const { createCrewDialogue, TESS_DISPENSER_DIALOGUE } = await import("../../src/ui");
    const chosen: string[] = [];
    const dialogue = createCrewDialogue(TESS_DISPENSER_DIALOGUE, id => chosen.push(id));
    walk(dialogue.root).filter(el => el.classList?.contains("ui-hud-reply") && !el.classList.contains("ui-crew-dialogue__next"))[1].click();
    expect(chosen).toEqual(["soup"]);
  });

  it("uses the visible choice title with a separate accessible effect description", async () => {
    const { createCrewDialogue, TESS_DISPENSER_DIALOGUE } = await import("../../src/ui");
    const reply = {
      ...TESS_DISPENSER_DIALOGUE.replies[0],
      comparison: [{ glyph: "air", label: "Gives air later", shortLabel: "Air", direction: "gain", timing: "later" }],
    } as const;
    const dialogue = createCrewDialogue({ ...TESS_DISPENSER_DIALOGUE, replies: [
      { ...reply, comparison: [...reply.comparison] },
    ] }, undefined, undefined, { compactEffects: true, laterLabel: "Later:" });
    const button = dialogue.root.querySelector<HTMLButtonElement>("button[aria-describedby]")!;
    const details = walk(button).find(el => el.id === button.getAttribute("aria-describedby"));

    expect(button.getAttribute("aria-label")).toBeNull();
    expect(button.querySelector(".ui-hud-reply__label")?.textContent).toBe(reply.label);
    expect(button.querySelector(".ui-hud-reply__sub")?.getAttribute("aria-hidden")).toBe("true");
    expect(details?.textContent).toBe("Gives air later");
    expect(details?.hidden).toBe(true);
  });

  it("replays the current dialogue page and cuts the voice before advancing", async () => {
    const { createCrewDialogue, TESS_DISPENSER_DIALOGUE } = await import("../../src/ui");
    const heard: string[] = [];
    const state = { ...TESS_DISPENSER_DIALOGUE, line: "First. Second. Third." };
    const dialogue = createCrewDialogue(state, id => heard.push(id), undefined, {
      onNextPage: () => heard.push(`advance ${dialogue.root.dataset.page}`),
      onReplay: line => heard.push(line),
    });
    const replay = dialogue.root.querySelector<HTMLButtonElement>('button[aria-label="Hear the dialogue again"]')!;
    replay.click();
    dialogue.root.querySelector<HTMLButtonElement>(".ui-crew-dialogue__next")!.click();
    replay.click();
    expect(heard).toEqual(["First. Second.", "advance 1/2", "Third."]);
  });

  it("restores the dialogue page on repaint and clamps it to the translated length", async () => {
    const { createCrewDialogue, TESS_DISPENSER_DIALOGUE } = await import("../../src/ui");
    const state = { ...TESS_DISPENSER_DIALOGUE, line: "Primera. Segunda. Tercera." };
    const restored = createCrewDialogue(state, undefined, undefined, { initialPage: 1 });
    expect(restored.page).toBe(1);
    expect(restored.root.querySelector<HTMLElement>(".ui-crew-dialogue__line")?.dataset.voiceLine).toBe("Tercera.");
    const shorter = createCrewDialogue(TESS_DISPENSER_DIALOGUE, undefined, undefined, { initialPage: restored.page });
    expect(shorter.page).toBe(0);
  });

  it("replays the current objective after an update", async () => {
    const { createHudObjective } = await import("../../src/ui");
    const { getUiStrings } = await import("../../src/ui/i18n");
    const heard: string[] = [];
    const objective = createHudObjective({ title: "First goal" }, getUiStrings("es"), line => heard.push(line));
    const replay = objective.querySelector<HTMLButtonElement>('button[aria-label="Escuchar el objetivo otra vez"]')!;
    replay.click();
    objective.update({ title: "New goal", voiceLine: "Your goal: New goal." });
    replay.click();
    expect(heard).toEqual(["First goal", "Your goal: New goal."]);
  });
});

describe("UI v3 dialogue content fitting", () => {
  it("never splits a decimal number across pages", async () => {
    const { paginateLine } = await import("../../src/ui/organisms/crew-dialogue");
    const flare = "En 2017 el Sol lanzó una fulguración X9.3. Fue de las más fuertes en años. Todos al refugio.";
    const pages = paginateLine(flare, 40);
    expect(pages.join(" ")).toBe(flare);
    expect(pages.some(page => page.includes("X9.3."))).toBe(true);
    expect(pages.every(page => !/^\d/.test(page))).toBe(true);
    expect(paginateLine("Dentro recibes 1.84 mSv. Fuera, mucho más.")).toEqual(["Dentro recibes 1.84 mSv. Fuera, mucho más."]);
    expect(paginateLine("Una dosis de 1,84 mSv. Y otra de 0,64 mSv.", 20)).toEqual(["Una dosis de 1,84 mSv.", "Y otra de 0,64 mSv."]);
  });
  it("pages long lines into whole sentences, at most two per page", async () => {
    const { paginateLine } = await import("../../src/ui/organisms/crew-dialogue");
    expect(paginateLine("Five fuses left. Enough!")).toEqual(["Five fuses left. Enough!"]);
    const long = "A solar flare is coming in two sols. It is a big one, I call it Sparky! The radiation will be strong outside. We need a safe place before it arrives.";
    const pages = paginateLine(long);
    expect(pages).toHaveLength(2);
    for (const page of pages) {
      expect((page.match(/[.!?]/g) ?? []).length).toBeLessThanOrEqual(2);
      expect(page).toMatch(/[.!?]$/);
    }
    expect(pages.join(" ")).toBe(long);
    const single = "If the dome loses one percent of its air every hour and we have twenty hours of air left then we can wait.";
    expect(paginateLine(single)).toEqual([single]);
  });

  it("keeps every speaker accent readable as text on the dark panel (WCAG AA)", async () => {
    const { CREW_SPEAKERS } = await import("../../src/ui/organisms/crew-dialogue.samples");
    const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const panel = token("ui-hud-panel-solid");
    for (const speaker of Object.values(CREW_SPEAKERS)) {
      expect(contrast(hex(speaker.accent), panel), speaker.name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("covers every crew speaker and both reply counts in the layout samples", async () => {
    const { DIALOGUE_SAMPLES } = await import("../../src/ui/organisms/crew-dialogue.samples");
    const samples = Object.values(DIALOGUE_SAMPLES);
    expect(new Set(samples.map(s => s.speaker.id))).toEqual(new Set(["tess", "nia", "vera", "teo"]));
    expect(new Set(samples.map(s => s.replies.length))).toEqual(new Set([1, 2, 3]));
  });
});
