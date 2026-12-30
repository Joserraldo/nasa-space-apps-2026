import "./ui-v2-inicio.css";
import "../foundation/letra.css";
import "./title-screen.css";
import titulo from "../foundation/little-giant-leap.svg?raw";
import { createInicioDialog } from "../atoms/inicio-dialog";
import type { ProfileView } from "../content/profile-view";
import { getUiStrings, uiText, type UIStrings } from "../i18n";
import { createProfileChip } from "../molecules/profile-chip";

export interface TitleState {
  /** Number (1-based) of the saved chapter, when there is a save to continue. */
  savedChapter?: number;
  /** The active explorer, or null when nobody has created a credential yet. */
  profile: ProfileView | null;
}

export interface TitleActions {
  onPlay?: () => void;
  onChapters?: () => void;
  onSettings?: () => void;
  onProfile?: () => void;
}

/*
 * Title screen: María Paula's hand-drawn title over the arrival picture. Options are plain text; the chosen one
 * gets a brush mark (reference: docs/referencias-ui/02 in the visual repo). Language lives in Settings.
 */
export function createTitleScreen(state: TitleState, actions: TitleActions = {}, strings?: UIStrings) {
  const text = uiText(strings ?? getUiStrings("en"));
  const { dialog, stage } = createInicioDialog(text("inicio.titulo.nombre"), "title");
  const heading = document.createElement("h1");
  heading.className = "leap-titulo";
  heading.innerHTML = titulo;

  const menu = document.createElement("nav");
  menu.className = "leap leap-lista leap-menu";
  menu.setAttribute("aria-label", text("inicio.titulo.nombre"));
  const saved = state.savedChapter !== undefined;
  const option = (label: string, ui: string, onClick?: () => void, note?: string) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "leap-opcion";
    button.dataset.ui = ui;
    button.dataset.voiceLine = label;
    button.textContent = label;
    if (note) {
      const small = document.createElement("small");
      small.textContent = note;
      button.append(small);
    }
    button.addEventListener("click", () => onClick?.());
    menu.append(button);
    return button;
  };
  option(text(saved ? "inicio.titulo.continuar" : "inicio.titulo.jugar"), saved ? "menu-continue" : "menu-play", actions.onPlay,
    saved ? text("inicio.titulo.capitulo", { n: state.savedChapter ?? 1 }) : undefined).autofocus = true;
  option(text("inicio.titulo.capitulos"), "menu-chapters", actions.onChapters);
  const settings = option(text("inicio.titulo.ajustes"), "menu-settings", actions.onSettings);
  stage.append(heading, menu, createProfileChip(state.profile, text, () => actions.onProfile?.()));
  return { dialog, settingsButton: settings };
}
