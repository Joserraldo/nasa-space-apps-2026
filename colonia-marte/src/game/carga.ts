/**
 * UI v2 loading screen ("stage intro"): the chapter's printed art fills the screen, the place name is
 * printed large at the bottom left, and a footer shows segment progress and one Mars fact. Backgrounds and
 * facts rotate every 5 s (cross-fade; instant under reduced motion). Facts come from ui/content/mars-facts.
 */
import { MARS_FACTS, MARS_FACTS_ES } from "../ui/content/mars-facts";
import type { Idioma } from "./i18n";

/** Wide 16:9 art per chapter. Chapters without wide art show their 3:4 poster as a card. */
const FONDOS: Partial<Record<number, string[]>> = {
  2: ["/ui/v2/carga-c2-1.webp", "/ui/v2/carga-c2-2.webp", "/ui/v2/carga-c2-3.webp", "/ui/v2/carga-c2-4.webp"],
};
const POSTER = (capitulo: number) => `/ui/v2/poster-${capitulo >= 6 ? "final" : `c${Math.max(1, capitulo)}`}.webp`;
const CADA_MS = 5000;

export interface DatosCarga { capitulo: number; lugar: string; mision: string; cargando: string; idioma: Idioma }

export function crearPantallaCarga({ capitulo, lugar, mision, cargando, idioma }: DatosCarga): HTMLElement {
  const raiz = document.createElement("section");
  raiz.className = "juego-carga";
  raiz.setAttribute("role", "status");
  raiz.setAttribute("aria-label", `${cargando} ${lugar}`);
  const fondos = FONDOS[capitulo];
  if (fondos) {
    fondos.forEach((src, i) => {
      const capa = document.createElement("div");
      capa.className = "juego-carga__fondo";
      if (i === 0) capa.classList.add("is-on");
      capa.style.backgroundImage = `url("${src}")`;
      raiz.append(capa);
    });
  } else {
    raiz.classList.add("juego-carga--poster");
    const poster = document.createElement("img");
    poster.className = "juego-carga__poster";
    poster.src = POSTER(capitulo);
    poster.alt = "";
    poster.decoding = "async";
    raiz.append(poster);
  }
  const nombre = document.createElement("h1");
  nombre.className = "juego-carga__nombre";
  const chip = document.createElement("small");
  chip.textContent = mision;
  nombre.append(chip, lugar);
  const pie = document.createElement("div");
  pie.className = "juego-carga__pie";
  const segmentos = document.createElement("span");
  segmentos.className = "juego-carga__segmentos";
  segmentos.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 6; i++) segmentos.append(document.createElement("i"));
  const estado = document.createElement("b");
  estado.textContent = cargando;
  const dato = document.createElement("p");
  const datos = idioma === "es" ? MARS_FACTS_ES : MARS_FACTS;
  let indice = Math.floor(Math.random() * datos.length);
  dato.textContent = datos[indice];
  pie.append(segmentos, estado, dato);
  raiz.append(nombre, pie);

  const capas = [...raiz.querySelectorAll<HTMLElement>(".juego-carga__fondo")];
  let actual = 0;
  const reloj = setInterval(() => {
    if (!raiz.isConnected) { clearInterval(reloj); return; }
    if (capas.length > 1) {
      capas[actual].classList.remove("is-on");
      actual = (actual + 1) % capas.length;
      capas[actual].classList.add("is-on");
    }
    indice = (indice + 1) % datos.length;
    dato.classList.add("is-out");
    setTimeout(() => { dato.textContent = datos[indice]; dato.classList.remove("is-out"); }, 250);
  }, CADA_MS);
  return raiz;
}
