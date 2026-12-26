/** Finish of what is built: paint, bare metal, rubber and cloth from the numbers each point carries, with dust where it falls, and the washes of `ilustracion.ts` on top. */
import { Color, FrontSide, MeshLambertMaterial, Vector3, type Material, type Texture } from "three";
import { crearUniformes, DECLARA, PINTA, ponerClima, type Clima } from "../../llegada/ilustracion";
import { MAMPARO } from "./medidas";
import type { Polvo } from "./polvo";
export const CLIMA_ENTRADA: Clima = { tinte: [1.02, .97, 1.10], saturacion: 1.04, luz: .88, lejos: [6, 26] };
export const crearLuz = (grano: Texture) => {
  const u = { ...crearUniformes(), uGrano: { value: grano }, uPolvo: { value: new Color("#b0643c") }, /** How dusty the airlock is, 0 to 1. */ uSucio: { value: .55 }, /** Lamp over each side. */ /** Outer hatch, 0 shut to 1 open: how much of the day comes in. */ uDia: { value: 0 }, uLampA: { value: new Vector3(.2, 2.5, .9) }, uLampB: { value: new Vector3(0, 2.5, -1.2) } };
  ponerClima(u, CLIMA_ENTRADA); return u;
};
export type LuzEntrada = ReturnType<typeof crearLuz>;
export function crearPintura(luz: LuzEntrada, guardar: <T extends { dispose(): void }>(x: T) => T): MeshLambertMaterial {
  const m = guardar(new MeshLambertMaterial({ vertexColors: true })); m.shadowSide = FrontSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aHecho; varying vec3 vHecho, vMundo, vPropio, vNP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n vHecho = aHecho; vPropio = position; vNP = normal; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHecho, vMundo, vPropio, vNP; uniform sampler2D uGrano; uniform vec3 uPolvo, uLampA, uLampB; uniform float uSucio, uDia;${DECLARA}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      vec3 nW = inverseTransformDirection(normal, viewMatrix), ejes = abs(vNP); float arriba = nW.y;
      // Grain belongs to the piece, so it goes with a door that swings.
      vec2 cara = ejes.y > max(ejes.x, ejes.z) ? vPropio.xz : ejes.x > ejes.z ? vPropio.zy : vPropio.xy;
      float g1 = texture2D(uGrano, cara * 0.9).r, g2 = texture2D(uGrano, cara * 4.3 + 0.37).r, cerca = 1.0 - smoothstep(2.5, 6.0, length(vMundo - cameraPosition));
      float cepillado = texture2D(uGrano, vec2(cara.x * 0.6, cara.y * 22.0)).r;
      diffuseColor.rgb *= 1.0 + (g1 - 0.5) * 0.22 + (g2 - 0.5) * 0.10 * cerca + (cepillado - 0.5) * 0.34 * vHecho.x * cerca;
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
      { // Day through the way out: a warm patch that widens on the floor and on what faces the opening.
        vec3 haciaP = vec3(0.1, 0.80, 2.0) - vMundo; float dl = length(haciaP); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.72, 0.50) * uDia * 0.85 * max(0.0, dot(nW, haciaP / dl) * 0.75 + 0.25) * smoothstep(0.15, 0.75, haciaP.z / dl) * lado2 / (0.55 + dl * dl); }
      #include <opaque_fragment>`)
      .replace("#include <tonemapping_fragment>", `vec3 hasta = vMundo - cameraPosition; vec2 plano = cara;
      vec3 v = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
      ${PINTA}
      gl_FragColor.rgb = pow(clamp(v, 0.0, 1.0), vec3(2.2));
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => "entrada2"; return m;
}

/** Dust over the suit she already wears, zone by zone. It is added to the finish of her materials from outside: nothing of the person is changed. */
export function ensuciar(materiales: readonly Material[]): (p: Polvo) => void {
  const u = { uSucia: { value: [0, 0, 0, 0] } };
  for (const m of new Set(materiales)) {
    if (m.name !== "NTraje") continue; const antes = m.onBeforeCompile.bind(m), clave = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (s, r) => {
      antes(s, r); Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vSucio;\nvoid main() {").replace("#include <project_vertex>", "#include <project_vertex>\n vSucio = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("void main() {", "varying vec3 vSucio; uniform float uSucia[4];\n float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0); return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }\nvoid main() {")
        .replace("#include <opaque_fragment>", `{ float y = vSucio.y, z0 = 1.0 - smoothstep(0.16, 0.26, y), z1 = smoothstep(0.16, 0.26, y) * (1.0 - smoothstep(0.52, 0.64, y)), z2 = smoothstep(0.52, 0.64, y); float cuanto = uSucia[0] * z0 + uSucia[1] * z1 + uSucia[2] * z2;
          float mancha = n3(vSucio * 9.0) * 0.6 + n3(vSucio * 41.0) * 0.4; outgoingLight = mix(outgoingLight, vec3(0.44, 0.17, 0.075) * (0.75 + 0.5 * mancha), clamp(cuanto * smoothstep(0.62 - 0.55 * cuanto, 0.95 - 0.35 * cuanto, mancha + 0.10) * 0.85, 0.0, 0.85)); }
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => clave() + "sucia"; m.needsUpdate = true;
  }
  return (p) => { const v = u.uSucia.value; v[0] = p.nivel("botas"); v[1] = p.nivel("piernas"); v[2] = (p.nivel("torso") + p.nivel("brazos")) / 2; };
}
