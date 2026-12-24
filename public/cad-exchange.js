import {Group} from './vendor/three.module.js';
import {pallet} from './cad-components.js';
import {V,mount,ramp} from './cad-cart.js';
import {createPalletTruck} from './cad-pallet-truck.js';

// Four-way side loader. Keep the forks parallel with the slots when
// traversing the dispatch lane or shifting the empty pallet one bay.
export function createExchange(g,m){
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
  const z=2.65,offstage=6.45,stroke=offstage-z,aisle=1.19;
  // The truck stops 35 mm short of pallet centre to keep the fork tips
  // outside the operators' work zone. The side-entry deck underside is at
  // 127.5 mm. During insertion, forks fit above skids and below the deck.
  const clearance=.025,contact=.0495,high=.08;
  const full=V(),empty=V(),fresh=V();
  function update(t){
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
    const collect=travel(56.56,58.74);
    const release=step(58.74,59.02);
    const returnLane=travel(59.64,60.34);
    const back=travel(60.34,62.12);
    const shift=travel(62.47,63.69);
    const depart=travel(64.12,65.5);
    full.set(0,high*(step(56.25,56.56)-release),z+stroke*collect);
    fresh.set(3.2,high*drop,z+stroke*arrive);
    empty.set(1.6*(1-shift),high*(step(62.23,62.47)-step(63.69,64)),z);
    for(const [key,p] of Object.entries({full,empty,fresh}))bases[key].position.copy(p);

    // Empty forks first clear the near pallet edge. At the far end, the
    // truck does the same before returning down the unoccupied middle lane.
    const front=aisle*(step(53.12,53.84)-step(55.44,56.14));
    const rear=aisle*(step(59.12,59.64)-back);
    const along=stroke*(arrive+collect-back)+front+rear+1.97*depart;
    const across=3.2*(1-pass)+1.6*(returnLane-shift);
    const engaged=1-step(53,53.12)+step(56.14,56.25)-step(59.02,59.12)
      +step(62.12,62.23)-step(64,64.12);
    const load=t<53.12?fresh.y:t<59.12?full.y:empty.y;
    frame.position.set(across,0,z+.035);
    truck.move(along,clearance+(contact-clearance)*engaged+load);
    // Rotate each wheel carrier for transverse travel only. The driver
    // keeps facing the handle and side-steps with the machine.
    const cross=step(53.73,53.84)-step(55.44,55.56)
      +step(59.53,59.64)-step(60.34,60.45)
      +step(62.32,62.47)-step(63.69,63.84);
    const distance=stroke-along+3.2*pass+1.6*(returnLane+shift);
    for(const {pivot,axle,radius} of pivots){
      pivot.rotation.y=cross*Math.PI/2;
      axle.rotation.z=(distance-3.2*returnLane)/radius;
    }
    const lateral=3.2*pass-1.6*returnLane+1.6*shift;
    // At a sideways move the driver steps along local X. Compensate for
    // torso translation in the shared technician pose to keep both palms
    // on the tiller throughout the move.
    const side=cross>.5,offset=side?lateral:0;
    truck.driver.position.z=-offset;
    truck.pose(V(offset-.181,1.046,.046),V(offset+.181,1.046,.046),V(offset,1.034,.75),
      offset/.98,[0,0],side?undefined:distance,side);
    return {full,empty,fresh};
  }
  update(0);
  return update;
}
