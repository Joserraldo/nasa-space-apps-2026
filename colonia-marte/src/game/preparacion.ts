import type { EscenarioId } from "./intro";

/** Serializa las escenas y comparte la promesa entre la precarga y quien necesita mostrarla. */
export function prepararEnOrden(armar: (id: EscenarioId) => Promise<void>, estaListo: (id: EscenarioId) => boolean) {
  const pendientes = new Map<EscenarioId, Promise<void>>();
  let cola = Promise.resolve();

  function preparar(id: EscenarioId): Promise<void> {
    if (estaListo(id)) return Promise.resolve();
    const pendiente = pendientes.get(id);
    if (pendiente) return pendiente;
    const turno = cola.then(() => armar(id)).finally(() => { pendientes.delete(id); });
    pendientes.set(id, turno);
    // Una sala fallida no impide que se prepare la siguiente.
    cola = turno.catch(() => {});
    return turno;
  }

  return { estaListo, preparar };
}
