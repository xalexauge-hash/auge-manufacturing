import {withHandling} from './cad-flow.js';
import {createDoseConcept} from './cad-dose-concept.js';
import {createPress} from './cad-press.js';
import {createDose} from './cad-dose.js';
import {createProduction} from './cad-pack-line.js';
import {staticStock} from './cad-packing.js';
import {createAutoTruck} from './cad-auto-truck.js';
import {createGuard} from './cad-guard.js';
import {fixturePlate,sensorBracket} from './cad-machined.js';
import {createDesk} from './cad-desk.js';
import {createMills} from './cad-mills.js';
import {createLogistics,inspectionTerminal} from './cad-logistics.js';
import {createComposite} from './cad-composite.js';
import {inspectionBase,opticsDetail} from './cad-tooling.js';
import {createStudio} from './cad-studio.js';
import {createManual} from './cad-manual.js';
import {createBuild} from './cad-build.js';
import {createHandover} from './cad-handover.js';
import {createTrialKit,trial} from './cad-trials.js';
import * as THREE from './vendor/three.module.js';
import {createMaterials,createRobot,conveyor,extrusion,housingPart,crate,pallet,cabinet,box,chamferBox,fastener} from './cad-components.js';
import {inspectionState,packagingState,lineCycle,deploymentClock,STARTUP,BAYS,INPUTS,INSPECTION_BASE,PACK_BASES} from './cad-timeline.js';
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
  const input=tray(INPUTS),terminal=inspectionTerminal(m);mechanics.add(terminal.group);
  const fixture=new THREE.Group();put(fixture,[0,tableTop,-.95]);mechanics.add(fixture);
  chamferBox(fixture,m.steel,0,.0125,0,.56,.025,.49);fixturePlate(fixture,m);
  for(const x of [-.21,.21])for(const z of [-.18,.18])fastener(fixture,m,x,.025,z,.016);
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
  function update(time,automated=false){
    const s=inspectionState(time,true);
    if(!automated)terminal.record(s.processed);
    robot.setTarget(s.tcp[0],s.tcp[1]-INSPECTION_BASE[1],s.tcp[2],s.grip);parts.forEach((p,i)=>put(p,[s.parts[i].position[0],s.parts[i].position[1]-.075,s.parts[i].position[2]]));
    clamps.forEach((c,i)=>c.position.x=(i?1:-1)*(.23-s.clampAmount*.0275));beam.visible=s.capture;light.material=s.capture?m.green:m.bright;lens.material=s.capture?m.green:m.display;
    return {...s,caption:s.complete?'Charge vollständig · 4 / 4 geprüft':`Teil ${s.index+1} / 4 · ${s.processed} abgelegt`,clamped:robot.clamped};
  }
  batchRigid(structure);batchRigid(controls);batchRigid(robots);parts.forEach(batchRigid);batchRigid(fixture);batchRigid(gantry);
  parts.forEach(part=>part.userData.stock=true);
  return {group,structure,mechanics,robots,controls,update,optics,beam,terminal,input,parts,camera:[5.55,5.1,7.15],target:[0,1.83,0],span:5.8,focus:fixture};
}
function packagingScene(m){
  const group=new THREE.Group(),structure=new THREE.Group(),mechanics=new THREE.Group(),robots=new THREE.Group(),controls=new THREE.Group();group.add(structure,mechanics,robots,controls);
  const lower=conveyor(m,{length:9.9,width:.78,height:.65,breaks:BAYS.map(x=>x+1.05-.415)}),upper=conveyor(m,{length:5.8,width:.78,height:1.65});lower.group.position.x=-1.05;structure.add(lower.group,upper.group);
  const gates=BAYS.map(x=>[-1,1].map(side=>{
    const station=x+.264-lower.group.position.x;
    chamferBox(lower.group,m.navy,station,.697,side*.388,.087,.063,.17,.005);
    const slide=box(lower.group,m.amber,station,.68,0,.026,.032,.17);
    slide.userData.dynamic=true;
    return stroke=>slide.position.z=side*(.356-.13*stroke);
  }));
  const feed=conveyor(m,{length:3.6,width:.60,height:1.65});feed.group.rotation.y=Math.PI/2;put(feed.group,[0,0,-3.95]);structure.add(feed.group);
  const robotModels=PACK_BASES.map((p,i)=>{const r=createRobot(m,{reach:[1.45,1.4,1.5][i],baseGrip:i===0,gripWidth:i===1?.145:.5,gripTravel:i===1?.0105:.036,toolOffset:i===1?.355:.23});put(r.group,p);robots.add(r.group);return r;});
  const palletObject=pallet(m);put(palletObject,[-3,0,1.3]);mechanics.add(palletObject);
  const prior=staticStock(group,m,true,true);
  prior.userData.stock=true;
  const crates=Array.from({length:16},()=>{const c=crate(m);group.add(c.group);const cargo=Array.from({length:4},(_,i)=>{const part=housingPart(m);part.scale.setScalar(.65);put(part,[(i%2?1:-1)*.10,.04,(i<2?-1:1)*.075]);c.group.add(part);batchRigid(part);return part;});return {...c,cargo};});
  const feedParts=Array.from({length:16},()=>{const p=housingPart(m);p.scale.setScalar(.65);group.add(p);batchRigid(p);return p;});
  const moving=housingPart(m);moving.scale.setScalar(.65);group.add(moving);batchRigid(moving);
  const cab=cabinet(m);put(cab,[1.55,0,-1.4]);controls.add(cab);
  // Station stops, pneumatic cylinders and mounting plates.
  const centerBracket=new THREE.Group();centerBracket.userData.bracket=true;mechanics.add(centerBracket);
  for(const x of [-2.4,0,2.4])sensorBracket(x===0?centerBracket:mechanics,m,x);
  [...crates.map(c=>c.group),...feedParts,moving].forEach(obj=>obj.userData.stock=true);
  // Long cable ladder linking the three stations.
  box(structure,m.dark,0,.3,-.65,6.4,.07,.12);for(let x=-3;x<=3;x+=.24)box(structure,m.aluminum,x,.34,-.65,.015,.01,.16);
  function update(time,delivery=null,line=null){
    const s=line??packagingState(time);
    gates.forEach((pair,i)=>pair.forEach(move=>move(line?.magazine.stops[i]??0)));
    const palletPos=delivery?.replacement??delivery?.pallet??[-3,0,1.3];
    prior.visible=!!line&&!delivery.replacement;put(prior,palletPos);
    put(palletObject,palletPos);
    robotModels.forEach((r,i)=>{const p=s.robots[i],b=PACK_BASES[i];r.setTarget(p[0]-b[0],p[1]-b[1],p[2]-b[2],s.grips[i]);});
    crates.forEach((c,i)=>{
      const state=s.crates[i];
      c.group.visible=!!state&&!(delivery?.replacement&&i<3);
      if(!c.group.visible)return;
      put(c.group,state.position);
      if(state.owner==='pallet')c.group.position.add(V(...palletPos).sub(V(-3,0,1.3)));
      c.setFold(state.fold);c.cargo.forEach((p,j)=>p.visible=j<state.filled);});
    const pairCount=line?0:Math.floor(s.consumed/2),cycle=Math.min(26,Math.max(0,time-3)-s.index*26),fillTime=cycle-8,slotTime=fillTime%2.4,advance=s.consumed%2===0&&s.movingPart?Math.max(0,Math.min(1,(slotTime-.55)/.65)):1,rows=pairCount-(pairCount>0&&s.movingPart&&s.consumed%2===0?1-advance:0);
    feedParts.forEach((p,i)=>{p.visible=!line&&i>=s.consumed;if(p.visible)put(p,[(i%2?1:-1)*.115,1.65,-2.35-(Math.floor(i/2)-rows)*.36]);});
    moving.visible=!!s.movingPart;if(s.movingPart)put(moving,[s.movingPart.position[0],s.movingPart.position[1]-.04875,s.movingPart.position[2]]);
    if(line){
      lower.animate(0,s.magazine.travel);
      upper.animate(-s.upperTravel/.45);feed.animate(-time*.35/.45);
      return s;
    }
    const unit=v=>THREE.MathUtils.smoothstep(v,0,1),lowerProgress=unit(time/3);lower.animate(8.95*lowerProgress/.45);
    const traveled=s.index*4.8+2.4*unit((cycle-6.4)/1.6)+2.4*unit((cycle-17.6)/1.8);upper.animate(-traveled/.45);feed.animate(-rows*.36/.45);
    return {...s,caption:s.complete?'Charge vollständig · 4 volle Kisten auf der Palette':`${s.stackRemaining} im Stapel · ${s.loaded} / 16 Teile verpackt · ${s.palletized} / 4 palettiert`,clamped:robotModels.some(r=>r.clamped)};
  }
  [structure,mechanics,robots,controls].forEach(batchRigid);crates.forEach(c=>batchRigid(c.group));
  return {group,structure,mechanics,robots,controls,update,centerBracket,camera:[6.2,6.8,11.3],target:[0,1,-1.2],span:10.6,focus:upper.group};
}
export function createCadExperience(root){
  const host=root.querySelector('[data-cad-host]'),canvas=root.querySelector('[data-cad-canvas]');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){host.classList.add('cad-unavailable');root.querySelector('[data-cad-status]').textContent='Die 3D-Ansicht ist auf diesem Gerät nicht verfügbar. Die Prozessschritte können Sie weiterhin unten auswählen.';return {update:()=>null,reset:()=>{}};}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));

  const scene=new THREE.Scene(),m=createMaterials(),studio=createStudio(THREE,renderer,scene);
  const mills=createMills(scene,m),desk=createDesk(renderer,m);
  const camera=new THREE.PerspectiveCamera(36,1,.05,100);const composite=createComposite(renderer,camera);const examples={inspection:inspectionScene(m),packaging:packagingScene(m)};Object.values(examples).forEach(s=>scene.add(s.group));
  for(const [name,s] of Object.entries(examples)){
    s.manual=createManual(m,name);
    s.build=createBuild(s,name,m);
    s.delivery=createHandover(s,name,m);
    s.kit=createTrialKit(s,name,m);
    scene.add(s.manual.group,s.build.group,s.delivery.group,s.kit.group);
  }
  const factories={press:createPress,dose:createDose};
  const cells=new Map();
  let drawing;
  const production=new THREE.Group();scene.add(production);
  const markPart=createProduction(production,m);
  const truck=createAutoTruck(scene,m),guard=createGuard(scene,m);
  const logistics=createLogistics(scene,examples.inspection,m,batchRigid);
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
  function cartView(progress){
    const u=reduced.matches||orbitX||orbitY?1:THREE.MathUtils.smoothstep(progress,.54,.75);
    return {target:[-2.57,.61+.35*u,1.30-.45*u],camera:[-2.31-.7*u,.78+.9*u,2.06+1.6*u]};
  }
  const customerView={target:[-.55,1.3,-1.62],camera:[6.75,8.52,12.85]};
  const machineView={target:[0,1.85,-5.42],camera:[4.3,4.9,-1.55]};
  function blendView(from,to,f){
    return {camera:V(...from.camera).lerp(V(...to.camera),f).toArray(),
      target:V(...from.target).lerp(V(...to.target),f).toArray()};
  }
  function update(state){
    last=state;
    const {example,stage,stageProgress}=state, s=examples[example];
    const inspect=example==='inspection',step=state.mode==='development'?stage:-1;
    const deployment=example==='packaging'&&step===6?deploymentClock(stageProgress):null;
    const p=deployment?.assembly??stageProgress;
    for(const obj of Object.values(examples)){
      obj.delivery.reset();obj.build.reset();
      obj.group.visible=obj===s&&step!==0&&step!==3;
      obj.manual.group.visible=obj===s&&step===0;
      obj.kit.group.visible=obj===s&&step===5;
      if(obj.optics)obj.optics.position.x=0;
      if(obj.centerBracket)obj.centerBracket.position.x=0;
    }
    const design=step===1||step===2;
    if(drawing)drawing.group.visible=false;
    for(const [id,cell] of cells)cell.group.visible=id===example;
    if(factories[example]){
      if(!cells.has(example)){
        const cell=withHandling(m,example,factories[example](m));
        cells.set(example,cell);
        scene.add(cell.group);
      }
      production.visible=false;
      truck(null);
      logistics(null);
      const cell=cells.get(example);
      let view=cell.update(state);
      guard(example,view.guard,view.access);
      if(example==='dose'&&step===1){
        if(!drawing){drawing=createDoseConcept(m);scene.add(drawing.group);}
        cell.group.visible=false;
        drawing.group.visible=true;
        // Look over the racks at the extended trays and the sealing contour.
        view={target:[0,1,1.26],camera:[.78,7.69,8.65],caption:drawing.update(p)};
      }
      const workshop=step>=3&&(step<6||p<.47);
      const overlay=root.querySelector('[data-shipment]');
      const fade=step===6?1-THREE.MathUtils.smoothstep(Math.abs(p-.47),.02,.08):0;
      overlay.hidden=fade===0;
      overlay.style.opacity=fade;
      mills(workshop,step===3?p:null,'inspection');
      studio.update(design?'design':workshop?'workshop':'customer',example);
      pose(view);
      if(design)desk(scene,camera,step,p,false,example,view.target);
      else composite(scene);
      const badge=root.querySelector('[data-location]');
      const site=fade>.6?'Transport':workshop?'AUGÉ · Werkstatt':'Beim Kunden';
      if(badge.textContent!==site)badge.textContent=site;
      host.dataset.signal=view.signal??'';
      const status=root.querySelector('[data-cad-status]');
      if(status.textContent!==view.caption)status.textContent=view.caption;
      return view;
    }
    const running=!inspect&&(step===-1||(step===6&&p>=.83));
    production.visible=!inspect&&(step===-1||(step===6&&p>=.47));
    const clock=deployment?.time??state.time;
    const delivery=truck(running?Math.max(0,clock):null);
    const line=running?lineCycle(clock,delivery):null;
    if(production.visible)markPart(running?clock:null);
    guard(example,step===-1||step===5||(step===6&&p>=.83)||(step===4&&p>.91),line?.access);
    if(!inspect||step!==-1)logistics(null);
    const shipping=step===6&&p<.83;
    const transition=shipping?1-THREE.MathUtils.smoothstep(Math.abs(p-.47),.018,.085):0;
    const overlay=root.querySelector('[data-shipment]');
    overlay.hidden=transition===0;
    overlay.style.opacity=transition;
    let location=step<=0?'customer':'workshop',caption='',view=s,result=null,signal='';
    if(step===0){
      caption=s.manual.update(p);view=s.manual;
    }else if(step===3){
      const z=inspect?-4.6:-6.6;
      const wide={target:[0,1.35,z],camera:[1.35,3.2,z+Math.max(8.6,16/Math.max(1.32,camera.aspect))]};
      const x=p<.51?-2.35:2.35;
      const side=p<.51?1:-1;
      view=p<.2||p>.83?wide:{target:[x,1.135,z+.09],camera:[x+side*(inspect?.27:.18),inspect?1.68:1.46,z+(inspect?.59:.39)]};
      const feature=inspect?'Freistellung':'Langloch';
      caption=p<.2?'Eigenfertigung · '+(inspect?'Prüfaufnahme':'Sensorhalter'):p>.83?'Werkzeuge zurückziehen':
        (side>0?'Karina':'Katrina')+' · '+feature+' schlichten';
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
        const sceneView=!inspect&&hand.customer?customerView:s;
        view=blendView(sceneView,{camera:[.16*distance,distance*.36+1,distance],target:[0,1.5,0]},hand.zoom);
        if(!inspect&&hand.customer&&p>.69)caption='Teilezuführung mit der Kennzeichnungsmaschine verbinden';
      }else if(deployment){
        location='customer';
        result=s.update(clock,delivery,line);
        const elapsed=STARTUP+clock;
        const zoom=reduced.matches||orbitX||orbitY?0:THREE.MathUtils.smoothstep(elapsed,0,2.4)*
          (1-THREE.MathUtils.smoothstep(elapsed,6.1,10.4));
        view=blendView(customerView,machineView,zoom);
        caption=elapsed<4.5?'Probelauf · Erstes Gehäuse auf dem Förderband':
          clock<-2?'Kennzeichnung · Ein Gehäuse alle 4,5 Sekunden':'Übergabe an Packroboter · Produktion läuft';
      }else{
        location='customer';
        const u=(p-.83)/.17;
        result=s.update(u*17);
        caption=u<.99?'Vor Ort · Probelauf mit Musterteilen':'Abnahme · Anlage betriebsbereit';
      }
    }else if(step>0){
      if(design)location="customer";
      s.update(0);caption=s.build.update(step,p);
      if(step===4){
        const pullback=1-THREE.MathUtils.smoothstep(p,.79,1);
        view={target:[0,s.target[1],s.target[2]+pullback],camera:V(...s.camera).lerp(V(2,5.1,inspect?10:14),pullback).toArray()};
        if(p>.915&&!reduced.matches&&!orbitX&&!orbitY){
          view=inspect?{target:[0,1.03,-.95],camera:[.54,1.78,-.47]}:
            {target:[0,1.63,.43],camera:[.23,1.79,1.04]};
          caption=inspect?'Eigenfertigung · Prüfaufnahme montiert':'Eigenfertigung · Sensorhalter am Förderband';
        }
      }
    }else{
      result=inspect?logistics(state.time):s.update(state.time,delivery,line);caption=result.caption;
      view=detailView(s,inspect,inspect?result.local:state.time);
      if(line){
        const t=state.time;
        if(line.access)signal='fault';
        view=customerView;
        if(!reduced.matches&&!orbitX&&!orbitY){
          const shot=(a,b,c,d,eye,target)=>{
            const f=THREE.MathUtils.smoothstep(t,a,b)*(1-THREE.MathUtils.smoothstep(t,c,d));
            if(f>0)view={target:V(...view.target).lerp(V(...target),f).toArray(),
              camera:V(...view.camera).lerp(V(...eye),f).toArray()};
          };
          // Keep the entire pallet in frame. Rise over the aisle as the
          // operator crosses to the second row, then follow the final stack.
          const side=THREE.MathUtils.smoothstep(t,12.5,17);
          const x=-7.18-4.24*(1-THREE.MathUtils.smoothstep(t,0,2.52));
          shot(0,2.2,24.5,27,[x+1.6,4.2+1.25*side,5.36-1.42*side],[x,.68,0]);
          shot(24.5,27,29.8,33,[4.45,2.32,2.42],[3.16,1.53,0]);
          shot(31,34,35,38,machineView.camera,machineView.target);
          shot(39,42,49,53,[3.55,5.36,3.15],[0,1.78,-1.17]);
          shot(54,56,71,74,[-.4,4.35,6.51],[-3.1,1.05,1.72]);
          shot(77,79,84,87,[1.55,4.6,6.46],[-2.5,1.1,1.26]);
          shot(94,96,102,105,[5.8,3.73,3.8],[3.1,1.49,0]);
          shot(115,119,127,131,[2.94,5.75,3.63],[0,1.7,-1.13]);
          shot(145,149,157,161,[-.4,4.35,6.51],[-3,1.05,1.72]);
          shot(168,173,186,191,[5.7,3.68,4.6],[2.65,1.26,0]);
          shot(191,193,197,201,[3.95,1.19,2.85],[2.78,.93,0]);
          shot(205,209,215,220,[4.3,4.9,-1.55],[0,1.85,-5.42]);
          shot(225,229,237,241,[3.55,5.36,3.15],[0,1.78,-1.17]);
          shot(250,254,276,280,[-.4,4.35,6.51],[-3,1.05,1.72]);
        }
      }
      if(inspect){
        const t=state.time;
        const frame=t<6.7||t>=118.7||result.extension<1;
        if(frame){
          // Keep the turning aisle in sight. Reframe the dock between loads
          // so that the departing cart is out of shot before the next arrives.
          const x=result.pickup||result.next?-1.24:-1.24-3.8*(1-result.approach);
          view={target:[x,1.45,.1],camera:[x+.6,4.35,9.75]};
          if(result.pickup&&!reduced.matches&&!orbitX&&!orbitY){
            const follow=THREE.MathUtils.smoothstep(result.pickup,0,2)*
              (1-THREE.MathUtils.smoothstep(result.pickup,7.2,10));
            view=blendView(view,{target:[-3.72,.92,1.49],camera:[-3.93,4.2,7.53]},follow);
          }
        }
        else if(result.tray===1||result.tray===2)
          view={target:[-.55,1.58,0],camera:[-5.8,5.25,7.15]};
        if(!reduced.matches&&!orbitX&&!orbitY&&result.phase===5){
          view=cartView((t%29-1.7)/3.3);
        }
        if(!reduced.matches&&!orbitX&&!orbitY&&t>=114.7&&t<119.4)
          view={target:[1.17,1.62,.75],camera:[1.37,1.79,2.38]};
      }
    }
    mills(location==="workshop",step===3?p:null,example);
    studio.update(design?"design":location,example,step===6&&p<.83?THREE.MathUtils.smoothstep(Math.min(p,.83-p),0,.19):0);
    pose(view);
    if(design)desk(scene,camera,step,p,inspect);else composite(scene);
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
  return {update,reset(){orbitX=orbitY=0;if(last)update(last);},getState:()=>last};
}
