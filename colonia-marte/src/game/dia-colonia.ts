/**
 * Un día en la colonia: el clima baja la luz, la luz carga la batería, la batería mueve el soporte vital y las bombas,
 * y las plantas dan oxígeno. Funciones puras y sin Three.js; los números salen de cada módulo, con sus fuentes allí.
 *
 * Entra el estado de la colonia y las horas; sale el estado nuevo y lo que pasó. No cambia lo que recibe.
 * Las manos de la niña (barrer, cambiar el filtro) se aplican al estado con las funciones de cada módulo.
 * [S] sin fuente: valor provisorio. [D] decisión de diseño.
 */
import { climaEn, longitudSolar } from "./clima";
import { avanzar as avanzarCultivo, crearMezcla, lista, type Estado as Cultivo } from "./cultivo-hidroponico";
import { avanzarEnergia, crearEnergia, crearPanel, declinacionDeMarte, potenciaTotalW, type Energia } from "./energia-solar";
import { avanzarCasa, crearVital, ponerPotencia, type Vital } from "./soporte-vital";

/** Luces, pantallas y radio de la casa, W [S]. */
const OTROS_W = 500;
/** Con menos carga que esto la batería ya no sostiene la casa: solo queda lo que dan los paneles en ese momento [D]. */
const RESERVA_WH = 1000;
/** Watts de paneles que bastan para mover bombas y lámparas sin batería [S]. */
const MINIMO_CULTIVO_W = 2000;

export interface Colonia {
  semilla: string;
  /** Horas desde que empezó la partida: de ahí salen el día marciano y la hora. */
  horas: number;
  vital: Vital;
  cultivo: Cultivo;
  energia: Energia;
}

/**
 * La colonia con la que se aguanta una tormenta regional cuidando todo: 8 paneles de 30 m² y 200 kWh de batería [D].
 * Una tormenta global (tau 10,8) igual puede dejarla a oscuras.
 */
export function crearColonia(semilla: string, paneles = 8): Colonia {
  return {
    semilla, horas: 0, vital: crearVital(), cultivo: crearMezcla(undefined, 0.5),
    energia: crearEnergia({
      horaDelDia: 0, paneles: Array.from({ length: paneles }, () => crearPanel()),
      bateria: { capacidadWh: 200_000, cargaWh: 100_000, eficienciaCarga: 1 },
    }),
  };
}

export type TipoSuceso =
  | "tormenta-se-acerca" | "tormenta-termina" | "paneles-con-polvo" | "bateria-vacia" | "filtro-gastado" | "bolsa-llena"
  | "agua-baja" | "aire-cargado" | "planta-lista";

export interface Suceso { tipo: TipoSuceso; sol: number; hora: number }

export const solDe = (c: Colonia): number => Math.floor(c.horas / 24);
export const horaDe = (c: Colonia): number => c.horas % 24;

/** Lo que está pasando ahora. Un suceso es el momento en que algo de esta lista pasa a ser cierto. */
export function condiciones(c: Colonia): Set<TipoSuceso> {
  const s = new Set<TipoSuceso>();
  const { paneles, bateria } = c.energia;
  if (climaEn(c.semilla, solDe(c), horaDe(c)).fase !== "ninguna") s.add("tormenta-se-acerca");
  if (paneles.reduce((t, p) => t + p.polvo, 0) / Math.max(1, paneles.length) > 0.15) s.add("paneles-con-polvo");
  if (bateria.cargaWh <= RESERVA_WH) s.add("bateria-vacia");
  if (c.vital.filtroAire >= 0.8) s.add("filtro-gastado");
  if (c.vital.bolsaSalmuera >= 0.8) s.add("bolsa-llena");
  if (c.vital.limpiaL < 0.25 * c.vital.limpiaMaxL) s.add("agua-baja");
  if (c.cultivo.sala.co2ppm > 5000) s.add("aire-cargado");
  if (c.cultivo.bandejas.some(lista)) s.add("planta-lista");
  return s;
}

/** Una hora o menos. */
function paso(c: Colonia, dt: number): Colonia {
  const sol = solDe(c);
  const energia: Energia = {
    ...c.energia, horaDelDia: horaDe(c), tau: climaEn(c.semilla, sol, horaDe(c)).tau,
    declinacionGrados: declinacionDeMarte(longitudSolar(sol)),
  };
  const conBateria = energia.bateria.cargaWh > RESERVA_WH, delSol = potenciaTotalW(energia);

  // Sin electricidad se paran las bombas y las lámparas del invernadero.
  const hayParaCultivo = conBateria || delSol >= MINIMO_CULTIVO_W;
  const cultivo = hayParaCultivo ? c.cultivo : {
    ...c.cultivo, estantes: c.cultivo.estantes.map((e) => ({ ...e, bomba: false, lampara: false })),
  };
  const casa = avanzarCasa(ponerPotencia(c.vital, conBateria ? 1e6 : delSol), cultivo, dt, avanzarCultivo);
  // Los interruptores quedan como los dejó la niña: cuando vuelve la luz, todo sigue.
  if (!hayParaCultivo) casa.cultivo.estantes.forEach((e, i) => { e.bomba = c.cultivo.estantes[i]!.bomba; e.lampara = c.cultivo.estantes[i]!.lampara; });

  const cuenta = avanzarEnergia(energia, dt, casa.consumoWh / dt + OTROS_W);
  return { semilla: c.semilla, horas: c.horas + dt, vital: casa.vital, cultivo: casa.cultivo, energia: cuenta.estado };
}

/** Avanza `horas`, de a una hora alineada con el reloj, así da igual pedirlas juntas o separadas. */
export function avanzarDia(colonia: Colonia, horas: number): { colonia: Colonia; sucesos: Suceso[] } {
  let c = colonia, falta = Math.max(0, horas);
  const sucesos: Suceso[] = [];
  let antes = condiciones(c);
  while (falta > 1e-9) {
    const dt = Math.min(falta, Math.floor(c.horas + 1e-9) + 1 - c.horas);
    c = paso(c, dt);
    falta -= dt;
    const ahora = condiciones(c);
    const anotar = (tipo: TipoSuceso) => sucesos.push({ tipo, sol: solDe(c), hora: horaDe(c) });
    for (const tipo of ahora) if (!antes.has(tipo)) anotar(tipo);
    if (antes.has("tormenta-se-acerca") && !ahora.has("tormenta-se-acerca")) anotar("tormenta-termina");
    antes = ahora;
  }
  return { colonia: c, sucesos };
}
