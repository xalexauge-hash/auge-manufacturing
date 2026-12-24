import * as T from './vendor/three.module.js';
import {chamferBox} from './cad-components.js';

export const dockZ=2.02, outsideZ=3.50;
const levels=[.62,.91,1.20,1.49], stroke=.68, wheelRadius=.075;
export const rackX=id=>id==='dose'?2.70:1.86;
export function rackSlot(id,side,i,z,draw){
  return new T.Vector3(side*rackX(id),levels[i],z-draw*stroke);
}

const cube=new T.BoxGeometry();
const drum=new T.CylinderGeometry(1,1,1,32).rotateZ(Math.PI/2);
const finish=new T.MeshStandardMaterial({metalness:.37,roughness:.43});
const matrix=new T.Matrix4();

function node(parent,name,x=0,y=0,z=0){
  const group=new T.Group();
  group.name=name;
  group.position.set(x,y,z);
  parent.add(group);
  return group;
}

// Keep each rigid assembly to one draw per profile, independently of colour.
function batch(parent,profile=cube,material=finish){
  const parts=[];
  return {
    add:(m,x,y,z,w,h,d)=>parts.push([m.color,x,y,z,w,h,d]),
    build(){
      const mesh=new T.InstancedMesh(profile,material,parts.length);
      parts.forEach(([color,x,y,z,w,h,d],i)=>{
        mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
        mesh.setColorAt(i,color);
      });
      mesh.castShadow=mesh.receiveShadow=true;
      parent.add(mesh);
    }
  };
}

export function createRack(parent,m,id,side){
  const group=node(parent,'rack '+side,side*rackX(id));
  const dock=node(group,'rack dock',0,0,dockZ);
  const cart=node(group,'rack cart',0,0,dockZ);
  const frame=batch(cart), rolls=batch(cart,drum), cradle=batch(dock);
  const wheels=[], locks=[], shelves=[];
  const accent=side<0?m.navy:m.crate;
  const drive=chamferBox(cart,accent,0,.24,0,.666,.16,.52,.025);
  drive.name='rack drive';
  chamferBox(cart,m.dark,0,.35,0,.48,.06,.432,.014).name='rack battery';
  frame.add(m.aluminum,0,.323,0,.696,.016,.518);
  frame.add(m.amber,0,.237,.261,.59,.021,.005);
  for(let n=-4;n<=4;n++)frame.add(m.black,n*.036,.279,.261,.022,.018,.004);
  for(const s of [-1,1]){
    // Narrow fixed end stops meet the flat front face of the battery drive.
    cradle.add(m.steel,s*.34,.016,-.263,.126,.032,.014);
    cradle.add(m.dark,s*.304,.131,-.265,.04,.209,.01);
    cradle.add(m.amber,s*.408,.002,.776,.028,.004,1.04);
    // Two floor-mounted bolts enter matching forked receivers on the drive.
    cradle.add(m.steel,s*.423,.015,.013,.126,.03,.508);
    cradle.add(m.dark,s*.423,.112,.129,.092,.164,.132);
    cradle.add(m.amber,s*.423,.23,.129,.092,.072,.132);
    cradle.add(m.steel,s*.423,.283,.129,.092,.034,.132);
    const bolt=node(dock,'rack lock '+s,s*.45,.23,.129);
    chamferBox(bolt,m.bright,0,0,0,.144,.045,.066,.005);
    chamferBox(bolt,m.amber,s*.082,0,0,.024,.062,.088,.004);
    locks.push({bolt,s});
    for(const d of [-1,1])frame.add(m.steel,s*.346,.23,.129+d*.048,.026,.072,.022);
    for(const d of [-1,1]){
      const x=s*.279,z=d*.174;
      // The tyre has rotational symmetry. The hub, spoke and index turn
      // around its X axis, leaving the contact envelope fixed on the floor.
      rolls.add(m.rubber,x,wheelRadius,z,.064,wheelRadius,wheelRadius);
      rolls.add(m.steel,x,wheelRadius,z,.071,.052,.052);
      rolls.add(m.dark,s*.2,wheelRadius,z,.095,.044,.044);
      frame.add(m.steel,s*.2,.125,z,.069,.083,.051);
      const wheel=node(cart,'rack wheel '+wheels.length,x,wheelRadius,z);
      const hub=batch(wheel);
      hub.add(m.satin,s*.038,0,0,.007,.062,.062);
      hub.add(m.dark,s*.043,0,0,.006,.029,.029);
      hub.add(m.amber,s*.044,.027,0,.008,.017,.008);
      hub.build();
      wheels.push(wheel);
      const post=s*.33;
      frame.add(m.aluminum,post,1,d*.233,.036,1.344,.036);
      frame.add(m.dark,post+s*.0185,1,d*.233,.002,1.321,.008);
      frame.add(accent,post,1.675,d*.233,.037,.006,.037);
    }
    frame.add(accent,s*.33,1.646,0,.034,.042,.435);
    frame.add(m.steel,s*.33,1.115,.293,.028,.028,.088);
  }
  rolls.add(m.steel,0,1.115,.337,.685,.017,.017);
  rolls.add(m.rubber,0,1.115,.337,.46,.022,.022);
  frame.add(accent,0,1.646,.233,.627,.042,.031);
  frame.add(m.amber,0,1.646,.249,.18,.012,.003);
  const lamp=chamferBox(cart,m.amber,0,.195,.262,.174,.017,.008,.003);
  lamp.name='rack drive light';

  levels.forEach((y,i)=>{
    const slide=node(cart,'rack slide '+i,0,y);
    const tray=node(cart,'rack tray '+i,0,y);
    const guide=batch(slide), bed=batch(tray);
    // The middle rail travels half the stroke. At full extension its
    // overlap is 140 mm with the fixed rail and 100 mm with the bed rail.
    for(const s of [-1,1]){
      frame.add(m.steel,s*.302,y-.023,0,.02,.046,.48);
      guide.add(m.bright,s*.284,-.022,0,.016,.038,.48);
      bed.add(m.satin,s*.268,-.019,0,.016,.033,.4);
      bed.add(accent,0,-.013,s*.196,.52,.026,.008);
      bed.add(m.plastic,0,.006,s*(id==='dose'?.166:.11),id==='dose'?.32:.20,.012,.016);
    }
    // Side-mounted actuator drives the intermediate rail below the shelf.
    frame.add(accent,side*.301,y-.066,.035,.038,.042,.38);
    frame.add(m.amber,side*.301,y-.066,.178,.04,.043,.021);
    guide.add(m.chrome,side*.295,-.065,0,.013,.014,.434);
    guide.add(m.steel,side*.2835,-.053,-.214,.015,.039,.014);
    bed.add(accent,0,-.021,0,.52,.021,.384);
    // A dark liner makes the pale lids distinct from the empty trays.
    bed.add(id==='dose'?m.rubber:m.aluminum,0,-.00525,0,.512,.0105,.384);
    bed.add(m.amber,0,-.013,.201,.094,.012,.003);
    guide.build();
    bed.build();
    shelves.push({slide,tray});
  });
  frame.build();
  rolls.build();
  cradle.build();
  return {group,cart,update(f){
    cart.position.z=f.z;
    for(const wheel of wheels)wheel.rotation.x=(f.z-dockZ)/wheelRadius;
    for(const {bolt,s} of locks)bolt.position.x=s*(.45-.045*f.lock);
    lamp.material=f.access?m.red:f.lock<1?m.amber:m.green;
    shelves.forEach(({slide,tray},i)=>{
      tray.position.z=f.side===side&&f.i===i?-stroke*f.draw:0;
      slide.position.z=tray.position.z/2;
    });
  }};
}
