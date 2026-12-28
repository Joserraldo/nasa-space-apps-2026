import type { MenuIconName } from "../atoms/menu-icons";
import type { VolumeKey } from "../state/settings";

/** What the UI v2 settings screen shows, tab by tab. Pure data: every row is bound to a real SettingsState key. */
export type SettingsTab = "sound" | "view" | "controls" | "language";

export interface ChoiceDef { value: string; labelKey: string; voiceKey?: string }

export type SettingsRowDef =
  | { kind: "level"; id: VolumeKey; labelKey: string; icon: MenuIconName }
  | { kind: "switch"; id: "readAloud" | "bigText" | "reducedMotion" | "hardcore"; labelKey: string; icon: MenuIconName }
  | { kind: "choice"; id: "difficulty" | "joystickSide" | "language"; labelKey: string; icon: MenuIconName;
    options: readonly ChoiceDef[] };

export const TAB_LABEL_KEYS: Record<SettingsTab, string> = {
  sound: "componente.ajustes.sonido",
  view: "componente.v2.ajustes.ver",
  controls: "componente.v2.ajustes.controles",
  language: "componente.ajustes.idioma",
};

export const SETTINGS_TABS: readonly SettingsTab[] = ["sound", "view", "controls", "language"];

const DIFFICULTY: SettingsRowDef = {
  kind: "choice", id: "difficulty", labelKey: "componente.ajustes.reto", icon: "level",
  options: [
    { value: "easy", labelKey: "componente.ajustes.facil", voiceKey: "componente.ajustes.facil.voz" },
    { value: "medium", labelKey: "componente.ajustes.media", voiceKey: "componente.ajustes.media.voz" },
    { value: "hard", labelKey: "componente.ajustes.dificil", voiceKey: "componente.ajustes.dificil.voz" },
  ],
};

const JOYSTICK: SettingsRowDef = {
  kind: "choice", id: "joystickSide", labelKey: "componente.ajustes.joystick", icon: "joystick",
  options: [
    { value: "left", labelKey: "componente.ajustes.izquierda" },
    { value: "right", labelKey: "componente.ajustes.derecha" },
  ],
};

const LANGUAGE: SettingsRowDef = {
  kind: "choice", id: "language", labelKey: "componente.ajustes.idioma", icon: "language",
  options: [
    { value: "en", labelKey: "componente.ajustes.idioma.en" },
    { value: "es", labelKey: "componente.ajustes.idioma.es" },
  ],
};

export const HARDCORE: SettingsRowDef = {
  kind: "switch", id: "hardcore", labelKey: "componente.ajustes.hardcore", icon: "bolt",
};

export const TAB_ROWS: Record<SettingsTab, readonly SettingsRowDef[]> = {
  sound: [
    { kind: "level", id: "music", labelKey: "componente.ajustes.musica", icon: "music" },
    { kind: "level", id: "sound", labelKey: "componente.ajustes.efectos", icon: "sound" },
    { kind: "level", id: "voice", labelKey: "componente.v2.fila.voz", icon: "voice" },
  ],
  view: [
    { kind: "switch", id: "bigText", labelKey: "componente.v2.fila.textoGrande", icon: "text" },
    { kind: "switch", id: "reducedMotion", labelKey: "componente.v2.fila.menosMovimiento", icon: "motion" },
    { kind: "switch", id: "readAloud", labelKey: "componente.v2.fila.leer", icon: "read" },
  ],
  controls: [DIFFICULTY, JOYSTICK],
  language: [LANGUAGE],
};

/** Row keys that carry a "Preview" line in the explaining panel. */
const PREVIEW_KEYS = new Set(["readAloud", "bigText", "reducedMotion", "language"]);
export const hasPreviewText = (id: string) => PREVIEW_KEYS.has(id);
