/** Controls of the UI v2 settings rows: skewed level bar (slider) and pill choice (radio group). */
export interface LevelBarParams {
  labelledBy: string;
  level: number;
  max: number;
  valueText: (level: number) => string;
  onChange: (level: number) => void;
}

export function createLevelBar({ labelledBy, level, max, valueText, onChange }: LevelBarParams) {
  const root = document.createElement("div");
  root.className = "ui-v2-levels";
  root.tabIndex = 0;
  root.setAttribute("role", "slider");
  root.setAttribute("aria-labelledby", labelledBy);
  root.setAttribute("aria-valuemin", "0");
  root.setAttribute("aria-valuemax", String(max));
  let current = level;
  const segments = Array.from({ length: max }, (_, index) => {
    const segment = document.createElement("span");
    segment.className = "ui-v2-levels__segment";
    const mark = document.createElement("i");
    segment.append(mark);
    // Pressing the top filled segment lowers the level by one, so the bar can reach zero.
    segment.addEventListener("click", () => onChange(index + 1 === current ? index : index + 1));
    root.append(segment);
    return segment;
  });
  const set = (value: number) => {
    current = value;
    root.setAttribute("aria-valuenow", String(value));
    root.setAttribute("aria-valuetext", valueText(value));
    segments.forEach((segment, index) => segment.classList.toggle("is-on", index < value));
  };
  set(level);
  root.addEventListener("keydown", event => {
    const next = event.key === "ArrowRight" || event.key === "ArrowUp" ? current + 1
      : event.key === "ArrowLeft" || event.key === "ArrowDown" ? current - 1
      : event.key === "Home" ? 0 : event.key === "End" ? max : -1;
    if (next < 0) return;
    event.preventDefault();
    if (next <= max && next !== current) onChange(next);
  });
  return { root, setLevel: set };
}

export interface ChoiceOption<T> { value: T; label: string; voiceLine?: string }
export interface ChoiceParams<T> {
  labelledBy: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
}

export function createChoice<T>({ labelledBy, value, options, onChange }: ChoiceParams<T>) {
  const root = document.createElement("div");
  root.className = "ui-v2-choice";
  root.setAttribute("role", "radiogroup");
  root.setAttribute("aria-labelledby", labelledBy);
  const buttons = options.map(option => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ui-v2-choice__option";
    button.setAttribute("role", "radio");
    button.textContent = option.label;
    button.dataset.voiceLine = option.voiceLine ?? option.label;
    button.addEventListener("click", () => onChange(option.value));
    root.append(button);
    return button;
  });
  const set = (next: T) => buttons.forEach((button, index) => {
    const selected = options[index]!.value === next;
    button.setAttribute("aria-checked", String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  set(value);
  root.addEventListener("keydown", event => {
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    if (at < 0 || !step) return;
    event.preventDefault();
    const next = (at + step + buttons.length) % buttons.length;
    buttons[next]!.focus();
    onChange(options[next]!.value);
  });
  return { root, setValue: set };
}
