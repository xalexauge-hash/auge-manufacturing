import * as THREE from './vendor/three.module.js';

// Shared geometries keep repeated machine details inexpensive on mobile GPUs.
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 24),
  hex: new THREE.CylinderGeometry(1, 1, 1, 6),
  sphere: new THREE.SphereGeometry(1, 16, 10),
  ring: new THREE.TorusGeometry(1, .045, 6, 32),
  bore: new THREE.TorusGeometry(.015,.004,6,16)
};
const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;

// Cast arm housings have tapered flanks, machined faces and a small edge radius.
function casting(length, base, tip, depth) {
  const outline=new THREE.Shape();
  outline.moveTo(0,-base/2);outline.lineTo(length*.72,-tip*.57);
  outline.lineTo(length,-tip/2);outline.lineTo(length,tip/2);
  outline.lineTo(length*.72,tip*.57);outline.lineTo(0,base/2);outline.closePath();
  const body=new THREE.ExtrudeGeometry(outline,{depth:depth-.024,bevelThickness:.012,bevelSize:.011,bevelSegments:3});
  body.translate(0,0,-(depth-.024)/2);
  return body;
}
GEO.upper=casting(.9,.215,.158,.2);
GEO.forearm=casting(.77,.165,.112,.145);
// Real radii keep a strip of reflected light on edges that would otherwise be
// infinitely sharp. Build in physical dimensions, then normalize for instancing.
const profileCache=new Map();
function radiusedProfile(w,h,d,radius){
  const dims=[w,h,d],r=Math.min(radius,.46*Math.min(...dims));
  const key=[w,h,d,r].join('/');
  if(profileCache.has(key))return profileCache.get(key);
  const geo=new THREE.BoxGeometry(1,1,1,5,5,5);
  const {position,normal,uv}=geo.attributes;
  for(let i=0;i<position.count;i++){
    const raw=[position.getX(i),position.getY(i),position.getZ(i)];
    const face=[normal.getX(i),normal.getY(i),normal.getZ(i)];
    const center=raw.map((v,k)=>Math.sign(v)*(dims[k]/2-r));
    const delta=raw.map(v=>Math.sign(v)*(Math.abs(v)>.4?1:Math.abs(v)>.2?.42:0));
    const length=Math.hypot(...delta);
    const p=center.map((v,k)=>(v+r*delta[k]/length)/dims[k]);
    position.setXYZ(i,...p);
    // The model matrix scales this unit profile by w/h/d at render time.
    const n=delta.map((v,k)=>v*dims[k]);
    const norm=Math.hypot(...n);
    normal.setXYZ(i,n[0]/norm,n[1]/norm,n[2]/norm);
    if(face[0])uv.setXY(i,.5-face[0]*p[2],.5+p[1]);
    else if(face[1])uv.setXY(i,.5+p[0],.5-face[1]*p[2]);
    else uv.setXY(i,.5+face[2]*p[0],.5+p[1]);
  }
  profileCache.set(key,geo);
  return geo;
}

export function chamferBox(parent,material,x,y,z,w,h,d,radius=.003){
  if(radius<=0||Math.min(w,h,d)<.002)return box(parent,material,x,y,z,w,h,d);
  return mesh(parent,radiusedProfile(w,h,d,radius),material,x,y,z,w,h,d);
}

// Generate tileable, deterministic microfinishes once. Roughness is linear
// data. Colour maps alone use sRGB. Mipmaps prevent shimmer on distant parts.
const finishes=(()=>{
  const size=256;
  let seed=87351;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rows=Array.from({length:size},()=>rand()-.5);
  const texture=(sample,colour=false)=>{
    const data=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const rgb=sample(x,y),i=(y*size+x)*4;
      for(let j=0;j<3;j++)data[i+j]=clamp(Math.round(rgb[j]),0,255);
      data[i+3]=255;
    }
    const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
    map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
    if(colour)map.colorSpace=THREE.SRGBColorSpace;
    return map;
  };
  const brush=texture((x,y)=>{
    const v=211+rows[y]*63+(rand()-.5)*18+Math.sin(y*.19635+x*.02454)*7;
    return [v,v,v];
  });
  const micro=texture((x,y)=>[128+(rand()-.5)*5,128+rows[y]*32+(rand()-.5)*7,255]);
  const coat=texture(()=>[128+(rand()-.5)*14,128+(rand()-.5)*14,255]);
  const grain=texture((x,y)=>{
    const a=2*Math.PI*x/size,b=2*Math.PI*y/size;
    const warp=1.6*Math.sin(a+.7*Math.sin(3*b))+.55*Math.cos(2*a-b);
    const line=17*b+warp,band=Math.pow(.5+.5*Math.cos(line),6);
    const shade=244-29*band+6*Math.cos(4*b+warp)+rows[y]*9+(rand()-.5)*9;
    return [shade,shade-5*band,shade-12*band];
  },true);
  const cross=grain.clone();cross.center.set(.5,.5);cross.rotation=Math.PI/2;cross.needsUpdate=true;
  return {brush,micro,coat,grain,cross};
})();
const lacquer=color=>new THREE.MeshPhysicalMaterial({
  color,metalness:.09,roughness:.32,clearcoat:.52,clearcoatRoughness:.24,
  normalMap:finishes.coat,normalScale:new THREE.Vector2(.18,.18)
});

export function createMaterials() {
  const material = (color, metalness, roughness) => new THREE.MeshStandardMaterial({color, metalness, roughness});
  const brushed=(color,metalness,roughness,depth=.22)=>new THREE.MeshStandardMaterial({
    color,metalness,roughness,roughnessMap:finishes.brush,
    normalMap:finishes.micro,normalScale:new THREE.Vector2(depth,depth)
  });
  const timber=(color,map)=>new THREE.MeshStandardMaterial({color,map,roughness:.8,metalness:0});
  return {
    aluminum: brushed(0xc3cbd1,.84,.39),
    steel: brushed(0x89949c,.9,.30,.15),
    bright: brushed(0xe0e4e6,.88,.25,.13),
    satin: brushed(0xa6b1b8,.79,.48,.28),
    chrome: material(0xe0e4ea,.96,.15),
    zinc: material(0x9ca9b0,.76,.35),
    brass: material(0xc49854,.84,.29),
    dark: material(0x1b2a34, .46, .38),
    navy: material(0x233d4d, .33, .34),
    red: lacquer(0xc53035),
    rubber: material(0x242b30, .02, .83),
    black: material(0x101820, .3, .4),
    plastic: material(0x668b9e, .08, .43),
    crate: material(0x447984, .08, .48),
    wood: timber(0xb48f65,finishes.grain),
    woodLight: timber(0xd6b788,finishes.grain),
    woodCross: timber(0xd6b788,finishes.cross),
    amber: material(0xe9ac3b, .18, .3),
    green: new THREE.MeshStandardMaterial({color:0x7de2ba,emissive:0x2ea279,emissiveIntensity:.65,roughness:.3}),
    display: new THREE.MeshStandardMaterial({color:0x173f51,emissive:0x0c3448,emissiveIntensity:.45,metalness:.1,roughness:.35}),
    glass: new THREE.MeshPhysicalMaterial({color:0xadd2df,metalness:0,roughness:.1,transparent:true,opacity:.15,depthWrite:false,side:THREE.DoubleSide})
  };
}

function mesh(parent, geometry, material, x, y, z, sx, sy, sz) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x,y,z); object.scale.set(sx,sy,sz);
  object.castShadow = true; object.receiveShadow = true;
  parent.add(object); return object;
}
export function box(parent, material, x,y,z,w,h,d) { return mesh(parent,GEO.box,material,x,y,z,w,h,d); }
const drumCache=new Map();
function drum(r,h){
  const key=r+'/'+h;
  if(drumCache.has(key))return drumCache.get(key);
  const bevel=Math.min(.008,r*.09,h*.18);
  const profile=[[0,-h/2],[r-bevel,-h/2],[r-.293*bevel,-h/2+.293*bevel],
    [r,-h/2+bevel],[r,h/2-bevel],[r-.293*bevel,h/2-.293*bevel],[r-bevel,h/2],[0,h/2]];
  const geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),48);
  geo.scale(1/r,1/h,1/r);
  drumCache.set(key,geo);
  return geo;
}
function cylinder(parent, material, x,y,z,r,h,axis='y') {
  const object=mesh(parent,r>=.065&&h>.02?drum(r,h):GEO.cylinder,material,x,y,z,r,h,r);
  if(axis==='z')object.rotation.x=Math.PI/2;
  if(axis==='x')object.rotation.z=Math.PI/2;
  return object;
}
export function fastener(parent, materials, x,y,z,r=.014,axis='y') {
  const washer=cylinder(parent,materials.steel,x,y,z,r*1.4,r*.18,axis);
  const offset = r*.34;
  const bolt=mesh(parent,GEO.hex,materials.bright,x+(axis==='x'?offset:0),y+(axis==='y'?offset:0),z+(axis==='z'?offset:0),r,r*.5,r);
  if(axis==='x')bolt.rotation.z=Math.PI/2;
  if(axis==='z')bolt.rotation.x=Math.PI/2;
  return washer;
}
function link(parent, material, a,b,r) {
  const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),delta=bv.clone().sub(av);
  const object=mesh(parent,GEO.cylinder,material,...av.add(bv).multiplyScalar(.5).toArray(),r,delta.length(),r);
  object.quaternion.setFromUnitVectors(UP,delta.normalize());return object;
}
function cable(parent, material, points, radius=.012) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const object=new THREE.Mesh(new THREE.TubeGeometry(curve,24,radius,10,false),material);
  object.castShadow=true;object.receiveShadow=true;
  parent.add(object);return object;
}

export function extrusion(materials,length=1) {
  const group=new THREE.Group();
  chamferBox(group,materials.aluminum,0,length/2,0,.068,length,.068,.0035);
  // Four T-slot channels, kept open at the top and bottom of each extrusion.
  box(group,materials.dark,.0343,length/2,0,.001,length,.012);
  box(group,materials.dark,-.0343,length/2,0,.001,length,.012);
  box(group,materials.dark,0,length/2,.0343,.012,length,.001);
  box(group,materials.dark,0,length/2,-.0343,.012,length,.001);
  return group;
}

export function createRobot(materials,{color,reach=1,gripWidth=.22,gripTravel=.036,toolOffset=.23,baseGrip=false}={}) {
  reach=Math.max(.2,reach);
  const group=new THREE.Group(),body=new THREE.Group();group.add(body);body.scale.setScalar(reach);
  const paint=color!==undefined?lacquer(color):materials.red;
  chamferBox(body,materials.dark,0,.045,0,.53,.09,.48,.012);
  for(const x of [-.21,.21])for(const z of [-.185,.185])fastener(body,materials,x,.095,z,.021);
  cylinder(body,materials.navy,0,.17,0,.2,.25);
  cylinder(body,materials.satin,0,.112,0,.208,.018);
  cylinder(body,materials.dark,0,.133,0,.201,.006);
  cylinder(body,materials.chrome,0,.282,0,.202,.005);
  for(let i=0;i<16;i++){
    const a=2*Math.PI*i/16;
    const fin=box(body,materials.navy,.196*Math.cos(a),.202,.196*Math.sin(a),.021,.132,.022);
    fin.rotation.y=-a;
  }
  cylinder(body,materials.steel,0,.305,0,.22,.025);
  cylinder(body,materials.black,0,.322,0,.201,.009);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    fastener(body,materials,Math.cos(a)*.204,.319,Math.sin(a)*.204,.009);
  }
  const yaw=new THREE.Group();yaw.position.y=.32;body.add(yaw);
  cylinder(yaw,paint,0,.11,0,.18,.21);
  chamferBox(yaw,paint,0,.225,0,.28,.17,.28,.027);
  chamferBox(yaw,materials.navy,-.2,.07,0,.17,.19,.22,.016);
  cylinder(yaw,materials.chrome,0,.025,0,.181,.009);
  cylinder(yaw,materials.dark,0,.043,0,.182,.008);
  for(const z of [-.055,.055]){
    cylinder(yaw,materials.steel,-.287,.139,z,.023,.012,'x');
    cylinder(yaw,materials.black,-.295,.139,z,.016,.009,'x');
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2;
      cylinder(yaw,materials.brass,-.3,.139+.008*Math.cos(a),z+.008*Math.sin(a),.0019,.002,'x');
    }
  }
  for(let i=0;i<5;i++)box(yaw,materials.black,-.29,.018+i*.027,0,.009,.012,.17);
  const shoulder=new THREE.Group();shoulder.position.y=.28;yaw.add(shoulder);
  const joint=(parent,x,r=.14)=>{
    cylinder(parent,paint,x,0,0,r,.3,'z');
    for(const side of [-1,1]){
      cylinder(parent,materials.black,x,0,side*.153,r*.88,.007,'z');
      cylinder(parent,materials.aluminum,x,0,side*.166,r*.82,.02,'z');
      cylinder(parent,materials.dark,x,0,side*.18,r*.44,.012,'z');
      cylinder(parent,materials.steel,x,0,side*.188,r*.32,.006,'z');
      cylinder(parent,materials.black,x,0,side*.192,r*.19,.003,'z');
      cylinder(parent,materials.chrome,x,0,side*.194,r*.125,.004,'z');
      for(const size of [.50,.77])mesh(parent,GEO.ring,materials.satin,x,0,side*.176,r*size,r*size,.021);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        const bx=x+Math.cos(a)*r*.64,by=Math.sin(a)*r*.64;
        cylinder(parent,materials.steel,bx,by,side*.179,.009,.007,'z');
        const recess=mesh(parent,GEO.hex,materials.black,bx,by,side*.1826,.0048,.0006,.0048);
        recess.rotation.x=Math.PI/2;
      }
    }
  };
  joint(shoulder,0,.17);
  // The two castings attach to opposite sides of the elbow reducer. Their
  // axes share the same centreline, their solids never occupy the same plane.
  const upper=new THREE.Group();shoulder.add(upper);upper.position.z=-.125;
  upper.name='upper-arm';
  mesh(upper,GEO.upper,paint,.07,0,0,1,1,1);
  chamferBox(upper,materials.navy,.51,-.105,0,.74,.024,.14,.006);
  chamferBox(upper,materials.aluminum,.52,0,.104,.62,.09,.012,.003);
  for(const side of [-1,1]){
    box(upper,materials.navy,.52,0,side*.111,.43,.064,.006);
    for(let i=0;i<7;i++)box(upper,materials.aluminum,.356+i*.026,0,side*.115,.01,.042,.003);
    box(upper,materials.amber,.65,0,side*.115,.09,.042,.003);
    for(let i=0;i<4;i++){
      const stripe=box(upper,materials.dark,.62+.02*i,0,side*.117,.007,.041,.001);
      stripe.rotation.z=-.38;
    }
  }
  for(const x of [.28,.75]){
    box(upper,materials.steel,x,.132,-.08,.031,.083,.025);
    cylinder(upper,materials.navy,x,x<.5?.195:.184,-.08,.027,.039,'x');
    cylinder(upper,materials.zinc,x+.018,x<.5?.195:.184,-.08,.028,.005,'x');
  }
  for(const x of [.24,.8])for(const y of [-.055,.055])fastener(upper,materials,x,y,.119,.009,'z');
  cylinder(upper,materials.navy,.11,.14,-.08,.055,.14,'z');
  cable(upper,materials.rubber,[[.03,.16,-.08],[.28,.2,-.08],[.84,.17,-.08],[1.04,.09,-.08]],.022);
  const elbow=new THREE.Group();elbow.position.set(1.05,0,.125);upper.add(elbow);joint(elbow,0,.14);
  const forearm=new THREE.Group();elbow.add(forearm);forearm.position.z=.13;
  forearm.name='forearm';
  mesh(forearm,GEO.forearm,paint,.05,0,0,1,1,1);
  chamferBox(forearm,materials.aluminum,.44,0,.075,.57,.082,.016,.004);
  box(forearm,materials.satin,.44,0,.084,.38,.052,.003);
  for(let i=0;i<9;i++)box(forearm,materials.dark,.307+.031*i,0,.086,.013,.028,.001);
  for(const x of [.2,.68])fastener(forearm,materials,x,0,.087,.01,'z');
  cable(forearm,materials.rubber,[[0,.13,-.07],[.22,.15,-.07],[.65,.13,-.07],[.9,.06,-.07]],.018);
  cable(forearm,materials.navy,[[.02,.124,-.031],[.22,.145,-.031],[.65,.121,-.031],[.88,.06,-.031]],.009);
  for(const x of [.22,.64]){
    box(forearm,materials.steel,x,.103,-.063,.033,.077,.038);
    cylinder(forearm,materials.black,x,x<.3?.148:.129,-.061,.026,.034,'x');
  }
  cylinder(forearm,materials.dark,.83,0,0,.09,.15,'x');
  for(const x of [.79,.81,.83,.85])cylinder(forearm,materials.satin,x,0,0,.092,.008,'x');
  cylinder(forearm,paint,.91,0,0,.095,.08,'x');
  cylinder(forearm,paint,.95,0,-.065,.083,.18,'z');
  cylinder(forearm,materials.steel,.95,0,-.16,.068,.015,'z');
  const wrist=new THREE.Group();wrist.position.set(.95,0,-.13);forearm.add(wrist);
  wrist.name='wrist';
  cylinder(wrist,materials.steel,0,-.045,0,.075,.085);
  cylinder(wrist,materials.dark,0,-.09,0,.067,.025);
  cylinder(wrist,materials.aluminum,0,-.112,0,.072,.016);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;fastener(wrist,materials,Math.cos(a)*.054,-.122,Math.sin(a)*.054,.007);}
  const tool=new THREE.Group();tool.position.y=-toolOffset;tool.scale.setScalar(1/reach);wrist.add(tool);
  tool.name='gripper';
  // The sleeve bridges the actual flange and tool, including the long-reach
  // insert used for dipping into a crate. The beam clears the housing lip.
  const beamBottom=gripWidth===.22?.0615:.0425;
  const sleeveHeight=(toolOffset-.12)*reach-(beamBottom+.075);
  if(sleeveHeight>0)cylinder(tool,materials.steel,0,beamBottom+.075+sleeveHeight/2,0,.047,sleeveHeight);
  chamferBox(tool,materials.navy,0,beamBottom+.045,0,gripWidth+.04,.06,.14,.006);
  chamferBox(tool,materials.aluminum,0,beamBottom+.0075,0,gripWidth+(baseGrip?.17:.065),.015,.11,.002);
  for(const z of [-.034,.034])cylinder(tool,materials.chrome,0,beamBottom+.016,z,.005,gripWidth+.05,'x');
  for(const side of [-1,1]){
    box(tool,materials.steel,0,.084,side*.071,gripWidth+.018,.031,.003);
    for(const x of [-gripWidth*.42,gripWidth*.42])cylinder(tool,materials.black,x,.084,side*.074,.008,.004,'z');
  }
  cylinder(tool,materials.amber,.09,.1,.08,.014,.03,'z');
  const jaws=[-1,1].map(side=>{
    const jaw=new THREE.Group();tool.add(jaw);jaw.userData.side=side;
    if(baseGrip){
      // Long fingers clear the swinging panels and clamp the rigid bottom rim.
      chamferBox(jaw,materials.steel,0,-.141,0,.025,.386,.075,.002);
      box(jaw,materials.rubber,-side*.01925,-.322,0,.0135,.028,.064);
      box(jaw,materials.navy,side*.013,-.142,0,.004,.279,.042);
      for(const y of [-.32,-.278,-.01])fastener(jaw,materials,side*.014,y,0,.006,'x');
    }else{
      chamferBox(jaw,materials.steel,0,(beamBottom-.0325)/2,0,.025,beamBottom+.0525,.075,.002);
      box(jaw,materials.rubber,-side*.016,-.008,0,.009,.052,.062);
    }
    fastener(jaw,materials,side*.017,.026,0,.009,'x');return jaw;
  });
  const actualTCP=new THREE.Vector3();
  const result={group,tool,actualTCP,clamped:false,setTarget};
  function setTarget(x,y,z,grip=0) {
    if(![x,y,z,grip].every(Number.isFinite))return actualTCP;
    const targetX=x/reach,targetY=y/reach,targetZ=z/reach;
    const radial=Math.hypot(targetX,targetZ),dy=targetY+toolOffset-.6;
    yaw.rotation.y=-Math.atan2(targetZ,targetX);
    // Wrist-axis compensation keeps a carried part aligned with its fixture/crate.
    tool.rotation.y=-yaw.rotation.y;
    const rawD=Math.hypot(radial,dy),d=clamp(rawD,.10001,1.99999);
    result.clamped=Math.abs(d-rawD)>.0001;
    const angle=Math.atan2(dy,radial),a=angle+Math.acos(clamp((1.05*1.05+d*d-.95*.95)/(2*1.05*d),-1,1));
    const b=-Math.acos(clamp((d*d-1.05*1.05-.95*.95)/(2*1.05*.95),-1,1));
    upper.rotation.z=a;forearm.rotation.z=b;wrist.rotation.z=-(a+b);
    jaws.forEach(j=>{j.position.x=j.userData.side*(gripWidth/2+(baseGrip?.026:.02)+gripTravel*(1-clamp(grip,0,1)));});
    group.updateMatrixWorld(true);tool.getWorldPosition(actualTCP);return actualTCP;
  }
  setTarget(1,.9,0,0);return result;
}

export function conveyor(materials,{length=5,width=.9,height=1.1,breaks=[]}={}) {
  const group=new THREE.Group(),moving=[];
  // Faint interleaved polyurethane tread. Repeat in metres so weave pitch
  // is consistent on both decks and on the narrower parts conveyor.
  const belt=materials.rubber.clone(),size=64,texels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const crossing=((x>>2)+(y>>2))%2,axis=crossing?x:y;
    const level=224+Math.round(20*Math.sin(axis*Math.PI/2)+7*Math.cos((x-y)*Math.PI/8));
    const i=4*(y*size+x);
    texels[i]=texels[i+1]=texels[i+2]=level;texels[i+3]=255;
  }
  const tread=new THREE.DataTexture(texels,size,size,THREE.RGBAFormat);
  tread.wrapS=tread.wrapT=THREE.RepeatWrapping;tread.repeat.set(length/.23,(width-.1)/.23);
  tread.magFilter=THREE.LinearFilter;tread.minFilter=THREE.LinearMipmapLinearFilter;
  tread.generateMipmaps=true;tread.anisotropy=4;tread.needsUpdate=true;
  belt.color.set(0x303b40);belt.roughness=.74;belt.roughnessMap=tread;
  belt.bumpMap=tread;belt.bumpScale=.00045;
  const edges=[-length/2,...breaks,length/2];
  const zones=edges.slice(1).map((end,i)=>{
    const start=edges[i],span=end-start,mat=i?belt.clone():belt;
    const map=i?tread.clone():tread;
    map.repeat.x=span/.23;
    mat.roughnessMap=mat.bumpMap=map;
    const top=breaks.length?.0045:0;
    box(group,mat,start+span/2,height-.026+top,0,span-(breaks.length?.004:0),.052,width-.1);
    const count=Math.max(3,Math.ceil(span/.26));
    for(let j=0;j<count;j++){
      const strip=box(group,materials.steel,0,height+(breaks.length?.0035:.002),0,.006,breaks.length?.002:.003,width-.12);
      strip.userData.dynamic=true;
      moving.push({strip,start,span,offset:j/count*span,i});
    }
    return map;
  });
  for(const side of [-1,1]) {
    chamferBox(group,materials.aluminum,0,height-.08,side*width/2,length+.14,.17,.055,.005);
    box(group,materials.dark,0,height+.009,side*(width/2-.014),length+.08,.023,.03);
    // Two recessed T-slots, an aluminium wear strip and flanged bearing seats.
    for(const dy of [-.035,-.128]){
      box(group,materials.dark,0,height+dy,side*(width/2+.0275),length-.06,.011,.002);
      box(group,materials.bright,0,height+dy-.007,side*(width/2+.028),length-.06,.002,.003);
    }
    box(group,materials.satin,0,height+.005,side*(width/2+.011),length+.045,.004,.018);
    box(group,materials.navy,0,height-.047,side*(width/2-.045),length,.054,.03);
    box(group,materials.steel,0,height-.002,side*(width/2-.046),length,.003,.008);
    for(let x=-length/2+.12;x<length/2;x+=.4)fastener(group,materials,x,height-.08,side*(width/2+.033),.012,'z');
  }
  for(const x of [-length/2,length/2]) {
    cylinder(group,materials.steel,x,height-.05,0,.065,width+.04,'z');
    for(const side of [-1,1]){
      chamferBox(group,materials.navy,x,height-.05,side*(width/2+.03),.12,.12,.055,.008);
      cylinder(group,materials.steel,x,height-.05,side*(width/2+.06),.042,.009,'z');
      cylinder(group,materials.rubber,x,height-.05,side*(width/2+.064),.033,.008,'z');
      cylinder(group,materials.bright,x,height-.05,side*(width/2+.065),.025,.018,'z');
      for(const dx of [-.043,.043])for(const dy of [-.043,.043])
        fastener(group,materials,x+dx,height-.05+dy,side*(width/2+.059),.006,'z');
    }
  }
  const legCount=Math.max(2,Math.ceil(length/2));
  for(let i=0;i<legCount;i++){
    const x=-length/2+.2+(length-.4)*i/(legCount-1);
    for(const side of [-1,1]){
      const leg=extrusion(materials,Math.max(.1,height-.15));leg.position.set(x,.07,side*(width/2-.04));group.add(leg);
      cylinder(group,materials.steel,x,.045,side*(width/2-.04),.013,.07);
      cylinder(group,materials.rubber,x,.012,side*(width/2-.04),.045,.024);
      cylinder(group,materials.zinc,x,.03,side*(width/2-.04),.036,.012);
      mesh(group,GEO.hex,materials.steel,x,.053,side*(width/2-.04),.022,.013,.022);
      box(group,materials.steel,x,height-.15,side*(width/2+.03),.104,.126,.008);
      for(const dy of [-.112,-.183])for(const dx of [-.032,.032])
        fastener(group,materials,x+dx,height+dy,side*(width/2+.036),.007,'z');
    }
    box(group,materials.aluminum,x,.26,0,.052,.052,width-.08);
  }
  // Gear motor, drive shaft, cable channel and discrete presence sensors.
  chamferBox(group,materials.navy,length/2-.08,height-.19,width/2+.13,.19,.2,.2,.014);
  cylinder(group,materials.steel,length/2-.08,height-.19,width/2+.31,.075,.2,'z');
  for(let i=0;i<6;i++)cylinder(group,materials.navy,length/2-.08,height-.19,width/2+.23+i*.026,.082,.008,'z');
  const mx=length/2-.08,my=height-.19,mz=width/2+.41;
  cylinder(group,materials.dark,mx,my,mz-.008,.066,.016,'z');
  cylinder(group,materials.zinc,mx,my,mz-.004,.026,.008,'z');
  for(let i=0;i<16;i++){
    const a=2*Math.PI*i/16;
    box(group,materials.steel,mx+Math.cos(a)*.045,my+Math.sin(a)*.045,mz,.032,.004,.002).rotation.z=a;
  }
  chamferBox(group,materials.steel,mx,my+.075,mz-.111,.085,.043,.09,.005);
  cable(group,materials.black,[[mx-.04,my+.072,mz-.11],[mx-.17,my+.05,mz-.11],[mx-.23,my-.09,mz-.23],[mx-.34,my-.09,mz-.39]],.009);
  box(group,materials.dark,0,height-.25,-width/2-.025,length-.1,.07,.08);
  for(const x of [-length*.38,length*.32]){
    box(group,materials.amber,x,height+.075,width/2,.055,.07,.04);
    cylinder(group,materials.green,x,height+.075,width/2-.024,.012,.006,'z');
    cylinder(group,materials.steel,x,height+.075,width/2+.023,.011,.009,'z');
    cable(group,materials.black,[[x,height+.075,width/2+.026],[x,height+.066,width/2+.067],[x+.035,height-.035,width/2+.067],[x+.09,height-.066,width/2+.029]],.004);
    link(group,materials.steel,[x,height-.12,width/2],[x,height+.075,width/2],.012);
  }
  function animate(t,travel){
    zones.forEach((map,i)=>map.offset.x=-(travel?.[i]??t*.45)/.23);
    for(const {strip,start,span,offset,i} of moving)
      strip.position.x=start+((offset+(travel?.[i]??t*.45))%span+span)%span;
  }
  animate(0);return {group,animate};
}

// One set of toolpaths for the manual bench, machining close-up and series parts.
// The bores pass through the material, including the counterbored pocket floor.
function millHousing(){
  function rectangle(x,z,r){
    const s=new THREE.Shape();
    s.moveTo(-x+r,-z);s.lineTo(x-r,-z);s.quadraticCurveTo(x,-z,x,-z+r);
    s.lineTo(x,z-r);s.quadraticCurveTo(x,z,x-r,z);
    s.lineTo(-x+r,z);s.quadraticCurveTo(-x,z,-x,z-r);
    s.lineTo(-x,-z+r);s.quadraticCurveTo(-x,-z,-x+r,-z);
    s.closePath();return s;
  }
  function bore(s,x,z,r){
    const path=new THREE.Path();path.absarc(x,z,r,0,Math.PI*2,true);s.holes.push(path);
  }
  function cut(outline,height,edge=.0008){
    const geo=new THREE.ExtrudeGeometry(outline,{depth:height-2*edge,bevelEnabled:true,
      bevelThickness:edge,bevelSize:edge,bevelSegments:1,curveSegments:5});
    geo.rotateX(-Math.PI/2);geo.translate(0,edge,0);
    return geo;
  }
  const floor=rectangle(.109,.089,.009),lip=rectangle(.109,.089,.009);
  const shoulder=rectangle(.091,.071,.01);
  lip.holes.push(rectangle(.093,.073,.012));
  for(const x of [-.067,.067])for(const z of [-.048,.048]){
    bore(floor,x,z,.010);bore(shoulder,x,z,.015);
  }
  const ear=rectangle(.0105,.021,.005);
  bore(ear,.003,0,.0055);
  const surface=rectangle(.1095,.0895,.0095);
  surface.holes.push(rectangle(.0925,.0725,.0115));
  return {floor:cut(floor,.030,.001),shoulder:cut(shoulder,.004),wall:cut(lip,.102,.001),
    rim:cut(surface,.003,.0005),ear:cut(ear,.014,.0005)};
}
let housingGeometry;
export function housingPart(materials) {
  const group=new THREE.Group(),g=housingGeometry??=millHousing();
  mesh(group,g.floor,materials.aluminum,0,0,0,1,1,1);
  mesh(group,g.shoulder,materials.satin,0,.030,0,1,1,1);
  mesh(group,g.wall,materials.aluminum,0,.030,0,1,1,1);
  mesh(group,g.rim,materials.bright,0,.132,0,1,1,1);
  for(const side of [-1,1])for(const z of [-.06,.06]){
    const lug=mesh(group,g.ear,materials.satin,side*.114,.018,z,1,1,1);
    if(side<0)lug.rotation.y=Math.PI;
  }
  return group;
}

export function crate(materials) {
  const group=new THREE.Group(),hinges=[];
  chamferBox(group,materials.crate,0,.018,0,.5,.036,.4,.005);
  for(let x=-.21;x<.24;x+=.06)box(group,materials.navy,x,.002,0,.012,.015,.36);
  function wall(side,isLong){
    const g=new THREE.Group(),w=isLong?.5:.36;
    // The lower wall's pivot is at its bottom edge, so folding is geometric.
    g.position.set(isLong?0:side*.235,.035,isLong?side*.185:0);
    const face=new THREE.Group();g.add(face);
    if(!isLong)face.rotation.y=Math.PI/2;
    chamferBox(face,materials.crate,0,.115,0,w,.23,.018,.0025);
    // Handle opening is built from separate solids instead of a painted rectangle.
    box(face,materials.crate,-w*.36,.26,0,w*.28,.06,.024);
    box(face,materials.crate,w*.36,.26,0,w*.28,.06,.024);
    chamferBox(face,materials.crate,0,.298,0,w,.018,.03,.004);
    box(face,materials.navy,0,.226,0,w,.013,.026);
    const ribs=isLong?9:7;
    for(let i=0;i<ribs;i++){
      const x=(i/(ribs-1)-.5)*(w-.052);
      box(face,materials.crate,x,.12,side*.014,.007,.2,.010);
    }
    // Corner locks and recessed handle grip moulded into the folding panels.
    for(const dir of [-1,1]){
      box(face,materials.crate,dir*(w/2-.012),.157,side*.014,.017,.278,.011);
      box(face,materials.navy,dir*w*.344,.26,side*.013,.053,.025,.004);
      box(face,materials.plastic,dir*w*.344,.26,side*.016,.041,.016,.004);
      for(const dx of [-.011,0,.011])
        box(face,materials.crate,dir*w*.344+dx,.26,side*.019,.004,.014,.003);
    }
    box(face,materials.dark,0,.287,0,w*.405,.006,.02);
    box(face,materials.crate,0,.045,side*.017,w,.014,.018);
    box(face,materials.crate,0,.19,side*.017,w,.014,.018);
    for(const x of [-w*.37,w*.37]){
      cylinder(face,materials.steel,x,0,0,.008,.062,'x');
      cylinder(face,materials.crate,x,0,0,.012,.032,'x');
      for(const dx of [-.024,.024])cylinder(face,materials.navy,x+dx,0,0,.011,.012,'x');
    }
    group.add(g);hinges.push({g,side,isLong});
  }
  wall(-1,true);wall(1,true);wall(-1,false);wall(1,false);
  function setFold(amount){
    const t=clamp(amount,0,1);
    hinges.forEach(({g,side,isLong})=>{
      // Open the outermost folded panel first. Opposite panels must clear
      // the centre before the next panel swings through the same space.
      const start=(isLong?0:.46)+(side<0?.23:0);
      const u=clamp((t-start)/.31,0,1),local=u*u*(3-2*u);
      const angle=(1-local)*Math.PI/2;
      if(isLong){g.rotation.x=-side*angle;g.position.y=.035+(1-local)*(side<0?.020:.0335);}
      else{g.rotation.z=side*angle;g.position.y=.035+(1-local)*(side<0?.005:.013);}
    });
  }
  setFold(1);return {group,setFold};
}

export function pallet(materials) {
  const group=new THREE.Group();
  for(const z of [-.4,0,.4])chamferBox(group,materials.wood,0,.016,z,1.2,.032,.16,.005);
  for(const x of [-.47,0,.47])for(const z of [-.4,0,.4])chamferBox(group,materials.wood,x,.06725,z,.15,.0705,.15,.002);
  for(const x of [-.47,0,.47])chamferBox(group,materials.woodCross,x,.115,0,.15,.025,1,.002);
  for(let z=-.44;z<=.45;z+=.22){
    chamferBox(group,materials.woodLight,0,.139,z,1.2,.023,.18,.0025);
    for(const x of [-.47,0,.47])for(const dz of [-.05,.05])cylinder(group,materials.steel,x,.151,z+dz,.005,.001);
  }
  return group;
}

export function cabinet(materials) {
  const group=new THREE.Group();
  chamferBox(group,materials.navy,0,.07,0,.68,.14,.43,.009);
  chamferBox(group,materials.aluminum,0,.755,0,.66,1.23,.4,.008);
  box(group,materials.rubber,0,.75,.201,.617,1.208,.005);
  chamferBox(group,materials.satin,0,.75,.21,.61,1.2,.014,.005);
  chamferBox(group,materials.dark,0,1.08,.23,.4,.27,.026,.008);
  box(group,materials.display,0,1.08,.245,.34,.21,.007);
  // Front panel with a cycle diagram, independent I/O lamps and soft keys.
  box(group,materials.navy,0,1.162,.25,.334,.035,.002);
  for(let i=0;i<5;i++){
    const x=-.136+.067*i;
    box(group,i===0?materials.green:materials.plastic,x,.997,.25,.055,.021,.002);
    box(group,materials.bright,x,.997,.2515,.031,.003,.001);
  }
  for(let i=0;i<4;i++){
    const y=1.031+i*.031;
    box(group,materials.plastic,-.032,y,.25,.158,.005,.002);
    box(group,materials.green,-.111+.014*i,y,.252,.023,.013,.002);
    cylinder(group,materials.green,.108,y,.251,.006,.003,'z');
    cylinder(group,materials.plastic,.135,y,.251,.006,.003,'z');
  }
  for(const sign of [-1,1]){
    const x=sign*.33;
    box(group,materials.dark,x,.45,0,.002,.32,.26);
    for(let i=0;i<16;i++){
      const fin=box(group,materials.satin,x,.306+i*.019,0,.011,.014,.253);
      fin.rotation.z=sign*.32;
    }
    for(const y of [.29,.61])for(const z of [-.132,.132])
      fastener(group,materials,x,y,z,.005,'x');
  }
  box(group,materials.black,.23,.75,.239,.024,.17,.025);
  for(const x of [-.17,-.06,.05,.18]){
    cylinder(group,materials.rubber,x,.85,.222,.031,.01,'z');
    cylinder(group,materials.chrome,x,.85,.229,.027,.009,'z');
    if(x!==.18)cylinder(group,x===-.17?materials.green:materials.rubber,x,.85,.239,.023,.014,'z');
  }
  cylinder(group,materials.amber,.18,.85,.239,.04,.014,'z');cylinder(group,materials.red,.18,.85,.253,.025,.025,'z');
  box(group,materials.dark,0,.355,.219,.46,.294,.004);
  for(let y=.23;y<.49;y+=.023)box(group,materials.aluminum,0,y,.223,.45,.016,.009).rotation.x=.32;
  for(const x of [-.285,.285])for(const y of [.18,1.32])fastener(group,materials,x,y,.224,.01,'z');
  for(const y of [.37,1.16])box(group,materials.steel,-.315,y,.21,.025,.08,.032);
  cylinder(group,materials.dark,.23,1.47,0,.014,.21);cylinder(group,materials.green,.23,1.59,0,.035,.06);cylinder(group,materials.amber,.23,1.65,0,.035,.06);
  for(const y of [1.375,1.56,1.62,1.676])cylinder(group,materials.rubber,.23,y,0,.036,.008);
  return group;
}
