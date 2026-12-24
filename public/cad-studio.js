import { box } from './cad-components.js';

// Render the two locations with the same lighting rig for consistent product colours.
export function createStudio(T, renderer, scene) {
  const color = hex => new T.Color(hex);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .91;
  renderer.shadowMap.enabled = true;
  // PCFSoft ignores the filter radius. PCF gives soft edges at a predictable
  // world-space width without another light or a variance-shadow blur pass.
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.background = color(0xd6e0e5);
  scene.fog = new T.FogExp2(0xd0dce3, .015);
  const hemisphere = new T.HemisphereLight(0xd7e9ff, 0xab9e8d, .62);
  const key = new T.DirectionalLight(0xfff6e8, 3.25);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -.00007;
  key.shadow.normalBias = .002;
  key.shadow.radius = 2.1;
  const rim = new T.DirectionalLight(0xd7ebff, 1.24);
  rim.position.set(-4, 4.5, -7);
  const fill = new T.DirectionalLight(0xf4f8ff, .43);
  fill.position.set(-5, 2, 4);
  scene.add(hemisphere, key, key.target, fill, rim);

  // The HDR cyclorama and softboxes are reflected by the metal, never drawn
  // directly. Bake only once. Wide gradients show curvature, narrow strip
  // lights catch machined chamfers, and black flags keep adjacent faces apart.
  const cards = new T.Scene();
  function lightSurface(geometry, getColour) {
    const xyz=geometry.getAttribute('position'), uv=geometry.getAttribute('uv');
    const rgb=new Float32Array(xyz.count*3);
    for(let i=0;i<xyz.count;i++){
      getColour(uv.getX(i),uv.getY(i),xyz.getY(i)).toArray(rgb,3*i);
    }
    geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
    const surface=new T.Mesh(geometry,new T.MeshBasicMaterial({
      vertexColors:true,side:T.DoubleSide,toneMapped:false
    }));
    cards.add(surface);
    return surface;
  }
  lightSurface(new T.SphereGeometry(32,32,36),(_u,_v,y)=>{
    const t=y/32;
    const floorTone=color(0xb7b3a8).multiplyScalar(.52);
    const skyTone=color(0xc9d9e7).multiplyScalar(.58);
    return color(0x293138).lerp(t<0?floorTone:skyTone,Math.pow(Math.abs(t),.48));
  });
  const panels=[
    // Centre, width, height, peak linear radiance, tint, gradient axis.
    [[2.8,6,3],6,4.1,3.8,0xfff8ec,1],
    [[-4.8,3.7,1],2.2,6,3.2,0xe7f5ff,0],
    [[-5.8,1,4],.48,5,4.5,0xf6faff,0],
    [[5.6,1,-1.7],1.3,4.6,4.2,0xf1f6ff,0],
    [[.5,3.2,-6.8],10,1.3,4.3,0xe3f0ff,1],
    [[.5,5.3,-6.8],10,.24,7.3,0xf4faff,1],
    [[1,.7,6],6,2.4,.85,0xf2f5ff,1],
    [[-2.7,.1,5],1.5,5,.018,0x8097ad,0],
    [[5,.5,1.2],.85,4,.016,0x8e9ba8,0],
    [[-1.6,6.8,-1],.45,7,5.6,0xfff9f4,0]
  ];
  for (const [pos,w,h,peak,tint,axis] of panels) {
    const panel=lightSurface(new T.PlaneGeometry(w,h,24,24),(u,v)=>{
      const x=axis?v:u, edge=Math.min(u,v,1-u,1-v);
      const falloff=(.08+.92*Math.sin(Math.PI*x)**.68)*(.52+.48*T.MathUtils.smoothstep(edge,0,.065));
      return color(tint).multiplyScalar(peak*falloff);
    });
    panel.position.set(...pos);panel.lookAt(0,0,0);
  }
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(cards, .012,.1,50).texture;
  scene.environmentIntensity=.87;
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

  // The same tiled data drives albedo, bump and roughness. Noise at three
  // scales avoids a uniform sandpaper look, even in the close machining shot.
  const n=512,rgba=new Uint8Array(n*n*4),relief=new Uint8Array(n*n*4);
  let seed=105;
  const noise=()=>{
    seed=Math.imul(seed,1664525)+1013904223|0;
    return (seed>>>8)/16777216;
  };
  function field(count){
    const values=Float32Array.from({length:count*count},noise);
    return (x,y)=>{
      const u=x*count/n,v=y*count/n,i=Math.floor(u),j=Math.floor(v);
      const at=(a,b)=>values[(a%count)+(b%count)*count];
      const mix=T.MathUtils.lerp;
      return mix(mix(at(i,j),at(i+1,j),u-i),mix(at(i,j+1),at(i+1,j+1),u-i),v-j);
    };
  }
  const cloud=field(8),grain=field(80);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+y*n),aggregate=grain(x,y),clouds=cloud(x,y),fleck=noise();
    const joint=x===0||y===0;
    const shade=joint?162:221+clouds*12+aggregate*8+fleck*12;
    rgba[i]=rgba[i+1]=rgba[i+2]=shade;rgba[i+3]=255;
    relief[i]=joint?32:132+aggregate*44+fleck*32;
    relief[i+1]=joint?251:141+clouds*26+aggregate*22+fleck*23;
    relief[i+2]=0;relief[i+3]=255;
  }
  function tile(data){
    const map=new T.DataTexture(data,n,n,T.RGBAFormat);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(30,30);map.offset.set(.4,.55);
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
    return map;
  }
  concrete.map=tile(rgba);concrete.map.colorSpace=T.SRGBColorSpace;
  concrete.bumpMap=concrete.roughnessMap=tile(relief);
  concrete.bumpScale=.00065;concrete.roughness=.86;

  // Frosted upper glazing falls off towards the sill, where it meets the frame.
  const windowPixels=new Uint8Array(64*4);
  for(let i=0;i<64;i++){
    const t=i/63;
    const value=102+142*Math.sin(t*1.65)**.73;
    windowPixels.set([value*.94,value*.98,value,255],4*i);
  }
  daylight.map=new T.DataTexture(windowPixels,1,64,T.RGBAFormat);
  daylight.map.magFilter=T.LinearFilter;daylight.map.needsUpdate=true;
  daylight.color.set(0xe4f6ff).multiplyScalar(1.7);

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
      b.receiveShadow=true;b.castShadow=mat!==fixture&&mat!==daylight;g.add(b);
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
    for(let i=-12;i<=12;i+=2){
      box(wall,pale,i,3.82,.005,.012,7.5,.008);
      for(const y of [.23,1.12,2.96,5.1])box(wall,steel,i,y,.043,.027,.027,.014);
    }
    // Shadow reveals, a service raceway and closely spaced hanger brackets.
    box(wall,steel,0,3.11,.064,26,.056,.07);
    box(wall,aluminum,0,3.137,.085,26,.022,.09);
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
        box(wall,steel,x,1.62,.266,.88,.81,.02);
        box(wall,ink,x,1.62,.284,.79,.72,.022);
        box(wall,aluminum,x,.22,.266,1.14,.36,.016);
        for(const y of [.4,1.8,2.1])box(wall,steel,x-.57,y,.278,.032,.12,.04);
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
          box(wall,aluminum,x+dx*.95,1.55,.29,.052,3.09,.05);
          box(wall,ink,x+dx,1.32,.32,.13,.24,.14);
          box(wall,amber,x+dx,1.38,.398,.073,.065,.022);
          box(wall,amber,x+dx,.41,.69,.14,.82,.14);
          box(wall,dark,x+dx,.65,.69,.145,.12,.145);
          box(wall,steel,x+dx,.035,.69,.26,.07,.26);
        }
        sign(wall,x<0?'PRODUKTION   /   01':'PRODUKTION   /   02',x,2.7,.305,2.3,.36,'#315565','#ffffff');
      }
    }
    if(!workshop&&!side){
      // Customer intralogistics. High-bay bins and a dedicated handover aisle.
      for(const x of [-9,-1.96,5.98]){
        for(const dx of [-1.52,1.52])for(const z of [.33,1.32])
          box(wall,blue,x+dx,1.61,z,.095,3.22,.095);
        for(let i=0;i<4;i++){
          const y=.16+i*.735;
          for(const z of [.33,1.32])box(wall,amber,x,y,z,3.15,.095,.086);
          box(wall,steel,x,y,.81,3.1,.07,.99);
          for(let j=0;j<3;j++){
            const cx=x+.95*(j-1);
            if((i+j)%5===0)continue;
            box(wall,(j+i)%2?blue:ink,cx,y+.322,.81,.87,.55,.88);
            box(wall,steel,cx,y+.576,.81,.91,.055,.92);
            box(wall,ivory,cx,y+.325,1.26,.39,.148,.019);
            for(let k=0;k<8;k++)box(wall,dark,cx-.128+k*.036,y+.325,1.272,.013+.004*(k%3),.084,.008);
          }
        }
        sign(wall,'MATERIAL   /   '+(x<-5?'A':x<0?'B':'C'),x,3.02,1.38,2.24,.36,'#18394d','#ffffff');
      }
    }
    if(workshop&&!side)sign(wall,'AUGÉ    /    FERTIGUNG',0,4.14,.31,5.5,.82,'#1c3038','#ffffff');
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
    if(!workshop){
      for(const z of [-.08,1.58])box(marks,amber,-6.2,.001,z,8.35,.002,.058);
      for(let i=0;i<13;i++)box(marks,ivory,-2.36-i*.62,.001,.75,.32,.002,.04);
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
    floor.visible=location!=='design';
    active=rooms[location];
    Object.values(rooms).forEach(room=>Object.values(room).forEach(o=>o.visible=room===active));
    if(!active)return;
    active.rear.position.z=shop?(wide?-9:-7):(wide?-9.2:-5.5);
    active.side.position.x=(wide?(shop?-8:-14):shop?-6.5:-10.8)-shipping*34;
    active.marks.scale.set(wide?1.67:1,1,wide?1.88:1);
    active.marks.position.z=wide?-1.98:0;
    concrete.color.set(shop?0xc0b5aa:0x75939d);
    hemisphere.intensity=shop?.72:.62;
    // Keep texels dense enough for a gripper jaw. Expand the footprint only
    // while the packed modules separate, and centre on the parts feed for R2.
    const span=(shop?8:wide?11:5.7)+shipping*(wide?9:4.7);
    const z=shop?-2:wide?-1.35*(1-shipping):0;
    key.target.position.set(0,.95,z);
    key.position.set(5.2,10.4,z+3.8);
    Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.1,far:31});
    key.shadow.camera.updateProjectionMatrix();
    key.color.set(shop?0xfff6eb:0xfffafe);
  }
  update('customer','inspection');
  return {update};
}
