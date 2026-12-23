import { describe, expect, it } from "vitest";
import { printedParts } from "../../src/ui/atoms/printed-text";
import { pickShownPlace } from "../../src/ui/molecules/map-place-panel";
import { donePoints } from "../../src/ui/molecules/map-route";
import type { GameMapRoutePlace, MapPoint } from "../../src/ui/molecules/map-types";

const PATH: MapPoint[] = [[500, 262], [580, 262], [660, 180], [740, 180], [820, 260], [820, 400], [610, 360]];

function place(id: string, x: number, y: number, segment: number, state: GameMapRoutePlace["state"]): GameMapRoutePlace {
  return { id, icon: id, x, y, segment, state, picture: id, name: id, title: id, text: "", steps: [] };
}

describe("map route", () => {
  it("draws no mustard while the first place is the current one", () => {
    expect(donePoints(PATH, [place("a", 500, 262, 0, "now"), place("b", 660, 180, 2, "next")])).toEqual([]);
  });

  it("follows the path vertices up to the current place", () => {
    const places = [place("a", 500, 262, 0, "done"), place("b", 660, 180, 2, "done"), place("c", 820, 330, 4, "now")];
    expect(donePoints(PATH, places)).toEqual([[500, 262], [580, 262], [660, 180], [740, 180], [820, 260], [820, 330]]);
  });

  it("reaches the end of the path when the mission is complete", () => {
    const places = [place("a", 500, 262, 0, "done"), place("z", 610, 360, 6, "done")];
    expect(donePoints(PATH, places).at(-1)).toEqual([610, 360]);
    expect(donePoints(PATH, places)).toHaveLength(PATH.length);
  });
});

describe("map place card", () => {
  const places = [place("a", 0, 0, 0, "done"), place("b", 0, 0, 1, "now"), place("c", 0, 0, 2, "next")];

  it("shows the tapped place, else the current one", () => {
    expect(pickShownPlace(places, "a")?.id).toBe("a");
    expect(pickShownPlace(places)?.id).toBe("b");
  });

  it("celebrates the last place when every place is done", () => {
    const complete = places.map(p => ({ ...p, state: "done" as const }));
    expect(pickShownPlace(complete)?.id).toBe("c");
    expect(pickShownPlace([])).toBeUndefined();
  });
});

describe("printed text", () => {
  it("splits mustard words without empty parts", () => {
    expect(printedParts("Conoce el *cráter* donde vivirá la *colonia*.")).toEqual([
      { text: "Conoce el ", highlight: false },
      { text: "cráter", highlight: true },
      { text: " donde vivirá la ", highlight: false },
      { text: "colonia", highlight: true },
      { text: ".", highlight: false },
    ]);
    expect(printedParts("*Mars* lettuce")[0]).toEqual({ text: "Mars", highlight: true });
  });
});
