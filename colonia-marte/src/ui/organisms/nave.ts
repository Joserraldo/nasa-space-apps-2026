import { cargarNave, crearNave, type SucesoNave } from "../../scenes/nave/escena";
import { avanzarNave, vuelaEn, type AccionNave, type PasoNave } from "../../scenes/nave/recorrido";
import { comoJugar } from "./como-jugar";
import { crearMando } from "./mando";
import { crear, crearMundo } from "./mundo-ui";
import "./pausa.css";

export interface LineaNave { quien: string; nombre: string; texto: string }

/** First minutes of the game: wake up floating, catch the sprout, look at the Earth, and the Sun asks for the first decision. */
export function nave(op: {
  t: (clave: string) => string;
  decir: (texto: string, quien?: string) => void;
  clic: () => void;
  ocurre?: (s: SucesoNave) => void;
  alarma: () => void;
  /** Speaks for the crew: name shown for each speaker. */
  nombre: (quien: string) => string;
  /** The decision, and what the crew answers to it. */
  planes: readonly { id: string; texto: string }[];
  decidir: (id: string) => readonly LineaNave[];
  notaAlarma: string;
  terminar: () => void;
  pausar: () => void;
  reducir: boolean;
}) {
  const t = (k: string) => op.t(`nave.${k}`);
  const m = crearMundo({ etiqueta: t("titulo"), saltar: op.t("intro.saltar"), pausa: op.t("pausa.titulo"), clic: op.clic, decir: op.decir, reducir: op.reducir, alPausar: op.pausar, alSaltar: () => { if (paso !== "desenlace") { paso = "decidir"; pintarPaso(); } else op.terminar(); } });
  let paso: PasoNave = "despertar", escena: Awaited<ReturnType<typeof crearNave>> | null = null, cuadro = 0, previo = 0, cerrado = false, quieto = false, sola = false;
  let lineas: LineaNave[] = [];
  const luego = (ms: number, f: () => void) => m.luego(ms, () => { if (!cerrado) f(); });
  const hacer = (a: AccionNave) => { const s = avanzarNave(paso, a); if (s !== paso) { paso = s; pintarPaso(); } };
  const iris = (k: string, opcion: string, alElegir: () => void) => m.hablar("Iris", t(k), [m.opcion(t(opcion), alElegir)]);

  /** What to do, on a brush mark; touching it lets the child fly there alone. */
  function encargo(clave: string) {
    const caja = crear("div", "llegada__andar"), b = crear("button", "leap-pista llegada__camina", t(clave));
    b.type = "button";
    b.addEventListener("click", () => { sola = true; op.clic(); }, { once: true });
    caja.append(b);
    m.capa.append(caja);
    sola = false;
    m.root.focus({ preventScroll: true });
  }

  function pintarPaso() {
    m.root.dataset.paso = paso;
    m.limpiar();
    if (paso === "despertar") luego(1600, () => iris("hola", "flotando", () => hacer("seguir")));
    else if (paso === "atrapar") {
      escena?.buscar();
      encargo("atrapa");
      const guia = crear("div", "llegada__guia");
      guia.append(comoJugar(["mover", "girar"], op.t));
      m.capa.append(guia);
      m.aro("brote", t("brote.nombre"));
    } else if (paso === "brote") luego(700, () => iris("brote", "cuido", () => hacer("seguir")));
    else if (paso === "ventana") { encargo("ventana"); m.aro("ventana", t("ventana.nombre")); }
    else if (paso === "mirar") {
      escena?.asomar();
      luego(5400, () => { m.aro("marte", t("marte")); iris("tierra", "vamos", () => hacer("seguir")); });
    } else if (paso === "alarma") {
      escena?.alarma(true);
      op.alarma();
      luego(1500, () => m.hablar(op.nombre("vera"), op.t("intro.alarma"), [m.opcion(t("que"), () => hacer("seguir"))], "vera", op.notaAlarma));
    } else if (paso === "decidir") {
      escena?.asomar();
      escena?.alarma(true);
      m.hablar(op.nombre("vera"), op.t("mision.viaje.plan.pregunta"), op.planes.map((p) => m.opcion(p.texto, () => { lineas = [...op.decidir(p.id)]; hacer("decide"); })), "vera");
    } else {
      escena?.alarma(false);
      const l = lineas.shift();
      if (!l) { op.terminar(); return; }
      m.hablar(l.nombre, l.texto, [m.opcion(op.t(lineas.length ? "intro.continuar" : "intro.empezar"), pintarPaso)], l.quien);
    }
  }

  const mando = crearMando(m.lienzo, {
    activo: () => !quieto && vuelaEn(paso),
    tocar: (x, y) => { if (escena?.tocar(x, y)) op.clic(); },
    saltar: () => escena?.voltear(),
  });
  /** Flies alone toward a ring, for whoever cannot or does not want to steer. */
  function piloto(id: "brote" | "ventana") {
    const p = escena!.enPantalla(id), z = escena!.medidas();
    return { x: p ? Math.max(-1, Math.min(1, (p.x - .5) * 3)) : 0, y: id === "brote" && z.z < 2.25 ? .12 : .75 };
  }
  function girar(ahora: number) {
    if (cerrado || !escena) return;
    cuadro = requestAnimationFrame(girar);
    const dt = Math.max(0, Math.min(.05, (ahora - previo) / 1000));
    previo = ahora;
    if (quieto) return;
    const { x, y } = sola && (paso === "atrapar" || paso === "ventana") ? piloto(paso === "atrapar" ? "brote" : "ventana") : mando.leer();
    escena.volar(x, y);
    if (paso === "atrapar" && escena.buscar()) hacer("atrapa");
    if (paso === "ventana" && escena.cercaVentana()) hacer("llega");
    escena.pintar(dt);
    m.colocar((id) => escena!.enPantalla(id as "brote"));
  }

  return {
    root: m.root,
    async abrir() {
      const nueva = await crearNave(m.lienzo, op.reducir, op.ocurre);
      if (cerrado) { nueva.dispose(); return; }
      escena = nueva;
      previo = performance.now();
      cuadro = requestAnimationFrame(girar);
      m.root.classList.add("llegada--lista");
      pintarPaso();
      if (import.meta.env.DEV) Object.assign(m.root, { medidas: nueva.medidas });
    },
    /** Pause: time stops, the picture stays. */
    parar(si: boolean) { quieto = si; mando.soltar(); previo = performance.now(); if (!si) (m.capa.querySelector<HTMLElement>(".llegada__lista button") ?? m.root).focus({ preventScroll: true }); },
    cerrar() {
      cerrado = true;
      cancelAnimationFrame(cuadro);
      m.cerrar();
      mando.cerrar();
      escena?.dispose();
      escena = null;
    },
  };
}
export { cargarNave };
