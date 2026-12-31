/**
 * What the explorer puts on to go out: gloves instead of bare hands, and a clear helmet shut on the ring of her collar. Both are carried by her own bones.
 * Modelled after NASA's pressure bubble and EVA glove in `traje.py`; the glass is worked out here, because it shows the place she is in.
 */
import { cargarLamina } from "../lamina";
import { BufferAttribute, Color, Matrix4, Mesh, Quaternion, ShaderMaterial, SkinnedMesh, SphereGeometry, SRGBColorSpace, Vector3, DoubleSide, type BufferGeometry, type InterleavedBufferAttribute, type Object3D, type Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Cuerpo } from "./cuerpo";
import type { Esqueleto } from "./esqueleto";
import { materialTextura, type Ambiente } from "./piel";

/** The bubble at rest, in metres of the person: middle, and half its width, height above, height below and depth. */
export const BURBUJA = { x: 0, y: 1.012, z: .0215, ancho: .178, arriba: .150, abajo: .175, fondo: .172 } as const;
const BORDE = .898;
/** Where the helmet is now: it goes with the chest, not with the head, so she turns her head inside it. */
export const crearCasco = () => ({ uCascoC: { value: new Vector3() }, uCascoQ: { value: new Quaternion() }, /** 0 with the helmet on; 1 lifted right over her head, when only what is still inside it gives way; 2 away from it. */ uCascoS: { value: 0 } });
export type Casco = ReturnType<typeof crearCasco>;
/** Curls that reach the glass flatten against it. For the vertex stage, once `cP` is where the bones take it. */
export const CONTRA_EL_VIDRIO = /* glsl */`
  { vec3 h0 = gira(vec4(-uCascoQ.xyz, uCascoQ.w), cP - uCascoC), ax = vec3(${BURBUJA.ancho}, h0.y > 0.0 ? ${BURBUJA.arriba.toFixed(3)} : ${BURBUJA.abajo}, ${BURBUJA.fondo}); float l = length(h0 / ax);
    float cede = uCascoS < 0.5 ? 1.0 : l < 1.5 ? smoothstep(-0.165, -0.114, h0.y) * clamp(2.0 - uCascoS, 0.0, 1.0) : 0.0;
    if (l > 0.86 && cede > 0.0) cP = mix(cP, uCascoC + gira(uCascoQ, h0 * (0.86 + 0.09 * (1.0 - exp((0.86 - l) / 0.09))) / l), cede); }`;

const VIDRIO = {
  vertexShader: /* glsl */`varying vec3 vN, vW, vP; void main() { vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  fragmentShader: /* glsl */`
    varying vec3 vN, vW, vP; uniform vec3 uSol, uHorizonte, uAlto, uSuelo, sol;
    float hc(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    float nu(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hc(i), hc(i + vec3(1,0,0)), f.x), mix(hc(i + vec3(0,1,0)), hc(i + vec3(1,1,0)), f.x), f.y), mix(mix(hc(i + vec3(0,0,1)), hc(i + vec3(1,0,1)), f.x), mix(hc(i + vec3(0,1,1)), hc(i + vec3(1,1,1)), f.x), f.y), f.z); }
    /** The place, seen in the glass: sky, a broken line of hills and the sand. */
    vec3 lugar(vec3 r) {
      float a = atan(r.x, r.z), cerro = 0.035 + 0.075 * nu(vec3(a * 3.0, 2.0, 1.0)) + 0.02 * nu(vec3(a * 13.0, 5.0, 1.0)), f = max(fwidth(r.y), 0.01);
      vec3 c = mix(uHorizonte, uAlto, smoothstep(0.0, 0.7, r.y)) + sol * 0.30 * exp(-pow(length(r - uSol) / 0.22, 2.0));
      c = mix(mix(uSuelo, uHorizonte, 0.45), c, smoothstep(cerro - f, cerro + f, r.y)); return mix(uSuelo * mix(0.55, 0.95, smoothstep(-1.0, -0.05, r.y)), c, smoothstep(-0.02 - f, 0.0 + f, r.y));
    }
    void main() {
      vec3 V = normalize(cameraPosition - vW), N = normalize(vN); float cara = dot(N, V), fuera = step(0.0, cara); if (cara < 0.0) N = -N;
      float c = abs(cara), F = 0.035 + 0.965 * pow(1.0 - c, 5.0); F = 2.0 * F / (1.0 + F) * mix(0.45, 1.0, fuera);          // the wall has two faces, and the far one is seen through the near one
      vec3 R = reflect(-V, N); float s = max(dot(R, uSol), 0.0), brilla = (smoothstep(0.9984, 0.9997, s) * 0.95 + pow(s, 700.0) * 0.45 + pow(s, 60.0) * 0.13) * mix(0.30, 1.0, fuera);
      vec3 luz = lugar(R); float a = clamp(F * 0.92, 0.0, 0.85);
      // Fine dust: it lies on the crown and gathers over the seal, thicker where the wind left it, and lights up against the Sun.
      float alto = smoothstep(0.62, 1.0, normalize(vP).y), bajo = 1.0 - smoothstep(${(BORDE - BURBUJA.y).toFixed(3)}, ${(BORDE - BURBUJA.y + .055).toFixed(3)}, vP.y), mancha = smoothstep(0.40, 0.75, nu(vP * 38.0)), grano = smoothstep(0.72, 0.95, nu(vP * 900.0));
      float polvo = fuera * (0.16 * alto * mancha + 0.40 * bajo * (0.35 + 0.65 * mancha) + 0.10 * grano * (alto + bajo + 0.25)); vec3 cp = mix(uSuelo, uHorizonte, 0.35) * (0.55 + 0.6 * smoothstep(-0.2, 0.8, dot(N, uSol)));
      float t = 1.0 - (1.0 - a) * (1.0 - polvo) * (1.0 - min(brilla, 1.0)); vec3 col = mix(mix(luz, cp, polvo / max(polvo + a, 1e-4)), vec3(1.0, 0.985, 0.95), min(brilla, 1.0) / max(t, 1e-4) * step(1e-4, t));
      gl_FragColor = vec4(min(col, 1.2), t);
      #include <colorspace_fragment>
    }`,
};

export interface Traje { mallas: SkinnedMesh[]; vidrio: Mesh; /** After the pose, each frame. */ seguir(): void; dispose(): void }
const mano = (n: string) => n === "manoI" || n === "giroI";

/** Loads the suit and binds it to the bones of `m`. `cuelga` holds what is not skin: the glass. */
export async function vestir(m: SkinnedMesh, otras: readonly SkinnedMesh[], e: Esqueleto, luz: Ambiente, cuerpo: Cuerpo, casco: Casco, cuelga: Object3D, base = "/models/personas/traje"): Promise<Traje> {
  const [g, color, relieve] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}.glb`), cargarLamina(`${base}-color.webp`), cargarLamina(`${base}-relieve.webp`)]) as [Awaited<ReturnType<GLTFLoader["loadAsync"]>>, Texture, Texture];
  color.colorSpace = SRGBColorSpace; color.flipY = relieve.flipY = false; color.anisotropy = 8;
  const alReposo = new Matrix4().copy(cuerpo.uReposo.value).invert(), material = materialTextura("NTraje", color, luz, cuerpo, relieve), mallas: SkinnedMesh[] = [];
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const q = o.geometry as BufferGeometry, n = q.getAttribute("position").count, tono = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) tono[i * 4 + 3] = 1;
    q.applyMatrix4(o.matrixWorld).applyMatrix4(alReposo);                                  // stored as the body is, so that one shader serves both
    q.setAttribute("skinIndex", q.getAttribute("_hi")); q.setAttribute("skinWeight", q.getAttribute("_hw")); q.setAttribute("_tono", new BufferAttribute(tono, 4)); q.deleteAttribute("_hi"); q.deleteAttribute("_hw");
    const s = new SkinnedMesh(q, material); s.bind(m.skeleton, m.bindMatrix); s.name = o.name; s.frustumCulled = false; m.parent!.add(s); mallas.push(s);
  });
  for (const x of otras) if (x.name === "Mano") x.visible = false;
  // The watch goes over the glove, as astronauts wear it: a little up the arm and as much wider as the gauntlet is thick.
  const w0 = e.R("manoI"), eje = new Vector3().copy(w0).sub(e.R("anteI")).normalize(), v = new Vector3(), r = new Vector3(), idx = new Set(m.skeleton.bones.flatMap((b, i) => mano(b.name) ? [i] : []));
  for (const x of otras) if (x.name === "Refuerzo" || x.name === "Luz") {
    const p = x.geometry.getAttribute("position") as BufferAttribute | InterleavedBufferAttribute, k = x.geometry.getAttribute("skinIndex"), w = x.geometry.getAttribute("skinWeight"), nueva = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      let suyo = 0; for (let c = 0; c < 4; c++) if (idx.has(Math.round(k.getComponent(i, c)))) suyo += w.getComponent(i, c);
      v.fromBufferAttribute(p, i);
      if (suyo > .3) { v.applyMatrix4(cuerpo.uReposo.value).sub(w0); const a = v.dot(eje); r.copy(v).addScaledVector(eje, -a); const l = r.length(); v.copy(eje).multiplyScalar(a - .0215).addScaledVector(r, (l + .0125) / l).add(w0).applyMatrix4(alReposo); }
      v.toArray(nueva, i * 3);
    }
    x.geometry.setAttribute("position", new BufferAttribute(nueva, 3));
  }
  // The bubble, open where it enters the seal.
  const B = BURBUJA, bola = new SphereGeometry(1, 72, 48, 0, Math.PI * 2, 0, Math.acos((BORDE - B.y) / B.abajo)), p = bola.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * B.ancho, p.getY(i) * (p.getY(i) > 0 ? B.arriba : B.abajo), p.getZ(i) * B.fondo);
  bola.computeVertexNormals();
  const vm = new ShaderMaterial({ ...VIDRIO, transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uSol: luz.uSol, sol: luz.sol, uHorizonte: { value: new Color("#e6b88f") }, uAlto: { value: new Color("#b98374") }, uSuelo: { value: new Color("#a8653f") } } }), vidrio = new Mesh(bola, vm);
  vidrio.frustumCulled = false; vidrio.renderOrder = 20; cuelga.add(vidrio);
  const c0 = new Vector3(B.x, B.y, B.z), a = new Vector3(), b = new Vector3();
  return {
    mallas, vidrio,
    seguir() {
      a.copy(c0).sub(e.R("pecho")).applyQuaternion(e.Q("pecho")).add(e.P("pecho")); b.copy(c0).sub(e.R("cuello")).applyQuaternion(e.Q("cuello")).add(e.P("cuello"));
      casco.uCascoS.value = 0; casco.uCascoC.value.copy(a).lerp(b, .2); casco.uCascoQ.value.copy(e.Q("pecho")).slerp(e.Q("cuello"), .2); vidrio.position.copy(casco.uCascoC.value); vidrio.quaternion.copy(casco.uCascoQ.value);
    },
    dispose() { for (const x of mallas) x.geometry.dispose(); material.dispose(); color.dispose(); relieve.dispose(); bola.dispose(); vm.dispose(); },
  };
}
