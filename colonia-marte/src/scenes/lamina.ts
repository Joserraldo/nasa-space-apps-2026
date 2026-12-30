import { Texture, TextureLoader, type Material, type Mesh, type Scene, type ShaderMaterial, type WebGLRenderer } from "three";

/**
 * A picture, unpacked apart from the thread that moves the game: an `<img>` is unpacked when it is first used, and a large one freezes a modest computer for seconds.
 * The points that reach the screen are the same. `alReves`: with its first row below, as three does by default.
 */
export async function cargarLamina(url: string, alReves = false): Promise<Texture> {
  if (typeof createImageBitmap !== "function") { const t = await new TextureLoader().loadAsync(url); t.flipY = alReves; return t; }
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const t = new Texture(await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none", imageOrientation: alReves ? "flipY" : "from-image" }));
  // A bitmap is already the way it goes: the graphics card cannot turn it round.
  t.flipY = false; t.needsUpdate = true; return t;
}

/** Sends every picture of a place to the graphics card before it is needed. */
export async function subirLaminas(renderer: WebGLRenderer, escena: Scene): Promise<void> {
  const todas = new Set<Texture>(), mira = (v: unknown) => { const t = v as Texture | null; if (t?.isTexture && !t.isRenderTargetTexture && (t.image as { width?: number } | null)?.width) todas.add(t); };
  escena.traverse((o) => { for (const m of [(o as Mesh).material].flat() as (Material | undefined)[]) { if (!m) continue; Object.values(m).forEach(mira); for (const u of Object.values((m as ShaderMaterial).uniforms ?? {})) mira(u.value); } });
  for (const t of todas) { renderer.initTexture(t); await new Promise((r) => setTimeout(r)); }
}
