import * as T from './vendor/three.module.js';
import {box,chamferBox,extrusion,fastener,housingPart} from './cad-components.js';
import {V,mount,ramp,track,rod} from './cad-cart.js';

const axis=0;

// Repeated frame parts are fixed. Keep their drawing cost independent of lane length.
function consolidate(group){
  const buckets=new Map();
  for(const item of group.children){
    if(!item.isMesh||item.material.transparent)continue;
    const id=item.geometry.uuid+item.material.uuid;
    if(!buckets.has(id))buckets.set(id,[]);
    buckets.get(id).push(item);
  }
  for(const items of buckets.values()){
    if(items.length<3)continue;
    const mesh=new T.InstancedMesh(items[0].geometry,items[0].material,items.length);
    items.forEach((item,i)=>{item.updateMatrix();mesh.setMatrixAt(i,item.matrix);group.remove(item);});
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
}

function frame(g,m,x,z,w,d){
  for(const side of [-1,1]){
    for(const dir of [-1,1]){
      const px=x+side*(w/2-.046),pz=z+dir*(d/2-.046);
      mount(g,extrusion(m,.75),px,.04,pz);
      box(g,m.rubber,px,.02,pz,.085,.04,.085);
    }
    box(g,m.satin,x+side*(w/2-.046),.26,z,.045,.045,d-.075);
  }
  box(g,m.navy,x,.78,z,w,.071,d);
}

function finishing(g,fixed,m){
  // Enclosed marking cell. The emitter retracts before the next housing advances.
  const body=mount(fixed,new T.Group(),axis,0,-5);
  chamferBox(body,m.navy,0,.427,0,2.1,.838,1.64,.045);
  chamferBox(body,m.satin,0,.843,0,2.15,.074,1.68,.016);
  box(body,m.steel,0,1.47,-.77,2.1,1.19,.1);
  box(body,m.navy,0,1.48,-.4,.48,1.15,.75);
  for(const side of [-1,1]){
    const x=side*.891;
    chamferBox(body,m.satin,x,1.49,0,.317,1.25,1.64,.02);
    chamferBox(body,m.steel,side*.524,.445,.829,1.015,.715,.025,.014);
    for(let i=0;i<8;i++)box(body,m.dark,side*.538,.212+i*.043,.845,.535,.017,.007);
    for(const y of [.68,1.96])fastener(body,m,x,y,.833,.019,'z');
    box(body,m.dark,side*.692,1.46,.762,.049,1.16,.057);
    box(body,m.dark,side*.41,.966,.79,.53,.172,.051);
    box(body,m.steel,side*.217,.884,.44,.066,.059,.92);
  }
  box(body,m.glass,0,1.516,.765,1.34,.919,.024);
  box(body,m.navy,0,1.047,.774,1.35,.043,.06);
  chamferBox(body,m.navy,0,2.06,0,2.17,.169,1.72,.026);
  box(body,m.amber,0,2.024,.866,2.13,.027,.014);
  box(body,m.dark,.885,1.486,.857,.354,.496,.09);
  box(body,m.display,.885,1.536,.909,.305,.26,.018);
  for(let i=0;i<4;i++)box(body,m.bright,.839,1.459+i*.047,.922,.166,.009,.006);
  for(let i=0;i<3;i++)box(body,[m.green,m.amber,m.red][i],.796+.087*i,1.327,.914,.056,.055,.026);
  rod(body,m.steel,V(.9,2.12,.51),V(.9,2.47,.51),.019);
  for(let i=0;i<3;i++)rod(body,[m.green,m.amber,m.red][i],V(.9,2.293+i*.072,.51),V(.9,2.357+i*.072,.51),.056);
  const carriage=mount(g,new T.Group(),axis,0,-5);
  chamferBox(carriage,m.satin,0,1.65,0,.31,.423,.314,.016);
  for(let i=0;i<6;i++)box(carriage,m.dark,0,1.523+i*.036,.16,.2,.012,.008);
  rod(carriage,m.steel,V(0,1.42,0),V(0,1.315,0),.087);
  rod(carriage,m.navy,V(0,1.45,0),V(0,1.395,0),.108);
  const flash=box(carriage,m.green,0,1.312,0,.113,.009,.017);
  const beam=box(carriage,m.green,0,1.237,0,.087,.141,.003);
  return phase=>{
    carriage.position.y=-.203*(ramp(phase,0,.16)-ramp(phase,.4,.57));
    flash.visible=beam.visible=phase>=.16&&phase<.4;
    flash.position.z=.044*Math.sin(phase*29);
    beam.position.z=flash.position.z;
  };
}


function conveyor(f,m){
  frame(f,m,0,-2.025,.34,4.31);
  box(f,m.rubber,0,.847,-2.025,.296,.066,4.31);
  for(const side of [-1,1]){
    const rail=side*.16;
    box(f,m.satin,rail,.852,-2.025,.024,.094,4.31);
    for(let j=0;j<13;j++)fastener(f,m,rail,.902,.074-j*.335,.008);
    box(f,m.navy,rail,.828,-2.025,.027,.014,4.31);
    box(f,m.steel,side*.13,.912,.056,.031,.065,.044);
    box(f,m.amber,side*.13,.951,.056,.033,.015,.045);
    const x=side*.56;
    frame(f,m,x,.562,.64,.59);
    chamferBox(f,m.satin,x,.842,.562,.64,.076,.59,.009);
    for(const dir of [-1,1])box(f,m.amber,x+dir*.271,.887,.562,.018,.014,.366);
  }
  box(f,m.amber,0,.891,.121,.269,.023,.018);
}

import {PART_PERIOD as period,FEED_TRAVEL as travel,MARK_DWELL as dwell} from './cad-timeline.js';
const mod=(a,b)=>a-b*Math.floor(a/b);

// The same marking head sits on a raised base at the automated discharge.
// The existing 3.6 m conveyor takes over at z=-5.75.
export function createProduction(g,m){
  const line=mount(g,new T.Group());
  line.name='Kennzeichnung und Teilezuführung';
  const tower=mount(line,new T.Group(),0,.77,-1.55);
  const fixed=mount(tower,new T.Group());
  const cycle=finishing(tower,fixed,m);
  const base=mount(line,new T.Group(),0,0,-6.55);
  chamferBox(base,m.navy,0,.409,0,2.1,.756,1.64,.025);
  box(base,m.steel,0,.77,0,2.136,.045,1.661);
  for(const s of [-1,1]){
    chamferBox(base,m.satin,s*.515,.402,.816,.984,.608,.025,.009);
    box(base,m.dark,s*.12,.555,.84,.042,.148,.029);
    for(const z of [-.71,.71])box(base,m.rubber,s*.917,.023,z,.171,.046,.16);
    for(const y of [.191,.618])fastener(base,m,s*.944,y,.832,.012,'z');
    box(base,m.navy,s*.126,1.654,.41,.018,.024,.785);
  }
  consolidate(base);
  consolidate(fixed.children[0]);
  // Four physical meshes cover a periodically replenished stream. At each
  // pickup only the robot holds the outgoing part, including exactly t=0.
  const parts=Array.from({length:4},(_,i)=>{
    const part=mount(line,housingPart(m));
    part.name='Zuführung Gehäuse '+(i+1);
    part.scale.setScalar(.65);
    return part;
  });
  const update=t=>{
    if(t===null){
      cycle(0);
      parts.forEach(part=>part.visible=false);
      return;
    }
    cycle(mod(t+travel+dwell,period));
    parts.forEach((part,i)=>{
      const remaining=period*parts.length-mod(t-i*period,period*parts.length);
      part.visible=remaining<=travel+dwell+1e-8&&(t>=0||t+remaining>=-1e-8);
      part.position.set(0,1.65,-2.35-.35*Math.min(travel,remaining));
    });
  };
  update(0);
  return update;
}

const rest=()=>({left:V(-.257,1.083,-.18),right:V(.257,1.083,-.18),focus:V(0,1.12,.19),over:[0,0],pinch:[0,0]});

export function createLine(g,m){
  const fixed=mount(g,new T.Group()),cycle=finishing(g,fixed,m);
  conveyor(fixed,m);
  const items=Array.from({length:4},(_,i)=>{
    const part=mount(g,housingPart(m));
    part.scale.setScalar(.65);part.name='Gehäuse '+(i+1);
    return part;
  });
  const marks=Array.from({length:16},()=>box(g,m.steel,0,.879,0,.262,.003,.009));
  consolidate(fixed);
  return t=>{
    const workers=[rest(),rest()];
    const n=Math.floor(t/period),u=t-period*n-2;
    const lane=mod(n,8)<4?0:1,slot=mod(n,4);
    const side=lane===0?-1:1,x=side*.56;
    const dst=V(x+(slot%2?.1:-.1),.92,.562+(slot<2?.075:-.075));
    const src=V(0,.88,.037);
    // Each housing is owned by the belt, then by a hand, then by the
    // crate. Slots are addressed modulo 8, including at the loop seam.
    const carried=track(u,[[-2,src],[-1.59,src],[-1.07,V(0,1.292,.037)],[-.46,V(dst.x,1.292,dst.z)],[0,dst]]);
    items.forEach((part,i)=>{
      const until=mod(i-n,items.length);
      const age=u-period*until+15.2;
      part.visible=age>=0&&(until!==0||u<0);
      if(until===0)part.position.copy(carried);
      else part.position.set(0,.88,-5+5.037*T.MathUtils.clamp((age-.7)/12.44,0,1));
      if(age>=0&&age<period)cycle(age);
    });
    marks.forEach((mark,i)=>{
      mark.position.z=.13-mod(i*.27-t*.405,4.32);
      mark.visible=mark.position.z>=-4.17;
    });
    const worker=workers[lane],hand=side<0?worker.right:worker.left;
    // Pinch the long side of the rim. The palm sits 36 mm above the
    // scaled top edge, with the thumb inside and fingers outside.
    const rim=side*(slot%2?1:-1);
    const grip=carried.clone().add(V(-side*rim*.066,.135*.65+.036,slot<2?-.016:.020));
    const withdraw=ramp(u,0,.32);
    grip.y+=.36*withdraw;
    grip.sub(V(x,0,.33));
    const active=ramp(u,-2,-1.68)-ramp(u,.315,.84);
    worker.pinch[side<0?1:0]=rim*(ramp(u,-1.97,-1.69)-ramp(u,.04,.30));
    hand.lerp(grip,active);
    hand.y+=.072*Math.sin(Math.PI*ramp(u,-2,-1.68));
    hand.y+=.157*(ramp(u,.32,.57)-ramp(u,.61,.84));
    hand.z+=.08*(ramp(u,.37,.63)-ramp(u,.63,.84));
    worker.focus.lerp(V((carried.x-x)*.47,carried.y+.04,carried.z-.33),active);
    worker.over[side<0?1:0]=ramp(u,-1.53,-1.09)-ramp(u,.49,.84);
    return workers;
  };
}
