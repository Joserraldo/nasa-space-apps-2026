import { createResultPill } from "../atoms/result-pill";
import { uiText, type UIStrings } from "../i18n";
import { createCollectibleCard, type CollectibleCardParams } from "../molecules/collectible-card";
import "./ui-v2-partida.css";

export interface ChapterResultState {
  number: number;
  /** Earned patch art; chapters without one show their poster as a round seal. */
  patch?: string;
  poster: string;
  /** Up to three collectible facts. */
  cards: CollectibleCardParams[];
  /** Spoken line of the result (read aloud, visually hidden: the cards carry the content). */
  voiceLine: string;
  /** Label of the continue button, already worded ("Seguir: Comida para todos"). */
  action: string;
}

interface ChapterResultActions {
  onNext: () => void;
  onChapters?: () => void;
}

const MENU_ICON = '<path d="M4 6h16M4 12h16M4 18h10" stroke-width="2.5"/>';

/**
 * Chapter result (carga-resultado/captura-resultado): printed paper with rays, the earned patch as the hero,
 * "mission complete", up to three collectible cards in a fan, and the way on. The chapters button only
 * exists when the game can really open the chapters menu.
 */
export function createChapterResult(
  state: ChapterResultState,
  { onNext, onChapters }: ChapterResultActions,
  strings?: UIStrings,
) {
  const text = uiText(strings);
  const title = text("componente.resultado.titulo");
  const root = document.createElement("section");
  root.className = "ui-result";
  root.setAttribute("aria-label", title);

  const hero = document.createElement("div");
  hero.className = "ui-result__hero";
  const burst = document.createElement("div");
  burst.className = "ui-result__burst";
  burst.setAttribute("aria-hidden", "true");
  const patch = document.createElement("img");
  patch.className = "ui-result__patch";
  patch.src = state.patch ?? state.poster;
  patch.alt = text("componente.resultado.parche", { n: state.number });
  patch.decoding = "async";
  if (!state.patch) patch.classList.add("ui-result__patch--poster");
  hero.append(burst, patch);

  const heading = document.createElement("h1");
  heading.className = "ui-result__title";
  heading.tabIndex = -1;
  const slash = document.createElement("b");
  slash.textContent = "/";
  slash.setAttribute("aria-hidden", "true");
  heading.append(slash, title);

  const voice = document.createElement("p");
  voice.className = "ui-result__voice";
  voice.textContent = state.voiceLine;
  voice.dataset.voiceLine = state.voiceLine;
  voice.dataset.leer = "";

  const hand = document.createElement("ul");
  hand.className = "ui-result__hand";
  hand.setAttribute("aria-label", text("componente.resultado.datos"));
  hand.dataset.count = String(state.cards.length);
  state.cards.forEach((card, i) => {
    const item = createCollectibleCard(card);
    item.style.setProperty("--i", String(i));
    hand.append(item);
  });

  const actions = document.createElement("div");
  actions.className = "ui-result__actions";
  if (onChapters) {
    actions.append(
      createResultPill({
        label: text("componente.resultado.capitulos"),
        variant: "quiet",
        icon: MENU_ICON,
        onClick: onChapters,
      }),
    );
  }
  const next = createResultPill({ label: state.action, variant: "main", onClick: onNext });
  next.classList.add("ui-result__next");
  actions.append(next);

  root.append(hero, heading, voice, hand, actions);
  return { root, heading, next };
}
