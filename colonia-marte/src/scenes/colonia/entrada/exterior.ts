/** What is seen through the open hatch: the plain of Jezero and its far rim, worked out by the direction of the look. One draw. */
import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from "three";
export function crearExterior(guardar: <T extends { dispose(): void }>(x: T) => T): Mesh {
  const m = guardar(new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { uAlto: { value: new Color("#c08d72") }, uHorizonte: { value: new Color("#eab98a") }, uSuelo: { value: new Color("#b5694a") }, uSol: { value: new Vector3(.35, .34, .87).normalize() } },
    vertexShader: "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec3 vW; uniform vec3 uAlto, uHorizonte, uSuelo, uSol;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nu(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 r = normalize(vW - cameraPosition); float a = atan(r.x, r.z), f = max(fwidth(r.y), 0.0015);
        float lejos = 0.052 + 0.045 * nu(vec2(a * 3.2, 1.0)) + 0.016 * nu(vec2(a * 13.0, 4.0)), cerca = 0.012 + 0.030 * nu(vec2(a * 5.0, 9.0));
        vec3 c = mix(uHorizonte, uAlto, smoothstep(0.0, 0.8, r.y)) + vec3(0.45, 0.42, 0.40) * exp(-pow(length(r - uSol) / 0.16, 2.0));
        c = mix(mix(uSuelo, uHorizonte, 0.62), c, smoothstep(lejos - f, lejos + f, r.y)); c = mix(mix(uSuelo, uHorizonte, 0.32), c, smoothstep(cerca - f, cerca + f, r.y));
        if (r.y < 0.0) { float t = min((cameraPosition.y + 0.35) / max(-r.y, 0.003), 90.0); vec2 p = cameraPosition.xz + r.xz * t; float n = nu(p * 0.7) * 0.40 + nu(p * 3.1) * 0.25 + nu(p * vec2(9.0, 31.0) + nu(p * 2.0) * 4.0) * 0.20 + nu(p * 60.0) * 0.15 * (1.0 - smoothstep(4.0, 14.0, t)), pv = nu(p * 3.7) * 0.75 + nu(p * 11.0) * 0.25, piedra = smoothstep(0.70, 0.73, pv) * (1.0 - smoothstep(6.0, 22.0, t));
          vec3 g = uSuelo * (0.50 + 0.80 * n); g = mix(g, vec3(0.17, 0.085, 0.075) * (0.7 + 0.6 * nu(p * 30.0)) + 0.10 * smoothstep(0.74, 0.84, pv), piedra * 0.85); c = mix(g, mix(uSuelo, uHorizonte, 0.32), smoothstep(6.0, 70.0, t)); }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` })), o = new Mesh(guardar(new SphereGeometry(30, 24, 16)), m);
  o.frustumCulled = false; o.renderOrder = -5; return o;
}
