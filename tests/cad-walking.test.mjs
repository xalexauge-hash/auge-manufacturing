import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,Quaternion} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';
import {createCart} from '../public/cad-cart.js';
import {cartState,CART_DURATION} from '../public/cad-timeline.js';

// Measure planted feet in the room, including turns and parent translations.
// Compare to the start of the entire stance to catch small cumulative slips.
function walker(body){
  const legs=body.children.filter(o=>o.isGroup&&o.children.length===2).map(foot=>{
    const [thigh,shin]=body.children.slice(body.children.indexOf(foot)+1);
    return {foot,thigh,shin};
  });
  assert.equal(legs.length,2);
  let previousFacing;
  return (time,cut=false)=>{
    body.updateWorldMatrix(true,true);
    if(cut||!body.visible){
      for(const leg of legs)leg.anchor=null;
      previousFacing=undefined;
    }
    if(!body.visible)return [];
    const facing=body.getWorldQuaternion(new Quaternion());
    if(previousFacing)assert.ok(facing.angleTo(previousFacing)<=2*Math.PI/180,'turn at '+time);
    previousFacing=facing;
    let planted=0;
    for(const leg of legs){
      const {foot,thigh,shin}=leg;
      assert.ok(Math.abs(thigh.scale.y-.420)<.001 && Math.abs(shin.scale.y-.421)<.001,'leg at '+time);
      const p=foot.getWorldPosition(new Vector3());
      assert.ok(p.y>=-1e-6,'floor at '+time);
      if(p.y>1e-6){leg.anchor=null;continue;}
      planted++;
      const q=foot.getWorldQuaternion(new Quaternion());
      leg.anchor??={p,q};
      assert.ok(leg.anchor.p.distanceTo(p)<.001,'slide at '+time);
      assert.ok(leg.anchor.q.angleTo(q)<Math.PI/360,'pivot at '+time);
    }
    assert.ok(planted,'both feet raised at '+time);
    return legs.flatMap(({foot})=>foot.matrixWorld.elements);
  };
}

test('packing operators plant both feet consistently when reversing the timeline',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const workers=['A','B'].map(id=>walker(scene.group.getObjectByName('Packplatz '+id)));
  const frames=new Map();
  for(let i=0;i<=12000;i++){
    scene.update(i/12000);
    const feet=workers.flatMap(check=>check(i/100,i===9000||i===10500));
    if(i%97===0)frames.set(i,feet);
  }
  for(const [i,feet] of [...frames].reverse()){
    scene.update(i/12000);
    assert.deepEqual(workers.flatMap(check=>check(i/100,true)),feet);
  }
});

test('cart operator stays grounded through delivery, departure, return and collection',()=>{
  const cart=createCart(createMaterials(),{telescopic:true});
  const check=walker(cart.worker);
  for(let i=0;i<=CART_DURATION*100;i++){
    const t=i/100,state=cartState(t);
    const x=-6*(1-state.approach);
    cart.walk(x,state.away,state);
    check(t,state.next&&x===-6);
  }
});

test('operator walks up to the handle and pushes forward after clearing the dock',()=>{
  const cart=createCart(createMaterials(),{telescopic:true});
  const {group,worker}=cart,hips=worker.children[0];
  const frames=new Map();
  function sample(t){
    const state=cartState(t);
    cart.walk(-6*(1-state.approach),state.away,state);
    group.updateMatrixWorld(true);
    return hips.getWorldPosition(new Vector3());
  }
  let previous=sample(118),reverse=0,forward=0;
  for(let i=11801;i<13200;i++){
    const t=i/100,p=sample(t),delta=p.clone().sub(previous);
    const travel=delta.dot(worker.getWorldDirection(new Vector3()));
    assert.ok(delta.length()<.02,'jump at '+t);
    if(t<122||t>124)assert.ok(travel>=-1e-6,'walking backwards at '+t);
    if(t>=122){
      for(const [side,z] of [['left',.214],['right',-.214]]){
        const glove=worker.getObjectByName(side+' glove').getWorldPosition(new Vector3());
        assert.ok(group.worldToLocal(glove).distanceTo(new Vector3(-.49,1.034,z))<1e-6);
      }
      if(travel<0)reverse-=travel;
      if(t>=128)forward+=travel;
      if(t<=124)assert.equal(Math.abs(group.rotation.y),0);
      else {
        const edge=group.position.x+.47*Math.abs(Math.cos(group.rotation.y))+.46*Math.abs(Math.sin(group.rotation.y));
        assert.ok(edge<0,'cart swings back into dock at '+t);
      }
    }
    if(i%71===0)frames.set(t,[...group.matrixWorld.elements,...worker.matrixWorld.elements,...p]);
    previous=p;
  }
  assert.ok(reverse>1&&reverse<1.5&&forward>3.8);
  assert.ok(worker.getWorldDirection(new Vector3()).x<-.99);
  for(const [t,expected] of [...frames].reverse()){
    const p=sample(t);
    assert.deepEqual([...group.matrixWorld.elements,...worker.matrixWorld.elements,...p],expected);
  }
});

test('folding crates travel ahead of their carriers around both benches',()=>{
  const scene=createManual(createMaterials(),'packaging'),g=scene.group;
  const staff=['A','B'].map(id=>g.getObjectByName('Packplatz '+id));
  for(const [i,round] of [[-1,0],[0,0],[1,0],[2,0],[3,0],[2,1],[2,2]]){
    const id=(i+2)%2,body=staff[id],box=g.getObjectByName('Faltkiste '+(i+3));
    let previous;
    // Sample after stepping clear of the supply pallet.
    for(let n=i<3?965:1016;n<=1472;n+=2){
      const time=15.5+i*18+n/100;
      const elapsed=round?90+(round-1)*15+(time-58)/.907:time;
      scene.update(elapsed/120);
      const p=body.children[0].getWorldPosition(new Vector3());
      const facing=body.getWorldDirection(new Vector3());
      if(previous)assert.ok(p.clone().sub(previous).dot(facing)>-1e-5,'reverse at '+elapsed);
      assert.ok(box.position.clone().sub(p).dot(facing)>.6);
      if(n>1360)assert.ok(!new Box3().setFromObject(box).intersectsBox(new Box3().setFromObject(staff[1-id])),'other operator at '+elapsed);
      previous=p;
    }
  }
});
