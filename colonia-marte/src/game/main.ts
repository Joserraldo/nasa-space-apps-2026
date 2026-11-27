/**
 * El juego completo (ruta /play). Solo pinta y escucha: las reglas están en flujo.ts y en el motor.
 * Usa los componentes de la vista sin editarlos.
 */
import "./juego.css";
import { crearMezclador } from "../audio/mezclador";
import { conectarVoz, leerRespuesta } from "../audio/voz";
import { isChapterId, type ChapterId } from "../ui/content/chapters";
import { createCrewDialogue, createHudReply } from "../ui/organisms/crew-dialogue";
import { createGameHud } from "../ui/organisms/game-hud";
import { createMainMenu } from "../ui/organisms/main-menu";
import { createPauseMenu } from "../ui/organisms/pause-menu";
import { createSettingsMenu } from "../ui/organisms/settings-menu";
import { loadSettings, resetProgress, saveSettings, SETTINGS_KEY, type SettingsState } from "../ui/state/settings";
import { estadoDialogo, estadoHud, estadoPausa, estadoTarjeta } from "./adaptador";
import { muestraNumeros } from "./dificultad";
import { crearEscenario3d } from "./escenario3d";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, vistaDe, type Juego, type Plan,
} from "./flujo";
import { borrar, cargar, guardar } from "./guardado";
import { hablante, type HablanteId } from "./hablantes";
import { idiomaDe, textosDeComponentes, traducir } from "./i18n";
import { cargarIntro, type EscenarioId } from "./intro";
import { crearReproductorIntro, iniciarIntro } from "./intro-reproductor";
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
  let ajustes: SettingsState = loadSettings(almacen);
  const t = (clave: string) => traducir(idiomaDe(ajustes), clave);
  /** Textos fijos de los componentes de la vista, en el idioma elegido. */
  const textos = () => textosDeComponentes(idiomaDe(ajustes));

  const raiz = crear("div", "juego");
  const lienzo = crear("div", "juego__3d");
  const velo = crear("div", "juego__velo");
  const capa = crear("div", "juego__capa");
  raiz.append(lienzo, velo, capa);
  document.getElementById("app")!.replaceChildren(raiz);

  const mezclador = crearMezclador(ajustes);
  conectarVoz(raiz, mezclador.voz, () => ajustes.readAloud);
  const desbloquear = () => mezclador.desbloquear();
  raiz.addEventListener("pointerdown", desbloquear, { capture: true });
  raiz.addEventListener("keydown", desbloquear, { capture: true });
  document.addEventListener("visibilitychange", () => mezclador.ocultar(document.hidden));

  const intro = cargarIntro();
  const escenario = crearEscenario3d(lienzo);
  let juego: Juego | null = null;
  /** Detiene lo que esté corriendo en la pantalla actual. */
  let salir = () => {};

  function aplicarAjustes(): void {
    document.documentElement.classList.toggle("ui-big-text", ajustes.bigText);
    document.documentElement.lang = ajustes.language;
    document.title = t("juego.titulo");
    mezclador.ajustar(ajustes);
  }

  /** Ajustes de la vista. `alCerrar` recibe si cambió el idioma, porque la pantalla debe repintarse. */
  function crearAjustes(alCerrar: (cambioIdioma: boolean) => void) {
    let idiomaAntes = ajustes.language;
    const menu = createSettingsMenu(ajustes, {
      onChange: (nuevos) => {
        ajustes = nuevos;
        saveSettings(almacen, nuevos);
        aplicarAjustes();
      },
      onPreview: (canal) => mezclador.probar(canal),
      onResetProgress: () => { resetProgress(almacen); juego = null; },
      onBack: () => {
        mezclador.detenerPrueba();
        const cambio = ajustes.language !== idiomaAntes;
        idiomaAntes = ajustes.language;
        alCerrar(cambio);
      },
    }, textos());
    return menu;
  }

  function limpiar(): void {
    salir();
    salir = () => {};
    mezclador.voz.callar();
    velo.className = "juego__velo";
    velo.style.opacity = "";
    capa.replaceChildren();
  }

  function boton(texto: string, icono: "play" | "next" | "back" | "home" | "shield" | "gear", alTocar: () => void): HTMLButtonElement {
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
    aviso(t("juego.cargando"));
    try {
      // Deja pintar el aviso antes de preparar una escena nueva.
      await new Promise((listo) => setTimeout(listo, 30));
      await escenario.preparar(id);
      despues();
    } catch (error) { errorDeCarga(error); }
  }

  function inicio(): void {
    limpiar();
    mezclador.musica("calma");
    escenario.mostrar("space", "AMB-01");
    escenario.vista("space");
    const guardada = cargar(almacen);
    // Si se borra el avance o cambia el idioma, la portada se vuelve a pintar.
    const ajustesMenu = crearAjustes((cambioIdioma) => {
      if (cambioIdioma || Boolean(cargar(almacen)) !== Boolean(guardada)) inicio();
    });
    const portada = createMainMenu(guardada ? capituloDe(guardada) : undefined, {
      onContinue: () => { juego = guardada; mostrar(); },
      onNewGame: () => {
        borrar(almacen);
        juego = nuevoJuego(ajustes);
        const primera = intro.tomas[0]!.escenario;
        if (!escenario.estaListo(primera)) aviso(t("juego.cargando"));
        void iniciarIntro(intro, escenario, verIntro).catch(errorDeCarga);
      },
      onSettings: () => ajustesMenu.open(),
    }, textos());
    capa.append(portada.dialog, ajustesMenu.dialog);
    portada.dialog.showModal();
  }

  function capituloDe(partida: Juego): ChapterId {
    const id = `C${vistaDe(partida).capitulo}`;
    return isChapterId(id) ? id : "C1";
  }

  function subtitulo(quien: HablanteId | null, clave: string): HTMLElement {
    const caja = crear("div", "juego__subtitulo");
    if (quien) {
      const persona = hablante(quien, idiomaDe(ajustes));
      caja.dataset.hablante = quien;
      const retrato = crear("img", "juego__retrato");
      retrato.src = persona.portrait;
      retrato.alt = `${persona.name}, ${persona.role}`;
      caja.append(retrato);
    }
    const linea = crear("p", "juego__linea", t(clave));
    linea.dataset.leer = "";
    linea.setAttribute("aria-live", "polite");
    caja.append(linea);
    return caja;
  }

  function verIntro(): void {
    limpiar();
    const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const player = crearReproductorIntro(intro, escenario.estaListo, sinMovimiento);
    const lugar = crear("div", "juego__abajo");
    const fuente = crear("p", "juego__fuente");
    fuente.hidden = true;
    const saltar = boton(t("intro.saltar"), "next", () => {
      mezclador.voz.callar();
      saltoPedido = true;
      player.saltar();
    });
    saltar.classList.add("juego__saltar");
    capa.append(fuente, saltar, lugar);
    let toma = "";
    let linea = "";
    let preguntado = false;
    let saltoPedido = false;
    let espera: EscenarioId | null = null;
    let esperaDesde = 0;
    let primerCuadro = true;
    let activa = true;
    const avisoSalto = panelDeAviso(t("juego.cargando"));
    mezclador.abrirIntro();
    const detener = escenario.antesDePintar((dt) => {
      const avance = player.avanzar(primerCuadro ? 0 : dt);
      primerCuadro = false;
      if ("esperando" in avance) {
        velo.style.opacity = "0";
        if (saltoPedido && !avisoSalto.isConnected) capa.append(avisoSalto);
        if (espera !== avance.esperando) {
          medirEspera();
          espera = avance.esperando;
          esperaDesde = performance.now();
          void escenario.preparar(espera).catch((error) => {
            if (activa && espera === avance.esperando) errorDeCarga(error);
          });
        }
        return;
      }
      medirEspera();
      espera = null;
      if (avisoSalto.isConnected) avisoSalto.remove();
      const { cuadro, ahora } = avance;
      escenario.mostrar(ahora.toma.escenario, ahora.toma.plano.environment);
      escenario.encuadrar(cuadro);
      velo.style.opacity = String(cuadro.opacity);
      if (ahora.toma.id !== toma) {
        toma = ahora.toma.id;
        mezclador.musica(ahora.toma.musica);
        if (ahora.toma.efecto === "alerta") mezclador.efecto("alerta");
        velo.className = ahora.toma.efecto === "alerta" ? "juego__velo juego__velo--alerta" : "juego__velo";
        fuente.hidden = !ahora.toma.fuente;
        if (ahora.toma.fuente) fuente.textContent = `${t(ahora.toma.fuente.aviso)} ${t(ahora.toma.fuente.clave)}`;
        fuente.dataset.voiceLine = fuente.textContent ?? "";
        lugar.replaceChildren();
        linea = "";
      }
      if (ahora.linea && ahora.linea.linea !== linea && !preguntado) {
        linea = ahora.linea.linea;
        lugar.replaceChildren(subtitulo(ahora.linea.hablante, linea));
        if (ahora.toma.explicacion) lugar.append(crear("p", "juego__texto", t(ahora.toma.explicacion)));
      }
      if (ahora.decidiendo && ahora.linea && !preguntado) {
        preguntado = true;
        saltar.hidden = true;
        const opciones = crear("div", "juego__opciones");
        for (const r of ahora.toma.decision!) {
          const b = createHudReply({ label: t(r.texto), glyph: r.icono, voiceLine: t(r.texto) });
          b.classList.add("juego__boton");
          b.addEventListener("click", () => elegir(r.id as Plan));
          opciones.append(b);
        }
        lugar.append(opciones);
      }
    });
    salir = () => { activa = false; detener(); };

    function medirEspera(): void {
      if (espera !== null) performance.measure(`intro:espera:${espera}`, { start: esperaDesde });
    }

    function elegir(plan: Plan): void {
      clicDeDialogo();
      juego = decidirEnIntro(juego!, plan);
      guardar(almacen, juego);
      const lineas = [...intro.despues[plan], ...intro.despues.cierre];
      const ver = (i: number) => {
        const l = lineas[i];
        if (!l) { mostrar(); return; }
        lugar.replaceChildren(subtitulo(l.hablante, l.linea), boton(t("juego.accion.seguir"), "next", () => {
          clicDeDialogo();
          ver(i + 1);
        }));
      };
      ver(0);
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
    const panel = crear("div", "juego__panel");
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

  function escena(foco = false): void {
    const actual = juego!;
    const datos = escenaActual(actual);
    const idioma = idiomaDe(ajustes);
    const sala = SALAS[datos.sala];
    escenario.mostrar(sala.escenario, sala.ambiente);
    escenario.vista(sala.escenario);
    const estado = vistaDe(actual);
    const { mision } = estado;
    const tormenta = !esMisionCultivo(mision) && actual.partida.tick >= mision.tickTormenta && datos.paso >= 5 && datos.paso <= 6;
    mezclador.musica(tormenta ? "tension" : "curiosa");
    if (tormenta) velo.className = "juego__velo juego__velo--alerta";

    if (actual.colonia?.cultivo) escenario.mostrarCultivo(actual.colonia.cultivo);
    const vista = estadoHud(estado, idioma, ajustes);
    if (datos.sala === "colonia-mapa" && actual.colonia?.sitio) {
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
    const menu = createPauseMenu(estadoPausa(vistaDe(actual), idioma), (id) => {
      if (id === "settings") ajustesMenu.open();
      if (id === "menu") { irAlMenu = true; menu.close(); }
    }, textos());
    // Con idioma nuevo se cierra la pausa para repintar toda la pantalla.
    const ajustesMenu = crearAjustes((cambioIdioma) => { if (cambioIdioma) menu.close(); });
    menu.dialog.addEventListener("close", () => {
      mezclador.pausar(false);
      if (juego && !irAlMenu) mostrar(); else inicio();
    });

    const hud = createGameHud(vista, () => hablar(), () => { mezclador.pausar(true); menu.open(); }, textos(),
      (linea) => mezclador.voz.decir(linea));
    if (datos.id === "c2-ruta" || datos.id === "c2-sitio") {
      const mapa = crear("figure", "juego__mapa");
      if (datos.id === "c2-ruta") mapa.classList.add("juego__mapa--barrido");
      const dibujo = crear("img", "juego__mapa-dibujo");
      dibujo.src = "/ui/jezero-esquema.svg";
      dibujo.alt = "";
      mapa.append(crear("figcaption", "", t("c2.mapa.titulo")), dibujo);
      hud.layer.append(mapa);
    }
    capa.append(hud.layer, menu.dialog, ajustesMenu.dialog);
    // Los diálogos nativos van junto al HUD y se quitan al cambiar de pantalla.
    salir = () => { menu.dialog.remove(); ajustesMenu.dialog.remove(); };
    requestAnimationFrame(() => {
      hud.placeInteraction({ x: hud.layer.clientWidth / 2, y: hud.layer.clientHeight / 2 });
      if (foco && hud.layer.isConnected) hud.focusInteraction();
    });

    function hablar(): void {
      if (hud.layer.querySelector(".ui-crew-dialogue")) return;
      const estadoDialogoActual = estadoDialogo(datos, idioma, undefined, muestraNumeros(ajustes));
      const leerBotones = actual.capitulo === 0 && ajustes.readAloud;
      let confirmando = false;
      const dialogo = createCrewDialogue(estadoDialogoActual, async (id, evento) => {
        if (confirmando) return;
        const paso = responder(juego!, id);
        if (paso.rechazada) return;
        confirmando = true;
        const respuesta = estadoDialogoActual.replies.find(r => r.id === id);
        if (leerBotones && respuesta) await leerRespuesta(mezclador.voz, respuesta.voiceLine);
        if (!dialogo.root.isConnected || juego !== actual) return;
        if (datos.id === "c2-satelite") mezclador.efecto("mapa");
        paso.sonidos.forEach((s) => mezclador.efecto(s));
        juego = paso.juego;
        mostrar(evento.detail === 0);
      }, textos(), { managesReplyAudio: leerBotones, onNextPage: clicDeDialogo,
        onReplay: (linea) => { if (!confirmando) mezclador.voz.decir(linea, datos.hablante); } });
      dialogo.root.dataset.hablante = datos.hablante;
      if (!esMisionCultivo(mision)) hud.layer.classList.add("juego__hud-con-medidores");
      hud.setMode("dialogue");
      hud.layer.append(dialogo.root);
      if (estado.lecturaEscudo) hud.layer.append(crear("p", "juego__fuente", `◈ ${vista.interaction.target}`));
      if (datos.fuente) {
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
    const escenarioId = SALAS[vistaDe(actual).sala].escenario;
    const pintar = () => {
      limpiar();
      if (actual.fase === "tarjeta" || actual.fase === "resultado") tarjeta(foco);
      else if (actual.fase === "escena") escena(foco);
      else terminado();
    };
    if (escenario.estaListo(escenarioId)) pintar();
    else void conCarga(escenarioId, pintar);
  }

  aplicarAjustes();
  void conCarga("space", inicio);
}
