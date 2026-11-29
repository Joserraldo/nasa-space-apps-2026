# DESIGN.md: Colonia Marte interface

Audience: children 7 to 10. Genre: science fiction, played on PC, iPad and a phone held **landscape**.
Stack (read from `package.json`, not assumed): Vite 8, TypeScript 7, three.js, plain DOM built in `src/ui/**` (no UI framework), Vitest, Playwright and `@axe-core/playwright`, `@fontsource/exo-2` and `@fontsource/chakra-petch` already installed.

This file is the **written contract**. The visual contract is `docs/diseno-ui/guia/index.html` (rules and components), `docs/diseno-ui/pantallas/index.html` (screens) and `docs/diseno-ui/pieza-1/index.html` (HUD, popup, map). Precedence when they disagree: `docs/restricciones-visuales.md` (María Paula's words) > this file > the guide > the screens > the piece. If two of them contradict each other, list the difference and ask; do not pick.

Sources behind the rules: Emil Kowalski's design-engineering philosophy (`emil-design-eng`), the principles that transfer from `taste-skill` (it is made for company web pages, so its gate scripts and page recipes do **not** apply here), `modern-web-guidance` (retrieved guides: `dialog`, `animate-to-from-top-layer`, `persistent-toast-notifications`, `form-factor-adaptation`) and the project rules in `docs/DISENO-JUEGO.md`.

## 1. Principles

1. **The child always has a guide.** Three layers, all of them always available: the mission chip and the world beacon say *what and where*; the crew popup says *why*; Iris says *a hint* when the player is stuck. Nothing that guides is ever dimmed, hidden or covered by another panel.
2. **Fewer pieces.** At most **four fixed UI pieces** (mission, map, pause, vitals). A crew popup or the Iris pill adds one. Anything else appears for a reason and leaves.
3. **Objects, not numbers** (R2 in `DISENO-JUEGO.md`). Levels are icon + shape + color. No percentages.
4. **One system.** One card family (frames A to E), one icon style, one type scale, one radius scale. A new shape comes from the family, never from taste on the day.
5. **One pattern per screen, and only where it means something.** No ruler, arc or stripe repeated as decoration.
6. **Equal edges and shared baselines.** Pieces on the same row share height; pieces on the same edge share their margin.
7. **Quiet recedes, news advances.** Permanent HUD uses the quiet style; things that just arrived use the loud style.
8. **Beauty is leverage, restraint is the craft.** The references we like are far more intricate than this on purpose; we took their shapes, not their noise or their words.

### Approved references (María Paula, 2026-11-28)

Only these guide the UI. **Pikmin 4 and Kirby were not approved** and are not used.

| Reference | What we take | For which piece |
| --- | --- | --- |
| **Star Wars: Galactic Racer** | Chamfered frames, «/» titles, accent bars; crew comms with a framed portrait, the speaker's name in their color and one or two lines; short confirm modal; tall mode cards in a row; big stage title on loading; one big result word; short corner notifications; a HUD with few big readings | Shape language, crew popup, confirm, chapter cards, loading, toasts, result and failure, HUD |
| **Ratchet & Clank** | Area map with a right column listing the mission objectives with done marks; settings as a list plus a description panel; guided tutorial that highlights the object with a short callout | Map, settings, console tutorial, confirm |
| **Astro Bot** | Pause with three big pill buttons and the primary one highlighted; big map nodes with few numbers; a «Visual Aid» option that makes important UI larger | Pause, choice buttons, map, accessibility |

Detail and what not to take: `docs/estudio-referencias-ui.md` in María Paula's visual repo (a copy is in the story kit, `docs/modo-historia/contexto/`).

## 2. Tokens

### Color (approved by María Paula, 5 blues)

| Token | Hex | Role | Text pairing (measured WCAG ratio) |
| --- | --- | --- | --- |
| `--c1` night | `#141c33` | Panel fill, text on light | with `--c5` 15.2:1 |
| `--c2` hull | `#2f456f` | Button fill, hover, secondary text on light | with `--c5` 8.6:1; with `--c4` 4.2:1 |
| `--c3` steel | `#5474ac` | Borders, fills, active tab | with `--c5` 4.24:1: **text only at 18 px bold or larger** |
| `--c4` mist | `#8db0d0` | Secondary text on dark, filled pips | with `--c1` 7.4:1; **never on `--c5`** (2.05:1) |
| `--c5` cloud | `#eef4fa` | Light surface and everything that guides (beacon, hint, main action) | with `--c1` 15.2:1 |
| `--alert` amber | `#f2b544` | Alert only, and Tess's accent. **Added by the assistant, pending María Paula's OK: keep it a single token.** | with `--c1` 9.2:1 |

Accent colors for Nia, Vera and Teo are **not defined**. Do not invent hex values.

Fills: quiet = `--c1` at 90%, edge `--c3` at 70%. Loud = `--c1` at 96%, edge `--c4`, plus a 3 px accent bar of the speaker.

### Type

Faces (proposal, to be confirmed against captures): **Exo 2** (UI and display, weights 500, 700 and 800) from the installed `@fontsource/exo-2`; labels use the system monospace (`ui-monospace`), which costs no download. Chakra Petch is optional. The mockups use Bahnschrift, which exists only on Windows, so widths will change: compare captures before and after and fix overflow instead of shrinking text.

Scale (closed): **14 · 15 · 20 · 22 · 24 · 28 px** (define as `rem` against a 16 px root so OS text scaling works).

| Use | Size |
| --- | --- |
| Mono label, minimum anywhere | 14 |
| Role, help, data | 15 |
| Buttons, markers, choice titles, **and all important text on phone** | 20 |
| Crew message | 22 |
| Mission, speaker name | 24 |
| Sheet title | 28 |

Decided by María Paula on 2026-11-27: on phone, important text stays at 20 px (it was 16 to 18 px in the first mockup). Use `font-variant-numeric: tabular-nums` wherever a number changes. Never truncate a heading with an ellipsis.

### Space, shape, size

Spacing scale: 4, 8, 12, 16, 24. Chamfer: 12 px (10 px on phone), 16 px for popups and sheets. Borders: 1.5 px. Round buttons: 64 px on PC, 52 px on phone. Icon ring: 40 px (30 px on phone), 56 to 64 px in buttons.

Touch targets: **44 px minimum** (WCAG 2.5.5 and the `form-factor-adaptation` guide); **56 px** for main actions on PC and iPad. The phone mockups use 48 px for main actions; this difference with the guide is still open for María Paula.

### Layers

`stage 0` (3D) < `beacon 1` < `HUD 2` < `crew popup 3` < native `<dialog>` in the top layer (map, settings, confirm). Pause is a full-screen state, not a dialog stacked on the HUD.

## 3. Shape language

| Frame | Where | Technique |
| --- | --- | --- |
| A, simple chamfer | HUD cards, popup | Two layers: outer element is the border color clipped by `clip-path`; an inner `::before` inset 1.5 px is the fill, clipped with the chamfer reduced by 1 px |
| B, double chamfer | Map, pause card, settings, confirm (light surface) | Same technique, two corners |
| C, notch with tab | Settings tabs, titled cards | Polygon with a step on the top edge |
| D, tag with pointer | World beacon, door states (open, closed) | Pill or small rectangle plus a CSS triangle; light = destination, dark = state |
| E, pill | Main actions | `border-radius: 999px`, light fill |

Rules: `clip-path` clips the element's own shadow, so shadows go on a **wrapper** with `filter: drop-shadow`. `backdrop-filter` is allowed **only** on the pause screen (one static use); elsewhere use near-opaque fills. Light surfaces are for menus and for anything that guides; dark surfaces are for what floats over the world.

## 4. Components

Content limits are part of the design: a child reads slowly.

| Component | Content | Size and state notes |
| --- | --- | --- |
| Mission chip | Ring icon, title (max about 22 characters), 3 to 5 step pips | Always opacity 1. Pips: filled = done, outline = pending |
| Map button | Map icon, `aria-label="Abrir mapa"` | Opens the map dialog. Visible always |
| Pause button | Pause icon | Same size as the map button, same row height as the chip |
| Vitals | Three rows: icon ring + 5 pips (energy, air, shield) | Low level: amber, one 900 ms ping, then still. No numbers |
| World beacon | Light tag with icon and one word (the destination) | Positioned from a projected 3D point; edge arrow when off screen (**not designed yet**) |
| Crew popup | Portrait, `/ MENSAJE` label, name in the speaker's accent, role, message (max 2 lines at 22 px), next button | Enters 240 ms, leaves 160 ms; a region with an accessible name |
| Iris hint | Light pill, face and "Una pista" | Appears only when the player is stuck (15 s without progress is a **proposal**, untested); the beacon halos once |
| Choice cards | Ring icon, title (max 2 words), one short sentence (max about 24 characters), three equal cards | Selected = light fill. **No cost chips**; the effect shows after choosing with the vitals moving (**not designed yet**, touches the "every action moves two resources" rule) |
| Map dialog | Native `<dialog>`, light sheet, dark map panel with labeled nodes, "TÚ" marker, goal node; Misiones, Mochila, Equipo buttons | `closedby="any"`, `autofocus` on close, focus returns to the map button |
| Pause | `/Pausa` title, four large options, mission card, key hints | Active option: dark pill with arrow |
| Settings | Tabs (Juego, Sonido, Pantalla, Controles, Accesibilidad), 5-step sliders without numbers, switches, info panel | Phone: two columns, no info panel, icon-only tabs |
| Cards | Chapter, mission, sample, locked | Locked cards say how to open them |
| Loading | Iris, segmented bar, "Dato de Marte" | The only pattern on that screen is the segmented bar |
| Confirm | Title, one sentence, the **safe** action first and focused | `role="alertdialog"` |

Copy: neutral Spanish (no voseo) and natural English; headings name things; buttons are a verb and an object; no jargon ("weapon", "hostile", "critical") and no fake data, barcodes or QR.

## 5. Motion (Emil Kowalski, applied)

### 5.1 Decide before animating

| Question | Answer for this game |
| --- | --- |
| How often is it seen? | HUD is seen constantly: **it does not animate while idle**. Popups and dialogs are occasional: standard motion. First-time or rare moments (chapter start, badge) may carry delight |
| What is the purpose? | Spatial continuity (a popup comes from the bottom and leaves the same way), feedback (press), state change (a pip, a level), and avoiding jarring pop-in |
| Keyboard-initiated? | **No animation.** `M` opens the map instantly; it is repeated often |
| Ever more than 5 s? | Nothing loops. Radar does not spin; blinking is not used. The only "ping" and "halo" run **once** |

### 5.2 Tokens

```css
:root {
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* default for everything that enters or answers */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* on-screen movement only */
  --dur-press: 160ms;
  --dur-enter: 240ms;     /* popups, dialogs, hint */
  --dur-exit: 160ms;      /* always faster than enter */
  --dur-load-in: 280ms;   /* first HUD entrance, staggered */
}
```

Never `ease-in` on UI. Never `transition: all`; list the properties. Start entrances from `scale(0.95..0.97)` or a small translate (8 to 14 px) **with** opacity, never from `scale(0)`. Press: `transform: scale(0.97)` at 160 ms on every pressable. Hover effects only inside `@media (hover: hover) and (pointer: fine)`.

### 5.3 Motion map

| Element | Trigger | Enter | Exit | Notes |
| --- | --- | --- | --- | --- |
| HUD pieces | Scene loads | 280 ms ease-out, translate 8 px + fade, stagger 0 / 60 / 120 / 260 ms (non-uniform) | none | One entrance per container; never blocks input |
| Crew popup | Dialogue starts | 240 ms, translate 14 px + scale .97 + fade, origin bottom center | 160 ms | Transitions, not keyframes, so a quick next-line press can interrupt |
| Beacon | Destination set | 280 ms fade + 6 px | 160 ms | Halo: one 1000 ms ring when a hint arrives |
| Iris pill | Stuck state | 240 ms fade + 8 px | 160 ms | Hidden while a popup is open |
| Vital low | Level drops | One 900 ms amber ring ping | none | Then static; state is also shape and icon |
| Pips | Level changes | Fill changes with a 160 ms color transition | same | Only `background-color` and `border-color`, short |
| Map, settings, confirm dialogs | Pointer or touch | 240 ms fade + scale .96 from the **center** (modals are not anchored) | 160 ms | Backdrop fades with it. Keyboard open: 0 ms |
| Choice cards | Dialogue shows choices | Stagger 0 / 40 / 80 ms fade-up | none | Press .97; selection is a color change, no movement |
| Pause screen | Pause pressed | 200 ms fade | 160 ms | The one place that may blur the 3D scene, statically |
| Loading bar | Progress | Segments fill with a 160 ms color transition | none | Loading is explicit and ends, so continuous motion is acceptable here only |

### 5.4 Performance rules

- Animate **only `transform` and `opacity`** (plus short color transitions on small elements). Never width, height, margin, top or left.
- CSS transitions and `@starting-style` for everything predetermined; the Web Animations API (`element.animate`) for anything JavaScript-driven and interruptible. No animation library at runtime.
- Do not set a CSS variable on a parent every frame; set `transform` on the element.
- `will-change` only on an element that is about to animate and only until it ends.
- Keep the number of simultaneous animations low: the HUD entrance, one popup and one ping at most.
- The 3D scene is the main cost. UI motion must not take frames from it: no `backdrop-filter` outside pause, no large blurred shadows animated, no layout reads inside animation handlers.
- `@starting-style`, `transition-behavior: allow-discrete` and `overlay` are used for top-layer entry and exit. Their exit animation does not run in Firefox and Safari without a fallback: close with `data-closing`, wait for `getAnimations()` to settle, then call `close()`. Until the fallback exists, a dialog closes instantly there, which is acceptable.

### 5.5 Reduced motion

Under `prefers-reduced-motion: reduce`: no translate or scale, **fades only** (100 to 160 ms), no ping or halo, no stagger. Information must never depend on motion.

### 5.6 Recipe (CSS, no dependency)

```css
/* enter without JavaScript */
.enter { opacity: 1; transform: none;
  transition: opacity var(--dur-load-in) var(--ease-out) var(--d, 0ms),
              transform var(--dur-load-in) var(--ease-out) var(--d, 0ms); }
@starting-style { .enter { opacity: 0; transform: translateY(var(--from, -8px)); } }

/* popup: slower in, faster out, interruptible */
.popup { opacity: 0; transform: translateY(14px) scale(.97); pointer-events: none;
  transition: opacity var(--dur-exit) ease, transform var(--dur-exit) var(--ease-out); }
[data-popup="open"] .popup { opacity: 1; transform: none; pointer-events: auto;
  transition-duration: var(--dur-enter); }

/* native dialog, per the animate-to-from-top-layer guide */
dialog.map { opacity: 0;
  transition-property: opacity, transform, display, overlay;
  transition-duration: var(--dur-exit); transition-timing-function: var(--ease-out);
  transition-behavior: allow-discrete; }
@media (prefers-reduced-motion: no-preference) { dialog.map { transform: scale(.96); } }
dialog.map[open] { opacity: 1; transition-duration: var(--dur-enter);
  @starting-style { opacity: 0; } }
dialog.map[data-instant] { transition-duration: 0ms; }   /* opened with the M key */
```

## 6. Is animate.style (Animate.css) a good fit?

Checked on 2026-11-27 against the real package and docs.

| Fact | Evidence |
| --- | --- |
| Version 4.1.1, class-based: `animate__animated animate__fadeInUp`; variables `--animate-duration`, `--animate-delay`, `--animate-repeat` | animate.style |
| Size: **71,750 bytes minified, 5,083 bytes gzip**, **97 keyframes** | measured from `cdn.jsdelivr.net/npm/animate.css@4.1.1/animate.min.css` |
| Properties it animates: only `transform`, `opacity`, `visibility` (plus timing functions) | measured on the same file: compositor-friendly |
| Respects `prefers-reduced-motion` since 3.7.0 | animate.style and README |
| Custom builds are not possible from `node_modules`; you clone the repo and trim `@import` lines | animate.style |
| License: the 4.1.1 `LICENSE` file is MIT (the README text mentions another license; the file in the package is what ships) | `LICENSE` in the package and npm metadata |
| `fadeInUp` moves `translate3d(0, 100%, 0)` (its own height) and the default duration is 1 s | its source |

**Decision: do not adopt it for the UI.** Reasons, all verified above or in Emil's rules:

1. We need about seven motions (section 5.3). That is roughly 40 lines of CSS. The library ships 97 keyframes (72 KB) and cannot be trimmed from `node_modules`.
2. It is **keyframe-based**: it restarts from zero when interrupted. Emil: use transitions for dynamic UI so a quick second press retargets smoothly.
3. Its motions are large and slow by default (a full-height travel, 1 s). Ours are 8 to 14 px and 160 to 280 ms. Overriding every one defeats the point.
4. Several of its effects (`bounce`, `shake`, `flash`, `heartBeat`, `rubberBand`, anything `infinite`) are the continuous or attention-grabbing motion we ban in the HUD.
5. Its performance is fine (transform and opacity). The reason to skip it is fit and size, **not** speed: hand-written transitions are equally fast.

Where it can still help: rare celebratory moments (chapter complete, badge earned). If wanted, **copy a single keyframe** (MIT allows it, keep the notice) into `src/ui` rather than importing the package, and wrap it in the reduced-motion media query.

## 7. Accessibility checklist

Each item needs a test (section 8). Items 1 to 3 and 9 come from the retrieved guides; the rest are standard WCAG 2.2 criteria.

1. Resize text to 200% without losing content or function (1.4.4). Sizes are in `rem`.
2. Reflow: content stays reachable at a 320×256 CSS px viewport (1.4.10).
3. Text spacing overrides (line height 1.5, letter spacing .12em, word spacing .16em) do not hide content (1.4.12).
4. Contrast: text 4.5:1 (3:1 for 18 px bold and larger); UI components and focus rings 3:1 (1.4.3, 1.4.11). The pair table in section 2 is the source of truth.
5. Keyboard: every control reachable and operable; visible focus at all times (2.1.1, 2.4.7); a focused element is never fully hidden behind another piece (2.4.11).
6. Target size: 24 px minimum everywhere, 44 px on touch and coarse pointers (2.5.8, 2.5.5).
7. Names: every icon-only button has an accessible name; decorative icons are `aria-hidden`; pips and meters expose their value as text (`role="img"` with a label); state is never only color (1.1.1, 1.4.1, 4.1.2).
8. Dialogs: native `<dialog>` opened with `showModal()` or `command="show-modal"`; no `role="dialog"`, no `aria-modal`, no custom focus trap; focus returns to the opener; `Esc` closes.
9. Crew popup and hint are a **region with an accessible name**; their text is announced (`ariaNotify()` where supported, else a pre-existing `aria-live` region); the popup never steals focus when it appears; it does not appear while a modal dialog is open.
10. Motion: `prefers-reduced-motion` honored (section 5.5); nothing flashes more than three times per second.
11. Language: `lang` matches the selected language; EN and ES strings both exist and both fit.
12. Phone safe areas respected (`viewport-fit=cover` and `env(safe-area-inset-*)`).

## 8. Required testing (Playwright and axe)

Tests live in `tests/` using the existing `playwright.config.ts`, and use stable hooks: every component carries `data-ui="mission | vitals | map-button | pause-button | beacon | crew-popup | iris-hint | map-dialog | choice | pause | settings | card | loading | confirm"`. No test may depend on a CSS class.

One headed Chromium page reused per run (project rule). Matrix: viewports **1280×720, 1024×768, 812×375 and 667×375 landscape**; languages EN and ES; states idle, popup, hint, map, choices, pause, settings, cards, loading, confirm.

For every state and viewport, assert and **fail the test** on:

| Check | Pass condition |
| --- | --- |
| Layout | No two fixed pieces overlap; every piece inside the viewport and inside safe areas; no horizontal scroll; no clipped content (`scrollHeight <= clientHeight` on sheets) |
| Size | Fixed UI plus popup covers at most the budget in section 1 and the popup at most about 27% of the height on phone, a choice dialogue at most 35% |
| Type | Smallest visible text is 14 px; important text on phone is 20 px; no heading truncated |
| Targets | Every button, switch and slider is at least 44 px on the short side on coarse pointer |
| Contrast | Computed foreground and background of each text and component pair meets section 7 item 4 |
| axe | `@axe-core/playwright` with WCAG 2.2 A and AA tags reports **zero** violations; list each exclusion with its reason |
| Keyboard | Tab order follows reading order; `M` opens the map with **zero** transition duration; `Esc` closes; focus returns to the map button; popup next button works with Enter and Space |
| Reduced motion | With `page.emulateMedia({ reducedMotion: "reduce" })`, no `transform` animation or transition runs and durations are at most 160 ms |
| Animation sanity | From `document.getAnimations()`: every animated property is `transform`, `opacity` or a color; no infinite animation exists outside the loading bar; no `transition: all` in computed styles of UI pieces |
| Resize 200% | At half the viewport (equivalent to 200% zoom) nothing is lost. On phone this cannot be emulated; mark **REQUIRES INTERVENTION** and test with the OS text size on a real device |
| Frame cost (indicative) | With CPU throttled 4× (`Emulation.setCPUThrottlingRate`), record `requestAnimationFrame` deltas while the popup and the map open; report the 95th percentile and the dropped frames. This is **not** a device test |

Also compare each capture side by side with its mockup and list every visible difference. A capture is evidence only when it was produced after the last code change.

Report: a table of contract item, test, result, with **VERIFIED** (command and output shown) and **NOT VERIFIED** (what is missing and how to verify). The real iPad and phone check is **REQUIRES INTERVENTION** and belongs to María Paula.

## 9. Open decisions (do not decide; ask María Paula)

1. Amber `#f2b544` as an alert color outside the 5 blues.
2. Accent colors for Nia, Vera and Teo.
3. Where each choice's cost shows (after choosing, with the vitals).
4. Final font face (Exo 2 is proposed, already installed).
5. Main-action height on phone: 56 px (guide) or 48 px (mockup).
6. Real Jezero and colony map data in the map dialog; the mockup is a node schematic.
7. Beacon projection from 3D and the off-screen edge arrow.
8. What counts as "stuck" for the Iris hint (15 s is a proposal).

## 10. Definition of done

- Every screen in the contract exists, matches its mockup, and was captured at the four viewports in EN and ES.
- All checks in section 8 pass, or are listed as NOT VERIFIED or REQUIRES INTERVENTION with the reason.
- `npx tsc --noEmit`, `npx vitest run` and `npm run build` pass in `colonia-marte/`, plus `npm run typecheck` and `npm test` at the root, and `tools/audit-ui.mjs`.
- No new runtime dependency was added for motion; CSS added for the redesign is measured and reported in KB.
- Conventional commits with no AI attribution; nothing pushed without María Paula's OK.
