import * as T from './vendor/three.module.js';
import {box,chamferBox,housingPart} from './cad-components.js';

const point=(...args)=>new T.Vector3(...args);
const ease=T.MathUtils.smoothstep;

function canvasMap(width,height,paint){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  paint(c.getContext('2d'));
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

function panel(g,map,x,y,z,w,h,flat=false){
  const mat=new T.MeshBasicMaterial({map,toneMapped:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  if(flat)mesh.rotation.x=-Math.PI/2;
  mesh.position.set(x,y,z);g.add(mesh);
  return mesh;
}

// A physical workstation beside the glazed partition to the customer's line.
function office(g,m){
  const ivory=new T.MeshStandardMaterial({color:0xe6e7e4,roughness:.7});
  const paint=new T.MeshStandardMaterial({color:0x326673,roughness:.47});
  const daylight=new T.MeshBasicMaterial({color:0xc9dce4});
  box(g,daylight,0,1,-2,15,5,.02);
  box(g,m.satin,0,-.753,0,12,.04,8);
  for(const x of [-.84,.84])box(g,m.steel,x,-.385,.12,.064,.695,.51);
  for(let i=-6;i<=6;i++){
    box(g,ivory,i*.45,.68,-1.95,.033,2,.03);
    box(g,m.steel,i*.35,.05,-1.56,.024,.98,.04);
    for(const y of [-.21,.04,.29]){
      box(g,m.amber,i*.35,y,-1.56,.35,.025,.17);
      box(g,paint,i*.35+.17,y+.106,-1.56,.283,.18,.18);
      box(g,ivory,i*.35+.12,y+.118,-1.466,.085,.043,.004);
    }
  }
  box(g,ivory,0,-.46,-.57,5,1.14,.06);
  box(g,paint,0,.084,-.53,5,.052,.025);
  box(g,m.satin,0,.138,-.56,5,.039,.08);
  for(let i=-3;i<=3;i++)box(g,m.steel,i*.76+.14,.71,-.56,.04,1.13,.043);
  box(g,m.glass,0,.71,-.56,5,1.13,.012).castShadow=false;

  chamferBox(g,m.woodLight,0,-.021,.096,1.88,.042,.85,.006);
  for(let i=0;i<4;i++){
    const x=-.68+i*.061;
    chamferBox(g,[m.navy,paint,m.plastic,ivory][i],x,.154,-.11,.059,.308,.26,.004);
    box(g,ivory,x,.191,.021,.042,.177,.002);
    for(const y of [.23,.244,.248])box(g,m.steel,x,y,.0225,.031,.001,.001);
    box(g,m.navy,x,.121,.023,.042,.008,.001);
    const hole=new T.Mesh(new T.RingGeometry(.009,.013,24),m.satin);
    hole.position.set(x,.058,.022);g.add(hole);
  }
  const sample=housingPart(m);sample.position.set(-.426,.001,.16);sample.rotation.y=.35;
  sample.scale.setScalar(.68);g.add(sample);

  // The drawing and physical sample correspond to the same four-hole casting.
  const sheet=new T.Group();sheet.position.set(.475,.004,.217);sheet.rotation.y=-.19;g.add(sheet);
  chamferBox(sheet,m.navy,0,0,0,.223,.007,.312,.003);
  const draft=canvasMap(520,730,c=>{
    c.fillStyle='#fffcf3';c.fillRect(0,0,520,730);
    c.strokeStyle=c.fillStyle='#295268';c.lineWidth=3;
    c.strokeRect(16,16,488,698);
    c.font='bold 21px Arial';c.fillText('MUSTER  /  GEHÄUSE',52,101);
    c.strokeRect(82,163,356,292);c.strokeRect(105,185,310,248);
    for(const x of [152,368])for(const y of [228,389]){
      for(const r of [14,22]){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();}
      c.fillRect(x-30,y,60,1);c.fillRect(x,y-30,1,60);
    }
    c.strokeRect(82,515,356,96);c.strokeRect(82,586,356,25);
    c.fillRect(16,646,488,3);c.font='18px monospace';c.fillText('QS  /  04                     REV. A',47,690);
  });
  panel(sheet,draft,0,.004,0,.211,.297,true);
  box(sheet,m.satin,0,.008,-.141,.088,.008,.023);
  chamferBox(sheet,m.navy,.119,.001,.034,.011,.011,.134,.004);
  box(sheet,m.chrome,.119,.001,.104,.007,.007,.009);

  // Low-profile keyboard, grouped keycaps and mouse.
  chamferBox(g,m.black,-.035,.007,.261,.393,.014,.134,.005);
  const keys=[];
  for(let row=0;row<6;row++){
    for(let i=0;i<20;i++){
      if(row===5&&i>3&&i<10)continue;
      const space=row===5&&i===3;
      keys.push(chamferBox(g,m.rubber,-.216+(space?6:i)*.019,.016,.208+row*.021,space?.131:.017,.009,.017,.002));
    }
  }
  const normal=keys.filter(o=>o.scale.x<.02);
  const caps=new T.InstancedMesh(normal[0].geometry,m.rubber,normal.length);
  normal.forEach((key,i)=>{key.updateMatrix();caps.setMatrixAt(i,key.matrix);g.remove(key);});
  caps.castShadow=caps.receiveShadow=true;g.add(caps);
  const legends=canvasMap(1200,396,c=>{
    const rows=[
      'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Einf Pos1 Bild Num / * –',
      '^ 1 2 3 4 5 6 7 8 9 0 ß ´ ← Entf Ende 7 8 9 +',
      '⇥ Q W E R T Z U I O P Ü + ↵ ↑ ↓ 4 5 6 +',
      '⇪ A S D F G H J K L Ö Ä # ↵ ← → 1 2 3 ↵',
      '⇧ < Y X C V B N M , . – ⇧ Fn ↑ ↓ 0 , Del ↵',
      'Strg ⊞ Alt        Alt Fn Strg ← ↓ → 0 , ⌫ ↵'
    ];
    c.fillStyle='#d3dadd';c.font='16px Arial';c.textAlign='center';
    rows.forEach((row,i)=>row.split(' ').forEach((symbol,j)=>c.fillText(symbol,30+j*60,38+i*66,42)));
  });
  const legendPanel=panel(g,legends,-.0355,.0206,.2605,.38,.126,true);
  legendPanel.material.transparent=true;legendPanel.material.depthWrite=false;
  box(g,m.green,.148,.014,.205,.003,.002,.003);
  chamferBox(g,m.navy,.255,.002,.258,.167,.004,.204,.004);
  const mouse=new T.Mesh(new T.SphereGeometry(1,28,16),m.black);
  mouse.position.set(.248,.008,.243);mouse.scale.set(.034,.032,.056);
  mouse.castShadow=true;g.add(mouse);
  box(g,m.satin,.248,.037,.223,.005,.009,.014);

  chamferBox(g,m.dark,0,.007,-.048,.275,.014,.179,.006);
  chamferBox(g,m.satin,0,.161,-.091,.081,.303,.041,.009);
  chamferBox(g,m.black,0,.32,-.05,.362,.162,.051,.011);
  chamferBox(g,m.black,0,.317,-.014,.739,.43,.028,.007);
  box(g,m.green,.344,.108,.0004,.006,.0017,.001);
}

// Drawing layers follow the same order as the animated assemblies in cad-build.
const layers=[
  ['Grundgestell','Eingangstablett','Protokollanzeige','Prüfaufnahme','Kameraportal','Roboter','Schutzscheibe','Steuerung'],
  ['Unteres Band','Oberes Band','Teilezuführung','Sensorik','Aufrichten','Bestücken','Palettieren','Palettenplatz','Steuerung']
];

function interfaceMap(){
  return canvasMap(1600,900,c=>{
    c.fillStyle='#172c38';c.fillRect(0,0,1600,900);
    c.fillStyle='#284655';c.fillRect(0,84,312,776);
    c.fillStyle='#a5c5ce';c.font='20px monospace';c.fillText('X    Y    Z                 Perspektive     /     mm',940,887);
    c.fillStyle='#406170';c.fillRect(27,163,258,2);
  });
}

function backdrop(){
  return canvasMap(1288,776,c=>{
    const fade=c.createLinearGradient(0,0,0,776);
    fade.addColorStop(0,'#c4d5e0');fade.addColorStop(1,'#f5f8fa');
    c.fillStyle=fade;c.fillRect(0,0,1288,776);
    c.fillStyle='#416d8024';
    for(let i=0;i<1288;i+=40)c.fillRect(i,0,1,776);
    for(let i=0;i<776;i+=40)c.fillRect(0,i,1288,1);
    c.fillStyle='#355665';c.font='bold 21px Arial';
    for(const [x,y,colour,label] of [[85,0,'#ac3841','X'],[0,-74,'#367fc1','Y'],[-38,32,'#338a63','Z']]){
      c.strokeStyle=colour;c.lineWidth=4;c.beginPath();c.moveTo(81,680);c.lineTo(81+x,680+y);c.stroke();
      c.fillText(label,74+x*1.27,687+y*1.27);
    }
  });
}

export function createDesk(renderer,m){
  const room=new T.Scene(),eye=new T.PerspectiveCamera(36,1,.02,8);
  room.background=new T.Color(0xc9dce4);
  const view=new T.PerspectiveCamera(),grid=backdrop(),ui=interfaceMap();
  const light=new T.DirectionalLight(0xfff6e8,2.38);
  light.position.set(-.83,1.47,.72);light.castShadow=true;
  Object.assign(light.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.05,far:4});
  light.shadow.camera.updateProjectionMatrix();light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.001;
  room.add(light,new T.HemisphereLight(0xe4f6ff,0xd3cabc,.91));
  office(room,m);
  const px=.72/1600;
  panel(room,ui,0,.32,.001,.72,.405);
  const target=new T.WebGLRenderTarget(1288,776,{samples:Math.min(4,renderer.capabilities.maxSamples)});
  const viewport=panel(room,target.texture,156*px,.32-22*px,.0015,1288*px,776*px);
  viewport.material.toneMapped=true;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const focus=point();
  let last='';
  const models={
    press:['Einpressstation','Einschubwagen','Roboter','Grundgestell','Linearführung','Aufnahme','Pressenrahmen','Servoantrieb','Pressdorn','Magazin','Steuerung'],
    dose:['Dichtungsauftrag','Einschubwagen','Roboter','Grundgestell','Linearführung','Aufnahme','Portal','Linearachsen','Mischkopf','Sensorik','Steuerung']
  };
  return (scene,camera,step,p,inspect,example,center)=>{
    const concept=step===1,schematic=concept&&example==='dose';
    const entries=schematic?['Rohteilwagen','Zuführen','Positionieren','Dosierbahn','Ausfördern','Fertigteilwagen']:example?models[example].slice(1):layers[inspect?0:1];
    const cursor=concept ? .48+p*(entries.length-.48)/.7 : p*entries.length/.95;
    const index=schematic?[0,.16,.32,.42,.70,.84].findLastIndex(t=>p>=t):Math.min(entries.length-1,Math.floor(cursor));
    const key=[step,inspect,index,example].join('/');
    if(key!==last){
      last=key;
      const c=ui.image.getContext('2d');
      c.fillStyle='#172c38';c.fillRect(0,0,1600,84);
      c.fillStyle='#f9ffff';c.font='bold 37px Arial';
      c.fillText(concept?'02    KONZEPT':'03    KONSTRUKTION',29,55);
      c.fillStyle='#8fd5d7';c.font='30px Arial';
      c.fillText(example?models[example][0]:inspect?'Gehäuseprüfung':'Verpackungslinie',536,54);
      c.fillStyle='#c1d9e3';c.font='25px monospace';
      c.fillText(concept?'CAD   /   Layout':'CAD   /   3D-Modell',1249,53);
      c.fillStyle='#284655';c.fillRect(0,84,312,79);
      c.fillStyle='#cbecf7';c.font='bold 23px Arial';
      c.fillText(schematic?'MATERIALFLUSS':'BAUGRUPPEN',28,145);
      c.fillStyle='#284655';c.fillRect(0,170,312,690);
      entries.forEach((name,i)=>{
        const y=212+63*i;
        if(index===i){c.fillStyle='#397081';c.fillRect(0,y-33,312,53);}
        c.fillStyle=i<=index?'#edffff':'#b0c5ce';
        c.font='25px Arial';c.fillText(name,61,y+3);
        c.strokeStyle='#9fbac4';c.lineWidth=2;c.strokeRect(29,y-15,17,17);
        if(i<=index){c.fillStyle='#8ef4d4';c.fillRect(32,y-12,11,11);}
      });
      if(concept&&example!=='press'){
        c.fillStyle='#edffff';c.font='25px Arial';
        c.fillText('Materialfluss',61,822);
        c.fillStyle='#ff7777';c.fillRect(23,810,29,5);
      }
      ui.needsUpdate=true;
    }
    // Render the live, orbitable model at the viewport's aspect ratio. Undo
    // the outer canvas's portrait compensation so it isn't applied twice.
    focus.set(...(center??(inspect?[0,1.83,0]:[0,1,-1.2])));
    view.copy(camera);
    view.aspect=target.width/target.height;
    // Include both racks down to their wheels. The dose schematic uses a
    // shorter conveyor than the construction drawing and a steeper angle.
    const distance=example==='press'?7.7:schematic?8.95:example==='dose'?9.95:inspect?9.72:12.35;
    view.position.sub(focus).normalize().multiplyScalar(distance).add(focus);
    if(inspect)view.position.y-=.19;
    view.updateProjectionMatrix();
    room.environment=scene.environment;room.environmentIntensity=.68;
    const background=scene.background,previous=renderer.getRenderTarget();
    try{
      scene.background=grid;
      renderer.setRenderTarget(target);renderer.render(scene,view);
    }finally{
      renderer.setRenderTarget(previous);scene.background=background;
    }
    // Establish the site at the start; stay close enough to read the model
    // across the concept/construction cut, then pull back for manufacturing.
    const blend=reduced.matches?1:concept?ease(p,.04,.45):1-ease(p,.75,1);
    eye.aspect=camera.aspect;
    const z=Math.max(1.075-.32*blend,(1.43-.13*blend)/camera.aspect);
    eye.position.set(.306-.222*blend,.607-.19*blend,z);
    eye.lookAt(0,.248+.068*blend,0);
    eye.updateProjectionMatrix();
    renderer.render(room,eye);
  };
}
