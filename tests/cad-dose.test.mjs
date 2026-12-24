import {Box3} from '../public/vendor/three.module.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMaterials} from '../public/cad-components.js';
import {createDose, doseInfo, doseState} from '../public/cad-dose.js';

test('four equally spaced deckels pass the station and remain in the horizontal outfeed', () => {
  const pitch = .62;
  for (let i=0;i<4;i++) {
    const indexTime = i * 12;
    const before = doseState(indexTime);
    const loaded = doseState(indexTime + 1.5);
    assert.ok(Math.abs(before.pieces[i].x + pitch)<1e-8);
    assert.ok(Math.abs(loaded.pieces[i].x)<1e-8);
    assert.equal(loaded.pieces[i].bead,0);
    assert.equal(loaded.lock,0);
    const settled = doseState(indexTime + 4.2);
    assert.equal(settled.lock,1);
    assert.equal(settled.dispensing,true);
    assert.equal(doseState(indexTime+10.1).pieces[i].bead,1);
  }
  assert.equal(doseState(48).complete,false);
  const end = doseState(49.5);
  assert.equal(end.complete,true);
  assert.ok(doseInfo.duration>49.5);
  assert.deepEqual(end.pieces,doseState(doseInfo.duration).pieces);
  assert.deepEqual(end.pieces.map(p=>p.bead),[1,1,1,1]);
  assert.ok(end.pieces.every(p=>p.x>=pitch-1e-9));
});

test('the dispensing head returns to its starting point along a fixed contour', () => {
  const start = doseState(4.2);
  const corners = [5.4,6.6,7.8,9].map(t=>doseState(t).tcp);
  for(const tcp of corners) assert.equal(tcp[1],start.tcp[1]);
  const close=doseState(10).tcp;
  assert.ok(Math.hypot(...close.map((v,i)=>v-start.tcp[i]))<1e-8);
  assert.ok(doseState(11.15).tcp[1]>close[1]);
});

test('dry run flags offset before applying foam and scene updates are seekable', () => {
  const experience=createDose(createMaterials());
  const trial = stageProgress=>experience.update({mode:'development',stage:5,stageProgress});
  const first = experience.group.getObjectByName('Werkstückträger 1');
  const bead = first.children[2].children.at(-1);
  assert.match(trial(.4).caption,/Stopp/);
  assert.equal(bead.visible,false);
  assert.match(trial(.75).caption,/dosieren/);
  assert.equal(bead.visible,true);
  assert.match(trial(.4).caption,/Stopp/);
  assert.equal(bead.visible,false);
  assert.equal(experience.update({mode:'operation',time:49.5}).complete,true);
  assert.equal(experience.group.getObjectByName('Werkstückträger 4').visible,true);
});

test('deployment leaves the empty line referenced and four blank covers at the operation start', () => {
  const experience=createDose(createMaterials());
  function snapshot() {
    return Array.from({length:4},(_,i)=>{
      const tray = experience.group.getObjectByName('Werkstückträger '+(i+1));
      return [tray.visible,tray.position.toArray(),tray.children[2].children.at(-1).visible];
    });
  }
  const delivery=experience.update({mode:'development',stage:6,stageProgress:1});
  const delivered=snapshot();
  assert.equal(delivery.complete,false);
  assert.ok(delivered.every(([visible,,bead])=>visible&&!bead));
  experience.update({mode:'operation',time:0});
  assert.deepEqual(snapshot(),delivered);
});

test('manual cover and gasket move from their bins into a finished assembly without jumps', () => {
  const scene=createDose(createMaterials());
  const operator=scene.group.getObjectByName('gasket operator');
  const cover=scene.group.getObjectByName('manual cover');
  const gasket=scene.group.getObjectByName('manual gasket');
  const input=scene.group.getObjectByName('Behälter Rohdeckel');
  const foam=scene.group.getObjectByName('Behälter Dichtungen');
  const output=scene.group.getObjectByName('Behälter Fertigteil');
  const box=new Box3();
  let prevCover,prevGasket;
  for(let n=0;n<=1000;n++){
    scene.update({mode:'development',stage:0,stageProgress:n/1000});
    operator.updateMatrixWorld(true);
    gasket.updateWorldMatrix(true,false);
    const ring=box.setFromObject(gasket).clone();
    const coverHeld=n>=100&&n<=300||n>=800&&n<=960;
    const gasketHeld=n>=450&&n<=710;
    assert.ok(ring.min.y>=.913-1e-6);
    if(n>=160&&n<=250||n>=840&&n<=910)assert.ok(cover.position.y>1.0);
    if(n>=500&&n<=570)assert.ok(ring.min.y>1.0);
    if(n===0){
      assert.equal(cover.position.x,input.position.x);
      assert.equal(gasket.position.z,foam.position.z);
    }else{
      assert.ok(cover.position.distanceTo(prevCover)<.011);
      assert.ok(gasket.position.distanceTo(prevGasket)<.011);
    }
    if(n>=630)assert.deepEqual(gasket.position.toArray(),cover.position.toArray());
    if(n===1000){
      assert.equal(cover.position.x,output.position.x);
      assert.equal(cover.position.y,output.position.y+.011);
    }
    prevCover=cover.position.clone();
    prevGasket=gasket.position.clone();
    for(const side of ['left','right']){
      const glove=operator.getObjectByName(side+' glove');
      const elbow=operator.getObjectByName(side+' elbow').position;
      const shoulder=operator.getObjectByName(side+' shoulder').position;
      const reach=shoulder.distanceTo(glove.position);
      assert.ok(reach<.677);
      assert.ok(elbow.y<shoulder.y&&elbow.y-.056>.913);
      assert.ok(Math.abs(shoulder.distanceTo(elbow)-.32)<1e-6);
      assert.ok(Math.abs(elbow.distanceTo(glove.position)-.357)<1e-6);
      const hand=box.setFromObject(glove);
      assert.ok(hand.min.y>.913);
      if(gasketHeld){
        assert.ok(Math.abs(hand.min.y-ring.max.y)<.0011);
      }else if(coverHeld){
        assert.ok(Math.abs(hand.min.y-cover.position.y-.021)<1e-6);
      }
      if(gasketHeld||coverHeld){
        const held=gasketHeld?gasket:cover;
        const spread=gasketHeld?.180:.201;
        assert.ok(Math.abs(Math.abs(glove.position.x+operator.position.x-held.position.x)-spread)<1e-6);
        assert.ok(Math.abs(glove.position.z+operator.position.z-held.position.z)<1e-6);
      }
    }
  }
});
