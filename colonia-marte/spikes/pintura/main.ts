/** Bench for the painted finish. ?giro &mira=x,y &capa=guia|pintura &w &h &dist &cx &cy &tx &ty ; window.cuadro(t) poses one drawing. */
import { Color, DepthTexture, Group, HalfFloatType, Mesh, NearestFilter, PerspectiveCamera, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ojo, trazos, comun } from "../dibujo/dibujo";
import { U, fluir, guia, pinceladas, type Brocha, type Pigmento } from "./pincel";
import { lugar } from "./lugar";
const q = new URLSearchParams(location.search), num = (k: string, d: number) => +(q.get(k) ?? d), W = num("w", 1600), H = num("h", 900), dpr = num("dpr", 1), capa = q.get("capa") ?? "pintura";
const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(dpr); r.setSize(W, H); r.autoClear = false; document.body.append(r.domElement);
const s = new Scene(), cam = new PerspectiveCamera(30, W / H, U.uCerca.value, U.uLejos.value), base = new Group(), manos = new Group(), firma = new Group(), nina = { masa: new Group(), mano: new Group(), firma: new Group() }; s.add(base, manos, firma);
const rt = new WebGLRenderTarget(Math.round(W * .5), Math.round(H * .5), { type: HalfFloatType, depthTexture: new DepthTexture(Math.round(W * .5), Math.round(H * .5)) }); rt.depthTexture!.minFilter = rt.depthTexture!.magFilter = NearestFilter; U.tGuia.value = rt.texture; U.tFondo.value = rt.depthTexture; U.uRes.value.set(W, H); comun.uRes.value.set(W, H);
for (const p of lugar()) { base.add(new Mesh(p.geo, p.mat)); for (const b of p.brochas) manos.add(pinceladas(p.geo, b)); }
const piel: Pigmento = { luz: "#ffc391", medio: "#e58a72", sombra: "#8f4a93", rebote: "#d9608c", contra: "#ffe0b8", rubor: "#f0596a", labio: "#d14f68" }, tela: Pigmento = { luz: "#a7a2ff", medio: "#6f58dc", sombra: "#3f2a9e", rebote: "#a0419f", contra: "#ffb896", lavado: [-.36, -.10, "#35208a"] };
const enOjo = (p: Vector3) => p.z > .09 && Math.hypot(Math.abs(p.x) - .0355, (p.y - .0675) * 1.25) < .0235;
const cara = (p: Vector3, n: Vector3, a: () => number) => { const t = new Vector3(n.z, (a() - .5) * .3, -n.x), v = new Vector3(0, 1, 0), k = Math.min(1, Math.abs(p.x) / .06); return t.multiplyScalar(1 - k * .75).addScaledVector(v, (k * .9 + .15) * Math.sign(p.x * (p.y - .03) || 1)); };
const partes: Record<string, { pig: Pigmento; b: Brocha[] }> = {
  Piel: { pig: piel, b: [{ n: 2300, largo: .0150, ancho: .0056, fluye: cara, orden: 20, vario: .55, saca: .003, filtro: (p) => !enOjo(p) }, { n: 2300, largo: .0078, ancho: .0024, fluye: cara, orden: 21, vario: .75, saca: .002, filtro: (p) => !enOjo(p) && !(p.z > .13 && p.y < .024 && p.y > -.004), semilla: 5 }] },
  Cuello: { pig: { ...piel, lavado: [-.075, .02, "#8a4594"] }, b: [{ n: 700, largo: .018, ancho: .0055, fluye: fluir.vertical, orden: 15, vario: .7 }] },
  Pelo: { pig: { luz: "#d9707c", medio: "#74336f", sombra: "#2d1a55", rebote: "#5b2a7c", contra: "#ffc08a", claro: -.05 }, b: [{ n: 2600, largo: .0150, ancho: .0050, fluye: (_p, n, a) => { const g = a() * 6.28, u = new Vector3(n.y, -n.x, .01).normalize(), v = u.clone().cross(n); return u.multiplyScalar(Math.cos(g)).addScaledVector(v, Math.sin(g)); }, orden: 23, vario: 1.3, saca: .006 }, { n: 1700, largo: .0085, ancho: .0022, fluye: fluir.azar, orden: 24, vario: 2.0, saca: .004, semilla: 9 }] },
  Ropa: { pig: tela, b: [{ n: 620, largo: .012, ancho: .0036, fluye: fluir.vertical, orden: 17, vario: 1 }] }, Ropa2: { pig: tela, b: [{ n: 1500, largo: .036, ancho: .0095, fluye: (p, _n, a) => new Vector3(p.x * 3 + (a() - .5) * .3, -1, .2), orden: 14, vario: 1.1 }, { n: 700, largo: .018, ancho: .0035, fluye: fluir.diagonal, orden: 14.1, vario: 1.8, semilla: 8 }] } };
const torso = { masa: new Group(), mano: new Group(), firma: new Group() }, ojos: ShaderMaterial[] = [], g = await new GLTFLoader().loadAsync(new URL("../dibujo/cabeza.glb", import.meta.url).href), mallas: Mesh[] = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if ((o as Mesh).isMesh) mallas.push(o as Mesh); });
for (const m of mallas) {
  const n = (m.material as { name: string }).name || m.name, d = n.includes("Ropa") ? torso : nina; m.geometry.applyMatrix4(m.matrixWorld); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1);
  if (partes[n]) { m.material = guia(partes[n].pig, true); d.masa.add(m); for (const b of partes[n].b) d.mano.add(pinceladas(m.geometry, b)); }
  else if (n.startsWith("Trazos")) { m.material = trazos(["#55214f", "#5a2450", "#2d1a55", "#f08a78", "#4a2260", "#4a35b0", "#ff9a66"]); m.renderOrder = 41; d.firma.add(m); }
  else { const o = ojo("#fff0ea", "#a4502f", "#4a1c48", "#26103a"); ojos.push(o); m.material = o; m.renderOrder = 40; d.firma.add(m); }
}
base.add(nina.masa, torso.masa); manos.add(nina.mano, torso.mano); firma.add(nina.firma, torso.firma);
const X = num("x", -.02), Y = num("y", -.02), Z = num("z", -.22), E = num("e", 1.12); const grupos = (f: (o: Object3D, cabeza: boolean) => void) => { for (const o of [nina.masa, nina.mano, nina.firma]) f(o, true); for (const o of [torso.masa, torso.mano, torso.firma]) f(o, false); };
const pose = (giro: number, cab = 0) => grupos((o, c) => { o.position.set(X, Y, Z); o.scale.setScalar(E); o.rotation.set(c ? cab : 0, c ? giro : giro * .35, 0); });
const mira = (x: number, y: number) => ojos.forEach((o) => (o.uniforms.uMira.value as Vector2).set(x, y)); const [mx, my] = (q.get("mira") ?? ".20,.05").split(",").map(Number); mira(mx, my); pose(num("giro", 30) * Math.PI / 180, num("cab", 0) * Math.PI / 180);
const D = num("dist", 1.50); cam.position.set(num("cx", .16), num("cy", .06), D); cam.lookAt(num("tx", .20), num("ty", .02), 0); s.background = new Color("#2d1a55");
const pinta = () => { manos.visible = firma.visible = false; base.visible = true; r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.setRenderTarget(null); r.clear(); r.render(s, cam); if (capa === "guia") return; const f = s.background; s.background = null; base.visible = false; manos.visible = true; r.render(s, cam); manos.visible = false; firma.visible = true; r.render(s, cam); firma.visible = false; base.visible = true; s.background = f; };
r.info.autoReset = false; pinta(); const info = { tri: r.info.render.triangles, llamadas: r.info.render.calls };
const v = window as unknown as { cuadro: (t: number) => void; fps: number; info: unknown }; v.info = info;
v.cuadro = (t) => { const k = Math.floor(t * 12) / 12, e = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }; const a = e((k - .4) / .9), b = e((k - 2.4) / .9); pose((30 - 58 * a + 58 * b) * Math.PI / 180, Math.sin(Math.PI * a) * .08); mira(.20 - .42 * e((k - .25) / .4) + .42 * e((k - 2.25) / .4), .05); r.info.reset(); pinta(); };
if (q.get("anima")) { let n = 0, t0 = performance.now(); const vuelta = (t: number) => { v.cuadro((t / 1000) % 3.6); n++; if (t - t0 > 2000) { v.fps = n * 1000 / (t - t0); n = 0; t0 = t; } requestAnimationFrame(vuelta); }; requestAnimationFrame(vuelta); }
document.title = "listo";
