export type Paso = "senal" | "mapa" | "ruta" | "viaje" | "luna" | "futuro" | "puente" | "pista" | "alerta";
export type Accion = "recuperar" | "marcar" | "enviar" | "seguir" | "otro" | "delta" | "saltar";

const pasos: Record<Paso, Partial<Record<Accion, Paso>>> = {
  senal: { recuperar: "mapa" },
  mapa: { marcar: "ruta" },
  ruta: { enviar: "viaje" },
  viaje: { seguir: "luna", saltar: "puente" },
  luna: { seguir: "futuro", saltar: "puente" },
  futuro: { seguir: "puente", saltar: "puente" },
  puente: { otro: "pista", delta: "alerta" },
  pista: { delta: "alerta" },
  alerta: {},
};

export function avanzar(paso: Paso, accion: Accion): Paso {
  return pasos[paso][accion] ?? paso;
}
