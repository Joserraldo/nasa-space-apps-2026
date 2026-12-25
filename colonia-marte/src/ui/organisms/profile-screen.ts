import "./ui-v2-inicio.css";
import { createInicioDialog } from "../atoms/inicio-dialog";
import { createPillButton } from "../atoms/pill-button";
import { createPrintedStripes } from "../atoms/printed-stripes";
import type { ProfileView } from "../content/profile-view";
import { getUiStrings, uiText, type UIStrings } from "../i18n";
import { createNewBadge, createProfileBadge } from "../molecules/profile-badge";

export interface ProfileScreenState {
  profiles: readonly ProfileView[];
  /** The explorer that is selected when the screen opens. */
  selectedId: string | null;
  /** Show the dashed "New explorer" tile (hidden when the device is full). */
  canCreate: boolean;
}

export interface ProfileScreenActions {
  onPlayAs?: (id: string) => void;
  onNew?: () => void;
  onBack?: () => void;
}

const TILTS = [-2, 1.5, -1, 1];

/*
 * "Who is exploring today?", faithful to docs/diseno-ui-v2/perfil (captura-elegir): explorer ID badges on paper,
 * a dashed tile to add one, and "Play as <name>". No password and no personal data: the mockup's account screen
 * (acceso.html) is intentionally not built. A Back pill was added (the mockup has no way out of this screen).
 */
export function createProfileScreen(
  state: ProfileScreenState, actions: ProfileScreenActions = {}, strings?: UIStrings,
) {
  const text = uiText(strings ?? getUiStrings("en"));
  const { dialog, stage } = createInicioDialog(text("inicio.perfil.quien"), "profiles", () => actions.onBack?.());
  stage.append(createPrintedStripes("ui-profiles__top"));
  const title = document.createElement("h1");
  title.className = "ui-profiles__title";
  const slash = document.createElement("b");
  slash.setAttribute("aria-hidden", "true");
  slash.textContent = "/";
  title.append(slash, text("inicio.perfil.quien"));

  const known = state.profiles.some(p => p.id === state.selectedId);
  let selected = known ? state.selectedId : (state.profiles[0]?.id ?? null);
  const go = createPillButton({ label: "", icon: "play", variant: "main", className: "ui-profiles__go" });
  go.dataset.ui = "profile-play";
  const goLabel = go.querySelector(".ui-pill__label")!;
  const badges = document.createElement("div");
  badges.className = "ui-profiles__badges";
  badges.setAttribute("role", "group");
  badges.setAttribute("aria-label", text("inicio.perfil.lista"));
  const nodes = state.profiles.map((view, index) => {
    const tilt = TILTS[index % TILTS.length] ?? 0;
    return createProfileBadge(view, view.id === selected, tilt, text, () => {
      selected = view.id;
      refresh();
    });
  });
  function refresh(): void {
    const view = state.profiles.find(p => p.id === selected);
    nodes.forEach((node, i) => node.setAttribute("aria-pressed", String(state.profiles[i]?.id === selected)));
    goLabel.textContent = view ? text("inicio.perfil.jugarComo", { name: view.name }) : "";
    go.hidden = !view;
  }
  badges.append(...nodes);
  if (state.canCreate) badges.append(createNewBadge(text, () => actions.onNew?.()));
  go.addEventListener("click", () => { if (selected) actions.onPlayAs?.(selected); });

  const note = document.createElement("p");
  note.className = "ui-profiles__note";
  note.textContent = text("inicio.perfil.local");
  const back = createPillButton({
    label: text("inicio.perfil.volver"), variant: "ghost", className: "ui-profiles__back", onClick: actions.onBack,
  });
  back.dataset.ui = "profile-back";
  refresh();
  const first = nodes.find(node => node.getAttribute("aria-pressed") === "true") ?? nodes[0];
  first?.setAttribute("autofocus", "");
  stage.append(title, back, badges, note, go);
  return { dialog };
}
