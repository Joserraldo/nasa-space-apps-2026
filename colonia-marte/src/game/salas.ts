/** Salas del juego y su punto de uso. Los textos son claves de data/story/i18n. */
import type { UIHudZoneParams } from "../ui/molecules/hud-molecules";
import type { EscenarioId } from "./intro";

export interface Sala {
  /** Clave del nombre de la sala. */
  nombre: string;
  /** Clave de la cubierta o área. */
  area: string;
  glyph: UIHudZoneParams["glyph"];
  rumbo: number;
  /** Clave del objeto que se usa en la sala. */
  objeto: string;
  /** Escenario 3D y su ambiente. */
  escenario: EscenarioId;
  ambiente: string;
}

export const SALAS = {
  "nave-puente": { nombre: "juego.sala.puente", area: "juego.area.nave", glyph: "map", rumbo: 0, objeto: "juego.objeto.mandos", escenario: "nw-15", ambiente: "AMB-02" },
  "nave-comun": { nombre: "juego.sala.comun", area: "juego.area.nave", glyph: "iris", rumbo: 0, objeto: "juego.objeto.mesa", escenario: "nw-16", ambiente: "AMB-02" },
  "nave-refugio": { nombre: "juego.sala.refugioNave", area: "juego.area.nave", glyph: "objective", rumbo: 0, objeto: "juego.objeto.puerta", escenario: "nw-17", ambiente: "AMB-03" },
  "colonia-exterior": { nombre: "juego.sala.exterior", area: "juego.area.jezero", glyph: "map", rumbo: -18, objeto: "juego.objeto.modulo", escenario: "colonia-c2", ambiente: "AMB-04" },
  "colonia-refugio": { nombre: "juego.sala.refugioColonia", area: "juego.area.jezero", glyph: "objective", rumbo: 0, objeto: "juego.objeto.puerta", escenario: "nw-14", ambiente: "AMB-03" },
  "colonia-mapa": { nombre: "c3.sala.mapa", area: "juego.area.jezero", glyph: "map", rumbo: -18, objeto: "c3.objeto.mapa", escenario: "nw-12", ambiente: "AMB-02" },
  "colonia-reciclador": { nombre: "c3.sala.reciclador", area: "juego.area.jezero", glyph: "objective", rumbo: 0, objeto: "c3.objeto.reciclador", escenario: "nw-08", ambiente: "AMB-02" },
  "colonia-invernadero": { nombre: "c3.sala.invernadero", area: "juego.area.jezero", glyph: "canteen", rumbo: 0, objeto: "c3.objeto.bandeja", escenario: "nw-02", ambiente: "AMB-02" },
  "colonia-despensa": { nombre: "c3.sala.despensa", area: "juego.area.jezero", glyph: "canteen", rumbo: 0, objeto: "c3.objeto.despensa", escenario: "canteen", ambiente: "AMB-02" },
  "colonia-garaje": { nombre: "juego.sala.garaje", area: "juego.area.jezero", glyph: "objective", rumbo: 0, objeto: "juego.objeto.vehiculos", escenario: "nw-03", ambiente: "AMB-02" },
  "colonia-trajes": { nombre: "juego.sala.trajes", area: "juego.area.jezero", glyph: "objective", rumbo: 0, objeto: "juego.objeto.trajes", escenario: "nw-06", ambiente: "AMB-02" },
  "colonia-laboratorio": { nombre: "juego.sala.laboratorio", area: "juego.area.jezero", glyph: "iris", rumbo: 0, objeto: "juego.objeto.muestras", escenario: "nw-10", ambiente: "AMB-02" },
  "colonia-hielo": { nombre: "juego.sala.hielo", area: "juego.area.polo", glyph: "map", rumbo: 0, objeto: "juego.objeto.taladro", escenario: "nw-19", ambiente: "AMB-02" },
  "colonia-hangar": { nombre: "juego.sala.hangar", area: "juego.area.jezero", glyph: "map", rumbo: 0, objeto: "juego.objeto.lucesPista", escenario: "nw-04", ambiente: "AMB-02" },
  "colonia-enfermeria": { nombre: "juego.sala.enfermeria", area: "juego.area.jezero", glyph: "objective", rumbo: 0, objeto: "juego.objeto.escanerMedico", escenario: "nw-07", ambiente: "AMB-02" },
  "nave-satelite": { nombre: "juego.sala.satelite", area: "juego.area.nave", glyph: "map", rumbo: 0, objeto: "juego.objeto.satelite", escenario: "nw-18", ambiente: "AMB-02" },
  "colonia-camarote": { nombre: "juego.sala.camarote", area: "juego.area.jezero", glyph: "canteen", rumbo: 0, objeto: "juego.objeto.escritorio", escenario: "ap", ambiente: "AMB-02" },
  "colonia-esclusa": { nombre: "juego.sala.esclusa", area: "juego.area.jezero", glyph: "objective", rumbo: 0, objeto: "juego.objeto.esclusa", escenario: "nw-05", ambiente: "AMB-02" },
  "colonia-energia": { nombre: "juego.sala.energia", area: "juego.area.jezero", glyph: "objective", rumbo: 0, objeto: "juego.objeto.bateria", escenario: "nw-09", ambiente: "AMB-02" },
  "colonia-comunicaciones": { nombre: "juego.sala.comunicaciones", area: "juego.area.jezero", glyph: "map", rumbo: 0, objeto: "juego.objeto.antena", escenario: "nw-13", ambiente: "AMB-02" },
  "colonia-taller": { nombre: "juego.sala.taller", area: "juego.area.jezero", glyph: "iris", rumbo: 0, objeto: "juego.objeto.banco", escenario: "nw-01", ambiente: "AMB-02" },
  "colonia-c3": { nombre: "juego.sala.coloniaCrecida", area: "juego.area.jezero", glyph: "map", rumbo: -18, objeto: "juego.objeto.invernaderoExt", escenario: "colonia-c3", ambiente: "AMB-04" },
  "colonia-c4": { nombre: "juego.sala.rutaRescate", area: "juego.area.jezero", glyph: "objective", rumbo: -24, objeto: "juego.objeto.rutaSenalizada", escenario: "colonia-c4", ambiente: "AMB-06" },
  "colonia-c5": { nombre: "juego.sala.baseJezero", area: "juego.area.jezero", glyph: "map", rumbo: -18, objeto: "juego.objeto.pistaDespegue", escenario: "colonia-c5", ambiente: "AMB-04" },
  "colonia-polo": { nombre: "juego.sala.basePolar", area: "juego.area.polo", glyph: "map", rumbo: 0, objeto: "juego.objeto.taladroPolar", escenario: "colonia-polo", ambiente: "AMB-07" },
  "colonia-final": { nombre: "juego.sala.pistaFinal", area: "juego.area.jezero", glyph: "map", rumbo: -12, objeto: "juego.objeto.balizasPista", escenario: "colonia-final", ambiente: "AMB-04" },
  "colonia-zona-energia": { nombre: "juego.sala.campoEnergia", area: "juego.area.jezero", glyph: "objective", rumbo: 12, objeto: "juego.objeto.panelesCampo", escenario: "zona-energia", ambiente: "AMB-04" },
  "colonia-zona-refugio": { nombre: "juego.sala.bunkerRegolito", area: "juego.area.jezero", glyph: "objective", rumbo: -8, objeto: "juego.objeto.compuertaRefugio", escenario: "zona-refugio", ambiente: "AMB-04" },
  "colonia-zona-comunicaciones": { nombre: "juego.sala.antenasEspacio", area: "juego.area.jezero", glyph: "map", rumbo: 24, objeto: "juego.objeto.antenaProfunda", escenario: "zona-comunicaciones", ambiente: "AMB-04" },
  "colonia-servidores": { nombre: "juego.sala.servidores", area: "juego.area.jezero", glyph: "iris", rumbo: 0, objeto: "juego.objeto.servidores", escenario: "nw-01", ambiente: "AMB-02" },
} as const satisfies Record<string, Sala>;

export type SalaId = keyof typeof SALAS;
