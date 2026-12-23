import { BoxGeometry, CylinderGeometry, Group, Mesh } from "three";
import type { PieceRegistry } from "../../registry";
import { materials } from "../../../materials/shared";
import { coloredGeometry } from "../../../materials/uv";
import { parseRecord } from "../station/helpers";
import { fusedParts } from "./transit-details";

export function registerStreetLamp(registry: PieceRegistry): void {
  registry.register("MI-02", {
    parse: input => parseRecord(input, []),
    variants: { standard: {} },
    metadata: { category: "furniture", pivot: "base-center" },
    build: () => {
      const group = new Group();
      // Flat fittings are flush, with one luminous lens visible from either side.
      const box = (w: number, h: number, d: number, y: number, color: string) => {
        const mesh = new Mesh(coloredGeometry(new BoxGeometry(w,h,d), color), materials.M_palette);
        mesh.position.y = y;
        group.add(mesh);
      };
      const shaft = new Mesh(coloredGeometry(
        new CylinderGeometry(0.046, 0.076, 2.56, 6), "darkGray"), materials.M_palette);
      shaft.position.y = 1.43;
      group.add(shaft);
      box(0.31,0.16,0.31,0.08,"darkGray");
      box(0.16,0.32,0.16,0.32,"warning");
      box(0.26,0.10,0.22,2.69,"darkGray");
      box(0.16,0.35,0.13,2.91,"cyan");
      box(0.33,0.08,0.28,3.12,"darkGray");
      return fusedParts("Recessed twin lenses on a street mast", group, true);
    },
  });
}
