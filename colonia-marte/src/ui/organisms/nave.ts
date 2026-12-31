import { cargarNave, crearNave, type EscenaNave, type SucesoNave } from "../../scenes/nave/escena";
import { avanzarNave, vuelaEn, type AccionNave, type PasoNave } from "../../scenes/nave/recorrido";
import { abrio, adelantar, descubrir, EN_PUENTE, HALLAZGOS, MARCOS, nuevoViaje, puestas, transcurrir, type Hallazgo, type Viaje } from "../../scenes/nave/viaje";
import { comoJugar } from "./como-jugar";
import { crearCuaderno } from "./cuaderno";
import { crearMando } from "./mando";
import { crear, crearMundo } from "./mundo-ui";
import { objetivoNave } from "../../game/objetivos";
import "./explorar.css";
import "./pausa.css";

const LIBRETA = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 4h17v24H8zM4 9h7M4 16h7M4 23h7M15 11h6M15 16h6"/></svg>';
const BOTA = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M11 4v13c0 2-5 3-5 6v3h18c0-4-3-6-7-7V4zM11 8h6M5 30h4M13 30h4M21 30h4"/></svg>';
/** Seconds without finding anything before the radio wonders aloud about something. */
const CURIOSIDAD = 24;

/**
 * First chapter: she wakes up floating, catches her sprout, and from then on the ship is open. Nothing stops her to be answered:
 * the crew speaks on the radio while she flies, and what she does is what counts.
 */
export function nave(op: {
  t: (clave: string, vars?: Record<string, string | number>) => string;
  decir: (texto: string, quien?: string) => void;
  clic: () => void;
  ocurre?: (s: SucesoNave) => void;
  /** The mood changes with the Sun: the music, and one soft warning. */
  clima: (c: "aviso" | "paso") => void;
  /** Speaks for the crew: name shown for each speaker. */
  nombre: (quien: string) => string;
  /** The trip as it was left, or null to begin. */
  viaje: Viaje | null;
  guardar: (v: Viaje) => void;
  terminar: (v: Viaje) => void;
  pausar: () => void;
  reducir: boolean;
}) {
  const t = (k: string, v?: Record<string, string | number>) => op.t(`nave.${k}`, v), viaje = op.viaje ?? nuevoViaje(), sigue = viaje.hallazgos.length > 0;
  const m = crearMundo({ etiqueta: t("titulo"), saltar: op.t("intro.saltar"), pausa: op.t("pausa.titulo"), clic: op.clic, decir: op.decir, reducir: op.reducir, alPausar: op.pausar, alSaltar: () => { if (paso !== "libre" && paso !== "cierre") { paso = "libre"; pintarPaso(); } } });
  let paso: PasoNave = sigue ? "libre" : "despertar", escena: EscenaNave | null = null, cuadro = 0, previo = 0, cerrado = false, quieto = false, sola = false;
  const luego = (ms: number, f: () => void, leer = false) => m.luego(ms, () => { if (!cerrado) f(); }, leer);
  const hacer = (a: AccionNave) => { const s = avanzarNave(paso, a); if (s !== paso) { paso = s; pintarPaso(); } };

  // --- the radio: lines that come and go over the picture, one at a time ---------------------------------------------
  const radio = crear("p", "radio"), cola: { texto: string; quien: string }[] = [];
  radio.setAttribute("aria-live", "polite");
  let hablando = 0, callada = 0, dicho = "", grave = false;
  function emitir(texto: string, quien = "iris", urgente = false) {
    if (texto === dicho || cola.some((l) => l.texto === texto)) return;
    if (urgente) { cola.length = 0; hablando = Math.min(hablando, .3); grave = quien !== "iris"; }
    cola.push({ texto, quien });
  }
  function oirRadio(dt: number) {
    hablando = Math.max(0, hablando - dt);
    if (hablando > 0) return;
    if (radio.classList.contains("radio--habla")) { radio.classList.remove("radio--habla"); hablando = .4; dicho = ""; return; }
    const l = cola.shift();
    if (!l) return;
    dicho = l.texto;
    if (dicho === t("hecho.botas.real")) contadas = true;                      // told whole: not again
    const ella = l.quien === "yo";
    radio.replaceChildren(crear("b", "", ella ? t("yo") : op.nombre(l.quien)), l.texto);
    radio.classList.toggle("radio--ella", ella);
    if (ella) escena?.decir(l.texto);
    radio.classList.add("radio--habla");
    hablando = (ella ? 1.0 : 1.8) + l.texto.length * .062;
    callada = 0;
    op.decir(l.texto, l.quien);
  }

  // --- the notebook --------------------------------------------------------------------------------------------------
  const cuaderno = crearCuaderno({ t: op.t, clic: op.clic, decir: op.decir, alCerrar: () => { if (cerrado) return; quieto = false; mando.soltar(); previo = performance.now(); if (paso === "cierre" && !cuaderno.esFinal) { viaje.mensaje = false; paso = "libre"; m.root.dataset.paso = paso; mostrarLibre(); } m.root.focus({ preventScroll: true }); }, alSeguir: () => op.terminar(viaje) });
  const libreta = crear("button", "llegada__cuaderno"), cuenta = crear("span", "");
  libreta.type = "button";
  libreta.dataset.ui = "notebook";
  libreta.setAttribute("aria-label", op.t("cuaderno.abrir"));
  libreta.innerHTML = LIBRETA;
  libreta.append(cuenta);
  libreta.addEventListener("click", () => { op.clic(); abrirCuaderno(); });
  function abrirCuaderno(final = false) {
    if (!escena || cuaderno.dialog.open || (paso !== "libre" && !final)) return;
    quieto = true;
    libreta.classList.remove("llegada__cuaderno--nuevo");
    cuaderno.abrir(viaje, escena.lugar(), final);
  }
  // --- the magnetic boots: walk on the floor, or let go and float -------------------------------------------------------
  const bota = crear("button", "llegada__cuaderno llegada__botas");
  bota.type = "button";
  bota.dataset.ui = "boots";
  bota.setAttribute("aria-label", op.t("como.botas"));
  bota.setAttribute("aria-pressed", "false");
  bota.innerHTML = BOTA;
  bota.addEventListener("click", () => { op.clic(); calzar(); });
  let calzadas = false, contadas = false;
  function calzar() { if (paso === "libre") escena?.botas(); }
  function pintarBotas() {
    if (escena!.conBotas === calzadas) return;
    calzadas = !calzadas;
    bota.setAttribute("aria-pressed", String(calzadas));
  }
  /** The first time they hold her, she tells what she feels, and Iris why it is not gravity. */
  function primeraVez() { if (contadas || (grave && hablando > 0)) return; emitir(t("dice.botas"), "yo", true); emitir(t("hecho.botas")); emitir(t("hecho.botas.real")); }
  const contar = () => { cuenta.textContent = `${viaje.hallazgos.length}/${HALLAZGOS.length}`; };
  function hallar(h: Hallazgo) {
    if (!descubrir(viaje, h)) return;
    contar();
    libreta.classList.remove("llegada__cuaderno--nuevo");
    void libreta.offsetWidth;
    libreta.classList.add("llegada__cuaderno--nuevo");
    // What she has just found is what matters now; a warning of the crew is never cut.
    // First she says what she feels; then somebody who knows says why.
    const corta = !(grave && hablando > 0);
    emitir(t(`dice.${h}`), "yo", corta);
    grave = false;
    emitir(t(`hecho.${h}`));
    op.guardar(viaje);
  }

  // --- what is at hand -----------------------------------------------------------------------------------------------
  const alcance = crear("button", "alcance leap"), tecla = crear("span", "alcance__tecla"), que = crear("span", "leap-pista alcance__que"), brillos = crear("div", "brillos");
  alcance.type = "button";
  alcance.dataset.ui = "use";
  alcance.hidden = true;
  tecla.append(crear("kbd", "", "E"));
  alcance.append(tecla, que);
  alcance.addEventListener("pointerdown", (e) => { e.stopPropagation(); alcance.setPointerCapture(e.pointerId); escena?.usar(true); });
  for (const s of ["pointerup", "pointercancel", "lostpointercapture"] as const) alcance.addEventListener(s, () => escena?.usar(false));
  let claveVista = "";
  function pintarAlcance() {
    const a = escena!.alcance(), w = m.medida.ancho, h = m.medida.alto, s = a.foco ?? (a.suelta ? { clave: "soltar", avance: 0, activo: false, x: .5, y: .80, id: "" } : null);
    alcance.hidden = !s || paso !== "libre";
    if (s) {
      if (claveVista !== s.clave) { claveVista = s.clave; que.textContent = t(`uso.${s.clave}`); alcance.setAttribute("aria-label", que.textContent); }
      // Beside her, never over her: she is what the eyes follow. Once her hands are at work it moves further away, so they can be seen.
      const cerca = s.x - a.ella, x = s.activo && w > h ? Math.min(.86, Math.max(a.ella, s.x) + .15) * w : Math.max(.08, Math.min(.92, Math.abs(cerca) < .11 ? a.ella + (cerca < -.03 ? -.13 : .13) : s.x)) * w;
      alcance.style.translate = `${x}px ${Math.max(.12, Math.min(.84, s.y)) * h}px`;
      alcance.classList.toggle("alcance--izquierda", !s.activo && (x > w * .74 || x < a.ella * w - w * .1));
      alcance.classList.toggle("alcance--manos", s.activo);
      tecla.style.setProperty("--avance", String(s.avance));
    }
    while (brillos.childElementCount < a.brillos.length) brillos.append(crear("i", ""));
    [...brillos.children].forEach((n, i) => { const b = a.brillos[i], e = n as HTMLElement; e.hidden = !b; if (b) e.style.translate = `${b.x * w}px ${b.y * h}px`; });
  }

  // --- the storm -----------------------------------------------------------------------------------------------------
  const medidor = crear("div", "medidor"), reloj = crear("p", "medidor__falta"), rotulo = crear("p", ""), barra = crear("div", "medidor__barra"), bolsas = crear("div", "medidor__bolsas"), lista = crear("button", "leap-pista", t("lista"));
  lista.type = "button";
  lista.addEventListener("click", () => { op.clic(); adelantar(viaje); });
  medidor.hidden = true;
  barra.append(crear("i", ""));
  for (let i = 0; i < MARCOS; i++) bolsas.append(crear("i", ""));
  medidor.append(rotulo, reloj, barra, bolsas, lista);
  function pintarMedidor() {
    const { clima, falta } = viaje, activa = clima === "aviso" || clima === "tormenta";
    medidor.hidden = !activa || paso !== "libre";
    if (medidor.hidden) return;
    const texto = t(clima === "aviso" ? "medidor.llega" : "medidor.radiacion");
    if (rotulo.textContent !== texto) rotulo.textContent = texto;
    reloj.hidden = clima !== "aviso";
    reloj.textContent = `${Math.floor(falta / 60)}:${String(Math.floor(falta % 60)).padStart(2, "0")}`;
    barra.hidden = clima === "aviso";
    barra.style.setProperty("--dosis", String(viaje.dosis));
    viaje.bolsas.forEach((si, i) => bolsas.children[i]!.classList.toggle("puesta", si));
    lista.hidden = clima !== "aviso" || !escena!.enRefugio || falta < 6;
  }
  function tiempo(dt: number) {
    const s = transcurrir(viaje, dt, escena!.enRefugio);
    if (s === "aviso") { escena!.alarma(true); op.clima("aviso"); emitir(t("tormenta.aviso"), "vera", true); }
    else if (s === "tormenta") emitir(t(escena!.enRefugio ? "tormenta.dentro" : "tormenta.fuera"), "vera", true);
    else if (s === "paso") {
      const n = puestas(viaje);
      escena!.alarma(false);
      op.clima("paso");
      emitir(t(n >= 4 ? "tormenta.paso.mucha" : n > 1 ? "tormenta.paso.poca" : n === 1 ? "tormenta.paso.una" : "tormenta.paso.nada", { n }), "vera", true);
      emitir(t("tormenta.contar"), "control");
      op.guardar(viaje);
    }
    // Nobody tells her where to go. If she has not found anything for a while, somebody wonders aloud.
    callada += dt;
    if (viaje.clima === "calma" && callada > CURIOSIDAD && !cola.length && hablando === 0) {
      const faltan = HALLAZGOS.filter((h) => h !== "refugio" && !viaje.hallazgos.includes(h) && (abrio(viaje) || EN_PUENTE.includes(h)));
      const h = faltan[Math.floor(Math.random() * faltan.length)];
      if (h) emitir(t(`duda.${h}`)); else callada = 0;
    }
  }

  /** What to do, on a brush mark; touching it lets the child fly there alone. */
  function encargo(clave: string) {
    const caja = crear("div", "llegada__andar"), b = crear("button", "leap-pista llegada__camina", t(clave));
    b.type = "button";
    b.addEventListener("click", () => { sola = true; op.clic(); }, { once: true });
    caja.append(b);
    m.capa.append(caja);
    sola = false;
    m.root.focus({ preventScroll: true });
  }
  function guiar(gestos: Parameters<typeof comoJugar>[0], ms?: number) {
    const guia = crear("div", "llegada__guia");
    guia.append(comoJugar(gestos, op.t));
    m.capa.append(guia);
    if (ms) luego(ms, () => guia.remove(), true);
  }
  /** What is over the picture while she is free to go. The end takes it away, and staying a while brings it back. */
  function mostrarLibre() { m.capa.append(brillos, radio, medidor, alcance); }
  function pintarPaso() {
    m.root.dataset.paso = paso;
    m.limpiar();
    if (paso === "despertar") luego(1600, () => paso === "despertar" && m.hablar("Iris", t("hola"), [m.opcion(t("flotando"), () => hacer("seguir"))]));
    else if (paso === "atrapar") {
      escena?.buscar();
      encargo("atrapa");
      guiar(["mover", "girar"]);
      m.aro("brote", t("brote.nombre"));
    } else if (paso === "libre") {
      escena?.explorar();
      m.root.querySelector(".llegada__barra")!.insertBefore(libreta, m.root.querySelector(".llegada__pausa"));
      libreta.before(bota);
      mostrarLibre();
      contar();
      guiar(["usar", "botas", "cuaderno"], 15000);
      if (viaje.clima === "paso") emitir(t("tormenta.contar"), "control"); else { if (!sigue) emitir(t("dice.brote"), "yo"); emitir(t(sigue ? "sigue" : "tuya")); }
      m.root.focus({ preventScroll: true });
    } else abrirCuaderno(true);
  }

  const mando = crearMando(m.lienzo, {
    activo: () => !quieto && vuelaEn(paso) && paso !== "despertar",
    tocar: (x, y) => { if (escena?.tocar(x, y)) op.clic(); },
    saltar: () => escena?.voltear(),
    usar: (si) => escena?.usar(si),
    cuaderno: () => abrirCuaderno(),
    botas: calzar,
  });
  function girar(ahora: number) {
    if (cerrado || !escena) return;
    cuadro = requestAnimationFrame(girar);
    const dt = Math.max(0, Math.min(.05, (ahora - previo) / 1000));
    previo = ahora;
    if (quieto) return;
    const { x, y } = mando.leer();
    // Whoever cannot or does not want to steer flies there alone; touching the controls takes over again.
    if (x || y) sola = false;
    if (sola && paso === "atrapar") escena.ir("brote"); else escena.volar(x, y);
    if (paso === "atrapar" && escena.buscar()) { op.ocurre?.("atrapa"); hacer("atrapa"); }
    escena.pintar(dt);
    if (paso === "libre") {
      tiempo(dt);
      oirRadio(dt);
      pintarAlcance();
      pintarBotas();
      pintarMedidor();
      const o = objetivoNave(viaje, escena.cargando === "bolsa");
      m.objetivo(o, op.t(`objetivo.${o.clave}`)); m.senalar(escena.senal(o.en!));
      if (viaje.mensaje) hacer("cuenta");
    } else { m.objetivo(null); m.senalar(null); }
    m.colocar((id) => escena!.enPantalla(id as "brote"));
  }

  return {
    root: m.root, dialogos: [cuaderno.dialog] as const,
    async abrir() {
      const nueva = await crearNave(m.lienzo, op.reducir, viaje, (s) => { if (s === "bota") primeraVez(); if (s !== "atrapa") op.ocurre?.(s); if (s === "pone" || s === "suelta" || s === "agarra") op.guardar(viaje); }, hallar);
      if (cerrado) { nueva.dispose(); return; }
      escena = nueva;
      previo = performance.now();
      cuadro = requestAnimationFrame(girar);
      m.root.classList.add("llegada--lista");
      pintarPaso();
      if (import.meta.env.DEV) Object.assign(m.root, { medidas: nueva.medidas, escena: nueva, viaje });
    },
    /** Pause: time stops, the picture stays. */
    parar(si: boolean) { quieto = si; mando.soltar(); escena?.usar(false); previo = performance.now(); if (!si) (m.capa.querySelector<HTMLElement>(".llegada__lista button") ?? m.root).focus({ preventScroll: true }); },
    cerrar() {
      cerrado = true;
      cancelAnimationFrame(cuadro);
      if (cuaderno.dialog.open) cuaderno.dialog.close();
      m.cerrar();
      mando.cerrar();
      escena?.dispose();
      escena = null;
    },
  };
}
export { cargarNave };
