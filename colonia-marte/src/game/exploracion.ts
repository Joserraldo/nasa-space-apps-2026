import { Vector3, type PerspectiveCamera } from "three";

type Punto = readonly [number, number, number];
export interface ZonaExplorable {
  inicio: Punto;
  giro: number;
  // Volumen provisional libre de muebles. No se deriva de las mallas del arte.
  limites: readonly [minX: number, maxX: number, minZ: number, maxZ: number];
  accion: { ancla: Punto; alcance: number };
}

const puente: ZonaExplorable = {
  inicio: [6, 1.48, 3.05], giro: Math.PI,
  limites: [5.1, 6.9, 2.75, 4.18],
  accion: { ancla: [6, 1.43, 4.9], alcance: 1.08 },
};

export function zonaDeEscena(id: string): ZonaExplorable | undefined {
  return id === "c1-despertar" || id === "c1-rumbo" ? puente : undefined;
}

export class Explorador {
  posicion: Vector3;
  giro: number;
  inclinacion = 0;
  constructor(readonly zona: ZonaExplorable) {
    this.posicion = new Vector3(...zona.inicio);
    this.giro = zona.giro;
  }
  mover(lado: number, frente: number, dt: number) {
    const paso = 2.05 * Math.min(Math.max(dt, 0), 0.05) / Math.max(1, Math.hypot(lado, frente));
    const seno = Math.sin(this.giro), coseno = Math.cos(this.giro);
    const [minX, maxX, minZ, maxZ] = this.zona.limites;
    this.posicion.x = Math.max(minX, Math.min(maxX, this.posicion.x + (lado * coseno - frente * seno) * paso));
    this.posicion.z = Math.max(minZ, Math.min(maxZ, this.posicion.z - (lado * seno + frente * coseno) * paso));
  }
  mirar(dx: number, dy: number) {
    this.giro -= dx * 0.004;
    this.inclinacion = Math.max(-1, Math.min(1, this.inclinacion - dy * 0.004));
  }
  cerca() {
    const [x, , z] = this.zona.accion.ancla;
    return Math.hypot(this.posicion.x - x, this.posicion.z - z) <= this.zona.accion.alcance;
  }
  aplicar(camera: PerspectiveCamera) {
    camera.position.copy(this.posicion);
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
  const movimientos = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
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
      if (!activo()) { limpiar(); return; }
      const dedo = [...punteros.values()].find(p => p.mover);
      const eje = (valor: number) => Math.max(-1, Math.min(valor / 44, 1));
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
