import test from 'node:test';
import assert from 'node:assert/strict';
import {createManual} from '../public/cad-manual.js';
import {createMaterials} from '../public/cad-components.js';
import {Box3,Vector3} from '../public/vendor/three.module.js';

// Only the paper and monitor textures need a canvas in this geometry test.
function inspection(){
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
  try{return createManual(createMaterials(),'inspection');}
  finally{delete globalThis.document;}
}

test('porter turns away from the stationary cart and leaves before inspection',()=>{
  const scene=inspection(),worker=scene.group.getObjectByName('porter');
  scene.update(4/32);
  const dock=worker.parent.position.clone();
  assert.ok(worker.visible&&worker.rotation.y>0);
  scene.update(6/32);
  assert.ok(worker.visible&&worker.rotation.y<0&&worker.position.x<-1.5);
  scene.update(10/32);
  assert.ok(!worker.visible);
  assert.deepEqual(worker.parent.position,dock);
  scene.update(4/32);
  assert.ok(worker.visible&&worker.rotation.y>0);
});

test('inspection tray leaves the cart at full height and rests on the lower worktop',()=>{
  const scene=inspection(),g=scene.group;
  const tray=g.getObjectByName('inspection tray');
  const top=new Box3().setFromObject(g.getObjectByName('inspection worktop')).max.y;
  assert.ok(Math.abs(top-.895)<1e-6);
  scene.update(4/32);
  assert.ok(Math.abs(tray.position.y-.985)<1e-6);
  scene.update(5.5/32);
  assert.ok(tray.position.y>.985);
  for(const t of [7,10,19,24,32]){
    scene.update(t/32);
    assert.ok(Math.abs(tray.position.y-top)<1e-6);
  }
});

test('manual inspection clears the bench, neighbouring housings and magnifier',()=>{
  const scene=inspection(),g=scene.group;
  const lens=g.getObjectByName('magnifier');
  const pieces=g.getObjectByName('inspection tray').children.filter(c=>c.isGroup);
  assert.equal(pieces.length,4);
  const arms=['left','right'].map(side=>['glove','elbow','shoulder'].map(j=>g.getObjectByName(side+' '+j)));
  const q=new Vector3(),v=new Vector3();
  for(let i=0;i<=3200;i++){
    const t=i/100;
    scene.update(t/32);
    g.updateMatrixWorld(true);
    const inverse=lens.matrixWorld.clone().invert();
    const boxes=pieces.map(p=>new Box3().setFromObject(p));
    const active=Math.floor((t-8)/4.25);
    for(const [hand,elbow,shoulder] of arms){
      const glove=new Box3().setFromObject(hand);
      if(t>=8&&t<25)assert.ok(elbow.position.y-shoulder.position.y<.08,'high elbow at '+t);
      for(let j=0;j<4;j++)if(j!==active)
        assert.ok(!glove.intersectsBox(boxes[j]),'other housing at '+t);
      for(const [a,b] of [[hand,elbow],[elbow,shoulder]]){
        for(let k=0;k<=20;k++){
          q.lerpVectors(a.position,b.position,k/20);
          const r=a===hand?.039+.016*k/20:.054+.024*k/20;
          assert.ok(q.y-r>=.895||q.z<-.269-r||q.x< -1.05-r,'table at '+t);
          for(let j=0;j<4;j++)if(j!==active)
            assert.ok(boxes[j].distanceToPoint(q)>=r-.003,'other part at '+t);
          v.copy(q).applyMatrix4(inverse);
          assert.ok(Math.hypot(v.x,v.y)>.163+r||Math.abs(v.z)>.02+r,'lens at '+t);
        }
      }
    }
  }
});

// Regression bounds for the illustrated skeleton, not ergonomic limits.
test('manual operators keep fixed arm lengths without snapping elbows',()=>{
  for(const [scene,span,people] of [[inspection(),32,['']],[createManual(createMaterials(),'packaging'),120,['Packplatz A','Packplatz B']]]){
    const arms=people.flatMap(name=>{
      const body=name?scene.group.getObjectByName(name):scene.group;
      return ['left','right'].map(side=>({
        joints:['shoulder','elbow','glove'].map(n=>body.getObjectByName(side+' '+n)),
        last:null
      }));
    });
    for(let i=0;i<=span*50;i++){
      scene.update(i/(span*50));
      for(const arm of arms){
        const [a,b,c]=arm.joints.map(j=>j.position);
        assert.ok(a.distanceTo(c)>.19&&a.distanceTo(c)<.677,'reach at '+i/50);
        assert.ok(Math.abs(a.distanceTo(b)-.32)<1e-6&&Math.abs(b.distanceTo(c)-.357)<1e-6);
        if(arm.last&&i!==4500&&i!==5250)assert.ok(b.distanceTo(arm.last)<.10,'elbow at '+i/50);
        arm.last=b.clone();
      }
    }
  }
});
