/** The boy standing: ?vistas=frente,tres,lado,atras,cara,mano &w &h */
import { Color, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";
import { cargarPersona } from "../../src/scenes/personas/persona";
const q = new URLSearchParams(location.search), W = +(q.get("w") ?? 450), H = +(q.get("h") ?? 800), V = (q.get("vistas") ?? "frente,tres,lado,atras").split(",");
const p = await cargarPersona((q.get("quien") as "nino" | null) ?? "exploradora"), r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * V.length, H); r.setScissorTest(true); document.body.append(r.domElement); const s = new Scene(); s.background = new Color("#6d5580"); s.add(p.raiz);
if (q.get("reposo") !== "si") { for (let i = 0; i < 90; i++) { p.c.avanzar(1 / 60, new Vector3()); p.aplicar(1 / 60); } }
const h = p.c.palma("D"), M = (x: number, y: number, z: number) => new Vector3(h.x + x, h.y + y, h.z + z);
const C: Record<string, [Vector3, Vector3, number]> = { frente: [new Vector3(.0, .85, -4.2), new Vector3(0, .64, 0), 20], tres: [new Vector3(-2.7, 1.0, -3.2), new Vector3(0, .64, 0), 20], lado: [new Vector3(4.2, .8, 0), new Vector3(0, .64, 0), 20], atras: [new Vector3(1.4, 1.0, 4.0), new Vector3(0, .64, 0), 20], cara: [new Vector3(-.75, 1.20, -1.25), new Vector3(0, 1.12, 0), 17], espalda: [new Vector3(2.0, .8, 1.6), new Vector3(0, .66, 0), 13], mano: [M(1.2, .1, -.3), M(0, 0, 0), 9], dorso: [M(.35, .1, -1.2), M(0, 0, 0), 9], nuca: [new Vector3(.5, 1.05, 1.5), new Vector3(0, .95, 0), 13], perfil: [new Vector3(1.6, 1.0, 0), new Vector3(0, .95, 0), 13], garganta: [new Vector3(-.4, .9, -1.55), new Vector3(0, .95, 0), 13] };
V.forEach((v, i) => { const [a, b, f] = C[v]!, c = new PerspectiveCamera(f, W / H, .05, 50); c.position.copy(a); c.lookAt(b); r.setViewport(i * W, 0, W, H); r.setScissor(i * W, 0, W, H); r.render(s, c); });
(window as unknown as { info: unknown }).info = r.info.render.triangles; document.title = "listo";
