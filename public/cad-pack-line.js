import * as T from './vendor/three.module.js';
import {box,chamferBox,extrusion,fastener,housingPart} from './cad-components.js';
import {V,mount,ramp,track,rod,technician} from './cad-cart.js';

const pitch=1.42, axis=-.48;
const station=i=>(i-1)*pitch;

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

function lane(f,m,i){
  const x=station(i),pick=x+axis;
  // The narrow pick conveyor leaves room for the operator on its right.
  frame(f,m,pick,-.583,.28,2.29);
  box(f,m.rubber,pick,.847,-.583,.243,.066,2.29);
  for(const side of [-1,1]){
    const rail=pick+side*.13;
    box(f,m.satin,rail,.852,-.583,.024,.094,2.29);
    for(let j=0;j<7;j++)fastener(f,m,rail,.902,.446-j*.322,.008);
  }
  box(f,m.amber,pick,.898,.544,.242,.043,.022);
  box(f,m.steel,pick+.117,.938,.387,.028,.043,.056);
  frame(f,m,x,.493,.639,.6);
  chamferBox(f,m.satin,x,.842,.493,.643,.076,.598,.009);
  for(const side of [-1,1])box(f,m.amber,x+side*.271,.887,.48,.018,.014,.366);
}

function load(t,start,slot,worker,part){
  const u=t-start;
  const dst=V(slot%2?.1:-.1,.92,.48+(slot<2?.075:-.075));
  const src=V(axis,.88,.45);
  const p=track(u,[[-1.81,src],[-1.4,src],[-.99,V(axis,1.29,.45)],[-.51,V(dst.x,1.29,dst.z)],[0,dst]]);
  part.position.copy(p);
  const hand=p.clone().add(V(-.05,.138,0));
  // Clear the rim vertically before withdrawing towards the operator.
  hand.y+=.369*ramp(u,0,.285);
  hand.x+=(axis-hand.x)*ramp(u,.28,.59);
  worker.left.lerp(hand,ramp(u,-1.82,-1.4)-ramp(u,.54,.75));
  worker.focus.lerp(p,.37*(ramp(u,-1.82,-1.4)-ramp(u,0,.61)));
  worker.over=ramp(u,-1.37,-1)-ramp(u,.32,.71);
}

export function createLine(g,m){
  const fixed=mount(g,new T.Group());
  const cycle=finishing(g,fixed,m);
  // A driven diverting bed changes the lateral component of travel while
  // maintaining a constant downstream pitch between consecutive parts.
  frame(fixed,m,axis,-2.954,3.287,2.45);
  box(fixed,m.steel,axis,.838,-2.954,3.287,.081,2.45);
  for(let i=0;i<18;i++)for(let j=0;j<13;j++){
    const x=axis+(i-8.5)*.177,z=-2.954+(j-6)*.188;
    const wheel=chamferBox(fixed,m.rubber,x,.858,z,.113,.044,.058,.012);
    wheel.rotation.y=-(i-8.5)*.09;
  }
  for(const side of [-1,1])box(fixed,m.amber,axis+side*1.632,.864,-2.954,.026,.097,2.45);
  const workers=Array.from({length:3},(_,i)=>{
    lane(fixed,m,i);
    const group=mount(g,new T.Group(),station(i),0,0);
    group.name='Packplatz '+(i+1);
    const body=mount(group,new T.Group(),0,0,.41);
    return {group,pose:technician(body,m)};
  });
  const units=Array.from({length:16},(_,i)=>{
    const dest=i<12?i%3:0;
    const release=i<12?20+i*.8:39+(i-12)*2.4;
    const part=mount(workers[dest].group,housingPart(m));
    part.scale.setScalar(.65);part.name='Gehäuse '+(i+1);
    return {part,release,dest,slot:i<12?Math.floor(i/3):i-12};
  });
  consolidate(fixed);
  return t=>{
    let phase=-1;
    workers.forEach(w=>{
      w.left=V(-.289,1.113,.113);
      w.focus=V(0,1.17,.48);
      w.over=0;
    });
    for(const {part,release,dest,slot} of units){
      const u=t-release,elapsed=t-(release<30?release-20:release-10.1);
      part.visible=elapsed>=0&&u<0;
      if(elapsed>=0&&elapsed<.7)phase=elapsed;
      if(u>=-1.82&&u<.76)load(t,release,slot,workers[dest],part);
      else if(part.visible){
        // Accumulate at the stop in arrival order. Only advance once the
        // previous part has lifted clear of the leading pocket.
        let queued=0;
        if(release<30)for(let k=1;k<=slot;k++){
          const previous=release-2.4*k;
          queued+=1-ramp(t,previous-.98,previous-.46);
        }
        const z=Math.min(.45-.25*queued,-5+5.45*Math.max(0,elapsed-.57)/7.56);
        part.position.set(axis-station(dest)*(1-ramp(z,-4.06,-1.82)),.88,z);
      }
    }
    cycle(phase);
    workers.forEach(w=>{
      const offset=V(0,0,.41);
      w.pose(w.left.sub(offset),V(.292,1.113,-.297),w.focus.sub(offset),0,[w.over,0]);
    });
  };
}
