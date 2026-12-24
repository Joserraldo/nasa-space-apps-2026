import "./mando.css";

export interface Direccion { x: number; y: number }
const TECLAS: Record<string, Direccion> = {
  KeyW: { x: 0, y: 1 }, ArrowUp: { x: 0, y: 1 }, KeyS: { x: 0, y: -1 }, ArrowDown: { x: 0, y: -1 },
  KeyA: { x: -1, y: 0 }, ArrowLeft: { x: -1, y: 0 }, KeyD: { x: 1, y: 0 }, ArrowRight: { x: 1, y: 0 },
};
/** Pixels a finger may tremble and still be a touch, and pixels from rest to full speed. */
const TEMBLOR = 12, RECORRIDO = 64;

/** Direction of a drag: nothing inside the tremble, then growing to 1. Up on the screen is ahead. */
export function arrastre(dx: number, dy: number): Direccion {
  const l = Math.hypot(dx, dy);
  if (l <= TEMBLOR) return { x: 0, y: 0 };
  const k = Math.min(1, (l - TEMBLOR) / (RECORRIDO - TEMBLOR)) / l;
  return { x: dx * k, y: -dy * k };
}

/**
 * One way to move for every device: keys, or a finger (or mouse) dragged anywhere on the picture.
 * A short touch is not a drag: it reaches the world. The space bar jumps.
 */
export function crearMando(zona: HTMLElement, op: { activo: () => boolean; tocar: (x: number, y: number) => void; saltar: () => void; /** The key of doing goes down or up. */ usar?: (si: boolean) => void; /** Magnetic boots on or off. */ botas?: () => void; cuaderno?: () => void }) {
  const pulsadas = new Set<string>(), palanca = document.createElement("div"), perilla = document.createElement("i");
  palanca.className = "mando";
  palanca.hidden = true;
  palanca.setAttribute("aria-hidden", "true");
  palanca.append(perilla);
  zona.append(palanca);
  zona.classList.add("mando__zona");
  let dedo: { id: number; x: number; y: number; dx: number; dy: number; mueve: boolean } | null = null;

  const baja = (e: KeyboardEvent) => {
    if (!op.activo() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code in TECLAS) { pulsadas.add(e.code); e.preventDefault(); }
    else if (e.code === "KeyE" && op.usar) { e.preventDefault(); if (!e.repeat) op.usar(true); }
    else if (e.code === "KeyB" && op.botas) { e.preventDefault(); if (!e.repeat) op.botas(); }
    else if (e.code === "KeyM" && op.cuaderno) { e.preventDefault(); if (!e.repeat) op.cuaderno(); }
    else if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) op.saltar(); }
  };
  const sube = (e: KeyboardEvent) => { pulsadas.delete(e.code); if (e.code === "KeyE") op.usar?.(false); };
  const soltar = () => { pulsadas.clear(); op.usar?.(false); dedo = null; palanca.hidden = true; };
  const toca = (e: PointerEvent) => {
    if (dedo || e.button !== 0) return;
    dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, mueve: false };
    zona.setPointerCapture(e.pointerId);
  };
  const arrastra = (e: PointerEvent) => {
    if (!dedo || e.pointerId !== dedo.id) return;
    dedo.dx = e.clientX - dedo.x;
    dedo.dy = e.clientY - dedo.y;
    if (!dedo.mueve && Math.hypot(dedo.dx, dedo.dy) > TEMBLOR && op.activo()) {
      dedo.mueve = true;
      const r = zona.getBoundingClientRect();
      palanca.style.translate = `${dedo.x - r.left}px ${dedo.y - r.top}px`;
      palanca.hidden = false;
    }
    const l = Math.max(1, Math.hypot(dedo.dx, dedo.dy) / RECORRIDO);
    if (dedo.mueve) perilla.style.translate = `${dedo.dx / l}px ${dedo.dy / l}px`;
  };
  const levanta = (e: PointerEvent) => {
    if (!dedo || e.pointerId !== dedo.id) return;
    const { x, y, mueve } = dedo, r = zona.getBoundingClientRect();
    dedo = null;
    palanca.hidden = true;
    if (!mueve && e.type === "pointerup") op.tocar((x - r.left) / r.width, (y - r.top) / r.height);
  };
  window.addEventListener("keydown", baja);
  window.addEventListener("keyup", sube);
  window.addEventListener("blur", soltar);
  zona.addEventListener("pointerdown", toca);
  zona.addEventListener("pointermove", arrastra);
  zona.addEventListener("pointerup", levanta);
  zona.addEventListener("pointercancel", levanta);

  return {
    leer(): Direccion {
      if (!op.activo()) return { x: 0, y: 0 };
      if (dedo?.mueve) return arrastre(dedo.dx, dedo.dy);
      const d = { x: 0, y: 0 };
      for (const t of pulsadas) { d.x += TECLAS[t]!.x; d.y += TECLAS[t]!.y; }
      const l = Math.max(1, Math.hypot(d.x, d.y));
      return { x: Math.max(-1, Math.min(1, d.x)) / l, y: Math.max(-1, Math.min(1, d.y)) / l };
    },
    soltar,
    cerrar() {
      window.removeEventListener("keydown", baja);
      window.removeEventListener("keyup", sube);
      window.removeEventListener("blur", soltar);
    },
  };
}
