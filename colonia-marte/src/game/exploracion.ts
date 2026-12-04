import { Vector3, type PerspectiveCamera } from "three";

export type Limites = readonly [minX: number, maxX: number, minZ: number, maxZ: number];
type Punto = readonly [number, number, number];
export interface ZonaExplorable {
  inicio: Punto;
  giro: number;
  limites: Limites;
  /** Huellas sólidas de muebles y equipos en el corredor. */
  solidos?: readonly Limites[];
  accion: { ancla: Punto; alcance: number };
}

const RADIO = 0.24;
const VELOCIDAD = 2.05;
const FIJO = 1 / 120;
const ACELERACION = 14;
const FRENADO = 20;
const limitar = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function ocupa(zona: ZonaExplorable, x: number, z: number): boolean {
  const [minX, maxX, minZ, maxZ] = zona.limites;
  if (x < minX || x > maxX || z < minZ || z > maxZ) return false;
  return !(zona.solidos ?? []).some(([a, b, c, d]) => {
    const dx = x - limitar(x, a, b), dz = z - limitar(z, c, d);
    return dx * dx + dz * dz < RADIO * RADIO;
  });
}

export class Explorador {
  posicion: Vector3;
  giro: number;
  inclinacion = 0;
  private vx = 0;
  private vz = 0;
  private resto = 0;
  private pasos = 0;
  constructor(readonly zona: ZonaExplorable, private readonly suelo?: (x: number, z: number) => number) {
    this.posicion = new Vector3(...zona.inicio);
    this.giro = zona.giro;
    this.posicion.y = this.altura(this.posicion.x, this.posicion.z);
  }
  private altura(x: number, z: number) { return this.zona.inicio[1] + (this.suelo?.(x, z) ?? 0); }
  alturaDeObjeto(ancla = this.zona.accion.ancla) {
    const [x, y, z] = ancla;
    return y + (this.suelo?.(x, z) ?? 0);
  }
  detener() { this.vx = 0; this.vz = 0; this.resto = 0; }
  mover(lado: number, frente: number, dt: number) {
    this.resto += limitar(dt, 0, 0.1);
    const normal = VELOCIDAD / Math.max(1, Math.hypot(lado, frente));
    const seno = Math.sin(this.giro), coseno = Math.cos(this.giro);
    const tx = (lado * coseno - frente * seno) * normal, tz = -(lado * seno + frente * coseno) * normal;
    const tasa = (lado || frente ? ACELERACION : FRENADO) * FIJO;
    const p = this.posicion;
    const [minX, maxX, minZ, maxZ] = this.zona.limites;
    while (this.resto + Number.EPSILON >= FIJO) {
      this.resto = Math.max(0, this.resto - FIJO);
      const dx = tx - this.vx, dz = tz - this.vz;
      const ajuste = Math.min(1, tasa / Math.max(Number.EPSILON, Math.hypot(dx, dz)));
      this.vx += dx * ajuste;
      this.vz += dz * ajuste;
      const x = limitar(p.x + this.vx * FIJO, minX, maxX);
      const z = limitar(p.z + this.vz * FIJO, minZ, maxZ);
      const px = p.x, pz = p.z;
      if (ocupa(this.zona, x, p.z) && Math.abs(this.altura(x, p.z) - this.altura(p.x, p.z)) < .18) p.x = x;
      else this.vx = 0;
      if (ocupa(this.zona, p.x, z) && Math.abs(this.altura(p.x, z) - this.altura(p.x, p.z)) < .18) p.z = z;
      else this.vz = 0;
      this.pasos += Math.hypot(p.x - px, p.z - pz);
      p.y = this.altura(p.x, p.z);
    }
  }
  mirar(dx: number, dy: number) {
    this.giro -= dx * 0.004;
    this.inclinacion = Math.max(-1, Math.min(1, this.inclinacion - dy * 0.004));
  }
  cerca(accion = this.zona.accion) {
    const [x, , z] = accion.ancla;
    return Math.hypot(this.posicion.x - x, this.posicion.z - z) <= accion.alcance;
  }
  aplicar(camera: PerspectiveCamera, reducir = true) {
    camera.position.copy(this.posicion);
    const movimiento = Math.min(1, Math.hypot(this.vx, this.vz) / VELOCIDAD);
    if (!reducir) camera.position.y += Math.sin(this.pasos * 10) * movimiento * .016;
    camera.rotation.set(this.inclinacion, this.giro, 0, "YXZ");
    camera.updateMatrixWorld();
  }
}

/** No cambia el reloj ni el estado del motor. Teclado, arrastre y toque llaman la misma interacción. */
export function montarExploracion(
  lienzo: HTMLElement, explorador: Explorador,
  activo: () => boolean, usar: () => void, ladoTactil: "left" | "right",
) {
  const control = new AbortController();
  const { signal } = control;
  const teclas = new Set<string>();
  const movimientos = new Set(["w", "a", "s", "d", "q", "r", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
  const punteros = new Map<number, { mover: boolean; x: number; y: number; baseX: number; baseY: number }>();
  const touchAction = lienzo.style.touchAction;
  lienzo.style.touchAction = "none";
  function limpiar() { teclas.clear(); punteros.clear(); }
  window.addEventListener("blur", limpiar, { signal });
  document.addEventListener("visibilitychange", limpiar, { signal });
  window.addEventListener("keydown", (e) => {
    if (!activo() || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented ||
        (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches("input, textarea, select")))) return;
    const tecla = e.key.toLowerCase();
    if (tecla === "e" && !e.repeat) { e.preventDefault(); usar(); }
    if (movimientos.has(tecla)) { e.preventDefault(); teclas.add(tecla); }
  }, { signal });
  window.addEventListener("keyup", (e) => { teclas.delete(e.key.toLowerCase()); }, { signal });
  lienzo.addEventListener("pointerdown", (e) => {
    if (!activo() || e.button !== 0) return;
    const rect = lienzo.getBoundingClientRect();
    const mitad = e.clientX < rect.left + rect.width / 2 ? "left" : "right";
    const mover = e.pointerType === "touch" && mitad === ladoTactil;
    punteros.set(e.pointerId, { mover, x: e.clientX, y: e.clientY, baseX: e.clientX, baseY: e.clientY });
    lienzo.setPointerCapture(e.pointerId);
  }, { signal });
  lienzo.addEventListener("pointermove", (e) => {
    const p = punteros.get(e.pointerId);
    if (!activo() || !p) return;
    if (!p.mover) explorador.mirar(e.clientX - p.x, e.clientY - p.y);
    p.x = e.clientX;
    p.y = e.clientY;
  }, { signal });
  for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"] as const) {
    lienzo.addEventListener(tipo, (e) => punteros.delete(e.pointerId), { signal });
  }
  const pulsada = (...keys: string[]) => Number(keys.some(key => teclas.has(key)));
  return {
    actualizar(dt: number) {
      if (!activo()) { limpiar(); explorador.detener(); return; }
      const dedo = [...punteros.values()].find(p => p.mover);
      const eje = (valor: number) => Math.max(-1, Math.min(valor / 44, 1));
      explorador.mirar((pulsada("r") - pulsada("q")) * dt * 480, 0);
      explorador.mover(
        pulsada("d", "arrowright") - pulsada("a", "arrowleft") + (dedo ? eje(dedo.x - dedo.baseX) : 0),
        pulsada("w", "arrowup") - pulsada("s", "arrowdown") + (dedo ? eje(dedo.baseY - dedo.y) : 0),
        dt,
      );
    },
    dispose() {
      for (const id of punteros.keys()) if (lienzo.hasPointerCapture(id)) lienzo.releasePointerCapture(id);
      control.abort();
      lienzo.style.touchAction = touchAction;
      limpiar();
    },
  };
}
