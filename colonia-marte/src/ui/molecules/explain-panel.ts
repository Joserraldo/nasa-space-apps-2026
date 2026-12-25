import { voiceText } from "../atoms/hud-atoms";

export interface ExplainContent {
  over: string;
  title: string;
  text: string;
  preview?: string;
  /** Preview text shown with the bigger-text scale. */
  previewBig?: boolean;
}

/** Navy panel that explains the active settings row and previews the effect (UI v2 settings). */
export function createExplainPanel() {
  const root = document.createElement("aside");
  root.className = "ui-v2-explain";
  root.setAttribute("aria-live", "polite");
  const over = voiceText("p", "ui-v2-explain__over", "");
  const title = voiceText("h2", "ui-v2-explain__title", "");
  const text = voiceText("p", "ui-v2-explain__text", "");
  const preview = voiceText("p", "ui-v2-explain__preview", "");
  root.append(over, title, text, preview);
  return {
    root,
    show(content: ExplainContent) {
      for (const [node, value] of [[over, content.over], [title, content.title], [text, content.text]] as const) {
        node.textContent = value;
        node.dataset.voiceLine = value;
      }
      preview.hidden = !content.preview;
      preview.textContent = content.preview ?? "";
      preview.dataset.voiceLine = content.preview ?? "";
      preview.classList.toggle("is-big", Boolean(content.previewBig));
    },
  };
}
