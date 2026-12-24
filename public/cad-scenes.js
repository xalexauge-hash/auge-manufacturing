import {createComposite} from './cad-composite.js';
import {inspectionBase,opticsDetail,machiningDetail} from './cad-tooling.js';
import {createStudio} from './cad-studio.js';
import {createManual} from './cad-manual.js';
import {createBuild} from './cad-build.js';
import {createHandover} from './cad-handover.js';
import {createTrialKit,trial} from './cad-trials.js';
import * as THREE from './vendor/three.module.js';
import {createMaterials,createRobot,conveyor,extrusion,housingPart,crate,pallet,cabinet,box,chamferBox,fastener} from './cad-components.js';
import {inspectionState,packagingState,INPUTS,OUTPUTS,INSPECTION_BASE,PACK_BASES} from './cad-timeline.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const put=(o,p)=>{o.position.set(...p);return o;};
function cylinder(parent,mat,p,r,h,axis='y'){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat);m.position.set(...p);if(axis==='z')m.rotation.x=Math.PI/2;if(axis==='x')m.rotation.z=Math.PI/2;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
// Instance repeated fasteners and profiles inside each rigid link, leaving joints movable.
function batchRigid(group){
  [...group.children].filter(c=>c.isGroup).forEach(batchRigid);
  const buckets=new Map();
  group.children.forEach(c=>{if(!c.isMesh||c.isInstancedMesh||c.userData.dynamic||Array.isArray(c.material)||c.material.transparent)return;const k=c.geometry.uuid+c.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(c);});
  buckets.forEach(items=>{if(items.length<3)return;const b=new THREE.InstancedMesh(items[0].geometry,items[0].material,items.length);b.castShadow=true;b.receiveShadow=true;items.forEach((o,i)=>{o.updateMatrix();b.setMatrixAt(i,o.matrix);group.remove(o);});b.instanceMatrix.needsUpdate=true;group.add(b);});
}
function table(m,w,d,h){
  const g=new THREE.Group();chamferBox(g,m.satin,0,h-.035,0,w,.07,d,.008);
  for(const x of [-w/2+.1,w/2-.1])for(const z of [-d/2+.1,d/2-.1]){const leg=extrusion(m,h-.1);put(leg,[x,.05,z]);g.add(leg);cylinder(g,m.rubber,[x,.025,z],.07,.05);fastener(g,m,x,h+.006,z,.018);}
  if(w>3)inspectionBase(g,m,w,d,h);
  else for(const z of [-d/2+.1,d/2-.1])box(g,m.aluminum,0,.4,z,w-.2,.06,.06);return g;
}
function inspectionScene(m){
  const group=new THREE.Group(),structure=new THREE.Group(),mechanics=new THREE.Group(),robots=new THREE.Group(),controls=new THREE.Group();group.add(structure,mechanics,robots,controls);
  const tableTop=.985;structure.add(table(m,3.8,2.9,tableTop));
  box(structure,m.navy,0,.82,-1.48,3.8,.25,.035);
  const tray=positions=>{
    const g=new THREE.Group();box(g,m.dark,positions[0][0]+.18,tableTop+.004,.75,.77,.012,.79);
    positions.forEach((p,i)=>{box(g,m.plastic,p[0],tableTop+.014,p[2],.29,.025,.25);box(g,m.dark,p[0],tableTop+.029,p[2],.24,.005,.19);for(const dx of [-.145,.145])box(g,m.bright,p[0]+dx,tableTop+.04,p[2],.016,.04,.25);});
    mechanics.add(g);return g;
  };
  tray(INPUTS);tray(OUTPUTS);
  const fixture=new THREE.Group();put(fixture,[0,tableTop,-.95]);mechanics.add(fixture);
  chamferBox(fixture,m.steel,0,.015,0,.56,.03,.49);chamferBox(fixture,m.satin,0,.033,0,.43,.016,.36);
  for(const x of [-.21,.21])for(const z of [-.18,.18])fastener(fixture,m,x,.04,z,.016);
  for(const x of [-.105,.105])for(const z of [-.075,.075])cylinder(fixture,m.bright,[x,.044,z],.014,.035);
  const clamps=[-1,1].map(side=>{const g=new THREE.Group();fixture.add(g);
    chamferBox(g,m.navy,0,.073,0,.12,.086,.2);
    chamferBox(g,m.chrome,-side*.05,.085,0,.055,.035,.16);
    for(const z of [-.072,.072])fastener(g,m,side*.025,.119,z,.012);
    for(let i=0;i<4;i++)box(g,m.steel,side*.06,.047+i*.014,0,.002,.006,.136);
    cylinder(g,m.brass,[side*.029,.08,.104],.012,.012,'z');
    return g;});
  const gantry=new THREE.Group();mechanics.add(gantry);
  for(const x of [-.48,.48]){const upright=extrusion(m,2.95);put(upright,[x,tableTop,-1.32]);gantry.add(upright);box(gantry,m.steel,x,tableTop,-1.32,.18,.015,.18);}
  box(gantry,m.aluminum,0,3.93,-1.32,1.04,.08,.08);box(gantry,m.steel,0,3.93,-1.12,.12,.04,.4);
  const optics=new THREE.Group();gantry.add(optics);
  box(optics,m.navy,0,3.81,-.95,.21,.19,.2);for(const x of [-.07,.07])fastener(optics,m,x,3.91,-.95,.012);
  cylinder(optics,m.black,[0,3.67,-.95],.075,.12);const light=cylinder(optics,m.green,[0,3.60,-.95],.12,.025);
  const lens=cylinder(optics,m.display,[0,3.58,-.95],.065,.025);
  opticsDetail(gantry,optics,m);
  const beamMat=new THREE.MeshBasicMaterial({color:0x56e2bc,transparent:true,opacity:.08,depthWrite:false});const beam=new THREE.Mesh(new THREE.CylinderGeometry(.06,.17,2.5,32,1,true),beamMat);put(beam,[0,2.32,-.95]);mechanics.add(beam);
  const robot=createRobot(m,{reach:1.25,gripTravel:.008});put(robot.group,INSPECTION_BASE);robots.add(robot.group);
  const parts=INPUTS.map((p,i)=>{const g=housingPart(m);put(g,[p[0],p[1]-.075,p[2]]);group.add(g);return g;});
  const cab=cabinet(m);put(cab,[-2.25,0,-1.05]);controls.add(cab);
  // Rear guarding and an accessible front; translucent panels keep the mechanism legible.
  for(const x of [-1.88,1.88]){const post=extrusion(m,1.65);put(post,[x,.98,-1.4]);structure.add(post);}
  box(structure,m.glass,0,1.83,-1.43,3.75,1.65,.015);box(structure,m.aluminum,0,2.65,-1.43,3.85,.035,.04);
  function update(time){
    const s=inspectionState(time);robot.setTarget(s.tcp[0],s.tcp[1]-INSPECTION_BASE[1],s.tcp[2],s.grip);parts.forEach((p,i)=>put(p,[s.parts[i].position[0],s.parts[i].position[1]-.075,s.parts[i].position[2]]));
    clamps.forEach((c,i)=>c.position.x=(i?1:-1)*(.23-s.clampAmount*.0275));beam.visible=s.capture;light.material=s.capture?m.green:m.bright;lens.material=s.capture?m.green:m.display;
    return {...s,caption:s.complete?'Charge vollständig · 4 / 4 geprüft':`Teil ${s.index+1} / 4 · ${s.processed} abgelegt`,clamped:robot.clamped};
  }
  batchRigid(structure);batchRigid(controls);batchRigid(robots);parts.forEach(batchRigid);batchRigid(fixture);batchRigid(gantry);
  parts.forEach(part=>part.userData.stock=true);
  return {group,structure,mechanics,robots,controls,update,optics,beam,camera:[5.55,5.1,7.15],target:[0,1.83,0],span:5.8,focus:fixture};
}
function packagingScene(m){
  const group=new THREE.Group(),structure=new THREE.Group(),mechanics=new THREE.Group(),robots=new THREE.Group(),controls=new THREE.Group();group.add(structure,mechanics,robots,controls);
  const lower=conveyor(m,{length:6.8,width:.78,height:.65}),upper=conveyor(m,{length:5.8,width:.78,height:1.65});lower.group.position.x=.5;structure.add(lower.group,upper.group);
  const feed=conveyor(m,{length:3.6,width:.60,height:1.65});feed.group.rotation.y=Math.PI/2;put(feed.group,[0,0,-3.95]);structure.add(feed.group);
  const robotModels=PACK_BASES.map((p,i)=>{const r=createRobot(m,{reach:[1.45,1.4,1.5][i],gripWidth:i===1?.145:.5,gripTravel:i===1?.0105:.036,toolOffset:i===1?.355:.23,color:i===1?0xd2dce0:0xc53035});put(r.group,p);robots.add(r.group);return r;});
  const palletObject=pallet(m);put(palletObject,[-3,0,1.3]);mechanics.add(palletObject);
  const crates=Array.from({length:4},()=>{const c=crate(m);group.add(c.group);const cargo=Array.from({length:4},(_,i)=>{const part=housingPart(m);part.scale.setScalar(.65);put(part,[(i%2?1:-1)*.10,.04,(i<2?-1:1)*.075]);c.group.add(part);batchRigid(part);return part;});return {...c,cargo};});
  const feedParts=Array.from({length:16},()=>{const p=housingPart(m);p.scale.setScalar(.65);group.add(p);batchRigid(p);return p;});
  const moving=housingPart(m);moving.scale.setScalar(.65);group.add(moving);batchRigid(moving);
  const cab=cabinet(m);put(cab,[1.55,0,-1.4]);controls.add(cab);
  // Station stops, pneumatic cylinders and mounting plates.
  for(const x of [-2.4,0,2.4]){box(mechanics,m.steel,x,1.55,.48,.18,.12,.18);cylinder(mechanics,m.navy,[x,1.63,.42],.04,.17,'z');box(mechanics,m.amber,x,1.72,.36,.05,.08,.08);}
  [...crates.map(c=>c.group),...feedParts,moving].forEach(obj=>obj.userData.stock=true);
  // Long cable ladder linking the three stations.
  box(structure,m.dark,0,.3,-.65,6.4,.07,.12);for(let x=-3;x<=3;x+=.24)box(structure,m.aluminum,x,.34,-.65,.015,.01,.16);
  function update(time){
    const s=packagingState(time);
    robotModels.forEach((r,i)=>{const p=s.robots[i],b=PACK_BASES[i];r.setTarget(p[0]-b[0],p[1]-b[1],p[2]-b[2],s.grips[i]);});
    crates.forEach((c,i)=>{const state=s.crates[i];put(c.group,state.position);c.setFold(state.fold);c.cargo.forEach((p,j)=>p.visible=j<state.filled);});
    const pairCount=Math.floor(s.consumed/2),cycle=Math.min(26,Math.max(0,time-3)-s.index*26),fillTime=cycle-8,slotTime=fillTime%2.4,advance=s.consumed%2===0&&s.movingPart?Math.max(0,Math.min(1,(slotTime-.55)/.65)):1,rows=pairCount-(pairCount>0&&s.movingPart&&s.consumed%2===0?1-advance:0);
    feedParts.forEach((p,i)=>{p.visible=i>=s.consumed;if(p.visible)put(p,[(i%2?1:-1)*.115,1.65,-2.35-(Math.floor(i/2)-rows)*.36]);});
    moving.visible=!!s.movingPart;if(s.movingPart)put(moving,[s.movingPart.position[0],s.movingPart.position[1]-.04875,s.movingPart.position[2]]);
    const unit=v=>THREE.MathUtils.smoothstep(v,0,1),lowerProgress=unit(time/3);lower.animate(5.8*lowerProgress/.45);
    const traveled=s.index*4.8+2.4*unit((cycle-6.4)/1.6)+2.4*unit((cycle-17.6)/1.8);upper.animate(-traveled/.45);feed.animate(-rows*.36/.45);
    return {...s,caption:s.complete?'Charge vollständig · 4 volle Kisten auf der Palette':`${s.stackRemaining} im Stapel · ${s.loaded} / 16 Teile verpackt · ${s.palletized} / 4 palettiert`,clamped:robotModels.some(r=>r.clamped)};
  }
  [structure,mechanics,robots,controls].forEach(batchRigid);crates.forEach(c=>batchRigid(c.group));
  return {group,structure,mechanics,robots,controls,update,camera:[6.2,6.8,11.3],target:[0,1,-1.2],span:10.6,focus:upper.group};
}
function fabricationScene(m){
  const group=new THREE.Group();group.add(table(m,2.1,1.6,.65));
  box(group,m.navy,0,.98,-.62,.65,.66,.3);box(group,m.aluminum,0,1.45,-.62,.42,1.2,.22);
  for(let y=.85;y<1.95;y+=.08)box(group,m.steel,0,y,-.49,.36,.014,.015);
  box(group,m.steel,0,.72,0,1.65,.14,1.0);
  for(let z=-.4;z<.5;z+=.12)box(group,m.dark,0,.795,z,1.6,.012,.02);
  box(group,m.navy,0,.85,0,.85,.11,.65);
  for(const side of [-1,1]){
    const x=side*.316;
    chamferBox(group,m.steel,x,.97,0,.13,.15,.6,.005);
    // Narrow jaw inserts bear on the housing between its mounting ears.
    chamferBox(group,m.satin,side*.236,1.01,0,.032,.094,.144,.002);
    for(const z of [-.23,.23])fastener(group,m,x,1.05,z,.024);
    for(const z of [-.049,.049])fastener(group,m,side*.241,1.058,z,.007);
    for(let i=0;i<5;i++)box(group,m.dark,x,.934+i*.015,.301,.067,.004,.002);
  }
  box(group,m.satin,0,.9075,0,.438,.005,.35);
  const part=housingPart(m);part.scale.setScalar(2);put(part,[0,.91,0]);group.add(part);
  const spindle=new THREE.Group();group.add(spindle);chamferBox(spindle,m.red,0,1.66,0,.38,.56,.34,.016);box(spindle,m.navy,0,1.99,0,.25,.15,.26);
  cylinder(spindle,m.bright,[0,1.34,0],.13,.1);cylinder(spindle,m.dark,[0,1.25,0],.075,.08);const tool=cylinder(spindle,m.bright,[0,1.17,0],.025,.1);
  tool.userData.dynamic=true;
  for(const x of [-.15,.15]){cylinder(spindle,m.navy,[x,1.29,.15],.015,.16);cylinder(spindle,m.amber,[x,1.21,.15],.018,.025);}
  // Helical flutes and the clamping screw remain readable in the machining close-up.
  for(let i=0;i<3;i++){
    const path=Array.from({length:24},(_,j)=>{
      const a=i*2*Math.PI/3+j*.14;
      return V(.025*Math.cos(a),-.048+j*.0038,.025*Math.sin(a));
    });
    tool.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),24,.003,6,false),m.dark));
  }
  cylinder(group,m.steel,[.45,.95,0],.05,.17,'x');
  cylinder(group,m.navy,[.55,.95,0],.067,.06,'x');
  cylinder(group,m.bright,[.55,.95,0],.014,.38,'z');
  // Finish the four inside faces with a small corner blend.
  const path=new THREE.Path();
  path.moveTo(0,.116);
  path.lineTo(.142,.116);path.quadraticCurveTo(.156,.116,.156,.102);
  path.lineTo(.156,-.102);path.quadraticCurveTo(.156,-.116,.142,-.116);
  path.lineTo(-.142,-.116);path.quadraticCurveTo(-.156,-.116,-.156,-.102);
  path.lineTo(-.156,.102);path.quadraticCurveTo(-.156,.116,-.142,.116);
  path.lineTo(0,.116);
  const follow=machiningDetail(group,spindle,m);
  batchRigid(group);
  return {group,camera:[2.7,2.5,3.3],target:[0,1.05,0],update(progress){const point=path.getPoint(THREE.MathUtils.smoothstep(progress,.18,.83));
    spindle.position.x=point.x;spindle.position.z=point.y;
    spindle.position.y=.23*(1-THREE.MathUtils.smoothstep(progress,0,.18)+THREE.MathUtils.smoothstep(progress,.83,1));follow();tool.rotation.y=progress*60;}};
}
export function createCadExperience(root){
  const host=root.querySelector('[data-cad-host]'),canvas=root.querySelector('[data-cad-canvas]');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){host.classList.add('cad-unavailable');root.querySelector('[data-cad-status]').textContent='Die 3D-Ansicht ist auf diesem Gerät nicht verfügbar. Die Prozessschritte können Sie weiterhin unten auswählen.';return {update:()=>null,reset:()=>{}};}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  renderer.localClippingEnabled=true;
  const scene=new THREE.Scene(),m=createMaterials(),studio=createStudio(THREE,renderer,scene);
  const factory=fabricationScene(m);scene.add(factory.group);
  const camera=new THREE.PerspectiveCamera(36,1,.05,100);const composite=createComposite(renderer,camera);const examples={inspection:inspectionScene(m),packaging:packagingScene(m)};Object.values(examples).forEach(s=>scene.add(s.group));
  for(const [name,s] of Object.entries(examples)){
    s.manual=createManual(m,name);
    s.build=createBuild(s,name,m);
    s.delivery=createHandover(s,name,m);
    s.kit=createTrialKit(s,name,m);
    scene.add(s.manual.group,s.build.group,s.delivery.group,s.kit.group);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Keep the first cycle and the completed batch wide. Hold a stationary
  // detail view during contact, and respect direct camera manipulation.
  function detailView(s,inspect,t){
    if(!inspect&&!reduced.matches&&!orbitX&&!orbitY){
      const blend=THREE.MathUtils.smoothstep(t,0,3);
      const crop=THREE.MathUtils.smoothstep(camera.aspect,1.32,2.05)*.235*blend;
      s={camera:V(...s.camera).lerp(V(0,1.35,-.65),crop).toArray(),target:V(...s.target).lerp(V(0,1.35,-.65),blend).toArray()};
    }
    if(reduced.matches||orbitX||orbitY)return s;
    const shots=inspect?[
      [17,19,20.7,23,[-2.18,2.24,2.07],[-1,1.31,.56]],
      [39,42,46,49,[1.37,2.06,-.44],[0,1.19,-.95]]
    ]:[
      [34,38,46,49,[1.16,3.42,1.69],[0,1.94,0]],
      [71,75,79,82,[-1.22,3.21,5.48],[-2.92,1.39,.82]]
    ];
    for(const [start,a,b,end,eye,focus] of shots){
      if(t<=start||t>=end)continue;
      const zoom=THREE.MathUtils.smoothstep(t,start,a)*(1-THREE.MathUtils.smoothstep(t,b,end));
      return {camera:V(...s.camera).lerp(V(...eye),zoom).toArray(),target:V(...s.target).lerp(V(...focus),zoom).toArray()};
    }
    return s;
  }
  let orbitX=0,orbitY=0,drag=null,last=null;
  function resize(){const r=host.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();if(last)update(last);}
  function pose(s){
    const target=V(...s.target),offset=V(...s.camera).sub(target);offset.applyAxisAngle(V(0,1,0),orbitX);const sph=new THREE.Spherical().setFromVector3(offset);sph.phi=THREE.MathUtils.clamp(sph.phi+orbitY,.25,1.35);offset.setFromSpherical(sph);
    if(camera.aspect<1.32)offset.multiplyScalar(1.32/camera.aspect);camera.position.copy(target).add(offset);camera.lookAt(target);
  }
  function update(state){
    last=state;
    const {example,stage,stageProgress:p}=state, s=examples[example];
    const inspect=example==='inspection',step=state.mode==='development'?stage:-1;
    for(const obj of Object.values(examples)){
      obj.delivery.reset();obj.build.reset();
      obj.group.visible=obj===s&&step!==0&&step!==3;
      obj.manual.group.visible=obj===s&&step===0;
      obj.kit.group.visible=obj===s&&step===5;
      if(obj.optics)obj.optics.position.x=0;
    }
    factory.group.visible=step===3;
    const shipping=step===6&&p<.83;
    const transition=shipping?1-THREE.MathUtils.smoothstep(Math.abs(p-.47),.018,.085):0;
    const overlay=root.querySelector('[data-shipment]');
    overlay.hidden=transition===0;
    if(transition)overlay.style.opacity=transition;
    let location=step<=0?'customer':'workshop',caption='',view=s,result=null,signal='';
    if(step===0){
      caption=s.manual.update(p);view=s.manual;
    }else if(step===3){
      factory.update(p);view={target:[0,1.18,0],camera:[1.42,1.95,1.84]};
      caption=p<.18?'Werkzeug zustellen':p<.83?'Kontur fräsen':'Werkzeug zurückziehen';
    }else if(step===5){
      const run=trial(example,p);
      result=s.update(run.time);s.kit.update(run);caption=run.caption;
      signal=run.fault?'fault':run.corrected?'ok':'';
      const zoom=THREE.MathUtils.smoothstep(p,.23,.33)*(1-THREE.MathUtils.smoothstep(p,.55,.68));
      const close=inspect?[[4.6,3.9,1.75],[0,2.46,-.95]]:[[1.3,2.65,2.2],[0,1.7,0]];
      view={camera:V(...s.camera).lerp(V(...close[0]),zoom).toArray(),target:V(...s.target).lerp(V(...close[1]),zoom).toArray()};
    }else if(step===6){
      if(p<.83){
        s.update(0);
        const hand=s.delivery.update(p);
        location=hand.customer?'customer':'workshop';caption=hand.caption;
        const distance=Math.max(10,hand.width/(.54*Math.min(1.75,Math.max(1.25,camera.aspect))));
        view={camera:V(...s.camera).lerp(V(.16*distance,distance*.36+1,distance),hand.zoom).toArray(),target:V(...s.target).lerp(V(0,1.5,0),hand.zoom).toArray()};
      }else{
        location='customer';
        const u=(p-.83)/.17;
        result=s.update(u*(inspect?17:29));
        caption=u<.99?'Vor Ort · Probelauf mit Musterteilen':'Abnahme · Anlage betriebsbereit';
      }
    }else if(step>0){
      s.update(0);caption=s.build.update(step,p);
      if(step===4){
        const pullback=1-THREE.MathUtils.smoothstep(p,.79,1);
        view={target:[0,s.target[1]+.32*pullback,s.target[2]],camera:V(...s.camera).multiplyScalar(1+.12*pullback).toArray()};
      }
    }else{
      result=s.update(state.time);caption=result.caption;
      view=detailView(s,inspect,state.time);
      if(state.selectedPart){
        const targets=inspect?{gripper:result.tcp,fixture:[0,1.15,-.95],sensor:[0,3.6,-.95],software:[-2.25,1,-1.05]}:{gripper:result.robots[0],fixture:[0,1.6,0],sensor:[0,1.7,.4],software:[1.55,1,-1.4]};
        const target=targets[state.selectedPart];
        view={target,camera:V(...target).add(V(1.2,.95,1.7)).toArray()};
      }
    }
    studio.update(location,example,step===6&&p<.83?THREE.MathUtils.smoothstep(Math.min(p,.83-p),0,.19):0);
    pose(view);composite(scene);
    const site=transition>.6?'Transport':location==='customer'?'Beim Kunden':'AUGÉ · Werkstatt';
    const badge=root.querySelector('[data-location]');if(badge.textContent!==site)badge.textContent=site;
    host.dataset.signal=signal;
    const status=root.querySelector('[data-cad-status]');if(status.textContent!==caption)status.textContent=caption;
    return result;
  }
  canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,orbitX,orbitY];canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;orbitX=drag[2]-(e.clientX-drag[0])*.006;orbitY=drag[3]-(e.clientY-drag[1])*.004;if(last)update(last);});
  canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.classList.add('cad-unavailable');});
  canvas.addEventListener('webglcontextrestored',()=>{host.classList.remove('cad-unavailable');if(last)update(last);});
  new ResizeObserver(resize).observe(host);resize();host.classList.add('cad-ready');
  return {update,reset(){orbitX=orbitY=0;if(last)update(last);},getState:()=>renderState};
}
