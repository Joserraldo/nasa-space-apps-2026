/**
 * The exterior of Jezero, to be walked freely (chapter 2). Grey stage: volumes, walk, collisions and light.
 * Three places can be seen from the start: the flat plain, the rover and the south wall.
 */
import { BackSide, Color, DirectionalLight, FogExp2, HemisphereLight, Mesh, MeshLambertMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderer } from "three";
import demURL from "../../../data/terrain/jezero-elevation.bin?url";
import { decodeJezeroDEM } from "../../environment/dem";
import { cargarPersona } from "../personas/persona";
import { Seguidora } from "../personas/seguir";
import { chocar, INICIO, RUMBO_INICIO, SITIO_IDS, SITIOS, VELOCIDAD, type SitioId } from "./recorrido";
import { borde, leer, rejilla, rocas } from "./terreno";
import { campo, lejania, losas, pedregal, rover } from "./volumenes";

/** One low Sun, a little north of west as in the northern summer: it rakes the south wall, which otherwise is in its own shade. The rest is cold sky. */
const SOL = new Vector3(-.90, .28, -.24).normalize();
const AIRE = "#c79a86", CIELO_ALTO = "#8f7590";
/** Metres behind her, and across so she does not hide what is ahead. */
const DETRAS = 3.7, AL_LADO = .85;
export type SucesoJezero = "paso";

export async function crearJezero(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoJezero) => void = () => {}) {
  const [persona, dem] = await Promise.all([
    cargarPersona("exploradora"),
    fetch(demURL).then((r) => { if (!r.ok) throw new Error(`Jezero elevation: ${r.status}`); return r.arrayBuffer(); }).then(decodeJezeroDEM),
  ]);
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(44, 1, .08, 1400), propios: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  escena.fog = new FogExp2(AIRE, .0021);

  // --- light: a warm key and a cold fill; shade is violet, never black ---------------------------------------
  const sol = new DirectionalLight("#ffd6a8", 5.6);
  sol.position.copy(SOL).multiplyScalar(110).add(new Vector3(-6, 0, 8));
  sol.target.position.set(-6, 0, 8);
  sol.castShadow = true;
  sol.shadow.mapSize.set(4096, 4096);
  Object.assign(sol.shadow.camera, { left: -58, right: 58, top: 34, bottom: -34, near: 20, far: 210 });
  sol.shadow.bias = -.0006;
  sol.shadow.normalBias = .02;
  escena.add(sol, sol.target, new HemisphereLight("#b3a6d8", "#8a5a50", 1.9));
  const cielo = new Mesh(guardar(new SphereGeometry(1200, 32, 20)), guardar(new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { uSol: { value: SOL }, uAire: { value: new Color(AIRE) }, uAlto: { value: new Color(CIELO_ALTO) } },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    // Dust makes the sky warm; right around a low Sun it turns blue.
    fragmentShader: `uniform vec3 uSol, uAire, uAlto; varying vec3 vD;
      void main() {
        vec3 d = normalize(vD); float s = max(dot(d, uSol), 0.0);
        vec3 c = mix(uAire, uAlto, smoothstep(0.02, 0.62, d.y));
        c = mix(c, vec3(0.80, 0.62, 0.50), 0.55 * pow(s, 5.0));
        c = mix(c, vec3(0.62, 0.76, 0.90), 0.75 * pow(s, 60.0));
        c = mix(c, vec3(1.0, 0.99, 0.95), smoothstep(0.99990, 0.99996, s));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })));
  cielo.renderOrder = -1;
  escena.add(cielo);

  // --- grey volumes --------------------------------------------------------------------------------------------
  const gris = (color: string, flatShading = false) => guardar(new MeshLambertMaterial({ color, flatShading }));
  const y = rejilla(), suelo = (x: number, z: number) => leer(y, x, z), piedras = rocas(), solidas = piedras.filter((r) => r.choca);
  const arcilla = gris("#a39b96");
  escena.add(campo(y, arcilla, guardar), lejania(dem, arcilla, guardar), pedregal(piedras, suelo, gris("#8b8481", true), guardar), losas(suelo, gris("#b9b1a8"), guardar), rover(suelo, gris("#d2ccc6"), guardar));

  // --- the child --------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  quien.suelo = suelo;
  quien.pos.y = suelo(...INICIO);
  quien.plantar(...INICIO, RUMBO_INICIO);
  quien.ocurre = (s) => { if (s === "paso") ocurre("paso"); };
  l.uSol.value.copy(SOL);
  l.uTras.value.set(-SOL.x, .3, -SOL.z).normalize();
  l.sol.value.setRGB(1.45, 1.02, .76);
  l.cielo.value.setRGB(.56, .46, .66);
  l.suelo.value.setRGB(.48, .31, .32);
  l.contra.value.setRGB(1.2, .9, .8);
  for (const m of persona.mallas) m.castShadow = !["Pestana", "Borde", "Agua", "Ceja", "Ojo"].includes(m.name);
  escena.add(persona.raiz);

  // --- camera ------------------------------------------------------------------------------------------------------
  const vista = new Seguidora(), ojo = new Vector3(), mira = new Vector3(), ojoMeta = new Vector3(), miraMeta = new Vector3(), atras = new Vector3(), aux = new Vector3(), quiere = new Vector3();
  vista.poner(RUMBO_INICIO);
  let corte = true, anda = false, tiempo = 0, paneo = 0, ancho = 44;
  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camara.aspect = w / h;
    // Same width of view as the arrival; a narrow screen opens up vertically, within reason.
    ancho = Math.min(72, Math.max(44.1, 2 * Math.atan(Math.tan(35.75 * Math.PI / 180) / camara.aspect) * 180 / Math.PI));
    camara.fov = ancho;
    camara.updateProjectionMatrix();
    // The three places take 60 degrees. Where they do not fit, the view passes over them once.
    const cabe = 2 * Math.atan(Math.tan(ancho * Math.PI / 360) * camara.aspect);
    paneo = reducir ? 0 : Math.max(0, 1.36 - cabe) / 2;
  }
  const observador = new ResizeObserver(encuadrar);
  observador.observe(contenedor);
  encuadrar();

  function filmar(dt: number) {
    vista.seguir(dt, quien.rumbo, anda, false);
    if (anda) tiempo = 99;   // the first step ends it
    const barre = tiempo < 7 ? paneo * Math.sin(Math.min(1, tiempo / 7) * Math.PI * 2) : 0, r = vista.rumbo + barre, p = quien.pos;
    atras.set(Math.sin(r), 0, Math.cos(r));
    const lado = camara.aspect < 1 ? AL_LADO * .45 : AL_LADO;
    ojoMeta.copy(p).addScaledVector(atras, DETRAS).add(aux.set(atras.z, 0, -atras.x).multiplyScalar(lado));
    ojoMeta.y = p.y + 1.75;
    // The camera has a body too: it goes over ground and rocks.
    let piso = suelo(ojoMeta.x, ojoMeta.z) + .55;
    for (const o of solidas) if (Math.hypot(o.x - ojoMeta.x, o.z - ojoMeta.z) < o.r + .35) piso = Math.max(piso, suelo(o.x, o.z) + o.r * 1.15 + .3);
    ojoMeta.y = Math.max(ojoMeta.y, piso);
    miraMeta.copy(p).addScaledVector(atras, -7).add(aux.set(atras.z, 0, -atras.x).multiplyScalar(lado * .8));
    miraMeta.y = p.y + .62;
    const k = corte || reducir ? 1 : 1 - Math.exp(-dt * 8);
    corte = false;
    ojo.lerp(ojoMeta, k);
    mira.lerp(miraMeta, k);
    camara.position.copy(ojo);
    camara.lookAt(mira);
  }

  function paso(dt: number) {
    tiempo += dt;
    quien.mira.set(0, -.03, -1);
    quien.avanzar(dt, quiere);
    chocar(quien.pos, solidas, borde);
    persona.aplicar(dt);
    filmar(dt);
  }

  return {
    /** `x` to the right and `y` ahead, from -1 to 1. */
    caminar(x: number, y: number) {
      const d = vista.leer(x, y);
      anda = Math.hypot(d.x, d.y) > .12;
      quiere.set(d.x, 0, -d.y);
      if (quiere.lengthSq() > 1) quiere.normalize();
      quiere.multiplyScalar(VELOCIDAD);
    },
    /** One step of the walk and of the camera, without drawing. */
    paso,
    pintar(dt: number) {
      paso(dt);
      renderer.render(escena, camara);
    },
    /** Stands her somewhere else at once, for tests and pictures. */
    poner(x: number, z: number, rumbo: number) {
      quien.pos.set(x, suelo(x, z), z);
      quien.plantar(x, z, rumbo);
      quiere.set(0, 0, 0);
      vista.poner(rumbo);
      corte = true;
    },
    /** Place on the picture (0 to 1), or null when it is behind the camera. */
    enPantalla(id: SitioId): { x: number; y: number } | null {
      const s = SITIOS[id];
      aux.set(s.en[0], suelo(s.en[0], s.en[1]) + s.alto, s.en[1]).project(camara);
      return aux.z > 1 ? null : { x: (aux.x + 1) / 2, y: (1 - aux.y) / 2 };
    },
    /** The place she is in, if any. */
    donde: (): SitioId | null => SITIO_IDS.find((id) => Math.hypot(quien.pos.x - SITIOS[id].en[0], quien.pos.z - SITIOS[id].en[1]) < SITIOS[id].claro) ?? null,
    medidas: () => ({
      x: quien.pos.x, y: quien.pos.y, z: quien.pos.z, rumbo: quien.rumbo, vista: vista.rumbo, piso: suelo(quien.pos.x, quien.pos.z), borde: borde(quien.pos.x, quien.pos.z),
      pies: quien.pies.map((p) => p.vuela ? null : p.ancla.y - suelo(p.ancla.x, p.ancla.z)), triangulos: renderer.info.render.triangles, llamadas: renderer.info.render.calls,
    }),
    dispose() {
      observador.disconnect();
      sol.dispose();
      for (const x of propios) x.dispose();
      persona.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
