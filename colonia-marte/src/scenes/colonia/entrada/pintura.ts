/** Finish of what is built: paint, bare metal, rubber and cloth from the numbers each point carries, with dust where it falls, and the washes of `ilustracion.ts` on top. */
import { Color, FrontSide, MeshLambertMaterial, ShaderChunk, Vector3, type Material, type Texture } from "three";
import { crearUniformes, DECLARA, PINTA, ponerClima, type Clima } from "../../llegada/ilustracion";
import { ESCOTILLA, MAMPARO, PASO, R, VENTANILLA } from "./medidas";
import type { Polvo } from "./polvo";
import { CHAPA, crearChapa, HOJAS_CHAPA } from "./chapa";
import { CUADERNAS, FILAS } from "./estructura";
export const CLIMA_ENTRADA: Clima = { tinte: [1.02, .97, 1.10], saturacion: 1.04, luz: .88, lejos: [6, 26] };
export const crearLuz = (grano: Texture) => {
  const u = { ...crearUniformes(), uGrano: { value: grano }, uChapa: { value: crearChapa({ cuadernas: CUADERNAS, filas: FILAS }) }, uPolvo: { value: new Color("#b4602c") }, /** How dusty the airlock is, 0 to 1. */ uSucio: { value: .55 }, /** Lamp over each side. */ /** Outer hatch, 0 shut to 1 open: how much of the day comes in. */ uDia: { value: 0 }, uLampA: { value: new Vector3(.2, 2.5, .9) }, uLampB: { value: new Vector3(0, 2.5, -1.2) } };
  ponerClima(u, CLIMA_ENTRADA); return u;
};
export type LuzEntrada = ReturnType<typeof crearLuz>;
/** The parting wall stands between each lamp and the other side: what does not see it through the opening is dark, and that is known without looking at the shadow map. */
const LUCES = ShaderChunk.lights_fragment_begin.replace(/(getSpotLightInfo\( spotLight, geometryPosition, directLight \);)/, `$1
		{ vec3 deL = UNROLLED_LOOP_INDEX == 0 ? uLampA : uLampB; if ((deL.z - ${MAMPARO.z.toFixed(2)}) * (vMundo.z - ${MAMPARO.z.toFixed(2)}) < 0.0) { vec3 cruza = mix(deL, vMundo, (${MAMPARO.z.toFixed(2)} - deL.z) / (vMundo.z - deL.z)); if (distance(cruza.xy, vec2(0.0, ${PASO.centro})) > ${(PASO.radio + .10).toFixed(2)}) { directLight.visible = false; directLight.color = vec3(0.0); } } }`);
if (!LUCES.includes("deL")) throw new Error("three changed its spot lights: see LUCES");
/** Where in the picture of `chapa.ts` a piece is: from metres to its coordinates. */
const enChapa = (p: (typeof HOJAS_CHAPA)[keyof typeof HOJAS_CHAPA], u: string, v: string): string => `vec2(${(p.x / CHAPA.ancho).toFixed(5)} + clamp((${u} - ${p.u0.toFixed(4)}) * ${(p.w / CHAPA.ancho / (p.u1 - p.u0)).toFixed(6)}, 0.0, ${(p.w / CHAPA.ancho).toFixed(5)}), ${(p.y / CHAPA.alto).toFixed(5)} + clamp((${v} - ${p.v0.toFixed(4)}) * ${(p.h / CHAPA.alto / (p.v1 - p.v0)).toFixed(6)}, 0.0, ${(p.h / CHAPA.alto).toFixed(5)}))`;
/** Joints, rivets, dents and wear, only on what is sheet; the look is taken always so that the picture is filtered well. */
const DE_CHAPA = `
      { float giro = atan(vMundo.x, vMundo.z) * ${R.toFixed(2)}; if (giro < 0.0) giro += ${(2 * Math.PI * R).toFixed(5)};
        float adelante = step(${MAMPARO.z.toFixed(2)}, vMundo.z), deHoja = abs(vPropio.x) - ${Math.abs(ESCOTILLA.afuera.gozne).toFixed(2)};
        vec2 uvC = vChapa < 1.5 ? ${enChapa(HOJAS_CHAPA.muro, "giro", "vMundo.y")} : vChapa < 2.5 ? mix(${enChapa(HOJAS_CHAPA.taller, "vMundo.x", "vMundo.y")}, ${enChapa(HOJAS_CHAPA.esclusa, "vMundo.x", "vMundo.y")}, adelante) : ${enChapa(HOJAS_CHAPA.hoja, "deHoja", "vPropio.y")};
        vec3 ch = texture2D(uChapa, uvC).rgb;
        // Only the faces that were painted: not the sides of a plate nor the lining of the opening.
        float vale = step(0.5, vChapa) * step(vChapa, 3.5) * (vChapa < 1.5 ? 1.0 : vChapa < 2.5 ? step(0.9, abs(vNP.z)) : step(0.6, vNP.z));
        diffuseColor.rgb *= 1.0 + (ch.r - 0.502) * 1.15 * vale;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.46, 0.37, 0.31), ch.g * vale);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.77, 0.72), ch.b * 0.8 * vale); }`;
/**
 * Thick window glass, not truly clear: what would be behind it is worked out from the line of sight (the plain of Mars beyond the outer leaf, else a lit room),
 * seen greenish and darker towards the rim, with the wall of its thickness showing on one side and two reflections on the near face.
 */
const DE_VIDRIO = `
      if (vChapa > 3.5) { vec3 ojoV = normalize(vMundo - cameraPosition); float lx = vPropio.x - sign(vPropio.x) * ${Math.abs(ESCOTILLA.afuera.gozne).toFixed(2)};
        vec2 q = vec2(-lx * sign(ojoV.z), vPropio.y - ${VENTANILLA.y.toFixed(3)}) / ${VENTANILLA.radio.toFixed(3)};
        vec3 lejos3 = vMundo + ojoV * (1.5 / max(abs(ojoV.z), 0.25));
        vec3 detras;
        if (vMundo.z > 1.0 && ojoV.z > 0.0) { float loma = 0.025 + 0.012 * sin(ojoV.x * 17.0) + 0.006 * sin(ojoV.x * 43.0);
          detras = mix(mix(vec3(0.22, 0.075, 0.035), vec3(0.36, 0.15, 0.07), smoothstep(-0.35, 0.0, ojoV.y)), mix(vec3(0.62, 0.34, 0.18), vec3(0.45, 0.24, 0.15), smoothstep(0.0, 0.4, ojoV.y)), smoothstep(loma - 0.008, loma + 0.008, ojoV.y)); }
        else { detras = mix(vec3(0.085, 0.040, 0.022), vec3(0.62, 0.40, 0.20), smoothstep(0.45, 1.25, lejos3.y));
          detras *= 1.0 - 0.60 * (1.0 - smoothstep(0.07, 0.11, abs(fract(lejos3.x * 2.6 + 0.2) - 0.5))) - 0.50 * (1.0 - smoothstep(0.025, 0.05, abs(lejos3.y - 0.95)));
          detras += vec3(0.9, 0.72, 0.45) * smoothstep(0.30, 0.10, length((lejos3.xy - vec2(0.12, 1.62)) * vec2(1.0, 1.7))); }
        // The far edge of the hole through the thickness, moved over by where one looks from.
        float fondo = length(q + vec2(-ojoV.x * sign(ojoV.z), ojoV.y) * 0.45), r = length(q);
        vec3 vidrio = detras * vec3(0.62, 0.82, 0.80);
        vidrio = mix(vidrio, vec3(0.012, 0.030, 0.030), smoothstep(0.80, 0.96, fondo));
        vidrio = mix(vidrio, vec3(0.10, 0.24, 0.22), smoothstep(0.82, 0.98, r) * 0.75);
        float raya = q.x * 0.72 - q.y * 0.70 + (ojoV.x + ojoV.y) * 0.6;
        float brillo = (1.0 - smoothstep(0.10, 0.17, abs(raya + 0.34))) * 0.16 + (1.0 - smoothstep(0.02, 0.06, abs(raya + 0.05))) * 0.12;
        brillo += (1.0 - smoothstep(0.03, 0.09, abs(r - 0.78))) * smoothstep(0.35, 0.95, dot(q / max(r, 0.001), vec2(-0.66, 0.75))) * 0.55;
        outgoingLight = vidrio + vec3(1.0, 0.95, 0.90) * brillo * (1.0 - smoothstep(0.90, 1.0, r)); }`;
export function crearPintura(luz: LuzEntrada, guardar: <T extends { dispose(): void }>(x: T) => T): MeshLambertMaterial {
  const m = guardar(new MeshLambertMaterial({ vertexColors: true })); m.shadowSide = FrontSide; guardar(luz.uChapa.value);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aHecho; varying vec3 vHecho, vMundo, vPropio, vNP; varying float vChapa;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n vChapa = floor(aHecho.z * 0.5 + 0.001); vHecho = vec3(aHecho.xy, aHecho.z - 2.0 * vChapa); vPropio = position; vNP = normal; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHecho, vMundo, vPropio, vNP; varying float vChapa; uniform sampler2D uGrano, uChapa; uniform vec3 uPolvo, uLampA, uLampB; uniform float uSucio, uDia;${DECLARA}`)
      .replace("#include <lights_fragment_begin>", LUCES)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      vec3 nW = inverseTransformDirection(normal, viewMatrix), ejes = abs(vNP); float arriba = nW.y;
      // Grain belongs to the piece, so it goes with a door that swings.
      vec2 cara = ejes.y > max(ejes.x, ejes.z) ? vPropio.xz : ejes.x > ejes.z ? vPropio.zy : vPropio.xy;
      float g1 = texture2D(uGrano, cara * 0.9).r, g2 = texture2D(uGrano, cara * 4.3 + 0.37).r, cerca = 1.0 - smoothstep(2.5, 6.0, length(vMundo - cameraPosition));
      float cepillado = texture2D(uGrano, vec2(cara.x * 0.6, cara.y * 22.0)).r;
      diffuseColor.rgb *= 1.0 + (g1 - 0.5) * 0.22 + (g2 - 0.5) * 0.10 * cerca + (cepillado - 0.5) * 0.34 * vHecho.x * cerca;
      ${DE_CHAPA}
      // Where a surface bends sharply it is an edge: hands and tools rub it bright.
      float dobla = length(fwidth(vNP)) / max(length(fwidth(vPropio)), 1e-5), canto = smoothstep(45.0, 150.0, dobla) * cerca * vHecho.y * smoothstep(0.34, 0.58, g2 * 0.6 + g1 * 0.4);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.42, 0.41, 0.42), diffuseColor.rgb * 1.5 + 0.03, vHecho.x), 0.75 * canto);
      // Dust comes in with the boots and stays on this side: on what looks up, and low on the walls.
      float lado = smoothstep(${(MAMPARO.z - .06).toFixed(2)}, ${(MAMPARO.z + .06).toFixed(2)}, vMundo.z), sucio = uSucio * mix(0.16, 1.0, lado);
      float cae = smoothstep(0.55, 0.95, arriba + (g1 - 0.5) * 0.5) * 0.62 + (1.0 - smoothstep(0.02, 0.50, vMundo.y + (g1 - 0.5) * 0.35)) * 0.34;
      diffuseColor.rgb = mix(diffuseColor.rgb, uPolvo, clamp(cae * sucio * smoothstep(0.05, 0.85, g1 * 0.75 + g2 * 0.25), 0.0, 0.7));`)
      .replace("#include <opaque_fragment>", `
      float lado2 = step(${MAMPARO.z.toFixed(2)}, vMundo.z);
      { // Metal shows the room: light above, floor below, and the lamps.
        vec3 ojoE = normalize(vMundo - cameraPosition), rE = reflect(ojoE, nW), L = vMundo.z > ${MAMPARO.z.toFixed(2)} ? uLampA : uLampB, haciaL = normalize(L - vMundo);
        float liso = vHecho.z, sube = smoothstep(-0.5, 0.9, rE.y + (cepillado - 0.5) * 0.35); vec3 cuarto = mix(vec3(0.10, 0.075, 0.085), vec3(0.78, 0.74, 0.70), sube) + vec3(0.32) * smoothstep(0.10, 0.0, abs(rE.y - 0.05)) * 0.5;
        outgoingLight = mix(outgoingLight, outgoingLight * 0.55 + cuarto * diffuseColor.rgb * 0.75, vHecho.x);
        float punto = pow(max(dot(rE, haciaL), 0.0), mix(10.0, 90.0, liso)); outgoingLight += mix(vec3(1.0, 0.93, 0.82), diffuseColor.rgb * 1.6, vHecho.x * 0.6) * punto * liso * 0.55; }
      ${DE_VIDRIO}
      { // Day through the way out: a warm patch that widens on the floor and on what faces the opening.
        vec3 haciaP = vec3(0.1, 0.80, 2.0) - vMundo; float dl = length(haciaP); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.72, 0.50) * uDia * 0.85 * max(0.0, dot(nW, haciaP / dl) * 0.75 + 0.25) * smoothstep(0.15, 0.75, haciaP.z / dl) * lado2 / (0.55 + dl * dl); }
      #include <opaque_fragment>`)
      .replace("#include <tonemapping_fragment>", `vec3 hasta = vMundo - cameraPosition; vec2 plano = cara;
      vec3 v = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
      ${PINTA}
      gl_FragColor.rgb = pow(clamp(v, 0.0, 1.0), vec3(2.2));
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => "entrada5"; return m;
}

/** Dust over the suit she already wears, zone by zone. It is added to the finish of her materials from outside: nothing of the person is changed. */
export function ensuciar(materiales: readonly Material[]): (p: Polvo) => void {
  const u = { uSucia: { value: [0, 0, 0, 0] } };
  for (const m of new Set(materiales)) {
    const antes = m.onBeforeCompile.bind(m), clave = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (s, r) => {
      antes(s, r); Object.assign(s.uniforms, u);
      // `vP` is the place on the body at rest: the stain goes with the cloth.
      s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform float uSucia[4];\n float hS(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n float nS(vec3 p){ vec3 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(hS(i), hS(i + e.yxx), f.x), mix(hS(i + e.xyx), hS(i + e.yyx), f.x), f.y), mix(mix(hS(i + e.xxy), hS(i + e.yxy), f.x), mix(hS(i + e.xyy), hS(i + e.yyy), f.x), f.y), f.z); }\nvoid main() {")
        .replace("vec3 amb = mix(suelo", `{ float y = vP.y, brazo = smoothstep(0.16, 0.20, abs(vP.x)), z0 = 1.0 - smoothstep(0.13, 0.20, y), z1 = smoothstep(0.13, 0.20, y) * (1.0 - smoothstep(0.50, 0.60, y)), z2 = smoothstep(0.50, 0.60, y);
          float cuanto = uSucia[0] * z0 + uSucia[1] * z1 * mix(1.0, 0.55, smoothstep(0.2, 0.5, y)) + mix(uSucia[2], uSucia[3], brazo) * z2, mancha = nS(vP * 11.0) * 0.6 + nS(vP * 47.0) * 0.4;
          a = mix(a, mix(vec3(0.34, 0.115, 0.030), vec3(0.20, 0.062, 0.018), z0) * (0.75 + 0.5 * mancha), clamp(smoothstep(0.95 - 0.95 * cuanto, 1.25 - 0.80 * cuanto, mancha + 0.06) * mix(0.66, 0.84, z0) * min(1.0, cuanto * 3.0), 0.0, 0.84)); }
        vec3 amb = mix(suelo`);
    };
    m.customProgramCacheKey = () => clave() + "sucia"; m.needsUpdate = true;
  }
  return (p) => { const v = u.uSucia.value; v[0] = p.nivel("botas"); v[1] = p.nivel("piernas"); v[2] = p.nivel("torso"); v[3] = p.nivel("brazos"); };
}
