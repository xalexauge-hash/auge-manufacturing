import * as THREE from './vendor/three.module.js';
import {box, chamferBox, housingPart} from './cad-components.js';
import {planFeet,localFeet} from './cad-steps.js';
import {cartPickup,CART_AXLE,TURN_RADIUS,PICKUP_SECONDS} from './cad-timeline.js';

export const V = (...p) => new THREE.Vector3(...p);
const up = V(0,1,0);
export const ramp = (t,a,b) => {
  const x = THREE.MathUtils.clamp((t-a)/(b-a),0,1);
  return x*x*(3-2*x);
};
export function track(t, keys) {
  for (let i=1; i<keys.length; i++) {
    const [a,p]=keys[i-1], [b,q]=keys[i];
    if (t<=b) return p.clone().lerp(q,ramp(t,a,b));
  }
  return keys.at(-1)[1].clone();
}
export function mount(parent,child,x=0,y=0,z=0) {
  parent.add(child);
  child.position.set(x,y,z);
  return child;
}
export function solid(parent,geom,material,...xyz) {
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
export function rod(parent,mat,a,b,r,tip=r) {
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
export function technician(scene,m,porter=false,jacket=0x274658,upright=false) {
  const cloth=new THREE.MeshStandardMaterial({color:porter?0x395e63:jacket,roughness:.88});
  const trim=new THREE.MeshStandardMaterial({color:porter?0xf0ae42:0x628698,roughness:.74});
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
  if(porter){
    // Separate logistics and inspection PPE at a glance, also in the wide shot.
    for(const y of [.202,.241]){
      oval(torso,trim,0,y,0,.183,.022,.118);
      oval(torso,m.bright,0,y,0,.185,.009,.119);
    }
    for(const side of [-1,1]){
      box(torso,trim,side*.135,.36,.092,.032,.257,.012);
      box(torso,m.bright,side*.135,.36,.099,.011,.255,.003);
    }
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
    foot.name=s<0?'left foot':'right foot';
    oval(foot,m.rubber,0,.056,.038,.071,.056,.145);
    box(foot,m.black,0,.023,.035,.134,.033,.247);
    const thigh=rod(scene,m.dark,up,V(),.083,.065), shin=rod(scene,m.dark,up,V(),.066,.054);
    const knee=oval(scene,cloth,0,0,0,.069,.074,.071);
    const cap=oval(scene,cloth,0,0,0,.08,.08,.08);
    const sleeve=rod(scene,cloth,up,V(),.078,.054), forearm=rod(scene,trim,up,V(),.055,.039);
    const band=rod(scene,m.bright,up,V(),.065), cuff=rod(scene,cloth,up,V(),.044);
    const elbow=oval(scene,trim,0,0,0,.056,.056,.056);
    const glove=mount(scene,new THREE.Group());
    cap.name=s<0?'left shoulder':'right shoulder';
    glove.name=s<0?'left glove':'right glove';
    elbow.name=s<0?'left elbow':'right elbow';
    oval(glove,m.rubber,0,.006,0,.037,.042,.053);
    for(let i=0;i<4;i++)oval(glove,m.rubber,-s*.008,-.032,(i-1.5)*.019,.016,.036,.011);
    oval(glove,m.rubber,-s*.03,.005,.021,.017,.027,.02);
    function defaultStance(walk,distance,continuous,lateral){
      const stride=walk*4-(s>0?0:1);
      const step=ramp(stride,0,1)+ramp(stride,2,3);
      foot.position.set(.49*step+s*.136,.047*Math.abs(Math.sin(step*Math.PI)),-.44+s*.035);
      if(continuous){
        // Longer walks span multiple strides outside the original packing station.
        const stride=.44,phase=(.98*walk+.576)/stride+(s>0?0:.5);
        const f=phase-Math.floor(phase);
        foot.position.x=.98*walk+s*.164+stride*(.25-f+ramp(f,.5,1));
        foot.position.y=f<.5?0:.05*Math.sin(Math.PI*(f-.5)*2);
      }
      if(distance!==undefined){
        // Alternate planted and swinging feet. The carrier faces local +Z.
        const stride=.72,phase=distance/stride+(s>0?.5:0);
        const f=phase-Math.floor(phase);
        const lift=f<.5?0:Math.sin(Math.PI*(f-.5)*2);
        foot.position.set(s*.115,.062*lift,-.44+(.25-f+ramp(f,.5,1))*stride);
      }
      if(lateral!==undefined){
        const phase=lateral/.36+(s>0?.5:0),f=phase-Math.floor(phase);
        // Keep the stance foot planted while its partner takes a short step.
        foot.position.x=s*.178+.36*(.25-f+ramp(f,.5,1));
        if(f>.5)foot.position.y+=.056*Math.sin(Math.PI*(f-.5)*2);
      }
    }
    return (hand,walk,overhand,distance,continuous,lateral,stepPose)=>{
      foot.rotation.y=stepPose?.yaw??0;
      if(stepPose)foot.position.set(stepPose.x,stepPose.y,stepPose.z);
      else defaultStance(walk,distance,continuous,lateral);
      const hip=torso.position.clone().add(V(s*.097,0,0)), ankle=foot.position.clone().add(V(0,.091,0));
      const k=joint(hip,ankle,.42,.421,V(s*(stepPose?.kneeWidth??.15),0,1));
      thigh(hip,k);shin(k,ankle);knee.position.copy(k);
      torso.updateMatrix();
      const shoulder=V(s*.19,.457,0).applyMatrix4(torso.matrix);
      // When reaching into a deep tote the wrist enters from above. Raising
      // the elbow first keeps the sleeve clear of the rim as the hand descends.
      const pole=V(s*.72,-1,-.28).lerp(V(s*.14,1,lateral===0?1.06:.82),overhand);
      pole.x+=s*.68*Math.sin(Math.PI*overhand);
      if(lateral===0&&overhand>0){
        // Approach from the side. Keep the elbow below the shoulder during
        // pickup and guide it forward only as the wrist crosses the rim.
        const front=ramp(hand.z,-.26,.11)*overhand;
        const down=ramp(1.48-hand.y,0,.39)*front;
        pole.set(s*(.72-.58*down),-1+1.32*front+.68*down,-.28+.18*front+1.16*down);
      }
      if(continuous){
        const relax=1-ramp(overhand,.25,.45);
        pole.z-=1.4*relax;
        pole.x*=1-.4*relax;
      }
      const e=joint(shoulder,hand,.32,.357,pole);
      cap.position.copy(shoulder);sleeve(shoulder,e);elbow.position.copy(e);forearm(e,hand);
      band(shoulder.clone().lerp(e,.55),shoulder.clone().lerp(e,.645));
      cuff(e.clone().lerp(hand,.78),e.clone().lerp(hand,.91));
      glove.position.copy(hand);
    };
  });
  return (left,right,focus,walk=0,overhand=[0,0],distance,continuous=false,squat=0,lateral,feet,look=0)=>{
    torso.position.set(.98*walk,(upright?.92:.858)-.018*Math.sin(walk*2*Math.PI)**2,-.41);
    torso.rotation.y=Math.atan2(focus.x-torso.position.x,.48)*.35;
    torso.rotation.x=(upright?.09:.25)+.17*ramp(1.25-focus.y,0,.4);
    if(continuous){
      torso.position.z=-.454;
      torso.rotation.x=.215+.29*ramp(focus.z,-.185,.33);
    }
    if(squat){
      torso.position.y-=squat;
      torso.rotation.x+=squat*.82;
    }
    if(porter)torso.rotation.x=.115;
    head.rotation.x=porter?.095:.35;
    head.rotation.y=torso.rotation.y*.84+look;
    limbs[0](left,walk,overhand[0],distance,continuous,lateral,feet?.[0]);
    limbs[1](right,walk,overhand[1],distance,continuous,lateral,feet?.[1]);
  };
}

export function createTray(m){
  const group=new THREE.Group(),parts=[];
  chamferBox(group,m.navy,0,.006,0,.77,.012,.79,.004);
  for(const s of [-1,1]){
    box(group,m.satin,s*.378,.029,0,.014,.042,.788);
    box(group,m.steel,0,.029,s*.386,.762,.042,.016);
    for(const x of [-.24,.24])box(group,m.amber,x,.031,s*.396,.115,.025,.009);
  }
  for(const z of [-.19,.19])for(const x of [-.18,.18]){
    box(group,m.plastic,x,.019,z,.30,.014,.26);
    box(group,m.rubber,x,.02875,z,.26,.0055,.21);
    for(const s of [-1,1])box(group,m.aluminum,x+s*.146,.039,z,.013,.046,.255);
    parts.push(mount(group,housingPart(m),x,.0315,z));
  }
  return {group,parts};
}

export function createCart(m,{telescopic=false}={}){
  const group=new THREE.Group(),lift=mount(group,new THREE.Group());
  const worker=mount(group,new THREE.Group(),-.535,0,0);
  worker.rotation.y=Math.PI/2;
  const pose=technician(worker,m,true);
  chamferBox(group,m.navy,0,.15,0,.938,.058,.909,.014);
  const wheels=[],columns=[];
  for(const side of [-1,1]){
    const z=side*.42;
    for(const x of [-CART_AXLE,CART_AXLE]){
      const pivot=mount(group,new THREE.Group(),x,.063,side*.36);
      const wheel=mount(pivot,new THREE.Group());
      const lateral=TURN_RADIUS-side*.36,forward=x+CART_AXLE;
      wheels.push({wheel,pivot,radius:Math.hypot(lateral,forward),steer:Math.atan2(forward,lateral)});
      rod(wheel,m.rubber,V(0,0,-.021),V(0,0,.021),.063);
      rod(wheel,m.aluminum,V(0,0,-.023),V(0,0,.023),.041);
      rod(wheel,m.black,V(0,0,-.038),V(0,0,.038),.011);
      box(wheel,m.dark,0,.021,side*.024,.012,.036,.002);
      for(const s of [-1,1])box(pivot,m.steel,0,.032,s*.029,.032,.08,.008);
      box(group,m.satin,x,.13,side*.36,.114,.015,.087);
    }
    for(const x of [-.342,.342]){
      box(lift,m.satin,x,.593,z,.036,.813,.035);
      box(lift,m.dark,x,.593,z+side*.018,.008,.804,.002);
      if(telescopic)columns.push(rod(group,m.chrome,V(x,.18,z),V(x,.22,z),.023));
      else box(group,m.satin,x,.18,z,.036,.032,.035);
    }
    box(group,m.navy,-.454,.58,z,.037,.901,.039);
    rod(group,m.steel,V(-.455,1.034,z),V(-.49,1.034,z),.022);
    box(lift,m.steel,0,.205,z,.778,.04,.038);
  }
  rod(group,m.steel,V(-.49,1.034,-.44),V(-.49,1.034,.44),.022);
  rod(group,m.rubber,V(-.49,1.034,-.34),V(-.49,1.034,.34),.025);
  const trays=[],parts=[];
  for(let i=0;i<4;i++){
    const y=.985-i*.245;
    for(const s of [-1,1]){
      box(lift,m.satin,0,y-.012,s*.377,.792,.024,.064);
      box(lift,m.dark,0,y-.032,s*.395,.779,.022,.015);
    }
    const tray=createTray(m);
    trays.push(mount(lift,tray.group,0,y,0));
    parts.push(tray.parts);
  }
  // Keep the walk back independent of the turn made after delivery.
  const run=telescopic?6:2.88;
  const turnEnd=.443,standOff=1.09;
  const retreat=p=>.26*ramp(p,.045,.21)+3.55*ramp(p,turnEnd,1);
  const facing=p=>Math.PI*(.5-ramp(p,.105,turnEnd));
  const stance=(x,yaw)=>({x:x-standOff,z:0,yaw,width:.17,offset:0});
  const pushing=planFeet(u=>stance(run*(ramp(u,0,1)-1),Math.PI/2),[[0,1,telescopic?12:8]]);
  const leaving=planFeet(p=>stance(-retreat(p),facing(p)),[[.045,turnEnd,5],[turnEnd,1,7,1]]);
  const returnDistance=p=>3.81*ramp(p,.075,1);
  const returningFeet=planFeet(t=>stance(-returnDistance(1-t),Math.PI/2),[[0,.925,9]]);
  const pickupFeet=planFeet(t=>{
    const {x,z,angle}=cartPickup(t);
    // Lead the turn with the feet while keeping the shoulders square to the handle.
    const lead=.38*(ramp(t,2,2.7)-ramp(t,5.3,6));
    return {x:x-standOff*Math.cos(angle),z:z-standOff*Math.sin(angle),
      yaw:Math.PI/2-angle+lead,width:.17+.025*Math.sin(angle),offset:0};
  },[[0,2,5],[2,6,14,1],[6,PICKUP_SECONDS,10,1]]);
  function walk(distance=0,departure=0,{returning=false,pickup=0}={}){
    let idx=0;
    for(const side of [-1,1])for(const x of [-.342,.342]){
      const z=side*.42;
      if(telescopic)columns[idx++](V(x,.172,z),V(x,lift.position.y+.205,z));
    }
    const route=pickup>0?cartPickup(pickup):null;
    for(const {wheel,pivot,radius,steer} of wheels){
      pivot.rotation.y=route?-steer*route.steering:0;
      wheel.rotation.z=-(route?route.straight+radius*route.angle:distance)/.063;
    }
    // Detach both hands, step back and turn about the hips, not the wrists.
    const release=ramp(departure,0,.09);
    const yaw=returning?Math.PI/2:facing(departure);
    const back=returning?returnDistance(departure):retreat(departure);
    worker.rotation.y=yaw;
    worker.position.set(-standOff-back+.41*Math.sin(yaw),0,.41*Math.cos(yaw));
    worker.visible=departure<1;
    const x=route?route.x:telescopic?distance:distance-run;
    const angle=route?.angle??0;
    if(telescopic){
      group.rotation.y=-angle;
      group.position.set(x,0,route?.z??0);
    }
    // Invert the cart's smoothstep position to recover the step clock.
    const progress=.5+Math.sin(Math.asin(THREE.MathUtils.clamp(1+2*x/run,-1,1))/3);
    const pair=route?pickupFeet(pickup):returning?returningFeet(1-departure):
      departure>0?leaving(departure):pushing(progress);
    const origin=worker.position.clone().applyAxisAngle(up,-angle).add(V(x,0,route?.z??0));
    const feet=localFeet(pair,origin,yaw-angle);

    const swing=feet[0].z-feet[1].z;
    const hands=[-1,1].map(s=>V(s*.214,1.034,standOff-.41-.49).lerp(
      V(s*.254,.842,-.38+s*.235*swing),release));
    // Lower the pelvis slightly on the long strides in mid-aisle.
    const u=route?0:returning?departure:departure>0?Math.max(0,(departure-turnEnd)/(1-turnEnd)):telescopic?progress:0;
    // Check behind before pulling, then look into the turn.
    const look=-1.22*(ramp(pickup,0,.4)-ramp(pickup,1.15,2))
      -.48*(ramp(pickup,1.7,2.5)-ramp(pickup,5,6));
    pose(...hands,V(0,1.05,.74),0,[0,0],undefined,false,.062*4*u*(1-u),undefined,feet,look);
  }
  walk();
  return {group,lift,worker,trays,parts,walk};
}
