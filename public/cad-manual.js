import * as THREE from './vendor/three.module.js';
import {box, extrusion, fastener, housingPart, crate, pallet} from './cad-components.js';

const V = (...p) => new THREE.Vector3(...p);
const up = V(0,1,0);
const ramp = (t,a,b) => {
  const x = THREE.MathUtils.clamp((t-a)/(b-a),0,1);
  return x*x*(3-2*x);
};
function track(t, keys) {
  for (let i=1; i<keys.length; i++) {
    const [a,p]=keys[i-1], [b,q]=keys[i];
    if (t<=b) return p.clone().lerp(q,ramp(t,a,b));
  }
  return keys.at(-1)[1].clone();
}
function mount(parent,child,x=0,y=0,z=0) {
  parent.add(child);
  child.position.set(x,y,z);
  return child;
}
function solid(parent,geom,material,...xyz) {
  const o=mount(parent,new THREE.Mesh(geom,material),...xyz);
  o.castShadow=o.receiveShadow=true;
  return o;
}
const sphere = new THREE.SphereGeometry(1,24,16);
function oval(parent,mat,x,y,z,w,h,d) {
  const o=solid(parent,sphere,mat,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
function rod(parent,mat,a,b,r,tip=r) {
  const o=solid(parent,new THREE.CylinderGeometry(tip,r,1,20),mat);
  const position=(p,q)=>{
    o.position.copy(p).lerp(q,.5);
    o.scale.y=p.distanceTo(q);
    o.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());
  };
  position(a,b);
  return position;
}
function joint(a,b,l1,l2,pole) {
  const axis=b.clone().sub(a), d=Math.max(.001,axis.length());
  axis.normalize();
  const along=(l1*l1-l2*l2+d*d)/(2*d);
  const normal=pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  return a.clone().addScaledVector(axis,along).addScaledVector(normal,Math.sqrt(Math.max(0,l1*l1-along*along)));
}

// Local +Z faces the bench. Both hands follow the same world coordinates as
// the pieces. Pole vectors keep elbows outside the body and knees forward.
function technician(scene,m) {
  const cloth=new THREE.MeshStandardMaterial({color:0x274658,roughness:.88});
  const trim=new THREE.MeshStandardMaterial({color:0x628698,roughness:.74});
  const visor=new THREE.MeshStandardMaterial({color:0x374956,roughness:.19,metalness:.32});
  const face=new THREE.MeshStandardMaterial({color:0xc2a48b,roughness:.81});
  const torso=mount(scene,new THREE.Group());
  const sections=[[.86,.143,.097],[.93,.164,.113],[1,.156,.101],[1.22,.19,.117],[1.335,.207,.11],[1.384,.155,.095],[1.411,.075,.075]];
  const pts=[], indices=[];
  sections.forEach(([y,w,d],i)=>{
    for(let k=0;k<32;k++){
      const a=k*Math.PI/16;
      pts.push(Math.sin(a)*w,y-.87,Math.cos(a)*d);
      if(i){
        const j=(i-1)*32+k,n=(i-1)*32+(k+1)%32;
        indices.push(j,n,j+32,n,n+32,j+32);
      }
    }
  });
  const shell=new THREE.BufferGeometry();
  shell.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  shell.setIndex(indices);shell.computeVertexNormals();
  solid(torso,shell,cloth);
  oval(torso,m.dark,0,.025,0,.165,.108,.115);
  oval(torso,m.rubber,0,.091,0,.165,.028,.111);
  box(torso,m.steel,0,.09,.11,.07,.037,.01);
  box(torso,trim,0,.32,.115,.008,.366,.006);
  for(const s of [-1,1]){
    box(torso,trim,s*.09,.36,.101,.091,.083,.012);
    box(torso,cloth,s*.09,.39,.11,.1,.022,.009);
    box(torso,m.bright,s*.09,.391,.115,.048,.009,.002);
  }
  rod(torso,face,V(0,.51,0),V(0,.63,0),.067);
  const head=mount(torso,new THREE.Group(),0,.67,0);
  oval(head,face,0,0,.008,.094,.127,.106);
  oval(head,face,0,-.045,.031,.081,.082,.084);
  oval(head,face,0,-.022,.113,.018,.024,.021);
  oval(head,visor,0,.008,.082,.102,.035,.04);
  for(const s of [-1,1]){
    oval(head,face,s*.091,0,.006,.016,.028,.014);
    box(head,m.dark,s*.095,.008,.033,.008,.014,.101);
  }
  // Bump cap, brim, centre reinforcement and contrasting seam.
  solid(head,new THREE.SphereGeometry(.115,32,14,0,Math.PI*2,0,Math.PI/2),m.amber,0,.051,0).scale.set(1,.83,1.08);
  oval(head,m.amber,0,.054,.03,.122,.009,.145);
  oval(head,m.amber,0,.059,0,.026,.094,.12);
  oval(head,m.dark,0,.043,0,.11,.011,.115);
  const limbs=[-1,1].map(s=>{
    const foot=mount(scene,new THREE.Group());
    oval(foot,m.rubber,0,.056,.038,.071,.056,.145);
    box(foot,m.black,0,.023,.035,.134,.033,.247);
    const thigh=rod(scene,m.dark,up,V(),.083,.065), shin=rod(scene,m.dark,up,V(),.066,.054);
    const knee=oval(scene,cloth,0,0,0,.069,.074,.071);
    const cap=oval(scene,cloth,0,0,0,.08,.08,.08);
    const sleeve=rod(scene,cloth,up,V(),.078,.054), forearm=rod(scene,trim,up,V(),.055,.039);
    const band=rod(scene,m.bright,up,V(),.065), cuff=rod(scene,cloth,up,V(),.044);
    const elbow=oval(scene,trim,0,0,0,.056,.056,.056);
    const glove=mount(scene,new THREE.Group());
    oval(glove,m.rubber,0,.006,0,.037,.042,.053);
    for(let i=0;i<4;i++)oval(glove,m.rubber,-s*.008,-.032,(i-1.5)*.019,.016,.036,.011);
    oval(glove,m.rubber,-s*.03,.005,.021,.017,.027,.02);
    return (hand,walk,overhand)=>{
      const stride=walk*4-(s>0?0:1);
      const step=ramp(stride,0,1)+ramp(stride,2,3);
      foot.position.set(.49*step+s*.136,.047*Math.abs(Math.sin(step*Math.PI)),-.44+s*.035);
      const hip=torso.position.clone().add(V(s*.097,0,0)), ankle=foot.position.clone().add(V(0,.091,0));
      const k=joint(hip,ankle,.42,.421,V(s*.15,0,1));
      thigh(hip,k);shin(k,ankle);knee.position.copy(k);
      const shoulder=torso.localToWorld(V(s*.19,.457,0));
      // When reaching into a deep tote the wrist enters from above. Raising
      // the elbow first keeps the sleeve clear of the rim as the hand descends.
      const pole=V(s*.72,-1,-.28).lerp(V(s*.14,1,.82),overhand);
      pole.x+=s*.68*Math.sin(Math.PI*overhand);
      const e=joint(shoulder,hand,.32,.357,pole);
      cap.position.copy(shoulder);sleeve(shoulder,e);elbow.position.copy(e);forearm(e,hand);
      band(shoulder.clone().lerp(e,.55),shoulder.clone().lerp(e,.645));
      cuff(e.clone().lerp(hand,.78),e.clone().lerp(hand,.91));
      glove.position.copy(hand);
    };
  });
  return (left,right,focus,walk=0,overhand=[0,0])=>{
    torso.position.set(.98*walk,.858-.018*Math.sin(walk*2*Math.PI)**2,-.41);
    torso.rotation.y=Math.atan2(focus.x-torso.position.x,.48)*.35;
    torso.rotation.x=.25+.17*ramp(1.25-focus.y,0,.4);
    head.rotation.x=.35;
    head.rotation.y=torso.rotation.y*.84;
    limbs[0](left,walk,overhand[0]);limbs[1](right,walk,overhand[1]);
  };
}

function bench(g,m,w,h) {
  box(g,m.woodLight,0,h-.03,.115,w,.06,.75);
  box(g,m.steel,0,h-.065,.115,w,.015,.755);
  for(const side of [-1,1]){
    const x=side*(w/2-.06);
    for(const z of [-.2,.43]){
      mount(g,extrusion(m,h-.11),x,.035,z);
      rod(g,m.rubber,V(x,0,z),V(x,.035,z),.052);
      fastener(g,m,x,h+.001,z,.009);
    }
    box(g,m.aluminum,x,.22,.115,.05,.05,.63);
  }
  box(g,m.steel,0,.24,.425,w-.12,.06,.065);
  box(g,m.navy,0,h-.101,.457,w-.15,.063,.029);
  for(let i=0;i<14;i++)box(g,m.steel,-.41+i*.03,h-.098,.473,.016,.03,.003);
}

function inspect(g,m,pose){
  bench(g,m,1.52,.9);
  for(const s of [-1,1]){
    box(g,m.navy,s*.403,.915,.064,.34,.03,.505);
    for(const z of [-.051,.18])box(g,m.plastic,s*.403,.936,z,.275,.012,.202);
    for(const x of [-.157,.157])box(g,m.steel,s*.403+x,.936,.064,.012,.012,.5);
    box(g,s<0?m.amber:m.green,s*.403,.932,.308,.32,.006,.016);
  }
  box(g,m.dark,0,.917,.038,.347,.034,.31);
  box(g,m.steel,0,.938,.038,.312,.008,.26);
  for(const s of [-1,1])for(const z of [-.078,.154])fastener(g,m,.143*s,.942,z,.008);
  // Articulated magnifier on a bench stand, tilted towards the inspector.
  rod(g,m.navy,V(0,.9,.381),V(0,.942,.381),.085);
  rod(g,m.steel,V(0,.942,.381),V(0,1.46,.381),.019);
  for(const side of [-1,1])rod(g,m.aluminum,V(side*.022,1.425,.381),V(side*.022,1.313,.094),.009);
  for(const p of [V(0,1.425,.381),V(0,1.313,.094)])rod(g,m.navy,p.clone().add(V(-.04,0,0)),p.clone().add(V(.04,0,0)),.033);
  const ring=mount(g,new THREE.Group(),0,1.272,-.044);
  ring.rotation.x=1.28;
  solid(ring,new THREE.TorusGeometry(.144,.019,12,56),m.dark);
  solid(ring,new THREE.TorusGeometry(.128,.009,8,56),m.bright,0,0,.01);
  solid(ring,new THREE.CircleGeometry(.128,48),m.glass);
  const lamp=solid(ring,new THREE.TorusGeometry(.14,.009,10,56),m.bright,0,0,.019);
  const pieces=[0,1].map(()=>mount(g,housingPart(m)));
  const rest=[V(-.245,1.11,-.16),V(.245,1.11,-.16)];
  return t=>{
    const index=Math.min(1,Math.floor(t/7)),u=t-7*index;
    const source=i=>V(-.403,.942,i===0?-.051:.18);
    const dest=i=>V(.403,.942,i===0?-.051:.18);
    const center=V(0,.942,.038);
    const p=track(u,[[0,source(index)],[1,source(index)],[1.48,V(-.403,1.042,source(index).z)],[2.28,V(0,1.042,.038)],[2.7,center],[4.42,center],[4.85,V(0,1.042,.038)],[5.75,V(.403,1.042,dest(index).z)],[6.15,dest(index)]]);
    pieces.forEach((piece,i)=>piece.position.copy(i<index?dest(i):i>index?source(i):p));
    const checking=u>2.9&&u<4.2;
    lamp.material=checking?m.green:m.bright;
    const hands=rest.map((home,i)=>{
      const sign=i===0?-1:1;
      const grip=p.clone().add(V(sign*.143,.076,0));
      const release=ramp(u,2.73,3.15)-ramp(u,3.93,4.39);
      grip.x+=sign*.042*release;
      grip.z-=.122*release;
      return home.clone().lerp(grip,ramp(u,.08,.95)-ramp(u,6.18,6.95));
    });
    pose(...hands,center.clone().lerp(p,ramp(u,0,.8)-ramp(u,6.17,7)));
    return u<1?'Gehäuse entnehmen':u<2.8?'Unter der Lupe ausrichten':u<4.4?'Bohrbild von Hand prüfen':'Geprüftes Gehäuse ablegen';
  };
}

function pack(g,m,pose){
  bench(g,m,1.095,.845);
  const c=crate(m);
  mount(g,c.group);
  const home=V(0,.851,.018), end=V(.98,.851,.018);
  // Lift table keeps the pallet flush with the manual packing surface.
  const skid=mount(g,pallet(m),.98,.851-.1505*.685,.018);
  skid.scale.setScalar(.685);
  for(const y of [.054,.718])box(g,m.navy,.98,y,.018,.808,.059,.67);
  for(const side of [-1,1]){
    for(const x of [.66,1.3])rod(g,m.rubber,V(x,0,side*.243),V(x,.028,side*.243),.052);
    for(const sign of [-1,1])rod(g,m.amber,V(.98+sign*.318,.078,side*.215+sign*.032),V(.98-sign*.318,.69,side*.215+sign*.032),.034);
    rod(g,m.steel,V(.98,.383,side*.172),V(.98,.383,side*.263),.059);
  }
  const sources=[],slots=[],pieces=[];
  for(let i=0;i<4;i++){
    const s=i%2?1:-1,z=i<2?.107:-.071;
    const p=V(s*.417,.865,z);
    sources.push(p);slots.push(V(s*.1,.04,i<2?.075:-.075));
    box(g,m.dark,p.x,.855,p.z,.187,.02,.15);
    const piece=mount(g,housingPart(m));piece.scale.setScalar(.65);pieces.push(piece);
  }
  const rest=[V(-.334,1.086,-.14),V(.334,1.086,-.14)];
  return t=>{
    const walk=ramp(t,10.94,12.95);
    const base=home.clone().lerp(end,walk);
    base.y+=.171*(ramp(t,10.41,10.95)-ramp(t,12.95,13.52));
    c.group.position.copy(base);
    const fold=ramp(t,.45,2.02);
    c.setFold(fold);
    const hands=rest.map((v,i)=>{
      const s=i===0?-1:1;
      const angle=Math.PI/2*Math.min(1,fold/.8);
      const handle=V(s*(.235-.197*Math.cos(angle)+.048*Math.sin(angle)),.953+.173*Math.sin(angle),.018);
      const lift=base.clone().add(V(s*.285,.295,0));
      const parked=v.clone().add(V(.98*walk,0,0));
      return parked.lerp(handle,ramp(t,0,.42)-ramp(t,2.03,2.48)).lerp(lift,ramp(t,9.96,10.4)-ramp(t,13.54,14));
    });
    const focus=base.clone().add(V(0,.28,0));
    const overhand=[0,0];
    pieces.forEach((piece,i)=>{
      const u=t-2.5-i*1.86;
      const src=sources[i],dst=base.clone().add(slots[i]);
      const p=track(u,[[0,src],[.29,src],[.66,V(src.x,1.257,src.z)],[1.03,V(dst.x,1.257,dst.z)],[1.46,dst]]);
      piece.position.copy(p);
      if(u>=0&&u<2.24){
        const hand=hands[i%2];
        // Pinch the top edge of the housing instead of reaching into its pocket.
        const handle=p.clone().add(V((i%2?1:-1)*.045,.118,0));
        if(u>1.46) {
          handle.y+=.324*ramp(u,1.46,1.77);
          handle.x+=(hand.x-handle.x)*ramp(u,1.73,2.01);
        }
        hand.lerp(handle,ramp(u,0,.29)-ramp(u,1.97,2.24));
        focus.lerp(p,ramp(u,0,.29)-ramp(u,1.46,1.86));
        overhand[i%2]=ramp(u,.26,1.11)-ramp(u,1.59,2.24);
      }
    });
    pose(...hands,focus,walk,overhand);
    return t<2.5?'Faltkiste von Hand aufrichten':t<9.96?'Vier Gehäuse von Hand einlegen':'Volle Kiste auf die Palette heben';
  };
}

export function createManual(m,example){
  const group=new THREE.Group(),inspection=example==='inspection';
  const pose=technician(group,m);
  const animate=inspection?inspect(group,m,pose):pack(group,m,pose);
  const update=progress=>animate(14*THREE.MathUtils.clamp(progress,0,1));
  update(0);
  return {group,update,camera:inspection?[1.32,2.19,2.24]:[1.87,2.25,2.98],target:inspection?[0,1.01,0]:[.353,.946,0]};
}
