/**
 * El juego completo (ruta /play). Solo pinta y escucha: las reglas están en flujo.ts y en el motor.
 * Usa los componentes de la vista sin editarlos.
 */
import "./juego.css";
import { Vector3 } from "three";
import { Explorador, montarExploracion } from "./exploracion";
import { objetivoFisico, zonaDeSala } from "./zonas-explorables";
import { updateBridgeScreens } from "../materials/screens";
import { cargarTraslado, guardarTraslado, nuevoTraslado, salidaDeSala, siguienteMarca, type TrasladoSala } from "./recorrido-salas";
import { crearMezclador } from "../audio/mezclador";
import { conectarVoz, leerRespuesta } from "../audio/voz";
import { isChapterId, type ChapterId } from "../ui/content/chapters";
import type { UILanguage } from "../ui/i18n";
import { createHudMinimap } from "../ui/molecules/hud-molecules";
import { createCrewDialogue, createHudReply } from "../ui/organisms/crew-dialogue";
import { createGameHud } from "../ui/organisms/game-hud";
import { createIllustratedIntro } from "../ui/organisms/illustrated-intro";
import { createLanguageScreen } from "../ui/organisms/language-screen";
import { createMainMenu } from "../ui/organisms/main-menu";
import { createPauseMenu } from "../ui/organisms/pause-menu";
import { createSettingsMenu } from "../ui/organisms/settings-menu";
import { loadStartupSettings, resetProgress, saveSettings, SETTINGS_KEY, type SettingsState } from "../ui/state/settings";
import { estadoDialogo, estadoHud, estadoPausa, estadoTarjeta } from "./adaptador";
import { muestraNumeros } from "./dificultad";
import { crearEscenario3d } from "./escenario3d";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, vistaDe, type Juego, type Plan,
} from "./flujo";
import { borrar, cargar, guardar } from "./guardado";
import { hablante } from "./hablantes";
import { idiomaDe, textosDeComponentes, traducir } from "./i18n";
import { cargarIntro, type EscenarioId, type LineaIntro } from "./intro";
import { crearAvanceIntro, crearSecuenciaIlustrada, siguienteLinea } from "./intro-ilustrada";
import { crearMapaJezero } from "./jezero-map";
import { crearPantallaCarga } from "./carga";
import { esMisionCultivo } from "./motor";
import { SALAS } from "./salas";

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
  const almacen = almacenSeguro();
  const arranque = loadStartupSettings(almacen, location.search, navigator.languages);
  let ajustes = arranque.settings;
  let idiomaElegido = !arranque.chooseLanguage;
  const t = (clave: string) => traducir(idiomaDe(ajustes), clave);
  /** Textos fijos de los componentes de la vista, en el idioma elegido. */
  const textos = () => textosDeComponentes(idiomaDe(ajustes));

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
  let juego: Juego | null = null;
  const parametros = new URLSearchParams(location.search);
  const probarExploracion = parametros.get("explorar") === "1";
  const diagnosticoExploracion = probarExploracion && parametros.get("diagnostico") === "1";
  let explorador: Explorador | undefined;
  let traslado: TrasladoSala | undefined;
  const sello = (g: Juego) => `${g.capitulo}:${g.intento}:${g.partida.seed}:${g.partida.tick}`;
  const cambiarTraslado = (valor?: TrasladoSala) => {
    traslado = valor;
    guardarTraslado(almacen, valor);
  };
  /** Detiene lo que esté corriendo en la pantalla actual. */
  let salir = () => {};

  function aplicarAjustes(): void {
    document.documentElement.classList.toggle("ui-big-text", ajustes.bigText);
    document.documentElement.lang = ajustes.language;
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
            menu.open("play");
          }
        },
        onPreview: (canal) => mezclador.probar(canal),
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

  function inicio(enfocarIdioma?: UILanguage): void {
    limpiar();
    explorador = undefined;
    mezclador.musica("calma");
    escenario.ocultar();
    const guardada = cargar(almacen);
    // Si se borra el avance o cambia el idioma, la portada se vuelve a pintar.
    const ajustesMenu = crearAjustes((cambioIdioma) => {
      if (cambioIdioma || Boolean(cargar(almacen)) !== Boolean(guardada)) inicio();
    });
    const portada = createMainMenu(guardada ? capituloDe(guardada) : undefined, {
      onContinue: () => void salirDeMenu(portada.dialog, () => {
        juego = guardada;
        if (probarExploracion && juego?.fase === "escena") {
          const destino = escenaActual(juego);
          traslado = cargarTraslado(almacen, destino.sala, destino.id, sello(juego));
        } else traslado = undefined;
        mostrar();
      }),
      onNewGame: () => void salirDeMenu(portada.dialog, () => {
        borrar(almacen);
        cambiarTraslado();
        juego = nuevoJuego(ajustes);
        verIntro();
      }),
      onSettings: () => ajustesMenu.open(),
      language: { current: ajustes.language, onChange: language => {
        cambiarAjustes({ ...ajustes, language });
        inicio(language);
      } },
    }, textos());
    if (enfocarIdioma) portada.dialog.classList.add("ui-menu-screen--locale-change");
    capa.append(portada.dialog, ajustesMenu.dialog);
    portada.dialog.showModal();
    if (enfocarIdioma) portada.dialog.querySelector<HTMLElement>(`.ui-main-menu__language-option[lang="${enfocarIdioma}"]`)?.focus();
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

  function capituloDe(partida: Juego): ChapterId {
    const id = `C${vistaDe(partida).capitulo}`;
    return isChapterId(id) ? id : "C1";
  }

  function verIntro(): void {
    limpiar();
    const secuencia = crearSecuenciaIlustrada(intro);
    const decision = secuencia.findIndex(cue => cue.toma.decision && cue.linea);
    let indice = 0;
    let toma = "";
    const avance = crearAvanceIntro(mezclador.voz);
    let leerLineaActual = () => {};
    let desenlace: IntroDesenlace | undefined;
    const vista = createIllustratedIntro({
      title: t("intro.titulo"),
      panels: [...new Set(secuencia.map(cue => cue.panel))],
      skip: t("intro.saltar"),
      next: t("intro.continuar"),
      onSkip: () => {
        mezclador.efecto("clic");
        ver(decision);
      },
      onNext: () => {
        if (desenlace) {
          mezclador.efecto("clic");
          verDesenlace();
        } else if (indice < decision) {
          mezclador.efecto("clic");
          ver(siguienteLinea(secuencia, indice));
        }
      },
    });
    type IntroDesenlace = (typeof intro.despues.cierre)[number][];
    capa.append(vista.root);
    mezclador.abrirIntro();
    document.addEventListener("visibilitychange", pausarSiOculta);
    salir = () => {
      avance.detener();
      document.removeEventListener("visibilitychange", pausarSiOculta);
    };
    ver(secuencia.findIndex(cue => cue.linea));
    const primeraSala = SALAS[vistaDe(juego!).sala].escenario;
    window.setTimeout(() => {
      for (const id of new Set([primeraSala, SALAS["nave-comun"].escenario, SALAS["nave-refugio"].escenario])) {
        void escenario.preparar(id).catch(error => console.warn(`No se pudo precargar ${id}`, error));
      }
    }, 30);

    function pausarSiOculta(): void {
      if (document.hidden) avance.detener();
      else leerLineaActual();
    }

    function mostrarLinea(linea: Pick<LineaIntro, "linea" | "hablante">, avanzar?: () => void): void {
      const texto = t(linea.linea);
      vista.showLine(texto, linea.hablante ? hablante(linea.hablante, idiomaDe(ajustes)) : undefined);
      leerLineaActual = () => avance.leer(texto, linea.hablante ?? null, avanzar);
      if (!document.hidden) leerLineaActual();
    }

    function ver(i: number): void {
      indice = i;
      const cue = secuencia[i]!;
      if (cue.toma.id !== toma) {
        toma = cue.toma.id;
        vista.showPanel(cue.panel);
        mezclador.musica(cue.toma.musica);
        if (cue.toma.efecto === "alerta") mezclador.efecto("alerta");
        const fuente = cue.toma.fuente;
        const textoFuente = [fuente && `${t(fuente.aviso)} ${t(fuente.clave)}`, cue.toma.explicacion && t(cue.toma.explicacion)]
          .filter(Boolean).join(" ");
        vista.showSource(textoFuente || undefined);
      }
      mostrarLinea(cue.linea!, i === decision ? undefined : () => ver(siguienteLinea(secuencia, i)));
      if (i === decision) {
        vista.showDecision(cue.toma.decision!.map(r => boton(t(r.texto), r.icono, () => elegir(r.id as Plan))));
      }
    }

    function elegir(plan: Plan): void {
      mezclador.efecto("clic");
      juego = decidirEnIntro(juego!, plan);
      guardar(almacen, juego);
      desenlace = [...intro.despues[plan], ...intro.despues.cierre];
      vista.showContinue();
      verDesenlace();
    }

    function verDesenlace(): void {
      const linea = desenlace?.shift();
      if (linea) {
        mostrarLinea(linea, verDesenlace);
        return;
      }
      const cierre = performance.now();
      escenario.alPrimerCuadro(() => performance.measure("intro:cierre-a-c1", { start: cierre }));
      mostrar();
    }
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
    const datos = estadoTarjeta(vistaDe(actual), idiomaDe(ajustes));
    const sala = SALAS[vistaDe(actual).sala];
    escenario.mostrar(sala.escenario, sala.ambiente);
    escenario.vista(sala.escenario);
    mezclador.musica(datos.tipo === "inicio" ? "curiosa" : "final");
    const panel = crear("div", `juego__panel juego__panel--tarjeta juego__panel--${datos.tipo}`);
    const n = Math.max(1, vistaDe(actual).capitulo);
    if (datos.tipo === "inicio") {
      const poster = crear("img", "juego__poster") as HTMLImageElement;
      poster.src = `/ui/v2/poster-${n >= 6 ? "final" : `c${n}`}.webp`;
      poster.alt = "";
      poster.decoding = "async";
      panel.append(poster);
    } else if (datos.tipo === "exito" && n >= 2 && n <= 5) {
      const parche = crear("img", "juego__parche") as HTMLImageElement;
      parche.src = `/ui/v2/parche-c${n}.webp`;
      parche.alt = "";
      panel.append(crear("div", "juego__rayos"), parche);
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

  function escena(paginaDialogo?: number, foco = false, evidencia = false): void {
    const actual = juego!;
    const datos = escenaActual(actual);
    const idioma = idiomaDe(ajustes);
    const salaVisible = traslado?.origen ?? datos.sala;
    const sala = SALAS[salaVisible];
    const salidaSala = traslado ? salidaDeSala(salaVisible) : undefined;
    const destinoSala = traslado ? t(SALAS[traslado.destino].nombre) : undefined;
    const zona = probarExploracion ? zonaDeSala(salaVisible) : undefined;
    explorador = zona ? (explorador?.zona === zona ? explorador : new Explorador(zona, escenario.alturaSuelo(sala.escenario))) : undefined;
    const recorrido = explorador;
    escenario.mostrar(sala.escenario, sala.ambiente);
    escenario.vista(sala.escenario);
    const estado = vistaDe(actual);
    const { mision } = estado;
    const tormenta = !esMisionCultivo(mision) && actual.partida.tick >= mision.tickTormenta && datos.paso >= 5 && datos.paso <= 6;
    if (salaVisible === "nave-puente") updateBridgeScreens({ language: idioma, showValues: muestraNumeros(ajustes),
      vitals: { energia: actual.partida.recursos.energia, aire: actual.partida.recursos.soporte_vital, escudo: actual.partida.recursos.blindaje }, alert: tormenta });
    mezclador.musica(tormenta ? "tension" : "curiosa");
    if (tormenta) velo.className = "juego__velo juego__velo--alerta";

    if (actual.colonia?.cultivo) escenario.mostrarCultivo(actual.colonia.cultivo);
    const vista = estadoHud(estado, idioma, ajustes);
    if (destinoSala) {
      const nombre = t(sala.nombre);
      const objetivo = `${t("exploracion.ir")} ${destinoSala}`;
      vista.zone = { name: nombre, deck: t(sala.area), glyph: sala.glyph, voiceLine: nombre };
      vista.minimap = { label: t(sala.area), heading: sala.rumbo };
      vista.objective = { ...vista.objective, title: objetivo, voiceLine: objetivo };
    }
    if (!traslado && datos.sala === "colonia-mapa" && actual.colonia?.sitio) {
      vista.zone.deck = t(`historia.sitio.${actual.colonia.sitio}`);
      vista.minimap.label = vista.zone.deck;
    }
    const persona = hablante(datos.hablante, idioma);
    // El niño toca para hablar: antes de hacerlo ve los medidores y el objetivo.
    if (!esMisionCultivo(mision) && !estado.lecturaEscudo) {
      vista.interaction = { target: persona.name, action: t("juego.hablar"), voiceLine: `${t("juego.hablar")}: ${persona.name}.` };
    }

    /** El aviso de cierre llega después: así sabe a dónde ir. */
    let irAlMenu = false;
    let dialogo: ReturnType<typeof createCrewDialogue> | undefined;
    const mapaDePausa = crear("dialog", "juego__mapa-pausa");
    mapaDePausa.setAttribute("aria-label", t("juego.pausa.map"));
    mapaDePausa.append(createHudMinimap(vista.minimap, textos()),
      boton(t("juego.pausa.map.volver"), "back", () => mapaDePausa.close()));
    const menu = createPauseMenu(estadoPausa(vistaDe(actual), idioma), (id) => {
      if (id === "map") mapaDePausa.showModal();
      if (id === "settings") ajustesMenu.open();
      if (id === "menu") { irAlMenu = true; menu.close(); }
    }, textos());
    // Con idioma nuevo se cierra la pausa para repintar toda la pantalla.
    const ajustesMenu = crearAjustes((cambioIdioma) => { if (cambioIdioma || !juego) menu.close(); });
    menu.dialog.addEventListener("close", () => {
      mezclador.pausar(false);
      if (juego && !irAlMenu) {
        limpiar();
        escena(dialogo?.page, false, inspeccionado);
      } else inicio();
    });

    const activo = () => !dialogo && !menu.dialog.open && !mapaDePausa.open &&
      !lienzo.classList.contains("juego__3d--mapa");
    const inspeccion = !traslado && datos.id === "c1-iris-error" && !!recorrido;
    let entrando = false;
    let inspeccionado = evidencia;
    const usar = () => {
      if (!activo() || entrando || (recorrido && !recorrido.cerca(salidaSala))) return;
      if (salidaSala) {
        entrando = true;
        mezclador.efecto("confirmar");
        cambiarTraslado();
        explorador = undefined;
        mostrar(true);
        return;
      }
      if (inspeccion && !inspeccionado) {
        inspeccionado = true;
        mezclador.efecto("clic");
        if (ajustes.readAloud) mezclador.voz.decir(t("exploracion.evidencia.reserva"));
        return;
      }
      hablar();
    };
    const hud = createGameHud(vista, usar, () => {
      if (dialogo?.root.classList.contains("is-closing")) return;
      mezclador.pausar(true);
      menu.open();
    }, textos(), (linea) => mezclador.voz.decir(linea),
    !traslado && (datos.id === "c2-ruta" || datos.id === "c2-sitio") ? crearMapaJezero(t) : undefined,
    (abierto) => lienzo.classList.toggle("juego__3d--mapa", abierto));
    capa.append(hud.layer, menu.dialog, ajustesMenu.dialog, mapaDePausa);
    // La sala se prepara mientras el niño se orienta y camina hacia la salida.
    const destino3d = traslado ? SALAS[traslado.destino].escenario : undefined;
    if (destino3d && !escenario.estaListo(destino3d)) {
      void escenario.preparar(destino3d).catch(() => { /* mostrar() reintenta e informa si vuelve a fallar. */ });
    }
    const recorridoUI = recorrido && montarExploracion(lienzo, recorrido, activo, usar, ajustes.joystickSide);
    if (recorrido && recorridoUI) {
      const objetivo = salidaSala ?? recorrido.zona.accion;
      const ancla = new Vector3(...objetivo.ancla);
      ancla.y = recorrido.alturaDeObjeto(objetivo.ancla);
      const marca = ancla.clone();
      const ultimaPosicion = new Vector3(Infinity, 0, Infinity);
      if (destinoSala) hud.layer.dataset.modo = "traslado";
      const punto = new Vector3();
      const direccion = new Vector3();
      const reducir = matchMedia("(prefers-reduced-motion: reduce)");
      let estadoAnterior: string | undefined;
      escenario.alPintar((dt, camera) => {
        recorridoUI.actualizar(dt);
        recorrido.aplicar(camera, reducir.matches);
        if (diagnosticoExploracion) {
          hud.layer.dataset.recorridoX = recorrido.posicion.x.toFixed(2);
          hud.layer.dataset.recorridoZ = recorrido.posicion.z.toFixed(2);
        }
        if (dialogo) return;
        const cerca = recorrido.cerca(objetivo);
        if (salidaSala && (ultimaPosicion.distanceToSquared(recorrido.posicion) > .09 ||
          Math.hypot(marca.x - recorrido.posicion.x, marca.z - recorrido.posicion.z) < .1)) {
          ultimaPosicion.copy(recorrido.posicion);
          const p = siguienteMarca(recorrido.zona, recorrido.posicion.toArray(), salidaSala);
          marca.set(p[0], recorrido.alturaDeObjeto(p), p[2]);
        }
        const clave = `${cerca}:${inspeccionado}`;
        if (clave !== estadoAnterior) {
          const activar = estadoAnterior !== undefined && cerca;
          estadoAnterior = clave;
          const target = destinoSala ?? (estado.lecturaEscudo && cerca && !inspeccion ? (vista.interaction.target ?? t(sala.objeto))
            : t(objetivoFisico(datos.sala) ?? sala.objeto));
          const action = cerca ? t(salidaSala ? "exploracion.cruzar" : inspeccion && !inspeccionado ? "exploracion.inspeccionar" : "juego.hablar")
            : t("exploracion.acercate");
          const titulo = inspeccionado ? t("exploracion.evidencia.reserva")
            : inspeccion ? t("exploracion.objetivo.reserva") : vista.objective?.title;
          hud.update({
            objective: { ...vista.objective, title: titulo, voiceLine: titulo },
            interaction: { target, action, voiceLine: `${action}: ${target}.` },
          });
          if (activar && !reducir.matches) hud.layer.querySelector("[data-ui=beacon] .ui-world-beacon__label")
            ?.animate([{ opacity: .68, scale: ".96" }, { opacity: 1, scale: "1" }], { duration: 170, easing: "ease-out" });
        }
        const delante = camera.getWorldDirection(direccion).dot(punto.copy(cerca ? ancla : marca).sub(camera.position)) > 0;
        punto.copy(cerca ? ancla : marca).project(camera);
        // Si se gira de espaldas, conserva una pista en el borde en vez de perder el objetivo.
        const x = Math.max(0.14, Math.min(0.86, delante ? (punto.x + 1) / 2 : punto.x > 0 ? 0.14 : 0.86));
        const y = delante ? Math.max(0.24, Math.min(0.74, (1 - punto.y) / 2)) : 0.5;
        hud.placeInteraction({ x: x * lienzo.clientWidth, y: y * lienzo.clientHeight });
      });
    }
    // Los diálogos nativos van junto al HUD y se quitan al cambiar de pantalla.
    salir = () => {
      recorridoUI?.dispose();
      escenario.alPintar();
      lienzo.classList.remove("juego__3d--mapa");
      hud.dispose();
      menu.dialog.remove(); ajustesMenu.dialog.remove(); mapaDePausa.remove();
    };
    requestAnimationFrame(() => {
      if (foco && hud.layer.isConnected) hud.focusInteraction();
    });
    if (paginaDialogo !== undefined) hablar(paginaDialogo);

    function hablar(initialPage = 0): void {
      if (dialogo) return;
      const estadoDialogoActual = estadoDialogo(datos, idioma, undefined, muestraNumeros(ajustes));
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
        juego = paso.juego;
        if (probarExploracion && juego.fase === "escena") {
          const siguiente = escenaActual(juego);
          cambiarTraslado(nuevoTraslado(datos.sala, siguiente.sala, siguiente.id, sello(juego)));
        }
        mostrar(evento.detail === 0);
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
  function mostrar(foco = false): void {
    const actual = juego!;
    guardar(almacen, actual);
    const escenarioId = SALAS[traslado?.origen ?? vistaDe(actual).sala].escenario;
    const pintar = () => {
      limpiar();
      if (actual.fase === "tarjeta" || actual.fase === "resultado") tarjeta(foco);
      else if (actual.fase === "escena") escena(undefined, foco);
      else terminado();
    };
    if (escenario.estaListo(escenarioId)) pintar();
    else void conCarga(escenarioId, pintar);
  }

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
