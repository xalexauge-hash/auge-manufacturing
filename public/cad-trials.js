import * as T from './vendor/three.module.js';
import {box} from './cad-components.js';
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);

// The clock freezes at the interlock. No workpiece changes ownership during a stop.
export function trial(example,p){
  const inspection=example==='inspection';
  const gate=inspection?7.55:11, end=inspection?17:29;
  const fault=p>=.33&&p<.51, corrected=p>=.51;
  const time=p<.33?gate*p/.33:p<.51?gate:gate+(end-gate)*(p-.51)/.49;
  const correction=ease(p,.405,.505);
  const caption=inspection?
    ['Probelauf · Gehäuse einlegen und spannen','Stopp · Prüfmerkmal außerhalb des Bildfelds','Kameraposition nachstellen','Bildfeld ausgerichtet · Prüfung wiederholen','Prüfung bestanden · Gutteil ablegen']:
    ['Probelauf · Kiste aufrichten und zuführen','Stopp · Lichtschranke meldet keine Kiste','Lichtschranke an die Halteposition versetzen','Kiste erkannt · Befüllung freigegeben','Vier Teile eingelegt · Kiste palettieren'];
  return {time,correction,fault,corrected,caption:caption[p<.33?0:p<.405?1:p<.51?2:p<(inspection?.6:.84)?3:4]};
}

export function createTrialKit(s,example,m){
  const inspect=example==='inspection',group=new T.Group();
  const red=new T.MeshStandardMaterial({color:0xf12d19,emissive:0xec1808,emissiveIntensity:1.55});
  const lamp=box(group,m.green,0,0,0,.065,.09,.065);
  const indicator=new T.Mesh(new T.RingGeometry(.14,.155,64),new T.MeshBasicMaterial({color:0xff4326,side:T.DoubleSide}));
  indicator.rotation.x=-Math.PI/2;group.add(indicator);
  const slide=new T.Group();group.add(slide);
  if(inspect){
    box(group,m.steel,0,3.94,-.95,.68,.045,.065);
    const cone=new T.Mesh(new T.CylinderGeometry(.036,.15,2.38,40,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}));
    cone.position.set(0,2.38,-.95);slide.add(cone);
  }else{
    box(group,m.steel,0,1.58,.44,1,.05,.05);
    box(slide,m.navy,0,1.69,.44,.08,.23,.055);
    box(slide,m.amber,0,1.81,.42,.12,.105,.1);
    box(slide,m.black,0,1.81,.365,.065,.065,.025);
    box(slide,m.green,0,1.81,0,.008,.008,.73);
  }
  return {group,update(state){
    const shift=(inspect?.255:-.46)*(1-state.correction);
    slide.position.x=shift;
    const signal=state.fault?red:state.corrected?m.green:m.amber;
    lamp.material=signal;
    lamp.position.set(shift,inspect?3.965:1.91,inspect?-.95:.43);
    indicator.visible=state.fault;
    indicator.position.set(shift,inspect?1.19:1.83,inspect?-.95:.38);
    if(inspect){
      s.optics.position.x=shift;
      s.beam.visible=false;
      slide.visible=state.fault||state.time>=7.4&&state.time<9;
      slide.children[0].material.color.copy(signal.color);
    }else{
      slide.children[3].material=signal;
      slide.children[3].visible=state.time<20.6;
    }
  }};
}
