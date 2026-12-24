import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createManual} from '../public/cad-manual.js';

// Find an actual glove vertex and cast through the matching load surface.
// Retain the two local points separately so a slipping hand or a moving
// folding panel cannot pass by touching a different point on the next frame.
function contact(finger,surface,axis){
  const vertices=finger.geometry.attributes.position;
  const world=new Vector3(),tip=new Vector3();
  let max=-Infinity;
  for(let i=0;i<vertices.count;i++){
    world.fromBufferAttribute(vertices,i).applyMatrix4(finger.matrixWorld);
    if(world.dot(axis)>max){
      max=world.dot(axis);
      tip.fromBufferAttribute(vertices,i);
    }
  }
  const origin=tip.clone().applyMatrix4(finger.matrixWorld).addScaledVector(axis,-.005);
  const hit=new Raycaster(origin,axis,0,.006).intersectObject(surface,false)[0];
  assert.ok(hit,'no contact with '+surface.parent.name);
  const target=surface.worldToLocal(hit.point);
  return ()=>world.copy(tip).applyMatrix4(finger.matrixWorld)
    .distanceTo(origin.copy(target).applyMatrix4(surface.matrixWorld));
}

test('packing operators pinch the housing rim and support full and folding crates through each transfer',t=>{
  const scene=createManual(createMaterials(),'packaging'),g=scene.group;
  const workers=['A','B'].map(id=>g.getObjectByName('Packplatz '+id));
  const crates=Array.from({length:9},(_,i)=>g.getObjectByName('Faltkiste '+i));
  const parts=g.children.filter(o=>o.name.startsWith('Gehäuse '));
  const hands=workers.map(body=>['left glove','right glove'].map(name=>body.getObjectByName(name)));
  const grips=new Map();
  let peak=0;
  function check(key,hand,surface,side,base=false,top=surface){
    hand.updateWorldMatrix(true,true);
    surface.updateWorldMatrix(true,false);
    if(top!==surface)top.updateWorldMatrix(true,false);
    if(!grips.has(key)){
      const points=hand.children.slice(1,5).map(f=>contact(f,surface,new Vector3(-side,0,0)));
      if(!base){
        points.push(contact(hand.children[5],surface,new Vector3(side,0,0)));
        points.push(contact(hand.children[0],top,new Vector3(0,-1,0)));
      }
      grips.set(key,points);
    }
    for(const distance of grips.get(key))peak=Math.max(peak,distance());
  }
  for(let frame=0;frame<=12000;frame++){
    const elapsed=frame/100;
    scene.update(elapsed/120);
    const clock=elapsed<90?elapsed:58+(elapsed-(elapsed<105?90:105))*.907;
    const n=Math.floor(clock/4.5),slot=n%4,operator=Math.floor(n/4)%2;
    const age=clock-n*4.5;
    if(age>=.41&&age<2){
      const part=parts[slot];
      assert.ok(part.visible);
      check('part '+n,hands[operator][1-operator],part.children[2],slot%2?-1:1,false,part.children[3]);
    }
    const i=Math.floor((clock-15.5)/18),u=clock-15.5-i*18;
    const loaded=u>=1.22&&u<=5.64;
    if(!loaded&&!(u>=(i<3?8.73:9.24)&&u<=15.23))continue;
    const crate=crates[i+(loaded?1:3)];
    for(const [j,hand] of hands[(i+2)%2].entries()){
      const end=crate.children.filter(o=>o.isGroup)[2+j];
      const surface=loaded?end.children[0].children[3]:crate.children[0];
      check([i,loaded,j].join('/'),hand,surface,j?1:-1,!loaded);
    }
  }
  t.diagnostic('Largest measured grip error '+(peak*1000).toFixed(3)+' mm');
  // 20 housings, six full crates (including the partial transfers at
  // both ends of the shot) and five returns, two hands per crate.
  for(let n=0;n<20;n++)assert.ok(grips.has('part '+n));
  for(let i=-1;i<=4;i++)for(const j of [0,1]){
    assert.ok(grips.has([i,true,j].join('/')));
    if(i<4)assert.ok(grips.has([i,false,j].join('/')));
  }
  assert.ok(peak<=.001);
});
