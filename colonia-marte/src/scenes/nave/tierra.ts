/** The Earth left behind and the red dot ahead, painted like the places: washes of colour, soft edge of air, night side. */
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, Mesh, Points, PointsMaterial, RepeatWrapping, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import { continents } from "../../kit/pieces/mars/earth";

/** Coasts on a flat map, 2 to 1. Red: land. Green: dryness. Blue: ice. */
function mapa(): CanvasTexture {
  const c = document.createElement("canvas"), W = c.width = 1536, H = c.height = 768, g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.lineJoin = "round";
  for (const costa of continents) {
    g.beginPath();
    costa.forEach(([lon, lat], i) => g[i ? "lineTo" : "moveTo"]((lon + 180) / 360 * W, (90 - lat) / 180 * H));
    g.closePath();
    g.fillStyle = g.strokeStyle = "#f00";
    g.lineWidth = 7;
    g.fill();
    g.stroke();
  }
  g.globalCompositeOperation = "lighter";
  for (const [lat, ancho, color] of [[23, 13, "0,255,0"], [-24, 11, "0,190,0"], [88, 22, "0,0,255"], [-88, 24, "0,0,255"]] as const) {
    const y = (90 - lat) / 180 * H, r = ancho / 180 * H, d = g.createLinearGradient(0, y - r, 0, y + r);
    d.addColorStop(0, `rgba(${color},0)`);
    d.addColorStop(.5, `rgba(${color},1)`);
    d.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = d;
    g.fillRect(0, y - r, W, r * 2);
  }
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const RUIDO = /* glsl */`
float h(vec3 p) { p = fract(p * 0.3183 + vec3(0.1, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float nubes(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }`;

export function crearCielo(guardar: <T extends { dispose(): void }>(x: T) => T, sol: Vector3) {
  const grupo = new Group(), textura = guardar(mapa()), radio = 24;
  const tierra = new Mesh(guardar(new SphereGeometry(radio, 96, 64)), guardar(new ShaderMaterial({
    uniforms: { uMapa: { value: textura }, uSol: { value: sol }, uT: { value: 0 } },
    vertexShader: "varying vec2 vUv; varying vec3 vN, vW, vP; void main() { vUv = uv; vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: /* glsl */`
      uniform sampler2D uMapa; uniform vec3 uSol; uniform float uT; varying vec2 vUv; varying vec3 vN, vW, vP; ${RUIDO}
      void main() {
        vec3 q = vP * 9.0; vec2 tiembla = (vec2(n(q), n(q + 7.0)) - 0.5) * 0.022; vec4 m = texture2D(uMapa, vUv + tiembla);
        float grano = nubes(vP * 14.0), tierra = smoothstep(0.35, 0.60, m.r + (grano - 0.5) * 0.30);
        vec3 mar = mix(vec3(0.020, 0.110, 0.330), vec3(0.050, 0.300, 0.500), smoothstep(0.05, 0.5, m.r) + (grano - 0.5) * 0.35), suelo = mix(vec3(0.105, 0.250, 0.075), vec3(0.560, 0.360, 0.150), clamp(m.g * 0.9 + (grano - 0.5) * 0.9, 0.0, 1.0));
        vec3 c = mix(mar, suelo, tierra); c = mix(c, vec3(0.80, 0.86, 0.92), smoothstep(0.45, 0.75, m.b + (grano - 0.5) * 0.4));
        vec3 r = vP * vec3(2.6, 4.6, 2.6) + vec3(uT * 0.006, 0.0, 0.0); float remolino = nubes(r + 1.6 * vec3(n(r * 1.6), n(r * 1.6 + 4.0), 0.0)); float nube = smoothstep(0.50, 0.70, remolino);
        c = mix(c, vec3(0.86, 0.88, 0.94), nube * 0.92);
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float d = dot(N, uSol), luz = smoothstep(-0.16, 0.55, d); float q8 = luz * 5.0; luz = mix(luz, (floor(q8) + smoothstep(0.2, 0.8, fract(q8))) / 5.0, 0.40);
        c *= mix(vec3(0.020, 0.020, 0.060), vec3(1.25, 1.16, 1.04), luz); float borde = pow(1.0 - max(dot(N, V), 0.0), 2.6); c += vec3(0.16, 0.42, 0.90) * borde * smoothstep(-0.25, 0.5, d) * 1.15;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })));
  tierra.position.set(9, -13.5, -78);
  tierra.rotation.set(.34, 1.25, -.30);
  const aire = new Mesh(guardar(new SphereGeometry(radio * 1.045, 64, 48)), guardar(new ShaderMaterial({
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uSol: { value: sol } },
    vertexShader: "varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "uniform vec3 uSol; varying vec3 vN, vW; void main() { vec3 N = normalize(vN), V = normalize(vW - cameraPosition); float f = pow(clamp(dot(N, V) * 3.1, 0.0, 1.0), 2.2); gl_FragColor = vec4(vec3(0.20, 0.50, 1.0) * f * smoothstep(-0.25, 0.6, dot(N, uSol)) * 0.9, 1.0);\n#include <colorspace_fragment>\n}",
  })));
  aire.position.copy(tierra.position);
  let k = 5;
  const al = () => (k = (k * 48271) % 2147483647) / 2147483647, puntos = 900, pos = new Float32Array(puntos * 3), col = new Float32Array(puntos * 3), v = new Vector3(), tono = new Color();
  for (let i = 0; i < puntos; i++) {
    v.set((al() - .5) * 2.4, (al() - .5) * 2, -al() - .15).normalize().multiplyScalar(420);
    pos.set([v.x, v.y, v.z], i * 3);
    tono.set(al() > .8 ? "#ffd9b0" : al() > .6 ? "#bcd4ff" : "#ffffff").multiplyScalar(.25 + al() ** 3 * 1.1);
    col.set([tono.r, tono.g, tono.b], i * 3);
  }
  const g = guardar(new BufferGeometry());
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("color", new BufferAttribute(col, 3));
  const estrellas = new Points(g, guardar(new PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, toneMapped: false, depthWrite: false })));
  // Drawn after the hull: behind it nothing has to be painted.
  estrellas.renderOrder = tierra.renderOrder = 5;
  aire.renderOrder = 6;
  grupo.add(estrellas, tierra, aire);
  return { grupo, girar(t: number) { (tierra.material as ShaderMaterial).uniforms.uT!.value = t; tierra.rotation.y = 1.25 + t * .0025; } };
}
