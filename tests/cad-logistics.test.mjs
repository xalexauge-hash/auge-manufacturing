import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';
import {createAutoTruck} from '../public/cad-auto-truck.js';
import {createCartController} from '../public/cad-iot.js';
import {lineCycle,packagingState,cartState,PACK_PARKS,MANUAL_PACK_DURATION} from '../public/cad-timeline.js';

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

test('delivery aligns with belt and robot motion remains stopped throughout collection',()=>{
  const truck=createAutoTruck(new Group(),createMaterials());
  const initial=packagingState(0).crates.at(-1).position;
  assert.ok(truck(0).stack[0]<initial[0]-4);
  for(const time of [7.23,9,12]){
    truck(time).stack.forEach((v,i)=>assert.ok(Math.abs(v-initial[i])<1e-8));
    assert.equal(lineCycle(time).motion,0);
  }
  assert.equal(lineCycle(123).access,false);
  assert.equal(lineCycle(126).access,true);
  for(let i=1220;i<=1350;i++){
    const t=i/10, state=lineCycle(t), cargo=packagingState(state.motion);
    assert.deepEqual(cargo.robots,PACK_PARKS);
    assert.equal(cargo.palletized,4);
    assert.equal(cargo.loaded,16);
    if(state.access)assert.equal(state.complete,false);
  }
  assert.equal(lineCycle(133).access,false);
  assert.ok(truck(133).pallet[2]>6);
  assert.equal(truck(126).pallet[2],1.3);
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
