/** Printed backdrop of the mission map (mapa-sw): photo discs, orbits and crosshair, rust lines, big names. */
const SVG_NS = "http://www.w3.org/2000/svg";

const PRINT = `<g fill="none" stroke="rgb(238 244 250 / 22%)" stroke-width="1.5">
  <circle cx="700" cy="330" r="500" stroke-dasharray="14 10"/>
  <circle cx="700" cy="330" r="560" stroke-dasharray="2 12"/>
  <circle cx="60" cy="380" r="360" stroke-dasharray="14 10"/>
  <line x1="700" y1="-10" x2="700" y2="40" stroke-width="2"/>
  <circle cx="120" cy="380" r="58" stroke-dasharray="4 6"/><circle cx="120" cy="380" r="6"/>
  <line x1="40" y1="380" x2="96" y2="380"/><line x1="144" y1="380" x2="200" y2="380"/>
  <line x1="120" y1="300" x2="120" y2="356"/><line x1="120" y1="404" x2="120" y2="460"/>
</g>
<g fill="none" stroke="#c96a3c" stroke-width="3" opacity=".8">
  <path d="M -20 704 L 330 704 Q 352 704 364 730"/><path d="M -20 712 L 326 712 Q 342 712 350 730"/>
</g>`;

const chapterPhoto = (chapter: number) => (chapter <= 1 ? "/ui/v2/mapa-marte.webp" : "/ui/v2/mapa-jezero.webp");

function photo(src: string, className?: string): HTMLImageElement {
  const image = document.createElement("img");
  Object.assign(image, { alt: "", decoding: "async", loading: "lazy" });
  if (className) image.className = className;
  if (src) image.src = src;
  return image;
}

function disc(className: string, image: HTMLImageElement): HTMLDivElement {
  const element = document.createElement("div");
  element.className = className;
  element.append(image);
  return element;
}

function printLayer(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "ui-game-map__print");
  svg.setAttribute("viewBox", "0 0 1280 720");
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = PRINT;
  return svg;
}

interface BackdropText {
  planet: string;
  mars: string;
  ship: string;
  crater: string;
}

/** Elements go behind the route (`back`) and in front of it (`names`), as in the mockup's layer order. */
export function createMapBackdrop(text: BackdropText) {
  const chartPhoto = photo("", "ui-game-map__photo");
  const back = [
    disc("ui-game-map__planet", photo("/ui/v2/mapa-marte.webp")),
    disc("ui-game-map__chart", chartPhoto),
    printLayer(),
  ];

  const planetName = document.createElement("p");
  planetName.className = "ui-game-map__place ui-game-map__place--planet";
  const planetOver = document.createElement("small");
  planetOver.textContent = text.planet;
  planetName.append(planetOver, text.mars);

  const placeName = document.createElement("p");
  placeName.className = "ui-game-map__place";
  const placeOver = document.createElement("small");
  const placeWord = document.createElement("b");
  placeName.append(placeOver, placeWord);

  return {
    back,
    names: [planetName, placeName],
    setChapter(chapter: number, area: string) {
      chartPhoto.src = chapterPhoto(chapter);
      placeOver.textContent = chapter <= 1 ? text.ship : text.crater;
      placeWord.textContent = area.split(",")[0]!;
      // The name always fits on one line (the mockup's JEZERO is 6 letters at 76 px).
      placeName.style.setProperty("--chars", String(Math.max(6, placeWord.textContent.length)));
    },
  };
}
