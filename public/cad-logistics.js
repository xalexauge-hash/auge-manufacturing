import {createCartController} from './cad-iot.js';
import * as T from './vendor/three.module.js';
import {box,chamferBox} from './cad-components.js';
import {createCart} from './cad-cart.js';
import {cartState} from './cad-timeline.js';
const dock=-2.48, transfer=1.31;

// The PLC display follows the same clock as the gripper, even when scrubbing.
export function inspectionTerminal(m){
  const group=new T.Group();
  chamferBox(group,m.navy,1.17,1.014,.75,.66,.058,.4,.012);
  box(group,m.satin,1.17,1.32,.68,.095,.64,.078);
  chamferBox(group,m.black,1.17,1.62,.73,1.05,.735,.085,.025);
  const c=document.createElement('canvas');c.width=768;c.height=512;
  const ctx=c.getContext('2d'),texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const screen=new T.Mesh(new T.PlaneGeometry(.985,.66),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  group.add(screen);screen.position.set(1.17,1.62,.774);
  let last='';
  function record(count,cart=1){
    const id=count+'-'+cart;if(id===last)return;last=id;
    ctx.fillStyle='#102733';ctx.fillRect(0,0,768,512);
    ctx.fillStyle='#fff';ctx.font='bold 42px Arial';ctx.fillText('Prüfprotokoll',38,67);
    ctx.fillStyle='#a5d6e0';ctx.font='30px monospace';ctx.fillText('WAGEN '+String.fromCharCode(64+cart),538,67);
    for(let i=0;i<16;i++){
      const x=38+176*(i%4),y=100+76*Math.floor(i/4);
      ctx.fillStyle=i<count?'#11705e':'#254350';ctx.fillRect(x,y,162,65);
      ctx.fillStyle=i<count?'#e7fff5':'#88a4ae';ctx.font='bold 30px monospace';
      ctx.fillText(String.fromCharCode(65+Math.floor(i/4))+(i%4+1)+(i<count?'  i.O.':'   –'),x+16,y+43);
    }
    ctx.fillStyle='#a1f9d1';ctx.font='bold 33px Arial';
    ctx.fillText(count===16?'16 / 16    Protokoll gespeichert':count+' / 16    Gehäuse geprüft',38,467);
    texture.needsUpdate=true;
  }
  record(0);
  return {group,record};
}

export function createLogistics(scene,s,m,batch){
  const cart=createCart(m,{telescopic:true}),holder=new T.Group();scene.add(holder);
  const bay=new T.Group();bay.position.set(dock,0,.75);holder.add(bay);bay.add(cart.group);
  const {group,lift,trays,parts}=cart;
  const carrier=new T.Group();holder.add(carrier);
  for(const z of [.32,1.18]){
    box(carrier,m.satin,-1.89,.962,z,.4,.044,.035);
    box(carrier,m.navy,-1.17,1.014,z,.98,.058,.041);
    for(let i=0;i<8;i++)box(carrier,m.chrome,-1.61+i*.12,1.046,z,.044,.008,.035);
  }
  const shoe=new T.Group();holder.add(shoe);
  box(shoe,m.chrome,0,1.018,.75,.032,.066,.83);
  for(const z of [.323,1.177])box(shoe,m.amber,0,1.03,z,.06,.062,.047);
  const tag=box(group,m.amber,0,.151,.457,.29,.04,.008);
  const controller=createCartController(group,m,batch);
  batch(lift);batch(carrier);
  return (time)=>{
    holder.visible=time!==null;
    s.input.visible=time===null;
    s.parts.forEach(p=>p.visible=true);
    if(time===null){s.terminal.record(0);return;}
    const state=cartState(time);
    controller(state);
    const {tray,extension,local,count,next,approach,away}=state;
    tag.material=next?m.plastic:count===16?m.green:m.amber;
    lift.position.y=state.lift*.245;
    cart.walk(-6*(1-approach),away,state);
    shoe.position.x=-.763-transfer*(1-extension);
    shoe.visible=approach===1&&time>=5&&time<119.4;
    const run=extension===1;
    trays.forEach((g,i)=>{
      g.position.x=i===tray?extension*transfer:0;
      parts[i].forEach(part=>part.visible=!run||i!==tray);
    });
    const result=s.update(local,true);
    s.parts.forEach(p=>p.visible=run);
    s.terminal.record(next?0:count,next?2:1);
    return {...result,...state};
  };
}
