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

## Round 2 (María Paula approved round 1 on 2026-11-27 for PC and iPad)

María Paula: «on the phone it looks odd, but go on». Before the round 2 points, fix these two things in round 1:

**A. Effect chips (all sizes).** Today «−⚡», «−💨» and «+⚡🕐» are tiny and cryptic: a 7-year-old won't understand that the clock means «later».
- Each chip: an icon of at least 18 px, plus **one short word** with its sign («−Energy», «+Air»), at a text size of at least 14 px on mobile and 15 px on PC.
- Effects that come later go together in a second row headed «Later:», with no clock icon.
- Colors: green or cyan for what goes up and amber for what goes down. Never red.

**B. Phone (375×812) designed for a vertical screen.** Today the objective, Iris's card and the minimap pile up at the top, covering half the scene, and the dialogue takes the other half.
- **On mobile, hide the minimap.** It moves into the pause menu as «Map».
- Iris's card becomes a **slim bar** under the objective: Iris's icon plus the 4 meters as small horizontal bars, each with its icon, in a single row.
- The objective stays compact, on one or two lines, with its speaker button.
- The dialogue keeps the portrait, the text and the cards, without covering more than about 55% of the height. If it doesn't fit, the text scrolls inside the panel, never the screen.
- The 3D scene has to be visible between the HUD and the dialogue.

Then go on with round 2 (points 3, 7, 8 and 9). Captures in `docs/capturas/ui-pulido/ronda-2/` at 1280×800, 1024×768 and 375×812, in EN and ES, beside the references. **Pause** at the end with the report. Same rules: one browser, two attempts per fix, no inline CSS, and don't edit `restricciones-visuales.md`.

## Round 2b (María Paula returned round 2, commit 8be089f, on 2026-11-27)

Keep everything else from round 2 as it is (chips, phone layout, NASA card, intro). Fix only these, comparing each capture side by side with its reference:

**C. Jezero map (defect 9, not met).** Today it's a small card with ellipses and three loose labels. Follow `docs/referencias-ui/map-colony.png`:
- A panel with the layered outline and inner line, a clear title with the map icon and a one-line subtitle.
- A subtle grid inside the map area.
- Each landing site as a **node card**: icon, short name and a status tag (as «ACTIVE» / «CULTIVO» in the reference).
- Lines connecting the nodes to a marked central point with its label in the amber accent.
- Readable at ≥ 16 px. On the phone it must not cover the HUD or the dialogue: if it doesn't fit, it opens from the dialogue button as a panel, and the scene stays visible.

**D. Pause button.** One single shape at every screen and size (C1 and C2 differ today: rounded square vs hexagon). Use the chamfered style of the HUD panels.

**E. EN | ES switch (defect 8).** Today it's small, detached from the slab and the active option is underlined like a link. Make it a segmented control in the style of the references' segmented navigation: same width rhythm as the menu options, integrated into the slab, active segment filled, **no underline**, touch target ≥ 48 px.

**F. Accessibility left open in round 2.**
- «Mission Control» name in the dialogue at ≥ 4.5:1 on every size.
- Re-run Axe on C1 after the native-name change and confirm 0 serious.
- Confirm the Tab focus exit, or record it as NOT VERIFIED with evidence.

Captures in a **new folder** `docs/capturas/ui-pulido/ronda-2b/`: C1, C2 with the map open, and the menu, at 1280×800, 1024×768 and 375×812, in EN and ES, each beside its reference. Then delete the superseded `ronda-2/c2-*` and `ronda-2/menu-*` captures and update `ronda-2/README.md` and `informe.md`. **Pause** at the end. Same rules: one browser on 5201, closed at the end; two attempts per fix; no inline CSS; don't edit `restricciones-visuales.md`; no push.

## Round 2c (2026-11-27): the phone is played in landscape

María Paula rejected the portrait phone again («en un celular se ve terrible») and decided: **the phone is played in landscape**. The portrait layout of rounds 2 and 2b is discarded. Your unfinished 2b changes are still in the working tree: keep D (one pause shape), E (EN | ES segmented) and F (accessibility) if they work, and redo the phone part.

**G. Phone in landscape (812×375 and 667×375).** Follow `docs/referencias-ui/mobile-hud.png` and `mobile-dialogue.png` closely:
- HUD: the mission card top left, the pause button top right, the resources card bottom left (icons with their word), and the action buttons (Map, Crew, Iris hint) along the bottom with icon compartments.
- Dialogue: one horizontal bar across the bottom with the portrait plate (our approved 2D portrait), the name in the accent color, the role, one short line and up to three wide reply buttons in a row. The scene stays visible above it.
- The Jezero map on the phone opens as a full panel from the Map button, in the `map-colony.png` style (grid, node cards with icon and status, amber center point), with a clear Back button. It never floats over the HUD.
- Safe areas (`env(safe-area-inset-*)`) on both sides for the notch.

**H. Phone held in portrait.** Show a calm «Turn your phone» / «Gira el teléfono» screen with a rotating-phone icon, in the game's style, over everything (CSS orientation media query on small screens). Don't rely on `screen.orientation.lock()`: it doesn't work in iOS Safari.

Captures in a **new folder** `docs/capturas/ui-pulido/ronda-2c/`: C1 with the dialogue, C2 with the map open, the menu and the intro, at 1280×800, 1024×768 and **812×375**, plus the portrait notice at 375×812, in EN and ES, each beside its reference. Delete the `ronda-2b/` captures and the `ronda-2/` phone captures (`*-375x812.png`). Update the READMEs and `informe.md`. **Pause** at the end. Same rules: one browser on 5201, closed at the end; two attempts per fix; no inline CSS; don't edit `restricciones-visuales.md`; no push.
