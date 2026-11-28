# Carbon Integration Report (`b5a7d82..d5cc09d`)

- **Source:** `C:/Users/mpaul/Documents/colonia-marte-visual-carbon` (`ws4-interior-kit`, commits `b5a7d82..d5cc09d`, all Part A rooms approved by María Paula on 2026-11-28)
- **Target:** `C:/tmp/colonia-integra` (`feat/integracion-ninos`), app in `colonia-marte/`
- **Capture viewport & port:** `1280x800`, single headed Chromium page reused on port `5203`, closed with Vite at completion (port `5201` untouched)

---

## VERIFIED

### 1. Integrated Scope & Game Registration

- **Patched from `b5a7d82..d5cc09d`:**
  - 8 new room layouts (`nw-03`, `nw-04`, `nw-06`, `nw-07`, `nw-10`, `nw-18`, `nw-19`, `ap`) + updated `nw-16` (Option B with `CF-01` conference table and docked Iris).
  - New and updated interior/exterior pieces (`NW-03-B/C/D`, `NW-03-A polarWork`, `NW-04-A`, `NW-04-B` including `vacuumBulkhead`, `NW-06-A`, `NW-07-A` including `medCart`, `NW-08-A` polar modes with sealed `drillBase`, `NW-10-A`, `NW-18` stowed/deployed, `CF-01/02/03`, `BR-04` widescreen + room HUDs, `ST-W03 marsSurface`, `ST-W04` `mars`/`marsSurface`/`marsPolar`/`panorama`, `ST-F01`/`ST-R01`/`ST-R02` seamless & plaza slabs, T4.4/T4.5 architecture & furniture, vehicles `MV-02`, `MV-04..08`, `MI-08`), `src/materials/mars-viewport.ts`, `src/materials/mars-surface-viewport.ts`, `src/materials/screens.ts`, and fast buffer-hash piece validation (`tools/geometry-inspection.ts`, `tools/validate-pieces.ts`).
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
| `NW-03` Vehicle Garage | `/room/nw-03` | `room-nw-03.jpg` | 29 | 54,006 | 114 | 126 | 0 |
| `NW-04` Landing Hangar | `/room/nw-04` | `room-nw-04.jpg` | 35 | 67,362 | 109 | 207 | 0 |
| `NW-06` EVA Suit Room | `/room/nw-06` | `room-nw-06.jpg` | 35 | 41,286 | 113 | 69 | 0 |
| `NW-07` Infirmary | `/room/nw-07` | `room-nw-07.jpg` | 35 | 29,880 | 102 | 85 | 0 |
| `NW-10` Science Lab | `/room/nw-10` | `room-nw-10.jpg` | 35 | 40,256 | 100 | 117 | 0 |
| `NW-18` Orbital Satellite Bay | `/room/nw-18` | `room-nw-18.jpg` | 35 | 37,494 | 100 | 103 | 0 |
| `NW-19` Polar Ice Station | `/room/nw-19` | `room-nw-19.jpg` | 35 | 32,154 | 90 | 82 | 0 |
| `AP` Crew Quarters | `/room/ap` | `room-ap.jpg` | 29 | 19,110 | 103 | 57 | 0 |
| `NW-16` Ship Common Room (updated) | `/room/nw-16` | `room-nw-16.jpg` | 36 | 41,010 | 91 | 102 | 0 |

### 3. Approved Rooms Touched by Shared Pieces (Before / After)

All 4 approved rooms affected by shared piece changes (`NW-06-A`, `ST-W04 mars`, `BR-04` + `colony-map`/`communications`) plus intentionally updated `NW-16` were captured before patching and after patching on port `5203`:

| Room | Shared piece changed | Before / After capture | Draw calls (before -> after) | Triangles (before -> after) | Visual difference |
|---|---|---|---|---|---|
| `NW-05` Airlock | `NW-06-A` EVA suit | `before-after-nw-05.jpg` | 35 -> 35 | 29,780 -> 32,962 | Boxy robot suit replaced by realistic pressurized white EVA suit with bubble helmet, visor, and PLSS backpack (clear improvement, zero clipping). |
| `NW-15` Ship Bridge | `ST-W04` `mars` viewport | `before-after-nw-15.jpg` | 36 -> 36 | 42,542 -> 42,218 | Flat brown hemisphere replaced by detailed 3D spherical Mars with Valles Marineris, craters, and North Polar Ice Cap (explicitly approved by María Paula). |
| `NW-12` Command Center | `BR-04` frame + `colony-map` HUD | `before-after-nw-12.jpg` | 39 -> 39 | 50,794 -> 50,842 | Chunky cyan-hooped schematic screen replaced by sleek widescreen dark-bezel mural display with holographic colony topography, radar, and telemetry; fits cleanly between wall columns. |
| `NW-13` Comms | `BR-04` frame + `communications` HUD | `before-after-nw-13.jpg` | 35 -> 35 | 39,804 -> 39,852 | Sleeker widescreen dark-bezel frame plus upgraded 3-column NASA DSN (`X-BAND 8.4 GHz`) telemetry HUD: dish azimuth/elevation radar reticle, RF carrier spectrum, shaded Earth–Mars orbital relay arc with `228M KM` link & `WAIT 12:40` progress bar, `SNR 94%` gauge, and carrier waveform (`87 FPS`, `0` console errors in isolated re-capture). |
| `NW-16` Ship Common Room | Intentional Option B update | `before-after-nw-16.jpg` | 36 -> 36 | 43,350 -> 41,010 | Replaced round table layout with approved Option B (`CF-01` conference table, panoramic starfield windows, widescreen tactical screen, docked Iris). |

*(No existing variants of `ST-F01`, `ST-R01`, `ST-R02`, `ST-W03`, `NW-08-A` oxygen/recycler, `NW-03-A` iris/rover, `CR-03`, `CF-02`, or `CF-03` were altered; approved rooms `NW-01`, `NW-02`, `NW-08`, `NW-09`, `NW-14`, `NW-17`, and `canteen` remain unchanged.)*

### 4. Live Game Chapter Verification (`/play`, `1280x800`, port `5203`)

| Chapter | Verified scene & room | Capture | Canvas | Console errors |
|---|---|---|---|---:|
| Chapter 1 | `c1-zona` in `nave-comun` (`NW-16` updated Option B visible live behind HUD) | `game-c1-nw16.jpg` | `1280x800` active | 0 |
| Chapter 2 | `c2-ruta` in `colonia-exterior` (`colonia-c2` Jezero daytime exterior) | `game-c2.jpg` | `1280x800` active | 0 |
| Chapter 3 | `c3-mapa` in `colonia-mapa` (`NW-12` with updated widescreen `BR-04`) | `game-c3.jpg` | `1280x800` active | 0 |

### 5. Automated Checks (Real Outputs)

- `colonia-marte/`:
  - `npx tsc --noEmit`: exit `0` (0 errors)
  - `npm run build`: exit `0` (`vite build`, 498 modules transformed, built in `1.12s`)
  - `npm run validate:pieces`: exit `0` (`tests/unit/validate-pieces.test.ts`, 12/12 passed in `21.51s`, 0 issues across all production variants)
  - `npx vitest run --maxWorkers=2`: exit `0` (`54 passed (54)`, `349 passed (349)` in `90.69s`)
- Root `C:/tmp/colonia-integra/`:
  - `npm run typecheck`: exit `0` (`tsc -b contracts design engine agents data missions ui infra/worker`)
  - `npm test`: exit `0` (`172 passed (172)`, `1233 passed (1233)` in `20.98s`)

---

## NOT VERIFIED

1. **Isolated desktop FPS for `NW-12` after-capture:** At the end of the uninterrupted 13-room Playwright batch, Chromium throttled the unattended window to 30 Hz v-sync (`fps: 30` recorded on `nw-12` and `nw-13`). Re-capturing `NW-13` in an isolated focused window confirmed `87 FPS` (`35` draw calls, `0` errors); `NW-12` (`+48` tris, identical `39` draw calls vs. `113 FPS` before) was not re-measured in isolation.
2. **Chapters 4 and 5 gameplay wiring:** Per the integration brief, the 8 new rooms are registered in `src/game/escenario3d.ts` and `src/game/salas.ts` and verified through `/room/<id>`, not wired into unwritten chapters 4 and 5.
3. **Full Playwright E2E suites and parallel UI agent changes:** `npm run test:browser` / `npm run e2e` were not run, and the pre-existing unstaged UI agent modifications in `C:/tmp/colonia-integra` (`src/ui/**`, `src/game/main.ts`, `src/game/juego.css`, `src/game/jezero-map.ts`, `docs/restricciones-visuales.md`, and `"c2.mapa.esquema"` in `data/story/i18n/{en,es}.json`) were intentionally left untouched and excluded from this commit.
