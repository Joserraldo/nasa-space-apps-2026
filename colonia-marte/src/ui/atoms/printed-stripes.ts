/** The three printed stripes (steel, mist, mustard) under the paper screen titles. */
export function createPrintedStripes(className = ""): HTMLElement {
  const stripes = document.createElement("div");
  stripes.className = `ui-stripes ${className}`.trim();
  stripes.setAttribute("aria-hidden", "true");
  stripes.append(document.createElement("i"), document.createElement("i"), document.createElement("i"));
  return stripes;
}
