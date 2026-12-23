/** Painted finish after Meier (1996): every surface carries brush strokes; each stroke asks a colour guide what the light is doing at the point where it is stuck, and paints it.
 *  Strokes belong to the model, so they travel with it; they spill over its edge, so edges get lost as in gouache. */
import { BufferAttribute, Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, Matrix4, type BufferGeometry, type Texture } from "three";
export const RUIDO = /* glsl */`
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float n2(vec2 p){ return n3(vec3(p, 3.7)); }`;
export const U = { tGuia: { value: null as Texture | null }, tFondo: { value: null as Texture | null }, uRes: { value: new Vector2(1, 1) }, uSol: { value: new Vector3(.75, .42, .50).normalize() }, uTras: { value: new Vector3(.62, .30, -.72).normalize() }, uCerca: { value: .05 }, uLejos: { value: 30 }, uHerv: { value: 0 } };
export interface Pigmento { luz: string; medio: string; sombra: string; rebote: string; contra?: string; rubor?: string; labio?: string; lavado?: [number, number, string]; claro?: number }
/** Colour guide: soft, saturated, with the hue travelling from light to shadow. Never seen alone; it is the underpainting. */
export const guia = (p: Pigmento, deModelo = false) => new ShaderMaterial({ side: DoubleSide, uniforms: { ...U, a: { value: new Color(p.luz) }, m: { value: new Color(p.medio) }, s: { value: new Color(p.sombra) }, b: { value: new Color(p.rebote) }, c: { value: new Color(p.contra ?? p.luz) }, k: { value: new Color(p.rubor ?? p.medio) }, l: { value: new Color(p.labio ?? p.medio) }, w: { value: new Color(p.lavado?.[2] ?? p.sombra) }, uL: { value: new Vector2(p.lavado?.[0] ?? -9, p.lavado?.[1] ?? -8) }, uC: { value: p.claro ?? 0 }, uK: { value: p.contra ? 1 : 0 } },
  vertexShader: `${deModelo ? "attribute vec3 _luz; attribute vec4 _tono;" : ""} varying vec3 vN, vR, vP, vW, vV; varying vec4 vT; void main(){ vP = position; vT = ${deModelo ? "_tono" : "vec4(0.)"}; vN = normalize(mat3(modelMatrix)*${deModelo ? "_luz" : "normal"}); vR = normalize(mat3(modelMatrix)*normal); vec4 q = modelMatrix*vec4(position,1.); vW = q.xyz; vV = normalize(cameraPosition-q.xyz); gl_Position = projectionMatrix*viewMatrix*q; }`,
  fragmentShader: /* glsl */`uniform vec3 uSol, uTras, a, m, s, b, c, k, l, w; uniform vec2 uL; uniform float uC, uK; varying vec3 vN, vR, vP, vW, vV; varying vec4 vT; ${RUIDO}
    void main(){ vec3 N = normalize(vN), R = normalize(vR), V = normalize(vV); float z = (n3(vP*26.)-.5)*.35+(n3(vP*9.)-.5)*.25, d = dot(N, uSol)-vT.w*.45+uC+z*.35;
      vec3 q = mix(s, m, smoothstep(-.30, .16, d)); q = mix(q, a, smoothstep(.22, .62, d)); q = mix(q, b, smoothstep(.15, .85, -R.y)*.55+smoothstep(.0, -.5, d)*.18);
      q = mix(q, k, vT.x*.45); q = mix(q, l, smoothstep(.35, .55, vT.y)*.75); float r = pow(1.-max(dot(R, V), 0.), 2.)*smoothstep(-.2, .5, dot(R, uTras)); q = mix(q, c, smoothstep(.16, .42, r)*uK);
      q = mix(w, q, smoothstep(uL.x, uL.y, vW.y+z*.05)); gl_FragColor = vec4(q, 1.);
#include <colorspace_fragment>
    }` });
export interface Brocha { n: number; largo: number; ancho: number; fluye: (p: Vector3, n: Vector3, azar: () => number) => Vector3; orden: number; vario?: number; capa?: number; opaco?: number; saca?: number; gira?: number; seco?: number; filtro?: (p: Vector3, n: Vector3) => boolean; semilla?: number }
const azarDe = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Spreads strokes over a mesh, evenly by area. */
export const pinceladas = (geo: BufferGeometry, o: Brocha): Mesh => {
  const g = geo.index ? geo.toNonIndexed() : geo, P = g.getAttribute("position"), T = P.count / 3, acum = new Float32Array(T), a = new Vector3(), b = new Vector3(), c = new Vector3(), e = new Vector3(), f = new Vector3(), az = azarDe(o.semilla ?? 7); let S = 0;
  for (let i = 0; i < T; i++) { a.fromBufferAttribute(P, i * 3); b.fromBufferAttribute(P, i * 3 + 1); c.fromBufferAttribute(P, i * 3 + 2); S += e.subVectors(b, a).cross(f.subVectors(c, a)).length() / 2; acum[i] = S; }
  const pos: number[] = [], nor: number[] = [], tan: number[] = [], dat: number[] = [];
  for (let j = 0, k = 0; k < o.n && j < o.n * 6; j++) {
    const x = az() * S; let lo = 0, hi = T - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (acum[m] < x) lo = m + 1; else hi = m; } let u = az(), v = az(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    a.fromBufferAttribute(P, lo * 3); b.fromBufferAttribute(P, lo * 3 + 1); c.fromBufferAttribute(P, lo * 3 + 2); e.subVectors(b, a); f.subVectors(c, a); const n = e.clone().cross(f).normalize(), p = a.clone().addScaledVector(e, u).addScaledVector(f, v); if (o.filtro && !o.filtro(p, n)) continue;
    const t = o.fluye(p, n, az); t.addScaledVector(n, -t.dot(n)); if (t.lengthSq() < 1e-8) t.set(n.y, -n.x, .01); t.normalize(); const g_ = 1 - k / o.n, tam = .55 + .9 * g_ * (0.6 + .6 * az());
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); tan.push(t.x, t.y, t.z); dat.push(az(), az(), o.largo * tam * (.7 + .6 * az()), o.ancho * tam * (.7 + .6 * az())); k++;                     // big strokes first, small ones on top
  }
  const q = new InstancedBufferGeometry(); q.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.setAttribute("iP", new InstancedBufferAttribute(new Float32Array(pos), 3)); q.setAttribute("iN", new InstancedBufferAttribute(new Float32Array(nor), 3)); q.setAttribute("iT", new InstancedBufferAttribute(new Float32Array(tan), 3)); q.setAttribute("iD", new InstancedBufferAttribute(new Float32Array(dat), 4)); q.instanceCount = pos.length / 3;
  const mat = new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, uV: { value: o.vario ?? 1 }, uO: { value: o.opaco ?? .92 }, uS: { value: o.saca ?? .004 }, uG: { value: o.gira ?? .7 }, uD: { value: o.seco ?? 1 } },
    vertexShader: /* glsl */`attribute vec3 iP, iN, iT; attribute vec4 iD; uniform sampler2D tGuia, tFondo; uniform vec2 uRes; uniform float uCerca, uLejos, uV, uS, uG; varying vec2 vQ; varying vec3 vC; varying vec4 vD; varying float vA;
      float lin(float d){ return uCerca*uLejos/(uLejos-d*(uLejos-uCerca)); }
      vec3 giro(vec3 c, float a){ const vec3 k = vec3(.57735); return c*cos(a)+cross(k, c)*sin(a)+k*dot(k, c)*(1.-cos(a)); }
      void main(){ vec4 w = modelMatrix*vec4(iP,1.); vec3 N = normalize(mat3(modelMatrix)*iN), T = normalize(mat3(modelMatrix)*iT), V = normalize(cameraPosition-w.xyz); vec4 p = projectionMatrix*viewMatrix*w, d = projectionMatrix*viewMatrix*vec4(w.xyz-N*uS,1.), t = projectionMatrix*viewMatrix*vec4(w.xyz+T*.01,1.);
        vec2 u = d.xy/d.w*.5+.5, up = p.xy/p.w*.5+.5; float z = lin(texture2D(tFondo, up).x), cara = dot(N, V); float ve = smoothstep(.045, .012, p.w-z)*smoothstep(-.02, .16, cara)*step(0., up.x)*step(up.x, 1.)*step(0., up.y)*step(up.y, 1.);
        vec3 c = texture2D(tGuia, u).rgb; float r = iD.x-.5, r2 = iD.y-.5; c = giro(c, r*.34*uV); c *= 1.+r2*.34*uV; vC = max(c, 0.); vD = iD; vQ = position.xy; vA = ve;
        vec2 as = vec2(uRes.x/uRes.y, 1.), dir = (t.xy/t.w-p.xy/p.w)*as; dir = length(dir) > 1e-6 ? normalize(dir) : vec2(1.,0.); float g = r2*uG; dir = mat2(cos(g), sin(g), -sin(g), cos(g))*dir; float esc = projectionMatrix[1][1]/p.w; vec2 q = (dir*position.x*iD.z+vec2(-dir.y, dir.x)*position.y*iD.w)*esc*step(.02, ve);
        gl_Position = vec4((p.xy/p.w+q/as), 0., 1.); if (ve < .02) gl_Position = vec4(9.,9.,9.,1.); }`,
    fragmentShader: /* glsl */`uniform float uO, uHerv, uD; varying vec2 vQ; varying vec3 vC; varying vec4 vD; varying float vA; ${RUIDO}
      void main(){ float s = vD.x*61., hilo = n2(vec2(vQ.x*1.6+s, vQ.y*7.+s*3.+uHerv)), fino = n2(vec2(vQ.x*3.+s, vQ.y*19.+s)); float x = vQ.x+(hilo-.5)*.55, y = abs(vQ.y)+(n2(vec2(vQ.x*3.+s, s))-.5)*.35;
        float a = smoothstep(1., mix(.45, .80, uD), abs(x))*smoothstep(.98, .72, y), seco = smoothstep(.05, .95, vQ.x)*(.25+vD.y*.6)*uD; a *= smoothstep(seco-.10, seco+.12, hilo*.7+fino*.45);
        vec3 c = vC*(.93+.16*fino)*(1.+.10*smoothstep(.55, .9, y)*(hilo-.35)); gl_FragColor = vec4(c, a*uO*vA);
#include <colorspace_fragment>
      }` });
  const m = new Mesh(q, mat); m.frustumCulled = false; m.renderOrder = o.orden; return m;
};
export const fluir = {
  vertical: (_p: Vector3, _n: Vector3, a: () => number) => new Vector3((a() - .5) * .35, 1, (a() - .5) * .35), horizontal: (_p: Vector3, _n: Vector3, a: () => number) => new Vector3(1, (a() - .5) * .3, (a() - .5) * .3),
  alrededor: (_p: Vector3, n: Vector3, a: () => number) => new Vector3(n.z, (a() - .5) * .5, -n.x), diagonal: (_p: Vector3, _n: Vector3, a: () => number) => new Vector3(1, .75 + (a() - .5) * .6, 0), azar: (_p: Vector3, _n: Vector3, a: () => number) => new Vector3(a() - .5, a() - .5, a() - .5),
};
export const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new Matrix4().makeRotationFromEuler(new (class { x = rx; y = ry; z = rz; order = "XYZ"; isEuler = true })() as never).setPosition(x, y, z);
