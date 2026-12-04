/** NW15 cockpit instruments. The art is original Canvas 2D; it renders into the station's existing atlas. */
export const bridgeScreenTypes = ["nw15-route", "nw15-vitals", "nw15-radio", "nw15-alert"] as const;
export type BridgeScreenType = typeof bridgeScreenTypes[number];
export type BridgeScreenState = {
  language?: "es" | "en";
  vitals?: { energia: number; aire: number; escudo: number };
  showValues?: boolean;
  alert?: boolean;
};

const copy = {
  es: {
    route: "Rumbo a Marte", transit: "NAVE DE TRÁNSITO", earth: "Tierra", mars: "Marte",
    systems: "Estado de la nave", energy: "Energía", air: "Aire", shield: "Escudo",
    radio: "Radio", relay: "Nave a Tierra", channel: "CANAL DE MISIÓN",
    alert: "Avisos", ready: "En vigilancia", active: "Tormenta solar",
    check: "Mira tu objetivo", low: "Bajo", medium: "Medio", high: "Alto",
  },
  en: {
    route: "Journey to Mars", transit: "TRANSIT SHIP", earth: "Earth", mars: "Mars",
    systems: "Ship systems", energy: "Power", air: "Air", shield: "Shield",
    radio: "Radio", relay: "Ship to Earth", channel: "MISSION CHANNEL",
    alert: "Alerts", ready: "Monitoring", active: "Solar storm",
    check: "Check your goal", low: "Low", medium: "Mid", high: "High",
  },
} as const;

const dark = "#0C263A";
const ink = "#0B354E";
const blue = "#205C7C";
const ice = "#EBFCFF";
const aqua = "#80E4F4";
const pale = "#BADCE6";
const amber = "#FFD397";
const gold = "#B86320";

export function bridgeLevel(n: number | undefined) {
  if (n === undefined || !Number.isFinite(n)) return undefined;
  return Math.round(Math.max(0, Math.min(100, n)));
}

function rect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
function line(c: CanvasRenderingContext2D, points: [number, number][], color: string, width: number) {
  c.beginPath(); c.moveTo(...points[0]); points.slice(1).forEach(p => c.lineTo(...p));
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
}
function label(c: CanvasRenderingContext2D, value: string, x: number, y: number, size: number, color = ice, weight = 700, max?: number) {
  c.fillStyle = color;
  c.font = `${weight} ${size}px system-ui, Arial, sans-serif`;
  if (max === undefined) c.fillText(value, x, y);
  else c.fillText(value, x, y, max);
}
function planet(c: CanvasRenderingContext2D, x: number, y: number, r: number, base: string, lands: string, shade: string) {
  circle(c, x, y, r + 4, base === aqua ? "#346F89" : "#775B59");
  c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
  circle(c, x, y, r, base);
  c.fillStyle = lands;
  c.beginPath();
  c.moveTo(x-r,y-r*.64); c.bezierCurveTo(x-r*.15,y-r*.78,x+r*.4,y-r*.68,x+r*.1,y-r*.38);
  c.bezierCurveTo(x-r*.6,y-r*.25,x+r*.25,y-r*.02,x-r*.02,y+r*.23);
  c.bezierCurveTo(x-r*.24,y+r*.5,x-r*.59,y+r*.24,x-r,y+r*.34); c.fill();
  c.beginPath();
  c.moveTo(x+r,y-r*.4); c.bezierCurveTo(x+r*.41,y-r*.19,x+r*.12,y+r*.23,x+r*.49,y+r*.27);
  c.bezierCurveTo(x+r*.86,y+r*.36,x+r*.32,y+r*.65,x+r*.42,y+r); c.lineTo(x+r,y+r); c.closePath(); c.fill();
  const gradient = c.createLinearGradient(x-r,y-r,x+r,y+r);
  gradient.addColorStop(0,"#FFFFFF44"); gradient.addColorStop(.55,"#FFFFFF00"); gradient.addColorStop(1,shade);
  c.fillStyle = gradient;
  c.fillRect(x-r,y-r,2*r,2*r);
  c.restore();
}
function icon(c: CanvasRenderingContext2D, name: "energy" | "air" | "shield", x: number, y: number) {
  c.save(); c.translate(x,y);
  if (name === "energy") {
    c.beginPath(); c.moveTo(0,-13); c.lineTo(-9,2); c.lineTo(-1,2); c.lineTo(-3,12);
    c.lineTo(9,-4); c.lineTo(1,-4); c.closePath(); c.fillStyle = ink; c.fill();
  } else if (name === "air") {
    line(c,[[-13,-5],[4,-5],[8,-8],[6,-12]],ink,3);
    line(c,[[-14,1],[11,1],[14,-2]],ink,3);
    line(c,[[-9,7],[3,7],[7,10],[5,13]],ink,3);
  } else {
    line(c,[[0,-11],[10,-7],[9,4],[5,9],[0,12],[-5,9],[-9,4],[-10,-7],[0,-11]],ink,3);
    line(c,[[-4,0],[-1,3],[5,-4]],ink,3);
  }
  c.restore();
}

export function drawBridgeScreen(c: CanvasRenderingContext2D, type: BridgeScreenType, state: BridgeScreenState = {}) {
  const l = copy[state.language ?? "en"];
  const onAlert = type === "nw15-alert" && state.alert === true;
  const gradient = c.createLinearGradient(0,0,320,192);
  gradient.addColorStop(0,"#1C526B"); gradient.addColorStop(1,dark);
  c.fillStyle = gradient; c.fillRect(0,0,320,192);
  rect(c,8,8,304,176,15,onAlert ? "#5B382D" : "#14394E");
  rect(c,8,8,304,32,12,onAlert ? amber : aqua);
  const title = type === "nw15-route" ? l.route : type === "nw15-vitals" ? l.systems : type === "nw15-radio" ? l.radio : l.alert;
  label(c,title,20,31,22,ink,800,234);
  rect(c,264,15,38,18,8,"#17475E");
  label(c,"NW15",270,28,10,ice,800);

  if (type === "nw15-route") {
    // Journey diagram, not a live orbital measurement.
    c.save(); c.setLineDash([5,7]); c.beginPath(); c.moveTo(65,113);
    c.bezierCurveTo(125,48,194,46,245,95); c.strokeStyle=aqua; c.lineWidth=3; c.stroke(); c.restore();
    planet(c,65,115,23,aqua,"#2C91AD","#075A7EAA");
    planet(c,245,105,34,"#FFBD9B","#D16C52","#AA4A3BAA");
    c.save(); c.translate(159,70); c.rotate(.12); c.fillStyle=ice;
    c.beginPath(); c.moveTo(13,0); c.lineTo(-9,-7); c.lineTo(-5,0); c.lineTo(-9,7); c.closePath(); c.fill(); c.restore();
    label(c,l.earth,40,152,15,ice,750,52); label(c,l.mars,220,153,17,ice,800,58);
    label(c,l.transit,19,174,10,pale,700);
  } else if (type === "nw15-vitals") {
    const cards = [["energy",l.energy,state.vitals?.energia],["air",l.air,state.vitals?.aire],["shield",l.shield,state.vitals?.escudo]] as const;
    for (let i=0;i<cards.length;i++) {
      const [key, name, raw] = cards[i];
      const x=15+i*100, value=bridgeLevel(raw);
      rect(c,x,49,90,122,12,ice);
      circle(c,x+45,78,19,"#BCEEF6"); icon(c,key,x+45,78);
      c.textAlign = "center";
      label(c,name,x+45,113,15,ink,800,78);
      let status = value === undefined ? "—" : state.showValues ? `${value}%` : value <= 25 ? l.low : value < 75 ? l.medium : l.high;
      if (state.language === "es" && key === "energy" && value !== undefined && !state.showValues) {
        status = value <= 25 ? "Baja" : value < 75 ? "Media" : "Alta";
      }
      label(c,status,x+45,140,20,value !== undefined && value <= 25 ? gold : ink,800,75);
      c.textAlign="start";
      for(let k=0;k<5;k++) rect(c,x+10+k*14,150,12,6,3,value !== undefined && k < Math.round(value/20) ? (value<=25 ? gold : "#147B99"):"#BDD7E3");
    }
  } else if (type === "nw15-radio") {
    rect(c,18,49,284,116,14,ice);
    circle(c,80,107,40,"#C8F0F6"); circle(c,80,110,5,blue);
    for (const r of [15,25,33]) {
      c.beginPath(); c.arc(80,110,r,Math.PI*1.22,Math.PI*1.78);
      c.strokeStyle=blue;c.lineWidth=3;c.lineCap="round";c.stroke();
    }
    line(c,[[69,128],[80,110],[91,128],[69,128]],blue,3);
    label(c,l.relay,137,104,24,ink,800,150);
    label(c,l.channel,138,125,11,blue,750,151);
  } else {
    const bg=onAlert ? "#FFF3D7" : ice;
    rect(c,18,49,284,116,14,bg);
    circle(c,80,107,40,onAlert ? "#FFE0A7" : "#C8F0F6");
    if (onAlert) {
      line(c,[[80,84],[102,126],[58,126],[80,84]],gold,4); line(c,[[80,100],[80,111]],gold,4);
      circle(c,80,119,2,gold);
    } else {
      line(c,[[54,108],[66,108],[73,96],[80,116],[89,103],[98,108],[106,108]],blue,3);
    }
    label(c,onAlert ? l.active : l.ready,133,102,24,onAlert ? "#70371B" : ink,800,158);
    label(c,l.check,133,127,14,blue,650,158);
  }
}
