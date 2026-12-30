import {Vector3,type PerspectiveCamera} from "three";
import en from "./i18n/en.json";
import es from "./i18n/es.json";

export const stations = {
  store:[9.48,1.12,2.12], ripe:[10.62,1,2.12],
  roots:[5.33,1.19,9.39], water:[2.04,1.22,9.39], pick:[10.64,1.17,9.39],
  cycle:[3.7,1.9,9.84], food:[12.3,1.9,9.84],
} as const;
export type Station=keyof typeof stations;
export type Language="en"|"es";
const points=(Object.keys(stations) as Station[]).map(id=>({id,point:new Vector3(...stations[id])}));
const fresh=()=>({stored:false,roots:false,ripe:false,water:false,pick:false,cycle:false,food:false});
export type LabState=ReturnType<typeof fresh>;
export const captions={en,es};

export function createLab(language:Language){
  const state=fresh();
  const projected=new Vector3();
  return {
    state,
    get language(){return language;},
    reset(lang:Language,resume=false){language=lang;if(!resume)Object.assign(state,fresh());},
    sync(stored:boolean){state.stored=stored;},
    use(id:Station,campaign:boolean){
      if(id==="store"){
        // Sólo el resultado de la historia puede consumir la caja de C3.
        if(campaign) return false;
        if(state.stored) Object.assign(state,fresh());
        else state.stored=true;
      } else {
        state[id]=!state[id];
        if(id==="water")state.cycle=state.water;
        if(id==="roots" && state.roots)state.cycle=false;
      }
      return true;
    },
    focus(camera:PerspectiveCamera){
      let best=Infinity;
      let focus:{id:Station;x:number;y:number;label:string}|null=null;
      for(const {id,point} of points){
        const {x,z}=camera.position;
        if(point.z<5 ? z<2.5 : z>9.1) continue;
        if((x-point.x)**2+(z-point.z)**2>2.15**2) continue;
        projected.copy(point).project(camera);
        if(projected.z< -1||projected.z>=1||Math.abs(projected.x)>.81||Math.abs(projected.y)>.85) continue;
        const score=projected.x**2+projected.y**2;
        if(score>=best) continue;
        best=score;
        const key=id==="store" ? (state.stored?"stored":"store") : state[id]?`${id}On` as const:id;
        const xScreen=(1+projected.x)/2;
        const yScreen=(1-projected.y)/2;
        // Situar el marcador en el marco, no sobre el dibujo que se lee.
        const illustration=id==="cycle"||id==="food";
        focus={id,x:illustration?Math.min(.87,xScreen+.32):xScreen,
          y:illustration?Math.max(.24,yScreen-.31):yScreen,label:captions[language][key]};
      }
      return focus;
    },
  };
}
