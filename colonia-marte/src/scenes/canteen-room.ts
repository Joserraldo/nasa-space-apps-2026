import canteenJson from "../../data/layouts/rooms/canteen.json";
import {createWorldBeacon} from "../ui/organisms/world-beacon";
import {getUiStrings} from "../ui/i18n";
import {loadStartupSettings} from "../ui/state/settings";
import "../ui/organisms/hud-round-one.css";
import { buildBespokeCanteenRoom } from "./bespoke/canteen-hall";
import { mountInteriorRoom } from "./room-viewer";

export function mountCanteenRoom(): void {
  let canteen: ReturnType<typeof buildBespokeCanteenRoom>;
  let place: (()=>void)|undefined;
  const {settings}=loadStartupSettings(localStorage,location.search,navigator.languages);
  // Las cámaras de inspección no forman parte del contrato de dos vistas de campaña.
  const views = [...canteenJson.views,
    {id:"jezero-left",label:"Jezero A",position:[4.12,1.56,3.31],target:[4.12,1.42,0],fov:34},
    {id:"jezero-right",label:"Jezero B",position:[6,1.56,3.31],target:[6,1.42,0],fov:34},
    {id:"garden",label:"Hydroponics",position:[9.1,1.5,3.61],target:[10.09,1.49,1.45],fov:48},
    {id:"dinner",label:"Table",position:[6.1,1.5,4.22],target:[6.33,.82,2.32],fov:44},
  ];
  mountInteriorRoom({...canteenJson,views}, "canteen-hall-pbr-v1", [8.24, 1.5, 5.85], {
    customScene: () => {
      canteen = buildBespokeCanteenRoom();
      canteen.reset(settings.language,settings.reducedMotion);
      return {
        group: canteen.group,
        colliders: canteen.colliders,
        dispose: canteen.dispose,
        calibrate: canteen.calibrate,
      };
    },
    onReady({camera,viewport,isWalking}){
      const canvas=viewport.querySelector("canvas")!;
      const use=()=>{
        if(!isWalking())return;
        const focus=canteen.focus(camera);
        if(focus)canteen.use(focus.id,false);
        canvas.focus({preventScroll:true});
        place?.();
      };
      const beacon=createWorldBeacon(use,getUiStrings(settings.language));
      beacon.button.style.zIndex="4";
      beacon.button.style.setProperty("--alert","#ffc85e");
      beacon.button.style.setProperty("--round-ring-size","28px");
      beacon.button.style.setProperty("--round-space-4","14px");
      beacon.button.style.setProperty("--round-space-2","8px");
      beacon.button.style.setProperty("--round-space-1","4px");
      viewport.append(beacon.button);
      place=()=>{
        const focus=isWalking()?canteen.focus(camera):null;
        beacon.button.style.display=focus?"grid":"none";
        if(focus)beacon.update({target:focus.label,action:"E",voiceLine:focus.label});
        beacon.place(focus?{x:focus.x*viewport.clientWidth,y:focus.y*viewport.clientHeight}:null);
      };
      const key=(e:KeyboardEvent)=>{
        if(!e.repeat && e.key.toLowerCase()==="e" && !e.ctrlKey && !e.metaKey && !e.altKey)use();
      };
      canvas.addEventListener("keydown",key);
      window.addEventListener("pagehide",()=>{
        canvas.removeEventListener("keydown",key);
        beacon.dispose();
        beacon.button.remove();
      },{once:true});
    },
    onFrame:dt=>{
      canteen.update(dt);
      place?.();
    },
  });
}
