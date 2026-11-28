# Project status for José (28 Nov 2026)

What can be shared, what is still in progress, and what is missing. **Do not publish anything from the "in progress" or "not approved" sections.**

## 1. Antigravity (Carbon): what it did since the last review

Branch `ws4-interior-kit`, folder `colonia-marte-visual-carbon`, last commit `3a7d5ce`.

**Checks I ran myself:** `tsc` OK, **183 tests** pass, the piece validator **12/12**, build OK.

| Delivered | Status |
|---|---|
| Rooms NW-03, NW-06, NW-10, NW-19, NW-04, NW-18, NW-07 and AP (own room) | Built, with captures beside their references. **María Paula has NOT approved the second pass** |
| Part A improvements (rebuilt NW-04 hangar with MV-12, AP, NW-06, NW-19, NW-18, NW-03 floor) | **Done, pending her review** |
| NASA-style telemetry screen in NW-13 and overlaps fixed in 10 rooms | Done, pending review |
| Spherical Mars viewport (replaces the lumpy brown rock) | Done, pending review |
| 41 more kit pieces (MV-02, MV-04 to MV-08, MI-08 and furniture) | Done, pending review of the catalog sheets |

What I saw in the captures: **NW-04** now reads as a hangar (lander in the middle, gantry, glass booth). **AP** is cozy and close to its reference. **NW-19** has a drill, ice tanks and a legible two-zone map. NW-04 and AP are still brighter and emptier on the floor than their references.

**Carbon also integrated its rooms into the game on its own** (`1f05df5` in `feat/integracion-ninos`), without our review. They are in the code but **not approved**.

## 2. What can go to José's repo now

| Item | Branch / commit | Ready? |
|---|---|---|
| Exterior: lander MV-12, readable dust storm, grounded district | already pushed (`bf34cc9`) | Yes, already there |
| Exterior zones: energy, communications, polar outpost, shelter (option B) | Carbon `ws4-interior-kit` | Yes, **approved by María Paula** |
| Rooms NW-12, NW-09, NW-08 | `ws4-interior-kit` | Yes, **approved** |
| Voices C3 with ElevenLabs (84 lines) | `3de9380` | Yes, with her OK, but **nobody has listened to them** |
| Kids audio (story-only voice, quiet settings) and faster intro without waiting | `feat/ui-audio-ninos` | Yes, tested, **no human has listened** |
| Language screen (first launch, `?lang`) | `feat/ui-audio-ninos` | **No**: the menu look is not approved (see section 3) |

## 3. Do NOT include (in progress or not approved)

| What | Why |
|---|---|
| **2D intro and Codex's cover** | Not final. The start screen was rejected 3 times. A Codex mockup (mobile first) is still to be made |
| **Game UI (HUD, dialogue, choices, map)** | Round 1 approved on PC and iPad only. **Round 2 is committed (`8be089f`) but not approved**: Jezero map, the NASA link as a card, faster intro and the phone layout still have deviations |
| **Rooms from the second pass (NW-04, AP, NW-06, NW-19, NW-18, NW-03, NW-07, NW-10)** | Pending María Paula's visual review |
| **Chapter C3 (code)** | It works, but it is **mixed up with the UI** in the same branch, and the story has C4, C5 and the Final unwritten |
| Device tests | Interrupted: they ran on the old branch. A new round is needed, plus a **real iPad** |

## 4. In progress right now

- UI polish, round 2 (OpenCode, `feat/integracion-ninos`), waiting for María Paula's decision.
- The new orchestrator session is reviewing it and has a pending note for Carbon (`docs/prompts/carbon-integracion.md`).

## 5. Inventory: what is still missing

`docs/INVENTARIO.md` lists **201 items**; **161 are registered** in the kit (verified by dumping the real registry). The rest:

| ID | What | Priority | Notes |
|---|---|---|---|
| **NW-11** | Storage room | P3 | The only room without a layout; the story doesn't use it |
| **CH-01 to CH-05** | Character customization (wardrobe, hair, skin tone, accessories, poses) | none | Nothing exists; it would back a «create your character» screen |
| **CH-06** | Astronaut in an EVA suit (for exterior shots) | P1 | Missing |
| **CH-07, CH-08** | Technician and medical staff | P2 | Missing |
| **CH-10** | The player, a girl or a boy (style A, customizable) | P1 | Missing. The game uses a 2D portrait, not a 3D model |
| AMB-01 to AMB-08 | Lighting presets | — | They exist as environments, not as pieces |

**Not an inventory item but also missing:**
- **Story:** C4, C5 and the Final (the outline is approved in `docs/HISTORIA-C3-C5.md`; nothing is coded).
- **Rooms placed in the game:** only the intro rooms, C1, C2 and part of C3 use them. NW-03, NW-04, NW-06, NW-07, NW-10, NW-13, NW-18, NW-19 and AP **exist but nothing calls them yet**.
- **Exterior zones** (energy, communications, polar, shelter) are placed in their own scenes, **not inside the chapter layouts** C4 and C5.
- **Walking** (exploring the colony) isn't connected to `/play`: the game moves by tapping.
- **Voices:** C4 to the Final don't exist yet; Teo's voice (Agustín) was chosen by me and **hasn't been approved**.

## 6. For José's research to propose

1. **Where the rest of the story's rooms and scenes go:** which chapter uses NW-03, NW-06, NW-07, NW-10, NW-18, NW-19, AP and NW-13 (the approved story uses NW-03, NW-06, NW-10, NW-19 and NW-04, and not NW-18, NW-07 or AP).
2. **The 3D character and customization** (CH-01 to CH-10): does the game need it, or is the 2D portrait enough?
3. **Walking** through the colony: how it connects with the game's engine.
4. **Mars in the ship's window and the exterior zones in C4 and C5.**
5. **Real-device tests** (iPad, phones) and the load budget.
6. **Voices and audio licensing** (ElevenLabs on a paid plan: check whether the challenge allows it).
7. **A hook pass for the story** (one surprise per chapter, naming the plant and the rover, a funnier Iris).

## 7. Rules to keep

- Nothing is pushed without María Paula's OK. Nothing to `main`.
- Her approvals and rejections are in `docs/restricciones-visuales.md`; nobody else edits that file.
- Visual work: reference images, one piece first, then her approval.
