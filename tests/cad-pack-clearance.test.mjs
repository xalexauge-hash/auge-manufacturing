import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Matrix4,Vector3} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';

test('a full crate clears the adjacent stack before advancing onto the pallet',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const moving=scene.group.getObjectByName('Faltkiste 3');
  const neighbour=scene.group.getObjectByName('Faltkiste 2');
  const bounds=new Box3(),obstacle=new Box3();
  for(let n=5500;n<=5720;n++){
    scene.update(n/12000);
    // Both crates are unfolded throughout this handoff. Their world
    // envelopes must be separated even at the end of the turn.
    bounds.setFromObject(moving);
    obstacle.setFromObject(neighbour);
    assert.ok(!bounds.intersectsBox(obstacle),'occupied stack at '+n/100);
    if(moving.position.z>2.15)assert.ok(Math.abs(moving.rotation.y)<1e-8);
  }
});

test('the reaching arm and glove clear the neighbouring folded stack',()=>{
  const scene=createManual(createMaterials(),'packaging');
  const stock=scene.group.getObjectByName('Faltkistenvorrat');
  const worker=scene.group.getObjectByName('Packplatz B');
  const hand=worker.getObjectByName('left glove'),elbow=worker.getObjectByName('left elbow');
  // The repeated rigid base plates locate the actual neighbouring stack.
  const matrix=new Matrix4(),origin=new Vector3(),stack=new Box3();
  for(let i=0;i<stock.userData.count;i++){
    stock.children[0].getMatrixAt(i,matrix);
    origin.setFromMatrixPosition(matrix);
    if(origin.x>=0||origin.z>=0)continue;
    stack.expandByPoint(new Vector3(origin.x-.25,origin.y-.018,origin.z-.20));
    stack.expandByPoint(new Vector3(origin.x+.25,origin.y+.082,origin.z+.20));
  }
  assert.ok(!stack.isEmpty()&&stack.min.x>=-.6);
  const obstacle=new Box3(),wrist=new Vector3(),joint=new Vector3(),sample=new Vector3();
  for(let n=7820;n<=7950;n++){
    scene.update(n/12000);
    obstacle.copy(stack).translate(stock.position);
    worker.updateMatrixWorld(true);
    hand.getWorldPosition(wrist);
    elbow.getWorldPosition(joint);
    assert.ok(!obstacle.intersectsBox(new Box3().setFromObject(hand)),'glove at '+n/100);
    for(let i=0;i<=40;i++){
      const u=i/40;
      sample.lerpVectors(wrist,joint,u);
      assert.ok(obstacle.distanceToPoint(sample)>.039+.016*u,'forearm at '+n/100);
    }
  }
});
