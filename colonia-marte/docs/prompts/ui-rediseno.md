# Brief: UI redesign for kids 7 to 10, from an approved contract

Folder `C:/tmp/colonia-integra`, branch **`feat/integracion-ninos`**. App in `colonia-marte/`. Conventional commits with no AI attribution. **Nothing gets pushed** without María Paula's OK.

This brief replaces the visual direction of `ui-pulido-ninos.md` (rounds 1, 2, 2b and 2c). The old Codex Figma references in `docs/referencias-ui/` are **no longer the guide**. The guide is the contract below.

**Hard rules for this session:**
- **One** headed Chromium page, reused, and closed at the end. No parallel Playwright projects.
- If a fix fails twice, stop, record it as NOT VERIFIED with evidence, and move on.
- No inline CSS: dynamic CSS variables are fine.
- Change **only UI**: `src/ui/**` and the CSS/markup that draws the HUD, dialogue, pause, settings and loading in `src/game/`. No gameplay logic, story or audio changes.

## Before you touch anything (required)

1. Read these skills: `produccion-visual`, `emil-design-eng` (Emil Kowalski), `modern-web-guidance`.
2. Read `docs/restricciones-visuales.md` in full, especially the last entries of 2026-11-27 (the three rejected phone rounds, the approved palette and the approved guide).
3. **Read `docs/DESIGN.md` in full first.** It is the written contract: tokens with measured contrast, component limits, the motion map and performance rules, the animate.css decision, the accessibility checklist, the required Playwright and axe tests with `data-ui` hooks, and the open decisions.
4. **Study the visual contract.** Open each file in a browser and read its code; the mockups are static HTML that already use the final tokens:

| File | What it fixes |
| --- | --- |
| `docs/diseno-ui/guia/index.html` | **The design guide**: 5-blue palette with contrast rules, type scale (14, 15, 20, 22, 24, 28), the five frames (A chamfer, B double chamfer, C notch with tab, D tag with pointer, E pill), indicators, markers, patterns, icons, controls, motion table, and the do and don't list. |
| `docs/diseno-ui/pieza-1/index.html` | HUD, crew popup, world beacon, Iris hint and the map `<dialog>`. States by URL: `?popup=0`, `?hint=1`, `?map=1`. Captures `v5-*.png`. |
| `docs/diseno-ui/pantallas/index.html` | Choice dialogue, pause, settings, cards, loading and confirm. States by `?s=dialogo|pausa|ajustes|tarjetas|carga|confirmar`. Captures `pc-*.png` and `cel-*.png`. |

**The mockups are the contract; your code has to look like them, not like your reading of them.** Where code and mockup disagree, the mockup wins. Where the guide and a mockup disagree, ask.

## What to build

**Tokens first.** Add the new palette and scale to `src/ui/foundation/tokens.css` (and `tokens.ts` if it mirrors them), keeping the old tokens until nothing uses them:
`--c1 #141c33`, `--c2 #2f456f`, `--c3 #5474ac`, `--c4 #8db0d0`, `--c5 #eef4fa`, plus `--alert #f2b544` (amber, **pending María Paula's OK**, so keep it one token). Then the spacing scale (4, 8, 12, 16, 24), the chamfer (12 px, 16 px for popups and sheets), and the easing and duration tokens from the guide.

**Fonts.** `@fontsource/exo-2` and `@fontsource/chakra-petch` are already in `package.json`. `docs/DESIGN.md` proposes Exo 2 (weights 500, 700, 800) for UI and the system monospace for labels. Import only the Latin subset and weights you use, with `font-display: swap`, record the face in `assets/LICENCIAS.md`, and compare captures before and after the swap: the mockups use Bahnschrift and widths change, so fix overflow instead of shrinking text. If the face doesn't work, stop and ask.

**Components and where they go** (confirm each path before editing; names come from the current tree):

| Screen in the contract | Current file to replace or rework |
| --- | --- |
| HUD (mission chip with steps, map and pause buttons, vitals with pips) | `organisms/game-hud.ts`, `game-hud.css`, `molecules/hud-molecules.*`, `atoms/hud-atoms.*` |
| Crew popup with portrait, name in accent color and next button | `organisms/crew-dialogue.*`, `crew-radio.ts` |
| Choice cards (icon, title, one short sentence) | `molecules/hud-choice.*` |
| World beacon and Iris hint | new organism, mounted by the game layer |
| Map popup as native `<dialog>` with Missions, Backpack, Team | new organism; replaces the Jezero map card |
| Pause | `organisms/pause-menu.*` |
| Settings with tabs and info panel | `organisms/settings-menu.*`, `state/settings.ts` |
| Chapter, mission, sample and locked cards | `organisms/chapter-card.ts` |
| Loading with segmented bar and Mars fact | `organisms/loading.*` |
| Confirm | `organisms/toast.ts` neighbors; new small organism |

Keep the public exports of `src/ui/index.ts` and `registry.ts` working, and add all new strings to `i18n/strings.en.ts`, `strings.es.ts` and `strings.extra.ts` (neutral Spanish, no voseo).

## Rules that are not negotiable (from the guide and María Paula)

- **The HUD never dims or hides.** The child needs the guide at all times.
- The guide has three layers: mission chip plus world beacon (what and where), crew popup (why), Iris «Una pista» after the player is stuck (what counts as stuck is **not decided**; propose 15 s without progress and mark it NOT VERIFIED).
- At most **four fixed UI pieces** (mission, map, pause, vitals); the popup or the Iris pill adds one.
- **One pattern per screen**, only where it means something. No repeated arcs or rulers on every panel.
- No percentages. Levels are icon + shape + color. Amber only for alert and Tess's accent.
- Text 14 px minimum; important text 20 px or more. Touch targets 44 px minimum, 56 px on main actions.
- Text on `--c3` only at 18 px bold or larger; never `--c4` on `--c5`.
- Motion: enter 240 ms, exit 160 ms, `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, press `scale(0.97)`, stagger 0/60/120 ms, hover only with `(hover: hover) and (pointer: fine)`. **The map opened with the `M` key has no animation.** Under reduced motion, only fades.
- Phone is **landscape** (decided). **Text on phone is 20 px** for mission, speaker name, message, choice titles and buttons (decided by María Paula on 2026-11-27, following the guide; the mockups were updated to match). At 812×375 the crew popup is about 26% of the height and the choice dialogue about 34%; keep the popup under 27% and the dialogue under 35%.
- Backdrop blur is a cost on slow phones. Do not use it outside the pause screen.

## Order and delivery (produccion-visual)

1. **One representative piece first:** tokens, fonts, the HUD (C1 and C2), the crew popup, the world beacon and the map dialog. Captures at **1280×720, 1024×768 and 812×375 landscape**, in states idle, popup, hint and map, in EN and ES.
   - Captures in **a new folder** `docs/capturas/ui-rediseno/ronda-1/`, each beside its `docs/diseno-ui/` mockup (side by side).
   - Then **pause for María Paula's approval.** Don't continue without it.
2. After approval: choice dialogue, pause, settings, cards, loading and confirm, with captures in `ronda-2/`.
3. Then remove the old tokens and CSS that nothing uses.

## Motion and animate.css

Implement motion exactly as `docs/DESIGN.md` section 5 says (CSS transitions, `@starting-style`, `transform` and `opacity` only, `--ease-out`, enter 240 ms and exit 160 ms, no animation for the keyboard-opened map). **Do not add animate.css or any animation library**: it was measured (71,750 bytes minified, 97 keyframes, keyframe-based, large default travel) and the reasons are in section 6 of the design file. A single celebratory keyframe may be copied if María Paula asks for one.

## Checks

- `npx tsc --noEmit`, `npx vitest run` and `npm run build` in `colonia-marte/`, plus `npm run typecheck` and `npm test` at the root.
- `tools/audit-ui.mjs` (and `audit-ui-phase2.mjs` where it applies).
- **Playwright and axe are required, not optional.** Write the spec described in `docs/DESIGN.md` section 8 (hooks `data-ui`, viewports 1280×720, 1024×768, 812×375 and 667×375, EN and ES, zero axe violations, keyboard, reduced motion, animation sanity, layout and size assertions). Fail on anything misplaced and fix it before reporting. `@axe-core/playwright` is already installed.
- In the browser, for each state: no two panels overlap, no content past the viewport, minimum font 14 px, minimum target 44 px, contrast pairs from the guide, `M` opens the map without animation, `Esc` closes it and focus returns to the map button.
- Real device check (iPad and a phone) is **required** for sign-off and cannot be replaced by emulation. If it isn't possible, mark it REQUIRES INTERVENTION.

Report in `docs/capturas/ui-rediseno/informe.md`, with a table «contract screen → capture next to its mockup → done / not done» plus VERIFIED and NOT VERIFIED. Delete captures from rejected rounds.

## Decisions still open (ask María Paula, don't decide)

1. The amber `#f2b544` as an alert color outside the 5-blue palette.
2. Accent colors for Nia, Vera and Teo (only Tess is defined).
3. Choice cards show no cost chips; the effect shows after choosing, with the vitals pips moving. This is **not designed yet** and touches the «every action moves two resources» rule.
4. The map popup is a node schematic in the mockup; the real Jezero and colony map data is not wired.
5. The beacon needs projecting a 3D position to the screen and an edge arrow when the target is off screen. Not designed.
6. The face for the final fonts.

## If you find another guide-versus-mockup difference

Do not stop for each one. Keep building everything it doesn't affect, and list **all** the differences together in one message with the file and line of each side, so María Paula decides once. Known candidate: the guide says main actions are 56 px, while the phone mockups use 48 px (still above the 44 px touch minimum).
