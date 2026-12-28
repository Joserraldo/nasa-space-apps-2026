/**
 * Hace correr todo lo que ya usaba la gravedad y anota los números que da. `tests/fixtures/fisica-antes.json` es lo que daba
 * antes de juntar la gravedad en `src/game/fisica-marte.ts` (commit 1a3024e); la prueba lo compara con lo que da ahora.
 */
import { Matrix4, MeshBasicMaterial } from "three";
import { Arena, GRAVEDAD as G_ARENA, levantar, lugar, vuelo } from "../../../src/scenes/jezero/arena";
import { G as G_PLATO, nuevaRueda, rodar } from "../../../src/scenes/jezero/plato";
import { G as G_ROVER } from "../../../src/scenes/jezero/rover";
import { Tela } from "../../../src/scenes/jezero/tela";
import { TOCA } from "../../../src/scenes/llegada/brazo";
import { caida, GRAVEDAD as G_LLEGADA, mover, pendulo } from "../../../src/scenes/llegada/fisica";
import { MARS_GRAVITY } from "../../../src/scenes/mars-dynamics";
import { G_MARTE, zancada } from "../../../src/scenes/personas/andar";

const azarDe = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function medirFisica(): Record<string, number[]> {
  const r: Record<string, number[]> = {};
  r.constantes = [G_ARENA, G_PLATO, G_ROVER, G_LLEGADA, MARS_GRAVITY, G_MARTE, TOCA];
  r.caida = [.01, .05, .5, 1, 2.5, 10].map((h) => caida(h));
  r.vuelo = [.1, .32, .94, 2, 5].map(vuelo);

  r.pendulo = [];
  for (const [largo, dt] of [[.84, 1 / 60], [.3, 1 / 30], [2, 1 / 144], [1, .5]] as const) {
    const p = { x: .4, v: 0 };
    for (let i = 0; i < 120; i++) { pendulo(p, largo, dt); if (i % 20 === 0) r.pendulo.push(p.x, p.v); }
  }
  r.mover = [];
  for (const [agua, dt] of [[false, 1 / 60], [false, 1 / 30], [true, 1 / 60], [false, .5]] as const) {
    const g = { x: 0, y: 1, z: 0, vx: .5, vy: 1, vz: -.3, vida: 60, talla: .02, agua };
    for (let i = 0; i < 120; i++) { const cae = mover(g, 0, dt); if (i % 10 === 0) r.mover.push(g.x, g.y, g.z, g.vx, g.vy, g.vz, g.vida, cae ? 1 : 0); }
  }
  r.arena = levantar(1, .2, -3, .7, azarDe(5)).flatMap((g) => [g.vx, g.vy, g.vz, g.cae, ...[.05, .15, .4].flatMap((t) => { const p = lugar({ ...g, t }); return [p.x, p.y, p.z]; })]);

  // La arena que se dibuja, sobre un suelo desparejo: el lugar y el tamaño de cada grano.
  const suelo = (x: number, z: number) => .1 * Math.sin(3 * x) * Math.cos(2 * z), a = new Arena(new MeshBasicMaterial(), suelo, (x) => x), m = new Matrix4();
  a.pisar(.4, 0, .2, 1.1);
  r.arenaDibujada = [];
  for (let i = 0; i < 24; i++) { a.paso(1 / 60); if (i % 6 === 0) for (let k = 0; k < 60; k += 6) { a.malla.getMatrixAt(k, m); r.arenaDibujada.push(m.elements[0]!, m.elements[12]!, m.elements[13]!, m.elements[14]!); } }

  r.bola = [];
  for (const [ax, az] of [[.1, 0], [.03, -.05], [.001, .001]] as const) { const b = nuevaRueda(); for (let i = 0; i < 180; i++) { rodar(b, ax, az, 1 / 60); if (i % 30 === 0) r.bola.push(b.x, b.z, b.vx, b.vz, b.llega ?? -1); } }

  // La tela plegada recibe aire y se cae, se levanta y se acomoda.
  const t = new Tela(); t.plegar(); t.aire = t.cabe * .5; r.tela = [];
  for (let i = 0; i < 90; i++) { t.paso(1 / 60); if (i % 30 === 29) { const { alto, fondo } = t.medidas(); r.tela.push(alto, fondo, t.volumen, t.vivo); for (let k = 0; k < t.pos.length; k += 997) r.tela.push(t.pos[k]!); } }

  r.zancada = [.3, .92, 2.2].flatMap((v) => Object.values(zancada(v, .493, .536)) as number[]);
  return r;
}
