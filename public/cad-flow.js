import * as T from './vendor/three.module.js';
import {chamferBox,createRobot,fastener} from './cad-components.js';
import {ramp,rod,track,V,mount} from './cad-cart.js';
import {createRack,rackSlot,rackX,dockZ,outsideZ} from './cad-rack.js';
import {pressInfo,pressState} from './cad-press.js';
import {doseInfo,doseState} from './cad-dose.js';

const period=9, load=6, process=load+4*period, unload=process+49.5;
const pickup=unload+4*period, finish=pickup+6;
export const total=finish+2.5;
const configs={
  press:{pitch:.34,y:1.005,base:2.4,offset:.082,info:pressInfo,state:pressState},
  dose:{pitch:.62,y:.976,base:3.46,offset:.018,info:doseInfo,state:doseState}
};
const park=(c,side)=>V(side*(c.base-.95),1.42,.84);
const high=v=>V(v.x,1.68,v.z);
function move(id,side,i,u){
  const c=configs[id],home=park(c,side);
  const nest=V(side*4*c.pitch,c.y,0),bay=rackSlot(id,side,i,dockZ,1);
  const [a,b]=side<0?[bay,nest]:[nest,bay];
  // The tool enters only the space above a fully extended tray.
  const tcp=track(u,[
    [0,home],[1.35,high(a)],[2.5,a],[2.8,a],[4.05,high(a)],
    [5.15,high(b)],[6.35,b],[6.65,b],[7.9,high(b)],[period,home]
  ]);
  return {tcp,grip:ramp(u,2.5,2.8)-ramp(u,6.35,6.65)};
}

const seconds=t=>Math.round(t*1e9)/1e9;
export function flowAt(id,time){
  const t=seconds(T.MathUtils.clamp(time,0,total));
  const core=seconds(T.MathUtils.clamp(t-process,0,49.5));
  const side=t<process?-1:t>=unload?1:0;
  const local=T.MathUtils.clamp(side<0?t-load:t-unload,0,4*period);
  const i=Math.min(3,Math.floor(local/period)),u=seconds(local-period*i);
  const motion=move(id,side||1,i,u);
  const lock=ramp(t,4.5,5.3)-ramp(t,pickup+.5,pickup+1.3);
  const access=t<5.5||t>=pickup&&t<finish;
  const z=T.MathUtils.lerp(outsideZ,dockZ,ramp(t,.5,4.5)-ramp(t,pickup+1.5,pickup+5.5));
  const draw=ramp(u,0,1.1)-ramp(u,7.9,period);
  const held=u>=2.8&&u<6.65;
  const deposited=i+Number(u>=6.65);
  const index=i<3?ramp(u,7.9,period):0;
  const travel=side?(i+(side<0?-3:0)+index)*configs[id].pitch:0;
  // Null leaves the workpiece attached to the indexed carrier. Each piece
  // has one owner even at a direct seek into a closing or returning drawer.
  const parts=Array.from({length:4},(_,j)=>{
    if(!side)return null;
    if(j===i&&held)return motion.tcp;
    const onRack=side<0?j>=deposited:j<deposited;
    return onRack?rackSlot(id,side,j,z,j===i?draw:0):null;
  });
  return {t,core,side,i,u,travel,parts,motion,held,z,draw,lock,access,deposited,complete:t>=finish};
}

function station(parent,m,id,side){
  const c=configs[id],dose=id==='dose',x=side*c.base;
  const module=mount(parent,new T.Group()),base=V(x,.59,.84);
  const robot=createRobot(m,{reach:.91,gripWidth:dose?.19:.156,toolOffset:.31,gripTravel:.026});
  robot.group.position.copy(base);module.add(robot.group);
  robot.group.name=side<0?'Belader':'Entlader';
  const foot=mount(module,new T.Group(),x,0,.84);
  foot.name='rack pedestal '+side;
  chamferBox(foot,m.dark,0,.022,0,.46,.044,dose?.46:.28,.012);
  chamferBox(foot,m.navy,0,.30,0,.312,.516,dose?.312:.235,.014);
  chamferBox(foot,m.steel,0,.574,0,.391,.032,.391,.007);
  for(const dx of [-.205,.205])for(const dz of [-.108,.108])fastener(foot,m,dx,.047,dz,.014);
  const rack=createRack(module,m,id,side);
  if(dose){
    for(const child of robot.tool.children)if(child.userData.side)child.visible=false;
    for(const dx of [-.077,.077])for(const dz of [-.044,.044]){
      rod(robot.tool,m.steel,V(dx,.012,dz),V(dx,.047,dz),.009);
      rod(robot.tool,m.rubber,V(dx,.002,dz),V(dx,.014,dz),.021);
      rod(robot.tool,m.crate,V(dx,0,dz),V(dx,.004,dz),.026);
    }
  }
  return (f,p,showCart)=>{
    const start=side<0?.575:.63;
    module.visible=p>=start;
    module.position.y=.38*(1-ramp(p,start,start+.075));
    rack.cart.visible=showCart;
    rack.update(f);
    const {tcp,grip}=f.side===side?f.motion:{tcp:park(c,side),grip:0};
    const homeCheck=ramp(p,.72,.765)-ramp(p,.775,.835);
    robot.setTarget(tcp.x-base.x,tcp.y+c.offset-base.y+.19*homeCheck,tcp.z-base.z-.18*homeCheck,grip);
    robot.group.userData.clamped=robot.clamped;
  };
}

function status(id,f){
  const {t,side,core,i,u,deposited,complete}=f;
  if(t<load){
    const action=t<.5?'Wagen bereit':t<4.5?'Wagen fahren ein':t<5.3?'Wagen verriegeln':
      t<5.5?'Wagen verriegelt':'Wagen verriegelt · Freigabe';
    return {phase:0,complete,caption:action+(f.access?' · Anlage steht':'')+' · Links 4, rechts 0'};
  }
  if(t>=pickup){
    const action=complete?'Beide Wagen abgeholt':t<pickup+.5?'Roboter geparkt':
      t<pickup+1.3?'Wagen entriegeln':t<pickup+1.5?'Wagen entriegelt':
      t<pickup+5.5?'Wagen fahren aus':'Wagen außerhalb der Zelle';
    return {phase:10,complete,caption:action+' · Links leer, rechts 4 von 4'};
  }
  if(!side){
    const c=configs[id],s=c.state(core);
    const label=core>=48?'Letzter Träger zum Auslauf':c.info.cycle[s.phase][0];
    return {phase:s.phase+2,complete,caption:label+' · Teil '+(s.index+1)+' von 4'};
  }
  const action=u<1.1?'Tablett ausfahren':u>=7.9?'Tablett einziehen':u>=6.65?'Greifer anheben':
    side<0?'Zum Träger':'Zum Wagen';
  const count=side<0?' · Auf Trägern ':' · Rechts abgelegt ';
  return {phase:side<0?1:9,complete,caption:action+' · Fach '+(i+1)+count+deposited+' von 4'};
}
export function textState(id,t){return status(id,flowAt(id,t));}

function blend(a,b,k){
  return Object.fromEntries(['camera','target'].map(key=>[key,V(...a[key]).lerp(V(...b[key]),k).toArray()]));
}
export function withHandling(m,id,cell){
  const dose=id==='dose',c=configs[id];
  const group=mount(cell.group,new T.Group());
  const stations=[-1,1].map(side=>station(group,m,id,side));
  const overview={camera:[1.1,5.8,dose?10.9:8.6],target:[0,1,.6]};
  const approach={camera:[1.1,6.4,dose?11.8:10],target:[0,.95,1.6]};
  return {group:cell.group,update(state){
    const run=state.mode==='operation',design=!run&&(state.stage===1||state.stage===2);
    const delivery=!run&&state.stage===6,p=delivery?state.stageProgress:1;
    const ready=delivery&&p>=.84;
    const f=flowAt(id,run?state.time:0);
    group.visible=run||design||delivery&&p>=.575;
    const view=cell.update(run?{...state,time:f.core}:state);
    const guard=run||delivery&&p>=.72;
    const access=(ready||run)&&f.access;
    if(!group.visible)return {...view,guard,access};
    if(design){
      f.z=dockZ;f.lock=1;f.access=false;
    }else if(ready){
      f.z+=4*(1-ramp(p,.84,.985));
      f.parts=f.parts.map((_,j)=>rackSlot(id,-1,j,f.z,0));
    }
    stations.forEach(update=>update(f,p,run||design||ready));
    if(design)return {...view,target:[0,1,dose?1.04:1.50],camera:[1.1,5.8,dose?11.34:9.5],guard,access};
    if(delivery&&!ready)return {...view,...blend(view,overview,ramp(p,.575,.70)),guard,access};
    cell.transfer(f);
    const result={...view,...status(id,f),access,guard};
    if(delivery){
      if(p<.985)result.caption='Anlage steht · Rohteilwagen und Leerwagen bereitstellen';
      return {...result,...blend(overview,approach,ramp(p,.84,.95)),phase:6};
    }
    if(state.selectedPart)return result;
    if(!f.side){
      const k=ramp(f.core,0,1.5)*(1-ramp(f.core,47.5,49.5));
      return {...result,...blend(overview,view,k)};
    }
    const incoming=f.side<0;
    const center=f.side*(rackX(id)+4*c.pitch)/2;
    const close={target:[center,1.08,.72],camera:dose?[center-f.side*2.85,3.04,1.65]:[f.side*.40,3.95,1.5]};
    const k=incoming?ramp(f.t,4,7.2)*(1-ramp(f.t,process-2.2,process)):
      ramp(f.t,unload,unload+1.35)*(1-ramp(f.t,pickup-2.2,pickup+.5));
    const wide=incoming?blend(approach,overview,ramp(f.t,0,4)):blend(overview,approach,ramp(f.t,pickup-2,pickup+.5));
    return {...result,...blend(wide,close,k)};
  }};
}
export function lineInfo(source,id){
  const dose=id==='dose',name=dose?'Deckel':'Gehäuse';
  const stages=source.stages.map(stage=>[...stage]);
  stages[1]=dose?['Welchen Weg nimmt der Deckel?',
    'Ein Roboter holt den Deckel vom ausgezogenen Tablett. Im Portal folgt die Düse der Nut. Der zweite Roboter legt den Deckel auf dem rechten Wagen ab.',
    'Rot zeigt den Materialfluss, Türkis die Dichtungsbahn.','KONZEPT']:
    ['Pressstation und Zuführung auslegen','Zwei Roboter verbinden die Einschubwagen mit der Presse. Das Magazin führt die Buchsen einzeln zur Gehäusebohrung.',
      'Das Modell zeigt die Übergabepunkte an Wagen und Werkstückträgern.','KONZEPT'];
  stages[4][1]+=' Roboter und Andockstationen werden separat angeliefert.';
  stages[5][1]='Wir prüfen das Kernmodul mit einem Musterteil. '+stages[5][1];
  stages[6]=['Zelle beim Kunden einrichten',
    'Nach dem Transport montieren wir die Roboter und Andockstationen. Wir prüfen den Schutz und referenzieren die Achsen mit leeren Trägern.',
    'Vor der Zelle stehen links vier '+name+' auf einem Einschubwagen und rechts ein leerer Wagen bereit.','DEPLOYMENT'];
  return {...source,stages,duration:total,cycle:[
    ['Andocken','Bei stillstehender Anlage fahren die beiden Wagen durch die Lichtvorhänge. Erst wenn beide verriegelt und die Zugänge frei sind, starten die Roboter.',0],
    ['Beladen','Links fährt jeweils ein Tablett aus. Der Roboter hebt das Teil senkrecht an und setzt es auf einen leeren Werkstückträger.',load],
    ...source.cycle.map(([a,b,t])=>[a,b,t+process]),
    ['Entladen','Der zweite Roboter legt die fertigen Teile einzeln auf die ausgezogenen Tabletts des rechten Wagens.',unload],
    ['Abholen','Beide Roboter stehen still. Die Verriegelungen öffnen und die Wagen fahren mit eingezogenen Tabletts aus der Zelle.',pickup]
  ],done:['Charge vollständig',dose?'Vier Deckel mit geschlossener Dichtungsraupe liegen auf dem rechten Wagen.':'Vier Gehäuse mit eingepresster Bundbuchse liegen auf dem rechten Wagen.']};
}
