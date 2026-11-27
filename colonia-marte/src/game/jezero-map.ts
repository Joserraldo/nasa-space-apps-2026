import { createHudFrame, createHudGlyph, hudFrameContent, voiceText } from "../ui/atoms/hud-atoms";

const SITES = ["cerca-de-perseverance", "llanura-central", "pie-de-la-pared-sur"] as const;

export function crearMapaJezero(t: (clave: string) => string): HTMLElement {
  const frame = createHudFrame({ corner: "octagon", double: true, detail: false });
  frame.classList.add("juego__mapa");
  frame.setAttribute("role", "group");
  frame.setAttribute("aria-label", t("c2.mapa.titulo"));
  const head = document.createElement("header");
  head.className = "juego__mapa-cabecera";
  head.append(createHudGlyph("map"), voiceText("strong", "", t("c2.mapa.titulo")));

  const chart = document.createElement("div");
  chart.className = "juego__mapa-carta";
  const routes = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  routes.setAttribute("viewBox", "0 0 100 100");
  routes.setAttribute("preserveAspectRatio", "none");
  routes.setAttribute("aria-hidden", "true");
  routes.innerHTML = `<path class="juego__mapa-terreno" d="M3 49Q7 14 37 4T90 16Q106 29 97 66T61 96Q16 97 6 74ZM11 52Q14 23 41 13T86 24Q96 43 88 64T55 85Q22 89 13 69Z"/>
    <path class="juego__mapa-ruta" d="M7 50H38M7 50H18L31 16.7H38M7 50H18L31 83.3H38"/>
    <path class="juego__mapa-entrada" d="M7 44L11 50 7 56 3 50Z"/>`;
  const sites = document.createElement("ul");
  sites.className = "juego__mapa-sitios";
  for (const site of SITES) sites.append(voiceText("li", "", t(`historia.sitio.${site}`)));
  chart.append(routes, sites);
  hudFrameContent(frame).append(head, chart, voiceText("p", "juego__mapa-nota", t("c2.mapa.esquema")));
  return frame;
}
