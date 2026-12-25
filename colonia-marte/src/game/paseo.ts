import { Box3, Ray, Vector3, type Object3D, type PerspectiveCamera } from "three";
import type { RoomLayout } from "../catalog/layout";
import { createJoystick } from "../navigation/joystick";
import { createNavigation } from "../navigation/mode-controller";
import {openSketchbook} from "../scenes/bespoke/canteen/crayons";
import {captions} from "../scenes/bespoke/canteen/lab";

type Punto = { x: number; y: number; label?: string } | null;
import type {buildBespokeCanteenRoom} from "../scenes/bespoke/canteen-hall";
type Canteen=ReturnType<typeof buildBespokeCanteenRoom>;

export function prepararPaseo(plano: RoomLayout, objetivo: RoomLayout["pieces"][number], objetos: Object3D[],
  preferida?: RoomLayout["views"][number]) {
  const centro = new Vector3(...objetivo.position);
  centro.y += 1.05;
  const { libre, obstaculos } = limitesDePaseo(plano, objetos);
  const rayo = new Ray(), impacto = new Vector3();
  const delante = obstaculos.filter(box => !box.containsPoint(centro));
  const visibleDesde = (origen: Vector3) => {
    rayo.origin.copy(origen);
    rayo.direction.subVectors(centro, origen).normalize();
    const alcance = origen.distanceToSquared(centro);
    return !delante.some(box => rayo.intersectBox(box, impacto) && origen.distanceToSquared(impacto) < alcance);
  };
  return buscarEntrada(plano, centro, libre, visibleDesde, preferida);
}

export function limitesDePaseo(plano: RoomLayout, objetos: Object3D[]) {
  const obstaculos = objetos.map(obj => new Box3().setFromObject(obj))
    .filter(box => box.max.y > 0.32 && box.min.y < 1.65)
    .map(box => box.expandByScalar(0.16));
  const libre = (x: number, z: number) => x >= .5 && z >= .5 &&
    x <= plano.size[0] * plano.module - .5 && z <= plano.size[1] * plano.module - .5 &&
    !obstaculos.some(box => x >= box.min.x && x <= box.max.x && z >= box.min.z && z <= box.max.z);
  return {libre, obstaculos};
}

type PasoLibre = (x:number,z:number) => boolean;
export function deslizar(pos:Vector3, previo:Vector3, libre:PasoLibre) {
  if (libre(pos.x,pos.z)) return;
  if (libre(pos.x,previo.z)) pos.z = previo.z;
  else if (libre(previo.x,pos.z)) pos.x = previo.x;
  else pos.copy(previo);
}

function buscarEntrada(plano:RoomLayout, centro:Vector3, libre:PasoLibre, visibleDesde:(origen:Vector3)=>boolean,
  preferida?: RoomLayout["views"][number]) {
  if (preferida) {
    const entrada = new Vector3(...preferida.position);
    const radio = Math.hypot(entrada.x - centro.x, entrada.z - centro.z);
    const dx = (entrada.x - centro.x) / radio;
    const dz = (entrada.z - centro.z) / radio;
    let r = radio;
    while (r >= 1.95 && libre(centro.x + r * dx, centro.z + r * dz)) r -= 0.08;
    const llegada = new Vector3(centro.x + 2 * dx, 1.5, centro.z + 2 * dz);
    if (radio > 2.15 && r < 1.95 && visibleDesde(llegada)) return { plano, centro, libre, visibleDesde, entrada };
  }
  // Buscar un pasillo despejado desde el que se pueda caminar hacia la estación.
  const referencia = plano.views[0]!.position;
  const angulo = Math.atan2(referencia[2] - centro.z, referencia[0] - centro.x);
  for (const distancia of [3.6, 3, 2.6]) {
    for (let i = 0; i < 32; i++) {
      const a = angulo + i * Math.PI / 16;
      const dx = Math.cos(a), dz = Math.sin(a);
      let r = distancia;
      while (r >= 1.95 && libre(centro.x + r * dx, centro.z + r * dz)) r -= .08;
      if (r < 1.95 && visibleDesde(new Vector3(centro.x + 2 * dx, 1.5, centro.z + 2 * dz))) return { plano, centro, libre, visibleDesde, entrada: new Vector3(centro.x + distancia * dx, 1.5, centro.z + distancia * dz) };
    }
  }
  throw new Error(`Sin acceso a la estación de ${plano.id}`);
}

export function caminar(datos: ReturnType<typeof prepararPaseo>, camara: PerspectiveCamera, canvas: HTMLCanvasElement,
  capa: HTMLElement, colocar: (punto: Punto) => void, usar: () => void, continuar: boolean,
  canteen?:Pick<Canteen,"focus"|"use"|"language"|"hang"|"delivery">,
  guia?:{empujar?:string;volver:string;avanzar:()=>void;llegar:()=>void;reducir:boolean}) {
  const pad = document.createElement("div");
  pad.className = "juego__joystick";
  const knob = document.createElement("span");
  knob.className = "joystick-knob";
  pad.append(knob);
  capa.append(pad);
  const joystick = createJoystick(pad);
  const orientacion = camara.quaternion.clone();
  const posicion = camara.position.clone();
  const nav = createNavigation(camara, canvas, joystick.state, datos.plano);
  if (continuar) { camara.position.copy(posicion); camara.quaternion.copy(orientacion); }
  else {
    camara.position.copy(datos.entrada);
    camara.lookAt(datos.centro);
    if (datos.plano.id === "canteen") camara.lookAt(datos.centro.x, 1.16, datos.centro.z);
  }
  nav.setMode("walk");
  canvas.tabIndex = 0;
  const foco = () => canvas.focus({ preventScroll: true });
  foco();
  const previo = new Vector3(), proyectado = new Vector3();
  let disponible = false;
  let activo = true;
  let viaje=!!(canteen && guia?.empujar),enMarcha=false,cuadro=-95;
  let perdido=0,ayuda=false;
  function orientar(){
    if(canteen)camara.position.set(8.65,1.5,3.9);
    else {
      const radio=Math.hypot(datos.entrada.x-datos.centro.x,datos.entrada.z-datos.centro.z);
      camara.position.lerpVectors(datos.centro,datos.entrada,2/radio);
      camara.position.y=1.5;
    }
    camara.lookAt(datos.centro.x,1.12,datos.centro.z);
    nav.setMode("walk");
    camara.updateMatrixWorld();
  }
  if(guia && !viaje && !continuar)orientar();
  if(viaje)canteen!.delivery(cuadro,camara);
  function pista(){
    ayuda=true;
    disponible=true;
    colocar({x:capa.clientWidth*.5,y:capa.clientHeight*.38,label:guia!.volver});
  }
  let station:ReturnType<Canteen["focus"]>=null;
  let notebook:HTMLDialogElement|undefined;
  const draw=document.createElement("button");
  draw.hidden=true;
  if(canteen){
    draw.className="crayon-open";
    draw.textContent=captions[canteen.language].draw;
    draw.onclick=()=>{
      const board=station?.id;
      if(!activo||!disponible||(board!=="cycle"&&board!=="food")||canteen.focus(camara)?.id!==board)return;
      draw.hidden=true;
      colocar(null);
      disponible=false;
      joystick.reset();
      notebook=openSketchbook(board,canteen.language,saved=>{
        notebook=undefined;
        if(saved)canteen.hang(board);
        if(activo)foco();
      });
    };
    capa.append(draw);
  }
  const tecla = (e: KeyboardEvent) => {
    if (activo && disponible && !e.repeat && e.key.toLowerCase() === "e") usar();
  };
  canvas.addEventListener("keydown", tecla);
  colocar(null);
  return {
    get disponible() { return activo && disponible; },
    usarObjeto(){
      if(activo && disponible && (viaje||ayuda)){
        disponible=false;
        colocar(null);
        if(viaje){enMarcha=true;guia!.avanzar();}
        else {ayuda=false;perdido=0;orientar();}
        foco();
        return true;
      }
      if(!activo || !disponible || !station || !canteen)return false;
      // Una pulsación atrasada no debe abrir otro objeto ni avanzar la misión.
      if(canteen.focus(camara)?.id!==station.id)return true;
      const used=canteen.use(station.id,true);
      if(used)foco();
      return used;
    },
    activar(valor: boolean) {
      activo = valor;
      if(!valor)draw.hidden=true;
      pad.hidden = !valor||viaje;
      joystick.reset();
      if (valor) foco();
      else { canvas.blur(); colocar(null); disponible = false; }
    },
    actualizar(dt: number) {
      if (!activo||notebook) return;
      if(viaje){
        pad.hidden=true;
        if(!enMarcha){
          canteen!.delivery(cuadro,camara);
          disponible=true;
          colocar({x:capa.clientWidth*.5,y:capa.clientHeight*.6,label:guia!.empujar});
          return;
        }
        cuadro=guia!.reducir?362:Math.min(362,cuadro+dt*55);
        canteen!.delivery(cuadro,camara);
        if(cuadro<362)return;
        viaje=false;
        pad.hidden=false;
        orientar();
        guia!.llegar();
      }
      ayuda=false;
      previo.copy(camara.position);
      nav.update(dt);
      deslizar(camara.position, previo, datos.libre);
      camara.updateMatrixWorld();
      if(canteen){
        station=canteen.focus(camara);
        disponible=station!==null && (station.id!=="store" || datos.visibleDesde(camara.position));
        const hide=station?.id!=="food"&&station?.id!=="cycle";
        if(draw.hidden!==hide)draw.hidden=hide;
        perdido=disponible?0:perdido+dt;
        if(guia && perdido>=6){pista();return;}
        colocar(disponible && station ? {x:station.x*capa.clientWidth,
          y:station.y*capa.clientHeight,
          label:station.id==="store"?undefined:station.label}:null);
        return;
      }
      proyectado.copy(datos.centro).project(camara);
      disponible = Math.hypot(camara.position.x - datos.centro.x, camara.position.z - datos.centro.z) <= 2.15 &&
        proyectado.z >= -1 && proyectado.z < 1 && Math.abs(proyectado.x) < .85 && Math.abs(proyectado.y) < .85 && datos.visibleDesde(camara.position);
      perdido=disponible?0:perdido+dt;
      if(guia && perdido>=6){pista();return;}
      colocar(disponible ? { x: (proyectado.x + 1) * capa.clientWidth / 2, y: (1 - proyectado.y) * capa.clientHeight / 2 } : null);
    },
    dispose() {
      notebook?.remove();
      draw.remove();
      canvas.removeEventListener("keydown", tecla); nav.dispose(); joystick.dispose(); pad.remove();
    },
  };
}
