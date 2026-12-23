/** Movement bench: the same moments of a gesture, side by side, so weight and contact can be judged frame by frame. */
import { AmbientLight, Color, DirectionalLight, GridHelper, HemisphereLight, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer } from "three";
import { cargarPersona, type Quien } from "../../src/scenes/personas/persona";
const q = new URLSearchParams(location.search), W = +(q.get("w") ?? 300), H = +(q.get("h") ?? 420), N = +(q.get("n") ?? 12), cada = +(q.get("cada") ?? .1), v = +(q.get("v") ?? .85), desde = +(q.get("desde") ?? 2), vista = q.get("vista") ?? "lado", col = +(q.get("col") ?? 6);
const p = await cargarPersona((q.get("quien") ?? "nino") as Quien), r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * col, H * Math.ceil(N / col)); r.shadowMap.enabled = true; r.autoClear = false; document.body.append(r.domElement);
const s = new Scene(); s.background = new Color("#8d6a78"); const sol = new DirectionalLight("#ffd9b8", 2.6); sol.position.set(2.2, 4, 1.6); sol.castShadow = true; s.add(sol, new HemisphereLight("#c9b6ff", "#7a4a3a", 1.5), new AmbientLight("#fff", .25));
const piso = new Mesh(new PlaneGeometry(60, 60), new MeshStandardMaterial({ color: "#a87a70" })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; const g = new GridHelper(60, 240, 0x5a3340, 0x7a4c54); g.position.y = .002; s.add(piso, g, p.raiz);
const cam = new PerspectiveCamera(26, W / H, .1, 100), dt = 1 / 120; let t = 0; const alto = p.c.e.R("cabeza").y * 1.25;
const guion = (t: number) => { const parar = +(q.get("parar") ?? 99), salta = +(q.get("salta") ?? 99); if (t >= salta && t - dt < salta) p.c.saltar(); return new Vector3(0, 0, t > .5 && t < parar ? -v : 0); };
const paso = () => { t += dt; if (q.get("lleva") !== "no") p.c.manos.D = p.c.llevar(); p.c.avanzar(dt, guion(t)); p.aplicar(dt); };
while (t < desde) paso();
r.clear();
for (let i = 0; i < N; i++) {
  const c = p.c.pos, y = alto * .52;
  if (vista === "lado") cam.position.set(c.x + 4.4, y, c.z); else if (vista === "atras") cam.position.set(c.x + .6, y + .5, c.z + 4.2); else if (vista === "frente") cam.position.set(c.x + 1.1, y + .15, c.z - 3.6); else cam.position.set(c.x + 2.6, y + .4, c.z - 3.0);
  if (q.get("zoom")) { cam.fov = +q.get("zoom")!; cam.updateProjectionMatrix(); }
  cam.lookAt(c.x + +(q.get("mx") ?? 0), +(q.get("my") ?? y), c.z); sol.target.position.copy(c); sol.position.set(c.x + 2.2, 4, c.z + 1.6); sol.target.updateMatrixWorld();
  r.setViewport((i % col) * W, (Math.ceil(N / col) - 1 - Math.floor(i / col)) * H, W, H); r.setScissor((i % col) * W, (Math.ceil(N / col) - 1 - Math.floor(i / col)) * H, W, H); r.setScissorTest(true); r.clear(); r.render(s, cam);
  const fin = t + cada; while (t < fin) paso();
}
document.title = "listo";
