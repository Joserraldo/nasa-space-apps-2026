/** Loads one person and moves the real bones of the model from a pose. */
import { DetachedBindMode, Euler, Group, Mesh, Quaternion, SkinnedMesh, SphereGeometry, Vector2, Vector3, type Bone, type Material, type MeshStandardMaterial, type ShaderMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Caminante } from "./andar";
import { Ropa } from "./cuerpo";
import { alzar, Gestos, type Animo, type Ceja } from "./expresion";
import { Esqueleto } from "./esqueleto";
import { CONTRA_EL_VIDRIO, crearCasco, vestir, type Casco, type Traje } from "./traje";
import { crearAmbiente, materialDe, materialTextura, type Ambiente, type Cejas, type Parte, type ParteTextura } from "./piel";

/** `exploradora`: "Space Adventure" by LowPolyBoy (CC BY 4.0), with a skeleton of our own. */
export type Quien = "nino" | "exploradora";
const RAIZ = "/models/personas/";
/** Too small, or inside the head: everything else throws a shadow, also what is added later. */
const SIN_SOMBRA = new Set(["NOjo", "Ojo", "Lid", "Borde", "Pestana", "Ceja", "CejaViva", "Diente", "Lengua", "Luz", "Luna", "Punto"]);
const PLIEGAN = new Set(["Campera", "Cargo", "Correa", "Cano", "Refuerzo", "Luna", "Punto"]);

export interface Persona { /** Where her helmet is, for the curls that touch it; in her own frame. */ casco: Casco | null; raiz: Group; mallas: SkinnedMesh[]; c: Caminante; huesos: Map<string, Bone>; luz: Ambiente; /** Where the eyes look, in fractions of the iris. */ ojos: Vector3; aplicar(dt: number): void; /** The mood of the whole face; `yaMismo` for pictures. */ animar(a: Animo, yaMismo?: boolean): void; /** Holds the lids at a share of the blink, 0 open and 1 closed; for pictures. */ parpadear(k: number): void; /** What the mouth does: `abre` from 0 to 1, `ancho` from -1 (an O) to 1 (a smile). It goes there by itself, as lips do. */ boca: { abre: number; ancho: number; ceja: number }; /** The body as one flat colour, to be pressed on the ground; the curls are a ball, which casts the same shape. */ sombra(material: Material): { malla: Mesh; de: Mesh | null }[]; dispose(): void }

/** `traje`: with helmet and gloves, to go outside. */
export async function cargarPersona(quien: Quien, { traje = false } = {}): Promise<Persona> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${RAIZ}${quien}.glb`);
  const mallas: SkinnedMesh[] = [], luz = crearAmbiente(), ojos = new Vector3(), cierra = { value: new Vector2() }, labios = { value: new Vector3() }, asombro = { value: 0 }, cejasVivas: Cejas = { uCejaI: { value: new Vector3() }, uCejaD: { value: new Vector3() }, uFrunce: { value: 0 } }, gestos = new Gestos(), materiales: ShaderMaterial[] = [];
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
    if (!pliegues && !sigue && (p.material as Material).name !== "CejaViva") for (const n of ["_da", "_db", "_dc", "_na", "_nb", "_nc", "_suelto", "_pena"]) p.geometry.deleteAttribute(n);
    if (!sigue) for (const n of ["_pena", "_sor", "_nsor"]) p.geometry.deleteAttribute(n);
    const original = p.material as MeshStandardMaterial, parte = original.name as Parte, material = parte === "Lid" ? materialTextura("NPiel", null, luz, ropa.u, null, cierra, true, labios, asombro) : /^N[A-Z]/.test(parte) ? materialTextura(original.name as ParteTextura, original.map, luz, ropa.u, original.normalMap, sigue && p.geometry.hasAttribute("_da") ? cierra : null, false, labios, asombro) : materialDe(parte, luz, ropa.u, pliegues && p.geometry.hasAttribute("_suelto"), ["Pestana", "Borde", "Agua"].includes(parte) ? cierra : null, parte === "CejaViva" ? cejasVivas : null, labios, asombro);
    if (parte === "Ojo") material.uniforms.uMira!.value = ojos;
    p.material = material;
    p.name = parte;
    p.frustumCulled = false;
    materiales.push(material);
  }
  raiz.add(gltf.scene);
  let puesto: Traje | null = null;
  const casco = traje ? crearCasco() : null;
  if (casco) {
    for (const p of mallas) if (p.name === "Pelo") { const h = p.material as ShaderMaterial; Object.assign(h.uniforms, casco); h.vertexShader = h.vertexShader.replace("void main() {", "uniform vec3 uCascoC; uniform vec4 uCascoQ; uniform float uCascoS;\nvoid main() {").replace("  vN = normalize(mat3(modelMatrix) * cN);", `${CONTRA_EL_VIDRIO}\n  vN = normalize(mat3(modelMatrix) * cN);`); }
    puesto = await vestir(m, mallas, e, luz, ropa.u, casco, raiz);
    mallas.push(...puesto.mallas);
    c.casco = 1;
  }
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
  const boca = { abre: 0, ancho: 0, ceja: 0 }, labio = { abre: 0, ancho: 0, ceja: 0 }, habla = porNombre.has("mandibula");
  const cejas = (["cejaI", "cejaD"] as const).filter((n) => porNombre.has(n)).map((n) => ({ b: porNombre.get(n)!, s: n.endsWith("D") ? 1 : -1, p0: porNombre.get(n)!.position.clone(), q: q0.get("cabeza")!.clone().invert() }));
  const persona: Persona = {
    casco,
    raiz, mallas, c, huesos: porNombre, luz, ojos, boca,
    aplicar(dt) {
      if (habla) {
        const k = 1 - Math.exp(-dt * 22), cabeza = e.Q("cabeza");
        gestos.paso(dt);
        // Speaking, the words give the shape of the lips and the mood only colours it.
        const dice = Math.min(1, boca.abre * 4 + Math.abs(boca.ancho) * 2);
        labio.abre += (Math.max(boca.abre, gestos.abre * (1 - dice)) - labio.abre) * k;
        labio.ancho += (boca.ancho + gestos.sonrie * (1 - .65 * dice) - labio.ancho) * k;
        labio.ceja += (boca.ceja - labio.ceja) * k * .6;
        // The word that matters lifts the brows, and a blink takes them down a hair.
        const alza = labio.ceja, guino = caida(cerrado) * .10;
        const pon = (u: Vector3, c: Ceja) => u.fromArray(alzar(c, alza)).subScalar(guino);
        pon(cejasVivas.uCejaI.value, gestos.izquierda);
        pon(cejasVivas.uCejaD.value, gestos.derecha);
        cejasVivas.uFrunce.value = gestos.frunce;
        for (const { b, s, p0, q: inv } of cejas) {
          e.Q(b.name).copy(cabeza).multiply(qg.setFromEuler(gira.set(0, 0, -s * labio.ceja * .10)));
          b.position.copy(v.set(0, labio.ceja * .0085, 0).applyQuaternion(inv)).add(p0);
        }
        e.Q("mandibula").copy(cabeza).multiply(qg.setFromEuler(gira.set(-labio.abre * .20, 0, 0)));
        // A smile and an `o`: the lips have a shape of their own for each, and between them all the vowels.
        // A mood below zero takes the corners down; an `o` is another thing, and only words ask for it.
        const pena = Math.min(0, gestos.sonrie) * (1 - dice);
        const oh = gestos.redonda * (1 - dice);
        asombro.value = gestos.asombro * (1 - dice);
        const redonda = Math.min(1.1, Math.max(0, -(labio.ancho - pena)) + oh);
        // The wider an O opens, the lower its corners: half as much as the lip, spoken or surprised. That makes it an oval, and not a smile.
        labios.value.set(Math.max(0, labio.ancho), redonda, -pena + .52 * labio.abre * Math.min(1, redonda));
        for (const n of ["comiI", "comiD"]) if (porNombre.has(n)) e.Q(n).copy(cabeza);
      }
      if (bolas.length) {
        const cabeza = e.Q("cabeza");
        qg.setFromEuler(gira.set(ojos.y * .75, -ojos.x * .75, 0));
        for (const n of bolas) e.Q(n).copy(cabeza).multiply(qg);
        // Lids go with the eyes: looking down they come down too.
        const kc = Math.max((fijo ?? caida(cerrado)) || -.22, Math.min(.42, Math.max(0, -ojos.y * 1.5) + Math.max(0, labio.ancho) * .13 + gestos.parpado));
        cierra.value.set(kc, kc);
        for (const n of ["parpadoI", "parpadoD"]) e.Q(n).copy(cabeza);
      }
      ropa.seguir(dt);
      puesto?.seguir();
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
    animar(a, yaMismo) { gestos.poner(a, yaMismo); },
    parpadear(k) { fijo = k; persona.aplicar(0); fijo = null; parpadeo = 9; },
    sombra(material) {
      const pelo = new Mesh(bola, material);
      pelo.scale.setScalar(quien === "exploradora" ? .122 : .150);
      pelo.position.copy(p0.get("pelo")!).sub(p0.get("cabeza")!).applyQuaternion(padreInv.copy(q0.get("cabeza")!).invert());
      pelo.visible = false;
      porNombre.get("cabeza")!.add(pelo);
      const s = new Mesh(bola, material);
      return [{ malla: s, de: pelo }, ...mallas.filter((x) => x.visible && !SIN_SOMBRA.has(x.name)).map((x) => {
        const k = new SkinnedMesh(x.geometry, material);
        k.bindMode = DetachedBindMode;
        k.bind(x.skeleton, x.bindMatrix);
        return { malla: k as Mesh, de: null };
      })];
    },
    dispose() { bola.dispose(); puesto?.dispose(); for (const p of mallas) p.geometry.dispose(); for (const x of materiales) x.dispose(); m.skeleton.dispose(); },
  };
  return persona;
}
