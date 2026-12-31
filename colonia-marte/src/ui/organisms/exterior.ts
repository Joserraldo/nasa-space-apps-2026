import { crearJezero, type SucesoJezero } from "../../scenes/jezero/escena";
import { SITIO_IDS, SITIOS, type SitioId } from "../../scenes/jezero/recorrido";
import { comoJugar } from "./como-jugar";
import { crearMando } from "./mando";
import { crear, crearMundo } from "./mundo-ui";
import { objetivoExterior } from "../../game/objetivos";
import "./explorar.css";
import "./exterior.css";
import "./pausa.css";

/** Seconds the key must be held to drive the stake: it is the choice of the chapter, not a slip of a finger. */
const SOSTENER = .9;

/**
 * Second chapter, outside: the colony needs level ground. She walks or runs where she wants, lays a plate with a steel ball on the ground, sees how the ball
 * rolls, and drives a stake where the house will stand. Nobody hands her the answer: the ball does.
 */
export function exterior(op: {
  t: (clave: string, vars?: Record<string, string | number>) => string;
  decir: (texto: string, quien?: string) => void;
  clic: () => void;
  ocurre?: (s: SucesoJezero) => void;
  /** Seconds with the comma or the point of her language. */
  numero: (n: number) => string;
  /** The place she chose, or null if she skips. */
  terminar: (sitio: SitioId | null) => void;
  pausar: () => void;
  reducir: boolean;
  /** Goes on from the place already chosen: the house is on its way. */
  desde?: SitioId;
}) {
  const t = (clave: string, vars?: Record<string, string | number>) => op.t(`exterior.${clave}`, vars);
  let cerrado = false, quieto = false, escena: Awaited<ReturnType<typeof crearJezero>> | null = null, cuadro = 0, previo = 0;
  const fin = (sitio: SitioId | null) => { if (!cerrado) op.terminar(sitio); };
  const m = crearMundo({ etiqueta: t("titulo"), saltar: op.t("intro.saltar"), pausa: op.t("pausa.titulo"), clic: op.clic, decir: op.decir, reducir: op.reducir, alPausar: op.pausar, alSaltar: () => fin(elegido) });
  m.root.classList.add("exterior");
  const luego = (ms: number, f: () => void, leer = false) => m.luego(ms, () => { if (!cerrado) f(); }, leer);
  /** What the ball said in each place, in seconds. */
  const visto = new Map<SitioId, number>();
  let elegido: SitioId | null = null, avisada = false, dicha = false, turno = 0;
  /** Looking for the place, filling the house, and at its door. */
  let etapa: "suelo" | "viene" | "casa" | "puerta" = "suelo", conto = false, yendo = false;

  // --- the key at hand ---------------------------------------------------------------------------------------------
  const alcance = crear("button", "alcance leap exterior__alcance"), tecla = crear("span", "alcance__tecla"), que = crear("span", "leap-pista alcance__que"), sigue = crear("p", "leap-pista exterior__sigue");
  alcance.type = "button"; alcance.hidden = true; alcance.dataset.ui = "use"; tecla.append(crear("kbd", "", "E")); alcance.append(tecla, que); sigue.hidden = true;
  let baja = false, desde = 0, sostiene = 0, gastada = false;
  const usar = (si: boolean) => {
    if (si === baja || !escena) return;
    baja = si;
    if (etapa !== "suelo") { if (etapa !== "viene" && !quieto) escena.usarCasa(si); return; }
    if (si) { desde = performance.now(); sostiene = 0; gastada = false; return; }
    if (!gastada && !quieto && !elegido) { op.clic(); escena.probar(); if (escena.prueba().estado === "baja") { dicha = false; callar(); } }
  };
  alcance.addEventListener("pointerdown", (e) => { e.stopPropagation(); alcance.setPointerCapture(e.pointerId); usar(true); });
  for (const s of ["pointerup", "pointercancel", "lostpointercapture"] as const) alcance.addEventListener(s, () => usar(false));

  const callar = () => m.capa.querySelector(".llegada__banda")?.remove();
  /** The radio talks and goes quiet by itself: she never stops to be answered. */
  function hablar(clave: string, vars?: Record<string, string | number>, dura = 7500) {
    callar(); const yo = ++turno; m.hablar("Iris", t(clave, vars), []); luego(dura, () => { if (yo === turno) callar(); }, true);
  }
  const nombre = (id: SitioId) => op.t(`historia.sitio.${id}`), segundos = (n: number) => op.numero(Math.round(n * 10) / 10);

  function clavar() {
    const donde = escena!.donde();
    if (!donde || !visto.has(donde)) return;
    if (visto.size < 2 && !avisada) { avisada = true; hablar("compara"); return; }
    elegido = donde; escena!.clavar(); op.clic();
  }

  /** What the key says and does, now. The ring round it is what fills: the time held, or the needle of the gauge. */
  function decirTecla(ver: boolean, clave: string, avance: number, debajo: string | null, alta = false) {
    alcance.hidden = !ver; sigue.hidden = !ver || !debajo; if (!ver) return;
    if (que.dataset.c !== clave) { que.dataset.c = clave; que.textContent = t(clave); alcance.setAttribute("aria-label", que.textContent); }
    if (debajo && sigue.dataset.c !== debajo) { sigue.dataset.c = debajo; sigue.textContent = t(debajo); }
    tecla.style.setProperty("--avance", String(avance)); alcance.classList.toggle("exterior__alcance--alta", alta);
  }
  function mirarCasa() {
    const c = escena!.casa(), mano = escena!.aMano(), alta = c.sopla;
    if (etapa === "casa") {
      decirTecla(mano === 1, "valvula.abrir", c.aguja, c.uso ? (alta ? "valvula.suelta" : c.tendida ? "valvula.verde" : "valvula.manten") : null, alta);
      if (!conto && c.estirada > .55) { conto = true; hablar("casa.dato", undefined, 9000); }
    } else if (etapa === "puerta") decirTecla(mano === 2 && !yendo, "puerta.abrir", 0, null);
  }
  /** Iris works while the picture is dark: levelling the ground takes her hours, and nobody should have to watch them. */
  async function traer(id: SitioId) {
    etapa = "viene"; callar(); m.velo.classList.add("llegada__velo--cerrado"); const rato = crear("p", "exterior__rato", t("rato")); m.velo.append(rato);
    const espera = (ms: number) => new Promise<void>((ok) => luego(ms, ok)); try { await espera(640); await escena?.traerCasa(id); /* The first picture of the house is the slow one: the words stay until it has been drawn. */ for (let i = 0; i < 3; i++) await new Promise((ok) => requestAnimationFrame(ok)); await espera(1100); } catch (e) { console.warn("House not available", e); fin(id); return; }
    if (cerrado) return;
    m.limpiar(); m.aro("valvula", t("valvula")); m.capa.append(alcance, sigue); alcance.hidden = sigue.hidden = true; etapa = "casa"; m.root.dataset.etapa = "casa"; rato.remove(); m.velo.classList.remove("llegada__velo--cerrado");
    luego(1100, () => hablar("casa.llega", undefined, 10000));
  }

  function mirarPrueba() {
    const p = escena!.prueba(), donde = escena!.donde(), lista = p.estado === "rueda" && p.quieta;
    if (lista && !dicha && p.tarda !== null) {
      dicha = true; const s = segundos(p.tarda);
      if (donde) { visto.set(donde, p.tarda); rotular(donde); hablar(`bola.${donde}`, { s }, 9000); } else hablar("bola.otro", { s });
    }
    // Held long enough over a place already tried, the key drives the stake.
    const puede = lista && !!donde && !elegido;
    if (baja && puede && !gastada) { sostiene = (performance.now() - desde) / 1000; if (sostiene >= SOSTENER) { gastada = true; clavar(); } } else if (!baja) sostiene = 0;
    const abajo = p.estado !== "mano", ver = !quieto && !elegido && (p.estado === "mano" || lista);
    decirTecla(ver, abajo ? "levantar" : "probar", puede ? Math.min(1, sostiene / SOSTENER) : 0, puede ? "sostener" : null);
  }
  function rotular(id: SitioId) { const a = m.capa.querySelector<HTMLElement>(`.llegada__aro[data-id="${id}"]`), r = a?.querySelector(".llegada__rotulo"); if (a && r) { a.classList.add("llegada__aro--visto"); r.textContent = `${nombre(id)} · ${t("segundos", { s: segundos(visto.get(id)!) })}`; } }

  function empezar() {
    for (const id of SITIO_IDS) m.aro(id, nombre(id));
    m.capa.append(alcance, sigue);
    const guia = crear("div", "llegada__guia exterior__guia"); guia.append(comoJugar(["mover", "saltar"], op.t)); m.capa.append(guia); luego(9000, () => guia.remove(), true);
    luego(1500, () => hablar("inicio", undefined, 9500));
    m.root.focus({ preventScroll: true });
  }
  const mando = crearMando(m.lienzo, { activo: () => !quieto && etapa !== "viene" && (etapa !== "suelo" || !elegido), tocar: (x, y) => { if (escena?.enElla(x, y)) escena.saltar(); }, saltar: () => escena?.saltar(), usar });

  function girar(ahora: number) {
    if (cerrado || !escena) return;
    cuadro = requestAnimationFrame(girar);
    const dt = Math.max(0, Math.min(.05, (ahora - previo) / 1000)); previo = ahora;
    if (quieto) return;
    const { x, y } = mando.leer(); escena.caminar(x, y); escena.pintar(dt); if (etapa === "suelo") mirarPrueba(); else if (etapa !== "viene") mirarCasa();
    const o = objetivoExterior(etapa, visto.size, !!elegido); m.objetivo(o, o ? op.t(`objetivo.${o.clave}`) : ""); m.senalar(o?.en && !escena.aMano() && !yendo && escena.prueba().estado === "mano" ? escena.haciaDonde(o.en, SITIO_IDS.filter((id) => !visto.has(id))) : null);
    const libre = escena.prueba().estado === "mano"; m.colocar((id) => { if (id === "valvula" || id === "puerta") { const c = escena!.enPantalla(id); return c && !escena!.aMano() && !yendo && c.x > -.05 && c.x < 1.05 ? c : null; } const s = id as SitioId, c = escena!.enPantalla(s), q = escena!.medidas(); return c && c.x > -.05 && c.x < 1.05 && Math.hypot(q.x - SITIOS[s].en[0], q.z - SITIOS[s].en[1]) > 6 && !elegido && libre ? c : null; });
  }
  const ocurre = (s: SucesoJezero) => {
    op.ocurre?.(s);
    if (s === "clava" && escena?.clavada() && elegido) { const id = elegido; hablar(`casa.${id}`, { s: segundos(visto.get(id)!) }, 60000); luego(5600, () => void traer(id), true); }
    else if (s === "sopla") hablar("casa.sopla", undefined, 7000);
    else if (s === "tendida") hablar("casa.tendida", undefined, 8000);
    else if (s === "gira") yendo = true;
    else if (s === "vacia") hablar("casa.vacia", undefined, 8000);
    else if (s === "llena") { etapa = "puerta"; m.root.dataset.etapa = "puerta"; m.capa.querySelectorAll(".llegada__aro").forEach((n) => n.remove()); m.aro("puerta", t("puerta")); hablar("casa.llena", undefined, 10000); }
    else if (s === "entra" && elegido) { const id = elegido; etapa = "viene"; m.velo.classList.add("llegada__velo--cerrado"); luego(900, () => fin(id)); }
  };
  return {
    root: m.root,
    async abrir() {
      const nueva = await crearJezero(m.lienzo, op.reducir, ocurre);
      if (cerrado) { nueva.dispose(); return; }
      escena = nueva; previo = performance.now(); cuadro = requestAnimationFrame(girar); m.root.classList.add("llegada--lista"); if (op.desde) { elegido = op.desde; void traer(op.desde); } else empezar();
      if (import.meta.env.DEV) Object.assign(m.root, { escena: nueva });
    },
    parar(si: boolean) { quieto = si; mando.soltar(); usar(false); previo = performance.now(); if (!si) m.root.focus({ preventScroll: true }); },
    cerrar() { cerrado = true; cancelAnimationFrame(cuadro); mando.cerrar(); m.cerrar(); escena?.dispose(); escena = null; },
  };
}
