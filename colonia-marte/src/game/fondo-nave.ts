/** The illustrated ship as the place where the first chapter happens: one living scene behind the interface, kept between its rooms. */
import { crearNave, type LugarNave } from "../scenes/nave/escena";
import type { SalaId } from "./salas";

const LUGARES: Partial<Record<SalaId, LugarNave>> = { "nave-puente": "puente", "nave-comun": "comun", "nave-refugio": "refugio" };
export const lugarDeNave = (sala: SalaId): LugarNave | null => LUGARES[sala] ?? null;

export function crearFondoNave(padre: HTMLElement, reducir: () => boolean) {
  let escena: Awaited<ReturnType<typeof crearNave>> | null = null, caja: HTMLElement | null = null, cuadro = 0, previo = 0, turno = 0, donde: LugarNave | null = null;
  function girar(ahora: number) {
    if (!escena) return;
    cuadro = requestAnimationFrame(girar);
    const dt = Math.max(0, Math.min(.05, (ahora - previo) / 1000));
    previo = ahora;
    escena.pintar(dt);
  }
  function quitar() {
    turno++;
    cancelAnimationFrame(cuadro);
    escena?.dispose();
    caja?.remove();
    escena = caja = donde = null;
  }
  return {
    /** False when the ship is not loaded yet. */
    poner(lugar: LugarNave): boolean {
      if (!escena) return false;
      if (donde !== lugar) { donde = lugar; escena.estar(lugar); }
      return true;
    },
    async cargar(lugar: LugarNave): Promise<void> {
      quitar();
      const mio = turno;
      caja = document.createElement("div");
      caja.className = "juego__nave";
      padre.after(caja);
      const nueva = await crearNave(caja, reducir());
      if (mio !== turno) { nueva.dispose(); return; }
      escena = nueva;
      donde = lugar;
      escena.estar(lugar);
      previo = performance.now();
      cuadro = requestAnimationFrame(girar);
    },
    quitar,
  };
}
