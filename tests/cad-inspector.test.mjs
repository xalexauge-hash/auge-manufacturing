import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../public/vendor/three.module.js';
import {createManual} from '../public/cad-manual.js';
import {createMaterials} from '../public/cad-components.js';

function inspector(){
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
  try{return createManual(createMaterials(),'inspection');}
  finally{delete globalThis.document;}
}

const bounds=obj=>new Box3().setFromObject(obj);
const position=obj=>obj.getWorldPosition(new Vector3());

test('inspector plants each foot, clears the bench and cart and preserves limb lengths',()=>{
  const scene=inspector(),g=scene.group;
  g.updateMatrixWorld(true);
  const porter=g.getObjectByName('porter'),cart=porter.parent;
  const table=g.getObjectByName('inspection worktop').parent.children.map(bounds);
  const tray=g.getObjectByName('inspection tray');
  const legs=g.children.filter(o=>o.isGroup&&o.children.length===2&&o.children[0].isMesh).map(foot=>{
    const [thigh,shin,knee]=g.children.slice(g.children.indexOf(foot)+1);
    return {foot,thigh,shin,knee};
  });
  assert.equal(legs.length,2);
  const arms=['left','right'].map(side=>['shoulder','elbow','glove'].map(j=>g.getObjectByName(side+' '+j)));
  const body=[...legs.flatMap(l=>[l.foot,l.knee]),...arms.flat()];
  const pose=()=>body.flatMap(o=>o.matrixWorld.elements);
  const frames=new Map();
  // The cart only translates. Its loaded envelope excludes the walking porter.
  const chassis=new Box3();
  cart.children.filter(o=>o!==porter).forEach(o=>chassis.union(bounds(o)));
  chassis.translate(cart.position.clone().negate());
  const setTime=t=>{scene.update(t/32);g.updateMatrixWorld(true);};
  for(let n=0;n<=3200;n++){
    const t=n/100;
    setTime(t);
    const obstacles=[...table,chassis.clone().translate(cart.position),bounds(tray)];
    const feet=legs.map(l=>bounds(l.foot));
    assert.ok(!feet[0].intersectsBox(feet[1]),'crossed feet at '+t);
    assert.ok(Math.abs(Math.min(...feet.map(b=>b.min.y)))<1e-6,'floor at '+t);
    for(const [j,l] of legs.entries()){
      const {foot,thigh,shin,knee}=l;
      if(feet[j].min.y>1e-6)l.plant=null;
      else {
        const point=position(foot);
        if(!l.plant)l.plant={point,yaw:foot.rotation.y};
        assert.ok(point.distanceTo(l.plant.point)<.001,'sliding stance at '+t);
        assert.ok(Math.abs(foot.rotation.y-l.plant.yaw)<.1*Math.PI/180,'turning stance at '+t);
      }
      for(const box of [feet[j],bounds(shin),bounds(knee)]){
        assert.ok(!obstacles.some(o=>o.intersectsBox(box)),'leg collision at '+t);
      }
      assert.ok(Math.abs(thigh.scale.y-.420)<.001&&Math.abs(shin.scale.y-.421)<.001,'leg reach at '+t);
      const [a,b,c]=arms[j].map(position);
      assert.ok(Math.abs(a.distanceTo(b)-.32)<.001&&Math.abs(b.distanceTo(c)-.357)<.001,'arm length at '+t);
      assert.ok(a.distanceTo(c)<=.677,'arm reach at '+t);
    }
    if(n%37===0)frames.set(t,pose());
  }
  for(const [t,expected] of [...frames].reverse()){
    setTime(t);
    assert.deepEqual(pose(),expected,'reverse seek at '+t);
  }
  for(const t of [8,12.25,16.5,20.75,25]){
    setTime(t-1e-7);
    const before=arms.flat().map(position);
    setTime(t+1e-7);
    arms.flat().forEach((joint,j)=>{
      assert.ok(position(joint).distanceTo(before[j])<.0001,'abrupt gaze change at '+t);
    });
  }
});

test('both hands meet the tray grips and each housing, then the pen stays in the writing hand',()=>{
  const scene=inspector(),g=scene.group;
  const tray=g.getObjectByName('inspection tray');
  const parts=tray.children.filter(o=>o.isGroup);
  const grips=tray.children.filter(o=>o.position.z===-.396);
  const gloves=['left','right'].map(side=>g.getObjectByName(side+' glove'));
  const pen=g.getObjectByName('inspection pen');
  g.updateMatrixWorld(true);
  const top=bounds(g.getObjectByName('inspection worktop')).max.y;
  assert.equal(grips.length,2);
  assert.equal(parts.length,4);
  for(let n=478;n<=2940;n++){
    const t=n/100;
    scene.update(t/32);
    g.updateMatrixWorld(true);
    for(const [j,hand] of gloves.entries()){
      if(n<=700){
        // Frontmost vertex of the forward finger against the amber handle.
        const finger=hand.children[4],tip=finger.localToWorld(new Vector3(0,0,1));
        const grip=bounds(grips[j]);
        assert.ok(grip.distanceToPoint(tip)<.001&&Math.abs(tip.z-grip.min.z)<.001,'tray at '+t);
      }
      const i=Math.floor((n-800)/425),tick=n-800-i*425;
      if(i>=0&&i<4&&tick>=57&&tick<=364){
        // Inner thumb apex contacts the straight outer wall below the rim.
        const thumb=hand.children.at(-1),tip=thumb.localToWorld(new Vector3(j?-1:1,0,0));
        const wall=bounds(parts[i].children[2]);
        assert.ok(wall.distanceToPoint(tip)<.001&&Math.abs(tip.x-(j?wall.max.x:wall.min.x))<.001,'housing at '+t);
      }
    }
    if(n>=2519)assert.ok(bounds(gloves[1]).min.y>=top,'writing hand below worktop at '+t);
    if(n>=2562&&n<=2888){
      const hand=gloves[1];
      assert.ok(pen.worldToLocal(position(hand)).distanceTo(new Vector3(.017,.094,-.025))<.001,'pen grip at '+t);
      // The pen shaft passes inside the simplified ellipsoidal palm.
      const shaft=pen.children[0].localToWorld(new Vector3(0,.2,0));
      assert.ok(hand.children[0].worldToLocal(shaft).length()<=1,'pen contact at '+t);
    }
  }
});
