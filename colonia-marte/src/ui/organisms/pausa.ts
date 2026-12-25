import "../foundation/letra.css";
import "./pausa.css";
import { comoJugar, type Gesto } from "./como-jugar";
import { crear } from "./mundo-ui";

export interface OpcionesPausa {
  /** Texts by key: `pausa.*` and `como.*`. */
  t: (clave: string) => string;
  gestos: readonly Gesto[];
  clic: () => void;
  alSeguir: () => void;
  /** Begins again from the start of what is being played. */
  alReiniciar: () => void;
  alAjustes: () => void;
  alSalir: () => void;
}
type Hoja = "menu" | "como" | "reiniciar" | "salir";

/**
 * Pause of the living scenes: the picture stays, dimmed; big lettering and plain options with one brush mark.
 * One native dialog with its leaves: options, how to play, and a question before beginning again or leaving. Escape goes back one leaf, then plays.
 */
export function crearPausa(op: OpcionesPausa) {
  const t = (k: string) => op.t(`pausa.${k}`);
  const dialog = crear("dialog", "leap pausa");
  dialog.setAttribute("aria-labelledby", "pausa-titulo");
  let hoja: Hoja = "menu", porAjustes = false;

  const opcion = (texto: string, ui: string, f: () => void) => {
    const b = crear("button", "leap-opcion", texto);
    b.type = "button";
    b.dataset.ui = ui;
    b.addEventListener("click", () => { op.clic(); f(); });
    return b;
  };
  function pintar(nueva: Hoja, foco = 0) {
    hoja = nueva;
    dialog.dataset.hoja = nueva;
    const titulo = crear("h1", "pausa__titulo", t(nueva === "menu" ? "titulo" : nueva)), lista = crear("div", "leap-lista pausa__lista"), dentro = crear("div", "pausa__hoja");
    titulo.id = "pausa-titulo";
    dentro.append(titulo);
    if (nueva === "menu") lista.append(
      opcion(t("seguir"), "pause-resume", () => dialog.close()),
      opcion(t("como"), "pause-how", () => pintar("como")),
      opcion(t("ajustes"), "pause-settings", () => { porAjustes = true; op.alAjustes(); }),
      opcion(t("reiniciar"), "pause-restart", () => pintar("reiniciar")),
      opcion(t("salir"), "pause-leave", () => pintar("salir")),
    );
    else if (nueva === "como") {
      dentro.append(comoJugar(op.gestos, op.t));
      lista.append(opcion(t("volver"), "pause-back", () => pintar("menu", 1)));
    } else if (nueva === "reiniciar") {
      dentro.append(crear("p", "pausa__texto", t("reiniciar.texto")));
      lista.append(opcion(t("volver"), "pause-stay", () => pintar("menu", 3)), opcion(t("reiniciar.si"), "pause-restart-confirm", () => { cerrar(); op.alReiniciar(); }));
    } else {
      dentro.append(crear("p", "pausa__texto", t("salir.texto")));
      lista.append(opcion(t("quedo"), "pause-stay", () => pintar("menu", 4)), opcion(t("irme"), "pause-confirm", () => { cerrar(); op.alSalir(); }));
    }
    dentro.append(lista);
    dialog.replaceChildren(dentro);
    lista.querySelectorAll("button")[foco]?.focus();
  }
  dialog.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0, b = [...dialog.querySelectorAll<HTMLButtonElement>(".leap-opcion")];
    if (!d || !b.length) return;
    e.preventDefault();
    b[(b.indexOf(document.activeElement as HTMLButtonElement) + d + b.length) % b.length]?.focus();
  });
  dialog.addEventListener("cancel", (e) => { if (hoja !== "menu") { e.preventDefault(); pintar("menu", hoja === "como" ? 1 : hoja === "reiniciar" ? 3 : 4); } });
  let callado = false;
  dialog.addEventListener("close", () => { if (!callado) op.alSeguir(); callado = false; });
  function cerrar() { if (!dialog.open) return; callado = true; dialog.close(); }

  return {
    dialog,
    abrir() { if (dialog.open) return; pintar("menu"); dialog.showModal(); dialog.querySelector<HTMLButtonElement>(".leap-opcion")?.focus(); },
    /** Settings closed: the options come back where they were; with a new language they are written again. */
    volverDeAjustes() { if (porAjustes) { porAjustes = false; pintar("menu", 2); } },
    cerrar,
  };
}
