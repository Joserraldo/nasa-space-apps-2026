import { INICIO_ICONS } from "../atoms/inicio-icons";
import { lineIcon } from "../atoms/line-icon";
import { createPatchRow, createProfilePortrait } from "../atoms/profile-portrait";
import type { ProfileView } from "../content/profile-view";

type Text = (key: string, values?: Record<string, string | number>) => string;

/** Credential card at the bottom right of the title: who is playing, and a way to switch. */
export function createProfileChip(view: ProfileView | null, text: Text, onClick: () => void): HTMLButtonElement {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "ui-chip";
  chip.dataset.ui = "profile-chip";
  const label = view ? text("inicio.perfil.cambiar", { name: view.name }) : text("inicio.perfil.crear");
  chip.setAttribute("aria-label", label);
  const who = document.createElement("span");
  who.className = "ui-chip__who";
  const name = document.createElement("b");
  const note = document.createElement("small");
  if (view) {
    chip.append(createProfilePortrait(view.tint, "ui-chip__photo"));
    name.textContent = view.name;
    note.textContent = view.rank;
    who.append(name, note, createPatchRow(view.patches, text("inicio.perfil.sinParche"), "ui-chip__patches"));
  } else {
    const plus = document.createElement("span");
    plus.className = "ui-portrait ui-chip__photo ui-chip__photo--new";
    plus.append(lineIcon(INICIO_ICONS.plus));
    chip.append(plus);
    name.textContent = text("inicio.perfil.nuevoChip");
    note.textContent = text("inicio.perfil.nuevoChipNota");
    who.append(name, note);
  }
  const swap = document.createElement("span");
  swap.className = "ui-chip__swap";
  swap.append(lineIcon(INICIO_ICONS.swap));
  chip.append(who, swap);
  chip.addEventListener("click", onClick);
  return chip;
}
