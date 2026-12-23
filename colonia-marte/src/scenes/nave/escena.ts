/**
 * Day one of the trip, inside the ship. Nothing here weighs: the child floats, the sprout drifts, water makes spheres.
 * Light and materials are baked in Blender (docs/capturas/puente-v1/puente.py in the visual repo).
 */
import { AdditiveBlending, Color, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, NoToneMapping, PerspectiveCamera, Quaternion, Scene, ShaderMaterial, Sprite, SpriteMaterial, Vector3, WebGLRenderer } from "three";
import { resorte, type Resorte } from "../llegada/fisica";
import { alLugar, CLIMAS, crearUniformes, ponerClima, Ritmo, Tinta } from "../llegada/ilustracion";
import { cargarSitio, grano, lienzoRadial, soltarSitios, type Recursos } from "../llegada/recursos";
import { mezcla } from "../llegada/recorrido";
import { crearSuperficie } from "../llegada/superficie";
import { Flotador } from "../personas/flotar";
import { cargarPersona } from "../personas/persona";
import { dentroDe, derivar, empujar, juntar, temblar, type Gota, type Suelta, type Tubo } from "./cosas";
import { crearCielo } from "./tierra";

export const cargarNave = () => cargarSitio("nave");
export type SucesoNave = "toca" | "vuelta" | "atrapa" | "gota" | "junta";
export type MarcaNave = "brote" | "ventana" | "marte";

const TUBO: Tubo = { medio: 1.16, eje: 1.12, diagonal: 1.30, z: [-.35, 6.4] };
const CABINA = { x: .66, y: [.72, 1.42], z: [.62, 5.0] } as const;
/** Where the child stops to look out, and the red dot ahead. */
const MIRADOR = new Vector3(-.30, 1.02, .78), MARTE = new Vector3(-13.5, 9.5, -70);
/** Places of the first chapter inside the same ship: where the child stays in each one. */
const LUGARES = { comun: new Vector3(.22, 1.00, 3.35), refugio: new Vector3(-.34, .84, 2.75) } as const;
export type LugarNave = "puente" | keyof typeof LUGARES;
/** From the base of the tin to where the palm holds it. */
const AGARRE = .055;

export async function crearNave(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoNave) => void = () => {}) {
  const [nave, persona] = await Promise.all([cargarNave(), cargarPersona("exploradora")]);
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");
  contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(50, 1, .05, 900);
  escena.background = new Color("#0b0818");
  const propios: { dispose(): void }[] = [], guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const luz = { uFoco: { value: 0 }, uPunto: { value: new Vector3() }, uRadio: { value: 10 }, uGrano: { value: guardar(grano()) }, ...crearUniformes() };
  ponerClima(luz, CLIMAS.nave);
  const tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima(CLIMAS.nave);
  const superficie = crearSuperficie(guardar, luz), lam = (n: string) => nave.laminas.get(n)!;
  const parte = (r: Recursos, nombre: string, material: MeshBasicMaterial) => {
    const o = r.partes.get(nombre);
    if (!o) throw new Error(`ship model without part: ${nombre}`);
    const m = new Mesh(o.geometry, material);
    m.scale.copy(o.scale);
    m.quaternion.copy(o.quaternion);
    return { m, lugar: o.getWorldPosition(new Vector3()) };
  };
  const mPieza = superficie(lam("piezas"), false), sala = parte(nave, "Sala", superficie(lam("sala"), false));
  sala.m.position.copy(sala.lugar);
  escena.add(alLugar(sala.m));
  const cielo = crearCielo(guardar, new Vector3(-.72, .46, .52).normalize());
  escena.add(alLugar(cielo.grupo));
  const halo = guardar(lienzoRadial([[0, "rgba(255,240,225,1)"], [.10, "rgba(255,150,95,.95)"], [.30, "rgba(240,86,45,.35)"], [1, "rgba(220,60,30,0)"]], 128));
  const marte = new Sprite(guardar(new SpriteMaterial({ map: halo, blending: AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })));
  marte.position.copy(MARTE);
  marte.scale.setScalar(3.4);
  escena.add(alLugar(marte));

  // --- loose things ------------------------------------------------------------------------------------------
  let semilla = 11;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, v3 = (k: number) => new Vector3(azar() - .5, azar() - .5, azar() - .5).multiplyScalar(k);
  const suelta = (x: number, y: number, z: number, radio: number, vel: number, spin: number): Suelta => ({ pos: new Vector3(x, y, z), vel: v3(vel), giro: new Quaternion(), spin: v3(spin), radio });
  const cosas: { s: Suelta; g: Group }[] = [];
  const poner = (nombre: string, s: Suelta, eje = new Vector3()) => {
    const g = new Group(), { m } = parte(nave, nombre, mPieza);
    m.position.copy(eje);
    g.add(m);
    escena.add(g);
    cosas.push({ s, g });
    return g;
  };
  poner("Lapiz", suelta(.42, 1.42, 2.1, .06, .07, 1.6));
  alLugar(poner("Bolsa", suelta(-.62, .62, 2.3, .19, .04, .35)));
  const brote: Suelta = suelta(.34, 1.26, 1.75, .07, .05, .5), gBrote = poner("Brote", brote, new Vector3(0, -AGARRE, 0));
  brote.vel.set(-.018, .012, .010);
  const agua = guardar(new ShaderMaterial({
    transparent: true, uniforms: { uCielo: { value: new Color(.62, .80, 1) }, uCalido: { value: new Color(1, .72, .48) } },
    vertexShader: "varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    // Water with no weight is a lens: the room upside down inside, a bright rim and the lamp on top.
    fragmentShader: "uniform vec3 uCielo, uCalido; varying vec3 vN, vW; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float f = pow(1.0 - max(dot(N, V), 0.0), 2.4); vec3 c = mix(uCalido * 0.55, uCielo * 0.75, smoothstep(0.35, -0.45, N.y)); c = mix(c, uCielo * 1.15, f); c += vec3(1.0) * smoothstep(0.93, 0.965, dot(N, normalize(vec3(-0.45, 0.65, 0.60)))); gl_FragColor = vec4(c, mix(0.38, 0.96, f) + smoothstep(0.93, 0.965, dot(N, normalize(vec3(-0.45, 0.65, 0.60)))));\n#include <colorspace_fragment>\n}",
  }));
  const bola = guardar(new IcosahedronGeometry(1, 4)), gotas: Gota[] = [], mGotas: Mesh[] = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = .16 + azar() * .30;
    gotas.push({ ...suelta(.36 + Math.cos(a) * r, 1.34 + Math.sin(a) * r * .7, 1.8 + azar() * .5 - .1, .012 + azar() ** 2 * .030, .035, 0), onda: { x: 0, v: .6 } });
    const m = new Mesh(bola, agua);
    mGotas.push(m);
    escena.add(m);
  }

  // --- the child ------------------------------------------------------------------------------------------------
  const nino = new Flotador(persona.c, CABINA);
  nino.pos.set(-.30, .98, 4.3);
  nino.vel.set(.02, .01, -.10);
  nino.ocurre = ocurre;
  escena.add(persona.raiz);
  const p = persona.luz;
  p.uSol.value.set(-.35, .80, .45).normalize();
  p.uTras.value.set(.35, .10, -.90).normalize();
  p.sol.value.setRGB(1.35, 1.02, .78);
  p.cielo.value.setRGB(.58, .47, .52);
  p.suelo.value.setRGB(.40, .33, .40);
  p.contra.value.setRGB(.62, .95, 1.55);

  let ancho = 50, tiempo = 0, tomado = false, alarma = 0, metaAlarma = 0, mirando = 0, peso = 0, quiere = { x: 0, y: 0 }, corte = true;
  let meta: Suelta | null = null, estancia: Vector3 | null = null;
  const ojo = new Vector3(), ojoMeta = new Vector3(), mira = new Vector3(0, 0, -1), aux = new Vector3(), aux2 = new Vector3(), palma = new Vector3(), dedos = new Vector3(), pulgar = new Vector3(), q = new Quaternion();
  const golpe: Resorte = { x: 0, v: 0 }, tinteBase = luz.uTinte.value.clone(), soles = { sol: p.sol.value.clone(), cielo: p.cielo.value.clone() }, AMBAR = new Vector3(1.55, .72, .62);

  function encuadrar() {
    const w = Math.max(1, contenedor.clientWidth), h = Math.max(1, contenedor.clientHeight), d = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(d);
    renderer.setSize(w, h, false);
    tinta.medir(w, h, d);
    camara.aspect = w / h;
    ancho = w / h < 1 ? 66 : 50;
    camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(encuadrar);
  observador.observe(contenedor);
  encuadrar();

  /** The right hand goes for the tin when it is near; once held, it stays in front of the chest. */
  function mano(dt: number) {
    if (!tomado) {
      const cerca = meta ? nino.pos.distanceTo(meta.pos) : 9, alcanza = meta && cerca < .78;
      peso += ((alcanza ? 1 : 0) - peso) * Math.min(1, dt * 3.2);
      if (meta && cerca < .95) {
        // Eyes on it, a slow breath of air toward the hand: a child of seven can catch it.
        aux2.copy(nino.pos).add(new Vector3(.10, .06, -.34).applyAxisAngle(new Vector3(0, 1, 0), nino.rumbo)).sub(meta.pos);
        meta.vel.addScaledVector(aux2, dt * 1.6).multiplyScalar(Math.exp(-dt * 1.4));
        meta.spin.multiplyScalar(Math.exp(-dt * 1.2));
      }
      if (peso > .02 && meta) {
        nino.manos.D = persona.c.agarrar("D", nino.alCuerpo(aux.copy(meta.pos)), dedos.set(-.40, .10, -.91).normalize(), pulgar.set(0, 1, .05), .12, peso);
        nino.alMundo(persona.c.palma("D", palma));
        if (peso > .8 && palma.distanceTo(meta.pos) < .055) { tomado = true; ocurre("atrapa"); golpe.v += .5; }
      } else nino.manos.D = null;
      return;
    }
    resorte(golpe, 0, 60, 7, dt);
    peso = Math.min(1, peso + dt * 2);
    nino.manos.D = persona.c.agarrar("D", aux.set(.15, .66 + golpe.x * .1, -.25), dedos.set(-.45, .05, -.89).normalize(), pulgar.set(0, 1, .05), .5, peso);
  }

  function pintar(dt: number) {
    tiempo += dt;
    const altura = mirando > 0 ? MIRADOR.y : estancia ? estancia.y : meta && !tomado ? meta.pos.y - .10 : 1.05;
    let { x, y } = quiere;
    const parada = mirando > 0 ? MIRADOR : estancia;
    if (parada) {
      // The last metre is flown by the hands on the console: it always ends in front of the glass.
      aux.copy(parada).sub(nino.pos);
      x = Math.max(-1, Math.min(1, aux.x * 1.6 - nino.vel.x * 1.5));
      y = Math.max(-1, Math.min(1, -aux.z * 1.6 + nino.vel.z * 1.5));
      nino.rumbo += (0 - nino.rumbo) * Math.min(1, dt * 1.5);
    }
    mano(dt);
    nino.mira = mirando > 0 ? aux2.set(6, -6, -78) : meta && !tomado && nino.pos.distanceTo(meta.pos) < 3 ? meta.pos : null;
    nino.avanzar(dt, x, y, altura);
    persona.aplicar(dt);
    nino.colocar(persona.raiz);
    // Chest and head push what they meet.
    for (const { s, g } of cosas) {
      if (s === brote && tomado) continue;
      derivar(s, dt);
      if (dentroDe(TUBO, s.pos, s.vel, s.radio) > .10 && s !== brote) ocurre("toca");
      if (s !== brote) for (const h of [.02, .42]) empujar(s, aux.copy(nino.pos).setY(nino.pos.y + h), .17, nino.vel);
      g.position.copy(s.pos);
      g.quaternion.copy(s.giro);
    }
    if (tomado) {
      nino.alMundo(persona.c.palma("D", palma));
      const k = Math.min(1, dt * 14);
      brote.pos.lerp(palma, golpe.x === 0 ? 1 : Math.max(k, .5));
      brote.giro.slerp(q.copy(nino.giro), Math.min(1, dt * 6));
      gBrote.position.copy(palma);
      gBrote.quaternion.copy(brote.giro);
    }
    for (const g of gotas) {
      derivar(g, dt, .02);
      if (dentroDe(TUBO, g.pos, g.vel, g.radio, .8) > .03) g.onda.v += 2;
      for (const h of [.04, .40]) { const f = empujar(g, aux.copy(nino.pos).setY(nino.pos.y + h), .15, nino.vel); if (f > .03) { g.onda.v += 9 * f; ocurre("gota"); } }
      temblar(g, dt);
    }
    if (juntar(gotas)) ocurre("junta");
    mGotas.forEach((m, i) => {
      const g = gotas[i];
      m.visible = Boolean(g);
      if (!g) return;
      const e = Math.max(-.35, Math.min(.35, reducir ? 0 : g.onda.x));
      m.position.copy(g.pos);
      m.scale.set(g.radio * (1 - e * .5), g.radio * (1 + e), g.radio * (1 - e * .5));
    });
    cielo.girar(tiempo);
    marte.scale.setScalar(3.4 * (1 + (reducir ? 0 : Math.sin(tiempo * 1.7) * .08)));

    // Alarm: the cabin goes amber and breathes; it never flashes.
    alarma += (metaAlarma - alarma) * Math.min(1, dt * 1.6);
    const late = alarma * (reducir ? .8 : .72 + .28 * Math.sin(tiempo * 2.1));
    luz.uTinte.value.copy(tinteBase).lerp(AMBAR, late * .8);
    luz.uLuz.value = CLIMAS.nave.luz + late * .30;
    p.sol.value.copy(soles.sol).lerp(new Color(1.5, .62, .30), late * .7);
    p.cielo.value.copy(soles.cielo).lerp(new Color(.60, .28, .26), late * .6);

    // Camera: floats behind, a little higher; at the window it goes to the shoulder.
    const m = mezcla(0, 1, mirando);
    if (mirando > 0) mirando = Math.min(1, mirando + dt / 2.6);
    ojoMeta.set(nino.pos.x * .55 + .10, nino.pos.y + .34, nino.pos.z + 2.05).lerp(aux.set(camara.aspect < 1 ? -.02 : .34, 1.28, camara.aspect < 1 ? 2.9 : 2.25), m);
    ojoMeta.x = Math.max(-.62, Math.min(.62, ojoMeta.x));
    aux.set(nino.pos.x * .7 + .06, nino.pos.y + .06, nino.pos.z - 1.6).lerp(aux2.set(camara.aspect < 1 ? .10 : .34, .52, -4.2), m).sub(ojoMeta).normalize();
    const k = corte || reducir ? 1 : 1 - Math.exp(-dt * 3.2);
    corte = false;
    ojo.lerp(ojoMeta, k);
    mira.lerp(aux, k).normalize();
    camara.position.copy(ojo);
    camara.fov = ancho * (1 - m * .06);
    camara.updateProjectionMatrix();
    camara.up.set(reducir ? 0 : Math.sin(tiempo * .23) * .022, 1, 0);
    camara.lookAt(aux2.copy(ojo).add(mira));
    if (ritmo.paso(dt)) encuadrar();
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }

  return {
    pintar,
    /** `x` to the right and `y` ahead, from -1 to 1. */
    volar(x: number, y: number) { quiere = { x, y }; },
    voltear() { if (!mirando) nino.voltear(); },
    /** From now on the hand looks for the sprout. True once it holds it. */
    buscar(): boolean { meta = brote; return tomado; },
    /** True when the child is close to the glass. */
    cercaVentana: () => nino.pos.z < 1.35,
    asomar() { if (!mirando) mirando = .001; },
    /** Backdrop of the first chapter: the child is already there, with the sprout in hand. */
    estar(lugar: LugarNave) {
      const primera = !tomado;
      tomado = true;
      meta = brote;
      if (lugar === "puente") { estancia = null; mirando = 1; } else { estancia = LUGARES[lugar]; mirando = 0; }
      metaAlarma = lugar === "refugio" ? 1 : 0;
      if (primera) peso = 1;
      nino.pos.copy(estancia ?? MIRADOR);
      nino.vel.set(0, 0, 0);
      nino.rumbo = 0;
      corte = true;
    },
    alarma(si: boolean) { metaAlarma = si ? 1 : 0; },
    /** A touch on the picture (0 to 1): pushes what is there, or makes the child turn over. */
    tocar(x: number, y: number): boolean {
      const cerca = (v: Vector3, radio: number) => { aux2.copy(v).project(camara); return aux2.z < 1 && Math.hypot(((aux2.x + 1) / 2 - x) * camara.aspect, (1 - aux2.y) / 2 - y) < radio; };
      const g = gotas.find((o) => cerca(o.pos, .05));
      if (g) { g.vel.add(v3(.35)); g.onda.v += 7; ocurre("gota"); return true; }
      const c = cosas.find((o) => !(o.s === brote && tomado) && cerca(o.s.pos, .08));
      if (c) { c.s.vel.add(v3(.30)).z -= .12; c.s.spin.add(v3(5)); return true; }
      if (cerca(aux.copy(nino.pos), .16) && !mirando) { nino.voltear(); return true; }
      return false;
    },
    enPantalla(id: MarcaNave): { x: number; y: number } | null {
      if (id === "brote") aux2.copy(brote.pos); else if (id === "marte") aux2.copy(MARTE); else aux2.set(0, 1.12, -1.7);
      aux2.project(camara);
      return aux2.z > 1 ? null : { x: (aux2.x + 1) / 2, y: (1 - aux2.y) / 2 };
    },
    medidas: () => ({ triangulos: renderer.info.render.triangles, z: nino.pos.z, x: nino.pos.x, y: nino.pos.y, vel: nino.vel.length(), tomado, gotas: gotas.length, nivel: ritmo.nivel }),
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
