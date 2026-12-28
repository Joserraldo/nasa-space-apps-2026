export interface CollectibleCardParams {
  title: string;
  /** Picture URL (printed art). */
  picture: string;
}

/** Small printed card of the result fan: art with a mustard rule and the fact title (carga-resultado). */
export function createCollectibleCard({ title, picture }: CollectibleCardParams): HTMLLIElement {
  const card = document.createElement("li");
  card.className = "ui-collectible";
  const art = document.createElement("div");
  art.className = "ui-collectible__art";
  art.style.backgroundImage = `url("${picture}")`;
  art.setAttribute("aria-hidden", "true");
  const name = document.createElement("b");
  name.textContent = title;
  card.append(art, name);
  return card;
}
