import titulo from "../foundation/little-giant-leap.svg?raw";
import "../foundation/letra.css";
import "./title-screen.css";
import "./language-screen.css";
import { getUiStrings, uiText, type UILanguage } from "../i18n";

/** The very first screen: her title over the arrival picture and the two languages, each written in itself. */
export function createLanguageScreen(suggestion: UILanguage, onChoose: (language: UILanguage) => void) {
  const text = uiText(getUiStrings(suggestion));
  const dialog = document.createElement("dialog");
  dialog.className = "leap leap-idioma";
  dialog.setAttribute("aria-label", text("componente.ajustes.idioma"));
  dialog.addEventListener("cancel", event => event.preventDefault());
  const heading = document.createElement("h1");
  heading.className = "leap-titulo";
  heading.setAttribute("lang", "en");
  heading.innerHTML = titulo;
  const options = document.createElement("div");
  options.className = "leap-lista leap-menu";
  const buttons = (["en", "es"] as const).map(language => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "leap-opcion";
    button.setAttribute("lang", language);
    button.textContent = text(`componente.ajustes.idioma.${language}`);
    if (language === suggestion) button.setAttribute("autofocus", "");
    button.addEventListener("click", () => onChoose(language));
    return button;
  });
  options.addEventListener("keydown", event => {
    const index = buttons.findIndex(button => button === event.target);
    if (index === -1 || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    buttons[1 - index]!.focus();
  });
  options.append(...buttons);
  dialog.append(heading, options);
  return { dialog };
}
