/**
 * Look of the people: clean, detailed 3D. Soft light that wraps, blood under the skin where light ends, shade gathered in the model (`_tono.w`),
 * and the colours of the place on top. Works on a skinned body.
 */
import { Matrix4, Color, DoubleSide, ShaderMaterial, Vector3, type Texture, type Vector2 } from "three";
import { DEFORMA, type Cuerpo } from "./cuerpo";

/**
 * Illustrated finish of the people, the same recipe as the places (llegada/ilustracion.ts) and softer: washes with an uneven edge, violet shade, paper, and a
 * thin line of the colour itself where the body turns away, cut here and there. Stains belong to the body at rest, so they move with it and never swim.
 */
/** Finish of the people. 2, as in Wish: smooth cloth with an open, coloured shade, no stains nor steps, paper that is barely there and a thin line. 1 is the older one, with washes of a marked edge; 0 is plain 3D. The bench compares them with `?dibujo=`. */
export const DIBUJO = { value: 2 };
export const DIBUJA = /* glsl */`
  uniform float uDibujo; uniform vec3 uTrazo;
  float hd(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float nube(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hd(i), hd(i + vec3(1,0,0)), f.x), mix(hd(i + vec3(0,1,0)), hd(i + vec3(1,1,0)), f.x), f.y), mix(mix(hd(i + vec3(0,0,1)), hd(i + vec3(1,0,1)), f.x), mix(hd(i + vec3(0,1,1)), hd(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float acuarela() { return clamp(uDibujo - 1.0, 0.0, 1.0); }
  vec3 dibujar(vec3 c, vec3 forma, vec3 V, vec3 P, float vLuz) {
    float k = uTrazo.x * min(uDibujo, 1.0), w = acuarela(); if (k <= 0.0) return c;
    vec3 v = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); float g = dot(v, vec3(0.299, 0.587, 0.114));
    float agua = nube(P * 13.0) - 0.5, borde = nube(P * 60.0) - 0.5;
    // Two clean washes, light and shade, that meet in a soft and slightly wavering edge; inside each one the tone hardly changes.
    // On skin (z) the edge opens until it is only a warm turn of the form: a hard shadow across a child's face reads as a mask or a beard.
    float cara = uTrazo.z, abre = max(cara, w * 0.85), corte = 0.5 * (vLuz + 1.0) + (agua * 0.10 + borde * 0.035) * (1.0 - abre), luzL = smoothstep(mix(0.40, 0.02, abre), mix(0.50, 0.62, abre), corte), medio = smoothstep(0.66, 0.78, corte) * (1.0 - abre);
    vec3 lavado = v * mix(mix(vec3(0.86, 0.80, 0.98), vec3(0.95, 0.84, 0.90), cara), vec3(1.0), luzL) * mix(1.0, 1.055, medio);
    // Pigment gathers where a wash ends: a thin darker rim on the shaded side of the edge.
    lavado *= 1.0 - 0.10 * (1.0 - abre) * (1.0 - w) * smoothstep(0.31, 0.40, corte) * (1.0 - smoothstep(0.40, 0.46, corte));
    lavado *= 1.0 + agua * 0.07 * (1.0 - 0.6 * cara) * (1.0 - 0.8 * w);
    v = mix(v, lavado, k);
    // The colour of the shade is violet, and light keeps its own.
    v = mix(v, v * vec3(0.97, 0.95, 1.06), k * (1.0 - smoothstep(0.10, 0.50, g)));
    // Paper keeps its size on the screen: two grains one octave apart, chosen by how many metres a pixel covers.
    float px = max(length(fwidth(P)), 1e-6), e = log2(px * 2.0), o = floor(e), f = exp2(-o);
    float papel = mix(nube(P * f), nube(P * f * 0.5), e - o) - 0.5;
    v *= 1.0 + papel * mix(0.17, 0.10, cara) * (1.0 - 0.55 * w) * k * (1.15 - g);
    // The line: the same colour, darker, where the body turns away; as wide as a pencil whatever the distance, and lifted from the paper now and then.
    // It follows the form without its pores: a fine relief would spread it all over the skin.
    float canto = 1.0 - max(dot(forma, V), 0.0), fino = clamp(fwidth(canto) * 2.6, 0.02, 0.075), t = smoothstep(0.985 - fino * 2.6, 0.985 - fino, canto) * smoothstep(0.22, 0.46, nube(P * 17.0)) * uTrazo.y * min(uDibujo, 1.0) * (1.0 - 0.25 * w);
    v = mix(v, v * vec3(0.36, 0.26, 0.42), t * 0.85);
    return pow(max(v, 0.0), vec3(2.2));
  }`;
/** How much of it each part takes: x washes and paper, y line, z how open the edge of the shade is. The face stays soft, and the eyes clean. */
const TRAZO: Partial<Record<Parte | ParteTextura, readonly [number, number, number]>> = { NPiel: [.90, .40, 1], Mano: [.90, .90, 1], Piel: [.90, .90, 1], NPelo: [.70, 0, 0], Pelo: [.45, .30, 0], NCuero: [.85, 0, 0], NOjo: [0, 0, 0], Lid: [.80, 0, 1], Pestana: [0, 0, 0], Borde: [0, 0, 0], Agua: [0, 0, 0], CejaViva: [.30, 0, 0], Diente: [.3, 0, 0], Lengua: [.4, 0, 0], Luz: [.2, 0, 0], Aro: [.80, 1, 0] };
const trazo = (p: Parte | ParteTextura) => ({ uDibujo: DIBUJO, uTrazo: { value: new Vector3(...(TRAZO[p] ?? [1, 1, 0])) } });

/** Light of a place as people receive it. */
export const crearAmbiente = () => ({ uSol: { value: new Vector3(-.55, .62, .55).normalize() }, uTras: { value: new Vector3(.62, .30, -.72).normalize() }, sol: { value: new Color(1.75, 1.32, .98) }, cielo: { value: new Color(.50, .40, .74) }, suelo: { value: new Color(.52, .30, .38) }, contra: { value: new Color(1.25, .78, .52) }, /** Map of what stands before the Sun, where the place has one. */ tSombra: { value: null as Texture | null }, uSombraM: { value: new Matrix4() }, uSombra: { value: 0 } });
/** Share of the Sun that reaches her. It asks half a metre towards the light, so her own body does not count. */
const LUMBRE = /* glsl */`
uniform sampler2D tSombra; uniform mat4 uSombraM; uniform float uSombra;
float lumbre(vec3 p, vec3 haciaSol) {
  if (uSombra < 0.5) return 1.0;
  vec4 c = uSombraM * vec4(p + haciaSol * 0.55, 1.0); vec3 q = c.xyz / c.w; if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) return 1.0;
  float luz = 0.0; for (int i = 0; i < 9; i++) { float r = sqrt((float(i) + 0.5) / 9.0), a = float(i) * 2.399963; luz += step(q.z - 0.0006, textureLod(tSombra, q.xy + vec2(cos(a), sin(a)) * r * vec2(0.0035, 0.0070), 0.0).r); }
  return luz / 9.0;
}`;
export type Ambiente = ReturnType<typeof crearAmbiente>;
export type Parte = "Piel" | "Pelo" | "Ceja" | "Parpado" | "Ojo" | "Tela" | "Punto" | "Ribete" | "Pantalon" | "Bota" | "Suela" | "Luna" | "Mano" | "Mono" | "Mono2" | "Chaleco" | "Refuerzo" | "Aro" | "Velcro" | "Luz" | "Campera" | "Cargo" | "Cano" | "Mochila" | "Correa" | "Diente" | "Lengua" | "Lid" | "Pestana" | "Borde" | "Agua" | "CejaViva";
const TELA: Record<Exclude<Parte, "Ojo">, { color: string; brillo: number; piel?: boolean; grano?: number; /** Second cloth of a garment, cut along the seams kept in `_tono.xyz` (centimetres). */ corte?: string }> = {
  Piel: { color: "#c98a62", brillo: .11, piel: true }, Mano: { color: "#c58a6c", brillo: .10, piel: true },
  // Clothes of the explorer: the red and navy of the artist's own blouse and skirt, with a light yoke that stands out in the ship and on the red ground.
  Campera: { color: "#bf3f28", brillo: .02, grano: .08, corte: "#e6d8c4" }, Cargo: { color: "#2b3a6b", brillo: .02, grano: .10, corte: "#d9973a" }, Cano: { color: "#222a56", brillo: .01, grano: .14 }, Mochila: { color: "#ddd0bd", brillo: .05, grano: .06 }, Correa: { color: "#2a2347", brillo: .03, grano: .12 },
  Mono: { color: "#dd9a35", brillo: .02, grano: .10 }, Mono2: { color: "#cf8a2c", brillo: .02, grano: .10 }, Chaleco: { color: "#3f3a86", brillo: .05, grano: .05 }, Refuerzo: { color: "#d9973a", brillo: .05, grano: .05 },
  Aro: { color: "#d9d4e6", brillo: .55 }, Velcro: { color: "#2c2747", brillo: 0, grano: .45 }, Luz: { color: "#8ff0d8", brillo: .5 }, Pelo: { color: "#5f3419", brillo: .16 }, Ceja: { color: "#3d231b", brillo: .03 }, Parpado: { color: "#1d0f0f", brillo: 0 },
  // Her eyelids, of the same skin, and the lashes that travel on their edge.
  Lid: { color: "#c88c6c", brillo: .06, piel: true }, Pestana: { color: "#2a1510", brillo: .03 },
  CejaViva: { color: "#553019", brillo: .06 },
  // The wet rim of the eye and the thread of tears that lies on it.
  Borde: { color: "#c98c70", brillo: .10 }, Agua: { color: "#f6d9d0", brillo: .60 },
  Tela: { color: "#4a3fa0", brillo: .02, grano: .10 }, Punto: { color: "#3f3590", brillo: .01, grano: .14 }, Ribete: { color: "#e07a45", brillo: .03 }, Pantalon: { color: "#2b2850", brillo: .01, grano: .10 },
  Bota: { color: "#a8562c", brillo: .12 }, Suela: { color: "#2a1c22", brillo: .02 }, Luna: { color: "#ffe2a0", brillo: .03 }, Diente: { color: "#fff6ea", brillo: .16 }, Lengua: { color: "#d8705c", brillo: .08 },
};
const VERTICE = `#include <common>
${DEFORMA.pars}
attribute vec4 _tono; varying vec4 vT; varying vec3 vN, vW, vP;
#if defined(PARPADO) || defined(SIGUE)
uniform vec2 uCierra;
#endif
#ifdef SIGUE
attribute vec3 _da, _db, _dc, _na, _nb, _nc; attribute vec3 _pena, _sor, _nsor; attribute float _suelto; uniform vec3 uBoca; uniform float uAsombro;
#endif
#if defined(DIENTE) || defined(PARPADO)
uniform vec3 uBoca;
uniform float uAsombro;
#endif
#ifdef CEJAS
attribute vec3 _da, _db, _dc; uniform vec3 uCejaI, uCejaD; uniform float uFrunce;
#endif
void main() {
  vT = _tono; vP = (uReposo * vec4(position, 1.0)).xyz;
  ${DEFORMA.cuerpo.replace("ivec4 h =", `#ifdef PARPADO
    // The lid unrolls over the ball: its way is bent round the middle of the eye, never through it. The way itself comes in the axes of the model file.
    vec3 ojo = vec3(cP.x > 0.0 ? 0.0387 : -0.0409, 0.9850, -0.0414), va = cP - ojo, vb = va + vec3(_tono.x, _tono.z, -_tono.y) / 25.0; float cie = cP.x > 0.0 ? uCierra.y : uCierra.x; cie = cie < 0.0 ? cie * 0.6 : min(cie, 1.0 - 0.17 * uBoca.x);       // smiling, the lower lid waits higher up. And
    // wide open, the lashes go up only as much as the skin leaves them
    vec3 vm = normalize(mix(va, vb, cie)); cP = ojo + vm * mix(length(va), length(vb), cie); cN = vm; vT = vec4(1.0, 0.0, 0.0, 0.90);
  #endif
  #ifdef SIGUE
    // The skin above goes after the lid and lies on it.
    float cie = cP.x > 0.0 ? uCierra.y : uCierra.x; cie = cie < 0.0 ? cie * 3.4 : cie; cP += _da * cie + _db * uBoca.x + _dc * uBoca.y + _pena * uBoca.z + _sor * uAsombro; cN = normalize(cN + _na * cie + _nb * uBoca.x + _nc * uBoca.y + _nsor * uAsombro); vT.w = mix(vT.w, 0.90, clamp(_suelto, 0.0, 1.0) * cie); vT.y = max(vT.y, smoothstep(0.0, 0.25, _suelto) * cie);
  #endif
  #ifdef DIENTE
    cP.y += uBoca.y * mix(0.0064 * min(1.0, uBoca.z * 1.5) - 17.0 * cP.x * cP.x, 0.0125, _tono.x); cP.x *= 1.0 - 0.36 * uBoca.y;
    cP.y += uAsombro * mix(0.0078 - 16.0 * cP.x * cP.x, 0.0095, _tono.x); cP.x *= 1.0 - 0.24 * uAsombro; vT = vec4(0.0, 0.0, 0.0, _tono.w);                 // in an O the lip covers the upper teeth, and the lower ones show over the other
  #endif
  #ifdef CEJAS
    // Three sections, each up or down along the forehead, and the start of it towards the nose.
    float alza = dot(_tono.xyz, cP.x > 0.0 ? uCejaD : uCejaI); cP += _da * max(alza, 0.0) + _db * max(-alza, 0.0) + _dc * uFrunce * max(_tono.x, 0.0); vT = vec4(0.0, 0.0, 0.0, 1.0);
  #endif
  ivec4 h =`)}
  vN = normalize(mat3(modelMatrix) * cN);
  vec4 q = modelMatrix * vec4(cP, 1.0);
  vW = q.xyz;
  gl_Position = projectionMatrix * viewMatrix * q;
}`;
/** Parts painted by the artist of the model: their colour comes from an image. */
export type ParteTextura = "NPiel" | "NTela" | "NZapato" | "NOjo" | "NPelo" | "NMedia" | "NCuero" | "NTraje";
const PINTADA: Record<ParteTextura, { brillo: number; piel?: number; pelo?: number; tinte?: string }> = {
  NPiel: { brillo: .10, piel: 1 }, NTela: { brillo: .015 }, NZapato: { brillo: .07 }, NOjo: { brillo: .9 }, NPelo: { brillo: .07, pelo: 1 }, NMedia: { brillo: .01 }, NCuero: { brillo: .02, tinte: "#3c2114", pelo: 1 }, NTraje: { brillo: .10 },
};
export function materialTextura(parte: ParteTextura, mapa: Texture | null, luz: Ambiente, cuerpo: Cuerpo, relieve: Texture | null = null, cierra: Cierre | null = null, parpado = false, /** How much of the smile and of the `o` the lips take. */ labios: Labios | null = null, /** The surprise: a shape of the whole face, taken from Rain. */ asombro: { value: number } = { value: 0 }): ShaderMaterial {
  const t = PINTADA[parte];
  return new ShaderMaterial({
    side: DoubleSide, defines: { IRIS: "0.0134", ...(mapa ? { USA_MAPA: "" } : {}), ...(relieve ? { RELIEVE: "" } : {}), ...(cierra ? parpado ? { PARPADO: "" } : { SIGUE: "" } : {}) },
    uniforms: { ...(cierra ? { uCierra: cierra } : {}), ...(labios ? { uBoca: labios, uAsombro: asombro } : {}), ...luz, ...cuerpo, mapa: { value: mapa }, relieve: { value: relieve }, tinte: { value: new Color(parpado ? "#cb9171" : t.tinte ?? "#ffffff") }, uBr: { value: t.brillo }, uPiel: { value: t.piel ?? 0 }, uPelo: { value: t.pelo ?? 0 }, uOjo: { value: parte === "NOjo" ? 1 : 0 }, ...trazo(parte) },
    vertexShader: VERTICE.replace("varying vec4 vT;", "varying vec4 vT; varying vec2 vU;").replace("vT = _tono;", "vT = _tono; vU = uv;"),
    fragmentShader: /* glsl */`
      uniform sampler2D mapa, relieve; ${LUMBRE} uniform vec3 uSol, uTras, sol, cielo, suelo, contra, tinte; uniform float uBr, uPiel, uPelo, uOjo; varying vec4 vT; varying vec2 vU;
      #ifdef SIGUE
        uniform vec3 uBoca;
      #endif
      varying vec3 vN, vW, vP;${DIBUJA}
      void main() {
        vec3 a = tinte;
        #ifdef USA_MAPA
          vec4 m = texture2D(mapa, vU);
          if (uPelo > 0.5 && m.a < 0.42) discard;
          a *= m.rgb;
        #endif
        // Eyes painted here and not by a photograph: a big warm iris, a wide pupil, and light above it, never on top of it.
        if (uOjo > 0.5) {
          vec2 q = vec2(vP.x - (vP.x > 0.0 ? 0.0402 : -0.0424), vP.y - 0.9822) / IRIS; float r = length(q), f = clamp(fwidth(r) * 1.3, 0.02, 0.25), g = atan(q.y, q.x), hebra = 0.5 + 0.5 * sin(g * 19.0 + sin(g * 5.0) * 2.2);
          vec3 blanco = vec3(0.86, 0.81, 0.80) * (1.0 - 0.42 * smoothstep(0.55, 1.35, q.y)) * (1.0 - 0.20 * smoothstep(1.2, 2.0, abs(q.x)));
          vec3 iris = mix(vec3(0.105, 0.042, 0.018), vec3(0.42, 0.185, 0.062), smoothstep(0.55, -0.95, q.y)) * (0.86 + 0.26 * hebra * smoothstep(0.45, 0.85, r));
          iris = mix(iris, vec3(0.040, 0.016, 0.010), smoothstep(0.70, 1.0, r)); iris *= 1.0 - 0.45 * smoothstep(0.25, 1.0, q.y);
          a = mix(blanco, iris, 1.0 - smoothstep(1.0 - f, 1.0 + f * 0.4, r)); a = mix(a, vec3(0.010, 0.006, 0.006), 1.0 - smoothstep(0.54 - f, 0.54 + f, r));
        }
        if (uPiel > 0.5 && (dot(a, vec3(1.0)) > 0.13 || vT.y > 0.3)) a = mix(a, vec3(0.600, 0.285, 0.165), clamp(max(vT.x * 0.92, vT.y), 0.0, 1.0));
        // Lashes and brows of the model were olive green: they take the brown of her hair.
        if (uPiel > 0.5) a = mix(vec3(0.034, 0.014, 0.009), a, smoothstep(0.05, 0.13, dot(a, vec3(1.0))));
        // The fold that a smile draws from the wing of the nose to outside the corner, and the shade where the corner tucks in.
        #ifdef SIGUE
          if (uBoca.x > 0.02) {
            vec2 f0 = vec2(abs(vP.x), vP.y), fa = vec2(0.0205, 0.9440), fb = vec2(0.0400, 0.9275), fd = fb - fa; float fk = clamp(dot(f0 - fa, fd) / dot(fd, fd), 0.0, 1.0), fl = length(f0 - fa - fd * fk - normalize(vec2(-fd.y, fd.x)) * 0.0028 * sin(fk * 3.14159));
            float pl = exp(-pow(fl / 0.0030, 2.0)) * smoothstep(0.0, 0.25, fk) * (1.0 - 0.6 * smoothstep(0.75, 1.0, fk)) + 0.7 * exp(-pow(length(f0 - vec2(0.0345, 0.9295)) / 0.0040, 2.0));
            a *= mix(vec3(1.0), vec3(0.74, 0.58, 0.56), clamp(pl * uBoca.x, 0.0, 1.0) * step(0.055, -vP.z));
          }
        #endif
        // Inside the mouth.
        if (uPiel > 0.5) {
          // Not a hole: the roof of the mouth has light and colour near the lips, and loses them little by little towards the throat.
          float hondo = smoothstep(-0.072, 0.000, vP.z), arriba = smoothstep(0.905, 0.930, vP.y);
          a = mix(a, mix(vec3(0.66, 0.215, 0.150) * (0.55 + 0.60 * arriba), vec3(0.070, 0.016, 0.013), hondo), clamp(vT.z, 0.0, 1.0));
        }
        // Cheeks with a touch of colour, as a brush would leave it. Places of her face at rest, in metres.
        if (uPiel > 0.5 && uDibujo > 0.0) { vec3 k0 = vec3(abs(vP.x) - 0.056, vP.y - 0.944, vP.z + 0.076) / vec3(0.024, 0.015, 0.045); a = mix(a, a * vec3(1.12, 0.70, 0.66), 0.42 * min(uDibujo, 1.0) * exp(-dot(k0, k0))); }
        vec3 N = normalize(gl_FrontFacing || uPelo > 0.5 ? vN : -vN), V = normalize(cameraPosition - vW);
        #ifdef RELIEVE
          vec3 q0 = dFdx(vW), q1 = dFdy(vW), p1 = cross(q1, N), p0 = cross(N, q0); vec2 s0 = dFdx(vU), s1 = dFdy(vU);
          vec3 T = p1 * s0.x + p0 * s1.x, B = p1 * s0.y + p0 * s1.y; float l = max(dot(T, T), dot(B, B));
          vec3 n = texture2D(relieve, vU).xyz * 2.0 - 1.0; n.y = -n.y;   // the image counts its rows downwards
          if (l > 0.0) N = normalize((T * n.x + B * n.y) * inversesqrt(l) + N * n.z);
        #endif
        float occ = mix(vT.w, max(vT.w, 0.94), uPiel * vT.y), d = dot(N, uSol), lisa = uPiel * min(uDibujo, 1.0) * mix(0.65, 1.0, vT.y);
        N = normalize(mix(N, normalize(gl_FrontFacing ? vN : -vN), lisa)); d = dot(N, uSol);
        float e = smoothstep(-0.34, 0.95, d) * mix(0.35, 1.0, smoothstep(0.15, 0.85, occ));
        e *= lumbre(vW, uSol); vec3 amb = mix(suelo, cielo, N.y * 0.5 + 0.5) * mix(0.25, 1.0, occ), c = a * (sol * e + amb);
        c += a * vec3(0.95, 0.16, 0.10) * uPiel * exp(-pow((d - 0.02) / 0.26, 2.0)) * 0.07 * occ;
        float claro = clamp(dot(a, vec3(0.5)) * 2.2, 0.0, 1.0); vec3 H = normalize(uSol + V); c += sol * mix(vec3(claro * claro), a * 6.0, uPelo) * uBr * pow(max(dot(N, H), 0.0), mix(14.0, 28.0, uPelo)) * e * (1.0 - uOjo) * (1.0 - 0.5 * acuarela());
        // A window of light in each eye, and its echo below: without them a look is dead.
        if (uOjo > 0.5) {
          vec2 q = vec2(vP.x - (vP.x > 0.0 ? 0.0402 : -0.0424), vP.y - 0.9822) / IRIS; float f = clamp(fwidth(q.x) * 1.2, 0.02, 0.2);
          c = mix(c, vec3(1.0, 0.98, 0.94), 1.0 - smoothstep(0.23 - f, 0.23 + f, length((q - vec2(0.36, 0.40)) * vec2(1.10, 0.95))));
          c += vec3(0.55, 0.48, 0.42) * (1.0 - smoothstep(0.02, 0.24, length(q - vec2(-0.40, -0.42))));
        }
        float fr = pow(1.0 - max(dot(N, V), 0.0), 2.8) * claro; c += contra * fr * smoothstep(-0.05, 0.6, dot(N, uTras)) * (0.05 + 0.30 * uPiel) * occ * (1.0 - 0.8 * uPelo);
        // The drawn line does not go round the wings of the nose: there it looked like a ring.
        float enNariz = uPiel * smoothstep(0.040, 0.030, abs(vP.x)) * smoothstep(0.928, 0.936, vP.y) * smoothstep(0.974, 0.964, vP.y) * smoothstep(-0.060, -0.068, vP.z);
        gl_FragColor = vec4(mix(dibujar(c, normalize(gl_FrontFacing ? vN : -vN), V, vP, d), c, enNariz * 0.85), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
const RUIDO = "float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }";

/** How closed each eyelid is, left and right, from 0 to 1. */
export type Cierre = { value: Vector2 };
/** How much the lips take of the smile, of the O and of the sorrow. */
export type Labios = { value: Vector3 };
/** Heights of the three sections of each brow, and how much they come together. */
export interface Cejas { uCejaI: { value: Vector3 }; uCejaD: { value: Vector3 }; uFrunce: { value: number } }
export function materialDe(parte: Parte, luz: Ambiente, cuerpo: Cuerpo, pliegues = false, cierra: Cierre | null = null, cejas: Cejas | null = null, labios: Labios = { value: new Vector3() }, asombro: { value: number } = { value: 0 }): ShaderMaterial {
  if (parte === "Ojo") return new ShaderMaterial({
    side: DoubleSide, uniforms: { ...luz, ...cuerpo, uMira: { value: new Vector3() } }, vertexShader: VERTICE,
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
    side: DoubleSide, defines: { ...(pliegues ? { PLIEGUES: "" } : {}), ...(parte === "Diente" ? { DIENTE: "" } : {}), ...(cierra ? { PARPADO: "" } : {}), ...(cejas ? { CEJAS: "" } : {}) }, uniforms: { ...(cierra ? { uCierra: cierra } : {}), ...(cejas ?? {}), ...(parte === "Diente" || cierra ? { uBoca: labios, uAsombro: asombro } : {}), ...luz, ...cuerpo, alb: { value: new Color(t.color) }, uBr: { value: t.brillo }, uPiel: { value: t.piel ? 1 : 0 }, uGr: { value: t.grano ?? 0 }, uCorte: { value: t.corte ? (parte === "Campera" ? 2 : 1) : 0 }, alb3: { value: new Color(TELA.Cano.color) }, alb2: { value: new Color(t.corte ?? "#ffffff") }, uPelo: { value: parte === "Pelo" ? 1 : 0 }, ...trazo(parte) }, vertexShader: VERTICE,
    fragmentShader: /* glsl */`
      ${LUMBRE} uniform vec3 uSol, uTras, sol, cielo, suelo, contra, alb, alb2, alb3; uniform float uBr, uPiel, uGr, uPelo, uCorte; varying vec4 vT; varying vec3 vN, vW, vP; ${RUIDO}${DIBUJA}
      void main() {
        vec3 N = normalize(gl_FrontFacing ? vN : -vN), V = normalize(cameraPosition - vW); float occ = vT.w, d = dot(N, uSol);
        #ifdef DIENTE
          occ = max(occ, 0.60);                                       // teeth catch the light that comes in at the mouth
        #endif
        float e = smoothstep(-0.34, 0.95, d) * mix(0.35, 1.0, smoothstep(0.15, 0.85, occ));
        vec3 a = alb;
        if (uPiel > 0.5) { a = mix(a, a * vec3(1.22, 0.62, 0.58), vT.x * 0.60); a = mix(a, a * vec3(1.15, 0.58, 0.60), smoothstep(0.3, 0.6, vT.y) * 0.85); a = mix(a, vec3(0.80, 0.47, 0.36), clamp(-vT.y, 0.0, 1.0) * 0.8); a = mix(a, a * vec3(0.62, 0.48, 0.42), max(vT.z, 0.0) * 0.75); a = mix(a, vec3(0.030, 0.012, 0.010), smoothstep(0.35, 0.65, -vT.z)); }
        // Hair: many strands in each curl. yz of the tone says where round the curl a point is; from how that changes on the surface comes the way the strands run.
        float hebra = 0.0, corre = 0.0; vec3 L = vec3(0.0);
        if (uPelo > 0.5) {
          a *= 0.40 + 1.10 * vT.x;
          float w = atan(vT.z, vT.y), dx = vT.y * dFdx(vT.z) - vT.z * dFdx(vT.y), dy = vT.y * dFdy(vT.z) - vT.z * dFdy(vT.y);
          vec3 px = dFdx(vW), py = dFdy(vW), g = cross(py, N) * dx + cross(N, px) * dy; float lg = length(g), hay = step(0.2, dot(vT.yz, vT.yz)) * step(1e-9, lg);
          if (hay > 0.5) {
            vec3 B = g / lg; L = normalize(cross(N, B)); corre = 1.0;
            float cerca = 1.0 - smoothstep(0.30, 1.0, max(abs(dx), abs(dy)) * 14.0), lejos = 1.0 - smoothstep(0.35, 1.3, max(abs(dx), abs(dy)) * 6.0), n = nube(vP * 52.0) * 2.0, m = nube(vP * 21.0 + 7.0);
            float f1 = w * 6.0 + n * 1.6, f2 = w * 14.0 - n * 2.6, f3 = w * 31.0 + n * 3.1;
            hebra = sin(f1) * 0.42 * lejos + (sin(f2) * 0.36 + sin(f3) * 0.30) * cerca;
            // Each strand is round: its light turns with it.
            N = normalize(N + B * ((cos(f1) * 0.24 * lejos + (cos(f2) * 0.26 + cos(f3) * 0.22) * cerca)));
            d = dot(N, uSol); e = smoothstep(-0.34, 0.95, d) * mix(0.35, 1.0, smoothstep(0.15, 0.85, occ));
            a *= (1.0 + 0.30 * hebra * (1.0 - 0.25 * acuarela())) * (0.80 + 0.42 * m); a = mix(a, a * vec3(1.22, 1.05, 0.88), smoothstep(0.50, 0.95, vT.x) * 0.55);
          }
        }
        if (uCorte > 0.5) {
          float q = max(vT.x, min(vT.y, 0.55 - abs(vT.z))), f = max(fwidth(q), 0.02); a = mix(alb, alb2, smoothstep(-f, f, q));
          float k = uCorte > 1.5 && vT.y < 0.0 ? vT.z : -9.0, fk = max(fwidth(vT.z), 0.02); a = mix(a, alb3, smoothstep(-fk, fk, k)); if (k > -1.0) q = k;
          a *= 1.0 - 0.42 * exp(-pow(q / max(0.10, f), 2.0)); a *= 1.0 - 0.16 * exp(-pow((abs(q) - 0.42) / max(0.05, f), 2.0)) * step(0.5, fract(vP.x * 160.0 + vP.y * 90.0));
        }
        a *= 1.0 + (h3(floor(vP * 900.0)) - 0.5) * uGr;
        e *= lumbre(vW, uSol); vec3 amb = mix(suelo, cielo, N.y * 0.5 + 0.5) * mix(0.25, 1.0, occ), c = a * (sol * e + amb);
        c += a * vec3(0.95, 0.16, 0.10) * uPiel * exp(-pow((d - 0.02) / 0.26, 2.0)) * 0.17 * occ;
        vec3 H = normalize(uSol + V); if (corre < 0.5) c += sol * (1.0 - 0.5 * acuarela()) * uBr * pow(max(dot(N, H), 0.0), mix(14.0, 20.0, uPelo)) * e;
        // The shine of hair is a band across the strands, not a spot (Kajiya and Kay): a clear one, and under it another with the colour of the hair.
        else {
          float s1 = dot(normalize(L + N * (0.10 + 0.16 * hebra)), H), s2 = dot(normalize(L - N * (0.16 - 0.14 * hebra)), H), luzP = smoothstep(-0.10, 0.65, d) * occ;
          c += sol * luzP * (1.0 - 0.35 * acuarela()) * (vec3(1.0, 0.84, 0.64) * 0.085 * (1.0 - 0.7 * acuarela()) * pow(sqrt(max(0.0, 1.0 - s1 * s1)), 90.0) + a * 1.15 * pow(sqrt(max(0.0, 1.0 - s2 * s2)), 26.0));
        }
        float fr = pow(1.0 - max(dot(N, V), 0.0), 2.8); c += contra * fr * smoothstep(-0.05, 0.6, dot(N, uTras)) * mix(0.55, 0.20, step(0.05, uGr)) * occ;
        #if defined(PARPADO) || defined(CEJAS)
          c -= contra * fr * smoothstep(-0.05, 0.6, dot(N, uTras)) * mix(0.55, 0.20, step(0.05, uGr)) * occ;   // lashes and wet rims are too thin for a back light
        #endif
        gl_FragColor = vec4(dibujar(c, normalize(gl_FrontFacing ? vN : -vN), V, vP, d), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
