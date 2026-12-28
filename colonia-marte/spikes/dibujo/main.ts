/** Bench for the drawn finish. ?giro=<degrees> &sol=<degrees> &mira=x,y &modo=masas|lineas|final &w &h ; ?anima=1 turns the head, holding each drawing for two frames. */
import { Color, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer, Group, MeshBasicMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { comun, entintar, ojo, pintura, trazos } from "./dibujo";
const q = new URLSearchParams(location.search), num = (k: string, d: number) => +(q.get(k) ?? d), W = num("w", 900), H = num("h", 900), modo = q.get("modo") ?? "final";
const r = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(num("dpr", 1)); r.setSize(W, H); document.body.append(r.domElement); comun.uRes.value.set(W, H);
const s = new Scene(), cam = new PerspectiveCamera(24, W / H, .05, 20), cabeza = new Group(), torso = new Group(); s.add(cabeza, torso);
const g = await new GLTFLoader().loadAsync(new URL("./cabeza.glb", import.meta.url).href), ojos: ShaderMaterial[] = [];
const piel = { luz: "#f0ab78", medio: "#d5835a", sombra: "#a4565a", contra: "#ffd3a0", mancha: "#e06c52", labio: "#cf6552" };
const masas: Record<string, () => ShaderMaterial> = { Piel: () => pintura({ ...piel, pincel: .42, peso: .8 }, .03), Cuello: () => pintura({ ...piel, pincel: .35 }, .03), Pelo: () => pintura({ luz: "#6d3a35", medio: "#43222e", sombra: "#2a1529", contra: "#f0935f", pincel: 1.3, peso: .5 }, .05), Ropa: () => pintura({ luz: "#8f7be0", medio: "#6a55bd", sombra: "#43347f", contra: "#ffb38f" }), Ropa2: () => pintura({ luz: "#8a74dc", medio: "#6450b6", sombra: "#3d2f78", contra: "#ffb38f", pincel: 1.0 }, .05) };
const mallas: Mesh[] = []; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if ((o as Mesh).isMesh) mallas.push(o as Mesh); });
for (const m of mallas) {
  const n = ((m.material as { name: string }).name || m.name); m.geometry.applyMatrix4(m.matrixWorld); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1);
  if (masas[n]) { m.material = modo === "lineas" ? new MeshBasicMaterial({ color: n === "Piel" || n === "Cuello" ? "#8b8790" : n === "Pelo" ? "#0d0a10" : "#55505c" }) : masas[n](); if (modo !== "masas") entintar(m, n === "Pelo" ? 3 : 2.4, modo === "lineas" ? "#a4ff9a" : n === "Piel" || n === "Cuello" ? "#4a1f33" : "#21102a"); }
  else if (n.startsWith("Trazos")) { m.visible = modo !== "masas"; m.material = trazos(modo === "lineas" ? Array(7).fill("#a4ff9a") : ["#331527", "#3a1a26", "#1d0e1f", "#a4604a", "#2a1529", "#382a70", "#ff8a5c"]); }
  else { const o = ojo("#fff3e6", "#8a4a24", "#35161c", "#170a14"); ojos.push(o); m.material = o; }
  (n.includes("Ropa") ? torso : cabeza).add(m);
}
/* painted backdrop: a window of light and quiet dark shapes */
const fondo = new Mesh(new PlaneGeometry(4, 4), new ShaderMaterial({ uniforms: { ...comun }, vertexShader: "varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: /* glsl */`varying vec2 v; uniform float uHerv; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ float b = (n(vec2(v.x*5.+v.y*9., v.y*46.-v.x*14.))-.5)*.10+(n(v*4.)-.5)*.12; vec3 c = mix(vec3(.016,.006,.024), vec3(.055,.020,.062), smoothstep(-.7,.5,v.y+b)); float w = smoothstep(.02,.045,v.x-.06+b*.16)*smoothstep(.02,.045,.52-v.x+b*.16); vec3 l = mix(vec3(.86,.30,.11), vec3(1.,.68,.36), smoothstep(-.35,.55,v.y+b)); c = mix(c, l, w); c = mix(c, vec3(.10,.026,.050), w*smoothstep(.03,-.03,v.y+.17+.05*sin(v.x*17.)+b*.5)); c += vec3(.20,.062,.040)*exp(-pow(max(0., abs(v.x-.29)-.23)*5.2, 1.))*(1.-w)*.9; gl_FragColor = vec4(c,1.); 
  #include <colorspace_fragment>
  }` })); fondo.position.set(0, .06, -.9); fondo.visible = modo !== "lineas"; s.add(fondo); s.background = new Color("#17141b");
const pose = (giro: number, cabeceo = 0) => { cabeza.rotation.set(cabeceo, giro, 0); torso.rotation.y = giro * .25; const cu = cabeza.children.find((m) => (m as Mesh).name === "Cuello"); if (cu) cu.rotation.set(0, 0, 0); };
const luz = (a: number) => comun.uSol.value.set(Math.sin(a), .62, Math.cos(a)).normalize(); luz(num("sol", -30) * Math.PI / 180); const mira = (q.get("mira") ?? "0,0").split(",").map(Number); ojos.forEach((o) => (o.uniforms.uMira.value as Vector2).set(mira[0], mira[1]));
const d = num("dist", 1.02), ay = num("alto", .045); cam.position.set(num("cx", 0) * d, ay + .03, d); cam.lookAt(num("mx", .0), ay, 0); pose(num("giro", 0) * Math.PI / 180, num("cab", 0) * Math.PI / 180);
const pinta = () => r.render(s, cam); pinta();
/* one drawing every two frames of film: poses held at 12 per second, as in drawn animation */
(window as unknown as { cuadro: (t: number) => void }).cuadro = (t) => { const k = Math.floor(t * 12) / 12, e = (x: number) => x * x * (3 - 2 * x), f = Math.min(1, Math.max(0, (k - .4) / .9)), b = Math.min(1, Math.max(0, (k - 2.2) / 1)); pose((-38 + 80 * e(f) - 42 * e(b)) * Math.PI / 180, Math.sin(Math.PI * f) * .10); ojos.forEach((o) => (o.uniforms.uMira.value as Vector2).set(k < .4 ? .25 * Math.min(1, k * 6) : k < 2.0 ? .25 * (1 - f) : -.28 * Math.min(1, (k - 2) * 6) * (1 - b), 0)); comun.uHerv.value = (Math.floor(t * 6) % 3) * .004; pinta(); };
if (q.get("anima")) { let n = 0, t0 = performance.now(); const v = (t: number) => { (window as unknown as { cuadro: (t: number) => void }).cuadro((t / 1000) % 3.6); n++; if (t - t0 > 2000) { (window as unknown as { fps: number }).fps = n * 1000 / (t - t0); n = 0; t0 = t; } requestAnimationFrame(v); }; requestAnimationFrame(v); }
(window as unknown as { info: unknown }).info = { tri: r.info.render.triangles, llamadas: r.info.render.calls }; document.title = "listo";
