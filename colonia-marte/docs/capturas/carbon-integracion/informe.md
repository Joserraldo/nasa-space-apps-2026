# Carbon Integration Report (`b5a7d82..d5cc09d`)

- **Source:** `C:/Users/mpaul/Documents/colonia-marte-visual-carbon` (`ws4-interior-kit`, commits `b5a7d82..d5cc09d`, all Part A rooms approved by María Paula on 2026-11-28)
- **Target:** `C:/tmp/colonia-integra` (`feat/integracion-ninos`), app in `colonia-marte/`
- **Capture viewport & port:** `1280x800`, single headed Chromium page reused on port `5203`, closed with Vite at completion (port `5201` untouched)

---

## VERIFIED

### 1. Integrated Scope & Game Registration

- **Patched from `b5a7d82..ws4-interior-kit` (including full holographic HUD & wall-board rollout):**
  - 8 new room layouts (`nw-03`, `nw-04`, `nw-06`, `nw-07`, `nw-10`, `nw-18`, `nw-19`, `ap`) + updated `nw-16` (Option B with `CF-01` conference table and docked Iris) + upgraded wall boards/guides and collision cleanup in `nw-12` and `nw-13`.
  - New and updated interior/exterior pieces (`NW-03-B/C/D`, `NW-03-A polarWork`, `NW-04-A`, `NW-04-B` including `vacuumBulkhead`, `NW-06-A`, `NW-07-A` including `medCart`, `NW-08-A` polar modes with sealed `drillBase`, `NW-10-A`, `NW-18` stowed/deployed, `CF-01/02/03`, `BR-04` widescreen + room HUDs, `AP-05` 17 horizontal planning whiteboards & portrait technical wall guides, `ST-W03 marsSurface`, `ST-W04` `mars`/`marsSurface`/`marsPolar`/`panorama`, `ST-F01`/`ST-R01`/`ST-R02` seamless & plaza slabs, T4.4/T4.5 architecture & furniture, vehicles `MV-02`, `MV-04..08`, `MI-08`), `src/materials/mars-viewport.ts`, `src/materials/mars-surface-viewport.ts`, `src/materials/screens.ts` (`6x10` `M_screen` atlas at `3840x3840`, `56/60` cells used, `0` extra draw calls; all 12 hero & legacy HUDs unified to obsidian/ice-cyan holographic aerospace style), `src/materials/wall-boards.ts` (17 room-specific planning boards & portrait guides with `1:1` square pixels), and fast buffer-hash piece validation (`tools/geometry-inspection.ts`, `tools/validate-pieces.ts`).
  - Target game files preserved on conflicts: kept target's `src/kit/pieces/mars/family-lander.ts`, `src/catalog/layout.ts`, `palette.json`, and `InteriorRoomHooks` support in `src/scenes/room-viewer.ts`.
  - Hard boundaries respected: zero edits to `src/ui/**`, `src/game/juego.css`, `src/game/jezero-map.ts`, `src/game/main.ts`, or `docs/restricciones-visuales.md`.
- **Registered in `src/game/intro.ts`, `src/game/escenario3d.ts`, `src/game/salas.ts`, `src/main.ts` (`/room/<id>`), `data/story/i18n/{en,es}.json`, and `docs/INVENTARIO.md`** (registered only; NOT wired into chapters 4–5):
  - `colonia-garaje` -> `nw-03` (`juego.area.jezero`)
  - `colonia-hangar` -> `nw-04` (`juego.area.jezero`)
  - `colonia-trajes` -> `nw-06` (`juego.area.jezero`)
  - `colonia-enfermeria` -> `nw-07` (`juego.area.jezero`)
  - `colonia-laboratorio` -> `nw-10` (`juego.area.jezero`)
  - `nave-satelite` -> `nw-18` (`juego.area.nave`, aligned with transit spacecraft physics and `DISENO-JUEGO.md` §6–§7 instead of surface `colonia-satelite`)
  - `colonia-hielo` -> `nw-19` (`juego.area.polo`, added `"North Pole, Mars"` / `"Polo norte, Marte"`)
  - `colonia-camarote` -> `ap` (`juego.area.jezero`)

### 2. New & Updated Room Captures (`1280x800`, port `5203`)

Every room opened cleanly in `/room/<id>` with `0` console/page errors and `<= 40` draw calls:

| Room | Route | Capture | Draw calls | Triangles | FPS | Pieces | Console errors |
|---|---|---|---:|---:|---:|---:|---:|
| `NW-03` Vehicle Garage | `/room/nw-03` | `room-nw-03.jpg` | 29 | 54,450 | 97 | 128 | 0 |
| `NW-04` Landing Hangar | `/room/nw-04` | `room-nw-04.jpg` | 35 | 67,806 | 112 | 209 | 0 |
| `NW-06` EVA Suit Room | `/room/nw-06` | `room-nw-06.jpg` | 35 | 41,730 | 92 | 71 | 0 |
| `NW-07` Infirmary | `/room/nw-07` | `room-nw-07.jpg` | 35 | 30,324 | 105 | 87 | 0 |
| `NW-10` Science Lab | `/room/nw-10` | `room-nw-10.jpg` | 35 | 40,700 | 124 | 119 | 0 |
| `NW-18` Orbital Satellite Bay | `/room/nw-18` | `room-nw-18.jpg` | 35 | 37,938 | 92 | 105 | 0 |
| `NW-19` Polar Ice Station | `/room/nw-19` | `room-nw-19.jpg` | 35 | 32,390 | 107 | 84 | 0 |
| `AP` Crew Quarters | `/room/ap` | `room-ap.jpg` | 29 | 19,376 | 108 | 58 | 0 |
| `NW-16` Ship Common Room (updated) | `/room/nw-16` | `room-nw-16.jpg` | 36 | 41,454 | 104 | 104 | 0 |

### 3. Approved Rooms Touched by Shared Pieces (Before / After)

All 4 approved rooms affected by shared piece changes (`NW-06-A`, `ST-W04 mars`, `BR-04` + upgraded holographic HUDs, `AP-05` planning boards & wall guides) plus intentionally updated `NW-16` were captured before patching and after patching on port `5203`:

| Room | Shared piece changed | Before / After capture | Draw calls (before -> after) | Triangles (before -> after) | Visual difference |
|---|---|---|---|---|---|
| `NW-05` Airlock | `NW-06-A` EVA suit + upgraded `solar-alert`/`terminal` HUDs | `before-after-nw-05.jpg` | 35 -> 35 | 29,780 -> 32,962 | Realistic pressurized white EVA suit with bubble helmet/PLSS plus obsidian/ice-cyan holographic `solar-alert` and `terminal` screens (`110 FPS`, `0` console errors). |
| `NW-15` Ship Bridge | `ST-W04` `mars` viewport + upgraded `energy`/`terminal` HUDs | `before-after-nw-15.jpg` | 36 -> 36 | 42,542 -> 42,218 | Detailed 3D spherical Mars with Valles Marineris and North Polar Ice Cap plus holographic `energy` and `terminal` telemetry screens (`110 FPS`, `0` console errors). |
| `NW-12` Command Center | `BR-04` + `colony-map` + `comms-guide` + `mission-plan` + overlap cleanup | `before-after-nw-12.jpg` | 39 -> 39 | 50,794 -> 51,066 | Sleek widescreen `colony-map`, mounted `comms-guide` technical poster and `mission-plan` master whiteboard, upgraded desk HUDs, and `0` interior sub-mesh collisions (`83 FPS`, `0` console errors). |
| `NW-13` Comms | `BR-04` + holographic `communications` HUD + `comms-guide` + `mission-plan` + overlap cleanup | `before-after-nw-13.jpg` | 35 -> 35 | 39,804 -> 40,076 | Asymmetric 2-zone holographic aerospace HUD (`DSN // X-BAND 8.4 GHz`) plus mounted `comms-guide` wall protocol and `mission-plan` whiteboard, `0` interior sub-mesh collisions (`106 FPS`, `0` console errors). |
| `NW-16` Ship Common Room | Option B update + `comms-guide` + `mission-plan` + overlap cleanup | `before-after-nw-16.jpg` | 36 -> 36 | 43,350 -> 41,454 | Approved Option B (`CF-01` conference table, panoramic starfield windows, widescreen tactical screen, docked Iris) plus mounted `comms-guide` and `mission-plan` whiteboard (`104 FPS`, `0` sub-mesh collisions). |

*(3D sub-mesh collision audit across all 11 edited layouts — `NW-03`, `NW-04`, `NW-06`, `NW-07`, `NW-10`, `NW-12`, `NW-13`, `NW-16`, `NW-18`, `NW-19`, `AP` — verified `0` unintended interior prop overlaps; all 17 bespoke planning whiteboards and portrait technical guides fit inside the shared `6x10` `M_screen` atlas (`56/60` cells) at `0` additional draw calls.)*

### 4. Live Game Chapter Verification (`/play`, `1280x800`, port `5203`)

| Chapter | Verified scene & room | Capture | Canvas | Console errors |
|---|---|---|---|---:|
| Chapter 1 | `c1-zona` in `nave-comun` (`NW-16` updated Option B visible live behind HUD) | `game-c1-nw16.jpg` | `1280x800` active | 0 |
| Chapter 2 | `c2-ruta` in `colonia-exterior` (`colonia-c2` Jezero daytime exterior) | `game-c2.jpg` | `1280x800` active | 0 |
| Chapter 3 | `c3-mapa` in `colonia-mapa` (`NW-12` with updated widescreen `BR-04`) | `game-c3.jpg` | `1280x800` active | 0 |

### 5. Automated Checks (Real Outputs)

- `colonia-marte/`:
  - `npx tsc --noEmit`: exit `0` (0 errors)
  - `npm run build`: exit `0` (`vite build`, 499 modules transformed, built in `1.16s`)
  - `tests/unit/validate-pieces.test.ts` (included in full Vitest run): exit `0` (12/12 passed in `28.21s`, 0 issues across all production variants including all 17 `AP-05` boards/guides)
  - `npx vitest run --maxWorkers=2`: exit `0` (`54 passed (54)`, `349 passed (349)` in `97.60s`)
- Root `C:/tmp/colonia-integra/`:
  - `npm run typecheck`: exit `0` (`tsc -b contracts design engine agents data missions ui infra/worker`)
  - `npm test`: exit `0` (`172 passed (172)`, `1233 passed (1233)` in `20.98s`)

---

## NOT VERIFIED

1. **Chapters 4 and 5 gameplay wiring:** Per the integration brief, the 8 new rooms are registered in `src/game/escenario3d.ts` and `src/game/salas.ts` and verified through `/room/<id>`, not wired into unwritten chapters 4 and 5.
2. **Full Playwright E2E suites and parallel UI agent changes:** `npm run test:browser` / `npm run e2e` were not run, and the pre-existing unstaged UI agent modifications in `C:/tmp/colonia-integra` (`src/ui/**`, `src/game/main.ts`, `src/game/juego.css`, `src/game/jezero-map.ts`, `docs/restricciones-visuales.md`, and `"c2.mapa.esquema"` in `data/story/i18n/{en,es}.json`) were intentionally left untouched and excluded from this commit.
