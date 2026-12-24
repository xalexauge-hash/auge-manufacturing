import {transportFrame} from './cad-handover.js';
import * as THREE from './vendor/three.module.js';

// A deliberately sparse layout drawing. Only the load paths, principal axes,
// work envelopes and transfer points belong in a first concept.
const vec = (...p) => new THREE.Vector3(...p);
const unit = x => Math.max(0, Math.min(1, x));
const ease = x => (x = unit(x), x * x * (3 - 2 * x));
const blue = 0x13435e, red = 0xb92f37;
function drawing(parent, color = blue) {
  const vertices = [];
  function line(...points) {
    for (let i=1;i<points.length;i++) vertices.push(...points[i-1], ...points[i]);
  }
  function frame(x,y,z,w,h,d) {
    const corners = [[-1,-1],[1,-1],[1,1],[-1,1]];
    const face = dy => corners.map(([a,b])=>[x+a*w/2,y+dy*h/2,z+b*d/2]);
    const lo=face(-1),hi=face(1);
    line(...lo,lo[0]);line(...hi,hi[0]);
    lo.forEach((v,i)=>line(v,hi[i]));
  }
  function ring(x,y,z,r,axis='y') {
    const points=Array.from({length:25},(_,i)=>{
      const a=i*Math.PI/12,u=r*Math.cos(a),v=r*Math.sin(a);
      return axis==='y'?[x+u,y,z+v]:[x+u,y+v,z];
    });
    line(...points);
  }
  function robot(root) {
    // Joint centers come from the actual parked arm, including its reach scale.
    const tree = [];
    let node=root;
    while(node && tree.length<10) {
      tree.push(node.getWorldPosition(vec()));
      node=node.children.find(c=>c.isGroup);
    }
    const foot=tree[0], pivot=tree[3], elbow=tree[5], wrist=tree[7], tip=tree[8];
    if(!tip)return;
    frame(foot.x,foot.y+.06,foot.z,.58,.12,.55);
    ring(foot.x,foot.y+.14,foot.z,.22);
    for(const [a,b,r] of [[foot,pivot,.15],[pivot,elbow,.105],[elbow,wrist,.075],[wrist,tip,.05]]) {
      const normal=b.clone().sub(a).cross(vec(0,0,1));
      if(normal.length()<.001)normal.set(1,0,0);
      normal.normalize().multiplyScalar(r);
      for(const sign of [-1,1])line(a.clone().addScaledVector(normal,sign).toArray(),b.clone().addScaledVector(normal,sign).toArray());
    }
    [pivot,elbow,wrist].forEach((p,i)=>ring(...p.toArray(),[.19,.15,.09][i],'z'));
    frame(tip.x,tip.y+.03,tip.z,.34,.1,.14);
  }
  function finish() {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    const material=new THREE.LineBasicMaterial({color,transparent:true,opacity:.94,depthWrite:false,toneMapped:false});
    const lines=new THREE.LineSegments(geometry,material);
    parent.add(lines);
    return lines;
  }
  return {line,frame,ring,robot,finish};
}

export function createBuild(s,example,m) {
  const group=new THREE.Group(),pack=example==='packaging';
  group.visible=false;
  s.update(0);
  s.group.updateMatrixWorld(true);
  const modules=[],omitted=[],displaced=[];

  function add(nodes,description,offset,sketch) {
    const assets=[].concat(nodes).filter(Boolean);
    const outline=drawing(group);
    sketch(outline);
    const lines=outline.finish();
    const bounds=new THREE.Box3();
    const meshes=[];
    for(const node of assets) {
      bounds.expandByObject(node);
      node.traverse(obj=>{if(obj.isMesh&&!Array.isArray(obj.material))meshes.push(obj);});
    }
    if(bounds.isEmpty())return;
    modules.push({assets,description,offset:vec(...offset),lines,bounds,meshes});
  }
  const [base,upper,feed]=s.structure.children;
  const robots=s.robots.children;
  const rootModules=[s.structure,s.robots,s.mechanics,s.controls];
  omitted.push(...s.group.children.filter(o=>!rootModules.includes(o)));
  const arm=(i,name,offset)=>{
    add(robots[i],name,offset,d=>d.robot(robots[i]));
    const mod=modules.at(-1),center=mod.bounds.getCenter(vec());
    const frame=transportFrame(m,mod.bounds.getSize(vec()),i+1,true);
    group.add(frame.carrier);
    mod.receipt={...frame,center,station:vec(pack?(i-1)*3:-1.55,.15-mod.bounds.min.y,pack?3.5:2.86)};
  };
  if(pack) {
    add(base,'Untere Förderstrecke',[0,1.2,1.55],d=>{
      d.frame(-1.05,.57,0,9.9,.16,.78);
      for(const x of [-5.8,-3.425,-1.05,1.325,3.7])for(const z of [-.35,.35])d.line([x,.02,z],[x,.5,z]);
    });
    add(upper,'Obere Förderstrecke',[0,1.45,0],d=>{
      d.frame(0,1.57,0,5.8,.16,.78);
      for(const x of [-2.7,0,2.7])for(const z of [-.35,.35])d.line([x,.65,z],[x,1.5,z]);
    });
    add(feed,'Teilezuführung',[0,.75,-2],d=>{
      d.frame(0,1.57,-3.95,.60,.16,3.6);
      for(const z of [-5.55,-2.35])for(const x of [-.26,.26])d.line([x,.02,z],[x,1.5,z]);
    });
    const auxiliaries=s.structure.children.slice(3).concat(s.mechanics.children.filter(c=>!c.isGroup||c.userData.bracket));
    add(auxiliaries,'Anschläge und Sensoren',[0,.95,1.1],d=>{
      for(const x of [-2.4,0,2.4])d.frame(x,1.63,.43,.18,.2,.16);
    });
    arm(0,'Aufrichtroboter',[1.65,1.25,0]);
    arm(1,'Bestückungsroboter',[1.45,1.2,-.25]);
    arm(2,'Palettierroboter',[-1.45,1.4,0]);
    const pallet=s.mechanics.children.find(c=>c.isGroup && !c.userData.stock&&!c.userData.bracket);
    if(pallet)add(pallet,'Palettenplatz',[-.7,.7,1.35],d=>d.frame(-3,.075,1.3,1.2,.15,1));
    omitted.push(...s.mechanics.children.filter(c=>c.isGroup&&c!==pallet&&!c.userData.bracket));
  } else {
    const [input,output,nest,portal,...optics]=s.mechanics.children;
    omitted.push(...optics);
    add(base,'Grundgestell',[0,0,0],d=>{
      d.frame(0,.945,0,3.8,.08,2.9);
      for(const x of [-1.8,1.8])for(const z of [-1.35,1.35])d.line([x,.02,z],[x,.9,z]);
    });
    add(input,'Eingangstablett',[-.85,1.12,.42],d=>d.frame(-1.17,1.015,.75,.77,.06,.79));
    add(output,'Protokollanzeige',[.85,1.12,.42],d=>d.frame(1.17,1.62,.75,1.05,.735,.085));
    add(nest,'Prüfaufnahme',[0,1.1,.42],d=>d.frame(0,1.05,-.95,.57,.13,.5));
    add(portal,'Kameraportal',[0,.88,-.65],d=>{
      d.line([-.48,.985,-1.32],[-.48,3.93,-1.32],[.48,3.93,-1.32],[.48,.985,-1.32]);
      d.line([0,3.93,-1.32],[0,3.93,-.95]);d.frame(0,3.76,-.95,.23,.34,.22);
      d.ring(0,3.57,-.95,.1);
    });
    arm(0,'Handhabungsroboter',[.78,1.25,.78]);
    add(s.structure.children.slice(1),'Rückwand und Schutzscheibe',[0,.55,-1.2],d=>d.frame(0,1.83,-1.43,3.75,1.65,.04));
  }
  const cabinet=pack?[1.55,.7,-1.4]:[-2.25,.7,-1.05];
  add(s.controls,'Steuerung und Bedienfeld',[pack?1.1:-1.1,.65,-.5],d=>d.frame(...cabinet,.68,1.4,.43));
  const route=drawing(group,red);
  const path=pack?[[-5.55,.85,0],[3.4,.85,0],[3.4,1.95,0],[0,1.95,0],[-2.4,1.95,0],[-3,1.95,1.3],[-3,.35,1.3]]
    :[[-1.17,1.12,.75],[-1.17,1.5,.75],[0,1.5,-.95],[0,1.12,-.95],[0,1.5,-.95],[-1.17,1.5,.75],[-1.17,1.12,.75]];
  route.line(...path);
  if(pack)route.line([0,1.82,-5.5],[0,1.82,-2.35],[0,1.95,0]);
  const flow=route.finish(),guide=new THREE.CurvePath();
  path.slice(1).forEach((p,i)=>guide.add(new THREE.LineCurve3(vec(...path[i]),vec(...p))));
  const pin=new THREE.Mesh(new THREE.SphereGeometry(pack?.093:.065,16,10),new THREE.MeshBasicMaterial({color:red,toneMapped:false}));
  group.add(pin);

  // The host updates the real production machinery between frames. Restore
  // only our own edits, so a change of chapter cannot leave parts displaced.
  function reset() {
    group.visible=false;
    for(const [node,visible,x,y,z] of displaced) {
      node.visible=visible;
      if(x!==undefined)node.position.set(x,y,z);
    }
    displaced.length=0;
  }
  function show(node,visible,offset) {
    displaced.push(offset?[node,node.visible,...node.position.toArray()]:[node,node.visible]);
    node.visible=visible;
    if(offset)node.position.add(offset);
  }
  // Reveal complete CAD components in their assembly order. Avoid changing
  // shared material shader programs between the viewport and the physical desk.
  function sectionView(module,ratio) {
    const n=Math.ceil(ratio*module.meshes.length);
    for(let i=n;i<module.meshes.length;i++)show(module.meshes[i],false);
  }
  function update(step,progress) {
    reset();
    const p=unit(progress),concept=step===1,assembly=step===4;
    group.visible=true;
    show(s.group,!concept);
    for(const node of omitted)show(node,false);
    const count=modules.length;
    const cursor=concept?(.48+p*(count-.48)/.7):assembly?(pack?.45:1.04)+p*(count-(pack?.45:1.04))/.94:p*count/.95;
    flow.visible=pin.visible=concept&&p>.42;
    if(pin.visible)guide.getPointAt(ease((p-.42)/.55),pin.position);
    modules.forEach((mod,i)=>{
      const t=unit(cursor-i);
      mod.lines.visible=t<1||concept;
      if(mod.receipt)mod.receipt.carrier.visible=false;
      if(concept) {
        mod.lines.geometry.setDrawRange(0,2*Math.ceil(mod.lines.geometry.attributes.position.count*t/2));
        mod.lines.material.opacity=.93;
        return;
      }
      mod.lines.geometry.setDrawRange(0,Infinity);
      mod.lines.material.opacity=assembly?.14*(1-t):.52*(1-t);
      if(assembly) {
        if(mod.receipt){
          const {carrier,center,station,shell,cap,h}=mod.receipt;
          const arrive=ease(progress/.19),open=ease((progress-.19)/.105);
          const origin=station.clone();origin.x+=10*(1-arrive);
          carrier.position.set(origin.x,0,origin.z);
          carrier.visible=t<1;
          shell.visible=open<1;
          cap.position.y=open*(h+.2);
          shell.scale.y=Math.max(.001,1-ease((open-.42)/.58));
          const delta=origin.clone().sub(vec(center.x,0,center.z));
          delta.multiplyScalar(1-ease((t-.18)/.55));
          delta.y=origin.y*(1-ease(t))+(pack?2.45:1.55)*(ease(t/.26)-ease((t-.7)/.3));
          for(const node of mod.assets)show(node,true,delta);
          carrier.position.z+=ease((t-.55)/.45)*9;
          return;
        }
        // First align the suspended module, then seat it vertically on its datum.
        const lateral=1-ease(t/.65),vertical=1-ease((t-.35)/.65);
        const delta=mod.offset.clone().multiplyScalar(lateral);delta.y=mod.offset.y*vertical;
        for(const node of mod.assets)show(node,t>0,t>0&&t<1?delta:null);
      } else {
        for(const node of mod.assets)show(node,t>0);
        if(t>0&&t<1)sectionView(mod,ease(t));
      }
    });
    if(assembly&&p<.295)return p<.19?'Wareneingang · Zugekaufte Roboter in Transportkisten':'Zukaufteile auspacken und bereitstellen';
    if(concept)return p>.7?'Konzept · Materialfluss prüfen':'Konzept · Stationen anordnen';
    return (assembly?'Montage · ':'Konstruktion · ')+modules[Math.min(count-1,Math.floor(cursor))].description;
  }
  return {group,update,reset};
}
