import "./ui-v2-inicio.css";
import { createInicioDialog } from "../atoms/inicio-dialog";
import { createPillButton } from "../atoms/pill-button";
import { createPrintedStripes } from "../atoms/printed-stripes";
import { getUiStrings, uiText, type UIStrings } from "../i18n";
import { createChapterPoster, type ChapterPosterData } from "../molecules/chapter-poster";

export interface ChaptersState {
  chapters: readonly ChapterPosterData[];
  /** Index of the poster shown enlarged when the menu opens. */
  selected: number;
}

export interface ChaptersActions {
  /** Called only for chapters that can be played (done or in progress), never for locked ones. */
  onPlay?: (index: number) => void;
  onBack?: () => void;
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Blueprint orbits printed on the paper (docs/diseno-ui-v2/menu-capitulos). */
function createOrbits(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "ui-chapters__orbits");
  svg.setAttribute("viewBox", "0 0 1280 720");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = '<g fill="none" stroke="rgba(47,69,111,.22)" stroke-width="1.5">'
    + '<circle cx="980" cy="-120" r="420" stroke-dasharray="14 10"/>'
    + '<circle cx="980" cy="-120" r="520" stroke-dasharray="2 12"/>'
    + '<circle cx="120" cy="820" r="300" stroke-dasharray="14 10"/></g>';
  return svg;
}

/*
 * Chapters menu, faithful to docs/diseno-ui-v2/menu-capitulos (captura-01 and 02): cream paper, "/CAPITULOS",
 * a carousel of posters with the chosen one enlarged and ringed in mustard, a progress line, Back and Play.
 * Locked and upcoming chapters are inked blue with a lock; Play hides for them so no button is dead.
 */
export function createChaptersMenu(state: ChaptersState, actions: ChaptersActions = {}, strings?: UIStrings) {
  const text = uiText(strings ?? getUiStrings("en"));
  const { dialog, stage } = createInicioDialog(text("inicio.cap.titulo"), "chapters", () => actions.onBack?.());
  const header = document.createElement("header");
  header.className = "ui-chapters__title";
  const title = document.createElement("h1");
  const slash = document.createElement("b");
  slash.setAttribute("aria-hidden", "true");
  slash.textContent = "/";
  title.append(slash, text("inicio.cap.titulo"));
  const sub = document.createElement("span");
  sub.textContent = text("inicio.cap.sub");
  header.append(title, sub);

  const rail = document.createElement("section");
  rail.className = "ui-chapters__rail";
  rail.setAttribute("aria-label", text("inicio.cap.lista"));
  const track = document.createElement("div");
  track.className = "ui-chapters__track";
  const posters = state.chapters.map(chapter => createChapterPoster(chapter, text));
  track.append(...posters);
  rail.append(track);

  const bar = document.createElement("div");
  bar.className = "ui-chapters__progress";
  bar.setAttribute("aria-hidden", "true");
  const thumb = document.createElement("i");
  thumb.style.setProperty("--count", String(posters.length));
  bar.append(thumb);

  const back = createPillButton({
    label: text("inicio.cap.volver"), variant: "ghost", className: "ui-chapters__back", onClick: actions.onBack,
  });
  back.dataset.ui = "chapters-back";
  const play = createPillButton({
    label: text("inicio.cap.jugar"), icon: "play", variant: "main", className: "ui-chapters__play",
  });
  play.dataset.ui = "chapters-play";

  let current = 0;
  function select(index: number, focus = false): void {
    current = Math.max(0, Math.min(index, posters.length - 1));
    posters.forEach((poster, i) => poster.setAttribute("aria-current", String(i === current)));
    track.style.setProperty("--shift", String(Math.max(0, Math.min(current - 1, posters.length - 3))));
    thumb.style.setProperty("--at", String(current));
    const chapter = state.chapters[current];
    play.hidden = !chapter || chapter.state === "locked" || chapter.state === "soon";
    if (focus) posters[current]?.focus();
  }
  posters.forEach((poster, i) => poster.addEventListener("click", () => select(i)));
  rail.addEventListener("keydown", event => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      select(current + (event.key === "ArrowRight" ? 1 : -1), true);
    }
  });
  play.addEventListener("click", () => { if (!play.hidden) actions.onPlay?.(current); });

  select(state.selected);
  posters[current]?.setAttribute("autofocus", "");
  stage.append(createOrbits(), header, createPrintedStripes("ui-chapters__stripes"), rail, bar, back, play);
  return { dialog, select, get current() { return current; } };
}
