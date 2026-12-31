import "../foundation/letra.css";
import "./cuaderno.css";
import { abrio, EN_PUENTE, HALLAZGOS, puestas, type Hallazgo, type Viaje } from "../../scenes/nave/viaje";
import { crear } from "./mundo-ui";

/** Her notebook: the plan of the ship, drawn by hand, with where she is and what she has found. What is missing is a question, not an order. */
const W = 1000, H = 330, MEDIO = 172, px = (z: number) => 92 + (z + 1.1) * 51.5, py = (x: number) => MEDIO - x * 82;
/** Drawings in ink, on a 40 by 40 square centred on zero. */
const TINTA: Record<Hallazgo, string> = {
  ventana: '<path d="M-14-8 0-17 14-8V8L0 17-14 8z"/><circle r="8"/><path d="M-5 4C0-4 4 0 7-3"/>',
  rumbo: '<path d="M-11 14H11M0 14 6-8"/><circle cx="7" cy="-12" r="5"/><path d="M-15-4c2-8 7-11 12-12m0 0-6-2m6 2-3 5"/>',
  dibujos: '<path d="M-14-15H13V15H-13z"/><path d="M0-10 3-3h7L4 2l2 8-6-5-6 5 2-8-6-5h7z"/>',
  escotilla: '<circle r="16"/><circle r="6"/><path d="M0-6v-9M5 3l8 5M-5 3l-8 5"/>',
  camas: '<path d="M-9-15H9V16H-9zM-9-5H9M-5-11H5"/><path d="M12-14h5l-5 6h5"/>',
  huerta: '<path d="M-8 16H8L10 5H-10zM0 5V-6M0-4c-9 1-12-4-12-9 7 0 12 3 12 9zM0-1c8 0 11-5 11-10-7 0-11 4-11 10z"/>',
  canilla: '<path d="M-15-4H4c5 0 7 3 7 8M-6-4v-7m-5 0h10"/><circle cx="11" cy="12" r="4.5"/><circle cx="3" cy="15" r="2"/>',
  cinta: '<path d="M-16-13H14M-12-8H10"/><circle cx="2" cy="13" r="4"/><path d="M1 8-2 0l8-4M-2 0l-6-6M0 5l8-2M0 5l-7 3"/>',
  rejilla: '<path d="M-14-12H14V12H-14zM-7-12V12M0-12V12M7-12V12"/>',
  refugio: '<path d="M0-16C5-12 10-11 14-11 14 4 9 12 0 17-9 12-14 4-14-11c4 0 9-1 14-5z"/><path d="M0-7c4 5 6 7 6 10a6 6 0 0 1-12 0c0-3 2-5 6-10z"/>',
};
const SITIO: Record<Hallazgo, readonly [number, number]> = {
  ventana: [-.62, 0], rumbo: [.62, .30], dibujos: [1.7, -.85], escotilla: [7.22, 0], camas: [9.1, -.82], huerta: [9.1, .86], canilla: [10.9, .42], cinta: [10.9, -.36], rejilla: [12.0, .88], refugio: [13.45, 0],
};
const BROTE: Partial<Record<Viaje["brote"], readonly [number, number]>> = { ventana: [-.1, .62], huerta: [8.35, .62], cama: [10.2, -.98] };

export function crearCuaderno(op: { t: (k: string, v?: Record<string, string | number>) => string; clic: () => void; decir: (texto: string) => void; alCerrar: () => void; alSeguir: () => void }) {
  const dialog = crear("dialog", "leap cuaderno");
  dialog.setAttribute("aria-labelledby", "cuaderno-titulo");
  let elegido: Hallazgo | null = null, final = false, sigue = false;

  function plano(v: Viaje, yo: { x: number; z: number; rumbo: number }): HTMLElement {
    const caja = crear("div", "cuaderno__plano"), abierta = abrio(v), a = px(7.22), fin = px(15.4);
    // Hull with the wavering line of a pen; the room nobody has opened is only a guess.
    caja.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <path class="cuaderno__casco" d="M${a} 60C${a - 130} 56 ${px(1.2)} 63 ${px(.1)} 61L${px(-1.0)} 112 ${px(-1.35)} 171 ${px(-1.0)} 232 ${px(.1)} 283C${px(1.4)} 281 ${a - 140} 288 ${a} 284"/>
      <path class="cuaderno__casco ${abierta ? "" : "cuaderno__casco--incierto"}" d="M${a} 60C${a + 120} 57 ${fin - 90} 63 ${fin} 60 ${fin + 14} 130 ${fin + 12} 220 ${fin} 284 ${fin - 120} 281 ${a + 110} 287 ${a} 284"/>
      <path class="cuaderno__muro" d="M${a} 62V112M${a} 232V282${abierta ? `M${a} 112l34 -44` : `M${a} 112V232`}"/>
      ${abierta ? `<path class="cuaderno__marca" d="M${px(12.75)} 66V278M${px(14.1)} 66V278"/>` : `<text x="${(a + fin) / 2}" y="190" class="cuaderno__duda">?</text>`}</svg>`;
    const enLienzo = (n: HTMLElement, z: number, x: number) => { n.style.left = `${px(z) / W * 100}%`; n.style.top = `${py(x) / H * 100}%`; caja.append(n); };
    for (const h of HALLAZGOS) {
      if (!abierta && !EN_PUENTE.includes(h)) continue;
      const visto = v.hallazgos.includes(h), b = crear("button", `cuaderno__sitio${visto ? "" : " cuaderno__sitio--falta"}${elegido === h ? " cuaderno__sitio--elegido" : ""}`);
      b.type = "button";
      b.setAttribute("aria-label", visto ? op.t(`nave.hallazgo.${h}`) : op.t("cuaderno.falta"));
      if (visto) { b.setAttribute("aria-pressed", String(elegido === h)); b.innerHTML = `<svg viewBox="-20 -20 40 40" aria-hidden="true">${TINTA[h]}</svg>`; b.addEventListener("click", () => { op.clic(); elegido = h; pintar(v, yo); dialog.querySelector<HTMLElement>(".cuaderno__sitio--elegido")?.focus(); op.decir(op.t(`nave.hecho.${h}`)); }); }
      else { b.textContent = "?"; b.disabled = true; }
      enLienzo(b, SITIO[h][0], SITIO[h][1]);
    }
    const casa = BROTE[v.brote];
    if (casa) { const n = crear("span", "cuaderno__brote"); n.innerHTML = `<svg viewBox="-20 -20 40 40" aria-hidden="true">${TINTA.huerta}</svg>`; n.title = op.t("nave.brote.nombre"); enLienzo(n, casa[0], casa[1]); }
    const ella = crear("span", "cuaderno__yo"), flecha = crear("i", "");
    flecha.style.rotate = `${-yo.rumbo * 180 / Math.PI - 90}deg`;
    ella.append(flecha, Object.assign(new Image(), { src: "/ui/letra/nino.webp", alt: op.t("cuaderno.yo") }));
    enLienzo(ella, yo.z, Math.max(-.9, Math.min(.9, yo.x)));
    return caja;
  }
  function pintar(v: Viaje, yo: { x: number; z: number; rumbo: number }) {
    const hoja = crear("div", "cuaderno__hoja"), cabeza = crear("header", "cuaderno__cabeza"), titulo = crear("h1", "cuaderno__titulo", op.t(final ? "cuaderno.final" : "cuaderno.titulo")), pagina = crear("div", "cuaderno__pagina"), pie = crear("div", "leap-lista cuaderno__pie");
    titulo.id = "cuaderno-titulo";
    cabeza.append(titulo, crear("p", "cuaderno__cuenta", op.t("cuaderno.cuenta", { n: v.hallazgos.length, total: HALLAZGOS.length })));
    if (final) {
      const n = puestas(v), l = crear("ul", "cuaderno__resumen");
      for (const x of [op.t(`cuaderno.brote.${v.brote === "mochila" ? "mano" : v.brote}`), op.t(n === 0 ? "cuaderno.bolsas.0" : n === 1 ? "cuaderno.bolsas.1" : "cuaderno.bolsas", { n }), op.t(v.dosis < .28 ? "cuaderno.dosis.poca" : v.dosis < .55 ? "cuaderno.dosis.media" : "cuaderno.dosis.mucha")]) l.append(crear("li", "", x));
      pagina.append(l);
    } else {
      const h = elegido;
      pagina.append(crear("h2", "cuaderno__que", h ? op.t(`nave.hallazgo.${h}`) : op.t("cuaderno.invita")), crear("p", "cuaderno__hecho", h ? op.t(`nave.hecho.${h}`) : op.t(v.hallazgos.length ? "cuaderno.toca" : "cuaderno.vacio")));
    }
    const cerrar = crear("button", "leap-opcion", op.t(final ? "cuaderno.seguir" : "cuaderno.cerrar"));
    cerrar.type = "button";
    cerrar.dataset.ui = final ? "notebook-next" : "notebook-close";
    cerrar.addEventListener("click", () => { op.clic(); const f = sigue = final; dialog.close(); if (f) op.alSeguir(); });
    pie.append(cerrar);
    if (final) { const mas = crear("button", "leap-opcion", op.t("cuaderno.quedarse")); mas.type = "button"; mas.addEventListener("click", () => { op.clic(); dialog.close(); }); pie.append(mas); }
    hoja.append(cabeza, plano(v, yo), pagina, pie);
    dialog.replaceChildren(hoja);
  }
  // Any way of closing it that is not going on (the button, Escape, the back key of a phone) is staying a while.
  dialog.addEventListener("close", () => { if (!sigue) final = false; op.alCerrar(); });
  dialog.addEventListener("keydown", (e) => { if (e.code === "KeyM" && !final) { e.preventDefault(); e.stopPropagation(); dialog.close(); } });
  return {
    dialog,
    abrir(v: Viaje, yo: { x: number; z: number; rumbo: number }, cierre = false) {
      if (dialog.open) return;
      final = cierre; sigue = false;
      elegido = cierre ? null : v.hallazgos.at(-1) ?? null;
      pintar(v, yo);
      dialog.showModal();
      dialog.querySelector<HTMLElement>(".cuaderno__pie button")?.focus();
    },
    get esFinal() { return final; },
  };
}
