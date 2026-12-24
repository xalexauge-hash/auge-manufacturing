import * as T from './vendor/three.module.js';
import {chamferBox,createMaterials} from './cad-components.js';

// The model uses centimetre-sized drawing units. Keep the same orthographic
// transform as the HTML pins and the no-WebGL canvas.
export function setView(camera,yaw,w,h,scale,pitch=.28,baseline=.79*h){
  const a=-yaw*Math.PI/180;
  camera.position.set(Math.sin(a)*Math.cos(pitch),Math.sin(pitch),Math.cos(a)*Math.cos(pitch)).multiplyScalar(900);
  camera.lookAt(0,0,0);
  camera.left=-w/(2*scale);camera.right=-camera.left;
  camera.top=baseline/scale;camera.bottom=camera.top-h/scale;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

function batches(parent){
  const bins=new Map();
  for(const mesh of parent.children){
    if(!mesh.isMesh||mesh.material.transparent)continue;
    const key=mesh.geometry.uuid+mesh.material.uuid;
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(mesh);
  }
  for(const items of bins.values()){
    if(items.length<2)continue;
    const mesh=new T.InstancedMesh(items[0].geometry,items[0].material,items.length);
    items.forEach((obj,i)=>{obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);parent.remove(obj);});
    mesh.castShadow=items.some(o=>o.castShadow);
    mesh.receiveShadow=true;parent.add(mesh);
  }
}

export function buildModel(name,model){
  const body=new T.Group(),left=new T.Group(),right=new T.Group();
  body.add(left,right);
  let group=body;
  const setDoorGroup=side=>group=side<0?left:side>0?right:body;
  const finishes=createMaterials();
  const colors=new Map();
  function material(color){
    const key=Array.isArray(color)?color.join(','):color;
    if(colors.has(key))return colors.get(key);
    const tint=new T.Color(Array.isArray(color)?'rgb('+key+')':key);
    const coat=key==='220,224,221'||key==='207,213,209'||key==='204,209,205'||
      key==='65,76,82'||tint.r>tint.g*2;
    const mat=(coat?finishes.red:tint.r<.09?finishes.dark:finishes.aluminum).clone();
    mat.color.copy(tint);
    if(key==='28,91,124'||key==='219,175,40'){
      mat.emissive.copy(tint);mat.emissiveIntensity=1;
    }
    colors.set(key,mat);
    return mat;
  }
  const glass=new T.MeshPhysicalMaterial({color:0x688f99,metalness:.18,roughness:.13,
    transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide,clearcoat:1,envMapIntensity:1.55});
  function box(x,y,z,w,h,d,c){
    const size=Math.min(w,h,d);
    const part=chamferBox(group,material(c),x+w/2,y+h/2,z+d/2,w,h,d,size<1?0:Math.min(1.45,size*.12));
    part.castShadow=size>1;
    return part;
  }
  const round=new T.CylinderGeometry(1,1,1,36);
  function cylinder(x,y,z,r,h,c){
    const part=new T.Mesh(round,material(c));
    part.position.set(x,y+h/2,z);part.scale.set(r,h,r);
    part.receiveShadow=part.castShadow=true;group.add(part);
    return part;
  }
  function pane(vertices,color){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
    const indices=[];
    for(let i=1;i<vertices.length-1;i++)indices.push(0,i,i+1);
    geo.setIndex(indices);geo.computeVertexNormals();
    const isGlass=color.startsWith('rgba');
    const mat=isGlass?glass:material(color).clone();
    mat.side=T.DoubleSide;
    // These arbitrary profiles have no UV mapping.
    mat.normalMap=mat.roughnessMap=null;
    const part=new T.Mesh(geo,mat);
    part.receiveShadow=part.castShadow=!isGlass;
    group.add(part);
  }
  function hose(path){
    const points=path.map(p=>new T.Vector3(...p));
    const curve=new T.CatmullRomCurve3(points);
    const pipe=new T.Mesh(new T.TubeGeometry(curve,48,1.05,12,false),material([122,130,119]));
    pipe.name='Vakuumschlauch';
    pipe.castShadow=pipe.receiveShadow=true;
    group.add(pipe);
    for(const [z,r,length] of [[52,2.1,2],[54.5,1.55,3],[56,1.8,.7]]){
      cylinder(10,106-length/2,z,r,length,[185,172,137]).rotation.x=Math.PI/2;
    }
  }
  model(name,0,{box,cylinder,pane,hose,setDoorGroup});

  // Recessed door seals, anti-splash returns, fasteners and telescopic ways.
  const gasket=[29,34,36],steel=[170,183,187],bright=[212,219,221];
  for(const side of [-1,1]){
    setDoorGroup(side);
    const x=side<0?-94:0;
    const finish=name==='karina'?[188,32,39]:[65,76,82];
    pane([[x,227,87],[x+14,214,92],[x+81,214,92],[x+94,227,87]],'rgb('+finish.join(',')+')');
    box(x,215,84,94,12,3,finish);
    box(x,78,84,94,9,3,finish);
    box(x,87,84,10,128,3,finish);
    box(x+84,87,84,10,128,3,finish);
    box(x+12,99,91,70,2,2,gasket);
    box(x+12,213,91,70,2,2,gasket);
    box(x+10,87,82.5,74,13,2,gasket);
    box(x+(side<0?92:0),81,85,2,143,3,gasket);
    box(x+1,225,84,92,1,3,steel);
    box(x+1,78,84,92,1,3,steel);
    setDoorGroup(0);
    const edge=side<0?-125:95;
    box(edge,76,75,30,150,1,[190,198,195]);
    box(edge+2,79,76,26,145,1,[225,229,224]);
    box(side<0?-96:93,76,73,3,148,4,gasket);
    box(side<0?-127:95,54,-75,32,22,148,[216,220,217]);
    for(const y of [83,219]){
      const screw=cylinder(edge+15,y,77,1.3,1,steel);
      screw.rotation.x=Math.PI/2;
    }
    const led=box(side*61-26,222,38,52,2,5,bright);
    led.material=new T.MeshBasicMaterial({color:0xe8f7ff});
    for(let k=0;k<6;k++)box(side*66-11,60-k*2,16+k*9,22,2,10,steel);
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cylinder(14*Math.sin(a),142,9+14*Math.cos(a),1.1,2.4,gasket);
  }
  for(let i=0;i<5;i++)cylinder(0,132+i*2.15,9,12.25,.62,steel);
  box(-127,225,74,254,3,2,gasket);
  box(-127,228,75,254,11,2,[228,231,228]);
  box(-126,41,80,252,1,1,steel);
  for(const parent of [body,left,right])batches(parent);
  return {body,left,right};
}

function studio(renderer,scene){
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.92;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const key=new T.DirectionalLight(0xfff5e6,2.8);
  key.position.set(-260,610,320);key.target.position.set(0,100,0);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-280,right:280,top:260,bottom:-260,near:100,far:1100});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1536,1536);
  key.shadow.bias=-.00015;key.shadow.normalBias=.25;key.shadow.radius=3;
  const rim=new T.DirectionalLight(0xd0e6ff,1.35);
  rim.position.set(240,360,-300);
  scene.add(key,key.target,rim,new T.HemisphereLight(0xe4efff,0xbcb2a7,.64));
  const inside=new T.PointLight(0xe2f5ff,13500,200,2);
  inside.position.set(20,190,53);scene.add(inside);

  // White ceiling, two long luminous cards and a dark horizon reflected by
  // the brushed table, curved spindle, satin side panels and tinted windows.
  const room=new T.Scene();
  const shell=new T.Mesh(new T.SphereGeometry(16,24,16),new T.MeshBasicMaterial({color:0x626e74,side:T.BackSide}));
  room.add(shell);
  for(const [x,y,z,w,h,gain] of [[0,7,0,11,8,2],[-5,3,3,2,7,3.8],[5,2,-1,1.4,6,3],[2,1,6,5,3,.94],[-3,2,-6,9,3,2.7],[0,-4,0,12,10,.23]]){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(gain,gain,gain),side:T.DoubleSide}));
    panel.position.set(x,y,z);panel.lookAt(0,0,0);room.add(panel);
  }
  const baker=new T.PMREMGenerator(renderer);
  scene.environment=baker.fromScene(room,.03,.1,30).texture;
  baker.dispose();
  room.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});

  const floor=new T.Mesh(new T.PlaneGeometry(1250,1250),new T.ShadowMaterial({opacity:.18,color:0x132730}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const surface=document.createElement('canvas');
  surface.width=surface.height=128;
  const ctx=surface.getContext('2d'),fade=ctx.createRadialGradient(64,64,3,64,64,64);
  fade.addColorStop(0,'#112229bf');fade.addColorStop(.6,'#11222964');fade.addColorStop(1,'#11222900');
  ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(surface),transparent:true,depthWrite:false});
  function contact(x,z,w,d){
    const plane=new T.Mesh(new T.PlaneGeometry(w,d),mat);
    plane.rotation.x=-Math.PI/2;plane.position.set(x,.05,z);scene.add(plane);
  }
  contact(0,0,396,256);
  for(const x of [-111,106])for(const z of [-68,60])contact(x,z,54,46);
  return inside;
}

export function machineRenderer(canvas,model){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,1600);
  const inside=studio(renderer,scene),models=new Map();
  let width,height;
  return (name,door,yaw,w,h,scale,pitch,baseline)=>{
    if(!w||!h)return;
    if(width!==w||height!==h){
      width=w;height=h;
      renderer.setSize(w,h,false);
    }
    setView(camera,yaw,w,h,scale,pitch,baseline);
    if(!models.has(name)){
      const item=buildModel(name,model);
      scene.add(item.body);models.set(name,item);
    }
    for(const [id,item] of models)item.body.visible=id===name;
    const {left,right}=models.get(name);
    const opening=door*(name==='karina'?79:67);
    left.position.x=-opening;right.position.x=opening;
    inside.intensity=9800+door*6700;
    renderer.render(scene,camera);
  };
}
