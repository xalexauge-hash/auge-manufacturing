import * as T from './vendor/three.module.js';
import {box,fastener,chamferBox} from './cad-components.js';

const rounds=new Map();
function turned(g,mat,x,y,z,r,h,axis='y',segments=32){
  if(!rounds.has(segments))rounds.set(segments,new T.CylinderGeometry(1,1,1,segments));
  const o=new T.Mesh(rounds.get(segments),mat);
  o.scale.set(r,h,r);o.position.set(x,y,z);
  if(axis==='z')o.rotation.x=Math.PI/2;
  if(axis==='x')o.rotation.z=Math.PI/2;
  o.castShadow=o.receiveShadow=true;g.add(o);return o;
}
function hose(g,mat,r,...points){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  const mesh=new T.Mesh(new T.TubeGeometry(path,34,r,8,false),mat);
  mesh.castShadow=true;g.add(mesh);
}
function plate(g,text,x,y,z,width){
  const c=document.createElement('canvas');c.width=768;c.height=124;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#192832';ctx.fillRect(0,0,768,124);
  ctx.fillStyle='#fff';ctx.font='bold 64px Arial';ctx.fillText('AUGÉ',26,83);
  ctx.fillStyle='#e24043';ctx.fillRect(229,24,7,76);
  ctx.fillStyle='#d5dee0';ctx.font='500 40px monospace';ctx.fillText(text,265,76,465);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const tag=new T.Mesh(new T.PlaneGeometry(width,width*124/768),new T.MeshStandardMaterial({map:texture,roughness:.43,metalness:.2}));
  tag.position.set(x,y,z);g.add(tag);
}

export function inspectionBase(g,m,w,d,h){
  // Load-bearing perimeter rails, recessed access doors and levelling spindles.
  const half=w/2, front=d/2;
  for(const z of [-front+.1,front-.1]){
    for(const y of [.215,h-.13]){
      box(g,m.satin,0,y,z,w-.19,.095,.082);
      for(const dy of [-.023,.023])box(g,m.dark,0,y+dy,z+.0415,w-.21,.006,.003);
    }
    for(const x of [-half+.1,half-.1]){
      turned(g,m.chrome,x,.078,z,.024,.094);
      turned(g,m.steel,x,.056,z,.043,.023,'y',6);
      chamferBox(g,m.steel,x,h-.096,z,.178,.05,.16,.006);
      for(const dx of [-.058,.058])fastener(g,m,x+dx,h-.126,z+.082,.012,'z');
    }
  }
  for(const side of [-1,1]){
    const x=side*(half-.1);
    for(const y of [.215,h-.13])box(g,m.satin,x,y,0,.082,.095,d-.24);
    chamferBox(g,m.navy,x,.558,0,.032,.59,d-.29,.007);
    for(let i=0;i<13;i++)box(g,m.black,x+side*.017,.43+i*.021,-.45,.003,.008,.52);
  }
  const pitch=(w-.32)/4;
  box(g,m.dark,0,.544,front-.16,w-.27,.59,.075);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*pitch,z=front-.11;
    chamferBox(g,i===0?m.navy:m.satin,x,.542,z,pitch-.012,.548,.028,.007);
    for(const y of [.345,.735])turned(g,m.steel,x-pitch*.46,y,z+.016,.014,.078);
    turned(g,m.chrome,x+pitch*.39,.69,z+.021,.028,.018,'z');
    box(g,m.black,x+pitch*.39,.69,z+.031,.021,.005,.002);
    if(i===0)for(let k=0;k<8;k++)box(g,m.black,x,.35+k*.022,z+.015,.48,.009,.003);
  }
  for(const x of [-1.62,1.62])for(const z of [-1.19,1.19]){
    for(let k=0;k<5;k++)turned(g,m.dark,x+(x<0?1:-1)*k*.12,h+.0003,z,.009,.001);
  }
  plate(g,'VISION   /   01',-1.325,.661,front-.094,.57);
}

export function opticsDetail(gantry,optics,m){
  // Fixed carriage and moving lens barrel. Retain the original lens clearance.
  for(const x of [-.48,.48]){
    for(const dx of [-.067,.067])for(const z of [-1.38,-1.26])
      fastener(gantry,m,x+dx,1.001,z,.012);
    chamferBox(gantry,m.steel,x,3.911,-1.266,.138,.145,.024,.008);
    for(const dx of [-.043,.043])for(const y of [3.87,3.95])fastener(gantry,m,x+dx,y,-1.249,.011,'z');
    for(let k=0;k<6;k++)box(gantry,m.black,x,1.2+k*.455,-1.321,.079,.018,.079);
  }
  hose(gantry,m.rubber,.011,[-.518,1,-1.33],[-.526,2.38,-1.33],[-.526,3.89,-1.33],[-.46,3.999,-1.33],[-.08,4.007,-1.33],[0,4.017,-1.04],[0,3.96,-.95]);
  box(gantry,m.satin,0,3.927,-.95,.685,.04,.144);
  for(const x of [-.308,.308])fastener(gantry,m,x,3.953,-.95,.012);
  for(const x of [-.09,.09])for(const y of [3.745,3.874])fastener(optics,m,x,y,-.847,.009,'z');
  for(let i=0;i<6;i++)box(optics,m.steel,0,3.752+i*.018,-.848,.115,.006,.005);
  for(const side of [-1,1])for(let i=0;i<7;i++)
    box(optics,m.dark,side*.109,3.81,-1.021+.023*i,.009,.137,.01);
  for(const [y,r,h,mat] of [[3.711,.087,.013,m.satin],[3.691,.081,.013,m.rubber],[3.666,.078,.009,m.chrome],[3.631,.083,.012,m.navy],[3.615,.124,.009,m.dark],[3.582,.122,.01,m.steel]])
    turned(optics,mat,0,y,-.95,r,h);
  for(let k=0;k<32;k++){
    const a=2*Math.PI*k/32;
    turned(optics,m.black,Math.cos(a)*.075,3.648,-.95+.075*Math.sin(a),.0028,.025,'y',6);
    turned(optics,m.bright,Math.cos(a)*.093,3.576,-.95+.093*Math.sin(a),.005,.002,'y',8);
  }
  turned(optics,m.green,.073,3.811,-.846,.007,.006,'z');
}

export function machiningDetail(g,spindle,m){
  // Faceplate with removable panels, linear guides and a keyed tool holder.
  for(const side of [-1,1]){
    const x=side*.16;
    box(g,m.chrome,x,1.51,-.482,.032,1.04,.028);
    for(let k=0;k<9;k++)fastener(g,m,x,1.075+k*.11,-.463,.006,'z');
    for(const z of [-.205,.205])fastener(g,m,side*.38,.911,z,.017);
    for(const y of [1.459,1.851])fastener(spindle,m,x,y,.174,.011,'z');
    for(let i=0;i<9;i++)box(spindle,m.dark,side*.19,1.525+i*.026,0,.004,.012,.193);
    for(let i=0;i<6;i++)turned(spindle,m.navy,side*.15,1.235+i*.02,.15,.019,.012);
  }
  chamferBox(spindle,m.dark,0,1.414,0,.392,.071,.352,.01);
  chamferBox(spindle,m.satin,0,1.92,0,.386,.034,.348,.007);
  plate(spindle,'MILL   /   03',0,1.784,.171,.293);
  for(const [y,r,h,mat] of [[1.375,.15,.019,m.steel],[1.339,.132,.007,m.navy],[1.30,.134,.015,m.chrome],[1.28,.092,.012,m.steel],[1.24,.077,.012,m.chrome],[1.212,.063,.017,m.bright]])
    turned(spindle,mat,0,y,0,r,h);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    turned(spindle,m.black,.074*Math.cos(a),1.258,.074*Math.sin(a),.006,.026,'y',8);
  }
  // Motor saddle slides in X while its telescoping ram follows Z and depth.
  const saddle=new T.Group();g.add(saddle);
  chamferBox(saddle,m.navy,0,1.74,-.41,.4,.423,.103,.015);
  const ram=box(saddle,m.steel,0,1.74,-.25,.25,.225,.25);
  for(const x of [-.13,.13])fastener(saddle,m,x,1.882,-.355,.012,'z');
  return ()=>{
    saddle.position.set(spindle.position.x,spindle.position.y,0);
    ram.scale.z=spindle.position.z+.20;
    ram.position.z=-.367+ram.scale.z/2;
  };
}
