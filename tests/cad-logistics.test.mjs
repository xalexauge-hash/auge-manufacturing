import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';
import {createAutoTruck} from '../public/cad-auto-truck.js';
import {createCartController} from '../public/cad-iot.js';
import {lineCycle,packagingState,cartState,PACK_PARKS} from '../public/cad-timeline.js';

test('one continuous stream alternates between two benches through the pallet exchange',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const crates=Array.from({length:10},(_,i)=>scene.group.getObjectByName('Faltkiste '+i));
  const count=c=>c.children.filter(o=>o.name.startsWith('Gehäuse ')&&o.visible).length;
  const sample=t=>scene.update(t/90);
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
  sample(76);
  assert.ok(crates.slice(0,4).every(c=>c.position.z>6));
  assert.deepEqual(crates[4].position.toArray(),[-.29,.157,2.65-.22]);
  sample(85);
  assert.equal(crates[6].position.x,.56);
  sample(0);
  assert.equal(count(crates[1]),0);
  assert.equal(crates[2].position.x,1.6);
});

test('manual crates move continuously, including pickup and handoff to C',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const crates=scene.group.children.filter(o=>o.name.startsWith('Faltkiste '));
  assert.equal(crates.length,10);
  const last=crates.map(c=>c.position.clone());
  for(let i=1;i<=1800;i++){
    scene.update(i/1800);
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
