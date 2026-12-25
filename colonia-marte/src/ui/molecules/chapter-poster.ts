import { INICIO_ICONS } from "../atoms/inicio-icons";
import { lineIcon } from "../atoms/line-icon";
import type { ChapterProgressState } from "../state/chapter-progress";

type Text = (key: string, values?: Record<string, string | number>) => string;

const NUEVOS: ReadonlySet<string> = new Set(["c1", "c3"]);

export interface ChapterPosterData {
  /** Poster and patch file names: poster-<asset>.webp, parche-<asset>.webp. */
  asset: string;
  number: number;
  title: string;
  line: string;
  state: ChapterProgressState;
  /** Has a patch image (chapters 2 to 5). */
  patch: boolean;
}

function badge(label: string, icon: keyof typeof INICIO_ICONS | null, now: boolean): HTMLElement {
  const element = document.createElement("span");
  element.className = now ? "ui-poster__badge ui-poster__badge--now" : "ui-poster__badge";
  if (icon) element.append(lineIcon(INICIO_ICONS[icon]));
  element.append(label);
  return element;
}

function image(className: string, src: string): HTMLImageElement {
  const element = document.createElement("img");
  Object.assign(element, { className, src, alt: "", decoding: "async" });
  return element;
}

/** One printed poster of the chapters carousel. Locked and upcoming ones are inked blue with a lock. */
export function createChapterPoster(data: ChapterPosterData, text: Text): HTMLButtonElement {
  const locked = data.state === "locked" || data.state === "soon";
  const poster = document.createElement("button");
  poster.type = "button";
  poster.className = locked ? "ui-poster ui-poster--locked" : "ui-poster";
  poster.dataset.ui = "chapter-poster";
  poster.dataset.chapter = String(data.number);
  poster.dataset.state = data.state;
  const stateLabel = {
    done: text("inicio.cap.hecho"),
    now: text("inicio.cap.encurso"),
    soon: text("inicio.cap.proximamente"),
    locked: text("inicio.cap.bloqueado", { n: data.number - 1 }),
  }[data.state];
  const name = text("inicio.cap.etiqueta", { n: data.number, title: data.title, estado: stateLabel });
  poster.setAttribute("aria-label", name);
  // Chapters already in the illustrated look use a picture taken from the game itself.
  poster.append(image("ui-poster__art", NUEVOS.has(data.asset) ? `/ui/letra/poster-${data.asset}.webp` : `/ui/v2/poster-${data.asset}.webp`));
  if (data.state === "done") poster.append(badge(text("inicio.cap.hecho"), "check", false));
  if (data.state === "now") poster.append(badge(text("inicio.cap.encurso"), null, true));
  if (data.patch && !locked) poster.append(image("ui-poster__patch", `/ui/v2/parche-${data.asset}.webp`));
  if (locked) {
    const lock = document.createElement("div");
    lock.className = "ui-poster__lock";
    lock.append(lineIcon(INICIO_ICONS.lock), stateLabel);
    poster.append(lock);
  }
  const info = document.createElement("div");
  info.className = "ui-poster__info";
  const over = document.createElement("div");
  over.className = "ui-poster__over";
  over.textContent = text("inicio.titulo.capitulo", { n: data.number });
  const title = document.createElement("h2");
  title.textContent = data.title;
  const line = document.createElement("p");
  line.textContent = data.line;
  info.append(over, title, line);
  poster.append(info);
  return poster;
}
