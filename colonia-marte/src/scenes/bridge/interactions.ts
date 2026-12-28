import { Group, PointLight, Vector3, type PerspectiveCamera } from "three";
import { createHandheldPropsLibrary } from "./handheld-props";
import { ensureStyles } from "./interaction-styles";
import type { DsnStationMode, EclssMode, MolaLayerMode } from "./live-screens";

export interface BridgeInteractiveActions {
  triggerAirlock: () => void;
  cycleMola: () => MolaLayerMode;
  cycleEclss: () => EclssMode;
  triggerDsnPing: (station?: DsnStationMode) => void;
  setStormAlert: (active: boolean) => void;
}

export interface BridgeSceneContext {
  sceneId: string;
  stormActive: boolean;
  advanceScene: () => void;
}

export interface BridgeInteractionController {
  update: (dt?: number) => void;
  setActive: (active: boolean) => void;
  dispose: () => void;
}

type StationId = "clipboard" | "dosimeter" | "dsnRadio" | "airlockWheel";
type HandheldPropId = "clipboard" | "dosimeter" | "dsnRadio";

interface StationSpec {
  id: StationId;
  position: Vector3;
  maxDist: number;
  prompt: string;
  actionLabel?: string;
  directOnly?: boolean;
}

const STATIONS: StationSpec[] = [
  {
    id: "clipboard",
    position: new Vector3(0.75, 0.92, 5.28),
    maxDist: 2.75,
    prompt: "Tomar bitácora de Misión 1",
    actionLabel: "Voltear hoja",
  },
  {
    id: "dosimeter",
    position: new Vector3(0.58, 1.05, 6.82),
    maxDist: 2.85,
    prompt: "Inspeccionar dosímetro solar",
    actionLabel: "Cambiar modo soporte vital",
  },
  {
    id: "dsnRadio",
    position: new Vector3(11.62, 1.18, 2.83),
    maxDist: 2.95,
    prompt: "Abrir radio NASA DSN",
    actionLabel: "Cambiar antena 70 m",
  },
  {
    id: "airlockWheel",
    position: new Vector3(5.00, 1.18, 7.62),
    maxDist: 2.85,
    prompt: "Probar seguro de esclusa",
    directOnly: true,
  },
];

/** Determine which 3D station owns the current Chapter 1 scene in `nw-15`, if any. */
function missionStationForScene(sceneId?: string): StationId | null {
  if (sceneId === "c1-rumbo" || sceneId === "c1-telemetria" || sceneId === "c1-espera") return "dsnRadio";
  if (sceneId === "c1-aviso") return "dosimeter";
  return null;
}

/**
 * Night Lab-style tactile 3D station & handheld prop controller wired directly to Chapter 1 gameplay!
 * - Zero ornamental/out-of-era filler props (no Mars rock tubes or Jezero rover maps before landing)
 * - Active C1 stations (`dsnRadio` for `c1-rumbo`/`c1-telemetria`, `dosimeter` for `c1-aviso`) directly
 *   trigger José's real scene dialogues and mission progression!
 */
export function attachBridgeInteractions(
  actions: BridgeInteractiveActions,
  camera: PerspectiveCamera,
  canvas: HTMLCanvasElement,
  layer: HTMLElement,
  hostGroup: Group,
  isMainPromptActive: () => boolean,
  context?: BridgeSceneContext,
): BridgeInteractionController {
  ensureStyles();

  const propsLib = createHandheldPropsLibrary(context);
  const heldRig = new Group();
  heldRig.name = "bridge_nightlab_held_rig";
  heldRig.visible = false;

  const heldPivot = new Group();
  heldRig.add(heldPivot);

  const heldLight = new PointLight("#fffaf0", 0.22, 1.8, 2);
  heldLight.position.set(0.18, 0.24, 0.44);
  heldRig.add(heldLight);
  hostGroup.add(heldRig);

  const missionStationId = missionStationForScene(context?.sceneId);
  const stormMode = Boolean(context?.stormActive || context?.sceneId === "c1-aviso");

  let active = true;
  let activeCandidate: StationSpec | null = null;
  let heldProp: StationSpec | null = null;
  let targetRotX = 0;
  let targetRotY = 0;
  let curRotX = 0;
  let curRotY = 0;
  let liftProgress = 0;
  let flipBack = false;
  let dishState: DsnStationMode = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  // Floating [E] prompt
  const promptBtn = document.createElement("button");
  promptBtn.type = "button";
  promptBtn.className = "nl-prompt";
  promptBtn.dataset.bridgePrompt = "true";
  const keyEl = document.createElement("span");
  keyEl.className = "nl-key";
  keyEl.textContent = "E";
  const labelEl = document.createElement("span");
  promptBtn.append(keyEl, labelEl);

  // Subtle mission waypoint beacon when active C1 station is across the bridge
  const beaconEl = document.createElement("div");
  beaconEl.className = stormMode ? "nl-beacon nl-beacon--storm" : "nl-beacon";
  beaconEl.innerHTML = `<span class="nl-beacon__dot"></span><span class="nl-beacon__text"></span>`;
  const beaconTextEl = beaconEl.querySelector(".nl-beacon__text")!;

  // Discreet directional hint when active C1 station is behind camera
  const dirHintEl = document.createElement("div");
  dirHintEl.className = "nl-hint-dir";

  // Minimal handheld bottom bar
  const bar = document.createElement("div");
  bar.className = "nl-bar";
  bar.dataset.bridgeHeldBar = "true";
  const hintEl = document.createElement("span");
  hintEl.className = "nl-bar__hint";
  hintEl.textContent = "Arrastra para girar el objeto";
  const missionBtn = document.createElement("button");
  missionBtn.type = "button";
  missionBtn.className = "nl-bar__btn nl-bar__btn--primary";
  const actionBtn = document.createElement("button");
  actionBtn.type = "button";
  actionBtn.className = "nl-bar__btn";
  const dropBtn = document.createElement("button");
  dropBtn.type = "button";
  dropBtn.className = "nl-bar__btn";
  dropBtn.innerHTML = `<span class="nl-key">E</span> Soltar`;
  bar.append(hintEl, missionBtn, actionBtn, dropBtn);

  const missionPromptText = (id: StationId): string => {
    if (id === "dsnRadio") {
      if (context?.sceneId === "c1-rumbo") return "Responder a Control Tierra";
      if (context?.sceneId === "c1-telemetria") return "Transmitir telemetría a Tierra";
      if (context?.sceneId === "c1-espera") return "Revisar enlace de señal";
    }
    if (id === "dosimeter" && context?.sceneId === "c1-aviso") {
      return "Leer alerta solar (Vera)";
    }
    return STATIONS.find(s => s.id === id)!.prompt;
  };

  const missionActionText = (id: StationId): string | null => {
    if (!context || id !== missionStationId) return null;
    if (id === "dsnRadio") {
      if (context.sceneId === "c1-rumbo") return "Responder a Control";
      if (context.sceneId === "c1-telemetria") return "Enviar datos a Tierra";
      if (context.sceneId === "c1-espera") return "Confirmar espera de señal";
    }
    if (id === "dosimeter" && context.sceneId === "c1-aviso") {
      return "Reportar tormenta a Vera";
    }
    return null;
  };

  const dropObject = () => {
    heldProp = null;
    dragging = false;
    heldRig.visible = false;
    heldPivot.clear();
    bar.style.display = "none";
    canvas.focus({ preventScroll: true });
  };

  const triggerMissionAdvance = () => {
    if (!heldProp || !context || heldProp.id !== missionStationId) return;
    if (heldProp.id === "dsnRadio") actions.triggerDsnPing(dishState);
    dropObject();
    context.advanceScene();
  };

  const interactWithStation = (spec: StationSpec) => {
    if (spec.directOnly) {
      if (spec.id === "airlockWheel") actions.triggerAirlock();
      return;
    }

    heldProp = spec;
    flipBack = false;
    targetRotX = 0.04;
    targetRotY = 0;
    curRotX = targetRotX;
    curRotY = targetRotY;
    liftProgress = 0;

    heldPivot.clear();
    heldPivot.add(propsLib.models[spec.id as HandheldPropId]);
    heldRig.visible = true;
    promptBtn.style.display = "none";
    beaconEl.style.display = "none";
    dirHintEl.style.display = "none";

    const mLabel = missionActionText(spec.id);
    if (mLabel) {
      missionBtn.textContent = mLabel;
      missionBtn.className = stormMode
        ? "nl-bar__btn nl-bar__btn--storm"
        : "nl-bar__btn nl-bar__btn--primary";
      missionBtn.style.display = "inline-block";
    } else {
      missionBtn.style.display = "none";
    }

    if (spec.actionLabel) {
      actionBtn.textContent = spec.actionLabel;
      actionBtn.style.display = "inline-block";
    } else {
      actionBtn.style.display = "none";
    }
    bar.style.display = "flex";
  };

  const runHeldAction = () => {
    if (!heldProp) return;
    if (heldProp.id === "clipboard") {
      flipBack = !flipBack;
      targetRotY = flipBack ? Math.PI : 0;
    } else if (heldProp.id === "dosimeter") {
      actions.cycleEclss();
    } else if (heldProp.id === "dsnRadio") {
      dishState = ((dishState + 1) % 3) as DsnStationMode;
      actions.triggerDsnPing(dishState);
      propsLib.updateDsnDish(dishState);
    }
  };

  promptBtn.addEventListener("pointerdown", (ev) => {
    ev.stopPropagation();
  });
  promptBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (active && activeCandidate) interactWithStation(activeCandidate);
  });

  missionBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    triggerMissionAdvance();
  });

  actionBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    runHeldAction();
  });

  dropBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    dropObject();
  });

  const onPointerDown = (ev: PointerEvent) => {
    if (!active || !heldProp || ev.button !== 0) return;
    if ((ev.target as HTMLElement | null)?.closest(".nl-bar")) return;
    dragging = true;
    lastX = ev.clientX;
    lastY = ev.clientY;
    ev.stopImmediatePropagation();
  };
  const onPointerMove = (ev: PointerEvent) => {
    if (!dragging || !heldProp) return;
    targetRotY += (ev.clientX - lastX) * 0.012;
    targetRotX = Math.max(-1.05, Math.min(1.05, targetRotX + (ev.clientY - lastY) * 0.010));
    lastX = ev.clientX;
    lastY = ev.clientY;
    ev.stopImmediatePropagation();
  };
  const onPointerUp = () => {
    dragging = false;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!active || e.repeat) return;
    const k = e.key.toLowerCase();
    if (heldProp) {
      if (k === "escape" || k === "e") {
        e.preventDefault();
        dropObject();
        return;
      }
      if ((k === "enter" || k === " ") && heldProp.id === missionStationId && context) {
        e.preventDefault();
        triggerMissionAdvance();
        return;
      }
      return;
    }
    if (k === "e" && !isMainPromptActive() && activeCandidate) {
      e.preventDefault();
      interactWithStation(activeCandidate);
    }
  };

  window.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("pointerdown", onPointerDown, { capture: true });
  window.addEventListener("pointermove", onPointerMove, { capture: true });
  window.addEventListener("pointerup", onPointerUp, { capture: true });
  layer.append(promptBtn, beaconEl, dirHintEl, bar);

  const proj = new Vector3();
  const toTarget = new Vector3();
  const forward = new Vector3();
  const right = new Vector3();
  const localOffset = new Vector3();

  const hideOverlays = () => {
    promptBtn.style.display = "none";
    beaconEl.style.display = "none";
    dirHintEl.style.display = "none";
  };

  const setActive = (next: boolean) => {
    active = next;
    if (!next) {
      if (heldProp) dropObject();
      activeCandidate = null;
      hideOverlays();
    }
  };

  const update = (dt = 0.016) => {
    if (!active) return;
    const step = Math.min(dt, 0.05);

    if (heldProp) {
      liftProgress = Math.min(1, liftProgress + step * 6.5);
      const ease = 1 - Math.pow(1 - liftProgress, 3);
      curRotX += (targetRotX - curRotX) * Math.min(1, step * 12);
      curRotY += (targetRotY - curRotY) * Math.min(1, step * 12);

      localOffset.set(0, -0.02 - (1 - ease) * 0.16, -0.44).applyQuaternion(camera.quaternion);
      heldRig.position.copy(camera.position).add(localOffset);
      heldRig.quaternion.copy(camera.quaternion);
      heldPivot.rotation.set(curRotX, curRotY, 0);

      if (camera.position.distanceTo(heldProp.position) > heldProp.maxDist + 2.2) {
        dropObject();
      }
      return;
    }

    if (isMainPromptActive()) {
      activeCandidate = null;
      hideOverlays();
      return;
    }

    camera.getWorldDirection(forward);
    right.crossVectors(forward, camera.up).normalize();

    let best: StationSpec | null = null;
    let bestScore = Infinity;

    for (const s of STATIONS) {
      const dist = camera.position.distanceTo(s.position);
      if (dist > s.maxDist) continue;
      toTarget.subVectors(s.position, camera.position).normalize();
      const align = forward.dot(toTarget);
      if (align < 0.58) continue;
      proj.copy(s.position).project(camera);
      if (proj.z < -1 || proj.z >= 1 || Math.abs(proj.x) > 0.80 || Math.abs(proj.y) > 0.80) continue;
      const priorityBias = s.id === missionStationId ? 0.55 : 1.0;
      const score = dist * (1.4 - align) * priorityBias;
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }

    activeCandidate = best;

    // Show clean guidance for the active C1 mission station whenever player is not yet standing right at it
    const missionSpec = missionStationId ? STATIONS.find(s => s.id === missionStationId) ?? null : null;
    if (missionSpec && best?.id !== missionSpec.id) {
      toTarget.subVectors(missionSpec.position, camera.position).normalize();
      proj.copy(missionSpec.position).project(camera);
      const inFront = forward.dot(toTarget) > 0.15 && proj.z >= -1 && proj.z < 1 && Math.abs(proj.x) <= 0.90 && Math.abs(proj.y) <= 0.85;
      if (inFront) {
        const bx = Math.max(120, Math.min(layer.clientWidth - 120, ((proj.x + 1) * layer.clientWidth) / 2));
        const by = Math.max(96, Math.min(layer.clientHeight - 96, ((1 - proj.y) * layer.clientHeight) / 2));
        beaconEl.style.left = `${bx.toFixed(1)}px`;
        beaconEl.style.top = `${by.toFixed(1)}px`;
        beaconTextEl.textContent = missionPromptText(missionSpec.id);
        beaconEl.style.display = "inline-flex";
        dirHintEl.style.display = "none";
      } else {
        beaconEl.style.display = "none";
        const side = right.dot(toTarget) >= 0 ? "derecha" : "izquierda";
        const stationName = missionSpec.id === "dsnRadio" ? "Consola de radio DSN" : "Dosímetro solar";
        dirHintEl.textContent = `Objetivo: ${stationName} (gira a tu ${side})`;
        dirHintEl.style.display = "block";
      }
    } else {
      beaconEl.style.display = "none";
      dirHintEl.style.display = "none";
    }

    if (!best) {
      promptBtn.style.display = "none";
      return;
    }

    proj.copy(best.position).project(camera);
    const sx = Math.max(120, Math.min(layer.clientWidth - 120, ((proj.x + 1) * layer.clientWidth) / 2));
    const sy = Math.max(96, Math.min(layer.clientHeight - 96, ((1 - proj.y) * layer.clientHeight) / 2));
    promptBtn.style.left = `${sx.toFixed(1)}px`;
    promptBtn.style.top = `${sy.toFixed(1)}px`;
    labelEl.textContent = best.id === missionStationId ? missionPromptText(best.id) : best.prompt;
    promptBtn.className =
      best.id === missionStationId
        ? stormMode
          ? "nl-prompt nl-prompt--storm"
          : "nl-prompt nl-prompt--mission"
        : "nl-prompt";
    promptBtn.style.display = "inline-flex";
  };

  const dispose = () => {
    window.removeEventListener("keydown", onKeyDown);
    canvas.removeEventListener("pointerdown", onPointerDown, { capture: true });
    window.removeEventListener("pointermove", onPointerMove, { capture: true });
    window.removeEventListener("pointerup", onPointerUp, { capture: true });
    hostGroup.remove(heldRig);
    propsLib.dispose();
    promptBtn.remove();
    beaconEl.remove();
    dirHintEl.remove();
    bar.remove();
  };

  return { update, setActive, dispose };
}

