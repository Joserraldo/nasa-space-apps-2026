/**
 * The arrival (Sol 1). First the hangar, seen from its balcony; then the greenhouse, a module of its own.
 * Light and materials are baked in Blender (hangar.py, invernadero.py); here things move, and they move with weight.
 */
import { cargarLamina, subirLaminas } from "../lamina";
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, EqualStencilFunc, Group, IcosahedronGeometry, IncrementStencilOp, InstancedMesh, KeepStencilOp, Matrix4, Mesh,
  MeshBasicMaterial, NoToneMapping, PerspectiveCamera, Plane, PlaneGeometry, Points, PointsMaterial, Quaternion, RingGeometry, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
  type Material, type Texture,
} from "three";
import { cargarPersona } from "../personas/persona";
import { encima, Seguidora } from "../personas/seguir";
import { ALTO_AGARRE, anguloLlave, FIN_GIRO, llaveMano, plantarMano, SUELTA, TOCA, type Gesto, type V3 } from "./brazo";
import { GRAVEDAD, mover, pendulo, resorte, type Grano, type Resorte } from "./fisica";
import { BARANDA, COMPUERTA, COSA_IDS, COSAS, EJE, ENTRADA, INICIO, ladoDe, LUGARES, mezcla, type CosaId, type Lugar, type LugarId } from "./recorrido";
import { alLugar, CLIMAS, crearUniformes, ponerClima, Ritmo, Tinta } from "./ilustracion";
import { crearSuperficie } from "./superficie";
import { cargarSitio, grano, lienzoRadial, soltarSitios, type Recursos, type Sitio } from "./recursos";

let deck: Promise<Texture> | null = null;
/** The hangar opens the scene; the greenhouse follows while the child looks around. */
export function cargarLlegada() {
  deck ??= cargarLamina("/models/llegada/hangar-piso.webp", true);
  deck.catch(() => { deck = null; });
  return Promise.all([cargarSitio("hangar"), deck]);
}

/** Joints measured in the Blender scenes (same body in both places). */
const PIVOTES = {
  Brote: [-.29, .745, 2.89],
  Rover: [-6.4, -6, -20.6], Carga: [4.5, 2.76, -32.5], TamborA: [3.8123, -6.33, -17.2782], TamborB: [6.9877, -6.33, -17.9218],
  Lampara: [-.33, 3.18, 1.8], Llave: [-1.42, .98, 1.6],
} as const satisfies Record<string, readonly [number, number, number]>;
/** Heading of the parked rover and of the digger (radians, about the vertical). */
const RUMBO_ROVER = .62, RUMBO_ROBOT = .20;
/** Hook to centre of the load, and hook to panel of a greenhouse lamp (metres). */
const CABLE_GRUA = 6.36, CABLE_LAMPARA = .76;
const LAMPARAS_Z = Array.from({ length: 10 }, (_, k) => 7.8 - 1.2 * k);
/** From the axis of the aisle to the wheel of each tap. */
const RUEDA = EJE - PIVOTES.Llave[0];
/** Mouth of the tap over the free cup. */
const GRIFO = .48;
/** Where she stands to plant: distance to the cup, and how far to her right it is. */
const JUNTO = .34, MANO = .205;
/** How each place lights a person: key, light from behind, sky, ground and rim. */
const PERSONA = {
  hangar: { uSol: [.10, .55, -.82], uTras: [.15, .25, -.95], sol: [1.25, .86, .66], cielo: [.62, .46, .66], suelo: [.52, .33, .36], contra: [1.9, 1.25, .85] },
  invernadero: { uSol: [.20, .95, .10], uTras: [-.2, .35, -.9], sol: [1.35, 1.12, 1.05], cielo: [.60, .48, .62], suelo: [.46, .34, .40], contra: [.95, .70, .80] },
} as const satisfies Record<string, Record<string, readonly [number, number, number]>>;
/** Where the child may walk in each place. */
const PASEO = { hangar: { x: [-2.5, 2.5], z: [BARANDA, 7.3] }, invernadero: { x: [EJE - .42, EJE + .42], z: [-1.9, 5.9] } } as const;
const VELOCIDAD = .92;
/** How far the view may go back in the greenhouse, at each end. */
const FONDO = [-3.1, 8.65] as const;
const SOL = new Vector3(3.2, 17, -100).normalize(), CENITAL = new Vector3(.14, 1, .22).normalize();
const SUELO_HANGAR = -6.70;
type Punto = readonly [number, number, number];
export type Marca = CosaId | LugarId | "huerto" | "tierra" | "llave";

/** What can be heard: the game decides which sound goes with each one. */
export type Suceso = "paso" | "faros" | "tambores" | "grua" | "compuerta" | "suelta" | "tierra" | "llave" | "gota";

export async function crearLlegada(contenedor: HTMLElement, reducir: boolean, ocurre: (s: Suceso) => void = () => {}) {
  const [[hangar, piso], persona] = await Promise.all([cargarLlegada(), cargarPersona("exploradora")]);
  const vivero = cargarSitio("invernadero");
  vivero.catch(() => {});
  const renderer = new WebGLRenderer({ antialias: true, stencil: true, powerPreference: "high-performance" });
  // Asking for the errors of each shader stops everything until it is ready: only while we work on it.
  renderer.debug.checkShaderErrors = import.meta.env.DEV && !new URLSearchParams(globalThis.location?.search ?? "").has("publicado");
  renderer.toneMapping = NoToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");
  contenedor.append(renderer.domElement);
  const escena = new Scene();
  escena.background = new Color("#87597f");
  const camara = new PerspectiveCamera(44, 1, .05, 900);
  const propios: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  /** Development only: `?acabado=3d` shows the place without the illustrated finish. */
  const plano3d = import.meta.env.DEV && new URLSearchParams(location.search).get("acabado") === "3d";
  const fuera = new Group(), dentro = new Group();
  dentro.visible = false;
  escena.add(fuera, dentro);

  // --- surfaces: the baked picture, plus what depends on the camera (air, fine grain, attention) -----------
  const luz = { uFoco: { value: 0 }, uPunto: { value: new Vector3() }, uRadio: { value: 10 }, uGrano: { value: guardar(grano()) }, ...crearUniformes() };
  ponerClima(luz, CLIMAS.hangar);
  const tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima(CLIMAS.hangar);
  if (plano3d) luz.uPapel.value = 0;
  const superficie = crearSuperficie(guardar, luz);
  // The sprout bends like a stem: the tin stays put and the tip travels furthest.
  const flexion = { uDobla: { value: new Vector3() }, uCuello: { value: new Vector3() } };
  const tallo = (map: Texture) => {
    const m = guardar(new MeshBasicMaterial({ map, toneMapped: false, side: DoubleSide }));
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, flexion);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uDobla;\nuniform vec3 uCuello;")
        .replace("#include <project_vertex>", `vec4 enMundo = modelMatrix * vec4(transformed, 1.0);
        float alto = max(0.0, enMundo.y - uCuello.y);
        enMundo.xz += uDobla.xz * alto * (0.35 + alto * 2.6);
        enMundo.y -= dot(uDobla.xz, uDobla.xz) * alto * 0.5;
        vec4 mvPosition = viewMatrix * enMundo;
        gl_Position = projectionMatrix * mvPosition;`);
    };
    return m;
  };
  const aux = new Vector3(), aux2 = new Vector3();
  const parte = (r: Recursos, nombre: string, material: Material) => {
    const origen = r.partes.get(nombre);
    if (!origen) throw new Error(`arrival model without part: ${nombre}`);
    const m = new Mesh(origen.geometry, material);
    m.applyMatrix4(origen.matrixWorld);
    m.name = nombre;
    return m;
  };
  /** A part that turns or swings about its real joint. */
  const articular = (r: Recursos, nombre: keyof typeof PIVOTES, material: Material, padre: Group) => {
    const eje = new Group(), m = parte(r, nombre, material), [x, y, z] = PIVOTES[nombre];
    m.position.sub(aux.set(x, y, z));
    eje.position.set(x, y, z);
    eje.add(m);
    padre.add(eje);
    return eje;
  };

  // --- the hangar ----------------------------------------------------------------------------------------
  const lam = (r: Recursos, n: string) => r.laminas.get(n)!;
  const mPiezas = superficie(lam(hangar, "piezas"), true);
  fuera.add(...[parte(hangar, "Sala", superficie(lam(hangar, "sala"), true)), parte(hangar, "Maquinas", superficie(lam(hangar, "maquinas"), true)), parte(hangar, "Balcon", superficie(lam(hangar, "balcon"), false))].map(alLugar));
  piso.colorSpace = SRGBColorSpace;
  const cubierta = new Mesh(guardar(new PlaneGeometry(14, 6.55)), guardar(new MeshBasicMaterial({ map: piso, toneMapped: false })));
  cubierta.rotation.x = -Math.PI / 2;
  cubierta.position.set(0, .0012, 5.225);
  fuera.add(alLugar(cubierta));
  // Martian morning: warm sky with a blue heart around the Sun.
  const cielo = new Mesh(guardar(new PlaneGeometry(520, 520)), guardar(new MeshBasicMaterial({
    map: guardar(lienzoRadial([[0, "#ffffff"], [.034, "#fffffc"], [.05, "#dbf4ff"], [.10, "#d0e8f6"], [.19, "#fde8c8"], [.36, "#fdc594"], [.62, "#dc917f"], [1, "#87597f"]], 1024)),
    toneMapped: false, depthWrite: false,
  })));
  cielo.position.set(7.5, 24, -520);
  cielo.renderOrder = -1;
  fuera.add(alLugar(cielo));
  const rover = articular(hangar, "Rover", mPiezas, fuera), carga = articular(hangar, "Carga", mPiezas, fuera);
  const tambores = [articular(hangar, "TamborA", mPiezas, fuera), articular(hangar, "TamborB", mPiezas, fuera)] as const;
  for (const g of [rover, carga, ...tambores]) alLugar(g);
  const ejeTambor = new Vector3(-Math.sin(RUMBO_ROBOT), 0, -Math.cos(RUMBO_ROBOT));

  const halo = guardar(lienzoRadial([[0, "rgba(255,236,190,1)"], [.18, "rgba(255,190,104,.65)"], [.5, "rgba(255,140,70,.16)"], [1, "rgba(255,120,60,0)"]], 128));
  const destello = (padre: Group, x: number, y: number, z: number, talla: number, color = "#ffffff", opacidad = 1) => {
    const s = new Sprite(guardar(new SpriteMaterial({ map: halo, color, opacity: opacidad, blending: AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })));
    s.position.set(x, y, z);
    s.scale.setScalar(talla);
    padre.add(s);
    return s;
  };
  const soldadura = [destello(fuera, -16.6, 12.45, -52, 7), destello(fuera, 16.9, 11.45, -60, 7)];
  /** Rover coordinates (Blender: x across, y back, z up) to the world. */
  const enRover = (x: number, y: number, z: number): Punto => [
    x * Math.cos(RUMBO_ROVER) - y * Math.sin(RUMBO_ROVER) - 6.4, z - 7, -(x * Math.sin(RUMBO_ROVER) + y * Math.cos(RUMBO_ROVER) + 20.6)];
  const faros = [-1, 1].flatMap((s) => [enRover(s * .78, -3.12, 1.52), enRover(s * .66, -2.22, 3.23), enRover(s * .96, -2.20, 3.23)].map(([x, y, z]) => destello(fuera, x, y, z, 1.5, "#fff1d6", 0)));
  const charco = new Mesh(guardar(new PlaneGeometry(6.5, 8.5)), guardar(new MeshBasicMaterial({ map: halo, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false })));
  charco.rotation.set(-Math.PI / 2, 0, RUMBO_ROVER);
  charco.position.set(...enRover(0, -7.2, .05));
  charco.renderOrder = 3;
  fuera.add(charco);

  // --- the child: one body with joints (personas); the tin rides in the right palm ---------------------------
  const quien = persona.c, nina = persona.raiz, agarre = new Group();
  nina.add(agarre);
  const aplastar = new Matrix4(), sombras: [Mesh | null, Mesh][] = [];
  const sombraMat = guardar(new MeshBasicMaterial({
    color: "#120b26", transparent: true, opacity: .58, depthWrite: false, toneMapped: false,
    stencilWrite: true, stencilRef: 0, stencilFunc: EqualStencilFunc, stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp, stencilZPass: IncrementStencilOp,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  /** Flattens the body on the ground along the light: the stencil keeps the shadow even. */
  const pisar = (d: Vector3) => aplastar.set(1, -d.x / d.y, 0, 0, 0, 0, 0, .006, 0, -d.z / d.y, 1, 0, 0, 0, 0, 1);
  pisar(SOL);
  const proyectar = (de: Mesh | null, m: Mesh) => {
    m.matrixAutoUpdate = false;
    m.frustumCulled = false;
    m.renderOrder = 2;
    sombras.push([de, m]);
    escena.add(m);
  };
  for (const { malla, de } of persona.sombra(sombraMat)) proyectar(de, malla);
  /** The tin carries the light of each place in its own picture. */
  function brotar(r: Recursos) {
    const m = parte(r, "Brote", tallo(lam(r, "nina")));
    m.position.sub(aux.fromArray(PIVOTES.Brote));
    agarre.add(m);
    proyectar(m, new Mesh(m.geometry, sombraMat));
    return m;
  }
  let brote = brotar(hangar);
  const alumbrar = (id: keyof typeof PERSONA) => {
    const p = PERSONA[id], l = persona.luz;
    l.uSol.value.fromArray(p.uSol).normalize();
    l.uTras.value.fromArray(p.uTras).normalize();
    for (const k of ["sol", "cielo", "suelo", "contra"] as const) { const [rojo, verde, azul] = p[k]; l[k].value.setRGB(rojo, verde, azul); }
  };
  alumbrar("hangar");
  quien.plantar(-.62, INICIO, 0);
  quien.ocurre = (s) => { if (s === "paso" || s === "cae") ocurre("paso"); };
  escena.add(nina);

  // --- the right hand ------------------------------------------------------------------------------------------
  const lleva = new Vector3(), deseo = new Vector3(), dedos = new Vector3(), pulgar = new Vector3();
  /** A point of the world in the frame of the body. */
  const enCuerpo = (x: number, y: number, z: number): V3 => quien.alCuerpo(aux.set(x, y, z)).toArray() as V3;
  function obedecer(g: Gesto) {
    quien.manos.D = g.peso > 0 ? quien.agarrar("D", aux.fromArray(g.palma), dedos.fromArray(g.dedos).normalize(), pulgar.fromArray(g.pulgar), g.cierre, g.peso) : null;
    quien.inclina = g.inclina;
    quien.baja = g.baja;
  }

  // --- dust, rings of light, crumbs and drops ------------------------------------------------------------
  const anillos = [0, 1, 2].map((k) => {
    const m = new Mesh(guardar(new RingGeometry(.93, 1, 64)), guardar(new MeshBasicMaterial({ color: "#fff3d0", transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false, side: DoubleSide })));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 3;
    m.userData.k = k;
    dentro.add(m);
    return m;
  });
  const motas = 260, polvo = new Float32Array(motas * 3);
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < motas; i++) polvo.set([(azar() - .5) * 22, azar() * 11 - 5, 1 - azar() * 46], i * 3);
  const nube = guardar(new BufferGeometry());
  nube.setAttribute("position", new BufferAttribute(polvo, 3));
  const motasMat = guardar(new PointsMaterial({ map: halo, size: .09, transparent: true, opacity: .75, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
  const particulas = new Points(nube, motasMat);
  escena.add(particulas);
  const plantado = new Group();
  plantado.visible = false;
  dentro.add(plantado);
  const GRANOS = 220;
  const granos: Grano[] = Array.from({ length: GRANOS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, vida: 0, talla: .01, agua: false }));
  const lluvia = new InstancedMesh(guardar(new IcosahedronGeometry(1, 1)), guardar(new MeshBasicMaterial({ color: "#ffffff", toneMapped: false })), GRANOS);
  lluvia.frustumCulled = false;
  const TIERRA = [new Color("#8a4530"), new Color("#6a3026"), new Color("#a55a3c")], AGUA = new Color("#c4f1ff"), caja = new Matrix4();
  for (let i = 0; i < GRANOS; i++) lluvia.setColorAt(i, AGUA);
  escena.add(lluvia);
  let turno = 0;
  const lanzar = (x: number, y: number, z: number, vx: number, vy: number, vz: number, talla: number, agua: boolean, vida = agua ? 3 : 14) => {
    const i = turno++ % GRANOS;
    Object.assign(granos[i]!, { x, y, z, vx, vy, vz, talla, agua, vida });
    lluvia.setColorAt(i, agua ? AGUA : TIERRA[i % 3]!);
    lluvia.instanceColor!.needsUpdate = true;
  };
  // Soft contact shadow where the tin meets the soil.
  const apoyo = new Mesh(guardar(new PlaneGeometry(.24, .24)), guardar(new MeshBasicMaterial({
    map: guardar(lienzoRadial([[0, "rgba(24,6,22,.85)"], [.35, "rgba(24,6,22,.6)"], [1, "rgba(24,6,22,0)"]], 128)), transparent: true, depthWrite: false, toneMapped: false,
  })));
  apoyo.rotation.x = -Math.PI / 2;
  apoyo.visible = false;
  dentro.add(apoyo);

  // --- state ---------------------------------------------------------------------------------------------
  const par = (): [Resorte, Resorte] => [{ x: 0, v: 0 }, { x: 0, v: 0 }];
  const balanceo = par(), tallos = par(), gancho = par(), amortigua = par();
  let lamparas: Group[] = [], halos: Sprite[] = [], llaves: Partial<Record<LugarId, Group>> = {};
  let abajo = false, asomada = false, cosa: CosaId | null = null, destino: Lugar | null = null, destinoId: LugarId | null = null;
  const rumbo = new Vector3(), quiere = new Vector3();
  let tiempo = 0, previaV = 0, giro = 0, cabo = false, raiz = -1, riego = -1, gota = 0, enTierra = false, ancho = 44.1;
  let encendido = 0, metaFaros = 0, cava = 0, giroTambor = 0, paletada = 0, corte = true;
  const partida = new Vector3(), maniobra = new Vector3();
  gancho[0].x = .018; gancho[1].x = -.012;

  function fisicaHangar(dt: number) {
    // The load is a real pendulum: long rope, weak gravity, slow swing.
    for (const g of gancho) pendulo(g, CABLE_GRUA, dt, .035);
    carga.rotation.set(gancho[1].x, 0, gancho[0].x);
    // Six springs under eight tonnes: the cabin dips and settles.
    resorte(amortigua[0], 0, 46, 3.1, dt);
    resorte(amortigua[1], 0, 38, 2.7, dt);
    rover.position.y = PIVOTES.Rover[1] + amortigua[0].x;
    rover.rotation.set(amortigua[1].x * Math.cos(RUMBO_ROVER), 0, amortigua[1].x * Math.sin(RUMBO_ROVER));
    encendido += (metaFaros - encendido) * Math.min(1, dt * 7);
    const parpadeo = metaFaros && encendido < .9 && !reducir ? .6 + .4 * Math.sin(tiempo * 60) : 1;
    for (const f of faros) (f.material as SpriteMaterial).opacity = encendido * parpadeo;
    (charco.material as MeshBasicMaterial).opacity = encendido * .42 * parpadeo;
    // Two drums turning against each other: each push cancels the other one.
    cava = Math.max(0, cava - dt);
    const marcha = Math.min(1, cava, (7 - cava) * 1.2);
    if (marcha > 0) {
      giroTambor += dt * 2.6 * marcha;
      tambores.forEach((t, i) => t.quaternion.setFromAxisAngle(ejeTambor, (i ? -1 : 1) * giroTambor));
      paletada -= dt * marcha;
      if (paletada <= 0) {
        paletada = .045;
        const i = turno % 2, s = i ? 1 : -1, [x, , z] = PIVOTES[i ? "TamborB" : "TamborA"], a = (azar() - .5) * 1.7;
        lanzar(x + s * .42 + a * ejeTambor.x, SUELO_HANGAR + .10, z + a * ejeTambor.z - s * .08, s * (.35 + azar() * .9), .9 + azar() * 1.1, (azar() - .5) * .5, .016 + azar() * .032, false, 3.5);
      }
    }
  }

  function fisica(dt: number) {
    // The stem lags behind when she starts, stops or turns.
    const velocidad = quien.rapidez, empuje = (velocidad - previaV) / Math.max(dt, .004);
    previaV = velocidad;
    const aire = reducir ? 0 : Math.sin(tiempo * 1.3) * 1.1;
    resorte(tallos[0], aire, 62, 3.4, dt);
    resorte(tallos[1], Math.max(-14, Math.min(14, empuje * 1.6)) + (velocidad > 0 ? Math.sin(tiempo * 11) * 1.6 : 0), 62, 3.4, dt);
    flexion.uDobla.value.set(tallos[0].x * 2.2, 0, tallos[1].x * 2.2);
    if (plantado.visible) flexion.uCuello.value.set(0, plantado.position.y + .115 * plantado.scale.y, 0);
    else flexion.uCuello.value.copy(agarre.localToWorld(maniobra.set(0, .115, 0)));
    if (abajo) {
      for (const b of balanceo) pendulo(b, CABLE_LAMPARA, dt);
      lamparas.forEach((l, i) => {
        l.rotation.set(balanceo[1].x * .4, 0, balanceo[0].x * (1 - (i % 3) * .22));
        halos[i]!.position.set(l.position.x + Math.sin(l.rotation.z) * CABLE_LAMPARA, l.position.y - CABLE_LAMPARA, l.position.z);
      });
      if (riego >= 0 && destino && destinoId) {
        riego += dt;
        const [x, y, z] = destino.cama;
        llaves[destinoId]!.rotation.x = -ladoDe(destino) * anguloLlave(riego);
        gota -= dt;
        if (riego > FIN_GIRO && gota <= 0) {
          gota = riego < 10 ? .13 : .75;
          lanzar(x, y + GRIFO, z, (azar() - .5) * .02, 0, (azar() - .5) * .02, .010 + azar() * .004, true);
        }
      }
    } else fisicaHangar(dt);
    const suelo = abajo ? (destino ? destino.cama[1] : 0) : SUELO_HANGAR;
    granos.forEach((g, i) => {
      if (mover(g, suelo, dt) && g.talla > .007) {
        // Splashes are drops too, but too small to split again.
        ocurre("gota");
        for (let k = 0; k < 3; k++) lanzar(g.x, suelo + .012, g.z, (azar() - .5) * .45, .28 + azar() * .3, (azar() - .5) * .45, .004, true);
        if (plantado.visible) { tallos[0].v += (azar() - .5) * .18; tallos[1].v += .08; }
      }
      const s = g.vida > 0 ? g.talla * Math.min(1, g.vida * 2) : 0;
      lluvia.setMatrixAt(i, caja.makeScale(s, g.agua && s ? s * (1 + Math.min(1.2, Math.abs(g.vy) * .6)) : s, s).setPosition(g.x, g.y, g.z));
    });
    lluvia.instanceMatrix.needsUpdate = true;
  }

  // --- camera --------------------------------------------------------------------------------------------
  const ojo = new Vector3(), mira = new Vector3(), ojoMeta = new Vector3(), miraMeta = new Vector3();
  let campo = 44.1, anda = false;
  const vista = new Seguidora(), atras = new Vector3();
  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1;
    const densidad = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(densidad);
    renderer.setSize(w, h, false);
    tinta.medir(w, h, densidad);
    luz.uTrama.value = 3.5 * h * densidad / 1080;
    camara.aspect = w / h;
    // Keep the approved width of view; a narrow screen opens up vertically, within reason.
    ancho = Math.min(72, Math.max(44.1, 2 * Math.atan(Math.tan(35.75 * Math.PI / 180) / camara.aspect) * 180 / Math.PI));
    // Very wide screens must not see past the mouth of the vault.
    ancho = Math.min(ancho, 2 * Math.atan(.73 / camara.aspect) * 180 / Math.PI);
  }
  const observador = new ResizeObserver(encuadrar);
  observador.observe(contenedor);
  encuadrar();

  function posarCamara(dt: number) {
    let meta = ancho, ritmo = 9;
    const p = quien.pos;
    if (abajo) {
      // Behind the child along the aisle; beside her when she turns to the cup.
      if (cabo || !destino) vista.volver(dt); else vista.seguir(dt, quien.rumbo, anda);
      atras.set(Math.sin(vista.rumbo), 0, Math.cos(vista.rumbo));
      const lejos = Math.min(2.75, atras.z < -.1 ? (p.z - FONDO[0]) / -atras.z : atras.z > .1 ? (FONDO[1] - p.z) / atras.z : 9);
      ojoMeta.set(EJE + .32 * atras.z, (destino ? 1.52 : 1.80) + (2.75 - lejos) * .12, p.z).addScaledVector(atras, lejos);
      ojoMeta.x = Math.min(EJE + .72, Math.max(EJE - .72, ojoMeta.x));
      miraMeta.set(EJE + .14 * atras.z, destino ? 1.0 : .72, p.z).addScaledVector(atras, -4.6);
      // Coming round in a narrow aisle: the view goes up and keeps her in the middle.
      const sube = encima(Math.hypot(ojoMeta.x - p.x, ojoMeta.z - p.z), 2.4);
      ojoMeta.y += .75 * sube;
      miraMeta.lerp(aux.set(p.x, .78, p.z), sube);
      if (destino) {
        const u = mezcla(0, 1, giro), l = ladoDe(destino), [x, , z] = destino.cama;
        // On the left her own body would hide the hand, so the camera stands on the hand's side.
        meta *= 1 - .17 * u;
        if (l > 0) { ojoMeta.lerp(aux.set(EJE - .46, 1.48, z + 1.85), u); miraMeta.lerp(aux.set(x - .22, .80, z - .02), u); }
        else { ojoMeta.lerp(aux.set(.38, 1.58, z - .35), u); miraMeta.lerp(aux.set(x, .66, z + .18), u); }
        if (quien.rapidez < .05 && giro === 0) { miraMeta.lerp(aux.set(x, .75, z), .45); meta *= .84; ritmo = 2.4; }
        else ritmo = 5;
      }
    } else if (cosa) {
      const c = COSAS[cosa];
      ojoMeta.fromArray(c.ojo);
      miraMeta.fromArray(c.mira);
      meta = 2 * Math.atan(Math.tan(ancho * Math.PI / 360) * c.campo) * 180 / Math.PI;
      ritmo = 2.2;
    } else if (asomada) {
      ojoMeta.set(.70, 1.95, 5.45);
      miraMeta.set(1.6, -5.2, -24);
      ritmo = 1.7;
    } else {
      const avance = mezcla(0, 1, (INICIO - p.z) / (INICIO - BARANDA));
      const lado = (p.x + .62) * .62;
      ojoMeta.set(-.35 + .60 * avance + lado, 1.02 + .16 * avance, 9.1 - .7 * avance);
      miraMeta.set(-.45 + .80 * avance + lado, 1.25 + 3.75 * avance, 2 - 42 * avance);
    }
    const k = corte || reducir ? 1 : 1 - Math.exp(-dt * ritmo);
    corte = false;
    ojo.lerp(ojoMeta, k);
    // Turn the view by direction, not by a point: targets here lie at very different distances.
    aux.copy(miraMeta).sub(ojoMeta).normalize();
    mira.lerp(aux, k).normalize();
    campo += (meta - campo) * k;
    camara.position.copy(ojo);
    camara.fov = campo;
    camara.updateProjectionMatrix();
    camara.lookAt(aux2.copy(ojo).add(mira));
  }

  function pintar(dt: number) {
    tiempo += dt;
    luz.uFoco.value += ((cosa ? .85 : destino && giro > 0 ? .75 : 0) - luz.uFoco.value) * Math.min(1, dt * 3);
    if (raiz >= 0) raiz += dt;
    // Where the eyes go: a machine, the cup, or the way ahead.
    if (cosa) mirarA(COSAS[cosa].senal); else if (destino && (giro > 0 || !cabo)) mirarA(destino.cama);
    else if (asomada) quien.mira.set(.12, -.30, -.95).normalize();
    else quien.mira.set(0, -.02, -1);
    if (raiz < 0 || !destino) quien.manos.D = quien.llevar();
    else {
      const [x, y, z] = destino.cama, l = ladoDe(destino);
      if (lleva.lengthSq() === 0) quien.palma("D", lleva);
      obedecer(riego >= 0 ? llaveMano(riego, enCuerpo(EJE + l * RUEDA, PIVOTES.Llave[1], z - .10)) : plantarMano(raiz, lleva.toArray() as V3, enCuerpo(x, y - .07, z)));
    }
    if (giro > 0 && destino) quien.avanzar(dt, quiere, -ladoDe(destino) * Math.PI / 2);
    else quien.avanzar(dt, quiere);
    if (!cabo) {
      const zona = PASEO[abajo ? "invernadero" : "hangar"];
      quien.pos.x = Math.min(zona.x[1], Math.max(zona.x[0], quien.pos.x));
      quien.pos.z = Math.min(zona.z[1], Math.max(zona.z[0], quien.pos.z));
    }
    persona.aplicar(dt);
    quien.palma("D", agarre.position).y -= ALTO_AGARRE;
    nina.updateWorldMatrix(true, true);
    if (raiz >= SUELTA && brote.visible) {
      agarre.getWorldPosition(partida);
      plantado.rotation.y = nina.rotation.y;
      brote.visible = false;
      plantado.visible = true;
      ocurre("suelta");
      tallos[1].v += .8;
    }
    if (plantado.visible && !enTierra) {
      // Free fall from the hand: only the launch speed is chosen, the rest is gravity.
      const T = TOCA - SUELTA, t = Math.min(T, raiz - SUELTA), [x, y, z] = destino!.cama, fin = y - .07;
      plantado.position.set(partida.x + (x - partida.x) * t / T, partida.y + ((fin - partida.y) / T + GRAVEDAD * T / 2) * t - GRAVEDAD * t * t / 2, partida.z + (z - partida.z) * t / T);
      const alto = plantado.position.y - fin;
      apoyo.position.set(plantado.position.x, y + .02, plantado.position.z);
      apoyo.scale.setScalar(1 + alto * 1.6);
      apoyo.visible = alto < .30;
    }
    if (raiz >= TOCA && !enTierra) {
      enTierra = true;
      ocurre("tierra");
      // The tin sinks into loose soil and pushes it out.
      const { x, y, z } = plantado.position;
      for (let i = 0; i < 16; i++) {
        const a = azar() * Math.PI * 2, f = .18 + azar() * .40;
        lanzar(x + Math.cos(a) * .06, y + .08, z + Math.sin(a) * .06, Math.cos(a) * f, .5 + azar() * .8, Math.sin(a) * f, .005 + azar() * .008, false);
      }
      tallos[1].v += 1.6;
      balanceo[0].v += .16;
    }
    if (plantado.visible) {
      const crece = mezcla(0, 1, (raiz - TOCA) / 1.6);
      plantado.scale.setScalar(1 + crece * .35);
      plantado.rotation.y = nina.rotation.y + crece * 1.2;
      for (const a of anillos) {
        const u = (raiz - TOCA - .05) / 2.4 - a.userData.k * .16;
        a.scale.setScalar(.10 + Math.max(0, Math.min(1, u)) * .34);
        (a.material as MeshBasicMaterial).opacity = u <= 0 || u >= 1 ? 0 : (1 - u) * .85;
      }
    }
    if (!reducir) {
      soldadura.forEach((s, i) => s.scale.setScalar(6.2 + Math.sin(tiempo * (19 + i * 4)) * .7 + Math.sin(tiempo * 43 + i) * .5));
      particulas.position.set(Math.sin(tiempo * .11) * .5, Math.sin(tiempo * .17) * .35, Math.cos(tiempo * .09) * .5).multiplyScalar(abajo ? .25 : 1);
    }
    posarCamara(dt);
    fisica(dt);
    for (const [de, s] of sombras) {
      if (de === brote) s.visible = brote.visible;
      if (de) s.matrix.multiplyMatrices(aplastar, de.matrixWorld); else s.matrix.copy(aplastar);
      s.matrixWorldNeedsUpdate = true;
    }
    if (ritmo.paso(dt)) encuadrar();
    if (plano3d || ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }

  function mirarA(p: Punto) { quien.mira.copy(quien.alCuerpo(aux.fromArray(p))).sub(quien.e.P("cabeza")).normalize(); }

  /** Each machine answers in its own way. */
  function despertar(id: CosaId, desde = 0) {
    ocurre(id === "rover" ? "faros" : id === "robot" ? "tambores" : "grua");
    if (id === "rover") { metaFaros = 1; amortigua[0].v -= .55; amortigua[1].v += .16; }
    else if (id === "robot") cava = 7;
    else { gancho[0].v += desde > 0 ? -.10 : .10; gancho[1].v += .025; }
  }

  await tinta.preparar(renderer, escena, camara);
  // The pictures go up to the graphics card one by one, with room between them: the page of the wait keeps moving.
  await subirLaminas(renderer, escena);
  return {
    pintar,
    /** `x` to the right and `y` ahead, from -1 to 1. True on reaching the rail. */
    caminar(x: number, y: number): boolean {
      const llego = quien.pos.z <= BARANDA + .28;
      quiere.set(llego ? 0 : x, 0, llego ? 0 : -y);
      if (quiere.lengthSq() > 1) quiere.normalize();
      quiere.multiplyScalar(VELOCIDAD);
      return llego;
    },
    saltar() { if (!asomada && giro === 0) quien.saltar(); },
    /** Looks down into the hangar over the rail, or closely at one machine, which wakes up. */
    asomar(id: CosaId | null) {
      asomada = true;
      quiere.set(0, 0, 0);
      cosa = id;
      if (!id) { metaFaros = 0; return; }
      luz.uPunto.value.fromArray(COSAS[id].senal);
      luz.uRadio.value = id === "grua" ? 9 : 7;
      despertar(id);
    },
    /** Through the hatch: the greenhouse replaces the hangar. */
    async entrar() {
      const v = await vivero;
      if (abajo) return;
      abajo = true;
      ocurre("compuerta");
      cosa = null;
      fuera.visible = false;
      dentro.visible = true;
      // The hangar does not come back: free its pictures before the greenhouse uploads its own.
      for (const t of [...hangar.laminas.values(), piso]) t.dispose();
      escena.background = new Color("#120d1c");
      const mPieza = superficie(lam(v, "piezas"), false);
      dentro.add(...[parte(v, "Sala", superficie(lam(v, "sala"), false)), parte(v, "Plantas", superficie(lam(v, "plantas"), false))].map(alLugar));
      ponerClima(luz, CLIMAS.invernadero);
      tinta.clima(CLIMAS.invernadero);
      lamparas = LAMPARAS_Z.map((z) => { const g = alLugar(articular(v, "Lampara", mPieza, dentro)); g.position.z = z; return g; });
      halos = LAMPARAS_Z.map(() => destello(dentro, 0, 0, 0, .85, "#ffe9dc", .30));
      for (const [id, l] of Object.entries(LUGARES) as [LugarId, Lugar][]) {
        const g = alLugar(articular(v, "Llave", mPieza, dentro)), s = ladoDe(l);
        g.position.set(EJE + s * RUEDA, PIVOTES.Llave[1], l.cama[2] - .10);
        g.scale.x = -s;                                      // modelled for the left side
        llaves[id] = g;
      }
      brote.removeFromParent();
      sombras.pop()![1].removeFromParent();
      brote = brotar(v);
      plantado.add(brote.clone());
      quien.plantar(EJE, ENTRADA, 0);
      vista.poner(0);
      quiere.set(0, 0, 0);
      alumbrar("invernadero");
      pisar(CENITAL);
      sombraMat.opacity = .42;
      // The aisle is a grating over a trench: her shadow ends where the grating ends.
      renderer.localClippingEnabled = true;
      sombraMat.clippingPlanes = [new Plane(new Vector3(1, 0, 0), .73 - EJE), new Plane(new Vector3(-1, 0, 0), .73 + EJE)];
      luz.uFoco.value = 0;
      corte = true;
      for (const g of granos) g.vida = 0;
      // Air pushed by the closing hatch leaves the lamps swinging.
      if (!reducir) { balanceo[0].x = .10; balanceo[1].x = -.08; }
      motasMat.size = .028;
      motasMat.opacity = .5;
      const p = nube.getAttribute("position");
      for (let i = 0; i < motas; i++) p.setXYZ(i, EJE + polvo[i * 3]! * .14, 1.5 + polvo[i * 3 + 1]! * .22, 4 + polvo[i * 3 + 2]! * .16);
      p.needsUpdate = true;
      for (const t of v.laminas.values()) renderer.initTexture(t);
    },
    /** Turns the view to one of the free cups; null looks along the aisle. */
    mirar(id: LugarId | null) {
      destinoId = id;
      destino = id ? LUGARES[id] : null;
      if (!destino) return;
      const [x, y, z] = destino.cama;
      luz.uPunto.value.set(x, y, z);
      luz.uRadio.value = 2.6;
      apoyo.position.set(x, y + .02, z);
      for (const a of anillos) a.position.set(x, y + .03, z);
    },
    /** The child walks freely; near the chosen cup the last steps and the turn come by themselves. True once facing the soil. */
    pasear(x: number, y: number, dt: number, solo = false): boolean {
      if (!destino) return false;
      const l = ladoDe(destino), fz = destino.cama[2] - l * MANO, fx = destino.cama[0] - l * JUNTO, p = quien.pos;
      if (!cabo && Math.abs(p.z - fz) < .42) cabo = true;
      if (!cabo) {
        const d = solo ? { x, y } : vista.leer(x, y);
        anda = Math.hypot(d.x, d.y) > .12;
        quiere.set(d.x, 0, -d.y);
        if (quiere.lengthSq() > 1) quiere.normalize();
        quiere.multiplyScalar(VELOCIDAD);
        return false;
      }
      // Slows down as the distance runs out, so the last foot lands in place.
      quiere.set(fx - p.x, 0, fz - p.z);
      const falta = quiere.length();
      quiere.setLength(falta < .012 ? 0 : Math.min(.62, Math.sqrt(1.7 * falta), falta * 3.2));
      if (falta < .34) giro = Math.min(1, giro + dt / 1.1);
      const listo = giro >= 1 && falta < .02;
      if (listo) quiere.set(0, 0, 0);
      return listo;
    },
    plantar() { if (raiz < 0) raiz = 0; },
    regar() { if (riego < 0) { riego = 0; ocurre("llave"); } },
    /** A touch on the picture (0 to 1): pushes whatever is there. */
    tocar(x: number, y: number): boolean {
      const cerca = (p: Vector3, radio: number) => {
        aux2.copy(p).project(camara);
        return aux2.z < 1 && Math.hypot(((aux2.x + 1) / 2 - x) * camara.aspect, (1 - aux2.y) / 2 - y) < radio;
      };
      // A touch on the child: a jump, as high as Mars allows.
      if (giro === 0 && !asomada && cerca(maniobra.copy(quien.pos).setY(.75), .13)) { quien.saltar(); return true; }
      if (!abajo) {
        const id = asomada ? COSA_IDS.find((c) => (!cosa || c === cosa) && cerca(aux.fromArray(COSAS[c].senal), cosa ? .30 : .08)) : undefined;
        if (!id) return false;
        despertar(id, x - (aux2.x + 1) / 2);
        return true;
      }
      const i = halos.findIndex((h) => cerca(h.position, .07));
      if (i >= 0) {
        balanceo[0].v += aux2.x / 2 + .5 > x ? .55 : -.55;
        balanceo[1].v += .3;
        return true;
      }
      if (cerca(maniobra.copy(plantado.visible ? plantado.position : flexion.uCuello.value).setY(flexion.uCuello.value.y + .10), .09)) { tallos[0].v += 2.6; tallos[1].v += 1.2; return true; }
      return false;
    },
    /** Screen position (0 to 1) of a glowing point, or null when it is behind the camera. */
    enPantalla(id: Marca): { x: number; y: number } | null {
      if (id === "huerto") aux2.fromArray(COMPUERTA);
      else if (id in COSAS) aux2.fromArray(COSAS[id as CosaId].senal);
      else if (id in LUGARES) aux2.fromArray(LUGARES[id as LugarId].cama);
      else if (!destino) return null;
      else if (id === "tierra") aux2.fromArray(destino.cama);
      else aux2.set(EJE + ladoDe(destino) * RUEDA, PIVOTES.Llave[1], destino.cama[2] - .10);
      aux2.project(camara);
      return aux2.z > 1 ? null : { x: (aux2.x + 1) / 2, y: (1 - aux2.y) / 2 };
    },
    medidas: () => ({ triangulos: renderer.info.render.triangles, llamadas: renderer.info.render.calls, avance: quien.pos.z, x: quien.pos.x, alto: quien.alto, foco: luz.uFoco.value, carga: gancho[0].x, tambor: giroTambor, faros: encendido, cabina: amortigua[0].x, nivel: ritmo.nivel }),
    dispose() {
      observador.disconnect();
      for (const x of propios) x.dispose();
      persona.dispose();
      soltarSitios();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
