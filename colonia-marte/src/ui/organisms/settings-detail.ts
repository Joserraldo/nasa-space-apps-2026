import { voiceText } from "../atoms/hud-atoms";
import { createMenuPill } from "../atoms/menu-pill";
import { CREDITS } from "../content/credits";
import type { uiText } from "../i18n";

type Text = ReturnType<typeof uiText>;

function credits(text: Text): HTMLElement {
  const content = document.createElement("div");
  content.className = "ui-v2-credits";
  for (const { sources, license, details } of CREDITS) {
    const entry = document.createElement("section");
    entry.className = "ui-v2-credits__entry";
    for (const { title, author, url } of sources) {
      const link = voiceText(
        "a",
        "ui-v2-credits__source",
        text("componente.ajustes.creditos.autor", { title, author }),
      );
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener";
      entry.append(link);
    }
    for (const [index, line] of [license, ...details].entries()) {
      if (!line) continue;
      const paragraph = voiceText("p", index === 0 ? "ui-v2-credits__license" : "", line);
      paragraph.setAttribute("lang", "en");
      entry.append(paragraph);
    }
    content.append(entry);
  }
  return content;
}

/** Sub-screen with the credits list. `back` returns to the options. */
export function createCreditsView(text: Text, onBack: () => void) {
  const root = document.createElement("section");
  root.className = "ui-v2-detail";
  const back = createMenuPill({ label: text("componente.ajustes.creditos.volver"), icon: "back" });
  back.addEventListener("click", onBack);
  root.append(voiceText("h2", "ui-v2-detail__title", text("componente.ajustes.creditos")), credits(text), back);
  return { root, back };
}

/** Sub-screen that asks before erasing the saved game. */
export function createResetView(text: Text, id: string, onKeep: () => void, onErase: () => void) {
  const root = document.createElement("section");
  root.className = "ui-v2-detail";
  const question = voiceText("h2", "ui-v2-detail__title", text("componente.ajustes.reiniciar.pregunta"));
  question.id = `${id}-reset-title`;
  const keep = createMenuPill({ label: text("componente.ajustes.conservar"), icon: "back", main: true });
  const erase = createMenuPill({ label: text("componente.ajustes.borrar"), icon: "trash" });
  keep.addEventListener("click", onKeep);
  erase.addEventListener("click", onErase);
  for (const button of [keep, erase]) button.setAttribute("aria-describedby", question.id);
  root.append(question, keep, erase);
  return { root, keep };
}
