import titulo from "../foundation/little-giant-leap.svg?raw";
import "../foundation/letra.css";
import "./llegada.css";
import "./objetivo.css";
import type { Objetivo } from "../../game/objetivos";
import type { Senal } from "../../scenes/senal";

/**
 * Words over a living scene, in María Paula's hand: a band that fades for who speaks, plain options with one brush mark,
 * rings of light on what can be touched, and a hint on a brush stroke. Shared by the ship and the arrival.
 */
export const crear = <K extends keyof HTMLElementTagNameMap>(tag: K, clase: string, texto?: string): HTMLElementTagNameMap[K] => {
  const n = document.createElement(tag);
  n.className = clase;
  if (texto !== undefined) n.textContent = texto;
  return n;
};

export interface OpcionesMundo {
  etiqueta: string;
  saltar: string;
  pausa: string;
  clic: () => void;
  decir: (texto: string, quien?: string) => void;
  alSaltar: () => void;
  alPausar: () => void;
  reducir: boolean;
}

/** With less motion nothing waits for a movement, but reading takes as long as ever: `leer` keeps the whole time. */
export const espera = (ms: number, reducir: boolean, leer = false): number => (reducir && !leer ? Math.min(ms, 250) : ms);

export function crearMundo(op: OpcionesMundo) {
  const root = crear("section", "llegada leap");
  root.setAttribute("aria-label", op.etiqueta);
  root.tabIndex = -1;
  const lienzo = crear("div", "llegada__escena"), cartel = crear("div", "llegada__cartel"), capa = crear("div", "llegada__capa"), velo = crear("div", "llegada__velo"), barra = crear("div", "llegada__barra");
  cartel.setAttribute("aria-hidden", "true");
  cartel.innerHTML = titulo;
  const saltar = crear("button", "leap-opcion llegada__saltar", op.saltar), pausa = crear("button", "llegada__pausa");
  saltar.type = pausa.type = "button";
  pausa.setAttribute("aria-label", op.pausa);
  pausa.dataset.ui = "world-pause";
  pausa.append(crear("i", ""), crear("i", ""));
  saltar.addEventListener("click", () => { op.clic(); op.alSaltar(); });
  pausa.addEventListener("click", () => { op.clic(); op.alPausar(); });
  barra.append(saltar, pausa);
  // What there is to do now, and the star that shows where. They stay when the words of a step change.
  const objetivo = crear("p", "objetivo"), dice = crear("span", "leap-pista objetivo__dice"), cuenta = crear("span", "objetivo__cuenta"), marca = crear("i", "objetivo__marca");
  objetivo.setAttribute("aria-live", "polite"); objetivo.dataset.ui = "objective"; marca.setAttribute("aria-hidden", "true"); objetivo.hidden = marca.hidden = true;
  objetivo.append(dice); marca.append(crear("b", "leap-estrella"));
  root.append(lienzo, cartel, marca, objetivo, capa, velo, barra);
  let clave: string | null = null, sale = 0;

  // The size of the picture, told when it changes. Asking for it at each frame makes the browser work the whole page out again.
  const medida = { ancho: 0, alto: 0 }, medir = new ResizeObserver(([e]) => { medida.ancho = e!.contentRect.width; medida.alto = e!.contentRect.height; }); medir.observe(lienzo);
  let aros: { id: string; nodo: HTMLElement; rotulo: HTMLElement; medio: number }[] = [];
  const esperas = new Set<number>();

  const opcion = (texto: string, alElegir: () => void) => {
    const b = crear("button", "leap-opcion", texto);
    b.type = "button";
    b.addEventListener("click", () => { op.clic(); alElegir(); }, { once: true });
    return b;
  };

  return {
    root, lienzo, capa, velo, opcion, medida,
    get primerAro() { return aros[0]?.nodo; },
    limpiar() { capa.replaceChildren(); aros = []; },
    /** The line of what there is to do, `texto` already in her language; null puts it away. When one thing is done it says so for a moment before the next one comes. */
    objetivo(o: Objetivo | null, texto = "") {
      const c = o && o.de !== undefined ? `${o.van}/${o.de}` : "";
      if (o && o.clave === clave) { if (cuenta.textContent !== c && c) cuenta.textContent = c; return; }
      const previa = clave; clave = o?.clave ?? null; window.clearTimeout(sale);
      const pone = () => { objetivo.classList.remove("objetivo--hecho"); objetivo.hidden = !o; if (!o) return; dice.replaceChildren(texto); if (c) { cuenta.textContent = c; dice.append(" ", cuenta); } objetivo.classList.remove("objetivo--nuevo"); void objetivo.offsetWidth; objetivo.classList.add("objetivo--nuevo"); };
      if (previa === null || objetivo.hidden || o?.urge) { pone(); return; }
      objetivo.classList.add("objetivo--hecho"); sale = window.setTimeout(pone, op.reducir ? 250 : 900);
    },
    /** Each frame: the star over the place, or at the edge of the picture on the side to turn to. */
    senalar(p: Senal | null) {
      const { ancho, alto } = medida; marca.hidden = !p || !ancho; if (!p || !ancho) return;
      marca.style.translate = `${p.x * ancho}px ${p.y * alto}px`; if (marca.dataset.lado !== String(p.lado)) marca.dataset.lado = String(p.lado);
    },
    /** Something to do later; pausing the game or closing the scene cancels nothing by accident. */
    luego(ms: number, f: () => void, leer = false) { const id = window.setTimeout(() => { esperas.delete(id); f(); }, espera(ms, op.reducir, leer)); esperas.add(id); },
    /** Someone speaks on a band that fades out at the bottom; the options are lines of text. */
    hablar(nombre: string, linea: string, opciones: HTMLButtonElement[], quien = "iris", nota?: string) {
      const banda = crear("div", "llegada__banda"), dice = crear("div", "llegada__dice"), quienDice = crear("p", "llegada__nombre", nombre), texto = crear("p", "llegada__texto", linea);
      quienDice.append(crear("i", "leap-estrella"));
      texto.setAttribute("aria-live", "polite");
      dice.append(quienDice, texto);
      if (nota) dice.append(crear("p", "llegada__nota", nota));
      const lista = crear("div", "leap-lista llegada__lista");
      lista.append(...opciones);
      lista.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        opciones[(opciones.indexOf(document.activeElement as HTMLButtonElement) + d + opciones.length) % opciones.length]?.focus();
      });
      banda.append(dice, lista);
      capa.append(banda);
      opciones[0]?.focus({ preventScroll: true });
      op.decir(linea, quien);
    },
    /** Rings of light over something in the world. Without `alTocar` it only shows the way. */
    aro(id: string, etiqueta: string, alTocar?: () => void) {
      const b = crear(alTocar ? "button" : "div", "llegada__aro") as HTMLElement;
      if (b instanceof HTMLButtonElement) { b.type = "button"; b.setAttribute("aria-label", etiqueta); b.addEventListener("click", () => { op.clic(); alTocar!(); }, { once: true }); } else b.classList.add("llegada__aro--guia");
      b.dataset.id = id;
      const rotulo = crear("span", "leap-pista llegada__rotulo", etiqueta);
      b.append(crear("span", "llegada__halo"), rotulo);
      capa.append(b);
      aros.push({ id, nodo: b, rotulo, medio: rotulo.offsetWidth / 2 });
      return b;
    },
    /** Each frame: the rings stay on their place; near an edge only the name slides inward. */
    colocar(donde: (id: string) => { x: number; y: number } | null) {
      const { ancho, alto } = medida; if (!ancho) return;
      for (const { id, nodo, rotulo, medio } of aros) {
        const p = donde(id);
        nodo.hidden = !p;
        if (!p) continue;
        const x = Math.max(.07, Math.min(.93, p.x)) * ancho;
        nodo.style.translate = `${x}px ${Math.max(.1, Math.min(.9, p.y)) * alto}px`;
        rotulo.style.marginLeft = `${Math.max(medio + 10, Math.min(ancho - medio - 10, x)) - x}px`;
      }
    },
    cerrar() { medir.disconnect(); window.clearTimeout(sale); for (const id of esperas) window.clearTimeout(id); esperas.clear(); },
  };
}
