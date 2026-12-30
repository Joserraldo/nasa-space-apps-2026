import { setPrintedText } from "../atoms/printed-text";

/** Mission card (top left): "MISSION n", chapter title and a printed summary with mustard words. */
export function createMapMissionCard() {
  const element = document.createElement("section");
  element.className = "ui-game-map__card";
  const over = document.createElement("small");
  const title = document.createElement("h3");
  const summary = document.createElement("p");
  element.append(over, title, summary);
  return {
    element,
    setOver(value: string) {
      over.textContent = value;
    },
    setMission(titleText: string, summaryText: string) {
      title.textContent = titleText;
      setPrintedText(summary, summaryText);
      summary.hidden = !summaryText;
    },
  };
}
