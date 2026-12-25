import "../foundation/letra.css";
import "./espera.css";
import { alCargar } from "../../scenes/llegada/recursos";
import { DIBUJO_ESPERA } from "./espera-dibujo";
import { crear } from "./mundo-ui";

/** Wait without a cut: it stays over the place until its first picture is drawn, and then lets it be seen through. */
export function crearEspera(texto: string, reducir: boolean) {
  const root = crear("section", "espera leap");
  root.setAttribute("role", "status");
  root.innerHTML = DIBUJO_ESPERA;
  root.append(crear("p", "espera__texto", texto));
  const via = root.querySelector<SVGPathElement>(".espera__via")!, cohete = root.querySelector<SVGGElement>(".espera__cohete")!;
  const trazos = [...root.querySelectorAll<SVGGElement>(".espera__trazo")];
  let dibujo = -1;
  let meta = .06, va = .02, cuadro = 0, previo = performance.now(), sale = false, desde: number | null = null;
  const cuenta = (listos: number, pedidos: number) => { desde ??= listos; const p = pedidos - desde; if (p > 0) meta = Math.max(meta, .08 + .78 * (listos - desde) / p); };
  alCargar.add(cuenta);
  const paso = (ahora: number) => {
    const dt = Math.min(.05, (ahora - previo) / 1000);
    previo = ahora;
    // Between one file and the next it still moves a little: it never looks stopped.
    if (!sale) meta = Math.min(.93, meta + dt * .022);
    va += (meta - va) * Math.min(1, dt * (sale ? 9 : 2.6));
    const l = via.getTotalLength(), a = via.getPointAtLength(l * va), b = via.getPointAtLength(Math.min(l, l * va + 2)), c = via.getPointAtLength(Math.max(0, l * va - 2));
    cohete.setAttribute("transform", `translate(${a.x} ${a.y + (reducir ? 0 : Math.sin(ahora / 420) * 3)}) rotate(${Math.atan2(b.y - c.y, b.x - c.x) * 180 / Math.PI})`);
    // The line is drawn again six times a second, on threes, as in a film made by hand.
    const n = reducir ? 0 : Math.floor(ahora / 160) % 3;
    if (n !== dibujo) { dibujo = n; for (const t of trazos) t.setAttribute("filter", `url(#espera-l${n + 1})`); }
    if (root.isConnected) cuadro = requestAnimationFrame(paso); else alCargar.delete(cuenta);
  };
  requestAnimationFrame(() => { cuadro = requestAnimationFrame(paso); });
  return {
    root,
    /** The place is ready behind: it fades away. */
    async irse(): Promise<void> {
      if (sale) return;
      sale = true;
      meta = 1;
      alCargar.delete(cuenta);
      await new Promise((ok) => setTimeout(ok, reducir ? 0 : 260));
      root.classList.add("espera--fuera");
      await new Promise((ok) => setTimeout(ok, reducir ? 0 : 750));
      cancelAnimationFrame(cuadro);
      root.remove();
    },
  };
}
