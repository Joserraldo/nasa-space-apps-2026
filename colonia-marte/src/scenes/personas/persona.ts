/** Loads one person and moves the real bones of the model from a pose. */
import { DetachedBindMode, Euler, Group, Mesh, Quaternion, SkinnedMesh, SphereGeometry, Vector2, Vector3, type Bone, type Material, type MeshStandardMaterial, type ShaderMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Caminante } from "./andar";
import { Ropa } from "./cuerpo";
import { Esqueleto } from "./esqueleto";
import { crearAmbiente, materialDe, materialTextura, type Ambiente, type Parte, type ParteTextura } from "./piel";

/** `exploradora`: "Space Adventure" by LowPolyBoy (CC BY 4.0), with a skeleton of our own. */
export type Quien = "nino" | "exploradora";
const RAIZ = "/models/personas/";
const PLIEGAN = new Set(["Campera", "Cargo", "Correa", "Cano", "Refuerzo", "Luna", "Punto"]);

export interface Persona { raiz: Group; mallas: SkinnedMesh[]; c: Caminante; huesos: Map<string, Bone>; luz: Ambiente; /** Where the eyes look, in fractions of the iris. */ ojos: Vector3; aplicar(dt: number): void; /** Holds the lids at a share of the blink, 0 open and 1 closed; for pictures. */ parpadear(k: number): void; /** What the mouth does: `abre` from 0 to 1, `ancho` from -1 (an O) to 1 (a smile). It goes there by itself, as lips do. */ boca: { abre: number; ancho: number; ceja: number }; /** The body as one flat colour, to be pressed on the ground; the curls are a ball, which casts the same shape. */ sombra(material: Material): { malla: Mesh; de: Mesh | null }[]; dispose(): void }

export async function cargarPersona(quien: Quien): Promise<Persona> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${RAIZ}${quien}.glb`);
  const mallas: SkinnedMesh[] = [], luz = crearAmbiente(), ojos = new Vector3(), cierra = { value: new Vector2() }, labios = { value: new Vector2() }, materiales: ShaderMaterial[] = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o instanceof SkinnedMesh) mallas.push(o); else if (o instanceof Mesh) o.visible = false; });
  if (!mallas.length) throw new Error(`person without skin: ${quien}`);
  const m = mallas[0]!;
  const bones = m.skeleton.bones, porNombre = new Map(bones.map((b) => [b.name, b]));
  const q0 = new Map<string, Quaternion>(), p0 = new Map<string, Vector3>();
  // The model is stored in its rest pose, so the bones themselves say where each joint is.
  for (const b of bones) {
    p0.set(b.name, b.getWorldPosition(new Vector3()));
    q0.set(b.name, b.getWorldQuaternion(new Quaternion()));
  }
  const orden: Bone[] = [];
  const bajar = (b: Bone) => { orden.push(b); for (const h of b.children) if (porNombre.has(h.name)) bajar(h as Bone); };
  for (const b of bones) if (!b.parent || !porNombre.has(b.parent.name)) bajar(b);
  const e = new Esqueleto(orden.map((b) => ({ nombre: b.name, padre: b.parent && porNombre.has(b.parent.name) ? b.parent.name : null, reposo: p0.get(b.name)! })));
  const c = new Caminante(e), raiz = new Group(), ropa = new Ropa(e, m.skeleton, c.pos, () => c.rumbo);
  for (const p of mallas) {
    // Only cloth folds: skin, curls and shoes give back the memory of folds they do not have.
    const pliegues = PLIEGAN.has((p.material as Material).name);
    const sigue = p.name === "NPiel" || (p.material as MeshStandardMaterial).name === "NPiel";
    if (!pliegues && !sigue) for (const n of ["_da", "_db", "_dc", "_na", "_nb", "_nc", "_suelto"]) p.geometry.deleteAttribute(n);
    const original = p.material as MeshStandardMaterial, parte = original.name as Parte, material = parte === "Lid" ? materialTextura("NPiel", null, luz, ropa.u, null, cierra, true) : /^N[A-Z]/.test(parte) ? materialTextura(original.name as ParteTextura, original.map, luz, ropa.u, original.normalMap, sigue && p.geometry.hasAttribute("_da") ? cierra : null, false, labios) : materialDe(parte, luz, ropa.u, pliegues && p.geometry.hasAttribute("_suelto"), ["Pestana", "Borde", "Agua"].includes(parte) ? cierra : null);
    if (parte === "Ojo") material.uniforms.uMira!.value = ojos;
    p.material = material;
    p.name = parte;
    p.frustumCulled = false;
    materiales.push(material);
  }
  raiz.add(gltf.scene);
  const cadera = porNombre.get("cadera")!, padreQ = new Quaternion(), padreInv = new Quaternion(), q = new Quaternion(), v = new Vector3();
  cadera.parent!.updateWorldMatrix(true, false);
  cadera.parent!.getWorldQuaternion(padreQ);
  const marco = cadera.parent!.matrixWorld.clone().invert();
  let parpadeo = 2.4, cerrado = 0, ojeada = 1.5;
  /** A blink as it is in life: the lid drops in under a tenth of a second, rests a moment, and comes up in twice that time, slower at the end. */
  const PARPADEO = .30, caida = (x: number) => { const u = 1 - x, s = (k: number) => k * k * (3 - 2 * k); return x <= 0 ? 0 : u < .27 ? s(u / .27) : u < .37 ? 1 : 1 - s(((u - .37) / .63) ** .78); };
  let fijo: number | null = null;
  const vista = new Vector3(), ahora = new Vector3(), bola = new SphereGeometry(1, 18, 12);
  const parpados = (["parpadoI", "parpadoD"] as const).map((n) => ({ b: porNombre.get(n)!, y: porNombre.get(n)!.position.clone() }));
  // Eyes that are balls turn by themselves, and their lids turn over them.
  const bolas = (["ojoI", "ojoD"] as const).filter((n) => porNombre.has(n)), gira = new Euler(0, 0, 0, "YXZ"), qg = new Quaternion();
  const mundo = orden.map(() => new Quaternion());
  // The jaw turns on its hinge, in front of the ear; the corners of the mouth slide with what is being said.
  const boca = { abre: 0, ancho: 0, ceja: 0 }, labio = { abre: 0, ancho: 0, ceja: 0 }, habla = porNombre.has("mandibula"), comisuras = (["comiI", "comiD"] as const).filter((n) => porNombre.has(n)).map((n) => ({ b: porNombre.get(n)!, s: n.endsWith("D") ? 1 : -1, p0: porNombre.get(n)!.position.clone(), q: q0.get("cabeza")!.clone().invert() }));
  const cejas = (["cejaI", "cejaD"] as const).filter((n) => porNombre.has(n)).map((n) => ({ b: porNombre.get(n)!, s: n.endsWith("D") ? 1 : -1, p0: porNombre.get(n)!.position.clone(), q: q0.get("cabeza")!.clone().invert() }));
  const persona: Persona = {
    raiz, mallas, c, huesos: porNombre, luz, ojos, boca,
    aplicar(dt) {
      if (habla) {
        const k = 1 - Math.exp(-dt * 22), cabeza = e.Q("cabeza");
        labio.abre += (boca.abre - labio.abre) * k;
        labio.ancho += (boca.ancho - labio.ancho) * k;
        labio.ceja += (boca.ceja - labio.ceja) * k * .6;
        for (const { b, s, p0, q: inv } of cejas) {
          e.Q(b.name).copy(cabeza).multiply(qg.setFromEuler(gira.set(0, 0, -s * labio.ceja * .10)));
          b.position.copy(v.set(0, labio.ceja * .0085, 0).applyQuaternion(inv)).add(p0);
        }
        e.Q("mandibula").copy(cabeza).multiply(qg.setFromEuler(gira.set(-labio.abre * .20, 0, 0)));
        // A smile and an `o`: the lips have a shape of their own for each, and between them all the vowels.
        labios.value.set(Math.max(0, labio.ancho), Math.max(0, -labio.ancho));
        for (const { b, s, p0, q: inv } of comisuras) {
          e.Q(b.name).copy(cabeza);
          b.position.copy(v.set(s * labio.ancho * .0045, labio.ancho > 0 ? labio.ancho * .0022 : 0, labio.ancho < 0 ? labio.ancho * .0035 : 0).applyQuaternion(inv)).add(p0);
        }
      }
      if (bolas.length) {
        const cabeza = e.Q("cabeza");
        qg.setFromEuler(gira.set(ojos.y * .75, -ojos.x * .75, 0));
        for (const n of bolas) e.Q(n).copy(cabeza).multiply(qg);
        // Lids go with the eyes: looking down they come down too.
        const kc = Math.max(fijo ?? caida(cerrado), Math.min(.42, Math.max(0, -ojos.y * 1.5) + Math.max(0, labio.ancho) * .13));
        cierra.value.set(kc, kc);
        for (const n of ["parpadoI", "parpadoD"]) e.Q(n).copy(cabeza);
      }
      ropa.seguir(dt);
      orden.forEach((b, i) => {
        const k = e.padre[i]!;
        mundo[i]!.copy(e.giro[i]!).multiply(q0.get(b.name)!);
        b.quaternion.copy(k < 0 ? padreInv.copy(padreQ).invert() : padreInv.copy(mundo[k]!).invert()).multiply(q.copy(mundo[i]!));
        if (k < 0) b.position.copy(v.copy(e.lugar[i]!).applyMatrix4(marco));
      });
      parpadeo -= dt;
      if (parpadeo < 0) { cerrado = 1; const al = ((c.pos.x * 7.3 + c.pos.z * 3.1 + performance.now() / 700) % 1 + 1) % 1; parpadeo = al > .86 ? .34 : 2.0 + al * 3.6; }      // now and then, two in a row
      cerrado = Math.max(0, cerrado - dt / PARPADEO);
      // Eyes arrive before the head: they cover what the neck still has to turn, plus the small jumps of a living look.
      ojeada -= dt;
      if (ojeada < 0) { ojeada = .7 + Math.random() * 2.2; const antes = vista.x; vista.set((Math.random() - .5) * .16, (Math.random() - .5) * .08, 0); if (Math.abs(vista.x - antes) > .085 && cerrado === 0 && Math.random() < .5) { cerrado = 1; parpadeo = 2 + Math.random() * 3; } }      // a long look aside is often made under a blink
      ahora.copy(c.mira).applyQuaternion(padreInv.copy(e.Q("cabeza")).invert());
      ojos.x += (Math.min(.38, Math.max(-.38, ahora.x * 1.3 + vista.x)) - ojos.x) * Math.min(1, dt * 22);
      ojos.y += (Math.min(.22, Math.max(-.22, ahora.y * .8 + vista.y)) - ojos.y) * Math.min(1, dt * 22);
      const k = Math.sin(Math.PI * cerrado);
      if (!bolas.length) for (const { b, y } of parpados) { b.scale.y = .10 + .90 * k; b.position.copy(y); b.translateY(.036 * (1 - k)); }
      raiz.position.copy(c.pos);
      raiz.rotation.y = c.rumbo;
    },
    parpadear(k) { fijo = k; persona.aplicar(0); fijo = null; parpadeo = 9; },
    sombra(material) {
      const pelo = new Mesh(bola, material);
      pelo.scale.setScalar(quien === "exploradora" ? .122 : .150);
      pelo.position.copy(p0.get("pelo")!).sub(p0.get("cabeza")!).applyQuaternion(padreInv.copy(q0.get("cabeza")!).invert());
      pelo.visible = false;
      porNombre.get("cabeza")!.add(pelo);
      const s = new Mesh(bola, material);
      return [{ malla: s, de: pelo }, ...mallas.filter((x) => ["Piel", "Tela", "Pantalon", "Bota", "NPiel", "NTela", "NZapato", "Mano", "Campera", "Cargo", "Mochila"].includes(x.name)).map((x) => {
        const k = new SkinnedMesh(x.geometry, material);
        k.bindMode = DetachedBindMode;
        k.bind(x.skeleton, x.bindMatrix);
        return { malla: k as Mesh, de: null };
      })];
    },
    dispose() { bola.dispose(); for (const p of mallas) p.geometry.dispose(); for (const x of materiales) x.dispose(); m.skeleton.dispose(); },
  };
  return persona;
}
