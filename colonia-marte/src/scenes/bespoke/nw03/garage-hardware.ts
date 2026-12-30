import {
  BoxGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { createChamferedHolePath, createChamferedRectShape, createRoundedRectShape, makeMesh } from "../geometry";
import type { CoreAerospaceMaterials } from "../materials";

/**
 * HERO 1 — Monumental Chamfered Pearl-White Pressurized Rover Roll-Up Garage Door.
 * Strictly stepped Z layers (outer portal frame -> recessed shutter ribs -> status beacon bar).
 */
export function buildRoverGarageDoor(
  mats: CoreAerospaceMaterials,
  w = 3.70,
  h = 2.48,
  ready = true,
): Group {
  const g = new Group();
  g.name = `nw03_garage_door_${ready ? "ready" : "sealed"}`;

  // Heavy chamfered pearl-white portal frame surrounding the recessed armored door bay
  const outer = createChamferedRectShape(w + 0.34, h + 0.24, 0.26);
  outer.holes.push(createChamferedHolePath(0, -0.04, w - 0.08, h - 0.06, 0.16));
  const frameGeo = new ExtrudeGeometry(outer, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  const frame = makeMesh(frameGeo, mats.whiteShell);
  frame.position.set(0, h / 2 + 0.04, 0.02);
  g.add(frame);

  // Dark recessed door cavity backing plate (at z = 0.03)
  const back = makeMesh(new BoxGeometry(w - 0.06, h - 0.04, 0.03), mats.darkAnodized, false, true);
  back.position.set(0, h / 2, 0.035);
  g.add(back);

  // Interlocking horizontal armored shutter slats (at z = 0.08 -> strictly proud of backing!)
  const slatCount = 7;
  const slatH = (h - 0.18) / slatCount;
  for (let i = 0; i < slatCount; i++) {
    const sy = 0.12 + slatH * (i + 0.5);
    const slat = makeMesh(
      new BoxGeometry(w - 0.18, slatH - 0.028, 0.048),
      i === 0 ? mats.hazardChevron : mats.titaniumFrame,
      false,
      true,
    );
    slat.position.set(0, sy, 0.082);
    g.add(slat);

    // Subtle stiffener rib proud of slat
    if (i > 0) {
      const rib = makeMesh(new BoxGeometry(w - 0.44, 0.026, 0.016), mats.whiteShell, false, true);
      rib.position.set(0, sy, 0.114);
      g.add(rib);
    }
  }

  // Twin vertical brushed-titanium hydraulic guide rails along jambs
  for (const sx of [-(w / 2 - 0.06), w / 2 - 0.06]) {
    const track = makeMesh(new BoxGeometry(0.10, h - 0.06, 0.14), mats.darkAnodized);
    track.position.set(sx, h / 2, 0.10);
    g.add(track);
  }

  // Overhead status header housing & glowing status bar (emerald ready / amber sealed)
  const header = makeMesh(new BoxGeometry(w * 0.68, 0.12, 0.09), mats.darkAnodized);
  header.position.set(0, h + 0.12, 0.18);
  g.add(header);

  const beacon = makeMesh(
    new BoxGeometry(w * 0.56, 0.024, 0.014),
    ready ? mats.greenBeaconEmissive : mats.amberLedEmissive,
    false,
    false,
  );
  beacon.position.set(0, h + 0.12, 0.232);
  g.add(beacon);

  // Heavy threshold floor ramp lip
  const sill = makeMesh(new BoxGeometry(w + 0.12, 0.022, 0.26), mats.darkAnodized, false, true);
  sill.position.set(0, 0.011, 0.18);
  g.add(sill);

  return g;
}

/**
 * HERO 2 — Sculpted Aerospace 4-Post Hydraulic Rover Service Lift (`deckY = 0.68 m`).
 * Supports `MV-03` Recon Buggy cleanly on twin reinforced wheel-track decks with under-deck inspection lights.
 */
export function buildHydraulicRoverLift(mats: CoreAerospaceMaterials, deckY = 0.68): Group {
  const g = new Group();
  g.name = "nw03_hydraulic_rover_lift";

  const spanX = 2.74;
  const spanZ = 4.10;
  const halfX = spanX / 2;
  const halfZ = spanZ / 2;

  // Low floor anchor frame with safety hazard border trim
  const floorBorder = makeMesh(new BoxGeometry(spanX + 0.36, 0.022, spanZ + 0.36), mats.darkAnodized, false, true);
  floorBorder.position.set(0, 0.011, 0);
  g.add(floorBorder);

  // 4 Heavy Hydraulic Lift Columns with Pearl-White Shrouds & Brushed-Titanium Piston Rods
  for (const sx of [-halfX, halfX]) {
    for (const sz of [-halfZ + 0.28, halfZ - 0.28]) {
      const foot = makeMesh(new BoxGeometry(0.32, 0.06, 0.32), mats.darkAnodized);
      foot.position.set(sx, 0.03, sz);
      g.add(foot);

      const column = makeMesh(
        new ExtrudeGeometry(createRoundedRectShape(0.20, 0.22, 0.04), {
          depth: 1.62,
          bevelEnabled: true,
          bevelThickness: 0.010,
          bevelSize: 0.008,
          bevelSegments: 2,
        }).rotateX(Math.PI / 2),
        mats.whiteShell,
      );
      column.position.set(sx, 1.66, sz);
      g.add(column);

      const cap = makeMesh(new BoxGeometry(0.24, 0.07, 0.26), mats.darkAnodized);
      cap.position.set(sx, 1.695, sz);
      g.add(cap);

      const piston = makeMesh(new CylinderGeometry(0.036, 0.036, deckY + 0.24, 14), mats.titaniumFrame);
      piston.position.set(sx * 0.88, (deckY + 0.24) / 2, sz);
      g.add(piston);
    }
  }

  // Twin Raised Heavy Steel Wheel-Track Runways (top surface sits strictly at y = deckY = 0.68 m!)
  for (const tx of [-0.94, 0.94]) {
    const track = makeMesh(new BoxGeometry(0.68, 0.09, spanZ - 0.10), mats.darkAnodized);
    track.position.set(tx, deckY - 0.045, 0);
    g.add(track);

    const grip = makeMesh(new BoxGeometry(0.56, 0.012, spanZ - 0.28), mats.perforatedDeck, false, true);
    grip.position.set(tx, deckY - 0.004, 0);
    g.add(grip);

    // Side safety lips & front wheel-stop chocks
    const lip = makeMesh(new BoxGeometry(0.04, 0.13, spanZ - 0.16), mats.goldAnodized);
    lip.position.set(tx + (tx < 0 ? -0.34 : 0.34), deckY - 0.015, 0);
    g.add(lip);

    // Rear angled access ramps sloping down toward +Z
    const ramp = makeMesh(new BoxGeometry(0.64, 0.04, 0.92), mats.titaniumFrame);
    ramp.position.set(tx, deckY * 0.44, halfZ + 0.34);
    ramp.rotation.x = 0.64;
    g.add(ramp);
  }

  // Twin transverse box cross-beams tying the runways & carrying under-chassis work LED strips
  for (const cz of [-1.25, 1.25]) {
    const beam = makeMesh(new BoxGeometry(spanX + 0.04, 0.10, 0.20), mats.whiteShell);
    beam.position.set(0, deckY - 0.08, cz);
    g.add(beam);

    const workLed = makeMesh(new BoxGeometry(1.18, 0.016, 0.036), mats.coolStripEmissive, false, false);
    workLed.position.set(0, deckY - 0.018, cz);
    g.add(workLed);
  }

  return g;
}

/**
 * HERO 3 — Sculpted Pearl-White High-Voltage Rover Fast-Charging Pylon with Umbilical Hose.
 */
export function buildRoverChargingPylon(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw03_charging_pylon";

  const plinth = makeMesh(new BoxGeometry(0.48, 0.05, 0.44), mats.darkAnodized);
  plinth.position.set(0, 0.025, 0);
  g.add(plinth);

  const body = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(0.38, 1.44, 0.07), {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.014,
      bevelSegments: 2,
    }).translate(0, 0, -0.14),
    mats.whiteShell,
  );
  body.position.set(0, 0.77, 0);
  g.add(body);

  // Front charge readout strip & glowing emerald/cyan charge ring strictly proud of body (0.14 + 0.016 = 0.156)
  const panel = makeMesh(new BoxGeometry(0.24, 0.44, 0.016), mats.darkAnodized, false, true);
  panel.position.set(0, 1.08, 0.164);
  g.add(panel);

  const ring = makeMesh(new TorusGeometry(0.062, 0.012, 8, 22), mats.cyanAccentEmissive, false, false);
  ring.position.set(0, 1.14, 0.178);
  g.add(ring);

  const bar = makeMesh(new BoxGeometry(0.16, 0.018, 0.010), mats.greenBeaconEmissive, false, false);
  bar.position.set(0, 0.96, 0.178);
  g.add(bar);

  // Coiled charging umbilical cable draped cleanly on the side hook
  const hoseCurve = new CatmullRomCurve3([
    new Vector3(0.19, 1.16, 0.0),
    new Vector3(0.32, 0.92, 0.08),
    new Vector3(0.28, 0.56, 0.04),
    new Vector3(0.22, 0.78, -0.06),
  ]);
  g.add(makeMesh(new TubeGeometry(hoseCurve, 18, 0.020, 8, false), mats.darkAnodized));

  return g;
}

/**
 * HERO 4 — Sculpted East-Wall Garage Tool Cabinet & Precision Mechanical Pegboard Station.
 */
export function buildGarageToolStation(mats: CoreAerospaceMaterials): Group {
  const g = new Group();
  g.name = "nw03_tool_station";

  const w = 1.92;
  const cabinet = makeMesh(
    new ExtrudeGeometry(createRoundedRectShape(w, 0.86, 0.06), {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    }).translate(0, 0, -0.28),
    mats.whiteShell,
  );
  cabinet.position.set(0, 0.44, 0);
  g.add(cabinet);

  // Dark work surface top
  const top = makeMesh(new BoxGeometry(w + 0.04, 0.044, 0.62), mats.darkAnodized);
  top.position.set(0, 0.895, 0.01);
  g.add(top);

  // Recessed tool drawers (strictly proud of cabinet front 0.28 + 0.014 = 0.294)
  for (const dx of [-0.46, 0.46]) {
    for (const dy of [0.22, 0.44, 0.66]) {
      const drawer = makeMesh(new BoxGeometry(0.76, 0.16, 0.016), mats.darkAnodized, false, true);
      drawer.position.set(dx, dy, 0.302);
      g.add(drawer);
      const pull = makeMesh(new BoxGeometry(0.24, 0.020, 0.016), mats.titaniumFrame);
      pull.position.set(dx, dy + 0.02, 0.316);
      g.add(pull);
    }
  }

  // Upper illuminated pegboard tool wall with brushed-titanium wrenches & torque drivers
  const board = makeMesh(new BoxGeometry(w - 0.12, 0.72, 0.032), mats.darkAnodized, false, true);
  board.position.set(0, 1.48, -0.24);
  g.add(board);

  for (let i = 0; i < 6; i++) {
    const tx = -0.68 + i * 0.27;
    const tool = makeMesh(
      new BoxGeometry(0.036, 0.28 + (i % 3) * 0.06, 0.016),
      i % 2 === 0 ? mats.titaniumFrame : mats.goldAnodized,
    );
    tool.position.set(tx, 1.46, -0.212);
    g.add(tool);
  }

  const led = makeMesh(new BoxGeometry(w - 0.32, 0.016, 0.028), mats.coolStripEmissive, false, false);
  led.position.set(0, 1.86, -0.18);
  g.add(led);

  return g;
}
