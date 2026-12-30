/**
 * The way to the door of the house, in its own metres (door towards +z): always a point she can walk straight to. The steps go up from z 6.4 and have rails,
 * so from the side or from behind she is taken round the house first, and then to their foot. Null: she is at the steps, or up on them, and the door is ahead.
 */
export function hastaEscalones(x: number, z: number): { x: number; z: number } | null {
  const s = x < 0 ? -1 : 1, a = Math.abs(x);
  if (a < .7 && z > 2.4 && z < 7.4) return null;
  if (z > 6.6) return { x: 0, z: 6.9 };
  if (z > 3.5) return a < 1.5 ? { x: s * 2.6, z: z + .5 } : { x: s * 1.9, z: 7.3 };
  return a < 3 ? { x: s * 3.4, z: z < -2 ? Math.min(z, -4) : z + 1 } : { x: s * 3.3, z: 4.4 };
}
