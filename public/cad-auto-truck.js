import {pickupOffset,HANDOFFS as handoffs} from './cad-timeline.js';
import {Group} from './vendor/three.module.js';
import {box,chamferBox,pallet} from './cad-components.js';
import {mount,V,ramp,rod} from './cad-cart.js';
import {createPalletTruck} from './cad-pallet-truck.js';

// The operator's hip is the pivot. Walking around the tiller leaves the
// truck stationary and keeps both hands in local technician coordinates.
function operator({driver,pose},x,z,yaw,distance,grip,load,squat,lateral){
  driver.rotation.y=yaw;
  driver.position.set(x+.41*Math.sin(yaw),0,z+.41*Math.cos(yaw));
  const hands=[-1,1].map(s=>V(s*.252,.697,-.29+s*.12*Math.sin(distance*Math.PI*2/.72))
    .lerp(V(s*.181,1.046,.046),grip)
    .lerp(V(s*.285,load.y,load.z),load.blend));
  pose(...hands,V(0,1.25-.41*load.blend,.75),0,[0,0],distance,false,squat,lateral);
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

const truckX=t=>dock-4.24*(1-travel(t,0,2.52)+travel(t,28.64,31));
const half=Math.PI/2;
const belt=dock-destination;
// Walk through the free aisle between the pallet and the conveyor to
// reach the rear pair. The operator never reaches through a nearer stack.
const waypoints=[
  [2.52,1.746,0,-half],[2.91,1.746,-.086,-Math.PI],
  [3.42,1.734,-.886,-half],[4.62,-.30,-.886,0],[5.64,-.30,-.886,0],[7.13,belt,-.64,0],
  [7.6,belt,-.64,0],[9.53,.30,-.886,0],[11.64,.30,-.886,0],[13.13,belt,-.64,0],
  [13.56,belt,-.64,0],[14.12,-1.47,-.87,half],
  [14.44,-1.075,-.886,0],[15.48,-1.075,.886,0],
  [16.54,.30,.886,Math.PI],[17.64,.30,.886,Math.PI],[19.13,belt,.64,Math.PI],[19.59,belt,.64,Math.PI],
  [21.37,-.30,.886,Math.PI],[23.64,-.30,.886,Math.PI],[25.13,belt,.64,Math.PI],[25.56,belt,.64,Math.PI],
  [25.92,belt,.881,half],[27.74,1.746,.886,half],
  [28.33,1.746,.06,-half],[28.64,1.746,0,-half]
];
function route(t){
  const inboundX=truckX(t);
  const i=handoffs.reduce((n,end,j)=>t>=end-4?j:n,0);
  const u=t-handoffs[i],[sx,sz]=slots[i],side=Math.sign(sz);
  const across=travel(u,-2.36,-.87);
  const lift=ramp(u,-3.02,-2.36),lower=ramp(u,-.87,-.57);
  const release=ramp(t,2.52,2.80)-ramp(t,28.34,28.64);
  const hold=ramp(u,-3.4,-3.02)-ramp(u,-.57,-.31);
  const liftY=.157+.695*lift-.192*lower;
  let walkX=1.746,walkZ=0,yaw=-half;
  if(u>=-3.36&&u<=-.44){
    walkX=-sx+(belt+sx)*across;
    walkZ=-side*(.886-.246*across);
    yaw=i<2?0:Math.PI;
  }else{
    for(let k=1;k<waypoints.length;k++){
      const [a,x,z,alpha]=waypoints[k-1],[b,x1,z1,beta]=waypoints[k];
      const f=travel(t,a,b);
      walkX=x+(x1-x)*f;walkZ=z+(z1-z)*f;
      yaw=alpha+(beta-alpha)*ramp(t,a,b);
      if(t<=b)break;
    }
  }
  const squat=hold*(.414*(1-lift)+.079*lower);
  const distance=dock-inboundX+walkX+walkZ;
  const lateral=side*walkX;
  return {walkX,walkZ,yaw,distance,release,lateral,hip:V(walkX-inboundX,0,walkZ),
    hold,squat,load:{blend:hold,y:liftY+.117,z:.169+.042*across}};
}

// Lay out alternating footprints in aisle coordinates. Each support foot
// stays fixed as the hips move over it. At a stop, both feet finish planted.
// Keyed steps also make a seek or backward scrub identical to playback.
function plantedLegs(driver){
  const paths=[
    [0,2.52,15],[2.52,2.91,3],[2.91,3.42,5],[3.42,4.62,10],
    [5.64,7.13,10],[7.60,9.53,14],[11.64,13.13,14],
    [13.56,14.12,5],[14.12,14.44,4],[14.44,15.48,6],[15.48,16.54,10],
    [17.64,19.13,14],[19.59,21.37,10],[23.64,25.13,10],
    [25.56,25.92,3],[25.92,27.74,12],[27.74,28.33,6],[28.33,28.64,3],
    [28.64,31,15]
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
      const width=.169+.044*Math.abs(Math.cos(yaw));
      const position=hip.add(V(s*width,0,-.025).applyAxisAngle(up,yaw));
      return {position,yaw};
    }
    const steps=[];
    for(const [a,b,n] of paths){
      const period=(b-a)/n;
      const lead=[9.53,19.13,25.13,3.42,28.33].includes(b)?1:0;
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
      const pole=V(s*(.15+1.9*ramp(.858-torso.position.y,0,.30)),0,1);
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
  const delivery=createPalletTruck(inbound,m,{custom:true,unloadByHand:true});
  const plant=plantedLegs(delivery.driver);
  const collection=createPalletTruck(outbound,m,{custom:true,sideEntry:true});
  const rider=riderStation(collection,m);
  const skid=mount(inbound,pallet(m));
  return t=>{
    root.visible=t!==null;
    if(t===null)return null;
    inbound.visible=t<=31;
    outbound.visible=t>=65&&t<=81;
    const inboundX=truckX(t);
    const platform=.08*(1-ramp(t,2.52,3.10)+ramp(t,28.18,28.64));
    skid.position.set(-inboundX,platform,0);
    delivery.move(-inboundX,platform+.0245);

    const stacks=handoffs.map((end,i)=>{
      const u=t-end,[sx,sz]=slots[i];
      const across=travel(u,-2.36,-.87);
      const raised=ramp(u,-3.02,-2.36),down=ramp(u,-.87,-.57);
      const x=inboundX+sx;
      return [x+(destination-x)*across,.157+platform*(1-raised)+.695*raised-.192*down,sz*(1-across)];
    });
    const {walkX,walkZ,yaw,distance,release,lateral,load,squat}=route(t);
    operator(delivery,walkX,walkZ,yaw,distance,1-release,load,squat,lateral);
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
