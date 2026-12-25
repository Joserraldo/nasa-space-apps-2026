/**
 * UI v2 in-game notices (approved 2026-11-28, docs/diseno-ui-v2/avisos): line language like the HUD, never
 * dims the scene. The pieces live in ui/molecules; this file only decides how long each one stays.
 * - Stamp ("Well done!"): bounces in once, leaves by itself after 1.8 s.
 * - Alert (resource low, storm): calm mustard pill under the mission strip with what to do, 5 s.
 * - Fact card: printed collectible the child keeps (button, Escape or 15 s).
 * Only one of each at a time; the stamp and the alert are aria-live so screen readers announce them.
 */
import type { UIHudGlyph } from "../ui/atoms/hud-atoms";
import { createFactCard, type FactCardParams } from "../ui/molecules/fact-card";
import { createNoticeAlert, createNoticeHint } from "../ui/molecules/notice-alert";
import { createNoticeStamp } from "../ui/molecules/notice-stamp";

const SELLO_MS = 1800;
const ALERTA_MS = 5000;
const DATO_MS = 15000;

function quitarLuego(nodo: HTMLElement, ms: number, alQuitar?: () => void): () => void {
  let hecho = false;
  const quitar = () => {
    if (hecho) return;
    hecho = true;
    nodo.classList.add("is-saliendo");
    setTimeout(() => { nodo.remove(); alQuitar?.(); }, 200);
  };
  setTimeout(quitar, ms);
  return quitar;
}

export function mostrarSello(capa: HTMLElement, titulo: string, detalle: string): void {
  capa.querySelector(".ui-notice--stamp")?.remove();
  const sello = createNoticeStamp(titulo, detalle);
  capa.append(sello);
  quitarLuego(sello, SELLO_MS);
}

export interface OpcionesAlerta {
  glyph?: UIHudGlyph;
  /** Gauge row the alert talks about and the word printed beside it. */
  medidor?: { fila: Element | null; palabra: string };
}

export function mostrarAlerta(capa: HTMLElement, titulo: string, accion = "", opciones: OpcionesAlerta = {}): void {
  capa.querySelectorAll(".ui-notice--alert, .ui-notice--hint").forEach(nodo => nodo.remove());
  const alerta = createNoticeAlert({ glyph: opciones.glyph ?? "info", title: titulo, action: accion });
  capa.append(alerta);
  quitarLuego(alerta, ALERTA_MS);
  const fila = opciones.medidor?.fila;
  if (!fila) return;
  const marco = capa.getBoundingClientRect();
  const caja = fila.getBoundingClientRect();
  if (!caja.width) return;
  const pista = createNoticeHint(opciones.medidor!.palabra, caja.right - marco.left + 12, caja.top + caja.height / 2 - marco.top);
  capa.append(pista);
  quitarLuego(pista, ALERTA_MS);
}

export function mostrarDato(capa: HTMLElement, datos: Omit<FactCardParams, "onKeep">, alCerrar?: () => void): void {
  capa.querySelector(".ui-fact")?.remove();
  const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  let quitar = () => {};
  const tarjeta = createFactCard({ ...datos, onKeep: () => quitar() });
  quitar = quitarLuego(tarjeta.root, DATO_MS, () => { alCerrar?.(); if (previo?.isConnected) previo.focus({ preventScroll: true }); });
  tarjeta.root.addEventListener("keydown", (evento) => { if (evento.key === "Escape") { evento.stopPropagation(); quitar(); } });
  capa.append(tarjeta.root);
  tarjeta.button.focus({ preventScroll: true });
}
