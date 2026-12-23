import "@fontsource/chakra-petch/600.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource/exo-2/500.css";
import "@fontsource/exo-2/600.css";
import "@fontsource/exo-2/latin-700.css";
import "@fontsource/exo-2/latin-800.css";
import "@fontsource/unbounded/latin-900.css";
import type {
  UIHudInteractionParams, UIHudMinimapParams, UIHudObjectiveParams,
  UIHudStatusParams, UIHudZoneParams,
} from "../molecules/hud-molecules";
import { createHudGlyph, voiceText, type UIHudGlyph } from "../atoms/hud-atoms";
import type { UIRegistry } from "../registry";
import { uiText, type UIStrings } from "../i18n";
import { createGameMap, type GameMapDetails } from "./game-map";
import { createWorldBeacon } from "./world-beacon";

export interface GameHudState {
  zone: Partial<UIHudZoneParams>;
  objective: Partial<UIHudObjectiveParams>;
  progress?: { current: number; total: number };
  status: Partial<UIHudStatusParams>;
  minimap: Partial<UIHudMinimapParams>;
  interaction: Partial<UIHudInteractionParams>;
  /** Chapter seal (top left): number, area name and optional patch image. */
  chapter?: { number: number; area: string; patch?: string };
  /** Map mission card and objective list (chapter title, one line, steps). */
  missionMap?: GameMapDetails;
}

function addPips(container: HTMLElement, total: number, active: number) {
  container.replaceChildren();
  for (let index = 0; index < total; index++) {
    const pip = document.createElement("i");
    if (index < active) pip.className = "is-on";
    container.append(pip);
  }
}

function iconButton(icon: UIHudGlyph, label: string) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-round-button ui-round-icon";
  button.setAttribute("aria-label", label);
  button.append(createHudGlyph(icon));
  return button;
}

export function createGameHud(
  state: GameHudState, onUse: () => void = () => {}, onPause: () => void = () => {}, strings?: UIStrings, onReplayObjective?: (line: string) => void,
  existingMap?: HTMLElement, onMapOpenChange?: (open: boolean) => void,
) {
  const text = uiText(strings);
  const layer = document.createElement("div");
  layer.className = "ui-game-hud ui-round-hud";
  layer.setAttribute("role", "region");
  layer.setAttribute("aria-label", text("componente.hud.region"));
  const map = createGameMap(strings, existingMap, onMapOpenChange, () => beacon.guide());
  const tools = document.createElement("div");
  tools.className = "ui-round-hud__tools";
  const mapButton = iconButton("map", text("componente.hud.mapa.abrir"));
  mapButton.dataset.ui = "map-button";
  mapButton.dataset.voiceLine = text("componente.hud.mapa.abrir");
  mapButton.setAttribute("aria-haspopup", "dialog");
  mapButton.setAttribute("aria-keyshortcuts", "M");
  mapButton.addEventListener("click", () => map.open(mapButton));
  const mapKey = document.createElement("kbd");
  mapKey.className = "ui-round-hud__key";
  mapKey.textContent = "M";
  mapKey.setAttribute("aria-hidden", "true");
  mapButton.append(mapKey);
  const pause = iconButton("pause", text("componente.hud.pausa"));
  pause.dataset.ui = "pause-button";
  pause.classList.add("ui-hud-pause");
  pause.dataset.voiceLine = text("componente.hud.pausa.voz");
  pause.addEventListener("click", onPause);
  tools.append(mapButton, pause);

  const mission = document.createElement(onReplayObjective ? "button" : "div");
  mission.className = "ui-round-hud__mission ui-round-cut";
  mission.dataset.ui = "mission";
  if (onReplayObjective) mission.setAttribute("type", "button");
  const missionText = document.createElement("span");
  const title = voiceText("strong", "ui-round-hud__title", "");
  title.setAttribute("aria-live", "polite");
  const steps = document.createElement("span");
  steps.className = "ui-round-hud__steps";
  steps.dataset.ui = "mission-steps";
  steps.setAttribute("role", "img");
  steps.setAttribute("aria-live", "polite");
  const where = document.createElement("span");
  where.className = "ui-round-hud__where";
  missionText.append(title, steps, where);
  const seal = document.createElement("div");
  seal.className = "ui-round-hud__seal";
  seal.hidden = true;
  const sealImage = document.createElement("img");
  sealImage.alt = "";
  sealImage.decoding = "async";
  sealImage.width = 64;
  sealImage.height = 64;
  const sealText = document.createElement("span");
  const sealOver = document.createElement("small");
  const sealArea = document.createElement("b");
  sealText.append(sealOver, sealArea);
  seal.append(sealImage, sealText);
  mission.append(createHudGlyph("objective", "ui-round-ring"), missionText);
  mission.addEventListener("click", () => onReplayObjective?.(title.dataset.voiceLine!));

  const vitals = document.createElement("section");
  vitals.className = "ui-round-hud__vitals ui-round-cut";
  vitals.dataset.ui = "vitals";
  vitals.setAttribute("aria-label", text("componente.hud.vitales"));
  const beacon = createWorldBeacon(onUse, strings);
  let resources: NonNullable<UIHudStatusParams["resources"]> = [];
  let objective: Partial<UIHudObjectiveParams> = {};
  let progress = { current: 1, total: 3 };
  let missionRendered = false;
  let chapterKey = "";
  const update = (partial: Partial<GameHudState>) => {
    if (partial.zone?.name !== undefined && where.textContent !== partial.zone.name) where.textContent = partial.zone.name;
    const chapter = partial.chapter;
    const nextChapterKey = chapter ? `${chapter.number}|${chapter.area}|${chapter.patch ?? ""}` : chapterKey;
    if (chapter && nextChapterKey !== chapterKey) {
      chapterKey = nextChapterKey;
      seal.hidden = false;
      sealOver.textContent = text("componente.hud.capitulo", { n: chapter.number });
      sealArea.textContent = chapter.area;
      sealImage.hidden = !chapter.patch;
      if (chapter.patch) sealImage.src = chapter.patch;
      map.setPlace(chapter);
    }
    if (partial.missionMap) map.setDetails(partial.missionMap);
    const nextObjective = { ...objective, ...partial.objective };
    const nextProgress = partial.progress ?? progress;
    if (!missionRendered || nextObjective.title !== objective.title || nextObjective.voiceLine !== objective.voiceLine
      || nextObjective.step !== objective.step || nextProgress.current !== progress.current || nextProgress.total !== progress.total) {
      objective = nextObjective;
      progress = nextProgress;
      missionRendered = true;
      title.textContent = objective.title ?? text("componente.hud.mision");
      title.dataset.voiceLine = objective.voiceLine ?? title.textContent;
      const { current, total } = progress;
      const visible = Math.min(5, Math.max(1, total));
      const first = Math.min(Math.max(0, total - visible), Math.max(0, current - 3));
      addPips(steps, visible, current - first);
      steps.setAttribute("aria-label", objective.step?.trim() || text("componente.hud.paso", { current, total }));
      map.setMission(title.textContent);
    }
    const nextResources = partial.status?.resources;
    if (nextResources && (nextResources.length !== resources.length || nextResources.some((item, i) => {
      const previous = resources[i];
      return item.glyph !== previous.glyph || item.label !== previous.label || item.level !== previous.level || item.tone !== previous.tone;
    }))) {
      resources = nextResources.map(resource => ({ ...resource }));
      vitals.replaceChildren();
      const dose = resources.find(resource => resource.glyph === "radiation");
      layer.classList.toggle("has-dose", !!dose);
      for (const { glyph, label, level, tone } of resources) {
        if (glyph === "radiation") continue;
        const row = document.createElement("div");
        row.className = "ui-round-hud__vital";
        const count = Math.round(Math.min(1, Math.max(0, level)) * 5);
        row.dataset.ui = "vital";
        const summary = text("componente.hud.nivel", { label, level: count });
        row.setAttribute("role", "img");
        row.setAttribute("aria-label", tone === "Warning" ? text("componente.hud.alerta", { level: summary }) : summary);
        row.classList.toggle("is-alert", tone === "Warning");
        const pips = document.createElement("span");
        pips.className = "ui-round-hud__pips";
        pips.dataset.ui = "vital-pips";
        pips.setAttribute("aria-hidden", "true");
        addPips(pips, 5, count);
        const name = document.createElement("span");
        name.className = "ui-round-hud__vital-name";
        name.setAttribute("aria-hidden", "true");
        name.textContent = label;
        row.append(createHudGlyph(glyph, "ui-round-ring"), name, pips);
        vitals.append(row);
      }
      if (dose) {
        const cue = createHudGlyph("radiation", "ui-round-ring ui-round-hud__dose");
        cue.dataset.ui = "dose";
        cue.setAttribute("role", "img");
        cue.setAttribute("aria-label", dose.label);
        cue.classList.toggle("is-alert", dose.tone === "Warning");
        vitals.append(cue);
      }
    }
    if (partial.interaction) beacon.update(partial.interaction);
  };
  update(state);
  layer.append(seal, mission, tools, vitals, beacon.button, beacon.hint, map.dialog);
  const keys = new AbortController();
  globalThis.addEventListener?.("keydown", event => {
    if (!layer.isConnected || event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey
      || !["m", "escape"].includes(event.key.toLowerCase()) || document.querySelector("dialog[open]")
      || (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches("input, textarea, select")))) return;
    event.preventDefault();
    if (event.key === "Escape") { onPause(); return; }
    map.open(mapButton, true);
  }, { signal: keys.signal });
  return {
    layer, update,
    focusInteraction() { beacon.button.focus({ preventScroll: true }); },
    setMode(mode: "explore" | "dialogue") {
      layer.classList.toggle("is-dialogue", mode === "dialogue");
      beacon.setTalking(mode === "dialogue");
    },
    placeInteraction: beacon.place,
    /** Opens the map with these details (for example a completed mission) and resolves once it closes. */
    showMap(details: GameMapDetails): Promise<void> {
      map.setDetails(details);
      return new Promise(resolve => {
        map.dialog.addEventListener("close", () => resolve(), { once: true });
        map.open(mapButton);
        if (!map.dialog.open) resolve();
      });
    },
    dispose() {
      keys.abort();
      beacon.dispose();
    },
  };
}

export function registerGameHudOrganism(registry: UIRegistry): void {
  registry.register("UI-ORGANISM-GAME-HUD", {
    metadata: { layer: "organism", name: "Game HUD", figmaNodeId: "1:12",
      description: "Mission, colony vitals, world beacon and quick map and pause controls." },
    variants: { Canteen: {} },
    parse: () => ({}),
    render: () => {
      const box = document.createElement("div");
      box.style.cssText = "position:relative;width:1100px;height:560px;background:#c9ced0";
      const hud = createGameHud(CANTEEN_HUD_STATE);
      box.append(hud.layer);
      const frame = globalThis.requestAnimationFrame ?? ((callback: FrameRequestCallback) => { callback(0); return 0; });
      frame(() => hud.placeInteraction({ x: 560, y: 300 }));
      return box;
    },
  });
}

export const CANTEEN_HUD_STATE: GameHudState = {
  zone: { name: "Canteen", deck: "Habitat deck 1", glyph: "canteen", voiceLine: "You are in the canteen." },
  objective: { title: "Get lunch for the crew", step: "Step 1 of 3", voiceLine: "Your goal: get lunch for the crew." },
  status: {
    name: "Iris", role: "Companion", ringLevel: 0.72,
    resources: [
      { glyph: "battery", label: "Power", level: 0.75, tone: "Accent" },
      { glyph: "air", label: "Air", level: 0.9, tone: "Accent" },
      { glyph: "shield", label: "Shield", level: 0.5, tone: "Ink" },
    ],
  },
  minimap: { label: "Habitat deck 1", heading: -18 },
  interaction: { target: "Salad dispenser", action: "Tap to use", voiceLine: "Tap the dispenser to get a salad." },
};
