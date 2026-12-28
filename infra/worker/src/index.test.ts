import { describe, expect, it } from "vitest";
import { enrutar, type Env } from "./index.js";

const pantalla = { fetch: async () => new Response("<html>ui</html>", { headers: { "content-type": "text/html" } }) };
const env = (extra: Partial<Env> = {}): Env => ({ ASSETS: pantalla, ENTORNO: "preview", ...extra });

describe("Worker: rutas", () => {
  it("lo que no es /api/ lo sirve la pantalla", async () => {
    const r = await enrutar(new Request("https://x.dev/"), env());
    expect(await r.text()).toContain("ui");
  });

  it("/api/health responde sin revelar claves", async () => {
    const r = await enrutar(new Request("https://x.dev/api/health"), env({ BAI_API_KEY: "secreta-de-prueba" }));
    const cuerpo = await r.json();
    expect(cuerpo).toEqual({ ok: true, entorno: "preview", modelo: true, baseDeDatos: false });
    expect(JSON.stringify(cuerpo)).not.toContain("secreta-de-prueba");
  });

  it("una ruta /api/ desconocida da 404 en JSON", async () => {
    const r = await enrutar(new Request("https://x.dev/api/nada"), env());
    expect(r.status).toBe(404);
  });

  it("/api/clasificar sigue funcionando a través del router (atajo sin modelo)", async () => {
    const r = await enrutar(
      new Request("https://x.dev/api/clasificar", { method: "POST", body: JSON.stringify({ texto: "sube el escudo" }) }),
      env(),
    );
    expect(r.status).toBe(200);
  });
});

describe("colonia en /colonia", () => {
  const rutaServida = async (ruta: string): Promise<string> => {
    let servida = "";
    const assets = { fetch: async (req: Request) => ((servida = new URL(req.url).pathname), new Response("ok")) };
    await enrutar(new Request(`https://x.test${ruta}`), env({ ASSETS: assets }));
    return servida;
  };

  it("busca dentro de /colonia lo que el juego pide desde la raíz", async () => {
    expect(await rutaServida("/models/jezero/plato.webp")).toBe("/colonia/models/jezero/plato.webp");
    expect(await rutaServida("/ui/portraits/iris.webp")).toBe("/colonia/ui/portraits/iris.webp");
  });

  it("las rutas internas de la colonia no caen en la portada", async () => {
    expect(await rutaServida("/colonia/menu")).toBe("/colonia/");
    expect(await rutaServida("/colonia/assets/main.js")).toBe("/colonia/assets/main.js");
  });

  it("no toca la portada ni los archivos de Solar Shield", async () => {
    expect(await rutaServida("/")).toBe("/");
    expect(await rutaServida("/retratos/iris.webp")).toBe("/retratos/iris.webp");
  });
});
