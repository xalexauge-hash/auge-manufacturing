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
