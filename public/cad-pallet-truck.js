import {Group} from './vendor/three.module.js';
import {box,chamferBox,fastener} from './cad-components.js';
import {mount,rod,technician,V,ramp} from './cad-cart.js';

// Electric walk-behind pallet truck. Local origin is the centre of the pallet.
// The two fork lanes lie between the three longitudinal skids, so the load
// rollers can stay on the floor when the lift frame rises.
export function createPalletTruck(g,m,{sideEntry=false,custom=false,unloadByHand=false}={}){
  const truck=mount(g,new Group()),lift=mount(truck,new Group());
  const driver=mount(truck,new Group(),1.336,0,0);
  driver.rotation.y=-Math.PI/2;
  const pose=technician(driver,m,!unloadByHand,0x395e63);
  const wheels=[],links=[];
  function wheel(x,z,r,w){
    const axle=mount(truck,new Group(),x,r,z);
    wheels.push({axle,r});
    rod(axle,m.rubber,V(0,0,-w),V(0,0,w),r);
    rod(axle,m.satin,V(0,0,-w-.001),V(0,0,w+.001),r*.62);
    rod(axle,m.dark,V(0,0,-w-.003),V(0,0,w+.003),r*.25);
    for(const s of [-1,1])box(axle,m.black,0,.43*r,s*(w+.002),r*.15,r*.23,.002);
  }
  for(const s of [-1,1]){
    const z=s*(sideEntry?.237:.202);
    chamferBox(lift,m.amber,.093,.05,z,1.31,.052,.144,.009);
    for(const x of [-.47,0,.47])box(lift,m.dark,x,.077,z,.153,.002,.123);
    // Side pickup uses a cantilevered, counterweighted truck. Load rollers
    // would otherwise run through the three bottom runners of the pallet.
    if(!sideEntry)for(const dz of [-.059,.059]){
      box(lift,m.steel,.157,.028,z+dz,1.026,.018,.012);
      const side=z+dz;
      const link=rod(truck,m.zinc,V(-.44,.032,side),V(-.32,.055,side),.012);
      links.push(h=>link(V(-.44,.032,side),V(-.32,.055+h,side)));
    }
    if(sideEntry){
      wheel(.683,s*.251,.086,.041);
      chamferBox(truck,m.dark,.996,.313,s*.322,.32,.334,.084,.026);
      box(truck,m.amber,.996,.379,s*.366,.246,.035,.005);
    }else for(const x of [-.48,-.4])wheel(x,z,.032,.048);
    chamferBox(lift,m.amber,.713,.195,z,.128,.31,.141,.014);
    fastener(lift,m,.713,.35,z,.018);
    wheel(.91,s*.218,.061,.031);
    box(truck,m.dark,.91,.136,s*.218,.138,.047,.093);
  }
  wheel(.98,0,.105,.068);
  chamferBox(truck,m.navy,.935,.29,0,.334,.312,.57,.047);
  chamferBox(truck,m.amber,.922,.47,0,.313,.272,.553,.027);
  chamferBox(truck,m.black,.921,.611,0,.319,.047,.555,.019);
  for(const s of [-1,1]){
    const z=s*.278;
    for(let i=0;i<7;i++)box(truck,m.dark,.918,.41+.018*i,z,.191,.007,.004);
    box(truck,m.bright,.952,.559,z,.204,.023,.005);
    box(truck,m.red,.886,.559,z+s*.003,.043,.023,.003);
    for(const x of [.81,1.03])fastener(truck,m,x,.365,z,.009,'z');
  }
  rod(truck,m.red,V(.87,.628,.163),V(.87,.67,.163),.033);
  rod(truck,m.steel,V(.855,.628,-.16),V(.855,.647,-.16),.026);
  rod(truck,m.rubber,V(1.019,.498,-.073),V(1.019,.498,.073),.074);
  rod(truck,m.steel,V(1.019,.5,0),V(1.286,1.039,0),.032);
  rod(truck,m.dark,V(1.061,.581,0),V(1.166,.795,0),.046);
  chamferBox(truck,m.navy,1.292,1.04,0,.107,.116,.153,.024);
  box(truck,m.display,1.298,1.101,0,.072,.005,.107);
  rod(truck,m.red,V(1.343,1.042,0),V(1.363,1.042,0),.039);
  for(const s of [-1,1]){
    rod(truck,m.rubber,V(1.29,1.04,s*.07),V(1.29,1.04,s*.241),.021);
    rod(truck,m.amber,V(1.29,1.04,s*.075),V(1.29,1.04,s*.119),.031);
    rod(truck,m.dark,V(1.29,1.04,s*.242),V(1.217,.941,s*.242),.014);
    rod(truck,m.dark,V(1.217,.941,s*.242),V(1.241,.976,s*.043),.014);
  }
  if(custom)return {driver,pose,move(x,h){
    truck.position.x=x;
    lift.position.y=h;
    links.forEach(f=>f(h));
    wheels.forEach(({axle,r})=>axle.rotation.z=-x/r);
  }};
  const dock=2.95,run=8.5-dock,z=2.45;
  function update(t){
    const arrival=1-ramp(t,0,4),departure=ramp(t,55,60);
    const empty=ramp(t,5,10)-ramp(t,49,54);
    const x=dock+run*(arrival+empty+departure);
    const y=.08*(1-ramp(t,4,4.76)+ramp(t,54.24,55));
    // Take up the 24.5 mm clearance to the underside of the cross boards
    // before lifting, and release it only after the pallet has landed.
    lift.position.y=y+.0245*(1-ramp(t,4.76,5)+ramp(t,54,54.24));
    links.forEach(f=>f(lift.position.y));
    truck.position.set(x,0,z);
    truck.visible=t<10||t>=49;
    wheels.forEach(({axle,r})=>axle.rotation.z=(dock-x)/r);
    pose(V(-.181,1.046,.046),V(.181,1.046,.046),V(0,1.034,.75),0,[0,0],dock-x);
    return [dock+run*(arrival+departure),y,z];
  }
  update(0);
  return update;
}
