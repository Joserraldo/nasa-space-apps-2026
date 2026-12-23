/** Models and baked light of the places. Each place downloads once; a failed download can be retried. */
import { CanvasTexture, Mesh, RepeatWrapping, SRGBColorSpace, TextureLoader, type Object3D, type Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const RAIZ = "/models/llegada/";
const LAMINAS = { hangar: ["sala", "maquinas", "piezas", "balcon", "nina"], invernadero: ["sala", "plantas", "piezas", "nina"], nave: ["sala", "piezas"], vivienda: ["sala"] } as const;
/** Atlases with a half-size copy for small screens. */
const GRANDES = new Set(["hangar-sala", "hangar-maquinas", "invernadero-sala", "nave-sala", "vivienda-sala"]);
/** Who wants to know how the download goes: files ready, files asked for. */
export const alCargar = new Set<(listos: number, pedidos: number) => void>();
let listos = 0, pedidos = 0;
const contar = <T>(p: Promise<T>): Promise<T> => { pedidos++; const avisa = () => { for (const f of alCargar) f(listos, pedidos); }; avisa(); return p.finally(() => { listos++; avisa(); }); };
export type Sitio = keyof typeof LAMINAS;
export interface Recursos { partes: Map<string, Mesh>; laminas: Map<string, Texture> }

const enCurso = new Map<Sitio, Promise<Recursos>>();

export function cargarSitio(sitio: Sitio): Promise<Recursos> {
  const previo = enCurso.get(sitio);
  if (previo) return previo;
  const chica = Math.min(screen.width, screen.height) < 700;
  const texturas = new TextureLoader();
  const p = Promise.all([
    contar(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${RAIZ}${sitio}.glb`)),
    ...LAMINAS[sitio].map(async (n) => {
      const archivo = `${sitio}-${n}`;
      const t = await contar(texturas.loadAsync(`${RAIZ}${archivo}${chica && GRANDES.has(archivo) ? "-2k" : ""}.webp`));
      t.colorSpace = SRGBColorSpace;
      t.flipY = false;
      t.anisotropy = 8;
      return [n, t] as const;
    }),
  ]).then(([gltf, ...laminas]) => {
    const partes = new Map<string, Mesh>();
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o: Object3D) => { if (o instanceof Mesh) partes.set(String(o.userData.name ?? o.name), o); });
    return { partes, laminas: new Map<string, Texture>(laminas) };
  });
  p.catch(() => enCurso.delete(sitio));
  enCurso.set(sitio, p);
  return p;
}
/** The decoded pictures are large: let go of them when the scene closes. */
export function soltarSitios(): void {
  for (const p of enCurso.values()) void p.then(({ partes, laminas }) => { for (const m of partes.values()) m.geometry.dispose(); for (const t of laminas.values()) t.dispose(); }, () => {});
  enCurso.clear();
}

export function lienzoRadial(tonos: readonly (readonly [number, string])[], lado = 512): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(lado / 2, lado / 2, 0, lado / 2, lado / 2, lado / 2);
  for (const [p, color] of tonos) r.addColorStop(p, color);
  g.fillStyle = r;
  g.fillRect(0, 0, lado, lado);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Tileable fine grain, for what the camera sees closer than the baked picture can resolve. */
export function grano(lado = 256): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  const g = c.getContext("2d")!, d = g.createImageData(lado, lado);
  let n = 11;
  const al = () => (n = (n * 48271) % 2147483647) / 2147483647;
  const red = (m: number) => { const v = Array.from({ length: m * m }, al); return (x: number, y: number) => {
    const u = (x / lado) * m, w = (y / lado) * m, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, f = (p: number, q: number) => v[(q % m) * m + (p % m)]!;
    return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b;
  }; };
  const suave = red(32), media = red(96);
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const v = (suave(x, y) * .35 + media(x, y) * .35 + al() * .30) * 255;
    d.data.set([v, v, v, 255], (y * lado + x) * 4);
  }
  g.putImageData(d, 0, 0);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
