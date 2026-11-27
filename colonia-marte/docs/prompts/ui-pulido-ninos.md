# Brief: game UI that a 7 to 10-year-old would love (with references)

Folder `C:/tmp/colonia-integra`, branch **`feat/integracion-ninos`**. This is the integrated branch, with everything: audio, the 2D intro, C3, Carbon's rooms and the voices. App in `colonia-marte/`, **port 5201**. Conventional commits with no AI attribution (if you can't commit, leave it staged), **no push**.

**Hard rules for this session:**
- **One** headed Chromium page, reused, and closed at the end. No parallel Playwright projects.
- If a fix fails twice, stop, record it as NOT VERIFIED with evidence, and move on.
- No inline CSS: dynamic CSS variables are fine.

## Before you touch anything (required)

1. Read these skills: `produccion-visual`, `emil-design-eng` (Emil Kowalski) and `modern-web-guidance`.
2. Read `docs/restricciones-visuales.md` in full, especially the last 5 rejections from 2026-11-27.
3. **Study the references:** `docs/referencias-ui/` holds the screens Codex designed in Figma (revision 2). **They're the guide for this work:**
   - `hud.png`: layered panels with an outline and inner line, a clean title with an icon, meters with segments, and buttons with an icon compartment and divider.
   - `dialogue-tess.png`: a dialogue bar with a large portrait plate, the name in the speaker's accent color, the role, the label «CHOOSE A REPLY», and wide buttons with an icon compartment.
   - `decision.png`: **large decision cards**, an icon inside a circle, a title, one sentence, and a clear button.
   - `map-colony.png` and `map-ship.png`: map style.
   - `README.md`: the principles.

   Take their graphic language (shapes, hierarchy, icon compartments, layering, spacing). **Don't copy their text** (it uses voseo; ours is neutral Spanish). In dialogues, use our approved 2D portraits, never initials.

## Defects María Paula found (fix all of them)

| # | Where | Problem | What it has to look like |
|---|---|---|---|
| 1 | HUD, resources card (bottom left) | «Dose: safe» breaks onto two lines and overflows the card; the dose meter is a row of empty boxes | Each label on **one line**, and the card grows to fit its content. The dose meter in the same style as the others, with a visible safe/careful/danger zone (as in the `hud.png` reference) |
| 2 | Minimap and corners | Loose «+» marks and tick strokes («IIIIII IIII») that **look like mistakes** | Remove every decorative mark that doesn't mean anything. Every line has a purpose |
| 3 | C2, «Real data, not live» | A **purple, underlined link** («NASA Mars Trek») on top, over the pause button | No visible links in the child's view. The source becomes a small «Real NASA data» card with an info icon, inside the dialogue or the objective. The URL only appears in Credits or Grown-ups. Nothing overlaps the pause button |
| 4 | Choice buttons (Solar panel / Battery / Recycle water) | Three cramped cards with **tiny four-line text**, misaligned | Follow `decision.png`: a large icon in a circle, a short title, and the effects as **icon chips** (+⚡ −💨) instead of sentences. Equal height, readable at ≥ 16 px, at most 3, and the active one marked |
| 5 | Crew dialogue | Small portrait, flat hierarchy | Follow `dialogue-tess.png`: a portrait plate, the name in the accent color, the role, the reply label, and buttons with icon compartments |
| 6 | Objective card | Its speaker button gets cut off at the right edge of the screen | It stays inside the viewport at every size |
| 7 | 2D intro | **«It takes forever, it doesn't feel intuitive»** | The line appears right away. When its recorded voice ends, it moves on by itself 0.8 s later. **Tapping anywhere** moves forward immediately (it cuts the voice). Panel changes take 300 ms with the blur crossfade. The slow zoom stays subtle. No waits the child can't skip |
| 8 | Main menu EN \| ES | A clunky box | A segmented control in the style of the references' segmented navigation, integrated into the slab |
| 9 | C2 Jezero map | A plain, rough card | Follow `map-colony.png`: a panel with a title, a clear route and points with labels |

## Order and delivery (produccion-visual)

1. **One representative piece first:** the C1 HUD with a dialogue open and the three choices visible (defects 1, 2, 4, 5 and 6), at 1280×800, 1024×768 and 375×812.
   - Captures in **a new folder** `docs/capturas/ui-pulido/ronda-1/`, beside the matching references (side by side).
   - Then **pause for María Paula's approval.** Don't go on to the rest without it.
2. After approval: 3, 7, 8 and 9, with captures in `ronda-2/`.

**Emil Kowalski motion:**
- `--ease-out: cubic-bezier(0.23,1,0.32,1)`;
- press at 0.97 with 160 ms;
- dialogue entrance at 220 ms, exit at 160 ms;
- a short stagger on the choices, 0/40/80 ms;
- hover only with `(hover: hover) and (pointer: fine)`;
- under reduced motion, only fades.

## Checks

- `npx tsc --noEmit`, `npx vitest run` and `npm run build` in `colonia-marte/`, plus `npm run typecheck` and `npm test` at the root.
- `tools/audit-ui.mjs`.
- In the browser, check every point in the table with its capture, in EN and ES.

Report in `docs/capturas/ui-pulido/informe.md`, with a table «defect → before/after capture → done / not done» plus VERIFIED and NOT VERIFIED. Delete captures from rejected rounds.
