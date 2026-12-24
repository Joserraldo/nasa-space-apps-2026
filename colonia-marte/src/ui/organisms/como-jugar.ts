import "./como-jugar.css";
import { crear } from "./mundo-ui";

/** One way to do something: what it does, and the keys or the gesture, drawn. */
export type Gesto = "mover" | "saltar" | "girar" | "tocar" | "usar" | "botas" | "cuaderno" | "pausa";
const SVG = (d: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const DEDO = `<path d="M27 40V19c0-5 7-5 7 0v14l12 3c4 1 5 4 4 8l-2 9c-1 4-4 6-8 6h-7c-3 0-5-1-7-4l-9-13c-2-4 3-7 6-4l4 4z"/>`;
const DIBUJOS: Record<Gesto, { teclas: readonly string[]; dedo: string }> = {
  mover: { teclas: ["W", "A", "S", "D"], dedo: SVG(`${DEDO}<path d="M12 14h-8m0 0 4-4m-4 4 4 4M50 14h9m0 0-4-4m4 4-4 4M31 10V3m0 0-3 3m3-3 3 3"/>`) },
  saltar: { teclas: ["␣"], dedo: SVG(`<circle cx="32" cy="14" r="6"/><path d="M32 21v14m0-9-10-6m10 6 10-6M32 35l-8 9m8-9 8 9M16 56h32M10 40V28m0 0-4 4m4-4 4 4"/>`) },
  girar: { teclas: ["␣"], dedo: SVG(`<path d="M50 32a18 18 0 1 1-6-13m0 0v-9m0 9h-9"/><circle cx="32" cy="32" r="5"/>`) },
  tocar: { teclas: [], dedo: SVG(`${DEDO}<path d="M20 14a11 11 0 0 1 21 0M14 12a18 18 0 0 1 33 0"/>`) },
  usar: { teclas: ["E"], dedo: SVG(`${DEDO}<circle cx="31" cy="14" r="11"/>`) },
  botas: { teclas: ["B"], dedo: SVG(`<path d="M22 8v26c0 4-10 6-10 12v4h36c0-8-6-12-14-14V8zM22 16h12M10 58h8M24 58h8M38 58h8"/>`) },
  cuaderno: { teclas: ["M"], dedo: SVG(`<path d="M18 10h32v44H18zM11 20h13M11 32h13M11 44h13M32 24h10M32 34h10"/>`) },
  pausa: { teclas: ["Esc"], dedo: SVG(`<path d="M24 16v32M40 16v32"/>`) },
};
const LARGA = "␣";

/**
 * How to play, drawn: the keys for whoever has a keyboard, the finger for whoever has a screen to touch.
 * It follows the last thing used, so a tablet with a keyboard shows the right one.
 */
export function comoJugar(gestos: readonly Gesto[], t: (clave: string) => string): HTMLElement {
  const lista = crear("ul", "como");
  for (const g of gestos) {
    const { teclas, dedo } = DIBUJOS[g], li = crear("li", "como__uno"), dibujo = crear("span", "como__dibujo");
    if (teclas.length) {
      const k = crear("span", `como__teclas como__teclas--${teclas.length}`);
      k.append(...teclas.map((x) => { const n = crear("kbd", x === LARGA ? "como__larga" : "", x === LARGA ? "" : x); if (x === LARGA) n.append(crear("i", "")); return n; }));
      dibujo.append(k);
    }
    const mano = crear("span", teclas.length ? "como__dedo" : "como__dedo como__dedo--siempre");
    mano.innerHTML = dedo;
    dibujo.append(mano);
    dibujo.setAttribute("aria-hidden", "true");
    const texto = crear("span", "como__texto"), tecla = crear("span", "como__conTeclas", t(`como.${g}.teclas`)), tacto = crear("span", "como__conDedo", t(`como.${g}.dedo`));
    texto.append(crear("b", "", t(`como.${g}`)), tecla, tacto);
    li.append(dibujo, texto);
    lista.append(li);
  }
  return lista;
}
/** Marks the page with the last way of playing. */
export function seguirMando(raiz: HTMLElement = document.documentElement): () => void {
  const poner = (m: "teclas" | "dedo") => { raiz.dataset.mando = m; };
  poner(matchMedia("(pointer: coarse)").matches ? "dedo" : "teclas");
  const dedo = (e: PointerEvent) => { if (e.pointerType === "touch") poner("dedo"); }, teclas = (e: KeyboardEvent) => { if (!e.repeat && e.key.length <= 10) poner("teclas"); };
  window.addEventListener("pointerdown", dedo, { capture: true, passive: true });
  window.addEventListener("keydown", teclas, { capture: true });
  return () => { window.removeEventListener("pointerdown", dedo, { capture: true }); window.removeEventListener("keydown", teclas, { capture: true }); };
}
