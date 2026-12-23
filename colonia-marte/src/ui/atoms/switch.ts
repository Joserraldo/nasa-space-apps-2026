export interface SwitchParams {
  checked: boolean;
  /** Id of the element that names the switch (the row label). */
  labelledBy: string;
  onChange: (checked: boolean) => void;
}

/** On/off switch (role="switch"), 74x40 like the UI v2 settings mockup; the 44 px target comes from the row. */
export function createSwitch({ checked, labelledBy, onChange }: SwitchParams) {
  const root = document.createElement("button");
  root.type = "button";
  root.className = "ui-v2-switch";
  root.setAttribute("role", "switch");
  root.setAttribute("aria-labelledby", labelledBy);
  const set = (value: boolean) => root.setAttribute("aria-checked", String(value));
  set(checked);
  root.addEventListener("click", () => onChange(root.getAttribute("aria-checked") !== "true"));
  return { root, setChecked: set };
}
