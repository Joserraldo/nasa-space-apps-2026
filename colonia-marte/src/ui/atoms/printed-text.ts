/** Splits "plain *mustard* plain" into parts; odd indexes are the highlighted words. */
export function printedParts(text: string): { text: string; highlight: boolean }[] {
  return text.split("*")
    .map((part, i) => ({ text: part, highlight: i % 2 === 1 }))
    .filter(part => part.text.length > 0);
}

/** Fills `target` with text whose *asterisk* words are printed in mustard, as DOM nodes (never HTML). */
export function setPrintedText(target: HTMLElement, text: string, highlightClass = "ui-game-map__hl"): void {
  target.replaceChildren(...printedParts(text).map(part => {
    if (!part.highlight) return document.createTextNode(part.text);
    const word = document.createElement("span");
    word.className = highlightClass;
    word.textContent = part.text;
    return word;
  }));
}
