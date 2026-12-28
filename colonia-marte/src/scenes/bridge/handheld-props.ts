import {
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
} from "three";
import type { BridgeSceneContext } from "./interactions";
import type { DsnStationMode } from "./live-screens";

export type HandheldPropId = "clipboard" | "dosimeter" | "dsnRadio";

const FONT_UI = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

function makeTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  tracked: Texture[],
): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  tracked.push(t);
  return t;
}

export /** Build the 3 Chapter-1-authentic physical 3D handheld props (all tied directly to real C1 gameplay!). */
function createHandheldPropsLibrary(context?: BridgeSceneContext) {
  const trackedTex: Texture[] = [];
  const trackedMats: MeshStandardMaterial[] = [];
  const regMat = (m: MeshStandardMaterial) => {
    trackedMats.push(m);
    return m;
  };

  const alumMat = regMat(new MeshStandardMaterial({ color: "#9da5ae", roughness: 0.36, metalness: 0.65 }));
  const darkMat = regMat(new MeshStandardMaterial({ color: "#1f242c", roughness: 0.48, metalness: 0.32 }));
  const yellowMat = regMat(new MeshStandardMaterial({ color: "#d6a032", roughness: 0.42, metalness: 0.16 }));
  const accentMat = regMat(new MeshStandardMaterial({ color: "#344456", roughness: 0.44, metalness: 0.42 }));

  const sceneId = context?.sceneId ?? "c1-despertar";
  const stormActive = Boolean(context?.stormActive || sceneId === "c1-aviso");
  const stepOrder = ["c1-despertar", "c1-rumbo", "c1-aviso", "c1-telemetria", "c1-espera"];
  const curIdx = Math.max(0, stepOrder.indexOf(sceneId));

  // --- 1. PHYSICAL NASA CLIPBOARD + LIVE C1 MISSION CHECKLIST & VERA'S STRATEGY NOTE ---
  const clipFrontTex = makeTex(640, 820, (ctx, W, H) => {
    ctx.fillStyle = "#d8d4c8";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#162638";
    ctx.fillRect(0, 0, W, 94);
    ctx.fillStyle = "#f2f6fa";
    ctx.font = `700 26px ${FONT_UI}`;
    ctx.fillText("BITÁCORA DE VUELO ARES-IV", 34, 48);
    ctx.fillStyle = "#98c4e8";
    ctx.font = `600 15px ${FONT_UI}`;
    ctx.fillText("MISIÓN 1: VIAJE A MARTE", 34, 74);
    ctx.textAlign = "right";
    ctx.fillText("CUBIERTA 01", W - 34, 74);
    ctx.textAlign = "left";

    ctx.fillStyle = "#121a24";
    ctx.font = `800 21px ${FONT_UI}`;
    ctx.fillText("OBJETIVOS DEL PUENTE", 34, 148);

    const steps: [string, boolean][] = [
      ["1. Despertar los mandos con Iris", curIdx >= 1],
      ["2. Confirmar rumbo por radio DSN", curIdx >= 2],
      ["3. Preparar plan y módulos en Sala Común", curIdx >= 2],
      ["4. Leer alerta solar real (NASA DONKI)", curIdx >= 3],
      ["5. Enviar telemetría a la Tierra", curIdx >= 4],
    ];
    ctx.font = `600 20px ${FONT_UI}`;
    steps.forEach(([line, done], i) => {
      const y = 204 + i * 54;
      ctx.fillStyle = done ? "#135234" : "#141d28";
      ctx.fillText(`${done ? "☑" : "☐"}  ${line}`, 34, y);
      ctx.strokeStyle = "rgba(18,28,40,0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(34, y + 18);
      ctx.lineTo(W - 34, y + 18);
      ctx.stroke();
    });

    // Taped yellow sticky note from Vera directly helping the player's real C1 choices!
    ctx.save();
    ctx.translate(340, 620);
    ctx.rotate(-0.04);
    ctx.fillStyle = "#e0c256";
    ctx.shadowColor = "rgba(0,0,0,0.22)";
    ctx.shadowBlur = 12;
    ctx.fillRect(-250, -98, 500, 196);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(120, 96, 24, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-250, -98, 500, 196);
    ctx.fillStyle = "rgba(235,232,216,0.72)";
    ctx.fillRect(-48, -112, 96, 26);
    ctx.fillStyle = "#181304";
    ctx.font = `800 21px ${FONT_UI}`;
    ctx.fillText("NOTA DE VERA (Experta del Sol):", -224, -54);
    ctx.font = `600 19px ${FONT_UI}`;
    ctx.fillText("Si llega una tormenta solar real, el agua H₂O", -224, -14);
    ctx.fillText("del refugio frena la radiación mucho mejor", -224, 18);
    ctx.fillText("que las paredes comunes. Cuida la energía.", -224, 50);
    ctx.restore();
  }, trackedTex);

  const clipBackTex = makeTex(640, 820, (ctx, W, H) => {
    ctx.fillStyle = "#d8d4c8";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1a2f44";
    ctx.fillRect(0, 0, W, 86);
    ctx.fillStyle = "#f2f6fa";
    ctx.font = `700 24px ${FONT_UI}`;
    ctx.fillText("HOJA 2: ¿POR QUÉ TARDA LA RADIO?", 34, 52);

    ctx.fillStyle = "#121a24";
    ctx.font = `800 44px ${FONT_UI}`;
    ctx.fillText("4 a 20 minutos", 34, 178);
    ctx.fillStyle = "#1e2a36";
    ctx.font = `600 21px ${FONT_UI}`;
    const lines = [
      "Las ondas de radio viajan a la velocidad de la",
      "luz (300,000 km/s), pero Marte está tan lejos",
      "que hablar en vivo con la Tierra es imposible.",
      "",
      "Distancia mínima: ~55 millones de km (3 min)",
      "Distancia promedio hoy: 225 millones de km",
      "Antenas NASA DSN de 70 metros:",
      "Madrid, Goldstone y Canberra.",
    ];
    lines.forEach((l, i) => ctx.fillText(l, 34, 240 + i * 42));

    ctx.fillStyle = "#12426b";
    ctx.font = `700 16px ${FONT_UI}`;
    ctx.fillText("Fuente verificada: NASA JPL Deep Space Network & NSSDC", 34, H - 46);
  }, trackedTex);

  const clipboardGroup = new Group();
  clipboardGroup.add(new Mesh(new BoxGeometry(0.24, 0.31, 0.008), alumMat));
  const clipClamp = new Mesh(new BoxGeometry(0.09, 0.024, 0.018), darkMat);
  clipClamp.position.set(0, 0.145, 0.006);
  clipboardGroup.add(clipClamp);
  const frontSheet = new Mesh(
    new PlaneGeometry(0.215, 0.275),
    regMat(new MeshStandardMaterial({ map: clipFrontTex, roughness: 0.90, metalness: 0.0, envMapIntensity: 0.22 })),
  );
  frontSheet.position.set(0, -0.008, 0.0052);
  clipboardGroup.add(frontSheet);
  const backSheet = new Mesh(
    new PlaneGeometry(0.215, 0.275),
    regMat(new MeshStandardMaterial({ map: clipBackTex, roughness: 0.90, metalness: 0.0, envMapIntensity: 0.22 })),
  );
  backSheet.position.set(0, -0.008, -0.0052);
  backSheet.rotation.y = Math.PI;
  clipboardGroup.add(backSheet);

  // --- 2. PHYSICAL HANDHELD NASA HERA SOLAR DOSIMETER (REACTS LIVE TO C1-AVISO STORM!) ---
  const dosiScreenTex = makeTex(512, 384, (ctx, W, H) => {
    ctx.fillStyle = stormActive ? "#1c0a0a" : "#08101a";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = stormActive ? "#e6442a" : "#e8a23a";
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = stormActive ? "#ffffff" : "#10161e";
    ctx.font = `800 21px ${FONT_UI}`;
    ctx.fillText(stormActive ? "ALERTA SOLAR G5   NASA DONKI" : "DOSÍMETRO SOLAR NASA HERA", 20, 36);

    ctx.fillStyle = stormActive ? "#ff7654" : "#f0b248";
    ctx.font = `800 56px ${FONT_UI}`;
    ctx.fillText(stormActive ? "TORMENTA G5" : "1.84 mSv/d", 24, 144);

    ctx.fillStyle = "#eef6ff";
    ctx.font = `600 19px ${FONT_UI}`;
    ctx.fillText(
      stormActive ? "Evento real: 10 de mayo de 2024" : "Radiación real en tránsito a Marte",
      24,
      186,
    );

    ctx.fillStyle = "#a2d0f4";
    ctx.font = `500 18px ${FONT_UI}`;
    if (stormActive) {
      ctx.fillText("Flujo extremo de partículas solares detectado.", 24, 240);
      ctx.fillText("Debes aplicar tu plan de protección ya.", 24, 272);
    } else {
      ctx.fillText("Casi 3x mayor que en la superficie (0.64).", 24, 240);
      ctx.fillText("Tormenta real registrada: 10 mayo 2024.", 24, 272);
    }
    ctx.fillStyle = "#76e0c2";
    ctx.font = `700 18px ${FONT_UI}`;
    ctx.fillText("Escudo real: pared de agua H₂O en refugio", 24, 336);
  }, trackedTex);

  const dosimeterGroup = new Group();
  dosimeterGroup.add(new Mesh(new BoxGeometry(0.21, 0.155, 0.044), yellowMat));
  const dosiBezel = new Mesh(new BoxGeometry(0.184, 0.13, 0.008), darkMat);
  dosiBezel.position.set(0, 0, 0.022);
  dosimeterGroup.add(dosiBezel);
  const dosiFace = new Mesh(
    new PlaneGeometry(0.17, 0.118),
    regMat(new MeshStandardMaterial({ map: dosiScreenTex, emissiveMap: dosiScreenTex, emissive: new Color("#ffffff"), emissiveIntensity: 0.68, roughness: 0.55 })),
  );
  dosiFace.position.set(0, 0, 0.027);
  dosimeterGroup.add(dosiFace);
  const antenna = new Mesh(new CylinderGeometry(0.005, 0.007, 0.065, 10), darkMat);
  antenna.position.set(0.075, 0.105, 0);
  dosimeterGroup.add(antenna);

  // --- 3. PHYSICAL HANDHELD NASA DSN RADIO TRANSCEIVER (C1-RUMBO & C1-TELEMETRIA MISSION STATION!) ---
  const dsnC = document.createElement("canvas");
  dsnC.width = 512;
  dsnC.height = 384;
  const dsnCtx = dsnC.getContext("2d")!;
  const dsnTex = new CanvasTexture(dsnC);
  dsnTex.colorSpace = SRGBColorSpace;
  dsnTex.minFilter = LinearMipmapLinearFilter;
  dsnTex.magFilter = LinearFilter;
  trackedTex.push(dsnTex);
  let activeDish: DsnStationMode = 0;

  const drawDsnRadio = () => {
    const names = ["MADRID, España (70 m)", "GOLDSTONE, EE.UU. (70 m)", "CANBERRA, Australia (70 m)"];
    const isRumbo = sceneId === "c1-rumbo";
    const isTele = sceneId === "c1-telemetria" || sceneId === "c1-espera";

    dsnCtx.fillStyle = "#0a1522";
    dsnCtx.fillRect(0, 0, 512, 384);
    dsnCtx.fillStyle = isTele ? "#1d5a48" : "#183654";
    dsnCtx.fillRect(0, 0, 512, 62);
    dsnCtx.fillStyle = "#f2f6fa";
    dsnCtx.font = `700 21px ${FONT_UI}`;
    dsnCtx.fillText(
      isTele ? "TRANSMISOR DE TELEMETRÍA DSN" : isRumbo ? "MENSAJE DE CONTROL TIERRA" : "RADIO ESPACIO PROFUNDO DSN",
      22,
      40,
    );

    dsnCtx.fillStyle = "#76ccff";
    dsnCtx.font = `800 50px ${FONT_UI}`;
    dsnCtx.fillText("12 min 31 s", 24, 140);

    dsnCtx.fillStyle = "#b8d6ee";
    dsnCtx.font = `600 17px ${FONT_UI}`;
    dsnCtx.fillText("Retraso real de luz (4 a 20 min según órbita)", 24, 174);

    dsnCtx.fillStyle = "#7c98b2";
    dsnCtx.font = `600 16px ${FONT_UI}`;
    dsnCtx.fillText("ANTENA RECEPTORA ACTIVA", 24, 224);

    dsnCtx.fillStyle = "#7ce0cc";
    dsnCtx.font = `700 22px ${FONT_UI}`;
    dsnCtx.fillText(names[activeDish]!, 24, 256);

    dsnCtx.fillStyle = "#dcebf8";
    dsnCtx.font = `500 17px ${FONT_UI}`;
    if (isRumbo) {
      dsnCtx.fillText("Control confirma rumbo a Marte (225 M km).", 24, 314);
      dsnCtx.fillText("Presiona Responder a Control para continuar.", 24, 344);
    } else if (isTele) {
      dsnCtx.fillText("Paquete de estado de la nave listo en Banda X.", 24, 314);
      dsnCtx.fillText("Presiona Enviar datos a Tierra para transmitir.", 24, 344);
    } else {
      dsnCtx.fillText("Distancia hoy: 225 millones de km (Banda X)", 24, 326);
    }
    dsnTex.needsUpdate = true;
  };
  drawDsnRadio();

  const dsnRadioGroup = new Group();
  dsnRadioGroup.add(new Mesh(new BoxGeometry(0.245, 0.185, 0.036), accentMat));
  const radioBezel = new Mesh(new BoxGeometry(0.222, 0.162, 0.008), darkMat);
  radioBezel.position.set(0, 0, 0.018);
  dsnRadioGroup.add(radioBezel);
  const radioFace = new Mesh(
    new PlaneGeometry(0.208, 0.148),
    regMat(new MeshStandardMaterial({ map: dsnTex, emissiveMap: dsnTex, emissive: new Color("#ffffff"), emissiveIntensity: 0.68, roughness: 0.52 })),
  );
  radioFace.position.set(0, 0, 0.023);
  dsnRadioGroup.add(radioFace);
  const radioAntenna = new Mesh(new CylinderGeometry(0.004, 0.006, 0.075, 10), alumMat);
  radioAntenna.position.set(-0.088, 0.125, 0);
  dsnRadioGroup.add(radioAntenna);

  const models: Record<HandheldPropId, Group> = {
    clipboard: clipboardGroup,
    dosimeter: dosimeterGroup,
    dsnRadio: dsnRadioGroup,
  };

  return {
    models,
    updateDsnDish: (s: DsnStationMode) => {
      activeDish = s;
      drawDsnRadio();
    },
    dispose: () => {
      for (const m of Object.values(models)) {
        m.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); });
      }
      trackedTex.forEach(t => t.dispose());
      trackedMats.forEach(m => m.dispose());
    },
  };
}
