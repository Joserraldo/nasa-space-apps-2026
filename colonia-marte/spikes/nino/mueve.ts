/** Clothes under strong movement: a picture of each gesture, and how much cloth comes through what lies on it (share of the visible pixels of the piece). ?w &h */
import { Color, DoubleSide, FloatType, NearestFilter, PerspectiveCamera, Scene, ShaderMaterial, Vector3, WebGLRenderer, WebGLRenderTarget, type Material, type SkinnedMesh } from "three";
import { Flotador } from "../../src/scenes/personas/flotar";
import { DEFORMA } from "../../src/scenes/personas/cuerpo";
import { cargarPersona, type Persona } from "../../src/scenes/personas/persona";
const q = new URLSearchParams(location.search), W = +(q.get("w") ?? 300), H = +(q.get("h") ?? 460), solo = q.get("solo")?.split(",");
const DT = 1 / 60, v3 = (x: number, y: number, z: number) => new Vector3(x, y, z);
type Gesto = (p: Persona, k: number) => void;
const mano = (p: Persona, l: "I" | "D", m: Vector3) => { p.c.manos[l] = { meta: m, dedos: v3(0, .3, -1).normalize(), pulgar: v3(0, 1, .3).normalize(), cierre: .4, oponer: .5 }; };
const vuelos = new WeakMap<Persona, Flotador>(), flota = (p: Persona) => { let f = vuelos.get(p); if (!f) { f = new Flotador(p.c, { x: 50, y: [-50, 50], z: [-50, 50] }); vuelos.set(p, f); } return f; };
const agarra = (p: Persona, m: Vector3, w: number) => p.c.agarrar("D", m, v3(-.40, .10, -.91).normalize(), v3(0, 1, .05), .12, w);
const GESTOS: Record<string, [number, Gesto]> = {
  flota: [120, (p) => flota(p).avanzar(DT, 0, 0, 0)],
  vuela: [34, (p) => flota(p).avanzar(DT, 0, 1, 0)],
  vuela2: [110, (p) => flota(p).avanzar(DT, 0, 1, 0)],
  frena: [170, (p, k) => flota(p).avanzar(DT, 0, k < 100 ? 1 : -1, 0)],
  alcanza: [110, (p, k) => { const f = flota(p); f.manos.D = agarra(p, v3(.16, .70, -.42), Math.min(1, Math.max(0, k - 60) / 25)); f.avanzar(DT, 0, .2, 0); }],
  lleva: [120, (p, k) => { const f = flota(p); f.manos.D = agarra(p, v3(.15, .66, -.25), 1); f.avanzar(DT, 0, k > 60 ? 1 : 0, 0); }],
  quieta: [60, (p) => p.c.avanzar(DT, v3(0, 0, 0))],
  corre: [95, (p) => p.c.avanzar(DT, v3(0, 0, -1.7))],
  corre2: [112, (p) => p.c.avanzar(DT, v3(0, 0, -1.7))],
  salta: [70, (p, k) => { if (k === 30) p.c.saltar(); p.c.avanzar(DT, v3(0, 0, -.8)); }],
  agacha: [70, (p, k) => { p.c.baja = Math.min(.17, k * .004); p.c.inclina = Math.min(.55, k * .012); p.c.avanzar(DT, v3(0, 0, 0)); }],
  arriba: [80, (p) => { mano(p, "D", v3(.13, 1.12, -.14)); mano(p, "I", v3(-.13, 1.12, -.14)); p.c.avanzar(DT, v3(0, 0, 0)); }],
  cruza: [80, (p) => { mano(p, "D", v3(-.06, .74, -.20)); mano(p, "I", v3(.06, .68, -.20)); p.c.avanzar(DT, v3(0, 0, 0)); }],
  gira: [40, (p, k) => p.c.avanzar(DT, v3(0, 0, 0), k * .05)],
};
/** What lies on top, and what must stay under it. */
const PARES: [string, string[]][] = [["Correa", ["Campera"]], ["Mochila", ["Campera"]], ["Cano", ["Campera", "Cargo"]], ["Refuerzo", ["Cargo", "Campera"]], ["Aro", ["Campera", "Cano"]]];
const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), nombres = Object.keys(GESTOS).filter((n) => !solo || solo.includes(n)), VISTAS = [v3(-2.4, 1.0, -3.0), v3(2.2, 1.1, 3.2)];
r.setSize(W * nombres.length, H * VISTAS.length); r.setScissorTest(true); document.body.append(r.domElement);
const lejosDe = (m: Material) => new ShaderMaterial({ side: DoubleSide, defines: (m as ShaderMaterial).defines, uniforms: (m as ShaderMaterial).uniforms, vertexShader: `${DEFORMA.pars}\nvarying float vZ; void main(){ ${DEFORMA.cuerpo} vec4 q = modelViewMatrix * vec4(cP, 1.0); vZ = -q.z; gl_Position = projectionMatrix * q; }`, fragmentShader: "varying float vZ; void main(){ gl_FragColor = vec4(vZ, 0.0, 0.0, 1.0); }" });
const TW = 460, TH = 700, rt = new WebGLRenderTarget(TW, TH, { type: FloatType, minFilter: NearestFilter, magFilter: NearestFilter }), info: Record<string, Record<string, number>> = {};
for (const [i, n] of nombres.entries()) {
  const p = await cargarPersona("exploradora"), s = new Scene(), [cuadros, g] = GESTOS[n]!; s.background = new Color("#6d5580"); s.add(p.raiz);
  p.luz.uSol.value.set(-.62, .62, -.48).normalize(); p.luz.sol.value.multiplyScalar(.74);
  for (let k = 0; k < cuadros; k++) { g(p, k); p.aplicar(DT); }
  const f = vuelos.get(p); if (f) f.colocar(p.raiz);
  s.updateMatrixWorld(true); info[n] = {};
  { // turn of each limb about its own length, measured against the bone above it
    const e = p.c.e, giro = (hijo: string, padre: string, fin: string) => { const d = e.R(fin).clone().sub(e.R(hijo)).normalize(), k = e.Q(padre).clone().invert().multiply(e.Q(hijo)), a = d.x * k.x + d.y * k.y + d.z * k.z; let g = 2 * Math.atan2(a, k.w) * 180 / Math.PI; g = ((g + 540) % 360) - 180; return Math.round(g); };
    for (const l of ["I", "D"]) { info[n]!["giroBrazo" + l] = giro("brazo" + l, "pecho", "ante" + l); info[n]!["codo" + l] = Math.round(e.P("ante" + l).clone().sub(e.P("brazo" + l)).angleTo(e.P("mano" + l).clone().sub(e.P("ante" + l))) * 180 / Math.PI); info[n]!["giroMano" + l] = giro("mano" + l, "ante" + l, "d10" + l); }
  }
  for (const [j, desde] of VISTAS.entries()) {
    const c = new PerspectiveCamera(+(q.get("f") ?? 20), W / H, .05, 50), centro = p.c.pos.clone().add(v3(0, +(q.get("y") ?? .60) + p.c.alto - p.c.baja, 0)); c.position.copy(desde.clone().applyAxisAngle(v3(0, 1, 0), p.c.rumbo)).add(centro).setY(centro.y + .35); if (f) { centro.copy(f.pos); c.position.copy(desde).add(centro).setY(centro.y + .35); } c.lookAt(centro);
    r.setViewport(i * W, (VISTAS.length - 1 - j) * H, W, H); r.setScissor(i * W, (VISTAS.length - 1 - j) * H, W, H); r.render(s, c);
    const hondo = (partes: string[]) => { const viejo = new Map<SkinnedMesh, Material>(), fondo = s.background; s.background = new Color(0, 0, 0); for (const m of p.mallas) { m.visible = partes.includes(m.name); viejo.set(m, m.material as Material); m.material = lejosDe(m.material as Material); } r.setScissorTest(false); r.setRenderTarget(rt); r.clear(); r.render(s, c); const b = new Float32Array(TW * TH * 4); r.readRenderTargetPixels(rt, 0, 0, TW, TH, b); r.setRenderTarget(null); r.setScissorTest(true); s.background = fondo; for (const [m, x] of viejo) { m.material = x; m.visible = true; } return b; };
    for (const [arriba, abajo] of PARES) { const a = hondo([arriba]), b = hondo(abajo); let ve = 0, cruza = 0; for (let k = 0; k < a.length; k += 4) { if (!a[k]) continue; ve++; const d = a[k]! - b[k]!; if (b[k] && d > .0004 && d < .012) cruza++; } const x = 100 * cruza / Math.max(1, ve); info[n]![arriba] = Math.max(info[n]![arriba] ?? 0, +x.toFixed(1)); }
  }
}
(window as unknown as { info: unknown }).info = info; document.title = "listo";
