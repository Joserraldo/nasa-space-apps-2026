import { objetivoLlegada } from "../../game/objetivos";
import { crearLlegada, cargarLlegada, type Marca, type Suceso } from "../../scenes/llegada/escena";
import { avanzarLlegada, COSA_IDS, LUGAR_IDS, type Accion, type CosaId, type LugarId, type Paso } from "../../scenes/llegada/recorrido";
import { crearMando } from "./mando";
import { comoJugar } from "./como-jugar";
import { crear, crearMundo } from "./mundo-ui";
import "./pausa.css";

/**
 * First playable scene, in third person: walk to the rail, wake the machines of the hangar,
 * then take the sprout to the greenhouse, choose its place and plant it. Words sit on the picture: no boxes, one brush mark for the choice, rings for what can be touched.
 */
export function llegada(op: {
  t: (clave: string) => string;
  decir: (texto: string, quien?: string) => void;
  clic: () => void;
  /** Optional: sounds for steps, machines, hatch, sprout and drops. */
  ocurre?: (suceso: Suceso) => void;
  elegir: (lugar: LugarId) => void;
  terminar: () => void;
  pausar: () => void;
  reducir: boolean;
}) {
  const t = (clave: string) => op.t(`llegada.${clave}`);
  const m = crearMundo({ etiqueta: t("titulo"), saltar: op.t("intro.saltar"), pausa: op.t("pausa.titulo"), clic: op.clic, decir: op.decir, reducir: op.reducir, alPausar: op.pausar, alSaltar: () => fin() });
  const { root, lienzo, capa, velo } = m;

  let paso: Paso = "andar";
  let lugar: LugarId | null = null;
  let cosa: CosaId = "rover";
  const vistas = new Set<CosaId>();
  let escena: Awaited<ReturnType<typeof crearLlegada>> | null = null;
  let cuadro = 0, previo = 0, cerrado = false, solo = false, quieto = false, detenido = false;
  const luego = (ms: number, f: () => void) => m.luego(ms, () => { if (!cerrado) f(); });
  const fin = () => { if (!cerrado) op.terminar(); };
  const opcion = (clave: string, alElegir: () => void) => m.opcion(t(clave), alElegir);
  const hablar = (clave: string, opciones: HTMLButtonElement[]) => m.hablar("Iris", t(clave), opciones);

  function hacer(accion: Accion) {
    const siguiente = avanzarLlegada(paso, accion);
    if (siguiente === paso) return;
    paso = siguiente;
    pintarPaso();
  }

  function andar(clave: string) {
    solo = false;
    const pista = crear("div", "llegada__andar");
    const b = crear("button", "leap-pista llegada__camina", t(clave));
    b.type = "button";
    b.addEventListener("click", () => { solo = true; op.clic(); pista.classList.add("llegada__andar--ida"); }, { once: true });
    pista.append(b);
    const guia = crear("div", "llegada__guia");
    guia.append(comoJugar(["mover", "saltar"], op.t));
    capa.append(pista, guia);
    root.focus({ preventScroll: true });
  }

  function pintarPaso() {
    root.dataset.paso = paso;
    { const o = objetivoLlegada(paso); m.objetivo(o, o ? op.t(`objetivo.${o.clave}`) : ""); }
    m.limpiar();
    if (paso === "andar") andar("camina");
    else if (paso === "asombro") {
      // Silence first: the hall speaks alone.
      luego(2600, () => hablar("asombro", [opcion("enorme", () => hacer("seguir"))]));
    } else if (paso === "hangar") {
      escena?.asomar(null);
      hablar(vistas.size ? "otra" : "hangar", []);
      for (const id of COSA_IDS) m.aro(id, t(id), () => { cosa = id; vistas.add(id); hacer("cosa"); }).classList.toggle("llegada__aro--visto", vistas.has(id));
      m.aro("huerto", t("huerto"), () => hacer("entrar"));
      m.primerAro?.focus({ preventScroll: true });
    } else if (paso === "cosa") {
      escena?.asomar(cosa);
      hablar(`${cosa}.porque`, [opcion("mas", () => hacer("volver"))]);
    } else if (paso === "dentro") {
      quieto = true;
      velo.classList.add("llegada__velo--cerrado");
      luego(620, () => {
        // The module may still be downloading: the veil stays closed until it is there.
        escena?.entrar().then(() => {
          if (cerrado) return;
          velo.classList.remove("llegada__velo--cerrado");
          quieto = false;
          luego(1500, () => hablar("dentro", [opcion("tomate", () => hacer("seguir"))]));
        }, fin);
      });
    } else if (paso === "elegir") {
      lugar = null;
      escena?.mirar(null);
      hablar("pregunta", []);
      for (const id of LUGAR_IDS) m.aro(id, t(id), () => { lugar = id; hacer("lugar"); });
      m.primerAro?.focus({ preventScroll: true });
    } else if (paso === "ver") {
      escena?.mirar(lugar);
      hablar(`${lugar}.porque`, [opcion("ir", () => hacer("ir")), opcion("volver", () => hacer("volver"))]);
    } else if (paso === "sala") {
      andar("cantero");
    } else if (paso === "plantar") {
      m.aro("tierra", t("plantar"), () => hacer("plantar")).focus({ preventScroll: true });
    } else if (paso === "regar") {
      escena?.plantar();
      op.elegir(lugar!);
      luego(3300, () => m.aro("llave", t("regar"), () => hacer("regar")).focus({ preventScroll: true }));
    } else if (paso === "gotas") {
      escena?.regar();
      luego(4000, () => hablar("gotas", [opcion("lento", () => hacer("seguir"))]));
    } else {
      luego(500, () => hablar("cierre", [opcion("como", fin)]));
    }
  }

  const camina = () => !quieto && (paso === "andar" || paso === "sala");
  const mando = crearMando(lienzo, {
    activo: camina,
    tocar: (x, y) => { if (escena?.tocar(x, y)) op.clic(); },
    saltar: () => escena?.saltar(),
  });

  function girar(ahora: number) {
    if (cerrado || !escena) return;
    cuadro = requestAnimationFrame(girar);
    const dt = Math.max(0, Math.min(.05, (ahora - previo) / 1000));
    previo = ahora;
    if (detenido) return;
    const { x, y } = solo ? { x: 0, y: 1 } : mando.leer();
    if (paso === "andar" && !quieto && escena.caminar(x, y)) hacer("llegar");
    if (paso === "sala" && !quieto && escena.pasear(x, y, dt, solo)) hacer("llegar");
    escena.pintar(dt);
    m.colocar((id) => escena!.enPantalla(id as Marca));
  }

  return {
    root,
    async abrir() {
      const nueva = await crearLlegada(lienzo, op.reducir, op.ocurre);
      if (cerrado) { nueva.dispose(); return; }
      escena = nueva;
      previo = performance.now();
      cuadro = requestAnimationFrame(girar);
      root.classList.add("llegada--lista");
      pintarPaso();
      if (import.meta.env.DEV) Object.assign(root, { medidas: nueva.medidas });
    },
    /** Pause: time stops, the picture stays. */
    parar(si: boolean) { detenido = si; mando.soltar(); previo = performance.now(); if (!si) (capa.querySelector<HTMLElement>(".llegada__lista button") ?? root).focus({ preventScroll: true }); },
    cerrar() {
      cerrado = true;
      cancelAnimationFrame(cuadro);
      mando.cerrar();
      m.cerrar();
      escena?.dispose();
      escena = null;
    },
  };
}
export { cargarLlegada };
