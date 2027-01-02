import { describe, expect, it } from "vitest";
import { chapterStates, savedReach } from "../../src/ui/state/chapter-progress";
import {
  BEST_PREFIX, createProfile, createProfileStorage, GUEST_BEST_KEY, MAX_NAME_LENGTH, MAX_PROFILES, normalizeName,
  PROFILES_KEY, readBest, readProfiles, recordBest, removeProfile, selectProfile, checkName,
} from "../../src/ui/state/profiles";
import { resetProgress } from "../../src/ui/state/settings";

const SAVE = "colonia.progress.partida";

function memory(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, String(value)),
    removeItem: key => void data.delete(key),
    key: index => [...data.keys()][index] ?? null,
    get length() { return data.size; },
    clear: () => data.clear(),
  };
}
const ids = (...list: string[]) => () => list.shift() ?? "fallback1";

describe("profile names", () => {
  it("keeps letters, digits, space, underscore and hyphen and caps the length", () => {
    expect(normalizeName("  Sofía   Luz ")).toBe("Sofía Luz");
    expect(normalizeName("<b>Nico</b>")).toBe("bNicob");
    expect(normalizeName("Ana!!! 😀")).toBe("Ana");
    expect(normalizeName("x".repeat(40))).toHaveLength(MAX_NAME_LENGTH);
    expect([...normalizeName("é".repeat(30))]).toHaveLength(MAX_NAME_LENGTH);
  });

  it("rejects empty names and duplicates ignoring case", () => {
    expect(checkName("   ", [])).toEqual({ ok: false, reason: "empty" });
    expect(checkName("!!!", [])).toEqual({ ok: false, reason: "empty" });
    const existing = [{ id: "a", name: "Sofía", color: "amber" as const }];
    expect(checkName("SOFÍA", existing)).toEqual({ ok: false, reason: "taken" });
    expect(checkName("Mateo", existing)).toEqual({ ok: true, name: "Mateo" });
  });
});

describe("profile store", () => {
  it("creates, activates and persists profiles under a versioned key", () => {
    const storage = memory();
    const made = createProfile(storage, SAVE, "Nico", "cyan", ids("n1"));
    expect(made).toEqual({ ok: true, profile: { id: "n1", name: "Nico", color: "cyan" } });
    expect(JSON.parse(storage.getItem(PROFILES_KEY)!)).toMatchObject({ version: 1, activeId: "n1" });
    expect(readProfiles(storage).profiles).toHaveLength(1);
    createProfile(storage, SAVE, "Luz", "rust", ids("l1"));
    expect(readProfiles(storage).activeId).toBe("l1");
    expect(selectProfile(storage, "n1").activeId).toBe("n1");
    expect(selectProfile(storage, "ghost").activeId).toBeNull();
  });

  it("refuses bad names, duplicates and more than the maximum", () => {
    const storage = memory();
    expect(createProfile(storage, SAVE, "  ", "amber")).toEqual({ ok: false, reason: "empty" });
    createProfile(storage, SAVE, "Nico", "amber", ids("n1"));
    expect(createProfile(storage, SAVE, "nico", "amber")).toEqual({ ok: false, reason: "taken" });
    for (let i = 1; i < MAX_PROFILES; i++) expect(createProfile(storage, SAVE, `Kid${i}`, "mist").ok).toBe(true);
    expect(createProfile(storage, SAVE, "Extra", "mist")).toEqual({ ok: false, reason: "full" });
    expect(readProfiles(storage).profiles).toHaveLength(MAX_PROFILES);
  });

  it("drops malformed data instead of throwing", () => {
    expect(readProfiles(memory()).profiles).toEqual([]);
    expect(readProfiles(memory({ [PROFILES_KEY]: "{not json" })).profiles).toEqual([]);
    expect(readProfiles(memory({ [PROFILES_KEY]: '{"version":2,"profiles":[]}' })).profiles).toEqual([]);
    const messy = JSON.stringify({
      version: 1,
      activeId: "ghost",
      profiles: [
        { id: "ok1", name: "Ana", color: "amber" },
        { id: "ok1", name: "Dup", color: "amber" },
        { id: "BAD ID", name: "Bad", color: "amber" },
        { id: "c1", name: "Color", color: "pink" },
        { id: "n1", name: "###", color: "rust" },
        { id: "s1", name: `<script>${"a".repeat(50)}`, color: "green" },
        null,
        "text",
      ],
    });
    const store = readProfiles(memory({ [PROFILES_KEY]: messy }));
    expect(store.profiles.map(p => p.id)).toEqual(["ok1", "s1"]);
    expect(store.profiles[1]!.name.length).toBeLessThanOrEqual(MAX_NAME_LENGTH);
    expect(store.activeId).toBeNull();
  });

  it("removes a profile with its save and record", () => {
    const storage = memory();
    createProfile(storage, SAVE, "Nico", "amber", ids("n1"));
    storage.setItem(`${SAVE}.n1`, "{}");
    recordBest(storage, "n1", 2);
    expect(removeProfile(storage, SAVE, "n1")).toEqual({ profiles: [], activeId: null });
    expect(storage.getItem(`${SAVE}.n1`)).toBeNull();
    expect(readBest(storage, "n1")).toBe(0);
  });
});

describe("best chapter record", () => {
  it("only moves forward and ignores garbage", () => {
    const storage = memory({ [`${BEST_PREFIX}x`]: "abc" });
    expect(readBest(storage, "x")).toBe(0);
    expect(recordBest(storage, "x", 2)).toBe(2);
    expect(recordBest(storage, "x", 1)).toBe(2);
    expect(recordBest(storage, null, 1)).toBe(1);
    expect(storage.getItem(GUEST_BEST_KEY)).toBe("1");
  });
});

describe("profile storage", () => {
  it("leaves the save key alone without an active profile", () => {
    const base = memory({ [SAVE]: "legacy" });
    const storage = createProfileStorage(base, SAVE);
    expect(storage.getItem(SAVE)).toBe("legacy");
    storage.setItem(SAVE, "next");
    expect(base.getItem(SAVE)).toBe("next");
  });

  it("redirects only the save key to the active profile", () => {
    const base = memory();
    const storage = createProfileStorage(base, SAVE);
    createProfile(base, SAVE, "Nico", "cyan", ids("n1"));
    storage.setItem(SAVE, "nico-save");
    storage.setItem("colonia.settings.v1", "s");
    expect(base.getItem(`${SAVE}.n1`)).toBe("nico-save");
    expect(base.getItem(SAVE)).toBeNull();
    expect(base.getItem("colonia.settings.v1")).toBe("s");
    createProfile(base, SAVE, "Luz", "rust", ids("l1"));
    expect(storage.getItem(SAVE)).toBeNull();
    selectProfile(base, "n1");
    expect(storage.getItem(SAVE)).toBe("nico-save");
    storage.removeItem(SAVE);
    expect(base.getItem(`${SAVE}.n1`)).toBeNull();
  });

  it("gives the first profile the guest save and record", () => {
    const base = memory({ [SAVE]: "legacy", [GUEST_BEST_KEY]: "2" });
    createProfile(base, SAVE, "Nico", "amber", ids("n1"));
    expect(base.getItem(`${SAVE}.n1`)).toBe("legacy");
    expect(base.getItem(SAVE)).toBeNull();
    expect(readBest(base, "n1")).toBe(2);
    expect(base.getItem(GUEST_BEST_KEY)).toBeNull();
  });

  it("does not hand the guest save to later profiles", () => {
    const base = memory();
    createProfile(base, SAVE, "Nico", "amber", ids("n1"));
    base.setItem(SAVE, "guest-again");
    createProfile(base, SAVE, "Luz", "rust", ids("l1"));
    expect(base.getItem(`${SAVE}.l1`)).toBeNull();
  });

  it("Reset progress wipes saves and records but keeps the nicknames", () => {
    const base = memory();
    const storage = createProfileStorage(base, SAVE);
    createProfile(base, SAVE, "Nico", "amber", ids("n1"));
    storage.setItem(SAVE, "x");
    recordBest(base, "n1", 2);
    resetProgress(storage);
    expect(base.getItem(`${SAVE}.n1`)).toBeNull();
    expect(readBest(base, "n1")).toBe(0);
    expect(readProfiles(base).profiles).toHaveLength(1);
  });
});

describe("chapter progress", () => {
  const save = (capitulo: number, fase: string, resultado = "en_curso") => ({ capitulo, fase, partida: { resultado } });

  it("reads the chapter in progress from a save", () => {
    expect(savedReach(null)).toBe(0);
    expect(savedReach(save(1, "escena"))).toBe(1);
    expect(savedReach(save(1, "resultado", "fallo"))).toBe(1);
    expect(savedReach(save(1, "resultado", "exito"))).toBe(2);
    expect(savedReach(save(2, "terminado"))).toBe(3);
  });

  it("marks done, now, locked and soon", () => {
    expect(chapterStates(1, 3, 6)).toEqual(["done", "now", "locked", "soon", "soon", "soon"]);
    expect(chapterStates(0, 3, 6)).toEqual(["now", "locked", "locked", "soon", "soon", "soon"]);
    expect(chapterStates(3, 3, 6)).toEqual(["done", "done", "done", "soon", "soon", "soon"]);
  });
});

describe("what belongs to each explorer", () => {
  const TRIP = "colonia.progress.viaje", SPROUT = "colonia.progress.brote";
  /** A store that runs out of space when it is asked to write a key that matches. */
  const full = (base: Storage, when: RegExp): Storage => ({
    getItem: key => base.getItem(key), removeItem: key => base.removeItem(key), key: index => base.key(index), clear: () => base.clear(),
    get length() { return base.length; },
    setItem: (key, value) => { if (when.test(key)) throw new Error("QuotaExceededError"); base.setItem(key, value); },
  });

  it("keeps the trip and the sprout of two explorers apart", () => {
    const base = memory(), storage = createProfileStorage(base, SAVE);
    createProfile(base, SAVE, "Ana", "amber", ids("a1"));
    storage.setItem(TRIP, "ana-trip"); storage.setItem(SPROUT, "ana-sprout");
    createProfile(base, SAVE, "Leo", "cyan", ids("l1"));
    expect(storage.getItem(TRIP)).toBeNull(); expect(storage.getItem(SPROUT)).toBeNull();
    storage.setItem(TRIP, "leo-trip"); storage.removeItem(SPROUT);
    selectProfile(base, "a1");
    expect(storage.getItem(TRIP)).toBe("ana-trip"); expect(storage.getItem(SPROUT)).toBe("ana-sprout");
    removeProfile(base, SAVE, "a1");
    expect(base.getItem(`${TRIP}.a1`)).toBeNull(); expect(base.getItem(`${SPROUT}.a1`)).toBeNull(); expect(base.getItem(`${TRIP}.l1`)).toBe("leo-trip");
  });

  it("gives the first profile the trip and the sprout of the guest", () => {
    const base = memory({ [TRIP]: "t", [SPROUT]: "s" }), storage = createProfileStorage(base, SAVE);
    createProfile(base, SAVE, "Ana", "amber", ids("a1"));
    expect(storage.getItem(TRIP)).toBe("t"); expect(storage.getItem(SPROUT)).toBe("s");
    expect(base.getItem(TRIP)).toBeNull();
  });

  it("hands what was shared to whoever was playing, only once", () => {
    const profiles = JSON.stringify({ version: 1, profiles: [{ id: "a1", name: "Ana", color: "amber" }], activeId: "a1" });
    const base = memory({ [PROFILES_KEY]: profiles, [TRIP]: "old" });
    expect(createProfileStorage(base, SAVE).getItem(TRIP)).toBe("old");
    // A guest plays later: that trip is not Ana's.
    selectProfile(base, null); createProfileStorage(base, SAVE).setItem(TRIP, "guest"); selectProfile(base, "a1");
    expect(createProfileStorage(base, SAVE).getItem(TRIP)).toBe("old");
    expect(base.getItem(TRIP)).toBe("guest");
  });

  it("tries again when there was no space, and never writes over what came after", () => {
    const profiles = JSON.stringify({ version: 1, profiles: [{ id: "a1", name: "Ana", color: "amber" }], activeId: "a1" });
    for (const when of [/brote\./, /viaje\./, /split/]) {
      const base = memory({ [PROFILES_KEY]: profiles, [TRIP]: "old", [SPROUT]: "s" });
      createProfileStorage(full(base, when), SAVE);
      const later = createProfileStorage(base, SAVE);
      expect(later.getItem(TRIP), String(when)).toBe("old"); expect(later.getItem(SPROUT), String(when)).toBe("s");
    }
    const base = memory({ [PROFILES_KEY]: profiles, [TRIP]: "old", [`${TRIP}.a1`]: "new" });
    expect(createProfileStorage(base, SAVE).getItem(TRIP)).toBe("new");
  });

  it("does not save over another explorer when two tabs play at once", () => {
    const data = memory(), tab = (): Storage => full(data, /never/), one = tab(), two = tab();
    createProfile(one, SAVE, "Ana", "amber", ids("a1")); createProfile(one, SAVE, "Leo", "cyan", ids("l1")); selectProfile(one, "a1");
    const ana = createProfileStorage(one, SAVE), leo = createProfileStorage(two, SAVE);
    ana.setItem(SAVE, "ana"); selectProfile(two, "l1"); leo.setItem(SAVE, "leo");
    ana.setItem(SAVE, "ana 2"); ana.setItem(TRIP, "ana trip");
    expect(data.getItem(`${SAVE}.l1`)).toBe("leo"); expect(data.getItem(`${SAVE}.a1`)).toBe("ana 2"); expect(leo.getItem(TRIP)).toBeNull();
    expect(readProfiles(one).activeId).toBe("a1"); expect(readProfiles(two).activeId).toBe("l1");
    // Opening it and playing is enough, without choosing anybody.
    const three = tab(), same = createProfileStorage(three, SAVE); selectProfile(one, "a1"); same.setItem(SAVE, "leo 2");
    expect(data.getItem(`${SAVE}.l1`)).toBe("leo 2"); expect(data.getItem(`${SAVE}.a1`)).toBe("ana 2"); selectProfile(two, "l1");
    // A new tab begins with the last one chosen, and one erased in the other tab is nobody here.
    expect(readProfiles(tab()).activeId).toBe("l1");
    removeProfile(two, SAVE, "a1"); expect(readProfiles(one).activeId).toBeNull();
  });

  it("follows the first explorer made in another tab, who takes what the guest did", () => {
    const data = memory(), one = full(data, /never/), two = full(data, /never/), guest = createProfileStorage(one, SAVE);
    guest.setItem(SAVE, "1"); createProfile(two, SAVE, "Ana", "amber", ids("a1")); guest.setItem(SAVE, "2");
    expect(data.getItem(`${SAVE}.a1`)).toBe("2"); expect(data.getItem(SAVE)).toBeNull();
  });

  it("does not erase what an explorer has when they cannot be taken off the list", () => {
    const base = memory(); createProfile(base, SAVE, "Ana", "amber", ids("a1")); base.setItem(`${SAVE}.a1`, "x");
    expect(removeProfile(full(base, /profiles/), SAVE, "a1").profiles).toHaveLength(1);
    expect(base.getItem(`${SAVE}.a1`)).toBe("x");
  });

  it("erases the progress of everybody, the guest too", () => {
    const base = memory(), storage = createProfileStorage(base, SAVE);
    createProfile(base, SAVE, "Ana", "amber", ids("a1")); storage.setItem(TRIP, "a");
    selectProfile(base, null); for (const key of [SAVE, TRIP, SPROUT]) storage.setItem(key, "guest");
    selectProfile(base, "a1"); resetProgress(base);
    for (const key of [SAVE, TRIP, SPROUT, `${TRIP}.a1`]) expect(base.getItem(key), key).toBeNull();
  });

  it("loses nothing of the guest when there is no space, wherever it runs out", () => {
    for (const when of [/profiles\.v1/, /partida\./, /viaje\./, /best\.a1/]) {
      const start = { [SAVE]: "save", [TRIP]: "t", [GUEST_BEST_KEY]: "2" }, base = memory(start);
      createProfile(full(base, when), SAVE, "Ana", "amber", ids("a1"));
      for (const [key, value] of Object.entries(start)) expect(base.getItem(key), `${when} ${key}`).toBe(value);
      expect(base.length).toBe(3);
    }
  });
});
