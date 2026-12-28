import { INICIO_ICONS } from "../atoms/inicio-icons";
import { lineIcon } from "../atoms/line-icon";
import { createPatchRow, createProfilePortrait } from "../atoms/profile-portrait";
import type { ProfileView } from "../content/profile-view";

type Text = (key: string, values?: Record<string, string | number>) => string;

/** Explorer ID badge, hanging from a clip and tilted like on a crew board. */
export function createProfileBadge(
  view: ProfileView, selected: boolean, tilt: number, text: Text, onClick: () => void,
) {
  const badge = document.createElement("button");
  badge.type = "button";
  badge.className = "ui-badge";
  badge.dataset.ui = "profile-badge";
  badge.dataset.profile = view.id;
  badge.style.setProperty("--tilt", `${tilt}deg`);
  badge.setAttribute("aria-pressed", String(selected));
  const name = document.createElement("b");
  name.textContent = view.name;
  const rank = document.createElement("span");
  rank.className = "ui-badge__rank";
  // "Crew · Ch. 2" becomes two parts so a narrow badge can break the line at the separator.
  const [role, chapter] = view.rank.split(" · ");
  if (chapter) {
    const part = (className: string, content: string) => {
      const span = document.createElement("span");
      span.className = className;
      span.textContent = content;
      return span;
    };
    rank.append(part("ui-badge__role", role ?? ""), part("ui-badge__sep", " · "), part("ui-badge__cap", chapter));
  } else rank.textContent = view.rank;
  badge.append(createProfilePortrait(view.tint, "ui-badge__photo"), name, rank,
    createPatchRow(view.patches, text("inicio.perfil.sinParche"), "ui-badge__patches"));
  badge.addEventListener("click", onClick);
  return badge;
}

/** Dashed tile that starts the credential creation. */
export function createNewBadge(text: Text, onClick: () => void) {
  const badge = document.createElement("button");
  badge.type = "button";
  badge.className = "ui-badge ui-badge--new";
  badge.dataset.ui = "profile-new";
  const plus = document.createElement("span");
  plus.className = "ui-badge__plus";
  plus.append(lineIcon(INICIO_ICONS.plus));
  const label = document.createElement("span");
  label.className = "ui-badge__new-label";
  label.textContent = text("inicio.perfil.nuevo");
  badge.append(plus, label);
  badge.addEventListener("click", onClick);
  return badge;
}
