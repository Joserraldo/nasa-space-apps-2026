import { CylinderGeometry, Group, LatheGeometry, Mesh, Object3D, SphereGeometry, Vector2 } from "three";
import { cachedGeometry } from "../../primitives/cache";
import { finishGeometry } from "../../primitives/normals";
import { pipeRun, polygonRing, polygonShape } from "../../primitives";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import {
  alignBaseCenter, boxAt, boxCenter, extrudedMesh, parseChoice, parseRecord,
} from "../station/helpers";
import {
  AVIATION_STRIPE_RGB, exteriorWhiteGeometry, MISSION_AMBER_RGB, MISSION_DARK_NAVY_RGB,
  MISSION_NAVY_RGB, SOLAR_COBALT_RGB, tintedBoxAt, tintedBoxCenter, tintedExteriorGeometry,
  tintedExtruded, TITANIUM_GRAY_RGB, whiteBoxAt, whiteExtruded,
} from "./mars-helpers";

const dishModes = ["tracking", "stowed"] as const;
interface DishParams { mode: typeof dishModes[number] }

function parseDish(input: unknown): DishParams {
  const rec = parseRecord(input, ["mode"]);
  return { mode: parseChoice(rec.mode, dishModes, "tracking") };
}

/** Solid concave parabolic reflector built as a closed LatheGeometry along +Y (focal axis = +Y). */
function parabolicDishGeometry(radius: number, depth: number, radialSegs: number, key: string) {
  return cachedGeometry(["marsParabolicDish", key, radius, depth, radialSegs], () => {
    const pts: Vector2[] = [
      new Vector2(0.008, 0.025),
      new Vector2(radius * 0.28, depth * 0.09 + 0.025),
      new Vector2(radius * 0.56, depth * 0.32 + 0.025),
      new Vector2(radius * 0.82, depth * 0.68 + 0.022),
      new Vector2(radius, depth),
      new Vector2(radius, depth - 0.038),
      new Vector2(radius * 0.78, depth * 0.54 - 0.035),
      new Vector2(radius * 0.42, depth * 0.14 - 0.035),
      new Vector2(0.008, -0.035),
    ];
    return exteriorWhiteGeometry(finishGeometry(new LatheGeometry(pts, radialSegs)), true);
  });
}

function mastCylinderMesh(
  rTop: number,
  rBot: number,
  height: number,
  rgb: [number, number, number] | null,
  tag: string,
  segs = 10,
): Mesh {
  const base = cachedGeometry(["marsMastCyl", rTop, rBot, height, segs], () =>
    finishGeometry(new CylinderGeometry(rTop, rBot, height, segs, 1, false)),
  );
  const geom = rgb ? tintedExteriorGeometry(base, rgb, tag, "white", true) : exteriorWhiteGeometry(base, true);
  return new Mesh(geom, materials.M_palette);
}

export function registerMarsCommsDish(registry: PieceRegistry): void {
  registry.register<DishParams>("MI-05", {
    parse: parseDish,
    variants: {
      tracking: { mode: "tracking" },
      stowed: { mode: "stowed" },
    },
    metadata: { category: "largeFurniture", pivot: "base-center" },
    build: ({ mode }) => {
      const group = new Group();

      // Grounded octagonal Mars telecom foundation pad + crisp aerospace deck + RF transceiver cabinet
      const plinth = tintedExtruded(polygonShape(0.96, 8), 0.16, 0.022, MISSION_DARK_NAVY_RGB, "mi05Plinth", [0, 0.08, 0]);
      plinth.rotation.x = -Math.PI / 2;
      const deck = whiteExtruded(polygonShape(0.84, 8), 0.10, 0.016, [0, 0.20, 0]);
      deck.rotation.x = -Math.PI / 2;
      const mastCollar = tintedExtruded(polygonShape(0.24, 8), 0.28, 0.018, MISSION_NAVY_RGB, "mi05BaseCollar", [0, 0.38, 0]);
      mastCollar.rotation.x = -Math.PI / 2;
      group.add(plinth, deck, mastCollar);

      // Side-mounted RF transceiver cabinet + bolted auxiliary trickle solar panel (zero floating parts)
      group.add(
        whiteBoxAt([0.38, 0.68, 0.30], [0.40, 0.24, -0.14], 0.02, ["bottom"]),
        tintedBoxCenter([0.30, 0.08, 0.03], MISSION_AMBER_RGB, "mi05RfStripe", [0.40, 0.80, 0.012], 0.006),
        tintedBoxCenter([0.26, 0.28, 0.03], MISSION_DARK_NAVY_RGB, "mi05RfVent", [0.40, 0.50, 0.012], 0.008),
        tintedBoxCenter([0.06, 0.24, 0.06], MISSION_NAVY_RGB, "mi05PvPost", [0.40, 0.98, -0.14], 0.008),
      );
      const auxPv = new Group();
      auxPv.position.set(0.40, 1.10, -0.14);
      auxPv.rotation.x = 0.42;
      auxPv.add(
        boxCenter([0.52, 0.035, 0.34], "white", [0, 0, 0], 0.008),
        tintedBoxCenter([0.46, 0.028, 0.28], SOLAR_COBALT_RGB, "mi05AuxPv", [0, 0.022, 0], 0.006, [], "blue"),
      );
      group.add(auxPv);

      // Tall 7.1m tapered aerospace-white telecom & met-mast spire (rises proudly over base modules)
      const mainMast = mastCylinderMesh(0.068, 0.128, 6.85, null, "mi05Mast", 12);
      mainMast.position.set(0, 3.64, 0);
      group.add(mainMast);

      // 3 tripod structural brace legs anchored to pad feet, locked by 2 dark-navy flanged retaining rings
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const ca = Math.cos(a), sa = Math.sin(a);
        const legGeom = exteriorWhiteGeometry(
          pipeRun([
            [ca * 0.72, 0.24, sa * 0.72],
            [ca * 0.42, 1.82, sa * 0.42],
            [ca * 0.15, 3.38, sa * 0.15],
          ], 0.038, 6),
          true,
        );
        group.add(new Mesh(legGeom, materials.M_palette));
        const foot = tintedBoxAt([0.18, 0.11, 0.18], MISSION_NAVY_RGB, "mi05Foot", [ca * 0.73, 0.15, sa * 0.73], 0.015, ["bottom"]);
        foot.rotation.y = -a;
        group.add(foot);
      }

      for (const [ringY, outerR, innerR] of [[1.82, 0.48, 0.37], [3.38, 0.24, 0.14]] as const) {
        const ring = tintedExtruded(polygonRing(outerR, innerR, 12), 0.08, 0.012, MISSION_DARK_NAVY_RGB, `mi05Ring${ringY}`, [0, ringY, 0]);
        ring.rotation.x = -Math.PI / 2;
        group.add(ring);
      }

      // Upper aviation-visibility red-orange & white warning bands + glowing obstruction beacon
      for (const stripeY of [5.22, 5.74, 6.26, 6.76]) {
        const t = (stripeY - 0.22) / 6.85;
        const rHere = 0.128 + (0.068 - 0.128) * t + 0.006;
        const band = mastCylinderMesh(rHere - 0.002, rHere, 0.25, AVIATION_STRIPE_RGB, `mi05Stripe${stripeY}`, 12);
        band.position.set(0, stripeY, 0);
        group.add(band);
      }
      const beaconBase = tintedExtruded(polygonShape(0.10, 8), 0.10, 0.01, MISSION_DARK_NAVY_RGB, "mi05BeaconBase", [0, 7.08, 0]);
      beaconBase.rotation.x = -Math.PI / 2;
      const beaconSphere = new Mesh(
        cachedGeometry(["mi05Beacon"], () =>
          coloredGeometry(finishGeometry(new SphereGeometry(0.115, 10, 8)), "warning", { weld: true }),
        ),
        materials.M_palette,
      );
      beaconSphere.position.set(0, 7.24, 0);
      group.add(beaconBase, beaconSphere);

      // Primary steerable X-Band High-Gain Parabolic Dish (mounted high at y = 4.32)
      const hgaArm = new Group();
      hgaArm.position.set(0, 4.32, 0);
      const collarClamp = tintedExtruded(polygonRing(0.175, 0.09, 10), 0.20, 0.015, TITANIUM_GRAY_RGB, "mi05HgaCollar", [0, 0, 0]);
      collarClamp.rotation.x = -Math.PI / 2;
      hgaArm.add(
        collarClamp,
        tintedBoxCenter([0.16, 0.18, 0.38], MISSION_NAVY_RGB, "mi05HgaBoom", [0, 0, 0.22], 0.016),
      );

      const hgaHead = new Group();
      hgaHead.position.set(0, 0, 0.46);
      // Tracking tilts dish skyward toward orbiter relay; stowed faces nearly straight up
      hgaHead.rotation.x = mode === "tracking" ? 1.04 : 0.22;

      const mainDish = new Mesh(parabolicDishGeometry(1.06, 0.34, 20, "primary"), materials.M_palette);
      const backDrum = tintedExtruded(polygonShape(0.36, 10), 0.20, 0.02, MISSION_DARK_NAVY_RGB, "mi05BackDrum", [0, -0.11, 0]);
      backDrum.rotation.x = -Math.PI / 2;
      hgaHead.add(mainDish, backDrum);

      // Tripod feedhorn support struts + central metallic X-band receiver horn
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const strut = new Mesh(
          tintedExteriorGeometry(
            pipeRun([
              [Math.cos(a) * 0.84, 0.24, Math.sin(a) * 0.84],
              [Math.cos(a) * 0.05, 0.86, Math.sin(a) * 0.05],
            ], 0.018, 5),
            MISSION_DARK_NAVY_RGB,
            `mi05FeedStrut${i}`,
            "white",
            true,
          ),
          materials.M_palette,
        );
        hgaHead.add(strut);
      }
      const feedStem = mastCylinderMesh(0.04, 0.058, 0.28, MISSION_NAVY_RGB, "mi05FeedStem", 8);
      feedStem.position.set(0, 0.15, 0);
      const feedReceiver = mastCylinderMesh(0.075, 0.048, 0.15, MISSION_DARK_NAVY_RGB, "mi05FeedHorn", 10);
      feedReceiver.position.set(0, 0.86, 0);
      const feedCap = extrudedMesh(polygonShape(0.058, 8), 0.045, 0.008, "gray", [0, 0.95, 0]);
      feedCap.rotation.x = -Math.PI / 2;
      hgaHead.add(feedStem, feedReceiver, feedCap);

      hgaArm.add(hgaHead);
      group.add(hgaArm);

      // Secondary lower UHF rover-link parabolic dish on opposite flank (y = 2.75)
      const uhfMount = new Group();
      uhfMount.position.set(0, 2.75, 0);
      uhfMount.rotation.y = Math.PI * 0.78;
      uhfMount.add(tintedBoxCenter([0.11, 0.13, 0.28], MISSION_NAVY_RGB, "mi05UhfBoom", [0, 0, 0.20], 0.012));

      const uhfHead = new Group();
      uhfHead.position.set(0, 0, 0.36);
      uhfHead.rotation.x = mode === "tracking" ? 1.32 : 0.45;
      uhfHead.add(
        new Mesh(parabolicDishGeometry(0.50, 0.17, 16, "uhf"), materials.M_palette),
        tintedBoxCenter([0.22, 0.13, 0.22], MISSION_DARK_NAVY_RGB, "mi05UhfBack", [0, -0.07, 0], 0.015),
      );
      const uhfFeed = mastCylinderMesh(0.028, 0.028, 0.40, MISSION_DARK_NAVY_RGB, "mi05UhfFeed", 8);
      uhfFeed.position.set(0, 0.20, 0);
      uhfHead.add(uhfFeed);
      uhfMount.add(uhfHead);
      group.add(uhfMount);

      // Horizontal meteorological anemometer boom (y = 4.92) + zero-triangle dynamic attachment anchors
      group.add(
        tintedBoxCenter([0.88, 0.05, 0.05], MISSION_NAVY_RGB, "mi05MetArm", [-0.40, 4.92, 0], 0.008),
        boxCenter([0.08, 0.20, 0.08], "gray", [-0.82, 5.03, 0], 0.01),
      );
      const beaconAnchor = new Object3D();
      beaconAnchor.name = "anchor:beacon";
      beaconAnchor.position.set(0, 7.24, 0);
      const anemometerAnchor = new Object3D();
      anemometerAnchor.name = "anchor:anemometer";
      anemometerAnchor.position.set(-0.82, 5.14, 0);
      group.add(beaconAnchor, anemometerAnchor);

      return alignBaseCenter(group);
    },
  });
}
