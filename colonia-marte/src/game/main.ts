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
import { grabacionDe } from "../audio/grabados";
import { crearMezclador } from "../audio/mezclador";
import { conectarVoz, leerRespuesta } from "../audio/voz";
import { createCrewDialogue, createHudReply } from "../ui/organisms/crew-dialogue";
import { createGameHud } from "../ui/organisms/game-hud";
import { createLanguageScreen } from "../ui/organisms/language-screen";
import { createPauseMenu } from "../ui/organisms/pause-menu";
import { createSettingsMenu } from "../ui/organisms/settings-menu";
import { createProfileStorage } from "../ui/state/profiles";
import { loadStartupSettings, resetProgress, saveSettings, SETTINGS_KEY, type SettingsState } from "../ui/state/settings";
import { estadoDialogo, estadoHud, estadoPausa, estadoTarjeta } from "./adaptador";
import { muestraNumeros } from "./dificultad";
import { crearEscenario3d } from "./escenario3d";
import { crearFondoNave, lugarDeNave } from "./fondo-nave";
import { preloadCanteen } from "../scenes/bespoke/canteen/props-loader";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, vistaDe, type Juego, type Plan,
} from "./flujo";
import { borrar, cargar, CLAVE_PARTIDA, guardar } from "./guardado";
import { hablante, type HablanteId } from "./hablantes";
import { mostrarInicio } from "./inicio";
import { idiomaDe, textosDeComponentes, traducir } from "./i18n";
import { cargarIntro, type EscenarioId } from "./intro";
import { crearMapaJezero } from "./jezero-map";
import { crearPantallaCarga } from "./carga";
import { mostrarAlerta, mostrarDato, mostrarSello } from "./avisos";
import { datoDeEscena, olvidarDatos, registrarDato, urlLugar } from "./datos-aprendidos";
import { estadoResultado } from "./resultado";
import { createChapterResult } from "../ui/organisms/chapter-result";
import { uiText } from "../ui/i18n";
import { esMisionCultivo } from "./motor";
import { SALAS } from "./salas";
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

  const intro = cargarIntro();
  const escenario = crearEscenario3d(lienzo);
  const fondoNave = crearFondoNave(lienzo, () => sinMovimiento());
  window.addEventListener("pagehide", () => {
    escenario.dispose();
    fondoNave.quitar();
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
        onResetProgress: () => { resetProgress(almacen); juego = null; },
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

  async function conCarga(id: EscenarioId, despues: () => void): Promise<void> {
    if (juego) {
      const vista = vistaDe(juego);
      limpiar();
      capa.append(crearPantallaCarga({
        capitulo: Math.max(1, vista.capitulo), lugar: t(SALAS[vista.sala].area), idioma: idiomaDe(ajustes),
        mision: textos()["componente.hud.capitulo"]?.replace("{n}", String(Math.max(1, vista.capitulo))) ?? "", cargando: t("juego.cargando"),
      }));
    } else aviso(t("juego.cargando"));
    try {
      // Deja pintar el aviso antes de preparar una escena nueva.
      await new Promise((listo) => setTimeout(listo, 30));
      await escenario.preparar(id);
      despues();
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
    fondoNave.quitar();
    const guardada = cargar(almacen);
    if (!guardada) void cargarNave().catch(error => console.warn("Ship preload failed", error));
    if (guardada?.fase==="escena" && escenaActual(guardada).id==="c3-despensa") anticiparComedor();
    // Si se borra el avance o cambia el idioma, la portada se vuelve a pintar.
    const ajustesMenu = crearAjustes((cambioIdioma) => {
      if (cambioIdioma || Boolean(cargar(almacen)) !== Boolean(guardada)) inicio();
    });
    mostrarInicio({
      capa, almacen, base: almacenBase, ajustes: () => ajustes, textos, ajustesMenu, salirDeMenu,
      reanudar: (partida) => { juego = partida; mostrar(); },
      nuevaPartida: () => {
        borrar(almacen);
        olvidarDatos();
        almacen.removeItem(CLAVE_BROTE);
        llegadaVista = false;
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
  function verMundo(vista: { root: HTMLElement; abrir: () => Promise<void>; parar: (si: boolean) => void; cerrar: () => void }, gestos: readonly Gesto[], repetir: () => void, sinEscena: () => void): { pausar: () => void } {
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
      alAjustes: () => ajustesMenu.open(),
      alSalir: () => { mezclador.pausar(false); inicio(); },
    });
    const pausar = () => { if (pausa.dialog.open || !vista.root.isConnected) return; vista.parar(true); mezclador.pausar(true); pausa.abrir(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape" && !pausa.dialog.open && !ajustesMenu.dialog.open) { e.preventDefault(); pausar(); } };
    const oculta = () => { if (document.hidden) pausar(); };
    window.addEventListener("keydown", tecla);
    document.addEventListener("visibilitychange", oculta);
    salir = () => {
      window.removeEventListener("keydown", tecla);
      document.removeEventListener("visibilitychange", oculta);
      vista.cerrar();
      pausa.cerrar();
    };
    capa.append(vista.root, pausa.dialog, ajustesMenu.dialog);
    vista.abrir().then(() => capa.querySelector(".juego__panel")?.remove(), error => {
      // Without the scene the story still goes on.
      console.warn("Living scene unavailable", error);
      if (vista.root.isConnected) sinEscena();
    });
    return { pausar };
  }

  /** Day one: the child wakes up floating in the ship. It ends with the first decision, already saved. */
  function verNave(): void {
    fondoNave.quitar();
    aviso(t("juego.cargando"));
    mezclador.musica("calma");
    const alarma = intro.tomas.find(toma => toma.id === "alarma"), decision = intro.tomas.find(toma => toma.decision)?.decision ?? [];
    const linea = (l: { hablante?: HablanteId | null; linea: string }) => ({ quien: l.hablante ?? "iris", nombre: hablante(l.hablante ?? "iris", idiomaDe(ajustes)).name, texto: t(l.linea) });
    const decidir = (id: string) => {
      juego = decidirEnIntro(juego!, id as Plan);
      guardar(almacen, juego);
      return [...intro.despues[id as Plan], ...intro.despues.cierre].map(linea);
    };
    const vista = nave({
      t, reducir: sinMovimiento(), decir: decirGrabada, clic: clicDeDialogo,
      ocurre: s => { if (s === "atrapa") mezclador.efecto("confirmar"); },
      alarma: () => { mezclador.musica("tension"); mezclador.efecto("alerta"); },
      nombre: quien => hablante(quien as HablanteId, idiomaDe(ajustes)).name,
      notaAlarma: [alarma?.explicacion && t(alarma.explicacion), alarma?.fuente && t(alarma.fuente.clave)].filter(Boolean).join(" "),
      planes: decision.map(d => ({ id: d.id, texto: t(d.texto) })),
      decidir,
      pausar: () => mundo.pausar(),
      terminar: () => mostrar(),
    });
    const mundo = verMundo(vista, ["mover", "girar", "tocar", "pausa"], verNave, () => { decidir(decision[0]?.id ?? "refugio"); mostrar(); });
  }

  /** Before the third chapter the colony is awake: the child arrives, sees the hangar and plants the sprout of the trip. */
  let llegadaVista = false;
  function verLlegada(): void {
    aviso(t("juego.cargando"));
    mezclador.musica("curiosa");
    const seguir = () => { llegadaVista = true; mostrar(); };
    const vista = llegada({
      t, reducir: sinMovimiento(), decir: decirGrabada, clic: clicDeDialogo,
      elegir: lugar => guardarBrote(almacen, lugar),
      pausar: () => mundo.pausar(),
      terminar: seguir,
    });
    const mundo = verMundo(vista, ["mover", "saltar", "tocar", "pausa"], verLlegada, seguir);
  }

  function errorDeCarga(error: unknown): void {
    console.error(error);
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
    if (!lugarDeNave(vistaDe(actual).sala)) {
      escenario.mostrar(sala.escenario, sala.ambiente);
      escenario.vista(sala.escenario);
    }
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
    if (datos.tipo === "inicio" && actual.capitulo === 0) {
      panel.append(crear("p", "juego__texto", t("juego.radiacion.explicacion")));
    }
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
    const datos = escenaActual(actual);
    if (datos.id==="c3-cosecha") anticiparComedor();
    const idioma = idiomaDe(ajustes);
    const sala = SALAS[datos.sala];
    // The first chapter happens inside the illustrated ship; the other rooms still use their own 3D.
    const enNave = lugarDeNave(datos.sala) !== null;
    if (!enNave) escenario.mostrar(sala.escenario, sala.ambiente);
    const explorar = !enNave && (sala.escenario === "canteen" || sala.escenario === "nw-15" || sala.escenario === "nw-13" || sala.escenario === "nw-02");
    let paseo: ReturnType<typeof escenario.explorar> | undefined;
    if (!conservarPose && !enNave) escenario.vista(sala.escenario);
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
      vista.interaction = { target: persona.name, action: t("juego.hablar"), voiceLine: `${t("juego.hablar")}: ${persona.name}.` };
    }

    /** El aviso de cierre llega después: así sabe a dónde ir. */
    let irAlMenu = false;
    let cambioIdiomaEnPausa = false;
    let dialogo: ReturnType<typeof createCrewDialogue> | undefined;
    const menu = createPauseMenu(estadoPausa(vistaDe(actual), idioma), (id) => {
      // El mapa de la misión (el del HUD) se abre encima de la pausa.
      if (id === "map") void hud.showMap(vista.missionMap!);
      if (id === "settings") ajustesMenu.open();
      if (id === "menu") { irAlMenu = true; menu.close(); }
    }, textos());
    // Con idioma nuevo se cierra la pausa para repintar toda la pantalla.
    const ajustesMenu = crearAjustes((cambioIdioma) => {
      if (cambioIdioma) cambioIdiomaEnPausa = true;
      if (cambioIdioma || !juego) menu.close();
    });
    menu.dialog.addEventListener("close", () => {
      mezclador.pausar(false);
      if (juego && !irAlMenu) {
        if (cambioIdiomaEnPausa) {
          cambioIdiomaEnPausa = false;
          limpiar();
          escena(dialogo?.page, false, explorar);
        } else {
          paseo?.activar(!dialogo);
        }
      } else inicio();
    });

    const usar = () => { if (!explorar || (paseo?.disponible && !paseo.usarObjeto())) hablar(); };
    const hud = createGameHud(vista, usar, () => {
      if (dialogo?.root.classList.contains("is-closing")) return;
      mezclador.pausar(true);
      paseo?.activar(false);
      menu.open();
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
      const leerBotones = actual.capitulo === 0 && ajustes.readAloud;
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
      boton(t("juego.pausa.menu"), "home", () => { borrar(almacen); juego = null; inicio(); }));
    capa.append(panel);
  }

  /** Pinta la pantalla que corresponde al estado actual, preparando antes su escenario. */
  function mostrar(foco = false, desde?: EscenarioId): void {
    const actual = juego!;
    guardar(almacen, actual);
    if (actual.fase === "tarjeta" && actual.capitulo === 2 && !llegadaVista && !leerBrote(almacen)) { limpiar(); escenario.ocultar(); verLlegada(); return; }
    const escenarioId = SALAS[vistaDe(actual).sala].escenario, lugar = lugarDeNave(vistaDe(actual).sala);
    const pintar = () => {
      limpiar();
      if (actual.fase === "tarjeta" || actual.fase === "resultado") tarjeta(foco);
      else if (actual.fase === "escena") escena(undefined, foco, desde === escenarioId && (escenarioId === "nw-15" || escenarioId === "nw-02" || escenarioId === "nw-13"));
      else terminado();
    };
    if (lugar) {
      escenario.ocultar();
      if (fondoNave.poner(lugar)) { pintar(); return; }
      aviso(t("juego.cargando"));
      fondoNave.cargar(lugar).then(pintar, errorDeCarga);
      return;
    }
    fondoNave.quitar();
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
