import { createHudGlyph, type UIHudGlyph } from "../atoms/hud-atoms";
import { uiText, type UIStrings } from "../i18n";

/*
 * UI v2 map (approved 2026-11-28): real NASA photo printed in two inks inside a disc, line nodes with a
 * route, "/MAP" header with the mission patch, the place name printed large, and a side panel with the
 * place image and the current mission. Images are WebP under /ui/v2 (credits in public/ui/v2/CREDITOS.md).
 */
const NODES = [
  ["base", "home", 30, 56], ["energia", "power", 50, 26], ["cultivos", "plant", 50, 80],
  ["refugio", "shield", 72, 54], ["radio", "radio", 72, 20],
] as const satisfies readonly (readonly [string, UIHudGlyph, number, number])[];
const CONNECTIONS = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4]] as const;
const SECTIONS = [["misiones", "objective"]] as const;
let nextMapId = 0;

export interface GameMapPlace { number: number; area: string; patch?: string }

const PHOTO = (chapter: number) => (chapter <= 1 ? "/ui/v2/mapa-marte.webp" : "/ui/v2/mapa-jezero.webp");
const BANNER = (chapter: number) => chapter <= 1 ? "/ui/v2/lugar-orbita.webp"
  : chapter === 2 ? "/ui/v2/lugar-sitio.webp"
  : `/ui/v2/poster-${chapter >= 6 ? "final" : `c${chapter}`}.webp`;

export function createGameMap(strings?: UIStrings, existingMap?: HTMLElement, onOpenChange?: (open: boolean) => void) {
  const text = uiText(strings);
  const mapText = (key: string) => text(`componente.hud.mapa.${key}`);
  const dialog = document.createElement("dialog");
  const title = document.createElement("h2");
  title.id = `ui-game-map-title-${++nextMapId}`;
  title.textContent = text("componente.hud.mapa");
  dialog.className = "ui-game-map";
  dialog.dataset.ui = "map-dialog";
  dialog.setAttribute("aria-labelledby", title.id);
  dialog.setAttribute("closedby", "any");
  const sheet = document.createElement("div");
  sheet.className = "ui-game-map__sheet";
  sheet.dataset.ui = "map-sheet";

  const header = document.createElement("header");
  const heading = document.createElement("div");
  heading.className = "ui-game-map__heading";
  const patch = document.createElement("img");
  patch.className = "ui-game-map__patch";
  patch.alt = "";
  patch.width = 64;
  patch.height = 64;
  patch.decoding = "async";
  patch.hidden = true;
  heading.append(title, patch);
  const close = document.createElement("button");
  close.type = "button";
  close.className = "ui-round-button ui-game-map__close";
  close.dataset.ui = "map-close";
  close.autofocus = true;
  close.setAttribute("aria-label", mapText("cerrar"));
  const closeKey = document.createElement("kbd");
  closeKey.textContent = "M";
  closeKey.setAttribute("aria-hidden", "true");
  close.append(closeKey, mapText("cerrar"));
  close.addEventListener("click", () => dialog.close());
  header.append(heading, close);

  const body = document.createElement("div");
  body.className = "ui-game-map__body";
  const chart = document.createElement("div");
  chart.className = "ui-game-map__chart";
  const photo = document.createElement("img");
  photo.className = "ui-game-map__photo";
  photo.alt = "";
  photo.decoding = "async";
  photo.loading = "lazy";
  const orbits = document.createElement("span");
  orbits.className = "ui-game-map__orbits";
  orbits.setAttribute("aria-hidden", "true");

  const schematic = document.createElement("div");
  schematic.className = "ui-game-map__schematic";
  schematic.dataset.ui = "map-sites";
  schematic.setAttribute("role", "img");
  schematic.setAttribute("aria-label", mapText("esquema"));
  const svgNs = "http://www.w3.org/2000/svg";
  const links = document.createElementNS(svgNs, "svg");
  links.setAttribute("viewBox", "0 0 100 100");
  links.setAttribute("preserveAspectRatio", "none");
  links.setAttribute("aria-hidden", "true");
  for (const [from, to] of CONNECTIONS) {
    const line = document.createElementNS(svgNs, "line");
    line.setAttribute("x1", String(NODES[from][2]));
    line.setAttribute("y1", String(NODES[from][3]));
    line.setAttribute("x2", String(NODES[to][2]));
    line.setAttribute("y2", String(NODES[to][3]));
    links.append(line);
  }
  schematic.append(links);
  for (const [key, icon, x, y] of NODES) {
    const node = document.createElement("div");
    node.className = "ui-game-map__node";
    node.dataset.node = key;
    node.style.setProperty("--node-x", `${x}%`);
    node.style.setProperty("--node-y", `${y}%`);
    if (key === "base") {
      const you = document.createElement("span");
      you.className = "ui-game-map__you";
      you.textContent = mapText("aqui");
      node.append(you);
    }
    node.append(createHudGlyph(icon, "ui-round-ring"), mapText(key));
    schematic.append(node);
  }
  chart.append(photo, orbits, existingMap ?? schematic);

  const place = document.createElement("p");
  place.className = "ui-game-map__place";
  const placeOver = document.createElement("small");
  const placeName = document.createElement("b");
  place.append(placeOver, placeName);

  const panel = document.createElement("aside");
  panel.className = "ui-game-map__panel";
  const banner = document.createElement("img");
  banner.className = "ui-game-map__banner";
  banner.alt = "";
  banner.decoding = "async";
  banner.loading = "lazy";
  banner.width = 350;
  banner.height = 150;
  const panelBody = document.createElement("div");
  panelBody.className = "ui-game-map__panel-body";
  const sections = document.createElement("div");
  sections.className = "ui-game-map__sections";
  const mission = document.createElement("p");
  mission.id = `${title.id}-mission`;
  mission.className = "ui-game-map__mission";
  for (const [key, icon] of SECTIONS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ui-round-button";
    button.dataset.ui = `map-${key}`;
    button.append(createHudGlyph(icon, "ui-round-ring"), mapText(key));
    button.setAttribute("aria-expanded", "true");
    button.setAttribute("aria-controls", mission.id);
    button.addEventListener("click", () => {
      mission.hidden = !mission.hidden;
      button.setAttribute("aria-expanded", String(!mission.hidden));
    });
    sections.append(button);
  }
  panelBody.append(sections, mission);
  panel.append(banner, panelBody);
  body.append(chart, place, panel);
  sheet.append(header, body);
  dialog.append(sheet);
  dialog.addEventListener("close", () => {
    if (!dialog.open) onOpenChange?.(false);
  });

  // Older dialog implementations support Escape, but not native light dismiss.
  if (!Reflect.has(dialog, "closedBy")) {
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", event => { pressedOutside = event.target === dialog; });
    dialog.addEventListener("click", event => {
      if (pressedOutside && event.target === dialog) dialog.close();
      pressedOutside = false;
    });
  }
  let placeKey = "";
  const setPlace = ({ number, area, patch: patchSrc }: GameMapPlace) => {
    const key = `${number}|${area}|${patchSrc ?? ""}`;
    if (key === placeKey) return;
    placeKey = key;
    photo.src = PHOTO(number);
    banner.src = BANNER(number);
    placeOver.textContent = text("componente.hud.capitulo", { n: number });
    placeName.textContent = area;
    patch.hidden = !patchSrc;
    if (patchSrc) patch.src = patchSrc;
  };
  setPlace({ number: 1, area: mapText("colonia") });
  return {
    dialog,
    setPlace,
    setMission(titleText: string) { mission.textContent = titleText; },
    open(invoker: HTMLElement, keyboard = false) {
      if (dialog.open || !dialog.isConnected) return;
      dialog.classList.toggle("is-instant", keyboard);
      invoker.focus({ preventScroll: true });
      dialog.showModal();
      onOpenChange?.(true);
    },
  };
}
