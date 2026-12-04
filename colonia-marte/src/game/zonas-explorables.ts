import type { ZonaExplorable } from "./exploracion";
import type { SalaId } from "./salas";

const puente: ZonaExplorable = {
  inicio: [6, 1.48, 3.05], giro: Math.PI, limites: [3.4, 8.8, 2.75, 7.42],
  solidos: [[4.55, 7.45, 4.45, 6.25]],
  accion: { ancla: [6, 1.43, 4.9], alcance: 1.08 },
};

// Puntos en las coordenadas de cada layout. Son independientes de los assets y de la historia.
const zonas: Partial<Record<SalaId, ZonaExplorable>> = {
  "nave-puente": puente,
  "nave-comun": {
    inicio: [7.2, 1.48, 8], giro: 0.95, limites: [3.4, 8.3, 6.15, 11.52],
    solidos: [[3.45, 5.9, 5, 6.65]], accion: { ancla: [4.15, 0.85, 6.42], alcance: 1.2 },
  },
  "nave-refugio": {
    inicio: [1.6, 1.48, 4.32], giro: .65, limites: [1.1, 4.88, 1.62, 7.5],
    solidos: [[2.23, 3.8, 2.4, 5.44], [1.05, 1.53, 5.55, 6.14], [4.4, 4.95, 5.54, 6.15]],
    accion: { ancla: [0.46, 1.1, 2.95], alcance: 1.33 },
  },
  "colonia-exterior": {
    inicio: [13, 1.48, 4.5], giro: -0.87, limites: [4.15, 18.6, 0.1, 7],
    solidos: [[15.8, 17, 1, 2.2]], accion: { ancla: [16.4, 1.45, 1.6], alcance: 1.85 },
  },
  "colonia-refugio": {
    inicio: [5.65, 1.48, 4.85], giro: -.46, limites: [2.6, 6.95, 1.45, 5.55],
    solidos: [[3.03, 4.69, 2.48, 3.79]],
    accion: { ancla: [7.48, 1.25, 1.05], alcance: 1.62 },
  },
  "colonia-mapa": {
    inicio: [8.15, 1.48, 3.97], giro: -.2, limites: [8.05, 10.25, .46, 4.9],
    solidos: [[7.45, 8.15, 3.2, 3.64], [8.04, 9.22, 1.5, 2.2]], accion: { ancla: [8.65, 1.1, 1.85], alcance: 1.15 },
  },
  "colonia-reciclador": {
    inicio: [6.65, 1.48, 3.16], giro: -.12, limites: [6.16, 10, .46, 3.7],
    solidos: [[6.55, 7.21, .83, 1.46], [7.99, 8.76, 1.73, 2.46]],
    accion: { ancla: [6.88, 1.13, 1.15], alcance: 1.28 },
  },
  "colonia-invernadero": {
    inicio: [4.25, 1.48, 4.08], giro: .63, limites: [3.12, 11.5, 3.18, 5.8],
    solidos: [[2.58, 3.95, 4.28, 5.2], [4.83, 6.22, 4.25, 5.23], [8.15, 9.21, 4.33, 5.31]],
    accion: { ancla: [2.85, 1.07, 2.55], alcance: 1.31 },
  },
  "colonia-despensa": {
    inicio: [10.8, 1.48, 3.75], giro: .19, limites: [9.32, 15.5, 1.36, 5.55],
    solidos: [[11.08, 12.92, 4.87, 7.1]],
    accion: { ancla: [10.12, 1, 0.56], alcance: 1.38 },
  },
};

export const zonaDeSala = (sala: SalaId): ZonaExplorable | undefined => zonas[sala];

export function objetivoFisico(sala: SalaId): string | undefined {
  switch (sala) {
    case "nave-refugio": return "exploracion.objeto.reserva";
    case "colonia-exterior": return "exploracion.objeto.estacion";
    default: return undefined;
  }
}
