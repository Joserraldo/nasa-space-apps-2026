import { MeshStandardMaterial, type Texture } from "three";
import { finalizeTexture, makeCanvas } from "./texture-surfaces";

export function buildAirlockDoorStencil(tracked: Texture[]) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#e6eaee";
  ctx.fillRect(0, 0, 512, 512);
  return new MeshStandardMaterial({
    map: finalizeTexture(c, true, 1, 1, tracked),
    roughness: 0.38,
    metalness: 0.06,
    envMapIntensity: 0.72,
  });
}


export function buildPmadBreakerFace(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(1024, 680);
  ctx.fillStyle = "#1b222c";
  ctx.fillRect(0, 0, 1024, 680);

  ctx.strokeStyle = "#485566";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 996, 652);

  ctx.fillStyle = "#252f3d";
  ctx.fillRect(24, 24, 976, 62);
  ctx.fillStyle = "#eef4fa";
  ctx.font = "800 24px monospace";
  ctx.fillText("PMAD POWER DISTRIBUTION", 42, 62);
  ctx.fillStyle = "#8ec8e8";
  ctx.font = "700 18px monospace";
  ctx.textAlign = "right";
  ctx.fillText("BUS 120 VDC   DECK 01", 982, 62);
  ctx.textAlign = "left";

  const drawGroup = (gx: number, title: string, accent: string, rows: string[][]) => {
    ctx.strokeStyle = "#445264";
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, 106, 468, 370);
    ctx.fillStyle = accent;
    ctx.fillRect(gx, 106, 468, 34);
    ctx.fillStyle = "#0e141c";
    ctx.font = "800 18px monospace";
    ctx.fillText(title, gx + 14, 129);

    rows.forEach((cols, r) => {
      const ry = 178 + r * 92;
      cols.forEach((label, ci) => {
        const cx = gx + 58 + ci * 116;
        ctx.strokeStyle = "#7a8da2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, ry, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#10161e";
        ctx.beginPath();
        ctx.arc(cx, ry, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#d4e0ec";
        ctx.font = "700 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, cx, ry + 38);
        ctx.fillStyle = "#8698ac";
        ctx.font = "600 11px monospace";
        ctx.fillText(r === 0 ? "15A" : "10A", cx, ry + 53);
      });
    });
    ctx.textAlign = "left";
  };

  drawGroup(28, "MAIN BUS A   PRIMARY", "#74c2e8", [
    ["GNC A", "IMU 1", "NAV", "DISP L"],
    ["ECLSS", "O2 VLV", "CDRA", "WPA"],
    ["HERA", "RAD", "LIGHT", "LOCK"],
  ]);

  drawGroup(528, "MAIN BUS B   BACKUP", "#d8ab54", [
    ["GNC B", "IMU 2", "RCS", "DISP R"],
    ["THERM", "PUMP A", "PUMP B", "FAN"],
    ["DSN RF", "KA TX", "S BAND", "AUX"],
  ]);

  ctx.fillStyle = "#222b38";
  ctx.fillRect(28, 496, 968, 152);
  ctx.strokeStyle = "#445264";
  ctx.strokeRect(28, 496, 968, 152);

  ctx.fillStyle = "#d4a238";
  ctx.fillRect(660, 504, 326, 26);
  ctx.fillStyle = "#141a22";
  ctx.font = "800 15px monospace";
  ctx.textAlign = "center";
  ctx.fillText("GUARDED BUS ISOLATION", 823, 522);

  const labels = ["BUS A TIE", "BUS B TIE", "BAT CHG", "ECLSS AUTO", "EMERG SHED", "ABORT PWR"];
  labels.forEach((lb, i) => {
    const lx = 104 + i * 162;
    ctx.fillStyle = i >= 4 ? "#f0ca78" : "#d0dce8";
    ctx.font = "700 14px monospace";
    ctx.fillText(lb, lx, 626);
  });
  ctx.textAlign = "left";

  return new MeshStandardMaterial({
    map: finalizeTexture(c, true, 1, 1, tracked),
    roughness: 0.44,
    metalness: 0.20,
    envMapIntensity: 0.56,
  });
}


export function buildAirlockHeaderSign(tracked: Texture[]): MeshStandardMaterial {
  const [c, ctx] = makeCanvas(512, 112);
  ctx.fillStyle = "#1a222d";
  ctx.fillRect(0, 0, 512, 112);
  ctx.strokeStyle = "#52657a";
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 500, 100);

  ctx.fillStyle = "#58d4ff";
  ctx.fillRect(18, 22, 8, 68);

  ctx.fillStyle = "#f2f7fc";
  ctx.font = "800 28px monospace";
  ctx.fillText("AFT TRANSFER AIRLOCK", 42, 56);
  ctx.fillStyle = "#94b4cc";
  ctx.font = "700 16px monospace";
  ctx.fillText("DECK 01   SEALED 101.3 kPa", 42, 84);

  return new MeshStandardMaterial({
    map: finalizeTexture(c, true, 1, 1, tracked),
    roughness: 0.42,
    metalness: 0.16,
    envMapIntensity: 0.50,
  });
}
