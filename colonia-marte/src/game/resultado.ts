/**
 * Chapter result for the view (UI v2, carga-resultado): the earned patch, up to three collectible cards and the
 * way on. Cards are real: first the NASA facts the child met in this chapter, then the places of the mission map.
 */
import type { SettingsState } from "../ui/state/settings";
import type { ChapterResultState } from "../ui/organisms/chapter-result";
import { estadoHud, type EstadoJuego, type EstadoTarjeta } from "./adaptador";
import { datosGanados, urlLugar } from "./datos-aprendidos";
import { existe, traducir, type Idioma } from "./i18n";
import { CAPITULOS } from "./historia";
import { lugaresDeMision } from "./mapa-mision";

const MAX_CARTAS = 3;

type TextoUi = (clave: string, vars?: Record<string, string | number>) => string;

export function estadoResultado(
  juego: EstadoJuego, idioma: Idioma, ajustes: SettingsState, tarjeta: EstadoTarjeta, textoUi: TextoUi,
): ChapterResultState {
  const n = Math.max(1, juego.capitulo);
  const hechos = datosGanados(n, idioma).map(dato => ({ title: dato.titulo, picture: urlLugar(dato.imagen) }));
  const lugares = lugaresDeMision(n, idioma, juego.paso, true).reverse()
    .map(lugar => ({ title: lugar.titulo, picture: urlLugar(lugar.imagen) }));
  const claveSiguiente = `juego.capitulo.c${n + 1}`;
  // Las misiones extra también tienen nombre (c7 en adelante), pero no siguen al Final.
  const hayCapituloSiguiente = CAPITULOS.some(c => c.capitulo === n + 1) && existe(claveSiguiente, idioma);
  return {
    number: n,
    patch: estadoHud(juego, idioma, ajustes).chapter?.patch,
    poster: `/ui/v2/poster-${n >= 6 ? "final" : `c${n}`}.webp`,
    cards: [...hechos, ...lugares].slice(0, MAX_CARTAS),
    voiceLine: tarjeta.voiceLine,
    action: hayCapituloSiguiente
      ? textoUi("componente.resultado.seguir", { capitulo: traducir(idioma, claveSiguiente) })
      : tarjeta.accion.label,
  };
}
