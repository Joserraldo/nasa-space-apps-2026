import {captions,type Language} from "./lab";

type Ink=CanvasRenderingContext2D;
const navy="#132f44",cyan="#70dace",gold="#efb74e",paper="#faf1d9";

function line(c:Ink,color:string,w:number,...points:number[]){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.stroke();
}

function box(c:Ink,fill:string,x:number,y:number,w:number,h:number,r=6){
  c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}

function oval(c:Ink,fill:string,x:number,y:number,w:number,h=w){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
}

function text(c:Ink,s:string,x:number,y:number,size:number,color:string,width:number){
  c.font=`bold ${size}px "Segoe UI", sans-serif`;c.fillStyle=color;
  c.fillText(s,x,y,width);
}

function leaf(c:Ink,x:number,y:number,angle:number,height:number,color:string){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(height/150,height/150);
  c.fillStyle=color;c.beginPath();c.moveTo(0,0);
  c.bezierCurveTo(-44,-18,-68,-103,0,-150);
  c.bezierCurveTo(49,-123,71,-42,0,0);c.fill();
  line(c,"#d8edac",3,0,0,-5,-80,0,-138);
  for(let j=0;j<4;j++){
    const z=-24-j*22;
    line(c,"#d8edac",2,-30,z-27,-3,z,27,z-27);
  }
  c.restore();
}

function lettuce(c:Ink,x:number,y:number,size:number){
  for(let j=0;j<7;j++)leaf(c,x,y,((j%2)?-1:1)*(1.18-j*.18),size*(.81+.16*Math.sin(j*4)),
    ["#176651","#368f64","#4c9b58","#8fbc51","#9bc969","#76b341","#b2db68"][j]);
}

function drop(c:Ink,x:number,y:number,r:number){
  c.fillStyle="#359fbd";c.beginPath();c.moveTo(x,y-r*1.65);
  c.bezierCurveTo(x+r*2.4,y+r*1.6,x-r*2.4,y+r*1.6,x,y-r*1.65);c.fill();
  oval(c,"#bbebec",x-r*.27,y,r*.11,r*.22);
}

export function drawPoster(c:Ink,lang:Language,index:number){
  const l=captions[lang], isFood=index>1, ink=isFood?paper:navy;
  c.save();c.lineJoin="round";c.lineCap="round";
  box(c,isFood?navy:paper,0,0,1440,810,0);
  const accent=isFood?gold:"#08786e";
  const titles=[l.rootsTitle,l.waterTitle,l.gardenTitle,l.foodTitle];
  const subs=[l.rootsSub,l.waterSub,l.gardenSub,l.foodSub];
  text(c,`NASA   /   ${["XROOTS","ECLSS","VEGGIE","CHAPEA"][index]}`,65,68,30,accent,520);
  text(c,`0${index+1}  /  04`,1232,68,27,ink,146);
  text(c,titles[index],60,154,74,ink,1300);
  line(c,accent,4,65,190,1375,190);
  for(let i=0;i<48;i++)line(c,accent,2,65+27.8*i,190,65+27.8*i,i%4?196:207);
  if(index===0||index===2){
    const garden=index===2;
    if(garden){
      box(c,"#28526a",432,245,586,38);
      for(let i=0;i<13;i++){
        box(c,i%2?"#ef9ca1":"#a8dbf9",450+i*44,260,24,12);
        line(c,"#7baab5",2,462+i*44,297,439+i*48,350);
      }
      box(c,"#ba6742",492,532,456,107,29);
      box(c,"#d58c55",506,546,428,75,18);
      for(let j=0;j<24;j++)line(c,paper,3,523+j*17,601,531+j*17,601);
    } else {
      box(c,"#bbdfdf",431,484,578,174,30);
      box(c,"#5abdd1",447,521,546,123,20);
      for(let i=0;i<17;i++){
        const x=720+Math.sin(i*4)*151;
        line(c,paper,4,720,460,x*.45+396,509,x,554,x+Math.sin(i)*16,582+i*3);
        line(c,paper,2,x,554,x+32*Math.cos(i),574);
        oval(c,"#d4faf5",475+i*29,612+18*Math.cos(i*8),4);
      }
    }
    const y=garden?534:462;
    lettuce(c,720,y,garden?218:238);
    box(c,garden?paper:navy,619,y-7,202,29,12);
    const labels=garden?[l.gardenA,l.gardenB,l.gardenC]:[l.rootA,l.rootB,l.rootC];
    for(const [i,dx,dy,x,z] of [[0,1090,278,902,264],[1,80,403,578,garden?430:527],[2,1090,601,885,585]]){
      const elbow=dx>900?1040:380;
      line(c,accent,4,dx,dy+14,elbow,dy+14,x,z);
      oval(c,accent,x,z,9);oval(c,paper,x,z,4);
      text(c,labels[i],dx,dy,38,ink,285);
    }
  }else{
    const food=index===3;
    const labels=food?[l.foodA,l.foodB,l.foodC]:[l.waterA,l.waterB,l.waterC];
    for(let i=0;i<3;i++){
      const x=270+i*450;
      oval(c,food?"#24495b":"#d5e6de",x,397,155);
      if(i<2){
        line(c,accent,8,x+180,395,x+265,395);
        line(c,accent,8,x+241,371,x+265,395,x+241,419);
      }
      c.textAlign="center";text(c,labels[i],x,620,42,ink,395);c.textAlign="left";
    }
    if(food){
      for(let j=0;j<2;j++){
        const x=173+j*74,y=285+j*38;
        box(c,j?gold:paper,x,y,132,176,16);box(c,navy,x+8,y+17,116,5);
        box(c,navy,x+16,y+50,100,90);leaf(c,x+63,y+123,.2,70,"#74b754");
      }
      lettuce(c,720,482,214);
      oval(c,paper,1170,423,128,85);oval(c,"#e0aa63",1170,423,109,68);
      lettuce(c,1164,426,115);
      for(const [x,y] of [[1100,426],[1156,462],[1209,427]])oval(c,"#dd5033",x,y,26);
    }else{
      for(let i=0;i<4;i++)drop(c,193+i*52,389+42*Math.sin(i*5),29);
      box(c,navy,641,285,158,220,27);
      for(let i=0;i<4;i++)box(c,[gold,"#9fab94",cyan,"#549bb9"][i],660,308+i*47,120,33);
      oval(c,"#167964",794,473,48);line(c,paper,10,774,472,790,489,819,454);
      box(c,navy,1094,362,152,142,16);box(c,cyan,1107,388,126,103);
      drop(c,1170,320,26);
    }
  }
  box(c,accent,0,692,1440,118,0);
  text(c,subs[index],61,765,39,isFood?navy:paper,1310);
  c.restore();
}

export function drawMeter(c:Ink,lang:Language,selected:boolean,stored:boolean){
  const l=captions[lang];
  box(c,navy,0,0,1024,256,0);
  for(let i=0;i<3;i++){
    const x=172+340*i;
    if(i===0)drop(c,x,110,48);
    if(i===1){
      oval(c,gold,x,93,33);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6;
        line(c,gold,7,x+47*Math.cos(a),93+47*Math.sin(a),x+62*Math.cos(a),93+62*Math.sin(a));
      }
    }
    if(i===2)lettuce(c,x,148,112);
    c.textAlign="center";
    text(c,[l.moisture,l.light,stored?l.storedDesc:selected?l.ripeDesc:l.growth][i],x,212,44,paper,311);
    c.textAlign="left";
  }
}
