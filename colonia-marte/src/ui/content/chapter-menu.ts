import type { ChapterPosterData } from "../molecules/chapter-poster";
import type { ChapterProgressState } from "../state/chapter-progress";
import { CHAPTERS, chapterCopy, type ChapterId } from "./chapters";

type Strings = Record<string, string> | undefined;
const ORDER = Object.keys(CHAPTERS) as ChapterId[];
/** Chapters whose poster has a patch (public/ui/v2/parche-c2..c5.webp). */
const WITH_PATCH = new Set<ChapterId>(["C2", "C3", "C4", "C5"]);

/** One entry per chapter of the menu, localized, in play order. */
export function chapterMenuData(states: readonly ChapterProgressState[], strings: Strings): ChapterPosterData[] {
  return ORDER.map((id, index) => {
    const copy = chapterCopy(id, strings);
    return {
      asset: id === "Final" ? "final" : id.toLowerCase(),
      number: index + 1,
      title: copy.title,
      line: strings?.[`inicio.cap.${id}.linea`] ?? "",
      state: states[index] ?? "soon",
      patch: WITH_PATCH.has(id),
    };
  });
}

export const CHAPTER_COUNT = ORDER.length;
