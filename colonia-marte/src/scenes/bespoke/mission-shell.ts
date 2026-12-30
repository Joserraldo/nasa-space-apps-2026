import {
  BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, SRGBColorSpace, type Material,
} from "three";
import type { CoreAerospaceMaterials } from "./materials";

type Hull = Pick<CoreAerospaceMaterials, "whiteShell" | "titaniumFrame" | "darkAnodized" |
  "coolStripEmissive" | "warmStripEmissive">;

// Width, length, headroom, deck finish, stripe finish and the actual equipment footprints (metres).
type Zone = [x: number, z: number, w: number, d: number];
type Plan = [w: number, d: number, h: number, floor: string, stripe: string, zones: Zone[]];
const plans = {
  ap: [8,8,3.04,"#ac8060","#ffe1ae",[[2.45,1.55,3.6,2.8],[6.9,4.9,1.8,3.2]]],
  nw01: [12,8,3.04,"#283845","#52d6d1",[[4.95,.91,7.2,1.72],[6,4.2,3.8,3.3]]],
  nw02: [12,8,3.04,"#42625c","#b1ee71",[[3.25,3.65,2.08,4.05],[5.55,3.65,2.08,4.05],[8.45,5.15,2.2,1.6]]],
  nw03: [14,12,3.04,"#404854","#f3ad42",[[3.9,5.6,4.4,9],[10.1,5.6,4.4,9]]],
  nw04: [16,16,5.6,"#67717e","#ffc44b",[[8,5.65,8.8,8.6],[12.75,8.85,2.6,2.9]]],
  nw05: [8,8,3.04,"#494e52","#ffab3f",[[2,1.8,2.7,3.4],[6.6,3.65,2.5,2.5]]],
  nw06: [8,10,3.04,"#394755","#ffb04e",[[.96,4.37,1.82,6.36],[4.05,5.3,1.55,5.6]]],
  nw07: [10,10,3.04,"#98b5b6","#176d72",[[2.85,3.75,2.42,4.8],[7.15,3.85,2.65,4.8]]],
  nw08: [12,8,3.04,"#34556a","#64e5fa",[[6,3.92,3.82,3.82],[4.75,.74,5.3,1.28]]],
  nw09: [12,8,3.04,"#37404b","#ffbc3f",[[5.65,3.75,3.75,3.75],[4.62,.74,5.15,1.3]]],
  nw10: [12,12,3.04,"#78888f","#8adbe9",[[4.55,4.55,2.45,2.6],[7.45,4.55,2.45,2.6],[6,7.1,3.65,1.8]]],
  nw12: [12,8,3.04,"#2e4357","#6dd6e5",[[8,4,3.28,3.28],[4.18,4.38,3.75,3.2]]],
  nw13: [12,8,3.04,"#28344d","#9db9ff",[[5.55,4.65,5,3.2]]],
  nw14: [8,6,3.04,"#484246","#fbbb50",[[1.5,.89,2.64,1.45],[.54,3.7,.98,3.25]]],
  nw15: [12,8,3.04,"#293747","#82cef1",[[5,2.54,4.82,4.2]]],
  nw16: [10,12,3.04,"#79695f","#ffc38a",[[4.85,5.25,4.4,4.4]]],
  nw17: [6,8,3.04,"#304155","#f0b872",[[.68,3.5,1.26,5.95],[5.32,3.5,1.26,5.95]]],
  nw18: [12,12,3.04,"#68727d","#fed07a",[[6.05,3.55,7.8,5.5]]],
  nw19: [10,10,3.04,"#445775","#83dbf7",[[3.05,4.45,2.65,3.4],[7.15,4.95,2.75,3.6]]],
} satisfies Record<string, Plan>;
export type MissionRoom = keyof typeof plans;

function deckTexture(plan: Plan, home: boolean, service: boolean) {
  const [w,d,,floor,stripe,zones] = plan;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.round(768*d/w);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(canvas.width/w,canvas.height/d);
  ctx.fillStyle = floor;
  ctx.fillRect(0,0,w,d);
  // Real-world metres keep seams, fasteners and drainage slots at a consistent scale.
  const pitch = home ? .38 : 1.5;
  for (let i=0;i<w;i+=pitch) {
    ctx.fillStyle="rgba(9,20,27,.34)";
    ctx.fillRect(i,0,.018,d);
    ctx.fillStyle="rgba(250,248,229,.15)";
    ctx.fillRect(i+.018,0,.018,d);
    for (let j=0;j<d;j+=home?3:1.5) {
      ctx.fillStyle="rgba(8,21,31,.26)";
      ctx.fillRect(i,j,pitch,.018);
      if (!home) ctx.fillRect(i+.067,j+.067,.038,.038);
    }
  }
  for (const [x,z,a,b] of zones) {
    ctx.save();
    ctx.translate(x,z);
    ctx.fillStyle="rgba(9,20,32,.44)";
    ctx.fillRect(-a/2,-b/2,a,b);
    ctx.strokeStyle=stripe;
    ctx.lineWidth=.038;
    ctx.strokeRect(-a/2,-b/2,a,b);
    if(service) {
      for (let t=-b/2+.15;t<b/2-.1;t+=.24) {
        ctx.fillStyle=stripe;
        ctx.fillRect(-a/2,t,.115,.098);
        ctx.fillRect(a/2-.115,t,.115,.098);
      }
    }
    ctx.restore();
  }
  for (const x of [.32,w-.52]) {
    ctx.fillStyle="rgba(13,23,32,.72)";
    ctx.fillRect(x,0,.20,d);
    ctx.fillStyle=stripe;
    for(let z=.16;z<d;z+=1.45) ctx.fillRect(x+.07,z,.055,.48);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace=SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function missionShell(id: MissionRoom, mats: Hull) {
  const plan:Plan = plans[id];
  const [w,d,h,,stripe] = plan;
  const home = id==="ap" || id==="nw16";
  const vault = id==="nw14" || id==="nw17";
  const service = ["nw03","nw04","nw05","nw06","nw18"].includes(id);
  const dark = ["nw01","nw12","nw13","nw15"].includes(id);
  const group = new Group();
  const map = deckTexture(plan,home,service);
  const deck = new MeshStandardMaterial({map,roughness:home ? .72:.82,metalness:.08});
  const rail = new MeshStandardMaterial({color:stripe, roughness:.62,metalness:.16});
  const metal=mats.titaniumFrame, shell=mats.whiteShell, frame=mats.darkAnodized;
  const liner=new MeshStandardMaterial({color:home?"#d5b89c":vault?"#c9c2ac":dark?"#263749":"#536474", roughness:.96,metalness:.02});
  frame.roughness=.76;
  shell.roughness=.74;
  const light=home || vault ? mats.warmStripEmissive : mats.coolStripEmissive;
  shell.color.set(home ? "#eee0c9" : dark ? "#adbecb" : vault ? "#ddd1b7" : "#e1e8eb");
  frame.color.set(dark ? "#101e29" : home ? "#4a3931" : "#233441");
  const floor = new Mesh(new PlaneGeometry(w,d).rotateX(-Math.PI/2),deck);
  floor.position.set(w/2,0,d/2);
  floor.receiveShadow=true;
  group.add(floor);
  function box(x:number,y:number,z:number,a:number,b:number,c:number,material:Material) {
    const mesh=new Mesh(new BoxGeometry(a,b,c),material);
    mesh.position.set(x,y,z);
    mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  // The ceiling sits above the original pressure shell and does not change clearances.
  box(w/2,h+.07,d/2,w,.14,d,liner);
  // Overhead trunk and discontinuous retaining bands. No hanging cables in a passage.
  const feed = id==="nw02" || id==="nw08" || id==="nw09" || id==="nw01";
  if (feed) {
    box(w/2,h-.095,1.55,w-.7,.19,.42,frame);
    for(const dz of [-.105,.105]) box(w/2,h-.202,1.55+dz,w-.7,.043,.058,rail);
    for(let x=.85;x<w-.5;x+=1.52) box(x,h-.21,1.55,.094,.065,.45,metal);
  }
  if (dark || service) {
    for (let x=.65; x<w-.3; x+=1.48) box(x,h-.026,d/2,.052,.052,d,metal);
  }
  if (id==="nw04") {
    // High-bay crane run over the lander.
    for (const x of [4.3,11.7]) box(x,h-.21,d/2,.19,.35,d,rail);
    box(8,h-.43,4.35,7.72,.20,.42,frame);
    box(8,h-.43,4.58,7.65,.10,.05,rail);
  }
  if (id==="nw17" || id==="nw14") {
    for(const x of [1.12,w-1.12]) {
      box(x,h-.2,d/2,.18,.16,d,metal);
      box(x,h-.29,d/2,.05,.022,d-.25,rail);
    }
  }
  if(service) {
    // Transverse lift rails, task strips and a recessed service aisle.
    for(const x of [w*.24,w*.76]) {
      box(x,h-.065,d/2,.25,.13,d,metal);
      box(x,h-.14,d/2,.1,.03,d,rail);
    }
    for(let z=1;z<d;z+=id==="nw04"?3.5:2.5) {
      box(w/2,h-.045,z,w-.6,.09,.23,metal);
      box(w/2,h-.102,z,w*.45,.024,.135,light);
    }
  } else if(home || vault) {
    // Sleeping alcoves use warm continuous reading light. Shelters use broad ribbed panels.
    const bays=vault?6:4;
    for(let j=0;j<bays;j++){
      box(w/2,h-.044,(j+.5)*d/bays,w-.65,.088,d/bays-.08,shell);
    }
    for(const x of [w*.24,w*.76]) {
      box(x,h-.121,d/2,.23,.07,d-.75,frame);
      box(x,h-.164,d/2,.105,.02,d-.84,light);
    }
  } else {
    // Longitudinal equipment runs above the work stations, with service gaps.
    const runs=id==="nw02"?[3.25,5.55,9.1]:dark?[w*.22,w*.78]:[w*.22,w*.5,w*.78];
    for(const x of runs){
      const width=dark ? .67:1.14;
      box(x,h-.05,d/2,width,.10,d-.7,dark?metal:shell);
      for(const side of [-1,1]) box(x+side*(width/2-.08),h-.12,d/2,.072,.04,d-.9,light);
      box(x,h-.11,d/2,.18,.02,d-.7,frame);
    }
  }
  return {group, dispose() {map.dispose(); deck.dispose(); rail.dispose(); liner.dispose();}};
}

// A photo belongs to its room. Preserve the existing panel if the local file cannot be decoded.
export function missionPhoto(material: MeshStandardMaterial, id: "pia24802" | "pia10953" | "pia24683" | "pia24921") {
  if (typeof Image === "undefined") return;
  const image = new Image();
  let disposed = false;
  let texture: CanvasTexture | undefined;
  material.addEventListener("dispose", () => {
    disposed = true;
    image.onload = null;
    texture?.dispose();
  });
  image.onload = () => {
    if (disposed) return;
    const canvas = document.createElement("canvas");
    const windowView = id === "pia24921";
    canvas.width = windowView ? 1024 : 640;
    canvas.height = windowView ? 155 : 360;
    const ctx=canvas.getContext("2d")!;
    const w=image.naturalWidth, h=image.naturalHeight;
    ctx.fillStyle="#091b27";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if (windowView) {
      // Mastcam-Z mosaic: exclude missing pixels along the rover's lower edge.
      ctx.drawImage(image,w*.18,0,w*.64,h*.338,0,0,1024,155);
    } else {
      if (id==="pia10953") ctx.drawImage(image,164,0,312,305);
      else if (id==="pia24802") ctx.drawImage(image,0,h*.42,w,h*.39,0,0,640,306);
      else ctx.drawImage(image,w*.09,h*.16,w*.82,h*.60,0,0,640,306);
      ctx.fillStyle="#f2f8fe";
      ctx.font="bold 22px system-ui";
      ctx.fillText(id==="pia10953" ? "GOLDSTONE   /   70 m" : "JEZERO   /   PERSEVERANCE",14,340);
      ctx.font="16px system-ui";
      ctx.textAlign="right";
      ctx.fillText(id.toUpperCase()+"   NASA/JPL",625,339);
    }
    texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    material.map = material.emissiveMap = texture;
    material.emissive.set("#ffffff");
    material.emissiveIntensity = windowView ? .84 : .73;
    material.metalness = 0;
    material.roughness = .95;
    material.needsUpdate = true;
  };
  image.src = "/nasa/"+id+".jpg";
}
