/** The sprout she looks after: two seed leaves and the first true ones, in a food tin from home. Its frame is where the hand holds the tin. */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, Vector3 } from "three";
import { DIBUJA, DIBUJO, type Ambiente } from "../personas/piel";

/** Radius of the tin, and from its base to where it is held. A hand of seven years closes round it. */
export const LATA = .038, AGARRE = .050;
const ALTO = .096, SUELO = ALTO - AGARRE - .010;

class Malla {
  p: number[] = []; c: number[] = []; h: number[] = []; i: number[] = [];
  private readonly k = new Color();
  punto(v: Vector3, color: string, claro = 1, hoja = 0): number { this.k.set(color).multiplyScalar(claro); this.p.push(v.x, v.y, v.z); this.c.push(this.k.r, this.k.g, this.k.b); this.h.push(hoja); return this.p.length / 3 - 1; }
  /** Rows of points sewn one to the next. */
  coser(filas: number[][], cerrada: boolean): void { for (let a = 0; a + 1 < filas.length; a++) { const f = filas[a]!, g = filas[a + 1]!, n = f.length; for (let b = 0; b < (cerrada ? n : n - 1); b++) { const d = (b + 1) % n; this.i.push(f[b]!, g[d]!, g[b]!, f[b]!, f[d]!, g[d]!); } } }
  /** Turned on a lathe: radius, height, colour, and shade. */
  torno(perfil: readonly (readonly [number, number, string, number?])[], n = 48, tosco = 0): void {
    this.coser(perfil.map(([r, y, color, s = 1], f) => Array.from({ length: n }, (_, b) => { const a = b / n * Math.PI * 2, t = tosco * Math.sin(b * 2.4 + f * 1.7) * Math.sin(b * 5.1 + f); return this.punto(new Vector3(Math.cos(a) * r, y + t, Math.sin(a) * r), color, s + t * 60); })), true);
  }
  tubo(eje: (t: number) => Vector3, radio: (t: number) => number, color: string, n = 14): void {
    this.coser(Array.from({ length: n + 1 }, (_, f) => { const t = f / n, c = eje(t), d = eje(Math.min(1, t + .02)).sub(eje(Math.max(0, t - .02))).normalize(), u = new Vector3(0, 0, 1).cross(d).normalize(), w = d.clone().cross(u); return Array.from({ length: 10 }, (_, b) => { const a = b / 10 * Math.PI * 2; return this.punto(c.clone().addScaledVector(u, Math.cos(a) * radio(t)).addScaledVector(w, Math.sin(a) * radio(t)), color, .85 + .25 * t, .4); }); }), true);
  }
  /** A leaf: it leaves the stem, opens, bends down with its own weight and has a vein in the middle. */
  hoja(raiz: Vector3, rumbo: number, largo: number, ancho: number, sube: number, cae: number, color: string): void {
    const F = 18, C = 10, ida = new Vector3(Math.cos(rumbo), 0, Math.sin(rumbo)), lado = new Vector3(-ida.z, 0, ida.x), filas: number[][] = [];
    const eje = (t: number) => raiz.clone().addScaledVector(ida, largo * (t - .10 * t * t)).add(new Vector3(0, largo * (sube * t - cae * t * t), 0));
    for (let f = 0; f <= F; f++) {
      const t = f / F, w = ancho / 2 * (.10 + .90 * Math.sin(Math.PI * Math.min(1, t * .93 + .04)) ** .72) * (t > .985 ? .25 : 1), c = eje(t), tg = eje(Math.min(1, t + .03)).sub(eje(Math.max(0, t - .03))).normalize(), arriba = tg.clone().cross(lado).multiplyScalar(-1).normalize();
      filas.push(Array.from({ length: C + 1 }, (_, b) => {
        const s = b / C * 2 - 1, vena = Math.exp(-((s / .13) ** 2)), nervio = .5 + .5 * Math.cos((Math.abs(s) * 5 - t * 11) * Math.PI);
        return this.punto(c.clone().addScaledVector(lado, s * w).addScaledVector(arriba, w * (.42 * s * s) - vena * .0012 + .0006 * nervio * Math.abs(s)), color, .86 + .20 * t + .16 * vena + .05 * nervio, 1);
      }));
    }
    this.coser(filas, false);
  }
  geometria(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.c), 3));
    g.setAttribute("hoja", new BufferAttribute(new Float32Array(this.h), 1));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

export function crearBrote(luz: Ambiente): Mesh<BufferGeometry, ShaderMaterial> {
  const m = new Malla(), b = -AGARRE, R = LATA, crema = "#efe4cf", franja = "#d9743a", metal = "#b9b2bd";
  // The tin, with the ribs that make it stiff and a coloured band; inside it goes on down to the earth.
  m.torno([[.001, b, metal, .6], [R - .002, b, metal, .7], [R + .0012, b + .001, metal], [R + .0012, b + .004, metal], [R, b + .006, crema, .92], [R, b + .020, crema], [R + .0008, b + .022, franja], [R + .0008, b + .040, franja, 1.04], [R + .0002, b + .0405, "#2b2347"], [R + .0002, b + .0425, "#2b2347"], [R + .0008, b + .043, franja, 1.04], [R + .0008, b + .060, franja], [R, b + .062, crema], [R, b + ALTO - .006, crema, 1.03], [R + .0014, b + ALTO - .004, metal, 1.1], [R + .0014, b + ALTO, metal, 1.25], [R - .0012, b + ALTO, metal, 1.1], [R - .0016, SUELO, metal, .45]], 56);
  m.torno([[R - .0016, SUELO, "#4a2c20", .8], [R * .72, SUELO + .003, "#5a3626"], [R * .4, SUELO + .005, "#64402c"], [.001, SUELO + .006, "#5a3626"]], 40, .0011);
  const cuello = new Vector3(.004, .108, .002);
  m.tubo((t) => new Vector3(.004 * Math.sin(t * 2.6) + .004 * t, SUELO + (.108 - SUELO) * t, .002 * t), (t) => .0036 - .0011 * t, "#8fbf4a");
  m.hoja(cuello, .15, .074, .040, .72, .62, "#79b43c");
  m.hoja(cuello, Math.PI - .20, .070, .038, .80, .66, "#84bd42");
  m.hoja(cuello, 1.85, .036, .019, 1.5, .55, "#a5d25a");
  m.hoja(cuello, -1.35, .031, .017, 1.7, .60, "#aeda62");
  const material = new ShaderMaterial({
    side: DoubleSide, vertexColors: true, uniforms: { ...luz, uDibujo: DIBUJO, uTrazo: { value: new Vector3(.8, .8, 0) } },
    vertexShader: "attribute float hoja; varying float vH; varying vec3 vN, vW, vP, vC; void main() { vH = hoja; vC = color; vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }",
    fragmentShader: /* glsl */`
      uniform vec3 uSol, uTras, sol, cielo, suelo, contra; varying float vH; varying vec3 vN, vW, vP, vC;${DIBUJA}
      void main() {
        vec3 N = normalize(gl_FrontFacing ? vN : -vN), V = normalize(cameraPosition - vW); float d = dot(N, uSol), e = smoothstep(-0.30, 0.95, d);
        vec3 c = vC * (sol * e + mix(suelo, cielo, N.y * 0.5 + 0.5));
        // A leaf lets light through: seen against it, it glows yellow.
        c += vC * vec3(1.25, 1.10, 0.25) * sol * vH * 0.42 * max(0.0, dot(-N, uSol));
        c += sol * mix(0.10, 0.05, vH) * pow(max(dot(N, normalize(uSol + V)), 0.0), 26.0) * e;
        c += contra * 0.18 * pow(1.0 - max(dot(N, V), 0.0), 3.0) * smoothstep(-0.05, 0.6, dot(N, uTras));
        gl_FragColor = vec4(dibujar(c, N, V, vP * 3.0, d), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const malla = new Mesh(m.geometria(), material);
  malla.frustumCulled = false;
  return malla;
}
