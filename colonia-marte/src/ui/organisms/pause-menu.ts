import type { UIHudGlyph } from "../atoms/hud-atoms";
import type { MenuIconName } from "../atoms/menu-icons";
import { createMenuPill } from "../atoms/menu-pill";
import { uiText, type UIStrings } from "../i18n";
import { createMenuSheet, createSheetHead } from "../molecules/menu-sheet";
import { createRecapCard } from "../molecules/recap-card";
import type { UIRegistry } from "../registry";
import { createExitConfirm } from "./exit-confirm";

/**
 * Pause menu organism (UI v2, docs/diseno-ui-v2/pausa): cream sheet with "/PAUSA", four pills (Resume, Map,
 * Settings, Exit) and the navy mission recap. Native modal dialog: focus containment, Esc to resume,
 * top-layer rendering. "Exit" asks first (exit-confirm) and only then reports the "menu" choice.
 */
export interface PauseMenuItem { id: string; label: string; glyph: UIHudGlyph; voiceLine: string }
export interface PauseMenuRecap {
  /** Chapter number shown as "Mission N". */
  chapterNumber: number;
  area: string;
  title: string;
  patch?: string;
  current: number;
  total: number;
  /** Real facts the child has learned in this chapter; the recap line is hidden at zero. */
  learned?: number;
}
export interface PauseMenuState {
  items: PauseMenuItem[];
  mobileMap?: PauseMenuItem;
  chapter: string;
  objective: string;
  voiceLine: string;
  recap?: PauseMenuRecap;
}

/** Shown order, icon and UI text key of each option; the container's items supply the narration. */
const OPTIONS: readonly { id: string; icon: MenuIconName; key: string }[] = [
  { id: "resume", icon: "play", key: "seguir" },
  { id: "map", icon: "map", key: "mapa" },
  { id: "settings", icon: "gear", key: "ajustes" },
  { id: "menu", icon: "exit", key: "salir" },
];

export function createPauseMenu(state: PauseMenuState, onChoose: (id: string) => void = () => {}, strings?: UIStrings) {
  const text = uiText(strings);
  const dialog = createMenuSheet({ kind: "pause", label: text("componente.pausa.dialogo") });
  dialog.dataset.voiceLine = state.voiceLine;
  const { head } = createSheetHead(text("componente.hud.pausa"), text("componente.v2.pausa.sub"));

  const known = new Map([...state.items, ...(state.mobileMap ? [state.mobileMap] : [])].map(item => [item.id, item]));
  const list = document.createElement("ul");
  list.className = "ui-v2-pause__list";
  for (const option of OPTIONS) {
    const item = known.get(option.id);
    if (!item) continue;
    const label = text(`componente.v2.pausa.${option.key}`);
    const button = createMenuPill({ label, icon: option.icon, main: option.id === "resume", voiceLine: item.voiceLine });
    button.dataset.pauseAction = option.id;
    button.addEventListener("click", () => {
      if (option.id === "menu") { dialog.classList.add("is-confirming"); confirm.open(); return; }
      onChoose(option.id);
      if (option.id === "resume") dialog.close();
    });
    const li = document.createElement("li");
    li.append(button);
    list.append(li);
  }

  const { recap } = state;
  const card = createRecapCard({
    over: recap ? `${text("componente.hud.capitulo", { n: recap.chapterNumber })} · ${recap.area}` : text("componente.pausa.mision"),
    title: recap?.title ?? state.chapter,
    patch: recap?.patch,
    progress: recap && { current: recap.current, total: recap.total,
      label: text("componente.hud.paso", { current: recap.current, total: recap.total }) },
    nowLabel: text("componente.v2.pausa.ahora"),
    now: state.objective,
    learned: recap?.learned
      ? text("componente.v2.pausa.aprendiste", { count: text(recap.learned === 1 ? "componente.v2.pausa.dato.uno"
        : "componente.v2.pausa.dato.otros", { n: recap.learned }) })
      : undefined,
  });

  const confirm = createExitConfirm({
    onStay: () => { onChoose("resume"); dialog.close(); },
    onExit: () => onChoose("menu"),
  }, strings);
  confirm.dialog.addEventListener("close", () => dialog.classList.remove("is-confirming"));
  const grid = document.createElement("div");
  grid.className = "ui-v2-pause__grid";
  grid.append(list, card);
  // The confirmation lives inside the pause dialog so the container removes both together.
  dialog.append(head, grid, confirm.dialog);
  return {
    dialog,
    open() {
      if (dialog.open) return;
      dialog.showModal();
      list.querySelector("button")?.focus();
    },
    close() { confirm.close(); if (dialog.open) dialog.close(); },
  };
}

export const DEFAULT_PAUSE_STATE: PauseMenuState = {
  items: [
    { id: "resume", label: "Keep playing", glyph: "play", voiceLine: "Keep playing." },
    { id: "settings", label: "Settings", glyph: "gear", voiceLine: "Open settings." },
    { id: "map", label: "Colony map", glyph: "home", voiceLine: "Go back to the colony map." },
    { id: "menu", label: "Main menu", glyph: "home", voiceLine: "Go to the main menu." },
  ],
  chapter: "Chapter 1 · Arrival",
  objective: "Get lunch for the crew",
  voiceLine: "The game is paused.",
};

export function registerPauseMenuOrganism(registry: UIRegistry): void {
  registry.register("UI-ORGANISM-PAUSE-MENU", {
    metadata: { layer: "organism", name: "Pause menu", figmaNodeId: "1:12",
      description: "Cream sheet with four pill options and the mission recap (native dialog)." },
    variants: { Default: {} },
    parse: () => ({}),
    render: () => {
      const menu = createPauseMenu(DEFAULT_PAUSE_STATE);
      const box = document.createElement("div");
      box.className = "ui-pause-showcase";
      menu.dialog.setAttribute("open", "");
      box.append(menu.dialog);
      return box;
    },
  });
}
