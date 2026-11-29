/**
 * Adaptador del motor a la vista: funciones puras `(estado, idioma, ajustes) -> estado de vista`.
 * Aquí se aplican las reglas para niños: sin números en Easy (R2), de 1 a 3 respuestas (R6) y una
 * línea de voz en todo (R1). La vista no importa nada del motor.
 */
import type { GameHudState } from "../ui/organisms/game-hud";
import type { CrewDialogueState, ReplyEffect } from "../ui/organisms/crew-dialogue";
import type { PauseMenuState } from "../ui/organisms/pause-menu";
import type { UIHudResourceParams } from "../ui/molecules/hud-molecules";
import type { SettingsState } from "../ui/state/settings";
import { muestraNumeros } from "./dificultad";
import { hablante, type HablanteId } from "./hablantes";
import type { MisionHistoria } from "./historia";
import { traducir, type Idioma, type Vars } from "./i18n";
import { dosisMaximaTripulacion, esMisionCultivo, resumenPartida, tormentaEnCurso, type BaseAiLevel, type EfectoOpcion, type GameState, type Resource } from "./motor";
import { SALAS, type SalaId } from "./salas";
import { fichaDeTormenta, lineaDeAviso, tormentaDeCapitulo, type CapituloVariable } from "./variedad";

/** Lo que el flujo del juego sabe y el motor no: capítulo, paso de la historia y sala. */
export interface EstadoJuego {
  capitulo: number;
  mision: MisionHistoria;
  partida: GameState;
  /** Número de paso de `mision.pasos` (1 a 8). */
  paso: number;
  sala: SalaId;
  lecturaEscudo?: true;
}

/** Un medidor en este nivel o menos se pinta como aviso (valor de juego, igual que en la vista). */
export const NIVEL_BAJO = 25;

const MEDIDORES: readonly { recurso: Resource; glyph: UIHudResourceParams["glyph"]; clave: string; tono: "Accent" | "Ink" }[] = [
  { recurso: "energia", glyph: "battery", clave: "juego.recurso.energia", tono: "Accent" },
  { recurso: "soporte_vital", glyph: "air", clave: "juego.recurso.aire", tono: "Accent" },
  { recurso: "blindaje", glyph: "shield", clave: "juego.recurso.escudo", tono: "Ink" },
];

/** El anillo de Iris se vacía a medida que ayuda menos. */
const ANILLO: Record<BaseAiLevel, number> = { tutorial: 1, pistas: 0.66, danada: 0.33, offline: 0 };

function pasoActual(juego: EstadoJuego) {
  const indice = Math.max(0, juego.mision.pasos.findIndex((p) => p.n === juego.paso));
  return { paso: juego.mision.pasos[indice]!, indice, total: juego.mision.pasos.length };
}

function textoPaso(juego: EstadoJuego, idioma: Idioma, ajustes: SettingsState): string {
  const { indice, total } = pasoActual(juego);
  const mision = juego.mision;
  if (!esMisionCultivo(mision)) {
    const turnos = Math.max(0, mision.fin.tickLimite - juego.partida.tick);
    if (juego.paso === 7 || turnos <= 4) {
      const clave = muestraNumeros(ajustes) ? "juego.plazo.turnos" : turnos <= 4 ? "juego.plazo.cerca" : "juego.plazo.voz";
      return traducir(idioma, clave, { n: turnos });
    }
  }
  if (muestraNumeros(ajustes)) return traducir(idioma, "juego.paso.numero", { n: indice + 1, total });
  const clave = indice === 0 ? "juego.paso.primero" : indice === total - 1 ? "juego.paso.ultimo" : "juego.paso.siguiente";
  return traducir(idioma, clave);
}

function dosimetro(juego: EstadoJuego, idioma: Idioma, ajustes: SettingsState): UIHudResourceParams[] {
  if (esMisionCultivo(juego.mision) || !juego.mision.limiteDosisMSv) return [];
  const dosis = dosisMaximaTripulacion(juego.partida);
  if (dosis === 0 && !tormentaEnCurso(juego.partida, juego.mision)) return [];
  const level = Math.min(1, dosis / juego.mision.limiteDosisMSv);
  const zona = level >= 0.8 ? "peligro" : level >= 0.5 ? "cuidado" : "seguro";
  const lectura = muestraNumeros(ajustes)
    ? ` · ${new Intl.NumberFormat(idioma, { maximumFractionDigits: 2 }).format(dosis)} mSv`
    : "";
  return [{
    glyph: "radiation", level, tone: zona === "seguro" ? "Accent" : zona === "cuidado" ? "Ink" : "Warning",
    label: `${traducir(idioma, `juego.dosis.${zona}`)}${lectura}`,
  }];
}

/** Approved mission patches (UI v2). Chapters without an approved patch show only the text seal. */
const PARCHES: Partial<Record<number, string>> = {
  2: "/ui/v2/parche-c2.webp", 3: "/ui/v2/parche-c3.webp", 4: "/ui/v2/parche-c4.webp", 5: "/ui/v2/parche-c5.webp",
};

export function estadoHud(juego: EstadoJuego, idioma: Idioma, ajustes: SettingsState): GameHudState {
  const t = (clave: string, vars?: Vars) => traducir(idioma, clave, vars);
  const sala = SALAS[juego.sala];
  const { paso, indice, total } = pasoActual(juego);
  const titulo = t(paso.tituloKey);
  const nombreSala = t(sala.nombre);
  const escudo = juego.partida.recursos.blindaje;
  const nivelEscudo = escudo < 45 ? "bajo" : escudo < 75 ? "medio" : "alto";
  const lectura = muestraNumeros(ajustes) ? t("juego.lectura.numero", { n: Math.round(escudo) }) : t(`juego.lectura.${nivelEscudo}`);
  const contraste = juego.capitulo === 2 && escudo < 100 ? "juego.lectura.error" : "juego.lectura.verificada";
  const objeto = juego.lecturaEscudo ? `${lectura} ${t(contraste)}` : t(sala.objeto);
  return {
    zone: { name: nombreSala, deck: t(sala.area), glyph: sala.glyph, voiceLine: t("juego.voz.zona", { sala: nombreSala }) },
    objective: { title: titulo, step: textoPaso(juego, idioma, ajustes), voiceLine: t("juego.voz.objetivo", { objetivo: titulo }),
    },
    progress: { current: indice + 1, total },
    status: {
      name: "Iris",
      role: t(`juego.iris.${juego.partida.iaBase}`),
      ringLevel: ANILLO[juego.partida.iaBase],
      resources: [...MEDIDORES.map(({ recurso, glyph, clave, tono }): UIHudResourceParams => {
        const valor = juego.partida.recursos[recurso];
        const nombre = t(recurso === "soporte_vital" && esMisionCultivo(juego.mision) ? "c3.recurso.reservas" : clave);
        return {
         glyph,
          label: muestraNumeros(ajustes) ? `${nombre} ${Math.round(valor)}` : nombre,
          level: Math.min(1, Math.max(0, valor / 100)),
          tone: valor <= NIVEL_BAJO ? "Warning" : tono,
        };
      }), ...dosimetro(juego, idioma, ajustes)],
    },
    minimap: { label: t(sala.area), heading: sala.rumbo },
    chapter: { number: Math.max(1, juego.capitulo), area: t(sala.area), patch: PARCHES[juego.capitulo] },
    interaction: { target: objeto, action: t("juego.usar"), voiceLine: t("juego.voz.usar", { objeto }) },
  };
}

export interface RespuestaGuion {
  id: string;
  /** Clave del texto. */
  texto: string;
  icono: CrewDialogueState["replies"][number]["glyph"];
  efectos?: readonly EfectoOpcion[];
}

export interface LineaGuion {
  hablante: HablanteId;
  /** Clave de la línea. */
  linea: string;
  respuestas: RespuestaGuion[];
}

export const MAX_RESPUESTAS = 3;

const AVISO_DE_TORMENTA: Record<string, CapituloVariable> = { "c1-aviso": "c1", "c2-aviso": "c2" };

/**
 * Avisos de Vera en C1 y C2: si la partida juega una tormenta distinta de la dorada (#476), la línea
 * y la fuente (nombre y enlace) cuentan esa tormenta real. Con la dorada, la escena queda igual (línea grabada).
 */
export function avisoDeTormenta<E extends LineaGuion & { id: string; fuente?: string; urlFuente?: string }>(
  escena: E, semilla: string | undefined, idioma: Idioma,
): { escena: E; vars?: Vars } {
  const capitulo = AVISO_DE_TORMENTA[escena.id];
  if (!capitulo || !semilla) return { escena };
  const aviso = lineaDeAviso(capitulo, semilla, idioma);
  if (!aviso) return { escena };
  const ficha = fichaDeTormenta(tormentaDeCapitulo(capitulo, semilla));
  // La fuente también cuenta esa tormenta: su nombre real del dataset y su página en DONKI.
  return { escena: { ...escena, linea: aviso.clave, ...(ficha && { fuente: ficha.tituloKey, urlFuente: ficha.url }) }, vars: aviso.vars };
}

function comparar(efectos: readonly EfectoOpcion[], idioma: Idioma, cifras: boolean): ReplyEffect[] {
  const t = (clave: string, vars?: Vars) => traducir(idioma, clave, vars);
  return efectos.flatMap(efecto => (["inmediato", "retrasado"] as const).flatMap(momento =>
    MEDIDORES.flatMap(({ recurso, glyph, clave }) => {
      const valor = efecto[momento]?.[recurso];
      if (!valor) return [];
      const cantidad = Math.abs(valor);
      const grado = cantidad <= 5 ? "poco" : cantidad <= 9 ? "algo" : "mucho";
      const detalle = cifras ? `${t(clave)} ${valor > 0 ? "+" : "−"}${cantidad}` :
        t(`juego.compara.${valor > 0 ? "gana" : "usa"}.${grado}`, {
          recursoKey: `juego.compara.${recurso}`,
          cantidadKey: `juego.compara.mucho.${recurso}`,
        });
      return [{
        glyph,
        shortLabel: t(recurso === "energia" ? "juego.compara.corto.energia" : clave),
        label: momento === "retrasado" ? t("juego.compara.luego", { detalle: detalle[0]!.toLowerCase() + detalle.slice(1) }) : detalle,
        direction: valor > 0 ? "gain" : "loss",
        timing: momento === "retrasado" ? "later" : "now",
        ...(cifras && { amount: cantidad }),
      }];
    })));
}

export function estadoDialogo(escena: LineaGuion, idioma: Idioma, vars?: Vars, cifras = false): CrewDialogueState {
  if (!escena.respuestas.length) throw new Error(`diálogo sin respuestas: ${escena.linea}`);
  const linea = traducir(idioma, escena.linea, vars);
  return {
    speaker: hablante(escena.hablante, idioma),
    line: linea,
    voiceLine: linea,
    replies: escena.respuestas.slice(0, MAX_RESPUESTAS).map((r) => {
      const texto = traducir(idioma, r.texto);
      return { id: r.id, label: texto, glyph: r.icono, voiceLine: texto,
        ...(r.efectos && { comparison: comparar(r.efectos, idioma, cifras) }) };
    }),
  };
}

function nombreCapitulo(juego: EstadoJuego, idioma: Idioma): string {
  return traducir(idioma, "juego.capitulo.linea", { n: juego.capitulo, tituloKey: `juego.capitulo.c${juego.capitulo}` });
}

export function estadoPausa(juego: EstadoJuego, idioma: Idioma): PauseMenuState {
  const t = (clave: string) => traducir(idioma, clave);
  const opcion = (id: string, glyph: PauseMenuState["items"][number]["glyph"]) => ({
    id, glyph, label: t(`juego.pausa.${id}`), voiceLine: t(`juego.pausa.${id}.voz`),
  });
  return {
    items: [opcion("resume", "play"), opcion("settings", "gear"), opcion("menu", "home")],
    mobileMap: opcion("map", "map"),
    chapter: nombreCapitulo(juego, idioma),
    objective: t(pasoActual(juego).paso.tituloKey),
    voiceLine: t("juego.pausa.voz"),
  };
}

/** Contenido de la tarjeta de inicio o fin de capítulo. La vista de la tarjeta está en curso. */
export interface EstadoTarjeta {
  tipo: "inicio" | "exito" | "fallo";
  capitulo: string;
  texto: string;
  consejo?: string;
  accion: { id: "empezar" | "seguir" | "repetir"; label: string; voiceLine: string };
  voiceLine: string;
}

/** Clave del motivo de una derrota, para explicar la causa sin tecnicismos. */
export function motivoDe(partida: GameState): string | null {
  const causa = resumenPartida(partida).causaTerminal?.descripcionKey;
  if (!causa) return null;
  const agotado = causa.startsWith("causa.recurso_agotado.") ? causa.slice("causa.recurso_agotado.".length) : null;
  return `juego.motivo.${agotado ?? (causa === "causa.limite_radiacion" ? "radiacion" : "plazo")}`;
}

export function estadoTarjeta(juego: EstadoJuego, idioma: Idioma): EstadoTarjeta {
  const resultado = juego.partida.resultado;
  const tipo = resultado === "en_curso" ? "inicio" : resultado;
  const id = tipo === "inicio" ? "empezar" : tipo === "exito" ? "seguir" : "repetir";
  const capitulo = nombreCapitulo(juego, idioma);
  const motivo = motivoDe(juego.partida);
  const clave = `juego.capitulo.c${juego.capitulo}.${tipo}`;
  const texto = juego.capitulo === 3 && tipo === "fallo"
    ? traducir(idioma, `${clave}.${juego.partida.recursos.energia === 0 ? "energia" : "soporte_vital"}`)
    : motivo ? `${traducir(idioma, motivo)} ${traducir(idioma, clave)}` : traducir(idioma, clave);
  const label = traducir(idioma, `juego.accion.${id}`);
  const consejo = motivo && juego.capitulo <= 2
    ? traducir(idioma, motivo.replace("juego.motivo.", "juego.consejo."))
    : undefined;
  return { tipo, capitulo, texto, consejo, accion: { id, label, voiceLine: label }, voiceLine: `${capitulo}. ${texto}` };
}
