import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';
import {createProduction} from '../public/cad-pack-line.js';
import {createAutoTruck} from '../public/cad-auto-truck.js';
import {createCartController} from '../public/cad-iot.js';
import {BAYS,lineCycle,packagingState,cartState,PACK_PARKS,MANUAL_PACK_DURATION} from '../public/cad-timeline.js';

test('one continuous stream alternates between two benches through the pallet exchange',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const crates=Array.from({length:9},(_,i)=>scene.group.getObjectByName('Faltkiste '+i));
  const count=c=>c.children.filter(o=>o.name.startsWith('Gehäuse ')&&o.visible).length;
  const sample=t=>scene.update(t/MANUAL_PACK_DURATION);
  assert.equal(count(crates[0]),4); // B is carrying the previous box at the opening.
  for(let n=0;n<20;n++){
    const t=2+4.5*n,index=Math.floor(n/4);
    const box=crates[index+1];
    sample(t-.001);
    assert.equal(count(box),n%4);
    assert.deepEqual(box.position.toArray(),[index%2?.56:-.56,.88,.562]);
    sample(t+.001);
    assert.equal(count(box),n%4+1);
    assert.equal(crates.reduce((sum,c)=>sum+count(c),0),5+n);
  }
  sample(60.4);
  assert.ok(crates.slice(0,4).every(c=>count(c)===4&&Math.abs(c.position.z-2.43)<1e-8));
  assert.ok(crates[5].position.y>.157);
  sample(65);
  const old=scene.group.getObjectByName('Vorcharge'),fresh=scene.group.getObjectByName('Faltkistenvorrat');
  assert.equal(old.userData.count+4,12);
  assert.equal(fresh.userData.count+3,12);
  assert.equal(fresh.position.x,-2);
  assert.equal(old.position.x,.7);
  sample(76);
  assert.ok(old.position.z>6);
  assert.ok(crates.slice(0,4).every(c=>c.position.z>6));
  assert.deepEqual(crates[4].position.toArray(),[-.65+.29,.157,2.65-.22]);
  sample(85);
  assert.equal(crates[6].position.x,.56);
  sample(0);
  assert.equal(count(crates[1]),0);
  assert.equal(crates[2].position.x,-.65);
});

test('manual crates move continuously, including pickup and handoff to C',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const crates=scene.group.children.filter(o=>o.name.startsWith('Faltkiste '));
  assert.equal(crates.length,9);
  const last=crates.map(c=>c.position.clone());
  for(let i=1;i<1800;i++){
    scene.update(i/20/MANUAL_PACK_DURATION);
    crates.forEach(({position:p},k)=>{
      assert.ok(p.distanceTo(last[k])<.17,'crate '+k+' jumps at '+i/20);
      last[k].copy(p);
    });
  }
});

test('four stacks enter the magazine and both pallet handoffs leave filling in motion',()=>{
  const truck=createAutoTruck(new Group(),createMaterials());
  const pallet=truck(3.5).stacks;
  assert.equal(pallet.length,4);
  assert.equal(new Set(pallet.map(([x])=>x)).size,2);
  assert.equal(new Set(pallet.map(([,,z])=>z)).size,2);
  assert.equal(new Set(pallet.map(([x,,z])=>[x,z].join())).size,4);
  for(const [,y] of pallet)assert.ok(Math.abs(y-.157)<1e-8);
  for(const [i,t] of [8,14,20,26].entries()){
    const load=truck(t);
    const stack=lineCycle(t,load).crates.slice(4+i*3,7+i*3);
    for(const [layer,c] of stack.entries()){
      assert.equal(c.fold,0);
      assert.ok(Math.abs(c.position[1]-(.86-layer*.1))<1e-8);
      assert.ok(Math.abs(c.position[0]+5.55)<1e-8);
    }
    load.stacks[i].forEach((v,k)=>assert.ok(Math.abs(v-[-5.55,.66,0][k])<1e-8));
  }
  assert.equal(lineCycle(26).stackRemaining,13);
  assert.equal(lineCycle(69).access,true);
  assert.equal(lineCycle(78).access,true);
  assert.deepEqual(truck(80).replacement,[-3,0,1.3]);
  assert.equal(truck(69).replacement,null);
  assert.ok(truck(76).pallet[2]>6);
  for(let t=65;t<81.5;t+=.05){
    const s=lineCycle(t);
    assert.deepEqual(s.robots[2],PACK_PARKS[2]);
    assert.equal(s.palletized,3);
  }
  assert.equal(lineCycle(81).loaded-lineCycle(65).loaded,4);
  assert.equal(lineCycle(87.2).palletized,4);
  assert.equal(lineCycle(276).palletized,15);
});

test('each 4.5 second output goes directly from the marking machine to the robot',()=>{
  const g=new Group(),mark=createProduction(g,createMaterials());
  const parts=Array.from({length:4},(_,i)=>g.getObjectByName('Zuführung Gehäuse '+(i+1)));
  for(let n=0;n<62;n++){
    const t=n*4.5,part=parts[n%4];
    mark(t-.001);assert.ok(part.visible);
    assert.ok(Math.abs(part.position.z+2.35)<.001);
    mark(t);assert.equal(part.visible,false);
    const s=lineCycle(t);
    assert.deepEqual(s.movingPart.position,[0,1.69875,-2.35]);
    assert.equal(s.movingPart.id,n);
    assert.equal(s.loaded,n);
    assert.equal(lineCycle(t+2.56).loaded,n+1);
  }
});

test('parallel stations keep all crates on continuous paths and within reach',async()=>{
  const {createRobot}=await import('../public/cad-components.js');
  const {PACK_BASES}=await import('../public/cad-timeline.js');
  const m=createMaterials(),truck=createAutoTruck(new Group(),m);
  const arms=[1.45,1.4,1.5].map((reach,i)=>createRobot(m,{reach,toolOffset:i===1?.355:.23}));
  let prev,parallel=false;
  for(let k=0;k<=278*25;k++){
    const t=k/25,s=lineCycle(t,truck(t));
    assert.equal(s.loaded,s.crates.reduce((a,c)=>a+c.filled,0));
    for(let i=0;i<3;i++){
      const p=s.robots[i].map((v,j)=>v-PACK_BASES[i][j]);
      arms[i].setTarget(...p,s.grips[i]);
      assert.ok(!arms[i].clamped,'reach '+i+' at '+t);
      if(prev)assert.ok(Math.hypot(...s.robots[i].map((v,j)=>v-prev.robots[i][j]))<.22,'TCP '+i+' at '+t);
    }
    if(s.grips.every(g=>g>.5))parallel=true;
    for(const c of s.crates){
      if(prev)assert.ok(Math.hypot(...c.position.map((v,j)=>v-prev.crates[c.id].position[j]))<.19,'jump '+c.id+' at '+t);
      if(c.owner==='pallet')assert.equal(c.filled,4);
      if(c.owner==='filling')assert.ok(Math.abs(c.position[0])<.001);
    }
    prev=s;
  }
  assert.ok(parallel);
});

test('IoT controller indicates lift only during indexing or lowering',()=>{
  const cart=new Group();
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
  try{
    const update=createCartController(cart,createMaterials(),()=>{});
    for(const t of [33,62,91,120,31,34,10,0]){
      const state=cartState(t);update(state);
      assert.equal(cart.children[0].userData.status==='lift',[33,62,91,120].includes(t));
      if(t===33)assert.equal(state.phase,5);
    }
  }finally{delete globalThis.document;}
});


test('three fixed bays rotate roles without ever moving the empty pallet',async()=>{
  const {baysFor,createExchange}=await import('../public/cad-exchange.js');
  const move=createExchange(new Group(),createMaterials());
  const expected=[[-2,-.65,.7],[.7,-2,-.65],[-.65,.7,-2]];
  const scene=createManual(createMaterials(),'packaging');
  for(const [round,[supply,next,ship]] of expected.entries()){
    const bays=baysFor(round);
    assert.deepEqual(bays,{fresh:supply,empty:next,full:ship});
    assert.equal(baysFor(round+1).full,next);
    assert.equal(baysFor(round+1).fresh,ship);
    for(let i=0;i<=700;i++){
      const time=48+i/50;
      const {empty,full,fresh}=move(time,round);
      assert.deepEqual(empty.toArray(),[next,0,2.65]);
      assert.equal(full.x,ship);
      assert.equal(fresh.x,supply);
      if(time>=53&&time<=56.25)assert.equal(full.z,fresh.z);
    }
    const caption=scene.update([65,98,113][round]/MANUAL_PACK_DURATION);
    assert.ok(caption.includes('Wechsel '+(round+1)+'/3'));
    assert.equal(scene.group.getObjectByName('Palette empty').position.x,next);
    assert.equal(scene.group.getObjectByName('Vorcharge').position.x,ship);
    assert.equal(scene.group.getObjectByName('Faltkistenvorrat').position.x,supply);
  }
  assert.deepEqual(baysFor(3),baysFor(0));
});

test('magazine gates clear passing boxes and each belt follows its load',()=>{
  let prev=lineCycle(0);
  for(let k=1;k<=214*50;k++){
    const s=lineCycle(k/50),{stops,travel}=s.magazine;
    for(const id of [3,6,9,12,15]){
      const c=s.crates[id];
      if(c.owner!=='stack'||(id>3&&k/50<8+6*(Math.floor((id-4)/3))))continue;
      const x=c.position[0],dx=x-prev.crates[id].position[0];
      BAYS.forEach((bay,j)=>{
        if(.356-.13*stops[j]-.085<.2)assert.ok(Math.abs(x-bay-.264)>=.2639);
      });
      // Both edges must match belt speed even while straddling a zone boundary.
      for(const edge of [x-.25,x+.25]){
        const zone=BAYS.filter(b=>edge>=b-.415).length;
        assert.ok(Math.abs(dx-travel[zone]+prev.magazine.travel[zone])<1e-8);
      }
    }
    prev=s;
  }
});

test('inbound operator always has a planted support foot during delivery',()=>{
  const scene=new Group(),truck=createAutoTruck(scene,createMaterials());
  const shoes=[0,1].map(i=>scene.getObjectByName('Magazin Schuh '+i));
  let prev;
  for(let k=0;k<=3100;k++){
    truck(k/100);
    const feet=shoes.map(o=>o.getWorldPosition(o.position.clone()));
    assert.ok(feet.some(p=>Math.abs(p.y)<1e-7));
    feet.forEach((p,i)=>{
      assert.ok(p.y>=-1e-7&&p.y<=.056001);
      if(prev&&p.y<1e-8&&prev[i].y<1e-8)assert.ok(p.distanceTo(prev[i])<1e-6);
    });
    prev=feet;
  }
});

test('erector grips the rigid base and clears panels, stops and released crate',async()=>{
  const {createRobot,crate}=await import('../public/cad-components.js');
  const {Box3,Vector3}=await import('../public/vendor/three.module.js');
  const {PACK_BASES}=await import('../public/cad-timeline.js');
  const m=createMaterials(),arm=createRobot(m,{reach:1.45,gripWidth:.5,baseGrip:true});
  const base=PACK_BASES[0],load=crate(m);
  arm.group.position.set(...base);
  const jaws=arm.tool.children.filter(o=>o.isGroup);
  assert.equal(jaws.length,2);
  const stops=[-1,1].map(side=>new Box3().setFromCenterAndSize(
    new Vector3(3.664,.68,side*.226),new Vector3(.026,.032,.17)));
  const bounds=o=>new Box3().setFromObject(o);
  load.setFold(0);
  const folded=bounds(load.group);
  assert.ok(Math.abs(folded.max.y-folded.min.y-.1)<1e-6);
  for(let k=0;k<=640;k++){
    const s=lineCycle(42+k/100),c=s.crates[3];
    arm.setTarget(...s.robots[0].map((v,i)=>v-base[i]),s.grips[0]);
    load.group.position.set(...c.position);
    load.setFold(c.fold);
    load.group.updateMatrixWorld(true);
    const rim=bounds(load.group.children[0]);
    const walls=load.group.children.filter(o=>o.isGroup).map(bounds);
    const top=Math.max(...walls.map(w=>w.max.y));
    for(const jaw of jaws){
      const finger=bounds(jaw),pad=bounds(jaw.children[1]);
      assert.ok(stops.every(stop=>!finger.intersectsBox(stop)));
      if(s.grips[0]>.9999999){
        const gap=Math.max(rim.min.x-pad.max.x,pad.min.x-rim.max.x);
        assert.ok(Math.abs(gap)<1e-6&&pad.min.y>=rim.min.y&&pad.max.y<=rim.max.y);
      }
      if(k>=580)assert.ok(walls.every(w=>!finger.intersectsBox(w)),'release '+k);
    }
    if(c.owner==='erector')assert.ok(top+.03<arm.actualTCP.y+.0425,'beam '+k);
  }
});

test('customer commissioning starts on an empty feed and hands the first housing to B',async()=>{
  const {deploymentClock,PACK_DEPLOYMENT,STARTUP,PART_PERIOD,FEED_PICK}=await import('../public/cad-timeline.js');
  const g=new Group(),mark=createProduction(g,createMaterials());
  const parts=[1,2,3,4].map(i=>g.getObjectByName('Zuführung Gehäuse '+i));
  mark(null);
  assert.ok(parts.every(o=>!o.visible));
  assert.ok(deploymentClock(.5).assembly>=.47);
  for(let k=0;k<1270;k++){
    const {assembly,time}=deploymentClock((30+k/100)/PACK_DEPLOYMENT);
    assert.equal(assembly,.83);
    assert.ok(Math.abs(time+STARTUP-k/100)<1e-8);
    mark(time);
    assert.equal(parts.filter(o=>o.visible).length,1+Math.floor(k/450));
    assert.equal(lineCycle(time).movingPart,null);
  }
  const last=lineCycle(-.00001);
  const end=deploymentClock(1);
  assert.equal(end.time,0);
  assert.ok(Math.abs(parts[0].position.z-FEED_PICK[2])<.004);
  assert.ok(Math.abs(last.robots[1][1]-FEED_PICK[1])<1e-6);
  assert.ok(last.grips[1]>.9999);
  mark(end.time);
  assert.equal(parts[0].visible,false);
  assert.deepEqual(lineCycle(end.time).movingPart.position,FEED_PICK);
  assert.equal(parts.filter(o=>o.visible).length,Math.floor(STARTUP/PART_PERIOD));
  mark(null);
  assert.ok(parts.every(o=>!o.visible));
});

test('each of four stacks advances by one bay after the previous stack clears',()=>{
  for(const [i,t] of [50,104,158,212].entries()){
    const bottom=6+i*3;
    assert.equal(lineCycle(t).crates[bottom-3].owner,'upper');
    for(let j=0;j<3;j++){
      const c=lineCycle(t+2).crates[bottom-j];
      assert.ok(Math.abs(c.position[0]-3.4)<1e-8);
      assert.ok(Math.abs(c.position[1]-(.66+j*.1))<1e-8);
    }
  }
});

test('magazine operator turns on alternating feet and maintains each stack grip',()=>{
  const scene=new Group(),truck=createAutoTruck(scene,createMaterials());
  const shoes=[0,1].map(i=>scene.getObjectByName('Magazin Schuh '+i));
  const driver=shoes[0].parent;
  const gloves=['left glove','right glove'].map(name=>driver.getObjectByName(name));
  const sample=o=>o.getWorldPosition(o.position.clone());
  const windows=[[4.98,7.43],[10.34,13.43],[16.98,19.43],[22.98,25.43]];
  const stance=[];
  let previous,peak=-Infinity;
  for(let k=0;k<=3350;k++){
    const t=k/100,{stacks}=truck(t),feet=shoes.map(sample);
    assert.ok(feet.some(p=>Math.abs(p.y)<1e-8),'no support at '+t);
    shoes.forEach((shoe,i)=>{
      const p=feet[i],index=driver.children.indexOf(shoe);
      const [thigh,shin]=driver.children.slice(index+1,index+3);
      assert.ok(Math.abs(thigh.scale.y-.420)<.001 && Math.abs(shin.scale.y-.421)<.001,'leg reach at '+t);
      if(p.y<1e-8){
        const heading=shoe.getWorldDirection(p.clone());
        stance[i]??={p,heading};
        assert.ok(p.distanceTo(stance[i].p)<.001 && heading.angleTo(stance[i].heading)<1e-5,'stance at '+t);
      }else stance[i]=null;
      // Count mid-swing peaks, including consecutive steps at a non-integral frame time.
      if(previous&&p.y<previous[i].y&&previous[i].y>.0555&&t-peak>.05){
        assert.ok(t-peak>=.24-1e-8,'excessive step cadence at '+t);
        peak=t;
      }
    });
    previous=feet;
    const j=windows.findIndex(([a,b])=>t>=a&&t<=b);
    if(j>=0){
      const [x,y,z]=stacks[j];
      for(const glove of gloves){
        const p=sample(glove);
        assert.ok(Math.hypot(Math.abs(p.x-x)-.285,p.y-y-.117,Math.abs(p.z-z)-.025)<.001,'stack grip at '+t);
      }
    }
  }
  assert.ok(peak>33);
  for(const time of [3.7,11.44,16.27,18.55,29.3,31.2]){
    truck(time);
    const markers=[...shoes,...gloves],first=markers.map(sample);
    truck(33.5);truck(0);truck(time);
    markers.forEach((o,i)=>assert.ok(sample(o).distanceTo(first[i])<.0001));
  }
});

test('magazine operator clears the lower conveyor sides and cable channel',async()=>{
  const {Box3,Triangle}=await import('../public/vendor/three.module.js');
  const {conveyor}=await import('../public/cad-components.js');
  const m=createMaterials(),scene=new Group(),truck=createAutoTruck(scene,m);
  const belt=conveyor(m,{length:9.9,width:.78,height:.65,breaks:BAYS.map(x=>x+1.05-.415)}).group;
  belt.position.x=-1.05;
  belt.updateMatrixWorld(true);
  const obstacles=[];
  belt.traverse(o=>{
    if(!o.isMesh)return;
    const box=new Box3().setFromObject(o);
    if(box.min.x<-5)obstacles.push(box);
  });
  const legs=[0,1].flatMap(i=>{
    const foot=scene.getObjectByName('Magazin Schuh '+i),nodes=foot.parent.children;
    const j=nodes.indexOf(foot);
    return [...foot.children,nodes[j+2],nodes[j+3]];
  });
  // A rotated shin's bounding box includes empty corners. In the broad
  // phase overlaps, test the actual triangles against each machine envelope.
  const tri=new Triangle(),vertices=[tri.a,tri.b,tri.c];
  for(let k=0;k<=3350;k++){
    truck(k/100);
    for(const limb of legs){
      limb.updateWorldMatrix(true,false);
      const bounds=new Box3().setFromObject(limb),g=limb.geometry;
      for(const obs of obstacles){
        if(!bounds.intersectsBox(obs))continue;
        for(let j=0;j<g.index.count;j+=3){
          vertices.forEach((v,i)=>v.fromBufferAttribute(g.attributes.position,g.index.getX(j+i)).applyMatrix4(limb.matrixWorld));
          assert.ok(!obs.intersectsTriangle(tri),'conveyor contact at '+k/100);
        }
      }
    }
  }
});
