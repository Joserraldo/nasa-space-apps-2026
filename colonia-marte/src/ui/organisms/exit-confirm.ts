import { voiceText } from "../atoms/hud-atoms";
import { menuIcon } from "../atoms/menu-icons";
import { createMenuPill } from "../atoms/menu-pill";
import { uiText, type UIStrings } from "../i18n";
import { createMenuSheet, createSheetHead } from "../molecules/menu-sheet";

export interface ExitConfirmCallbacks {
  /** "Keep playing": the game goes on. */
  onStay: () => void;
  /** "Exit": leave the mission. */
  onExit: () => void;
}

/** "Leave the mission?" confirmation (UI v2, docs/diseno-ui-v2/pausa/captura-salir.png). Alert dialog. */
export function createExitConfirm({ onStay, onExit }: ExitConfirmCallbacks, strings?: UIStrings) {
  const text = uiText(strings);
  const dialog = createMenuSheet({ kind: "exit", alert: true });
  const icon = document.createElement("div");
  icon.className = "ui-v2-exit__icon";
  icon.append(menuIcon("exit"));
  const { head, heading } = createSheetHead(text("componente.v2.salir.titulo"));
  const detail = voiceText("p", "ui-v2-exit__text", text("componente.v2.salir.texto"));
  detail.id = `${heading.id}-text`;
  dialog.setAttribute("aria-labelledby", heading.id);
  dialog.setAttribute("aria-describedby", detail.id);
  const stay = createMenuPill({ label: text("componente.v2.salir.seguir"), main: true });
  const leave = createMenuPill({ label: text("componente.v2.salir.salir") });
  stay.dataset.exitAction = "stay";
  leave.dataset.exitAction = "exit";
  stay.addEventListener("click", () => { close(); onStay(); });
  leave.addEventListener("click", () => { close(); onExit(); });
  const actions = document.createElement("div");
  actions.className = "ui-v2-exit__actions";
  actions.append(stay, leave);
  const body = document.createElement("div");
  body.className = "ui-v2-exit__body";
  body.append(icon, head, detail, actions);
  dialog.append(body);

  function close(): void {
    if (dialog.open) dialog.close();
  }
  return {
    dialog, close,
    open() {
      if (dialog.open) return;
      dialog.showModal();
      stay.focus();
    },
  };
}
