/**
 * Colour, sky and illustrated finish of the Jezero exterior. The washes and the paper are the shared ones (llegada/ilustracion.ts) and live in
 * each surface, tied to the world. The sky is painted apart: the same stains, on the sky, would look like rain clouds.
 */
import { BackSide, Color, FrontSide, MeshLambertMaterial, ShaderMaterial, Vector3, type IUniform, type Texture } from "three";
import { DECLARA_GRAVA, SUELO_REAL } from "./grava";
import { BUCLE_LUZ, LUZ_DOS_MAPAS } from "./sombra";
import { crearUniformes, DECLARA, PINTA, ponerClima, type Clima } from "../llegada/ilustracion";

export const CLIMA_JEZERO: Clima = { tinte: [1.0, .93, 1.24], saturacion: 1.0, luz: .90, lejos: [18, 260] };
export const COLOR = {
  polvo: "#bd7a50", sombra: "#97583f", claro: "#d9a87c", basalto: "#6b5257", losa: "#d3a582",
  horizonte: "#e6b88f", alto: "#b98374", halo: "#a9bccb",
  /** Air between here and the rim: a little deeper than the horizon, so the skyline still reads. */
  aire: "#d8a284",
} as const;

/** Low in the west-south-west, above the rover: seen from the start, with long shadows that come towards her. */
export const SOL = new Vector3(-.952, .172, .252).normalize();
/** Half of the Sun as seen from Mars, in radians: 0.35 degrees across, two thirds of what it measures from the Earth. */
export const RADIO_SOL = .35 / 2 * Math.PI / 180;

export const crearLuz = (grano: Texture) => {
  const u = { ...crearUniformes(), uGrano: { value: grano } };
  ponerClima(u, CLIMA_JEZERO);
  return u;
};
type Luz = ReturnType<typeof crearLuz>;

/** `suelo` mixes the three dusts, `lejos` is the same without small detail; `roca` is stone (worn edges, shade in its hollows and at its foot, dust on what looks up); `losa` has sand blown over it; `liso` is one colour. */
type Acabado = "suelo" | "monton" | "lejos" | "roca" | "losa" | "liso";
const POLVOS = `float ancha = texture2D(uGrano, vMundo.xz * 0.0045).r + 0.5 * texture2D(uGrano, vMundo.zx * 0.017).r - 0.25;
    diffuseColor.rgb = mix(diffuseColor.rgb, uClaro, 0.60 * smoothstep(0.48, 0.66, ancha));
    diffuseColor.rgb = mix(diffuseColor.rgb, uSombra, max(0.55 * (1.0 - smoothstep(0.32, 0.46, ancha)), 0.85 * (1.0 - smoothstep(0.80, 0.97, arriba))));`;
/** Beds of rock where the ground is steep: uneven bands that follow the height, with dust left on the ledges. */
const CAPAS = `float cota = vMundo.y + 0.9 * (texture2D(uGrano, vMundo.xz * 0.006).r - 0.5), empina = (1.0 - smoothstep(0.76, 0.93, arriba));
    float banda = texture2D(uGrano, vec2(cota * 0.021, 0.31)).r, junta = texture2D(uGrano, vec2(cota * 0.083, 0.77) + vMundo.xz * 0.0007).r;
    vec3 capa = mix(uSombra * 0.72, uClaro * 0.94, smoothstep(0.36, 0.64, banda)) * mix(0.70, 1.06, smoothstep(0.34, 0.50, junta));
    diffuseColor.rgb = mix(diffuseColor.rgb, capa, 0.86 * empina);`;
const TONO: Record<Acabado, string> = {
  // Steep ground keeps its beds of rock, drawn over the sand.
  suelo: SUELO_REAL + CAPAS + "diffuseColor.rgb *= 1.0 - 0.30 * max(0.0, -vHondo);",
  monton: SUELO_REAL,
  // Gullies keep the shade and crests the dust: against the light, relief alone would not show.
  lejos: POLVOS + "diffuseColor.rgb = mix(diffuseColor.rgb, mix(uClaro, uSombra * 0.5, smoothstep(0.15, 0.85, vHondo)), 0.62 * smoothstep(110.0, 240.0, length(vMundo.xz)));",
  losa: "diffuseColor.rgb = mix(diffuseColor.rgb, uPolvo, 0.75 * smoothstep(0.47, 0.60, 0.6 * texture2D(uGrano, vMundo.xz * 0.021).r + 0.4 * texture2D(uGrano, vMundo.zx * 0.09).r));",
  roca: /* glsl */`
    vec3 nR = inverseTransformDirection(normal, viewMatrix), peso = nR * nR; peso *= peso; peso /= peso.x + peso.y + peso.z; float cercaR = 1.0 - smoothstep(5.0, 14.0, length(vMundo - cameraPosition));
    // Seen from the side it falls on, so nothing is stretched into streaks.
    #define PIEL(k) (texture2D(uGrano, vMundo.zy * k).r * peso.x + texture2D(uGrano, vMundo.xz * k + 0.3).r * peso.y + texture2D(uGrano, vMundo.xy * k + 0.6).r * peso.z)
    float mota = PIEL(0.37), pinta = PIEL(1.3);
    // Patches of another mineral and coarse grain.
    diffuseColor.rgb *= 1.0 + (mota - 0.5) * 0.30 + (pinta - 0.5) * 0.08 * cercaR;
    // Edges rubbed bright, dark in the hollows and where it goes into the sand.
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.28 + 0.012, vRoca.x * smoothstep(0.28, 0.62, pinta));
    diffuseColor.rgb *= (1.0 - 0.55 * vRoca.y) * mix(0.62, 1.0, smoothstep(0.0, 0.22, vRoca.z - 0.12 * step(0.135, vTam)));
    // Pale dust on what looks up, and a film of it splashed round the foot.
    float encima = smoothstep(0.58, 0.98, arriba + (mota - 0.5) * 0.7) * (1.0 - 0.6 * vRoca.x);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(uPolvo, uClaro, 0.55), 0.72 * encima * (1.0 - 0.7 * vRoca.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, uPolvo, 0.55 * (1.0 - smoothstep(0.02, 0.14, vRoca.z - 0.12 * step(0.135, vTam) + (pinta - 0.5) * 0.12)));
    // Light thrown back by the warm ground: their shaded side stays a violet brown, as the shade round it.
    totalEmissiveRadiance += diffuseColor.rgb * vec3(0.46, 0.23, 0.09) * (1.0 - 0.7 * clamp(arriba, 0.0, 1.0));
    // The dark ones too: they give back little of their own.
    totalEmissiveRadiance += vec3(0.034, 0.014, 0.004) * (1.0 - clamp(arriba, 0.0, 1.0));
    // Far off, the small ones take the colour of the ground: no rows of dark dots.
    float perdida = smoothstep(4.0, 17.0, length(vMundo - cameraPosition)) * (1.0 - smoothstep(0.14, 0.5, vTam));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(uPolvo, uClaro, 0.3), 0.7 * perdida);
    // And the light of the ground: they stop turning a dark side to her.
    normal = normalize(mix(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, 0.5 * perdida));
    // Rough to the light only in patches, of one size or another; the rest of each face is smooth.
    if (cercaR > 0.0) {
      float zona = PIEL(0.11), aspera = smoothstep(0.52, 0.66, zona), escala = mix(0.35, 1.0, step(0.5, PIEL(0.05))); vec2 e = vec2(0.012, 0.0); float h0 = PIEL(escala);
      #define SUBE(d) (texture2D(uGrano, (vMundo.zy + d.zy) * escala).r * peso.x + texture2D(uGrano, (vMundo.xz + d.xz) * escala + 0.3).r * peso.y + texture2D(uGrano, (vMundo.xy + d.xy) * escala + 0.6).r * peso.z - h0)
      vec3 g = vec3(SUBE(e.xyy), SUBE(e.yxy), SUBE(e.yyx)); g -= nR * dot(g, nR);
      normal = normalize((viewMatrix * vec4(normalize(nR - g * (0.15 + 1.1 * aspera) * cercaR), 0.0)).xyz);
    }`,
  liso: "",
};

export function crearPintura(guardar: <T extends { dispose(): void }>(x: T) => T, luz: Luz & Record<string, IUniform>) {
  const polvos: Record<string, IUniform> = { uPolvo: { value: new Color(COLOR.polvo) }, uSombra: { value: new Color(COLOR.sombra) }, uClaro: { value: new Color(COLOR.claro) } };
  return (color: string, acabado: Acabado = "liso", flatShading = false): MeshLambertMaterial => {
    // The ground bends without corners, so it takes one plane for all of it: choosing one per triangle would show the triangles.
    const hondo = acabado === "suelo" || acabado === "monton" || acabado === "lejos", arena = acabado === "suelo" || acabado === "monton";
    const [atributo, pasa, varia] = acabado === "roca" ? ["attribute vec3 aRoca; varying vec3 vRoca; varying float vTam;", ` vRoca = aRoca; vTam = 1.0;
        #ifdef USE_BATCHING
          vTam = length(batchingMatrix[0].xyz);
        #endif`, " varying vec3 vRoca; varying float vTam;"] : ["", "", ""];
    const m = guardar(new MeshLambertMaterial({ color, flatShading }));
    if (!arena) m.shadowSide = FrontSide;           // the shadow begins where the thing touches the ground
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, luz, polvos);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vMundo;${hondo ? " attribute float aHondo; varying float vHondo;" : ""} ${atributo}`)
        .replace("#include <project_vertex>", `#include <project_vertex>
        vec4 enMundo = vec4(transformed, 1.0);
        #ifdef USE_BATCHING
          enMundo = batchingMatrix * enMundo;
        #endif
        #ifdef USE_INSTANCING
          enMundo = instanceMatrix * enMundo;
        #endif
        vMundo = (modelMatrix * enMundo).xyz;${hondo ? " vHondo = aHondo;" : ""}${pasa}`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vMundo;${hondo ? " varying float vHondo;" : ""} uniform sampler2D uGrano; uniform vec3 uPolvo, uSombra, uClaro;${varia}${DECLARA}${arena ? DECLARA_GRAVA : ""}`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nfloat arriba = inverseTransformDirection(normal, viewMatrix).y;\n${TONO[acabado]}`)
        .replace("#include <shadowmap_pars_fragment>", `#include <shadowmap_pars_fragment>\n${LUZ_DOS_MAPAS}`)
        .replace("#include <lights_fragment_begin>", BUCLE_LUZ)
        // Washes first and air afterwards: what is far is lost in clean dust.
        .replace("#include <tonemapping_fragment>", `vec3 hasta = vMundo - cameraPosition, cara = abs(normalize(cross(dFdx(vMundo), dFdy(vMundo))));
        vec2 plano = ${hondo ? "vMundo.xz + vMundo.y * vec2(0.61, 0.79)" : "cara.y > 0.6 ? vMundo.xz : cara.x > cara.z ? vMundo.zy : vMundo.xy"};
        vec3 v = pow(clamp(gl_FragColor.rgb, 0.0, 1.0), vec3(1.0 / 2.2));
        ${PINTA}
        gl_FragColor.rgb = pow(clamp(v, 0.0, 1.0), vec3(2.2));
        #include <tonemapping_fragment>`);
    };
    m.customProgramCacheKey = () => `jezero2-${acabado}`;
    return m;
  };
}

/** Dust in the air: paler at the horizon, and blue only round the low Sun. */
export function crearCielo(luz: Luz): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { uGrano: luz.uGrano, uSol: { value: SOL }, uRadio: { value: RADIO_SOL }, uHorizonte: { value: new Color(COLOR.horizonte) }, uAlto: { value: new Color(COLOR.alto) }, uHalo: { value: new Color(COLOR.halo) } },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */`
      uniform vec3 uSol, uHorizonte, uAlto, uHalo; uniform float uRadio; uniform sampler2D uGrano; varying vec3 vD;
      void main() {
        vec3 d = normalize(vD);
        float a = length(d - uSol);                                  // as good as the angle, and exact where it is tiny
        vec3 c = mix(uHorizonte, uAlto, smoothstep(0.0, 0.42, d.y));
        c = mix(c, uHalo, 0.80 * exp(-a * a / 0.030));
        c = mix(c, vec3(0.86, 0.91, 0.94), 0.75 * exp(-a / 0.035));
        c = mix(c, vec3(1.0, 0.99, 0.95), 1.0 - smoothstep(uRadio * 0.85, uRadio * 1.15, a));
        // Paper alone, tied to the sky; it also hides the steps of the gradient.
        c *= 1.0 + (texture2D(uGrano, vec2(atan(d.x, d.z), d.y) * 9.0).r - 0.5) * 0.05;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
