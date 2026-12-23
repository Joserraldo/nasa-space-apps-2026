import { describe, expect, it } from "vitest";
import { createResolutionGovernor, createAutoResolution, deviceProfile } from "../../src/navigation/mobile-optimizer";

describe("mobile balanced resolution", () => {
  it("escapes a native 1x ceiling under sustained 40 FPS, then recovers gradually", () => {
    const applied: number[] = [];
    const governor = createAutoResolution(1, ratio => applied.push(ratio));
    for (let i=0;i<45;i++) governor.update(.025);
    expect(applied).toEqual([]);
    for (let i=0;i<45;i++) governor.update(.025);
    expect(applied[0]).toBeLessThan(1);
    for (let i=0;i<45;i++) governor.update(.016);
    expect(applied).toHaveLength(1);
    for (let i=0;i<900;i++) governor.update(.016);
    expect(applied.at(-1)).toBe(1);
    expect(Math.max(...applied)).toBe(1);
  });
  it("protects the minimum and ignores isolated stalls and pauses", () => {
    const governor = createAutoResolution(1.25, () => {});
    for (let i=0;i<900;i++) governor.update(i % 45 === 0 ? .1 : .016);
    expect(governor.ratio).toBe(1.25);
    for (let i=0;i<900;i++) governor.update(.04);
    expect(governor.ratio).toBe(.85);
    governor.reset();
    expect(governor.ratio).toBe(1.25);
  });
  it("classifies touch phones and caps pixel ratio", () => {
    expect(deviceProfile(true,390,844,3)).toEqual({mode:"balanced",maxPixelRatio:1.5,minPixelRatio:1});
    expect(deviceProfile(false,1920,1080,1).mode).toBe("desktop");
  });
  it("reduces slow samples, recovers, resets and never exceeds bounds", () => {
    const applied:number[]=[], governor=createResolutionGovernor(1.5,ratio=>applied.push(ratio));
    for (let i=0;i<900;i++) governor.update(0.04);
    expect(governor.ratio).toBe(1);
    for (let i=0;i<900;i++) governor.update(0.012);
    expect(governor.ratio).toBe(1.5);
    for (let i=0;i<45;i++) governor.update(0.04);
    expect(governor.ratio).toBeLessThan(1.5);
    governor.reset(); expect(governor.ratio).toBe(1.5); expect(applied.at(-1)).toBe(1.5);
    expect(applied.every(ratio=>ratio>=1&&ratio<=1.5)).toBe(true);
  });
});
