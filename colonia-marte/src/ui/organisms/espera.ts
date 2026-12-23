import "../foundation/letra.css";
import "./espera.css";
import { alCargar } from "../../scenes/llegada/recursos";
import { crear } from "./mundo-ui";

/** The cardboard rocket she drew flies from the Earth to Mars while the place gets ready: how far it is says how much is left. */
const DIBUJO = `<svg viewBox="0 0 800 300" aria-hidden="true">
<path class="espera__via" d="M96 214C250 60 520 40 700 118"/>
<g class="espera__tierra"><circle cx="70" cy="236" r="46"/><path d="M40 222c18-14 30 4 44-8s22-16 26 2M44 252c16 6 26-6 38 4s18 8 26 0"/></g>
<g class="espera__marte"><circle cx="734" cy="134" r="30"/><path d="M716 124c10 6 18-4 30 4M718 144c12 6 20 0 30 2"/></g>
<g class="espera__cohete"><path class="espera__fuego" d="M-30 0l-26-9 8 9-8 9z"/><path class="espera__carton" d="M34 0C22-15 4-17-20-14V14C4 17 22 15 34 0z"/><path class="espera__carton" d="M-10-14l-16-14-2 14zM-10 14l-16 14-2-14z"/><circle class="espera__ojo" cx="8" cy="0" r="6"/></g></svg>`;

/** Wait without a cut: it stays over the place until its first picture is drawn, and then lets it be seen through. */
export function crearEspera(texto: string, reducir: boolean) {
  const root = crear("section", "espera leap");
  root.setAttribute("role", "status");
  root.innerHTML = DIBUJO;
  root.append(crear("p", "espera__texto", texto));
  const via = root.querySelector<SVGPathElement>(".espera__via")!, cohete = root.querySelector<SVGGElement>(".espera__cohete")!;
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
