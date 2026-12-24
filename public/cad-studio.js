import { box } from './cad-components.js';

// Render the two locations with the same lighting rig for consistent product colours.
export function createStudio(T, renderer, scene) {
  const color = hex => new T.Color(hex);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .96;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  scene.background = color(0xe4ebee);
  scene.fog = new T.FogExp2(0xdce6eb, .020);
  const hemisphere = new T.HemisphereLight(0xeaf4ff, 0x918e85, 1.34);
  const key = new T.DirectionalLight(0xfff6e8, 3.05);
  key.position.set(4.5, 10, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left:-8, right:8, top:8, bottom:-8, near:.1, far:26});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -.00015;
  key.shadow.normalBias = .008;
  key.shadow.radius = 3;
  const rim = new T.DirectionalLight(0xe1f2ff, 2.1);
  rim.position.set(-5, 5, -6);
  const fill = new T.DirectionalLight(0xe3edff, .82);
  fill.position.set(-6, 3, 5);
  scene.add(hemisphere, key, fill, rim);

  // Reflection cards are HDR sources solely for the prefiltered environment.
  const cards = new T.Scene();
  cards.background = color(0x677785);
  for (const [pos, size, intensity] of [
    [[0, 7, 0],[8, .15, 5], 2.6], [[-5, 3, 1],[.1, 4, 8], 2.1],
    [[6, 3, -1],[.1, 5, 1.8], 3.7], [[2, 4, -7],[9, 1.5, .15], 3.9],
    [[-1, 2, 7],[5, 3, .15], 1.5], [[0, -3, 0],[18,.1,18], .28]
  ]) {
    const panel = new T.Mesh(new T.BoxGeometry(...size), new T.MeshBasicMaterial({color:color(0xffffff).multiplyScalar(intensity)}));
    panel.position.set(...pos); cards.add(panel);
  }
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(cards, .035).texture;
  pmrem.dispose();
  cards.children.forEach(c => { c.geometry.dispose(); c.material.dispose(); });

  const finish = (hex, roughness=.66, metalness=.12) => new T.MeshStandardMaterial({color:hex, roughness, metalness});
  const concrete=finish(0x9ca8af,.68,.06), steel=finish(0x566571,.36,.52), aluminum=finish(0xb6c1ca,.32,.6);
  const ivory=finish(0xd0d8dc), ink=finish(0x283c48), dark=finish(0x24353d), pale=finish(0x9aa9b0);
  const amber=finish(0xe7ac42), red=finish(0xad2129), blue=finish(0x366273), wood=finish(0xb4946a);
  const daylight = new T.MeshBasicMaterial({color:color(0xe4f6ff).multiplyScalar(2.2)});
  const fixture = new T.MeshBasicMaterial({color:color(0xfffcf4).multiplyScalar(3)});
  const floor = new T.Mesh(new T.PlaneGeometry(90,90), concrete);
  floor.rotation.x=-Math.PI/2; floor.position.y=-.003; floor.receiveShadow=true; scene.add(floor);

  // Fine, deterministic aggregate and expansion joints in the epoxy floor.
  const surface=document.createElement('canvas'); surface.width=surface.height=512;
  const ctx=surface.getContext('2d'), pixels=ctx.createImageData(512,512);
  let seed=105;
  for(let i=0;i<pixels.data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223|0;
    const value=241+(seed>>>28);
    pixels.data.set([value,value,value,255],i);
  }
  ctx.putImageData(pixels,0,0);
  ctx.fillStyle='rgba(58,72,80,.34)';ctx.fillRect(0,0,1.3,512);ctx.fillRect(0,0,512,1.3);
  const surfaceMap=new T.CanvasTexture(surface);
  surfaceMap.colorSpace=T.SRGBColorSpace;
  surfaceMap.wrapS=surfaceMap.wrapT=T.RepeatWrapping;
  surfaceMap.repeat.set(30,30);surfaceMap.offset.set(.4,.55);surfaceMap.anisotropy=4;
  concrete.map=surfaceMap;

  function group(parent) { const g=new T.Group(); parent.add(g); return g; }
  // Each wall is one draw call per finish, independent of the number of drawers, louvers or studs.
  function batch(g) {
    const buckets=new Map();
    for(const c of [...g.children]){
      if(!c.isMesh || c.geometry.type!=='BoxGeometry')continue;
      if(!buckets.has(c.material))buckets.set(c.material,[]);
      buckets.get(c.material).push(c);
    }
    for(const [mat,items] of buckets){
      const b=new T.InstancedMesh(items[0].geometry,mat,items.length);
      items.forEach((c,i)=>{c.updateMatrix();b.setMatrixAt(i,c.matrix);g.remove(c);});
      b.receiveShadow=true;g.add(b);
    }
  }
  function sign(parent, line, x,y,z,w,h,background,foreground){
    const c=document.createElement('canvas');c.width=1024;c.height=160;
    const pen=c.getContext('2d');pen.fillStyle=background;pen.fillRect(0,0,c.width,c.height);
    pen.fillStyle=foreground;pen.font='bold 83px Arial';pen.textAlign='center';pen.textBaseline='middle';pen.fillText(line,512,85,955);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
    plane.position.set(x,y,z);parent.add(plane);
  }
  function makeWall(workshop, side){
    const wall=group(scene), stripe=workshop?red:blue;
    box(wall,ivory,0,3.8,-.09,26,7.6,.18);
    box(wall,pale,0,.62,.01,26,1.24,.035);
    box(wall,steel,0,.08,.04,26,.16,.08);
    box(wall,stripe,0,1.29,.032,26,.085,.035);
    for(let i=-12;i<=12;i+=4){
      box(wall,aluminum,i,3.6,.07,.14,7.2,.15);
      box(wall,steel,i,.2,.08,.24,.4,.19);
      box(wall,steel,i,5.6,.22,.21,.23,.48);
    }
    for(const y of [5.56,5.74])box(wall,steel,0,y,.36,26,.09,.08);
    for(let i=-10;i<=10;i+=4){
      box(wall,steel,i,4.07,.03,3.73,1.63,.085);
      box(wall,daylight,i,4.07,.079,3.62,1.53,.022);
      for(const dx of [-.9,0,.9])box(wall,aluminum,i+dx,4.07,.11,.041,1.55,.05);
      box(wall,aluminum,i,4.29,.11,3.65,.044,.055);
      box(wall,ivory,i,3.22,.13,3.82,.065,.26);
    }
    if(side){
      for(const x of [-5,3]){
        box(wall,steel,x,1.17,.145,1.3,2.34,.16);
        box(wall,ivory,x,1.14,.24,1.17,2.28,.04);
        box(wall,ink,x,1.62,.266,.83,.76,.02);
        box(wall,aluminum,x+.44,1,.28,.14,.035,.065);
      }
    } else if(workshop){
      for(const origin of [-4.6,1.85]){
        box(wall,dark,origin,.14,.53,3.15,.22,.75);
        box(wall,ink,origin,.56,.52,3.18,.81,.76);
        for(const dx of [-1.04,0,1.04])for(let i=0;i<5;i++){
          const y=.244+i*.155;
          box(wall,blue,origin+dx,y,.919,1.01,.14,.043);
          box(wall,aluminum,origin+dx,y+.035,.95,.84,.025,.025);
        }
        box(wall,wood,origin,1,.53,3.31,.085,.94);
        box(wall,steel,origin,1.77,.23,3.18,1.45,.09);
        for(let i=0;i<12;i++){
          const x=origin-1.42+i*.256;
          box(wall,i%4===0?red:aluminum,x,1.79+.045*(i%3),.313,.045,.36-.012*i,.065);
          box(wall,dark,x,1.62+.05*(i%3),.32,.068,.13,.076);
        }
        box(wall,ink,origin,2.54,.41,3.2,.11,.52);
        box(wall,fixture,origin,2.48,.65,3,.035,.05);
      }
      sign(wall,'AUGÉ   /   MONTAGE',1.85,2.89,.16,3.3,.51,'#223742','#ffffff');
    } else {
      for(const x of [-5.95,2.1]){
        box(wall,steel,x,1.55,.145,3.68,3.1,.19);
        for(let i=0;i<12;i++)box(wall,i===7?ink:pale,x,.135+i*.245,.255,3.35,.233,.06);
        for(const dx of [-1.8,1.8]){
          box(wall,amber,x+dx,.41,.69,.14,.82,.14);
          box(wall,dark,x+dx,.65,.69,.145,.12,.145);
          box(wall,steel,x+dx,.035,.69,.26,.07,.26);
        }
        sign(wall,x<0?'PRODUKTION   /   01':'PRODUKTION   /   02',x,2.7,.305,2.3,.36,'#315565','#ffffff');
      }
    }
    batch(wall);
    if(side)wall.rotation.y=Math.PI/2;
    return wall;
  }
  const rooms={};
  for(const name of ['customer','workshop']){
    const workshop=name==='workshop', rear=makeWall(workshop,false), side=makeWall(workshop,true);
    const marks=group(scene);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=sx*3.1,z=sz*2.35;
      box(marks,workshop?ivory:amber,x-sx*.35,.0002,z,.74,.001,.04);
      box(marks,workshop?ivory:amber,x,.0002,z-sz*.35,.04,.001,.7);
    }
    batch(marks);rooms[name]={rear,side,marks};
  }
  let active,lastKey='';
  const previous=scene.onBeforeRender;
  scene.onBeforeRender=function(...args){
    previous?.apply(this,args);
    const camera=args[2];
    if(!active||!camera)return;
    // Keep an open sightline when visitors orbit around the work cell.
    active.rear.visible=camera.position.z>active.rear.position.z+1.5;
    active.side.visible=camera.position.x>active.side.position.x+1.5;
  };
  function update(location,example,shipping=0){
    const id=location+example+shipping;if(lastKey===id)return;lastKey=id;
    const wide=example==='packaging', shop=location==='workshop';
    active=rooms[shop?'workshop':'customer'];
    Object.values(rooms).forEach(room=>Object.values(room).forEach(o=>o.visible=room===active));
    active.rear.position.z=wide?-8:-4.7;
    active.side.position.x=(wide?-7.7:-5.2)-shipping*34;
    active.marks.scale.set(wide?1.67:1,1,wide?1.88:1);
    active.marks.position.z=wide?-1.98:0;
    concrete.color.set(shop?0xb7c1c5:0x9eaeb5);
    hemisphere.intensity=shop?1.52:1.28;
    key.color.set(shop?0xfff6eb:0xfffafe);
  }
  update('customer','inspection');
  return {update};
}
