import * as T from './vendor/three.module.js';

const v = (...p) => new T.Vector3(...p);
const ease = T.MathUtils.smoothstep;
const mix = T.MathUtils.lerp;
const blue = 0x18435b, fine = 0x51758b, flow = 0xc13e46, seal = 0x008578;
const paper = 0xadc4d2, tint = 0x739bb0;
const halfTurn = Math.PI;

// Separate the schematic from the shaded production model. Opaque face fills
// remove hidden edges on the drawing, including during the pick and place.
export function createDoseConcept(m) {
  const group = new T.Group();
  group.name = 'Dichtungsauftrag · Funktionsschema';
  // Centre the asymmetrical floor plan in the shared desk viewport.
  group.position.set(-.37,.42,-.32);
  group.scale.setScalar(.95);
  const cube = new T.BoxGeometry(), outline = new T.EdgesGeometry(cube);
  const materials = new Map();
  function ink(color, line = false) {
    const key = color + (line ? 0x1000000 : 0);
    if (!materials.has(key)) {
      const style = {color, toneMapped:false};
      materials.set(key, line ? new T.LineBasicMaterial(style) :
        new T.MeshBasicMaterial({...style, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1}));
    }
    return materials.get(key);
  }
  function add(parent, item, x=0, y=0, z=0) {
    parent.add(item);
    item.position.set(x,y,z);
    return item;
  }
  const layer = (parent,...p) => add(parent,new T.Group(),...p);
  function block(parent,x,y,z,w,h,d,fill=paper,edge=blue) {
    const body = add(parent,new T.Mesh(cube,ink(fill)),x,y,z);
    body.scale.set(w,h,d);
    if (edge) add(body,new T.LineSegments(outline,ink(edge,true)));
    return body;
  }
  function line(parent,points,color=fine) {
    const geometry = new T.BufferGeometry().setFromPoints(points.map(p=>v(...p)));
    return add(parent,new T.Line(geometry,ink(color,true)));
  }
  const dot = new T.SphereGeometry(1,16,10);
  function joint(parent,r,color=blue) {
    const ball = add(parent,new T.Mesh(dot,ink(color)));
    ball.scale.setScalar(r);
    return ball;
  }
  const belt = layer(group);
  block(belt,0,.865,0,5.76,.15,.64,tint);
  for (const z of [-.32,.32]) {
    block(belt,0,.895,z,5.76,.072,.036);
    for (const x of [-2.64,-.51,.51,2.64]) {
      block(belt,x,.395,z,.075,.79,.075,paper,fine);
      block(belt,x,.023,z,.152,.046,.15,tint,fine);
    }
  }
  for (const x of [-2.64,-.51,.51,2.64]) block(belt,x,.26,0,.058,.06,.64,tint,fine);
  for (const x of [-.512,.512]) {
    block(belt,x,.839,0,.112,.094,.97,tint);
    for (const z of [-.425,.425]) block(belt,x,1.3,z,.075,.83,.075);
  }
  const jaws = [-1,1].map(side=>{
    block(belt,0,.973,side*.286,.48,.066,.055);
    block(belt,0,1.006,side*.286,.16,.026,.067,blue);
    block(belt,0,1.74,side*.425,1.12,.08,.08);
    return block(belt,0,.968,0,.115,.045,.086,seal);
  });
  const bridge = layer(group);
  block(bridge,0,1.825,0,.096,.09,.96,tint);
  const slide = layer(bridge);
  block(slide,0,1.77,0,.18,.24,.14,blue);
  const head = layer(slide);
  block(head,0,.55,0,.058,.66,.058);
  block(head,0,.234,0,.128,.21,.128,tint);
  block(head,0,.148,0,.13,.044,.13,seal,null);
  add(head,new T.Mesh(new T.CylinderGeometry(.047,.009,.13,16),ink(blue)),0,.065,0);

  // The carrier remains on the conveyor while the robots handle only the lid.
  const carrier = layer(group,0,.94,0);
  block(carrier,0,.018,0,.47,.036,.399,blue);
  const lid = layer(group);
  block(lid,0,.01,0,.402,.02,.302,paper);
  const path = new T.Path();
  path.moveTo(0,.122);
  for (let i=0;i<4;i++) {
    const a=halfTurn*(.5-i*.5);
    path.absarc(i<2?.139:-.139,i===0||i===3?.089:-.089,.033,a,a-halfTurn/2,true);
  }
  path.lineTo(0,.122);
  const count=160;
  const curve = new T.Curve();
  curve.getPoint = t=>{
    const q=path.getPoint(t);
    return v(q.x,.023,q.y);
  };
  const trace = new T.TubeGeometry(curve,count,.009,8,false);
  const groove = new T.BufferGeometry().setFromPoints(curve.getSpacedPoints(count));
  add(lid,new T.Line(groove,ink(blue,true)));
  add(lid,new T.Mesh(trace,ink(seal)));

  // A linked plan detail makes the small groove readable on the CAD monitor.
  // The tool and both drawings share one arc-length parametrisation.
  const detail = layer(group);
  const sketch = layer(detail,.54,.54,1.44);
  sketch.rotation.set(1.11,.405,0,'YXZ');
  sketch.scale.setScalar(3.9);
  block(sketch,0,.009,0,.402,.02,.302,paper);
  add(sketch,new T.Line(groove,ink(blue,true)));
  add(sketch,new T.Mesh(trace,ink(seal)));
  const cursor = joint(sketch,.014,flow);
  const cross = layer(sketch);
  line(cross,[[-.03,0,0],[.03,0,0]],blue);
  line(cross,[[0,0,-.03],[0,0,.03]],blue);
  line(detail,[[0,1.004,.16],[0,1.004,.49],[.46,1.07,1.18]],blue);
  joint(detail,.025,seal).position.set(0,1.004,.16);

  const station = 2.48, pallet = 2.70, palletTop = .24, trayTop = .976;
  for (const sign of [-1,1]) {
    const table = layer(group,sign*pallet,0,1.56);
    block(table,0,palletTop-.035,0,.75,.07,.63);
    for (const x of [-.29,0,.29]) block(table,x,.085,0,.11,.17,.62,tint);
    // Load and discharge paths are references on the transfer plane.
    for (let i=0;i<3;i++) {
      const x=sign*(.64+i*.62);
      block(belt,x,.943,0,.5,.006,.02,flow,null);
      for (const side of [-1,1])
        block(belt,x+.21,.943,side*.034,.134,.006,.024,flow,null).rotation.y=side*.57;
    }
  }
  function handlingRobot(side) {
    const base=layer(group,side*3.46,0,.84);
    block(base,0,.49,0,.34,.98,.34,tint);
    block(base,0,.037,0,.46,.074,.46);
    block(base,0,1.085,0,.24,.21,.24);
    const shoulder=v(0,1.2,0), up=v(0,1,0), elbow=v(), wrist=v(), direction=v();
    joint(base,.139).position.copy(shoulder);
    const hinge=joint(base,.109), bearing=joint(base,.086);
    const length=.91;
    const upper=block(base,0,0,0,.138,length,.138);
    const lower=block(base,0,0,0,.104,length,.104);
    const gripper=layer(base);
    block(gripper,0,.158,0,.061,.14,.061,blue);
    block(gripper,0,.079,0,.266,.036,.096,tint);
    for(const x of [-.107,.107]) block(gripper,x,.04,0,.05,.04,.05,seal);
    function connect(body,a,b) {
      body.position.lerpVectors(a,b,.5);
      body.quaternion.setFromUnitVectors(up,direction.subVectors(b,a).normalize());
    }
    return (reach,height)=>{
      gripper.position.set(side*(mix(pallet,station,reach)-3.46),height,1.56*(1-reach)-.84);
      wrist.copy(gripper.position).y+=.223;
      const r=Math.hypot(wrist.x,wrist.z), dy=wrist.y-shoulder.y;
      const d=Math.hypot(r,dy);
      const k=Math.sqrt(length*length-d*d/4)/d;
      elbow.lerpVectors(shoulder,wrist,.5);
      elbow.x-=wrist.x*dy*k/r;
      elbow.z-=wrist.z*dy*k/r;
      elbow.y+=r*k;
      connect(upper,shoulder,elbow);
      connect(lower,elbow,wrist);
      hinge.position.copy(elbow);
      bearing.position.copy(wrist);
      return gripper.position.clone().add(base.position);
    };
  }
  const load=handlingRobot(-1), unload=handlingRobot(1);
  function update(p) {
    const incoming=ease(p,.04,.115), outgoing=ease(p,.895,.956);
    const left=load(incoming,mix(palletTop,1.32,ease(p,.003,.04))
      -(1.32-trayTop)*(ease(p,.115,.145)-ease(p,.145,.16)));
    const right=unload(1-outgoing,1.32-(1.32-trayTop)*(ease(p,.84,.86)-ease(p,.86,.895))
      -(1.32-palletTop)*(ease(p,.956,.985)-.24*ease(p,.985,1)));
    carrier.position.x=station*(ease(p,.16,.32)+ease(p,.70,.84)-1);
    if (p<.145) lid.position.copy(left);
    else if (p<.86) lid.position.set(carrier.position.x,trayTop,0);
    else if (p<.985) lid.position.copy(right);
    else lid.position.set(pallet,palletTop,1.56);

    const locked=ease(p,.32,.366)-ease(p,.672,.70);
    jaws.forEach((jaw,i)=>jaw.position.z=(i?1:-1)*(.272-.0295*locked));
    const atStart=ease(p,.36,.397)-ease(p,.668,.7);
    const down=ease(p,.397,.42)-ease(p,.65,.668);
    const u=T.MathUtils.clamp((p-.42)/.23,0,1);
    const tip=curve.getPointAt(u);
    bridge.position.x=mix(-.26,tip.x,atStart);
    slide.position.z=mix(-.26,tip.z,atStart);
    head.position.y=mix(1.32,trayTop+tip.y+.008,down);
    trace.setDrawRange(0,Math.floor(count*u+1e-8)*8*6);
    detail.visible=p>=.32&&p<.70;
    cursor.position.copy(tip);
    cross.position.copy(tip).y+=.014;
    return p<.16?'Roboter legt den Deckel auf den Werkstückträger':
      p<.32?'Transferband führt den Deckel zum Dosierportal':
      p<.42?'Träger verriegeln und Düse zur Nut führen':
      p<.65?'Dichtungsraupe entlang der Deckelnut auftragen':
      p<.70?'Naht schließen und Werkstück freigeben':
      p<.86?'Deckel zur Entnahme fördern':'Roboter legt den fertigen Deckel waagerecht ab';
  }
  update(0);
  return {group,update};
}
