import "./ui-v2-inicio.css";
import { createInicioDialog } from "../atoms/inicio-dialog";
import { INICIO_ICONS } from "../atoms/inicio-icons";
import { lineIcon } from "../atoms/line-icon";
import { createPillButton } from "../atoms/pill-button";
import { createPrintedStripes } from "../atoms/printed-stripes";
import { createProfilePortrait } from "../atoms/profile-portrait";
import { getUiStrings, uiText, type UIStrings } from "../i18n";
import { MAX_NAME_LENGTH, normalizeName, PROFILE_COLORS, PROFILE_TINTS, type ProfileColor } from "../state/profiles";

export type CreateError = "empty" | "taken" | "full";

export interface ProfileCreateActions {
  /** Returns why the credential was refused, or null when it was created (the container then moves on). */
  onCreate?: (name: string, color: ProfileColor) => CreateError | null;
  onBack?: () => void;
}

const IDEAS = ["inicio.perfil.idea1", "inicio.perfil.idea2", "inicio.perfil.idea3", "inicio.perfil.idea4"] as const;
const ERROR_KEY: Record<CreateError, string> = {
  empty: "inicio.perfil.errorVacio", taken: "inicio.perfil.errorRepetido", full: "inicio.perfil.errorLleno",
};

function step(number: number, heading: string, id: string): { section: HTMLElement; title: HTMLElement } {
  const section = document.createElement("section");
  section.className = "ui-create__step";
  const title = document.createElement("h2");
  title.id = id;
  const badge = document.createElement("i");
  badge.textContent = String(number);
  badge.setAttribute("aria-hidden", "true");
  title.append(badge, heading);
  section.append(title);
  return { section, title };
}

/*
 * "Your badge", faithful to docs/diseno-ui-v2/perfil (captura-crear): live credential preview, suit color,
 * nickname with name ideas, a privacy note and "Create badge". The nickname is a real input (max length,
 * letters and digits only); errors are announced and focus returns to the field.
 */
export function createProfileCreate(maxProfiles: number, actions: ProfileCreateActions = {}, strings?: UIStrings) {
  const text = uiText(strings ?? getUiStrings("en"));
  const { dialog, stage } = createInicioDialog(text("inicio.perfil.credencial"), "profiles", () => actions.onBack?.());
  const form = document.createElement("form");
  form.className = "ui-create";
  form.noValidate = true;
  let color: ProfileColor = "cyan";

  const title = document.createElement("h1");
  title.className = "ui-profiles__title";
  const slash = document.createElement("b");
  slash.setAttribute("aria-hidden", "true");
  slash.textContent = "/";
  title.append(slash, text("inicio.perfil.credencial"));

  const preview = document.createElement("div");
  preview.className = "ui-create__preview";
  preview.setAttribute("aria-hidden", "true");
  const previewName = document.createElement("b");
  const previewRank = document.createElement("span");
  previewRank.textContent = text("inicio.perfil.rango", { n: 1 });
  let portrait = createProfilePortrait(PROFILE_TINTS[color], "ui-create__photo");
  preview.append(portrait, previewName, previewRank);

  const colorStep = step(1, text("inicio.perfil.paso1"), "ui-create-color");
  const swatches = document.createElement("div");
  swatches.className = "ui-create__colors";
  swatches.setAttribute("role", "group");
  swatches.setAttribute("aria-labelledby", "ui-create-color");
  const swatchButtons = PROFILE_COLORS.map(value => {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.style.background = PROFILE_TINTS[value];
    swatch.setAttribute("aria-label", text(`inicio.perfil.color.${value}`));
    swatch.setAttribute("aria-pressed", String(value === color));
    swatch.addEventListener("click", () => {
      color = value;
      swatchButtons.forEach((other, i) => other.setAttribute("aria-pressed", String(PROFILE_COLORS[i] === value)));
      const next = createProfilePortrait(PROFILE_TINTS[value], "ui-create__photo");
      portrait.replaceWith(next);
      portrait = next;
    });
    return swatch;
  });
  swatches.append(...swatchButtons);
  colorStep.section.append(swatches);

  const nameStep = step(2, text("inicio.perfil.paso2"), "ui-create-name");
  const box = document.createElement("div");
  box.className = "ui-create__namebox";
  const input = document.createElement("input");
  Object.assign(input, {
    type: "text", maxLength: MAX_NAME_LENGTH, autocomplete: "off", spellcheck: false, enterKeyHint: "done",
  });
  input.dataset.ui = "profile-name";
  input.setAttribute("autocapitalize", "words");
  input.setAttribute("aria-labelledby", "ui-create-name");
  input.setAttribute("aria-describedby", "ui-create-hint");
  input.setAttribute("aria-invalid", "false");
  const hint = document.createElement("small");
  hint.id = "ui-create-hint";
  hint.textContent = text("inicio.perfil.pista");
  box.append(input, hint);
  const ideas = document.createElement("div");
  ideas.className = "ui-create__ideas";
  ideas.setAttribute("role", "group");
  ideas.setAttribute("aria-label", text("inicio.perfil.ideas"));
  for (const key of IDEAS) {
    const idea = document.createElement("button");
    idea.type = "button";
    idea.textContent = text(key);
    idea.addEventListener("click", () => { input.value = text(key); showName(); input.focus(); });
    ideas.append(idea);
  }
  nameStep.section.append(box, ideas);

  const error = document.createElement("p");
  error.className = "ui-create__error";
  error.id = "ui-create-error";
  error.setAttribute("role", "alert");
  error.hidden = true;
  const safe = document.createElement("p");
  safe.className = "ui-create__safe";
  safe.append(lineIcon(INICIO_ICONS.shield), text("inicio.perfil.seguro"));
  const steps = document.createElement("div");
  steps.className = "ui-create__steps";
  steps.append(colorStep.section, nameStep.section, error, safe);

  function showName(): void {
    input.value = input.value.replace(/[^\p{L}\p{N} _-]/gu, "");
    const name = normalizeName(input.value);
    previewName.textContent = name || text("inicio.perfil.vistaPrevia");
    previewName.classList.toggle("is-empty", !name);
    if (!error.hidden) clearError();
  }
  function clearError(): void {
    error.hidden = true;
    input.setAttribute("aria-invalid", "false");
    input.setAttribute("aria-describedby", "ui-create-hint");
  }
  input.addEventListener("input", showName);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const failure = actions.onCreate?.(input.value, color) ?? null;
    if (!failure) return;
    error.replaceChildren(lineIcon(INICIO_ICONS.alert), text(ERROR_KEY[failure], { n: maxProfiles }));
    error.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", "ui-create-hint ui-create-error");
    input.focus();
  });

  const back = createPillButton({
    label: text("inicio.perfil.volver"), variant: "ghost", className: "ui-profiles__back", onClick: actions.onBack,
  });
  back.dataset.ui = "profile-back";
  const submit = createPillButton({
    label: text("inicio.perfil.crearBoton"), icon: "check", variant: "main", className: "ui-profiles__go",
  });
  submit.type = "submit";
  submit.dataset.ui = "profile-create";
  input.autofocus = true;
  showName();
  form.append(title, back, preview, steps, submit);
  stage.append(createPrintedStripes("ui-profiles__top"), form);
  return { dialog, input };
}
