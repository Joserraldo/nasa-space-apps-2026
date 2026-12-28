/**
 * Plan of the Jezero exterior (chapter 2), kept apart from the drawing so it can be tested.
 * Metres; +x is east and +z is south, as in the elevation data. The central plain is the origin.
 */
export type Punto2 = readonly [x: number, z: number];

/** Real distances are divided by this, and bearings are kept: 18.0 km to the rover become 34 m. */
export const REDUCCION = 530;
/** How much the angle of the far crater rim is raised. Seen from the plain it is really 1 to 2 degrees high. */
export const EXAGERA = 2.5;
/** Metres per second: same pace as in the arrival. */
export const VELOCIDAD = .92;
/** Half the width of the child, for collisions. */
export const CUERPO = .22;

export interface SitioJezero {
  en: Punto2;
  /** Real slope of the ground (degrees), from data/terrain/jezero.json. The ground rises towards `sube`. */
  pendiente: number;
  sube: Punto2;
  /** Radius of ground that keeps exactly that slope. */
  claro: number;
  /** Height over the ground of what is seen from far away. */
  alto: number;
}
export const SITIOS = {
  "llanura-central": { en: [0, 0], pendiente: 1, sube: [0, 1], claro: 5, alto: .1 },
  "cerca-de-perseverance": { en: [-33.2, -7.1], pendiente: 2.5, sube: [-1, 0], claro: 4.5, alto: 1.4 },
  "pie-de-la-pared-sur": { en: [5.5, 36], pendiente: 6.1, sube: [0, 1], claro: 4, alto: .8 },
} as const satisfies Record<string, SitioJezero>;
export type SitioId = keyof typeof SITIOS;
export const SITIO_IDS = Object.keys(SITIOS) as SitioId[];

/** She starts on a rise to the north-east, looking south-west: the three places fit in one picture. */
export const INICIO: Punto2 = [21, -21];
export const RUMBO_INICIO = Math.PI * .75;

/** The rover stands beyond the middle of its place, so there is room in front of it. */
export const ROVER = { en: [-36.2, -8.2] as Punto2, rumbo: -1.1, largo: 3, ancho: 2.7, alto: 2.2 } as const;

/** Ways that stay free of rocks. The order of the visit is up to the child. */
export const SENDAS: readonly (readonly [Punto2, Punto2, number])[] = [
  [INICIO, SITIOS["llanura-central"].en, 9],
  [SITIOS["llanura-central"].en, SITIOS["cerca-de-perseverance"].en, 9.5],
  [SITIOS["llanura-central"].en, SITIOS["pie-de-la-pared-sur"].en, 10],
  [SITIOS["cerca-de-perseverance"].en, SITIOS["pie-de-la-pared-sur"].en, 8],
  // What is seen from the start can be walked to in a straight line.
  [INICIO, SITIOS["cerca-de-perseverance"].en, 7],
  [INICIO, SITIOS["pie-de-la-pared-sur"].en, 7],
];

export function aTramo(x: number, z: number, a: Punto2, b: Punto2): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
/** Distance to the nearest way. */
export const aSenda = (x: number, z: number): number => Math.min(...SENDAS.map(([a, b]) => aTramo(x, z, a, b)));

export interface Redondo { x: number; z: number; r: number }
export interface Caja { x: number; z: number; rumbo: number; medioX: number; medioZ: number }
export const CAJA_ROVER: Caja = { x: ROVER.en[0], z: ROVER.en[1], rumbo: ROVER.rumbo, medioX: ROVER.ancho / 2 + .05, medioZ: ROVER.largo / 2 + .15 };

/** Its arm reaches out over the ground in front, at the height of her chest. */
export const CAJA_BRAZO: Caja = (() => { const u = -.32, v = -1.98, s = Math.sin(ROVER.rumbo), c = Math.cos(ROVER.rumbo); return { x: ROVER.en[0] + u * c + v * s, z: ROVER.en[1] - u * s + v * c, rumbo: ROVER.rumbo, medioX: .40, medioZ: .46 }; })();

/** Metres from `p` towards (`dx`, `dz`), of length one, until a body of that radius touches the box. Infinity if it never does. */
export function hastaCaja(p: { x: number; z: number }, dx: number, dz: number, c: Caja, radio: number): number {
  const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), ox = p.x - c.x, oz = p.z - c.z;
  let entra = -Infinity, sale = Infinity;
  for (const [o, d, m] of [[ox * k - oz * s, dx * k - dz * s, c.medioX + radio], [ox * s + oz * k, dx * s + dz * k, c.medioZ + radio]] as const) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(o) >= m) return Infinity; continue; }
    const a = (-m - o) / d, b = (m - o) / d; entra = Math.max(entra, Math.min(a, b)); sale = Math.min(sale, Math.max(a, b));
  }
  return sale <= Math.max(0, entra) ? Infinity : Math.max(0, entra);
}

/** Pushes a body out of round things and of the rover, and keeps it inside the walkable ground. `borde` is negative inside. */
export function chocar(p: { x: number; z: number }, redondos: readonly Redondo[], borde: (x: number, z: number) => number, cajas: readonly Caja[] = [CAJA_ROVER, CAJA_BRAZO]): void {
  for (let vez = 0; vez < 4; vez++) {
    for (const o of redondos) {
      const dx = p.x - o.x, dz = p.z - o.z, junto = o.r + CUERPO, d2 = dx * dx + dz * dz;
      if (d2 >= junto * junto) continue;
      const d = Math.sqrt(d2);
      const k = d > 1e-6 ? junto / d : 0;
      p.x = o.x + (k ? dx * k : junto);
      p.z = o.z + dz * k;
    }
    for (const c of cajas) {
      const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), dx = p.x - c.x, dz = p.z - c.z;
      let u = dx * k - dz * s, v = dx * s + dz * k;
      const fu = c.medioX + CUERPO - Math.abs(u), fv = c.medioZ + CUERPO - Math.abs(v);
      if (fu <= 0 || fv <= 0) continue;
      if (fu < fv) u += Math.sign(u || 1) * fu; else v += Math.sign(v || 1) * fv;
      p.x = c.x + u * k + v * s;
      p.z = c.z - u * s + v * k;
    }
    const fuera = borde(p.x, p.z) + CUERPO;
    if (fuera > 0) {
      const e = .05, gx = (borde(p.x + e, p.z) - borde(p.x - e, p.z)) / (2 * e), gz = (borde(p.x, p.z + e) - borde(p.x, p.z - e)) / (2 * e), l = Math.hypot(gx, gz) || 1;
      p.x -= gx / l * fuera;
      p.z -= gz / l * fuera;
    }
  }
}
