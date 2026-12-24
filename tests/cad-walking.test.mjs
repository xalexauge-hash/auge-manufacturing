import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Quaternion} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';
import {createCart} from '../public/cad-cart.js';
import {cartState} from '../public/cad-timeline.js';

// Measure planted feet in the room, including turns and parent translations.
// Compare to the start of the entire stance to catch small cumulative slips.
function walker(body){
  const legs=body.children.filter(o=>o.isGroup&&o.children.length===2).map(foot=>{
    const [thigh,shin]=body.children.slice(body.children.indexOf(foot)+1);
    return {foot,thigh,shin};
  });
  assert.equal(legs.length,2);
  let yaw;
  return (time,cut=false)=>{
    body.updateWorldMatrix(true,true);
    if(cut||!body.visible){
      for(const leg of legs)leg.anchor=null;
      yaw=undefined;
    }
    if(!body.visible)return [];
    if(yaw!==undefined)assert.ok(Math.abs(body.rotation.y-yaw)<=2*Math.PI/180,'turn at '+time);
    yaw=body.rotation.y;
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
  for(let i=0;i<=13300;i++){
    const t=i/100,state=cartState(t);
    const x=-6*(1-state.approach);
    cart.group.position.x=x;
    cart.walk(x,state.away);
    check(t);
  }
});
