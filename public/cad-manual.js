import {MANUAL_PACK_DURATION} from './cad-timeline.js';
import {createPacking} from './cad-packing.js';
import * as THREE from './vendor/three.module.js';
import {box, extrusion, fastener} from './cad-components.js';

import {V,ramp,track,mount,rod,solid,technician,createCart} from './cad-cart.js';
import {planFeet,localFeet} from './cad-steps.js';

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

const tableHeight=.895;
const drop=.985-tableHeight;
function workstation(scene,m){
  const g=mount(scene,new THREE.Group(),0,-drop,0);
  const desk=mount(scene,new THREE.Group(),.15,0,.043);
  desk.scale.z=1.2;
  bench(desk,m,2.4,tableHeight);
  desk.children[0].name="inspection worktop";
  const x=.227;
  box(g,m.dark,x,1.002,.063,.366,.034,.31);
  box(g,m.steel,x,1.023,.063,.322,.008,.26);
  for(const s of [-1,1])for(const z of [-.037,.163])fastener(g,m,x+.145*s,1.028,z,.008);
  rod(g,m.navy,V(x,.985,.449),V(x,1.026,.449),.085);
  rod(g,m.steel,V(x,1.026,.449),V(x,1.66,.449),.019);
  for(const s of [-1,1])rod(g,m.aluminum,V(x+s*.022,1.625,.449),V(x+s*.022,1.543,.122),.009);
  for(const p of [V(x,1.625,.449),V(x,1.543,.122)])rod(g,m.navy,p.clone().add(V(-.04,0,0)),p.clone().add(V(.04,0,0)),.033);
  const ring=mount(g,new THREE.Group(),x,1.502,-.016);
  ring.name="magnifier";
  ring.rotation.x=1.28;
  solid(ring,new THREE.TorusGeometry(.144,.019,12,56),m.dark);
  solid(ring,new THREE.TorusGeometry(.128,.009,8,56),m.bright,0,0,.01);
  solid(ring,new THREE.CircleGeometry(.128,48),m.glass);
  const lamp=solid(ring,new THREE.TorusGeometry(.14,.009,10,56),m.bright,0,0,.019);
  // Monitor and clipboard face the operator on the -Z side of the table.
  box(g,m.navy,.976,1.001,.387,.289,.032,.224);
  box(g,m.steel,.976,1.175,.404,.067,.346,.052);
  box(g,m.dark,.976,1.394,.352,.652,.389,.044);
  box(g,m.green,.691,1.216,.328,.016,.005,.003);
  box(g,m.black,.985,.997,-.01,.442,.024,.153);
  for(let i=0;i<5;i++)for(let j=0;j<14;j++)
    box(g,i===0&&j===0?m.amber:m.steel,.789+j*.03,1.014,.042-i*.027,.026,.012,.021);
  box(g,m.navy,.535,.991,.031,.311,.012,.409);
  box(g,m.chrome,.535,1.004,.225,.129,.012,.028);
  function record(paper){
    const c=document.createElement('canvas');
    c.width=paper?480:800;c.height=paper?650:450;
    const ctx=c.getContext('2d'),texture=new THREE.CanvasTexture(c);
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
    const page=solid(g,new THREE.PlaneGeometry(paper?.284:.616,paper?.384:.347),
      new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),...(paper?[.535,.998,.031]:[.976,1.394,.329]));
    page.rotation.order='YXZ';
    page.rotation.y=Math.PI;
    if(paper)page.rotation.x=-Math.PI/2;
    let prev=-1;
    return count=>{
      if(prev===count)return;
      prev=count;
      ctx.fillStyle=paper?'#f9faf7':'#142d40';ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle=paper?'#153444':'#e6f4f8';ctx.font='bold 36px Arial';
      ctx.fillText(paper?'Prüfprotokoll':'Sichtprüfung',34,68);
      ctx.font='25px Arial';ctx.fillText(paper?'Tablett   /   Bohrbild':'Gehäuse      ·      Bohrbild',34,117);
      for(let i=0;i<4;i++){
        const y=paper?210+i*105:180+i*66;
        ctx.fillStyle=paper?'#bfd1dc':'#345263';ctx.fillRect(28,y-36,c.width-56,2);
        ctx.fillStyle=paper?'#253f51':'#e6f4f8';ctx.fillText('Teil '+String.fromCharCode(65+i),35,y);
        if(i<count){
          ctx.fillStyle=paper?'#1460ae':'#66fabc';
          ctx.fillText('✓   i. O.',paper?281:578,y);
          if(!paper){ctx.fillStyle='#387e6c';ctx.fillRect(213,y-20,261,21);}
        }
      }
      texture.needsUpdate=true;
    };
  }
  const pen=mount(g,new THREE.Group());
  pen.name='inspection pen';
  rod(pen,m.navy,V(0,0,0),V(.056,.123,-.042),.008);
  rod(pen,m.chrome,V(0,0,0),V(.007,.015,-.005),.001,.009);
  return {lamp,pen,paper:record(true),pc:record(false)};
}

function inspect(g,m,pose,view){
  const operator=g.children.slice();
  const writingHand=g.getObjectByName('right glove');
  const cart=createCart(m);
  mount(g,cart.group);
  const station=workstation(g,m);
  const arrival=V(-1.568,.985,.143),desk=V(-.586,tableHeight,.143),center=V(.227,1.027-drop,.063);
  const tray=cart.trays[0];
  tray.name="inspection tray";
  cart.worker.name="porter";
  g.add(tray);
  const pieces=cart.parts[0],local=pieces.map(o=>o.position.clone());
  const marks=local.map(p=>box(tray,m.amber,p.x,.033,p.z+.153,.094,.008,.018));
  const idle=[V(-.211,1.244-drop,-.145),V(.211,1.244-drop,-.145)];
  const grip=(pos,s)=>pos.clone().add(V(s*.242,.075,-.440));
  const deskHands=idle.map(h=>h.clone().add(V(.49,0,0)));
  // Take paired side steps facing the bench. While inspecting, lean towards
  // the source and lens rather than moving the pelvis with every hand motion.
  const walks=[[2.3,3.1,2],[3.1,3.85,2],[3.85,4.65,2],
    [4.92,5.59,2,1],[5.59,6.26,2,1],[6.26,6.93,2,1],[7.38,8.35,2]];
  for(let i=0;i<4;i++){
    const t=8+i*4.25;
    const mid=i%2?1.06:1.2;
    walks.push([t+mid-.35,t+mid+.35,2,1],[t+4.23-mid-.35,t+4.23-mid+.35,2]);
  }
  walks.push([24.35,25.035,2,1],[25.035,25.72,2,1],[28.51,29.52,2,1]);
  function stance(t){
    const i=Math.min(3,Math.max(0,Math.floor((t-8)/4.25)));
    const u=t-8-i*4.25;
    const source=desk.x+local[i].x,next=i===3?-.152:desk.x+local[i+1].x;
    const pick=THREE.MathUtils.lerp(desk.x,source,ramp(t,7.36,8.36));
    const shift=ramp(u,.78,1.62)-ramp(u,2.61,3.45);
    const x=t<7.36?-.576-.992*ramp(t,2.3,4.65)+.982*ramp(t,4.92,6.92):
      t>=24.35?-.406+.896*ramp(t,24.35,25.72)+.479*ramp(t,28.51,29.52):
      THREE.MathUtils.lerp(pick,.10,shift)+(next-pick)*ramp(u,3.91,4.25);
    const between=ramp(u,3.69,4.12)-ramp(u,4.56,4.95);
    const approach=i===0?0:1-ramp(u,0,.4);
    const back=.208*(ramp(t,2.3,3.1)-ramp(t,7.63,8.36))+.125*(between+approach);
    return {x,z:-.454-back,width:.151,offset:-.11};
  }
  const feetAt=planFeet(t=>{
    const body=stance(t);
    if(t>=8&&t<24.35){
      body.x=body.x>-.25?-.04:desk.x;
      body.width=.13;
      body.offset=-.067;
    }else if(t>=24.35&&t<=25.72){
      body.x=t<25.1?.025:.44;
      body.width=.12;
      body.offset=-.06;
    }
    return body;
  },walks);
  const moveCam=(eye,target,blend)=>{
    view.camera.lerp(V(...eye),blend);
    view.target.lerp(V(...target),blend);
  };
  return t=>{
    const distance=2.88*ramp(t,0,4);
    cart.group.position.copy(arrival);
    cart.group.position.y=0;cart.group.position.x+=distance-2.88;
    cart.walk(distance,THREE.MathUtils.clamp((t-4.05)/4.5,0,1));
    const transfer=track(t,[[0,arrival],[4.8,arrival],[5.23,V(arrival.x,1.024,.143)],[6.48,V(desk.x,1.024,.143)],[7,desk]]);
    if(t<4)transfer.x=cart.group.position.x;
    tray.position.copy(transfer);
    view.camera.set(-3.17,2.46,6.42);
    view.target.set(-3.03,.94,.06);
    moveCam([-1.66,2.25,4.32],[-1.72,.985,.06],ramp(t,.65,4));
    moveCam([-.74,2.36-drop,1.92],[-.164,1.19-drop,.056],ramp(t,6.45,8.5));
    // Change to the operator's side once, with the whole record in view.
    if(t>=25){
      view.camera.set(1.19,2.184-drop,-.554);
      view.target.set(.68,1.081-drop,.105);
      moveCam([1.89,1.692-drop,-.81],[.946,1.307-drop,.208],ramp(t,28,30));
    }
    const index=Math.min(3,Math.max(0,Math.floor((t-8)/4.25)));
    const u=t-8-index*4.25;
    const src=desk.clone().add(local[index]);
    const high=V(src.x,1.198-drop,src.z);
    const clear=V(.227,1.097-drop,.063);
    // Leave the entire tray vertically before crossing adjacent housings.
    // Lower in the free corridor, then slide beneath the magnifying lens.
    const edge=V(-.033,1.198-drop,.063),entry=V(-.033,1.097-drop,.063);
    const p=track(u,[[0,src],[.58,src],[.88,high],[1.23,edge],[1.39,entry],[1.65,clear],[1.81,center],
      [2.4,center],[2.56,clear],[2.82,entry],[2.98,edge],[3.33,high],[3.63,src]]);
    const checking=t>=8&&t<25;
    pieces.forEach((piece,i)=>{
      piece.position.copy(local[i]);
      if(checking&&i===index)piece.position.copy(p).sub(desk);
      marks[i].material=t>=8+4.25*i+2.48?m.green:m.amber;
    });
    station.lamp.material=checking&&u>1.74&&u<2.48?m.green:m.bright;
    station.paper(Math.round(4*ramp(t,25.94,28.34)));
    station.pc(Math.round(4*ramp(t,29.3,31.52)));
    const ink=ramp(t,25.63,25.94)-ramp(t,28.41,28.87);
    const writing=V(.489+.016*Math.sin(17*t),1.001,.1-.187*ramp(t,25.94,28.34));
    station.pen.position.copy(V(.596,1.011,-.15)).lerp(writing,ink);
    station.pen.position.y+=.057*Math.sin(ink*Math.PI);
    station.pen.rotation.z=-1.03*(1-ink);
    // Turn the writing hand with the shaft as it leaves and returns to the desk.
    const graspPen=ramp(t,25.19,25.62),releasePen=ramp(t,28.88,29.4);
    writingHand.rotation.z=station.pen.rotation.z*(graspPen-releasePen);
    let x=-.576-.992*ramp(t,2.3,4.65)+.982*ramp(t,5.23,6.48);
    const focus=V(x,1.12,0).lerp(transfer,ramp(t,2.95,4.52));
    let hands=idle.map((h,i)=>h.clone().add(V(x,0,0)).lerp(grip(transfer,i?1:-1),ramp(t,4.1,4.78)-ramp(t,7,7.36)));
    let overhead=.25;
    const waiting=1-ramp(t,3.4,4.1);
    hands.forEach((h,i)=>{
      h.y+=drop*(1-ramp(t,4.1,4.78))+.05*Math.sin(Math.PI*(ramp(t,4.1,4.78)-ramp(t,7,7.36)));
      h.lerp(V(x+(i?.26:-.26),.844,-.428),waiting);
      h.z-=.127*Math.sin(Math.PI*waiting);
    });
    if(t>=7.36&&t<25){
      const blend=ramp(t,7.36,8.36);
      x=THREE.MathUtils.lerp(desk.x,p.x,blend);
      focus.lerp(p,blend);
      const next=index===3?-.152:desk.x+local[index+1].x;
      const shift=ramp(u,3.91,4.25);
      x+=(next-x)*shift;
      focus.lerp(V(x,1.12,0),ramp(u,3.8,4.13));
      if(index>0)focus.lerp(V(x,1.12,0),1-ramp(u,0,.26));
      if(index===3)focus.lerp(V(-.152,1.12,0),shift);
      const reach=ramp(u,0,.31)-ramp(u,3.85,4.16);
      const grasp=ramp(u,.31,.565)-ramp(u,3.64,3.91);
      overhead=.25+.2*(ramp(u,0,.26)-ramp(u,3.98,4.25))+.19*reach*(1-ramp(u,.79,.96)+ramp(u,3.29,3.46));
      hands=idle.map((h,i)=>{
        const sign=i?1:-1;
        const above=p.clone().add(V(sign*.154,.225,0));
        const handle=p.clone().add(V(sign*.157,.126,0));
        const start=h.clone().add(V(x,0,0));
        return start.lerp(above,reach).lerp(handle,grasp);
      });
    }else if(t>=25){
      const cross=ramp(t,25,25.53);
      overhead=.25+.2*cross;
      const typing=ramp(t,28.73,29.4);
      x=-.152+.642*cross+.479*typing;
      focus.set(x,1.12,0).lerp(V(.535,1,.031),cross).lerp(V(.976,1.39,.33),typing);
      hands=deskHands.map((h,i)=>{
        const penGrip=V(.017,.094,-.025).applyEuler(station.pen.rotation);
        const hand=i===0?V(.346,1.087,-.098):station.pen.position.clone().add(penGrip);
        const key=V(.985+(i?.091:-.091)+.04*Math.sin(t*7),1.083+.012*Math.sin(14*t+i*3),-.01+.017*Math.sin(9*t));
        const rest=h.clone().add(V(-.642*(1-cross),0,0));
        hand.y-=drop;key.y-=drop;
        return rest.lerp(hand,graspPen).lerp(key,releasePen);
      });
    }
    // Take a half-step away from the table while drawing the tray close.
    // Keep grips in world coordinates and solve the elbows from that stance.
    const body=stance(t),back=-.454-body.z;
    // Straighten the torso before leaning over the magnifier's edge.
    focus.z=THREE.MathUtils.lerp(focus.z,-.19,ramp(body.x,-.4,-.08)*(1-ramp(body.x,.47,.68)));
    for(const hand of hands)hand.z+=back;
    const bend=.015*ramp(t,6.48,7.24);
    pose(...hands,focus,body.x/.98,[overhead,overhead],undefined,true,bend,undefined,
      localFeet(feetAt(t),{x:0,z:-back}));
    for(const node of operator)node.position.z-=back;
    return t<4?'Vier Tabletts mit je vier Gehäusen anliefern':t<5.4?'Wagen übergeben und Griff lösen':t<7.36?'Erstes Tablett auf den Prüftisch heben':t<8?'Sichtprüfung vorbereiten':
      t<25?'Teil '+(index+1)+' / 4 · '+(u<1.74?'Gehäuse entnehmen':u<2.48?'Bohrbild unter der Lupe prüfen':'Gehäuse zurücklegen'):
      t<28.9?'Prüfergebnisse ins Protokoll eintragen':'Prüfprotokoll am PC erfassen';
  };
}

export function createManual(m,example){
  const group=new THREE.Group(),inspection=example==='inspection';

  const view={camera:V(),target:V()};
  const animate=inspection?inspect(group,m,technician(group,m),view):createPacking(group,m,view);
  const scene={group,camera:[1.87,2.25,2.98],target:[.353,.946,0],update(progress){
    const caption=animate((inspection?32:MANUAL_PACK_DURATION)*THREE.MathUtils.clamp(progress,0,1));
    view.camera.toArray(scene.camera);
    view.target.toArray(scene.target);
    return caption;
  }};
  scene.update(0);
  return scene;
}
