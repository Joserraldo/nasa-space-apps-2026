/**
 * El juego completo (ruta /play). Solo pinta y escucha: las reglas están en flujo.ts y en el motor.
 * Usa los componentes de la vista sin editarlos.
 */
import "./juego.css";
import { comoJugar, seguirMando, type Gesto } from "../ui/organisms/como-jugar";
import { llegada } from "../ui/organisms/llegada";
import { cargarNave, nave } from "../ui/organisms/nave";
import { crearPausa } from "../ui/organisms/pausa";
import { CLAVE_BROTE, guardarBrote, leerBrote } from "../scenes/llegada/recorrido";
import { lineaDeIris } from "./iris-brote";
import type { Efecto } from "../audio/efectos";
import { grabacionDe } from "../audio/grabados";
import { crearMezclador } from "../audio/mezclador";
import { crearSonidoColonia } from "./sonido-colonia";
import { conectarVoz, leerRespuesta } from "../audio/voz";
import { createCrewDialogue, createHudReply } from "../ui/organisms/crew-dialogue";
import { createGameHud } from "../ui/organisms/game-hud";
import { createLanguageScreen } from "../ui/organisms/language-screen";
import { crearEspera } from "../ui/organisms/espera";
import { createSettingsMenu } from "../ui/organisms/settings-menu";
import { createProfileStorage } from "../ui/state/profiles";
import { loadStartupSettings, resetProgress, saveSettings, SETTINGS_KEY, type SettingsState } from "../ui/state/settings";
import { estadoDialogo, estadoHud, estadoTarjeta } from "./adaptador";
import { muestraNumeros } from "./dificultad";
import { iniciarMedidor, marcarEscena } from "./medidor";
import { crearEscenario3d } from "./escenario3d";
import { CLAVE_VIAJE, guardarViaje, leerViaje } from "../scenes/nave/viaje";
import { preloadCanteen } from "../scenes/bespoke/canteen/props-loader";
import {
  continuar, cerrarViaje, empezarCapitulo, enViaje, escenaActual, nuevoJuego, plantarColonia, reiniciar, responder, vistaDe, type Juego,
} from "./flujo";
import { borrar, cargar, CLAVE_PARTIDA, guardar } from "./guardado";
import { hablante, type HablanteId } from "./hablantes";
import { mostrarInicio } from "./inicio";
import { idiomaDe, textosDeComponentes, traducir } from "./i18n";
import type { EscenarioId } from "./intro";
import { crearMapaJezero } from "./jezero-map";
import { mostrarAlerta, mostrarDato, mostrarSello } from "./avisos";
import { datoDeEscena, olvidarDatos, registrarDato, urlLugar } from "./datos-aprendidos";
import { estadoResultado } from "./resultado";
import { createChapterResult } from "../ui/organisms/chapter-result";
import { uiText } from "../ui/i18n";
import { esMisionCultivo } from "./motor";
import { SALAS } from "./salas";
import { colonia, type LugarColonia } from "../ui/organisms/colonia";
import { tramoDe, type Tramo } from "../ui/organisms/colonia-ruta";
import { exterior } from "../ui/organisms/exterior";
import { borrarRecorrido, cargarRecorrido, guardarRecorrido } from "./guardado-recorrido";
import { avisar } from "./hechos-sala";
import { SITIO_IDS, type SitioId } from "../scenes/jezero/recorrido";
import type { SucesoJezero } from "../scenes/jezero/escena";
import "../ui/foundation/piel.css";

function almacenSeguro(): Storage {
  try { localStorage.getItem(SETTINGS_KEY); return localStorage; } catch {
    const datos = new Map<string, string>();
    return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v),
      removeItem: (k: string) => void datos.delete(k), key: (i: number) => [...datos.keys()][i] ?? null,
      get length() { return datos.size; }, clear: () => datos.clear() };
  }
}

function crear<K extends keyof HTMLElementTagNameMap>(tag: K, clase: string, texto?: string): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(tag);
  nodo.className = clase;
  if (texto !== undefined) {
    nodo.textContent = texto;
    nodo.dataset.voiceLine = texto;
  }
  return nodo;
}

export function mountJuego(): void {
  void iniciarMedidor();
  const almacenBase = almacenSeguro();
  // Each explorer has their own save slot; without an explorer the legacy key is untouched.
  const almacen = createProfileStorage(almacenBase, CLAVE_PARTIDA);
  const arranque = loadStartupSettings(almacen, location.search, navigator.languages);
  let ajustes = arranque.settings;
  let idiomaElegido = !arranque.chooseLanguage;
  const t = (clave: string, vars?: Parameters<typeof traducir>[2]) => traducir(idiomaDe(ajustes), clave, vars);
  /** Textos fijos de los componentes de la vista, en el idioma elegido. */
  const textos = () => textosDeComponentes(idiomaDe(ajustes));
  const textoUi = (clave: string, vars?: Record<string, string | number>) => uiText(textos())(clave, vars);

  const raiz = crear("div", "juego");
  const lienzo = crear("div", "juego__3d");
  lienzo.dataset.ui = "scene-3d";
  const velo = crear("div", "juego__velo");
  const capa = crear("div", "juego__capa");
  raiz.append(lienzo, velo, capa);
  document.getElementById("app")!.replaceChildren(raiz);

  const mezclador = crearMezclador(ajustes);
  conectarVoz(raiz, mezclador.voz, () => ajustes.readAloud);
  const desbloquear = () => { if (idiomaElegido) mezclador.desbloquear(); };
  raiz.addEventListener("pointerdown", desbloquear, { capture: true });
  raiz.addEventListener("keydown", desbloquear, { capture: true });
  document.addEventListener("visibilitychange", () => mezclador.ocultar(document.hidden));

  const escenario = crearEscenario3d(lienzo);
  window.addEventListener("pagehide", () => {
    escenario.dispose();
    mezclador.cerrar();
  }, { once: true });
  let juego: Juego | null = null;
  /** Detiene lo que esté corriendo en la pantalla actual. */
  let salir = () => {};
  let recursosBajos = new Set<string>();
  let tormentaAvisada = false;
  /** Real-data fact met in the scene just answered; its card shows once the next scene is painted. */
  let datoPendiente: ReturnType<typeof datoDeEscena> = null;

  function aplicarAjustes(): void {
    document.documentElement.classList.toggle("ui-big-text", ajustes.bigText);
    document.documentElement.classList.toggle("ui-reduced-motion", ajustes.reducedMotion);
    document.documentElement.lang = ajustes.language;
    raiz.dataset.joystickSide = ajustes.joystickSide;
    document.title = t("juego.titulo");
    mezclador.ajustar(ajustes);
  }

  function cambiarAjustes(nuevos: SettingsState): void {
    if (nuevos.language !== ajustes.language) mezclador.voz.callar();
    ajustes = nuevos;
    saveSettings(almacen, nuevos);
    aplicarAjustes();
  }

  /** Ajustes de la vista. `alCerrar` recibe si cambió el idioma, porque la pantalla debe repintarse. */
  function crearAjustes(alCerrar: (cambioIdioma: boolean) => void) {
    let idiomaAlAbrir = ajustes.language;
    let menu = construirMenu();
    function construirMenu() {
      return createSettingsMenu(ajustes, {
        onChange: (nuevos) => {
          const cambioIdioma = nuevos.language !== ajustes.language;
          cambiarAjustes(nuevos);
          if (cambioIdioma) {
            const anterior = menu.dialog;
            menu = construirMenu();
            anterior.replaceWith(menu.dialog);
            menu.open("language");
          }
        },
        onPreview: (canal) => mezclador.probar(canal),
        controles: () => comoJugar(["mover", "saltar", "tocar", "pausa"], t),
        // On the real store: the one of the explorer would leave the guest's things behind. And the pause it came from ends here.
        onResetProgress: () => { resetProgress(almacenBase); juego = null; mezclador.pausar(false); },
        onBack: () => {
          mezclador.detenerPrueba();
          alCerrar(ajustes.language !== idiomaAlAbrir);
        },
      }, textos());
    }
    return {
      get dialog() { return menu.dialog; },
      open: () => {
        idiomaAlAbrir = ajustes.language;
        menu.open();
      },
    };
  }

  function limpiar(): void {
    salir();
    salir = () => {};
    mezclador.voz.callar();
    velo.className = "juego__velo";
    capa.replaceChildren();
  }

  function boton(texto: string, icono: NonNullable<Parameters<typeof createHudReply>[0]>["glyph"], alTocar: () => void): HTMLButtonElement {
    const b = createHudReply({ label: texto, glyph: icono, voiceLine: texto });
    b.classList.add("juego__boton");
    b.addEventListener("click", alTocar);
    return b;
  }

  function panelDeAviso(texto: string): HTMLElement {
    const panel = crear("div", "juego__panel");
    panel.setAttribute("role", "status");
    panel.append(crear("p", "juego__texto", texto));
    return panel;
  }

  function aviso(texto: string): void {
    limpiar();
    capa.append(panelDeAviso(texto));
  }

  /** The wait covers the picture until the place behind is ready, and then fades: nothing blinks in between. */
  let espera: ReturnType<typeof crearEspera> | null = null;
  function esperar(clave: string): void {
    if (espera?.root.isConnected) return;
    espera = crearEspera(t(clave), sinMovimiento());
    raiz.append(espera.root);
  }
  const yaEsta = () => { const e = espera; espera = null; void e?.irse(); };

  async function conCarga(id: EscenarioId, despues: () => void): Promise<void> {
    esperar("juego.espera.marte");
    try {
      // Deja pintar la espera antes de preparar una escena nueva.
      await new Promise((listo) => setTimeout(listo, 60));
      await escenario.preparar(id);
      despues();
      requestAnimationFrame(() => requestAnimationFrame(yaEsta));
    } catch (error) { errorDeCarga(error); }
  }

  function anticiparComedor() {
    // Si falla la precarga, la entrada normal vuelve a pedir el recurso.
    void preloadCanteen().catch(error=>console.warn("Canteen preload failed",error));
  }

  function inicio(abrirCapitulos = false): void {
    limpiar();
    mezclador.musica("calma");
    escenario.ocultar();
    const guardada = cargar(almacen);
    if (!guardada || guardada.capitulo === 0) void cargarNave().catch(error => console.warn("Ship preload failed", error));
    if (guardada?.fase==="escena" && escenaActual(guardada).id==="c3-despensa") anticiparComedor();
    // Si se borra el avance o cambia el idioma, la portada se vuelve a pintar.
    const ajustesMenu = crearAjustes((cambioIdioma) => {
      if (cambioIdioma || Boolean(cargar(almacen)) !== Boolean(guardada)) inicio();
    });
    mostrarInicio({
      capa, almacen, base: almacenBase, ajustes: () => ajustes, textos, ajustesMenu, salirDeMenu,
      // Another explorer may be the one going on: what the last one skipped or saw is not theirs.
      reanudar: (partida) => { juego = partida; llegadaVista = exteriorSaltado = false; mostrar(); },
      nuevaPartida: () => {
        borrar(almacen);
        olvidarDatos();
        almacen.removeItem(CLAVE_BROTE);
        almacen.removeItem(CLAVE_VIAJE);
        llegadaVista = exteriorSaltado = false;
        juego = nuevoJuego(ajustes);
        verNave();
      },
      repintar: inicio,
      abrirCapitulos,
    });
  }

  async function salirDeMenu(dialog: HTMLDialogElement, siguiente: () => void): Promise<void> {
    if (!dialog.open) return;
    dialog.close();
    const fundido = dialog.getAnimations().find(
      animation => animation instanceof CSSTransition && animation.transitionProperty === "opacity",
    );
    if (fundido) await fundido.finished.catch(() => {});
    if (dialog.isConnected) siguiente();
  }

  const sinMovimiento = () => ajustes.reducedMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Only recorded voices speak here; without a recording the line is read on screen.
  const decirGrabada = (texto: string, quien = "iris") => { if (grabacionDe(texto, idiomaDe(ajustes))) mezclador.voz.decir(texto, quien as HablanteId); };

  /** Shows a living scene (ship or arrival) with its pause: Escape or the button stop the time and open the options. */
  function verMundo(vista: { root: HTMLElement; dialogos?: readonly HTMLElement[]; abrir: () => Promise<void>; parar: (si: boolean) => void; cerrar: () => void }, gestos: readonly Gesto[], repetir: () => void, sinEscena: () => void, alReiniciar: () => void): { pausar: () => void } {
    let idiomaNuevo = false;
    const ajustesMenu = crearAjustes((cambio) => {
      idiomaNuevo ||= cambio;
      if (!juego) { inicio(); return; }
      pausa.volverDeAjustes();
    });
    const pausa = crearPausa({
      t, gestos, clic: clicDeDialogo,
      // A new language repaints the scene from its start: its texts are already on the screen.
      alSeguir: () => { mezclador.pausar(false); if (idiomaNuevo) repetir(); else vista.parar(false); },
      alReiniciar: () => { mezclador.pausar(false); alReiniciar(); },
      alAjustes: () => ajustesMenu.open(),
      alSalir: () => { mezclador.pausar(false); inicio(); },
    });
    const pausar = () => { if (pausa.dialog.open || !vista.root.isConnected || vista.dialogos?.some(d => (d as HTMLDialogElement).open)) return; vista.parar(true); mezclador.pausar(true); pausa.abrir(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape" && !pausa.dialog.open && !ajustesMenu.dialog.open && !vista.dialogos?.some(d => (d as HTMLDialogElement).open)) { e.preventDefault(); pausar(); } };
    const oculta = () => { if (document.hidden) pausar(); };
    window.addEventListener("keydown", tecla);
    document.addEventListener("visibilitychange", oculta);
    salir = () => {
      window.removeEventListener("keydown", tecla);
      document.removeEventListener("visibilitychange", oculta);
      vista.cerrar();
      pausa.cerrar();
    };
    capa.append(vista.root, ...vista.dialogos ?? [], pausa.dialog, ajustesMenu.dialog);
    vista.abrir().then(yaEsta, error => {
      yaEsta();
      // Without the scene the story still goes on.
      console.warn("Living scene unavailable", error);
      if (vista.root.isConnected) sinEscena();
    });
    return { pausar };
  }

  /** Avisos de la nave que tienen su propio efecto (`src/audio/efectos.ts`); el resto reutiliza uno de la interfaz. */
  const SONIDOS_NAVE: ReadonlySet<string> = new Set(["toca", "vuelta", "atrapa", "gota", "junta", "suelta"]);

  /** First chapter: she wakes up floating and the ship is hers. It keeps what she did, and goes on where she left it. */
  /** Pisadas grabadas (public/audio/efectos/pasos): alternan cuatro variantes para que no suenen siempre igual. */
  let numeroPaso = 0;
  function siguientePaso(suelo: "Arena" | "Metal"): Efecto {
    numeroPaso = (numeroPaso + 1) % 4;
    return `paso${suelo}${numeroPaso + 1}` as Efecto;
  }

  function verNave(): void {
    marcarEscena("nave");
    limpiar();
    escenario.ocultar();
    esperar("juego.espera.nave");
    mezclador.musica("curiosa");
    const vista = nave({
      t, reducir: sinMovimiento(), decir: decirGrabada, clic: clicDeDialogo, viaje: leerViaje(almacen),
      guardar: viaje => { guardarViaje(almacen, viaje); juego = enViaje(juego!); guardar(almacen, juego); },
      ocurre: s => { if (SONIDOS_NAVE.has(s)) mezclador.efecto(s as Efecto); else if (s === "pone" || s === "rumbo") mezclador.efecto("confirmar"); else if (s === "agarra" || s === "despega") mezclador.efecto("clic"); else if (s === "bota") mezclador.efecto("confirmar"); else if (s === "abre") mezclador.efecto("moduloOperativo"); else if (s === "corre" || s === "paso") mezclador.efecto(siguientePaso("Metal")); else if (s === "mensaje") mezclador.efecto("telemetriaEnviada"); },
      clima: c => { mezclador.musica(c === "aviso" ? "tension" : "curiosa"); if (c === "aviso") mezclador.efecto("alerta"); },
      nombre: quien => hablante(quien as HablanteId, idiomaDe(ajustes)).name,
      pausar: () => mundo.pausar(),
      terminar: viaje => { guardarViaje(almacen, viaje); juego = cerrarViaje(juego!, viaje, ajustes); mostrar(); },
    });
    const empezarDeNuevo = () => { almacen.removeItem(CLAVE_VIAJE); juego = nuevoJuego(ajustes); borrar(almacen); verNave(); };
    const mundo = verMundo(vista, ["mover", "usar", "botas", "girar", "cuaderno", "pausa"], verNave, () => { juego = continuar({ ...juego!, fase: "resultado", partida: { ...juego!.partida, resultado: "exito" } }, ajustes); mostrar(); }, empezarDeNuevo);
  }

  /** Before the third chapter the colony is awake: the child arrives, sees the hangar and plants the sprout of the trip. */
  let llegadaVista = false;
  function verLlegada(): void {
    marcarEscena("llegada");
    limpiar();
    esperar("juego.espera.marte");
    mezclador.musica("curiosa");
    const seguir = () => { llegadaVista = true; mostrar(); };
    const vista = llegada({
      t, reducir: sinMovimiento(), decir: decirGrabada, clic: clicDeDialogo,
      ocurre: suceso => mezclador.efecto(suceso === "paso" ? siguientePaso("Arena") : suceso),
      elegir: lugar => guardarBrote(almacen, lugar),
      pausar: () => mundo.pausar(),
      terminar: seguir,
    });
    const mundo = verMundo(vista, ["mover", "saltar", "tocar", "pausa"], verLlegada, seguir, verLlegada);
  }

  /** Second chapter: the place for the colony is chosen outside, by testing the ground. Skipping it leaves the same choice on the old screens. */
  let exteriorSaltado = false;
  const SONIDOS_EXTERIOR: Partial<Record<SucesoJezero, Efecto>> = { paso: "paso", cae: "tierra", apoya: "suelta", abre: "llave", borde: "junta", clava: "tierra", abreAire: "vuelta", cruje: "toca", sopla: "suelta", tendida: "junta", llena: "moduloOperativo", gira: "llave", vacia: "vuelta", puerta: "compuerta" };
  function verExterior(): void {
    borrarRecorrido(almacen);
    marcarEscena("exterior");
    limpiar();
    escenario.ocultar();
    esperar("juego.espera.marte");
    mezclador.musica("curiosa");
    const vista = exterior({
      t, reducir: sinMovimiento(), decir: decirGrabada, clic: clicDeDialogo,
      numero: n => n.toLocaleString(idiomaDe(ajustes), { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      ocurre: s => { const e = SONIDOS_EXTERIOR[s]; if (e) mezclador.efecto(e); },
      pausar: () => mundo.pausar(),
      terminar: sitio => { if (sitio) juego = plantarColonia(juego!, sitio); else exteriorSaltado = true; mostrar(); },
    });
    const mundo = verMundo(vista, ["mover", "saltar", "usar", "pausa"], verExterior, () => { exteriorSaltado = true; mostrar(); }, verExterior);
  }

  /** The rest of chapter 2, walked, at whichever of the three places she chose; skipping it, or a place that cannot be drawn, leaves the same choices on the old screens. */
  const SONIDOS_COLONIA: Partial<Record<`${LugarColonia}.${string}`, Efecto>> = {
    "entrada.cierra": "compuerta", "entrada.abre": "compuerta", "entrada.traba": "llave", "entrada.suelta": "llave", "entrada.tope": "toca", "entrada.silba": "vuelta", "entrada.iguala": "junta", "entrada.cepilla": "toca", "entrada.quitaCasco": "junta", "entrada.poneCasco": "llave", "entrada.tunel": "compuerta",
    "afuera.manivela": "vuelta", "afuera.abierto": "moduloInstalado", "afuera.escobilla": "toca", "afuera.barrido": "junta", "afuera.enlace": "telemetriaRecibida", "afuera.gira": "llave", "afuera.vacia": "vuelta", "afuera.puerta": "compuerta", "afuera.cae": "tierra",
    "refugio.engancha": "llave", "refugio.abre": "vuelta", "refugio.llena": "junta", "refugio.traba": "compuerta", "refugio.destraba": "llave",
  };
  function tramoColonia(j: Juego): Tramo | null { return j.fase === "escena" && !exteriorSaltado && SITIO_IDS.includes(j.colonia?.sitio as SitioId) ? tramoDe(escenaActual(j).id) : null; }
  function verColonia(desde: Tramo): void {
    marcarEscena("exterior");
    limpiar();
    escenario.ocultar();
    esperar("juego.espera.marte");
    mezclador.musica("curiosa");
    const otra = () => { const d = tramoColonia(juego!); if (d) verColonia(d); else mostrar(); };
    // Where she was the other day, if the story is still there.
    const de = () => ({ escena: escenaActual(juego!).id, sitio: juego!.colonia!.sitio! }), retoma = cargarRecorrido(almacen, de());
    const sonido = crearSonidoColonia(mezclador, (lugar, s) => { const e = s === "paso" ? siguientePaso(lugar === "afuera" ? "Arena" : "Metal") : SONIDOS_COLONIA[`${lugar}.${s}`]; if (e) mezclador.efecto(e); });
    const vista = colonia({
      t, desde: retoma?.tramo ?? desde, retoma, recordar: r => { if (juego?.fase === "escena" && juego.colonia?.sitio) guardarRecorrido(almacen, de(), r); },
      sitio: juego!.colonia!.sitio as SitioId, reducir: sinMovimiento(), decir: decirGrabada, clic: clicDeDialogo,
      nombre: quien => hablante(quien as HablanteId, idiomaDe(ajustes)).name,
      ocurre: sonido.ocurre, entra: sonido.entra, cuadro: sonido.cuadro,
      clima: c => { mezclador.musica(c === "aviso" ? "tension" : "curiosa"); if (c === "aviso") mezclador.efecto("alerta"); },
      avisar: hecho => { const r = avisar(juego!, hecho); juego = r.juego; guardar(almacen, juego); r.sonidos.forEach(e => mezclador.efecto(e)); return { sigue: juego.fase === "escena", falta: r.estado === "no-alcanza" }; },
      pausar: () => mundo.pausar(),
      terminar: hecho => { if (!hecho) exteriorSaltado = true; mostrar(); borrarRecorrido(almacen); },
    });
    const mundo = verMundo(vista, ["mover", "saltar", "usar", "pausa"], otra, () => { exteriorSaltado = true; mostrar(); }, () => { limpiar(); borrarRecorrido(almacen); otra(); });
  }

  function errorDeCarga(error: unknown): void {
    console.error(error);
    yaEsta();
    aviso(t("juego.error"));
  }

  function clicDeDialogo(): void {
    mezclador.voz.callar();
    mezclador.efecto("clic");
  }

  function tarjeta(foco = false): void {
    const actual = juego!;
    datoPendiente = null;
    const datos = estadoTarjeta(vistaDe(actual), idiomaDe(ajustes));
    const sala = SALAS[vistaDe(actual).sala];
    escenario.mostrar(sala.escenario, sala.ambiente);
    escenario.vista(sala.escenario);
    mezclador.musica(datos.tipo === "inicio" ? "curiosa" : "final");
    if (datos.tipo === "exito") {
      const resultado = createChapterResult(
        estadoResultado(vistaDe(actual), idiomaDe(ajustes), ajustes, datos, uiText(textos())),
        {
          onNext: () => { mezclador.voz.callar(); juego = continuar(actual, ajustes); mostrar(); },
          // "Chapters": keep the won chapter's progress and open the chapters menu (result mockup, left button).
          onChapters: () => {
            mezclador.voz.callar();
            juego = continuar(actual, ajustes);
            guardar(almacen, juego);
            inicio(true);
          },
        }, textos());
      capa.append(resultado.root);
      if (foco) resultado.heading.focus();
      return;
    }
    const panel = crear("div", `juego__panel juego__panel--tarjeta juego__panel--${datos.tipo}`);
    const n = Math.max(1, vistaDe(actual).capitulo);
    if (datos.tipo === "inicio") {
      const poster = crear("img", "juego__poster") as HTMLImageElement;
      poster.src = `/ui/v2/poster-${n >= 6 ? "final" : `c${n}`}.webp`;
      poster.alt = "";
      poster.decoding = "async";
      panel.append(poster);
    }
    const titulo = crear("h1", "juego__titulo", datos.capitulo);
    panel.append(titulo);
    const texto = crear("p", "juego__texto", datos.texto);
    texto.dataset.voiceLine = datos.voiceLine;
    texto.dataset.leer = "";
    panel.append(texto);
    if (datos.consejo) panel.append(crear("p", "juego__texto", datos.consejo));
    panel.append(boton(datos.accion.label, datos.tipo === "fallo" ? "back" : "next", () => {
      mezclador.voz.callar();
      juego = datos.tipo === "inicio" ? empezarCapitulo(actual) : continuar(actual, ajustes);
      mostrar();
    }));
    capa.append(panel);
    if (foco) { titulo.tabIndex = -1; titulo.focus(); }
  }

  function escena(paginaDialogo?: number, foco = false, conservarPose = false): void {
    const actual = juego!;
    const base = escenaActual(actual);
    // S1: Iris nombra el lugar donde se plantó el brote (iris-brote.ts).
    const datos = { ...base, linea: lineaDeIris(base.id, base.linea, leerBrote(almacen)) };
    if (datos.id==="c3-cosecha") anticiparComedor();
    const idioma = idiomaDe(ajustes);
    const sala = SALAS[datos.sala];
    escenario.mostrar(sala.escenario, sala.ambiente);
    const explorar = (sala.escenario === "canteen" || sala.escenario === "nw-15" || sala.escenario === "nw-13" || sala.escenario === "nw-02");
    let paseo: ReturnType<typeof escenario.explorar> | undefined;
    if (!conservarPose) escenario.vista(sala.escenario);
    const estado = vistaDe(actual);
    const { mision } = estado;
    const tormenta = !esMisionCultivo(mision) && actual.partida.tick >= mision.tickTormenta && datos.paso >= 5 && datos.paso <= 6;
    mezclador.musica(tormenta ? "tension" : "curiosa");
    if (tormenta) velo.className = "juego__velo juego__velo--alerta";

    if (actual.colonia?.cultivo) escenario.mostrarCultivo(actual.colonia.cultivo);
    const actualizarDespensa = (estadoJuego: Juego, stored: boolean) => {
      escenario.mostrarDespensa({
        energy: estadoJuego.partida.recursos.energia,
        reserves: estadoJuego.partida.recursos.soporte_vital,
        stored, powerLabel: t("c3.panel.energia"), reserveLabel: t("c3.panel.reservas"),
        action: t(stored ? "c3.panel.guardada" : "c3.accion.guardar"),
      });
    };
    if (sala.escenario === "canteen") actualizarDespensa(actual, false);
    const vista = estadoHud(estado, idioma, ajustes);
    const bajos = (vista.status.resources ?? []).filter(r => r.tone === "Warning" && r.glyph !== "radiation").map(r => r.glyph);
    const nuevoBajo = bajos.find(g => !recursosBajos.has(g));
    recursosBajos = new Set(bajos);
    if (datos.sala === "colonia-mapa" && actual.colonia?.sitio) {
      vista.zone.deck = t(`historia.sitio.${actual.colonia.sitio}`);
      vista.minimap.label = vista.zone.deck;
    }
    const persona = hablante(datos.hablante, idioma);
    // El niño toca para hablar: antes de hacerlo ve los medidores y el objetivo.
    if (!explorar && !esMisionCultivo(mision) && !estado.lecturaEscudo) {
      vista.interaction = { target: t("juego.hablar.con", { quien: persona.name }), action: "", voiceLine: `${t("juego.hablar")}: ${persona.name}.` };
    }

    let cambioIdiomaEnPausa = false;
    let dialogo: ReturnType<typeof createCrewDialogue> | undefined;
    // The same pause as in the living scenes: one style, and beginning again is always there.
    const menu = crearPausa({
      t, gestos: explorar ? ["mover", "tocar", "pausa"] : ["tocar", "pausa"], clic: clicDeDialogo,
      alSeguir: volver,
      alReiniciar: () => { mezclador.pausar(false); juego = reiniciar(actual, ajustes); if (juego.capitulo === 1) exteriorSaltado = false; if (juego.capitulo === 2) { llegadaVista = false; almacen.removeItem(CLAVE_BROTE); } mostrar(); },
      alAjustes: () => ajustesMenu.open(),
      alSalir: () => { mezclador.pausar(false); inicio(); },
    });
    const ajustesMenu = crearAjustes((cambioIdioma) => {
      if (cambioIdioma) cambioIdiomaEnPausa = true;
      if (!juego) { inicio(); return; }
      menu.volverDeAjustes();
    });
    function volver(): void {
      mezclador.pausar(false);
      // Con idioma nuevo se repinta toda la pantalla.
      if (cambioIdiomaEnPausa) { cambioIdiomaEnPausa = false; limpiar(); escena(dialogo?.page, false, explorar); }
      else paseo?.activar(!dialogo);
    }

    const usar = () => { if (!explorar || (paseo?.disponible && !paseo.usarObjeto())) hablar(); };
    const hud = createGameHud(vista, usar, () => {
      if (dialogo?.root.classList.contains("is-closing")) return;
      mezclador.pausar(true);
      paseo?.activar(false);
      menu.abrir();
    }, textos(), (linea) => mezclador.voz.decir(linea),
    datos.id === "c2-ruta" || datos.id === "c2-sitio" ? crearMapaJezero(t) : undefined,
    (abierto) => {
      lienzo.classList.toggle("juego__3d--mapa", abierto);
      paseo?.activar(!abierto && !dialogo && !menu.dialog.open);
    });
    capa.append(hud.layer, menu.dialog, ajustesMenu.dialog);
    const transporte=datos.id==="c3-despensa" && actual.entregaEnMesa!==true;
    function indicar(title:string){
      hud.update({objective:{...vista.objective,title,voiceLine:title}});
    }
    if(transporte)indicar(t("c3.empujar"));
    if (explorar) {
      paseo = escenario.explorar(
        sala.escenario,
        hud.layer,
        punto => {
          if((sala.escenario==="canteen"||datos.id==="c3-cosecha") && punto){
            const target=punto.label;
            hud.update({interaction:target?{target,action:"E",voiceLine:target}:vista.interaction});
          }
          hud.placeInteraction(punto);
        },
        usar,
        conservarPose,
        sala.escenario === "nw-15"
          ? { sceneId: datos.id, stormActive: tormenta, advanceScene: () => hablar() }
          : undefined,
        datos.id==="c3-cosecha"||datos.id==="c3-despensa" ? {
          empujar:transporte?t("c3.empujar"):undefined,
          volver:t(datos.id==="c3-cosecha"?"c3.volver.planta":"c3.volver.caja"),
          reducir:ajustes.reducedMotion||matchMedia("(prefers-reduced-motion: reduce)").matches,
          avanzar:()=>indicar(t("c3.camino")),
          llegar:()=>{
            actual.entregaEnMesa=true;
            guardar(almacen,actual);
            hud.update({objective:vista.objective});
          },
        }:undefined,
      );
    }
    // Los diálogos nativos van junto al HUD y se quitan al cambiar de pantalla.
    salir = () => {
      lienzo.classList.remove("juego__3d--mapa");
      paseo?.dispose();
      hud.dispose();
      menu.dialog.remove(); ajustesMenu.dialog.remove();
    };
    requestAnimationFrame(() => {
      if (!explorar && foco && hud.layer.isConnected) hud.focusInteraction();
    });
    if (paginaDialogo !== undefined) hablar(paginaDialogo);
    if (nuevoBajo && datos.id !== "c3-despensa") {
      const recurso = vista.status.resources?.find(r => r.glyph === nuevoBajo);
      if (recurso) {
        const fila = [...capa.querySelectorAll('[data-ui="vital"].is-alert')]
          .find(nodo => nodo.querySelector(".ui-round-hud__vital-name")?.textContent === recurso.label);
        mostrarAlerta(capa, t("juego.aviso.bajo", { recurso: recurso.label.replace(/\s\d+$/, "") }),
          textoUi(`componente.aviso.accion.${recurso.glyph}`),
          { glyph: recurso.glyph, medidor: { fila: fila ?? null, palabra: textoUi("componente.aviso.aqui") } });
      }
    } else if (tormenta && !tormentaAvisada) {
      tormentaAvisada = true;
      mostrarAlerta(capa, textoUi("componente.aviso.tormenta"), textoUi("componente.aviso.tormenta.accion"), { glyph: "radiation" });
    }
    if (!tormenta) tormentaAvisada = false;
    const dato = datoPendiente;
    datoPendiente = null;
    if (dato) {
      window.setTimeout(function pintarDato() {
        if (!hud.layer.isConnected) return;
        // The "well done" stamp goes first; the fact card waits until it has left.
        if (capa.querySelector(".ui-notice--stamp")) { window.setTimeout(pintarDato, 400); return; }
        mostrarDato(capa, {
          over: textoUi("componente.aviso.dato.sobre"), title: dato.titulo, body: dato.fuente,
          picture: urlLugar(dato.imagen), patch: vista.chapter?.patch,
          count: textoUi("componente.aviso.dato.cuenta", { n: dato.n, total: dato.total }),
          keep: textoUi("componente.aviso.dato.guardar"),
        });
      }, 700);
    }

    function hablar(initialPage = 0): void {
      if (dialogo) return;
      paseo?.activar(false);
      const estadoDialogoActual = estadoDialogo(datos, idioma, undefined, muestraNumeros(ajustes));
      if(datos.id==="c3-cosecha"||datos.id==="c3-controles"){
        for(const reply of estadoDialogoActual.replies){
          if(!["cosechar","regar-otra-vez","otro-ciclo"].includes(reply.id))continue;
          const label=t(`c3.efecto.${reply.id}`);
          reply.comparison=[{glyph:reply.id==="otro-ciclo"?"battery":"air",label,shortLabel:label,
            direction:reply.id==="cosechar"?"gain":"loss",timing:"now"}];
        }
      }
      const leerBotones = false;
      const compactEffects = datos.id === "c1-modulo1" || datos.id === "c1-modulo2";
      let confirmando = false;
      dialogo = createCrewDialogue(estadoDialogoActual, async (id, evento) => {
        if (confirmando) return;
        const paso = responder(juego!, id);
        if (paso.rechazada) return;
        confirmando = true;
        const respuesta = estadoDialogoActual.replies.find(r => r.id === id);
        if (leerBotones && respuesta) await leerRespuesta(mezclador.voz, respuesta.voiceLine);
        if (!dialogo?.root.isConnected || juego !== actual) return;
        if (datos.id === "c2-satelite") mezclador.efecto("mapa");
        paso.sonidos.forEach((s) => mezclador.efecto(s));
        if (compactEffects) await dialogo.close();
        if (!dialogo.root.isConnected || juego !== actual) return;
        const objetivoCumplido = paso.sonidos.includes("confirmar") && paso.juego.partida.resultado === "en_curso";
        const tituloCumplido = vista.objective.title ?? "";
        juego = paso.juego;
        if (datos.id === "c3-despensa" && id === "guardar" && juego.partida.resultado === "exito") {
          guardar(almacen,juego);
          await dialogo.close();
          if (juego !== paso.juego) return;
          dialogo.root.remove();
          hud.setMode("explore");
          actualizarDespensa(juego, true);
          indicar(t("c3.entregada"));
          await new Promise(resolve => setTimeout(resolve, ajustes.reducedMotion?850:2350));
          if (juego !== paso.juego) return;
        }
        const datoVisto = datoDeEscena(datos, estado.capitulo, idioma);
        if (datoVisto) registrarDato(estado.capitulo, datoVisto.id);
        datoPendiente = datoVisto;
        // Mission won: the map opens with every place done before the result card (María Paula, 2026-11-29).
        if (paso.juego.partida.resultado === "exito") {
          await hud.showMap(estadoHud(vistaDe(paso.juego), idioma, ajustes).missionMap!);
        }
        if (juego !== paso.juego) return;
        mostrar(evento.detail === 0, explorar ? sala.escenario : undefined);
        if (objetivoCumplido) mostrarSello(capa, t("juego.aviso.bien"), tituloCumplido);
      }, textos(), { initialPage, managesReplyAudio: leerBotones, compactEffects, onNextPage: clicDeDialogo,
        laterLabel: compactEffects ? t("juego.compara.despues") : undefined,
        source: datos.id.startsWith("c2-") && datos.fuente ? t("c2.nasa.tarjeta") : undefined,
        onReplay: (linea) => { if (!confirmando) mezclador.voz.decir(linea, datos.hablante); } });
      dialogo.root.dataset.hablante = datos.hablante;
      hud.setMode("dialogue");
      hud.layer.append(dialogo.root);
      if (estado.lecturaEscudo) hud.layer.append(crear("p", "juego__fuente", `◈ ${vista.interaction.target}`));
      if (datos.fuente && !datos.id.startsWith("c2-")) {
        const nota = crear("p", "juego__fuente", `${t("juego.noEnVivo")}: `);
        if (datos.urlFuente) {
          const enlace = crear("a", "", t(datos.fuente));
          enlace.href = datos.urlFuente;
          nota.append(enlace);
        } else nota.append(t(datos.fuente));
        hud.layer.append(nota);
      }
      dialogo.focusFirstReply();
    }
  }

  function terminado(): void {
    mezclador.musica("final");
    const panel = crear("div", "juego__panel");
    panel.append(crear("h1", "juego__titulo", t("juego.terminado")), crear("p", "juego__texto", t("juego.terminado.mas")),
      boton(t("juego.pausa.menu"), "home", () => { juego = null; inicio(); }));
    capa.append(panel);
  }

  /** Pinta la pantalla que corresponde al estado actual, preparando antes su escenario. */
  function mostrar(foco = false, desde?: EscenarioId): void {
    const actual = juego!;
    guardar(almacen, actual);
    if (actual.capitulo === 0 && actual.fase !== "terminado") { if (actual.fase === "resultado") { juego = continuar(actual, ajustes); mostrar(foco); } else verNave(); return; }
    if (actual.fase === "tarjeta" && actual.capitulo === 2 && !llegadaVista && !leerBrote(almacen)) { limpiar(); escenario.ocultar(); verLlegada(); return; }
    if (actual.fase === "escena" && !exteriorSaltado && escenaActual(actual).id === "c2-satelite") { verExterior(); return; }
    const tramo = tramoColonia(actual); if (tramo) { verColonia(tramo); return; }
    const escenarioId = SALAS[vistaDe(actual).sala].escenario;
    const pintar = () => {
      limpiar();
      if (actual.fase === "tarjeta" || actual.fase === "resultado") tarjeta(foco);
      else if (actual.fase === "escena") escena(undefined, foco, desde === escenarioId && (escenarioId === "nw-15" || escenarioId === "nw-02" || escenarioId === "nw-13"));
      else terminado();
    };
    if (escenario.estaListo(escenarioId)) pintar();
    else void conCarga(escenarioId, pintar);
  }

  seguirMando();
  aplicarAjustes();
  if (idiomaElegido) inicio();
  else {
    const { dialog } = createLanguageScreen(ajustes.language, language => {
      cambiarAjustes({ ...ajustes, language });
      idiomaElegido = true;
      desbloquear();
      void salirDeMenu(dialog, inicio);
    });
    capa.append(dialog);
    dialog.showModal();
  }
}
