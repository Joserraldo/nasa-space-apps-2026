/**
 * La física de Marte, en un solo lugar: caer y rebotar, colgar, la arena que se tira y el polvo que tarda en bajar.
 * Funciones puras, sin Three.js. Metros, segundos, radianes, kilos; `y` es para arriba.
 *
 * Todo da lo mismo con cuadros cortos o largos: donde hay fórmula exacta se usa, y donde no, se avanza en tramos fijos y chicos.
 *
 * De dónde sale cada número:
 *  [E]  docs/colonia-real/ESTANDARES.md §2, «Física»: gravedad de 3,71 m/s².
 *  [P1] NASA Kennedy, «Electrostatic precipitation of dust in the Martian atmosphere», NTRS 20110014016, p. 9: densidad del polvo,
 *       2300 kg/m³; corrección de Cunningham en CO2 (1,15; 0,479; 0,92, con Kn = camino libre / radio); Kn = 8,5 para 1 micra a 273 K
 *       y 5 mbar; y dos caídas ya calculadas, con las que se compara la prueba: 0,0005 m/s (1 micra) y 0,007 m/s (10 micras).
 *       https://ntrs.nasa.gov/api/citations/20110014016/downloads/20110014016.pdf
 *  [P2] «Evolution of dust clouds on Mars...», J. Fluid Mech. 1016 (2025) A47, tabla 3: viscosidad del CO2 a 273 K, 1,37e-5 Pa·s.
 *       https://doi.org/10.1017/jfm.2025.10401
 *  [C]  cálculo nuestro. [D] decisión de diseño, se puede discutir.
 */

/** m/s² [E]. La única vez que se escribe. */
export const GRAVEDAD = 3.71;

export interface Punto3 { x: number; y: number; z: number }
/** Altura del piso: siempre la misma, o la de cada lugar. Tiene que ser suave: un escalón o una pared no son piso, y un bulto de menos de medio centímetro se puede saltear. */
export type Piso = number | ((x: number, z: number) => number);

/** Tramo más largo que se avanza de una vez cuando no hay fórmula exacta, s. */
const TRAMO = 1 / 240;
/** Lo que avanza de costado, como mucho, entre una mirada al piso y la siguiente, m. */
const MIRA = .005;
/** Un cuadro que no es un tiempo no mueve nada, y uno de más de cinco segundos (la pestaña estuvo tapada) cuenta como cinco. */
const cuadro = (dt: number): number => (dt > 0 ? Math.min(dt, 5) : 0);
/** Cada cuánto hay que mirar si toca un piso desparejo cuando va a `v` m/s de costado. */
const cadaCuanto = (v: number, tramo: number): number => Math.max(1e-4, Math.min(tramo, MIRA / Math.max(v, 1e-9)));
const altura = (piso: Piso, x: number, z: number): number => (typeof piso === "number" ? piso : piso(x, z));

/** Primer momento, entre 0 y `hasta`, en que `sobre` deja de ser positivo; `null` si no pasa. */
function toca(sobre: (t: number) => number, hasta: number, tramo: number): number | null {
  const n = Math.max(1, Math.ceil(hasta / tramo - 1e-9));
  for (let i = 1, a = 0; i <= n; i++) {
    let b = (hasta * i) / n;
    if (sobre(b) > 0) { a = b; continue; }
    for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (sobre(m) > 0) a = m; else b = m; }
    return b;
  }
  return null;
}

// ---------------------------------------------------------------- caer y rebotar

export interface Cuerpo extends Punto3 {
  /** `x`, `y`, `z` son su punto más bajo, no el centro. */
  vx: number; vy: number; vz: number;
  /** Ya no rebota: resbala o está quieto. */
  apoyado: boolean;
  quieto: boolean;
}
export interface Material {
  /** Parte de la velocidad con que vuelve al rebotar: 0 nada, 1 toda. */
  rebote: number;
  /** Roce contra el piso (Coulomb). */
  roce: number;
}
/** Rebotes más lentos que esto ya no se ven: suben menos de una décima de milímetro [D]. */
const REBOTE_MINIMO = .02;

export const crearCuerpo = (c: Partial<Cuerpo> = {}): Cuerpo => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, apoyado: false, quieto: false, ...c });

/** Hacia dónde mira el piso en un lugar. */
function normal(piso: Piso, x: number, z: number): Punto3 {
  if (typeof piso === "number") return { x: 0, y: 1, z: 0 };
  const e = 1e-3, a = (piso(x + e, z) - piso(x - e, z)) / (2 * e), b = (piso(x, z + e) - piso(x, z - e)) / (2 * e), l = Math.hypot(a, 1, b);
  return { x: -a / l, y: 1 / l, z: -b / l };
}

/** Mueve algo sólido que cae, rebota, resbala y se queda. El aire no cuenta: para una herramienta es casi nada. Devuelve cuántas veces golpeó. */
export function caer(c: Cuerpo, piso: Piso, dt: number, m: Material): number {
  let queda = cuadro(dt), golpes = 0;
  while (queda > 1e-9 && !c.quieto) {
    if (c.apoyado) { queda -= resbalar(c, piso, Math.min(queda, TRAMO), m.roce); continue; }
    const { x, y, z, vx, vy, vz } = c, alto = (t: number) => y + vy * t - (GRAVEDAD / 2) * t * t;
    let t: number | null;
    if (typeof piso === "number") { t = y <= piso && vy <= 0 ? 0 : (vy + Math.sqrt(Math.max(0, vy * vy + 2 * GRAVEDAD * (y - piso)))) / GRAVEDAD; if (t > queda) t = null; }
    else t = toca((s) => alto(s) - piso(x + vx * s, z + vz * s), queda, cadaCuanto(Math.hypot(vx, vz), TRAMO));
    const s = t ?? queda;
    c.x = x + vx * s; c.z = z + vz * s; c.y = alto(s); c.vy = vy - GRAVEDAD * s; queda -= s;
    if (t === null) break;
    c.y = altura(piso, c.x, c.z); golpes++;
    rebotar(c, normal(piso, c.x, c.z), m);
  }
  return golpes;
}
function rebotar(c: Cuerpo, n: Punto3, m: Material): void {
  const vn = Math.min(0, c.vx * n.x + c.vy * n.y + c.vz * n.z), tx = c.vx - vn * n.x, ty = c.vy - vn * n.y, tz = c.vz - vn * n.z, v = Math.hypot(tx, ty, tz);
  // El roce del golpe frena de costado, como mucho, en proporción a lo fuerte que pega.
  const k = v > 0 ? Math.max(0, 1 - (m.roce * (1 + m.rebote) * -vn) / v) : 0;
  let sale = -vn * m.rebote; if (sale < REBOTE_MINIMO) { sale = 0; c.apoyado = true; }
  c.vx = tx * k + n.x * sale; c.vy = ty * k + n.y * sale; c.vz = tz * k + n.z * sale;
}
/** Avanza hasta `h` segundos apoyada y devuelve cuántos avanzó: menos si en el medio se frena, porque ahí el roce cambia de lado. */
function resbalar(c: Cuerpo, piso: Piso, h: number, roce: number): number {
  const n = normal(piso, c.x, c.z), v = Math.hypot(c.vx, c.vy, c.vz), gx = GRAVEDAD * n.y * n.x, gy = GRAVEDAD * (n.y * n.y - 1), gz = GRAVEDAD * n.y * n.z;
  const tira = Math.hypot(gx, gy, gz), frena = roce * GRAVEDAD * n.y, parada = v < 1e-9, sostiene = tira <= frena;
  if (parada && sostiene) { c.vx = c.vy = c.vz = 0; c.quieto = true; return h; }
  // Frena contra el movimiento; si todavía no se mueve, contra la cuesta.
  const q = parada ? frena / tira : frena / v, d = parada ? { x: gx, y: gy, z: gz } : { x: c.vx, y: c.vy, z: c.vz };
  const ax = gx - d.x * q, ay = gy - d.y * q, az = gz - d.z * q, contra = c.vx * ax + c.vy * ay + c.vz * az, para = !parada && contra < 0 ? (v * v) / -contra : Infinity, t = Math.min(h, para);
  // Suelta seguiría este arco: si pasa por arriba del piso, el piso baja más rápido que ella, y vuela.
  const lx = c.x + c.vx * t, ly = c.y + c.vy * t - (GRAVEDAD / 2) * t * t, lz = c.z + c.vz * t;
  if (ly > altura(piso, lx, lz) + 1e-9) { c.x = lx; c.y = ly; c.z = lz; c.vy -= GRAVEDAD * t; c.apoyado = false; return t; }
  c.x = lx + (ax * t * t) / 2; c.z = lz + (az * t * t) / 2; c.y = altura(piso, c.x, c.z);
  if (para <= h && sostiene) { c.vx = c.vy = c.vz = 0; c.quieto = true; return t; }
  const sx = c.vx + ax * t, sy = c.vy + ay * t, sz = c.vz + az * t, m = normal(piso, c.x, c.z), f = sx * m.x + sy * m.y + sz * m.z, wx = sx - f * m.x, wy = sy - f * m.y, wz = sz - f * m.z, w = Math.hypot(wx, wy, wz), k = w > 0 ? Math.hypot(sx, sy, sz) / w : 0;
  c.vx = wx * k; c.vy = wy * k; c.vz = wz * k;
  return t;
}

// ---------------------------------------------------------------- colgar

/** Algo que cuelga: `x` es el ángulo desde la vertical y `v` lo que gira por segundo. */
export interface Colgante { x: number; v: number }

/**
 * Mueve algo que cuelga de un punto. `largo` es la distancia hasta el peso: para una lámpara, el largo del cable; para una herramienta
 * pareja colgada de la punta, `largoDeBarra`; para un cable entre dos enchufes, `Cable.largo`. `freno`: lo que se apaga, por segundo.
 */
export function colgar(c: Colgante, largo: number, dt: number, freno = .22): void {
  if (!(largo > 1e-3)) { c.x = c.v = 0; return; }   // un cable tirante, o que cae menos de un milímetro, no se hamaca
  const d = cuadro(dt); if (!d) return;
  // Lo corto va más rápido: el tramo se achica con su vaivén.
  const n = Math.ceil(d / Math.min(TRAMO, .1 * Math.sqrt(largo / GRAVEDAD), .5 / Math.max(freno, 1e-9)) - 1e-9), h = d / n, k = GRAVEDAD / largo, a = (x: number, v: number) => -k * Math.sin(x) - freno * v;
  for (let i = 0; i < n; i++) {
    const { x, v } = c, a1 = a(x, v), v2 = v + (a1 * h) / 2, a2 = a(x + (v * h) / 2, v2), v3 = v + (a2 * h) / 2, a3 = a(x + (v2 * h) / 2, v3), v4 = v + a3 * h, a4 = a(x + v3 * h, v4);
    c.x = x + (h / 6) * (v + 2 * v2 + 2 * v3 + v4); c.v = v + (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
  }
}
/** Una llave o un caño parejo colgado de la punta va como una bolita a dos tercios de su largo [C]. */
export const largoDeBarra = (l: number): number => (2 * l) / 3;

/** Un cable flojo entre dos puntos. Cada nudo está a una parte `a` de la línea recta entre ellos (0 a 1) y a `d` metros de ella. */
export interface Cable { de: Punto3; a: Punto3; nudos: { a: number; d: number }[]; /** Largo para `colgar`; 0 si está tirante. */ largo: number }

/**
 * Tiende un cable de `mide` metros entre dos puntos, con la curva que toma por su peso (catenaria: la forma no depende de la gravedad,
 * pero lo que tarda en hamacarse sí). `cuantos` tramos iguales a lo largo del cable. Si no alcanza, queda recto. Para puntos separados, de costado, al menos un quinto de lo que mide el cable: más cerca se dobla en horquilla y
 * los tramos rectos le cortan la punta.
 */
export function tenderCable(de: Punto3, a: Punto3, mide: number, cuantos = 16): Cable {
  const tramos = Math.max(2, Math.round(cuantos) || 16), v = a.y - de.y, h = Math.max(1e-9, Math.hypot(a.x - de.x, a.z - de.z)), recta = Math.hypot(h, v), nudos: Cable["nudos"] = [];
  const estira = Math.sqrt(Math.max(0, mide * mide - v * v)) / h;
  if (!(mide > recta) || estira < 1 + 1e-9) { for (let i = 0; i <= tramos; i++) nudos.push({ a: i / tramos, d: 0 }); return { de, a, nudos, largo: 0 }; }
  let u0 = 1e-6, u1 = 50; for (let i = 0; i < 80; i++) { const u = (u0 + u1) / 2; if (Math.sinh(u) / u < estira) u0 = u; else u1 = u; }
  const k = h / (u0 + u1), x0 = h / 2 - k * Math.atanh(v / mide), s0 = Math.sinh(-x0 / k), y0 = k * Math.cosh(x0 / k), cx = h / recta, cy = v / recta;
  let m1 = 0, m2 = 0;
  for (let i = 0; i <= tramos; i++) {
    const x = x0 + k * Math.asinh((mide * i) / tramos / k + s0), y = k * Math.cosh((x - x0) / k) - y0, d = Math.max(0, x * cy - y * cx), p = i === 0 || i === tramos ? .5 : 1;
    nudos.push({ a: (x * cx + y * cy) / recta, d }); m1 += p * d; m2 += p * d * d;
  }
  nudos[0] = { a: 0, d: 0 }; nudos[tramos] = { a: 1, d: 0 };
  // Se hamaca entero alrededor de la recta que une las puntas; si la recta está inclinada, el peso tira menos [C].
  return { de, a, nudos, largo: m1 > 0 ? m2 / m1 / cx : 0 };
}
/** Dónde está un nudo cuando el cable se hamacó `angulo`. */
export function lugarDeNudo(c: Cable, i: number, angulo = 0): Punto3 {
  const { a, d } = c.nudos[i]!, dx = c.a.x - c.de.x, dy = c.a.y - c.de.y, dz = c.a.z - c.de.z, h = Math.hypot(dx, dz) || 1e-9, l = Math.hypot(h, dy), ux = dx / h, uz = dz / h, b = d * Math.cos(angulo), s = d * Math.sin(angulo);
  return { x: c.de.x + dx * a + (b * ux * dy) / l + s * uz, y: c.de.y + dy * a - (b * h) / l, z: c.de.z + dz * a + (b * uz * dy) / l - s * ux };
}

// ---------------------------------------------------------------- arena

/** Un grano tirado: de dónde sale y a qué velocidad; `t`, hace cuánto; `cae`, cuándo toca el suelo. */
export interface Grano { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; cae: number; talla: number }
/** Segundos hasta que un grano tirado desde el suelo vuelve a la misma altura. */
export const vuelo = (vy: number): number => 2 * vy / GRAVEDAD;
/** Dónde está un grano ahora. Después de caer se queda donde tocó. */
export function lugar(g: Grano): Punto3 {
  const t = Math.min(g.t, g.cae);
  return { x: g.x + g.vx * t, y: g.y + g.vy * t - GRAVEDAD / 2 * t * t, z: g.z + g.vz * t };
}

/** Granos que levanta un pie: casi todos van hacia atrás y a los lados, bajos. `rumbo` es hacia dónde mira (0 es -z). */
export function levantar(x: number, y: number, z: number, rumbo: number, azar: () => number, granos = 60): Grano[] {
  return Array.from({ length: granos }, () => {
    const a = rumbo + (azar() - .5) * 4.4, v = .12 + .42 * azar(), vy = .32 + .62 * azar() ** 1.6;
    return { x: x + Math.sin(a) * .05, y, z: z + Math.cos(a) * .05, vx: Math.sin(a) * v, vy, vz: Math.cos(a) * v, t: 0, cae: vuelo(vy), talla: .0035 + .005 * azar() ** 2 };
  });
}

export interface RuedaEnArena extends Punto3 {
  /** `x`, `y`, `z`: donde apoya. `rumbo`: hacia dónde avanza (0 es -z). */
  rumbo: number;
  /** m/s a los que avanza el rover, y a los que gira el borde. Si gira más rápido de lo que avanza, patina y tira arena. */
  avanza: number; borde: number;
  radio: number; ancho: number;
}
/** Hasta dónde sube la arena pegada a la rueda antes de soltarse, rad [D]. */
const SUBE_MIN = .15, SUBE_MAX = 1.1;
/**
 * Granos que tira una rueda. Cada uno sale hacia donde va el borde en el punto en que se suelta, vista desde el suelo [C]: avanza con
 * el rover y el giro lo lleva hacia atrás y hacia arriba. Del giro toma entre la mitad y todo, porque la arena resbala contra la rueda [D]. Una rueda que no gira no tira nada.
 */
export function arenaDeRueda(r: RuedaEnArena, azar: () => number, granos = 12): Grano[] {
  if (Math.abs(r.borde) < 1e-6) return [];
  const s = Math.sign(r.borde), u = Math.abs(r.borde), ax = -Math.sin(r.rumbo), az = -Math.cos(r.rumbo);
  return Array.from({ length: granos }, () => {
    const f = SUBE_MIN + (SUBE_MAX - SUBE_MIN) * azar() ** 1.6, lado = (azar() - .5) * r.ancho, pega = .5 + .5 * azar();
    const y = r.radio * (1 - Math.cos(f)), atras = s * r.radio * Math.sin(f), v = r.avanza - s * u * Math.cos(f) * pega, vy = u * Math.sin(f) * pega;
    return { x: r.x - ax * atras - az * lado, y: r.y + y, z: r.z - az * atras + ax * lado, vx: ax * v, vy, vz: az * v, t: 0, cae: (vy + Math.sqrt(vy * vy + 2 * GRAVEDAD * y)) / GRAVEDAD, talla: .0035 + .005 * azar() ** 2 };
  });
}

// ---------------------------------------------------------------- polvo fino

/** Densidad del polvo, kg/m³ [P1]. */
export const DENSIDAD_POLVO = 2300;
/** Viscosidad del CO2 a 273 K, Pa·s [P2]. */
const VISCOSIDAD = 1.37e-5;
/** Lo que vuela una molécula de aire antes de chocar con otra, m: Kn 8,5 × 0,5 micras de radio, a 273 K y 5 mbar [P1]. */
const CAMINO_LIBRE = 4.25e-6;

/**
 * Metros por segundo a los que baja una mota de `diametro` metros en aire quieto (Stokes con la corrección de Cunningham [P1]).
 * Vale hasta unas 200 micras; más grande, el aire casi no cuenta en un salto corto y se usa la arena.
 */
export function velocidadDeCaida(diametro: number, densidad = DENSIDAD_POLVO): number {
  if (!(diametro > 0)) return 0;
  const kn = CAMINO_LIBRE / (diametro / 2), escapa = 1 + kn * (1.15 + .479 * Math.exp(-.92 / kn));
  return (densidad * GRAVEDAD * diametro * diametro * escapa) / (18 * VISCOSIDAD);
}
export interface Mota extends Punto3 { vx: number; vy: number; vz: number; /** m/s, de `velocidadDeCaida`. */ cae: number; quieta: boolean }

/** Mueve una mota: el aire la frena y la lleva con el viento mientras baja. Donde toca, se queda. */
export function flotar(m: Mota, piso: Piso, dt: number, viento: Punto3 = { x: 0, y: 0, z: 0 }): void {
  const d = cuadro(dt); if (m.quieta || !d) return;
  // Con freno proporcional a la velocidad hay fórmula exacta: se acerca al viento, y a su caída, en `tau` segundos.
  const { x, y, z, vx, vy, vz } = m, tau = Math.max(1e-9, m.cae / GRAVEDAD), wy = viento.y - m.cae, lleva = (t: number) => -tau * Math.expm1(-t / tau);
  const px = (t: number) => x + viento.x * t + (vx - viento.x) * lleva(t), py = (t: number) => y + wy * t + (vy - wy) * lleva(t), pz = (t: number) => z + viento.z * t + (vz - viento.z) * lleva(t);
  const t = toca((s) => py(s) - altura(piso, px(s), pz(s)), d, cadaCuanto(typeof piso === "number" ? 0 : Math.max(Math.hypot(vx, vz), Math.hypot(viento.x, viento.z)), 1 / 60)), s = t ?? d, q = Math.exp(-s / tau);
  m.x = px(s); m.y = py(s); m.z = pz(s);
  if (t !== null) { m.y = altura(piso, m.x, m.z); m.vx = m.vy = m.vz = 0; m.quieta = true; return; }
  m.vx = viento.x + (vx - viento.x) * q; m.vy = wy + (vy - wy) * q; m.vz = viento.z + (vz - viento.z) * q;
}
