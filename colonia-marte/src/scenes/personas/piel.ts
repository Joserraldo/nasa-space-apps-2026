/**
 * Look of the people: clean, detailed 3D. Soft light that wraps, blood under the skin where light ends, shade gathered in the model (`_tono.w`),
 * and the colours of the place on top. Works on a skinned body.
 */
import { Color, DoubleSide, ShaderMaterial, Vector3, type Texture } from "three";

/** Light of a place as people receive it. */
export const crearAmbiente = () => ({ uSol: { value: new Vector3(-.55, .62, .55).normalize() }, uTras: { value: new Vector3(.62, .30, -.72).normalize() }, sol: { value: new Color(1.75, 1.32, .98) }, cielo: { value: new Color(.50, .40, .74) }, suelo: { value: new Color(.52, .30, .38) }, contra: { value: new Color(1.25, .78, .52) } });
export type Ambiente = ReturnType<typeof crearAmbiente>;
export type Parte = "Piel" | "Pelo" | "Ceja" | "Parpado" | "Ojo" | "Tela" | "Punto" | "Ribete" | "Pantalon" | "Bota" | "Suela" | "Luna" | "Mano" | "Mono" | "Mono2" | "Chaleco" | "Refuerzo" | "Aro" | "Velcro" | "Luz";
const TELA: Record<Exclude<Parte, "Ojo">, { color: string; brillo: number; piel?: boolean; grano?: number }> = {
  Piel: { color: "#c98a62", brillo: .11, piel: true }, Mano: { color: "#c58a6c", brillo: .10, piel: true },
  // Suit of the explorer: warm yellow stands out both in the violet ship and on the red ground.
  Mono: { color: "#dd9a35", brillo: .02, grano: .10 }, Mono2: { color: "#cf8a2c", brillo: .02, grano: .10 }, Chaleco: { color: "#3f3a86", brillo: .05, grano: .05 }, Refuerzo: { color: "#cf5a35", brillo: .05, grano: .05 },
  Aro: { color: "#d9d4e6", brillo: .55 }, Velcro: { color: "#2c2747", brillo: 0, grano: .45 }, Luz: { color: "#8ff0d8", brillo: .5 }, Pelo: { color: "#3b2019", brillo: .16 }, Ceja: { color: "#3d231b", brillo: .03 }, Parpado: { color: "#1d0f0f", brillo: 0 },
  Tela: { color: "#4a3fa0", brillo: .02, grano: .10 }, Punto: { color: "#3f3590", brillo: .01, grano: .14 }, Ribete: { color: "#e07a45", brillo: .03 }, Pantalon: { color: "#2b2850", brillo: .01, grano: .10 },
  Bota: { color: "#a8562c", brillo: .12 }, Suela: { color: "#2a1c22", brillo: .02 }, Luna: { color: "#ffe2a0", brillo: .03 },
};
const HUESOS = "#include <common>\n#include <skinning_pars_vertex>\nattribute vec4 _tono; varying vec4 vT; varying vec3 vN, vW, vP;";
const VERTICE = `${HUESOS}
void main() {
  vT = _tono; vP = position;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vN = normalize(mat3(modelMatrix) * objectNormal);
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
/** Parts painted by the artist of the model: their colour comes from an image. */
export type ParteTextura = "NPiel" | "NTela" | "NZapato" | "NOjo" | "NPelo" | "NMedia" | "NCuero";
const PINTADA: Record<ParteTextura, { brillo: number; piel?: number; pelo?: number; tinte?: string }> = {
  NPiel: { brillo: .10, piel: 1 }, NTela: { brillo: .015 }, NZapato: { brillo: .07 }, NOjo: { brillo: .9 }, NPelo: { brillo: .07, pelo: 1 }, NMedia: { brillo: .01 }, NCuero: { brillo: .02, tinte: "#3c2114", pelo: 1 },
};
export function materialTextura(parte: ParteTextura, mapa: Texture | null, luz: Ambiente): ShaderMaterial {
  const t = PINTADA[parte];
  return new ShaderMaterial({
    side: DoubleSide, defines: mapa ? { USA_MAPA: "" } : {},
    uniforms: { ...luz, mapa: { value: mapa }, tinte: { value: new Color(t.tinte ?? "#ffffff") }, uBr: { value: t.brillo }, uPiel: { value: t.piel ?? 0 }, uPelo: { value: t.pelo ?? 0 }, uOjo: { value: parte === "NOjo" ? 1 : 0 } },
    vertexShader: VERTICE.replace("varying vec4 vT;", "varying vec4 vT; varying vec2 vU;").replace("vT = _tono;", "vT = _tono; vU = uv;"),
    fragmentShader: /* glsl */`
      uniform sampler2D mapa; uniform vec3 uSol, uTras, sol, cielo, suelo, contra, tinte; uniform float uBr, uPiel, uPelo, uOjo; varying vec4 vT; varying vec2 vU; varying vec3 vN, vW, vP;
      void main() {
        vec3 a = tinte;
        #ifdef USA_MAPA
          vec4 m = texture2D(mapa, vU);
          if (uPelo > 0.5 && m.a < 0.42) discard;
          a *= m.rgb;
        #endif
        vec3 N = normalize(gl_FrontFacing || uPelo > 0.5 ? vN : -vN), V = normalize(cameraPosition - vW); float occ = vT.w, d = dot(N, uSol);
        float e = smoothstep(-0.34, 0.95, d) * mix(0.35, 1.0, smoothstep(0.15, 0.85, occ));
        vec3 amb = mix(suelo, cielo, N.y * 0.5 + 0.5) * mix(0.25, 1.0, occ), c = a * (sol * e + amb);
        c += a * vec3(0.95, 0.16, 0.10) * uPiel * exp(-pow((d - 0.02) / 0.26, 2.0)) * 0.17 * occ;
        vec3 H = normalize(uSol + V); c += sol * uBr * pow(max(dot(N, H), 0.0), mix(mix(14.0, 28.0, uPelo), 220.0, uOjo)) * mix(e, 1.0, uOjo);
        float fr = pow(1.0 - max(dot(N, V), 0.0), 2.8); c += contra * fr * smoothstep(-0.05, 0.6, dot(N, uTras)) * (0.05 + 0.30 * uPiel) * occ * (1.0 - 0.8 * uPelo);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
const RUIDO = "float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }";

export function materialDe(parte: Parte, luz: Ambiente): ShaderMaterial {
  if (parte === "Ojo") return new ShaderMaterial({
    side: DoubleSide, uniforms: { ...luz, uMira: { value: new Vector3() } }, vertexShader: VERTICE,
    fragmentShader: /* glsl */`
      uniform vec3 sol, cielo, suelo, uSol, uMira; varying vec4 vT; varying vec3 vN, vW;
      float disco(vec2 q, float r, float f) { return 1.0 - smoothstep(r - f, r + f, length(q)); }
      void main() {
        vec2 o = vT.xy, q = o - uMira.xy; float f = max(fwidth(o.x) * 1.1, 0.012), r = length(q), a = atan(q.y, q.x);
        vec3 c = vec3(0.86, 0.80, 0.78) * (1.0 - 0.34 * smoothstep(0.25, 0.80, o.y));
        float fibra = 0.5 + 0.5 * sin(a * 23.0 + sin(a * 7.0) * 2.0);
        vec3 iris = mix(vec3(0.115, 0.045, 0.020), vec3(0.27, 0.115, 0.045), smoothstep(0.45, -0.75, q.y)) * (0.80 + 0.35 * fibra * smoothstep(0.5, 0.8, r));
        iris = mix(iris, vec3(0.030, 0.012, 0.012), smoothstep(0.74, 0.98, r)); iris *= 1.0 - 0.45 * smoothstep(0.15, 0.85, o.y);
        c = mix(c, iris, disco(q, 0.98, f)); c = mix(c, vec3(0.008, 0.005, 0.008), disco(q, 0.60, f * 2.0));
        vec3 luz = mix(suelo, cielo, 0.62) * 0.95 + sol * 0.42; c *= luz;
        c = mix(c, vec3(1.0, 0.97, 0.92), disco((q - vec2(-0.34, 0.38)) * vec2(1.12, 0.92), 0.185, f)); c = mix(c, vec3(0.95, 0.88, 0.80), disco(q - vec2(0.36, -0.42), 0.075, f) * 0.85);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const t = TELA[parte];
  return new ShaderMaterial({
    side: DoubleSide, uniforms: { ...luz, alb: { value: new Color(t.color) }, uBr: { value: t.brillo }, uPiel: { value: t.piel ? 1 : 0 }, uGr: { value: t.grano ?? 0 }, uPelo: { value: parte === "Pelo" ? 1 : 0 } }, vertexShader: VERTICE,
    fragmentShader: /* glsl */`
      uniform vec3 uSol, uTras, sol, cielo, suelo, contra, alb; uniform float uBr, uPiel, uGr, uPelo; varying vec4 vT; varying vec3 vN, vW, vP; ${RUIDO}
      void main() {
        vec3 N = normalize(gl_FrontFacing ? vN : -vN), V = normalize(cameraPosition - vW); float occ = vT.w, d = dot(N, uSol);
        float e = smoothstep(-0.34, 0.95, d) * mix(0.35, 1.0, smoothstep(0.15, 0.85, occ));
        vec3 a = alb;
        if (uPiel > 0.5) { a = mix(a, a * vec3(1.22, 0.62, 0.58), vT.x * 0.60); a = mix(a, a * vec3(1.15, 0.58, 0.60), smoothstep(0.3, 0.6, vT.y) * 0.85); a = mix(a, vec3(0.80, 0.47, 0.36), clamp(-vT.y, 0.0, 1.0) * 0.8); a = mix(a, a * vec3(0.62, 0.48, 0.42), max(vT.z, 0.0) * 0.75); a = mix(a, vec3(0.030, 0.012, 0.010), smoothstep(0.35, 0.65, -vT.z)); }
        if (uPelo > 0.5) a *= 0.60 + 1.05 * vT.x;
        a *= 1.0 + (h3(floor(vP * 900.0)) - 0.5) * uGr;
        vec3 amb = mix(suelo, cielo, N.y * 0.5 + 0.5) * mix(0.25, 1.0, occ), c = a * (sol * e + amb);
        c += a * vec3(0.95, 0.16, 0.10) * uPiel * exp(-pow((d - 0.02) / 0.26, 2.0)) * 0.17 * occ;
        vec3 H = normalize(uSol + V); c += sol * uBr * pow(max(dot(N, H), 0.0), mix(14.0, 28.0, uPelo)) * e;
        float fr = pow(1.0 - max(dot(N, V), 0.0), 2.8); c += contra * fr * smoothstep(-0.05, 0.6, dot(N, uTras)) * mix(0.55, 0.20, step(0.05, uGr)) * occ;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
