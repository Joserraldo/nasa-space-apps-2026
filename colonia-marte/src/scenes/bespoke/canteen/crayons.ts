import {captions,type Language} from "./lab";
import "./crayons.css";

export type Board="food"|"cycle";
type Point=[number,number];
type Stroke={color:number;size:number;points:Point[]};
const colors=["#cb3934","#f07a22","#f2bd23","#449444","#009c99","#265db4","#8954b5","#30374a"];
const widths=[6,15,32];
const storageKey=(board:Board)=>`jezero.crayons.v1.${board}`;

export function readPage(board:Board):Stroke[]{
  try{
    const page=JSON.parse(localStorage.getItem(storageKey(board))??"[]");
    if(Array.isArray(page)&&page.every((s:Stroke)=>
      (s.color===-1||colors[s.color])&&widths[s.size]&&Array.isArray(s.points)&&
      s.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isInteger(v)&&Math.abs(v)<4096))))return page;
  }catch{/* El almacenamiento local puede estar bloqueado. */}
  return [];
}

// Puntas de cera con huecos fijos: al reabrir se conserva el mismo grano.
function tip(stroke:Stroke){
  const size=widths[stroke.size]!;
  const stamp=document.createElement("canvas");
  stamp.width=stamp.height=size;
  const ctx=stamp.getContext("2d")!;
  ctx.fillStyle=colors[stroke.color]??"#fff";
  let seed=17;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(Math.hypot(x+.5-size/2,y+.5-size/2)>size/2)continue;
    seed=seed*16807%2147483647;
    ctx.globalAlpha=stroke.color<0?1:(seed%100)/125;
    ctx.fillRect(x,y,1,1);
  }
  return stamp;
}

function trace(ctx:CanvasRenderingContext2D,stroke:Stroke){
  const stamp=tip(stroke),r=stamp.width/2;
  let last:Point|undefined;
  return (point:Point)=>{
    const [x,y]=last??point,dx=point[0]-x,dy=point[1]-y;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(stroke.color<0?r*.4:r*.7)));
    ctx.globalCompositeOperation=stroke.color<0?"destination-out":"source-over";
    for(let i=1;i<=steps;i++)ctx.drawImage(stamp,Math.round(x+dx*i/steps-r),Math.round(y+dy*i/steps-r));
    last=point;
  };
}

function paint(canvas:HTMLCanvasElement,page:Stroke[]){
  const ctx=canvas.getContext("2d")!;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(const stroke of page)stroke.points.forEach(trace(ctx,stroke));
}

export function sheet(page:Stroke[]){
  const canvas=document.createElement("canvas");
  canvas.width=960;
  canvas.height=540;
  paint(canvas,page);
  return canvas;
}

export function openSketchbook(board:Board,language:Language,onClose:(saved:boolean)=>void){
  const t=captions[language],dialog=document.createElement("dialog");
  dialog.className="crayon-book";
  const title=document.createElement("strong"),error=document.createElement("span");
  title.textContent=board==="food"?t.gardenPage:t.waterPage;
  dialog.setAttribute("aria-label",title.textContent);
  error.setAttribute("role","alert");
  const bar=document.createElement("header"),tools=document.createElement("footer");
  const page=readPage(board),canvas=sheet(page);
  canvas.setAttribute("aria-label",t.draw);
  dialog.append(bar,canvas,tools,error);
  let color=5,size=1,saved=false;
  const history:Stroke[][]=[];
  function button(parent:HTMLElement,label:string,action:()=>void){
    const b=document.createElement("button");
    b.type="button";
    b.textContent=label;
    b.onclick=action;
    parent.append(b);
    return b;
  }
  button(bar,t.back,()=>dialog.close());
  bar.append(title);
  button(bar,t.hang,()=>{
    try{
      if(page.length)localStorage.setItem(storageKey(board),JSON.stringify(page));
      else localStorage.removeItem(storageKey(board));
      saved=true;
      dialog.close();
    }catch{error.textContent=t.saveError;}
  });
  const palette=t.colors.map((label,i)=>{
    const b=button(tools,label,()=>{color=i;select();});
    b.className="wax";
    b.title=label;
    b.style.setProperty("--wax",colors[i]!);
    return b;
  });
  const sizes=t.sizes.map((label,i)=>{
    const b=button(tools,label,()=>{size=i;select();});
    b.className="width";
    b.title=label;
    b.style.setProperty("--dot",`${6+i*6}px`);
    return b;
  });
  const erase=button(tools,t.erase,()=>{color=-1;select();});
  function select(){
    palette.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===color)));
    sizes.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===size)));
    erase.setAttribute("aria-pressed",String(color===-1));
  }
  select();
  const undo=button(tools,t.undo,()=>{
    const previous=history.pop();
    if(previous)page.splice(0,page.length,...previous);
    paint(canvas,page);
    undo.disabled=!history.length;
  });
  undo.disabled=true;
  function remember(){
    if(history.length>=40)history.shift();
    history.push(page.slice());
    undo.disabled=false;
  }
  button(tools,t.clear,()=>{remember();page.length=0;paint(canvas,page);});
  let pointer:number|undefined,move:((e:PointerEvent)=>void)|undefined;
  canvas.onpointerdown=e=>{
    if(pointer!==undefined||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    remember();
    const stroke:Stroke={color,size,points:[]};
    page.push(stroke);
    const dab=trace(canvas.getContext("2d")!,stroke);
    move=event=>{
      const box=canvas.getBoundingClientRect();
      const point:Point=[Math.round((event.clientX-box.left)*960/box.width),Math.round((event.clientY-box.top)*540/box.height)];
      stroke.points.push(point);
      dab(point);
    };
    move(e);
  };
  canvas.onpointermove=e=>{if(e.pointerId===pointer)move?.(e);};
  canvas.onlostpointercapture=()=>{pointer=undefined;move=undefined;};
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.onclose=()=>{dialog.remove();onClose(saved);};
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
