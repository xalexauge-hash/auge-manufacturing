import {pickupOffset} from './cad-timeline.js';
import {Group} from './vendor/three.module.js';
import {box,chamferBox,pallet} from './cad-components.js';
import {mount,V,ramp,rod} from './cad-cart.js';
import {createPalletTruck} from './cad-pallet-truck.js';

// The operator's hip is the pivot. Walking around the tiller leaves the
// truck stationary and keeps both hands in local technician coordinates.
function operator({driver,pose},x,z,yaw,distance,grip,load,squat,lateral){
  driver.rotation.y=yaw;
  driver.position.set(x+.41*Math.sin(yaw),0,z+.41*Math.cos(yaw));
  const hands=[-1,1].map(s=>V(s*.271,.845,-.39+s*.136*Math.sin(distance*Math.PI*2/.72))
    .lerp(V(s*.181,1.046,.046),grip)
    .lerp(V(s*.285,load.y,.091),load.blend));
  pose(...hands,V(0,1.034,.75),0,[0,0],distance,false,squat,lateral);
}
// The dispatch truck has a standing platform. The operator stays on it
// for the fast return trip and the emergency-stop controls remain reachable.
function riderStation({driver,pose},m){
  const deck=mount(driver.parent,new Group());
  chamferBox(deck,m.navy,1.596,.085,0,1.034,.112,.72,.027);
  chamferBox(deck,m.rubber,1.702,.148,0,.739,.018,.667,.008);
  for(let i=0;i<15;i++)box(deck,m.dark,1.383+i*.045,.158,0,.014,.003,.611);
  for(const s of [-1,1]){
    const z=s*.343;
    chamferBox(deck,m.amber,1.742,.194,z,.713,.079,.031,.009);
    for(const x of [1.451,2.01]){
      rod(deck,m.navy,V(x,.206,z),V(x,1.025,z),.021);
      rod(deck,m.satin,V(x,.177,z),V(x,.277,z),.032);
    }
    for(const y of [.569,1.023])rod(deck,m.navy,V(1.451,y,z),V(2.01,y,z),.022);
    chamferBox(deck,m.rubber,1.821,1.03,z,.431,.082,.082,.017);
    box(deck,m.amber,1.62,.092,s*.362,.751,.022,.005);
  }
  rod(deck,m.navy,V(2.01,.943,-.343),V(2.01,.943,.343),.022);
  chamferBox(deck,m.rubber,1.972,.958,0,.092,.225,.566,.032);
  driver.position.y=.1595;
  const left=V(-.181,.8865,.046),right=V(.181,.8865,.046);
  return t=>pose(left,right,V(.52*(ramp(t,69.64,70.28)-ramp(t,75.44,75.97)
    +ramp(t,78.66,79.18)-ramp(t,80.58,81)),.89,.75));
}
const dock=-7.06,run=5.55,pitch=.60;
const handoffs=[8,14,20];
const destination=-5.55,source=dock+pitch;
// A short acceleration and braking ramp with a constant-speed middle.
function travel(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))),d=.16;
  if(u<d)return u*u/(2*d*(1-d));
  if(u>1-d)return 1-(1-u)*(1-u)/(2*d*(1-d));
  return (u-d/2)/(1-d);
}

const truckX=t=>dock-4.71*(1-travel(t,0,2.95)+travel(t,22.64,25));
function route(t){
  const inboundX=truckX(t);
  const cycle=Math.min(2,Math.max(0,Math.floor((t-4)/6)));
  const local=t-handoffs[cycle];
  const across=travel(local,-2.14,-1.17)-(cycle<2?travel(local,.04,1.57):0);
  const u=Math.min(t-2.95,(22.64-t)*.773);
  const release=ramp(u,0,.26),corner=ramp(u,.18,.99);
  const pass=travel(u,.78,2.1),reach=ramp(u,1.84,2.35);
  const yaw=-Math.PI/2*(1+ramp(u,.09,.43)-ramp(u,.61,1.06)-ramp(u,1.65,2.15));
  const walkX=1.746+(-pitch-(destination-source)*across-1.746)*pass;
  const walkZ=-.827*corner+.292*reach;
  // Arm swing follows forward travel, then stops during the transfer.
  const distance=dock-inboundX+.827*corner+2.481*pass+.292*reach;
  const lateral=-(destination-source)*across;
  return {walkX,walkZ,yaw,distance,release,lateral,hip:V(walkX-inboundX,0,walkZ)};
}

// Lay out alternating footprints in aisle coordinates. Each support foot
// stays fixed as the hips move over it. At a stop, both feet finish planted.
// Keyed steps also make a seek or backward scrub identical to playback.
function plantedLegs(driver){
  const paths=[
    [0,2.95,16],[3.04,3.83,5],[3.83,4.76,7],[4.76,5.30,4],
    [5.86,6.83,6],[8.04,9.57,6],[11.86,12.83,6],[14.04,15.57,6],
    [17.86,18.83,6],[19.60,20.36,5],[20.36,21.5,8],[21.5,22.52,5],
    [22.64,25,16]
  ];
  const up=V(0,1,0),torso=driver.children[0];
  // The technician rig emits each shoe followed by thigh, shin and knee.
  const legs=driver.children.filter(o=>o.isGroup&&o.children.length===2).map((foot,i)=>{
    const s=i?1:-1;
    foot.name='Magazin Schuh '+i;
    const index=driver.children.indexOf(foot);
    const [thigh,shin,knee]=driver.children.slice(index+1,index+4);
    function print(t){
      const {hip,yaw}=route(t);
      const width=.124+.071*ramp(yaw,-1.2,-.18);
      const position=hip.add(V(s*width,0,-.025).applyAxisAngle(up,yaw));
      return {position,yaw};
    }
    const steps=[];
    for(const [a,b,n] of paths){
      const period=(b-a)/n;
      const lead=b===9.57||b===15.57?1:0;
      for(let j=i===lead?0:1;j<n;j+=2){
        const start=a+j*period,end=start+period;
        const from=print(j<2?a:start-period*.5),to=print(j>=n-2?b:end+period*.5);
        steps.push({start,end,from,to});
      }
    }
    return {s,foot,thigh,shin,knee,steps};
  });
  function bone(mesh,from,to){
    const axis=to.clone().sub(from);
    mesh.position.copy(from).lerp(to,.5);
    mesh.scale.y=axis.length();
    mesh.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  return (t,yaw)=>{
    const origin=driver.position.clone().add(driver.parent.position);
    for(const {s,foot,thigh,shin,knee,steps} of legs){
      const step=steps.find(k=>t<k.end)??steps.at(-1);
      const k=ramp(t,step.start,step.end);
      foot.position.copy(step.from.position).lerp(step.to.position,k).sub(origin).applyAxisAngle(up,-yaw);
      foot.position.y=.056*Math.sin(k*Math.PI);
      foot.rotation.y=step.from.yaw+(step.to.yaw-step.from.yaw)*k-yaw;
      const hip=torso.position.clone().add(V(s*.097,0,0));
      const ankle=foot.position.clone().add(V(0,.091,0)),axis=ankle.clone().sub(hip);
      const d=axis.length(),along=(.42**2-.421**2+d*d)/(2*d);
      axis.normalize();
      const pole=V(s*.15,0,1);
      pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      knee.position.copy(hip).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,.42**2-along**2)));
      bone(thigh,hip,knee.position);bone(shin,knee.position,ankle);
    }
  };
}

export function createAutoTruck(scene,m){
  const root=mount(scene,new Group()),inbound=mount(root,new Group()),outbound=mount(root,new Group(),-3,0,1.3);
  inbound.rotation.y=Math.PI;
  outbound.rotation.y=-Math.PI/2;
  const delivery=createPalletTruck(inbound,m,{custom:true});
  const plant=plantedLegs(delivery.driver);
  const collection=createPalletTruck(outbound,m,{custom:true,sideEntry:true});
  const rider=riderStation(collection,m);
  // A returnable pallet collar brings the folded crates up to belt height.
  const skid=mount(inbound,pallet(m));
  for(const s of [-1,1]){
    for(const side of [-1,1])box(skid,m.steel,s*.527,.388,side*.319,.045,.473,.046);
    box(skid,m.navy,0,.387,s*.318,1.034,.406,.035);
    box(skid,m.amber,0,.525,s*.338,.792,.027,.005);
    for(let i=0;i<5;i++)box(skid,m.dark,-.375+.044*i,.331,s*.337,.021,.133,.003);
    box(skid,m.navy,s*.528,.387,0,.036,.406,.608);
  }
  // The returnable collar carries a three-position powered roller deck.
  // Its overhang clears the truck controls even with the forks lowered.
  chamferBox(skid,m.satin,0,.62,0,1.14,.047,.678,.006);
  for(const s of [-1,1]){
    chamferBox(skid,m.navy,0,.692,s*.294,1.758,.109,.063,.008);
    box(skid,m.amber,0,.711,s*.326,1.71,.017,.004);
    for(const x of [-.79,-.19,.41]){
      box(skid,m.dark,x,.762,s*.282,.036,.053,.041);
      box(skid,m.amber,x,.777,s*.259,.018,.012,.008);
    }
  }
  const rollers=[];
  for(let i=0;i<25;i++){
    const x=(i-12)*.07;
    const roller=mount(skid,new Group(),x,.73,0);
    rod(roller,m.satin,V(0,0,-.268),V(0,0,.268),.032);
    for(const s of [-1,1]){
      rod(roller,m.rubber,V(0,0,s*.14),V(0,0,s*.166),.0335);
      rod(roller,m.chrome,V(0,0,s*.325),V(0,0,s*.332),.012);
      box(roller,m.black,0,.007,s*.333,.004,.009,.002);
    }
    rollers.push(roller);
  }
  return t=>{
    root.visible=t!==null;
    if(t===null)return null;
    inbound.visible=t<=25;
    outbound.visible=t>=65&&t<=81;
    const inboundX=truckX(t);
    const platform=.08*(1-ramp(t,2.95,3.55)+ramp(t,22.08,22.64));
    skid.position.set(-inboundX,platform,0);
    delivery.move(-inboundX,platform+.0245);

    // Advance remaining stacks only once the operator has released the
    // preceding stack on the conveyor. The operator walks back unloaded.
    const feed=travel(t,8,9.42)+travel(t,14,15.42);
    rollers.forEach(roller=>roller.rotation.z=feed*pitch/.0335);
    const stacks=handoffs.map((end,i)=>{
      const u=t-end;
      const x=inboundX+pitch*(1-i+Math.min(i,feed));
      const across=travel(u,-2.14,-1.17);
      const raised=ramp(u,-2.61,-2.14),down=ramp(u,-1.17,-.77);
      return [x+(destination-x)*across,.77+platform*(1-raised)+.163*raised-.273*down,0];
    });
    const cycle=Math.min(2,Math.max(0,Math.floor((t-4)/6)));
    const local=t-handoffs[cycle];
    const handoff=stacks[cycle];
    const lift=ramp(local,-2.61,-2.14)-ramp(local,-1.17,-.77);
    const hold=ramp(local,-2.99,-2.62)-ramp(local,-.77,-.42);
    const {walkX,walkZ,yaw,distance,release,lateral}=route(t);
    operator(delivery,walkX,walkZ,yaw,distance,1-release,
      {blend:hold,y:handoff[1]+.104},hold*(1-lift)*.124,lateral);

    plant(t,yaw);

    // One truck exits the dispatch aisle with the full pallet, exchanges
    // loads off camera, and returns with a fresh empty pallet.
    const offset=pickupOffset(t),returning=t>=76;
    const height=.08*(ramp(t,69.24,70)-ramp(t,78,78.76));
    const fork=.025+.0245*(ramp(t,69,69.24)-ramp(t,78.76,79))+height;
    collection.move(offset,fork);
    rider(t);
    const loadedZ=t<70?1.3:1.3+(returning?run:offset);
    const replacement=returning?[-3,height,1.3+(t<78?offset:0)]:null;
    return {stacks,pallet:[-3,returning?.08:height,loadedZ],replacement};
  };
}
