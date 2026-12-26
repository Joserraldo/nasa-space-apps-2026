/** Finish of what is built: paint, bare metal, rubber and cloth from the numbers each point carries, with dust where it falls, and the washes of `ilustracion.ts` on top. */
import { Color, FrontSide, MeshLambertMaterial, Vector3, type Texture } from "three";
import { crearUniformes, DECLARA, PINTA, ponerClima, type Clima } from "../../llegada/ilustracion";
import { MAMPARO } from "./medidas";
export const CLIMA_ENTRADA: Clima = { tinte: [1.02, .97, 1.10], saturacion: 1.04, luz: .88, lejos: [6, 26] };
export const crearLuz = (grano: Texture) => {
  const u = { ...crearUniformes(), uGrano: { value: grano }, uPolvo: { value: new Color("#b0643c") }, /** How dusty the airlock is, 0 to 1. */ uSucio: { value: .55 }, /** Lamp over each side. */ uLampA: { value: new Vector3(.2, 2.5, .9) }, uLampB: { value: new Vector3(0, 2.5, -1.2) } };
  ponerClima(u, CLIMA_ENTRADA); return u;
};
export type LuzEntrada = ReturnType<typeof crearLuz>;
export function crearPintura(luz: LuzEntrada, guardar: <T extends { dispose(): void }>(x: T) => T): MeshLambertMaterial {
  const m = guardar(new MeshLambertMaterial({ vertexColors: true })); m.shadowSide = FrontSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aHecho; varying vec3 vHecho, vMundo, vPropio, vNP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n vHecho = aHecho; vPropio = position; vNP = normal; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHecho, vMundo, vPropio, vNP; uniform sampler2D uGrano; uniform vec3 uPolvo, uLampA, uLampB; uniform float uSucio;${DECLARA}`)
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
      { // Metal shows the room: light above, floor below, and the lamps.
        vec3 ojoE = normalize(vMundo - cameraPosition), rE = reflect(ojoE, nW), L = vMundo.z > ${MAMPARO.z.toFixed(2)} ? uLampA : uLampB, haciaL = normalize(L - vMundo);
        float liso = vHecho.z, sube = smoothstep(-0.5, 0.9, rE.y + (cepillado - 0.5) * 0.35); vec3 cuarto = mix(vec3(0.10, 0.075, 0.085), vec3(0.78, 0.74, 0.70), sube) + vec3(0.32) * smoothstep(0.10, 0.0, abs(rE.y - 0.05)) * 0.5;
        outgoingLight = mix(outgoingLight, outgoingLight * 0.55 + cuarto * diffuseColor.rgb * 0.75, vHecho.x);
        float punto = pow(max(dot(rE, haciaL), 0.0), mix(10.0, 90.0, liso)); outgoingLight += mix(vec3(1.0, 0.93, 0.82), diffuseColor.rgb * 1.6, vHecho.x * 0.6) * punto * liso * 0.55; }
      #include <opaque_fragment>`)
      .replace("#include <tonemapping_fragment>", `vec3 hasta = vMundo - cameraPosition; vec2 plano = cara;
      vec3 v = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
      ${PINTA}
      gl_FragColor.rgb = pow(clamp(v, 0.0, 1.0), vec3(2.2));
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => "entrada1"; return m;
}
