import { voiceText } from "../atoms/hud-atoms";
import { createMenuPill } from "../atoms/menu-pill";
import { createSwitch } from "../atoms/switch";
import { getUiStrings, uiText, type UIStrings } from "../i18n";
import { createExplainPanel, type ExplainContent } from "../molecules/explain-panel";
import { createMenuSheet, createSheetHead } from "../molecules/menu-sheet";
import { createChoice, createLevelBar } from "../molecules/settings-controls";
import { createSettingsRow } from "../molecules/settings-row";
import type { UIRegistry } from "../registry";
import { DEFAULT_SETTINGS, setSetting, type SettingsState, type VolumeKey } from "../state/settings";
import { createCreditsView, createResetView } from "./settings-detail";
import { hasPreviewText, HARDCORE, SETTINGS_TABS, TAB_LABEL_KEYS, TAB_ROWS, type SettingsRowDef, type SettingsTab } from "./settings-model";
import { createHudHoldGate } from "../molecules/hud-hold-gate";

export type { SettingsTab } from "./settings-model";
export function isSettingsTab(value: string | null): value is SettingsTab {
  return SETTINGS_TABS.some(tab => tab === value);
}

export interface SettingsCallbacks {
  onChange?: (state: SettingsState) => void;
  onPreview?: (channel: Exclude<VolumeKey, "voice">) => void;
  onResetProgress?: () => void;
  onBack?: () => void;
  /** Drawing of how to play, on top of the Controls tab. */
  controles?: () => HTMLElement;
}

let nextId = 0;

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

/**
 * Settings screen (UI v2, docs/diseno-ui-v2/pausa): cream sheet with four tabs, rows bound to the real
 * SettingsState, and a navy panel that explains and previews the active row. Native modal dialog.
 */
export function createSettingsMenu(initial: SettingsState, callbacks: SettingsCallbacks = {}, strings: UIStrings = getUiStrings(initial.language)) {
  const text = uiText(strings);
  const id = `ui-settings-${++nextId}`;
  let state = initial;
  let active: SettingsTab = "sound";
  let screen: "options" | "reset" | "credits" = "options";
  let current: { key: string; labelKey: string; def?: SettingsRowDef } = { key: "music", labelKey: "" };
  const updates: ((next: SettingsState, previous: SettingsState) => void)[] = [];

  const dialog = createMenuSheet({ kind: "settings" });
  const { head, heading } = createSheetHead(text("componente.ajustes.titulo"), text("componente.v2.ajustes.sub"));
  dialog.setAttribute("aria-labelledby", heading.id);
  const tablist = element("div", "ui-v2-tabs");
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", text("componente.ajustes.secciones"));
  const main = element("div", "ui-v2-settings");
  const panels = element("div", "ui-v2-settings__panels");
  const explain = createExplainPanel();
  main.append(panels, explain.root);

  const change = (next: SettingsState) => { setState(next); callbacks.onChange?.(next); };

  function previewFor(def?: SettingsRowDef): string | undefined {
    if (!def) return undefined;
    if (def.kind === "level") {
      const level = state[def.id];
      return level === 0 ? text("componente.ajustes.apagado") : text("componente.ajustes.nivel", { value: level });
    }
    if (def.id === "difficulty") return text(`componente.ajustes.${{ easy: "facil", medium: "media", hard: "dificil" }[state.difficulty]}.voz`);
    if (!hasPreviewText(def.id)) return undefined;
    // The language preview is written in the language that is selected, whatever the screen shows now.
    const own = def.id === "language" ? uiText(getUiStrings(state.language)) : text;
    return own(`componente.v2.explica.${def.id}.muestra`);
  }

  function showExplain(): void {
    const { key, labelKey, def } = current;
    const content: ExplainContent = {
      over: text(labelKey), title: text(`componente.v2.explica.${key}.titulo`),
      text: text(`componente.v2.explica.${key}.texto`), preview: previewFor(def),
      previewBig: key === "bigText" && state.bigText,
    };
    explain.show(content);
  }

  function select(key: string, labelKey: string, def?: SettingsRowDef): void {
    current = { key, labelKey, def };
    for (const row of dialog.querySelectorAll<HTMLElement>(".ui-v2-row")) row.classList.toggle("is-explained", row.dataset.row === key);
    showExplain();
  }

  function buildRow(def: SettingsRowDef): HTMLElement {
    return createSettingsRow({
      id: def.id, icon: def.icon, label: text(def.labelKey), onActive: () => select(def.id, def.labelKey, def),
      control: labelId => {
        if (def.kind === "level") {
          const bar = createLevelBar({
            labelledBy: labelId, level: state[def.id], max: 4,
            valueText: level => level === 0 ? text("componente.ajustes.apagado") : text("componente.ajustes.nivel", { value: level }),
            onChange: level => {
              const next = setSetting(state, def.id, level);
              if (next[def.id] === state[def.id]) return;
              change(next);
              if (def.id !== "voice") callbacks.onPreview?.(def.id);
            },
          });
          updates.push((next, previous) => { if (next[def.id] !== previous[def.id]) bar.setLevel(next[def.id]); });
          return bar.root;
        }
        if (def.kind === "switch") {
          const toggle = createSwitch({
            checked: state[def.id], labelledBy: labelId, onChange: value => change(setSetting(state, def.id, value)),
          });
          updates.push((next, previous) => { if (next[def.id] !== previous[def.id]) toggle.setChecked(next[def.id]); });
          return toggle.root;
        }
        const group = createChoice<string>({
          labelledBy: labelId, value: state[def.id],
          options: def.options.map(o => ({ value: o.value, label: text(o.labelKey), voiceLine: o.voiceKey && text(o.voiceKey) })),
          onChange: value => change(setSetting(state, def.id, value)),
        });
        updates.push((next, previous) => { if (next[def.id] !== previous[def.id]) group.setValue(next[def.id]); });
        return group.root;
      },
    }).root;
  }

  function actionRow(key: string, labelKey: string, icon: "trash" | "heart", run: () => void): HTMLButtonElement {
    const button = createMenuPill({ label: text(labelKey), icon });
    button.classList.add("ui-v2-pill--row");
    button.addEventListener("click", run);
    for (const event of ["focusin", "pointerenter"]) button.addEventListener(event, () => select(key, labelKey));
    return button;
  }

  const tabs = SETTINGS_TABS.map(tab => {
    const button = element("button", "ui-v2-tab");
    button.type = "button";
    button.id = `${id}-${tab}-tab`;
    button.setAttribute("role", "tab");
    button.textContent = text(TAB_LABEL_KEYS[tab]);
    button.dataset.voiceLine = button.textContent;
    button.addEventListener("click", () => activate(tab));
    const panel = element("section", "ui-v2-settings__panel");
    panel.id = `${id}-${tab}-panel`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", button.id);
    button.setAttribute("aria-controls", panel.id);
    panel.append(...TAB_ROWS[tab].map(buildRow));
    tablist.append(button);
    panels.append(panel);
    return { tab, button, panel };
  });
  tablist.addEventListener("keydown", event => {
    const at = tabs.findIndex(item => item.button === event.target);
    if (at < 0) return;
    const index = event.key === "ArrowRight" ? (at + 1) % tabs.length
      : event.key === "ArrowLeft" ? (at - 1 + tabs.length) % tabs.length
      : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
    if (index < 0) return;
    event.preventDefault();
    activate(tabs[index]!.tab);
    tabs[index]!.button.focus();
  });

  // Grown-up options (extreme mode, erase, credits) stay behind the three-second hold, inside Controls.
  const adultOptions = element("div", "ui-v2-settings__adult");
  adultOptions.hidden = true;
  const resetButton = actionRow("reset", "componente.ajustes.reiniciar", "trash", () => show("reset", reset.keep));
  const creditsButton = actionRow("credits", "componente.ajustes.creditos", "heart", () => show("credits", credits.back));
  adultOptions.append(buildRow(HARDCORE), resetButton, creditsButton);
  const hold = createHudHoldGate(() => {
    hold.root.hidden = true;
    adultOptions.hidden = false;
    adultOptions.querySelector<HTMLElement>("button")?.focus();
  }, strings);
  for (const event of ["focusin", "pointerenter"]) hold.root.addEventListener(event, () => select("gate", "componente.v2.fila.adultos"));
  const controls = tabs.find(item => item.tab === "controls")!.panel;
  if (callbacks.controles) controls.prepend(callbacks.controles());
  controls.append(hold.root, adultOptions);

  const reset = createResetView(text, id, returnToAdult, () => { callbacks.onResetProgress?.(); returnToAdult(); });
  const credits = createCreditsView(text, returnToAdult);
  const back = createMenuPill({ label: text("componente.ajustes.volver"), icon: "back" });
  const done = createMenuPill({ label: text("componente.v2.ajustes.listo"), icon: "check", main: true });
  back.classList.add("ui-v2-settings__back");
  done.classList.add("ui-v2-settings__done");
  back.addEventListener("click", () => { if (screen === "options") close(); else returnToAdult(); });
  done.addEventListener("click", () => close());
  const foot = element("div", "ui-v2-sheet__foot");
  foot.append(back, done);
  dialog.append(head, tablist, main, reset.root, credits.root, foot);

  function show(next: typeof screen, focus?: HTMLElement): void {
    screen = next;
    tablist.hidden = main.hidden = next !== "options";
    reset.root.hidden = next !== "reset";
    credits.root.hidden = next !== "credits";
    done.hidden = next !== "options";
    focus?.focus();
  }

  function returnToAdult(): void {
    show("options", screen === "reset" ? resetButton : creditsButton);
  }

  function activate(tab: SettingsTab): void {
    hold.cancel();
    active = tab;
    for (const item of tabs) {
      const selected = item.tab === tab;
      item.button.setAttribute("aria-selected", String(selected));
      item.button.tabIndex = selected ? 0 : -1;
      item.panel.hidden = !selected;
    }
    const first = TAB_ROWS[tab][0];
    if (first) select(first.id, first.labelKey, first);
    else select("gate", "componente.v2.fila.adultos");
  }

  function setState(next: SettingsState): void {
    const previous = state;
    state = next;
    for (const update of updates) update(next, previous);
    showExplain();
  }

  function close(): void {
    if (dialog.open) dialog.close();
  }

  function handleInnerBack(event: Event): void {
    if (screen === "options") return;
    event.preventDefault();
    returnToAdult();
  }
  dialog.addEventListener("keydown", event => { if (event.key === "Escape") handleInnerBack(event); });
  dialog.addEventListener("cancel", handleInnerBack);
  dialog.addEventListener("close", () => {
    hold.cancel();
    callbacks.onBack?.();
  });

  show("options");
  activate("sound");
  return {
    dialog, close, setState,
    open(tab: SettingsTab = "sound") {
      if (dialog.open) return;
      hold.reset();
      hold.root.hidden = false;
      adultOptions.hidden = true;
      show("options");
      activate(tab);
      dialog.showModal();
      tabs.find(item => item.tab === active)?.button.focus();
    },
  };
}

export function registerSettingsMenu(registry: UIRegistry): void {
  registry.register("UI-ORGANISM-SETTINGS-MENU", {
    metadata: { layer: "organism", name: "Settings menu", figmaNodeId: "1:12", description: "Four settings tabs on a cream sheet." },
    variants: { Default: {} },
    parse: () => ({}),
    render: () => {
      const { dialog } = createSettingsMenu(DEFAULT_SETTINGS);
      const box = element("div", "ui-pause-showcase");
      dialog.setAttribute("open", "");
      box.append(dialog);
      return box;
    },
  });
}
