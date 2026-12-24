import {pickupOffset} from './cad-timeline.js';
import {Group} from './vendor/three.module.js';
import {box,chamferBox,pallet} from './cad-components.js';
import {mount,V,ramp} from './cad-cart.js';
import {createPalletTruck} from './cad-pallet-truck.js';

// The operator's hip is the pivot. Walking around the tiller leaves the
// truck stationary and keeps both hands in local technician coordinates.
function operator({driver,pose},x,z,yaw,distance,grip,load,squat=0){
  driver.rotation.y=yaw;
  driver.position.set(x+.41*Math.sin(yaw),0,z+.41*Math.cos(yaw));
  const hands=[-1,1].map(s=>V(s*.271,.845,-.39+s*.136*Math.sin(distance*Math.PI*2/.72))
    .lerp(V(s*.181,1.046,.046),grip)
    .lerp(V(s*.285,load.y,.091),load.blend));
  pose(...hands,V(0,1.034,.75),0,[0,0],distance,false,squat);
}
const empty={blend:0,y:0};
const dock=-6.77,run=5.55;

export function createAutoTruck(scene,m){
  const root=mount(scene,new Group()),inbound=mount(root,new Group()),outbound=mount(root,new Group(),-3,0,1.3);
  inbound.rotation.y=Math.PI;
  outbound.rotation.y=-Math.PI/2;
  const delivery=createPalletTruck(inbound,m,{custom:true});
  const collection=createPalletTruck(outbound,m,{custom:true,sideEntry:true});
  // A returnable pallet collar brings the folded crates up to belt height.
  const skid=mount(inbound,pallet(m));
  for(const s of [-1,1]){
    for(const side of [-1,1])box(skid,m.steel,s*.527,.388,side*.319,.045,.473,.046);
    box(skid,m.navy,0,.387,s*.318,1.034,.406,.035);
    box(skid,m.amber,0,.525,s*.338,.792,.027,.005);
    for(let i=0;i<5;i++)box(skid,m.dark,-.375+.044*i,.331,s*.337,.021,.133,.003);
    box(skid,m.navy,s*.528,.387,0,.036,.406,.608);
  }
  chamferBox(skid,m.satin,0,.622,0,1.16,.045,.718,.006);
  box(skid,m.rubber,0,.649,0,1.14,.009,.698);

  return t=>{
    root.visible=t!==null;
    if(t===null)return null;
    inbound.visible=t<=12;
    outbound.visible=t>=122;
    const inboundX=dock-5*(1-ramp(t,0,3)+ramp(t,9.5,12));
    const platform=.08*(1-ramp(t,3,3.55)+ramp(t,8.95,9.5));
    skid.position.set(-inboundX,platform,0);
    delivery.move(-inboundX,platform+.0245);
    const across=ramp(t,5.86,6.83);
    const lift=ramp(t,5.39,5.86)-ramp(t,6.83,7.23);
    const stack=[(t<3?inboundX:dock)+.31+.91*across,.66+lift*.239+(t<5?platform:0),0];

    // Follow the same path in reverse after setting down the stack.
    const u=Math.min(t-3,9.5-t);
    const release=ramp(u,0,.26),corner=ramp(u,.18,.99);
    const pass=ramp(u,.78,2.1),reach=ramp(u,1.84,2.35);
    const yaw=-Math.PI/2*(1+ramp(u,.09,.43)-ramp(u,.61,1.06)-ramp(u,1.65,2.15));
    const walkX=1.746+(-.31-.91*across-1.746)*pass;
    const walkZ=-.827*corner+.292*reach;
    const hold=ramp(t,5.01,5.38)-ramp(t,7.23,7.58);
    const distance=dock-inboundX+.827*corner+2.056*pass+.292*reach+.91*across;
    operator(delivery,walkX,walkZ,yaw,distance,1-release,
      {blend:hold,y:stack[1]+.104},hold*(1-lift)*.124);

    // The second truck approaches from the dispatch aisle, forks first.
    const leave=ramp(t,127,133),offset=pickupOffset(t);
    const height=.08*ramp(t,126.24,127);
    const fork=.025+.0245*ramp(t,126,126.24)+height;
    collection.move(offset,fork);
    operator(collection,1.746,0,-Math.PI/2,-offset,1,empty);
    return {stack,pallet:[-3,height,1.3+run*leave]};
  };
}
