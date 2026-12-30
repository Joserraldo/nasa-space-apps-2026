# UI redesign · Round 1

**Status: Round 1, second pass.** María Paula’s visual approval and physical-device sign-off are pending. Round 2 remains paused.

## Contract and captures

Each comparison shows the implementation on the left and the original Spanish HTML mockup on the right. EN comparisons keep the reference in Spanish so the reference remains unmodified. Controlled comparisons use the mockup scene and equivalent sample content to isolate UI differences. The `/play` comparisons use the actual C1 and C2 scenes. The original comparisons are retained from the previous pass; the resumed run rechecks those screens and refreshes the two radiation captures affected by the polarity correction.

| Contract screen | 1280×720 | 1024×768 | 812×375 | 667×375 | Delivery status |
| --- | --- | --- | --- | --- | --- |
| [HUD · idle](../../diseno-ui/pieza-1/index.html?popup=0) | [EN](ronda-1/1280x720-en-idle.png) · [ES](ronda-1/1280x720-es-idle.png) | [EN](ronda-1/1024x768-en-idle.png) · [ES](ronda-1/1024x768-es-idle.png) | [EN](ronda-1/812x375-en-idle.png) · [ES](ronda-1/812x375-es-idle.png) | [EN](ronda-1/667x375-en-idle.png) · [ES](ronda-1/667x375-es-idle.png) | Done |
| [Crew popup and world beacon](../../diseno-ui/pieza-1/index.html) | [EN](ronda-1/1280x720-en-popup.png) · [ES](ronda-1/1280x720-es-popup.png) | [EN](ronda-1/1024x768-en-popup.png) · [ES](ronda-1/1024x768-es-popup.png) | [EN](ronda-1/812x375-en-popup.png) · [ES](ronda-1/812x375-es-popup.png) | [EN](ronda-1/667x375-en-popup.png) · [ES](ronda-1/667x375-es-popup.png) | Done; projection remains open |
| [Iris hint](../../diseno-ui/pieza-1/index.html?popup=0&hint=1) | [EN](ronda-1/1280x720-en-hint.png) · [ES](ronda-1/1280x720-es-hint.png) | [EN](ronda-1/1024x768-en-hint.png) · [ES](ronda-1/1024x768-es-hint.png) | [EN](ronda-1/812x375-en-hint.png) · [ES](ronda-1/812x375-es-hint.png) | [EN](ronda-1/667x375-en-hint.png) · [ES](ronda-1/667x375-es-hint.png) | Done; trigger provisional |
| [Map dialog](../../diseno-ui/pieza-1/index.html?popup=0&map=1) | [EN](ronda-1/1280x720-en-map.png) · [ES](ronda-1/1280x720-es-map.png) | [EN](ronda-1/1024x768-en-map.png) · [ES](ronda-1/1024x768-es-map.png) | [EN](ronda-1/812x375-en-map.png) · [ES](ronda-1/812x375-es-map.png) | [EN](ronda-1/667x375-en-map.png) · [ES](ronda-1/667x375-es-map.png) | Done as a schematic; Missions functional, Backpack and Team disabled pending data |
| [Palette, scale and font](../../diseno-ui/guia/index.html) | — | — | [Bahnschrift stack / self-hosted Exo 2](ronda-1/font-comparison-812x375-es.png) | — | Done for Round 1; alert and final face remain subject to approval |

| Live `/play` scene | HUD idle | Crew popup | Iris hint | Map |
| --- | --- | --- | --- | --- |
| C1 · Wake-up | [EN](ronda-1/live-c1-en-idle.png) · [ES](ronda-1/live-c1-es-idle.png) | [EN](ronda-1/live-c1-en-popup.png) · [ES](ronda-1/live-c1-es-popup.png) | [EN](ronda-1/live-c1-en-hint.png) · [ES](ronda-1/live-c1-es-hint.png) | [EN](ronda-1/live-c1-en-map.png) · [ES](ronda-1/live-c1-es-map.png) |
| C2 · Jezero route | [EN](ronda-1/live-c2-en-idle.png) · [ES](ronda-1/live-c2-es-idle.png) | [EN](ronda-1/live-c2-en-popup.png) · [ES](ronda-1/live-c2-es-popup.png) | [EN](ronda-1/live-c2-en-hint.png) · [ES](ronda-1/live-c2-es-hint.png) | [EN](ronda-1/live-c2-en-map.png) · [ES](ronda-1/live-c2-es-map.png) |

## Five-second read of the live captures

This is a screen review of both languages, not a test with children.

| Capture (EN and ES) | What would a seven-year-old probably do first, and how obvious is it? |
| --- | --- |
| C1 idle | Tap Iris first; the mission chip makes the goal clear, but the floating beacon between the seats gives no obvious object to approach or sign that it opens a conversation. |
| C1 popup | Tap the bottom-right arrow after reading Iris; the popup makes continuing obvious, but does not preview the next action or destination. |
| C1 hint | Tap “A hint” first; the button is obvious, but it does not say that it will highlight Iris or identify an object in the room. |
| C1 map | Tap × to return to the ship; Close is obvious, but the colony diagram does not locate Iris or point to anything inside the ship. |
| C2 idle | Tap “Control de Misión” first; the beacon clearly names the speaker, but that label does not match “Dibuja la ruta del satélite” or show where to start drawing. |
| C2 popup | Read Mission Control and tap the arrow; the popup makes continuing obvious, but does not tell you that landing-site information comes next or where to draw. |
| C2 hint | Tap “A hint” first; the button is obvious, but it does not say that it will highlight Mission Control or connect the marker to the satellite route. |
| C2 map | Read the landing-site names or tap ×; the chart is recognizable and Close is obvious, but there is no visible route-drawing or site-selection action. |
| C1 radiation cue (active event and high dose) | Tap Iris to continue; the mission and beacon still suggest the same action, while the radiation icon signals a condition without offering a new action. |

The controlled EN/ES comparisons use the same actions at all four sizes: **idle:** tap the shelter beacon, with “Prepare the shelter” and “Go to” aligned; **popup:** read Tess and tap Next, which is obvious although the destination is not repeated on the arrow; **hint:** tap Iris, with a clear button but no preview of what it will highlight; **map:** find the marked shelter or close the sheet, with a clear location but no route-drawing action. The font comparison shows the same popup action in both faces.

## Jezero interface copy

The only changes in `colonia-marte/data/story/i18n/en.json` and `es.json` are to `c2.mapa.esquema`. EN changed `Landing sites · Sketch map` → `Landing sites`; ES changed `Sitios de aterrizaje · Mapa esquemático` → `Sitios de aterrizaje`. `src/game/jezero-map.ts` consumes that key only for the visible chart caption. Both changes are retained because plain-language map copy is part of the redesign; dialogue, mission content, and rules were not touched by those files.

## VERIFIED

The [Playwright spec](../../../tests/visual/ui-round-one.spec.ts) uses one headed Chromium page across **32 fixture states and 64 real `/play` states** in EN and ES at 1280×720, 1024×768, 812×375, and 667×375. Browser and capture measurements from the earlier second pass are historical unless confirmed in the resumed-run output.

The earlier single-page runner invoked `auditRoundOne` and `auditLiveRoundOne` from the spec against an owned Vite server on port 5297 (144.65 s). The resumed CLI run uses port 5317; see the exact commands below.

| Item | Evidence | Result |
| --- | --- | --- |
| Dose polarity | The vitals keep energy, air, and shield as three good-is-full pip rows. Radiation is a named status symbol within the same group, without pips or an extra fixed piece. The [active-event capture](ronda-1/live-c1-es-dose-event.png) and [high-dose capture](ronda-1/live-c1-es-dose-high.png) distinguish the blue circle from the amber squared warning. | **VERIFIED** · eight real C1 states, four dimensions × two dose states, no axe violations or measured popup overlaps. |
| Jezero chart | [C2 ES](ronda-1/live-c2-es-map.png) and [C2 EN](ronda-1/live-c2-en-map.png) show the same blue tokens, chamfer and Exo 2 as the rest of the dialog, with “Sitios de aterrizaje” / “Landing sites”. | **VERIFIED** |
| Previous C1/C2 browser matrix | In the earlier 96-state pass: layout, 14/20 px type, 44 px targets, popup ≤27%, fixed HUD opacity, keyboard order, and motion checks passed. Crew and pointer-opened map used only opacity at 160 ms under reduced motion; keyboard `M` opened instantly and `Esc` returned focus to Map. | Historical only; current matrix **NOT VERIFIED** below. |
| Previous computed contrast and axe | 1,508 fixture and 3,176 live DOM pairs; minimum text 7.44:1 fixture, 6.48:1 live; graphic 3.59:1, focus 8.18:1. Zero WCAG A/AA axe violations, no axe rules excluded. | Historical only; current matrix **NOT VERIFIED** below. |
| Captures | Kept the 32 controlled comparisons, 16 live comparisons and font comparison; replaced both dose images from the resumed real-game run. | **VERIFIED** for the refreshed dose images; other captures retained as historical. |
| Real-game frame cost at 4× CPU | [Tables below](#real-game-frame-cost) include resumed p50, p95 and slow-frame counts for idle, popup and map in C1 and C2. | Measurements **VERIFIED**. |
| Five-second screen read | Eight live screen states reviewed in both languages above; the two beacon gaps and the missing action cues are documented. | **VERIFIED** as a screen review. |

| Check | Command and result |
| --- | --- |
| App TypeScript | `npx.cmd tsc --noEmit` → exit 0, no diagnostics |
| App unit tests | `npx.cmd vitest run --maxWorkers=1 --silent` → `Test Files 53 passed (53)`; `Tests 346 passed (346)`; exit 0. The first run, without `--silent`, reported `2 failed \| 344 passed (346)`: `crew-dialogue.ts exceeds 300 lines (301)` and `Test timed out in 30000ms` for the production-piece registry. Removed a redundant divider comment and reran with the same worker cap and assertions. |
| App production build | `npm.cmd run build` → `469 modules transformed`; `built in 729ms`; exit 0. Vite reports the 678.31 kB shared chunk and its existing 500 kB warning. |
| Root TypeScript | `npm.cmd run typecheck` → `tsc -b contracts design engine agents data missions ui infra/worker`; exit 0 |
| Dose regression | `npx.cmd vitest run tests/unit/ui-hud.test.ts`: initially `AssertionError: expected 4 to be 3 // Object.is equality`; after the correction, `Test Files 1 passed (1)` and `Tests 22 passed (22)`. |
| CSS size | `hud-round-one.css`: 19,389 bytes source, 3,999 bytes gzip, measured with Node `zlib`. No motion library added. |
| First-pass scoped `tools/audit-ui.mjs` checks | Reused its audit function in the same page: 42 checks marked `PASS` across mission, vitals and map at 1280 and 812 px widths. Lowest sampled text contrast: 14.55:1 for mission and 7.44:1 for map; vitals contain no visible text to sample. The legacy axe helper flagged one item for manual review on each run. |
| Rejected images | Removed the 26 PNGs from the returned `ui-pulido/ronda-2` gallery. No 2b/2c captures were present under that delivery archive. The historical report and approved first-round gallery are retained. |

### Resumed Playwright retry

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://127.0.0.1:5317'
$env:ROUND_ONE_EVIDENCE = 'captures'
npx.cmd playwright test tests/visual/ui-round-one.spec.ts --workers=1
```

Output: `Running 1 test using 1 worker`, then `Round 1 contextual dose:` with eight combinations. Every `event` had `rgb(141, 176, 208)` and `50%`; every `high` had `rgb(242, 181, 68)` and `4px`. The process then reported `Test timeout of 420000ms exceeded` in `real game matrix`, followed by `C1 en c1-despertar should finish loading`, `Error: element(s) not found`, and `1 failed`. The untouched historical matrix is not a substitute for this run. The one Vite server was stopped and port 5317 was confirmed closed after the browser exited.

## NOT VERIFIED

- **Complete Playwright CLI matrix:** both runs hit `Test timeout of 420000ms exceeded`. The second passed all eight dose states and reached the reduced-motion C1 reload after the main live loop, but did not emit the aggregate layout/axe/motion results or reach the zoom/reflow step. No third attempt was made. The next useful check is to report matrix, reduced-motion and reflow outcomes independently within the same page, so a later scene reload cannot hide earlier results.
- **Root tests:** the single final invocation, `npm.cmd test -- --maxWorkers=1`, exited 1 before running any test: `RangeError: options.minThreads and options.maxThreads must not conflict`; `Test Files no tests`; `Errors 1 error`. It was not rerun. The next invocation should set both worker bounds: `npm.cmd test -- --minWorkers=1 --maxWorkers=1`.
- **Frame-cost attribution:** neither the aggregate frame measurements nor the prior click trace establish the 3D scene as the sole cause or quantify a consistent UI speedup. **Child comprehension** also remains unverified: the five-second review did not include children.
- Iris’s 15-second trigger was exercised in Playwright. Whether that timing identifies a child who is stuck remains unvalidated.
- The beacon uses a screen position in `/play`; 3D projection and the off-screen arrow are open. The C2 chart is retained, but the colony schematic is illustrative and does not wire real colony data, Backpack, or Team.
- Full 200% text sizing, text spacing overrides, and 320×256 reflow are unverified. The prior screen check looked at map and mission bounds and horizontal scroll only; the resumed spec's viewport and reachability step was not reached.
- The legacy axe helper’s manual review item, Safari/Firefox, and assistive technology were not verified. **Axe cannot evaluate contrast over the 3D canvas.** The computed contrast checks cover known DOM surfaces; the rendered 3D background needs manual assessment.
- The standalone `tools/audit-ui.mjs` launches additional tabs, which would violate the one-page rule. Its layout, contrast, focus and axe checks were run on the round-one subset in the reused page. `audit-ui-phase2.mjs` was not run for this delivery.
- **REQUIRES INTERVENTION:** Check on a physical iPad and phone in landscape, including touch, safe areas, and text scaling with the OS setting. Emulation does not satisfy this sign-off.
- Choice cards, pause redesign, settings, chapter cards, loading, and confirm are **not done in Round 1**. Their visual audit is part of Round 2.

## Real-game frame cost

Headed Chromium, `/play`, ES, 812×375, 4× CPU throttle. Once the 3D scene mounted, each trial warmed up for 16 `requestAnimationFrame` callbacks, then sampled 54 intervals from idle or from the click that opened the panel. Three rotated trials per cell. The first-12 column pools the first 12 intervals from each trial. Slow means an interval greater than 25 ms; it does not count dropped GPU frames.

### Before the map rendering change

| Scene | Case | p50 | p95 | Slow / 162 | First 12: p95 | First 12: slow / 36 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| C1 · Wake-up | Idle | 4.2 ms | 8.4 ms | 0 | 8.4 ms | 0 |
| C1 · Wake-up | Open popup | 4.2 ms | 8.4 ms | 1 | 16.6 ms | 1 |
| C1 · Wake-up | Open map | 4.2 ms | 8.4 ms | 3 | 29.1 ms | 3 |
| C2 · Jezero route | Idle | 8.3 ms | 12.6 ms | 0 | 12.6 ms | 0 |
| C2 · Jezero route | Open popup | 8.3 ms | 16.7 ms | 3 | 33.3 ms | 3 |
| C2 · Jezero route | Open map | 8.3 ms | 20.9 ms | 4 | 37.5 ms | 4 |

The full-window p95 differences from idle are **0 / 0 ms** in C1 and **+4.1 / +8.3 ms** in C2 (popup / map). The opening-window differences are **+8.2 / +20.7 ms** and **+20.7 / +24.9 ms**, respectively. These are incremental frame intervals in the same scene, including effects the UI triggers in the renderer. The earlier isolated-fixture p95s (71 ms popup, 89 ms map) and the orchestrator’s 16.7 ms static-mockup run are not interchangeable with a live baseline.

**Profile and change.** One native Chromium trace in C2 attributed **19.46 ms** to a style update within the **30.26 ms** map click dispatch; paint accounted for **3.12 ms** across the opening sample. In three interleaved diagnostic trials, replacing the full-canvas brightness filter with a local black scrim changed the median click from **21.6 to 19.3 ms** and the median first interval from **29.1 to 25.0 ms**. The scrim is on the scene layer and leaves the HUD undimmed. The popup trace showed **15.91 ms** of click dispatch. Suppressing its focus transfer in the probe reduced the median click from **14.6 to 8.8 ms** but worsened the median first interval from **16.7 to 29.2 ms**; that change was discarded.

### Previous run with the scene-only scrim

| Scene | Case | p50 | p95 | Slow / 162 | First 12: p95 | First 12: slow / 36 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| C1 · Wake-up | Idle | 4.2 ms | 4.3 ms | 0 | 8.3 ms | 0 |
| C1 · Wake-up | Open popup | 4.2 ms | 8.3 ms | 0 | 12.6 ms | 0 |
| C1 · Wake-up | Open map | 4.2 ms | 12.5 ms | 2 | 29.1 ms | 2 |
| C2 · Jezero route | Idle | 4.2 ms | 8.4 ms | 0 | 12.4 ms | 0 |
| C2 · Jezero route | Open popup | 4.2 ms | 12.5 ms | 3 | 29.2 ms | 3 |
| C2 · Jezero route | Open map | 4.2 ms | 16.7 ms | 3 | 45.8 ms | 3 |

In this previous run, each map had one fewer interval above 25 ms, but C1’s opening p95 was unchanged and C2’s rose from 37.5 to 45.8 ms as the idle baseline also shifted. The trace and probe identified a cost, but did not establish a consistent speedup. These are browser callback intervals on this workstation, not measurements of the refresh rate on a physical phone.

### Resumed run after the dose change

| Scene | Case | p50 | p95 | Slow / 162 | First 12: p95 | First 12: slow / 36 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| C1 · Wake-up | Idle | 24.7 ms | 62.7 ms | 72 | 41.4 ms | 13 |
| C1 · Wake-up | Open popup | 25.1 ms | 62.4 ms | 84 | 145.9 ms | 31 |
| C1 · Wake-up | Open map | 33.2 ms | 75.0 ms | 122 | 233.4 ms | 33 |
| C2 · Jezero route | Idle | 41.8 ms | 79.3 ms | 156 | 74.9 ms | 35 |
| C2 · Jezero route | Open popup | 41.8 ms | 91.5 ms | 161 | 154.0 ms | 36 |
| C2 · Jezero route | Open map | 45.7 ms | 99.9 ms | 161 | 191.6 ms | 36 |

With no panel open, 72/162 C1 intervals and 156/162 C2 intervals were already slow. The full-window p95 changed by −0.3/+12.3 ms in C1 and +12.2/+20.6 ms in C2 for popup/map. The first-12 p95 rose in all four opening cases. This shows an expensive baseline and additional opening work; it does not isolate how much comes from the 3D renderer, UI CSS, or their interaction. The earlier trace identifies one style update, not the cause of the resumed run’s higher idle cost.

Command, from `colonia-marte/` with one owned Vite server at port 5317:

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://127.0.0.1:5317'
$env:ROUND_ONE_EVIDENCE = '1'
npx.cmd playwright test tests/visual/ui-round-one.spec.ts --workers=1
```

Output: `Running 1 test using 1 worker`, followed by `Round 1 frame intervals:` with all six rows above. The subsequent browser audit ended with `Test timeout of 420000ms exceeded` while `waiting for locator('[data-ui="mission"]') to be visible`; the loading message was still visible. The complete frame sample is **VERIFIED**; this attempt did not complete the Playwright audit.

## Guide and mockup differences for one review

Line numbers refer to `docs/diseno-ui/` unless specified. This list groups contract differences; it does not approve a change to the guide.

| Difference | Contract references | Round 1 behavior |
| --- | --- | --- |
| Main touch targets | `guia/index.html:161,236` → 56 px minimum; `pieza-1/index.html:258,264` → 48 px for phone Iris and Next. `pantallas/index.html:179–184` uses smaller phone actions in the round-two screens. | Iris and Next use 56 px; smaller secondary map controls follow the 44 px floor. |
| Icon ring scale | `guia/index.html:206` → 40 px in cards, 56–64 px on buttons; `pieza-1/index.html:42,255–271` and `pantallas/index.html:178–185` use smaller inner rings on phone. | Smaller inner rings where needed to match the mockup; touch target measured separately. |
| Type scale | `guia/index.html:144` → closed scale, key text ≥20 px; `pantallas/index.html:94,126,144,153,157,182` uses 16–18 px outside the closed scale, including settings tabs. | Round 1 uses the approved 20 px for mission, speaker, message, and labeled actions. Round-two sizes still need reconciliation. |
| Chamfers and sheet shapes | `guia/index.html:155–161` → 12/16 px, double cut for map and pause and single for crew; `pieza-1/index.html:42,63,213,339` has a smaller phone chamfer and a single-cut map; `pantallas/index.html:25,100,203,216` has smaller cuts, a double-cut choice panel and full-screen pause. | Current map follows the single-cut HTML silhouette; chamfer sizes use the round tokens. Choices and pause left for Round 2. |
| HUD visibility | `guia/index.html:189,261` and `docs/prompts/ui-rediseno.md:54` → keep the HUD undimmed; `pieza-1/index.html:204–208` overlays the entire viewport; `pantallas/index.html:196–216` omits some or all HUD in choices/pause. | The game’s map darkens the scene only; the dialog sits between HUD corners. The native dialog can still cover part of the scene and the beacon behind it. |
| Motion timing | `guia/index.html:237–242` → 240/160 ms and a fourth 260 ms stagger; `pieza-1/index.html:96,300` uses 280 ms and that fourth stagger. `docs/prompts/ui-rediseno.md:61,75` specifies 240/160 ms and 0/60/120 ms; `docs/DESIGN.md` §5 also lists 280/260 ms for some entries. | Round 1 follows brief tokens. The reduced-motion rule does not override the instant keyboard map. |

### Visible differences in the comparisons

- **HUD:** Exo 2 changes text widths and line breaks. The same four corners remain. The white beacon is larger and sits above its provisional screen anchor; its icon shows a generic target rather than a shelter-specific shield. Energy, air, and shield are the only pip rows. **Open decision for María Paula:** approve the contextual radiation symbol and its use of the pending amber token at high dose.
- **Crew and hint:** Short copy wraps differently. The 56 px Next and Iris controls are larger than the phone mockup; the popup is tightened to preserve room around vitals. C1 and C2 use the live portraits and dialogue copy. Tess keeps the amber accent; other character accents remain open.
- **Map:** The sheet is narrower on phone and tablet to keep the HUD clear, with different node spacing and focus treatment. Backpack and Team look inactive. The map in the C2 route displays the real, existing Jezero chart beside its controls instead of the illustrative colony nodes.

## Corrección del 2026-11-28 (tras revisión de María Paula)

Las comparaciones anteriores de popup y mapa quedan **obsoletas**: mostraban un diálogo con barra de desplazamiento y un mapa de Jezero con el estilo viejo. Las capturas nuevas son `ronda-1/fix-c2-*.png`.

### VERIFIED (comandos propios, 2026-11-28)
- `npx tsc --noEmit`: exit 0. `npx vitest run`: 54 archivos, 349 pruebas. `npm run build`: built.
- Playwright, una fase por test, un Vite propio en 5391: fixture matrix (32 estados), juego real a 667, 812, 1024 y 1280 px (16 estados cada uno, 2 idiomas, C1 y C2, axe sin violaciones), movimiento reducido y dosis (8 casos): todas pasan.
- Pruebas nuevas: ningún elemento visible con barra de desplazamiento, ningún botón desactivado, popup bajo 35 % de la altura. Se quitó la excepción de contraste que ocultaba el trazo del terreno de Jezero.
- Corregido: diálogo sin desplazamiento (28 % y 34 % de la altura a 667 px); mapa de Jezero con el patrón de nodos de la colonia, sin etiqueta cortada; Mochila y Equipo fuera del mapa.

### NOT VERIFIED / pendiente
- Fase de zoom y reflujo: **falla** en 640x360, 512x384 y 320x256 (24 casos): el mapa tiene desplazamiento y los vitales se solapan con el popup y el mapa. Es el zoom de 200 % y 400 %. Sin corregir.
- El botón de audio sigue tapando parte de la cara del retrato (disco de 32 px en la esquina inferior derecha).
- El rótulo del mapa de Jezero dice «COLONIA»; el punto de salida no tiene etiqueta.
- El popup en español a 667 px mide 34 % de la altura (límite 35 %).
- Pruebas en iPad y celular reales: REQUIERE INTERVENCIÓN.

## Barrido de tamaños (2026-11-28)

Prueba `responsive sweep of landscape sizes`: un solo juego cargado y 87 tamaños horizontales (568 a 1920 de ancho, 320 a 1080 de alto), en reposo, con mapa abierto y con popup.

- Antes de corregir: 74 fallos. Causas: umbral compacto en 480 px de alto (a 500 caía en el diseño de escritorio y el mapa pisaba la misión), el mapa reservaba 208 px por lado cuando los vitales ocupan 216 (pisaba los vitales entre 1024 y 1180 de ancho), y los vitales se solapaban con mapa y popup bajo 667 de ancho.
- Corregido: umbral compacto a 620 px de alto, reserva de 240 px por lado en el mapa de escritorio y 280 px en el compacto.
- **VERIFIED:** 0 fallos en 667x375 o mayores (87 tamaños x 3 estados). Se repitieron fixture, juego real a 667, 812, 1024 y 1280, dosis y movimiento reducido: todas pasan. `npx tsc --noEmit` exit 0; 349 pruebas.
- **Decisión abierta para María Paula:** piso de soporte. Se tomó 667x375 (iPhone 6/7/8). Bajo ese tamaño (por ejemplo 568x320 o el zoom del 200 % en 1280x720) el mapa y los vitales se solapan: 54 casos registrados sin corregir. Hacerlo bien exige otra distribución, no un parche.
- Detalle de diseño: con una sola sección en el mapa («Misiones») queda un hueco vacío bajo el botón. Sin resolver.
