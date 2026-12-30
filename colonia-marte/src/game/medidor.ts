/**
 * Medidor para probar el juego en celulares y tablets (`?medir` en la dirección).
 *
 * Anota, por cada escena, los cuadros por segundo (promedio y el 5 % peor), los triángulos, las llamadas de dibujo,
 * el tamaño de pantalla, el nivel de calidad y el nombre de la gráfica. Con el botón «Medidas» se ve un texto para copiar.
 * No envía nada a ningún lado: la persona copia el texto si quiere.
 *
 * Sin `?medir` no hace nada: no se engancha ningún dibujo y no queda ningún temporizador.
 * La parte de las cuentas (`resumir`, `texto`) son funciones puras y tienen pruebas.
 */

/** Lo que se anota de cada cuadro dibujado. */
export interface Cuadro { ms: number; triangulos: number; llamadas: number }

/** Todo lo que se sabe de una escena: sus cuadros y datos que no cambian. */
export interface Registro {
  nombre: string;
  cuadros: Cuadro[];
  ancho: number; alto: number; densidad: number;
  calidad: string;
}

export interface Resumen {
  nombre: string;
  cuadros: number;
  segundos: number;
  fpsPromedio: number;
  /** Cuadros por segundo del 5 % de cuadros más lentos. */
  fpsPeor5: number;
  triangulos: number;
  llamadas: number;
  pantalla: string;
  calidad: string;
}

/** Más de este tiempo entre dos cuadros es una pausa (pestaña oculta, cambio de escena), no un cuadro lento. */
export const PAUSA_MS = 1000;

/** Cuadros que se guardan como máximo por escena (media hora a 60 fps); lo viejo se descarta. */
export const MAX_CUADROS = 108_000;

const redondear = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

/** Cuadros por segundo del 5 % peor: el promedio de los tiempos del 5 % más lento, pasado a fps. */
export function peor5Porciento(ms: readonly number[]): number {
  if (ms.length === 0) return 0;
  const orden = [...ms].sort((a, b) => b - a);
  const n = Math.max(1, Math.ceil(orden.length * 0.05));
  const promedio = orden.slice(0, n).reduce((s, x) => s + x, 0) / n;
  return promedio > 0 ? 1000 / promedio : 0;
}

export function resumir(r: Registro): Resumen {
  const ms = r.cuadros.map((c) => c.ms);
  const total = ms.reduce((s, x) => s + x, 0);
  const n = r.cuadros.length;
  return {
    nombre: r.nombre,
    cuadros: n,
    segundos: redondear(total / 1000),
    fpsPromedio: n > 0 && total > 0 ? redondear((n * 1000) / total) : 0,
    fpsPeor5: redondear(peor5Porciento(ms)),
    triangulos: n > 0 ? Math.round(r.cuadros.reduce((s, c) => s + c.triangulos, 0) / n) : 0,
    llamadas: n > 0 ? Math.round(r.cuadros.reduce((s, c) => s + c.llamadas, 0) / n) : 0,
    pantalla: `${r.ancho}x${r.alto} @${redondear(r.densidad, 2)}`,
    calidad: r.calidad,
  };
}

/** El texto para copiar: una línea por escena, sin nada personal. */
export function texto(registros: readonly Registro[], gpu: string): string {
  const con = registros.filter((r) => r.cuadros.length > 0).map(resumir);
  const cabecera = `Little Giant Leap — medidas (${gpu || "gráfica desconocida"})`;
  if (con.length === 0) return `${cabecera}\nSin cuadros todavía: juega un rato y vuelve a mirar.`;
  const lineas = con.map((s) =>
    `${s.nombre}: ${s.fpsPromedio} fps (5 % peor: ${s.fpsPeor5}), ${s.triangulos} triángulos, ${s.llamadas} llamadas, `
    + `pantalla ${s.pantalla}, calidad ${s.calidad}, ${s.segundos} s`);
  return [cabecera, ...lineas].join("\n");
}

/** `?medir` en la dirección. */
export const medirPedido = (busqueda: string): boolean => new URLSearchParams(busqueda).has("medir");

// ---------------------------------------------------------------- en el navegador

interface Activo { marcar(nombre: string): void; registros(): Registro[]; parar(): void }
let activo: Activo | null = null;

/** Pone nombre a la escena que se está dibujando. Sin `?medir` no hace nada. */
export function marcarEscena(nombre: string): void { activo?.marcar(nombre); }

/** El nivel de calidad al que está dibujando la escena (`Ritmo`): 2 es el más alto y 0 el más bajo. */
let nivelActual: number | null = null;
export function marcarNivel(nivel: number): void { nivelActual = nivel; }

type ContextoGL = WebGLRenderingContext | WebGL2RenderingContext;
export const describirCalidad = (nivel: number | null, antialias: boolean): string =>
  `${nivel === null ? "sin niveles" : `nivel ${nivel} de 2`}, ${antialias ? "con" : "sin"} antialias`;

const TRIANGULOS = 4, TIRA = 5, ABANICO = 6;
const triangulosDe = (modo: number, cuenta: number) =>
  modo === TRIANGULOS ? cuenta / 3 : modo === TIRA || modo === ABANICO ? Math.max(0, cuenta - 2) : 0;

/**
 * Prende el medidor si la dirección trae `?medir`. Devuelve una función para apagarlo.
 * Cuenta las llamadas de dibujo en el contexto WebGL (three define `render` dentro de cada renderer, no en el prototipo,
 * así que no se puede enganchar ahí) y toma el tiempo entre cuadros dibujados. No importa three ni toca ninguna escena.
 */
export async function iniciarMedidor(busqueda = location.search): Promise<() => void> {
  if (!medirPedido(busqueda) || activo || typeof WebGLRenderingContext === "undefined") return () => {};
  const registros: Registro[] = [];
  const nombres = new WeakMap<object, string>();
  let nombreActual = "";
  let gpu = "";
  let contador = 0;
  let llamadas = 0, triangulos = 0;
  let ultimoGL: ContextoGL | null = null;
  let ultimoCuadro = 0;
  let marco = 0;

  const clases = [WebGLRenderingContext, typeof WebGL2RenderingContext === "undefined" ? null : WebGL2RenderingContext].filter(Boolean) as unknown as { prototype: Record<string, unknown> }[];
  const guardadas: [Record<string, unknown>, string, unknown][] = [];
  const envolver = (proto: Record<string, unknown>, metodo: string, cuenta: (a: number[]) => [number, number]) => {
    const original = proto[metodo];
    if (typeof original !== "function") return;
    guardadas.push([proto, metodo, original]);
    proto[metodo] = function (this: ContextoGL, ...args: number[]) {
      const [n, tri] = cuenta(args);
      llamadas += n; triangulos += tri; ultimoGL = this;
      return (original as (...a: number[]) => unknown).apply(this, args);
    };
  };
  for (const { prototype } of clases) {
    envolver(prototype, "drawArrays", ([modo, , cuenta]) => [1, triangulosDe(modo, cuenta)]);
    envolver(prototype, "drawElements", ([modo, cuenta]) => [1, triangulosDe(modo, cuenta)]);
    envolver(prototype, "drawArraysInstanced", ([modo, , cuenta, copias]) => [1, triangulosDe(modo, cuenta) * copias]);
    envolver(prototype, "drawElementsInstanced", ([modo, cuenta, , , copias]) => [1, triangulosDe(modo, cuenta) * copias]);
  }

  const registroDe = (gl: ContextoGL): Registro => {
    let nombre = nombres.get(gl.canvas);
    if (!nombre || (nombreActual && nombre !== nombreActual)) {
      nombre = nombreActual || nombres.get(gl.canvas) || `escena ${++contador}`;
      nombres.set(gl.canvas, nombre);
    }
    let r = registros.find((x) => x.nombre === nombre);
    if (!r) { r = { nombre, cuadros: [], ancho: 0, alto: 0, densidad: 1, calidad: "—" }; registros.push(r); }
    return r;
  };

  const tick = (ahora: number) => {
    marco = requestAnimationFrame(tick);
    if (llamadas === 0 || !ultimoGL) return;          // no se dibujó nada: pantalla quieta, no es un cuadro
    const gl = ultimoGL as ContextoGL;
    const r = registroDe(gl);
    if (!gpu) {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    }
    if (ultimoCuadro > 0 && ahora - ultimoCuadro < PAUSA_MS) {
      r.cuadros.push({ ms: ahora - ultimoCuadro, triangulos: Math.round(triangulos), llamadas });
      if (r.cuadros.length > MAX_CUADROS) r.cuadros.shift();
    }
    ultimoCuadro = ahora;
    const lienzo = gl.canvas as HTMLCanvasElement;
    r.ancho = lienzo.clientWidth || lienzo.width; r.alto = lienzo.clientHeight || lienzo.height;
    r.densidad = lienzo.clientWidth > 0 ? lienzo.width / lienzo.clientWidth : window.devicePixelRatio || 1;
    r.calidad = describirCalidad(nivelActual, gl.getContextAttributes()?.antialias === true);
    nivelActual = null;   // cada cuadro lo vuelve a decir: una escena sin niveles no hereda el de la anterior
    llamadas = 0; triangulos = 0;
  };
  marco = requestAnimationFrame(tick);

  const panel = montarPanel(() => texto(registros, gpu));
  activo = {
    marcar: (n) => { nombreActual = n; },
    registros: () => registros,
    parar: () => {
      cancelAnimationFrame(marco);
      for (const [proto, metodo, original] of guardadas) proto[metodo] = original;
      panel.remove(); activo = null;
    },
  };
  return () => activo?.parar();
}

/** Botón «Medidas» que abre un texto para copiar. No envía nada. */
function montarPanel(dameTexto: () => string): HTMLElement {
  const caja = document.createElement("div");
  caja.style.cssText = "position:fixed;right:8px;bottom:8px;z-index:99999;font:12px system-ui;";
  const boton = document.createElement("button");
  boton.type = "button"; boton.textContent = "Medidas";
  boton.style.cssText = "padding:6px 10px;border-radius:8px;border:1px solid #888;background:#111c;color:#fff;";
  const area = document.createElement("textarea");
  area.readOnly = true; area.hidden = true; area.rows = 9; area.cols = 44;
  area.style.cssText = "display:block;margin-top:6px;max-width:90vw;";
  boton.addEventListener("click", () => { area.hidden = !area.hidden; if (!area.hidden) { area.value = dameTexto(); area.select(); } });
  caja.append(boton, area);
  document.body.append(caja);
  return caja;
}
