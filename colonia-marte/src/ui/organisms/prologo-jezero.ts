import { avanzar, type Accion, type Paso } from "../../game/prologo";
import { createCrewDialogue, createHudReply } from "./crew-dialogue";
import type { UIStrings } from "../i18n";
import "./prologo-jezero.css";

const lineas: Record<Paso, string> = {
  senal: "call", mapa: "route", ruta: "ready", viaje: "delay", luna: "moon",
  futuro: "future", puente: "delta", pista: "hint", alerta: "found",
};

export function prologoJezero(op: {
  textos: UIStrings;
  t: (clave: string) => string;
  decir: (texto: string) => void;
  clic: () => void;
  puente: () => Promise<void>;
  terminar: () => void;
  reducir: boolean;
}) {
  const root = document.createElement("section");
  root.className = "jezero";
  const t = (clave: string) => op.t(`jezero.${clave}`);
  let paso: Paso = "senal";
  let destino: "rim" | "fan" = "fan";
  let ocupado = false;
  let avance: number | undefined;
  const parar = () => {
    window.clearTimeout(avance);
    root.querySelector("video")?.pause();
  };

  async function actuar(accion: Accion) {
    const siguiente = avanzar(paso, accion);
    if (ocupado || siguiente === paso || !root.isConnected) return;
    parar();
    op.clic();
    if (siguiente === "puente") {
      ocupado = true;
      root.setAttribute("aria-busy", "true");
      try { await op.puente(); }
      finally { ocupado = false; root.removeAttribute("aria-busy"); }
      if (!root.isConnected) return;
    }
    paso = siguiente;
    pintar();
  }

  function boton(texto: string, accion: () => void) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = texto;
    b.addEventListener("click", accion);
    return b;
  }

  function mapa(enNave: boolean) {
    const plano = document.createElement("div");
    plano.className = "jezero__plano";
    const ruta = paso === "ruta" || paso === "viaje";
    if (ruta) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 100 80");
      svg.setAttribute("aria-hidden", "true");
      const camino = document.createElementNS(svg.namespaceURI, "path");
      camino.setAttribute("d", destino === "fan"
        ? "M38 68 Q48 62 42 53 T48 38 L60 32"
        : "M38 68 Q20 60 27 46 T17 25");
      camino.setAttribute("pathLength", "1");
      svg.append(camino);
      plano.append(svg);
    }
    for (const zona of ["rim", "fan"] as const) {
      const b = boton(t(zona), () => {
        destino = zona;
        if (enNave) void actuar(zona === "fan" ? "delta" : "otro");
        else if (paso === "ruta") pintar();
        else void actuar("marcar");
      });
      b.className = `jezero__${zona}`;
      b.disabled = paso === "viaje" || (paso === "pista" && zona === "rim");
      if (ruta) b.setAttribute("aria-pressed", String(zona === destino));
      plano.append(b);
    }
    return plano;
  }

  function senal() {
    const plano = document.createElement("div");
    plano.className = "senal__plano";
    plano.setAttribute("role", "img");
    plano.setAttribute("aria-label", `${t("earth")}. ${t("training")}`);
    root.append(plano);
    const mostrar = () => {
      if (!plano.isConnected || root.querySelector("[data-ui=crew-popup]")) return;
      parar();
      root.querySelector(".senal__saltar")?.remove();
      const line = t("call"), label = t("signal");
      const dialogo = createCrewDialogue({
        speaker: { id:"iris", name:"Iris", role:op.t("juego.iris.tutorial"), portrait:"/ui/portraits/iris.webp", accent:"#8db0d0" },
        line, voiceLine:line,
        replies:[{ id:"signal", label, glyph:"objective", voiceLine:label }],
      }, () => void actuar("recuperar"), op.textos, { onReplay:op.decir });
      const accion = dialogo.root.querySelector<HTMLButtonElement>('[data-ui="crew-reply"]')!;
      accion.replaceChildren(...Array.from(createHudReply({glyph:"objective",label}).childNodes));
      root.append(dialogo.root);
      dialogo.focusFirstReply();
      op.decir(line);
    };
    if (op.reducir) return mostrar();
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.src = "/ui/illustrations/senal-v4.mp4";
    const terminar = () => {
      video.hidden = true;
      mostrar();
    };
    video.onended = terminar;
    video.onerror = terminar;
    const saltar = boton(op.t("intro.saltar"), terminar);
    saltar.className = "senal__saltar";
    plano.append(video);
    root.append(saltar);
    void video.play().catch(terminar);
  }

  function pintar() {
    root.replaceChildren();
    root.dataset.paso = paso;
    root.className = paso === "senal" ? "senal" : "jezero";
    if (paso === "senal") return senal();
    const nave = ["puente", "pista", "alerta"].includes(paso);
    const cine = ["viaje", "luna", "futuro"].includes(paso);
    const titulo = document.createElement("header");
    titulo.textContent = nave ? t("bridge")
      : paso === "luna" ? "Artemis" : paso === "futuro" ? t("training") : t("archive");
    if (cine) titulo.append(boton(op.t("intro.saltar"), () => void actuar("saltar")));
    const centro = document.createElement("div");
    centro.className = "jezero__centro";
    if (paso === "luna" || paso === "futuro") {
      centro.classList.add("jezero__astro");
    } else if (paso !== "alerta") centro.append(mapa(nave));
    const pie = document.createElement("footer");
    const texto = document.createElement("p");
    texto.setAttribute("aria-live", "polite");
    texto.textContent = t(lineas[paso]);
    const iris = document.createElement("img");
    iris.src = "/ui/portraits/iris.webp";
    iris.alt = "Iris";
    pie.append(iris, texto);
    if (paso === "ruta") pie.append(boton(t("send"), () => void actuar("enviar")));
    if (paso === "alerta") pie.append(boton(op.t("intro.continuar"), op.terminar));
    if (cine) {
      pie.append(boton(op.t("intro.continuar"), () => void actuar("seguir")));
      if (!op.reducir) avance = window.setTimeout(() => {
        if (!document.hidden) void actuar("seguir");
      }, Math.max(6500, texto.textContent.split(/\s+/).length * 520));
    }
    root.append(titulo, centro, pie);
    (pie.querySelector("button") ?? centro.querySelector("button:enabled"))?.focus();
    op.decir(texto.textContent);
  }
  return { root, pintar, parar };
}
