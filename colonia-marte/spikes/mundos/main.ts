/** Bench for the living scenes without the rest of the game: ?mundo=colonia|vital|refugio|afuera|llegada|jezero|exterior|portada|poster-c1|poster-c3|retrato &lang=es|en */
import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { audioSala } from "./audio";
import { archivosRefugio, crearSonidoRefugio } from "../../src/audio/refugio";
import { archivosVital, crearSonidoVital } from "../../src/audio/vital";
import en from "../../data/story/i18n/en.json";
import es from "../../data/story/i18n/es.json";
import { crearEntrada } from "../../src/scenes/colonia/entrada/escena";
import { crearRefugio } from "../../src/scenes/colonia/refugio/escena";
import { crearVital } from "../../src/scenes/colonia/vital/escena";
import { ARCHIVOS_ANTENA, crearSonidoAntena, type SonidoAntena } from "../../src/audio/antena";
import { crearMuestras, type Muestras } from "../../src/audio/muestras";
import { crearAfuera } from "../../src/scenes/colonia/afuera/escena";
import { crearJezero } from "../../src/scenes/jezero/escena";
import { crearLlegada } from "../../src/scenes/llegada/escena";
import { crearNave } from "../../src/scenes/nave/escena";
import { nuevoViaje } from "../../src/scenes/nave/viaje";
import { cargarPersona } from "../../src/scenes/personas/persona";
import { llegada } from "../../src/ui/organisms/llegada";
import { colonia } from "../../src/ui/organisms/colonia";
import type { Tramo } from "../../src/ui/organisms/colonia-ruta";
import type { SitioId } from "../../src/scenes/jezero/recorrido";
import { exterior } from "../../src/ui/organisms/exterior";
import { crearMando } from "../../src/ui/organisms/mando";
import { seguirMando } from "../../src/ui/organisms/como-jugar";
const q = new URLSearchParams(location.search), mundo = q.get("mundo") ?? "llegada", textos = (q.get("lang") === "en" ? en : es) as Record<string, string>;
/** `&sitio=cerca-de-perseverance|pie-de-la-pared-sur`: the other two places. */
const lugar = (q.get("sitio") ?? "llanura-central") as SitioId;
seguirMando();
const caja = document.createElement("div");
caja.style.cssText = "position:fixed;inset:0";
document.body.append(caja);
const correr = (n: number, f: (dt: number, i: number) => void) => { for (let i = 0; i < n; i++) f(1 / 60, i); };
type Sala = {
  caminar(x: number, y: number): void;
  usar(): void;
  tocar?(x: number, y: number): void;
  sacar?(cosa: "comida" | "juego"): void;
  saltar(): void;
  pintar(dt: number): void;
  dispose(): void;
};

async function abrirSala<T>(nombre: string, crear: (zona: HTMLElement, reducir: boolean, ocurre: (aviso: T) => void) => Promise<Sala>, audio?: ReturnType<typeof audioSala<T>>) {
  // The pointer listeners belong to this removable zone. cerrar() removes the window listeners.
  const zona = document.createElement("div");
  zona.style.cssText = "position:absolute;inset:0";
  caja.append(zona);
  let s: Sala;
  try {
    s = await crear(zona, matchMedia("(prefers-reduced-motion: reduce)").matches, audio?.ocurre ?? (() => {}));
  } catch (error) {
    audio?.cerrar();
    zona.remove();
    throw error;
  }
  const elegir = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (e.key === "1" || e.key === "2") s.sacar?.(e.key === "1" ? "comida" : "juego");
  };
  if (s.sacar) window.addEventListener("keydown", elegir);
  const mando = crearMando(zona, { activo: () => true, tocar: (x, y) => s.tocar ? s.tocar(x, y) : s.usar(), saltar: () => s.saltar(), usar: (si) => { if (si) s.usar(); } });
  let antes = performance.now(), pendiente: number | undefined, cerrado = false;
  const cuadro = (ahora: number) => {
    const d = mando.leer();
    s.caminar(d.x, d.y);
    s.pintar(Math.min(.05, Math.max(0, (ahora - antes) / 1000)));
    antes = ahora;
    if (!cerrado) pendiente = requestAnimationFrame(cuadro);
  };
  const liberar = s.dispose.bind(s);
  s.dispose = () => {
    if (cerrado) return;
    cerrado = true;
    if (pendiente !== undefined) cancelAnimationFrame(pendiente);
    window.removeEventListener("keydown", elegir);
    mando.soltar();
    mando.cerrar();
    audio?.cerrar();
    zona.remove();
    if (Reflect.get(window, nombre) === s) Reflect.deleteProperty(window, nombre);
    liberar();
  };
  if (!q.has("paso")) pendiente = requestAnimationFrame(cuadro);
  Object.assign(window, { [nombre]: s });
}

if (mundo === "llegada") {
  const v = llegada({ t: (k) => textos[k] ?? k, decir: () => {}, clic: () => {}, elegir: (l) => { document.title = `planted ${l}`; }, terminar: () => { document.title = "end"; }, pausar: () => {}, reducir: false });
  caja.append(v.root);
  await v.abrir();
} else if (mundo === "exterior") {
  // Chapter 2 outside, with its words and keys; `&casa` goes straight to the house.
  const v = exterior({ t: (k, vars) => (textos[k] ?? k).replace(/\{(\w+)\}/g, (_, n: string) => String(vars?.[n] ?? n)), decir: () => {}, clic: () => {}, ocurre: (s) => { if (s !== "paso") console.info(`suceso ${s}`); }, numero: (n) => n.toFixed(1).replace(".", ","), terminar: (l) => { document.title = `end ${l}`; }, pausar: () => {}, reducir: false, ...(q.has("casa") ? { desde: "llanura-central" as const } : {}) });
  caja.append(v.root);
  await v.abrir();
} else if (mundo === "colonia") {
  // The rest of chapter 2, from the airlock on; `&tramo=campo|esclusa|refugio|informe|sello` starts further ahead. The story is not there: it only writes down what it is told.
  const hechos: string[] = [], v = colonia({ t: (k, vars) => (textos[k] ?? k).replace(/\{(\w+)\}/g, (_, n: string) => String(vars?.[n] ?? n)), decir: () => {}, clic: () => {}, nombre: (n) => n, avisar: (h) => { hechos.push(h.tipo); return { sigue: h.tipo !== "respuesta-leida", falta: false }; }, terminar: (h) => { document.title = `end ${h}`; }, pausar: () => {}, reducir: false, desde: (q.get("tramo") ?? "llega") as Tramo, sitio: lugar });
  caja.append(v.root); Object.assign(window, { colonia: v, hechos });
  await v.abrir();
} else if (mundo === "jezero") {
  // Grey stage of the exterior: walk with the keys or by dragging. `window.jezero` is for the tests.
  const s = await crearJezero(caja, matchMedia("(prefers-reduced-motion: reduce)").matches);
  const mando = crearMando(caja, { activo: () => true, tocar: () => {}, saltar: () => {} });
  let antes = performance.now();
  const cuadro = (ahora: number) => {
    const d = mando.leer();
    s.caminar(d.x, d.y);
    s.pintar(Math.min(.05, Math.max(0, (ahora - antes) / 1000)));
    antes = ahora;
    requestAnimationFrame(cuadro);
  };
  // `&paso` leaves the clock to the test, which draws step by step.
  if (!q.has("paso")) requestAnimationFrame(cuadro);
  Object.assign(window, { jezero: s });
  document.title = "listo";
} else if (mundo === "entrada") {
  // Entrance of the colony: walk with the keys or by dragging; E, or a touch, uses what is at hand. `window.entrada` is for the tests; `&paso` leaves the clock to them.
  await abrirSala(mundo, crearEntrada);
} else if (mundo === "refugio") {
  // The storm shelter: walk with the keys or by dragging; E, or a touch, works what is at hand (a bag, the bench, the lantern, the drawer). `window.refugio` is for the tests; `&paso` leaves the clock to them.
  await abrirSala(mundo, crearRefugio, audioSala(archivosRefugio, crearSonidoRefugio));
} else if (mundo === "vital") {
  await abrirSala(mundo, crearVital, audioSala(archivosVital, crearSonidoVital));
} else if (mundo === "afuera") {
  // Panels, cables and antenna on the same ground: E or a touch uses what is at hand. `window.afuera` is for the tests.
  // The antenna is aimed by ear, so here it sounds: from the first touch or key, as browsers ask.
  let muestras: Muestras | null = null, oido: SonidoAntena | null = null;
  const despierta = () => { if (muestras) return; const ctx = new AudioContext(); muestras = crearMuestras(ctx, ctx.destination, ARCHIVOS_ANTENA, async (r) => (await fetch(`${import.meta.env.BASE_URL}audio/${r}`)).arrayBuffer()); };
  for (const x of ["pointerdown", "keydown"]) addEventListener(x, despierta, { once: true });
  const s = await crearAfuera(caja, matchMedia("(prefers-reduced-motion: reduce)").matches, (x, d) => {
    if (x === "senal" && muestras) (oido ??= crearSonidoAntena(muestras)).actualizar(d?.claridad ?? 0, d?.guia ?? 0);
    if (x === "suelta") { oido?.parar(); oido = null; }
  }, q.has("casa") ? {} : undefined, lugar);
  const mando = crearMando(caja, { activo: () => true, tocar: () => s.usar(), saltar: () => s.saltar(), usar: (si) => s.usar(si) });
  let antes = performance.now();
  const cuadro = (ahora: number) => {
    const d = mando.leer();
    s.caminar(d.x, d.y);
    const dt = Math.min(.05, Math.max(0, (ahora - antes) / 1000));
    s.pintar(dt); oido?.avanzar(dt);
    antes = ahora;
    requestAnimationFrame(cuadro);
  };
  if (!q.has("paso")) requestAnimationFrame(cuadro);
  Object.assign(window, { afuera: s });
  document.title = "listo";
} else if (mundo === "portada") {
  const s = await crearLlegada(caja, false);
  correr(900, (dt, i) => { if (i < 170) s.caminar(1, 0); else if (i < 600) s.caminar(.0, 1); if (i === 620) s.asomar(null); s.pintar(dt); });
} else if (mundo === "poster-c3") {
  const s = await crearLlegada(caja, false);
  await s.entrar();
  s.mirar("agua");
  correr(700, (dt) => { s.pasear(0, 1, dt); s.pintar(dt); });
} else if (mundo === "poster-c1") {
  const s = await crearNave(caja, false, nuevoViaje());
  s.explorar();
  s.asomar();
  correr(400, (dt) => s.pintar(dt));
} else {
  const p = await cargarPersona("exploradora"), r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), e = new Scene(), c = new PerspectiveCamera(11.5, 1, .05, 20);
  r.setSize(512, 512);
  r.setClearColor(0, 0);
  caja.append(r.domElement);
  e.add(p.raiz);
  correr(120, (dt) => { p.c.mira.set(.10, .02, -1).normalize(); p.c.avanzar(dt, new Vector3()); p.aplicar(dt); });
  c.position.set(-.95, 1.12, -2.35);
  c.lookAt(.005, 1.0, 0);
  r.render(e, c);
}
if (mundo !== "llegada" && mundo !== "jezero" && mundo !== "afuera" && mundo !== "exterior") document.title = "listo";
