/**
 * Two hands on a wheel, the same for every door. Her shoulder is at .78 m and her arm is only .27 m long: further than `COMODA`
 * her arms go stiff and her wrists reach their end, and over the middle of the wheel her hands bend towards the little finger. Measured with docs/herramientas/jugar/alcance-rueda.mjs.
 */
/** Metres from the middle of her body to the plane of the rim. */
export const COMODA = .20;
/** Radians the rim takes a hand before it lets go and goes back for more; how far under the middle they work; and which part of the turn is the way back. */
const ARCO = .9, BAJO = .25, VUELVE = .74;
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
/**
 * Where a hand is round the rim with the wheel turned `giro` radians, positive against the clock as she sees it: `an` from her right side, counted upwards, and
 * `retira`, from 0 to 1, how far off the rim it is on its way back. The hands take turns: one of them always has hold.
 */
export function enRueda(lado: "D" | "I", giro: number): { an: number; retira: number } {
  const u = ((giro / ARCO + (lado === "D" ? 0 : .5)) % 1 + 1) % 1, vuelve = suave((u - VUELVE) / (1 - VUELVE));
  return { an: (lado === "D" ? -BAJO : Math.PI + BAJO) + (u * (1 - vuelve) - VUELVE / 2) * ARCO, retira: Math.sin(Math.PI * vuelve) };
}
