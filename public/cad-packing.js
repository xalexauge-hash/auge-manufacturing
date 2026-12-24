import {Group} from './vendor/three.module.js';
import {crate,pallet,housingPart} from './cad-components.js';
import {V,mount,ramp,technician} from './cad-cart.js';
import {createLine} from './cad-pack-line.js';
import {createPalletTruck} from './cad-pallet-truck.js';

// One handler works from the aisle side. The three operators pick from
// the opposite side. Times are absolute to support seeking in either direction.
const jobs=[
  // lane, empty pickup, delivery, loaded pickup, stack, column, layer
  [2,5,7.36,42.05,44.82,-1,0],
  [1,8.69,11.52,37.84,40.36,1,1],
  [0,13.36,17.95,27.87,31.66,1,0],
  [0,32.44,36.5,47.04,51.25,-1,1]
];
const station=lane=>V((lane-1)*1.42,.88,.48);
const dock=V(2.95,0,2.45);
const facing=p=>p.z<1?-Math.PI:0;
const reach=.642;
const stance=p=>V(p.x,0,p.z-Math.cos(facing(p))*reach);
// Trapezoidal velocity keeps long walks at a steady cadence.
function travel(t,a,b){
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))),r=.12;
  return (u<r?u*u/(2*r):u>1-r?1-r-(1-u)**2/(2*r):u-r/2)/(1-r);
}
function carry(t,from,to,start,end){
  const u=Math.max(0,Math.min(1,(t-start)/(end-start)));
  const loaded=from.z<1;
  const center=stance(from).lerp(stance(to),travel(t,start+.29,end-.29));
  const yaw=facing(from)-Math.PI/2*(ramp(u,.11,.34)+ramp(u,.66,.89));
  const cross=ramp(u,.075,.22)-ramp(u,.78,.925);
  center.z+=(1.46-center.z)*cross;
  const load=center.clone().add(V(Math.sin(yaw)*reach,0,Math.cos(yaw)*reach));
  const lift=loaded?.995:1.034;
  load.y=from.y+(lift-from.y)*ramp(t,start,start+.39)+(to.y-lift)*ramp(t,end-.39,end);
  return {center,yaw,load};
}
function positionAt(t,from,to,start,end){
  return carry(t,from,to,start,end).load;
}
export function createPacking(g,m,view){
  const line=createLine(g,m),truck=createPalletTruck(g,m);
  const skid=mount(g,pallet(m));
  const person=mount(g,new Group()),pose=technician(person,m);
  person.name='Kistenbereitstellung';
  const boxes=jobs.map(([lane,pick,place,collect,stack,col,level],id)=>{
    const c=crate(m);mount(g,c.group);c.group.name='Faltkiste '+(id+1);
    const cargo=Array.from({length:4},(_,j)=>{
      const part=mount(c.group,housingPart(m),j%2?.1:-.1,.04,j<2?.075:-.075);
      part.name='Gehäuse '+(j+1);part.scale.setScalar(.65);return part;
    });
    const empty=V(-.29,.157+.104*(3-id),-.22),full=V(col*.29,.157+.348*level,-.22);
    return {...c,cargo,lane,pick,place,collect,stack,empty,full};
  });
  const moves=boxes.flatMap(c=>[
    [c,c.pick,c.place,c.empty.clone().add(dock),station(c.lane)],
    [c,c.collect,c.stack,station(c.lane),c.full.clone().add(dock)]
  ]).sort((a,b)=>a[1]-b[1]);
  // The carrier faces each pickup and then turns in the aisle, carrying
  // the box at waist height. A straight approach keeps the rim off the bench.
  function worker(t){
    const index=moves.findIndex(([,a,b])=>t<=b+.22);
    const i=index<0?moves.length-1:index;
    const [c,start,end,from,to]=moves[i];
    const previous=i?moves[i-1][4]:V(1.81,.45,2.1);
    const prevEnd=i?moves[i-1][2]:3.22;
    const turn=travel(t,prevEnd+.22,start-.14);
    const destination=facing(from);
    const prevYaw=facing(previous);
    let {center,yaw,load}=carry(t,from,to,start,end);
    if(t<start){
      center=stance(previous).lerp(stance(from),turn);
      yaw=prevYaw===destination?destination:prevYaw+Math.PI*turn;
    }
    const leave=ramp(t,51.5,53.42);
    center.x-=leave*1.35;
    center.z-=leave*.16;
    yaw-=Math.PI*.5*leave;
    // The local torso sits 410 mm behind the pose origin.
    person.position.set(center.x+.41*Math.sin(yaw),0,center.z+.41*Math.cos(yaw));
    person.rotation.y=yaw;
    for(const box of boxes){
      const emptyTurn=carry(t,box.empty.clone().add(dock),station(box.lane),box.pick,box.place);
      const fullTurn=carry(t,station(box.lane),box.full.clone().add(dock),box.collect,box.stack);
      box.group.rotation.y=Math.PI+(t<box.place?emptyTurn:fullTurn).yaw;
    }
    const holding=ramp(t,start-.29,start)-ramp(t,end,end+.22);
    const height=load.y+.064+.232*c.fold;
    const squat=Math.min(.46,Math.max(0,1.02-height)*.75)*holding;
    const hands=[-1,1].map(s=>V(s*.268,.928,-.21).lerp(V(s*.296,height,reach-.41),holding));
    const stride=.72*Math.round(stance(previous).distanceTo(stance(from))/.72)*turn+
      .72*Math.round(stance(from).distanceTo(stance(to))/.72)*travel(t,start+.29,end-.29)+1.44*leave;
    pose(...hands,V(0,1.05,.64),0,[.1,.1],stride,false,squat);
  }
  return t=>{
    line(t);skid.position.set(...truck(t));
    let fullCount=0;
    boxes.forEach((c,id)=>{
      const {lane,pick,place,collect,stack,empty,full}=c;
      const origin=empty.clone().add(skid.position),finish=full.clone().add(skid.position);
      const bench=station(lane);
      const pos=t<pick?origin:t<place?positionAt(t,origin,bench,pick,place):
        t<collect?bench:t<stack?positionAt(t,bench,finish,collect,stack):finish;
      c.group.position.copy(pos);
      c.fold=ramp(t,pick+.27,pick+(place-pick)*.74);
      c.setFold(c.fold);
      c.cargo.forEach((item,j)=>item.visible=t>=(id===3?39+j*2.4:20+(lane+3*j)*.8));
      if(t>=stack)fullCount++;
    });
    worker(t);
    const eye=V(7.5,6.34,9.3),target=V(2,1,-.28);
    function shot(a,b,x,y){
      const blend=ramp(t,a,b);eye.lerp(V(...x),blend);target.lerp(V(...y),blend);
    }
    shot(2.5,6,[4.96,4.6,6.87],[.65,.96,.78]);
    shot(7.2,10,[2.8,5.7,4.85],[-.27,.85,-2.14]);
    shot(13.6,17,[-2.2,4.2,5.6],[0,1,.05]);
    shot(25,28,[2.43,4.63,7.86],[.8,1,1.1]);
    shot(36,39,[-2.31,4.52,6.55],[.55,1,1.1]);
    shot(45,48,[.56,3.54,6.45],[1.28,.9,1.43]);
    shot(50,54,[5.82,3.53,7.3],[3.32,.82,2.1]);
    const follow=4.83*ramp(t,55,60);eye.x+=follow;target.x+=follow;
    view.camera.copy(eye);view.target.copy(target);
    return t<5?'Faltkisten auf Palette anliefern':t<9?'Kisten aufrichten und bereitstellen':
      t<16?'Gehäuse kennzeichnen und auf drei Bahnen verteilen':t<28?'Drei Packplätze · Teile im kurzen Takt abnehmen':
      t<37?'Volle Kiste palettieren und nächste Kiste bereitstellen':t<51?fullCount+' / 4 Kisten palettiert':
      t<55?'Vier volle Kisten · Palette aufnehmen':'Fertig verpackte Charge abtransportieren';
  };
}
