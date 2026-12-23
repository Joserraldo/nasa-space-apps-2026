export interface FactCardParams {
  over: string;
  title: string;
  body: string;
  /** Picture URL of the place the fact belongs to (printed art). */
  picture: string;
  /** Chapter patch shown on the picture corner; omitted when the chapter has none. */
  patch?: string;
  count: string;
  keep: string;
  onKeep: () => void;
}

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/**
 * Collectible fact card (avisos/captura-dato): printed cream paper, art with the three stripes, the chapter
 * patch, the fact and a "keep" button. It sits on a soft local veil so the scene stays visible.
 */
export function createFactCard({ over, title, body, picture, patch, count, keep, onKeep }: FactCardParams) {
  const root = node("section", "ui-fact");
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", `${over}: ${title}`);
  const card = node("div", "ui-fact__card");
  const art = node("div", "ui-fact__art");
  art.style.backgroundImage = `url("${picture}")`;
  card.append(art);
  if (patch) {
    const seal = node("img", "ui-fact__patch");
    seal.src = patch;
    seal.alt = "";
    card.append(seal);
  }
  const text = node("div", "ui-fact__text");
  const button = node("button", "ui-fact__keep", keep);
  button.type = "button";
  button.addEventListener("click", onKeep);
  const row = node("div", "ui-fact__row");
  row.append(node("span", "ui-fact__count", count), button);
  text.append(
    node("div", "ui-fact__over", over),
    node("h3", "ui-fact__title", title),
    node("p", "ui-fact__body", body),
    row,
  );
  card.append(text);
  root.append(node("div", "ui-fact__veil"), card);
  return { root, button };
}
