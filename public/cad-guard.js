import * as T from './vendor/three.module.js';
import {rackX} from './cad-rack.js';

// Welded mesh on four independently fading sides. An external camera sees
// the far guard in full and the near side as an outline of the enclosure.
export function createGuard(scene,m){
  const grid=new Uint8Array(32*32*4);
  for(let i=0;i<32*32;i++)grid.set([255,255,255,(i%32<2||i<64)?255:0],4*i);
  const texture=new T.DataTexture(grid,32,32);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  const cube=new T.BoxGeometry(),sides=[];
  const light=new T.MeshBasicMaterial({color:0x45efab,toneMapped:false,transparent:true,depthWrite:false});
  const amber=new T.MeshStandardMaterial({color:0xe9a323,roughness:.43,metalness:.32});
  const cells={};
  const beams=light.clone();
  beams.opacity=.32;
  for(const name of ['inspection','packaging','press','dose']){
    const cell=new T.Group();scene.add(cell);cells[name]=cell;cell.visible=false;
    const transfer=name==='press'||name==='dose';
    const edge=name==='dose'?5.15:3.88;
    const pack=name==='packaging',left=transfer?-edge:pack?-5.1:-2.02,right=transfer?edge:pack?4.92:2.06;
    const back=transfer?-1.95:pack?-2.86:-1.64,front=transfer?2.56:pack?2.3:1.6;
    function side(axis,value,sign,spans){
      const wall=new T.Group();cell.add(wall);
      wall.position[axis]=value;
      if(axis==='x')wall.rotation.y=-Math.PI/2;
      const batches=new Map(),posts=new Set(),finishes=[];
      const frame=(mat,x,y,w,h,d,z=0)=>{
        if(!batches.has(mat))batches.set(mat,[]);
        batches.get(mat).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
      };
      const mesh=new T.MeshBasicMaterial({map:texture,color:0x243b45,transparent:true,depthWrite:false,side:T.DoubleSide});
      mesh.forceSinglePass=true;
      const panel=(a,b,bottom=.12,top=2)=>{
        const w=b-a-.08,h=top-bottom,c=(a+b)/2;
        for(const y of [bottom,top])frame(m.navy,c,y,w,.031,.035);
        for(const x of [a+.044,b-.044]){
          frame(m.navy,x,(bottom+top)/2,.022,h,.024);
          for(const y of [bottom+.115,top-.115])frame(m.steel,x,y,.048,.045,.045);
        }
        const plane=new T.PlaneGeometry(w,h),uv=plane.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.05,uv.getY(i)*h/.095);
        const net=new T.Mesh(plane,mesh);net.position.set(c,(bottom+top)/2,0);wall.add(net);
      };
      for(const [a,b,type] of spans){
        posts.add(a);posts.add(b);
        if(type==='curtain'){
          for(const d of [-1,1]){
            const x=d<0?a:b;
            frame(m.dark,x-d*.046,1,.04,1.8,.075);
            frame(amber,x-d*.048,1,.042,1.79,.084);
            for(let i=0;i<15;i++)frame(m.black,x-d*.048,.185+i*.115,.025,.045,.089);
            const strip=new T.Mesh(cube,light);strip.scale.set(.061,.098,.066);
            strip.position.set(x,2.095,0);wall.add(strip);
          }
          for(let i=0;i<12;i++){
            const beam=new T.Mesh(cube,transfer?beams:light);
            beam.scale.set(b-a-.14,.008,.008);
            beam.position.set((a+b)/2,.18+.14*i,0);wall.add(beam);
          }
          continue;
        }
        if(type==='belt'){panel(a,b,1.31);continue;}
        if(type==='feed'){panel(a,b,1.93,2.04);continue;}
        if(type==='dock'){panel(a,b,1.34);continue;}
        if(type==='control'){panel(a,b,1.81);continue;}
        const n=Math.ceil((b-a)/1.62);
        for(let i=0;i<n;i++){
          const x=a+i*(b-a)/n;posts.add(x);panel(x,a+(i+1)*(b-a)/n);
        }
        if(type==='door'){
          frame(amber,b-.125,1.34,.14,.21,.046);
          frame(m.black,b-.125,1.34,.08,.105,.05);
          frame(m.satin,b-.165,1.06,.029,.26,.09);
          for(const y of [.35,1.74])frame(m.steel,a+.044,y,.098,.14,.062);
        }
      }
      for(const x of posts){
        frame(amber,x,1.025,.054,2.05,.054);
        frame(m.dark,x,2.05,.061,.018,.061);
        frame(m.steel,x,.012,.137,.024,.135);
        frame(m.navy,x,.097,.064,.148,.064);
        for(const dz of [-.046,.046])frame(m.satin,x,.03,.021,.013,.021,dz);
      }
      for(const [mat,matrices] of batches){
        const finish=mat.clone();finish.transparent=true;finish.depthWrite=false;
        finishes.push(finish);
        const bars=new T.InstancedMesh(cube,finish,matrices.length);
        matrices.forEach((v,i)=>bars.setMatrixAt(i,v));wall.add(bars);
      }
      sides.push({cell,axis,value,sign,finishes,mesh});
    }
    side('z',back,-1,pack?[[left,-.6],[-.6,.6,'feed'],[.6,right]]:[[left,right]]);
    if(transfer){
      const dock=rackX(name);
      side('z',front,1,[[left,-dock-.79],[-dock-.79,-dock+.79,'curtain'],[-dock+.79,-.56],[-.56,.56,'door'],[.56,dock-.79],[dock-.79,dock+.79,'curtain'],[dock+.79,right]]);
      for(const x of [left,right])side('x',x,Math.sign(x),[[back,front]]);
      continue;
    }
    side('z',front,1,pack?[[left,-3.77],[-3.77,-2.23,'curtain'],[-2.23,2],[2,3.2,'door'],[3.2,right]]:[[left,.58],[.58,1.78,'door'],[1.78,right]]);
    side('x',left,-1,pack?[[back,-.58],[-.58,.58,'belt'],[.58,front]]:[[back,-1.36],[-1.36,-.74,'control'],[-.74,.17],[.17,1.33,'dock'],[1.33,front]]);
    side('x',right,1,[[back,front]]);
  }
  const previous=scene.onBeforeRender;
  scene.onBeforeRender=function(...args){
    previous?.apply(this,args);
    const camera=args[2];
    for(const {cell,axis,value,sign,finishes,mesh} of sides){
      if(!cell.visible)continue;
      const near=T.MathUtils.smoothstep((camera.position[axis]-value)*sign,-.6,.1);
      mesh.opacity=.64-.59*near;
      for(const f of finishes)f.opacity=.97-.86*near;
    }
  };
  return (example,visible=false,access=false)=>{
    for(const [name,cell] of Object.entries(cells))cell.visible=visible&&name===example;
    light.color.set(access?0xff2b21:0x45efab);
    beams.color.copy(light.color);
  };
}
