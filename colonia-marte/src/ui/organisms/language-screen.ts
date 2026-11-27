import "./language-screen.css";
import { createHudFrame, hudFrameContent } from "../atoms/hud-atoms";
import { getUiStrings, uiText, type UILanguage } from "../i18n";

export function createLanguageScreen(suggestion: UILanguage, onChoose: (language: UILanguage) => void) {
  const text = uiText(getUiStrings(suggestion));
  const dialog = document.createElement("dialog");
  dialog.className = "ui-language-screen";
  dialog.setAttribute("aria-label", text("componente.ajustes.idioma"));
  dialog.addEventListener("cancel", event => event.preventDefault());

  const frame = createHudFrame({ corner: "octagon", double: false, detail: false });
  frame.classList.add("ui-language-screen__slab");
  const buttons = (["en", "es"] as const).map(language => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ui-language-screen__option";
    button.setAttribute("lang", language);
    button.textContent = text(`componente.ajustes.idioma.${language}`);
    if (language === suggestion) button.setAttribute("autofocus", "");
    button.addEventListener("click", () => onChoose(language));
    return button;
  });
  frame.addEventListener("keydown", event => {
    const index = buttons.findIndex(button => button === event.target);
    if (index === -1 || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    buttons[1 - index].focus();
  });
  hudFrameContent(frame).append(...buttons);
  dialog.append(frame);
  return { dialog };
}
