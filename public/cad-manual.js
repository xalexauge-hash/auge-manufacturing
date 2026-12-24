import * as THREE from './vendor/three.module.js';
import {box, extrusion, fastener, housingPart, crate, pallet} from './cad-components.js';

import {V,ramp,track,mount,rod,solid,technician,createCart} from './cad-cart.js';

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

function workstation(g,m){
  const desk=mount(g,new THREE.Group(),.15,0,.043);
  desk.scale.z=1.2;
  bench(desk,m,2.4,.985);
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
      ctx.fillText(paper?'Prüfprotokoll':'Sichtprüfung   /   Tablett 01',34,68);
      ctx.font='25px Arial';ctx.fillText(paper?'Tablett 01   /   Bohrbild':'Gehäuse      ·      Bohrbild',34,117);
      for(let i=0;i<4;i++){
        const y=paper?210+i*105:180+i*66;
        ctx.fillStyle=paper?'#bfd1dc':'#345263';ctx.fillRect(28,y-36,c.width-56,2);
        ctx.fillStyle=paper?'#253f51':'#e6f4f8';ctx.fillText('Teil 0'+(i+1),35,y);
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
  rod(pen,m.navy,V(0,0,0),V(.056,.123,-.042),.008);
  rod(pen,m.chrome,V(0,0,0),V(.007,.015,-.005),.001,.009);
  return {lamp,pen,paper:record(true),pc:record(false)};
}

function inspect(g,m,pose,view){
  const cart=createCart(m);
  mount(g,cart.group);
  const station=workstation(g,m);
  const arrival=V(-1.568,.985,.143),desk=V(-.586,.985,.143),center=V(.227,1.027,.063);
  const tray=cart.trays[0];
  tray.name="inspection tray";
  cart.worker.name="porter";
  g.add(tray);
  const pieces=cart.parts[0],local=pieces.map(o=>o.position.clone());
  const marks=local.map(p=>box(tray,m.amber,p.x,.033,p.z+.153,.094,.008,.018));
  const idle=[V(-.211,1.244,-.145),V(.211,1.244,-.145)];
  const grip=(pos,s)=>pos.clone().add(V(s*.242,.076,-.407));
  const deskHands=idle.map(h=>h.clone().add(V(.49,0,0)));
  const moveCam=(eye,target,blend)=>{
    view.camera.lerp(V(...eye),blend);
    view.target.lerp(V(...target),blend);
  };
  return t=>{
    const distance=2.88*ramp(t,0,4);
    cart.group.position.copy(arrival);
    cart.group.position.y=0;cart.group.position.x+=distance-2.88;
    cart.walk(distance,THREE.MathUtils.clamp((t-4.05)/4.5,0,1));
    const transfer=track(t,[[0,arrival],[4.8,arrival],[5.23,V(arrival.x,1.041,.143)],[6.68,V(desk.x,1.041,.143)],[7,desk]]);
    if(t<4)transfer.x=cart.group.position.x;
    tray.position.copy(transfer);
    view.camera.set(-3.17,2.46,6.42);
    view.target.set(-3.03,.94,.06);
    moveCam([-1.66,2.25,4.32],[-1.72,.985,.06],ramp(t,.65,4));
    moveCam([-.74,2.36,1.92],[-.164,1.19,.056],ramp(t,6.45,8.5));
    // Change to the operator's side once, with the whole record in view.
    if(t>=25){
      view.camera.set(1.19,2.184,-.554);
      view.target.set(.68,1.081,.105);
      moveCam([1.89,1.692,-.81],[.946,1.307,.208],ramp(t,28,30));
    }
    const index=Math.min(3,Math.max(0,Math.floor((t-8)/4.25)));
    const u=t-8-index*4.25;
    const src=desk.clone().add(local[index]);
    const high=V(src.x,1.198,src.z);
    const clear=V(.227,1.097,.063);
    // Leave the entire tray vertically before crossing adjacent housings.
    // Lower in the free corridor, then slide beneath the magnifying lens.
    const edge=V(-.033,1.198,.063),entry=V(-.033,1.097,.063);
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
    const ink=ramp(t,25.4,25.93)-ramp(t,28.41,28.87);
    const writing=V(.489+.016*Math.sin(17*t),1.001,.1-.187*ramp(t,25.94,28.34));
    station.pen.position.copy(V(.596,1.011,-.15)).lerp(writing,ink);
    station.pen.position.y+=.057*Math.sin(ink*Math.PI);
    station.pen.rotation.z=-1.03*(1-ink);
    let x=-.576-.992*ramp(t,2.3,4.65)+.982*ramp(t,5.23,6.68);
    const focus=V(x,1.12,0).lerp(transfer,ramp(t,2.95,4.52));
    let hands=idle.map((h,i)=>h.clone().add(V(x,0,0)).lerp(grip(transfer,i?1:-1),ramp(t,4.1,4.78)-ramp(t,7,7.36)));
    let overhead=.25;
    const waiting=1-ramp(t,3.4,4.1);
    hands.forEach((h,i)=>{
      h.y+=.05*Math.sin(Math.PI*(ramp(t,4.1,4.78)-ramp(t,7,7.36)));
      h.lerp(V(x+(i?.26:-.26),.844,-.428),waiting);
      h.z-=.127*Math.sin(Math.PI*waiting);
    });
    if(t>=7.36&&t<25){
      const blend=ramp(t,7.36,8.46);
      x=THREE.MathUtils.lerp(desk.x,p.x,blend);
      focus.lerp(p,blend);
      const next=index===3?.49:desk.x+local[index+1].x;
      const shift=ramp(u,3.91,4.25);
      x+=(next-x)*shift;
      focus.lerp(V(x,1.12,0),ramp(u,3.8,4.13));
      if(index===3)focus.lerp(V(.535,1,.031),shift);
      const reach=ramp(u,0,.31)-ramp(u,3.91,4.12);
      const grasp=ramp(u,.31,.565)-ramp(u,3.64,3.91);
      overhead=.25+.2*(ramp(u,0,.26)-ramp(u,3.98,4.25))+.49*reach*(1-ramp(u,.79,.96)+ramp(u,3.29,3.46));
      hands=idle.map((h,i)=>{
        const sign=i?1:-1;
        const above=p.clone().add(V(sign*.154,.225,0));
        const handle=p.clone().add(V(sign*.154,.116,0));
        const start=h.clone().add(V(x,0,0));
        return start.lerp(above,reach).lerp(handle,grasp);
      });
    }else if(t>=25){
      overhead=.25+.2*ramp(t,25,25.32);
      const typing=ramp(t,28.73,29.4);
      x=.49+.479*typing;
      focus.set(.535,1,.031).lerp(V(.976,1.39,.33),typing);
      hands=deskHands.map((h,i)=>{
        const penGrip=V(.017,.094,-.025).applyEuler(station.pen.rotation);
        const hand=i===0?V(.346,1.087,-.098):station.pen.position.clone().add(penGrip);
        const key=V(.985+(i?.091:-.091)+.04*Math.sin(t*7),1.083+.012*Math.sin(14*t+i*3),-.01+.017*Math.sin(9*t));
        return h.clone().lerp(hand,ramp(t,25,25.45)).lerp(key,typing);
      });
    }
    pose(...hands,focus,x/.98,[overhead,overhead],undefined,true);
    return t<4?'Vier Tabletts mit je vier Gehäusen anliefern':t<5.4?'Wagen übergeben und Griff lösen':t<7.36?'Erstes Tablett auf den Prüftisch heben':t<8?'Sichtprüfung vorbereiten':
      t<25?'Teil '+(index+1)+' / 4 · '+(u<1.74?'Gehäuse entnehmen':u<2.48?'Bohrbild unter der Lupe prüfen':'Gehäuse zurücklegen'):
      t<28.9?'Prüfergebnisse ins Protokoll eintragen':'Tablett 01 am PC erfassen';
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
      // Lead the folded walls from above their overlapping edges. The palms
      // pass outside the rim before dropping to the side handles.
      const handle=V(s*(.078+.222*Math.sin(angle)),1.005+.215*Math.sin(angle),.018);
      const lift=base.clone().add(V(s*.285,.295,0));
      const parked=v.clone().add(V(.98*walk,0,0));
      return parked.lerp(handle,ramp(t,0,.42)-ramp(t,2.03,2.48)).lerp(lift,ramp(t,9.96,10.4)-ramp(t,13.54,14));
    });
    const focus=base.clone().add(V(0,.28,0));
    const opening=ramp(t,0,.26)-ramp(t,2.1,2.46);
    const overhand=[opening,opening];
    pieces.forEach((piece,i)=>{
      const u=t-2.5-i*1.86;
      const src=sources[i],dst=base.clone().add(slots[i]);
      const p=track(u,[[0,src],[.29,src],[.66,V(src.x,1.257,src.z)],[1.03,V(dst.x,1.257,dst.z)],[1.46,dst]]);
      piece.position.copy(p);
      if(u>=0&&u<2.24){
        const hand=hands[i%2];
        // Pinch the top edge of the housing instead of reaching into its pocket.
        const handle=p.clone().add(V((i%2?1:-1)*.053,.138,0));
        if(u>1.46) {
          handle.y+=.324*ramp(u,1.46,1.77);
          handle.x+=(hand.x-handle.x)*ramp(u,1.73,2.01);
        }
        hand.lerp(handle,ramp(u,0,.29)-ramp(u,1.97,2.24));
        // Keep the opposite shoulder behind the rim as the loaded arm reaches out.
        focus.lerp(p,.38*(ramp(u,0,.29)-ramp(u,1.46,1.86)));
        overhand[i%2]=ramp(u,.35,.74)-ramp(u,1.70,2.24);
      }
    });
    pose(...hands,focus,walk,overhand);
    return t<2.5?'Faltkiste von Hand aufrichten':t<9.96?'Vier Gehäuse von Hand einlegen':'Volle Kiste auf die Palette heben';
  };
}

export function createManual(m,example){
  const group=new THREE.Group(),inspection=example==='inspection';
  const pose=technician(group,m);
  const view={camera:V(),target:V()};
  const animate=inspection?inspect(group,m,pose,view):pack(group,m,pose);
  const scene={group,camera:[1.87,2.25,2.98],target:[.353,.946,0],update(progress){
    const caption=animate((inspection?32:14)*THREE.MathUtils.clamp(progress,0,1));
    if(inspection){
      view.camera.toArray(scene.camera);
      view.target.toArray(scene.target);
    }
    return caption;
  }};
  scene.update(0);
  return scene;
}
