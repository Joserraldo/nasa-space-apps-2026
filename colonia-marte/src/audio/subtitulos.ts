/**
 * Sonidos con texto, para quien no oye o juega sin volumen. Aquí van solo los datos: mostrarlos es de la interfaz.
 * Los textos están en `data/story/i18n/sonidos-*.json` y son un borrador que falta que revise María Paula.
 * Cada sonido se nombra por su archivo en `public/audio/efectos/`, sin la extensión.
 */

/** Pisadas y ambiente: no cuentan nada que haga falta saber. */
export const SIN_TEXTO: readonly string[] = [
  "antena/ruido-lazo", "invernadero/agua-canal-lazo", "invernadero/ventilador-lazo", "jezero/respiracion", "jezero/viento-lazo",
];

export const CON_TEXTO: readonly string[] = [
  "antena/tic",
  "antena/tono-lazo",
  "casa/entra",
  "casa/gira",
  "casa/llena",
  "casa/puerta",
  "casa/sopla",
  "casa/tela-cruje",
  "casa/tendida",
  "casa/vacia",
  "casa/aire-entra-lazo",
  "entrada/abre",
  "entrada/aspira",
  "entrada/cede",
  "entrada/cepilla",
  "entrada/deja",
  "entrada/entra",
  "entrada/iguala-presion",
  "entrada/pone-casco",
  "entrada/quita-casco",
  "entrada/puerta-cierra",
  "entrada/seguros-suelta",
  "entrada/silbido-valvula-lazo",
  "entrada/toma",
  "entrada/tope",
  "entrada/traba",
  "interfaz/aceptada",
  "interfaz/alerta",
  "interfaz/beneficio",
  "interfaz/boton",
  "interfaz/clic",
  "interfaz/confirmar",
  "interfaz/dano",
  "interfaz/gasto",
  "interfaz/iris",
  "interfaz/irisDanada",
  "interfaz/mapa",
  "interfaz/moduloInstalado",
  "interfaz/moduloOperativo",
  "interfaz/rechazada",
  "interfaz/recursoBajo",
  "interfaz/telemetriaEnviada",
  "interfaz/telemetriaRecibida",
  "invernadero/gota",
  "invernadero/bomba-filtro-tapado-lazo",
  "invernadero/bomba-lazo",
  "jezero/rafaga",
  "nave/atrapa",
  "nave/compuerta",
  "nave/faros",
  "nave/gota",
  "nave/grua",
  "nave/junta",
  "nave/llave",
  "nave/motor",
  "nave/pulso",
  "nave/suelta",
  "nave/tambores",
  "nave/tierra",
  "nave/toca",
  "nave/vuelta",
];

export const claveDeSonido = (sonido: string): string | null =>
  CON_TEXTO.includes(sonido) ? `colonia.sonido.${sonido.replace("/", ".")}` : null;
