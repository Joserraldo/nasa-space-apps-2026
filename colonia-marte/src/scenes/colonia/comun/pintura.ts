/** Finish of the rooms with soft walls: woven liner with its stitching, webbing, paint and metal from the numbers each point carries, with the washes of `ilustracion.ts` on top. */
import { Color, DoubleSide, FrontSide, MeshLambertMaterial, Vector3, type Texture } from "three";
import { crearUniformes, DECLARA, PINTA } from "../../llegada/ilustracion";
import type { Hecho } from "../entrada/obra";
import { EJE, RADIO } from "../../jezero/tela";

/** Radius of the tube of cloth, height of its axis over the deck (1.20 m over the ground), and where a reading lamp hangs. */
const R = RADIO, YE = EJE - 1.2, LECTURA = { x: .92, z: 1.80, y: .66 } as const;

/** What is soft here. `brillo` below zero tells the shader it is woven: -1 cloth, -2 quilted liner, -3 webbing. */
export const BLANDOS = {
  forro: { color: "#d8d0bd", brillo: -2 }, correa: { color: "#8f7a55", brillo: -3 }, lona: { color: "#c9bda6", brillo: -1 }, saco: { color: "#b7b0a2", brillo: -1 }, estera: { color: "#8d8577", brillo: -1 },
} as const satisfies Record<string, Hecho>;
export const tela = (color: string): Hecho => ({ color, brillo: -1 });

export const crearLuz = (grano: Texture) => ({ ...crearUniformes(), uGrano: { value: grano }, uCalida: { value: 0 }, uLectura: { value: 0 }, uFoco: { value: new Vector3(LECTURA.x - .03, LECTURA.y - .02, LECTURA.z - .06) }, uAmpolla: { value: new Color("#ffbe6e") } });
export type LuzCasa = ReturnType<typeof crearLuz>;

export function crearPintura(luz: LuzCasa, guardar: <T extends { dispose(): void }>(x: T) => T, dosCaras = false): MeshLambertMaterial {
  const m = guardar(new MeshLambertMaterial({ vertexColors: true })); m.shadowSide = FrontSide; if (dosCaras) m.side = DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, luz);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aHecho; varying vec3 vHecho, vMundo, vPropio, vNP;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n vHecho = aHecho; vPropio = position; vNP = normal; vMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vHecho, vMundo, vPropio, vNP; uniform sampler2D uGrano; uniform vec3 uFoco, uAmpolla; uniform float uCalida, uLectura;${DECLARA}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      vec3 nW = inverseTransformDirection(normal, viewMatrix), ejes = abs(vNP);
      vec2 cara = ejes.y > max(ejes.x, ejes.z) ? vPropio.xz : ejes.x > ejes.z ? vPropio.zy : vPropio.xy;
      float g1 = texture2D(uGrano, cara * 0.9).r, g2 = texture2D(uGrano, cara * 4.3 + 0.37).r, cerca = 1.0 - smoothstep(2.0, 5.0, length(vMundo - cameraPosition));
      float tejido = step(vHecho.z, -0.5);
      diffuseColor.rgb *= 1.0 + (g1 - 0.5) * 0.20 + (g2 - 0.5) * 0.10 * cerca;
      // Weave: threads crossing, seen only from near.
      if (tejido > 0.5) { vec2 h = cara * 420.0; float fino = 1.0 - smoothstep(0.5, 1.6, max(fwidth(h.x), fwidth(h.y))); diffuseColor.rgb *= 1.0 + (sin(h.x) * sin(h.y)) * 0.10 * fino + (texture2D(uGrano, cara * vec2(31.0, 3.0)).r - 0.5) * 0.14 * cerca; }
      // Seams of the liner: two rows of stitches beside each strap and hoop, and a soft shade in the fold.
      if (vHecho.z < -1.5 && vHecho.z > -2.5) {
        float th = atan(vPropio.x, vPropio.y - ${YE.toFixed(3)}) * ${R.toFixed(3)}, z = vPropio.z, dt = 9.0, dz = 9.0;
        ${[0, 26, 47, 80, 101].map((a) => `dt = min(dt, abs(abs(th) - ${(a * Math.PI / 180 * R).toFixed(3)}));`).join(" ")}
        ${[1.62, .88, .18, -.5, -1.2, -1.9, -2.5].map((z) => `dz = min(dz, abs(z - (${z.toFixed(2)})));`).join(" ")}
        float hilo = max((1.0 - smoothstep(0.0020, 0.0045, abs(dt - 0.040))) * step(0.45, fract(z * 55.0)), (1.0 - smoothstep(0.0020, 0.0045, abs(dz - 0.040))) * step(0.45, fract(th * 55.0)));
        diffuseColor.rgb *= (1.0 - 0.45 * hilo * cerca) * (1.0 - 0.16 * (1.0 - smoothstep(0.02, 0.12, min(dt, dz))));
      }
      // Webbing: ribs along it.
      if (vHecho.z < -2.5) diffuseColor.rgb *= 0.90 + 0.14 * step(0.5, fract((cara.x + cara.y) * 90.0)) * cerca + 0.05;
      // Edges rubbed by hands.
      float dobla = length(fwidth(vNP)) / max(length(fwidth(vPropio)), 1e-5), canto = smoothstep(45.0, 150.0, dobla) * cerca * vHecho.y * smoothstep(0.34, 0.58, g2 * 0.6 + g1 * 0.4);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.42, 0.41, 0.42), diffuseColor.rgb * 1.5 + 0.03, vHecho.x), 0.7 * canto);`)
      .replace("#include <opaque_fragment>", `
      { // Metal and polish show the room: light above, floor below.
        vec3 ojoE = normalize(vMundo - cameraPosition), rE = reflect(ojoE, nW), haciaL = normalize(vec3(0.0, ${(YE + R - .2).toFixed(2)}, vMundo.z > -0.1 ? 1.0 : -1.2) - vMundo);
        float liso = max(vHecho.z, 0.0), sube = smoothstep(-0.5, 0.9, rE.y); vec3 cuarto = mix(vec3(0.10, 0.075, 0.085), mix(vec3(0.76, 0.76, 0.78), vec3(0.72, 0.46, 0.28), uCalida), sube);
        outgoingLight = mix(outgoingLight, outgoingLight * 0.55 + cuarto * diffuseColor.rgb * 0.75, vHecho.x);
        outgoingLight += mix(vec3(1.0, 0.96, 0.92), vec3(1.0, 0.72, 0.42), uCalida) * pow(max(dot(rE, haciaL), 0.0), mix(10.0, 90.0, liso)) * liso * 0.45; }
      if (uLectura > 0.0) { // Her reading lamp: a small warm bulb that fills her bunk and spills a little out.
        vec3 a = uFoco - vMundo; float d2 = dot(a, a); outgoingLight += diffuseColor.rgb * uAmpolla * uLectura * 0.30 * (0.3 + 0.7 * abs(dot(normalize(a), nW))) / (0.12 + d2 * 1.8) * (1.0 - smoothstep(0.6, 1.3, d2)); }
      #include <opaque_fragment>`)
      .replace("#include <tonemapping_fragment>", `vec3 hasta = vMundo - cameraPosition; vec2 plano = cara;
      vec3 v = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
      ${PINTA}
      gl_FragColor.rgb = pow(clamp(v, 0.0, 1.0), vec3(2.2));
      #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => "casa1"; return m;
}
