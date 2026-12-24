import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';
import {createAutoTruck} from '../public/cad-auto-truck.js';
import {createCartController} from '../public/cad-iot.js';
import {lineCycle,packagingState,cartState,PACK_PARKS} from '../public/cad-timeline.js';

test('manual packing delivers all 16 housings on a single pallet',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const crates=Array.from({length:4},(_,i)=>scene.group.getObjectByName('Faltkiste '+(i+1)));
  const count=()=>crates.flatMap(c=>c.children.filter(o=>o.name.startsWith('Gehäuse ')&&o.visible)).length;
  assert.equal(count(),0);
  let total=0;
  for(let i=0;i<=600;i++){
    scene.update(i/600);
    const n=count();
    assert.ok(n===total||n===total+1);
    total=n;
  }
  assert.equal(total,16);
  const end=crates.map(c=>c.position.clone());
  scene.update(54/60);
  crates.forEach((c,i)=>assert.ok(end[i].x-c.position.x>4));
  scene.update(0);
  assert.equal(count(),0);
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
