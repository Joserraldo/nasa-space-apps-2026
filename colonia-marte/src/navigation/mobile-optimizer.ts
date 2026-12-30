export function deviceProfile(coarse: boolean, width: number, height: number, pixelRatio: number) {
  const minDim = Math.min(width, height);
  const phone = coarse && minDim <= 540;
  const tablet = coarse && minDim > 540 && minDim <= 1080;
  if (phone) {
    return { mode: "balanced" as const, maxPixelRatio: Math.min(pixelRatio, 1.5), minPixelRatio: 1 };
  }
  if (tablet) {
    return { mode: "balanced" as const, maxPixelRatio: Math.min(pixelRatio, 1.25), minPixelRatio: 1 };
  }
  return { mode: "desktop" as const, maxPixelRatio: Math.min(pixelRatio, 2), minPixelRatio: 1 };
}

/** Use the actual scene ceiling. At 1x, allow a small reduction below native resolution. */
export function createAutoResolution(maximum: number, apply: (ratio: number) => void) {
  return createResolutionGovernor(maximum, apply, .85, true);
}

/** Keep the original thresholds for manual presets and scene viewers. */
export function createResolutionGovernor(
  maximum: number,
  apply: (ratio: number) => void,
  minRatio?: number,
  adaptive = false,
) {
  const minimum = Math.min(minRatio ?? 1, maximum);
  let ratio = maximum;
  let total = 0;
  let samples = 0;
  let slow = 0;
  let fast = 0;
  return {
    reset() {
      ratio = maximum;
      total = samples = slow = fast = 0;
      apply(ratio);
    },
    update(dt: number): void {
      if (!(dt > 0 && dt <= 0.25)) return;
      total += dt;
      if (++samples < 45) return;
      const ms = (total / samples) * 1000;
      total = samples = 0;
      // Two slow windows to reduce load, four fast ones to recover without flicker.
      slow = ms > (adaptive ? 20.5 : 28) ? slow + 1 : 0;
      fast = ms < 17.5 ? fast + 1 : 0;
      const next = slow >= (adaptive ? 2 : 1)
        ? Math.max(minimum, ratio - 0.12)
        : fast >= (adaptive ? 4 : 1)
          ? Math.min(maximum, ratio + 0.08)
          : ratio;
      if (Math.abs(next - ratio) > 0.001) {
        slow = fast = 0;
        ratio = next;
        apply(ratio);
      }
    },
    get ratio() {
      return ratio;
    },
  };
}
