/**
 * Explorer profiles ("credentials") for kids 7-10: a nickname and a color, nothing else.
 * No password, no email, no age. Everything stays in this browser (localStorage).
 *
 * Each profile owns its save slot, its trip, its sprout and its "furthest chapter" record. All live under `colonia.progress.`
 * so Settings > "Reset progress" wipes them, while the nicknames themselves stay.
 * `createProfileStorage` redirects those keys of the game to the active profile without touching
 * the save module: with no active profile the key is untouched (guest slot, the legacy save keeps working).
 */
export const PROFILES_KEY = "colonia.profiles.v1";
export const BEST_PREFIX = "colonia.progress.best.";
export const GUEST_BEST_KEY = `${BEST_PREFIX}guest`;
/** What else belongs to one explorer besides the save: the trip in the ship and the place of the sprout. */
export const OWN_KEYS = ["colonia.progress.viaje", "colonia.progress.brote"] as const;
/** Set once the trip and the sprout that everybody used to share have found their owner. */
export const SPLIT_KEY = "colonia.profiles.split";
export const MAX_PROFILES = 4;
export const MAX_NAME_LENGTH = 12;
export const PROFILE_COLORS = ["amber", "cyan", "rust", "green", "mist"] as const;
export type ProfileColor = (typeof PROFILE_COLORS)[number];

/** Badge backdrop tint of each color (the mockup palette). */
export const PROFILE_TINTS: Readonly<Record<ProfileColor, string>> = Object.freeze({
  amber: "#f2b544", cyan: "#4cc4ff", rust: "#c96a3c", green: "#7fb069", mist: "#8db0d0",
});

export interface Profile { id: string; name: string; color: ProfileColor }
export interface ProfileStore { profiles: Profile[]; activeId: string | null }
type Reader = Pick<Storage, "getItem">;
type Writer = Reader & Pick<Storage, "setItem">;
type Eraser = Writer & Pick<Storage, "removeItem">;

const ID_PATTERN = /^[a-z0-9]{1,24}$/;
const isColor = (value: unknown): value is ProfileColor => PROFILE_COLORS.some(color => color === value);

/** Letters, digits, spaces, "_" and "-" only; single spaces; trimmed; at most MAX_NAME_LENGTH characters. */
export function normalizeName(raw: string): string {
  const clean = raw.normalize("NFC").replace(/[^\p{L}\p{N} _-]/gu, "").replace(/\s+/g, " ").trim();
  return [...clean].slice(0, MAX_NAME_LENGTH).join("").trim();
}

export type NameCheck = { ok: true; name: string } | { ok: false; reason: "empty" | "taken" };

export function checkName(raw: string, existing: readonly Profile[]): NameCheck {
  const name = normalizeName(raw);
  if (!name) return { ok: false, reason: "empty" };
  const key = name.toLocaleLowerCase();
  if (existing.some(profile => profile.name.toLocaleLowerCase() === key)) return { ok: false, reason: "taken" };
  return { ok: true, name };
}

function parseProfile(value: unknown): Profile | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, name, color } = value as Record<string, unknown>;
  if (typeof id !== "string" || !ID_PATTERN.test(id) || typeof name !== "string" || !isColor(color)) return null;
  const clean = normalizeName(name);
  return clean ? { id, name: clean, color } : null;
}

/**
 * Who plays in this tab. Two tabs share the store, and the explorer chosen in the other one is not the one playing here:
 * without this, the game of one would be saved over the game of the other. What is written is who a new tab begins with.
 */
const here = new WeakMap<object, string | null>();

/** Validated read: anything malformed is dropped, never thrown. */
export function readProfiles(storage: Reader): ProfileStore {
  const empty: ProfileStore = { profiles: [], activeId: null };
  try {
    const data = JSON.parse(storage.getItem(PROFILES_KEY) ?? "null") as Record<string, unknown> | null;
    if (!data || data.version !== 1 || !Array.isArray(data.profiles)) return empty;
    const profiles: Profile[] = [];
    for (const item of data.profiles) {
      const profile = parseProfile(item);
      if (profile && !profiles.some(other => other.id === profile.id)) profiles.push(profile);
      if (profiles.length === MAX_PROFILES) break;
    }
    const wanted = here.has(storage) ? here.get(storage) : data.activeId;
    const activeId = typeof wanted === "string" && profiles.some(p => p.id === wanted) ? wanted : null;
    return { profiles, activeId };
  } catch {
    return empty;
  }
}

/** False when there was no space: the game goes on without it. */
function writeProfiles(storage: Writer, store: ProfileStore): boolean {
  try {
    storage.setItem(PROFILES_KEY, JSON.stringify({ version: 1, ...store }));
    return true;
  } catch { return false; }
}

export function activeProfile(store: ProfileStore): Profile | null {
  return store.profiles.find(profile => profile.id === store.activeId) ?? null;
}

export function selectProfile(storage: Writer, id: string | null): ProfileStore {
  const store = readProfiles(storage);
  const next = { ...store, activeId: store.profiles.some(profile => profile.id === id) ? id : null };
  here.set(storage, next.activeId);
  writeProfiles(storage, next);
  return next;
}

/** Best chapter reached (0-based index of the chapter in progress) for a profile, or for the guest slot. */
export function readBest(storage: Reader, id: string | null): number {
  try {
    const value = Number(storage.getItem(id ? BEST_PREFIX + id : GUEST_BEST_KEY));
    return Number.isInteger(value) && value >= 0 && value < 100 ? value : 0;
  } catch {
    return 0;
  }
}

/** Keeps the furthest chapter: replaying an earlier chapter never locks the later ones again. */
export function recordBest(storage: Writer, id: string | null, chapterIndex: number): number {
  const best = Math.max(readBest(storage, id), Math.max(0, Math.floor(chapterIndex)));
  try { storage.setItem(id ? BEST_PREFIX + id : GUEST_BEST_KEY, String(best)); } catch { /* Ignore. */ }
  return best;
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export type CreateResult = { ok: true; profile: Profile } | { ok: false; reason: "empty" | "taken" | "full" };

/**
 * Creates the profile and makes it the active one. The first profile adopts the guest save and record,
 * so whoever played before creating a credential keeps their progress.
 */
export function createProfile(
  storage: Eraser, saveKey: string, rawName: string, color: ProfileColor, makeId: () => string = randomId,
): CreateResult {
  const store = readProfiles(storage);
  if (store.profiles.length >= MAX_PROFILES) return { ok: false, reason: "full" };
  const check = checkName(rawName, store.profiles);
  if (!check.ok) return check;
  if (!isColor(color)) return { ok: false, reason: "empty" };
  let id = makeId();
  while (!ID_PATTERN.test(id) || store.profiles.some(profile => profile.id === id)) id = randomId();
  const profile: Profile = { id, name: check.name, color };
  const write = () => {
    const done = writeProfiles(storage, { profiles: [...store.profiles, profile], activeId: id });
    if (done) here.set(storage, id);
    return done;
  };
  if (store.profiles.length === 0) adoptGuestProgress(storage, saveKey, id, write); else write();
  return { ok: true, profile };
}

/** The guest's things are erased only when the copies and the profile are written: with no space, the guest keeps them. */
function adoptGuestProgress(storage: Eraser, saveKey: string, id: string, write: () => boolean): void {
  const moves = [...[saveKey, ...OWN_KEYS].map(key => [key, `${key}.${id}`] as const), [GUEST_BEST_KEY, BEST_PREFIX + id] as const];
  let done = false;
  try {
    for (const [from, to] of moves) {
      const value = storage.getItem(from);
      if (value !== null) storage.setItem(to, value);
    }
    done = write();
  } catch { /* No space: undone below. */ }
  try { for (const [from, to] of moves) storage.removeItem(done ? from : to); } catch { /* Ignore. */ }
}

/** Until now every explorer shared one trip and one sprout. They go, once, to whoever was playing: the last to write them.
 * With no space it is tried again the next time, and what the explorer has done since is never written over. */
function splitShared(storage: Eraser): void {
  try {
    if (storage.getItem(SPLIT_KEY) !== null) return;
    const { activeId } = readProfiles(storage);
    for (const key of activeId ? OWN_KEYS : []) {
      const value = storage.getItem(key), own = `${key}.${activeId}`;
      if (value === null) continue;
      if (storage.getItem(own) === null) storage.setItem(own, value);
      storage.removeItem(key);
    }
    storage.setItem(SPLIT_KEY, "1");
  } catch { /* No space or blocked: the game goes on. */ }
}

/** Forgets a profile with its save slot and record (an adult action: no screen offers it to kids yet). */
export function removeProfile(storage: Eraser, saveKey: string, id: string): ProfileStore {
  const store = readProfiles(storage);
  const profiles = store.profiles.filter(profile => profile.id !== id);
  const next = { profiles, activeId: store.activeId === id ? null : store.activeId };
  if (!writeProfiles(storage, next)) return store;      // Still on the list: what is theirs stays.
  here.set(storage, next.activeId);
  try { for (const key of [saveKey, ...OWN_KEYS]) storage.removeItem(`${key}.${id}`); storage.removeItem(BEST_PREFIX + id); } catch { /* Ignore. */ }
  return next;
}

/**
 * Wraps a Storage so that `saveKey` and `OWN_KEYS` point at the active profile's slots. Every other key passes through,
 * and `key()`/`length` enumerate the real keys, so "Reset progress" (prefix `colonia.progress.`) still wipes all.
 */
export function createProfileStorage(base: Storage, saveKey: string): Storage {
  splitShared(base);
  // With nobody yet there is nothing to hold to: the first explorer, made here or in another tab, takes what the guest did.
  const { profiles, activeId } = readProfiles(base);
  if (profiles.length > 0) here.set(base, activeId);
  const own = new Set<string>([saveKey, ...OWN_KEYS]);
  const slot = (key: string): string => {
    if (!own.has(key)) return key;
    const { activeId } = readProfiles(base);
    return activeId ? `${key}.${activeId}` : key;
  };
  return {
    getItem: key => base.getItem(slot(key)),
    setItem: (key, value) => base.setItem(slot(key), value),
    removeItem: key => base.removeItem(slot(key)),
    key: index => base.key(index),
    get length() { return base.length; },
    clear: () => base.clear(),
  };
}
