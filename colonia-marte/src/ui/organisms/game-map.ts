import { uiText, type UIStrings } from "../i18n";
import { createMapBackdrop } from "../molecules/map-backdrop";
import { createMapMissionCard } from "../molecules/map-mission-card";
import { createMapNode } from "../molecules/map-node";
import { createMapMissions } from "../molecules/map-missions";
import { createMapPlacePanel, pickShownPlace } from "../molecules/map-place-panel";
import { createMapRoute } from "../molecules/map-route";
import type { GameMapDetails, GameMapMission } from "../molecules/map-types";

export type { StepState as GameMapStepState } from "../atoms/line-icon";
export type { GameMapDetails, GameMapMission, GameMapRoutePlace } from "../molecules/map-types";

/*
 * UI v2 mission map, faithful to the approved mockup (docs/diseno-ui-v2/mapa-sw/index.html, captura-06;
 * full screen confirmed by María Paula on 2026-11-29). This organism only composes the pieces:
 * backdrop (discs, print, big names), route lines, place nodes, mission card, place card and close.
 * It opens on the current mission; the mission switch next to "/MAP" shows the other missions (María Paula,
 * 2026-12-02). "Go there" on the current place closes the map and points at the world marker.
 * The C2 landing-site map the HUD still passes (`_siteMap`) is no longer shown here: it was dropped with the
 * rooms view on 2026-12-02 and the place card always shows the place picture.
 */
let nextMapId = 0;

export interface GameMapPlace { number: number; area: string; patch?: string }

function heading(titleText: string) {
  const element = document.createElement("header");
  element.className = "ui-game-map__heading";
  const title = document.createElement("h2");
  title.id = `ui-game-map-title-${++nextMapId}`;
  title.textContent = titleText;
  const patch = document.createElement("img");
  patch.className = "ui-game-map__patch";
  Object.assign(patch, { alt: "", width: 76, height: 76, decoding: "async", hidden: true });
  element.append(title, patch);
  return { element, title, patch };
}

function closeButton(label: string, onClose: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-round-button ui-game-map__close";
  button.dataset.ui = "map-close";
  button.autofocus = true;
  const key = document.createElement("kbd");
  key.textContent = "M";
  key.setAttribute("aria-hidden", "true");
  button.append(key, label);
  button.addEventListener("click", onClose);
  return button;
}

/** Older dialog implementations support Escape, but not native light dismiss. */
function lightDismissFallback(dialog: HTMLDialogElement): void {
  if (Reflect.has(dialog, "closedBy")) return;
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", event => { pressedOutside = event.target === dialog; });
  dialog.addEventListener("click", event => {
    if (pressedOutside && event.target === dialog) dialog.close();
    pressedOutside = false;
  });
}

export function createGameMap(
  strings?: UIStrings, _siteMap?: HTMLElement, onOpenChange?: (open: boolean) => void, onGoThere?: () => void,
) {
  const text = uiText(strings);
  const mapText = (key: string) => text(`componente.hud.mapa.${key}`);

  const dialog = document.createElement("dialog");
  dialog.className = "ui-game-map";
  dialog.dataset.ui = "map-dialog";
  dialog.setAttribute("closedby", "any");
  const head = heading(text("componente.hud.mapa"));
  dialog.setAttribute("aria-labelledby", head.title.id);

  const backdrop = createMapBackdrop({
    planet: mapText("planeta"), mars: mapText("marte"), ship: mapText("tipo.nave"), crater: mapText("tipo.crater"),
  });
  const route = createMapRoute();
  const places = document.createElement("div");
  places.className = "ui-game-map__places";
  places.dataset.ui = "map-sites";
  places.setAttribute("role", "group");
  places.setAttribute("aria-label", mapText("esquema"));
  const card = createMapMissionCard();
  const goThere = () => {
    dialog.close();
    onGoThere?.();
  };
  const panelText = { objectives: mapText("objetivos"), done: mapText("logrado"), goThere: mapText("irAlla") };
  const panel = createMapPlacePanel(panelText, goThere);
  const close = closeButton(mapText("cerrar"), () => dialog.close());
  const switcher = createMapMissions({
    mission: n => text("componente.hud.capitulo", { n }),
    locked: n => text("componente.hud.mapa.bloqueada", { n }),
    group: mapText("misiones"),
  }, n => showMission(n));
  head.element.append(switcher.element);

  const sheet = document.createElement("div");
  sheet.className = "ui-game-map__sheet";
  sheet.dataset.ui = "map-sheet";
  sheet.append(...backdrop.back, route.element, places, ...backdrop.names);
  sheet.append(head.element, card.element, panel.element, close);
  dialog.append(sheet);
  dialog.addEventListener("close", () => {
    if (!dialog.open) onOpenChange?.(false);
  });
  lightDismissFallback(dialog);

  let details: GameMapDetails | undefined;
  let shown: GameMapMission | undefined;
  const showPlace = (id = "") => {
    const place = pickShownPlace(shown?.places ?? [], id);
    for (const button of places.querySelectorAll<HTMLButtonElement>("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.place === place?.id));
    }
    if (place) panel.show(place, shown?.number === details?.current);
  };
  const showMission = (n: number) => {
    const mission = details?.missions.find(m => m.number === n && !m.locked);
    if (!details || !mission) return;
    shown = mission;
    dialog.dataset.chapter = String(n);
    backdrop.setChapter(n, mission.area);
    card.setOver(text("componente.hud.capitulo", { n }));
    card.setMission(mission.title, mission.summary);
    head.patch.hidden = !mission.hasPatch;
    if (mission.hasPatch) head.patch.src = `/ui/v2/parche-c${n}.webp`;
    switcher.select(n);
    route.draw(details.path, mission.places);
    places.replaceChildren(...mission.places.flatMap((place, index) => createMapNode(place, {
      index, stateLabel: mapText(`estado.${place.state}`), onSelect: showPlace,
    })));
    panel.element.hidden = mission.places.length === 0;
    showPlace();
  };

  let detailsKey = "";
  const setDetails = (next: GameMapDetails) => {
    const key = JSON.stringify(next);
    if (key === detailsKey) return;
    detailsKey = key;
    details = next;
    switcher.draw(next.missions);
    showMission(shown && dialog.open ? shown.number : next.current);
  };

  return {
    dialog,
    /** Kept for the HUD's chapter seal: the map takes the place name and patch from each mission. */
    setPlace(_place: GameMapPlace) {},
    setDetails,
    /** Kept for callers that only know the objective title; the route card shows it per place. */
    setMission(titleText: string) {
      if (!details) panel.showTitle(titleText);
    },
    open(invoker: HTMLElement, keyboard = false) {
      if (dialog.open || !dialog.isConnected) return;
      dialog.classList.toggle("is-instant", keyboard);
      if (details) showMission(details.current);
      invoker.focus({ preventScroll: true });
      dialog.showModal();
      onOpenChange?.(true);
    },
  };
}
