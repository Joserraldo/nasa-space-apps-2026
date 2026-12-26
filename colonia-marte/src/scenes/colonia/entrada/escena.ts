/** The entrance of the colony, played with the body: she comes in with the dust of Mars, shuts, lets the air in, cleans herself and goes on. */
import { FrontSide, HemisphereLight, MeshBasicMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, SpotLight, Vector3, WebGLRenderer } from "three";
import { alLugar, Ritmo, Tinta } from "../../llegada/ilustracion";
import { grano } from "../../llegada/recursos";
import { cargarPersona } from "../../personas/persona";
import { Enseres } from "./banco";
import { Escotilla } from "./escotilla";
import { Estructura } from "./estructura";
import { CLIMA_ENTRADA, crearLuz, crearPintura } from "./pintura";
import { Tablero } from "./tablero";

export async function crearEntrada(contenedor: HTMLElement, reducir: boolean) {
  const persona = await cargarPersona("exploradora", { traje: true });
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.domElement.setAttribute("aria-hidden", "true"); contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(58, 1, .04, 60), propios: { dispose(): void }[] = [], guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const luz = crearLuz(guardar(grano())), material = crearPintura(luz, guardar), tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima(CLIMA_ENTRADA); tinta.rincon.value = .9;

  // --- light: two warm lamps in the ceiling, one on each side of the wall, and the glow they leave in the room --------
  const lampara = (p: Vector3, x: number, z: number) => { const l = new SpotLight("#ffe6c4", 13, 0, 1.30, .55, 1.6); l.position.copy(p); l.target.position.set(x, 0, z); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .1; l.shadow.camera.far = 4; l.shadow.bias = -.0015; l.shadow.normalBias = .012; l.shadow.radius = 3; escena.add(alLugar(l), l.target); return l; };
  const lamparas = [lampara(luz.uLampA.value, .1, .8), lampara(luz.uLampB.value, 0, -1.25)] as const;
  escena.add(alLugar(new HemisphereLight("#d8d0d8", "#8a6a5c", 2.1)));

  // --- pieces ---------------------------------------------------------------------------------------------------------
  const estructura = new Estructura(material, guardar), afuera = new Escotilla("afuera", material, guardar), adentro = new Escotilla("adentro", material, guardar), tablero = new Tablero(material, guardar), enseres = new Enseres(material, guardar);
  for (const p of [estructura, afuera, adentro, tablero, enseres]) escena.add(alLugar(p.raiz));

  // --- the child ------------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  quien.suelo = () => 0; quien.plantar(.35, .9, 0);
  l.uSol.value.set(.1, .95, .3).normalize(); l.uTras.value.set(-.3, .5, -.8).normalize(); l.sol.value.setRGB(1.25, 1.08, .90); l.cielo.value.setRGB(.55, .50, .66); l.suelo.value.setRGB(.42, .32, .32); l.contra.value.setRGB(.7, .62, .6);
  const nada = guardar(new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: FrontSide })), sombras = persona.sombra(nada);
  for (const { malla } of sombras) { malla.castShadow = true; malla.frustumCulled = malla.matrixAutoUpdate = false; escena.add(alLugar(malla)); }
  escena.add(persona.raiz);

  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1, d = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(d); renderer.setSize(w, h, false); tinta.medir(w, h, d); luz.uTrama.value = 3.5 * h * d / 1080; camara.aspect = w / h; camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(encuadrar); observador.observe(contenedor); encuadrar();
  const quieta = new Vector3();
  function paso(dt: number) { quien.avanzar(dt, quieta); persona.aplicar(dt); }
  function dibujar() {
    persona.raiz.updateMatrixWorld(true); for (const { malla, de } of sombras) if (de) { malla.matrix.copy(de.matrixWorld); malla.matrixWorldNeedsUpdate = true; }
    quien.pies.forEach((p, i) => (i ? tinta.pieB : tinta.pieA).set(p.tobillo.x, p.tobillo.y - .06, p.tobillo.z));
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }
  camara.position.set(.9, 1.55, 1.75); camara.lookAt(-.1, .9, -.4);
  return {
    paso, pintar(dt: number) { paso(dt); dibujar(); },
    /** A free look, for tests and pictures: from `o` to `h`, in metres of the room. */
    mirar(o: readonly [number, number, number], h: readonly [number, number, number], fov = 50) { camara.position.set(...o); camara.lookAt(...h); camara.fov = fov; camara.updateProjectionMatrix(); camara.updateMatrixWorld(true); dibujar(); },
    banco: { afuera, adentro, tablero, enseres, estructura, camara, renderer, escena, tinta, luz, lamparas, quien, persona, material },
    dispose() { observador.disconnect(); persona.dispose(); for (const x of propios) x.dispose(); renderer.dispose(); renderer.domElement.remove(); }, reducir,
  };
}
