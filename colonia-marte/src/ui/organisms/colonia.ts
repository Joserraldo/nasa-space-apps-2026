import type { Recorrido } from "../../game/guardado-recorrido";
import type { HechoSala } from "../../game/hechos-sala";
import type { DatoColonia } from "../../game/sonido-colonia";
import { crearAfuera, type SucesoAfuera } from "../../scenes/colonia/afuera/escena";
import { crearEntrada, type SucesoEntrada } from "../../scenes/colonia/entrada/escena";
import { MAMPARO } from "../../scenes/colonia/entrada/medidas";
import { crearRefugio, type SucesoRefugio } from "../../scenes/colonia/refugio/escena";
import { META } from "../../scenes/colonia/afuera/medidas";
import { CELDAS } from "../../scenes/colonia/refugio/medidas";
import type { SitioId } from "../../scenes/jezero/recorrido";
import { BASTA, cerrada, pasoCampo, pasoEsclusa, pasoLlega, pasoRefugio, pasoSale, pasoSello, selloFirme, tarda, teclaEntrada, type Paso, type Tramo } from "./colonia-ruta";
import { crearMando } from "./mando";
import { crear, crearMundo } from "./mundo-ui";
import "./explorar.css";
import "./exterior.css";
import "./colonia.css";

export type LugarColonia = "entrada" | "afuera" | "refugio";
/** What Iris explains as she comes in for the first time. */
const HABLADOS: ReadonlySet<string> = new Set(["cerrar", "limpiar", "aire", "adentro", "casco"]);
type Quien = "iris" | "vera" | "nia" | "tess" | "control";
/** What this file asks of a place, whichever it is. */
interface Vista {
  caminar(x: number, y: number): void; saltar(): void; pintar(dt: number): void; dispose(): void;
  usar(si: boolean): void; tocar(x: number, y: number): void;
  /** What the key says now; `hace` while her hands are at it. */
  mano(): { clave: string; hace: boolean; ayuda?: string; /** Her hands cannot leave it halfway: there is nothing to press. */ firme?: boolean } | null;
  /** What comes next. Looked at on every frame: it also tells when something is done. */
  sigue(): Paso<unknown> | null;
  donde(en: unknown): { x: number; y: number };
  /** What to remember of it. `ella` is null while her hands are busy: the last place where she stood free is kept. */
  guarda(): Omit<Recorrido, "tramo" | "ella"> & { ella: Recorrido["ella"] | null };
  presion?(): number;
}

/**
 * The rest of chapter 2, walked: in through the airlock, out to the panels and the antenna, back along the rope when the storm is announced, the shelter, the report and
 * the seal of the hatch. One place is open at a time, and they change at a door, in the dark. What she does with her hands is what the story is told.
 */
export function colonia(op: {
  t: (clave: string, vars?: Record<string, string | number>) => string;
  decir: (texto: string, quien?: string) => void;
  clic: () => void;
  nombre: (quien: string) => string;
  ocurre?: (lugar: LugarColonia, s: SucesoEntrada | SucesoAfuera | SucesoRefugio, dato?: DatoColonia) => void;
  /** For the sound: the place she is in (null between two), and every frame with the pressure of the airlock. */
  entra?: (lugar: LugarColonia | null) => void;
  cuadro?: (dt: number, presion?: number) => void;
  clima?: (c: "calma" | "aviso") => void;
  /** Tells the story what she has done. `sigue` is false when the chapter is over; `falta` when it could not be paid for yet. */
  avisar: (h: HechoSala) => { sigue: boolean; falta: boolean };
  /** The chapter is over, or (false) she goes on with the cards. */
  terminar: (hecho: boolean) => void;
  pausar: () => void;
  reducir: boolean;
  desde: Tramo;
  /** Where the colony was planted. */
  sitio: SitioId;
  /** From another day: where she was, in the stretch `desde`. */
  retoma?: Recorrido | null;
  /** What to keep for the next time, every little while. */
  recordar?: (r: Recorrido) => void;
}) {
  const t = (clave: string, vars?: Record<string, string | number>) => op.t(`colonia.${clave}`, vars);
  let cerrado = false, quieto = false, cambia = true, vista: Vista | null = null, tramo = op.desde, retoma = op.retoma ?? null, cuadro = 0, previo = 0, turno = 0;
  const m = crearMundo({ etiqueta: t("titulo"), saltar: op.t("intro.saltar"), pausa: op.t("pausa.titulo"), clic: op.clic, decir: op.decir, reducir: op.reducir, alPausar: op.pausar, alSaltar: () => fin(false) });
  const fin = (hecho: boolean) => { if (!cerrado) op.terminar(hecho); };
  m.root.classList.add("exterior", "colonia"); m.velo.classList.add("llegada__velo--cerrado");
  /** What is to happen later waits too while the game is paused: the story does not go on without her. */
  const esperas = new Set<{ falta: number; desde: number; id: number; f: () => void }>();
  type Espera = typeof esperas extends Set<infer E> ? E : never;
  const correr = (e: Espera) => { e.desde = performance.now(); e.id = window.setTimeout(() => { esperas.delete(e); e.f(); }, e.falta); };
  const luego = (ms: number, f: () => void, leer = false) => { if (cerrado) return; const e: Espera = { falta: tarda(ms, op.reducir, leer), desde: 0, id: 0, f }; esperas.add(e); if (!quieto) correr(e); };
  const detener = (si: boolean) => { for (const e of esperas) if (si) { clearTimeout(e.id); e.falta = Math.max(0, e.falta - (performance.now() - e.desde)); } else correr(e); };

  // --- the key at hand, the line of what comes next and the ring over it ------------------------------------------------
  const alcance = crear("button", "alcance leap exterior__alcance"), tecla = crear("span", "alcance__tecla"), que = crear("span", "leap-pista alcance__que"), ayuda = crear("p", "leap-pista exterior__sigue"), ahora = crear("p", "leap-pista colonia__paso");
  alcance.type = "button"; alcance.dataset.ui = "use"; tecla.append(crear("kbd", "", "E")); alcance.append(tecla, que); alcance.hidden = ayuda.hidden = ahora.hidden = true; ahora.setAttribute("aria-live", "polite");
  let baja = false, cabe = "", viendo: { paso: string | null; en: unknown; tecla: string | null; hace: boolean } = { paso: null, en: null, tecla: null, hace: false };
  const usar = (si: boolean) => { if (si === baja || !vista) return; baja = si; if (si && (quieto || cambia || alcance.hidden)) return; if (si) op.clic(); vista.usar(si); };
  alcance.addEventListener("pointerdown", (e) => { e.stopPropagation(); alcance.setPointerCapture(e.pointerId); usar(true); });
  for (const s of ["pointerup", "pointercancel", "lostpointercapture"] as const) alcance.addEventListener(s, () => usar(false));
  // From a keyboard on the button itself, or with a screen reader, there is a click and no pointer.
  alcance.addEventListener("click", (e) => { if (e.detail === 0) { usar(true); usar(false); } });
  m.aro("sigue", ""); m.capa.append(alcance, ayuda, ahora);

  const callar = () => m.capa.querySelector(".llegada__banda")?.remove();
  /** Someone talks on the radio and goes quiet by themselves: she never stops to be answered. */
  function dice(quien: Quien, texto: string, dura = 8000, nota?: string) { callar(); const yo = ++turno; m.hablar(op.nombre(quien), texto, [], quien, nota); luego(dura, () => { if (yo === turno) callar(); }, true); }
  /** Each thing is said once, the first time it comes up. */
  const dichas = new Set<string>();
  const unaVez = (clave: string, quien: Quien = "iris", dura?: number) => { if (dichas.has(clave)) return; dichas.add(clave); dice(quien, t(`dice.${clave}`), dura); };
  const texto = (n: HTMLElement, x: string) => { if (n.textContent !== x) n.textContent = x; };

  /** True while the story goes on. If it has ended before its time, what follows is told by the cards. */
  function cuenta(h: HechoSala): boolean { const r = op.avisar(h); pide = true; if (!r.sigue) luego(4200, () => oscuro(() => fin(true)), true); return r.sigue; }
  function oscuro(f: () => void) { cambia = true; m.velo.classList.add("llegada__velo--cerrado"); luego(640, f); }

  /** Kept every second and a half, and at once when something has been told. */
  const CADA = 1500; let ella: Recorrido["ella"] | null = null, guardado = 0, pide = false;
  function recuerda(): void { if (!vista || cambia || !op.recordar) return; const g = vista.guarda(); ella = g.ella ?? ella; guardado = performance.now(); pide = false; if (ella) op.recordar({ ...g, tramo, ella, ...(paneles && { paneles }) }); }
  const libre = (e: { x: number; z: number; rumbo: number; uso: unknown }) => (e.uso === null ? { x: e.x, z: e.z, rumbo: e.rumbo } : null);

  // --- the places ---------------------------------------------------------------------------------------------------------
  /** The panels as she left them, for the next time she goes out. */
  let lugar: unknown = null, paneles: ReturnType<Awaited<ReturnType<typeof crearAfuera>>["quedan"]> | null = retoma?.paneles ?? null;

  async function abrirEntrada(): Promise<Vista> {
    const mio = tramo, r = retoma?.entrada, en = retoma?.ella; let sale = r?.sale ?? false, dentro = r?.dentro ?? false, firme = 0;
    const s = await crearEntrada(m.lienzo, op.reducir, (x, cual) => {
      op.ocurre?.("entrada", x, cual);
      if (x === "entra") { dentro = true; if (mio === "esclusa") unaVez("esclusa.tunel"); }
      else if (x === "sale" && sale) void ir("campo"); else if (x === "tunel") void ir("refugio");
    });
    lugar = s; s.abrirTunel(mio === "esclusa"); s.salir(sale); if (r && en) s.retomar(r, en.x, en.z, en.rumbo);
    const ve = () => ({ ...s.estado(), limpio: s.estado().limpio });
    /** While the seal is being looked at, the inner hatch stays shut: it is not offered. Once it has held, nothing is: the air must not go out now. */
    const sinTecla = (c: ReturnType<typeof s.aMano>, e: ReturnType<typeof s.estado>) => mio === "sello" && !e.uso && (firme < 0 || c === "adentro" && cerrada(e.adentro));
    if (mio === "sello") luego(1200, () => dice("tess", op.t("c2.tarea"), 7000));
    return {
      caminar: s.caminar, saltar: s.saltar, pintar: s.pintar, dispose: s.dispose, usar: (si) => { if (si) s.usar(); }, tocar: () => { if (!alcance.hidden) s.usar(); },
      mano: () => { const c = s.aMano(), e = s.estado(); if (sinTecla(c, e)) return null; return c && { clave: e.uso ? "soltar" : teclaEntrada(c, e), hace: !!e.uso, firme: !!e.uso && !e.suelta }; },
      sigue() {
        const e = ve();
        if (mio === "esclusa") { const p = pasoEsclusa(e, dentro); if (p.clave === "cerrar") unaVez("esclusa.cerrar"); return p; }
        if (mio === "sello") {
          const p = pasoSello(e); if (p.clave !== "sello") { if (firme > 0) firme = 0; return p; }
          if (firme >= 0 && !e.uso && selloFirme(e) && ++firme > 90) { firme = -1; responde(); }
          return p;
        }
        if (!sale) { const p = pasoLlega(e, dentro); if (p) { if (HABLADOS.has(p.clave)) unaVez(`llega.${p.clave}`); return p; } sale = true; s.salir(true); unaVez("llega.luz", "iris", 9000); }
        const p = pasoSale(e, e.z > MAMPARO.z); if (p.clave === "vaciar") unaVez("llega.vaciar"); return p;
      },
      donde: (en) => s.enPantalla(en as Parameters<typeof s.enPantalla>[0]),
      presion: () => s.estado().presion,
      guarda: () => { const e = s.estado(); return { ella: libre(e), entrada: { presion: e.presion, afuera: e.afuera.abre > .5, adentro: e.adentro.abre > .5, conCasco: e.conCasco, limpio: e.limpio, dentro, sale } }; },
    };
  }
  /** The seal holds, and meanwhile the answer has come. */
  function responde() {
    unaVez("sello.firme", "tess", 6500); if (!cuenta({ tipo: "sello-revisado", donde: "puerta" })) return;
    luego(7000, () => { dice("control", op.t("c2.respuesta"), 9000); op.clima?.("calma"); luego(7500, () => { op.avisar({ tipo: "respuesta-leida" }); oscuro(() => fin(true)); }, true); }, true);
  }

  async function abrirCampo(): Promise<Vista> {
    const informe = tramo === "informe", r = retoma?.campo; let luz = r?.luz ?? (informe || op.desde === "campo" && !paneles), vuelve = r?.vuelve ?? false;
    const s = await crearAfuera(m.lienzo, op.reducir, (x, d) => {
      op.ocurre?.("afuera", x, d);
      if (x === "enlace") enlaza(); else if (x === "entra" && vuelve) { paneles = s.quedan(); void ir(informe ? "sello" : "esclusa"); }
    }, r ? { paneles: r.paneles, antena: { az: r.antena.az - META.az, el: r.antena.el - META.el }, enlazada: r.enlazada, ella: retoma!.ella } : { paneles: paneles ?? (luz ? "listos" : undefined), antena: informe ? { az: -1.3, el: .12 } : undefined }, op.sitio);
    lugar = s;
    if (vuelve && !informe) { op.clima?.("aviso"); luego(1200, () => unaVez("campo.cuerda", "iris", 9000)); }
    function enlaza() {
      if (vuelve) return;
      if (informe) { let r = op.avisar({ tipo: "informe-enviado" }); for (let i = 0; r.falta && r.sigue && i < 12; i++) r = op.avisar({ tipo: "informe-enviado" }); if (!r.sigue) { luego(4200, () => oscuro(() => fin(true)), true); return; } vuelve = pide = true; dice("vera", op.t("c2.viaje"), 9000, op.t("fuente.nasa.retrasoSenal")); return; }
      // Aimed before the panels, the link is kept and the warning waits.
      if (luz) tormenta();
    }
    function tormenta() { if (vuelve || !cuenta({ tipo: "antena-apuntada" })) return; vuelve = true; op.clima?.("aviso"); dice("vera", op.t("c2.aviso"), 7000, op.t("juego.fuente.rad")); luego(7200, () => unaVez("campo.cuerda", "iris", 9000), true); }
    /** Turning the wheel of the house door: only a step back lets go of it, for who comes walking is still leaning on the stick. */
    const abriendo = () => { const c = s.banco.jezero.casa(); return c.uso === 2 && !c.abierta; };
    return {
      caminar: (x, y) => (abriendo() && y > -.3 ? s.caminar(0, 0) : s.caminar(x, y)), saltar: s.saltar, pintar: s.pintar, dispose: s.dispose, usar: (si) => s.usar(si), tocar: () => { if (!alcance.hidden) s.usar(); },
      mano: () => {
        const c = s.aMano(), e = s.estado(); if (e.uso) return { clave: "soltar", hace: true, ...(["girar", "antena", "cuerda"].includes(e.uso.que) ? { ayuda: e.uso.que } : {}) };
        // Once it has found the relay there is nothing more to do with it.
        if (c && c !== 1 && c !== 2 && c.que === "antena" && e.antena.enlazada) return null;
        return c === 2 ? (vuelve ? { clave: "casa", hace: abriendo() } : null) : c && c !== 1 ? { clave: c.que, hace: false } : null;
      },
      sigue() {
        const e = s.estado(), p = pasoCampo({ paneles: e.paneles, parte: e.parte, enlazada: e.antena.enlazada }, luz);
        if (!luz) { unaVez("campo.paneles", "iris", 9000); if (e.parte >= BASTA && e.paneles.every((x) => x.abre >= 1)) { luz = true; if (!cuenta({ tipo: "panel-abierto" })) return null; if (e.antena.enlazada) tormenta(); } }
        else if (!vuelve) unaVez(informe ? "informe.antena" : "campo.antena", "iris", 9000);
        return vuelve ? { clave: "casa", en: "puerta" } : p;
      },
      donde: (en) => s.enPantalla(en as Parameters<typeof s.enPantalla>[0]),
      guarda: () => { const e = s.estado(), c = s.banco.jezero.casa(); return { ella: c.uso || c.abierta ? null : libre(e), campo: { luz, vuelve, enlazada: e.antena.enlazada, paneles: s.quedan(), antena: { az: e.antena.az, el: e.antena.el } } }; },
    };
  }

  async function abrirRefugio(): Promise<Vista> {
    const r = retoma?.refugio, en = retoma?.ella; let bajo = r?.bajo ?? false, pasada = r?.pasada ?? false, espera = false;
    const s = await crearRefugio(m.lienzo, op.reducir, (x) => {
      op.ocurre?.("refugio", x);
      if (x === "llena" && !bajo) { bajo = true; unaVez("refugio.baja", "nia"); cuenta({ tipo: "iris-revisada" }); }
      else if (x === "destraba" && pasada) void ir("informe");
    });
    lugar = s; if (r && en) s.retomar(r.columnas, r.puerta, en.x, en.z, en.rumbo);
    if (pasada) luego(900, () => unaVez("refugio.paso", "vera", 9000)); else if (!bajo) { unaVez("refugio.iris", "iris", 4600); luego(4800, () => unaVez("refugio.medidor", "vera", 9000), true); }
    /** Shut in: the hours of the storm go by in the dark. */
    function aSalvo() {
      espera = true; const sigue = cuenta({ tipo: "refugio-cerrado" }); dice("nia", t("dice.refugio.salvo"), 4000); if (!sigue) return;
      luego(4200, () => oscuro(() => { const r = crear("p", "exterior__rato", t("cambio.tormenta")); m.velo.append(r); luego(2600, () => { r.remove(); pasada = true; espera = false; cambia = false; previo = performance.now(); op.clima?.("calma"); m.velo.classList.remove("llegada__velo--cerrado"); luego(900, () => unaVez("refugio.paso", "vera", 9000)); }, true); }), true);
    }
    return {
      caminar: s.caminar, saltar: s.saltar, pintar: s.pintar, dispose: s.dispose, usar: (si) => { if (si) s.usar(); }, tocar: (x, y) => { if (!espera) s.tocar(x, y); },
      mano: () => { const c = s.aMano(), e = s.estado(); if (c === null || espera) return null; return e.uso !== null ? { clave: "soltar", hace: true } : { clave: typeof c === "number" ? "bolsa" : c === "puerta" ? (e.cerraria ? "puerta" : "abrirPuerta") : c, hace: false }; },
      sigue() {
        const e = s.estado();
        // More than half open and let go of: it is open. Turning it again would shut her in.
        if (pasada) { if (e.uso === null && e.puerta < .5) void ir("informe"); return { clave: "abrirPuerta", en: "puerta" }; } if (espera) return null;
        const p = pasoRefugio(e, CELDAS); if (p?.clave === "puerta") unaVez("refugio.puerta", "vera"); if (!p && e.uso === null) aSalvo(); return p;
      },
      donde: (en) => s.enPantalla(en as Parameters<typeof s.enPantalla>[0]),
      guarda: () => { const e = s.estado(); return { ella: libre(e), refugio: { puerta: e.puerta >= (pasada ? .5 : 1), bajo, pasada, columnas: e.columnas } }; },
    };
  }

  // --- from one to the next -----------------------------------------------------------------------------------------------
  const abrirLugar = (): Promise<Vista> => (tramo === "refugio" ? abrirRefugio() : tramo === "campo" || tramo === "informe" ? abrirCampo() : abrirEntrada());
  /** The first picture of a place is the slow one: the dark stays until it has been drawn. */
  async function mostrar() {
    op.entra?.(tramo === "refugio" ? "refugio" : tramo === "campo" || tramo === "informe" ? "afuera" : "entrada");
    const nueva = await abrirLugar(); retoma = null; if (cerrado) { nueva.dispose(); return; }
    vista = nueva; for (let i = 0; i < 3; i++) { nueva.pintar(1 / 60); await new Promise((ok) => requestAnimationFrame(ok)); if (cerrado) return; }
    baja = false; cambia = false; previo = performance.now(); m.velo.classList.remove("llegada__velo--cerrado"); m.root.dataset.lugar = tramo; if (!quieto) m.root.focus({ preventScroll: true });
  }
  async function ir(a: Tramo) {
    if (cambia || cerrado) return; cambia = true; mando.soltar(); m.velo.classList.add("llegada__velo--cerrado");
    const rato = crear("p", "exterior__rato", a === "informe" ? op.t("exterior.rato") : t(`cambio.${a}`));
    luego(640, () => { void (async () => {
      callar(); alcance.hidden = ayuda.hidden = ahora.hidden = true; m.velo.append(rato); vista?.dispose(); vista = null; op.entra?.(null); tramo = a; ella = null;
      try { await new Promise((ok) => requestAnimationFrame(ok)); await mostrar(); } catch (e) { console.warn("Place not available", e); fin(false); } finally { rato.remove(); }
    })(); });
  }

  const mando = crearMando(m.lienzo, { activo: () => !quieto && !cambia, tocar: (x, y) => { if (vista && !cambia && !quieto) vista.tocar(x, y); }, saltar: () => vista?.saltar(), usar });
  function girar(hora: number) {
    if (cerrado) return; cuadro = requestAnimationFrame(girar);
    const dt = Math.max(0, Math.min(.05, (hora - previo) / 1000)); previo = hora; if (quieto || cambia || !vista) return;
    const { x, y } = mando.leer(); vista.caminar(x, y); vista.pintar(dt); op.cuadro?.(dt, vista?.presion?.()); if (cambia || !vista) return;
    const p = vista.sigue(), c = vista.mano();
    alcance.hidden = !c || !!c.firme; ayuda.hidden = !c?.ayuda; if (alcance.hidden) cabe = ""; if (c) { const dicho = t(`tecla.${c.clave}`); if (que.textContent !== dicho) { que.textContent = dicho; alcance.setAttribute("aria-label", dicho); }
      // Upright on a phone the words are centred under the key, and the long ones move over so as not to go out on the left.
      if (!alcance.hidden && cabe !== dicho + innerWidth) { cabe = dicho + innerWidth; que.style.translate = `${Math.max(0, 8 + que.offsetWidth / 2 - alcance.offsetLeft)}px`; } if (c.ayuda) texto(ayuda, t(`ayuda.${c.ayuda}`)); }
    viendo = { paso: p?.clave ?? null, en: p?.en ?? null, tecla: c?.clave ?? null, hace: !!c?.hace };
    if (pide || hora - guardado > CADA) recuerda();
    ahora.hidden = !p; if (p) texto(ahora, t(`paso.${p.clave}`, p.n === undefined ? undefined : { n: p.n }));
    m.colocar(() => (p && p.en !== null && !c?.hace ? vista!.donde(p.en) : null));
  }
  return {
    root: m.root,
    async abrir() { await mostrar(); if (cerrado) return; m.root.classList.add("llegada--lista"); if (tramo === "esclusa" || tramo === "refugio" && !op.retoma?.refugio?.pasada) op.clima?.("aviso"); cuadro = requestAnimationFrame(girar); },
    parar(si: boolean) { if (si) recuerda(); if (si !== quieto) { quieto = si; detener(si); } mando.soltar(); usar(false); previo = performance.now(); if (!si) m.root.focus({ preventScroll: true }); },
    cerrar() { recuerda(); cerrado = true; for (const e of esperas) clearTimeout(e.id); esperas.clear(); cancelAnimationFrame(cuadro); mando.cerrar(); m.cerrar(); vista?.dispose(); vista = null; op.entra?.(null); },
    /** For the tests. */
    get lugar() { return lugar; },
    donde: () => ({ tramo, cambia, ...viendo }),
  };
}
