/**
 * Start-of-game flow: title, chapters menu and explorer profile. It wires the UI v2 organisms to the real
 * flow (`flujo.ts`) and the real save (`guardado.ts`, read only here). Nothing is invented: the chapter states
 * come from the save and from the furthest chapter each explorer has reached.
 */
import { chapterMenuData, CHAPTER_COUNT } from "../ui/content/chapter-menu";
import { profileView } from "../ui/content/profile-view";
import { uiText, type UIStrings } from "../ui/i18n";
import { createChaptersMenu } from "../ui/organisms/chapters-menu";
import { createProfileCreate } from "../ui/organisms/profile-create";
import { createProfileScreen } from "../ui/organisms/profile-screen";
import { createTitleScreen } from "../ui/organisms/title-screen";
import { chapterStates, savedReach } from "../ui/state/chapter-progress";
import {
  activeProfile, createProfile, MAX_PROFILES, readBest, readProfiles, recordBest, selectProfile,
} from "../ui/state/profiles";
import type { SettingsState } from "../ui/state/settings";
import { continuar, nuevoJuego, vistaDe, type Juego } from "./flujo";
import { cargar, CLAVE_PARTIDA } from "./guardado";
import { CAPITULOS } from "./historia";

/** How a chapter chosen in the menu starts. */
export interface ArranqueCapitulo {
  /** continuar: resume the save; intro: new game from the opening; tarjeta: the chapter's start card. */
  tipo: "continuar" | "intro" | "tarjeta";
  juego: Juego;
}

/**
 * Starts chapter `indice` (0-based) with the real flow functions. The saved game is resumed when it is in that
 * chapter (or just won the one before it); otherwise the chapter starts fresh: chapter 1 from the intro, the
 * others from their start card, exactly as `continuar` would build them after a win.
 */
export function arrancarCapitulo(
  indice: number, guardada: Juego | null, ajustes: SettingsState,
): ArranqueCapitulo | null {
  if (!Number.isInteger(indice) || indice < 0 || indice >= CAPITULOS.length) return null;
  if (guardada) {
    const alcance = savedReach(guardada);
    const enCapitulo = guardada.capitulo === indice && guardada.fase !== "terminado";
    const ganadoElAnterior = guardada.fase === "resultado" && alcance === indice;
    if (enCapitulo || ganadoElAnterior) return { tipo: "continuar", juego: guardada };
  }
  const nuevo = nuevoJuego(ajustes);
  if (indice === 0) return { tipo: "intro", juego: nuevo };
  const ganada = { ...nuevo.partida, resultado: "exito" as const };
  const previo: Juego = { ...nuevo, capitulo: indice - 1, fase: "resultado", partida: ganada };
  return { tipo: "tarjeta", juego: continuar(previo, ajustes) };
}

export interface InicioDeps {
  capa: HTMLElement;
  /** Storage that already routes the save key to the active profile. */
  almacen: Storage;
  /** The raw storage (profiles live here). */
  base: Storage;
  ajustes: () => SettingsState;
  textos: () => UIStrings;
  ajustesMenu: { dialog: HTMLDialogElement; open: () => void };
  salirDeMenu: (dialog: HTMLDialogElement, siguiente: () => void) => Promise<void>;
  /** Plays the saved game, or a game built by `arrancarCapitulo`. */
  reanudar: (juego: Juego) => void;
  /** Deletes the save and starts again from the opening. */
  nuevaPartida: () => void;
  /** Repaints the title (after the active explorer changed). */
  repintar: () => void;
  /** Opens the chapters menu right away (coming from "Chapters" on the chapter result). */
  abrirCapitulos?: boolean;
}

/** Closes a start dialog after its fade and removes it. */
function cerrar(dialog: HTMLDialogElement): void {
  if (!dialog.open) { dialog.remove(); return; }
  dialog.close();
  void Promise.allSettled(dialog.getAnimations().map(animation => animation.finished)).then(() => dialog.remove());
}

export function mostrarInicio(deps: InicioDeps): HTMLDialogElement {
  const textos = deps.textos();
  const text = uiText(textos);
  const guardada = cargar(deps.almacen);
  const perfil = activeProfile(readProfiles(deps.base));
  const alcance = recordBest(deps.base, perfil?.id ?? null, savedReach(guardada));
  const numero = Math.min(alcance + 1, CAPITULOS.length);
  const vista = perfil ? profileView(perfil, alcance, numero, text) : null;

  const empezar = (arranque: ArranqueCapitulo | null): void => {
    if (!arranque) return;
    const ir = () => (arranque.tipo === "intro" ? deps.nuevaPartida() : deps.reanudar(arranque.juego));
    void deps.salirDeMenu(portada.dialog, ir);
  };

  const portada = createTitleScreen({
    savedChapter: guardada ? Math.max(1, vistaDe(guardada).capitulo) : undefined,
    profile: vista,
  }, {
    onPlay: () => void deps.salirDeMenu(portada.dialog, () => {
      if (guardada) deps.reanudar(guardada);
      else deps.nuevaPartida();
    }),
    onChapters: abrirCapitulos,
    onSettings: () => deps.ajustesMenu.open(),
    onProfile: abrirPerfiles,
  }, textos);
  deps.capa.append(portada.dialog, deps.ajustesMenu.dialog);
  portada.dialog.showModal();
  if (deps.abrirCapitulos) abrirCapitulos();
  return portada.dialog;

  function abrirCapitulos(): void {
    const estados = chapterStates(alcance, CAPITULOS.length, CHAPTER_COUNT);
    const menu = createChaptersMenu({
      chapters: chapterMenuData(estados, textos),
      selected: Math.min(alcance, CAPITULOS.length - 1),
    }, {
      onBack: () => cerrar(menu.dialog),
      onPlay: indice => {
        const arranque = estados[indice] === "done" || estados[indice] === "now"
          ? arrancarCapitulo(indice, guardada, deps.ajustes()) : null;
        if (!arranque) return;
        cerrar(menu.dialog);
        empezar(arranque);
      },
    }, textos);
    deps.capa.append(menu.dialog);
    menu.dialog.showModal();
  }

  /** Furthest chapter of an explorer: the record, or what its own save shows if that is further. */
  function alcanceDe(id: string): number {
    const propia = cargar({ getItem: () => deps.base.getItem(`${CLAVE_PARTIDA}.${id}`) });
    return Math.max(readBest(deps.base, id), savedReach(propia));
  }

  function abrirPerfiles(): void {
    const almacenado = readProfiles(deps.base);
    if (almacenado.profiles.length === 0) { abrirCrear(); return; }
    const pantalla = createProfileScreen({
      profiles: almacenado.profiles.map(p => {
        const hasta = alcanceDe(p.id);
        return profileView(p, hasta, Math.min(hasta + 1, CAPITULOS.length), text);
      }),
      selectedId: almacenado.activeId,
      canCreate: almacenado.profiles.length < MAX_PROFILES,
    }, {
      onBack: () => cerrar(pantalla.dialog),
      onNew: abrirCrear,
      onPlayAs: id => {
        selectProfile(deps.base, id);
        const suya = cargar(deps.almacen);
        cerrar(pantalla.dialog);
        void deps.salirDeMenu(portada.dialog, () => (suya ? deps.reanudar(suya) : deps.nuevaPartida()));
      },
    }, textos);
    deps.capa.append(pantalla.dialog);
    pantalla.dialog.showModal();
  }

  function abrirCrear(): void {
    const pantalla = createProfileCreate(MAX_PROFILES, {
      onBack: () => cerrar(pantalla.dialog),
      onCreate: (nombre, color) => {
        const creado = createProfile(deps.base, CLAVE_PARTIDA, nombre, color);
        if (!creado.ok) return creado.reason;
        deps.repintar();
        return null;
      },
    }, textos);
    deps.capa.append(pantalla.dialog);
    pantalla.dialog.showModal();
  }
}
