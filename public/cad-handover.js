import * as T from './vendor/three.module.js';
import {box} from './cad-components.js';

const smooth=(p,a,b)=>T.MathUtils.smoothstep(p,a,b);
const vec=(...a)=>new T.Vector3(...a);

// Each transport frame is fitted to the actual bounds of its preassembled unit.
export function transportFrame(m,size,id,receipt=false) {
  const carrier=new T.Group(), shell=new T.Group(), cap=new T.Group();
  carrier.add(shell); shell.add(cap);
  const w=size.x+.21,h=size.y+.19,d=size.z+.21;
  for(const z of [-.42,0,.42]) box(carrier,m.wood,0,.05,d*z,w,.1,.09);
  box(carrier,m.woodLight,0,.125,0,w,.05,d);
  for(const sign of [-1,1]){
    box(shell,m.woodLight,0,h/2+.15,sign*d/2,w,h,.035);
    box(shell,m.woodLight,sign*w/2,h/2+.15,0,.035,h,d);
    for(const x of [-.47,0,.47]) box(shell,m.wood,w*x,h/2+.15,sign*(d/2+.037),.07,h,.04);
    for(const y of [.22,h+.08]) box(shell,m.wood,sign*(w/2+.037),y,0,.04,.09,d);
    box(cap,m.dark,w*.32*sign,h+.2,0,.045,.009,d+.13);
    for(const z of [-1,1])box(cap,m.dark,w*.32*sign,h/2+.17,z*(d/2+.065),.045,h+.06,.009);
  }
  box(cap,m.wood,0,h+.17,0,w+.08,.045,d+.08);
  const c=document.createElement('canvas');c.width=512;c.height=192;
  const ctx=c.getContext('2d');ctx.fillStyle='#f8f6ea';ctx.fillRect(0,0,512,192);
  ctx.fillStyle='#1b2b34';ctx.font='bold 62px Arial';ctx.fillText((receipt?'ZUKAUF / 0':'AUGÉ  /  0')+id,20,76);
  ctx.font='bold 35px Arial';ctx.fillText(receipt?'ROBOTER':'↑↑   OBEN',22,152);
  for(let i=0;i<38;i++)ctx.fillRect(256+6*i,108,1+i%4,52);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const badge=new T.Mesh(new T.PlaneGeometry(.68,.255),new T.MeshBasicMaterial({map:tex}));
  badge.position.set(0,h*.64+.15,d/2+.08);shell.add(badge);
  return {carrier,shell,cap,h};
}

export function createHandover(s,example,m){
  const packing=example==='packaging', group=new T.Group();
  const [base,upper,feed]=s.structure.children;
  const units=packing?[
    [base,upper,...s.structure.children.slice(3),...s.mechanics.children.filter(x=>!x.userData.stock)],
    [feed],...s.robots.children.map(arm=>[arm]),[s.controls]
  ]:[[s.structure,...s.mechanics.children.slice(0,3)],[s.mechanics.children[3]],[s.robots],[s.controls]];
  // Keep the left-to-right order of the stations during separation.
  const ordered=packing?[units[4],units[3],units[1],units[0],units[5],units[2]]
                       :[units[3],units[2],units[0],units[1]];
  const modules=ordered.map((items,i)=>{
    const bounds=new T.Box3();
    items.forEach(item=>bounds.expandByObject(item));
    const size=bounds.getSize(vec()),center=bounds.getCenter(vec());
    const frame=transportFrame(m,size,i+1);group.add(frame.carrier);
    return {...frame,baseUnit:items===units[0],items:items.map(item=>[item,item.position.clone()]),center,size,bottom:bounds.min.y};
  });
  const inventory=s.group.children.filter(x=>x.userData.stock||x.isSprite)
    .concat(s.structure.children.filter(x=>x.userData.stock),s.mechanics.children.filter(x=>x.userData.stock));
  const width=modules.reduce((n,x)=>n+x.size.x+.65,0);
  let edge=-width/2;
  for(const unit of modules){
    unit.x=edge+unit.size.x/2+.325;edge+=unit.size.x+.65;
  }
  let active=false;
  function reset(){
    group.visible=false;
    if(!active)return;
    for(const unit of modules)for(const [obj,origin] of unit.items)obj.position.copy(origin);
    for(const [obj,visible] of active)obj.visible=visible;
    active=false;
  }
  function update(p){
    group.visible=true;
    active=inventory.map(obj=>[obj,obj.visible]);
    inventory.forEach(obj=>obj.visible=false);
    const customer=p>=.47;
    const t=customer?(.83-p)/.36:p/.36;
    const spread=smooth(t,.115,.455),out=smooth(p,.36,.47),arrival=smooth(p,.47,.58);
    const travel=(customer?arrival-1:out)*(width+8);
    modules.forEach(({carrier,shell,cap,items,center,bottom,x,baseUnit})=>{
      const lift=smooth(t,0,.16)*(1-smooth(t,.34,.52));
      const delta=vec((x-center.x)*spread+travel,(.15-bottom)*spread+lift*(baseUnit?.25:packing?2.45:1.95),-center.z*spread);
      for(const [obj,origin] of items)obj.position.copy(origin).add(delta);
      carrier.visible=t>.37;
      carrier.position.set(x+travel,-.18*(1-smooth(t,.37,.49)),0);
      shell.visible=t>.5;
      shell.scale.y=Math.max(.001,smooth(t,.50,.76));
      cap.visible=t>.76;
      cap.position.y=(1-smooth(t,.76,.95))*.85;
    });
    const zoom=smooth(t,0,.51);
    return {zoom,width,customer,caption:p<.17?'Schnittstellen trennen · Baugruppen auf Transportgestelle setzen':p<.36?'Module nummerieren, einhausen und sichern':p<.47?'Verladung in Riedering':p<.58?'Anlieferung beim Kunden':p<.69?'Transportsicherungen lösen und Module auspacken':'Module ausrichten und Schnittstellen verbinden'};
  }
  return {group,update,reset};
}
