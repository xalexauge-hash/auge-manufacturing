import {pickupOffset,HANDOFFS as handoffs} from './cad-timeline.js';
import {Group} from './vendor/three.module.js';
import {box,chamferBox,pallet} from './cad-components.js';
import {mount,V,ramp,rod} from './cad-cart.js';
import {planFeet,localFeet} from './cad-steps.js';
import {createPalletTruck} from './cad-pallet-truck.js';

// The operator's hip is the pivot. Walking around the tiller leaves the
// truck stationary and keeps both hands in local technician coordinates.
function operator({driver,pose},x,z,yaw,distance,grip,load,squat,steps){
  driver.rotation.y=yaw;
  driver.position.set(x+.41*Math.sin(yaw),0,z+.41*Math.cos(yaw));
  const hands=[-1,1].map(s=>V(s*.252,.697,-.29+s*.12*Math.sin(distance*Math.PI*2/.72))
    .lerp(V(s*.181,1.046,.046),grip)
    .lerp(V(s*.285,load.y,load.z),load.blend));
  // The truck and its driver translate in the same inbound aisle frame.
  const origin=driver.position.clone().add(driver.parent.position);
  const feet=localFeet(steps,origin,yaw);
  for(const foot of feet)foot.kneeWidth=.15+1.9*ramp(squat,0,.30);
  pose(...hands,V(0,1.25-.41*load.blend,.75),0,[0,0],distance,false,squat,undefined,feet);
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
const dock=-7.53,run=5.55,destination=-5.55;
const slots=[[.30,.282],[-.30,.282],[-.30,-.282],[.30,-.282]];
// A short acceleration and braking ramp with a constant-speed middle.
function travel(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))),d=.16;
  if(u<d)return u*u/(2*d*(1-d));
  if(u>1-d)return 1-(1-u)*(1-u)/(2*d*(1-d));
  return (u-d/2)/(1-d);
}

const truckX=t=>dock-4.24*(1-travel(t,0,2.52)+travel(t,30.5,33.5));
const half=Math.PI/2;
// Stand clear of the lower conveyor side rail and the cable channel.
const belt=dock-destination,standOff=.776;
// The rear stacks have a longer lateral carry. Start the second lift
// earlier and use the full available travel time before each handoff.
const carries=[[5.62,7.13,6,0],[10.98,13.13,8,0],[17.40,19.15,7,0],[23.62,25.13,6,1]];
const picks=[4.98,10.34,16.98,22.98];
function stackMotion(t,i){
  const [a,b]=carries[i],pick=picks[i],end=handoffs[i];
  const across=travel(t,a,b),lift=ramp(t,pick,a),lower=ramp(t,b,end-.57);
  const hold=ramp(t,pick-.38,pick)-ramp(t,end-.57,end-.31);
  return {across,lift,lower,hold,y:.157+.695*lift-.192*lower};
}
// Walk through the free aisle between the pallet and the conveyor to
// reach the rear pair. The operator never reaches through a nearer stack.
const waypoints=[
  [2.52,1.746,0,-half],[3.25,1.64,-.97,-2.57],
  [4.13,.18,-.86,-.87],[4.60,-.30,-.886,0],[carries[0][0],-.30,-.886,0],[carries[0][1],belt,-standOff,0],
  [7.69,belt,-standOff,0],[9.69,.30,-.886,0],[carries[1][0],.30,-.886,0],[carries[1][1],belt,-standOff,0],
  [13.69,belt,-standOff,0],[14.57,-1.13,-.88,1.23],
  [15.46,-1.07,.84,.45],
  [16.54,.30,.886,Math.PI],[carries[2][0],.30,.886,Math.PI],[carries[2][1],belt,standOff,Math.PI],[19.69,belt,standOff,Math.PI],
  [21.69,-.30,.886,Math.PI],[carries[3][0],-.30,.886,Math.PI],[carries[3][1],belt,standOff,Math.PI],[25.69,belt,standOff,Math.PI],
  [26.29,belt,.886,half],[28.69,1.746,.886,half],
  [29.27,1.746,.53,Math.PI],[29.80,1.746,0,3*half]
];
function route(t){
  const inboundX=truckX(t);
  const i=picks.reduce((n,pick,j)=>t>=pick-.38?j:n,0);
  const {across,lift,lower,hold,y}=stackMotion(t,i);
  const release=ramp(t,2.52,2.80)-ramp(t,29.8,30.1);
  let walkX=1.746,walkZ=0,yaw=-half;
  for(let k=1;k<waypoints.length;k++){
    const [a,x,z,alpha]=waypoints[k-1],[b,x1,z1,beta]=waypoints[k];
    const f=travel(t,a,b);
    walkX=x+(x1-x)*f;walkZ=z+(z1-z)*f;
    yaw=alpha+(beta-alpha)*ramp(t,a,b);
    if(t<=b)break;
  }
  // Soften the knees in turns and on the widest sidestep.
  const bend=(a,b,h)=>h*ramp(t,a,a+.18)*(1-ramp(t,b-.18,b));
  const squat=hold*(.414*(1-lift)+.15*lower)
    +bend(2.52,4.60,.05)+bend(13.69,16.54,.065)+bend(carries[2][0],carries[2][1],.038)
    +bend(19.69,20.36,.018);
  const distance=dock-inboundX+walkX+walkZ;

  // Match the stack in the operator frame, 25 mm short of its centre.
  const reach=Math.abs(walkZ)-.41-Math.abs(slots[i][1])*(1-across)-.025;
  return {walkX,walkZ,yaw,distance,release,squat,load:{blend:hold,y:y+.117,z:reach}};
}

// Stacks are carried sideways. Use the same hip path for the gait and the
// upper body. Space the turning steps across the whole return to the tiller.
function footprint(t){
  const {walkX,walkZ,yaw}=route(t);
  const wide=.033*(ramp(t,16.22,16.54)-ramp(t,carries[2][1],19.69));
  return {x:walkX-truckX(t),z:walkZ,yaw,
    width:.135+.105*Math.abs(Math.cos(yaw))+wide,offset:-.025};
}

export function createAutoTruck(scene,m){
  const root=mount(scene,new Group()),inbound=mount(root,new Group()),outbound=mount(root,new Group(),-3,0,1.3);
  inbound.rotation.y=Math.PI;
  outbound.rotation.y=-Math.PI/2;
  const delivery=createPalletTruck(inbound,m,{custom:true,unloadByHand:true});
  const steps=planFeet(footprint,[
    [0,2.52,9],[2.52,4.60,8],
    carries[0],[7.69,9.69,8,1],carries[1],
    [13.69,16.54,11,1],
    carries[2],[19.69,21.69,6],carries[3],
    [25.69,29.80,16,0],[30.5,33.5,9]
  ]);
  for(const [i,name] of ['left foot','right foot'].entries()){
    delivery.driver.getObjectByName(name).name='Magazin Schuh '+i;
  }
  const collection=createPalletTruck(outbound,m,{custom:true,sideEntry:true});
  const rider=riderStation(collection,m);
  const skid=mount(inbound,pallet(m));
  return t=>{
    root.visible=t!==null;
    if(t===null)return null;
    inbound.visible=t<=33.5;
    outbound.visible=t>=65&&t<=81;
    const inboundX=truckX(t);
    const platform=.08*(1-ramp(t,2.52,3.10)+ramp(t,30.1,30.5));
    skid.position.set(-inboundX,platform,0);
    delivery.move(-inboundX,platform+.0245);

    const stacks=slots.map(([sx,sz],i)=>{
      const {across,lift,y}=stackMotion(t,i);
      const x=inboundX+sx;
      return [x+(destination-x)*across,y+platform*(1-lift),sz*(1-across)];
    });
    const {walkX,walkZ,yaw,distance,release,load,squat}=route(t);
    operator(delivery,walkX,walkZ,yaw,distance,1-release,load,squat,steps(t));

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
