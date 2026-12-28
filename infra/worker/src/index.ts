import { manejar as clasificar, type Env as EnvClasificar } from "./clasificar.js";
import { cuentas, type EnvCuentas } from "./cuentas.js";

/**
 * Punto de entrada del Worker: /api/* lo resuelve el código; todo lo demás es la pantalla (ui/dist).
 * Nada de lógica de juego aquí: el motor corre en el navegador.
 */
export interface Fetcher {
  fetch(req: Request): Promise<Response>;
}

export interface Env extends EnvClasificar, EnvCuentas {
  ASSETS: Fetcher;
  ENTORNO?: string;
}

const json = (cuerpo: unknown, status = 200): Response =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// Colonia en Marte se publica en /colonia (ui/dist/colonia, ver "build:colonia" en el package.json de la raíz).
// Su código pide audio, modelos e imágenes desde la raíz ("/models/..."): aquí se buscan dentro de /colonia.
const CARPETAS_COLONIA = /^\/(audio|decals|models|nasa|posters|references|ui)\//;

function pantalla(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  if (CARPETAS_COLONIA.test(url.pathname)) url.pathname = `/colonia${url.pathname}`;
  // Rutas internas (/colonia/menu): sin esto caerían en la portada, que es el index.html de Solar Shield.
  else if (url.pathname.startsWith("/colonia/") && !url.pathname.includes(".")) url.pathname = "/colonia/";
  else return env.ASSETS.fetch(req);
  return env.ASSETS.fetch(new Request(url, req));
}

export async function enrutar(req: Request, env: Env, f: typeof fetch = fetch): Promise<Response> {
  const { pathname } = new URL(req.url);
  if (!pathname.startsWith("/api/")) return pantalla(req, env);

  if (pathname === "/api/health") {
    // Solo dice QUÉ está configurado, nunca el valor de una clave.
    return json({ ok: true, entorno: env.ENTORNO ?? "local", modelo: Boolean(env.BAI_API_KEY), baseDeDatos: Boolean(env.DB) });
  }
  if (pathname === "/api/clasificar") return clasificar(req, env, f);
  const cuenta = await cuentas(req, env, pathname);
  if (cuenta) return cuenta;
  return json({ error: "no_encontrado" }, 404);
}

export default { fetch: (req: Request, env: Env) => enrutar(req, env) };
