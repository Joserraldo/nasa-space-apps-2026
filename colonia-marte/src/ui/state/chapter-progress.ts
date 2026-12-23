/** Which chapters are done, in progress, locked or not built yet. Pure: the game passes what it knows. */
export type ChapterProgressState = "done" | "now" | "locked" | "soon";

/** The part of a saved game this needs (structurally compatible with the game's `Juego`). */
export interface SavedProgress { capitulo: number; fase: string; partida: { resultado: string } }

/** 0-based index of the chapter in progress according to a save (the next one once a chapter is won). */
export function savedReach(save: SavedProgress | null | undefined): number {
  if (!save) return 0;
  const won = save.fase === "terminado" || (save.fase === "resultado" && save.partida.resultado === "exito");
  return Math.max(0, save.capitulo) + (won ? 1 : 0);
}

/**
 * @param reached chapter in progress (0-based); everything before it is done
 * @param playable how many chapters the game can play today (the rest are "soon")
 * @param total how many chapters the menu shows
 */
export function chapterStates(reached: number, playable: number, total: number): ChapterProgressState[] {
  return Array.from({ length: total }, (_, index): ChapterProgressState => {
    if (index >= playable) return "soon";
    if (index < reached) return "done";
    return index === reached ? "now" : "locked";
  });
}
