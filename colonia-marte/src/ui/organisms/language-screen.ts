import "./language-screen.css";
import { getUiStrings, uiText, type UILanguage } from "../i18n";

export function createLanguageScreen(suggestion: UILanguage, onChoose: (language: UILanguage) => void) {
  const text = uiText(getUiStrings(suggestion));
  const dialog = document.createElement("dialog");
  dialog.className = "ui-pause ui-menu-screen ui-language-screen";
  dialog.setAttribute("aria-label", text("componente.ajustes.idioma"));
  dialog.addEventListener("cancel", event => event.preventDefault());

  const content = document.createElement("div");
  content.className = "ui-pause__slab ui-language-screen__slab";
  const title = document.createElement("h1");
  title.className = "ui-pause__title ui-language-screen__title";
  title.setAttribute("lang", "es");
  title.textContent = "COLONIA MARTE";
  const options = document.createElement("div");
  options.className = "ui-language-screen__options";
  const buttons = (["en", "es"] as const).map(language => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ui-pause__item ui-language-screen__option";
    button.setAttribute("lang", language);
    button.textContent = text(`componente.ajustes.idioma.${language}`);
    if (language === suggestion) {
      button.classList.add("ui-language-screen__option--suggested");
      button.setAttribute("autofocus", "");
    }
    button.addEventListener("click", () => onChoose(language));
    return button;
  });
  options.addEventListener("keydown", event => {
    const index = buttons.findIndex(button => button === event.target);
    if (index === -1 || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    buttons[1 - index].focus();
  });
  options.append(...buttons);
  const hex = document.createElement("div");
  hex.className = "ui-pause__hex";
  hex.setAttribute("aria-hidden", "true");
  content.append(title, options);
  dialog.append(hex, content);
  return { dialog };
}
