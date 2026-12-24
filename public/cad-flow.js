import * as T from './vendor/three.module.js';
import {box,chamferBox,createRobot,pallet,fastener} from './cad-components.js';
import {ramp,rod,V} from './cad-cart.js';

const period=7, batch=4*period, exit=batch+49.5;
export const total=exit+batch+2.5;
const configs={
  press:{pitch:.34,y:1.005,base:2.4,pallet:1.86,offset:.082},
  dose:{pitch:.62,y:.976,base:3.46,pallet:2.70,offset:.018}
};
const mix=(a,b,t)=>a.clone().lerp(b,t);
const palletTop=.184;
function slot(c,side,i){
  return V(side*(c.pallet+(i%2?.27:-.27)),palletTop,1.56+(i<2?-.21:.21));
}
function move(c,side,i,t){
  const supply=side<0;
  const nest=V(side*4*c.pitch,c.y,0),bay=slot(c,side,i);
  const a=supply?bay:nest,b=supply?nest:bay;
  const park=V(side*(c.base-.95),1.42,.84);
  const high=v=>V(v.x,1.32,v.z);
  // A fixed handoff point per side. The carrier only indexes after release and lift.
  const path=[
    [0,park],[.85,high(a)],[1.95,a],[2.25,a],[3.3,high(a)],
    [4.5,high(b)],[5.55,b],[5.85,b],[6.48,high(b)],[7,park]
  ];
  let tcp=park;
  for(let j=1;j<path.length;j++){
    if(t>path[j][0])continue;
    const [start,u]=path[j-1],[end,v]=path[j];
    tcp=mix(u,v,ramp(t,start,end));break;
  }
  return {tcp,grip:ramp(t,1.95,2.25)-ramp(t,5.55,5.85),
    part:t<2.25?a:t>5.55?b:tcp};
}

export function flowAt(id,t){
  const c=configs[id],core=T.MathUtils.clamp(t-batch,0,49.5);
  const side=t<batch?-1:t>=exit?1:0;
  const local=side<0?t:side>0?t-exit:0;
  const i=Math.min(3,Math.floor(local/period)),u=local-period*i;
  const motion=move(c,side||1,i,u);
  const travel=side===-1?i-3+(i<3?ramp(u,6.42,7):0):
    side===1?i+(i<3?ramp(u,6.42,7):0):0;
  const parts=Array.from({length:4},(_,j)=>{
    if(!side)return null;
    if(j===i&&u>=2.25&&u<=5.55)return motion.part;
    if(side<0&&(j>i||j===i&&u<2.25))return slot(c,-1,j);
    if(side>0&&(j<i||j===i&&u>5.55))return slot(c,1,j);
    return null;
  });
  return {core,side,i,u,travel:travel*c.pitch,parts,motion,complete:t>=exit+batch};
}

function station(parent,m,c,side,id){
  const dose=id==='dose',x=side*c.base;
  const base=V(x,.59,.84);
  const robot=createRobot(m,{reach:.91,gripWidth:dose?.19:.156,toolOffset:.31,gripTravel:.026});
  robot.group.position.copy(base);parent.add(robot.group);
  robot.group.name=side<0?'Belader':'Entlader';
  chamferBox(parent,m.dark,x,.022,.84,.46,.044,dose?.46:.28,.012);
  chamferBox(parent,m.navy,x,.30,.84,.312,.516,dose?.312:.235,.014);
  chamferBox(parent,m.steel,x,.574,.84,.391,.032,.391,.007);
  for(const dx of [-.205,.205])for(const dz of [-.108,.108])fastener(parent,m,x+dx,.047,.84+dz,.014);
  const deck=pallet(m);deck.position.set(side*c.pallet,0,1.56);parent.add(deck);
  chamferBox(deck,m.navy,0,.167,0,1.17,.034,.96,.006);
  for(let i=0;i<4;i++){
    const p=slot(c,side,i).sub(deck.position);
    for(const z of [-1,1])box(deck,m.plastic,p.x,.193,p.z+z*(dose?.165:.112),dose?.32:.22,.018,.018);
  }
  // Flat lids use four cups inside the sealing groove. The press grabs the cylindrical wall.
  if(dose){
    for(const child of robot.tool.children)if(child.userData.side)child.visible=false;
    for(const dx of [-.077,.077])for(const dz of [-.044,.044]){
      rod(robot.tool,m.steel,V(dx,.012,dz),V(dx,.047,dz),.009);
      rod(robot.tool,m.rubber,V(dx,.002,dz),V(dx,.014,dz),.021);
      rod(robot.tool,m.crate,V(dx,0,dz),V(dx,.004,dz),.026);
    }
  }
  return f=>{
    const active=f.side===side;
    const {tcp,grip}=active?f.motion:move(c,side,0,0);
    robot.setTarget(tcp.x-base.x,tcp.y+c.offset-base.y,tcp.z-base.z,grip);
    robot.group.userData.clamped=robot.clamped;
    return robot;
  };
}

export function withHandling(m,id,cell){
  const c=configs[id],dose=id==='dose';
  const group=new T.Group();cell.group.add(group);
  const arms=[-1,1].map(side=>station(group,m,c,side,id));
  const overview={camera:[1.1,5.8,dose?10.9:8.6],target:[0,.95,.55]};
  const blend=(a,b,k)=>Object.fromEntries(['camera','target'].map(key=>[key,mix(V(...a[key]),V(...b[key]),k).toArray()]));
  return {group:cell.group,update(state){
    const run=state.mode==='operation',delivery=!run&&state.stage===6&&state.stageProgress>=.72;
    group.visible=run||delivery;
    const t=run?state.time:0;
    const f=flowAt(id,t);
    const view=cell.update(run?{...state,time:f.core}:state);
    if(!group.visible)return view;
    arms.forEach(arm=>arm(f));
    cell.transfer(f);
    if(delivery)return {...view,...overview,caption:'Träger in Startposition · Rohteile auf der linken Palette'};
    if(f.side===0){
      const k=ramp(f.core,0,1.5)*(1-ramp(f.core,47.5,49.5));
      return {...view,...(state.selectedPart?{}:blend(overview,view,k)),phase:view.phase+1,complete:false};
    }
    const incoming=f.side<0;
    const target=[f.side*(c.pallet-.12),.84,.93];
    const close={target,camera:[target[0]+f.side*.61,3.54,4.86]};
    const zoom=incoming?ramp(t,0,2)*(1-ramp(t,25,28)):ramp(t,exit,exit+2);
    const label=incoming?'Von der Rohteilpalette auf den Träger':'Vom Träger auf die Fertigteilpalette';
    return {...(state.selectedPart?view:blend(overview,close,zoom)),phase:incoming?0:8,complete:f.complete,
      caption:f.complete?'Fertigteilpalette vollständig · 4 / 4':label+' · '+(f.i+1)+' / 4'};
  }};
}
export function lineInfo(source,id){
  const name=id==='dose'?'Deckel':'Gehäuse';
  const stages=source.stages.map(stage=>[...stage]);
  stages[6]=['Zelle beim Kunden einrichten',
    'Wir stellen die Anlage auf und richten die Roboter an den Übergabepunkten aus. Lichtvorhänge überwachen die Palettenzugänge. Vor dem Anlauf prüfen wir die Referenzpositionen.',
    'Links stehen vier '+name+' bereit. Die rechte Palette ist leer.','DEPLOYMENT'];
  if(id==='dose')stages[1]=['Welchen Weg nimmt der Deckel?',
    'Der erste Roboter legt den Deckel auf den Träger. Im Portal folgt die Düse der Nut bis zum Ausgangspunkt. Der zweite Roboter legt den Deckel waagerecht ab.',
    'Die roten Pfeile markieren den Materialfluss. Türkis zeigt die Dichtungsbahn.','KONZEPT'];
  return {...source,stages,duration:total,cycle:[
    ['Beladen','Der erste Roboter legt vier '+name+' von der linken Palette einzeln auf die leeren Werkstückträger.',0],
    ...source.cycle.map(([a,b,t])=>[a,b,t+batch]),
    ['Entladen','Der zweite Roboter nimmt die fertigen Teile einzeln ab und legt sie auf der rechten Palette ab.',exit]
  ],done:['Charge vollständig','Alle vier '+name+' liegen auf der Fertigteilpalette. Die Träger sind leer und beide Roboter in Parkposition.']};
}
