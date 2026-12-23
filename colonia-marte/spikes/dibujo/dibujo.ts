/** Drawn finish, in real time. Three rules: light is painted in flat tones with a brushed edge, lines live on the model, and nothing is recomputed per screen pixel, so it does not swim. */
import { BackSide, Color, DoubleSide, Mesh, ShaderMaterial, Vector2, Vector3, type BufferGeometry, type Object3D } from "three";
export const comun = { uSol: { value: new Vector3(-.62, .60, .62).normalize() }, uTras: { value: new Vector3(.75, .35, -.62).normalize() }, uRes: { value: new Vector2(1, 1) }, uHerv: { value: 0 }, uLinea: { value: 1 }, uTinta: { value: new Color("#2b1530") } };
const ruido = /* glsl */`
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export interface Tono { luz: string; medio: string; sombra: string; contra: string; mancha?: string; labio?: string; pincel?: number; peso?: number }
/** Mass painted in three tones. `_luz` is a second normal, simplified by hand, so the shadow keeps a clean shape; `_tono` = blush, lips, open sky. */
export const pintura = (t: Tono, borde = .035) => new ShaderMaterial({
  uniforms: { ...comun, a: { value: new Color(t.luz) }, m: { value: new Color(t.medio) }, s: { value: new Color(t.sombra) }, c: { value: new Color(t.contra) }, k: { value: new Color(t.mancha ?? t.luz) }, l: { value: new Color(t.labio ?? t.luz) }, uP: { value: t.pincel ?? 1 }, uB: { value: borde }, uW: { value: t.peso ?? 1 } },
  vertexShader: /* glsl */`attribute vec3 _luz; attribute vec4 _tono; varying vec3 vN, vR, vP, vV; varying vec4 vT;
    void main(){ vP = position; vT = _tono; vN = normalize(mat3(modelMatrix)*_luz); vR = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`uniform vec3 uSol, uTras, a, m, s, c, k, l; uniform float uHerv, uP, uB, uW; varying vec3 vN, vR, vP, vV; varying vec4 vT; ${ruido}
    void main(){ vec3 N = normalize(vN), R = normalize(vR), V = normalize(vV), q = vP+uHerv;
      float cerda = (n3(vec3(q.x*70.+q.y*46., q.y*330.-q.x*250., q.z*70.))-.5)*.62+(n3(q*38.)-.5)*.75;                 // bristles: long one way, thin the other
      float d = dot(N, uSol)-(vT.w)*.62*uW+cerda*.20*uP;
      float luz = smoothstep(.34-uB, .34+uB, d), medio = smoothstep(-.06-uB, -.06+uB, d);
      vec3 col = mix(s, mix(m, a, luz), medio); col *= 1.+cerda*.10*uP; col = mix(col, col*1.09, smoothstep(.74, .86, d+cerda*.25)*.8);
      float mancha = vT.x*smoothstep(.15, .62, vT.x+cerda*.45); col = mix(col, k*mix(.72, 1., medio), clamp(mancha, 0., 1.)*.55); col = mix(col, l*mix(.70, 1., medio), smoothstep(.35, .55, vT.y)*.85);
      float r = pow(1.-max(dot(R, V), 0.), 2.2)*smoothstep(-.1, .55, dot(R, uTras)); col = mix(col, c, smoothstep(.27, .35, r+cerda*.10));
      gl_FragColor = vec4(col, 1.);
#include <colorspace_fragment>
    }` });
/** Contour: the same mass turned inside out and pushed out in screen pixels. `_linea` is the pressure of the pen, noise makes it breathe. */
export const contorno = (px = 2.6, tinta = "#2b1530") => new ShaderMaterial({ side: BackSide, uniforms: { ...comun, uPx: { value: px }, t: { value: new Color(tinta) } },
  vertexShader: /* glsl */`attribute vec3 _linea; uniform vec2 uRes; uniform float uPx, uHerv, uLinea; ${ruido}
    void main(){ vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal); vec2 d = (projectionMatrix*vec4(n,0.)).xy; d /= max(length(d), 1e-4);
      float g = _linea.x*uPx*uLinea*mix(.35, 1.55, n3(position*42.+uHerv*3.)); p.xy += d/uRes*2.*g*p.w; p.z += .0016*p.w; gl_Position = p; }`,
  fragmentShader: /* glsl */`uniform vec3 t; void main(){ gl_FragColor = vec4(t, 1.);
#include <colorspace_fragment>
    }` });
/** Strokes: ribbons drawn on the model. `_trazo` = along, across, dryness, kind. The brush runs out of paint towards the end. */
export const trazos = (paleta: string[]) => new ShaderMaterial({ side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { ...comun, pal: { value: paleta.map((c) => new Color(c)) } },
  vertexShader: /* glsl */`attribute vec4 _trazo; varying vec4 vT; varying vec3 vP; void main(){ vT = _trazo; vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`uniform vec3 pal[${paleta.length}]; uniform float uHerv; varying vec4 vT; varying vec3 vP; ${ruido}
    void main(){ int k = int(vT.w+.5); vec3 c = pal[0]; for (int i = 0; i < ${paleta.length}; i++) if (i == k) c = pal[i];
      float seda = n3(vec3(vT.y*9.+float(k)*7., vT.x*2.6+vP.x*60., uHerv*40.+vP.y*30.)), seco = smoothstep(.45, 1., vT.x)*vT.z; if (seda < seco*.85) discard;
      gl_FragColor = vec4(c*(.94+.12*seda), 1.);
#include <colorspace_fragment>
    }` });
export const ojo = (blanco: string, iris: string, borde: string, pupila: string) => new ShaderMaterial({ uniforms: { ...comun, b: { value: new Color(blanco) }, i: { value: new Color(iris) }, e: { value: new Color(borde) }, p: { value: new Color(pupila) }, uMira: { value: new Vector2(0, 0) } },
  vertexShader: /* glsl */`attribute vec3 _ojo; varying vec3 vO; void main(){ vO = _ojo; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`uniform vec3 b, i, e, p; uniform vec2 uMira; uniform float uHerv; varying vec3 vO; ${ruido}
    float disco(vec2 q, float r, float f){ return 1.-smoothstep(r-f, r+f, length(q)); }
    void main(){ vec2 o = vO.xy-uMira; float w = (n3(vec3(o*3., uHerv*30.))-.5)*.07, f = max(fwidth(o.x)*1.2, .012); vec3 c = mix(b, b*vec3(.70,.62,.80), smoothstep(.42, .60, vO.y+w*2.)); 
      c = mix(c, e, disco(o, 1.04+w, f)); c = mix(c, mix(i, i*1.75, smoothstep(.1, -.75, o.y+w*3.)), disco(o, .92+w, f*2.)); c = mix(c, p, disco(o*vec2(1.12, .92), .66+w, f));
      c = mix(c, vec3(1.,.97,.92), disco((o-vec2(-.36,.40))*vec2(1.15,.9), .20+w*.6, f)); c = mix(c, vec3(1.,.90,.80), disco(o-vec2(.38,-.42), .085, f)); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
    }` });
/** Adds the contour under a painted mass. */
export const entintar = (m: Mesh, px?: number, tinta?: string): Object3D => { const c = new Mesh(m.geometry as BufferGeometry, contorno(px, tinta)); c.renderOrder = -1; m.add(c); return c; };
