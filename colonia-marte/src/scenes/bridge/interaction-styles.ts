const FONT_UI = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const STYLE_ID = "bridge-nightlab-styles";

export function ensureStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .nl-prompt {
      position: absolute;
      transform: translate(-50%, -50%);
      display: none;
      align-items: center;
      gap: 9px;
      padding: 7px 14px;
      border-radius: 6px;
      background: rgba(11, 16, 23, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.26);
      color: #f4f7fa;
      font: 500 13.5px/1.2 ${FONT_UI};
      cursor: pointer;
      pointer-events: auto;
      z-index: 25;
      box-shadow: 0 4px 16px rgba(0,0,0,0.42);
    }
    .nl-prompt:hover {
      background: rgba(20, 30, 44, 0.98);
      border-color: rgba(255, 255, 255, 0.52);
    }
    .nl-prompt--mission {
      border-color: rgba(118, 204, 255, 0.80);
      box-shadow: 0 0 18px rgba(118, 204, 255, 0.32), 0 4px 16px rgba(0,0,0,0.42);
    }
    .nl-prompt--storm {
      border-color: rgba(255, 118, 72, 0.90);
      box-shadow: 0 0 20px rgba(255, 102, 58, 0.40), 0 4px 16px rgba(0,0,0,0.45);
    }
    .nl-beacon {
      position: absolute;
      transform: translate(-50%, -50%);
      display: none;
      align-items: center;
      gap: 7px;
      padding: 5px 11px;
      border-radius: 999px;
      background: rgba(10, 18, 28, 0.92);
      border: 1px solid rgba(118, 204, 255, 0.65);
      color: #dceeff;
      font: 600 12px/1.2 ${FONT_UI};
      pointer-events: none;
      z-index: 12;
    }
    .nl-beacon--storm {
      background: rgba(32, 12, 10, 0.94);
      border-color: rgba(255, 118, 72, 0.80);
      color: #ffd4c4;
    }
    .nl-beacon__dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #76ccff;
    }
    .nl-beacon--storm .nl-beacon__dot {
      background: #ff6842;
    }
    .nl-hint-dir {
      position: absolute;
      left: 50%;
      top: 128px;
      transform: translateX(-50%);
      display: none;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(10, 18, 28, 0.92);
      border: 1px solid rgba(118, 204, 255, 0.48);
      color: #dceeff;
      font: 600 12.5px/1.2 ${FONT_UI};
      pointer-events: none;
      z-index: 18;
    }
    .nl-key {
      display: inline-grid;
      place-items: center;
      min-width: 22px;
      height: 22px;
      padding: 0 5px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.14);
      border: 1px solid rgba(255, 255, 255, 0.35);
      color: #ffffff;
      font: 700 12px/1 ${FONT_UI};
    }
    .nl-bar {
      position: absolute;
      left: 50%;
      bottom: 24px;
      transform: translateX(-50%);
      display: none;
      align-items: center;
      gap: 10px;
      padding: 9px 16px;
      border-radius: 8px;
      background: rgba(11, 16, 23, 0.95);
      border: 1px solid rgba(255, 255, 255, 0.24);
      color: #e8eef4;
      font: 500 13px/1.2 ${FONT_UI};
      pointer-events: auto;
      z-index: 30;
      box-shadow: 0 8px 24px rgba(0,0,0,0.46);
    }
    .nl-bar__hint {
      color: #9cb0c4;
      font-size: 12.5px;
    }
    .nl-bar__btn {
      padding: 7px 13px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.10);
      border: 1px solid rgba(255, 255, 255, 0.26);
      color: #ffffff;
      font: 600 12.5px/1 ${FONT_UI};
      cursor: pointer;
    }
    .nl-bar__btn:hover {
      background: rgba(255, 255, 255, 0.20);
      border-color: rgba(255, 255, 255, 0.50);
    }
    .nl-bar__btn--primary {
      background: #1d6496;
      border-color: #76ccff;
      color: #ffffff;
    }
    .nl-bar__btn--primary:hover {
      background: #2478b4;
    }
    .nl-bar__btn--storm {
      background: #b83624;
      border-color: #ff9472;
      color: #ffffff;
    }
    .nl-bar__btn--storm:hover {
      background: #d2402c;
    }
  `;
  document.head.append(style);
}
