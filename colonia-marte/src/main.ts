import "./ui/foundation/tokens.css";
import "./ui/atoms/hud-atoms.css";
import "./ui/organisms/loading.css";
import { MARS_FACTS, MARS_FACTS_ES } from "./ui/content/mars-facts";
import { getUiStrings } from "./ui/i18n";
import { createLoading } from "./ui/organisms/loading";
import { DEFAULT_SETTINGS, loadSettings } from "./ui/state/settings";

function waitForLoaderPaint(): Promise<void> {
  if (!globalThis.PerformanceObserver?.supportedEntryTypes.includes("paint") || document.hidden) {
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }
  return new Promise(resolve => {
    function finish() {
      clearTimeout(fallback);
      observer.disconnect();
      resolve();
    }
    const observer = new PerformanceObserver(entries => {
      if (entries.getEntriesByName("first-contentful-paint").length > 0) finish();
    });
    // Paint reporting can be throttled when a browser window loses visibility.
    const fallback = setTimeout(finish, 1000);
    observer.observe({ type: "paint", buffered: true });
  });
}

// Publicado en /colonia: las rutas se comparan sin ese prefijo (BASE_URL es "/" en local).
const path = location.pathname.replace(import.meta.env.BASE_URL, "/").replace(/\/$/, "");
let menu;
if (path === "/menu") {
  performance.mark("menu-load-start");
  let storage: Storage | undefined;
  try { storage = localStorage; } catch { /* Storage may be unavailable. */ }
  const settings = storage ? loadSettings(storage) : { ...DEFAULT_SETTINGS };
  const requestedLanguage = new URLSearchParams(location.search).get("language");
  if (requestedLanguage === "en" || requestedLanguage === "es") settings.language = requestedLanguage;
  document.documentElement.classList.toggle("ui-big-text", settings.bigText);
  document.documentElement.lang = settings.language;
  const facts = settings.language === "es" ? MARS_FACTS_ES : MARS_FACTS;
  const fact = facts[Math.floor(Math.random() * facts.length)];
  const loading = createLoading(fact, undefined, getUiStrings(settings.language)).root;
  document.body.append(loading);
  menu = { loading, settings, storage };
  performance.mark("menu-loader-mounted");
  await waitForLoaderPaint();
  performance.mark("menu-content-request");
}

const [, , game] = await Promise.all([
  import("./ui/index"),
  import("./style.css"),
  path === "" || path === "/play" ? import("./game/main") : null,
]);

if (game) {
  game.mountJuego();
} else if (path === "/ui") {
  const { mountUIShowcase } = await import("./ui/showcase");
  mountUIShowcase();
} else if (path === "/hud-preview") {
  const { mountHudPreview } = await import("./scenes/hud-preview");
  mountHudPreview();
} else if (menu) {
  const { mountMenuPreview } = await import("./scenes/menu-preview");
  await mountMenuPreview(menu);
} else if (path === "/room/canteen") {
  const { mountCanteenRoom } = await import("./scenes/canteen-room");
  mountCanteenRoom();
} else if (path === "/room/nw-05") {
  const { mountAirlockRoom } = await import("./scenes/nw05-room");
  mountAirlockRoom();
} else if (path === "/room/nw-01") {
  const { mountServerRoom } = await import("./scenes/nw01-room");
  mountServerRoom();
} else if (path === "/room/nw-02") {
  const { mountGreenhouseRoom } = await import("./scenes/nw02-room");
  mountGreenhouseRoom();
} else if (path === "/room/nw-13") {
  const { mountCommsRoom } = await import("./scenes/nw13-room");
  mountCommsRoom();
} else if (path === "/room/nw-14") {
  const { mountShelterRoom } = await import("./scenes/nw14-room");
  mountShelterRoom();
} else if (path === "/room/nw-15") {
  const { mountBridgeRoom } = await import("./scenes/nw15-room");
  mountBridgeRoom();
} else if (path === "/room/nw-16") {
  const { mountShipCommonRoom } = await import("./scenes/nw16-room");
  mountShipCommonRoom();
} else if (path === "/room/nw-17") {
  const { mountShipShelterRoom } = await import("./scenes/nw17-room");
  mountShipShelterRoom();
} else if (path === "/room/nw-12") {
  const { mountCommandRoom } = await import("./scenes/nw12-room");
  mountCommandRoom();
} else if (path === "/room/nw-09") {
  const { mountEnergyRoom } = await import("./scenes/nw09-room");
  mountEnergyRoom();
} else if (path === "/room/nw-08") {
  const { mountLifeSupportRoom } = await import("./scenes/nw08-room");
  mountLifeSupportRoom();
} else if (path === "/room/nw-03") {
  const { mountGarageRoom } = await import("./scenes/nw03-room");
  mountGarageRoom();
} else if (path === "/room/nw-04") {
  const { mountHangarRoom } = await import("./scenes/nw04-room");
  mountHangarRoom();
} else if (path === "/room/nw-06") {
  const { mountEvaRoom } = await import("./scenes/nw06-room");
  mountEvaRoom();
} else if (path === "/room/nw-07") {
  const { mountInfirmaryRoom } = await import("./scenes/nw07-room");
  mountInfirmaryRoom();
} else if (path === "/room/nw-10") {
  const { mountLabRoom } = await import("./scenes/nw10-room");
  mountLabRoom();
} else if (path === "/room/nw-18") {
  const { mountSatelliteBayRoom } = await import("./scenes/nw18-room");
  mountSatelliteBayRoom();
} else if (path === "/room/nw-19") {
  const { mountPolarStationRoom } = await import("./scenes/nw19-room");
  mountPolarStationRoom();
} else if (path === "/room/ap") {
  const { mountOwnRoom } = await import("./scenes/ap-room");
  mountOwnRoom();
} else if (path === "/exterior-pilot") {
  const { mountExteriorPilot } = await import("./scenes/exterior-pilot");
  await mountExteriorPilot();
} else if (path === "/colony") {
  const [{ loadColonyChapter }, { mountExteriorPilot }] = await Promise.all([
    import("./scenes/colony-chapters"),
    import("./scenes/exterior-pilot"),
  ]);
  await mountExteriorPilot(await loadColonyChapter(new URLSearchParams(location.search)));
} else if (path === "/base-district") {
  const { mountBaseDistrict } = await import("./scenes/base-district");
  await mountBaseDistrict();
} else if (path === "/energy-field") {
  const { mountEnergyField } = await import("./scenes/energy-field");
  await mountEnergyField();
} else if (path === "/shelter-bunker") {
  const { mountShelterBunker } = await import("./scenes/shelter-bunker");
  await mountShelterBunker();
} else if (path === "/comms-array") {
  const { mountCommsArray } = await import("./scenes/comms-array");
  await mountCommsArray();
} else if (path === "/polar-outpost") {
  const { mountPolarOutpost } = await import("./scenes/polar-outpost");
  await mountPolarOutpost();
} else if (path === "/vehicles") {
  const { mountVehiclesReview } = await import("./scenes/vehicles-review");
  await mountVehiclesReview();
} else if (path === "/landmarks") {
  const { mountLandmarksReview } = await import("./scenes/landmarks-review");
  await mountLandmarksReview();
} else if (path === "/space") {
  const { mountSpace } = await import("./scenes/space");
  mountSpace();
} else if (path === "/diagnostics/k1") {
  const { mountK1Review } = await import("./scenes/k1-review");
  mountK1Review();
} else if (path === "/diagnostics/palette") {
  const { mountPaletteProbe } = await import("./scenes/palette-probe");
  mountPaletteProbe();
} else if (path === "/crew") {
  const { mountCrewReview } = await import("./scenes/crew-review");
  await mountCrewReview();
} else if (path === "/environment") {
  const { mountEnvironmentReview } = await import("./environment/review");
  await mountEnvironmentReview();
} else if (path === "/ao") {
  const { mountAOReview } = await import("./scenes/ao-review");
  mountAOReview();
} else if (path === "/materials") {
  const { mountMaterialsReview } = await import("./materials/review");
  mountMaterialsReview();
} else {
  const { mountFoundation } = await import("./core/foundation");
  mountFoundation(path === "/catalog");
}
