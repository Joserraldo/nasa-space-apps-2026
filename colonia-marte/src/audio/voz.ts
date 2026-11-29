/** Lectura en voz alta con speechSynthesis. Lee `data-voice-line` en el idioma elegido. */
import type { HablanteId } from "../game/hablantes";
import type { Idioma } from "../game/i18n";

/** Variación leve para distinguir personajes; no imita a nadie. */
const TIMBRES: Partial<Record<HablanteId, { tono: number; ritmo: number }>> = {
  iris: { tono: 1.35, ritmo: 0.95 },
  tess: { tono: 0.95, ritmo: 0.92 },
  nia: { tono: 1.1, ritmo: 0.9 },
  vera: { tono: 1.2, ritmo: 0.95 },
  teo: { tono: 0.85, ritmo: 0.9 },
  control: { tono: 0.9, ritmo: 0.88 },
};

export interface Sintesis {
  getVoices(): { lang: string; localService?: boolean; default?: boolean }[];
  speak(frase: SpeechSynthesisUtterance): void;
  cancel(): void;
}

/** La voz del navegador para el idioma: primero la local de en-US o es, luego cualquiera del idioma. */
export function elegirVoz<V extends { lang: string; localService?: boolean }>(voces: readonly V[], idioma: Idioma): V | null {
  const delIdioma = voces.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(idioma));
  const preferidas = idioma === "en" ? ["en-us"] : ["es-us", "es-419", "es-co", "es-mx", "es-es"];
  const puntos = (v: V) => {
    const i = preferidas.indexOf(v.lang.toLowerCase().replace("_", "-"));
    return (i < 0 ? 0 : preferidas.length - i) * 2 + (v.localService ? 1 : 0);
  };
  return [...delIdioma].sort((a, b) => puntos(b) - puntos(a))[0] ?? null;
}

export function crearVoz(opciones: {
  sintesis: Sintesis | null;
  crearFrase: (texto: string) => SpeechSynthesisUtterance;
  volumen: () => number;
  idioma: () => Idioma;
  /** Para bajar la música mientras habla. */
  alHablar: (hablando: boolean) => void;
  /**
   * Reproduce la grabación del texto; devuelve cómo callarla, o null si no hay.
   * `alFallar` avisa que el archivo no cargó o este navegador no sabe leerlo.
   */
  grabada?: (texto: string, idioma: Idioma, alTerminar: () => void, alFallar: () => void) => (() => void) | null;
}) {
  const { sintesis, crearFrase, volumen, idioma, alHablar, grabada } = opciones;
  let activa: SpeechSynthesisUtterance | null = null;
  let parar: (() => void) | null = null;
  let alCompletar: (() => void) | undefined;
  let turno = 0;
  let abierta = false;
  const completar = () => {
    const aviso = alCompletar;
    alCompletar = undefined;
    aviso?.();
  };
  const callar = () => {
    turno++;
    activa = null;
    parar?.();
    parar = null;
    sintesis?.cancel();
    alHablar(false);
    completar();
  };
  /** Lee con la voz del navegador. */
  function sintetizar(texto: string, lengua: Idioma, quien?: HablanteId | null): boolean {
    if (!sintesis) return false;
    const frase = crearFrase(texto);
    const voz = elegirVoz(sintesis.getVoices(), lengua);
    // Con la lista cargada y sin voz del idioma se deja solo el texto, en vez de leerlo mal.
    if (!voz && sintesis.getVoices().length) return false;
    if (voz) frase.voice = voz as SpeechSynthesisVoice;
    frase.lang = voz?.lang ?? (lengua === "es" ? "es-US" : "en-US");
    const timbre = (quien && TIMBRES[quien]) || { tono: 1, ritmo: 0.9 };
    frase.pitch = timbre.tono;
    frase.rate = timbre.ritmo;
    frase.volume = volumen();
    const terminar = () => { if (activa === frase) { activa = null; alHablar(false); completar(); } };
    frase.onend = terminar;
    frase.onerror = terminar;
    activa = frase;
    alHablar(true);
    sintesis.speak(frase);
    return true;
  }
  return {
    /** El primer toque del niño habilita la voz. */
    desbloquear() { abierta = true; },
    callar,
    /** Lee un texto y corta el anterior. Devuelve false si no se puede o la voz está apagada. */
    decir(texto: string, quien?: HablanteId | null, fin?: () => void): boolean {
      if (!abierta || !texto.trim() || volumen() <= 0) return false;
      callar();
      alCompletar = fin;
      const lengua = idioma();
      const mio = turno;
      parar = grabada?.(texto, lengua,
        () => { if (mio === turno) { parar = null; alHablar(false); completar(); } },
        () => { if (mio === turno) { parar = null; if (!sintetizar(texto, lengua, quien)) { alHablar(false); completar(); } } },
      ) ?? null;
      if (parar) { alHablar(true); return true; }
      if (sintetizar(texto, lengua, quien)) return true;
      completar();
      return false;
    },
  };
}

export type Voz = ReturnType<typeof crearVoz>;

export function leerRespuesta(voz: Voz, texto: string): Promise<void> {
  return new Promise(resolve => {
    // Algunos navegadores no notifican un error de síntesis.
    const limite = setTimeout(() => { voz.callar(); resolve(); }, 8000);
    const terminar = () => { clearTimeout(limite); resolve(); };
    if (!voz.decir(texto, null, terminar)) terminar();
  });
}

/** Texto de voz del elemento tocado: el `data-voice-line` más cercano. */
export function lineaDeVoz(destino: { closest(selector: string): { getAttribute(nombre: string): string | null } | null } | null): string | null {
  return destino?.closest("[data-voice-line]")?.getAttribute("data-voice-line") ?? null;
}

/**
 * Lee las líneas nuevas de diálogos y subtítulos; la lectura al tocar es opcional.
 * Devuelve la función que quita los escuchas.
 */
export function conectarVoz(raiz: HTMLElement, voz: Voz, leerBotones: () => boolean = () => false): () => void {
  const SOLAS = ".ui-crew-dialogue__line, [data-leer]";
  const dichas = new WeakMap<Element, string>();
  const tocar = (evento: Event) => {
    if (!leerBotones()) return;
    if ((evento.target as Element | null)?.closest("[data-lectura-gestionada]")) return;
    const texto = lineaDeVoz(evento.target as Element | null);
    if (texto) voz.decir(texto);
  };
  const revisar = () => {
    for (const nodo of raiz.querySelectorAll(SOLAS)) {
      const texto = nodo.getAttribute("data-voice-line");
      if (!texto || dichas.get(nodo) === texto) continue;
      dichas.set(nodo, texto);
      voz.decir(texto, nodo.closest("[data-hablante]")?.getAttribute("data-hablante") as HablanteId | undefined);
    }
  };
  const observador = new MutationObserver(revisar);
  observador.observe(raiz, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-voice-line"] });
  // En captura: se lee lo tocado antes de que el botón cambie la pantalla, y la línea nueva lo reemplaza.
  // Al revés, el nombre del botón cortaba lo que dice el personaje.
  raiz.addEventListener("click", tocar, true);
  revisar();
  return () => { observador.disconnect(); raiz.removeEventListener("click", tocar, true); voz.callar(); };
}
