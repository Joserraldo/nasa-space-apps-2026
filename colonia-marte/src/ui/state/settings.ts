import type { UILanguage } from "../i18n";

export type Level = 0 | 1 | 2 | 3 | 4;

export interface SettingsState {
  music: Level;
  voice: Level;
  sound: Level;
  readAloud: boolean;
  difficulty: "easy" | "medium" | "hard";
  hardcore: boolean;
  bigText: boolean;
  reducedMotion: boolean;
  joystickSide: "left" | "right";
  language: UILanguage;
}

export type VolumeKey = "music" | "voice" | "sound";
export const SETTINGS_KEY = "colonia.settings.v1";
const PROGRESS_PREFIX = "colonia.progress.";

export const DEFAULT_SETTINGS: Readonly<SettingsState> = Object.freeze({
  music: 2, voice: 4, sound: 2, readAloud: false, difficulty: "easy", hardcore: false, bigText: false,
  reducedMotion: false, joystickSide: "left", language: "en",
});

function isLanguage(value: unknown): value is UILanguage {
  return value === "en" || value === "es";
}

export function detectLanguage(languages: readonly string[]): UILanguage {
  for (const tag of languages) {
    const language = tag.toLowerCase().split("-")[0];
    if (isLanguage(language)) return language;
  }
  return DEFAULT_SETTINGS.language;
}

export function effectiveDifficulty(state: SettingsState): SettingsState["difficulty"] | "hardcore" {
  return state.hardcore ? "hardcore" : state.difficulty;
}

export function stepSetting(state: SettingsState, key: VolumeKey, delta: number): SettingsState {
  const level = state[key] + (Number.isFinite(delta) ? Math.trunc(delta) : 0);
  return setSetting(state, key, Math.min(4, Math.max(0, level)));
}

export function setSetting(state: SettingsState, key: keyof SettingsState, value: unknown): SettingsState {
  switch (key) {
    case "music":
    case "voice":
    case "sound":
      if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 4) return { ...state, [key]: value as Level };
      break;
    case "difficulty":
      if (value === "easy" || value === "medium" || value === "hard") return { ...state, difficulty: value };
      break;
    case "joystickSide":
      if (value === "left" || value === "right") return { ...state, joystickSide: value };
      break;
    case "language":
      if (isLanguage(value)) return { ...state, language: value };
      break;
    case "hardcore":
    case "bigText":
    case "reducedMotion":
    case "readAloud":
      if (typeof value === "boolean") return { ...state, [key]: value };
  }
  return { ...state };
}

function readSettings(storage: Storage): Record<string, unknown> {
  try {
    const data: unknown = JSON.parse(storage.getItem(SETTINGS_KEY) ?? "null");
    if (data && typeof data === "object" && !Array.isArray(data)) return data as Record<string, unknown>;
  } catch {
    // An unavailable or malformed store behaves like an empty one.
  }
  return {};
}

function settingsFrom(record: Record<string, unknown>): SettingsState {
  return (Object.keys(DEFAULT_SETTINGS) as (keyof SettingsState)[])
    .reduce((state, key) => setSetting(state, key, record[key]), { ...DEFAULT_SETTINGS });
}

export function loadSettings(storage: Storage): SettingsState {
  return settingsFrom(readSettings(storage));
}

export function loadStartupSettings(storage: Storage, search: string, languages: readonly string[]) {
  const record = readSettings(storage);
  const settings = settingsFrom(record);
  const override = new URLSearchParams(search).get("lang");
  if (isLanguage(override)) {
    settings.language = override;
    saveSettings(storage, settings);
    return { settings, chooseLanguage: false };
  }
  if (isLanguage(record.language)) return { settings, chooseLanguage: false };
  settings.language = detectLanguage(languages);
  return { settings, chooseLanguage: true };
}

export function saveSettings(storage: Storage, state: SettingsState): void {
  try { storage.setItem(SETTINGS_KEY, JSON.stringify(state)); } catch { /* No space or blocked: the choice holds for this visit. */ }
}

export function resetProgress(storage: Storage): void {
  for (let index = storage.length - 1; index >= 0; index--) {
    const key = storage.key(index);
    if (key?.startsWith(PROGRESS_PREFIX)) storage.removeItem(key);
  }
}
