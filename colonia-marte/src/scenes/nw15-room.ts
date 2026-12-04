import nw15Json from "../../data/layouts/rooms/nw-15.json";
import { bridgeScreenTypes, drawBridgeScreen } from "../materials/nw15-screens";
import { updateBridgeScreens } from "../materials/screens";
import { mountInteriorRoom } from "./room-viewer";

export function mountBridgeRoom(): void {
  const query = new URLSearchParams(location.search);
  const language = query.get("lang") === "en" ? "en" : "es";
  updateBridgeScreens({ language });
  if (query.get("pantallas") === "1") {
    mountBridgeCanvasPreview(language);
    return;
  }
  mountInteriorRoom(nw15Json, "nw15-bridge-ao-v1", [8.4, 1.5, 6.2]);
}

function mountBridgeCanvasPreview(language: "es" | "en"): void {
  const spanish = language === "es";
  document.documentElement.lang = language;
  document.title = spanish ? "NW15 · Pantallas del puente" : "NW15 · Bridge displays";
  const root = document.createElement("main");
  root.style.cssText = "display:block;min-height:100vh;overflow:auto;background:radial-gradient(at 15% 2%,#224c62,#111e2c 65%);padding:30px clamp(16px,4vw,56px);color:#edf9fd;font:16px system-ui,sans-serif;";
  const content = document.createElement("section");
  content.style.cssText = "max-width:1160px;margin:auto;";
  const eyebrow = document.createElement("div");
  eyebrow.style.cssText = "color:#80e4f4;font-size:13px;font-weight:800;letter-spacing:.18em;";
  eyebrow.textContent = spanish ? "COLONIA MARTE   /   NW15" : "MARS COLONY   /   NW15";
  const title = document.createElement("h1");
  title.style.cssText = "font-size:clamp(27px,4vw,52px);line-height:1.06;letter-spacing:-.04em;margin:.24em 0;";
  title.textContent = spanish ? "Pantallas del puente" : "Bridge displays";
  const notes = document.createElement("p");
  notes.style.cssText = "color:#badce6;margin:.4em 0 1.3em;line-height:1.4;";
  notes.textContent = spanish ? "Vista de diseño con datos de muestra. No son lecturas en vivo." : "Design preview with sample values. These are not live readings.";
  const actions = document.createElement("div");
  actions.style.cssText = "display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 20px;";
  const alert = document.createElement("button");
  const languageLink = document.createElement("a");
  for (const control of [alert,languageLink]) control.style.cssText = "display:inline-block;border-radius:9px;border:1px solid #5ed9ea;color:#e9fdff;background:#14394e;padding:10px 15px;font:700 15px system-ui;text-decoration:none;cursor:pointer;";
  languageLink.href = `?pantallas=1&lang=${spanish ? "en" : "es"}`;
  languageLink.textContent = spanish ? "English" : "Español";
  actions.append(alert, languageLink);
  const gallery = document.createElement("div");
  gallery.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,375px),1fr));gap:18px;padding-bottom:20px;";
  const labels = spanish ? ["Rumbo a Marte","Estado de la nave","Radio","Avisos"] : ["Journey to Mars","Ship systems","Radio","Alerts"];
  const items = bridgeScreenTypes.map((type,index) => {
    const canvas = document.createElement("canvas");
    canvas.width=960; canvas.height=576;
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label",labels[index]);
    canvas.style.cssText = "display:block;width:100%;height:auto;border:1px solid #427185;border-radius:15px;box-shadow:0 8px 26px #07152190;";
    gallery.append(canvas);
    return {type,canvas};
  });
  let active = false;
  function paint() {
    alert.setAttribute("aria-pressed",String(active));
    alert.textContent = spanish ? "Simular tormenta solar" : "Simulate solar storm";
    actions.style.setProperty("--alert",active ? "#FFD397" : "#5ed9ea");
    alert.style.borderColor = "var(--alert)";
    for (const {type,canvas} of items) {
      const ctx = canvas.getContext("2d")!;
      ctx.save(); ctx.scale(3,3);
      drawBridgeScreen(ctx,type,{language,alert:active,vitals:{energia:84,aire:63,escudo:21}});
      ctx.restore();
    }
  }
  alert.addEventListener("click",()=>{ active=!active; paint(); });
  paint();
  content.append(eyebrow,title,notes,actions,gallery);
  root.append(content);
  // Normalise the project's full-screen room host for this Canvas-only review.
  const app=document.getElementById("app")!;
  app.style.overflow="auto";
  app.replaceChildren(root);
}
