import {Group} from './vendor/three.module.js';
import {pallet,chamferBox,box,fastener} from './cad-components.js';
import {V,mount,ramp,rod} from './cad-cart.js';
import {createPalletTruck} from './cad-pallet-truck.js';

// Only the roles rotate. The empty pallet never changes its floor position.
export const SLOTS=[-2,-.65,.70];
export function baysFor(round){
  const at=i=>SLOTS[(i+3-round%3)%3];
  return {fresh:at(0),empty:at(1),full:at(2)};
}

// A ride-on platform lets the operator steer a transverse move without
// having to walk sideways. It is fixed to the chassis, not the lifting mast.
function riderStation(chassis,m){
  const deck=mount(chassis,new Group());
  chamferBox(deck,m.navy,1.596,.085,0,1.034,.112,.72,.027);
  chamferBox(deck,m.rubber,1.702,.148,0,.739,.018,.667,.008);
  for(let i=0;i<15;i++)box(deck,m.dark,1.383+i*.045,.158,0,.014,.003,.611);
  for(const s of [-1,1]){
    const z=s*.343;
    chamferBox(deck,m.amber,1.742,.194,z,.713,.079,.031,.009);
    for(const x of [1.451,2.01]){
      rod(deck,m.navy,V(x,.206,z),V(x,1.025,z),.021);
      rod(deck,m.satin,V(x,.177,z),V(x,.277,z),.032);
      fastener(deck,m,x,.216,z+s*.032,.011,'z');
    }
    rod(deck,m.navy,V(1.451,.569,z),V(2.01,.569,z),.016);
    rod(deck,m.navy,V(1.451,1.023,z),V(2.01,1.023,z),.022);
    chamferBox(deck,m.rubber,1.821,1.03,z,.431,.082,.082,.017);
    box(deck,m.amber,1.62,.092,s*.362,.751,.022,.005);
  }
  rod(deck,m.navy,V(2.01,.943,-.343),V(2.01,.943,.343),.022);
  chamferBox(deck,m.rubber,1.972,.958,0,.092,.225,.566,.032);
}

// Four-way side loader. Keep the forks parallel with the slots when
// traversing the dispatch lane or shifting the empty pallet one bay.
export function createExchange(g,m){
  // The same four corner marks stay visible when the bay is vacant.
  for(const x of SLOTS)for(const sx of [-1,1])for(const sz of [-1,1]){
    box(g,m.amber,x+sx*.53,.004,2.65+sz*.55,.245,.006,.035);
    box(g,m.amber,x+sx*.635,.004,2.65+sz*.45,.035,.006,.22);
  }
  const bases={full:mount(g,pallet(m)),empty:mount(g,pallet(m)),fresh:mount(g,pallet(m))};
  const frame=mount(g,new Group());
  frame.rotation.y=-Math.PI/2;
  const truck=createPalletTruck(frame,m,{sideEntry:true,custom:true});
  // The custom truck frame contains only lift, driver and wheel assemblies
  // as direct groups. Add steering pivots while preserving the original axle
  // objects so the shared truck renderer can continue driving the wheels.
  const body=truck.driver.parent;
  const axles=body.children.filter(o=>o.isGroup&&o!==truck.driver&&o.position.y>0);
  const pivots=axles.map(axle=>{
    const pivot=mount(body,new Group());
    pivot.position.copy(axle.position);pivot.add(axle);axle.position.set(0,0,0);
    return {pivot,axle,radius:pivot.position.y};
  });
  riderStation(body,m);
  const deckHeight=.1595;
  truck.driver.position.y=deckHeight;
  // Palms stay on the original tiller in truck coordinates. The driver
  // looks toward the free aisle before moving across the dispatch bays.
  const stance=V(0,1.034-deckHeight,.75);
  const left=V(-.181,1.046-deckHeight,.046),right=V(.181,1.046-deckHeight,.046);
  const z=2.65,offstage=6.72,stroke=offstage-z,aisle=1.19;
  // The truck stops 35 mm short of pallet centre to keep the fork tips
  // outside the operators' work zone. The side-entry deck underside is at
  // 127.5 mm. During insertion, forks fit above skids and below the deck.
  const clearance=.025,contact=.0495,high=.08;
  const full=V(),empty=V(),fresh=V();
  function update(t,round=0){
    const bays=baysFor(round),traverse=bays.full-bays.fresh;
    const step=(a,b)=>ramp(t,a,b);
    // Brief acceleration ramps limit peak travel speed on the long runs.
    function travel(a,b){
      const u=Math.max(0,Math.min(1,(t-a)/(b-a))),d=.125;
      if(u<d)return u*u/(2*d*(1-d));
      if(u>1-d)return 1-(1-u)*(1-u)/(2*d*(1-d));
      return (u-d/2)/(1-d);
    }
    const arrive=1-travel(48,52.6),drop=1-step(52.6,53);
    const pass=travel(53.84,55.44);
    const collect=travel(56.56,61.4);
    full.set(bays.full,high*step(56.25,56.56),z+stroke*collect);
    fresh.set(bays.fresh,high*drop,z+stroke*arrive);
    empty.set(bays.empty,0,z);
    for(const [key,p] of Object.entries({full,empty,fresh})){
      bases[key].name='Palette '+key;
      bases[key].position.copy(p);
    }

    // Withdraw the forks before crossing to the outgoing load.
    const front=aisle*(step(53.12,53.84)-step(55.44,56.14));
    const along=stroke*(arrive+collect)+front;
    const across=bays.fresh+traverse*pass;
    const engaged=1-step(53,53.12)+step(56.14,56.25);
    frame.position.set(across,0,z+.035);
    truck.move(along,clearance+(contact-clearance)*engaged+fresh.y+full.y);
    const cross=step(53.73,53.84)-step(55.44,55.56);
    const distance=stroke-along-traverse*pass;
    for(const {pivot,axle,radius} of pivots){
      pivot.rotation.y=cross*Math.PI/2;
      axle.rotation.z=distance/radius;
    }
    stance.x=-Math.sign(traverse)*.49*(step(53.42,53.87)-step(55.17,55.65));
    truck.pose(left,right,stance);
    return {full,empty,fresh};
  }
  update(0);
  return update;
}
