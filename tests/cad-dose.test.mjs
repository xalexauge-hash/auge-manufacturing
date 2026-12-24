import {Box3, Vector3} from '../public/vendor/three.module.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMaterials} from '../public/cad-components.js';
import {createDose, doseInfo, doseState} from '../public/cad-dose.js';

test('the dispensing portal is visible throughout CAD programming', () => {
  const scene=createDose(createMaterials());
  const nozzle=scene.group.getObjectByName('Dosierdüse');
  assert.ok(nozzle);
  for(let n=0;n<=100;n++){
    scene.update({mode:'development',stage:2,stageProgress:n/100});
    for(let node=nozzle;node;node=node.parent)assert.ok(node.visible,'hidden at '+n+'%');
  }
});

test('four equally spaced covers pass the station and remain in the horizontal outfeed', () => {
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

test('each cover rests on the carrier face without interference from mounting hardware', () => {
  const scene=createDose(createMaterials());
  scene.group.updateMatrixWorld(true);
  for(let i=1;i<=4;i++){
    const tray=scene.group.getObjectByName('Werkstückträger '+i);
    const lid=scene.group.getObjectByName('Deckel '+i);
    const bottom=new Box3().setFromObject(lid).min.y;
    assert.ok(Math.abs(bottom-.976)<1e-6);
    const plate=new Box3().setFromObject(tray.getObjectByName('Deckelaufnahme'));
    assert.ok(Math.abs(bottom-plate.max.y)<1e-6);
  }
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

test('deployment transports the machine on skids and references empty carriers before handoff', () => {
  const m=createMaterials(),experience=createDose(m);
  const find=name=>experience.group.getObjectByName(name);
  const at=obj=>obj.getWorldPosition(new Vector3());
  const deploy=stageProgress=>experience.update({mode:'development',stage:6,stageProgress});
  const trays=Array.from({length:4},(_,i)=>find('Werkstückträger '+(i+1)));
  const covers=Array.from({length:4},(_,i)=>find('Deckel '+(i+1)));
  const skids=find('Transportkufen der Dosierzelle');
  const machine=find('Dosierzelle');
  const head=find('Dosierdüse');
  const offBelt=[.62,.91,1.20,1.49].map(y=>new Vector3(-2.70,y,3.50));
  const initial={core:0,side:-1,access:true,travel:-3*.62,parts:offBelt};
  const beacon=find('Signalleuchte der Dosierzelle');
  const snapshot=()=>[...trays,...covers,head].map(obj=>[obj.visible,...at(obj).toArray()]);
  experience.update({mode:'operation',time:49.5});
  for(let n=0;n<=100;n++){
    const p=n/100;
    assert.equal(deploy(p).complete,false);
    assert.equal(skids.visible,p>=.13&&p<.52);
    if(skids.visible){
      assert.equal(skids.position.x,machine.position.x);
      assert.ok(Math.abs(new Box3().setFromObject(skids).max.y-machine.position.y)<1e-6);
    }
    for(let i=0;i<4;i++){
      assert.equal(trays[i].visible,true);
      assert.equal(covers[i].visible,false);
      assert.equal(covers[i].children.at(-1).visible,false);
      if(p<=.72) assert.ok(Math.abs(trays[i].position.x+.62*(i+1))<1e-8);
      if(p>=.84) assert.ok(Math.abs(trays[i].position.x+.62*(i+4))<1e-8);
    }
    if(p===.78) assert.ok(at(head).x<-.4);
    if(p>=.84){
      assert.deepEqual(at(head).toArray(),doseState(0).tcp);
      const positions=trays.map(at);
      experience.transfer(initial);
      assert.equal(beacon.material,m.red);
      assert.deepEqual(trays.map(at),positions);
      covers.forEach((cover,i)=>{
        assert.ok(cover.visible);
        assert.ok(at(cover).distanceTo(offBelt[i])<1e-8);
      });
    }
  }
  const delivered=snapshot();
  experience.update({mode:'operation',time:0});
  experience.transfer(initial);
  assert.deepEqual(snapshot(),delivered);
  experience.transfer({...initial,access:false});
  assert.equal(beacon.material,m.green);
  deploy(.839);
  assert.ok(covers.every(cover=>!cover.visible));
  deploy(.84);
  experience.transfer(initial);
  assert.deepEqual(snapshot(),delivered);
});

test('manual assembly preserves contact, smooth elbows and planted feet through both side steps', () => {
  const scene=createDose(createMaterials());
  const operator=scene.group.getObjectByName('gasket operator');
  const cover=scene.group.getObjectByName('manual cover');
  const gasket=scene.group.getObjectByName('manual gasket');
  const input=scene.group.getObjectByName('Behälter Rohdeckel');
  const foam=scene.group.getObjectByName('Behälter Dichtungen');
  const output=scene.group.getObjectByName('Behälter Fertigteil');
  const box=new Box3();
  const limbs=['left','right'].map(side=>({
    foot:operator.getObjectByName(side+' foot'),
    glove:operator.getObjectByName(side+' glove'),
    shoulder:operator.getObjectByName(side+' shoulder'),
    elbow:operator.getObjectByName(side+' elbow'),
    steps:0
  }));
  let prevCover,prevGasket;
  for(let n=0;n<=10000;n++){
    const p=n/10000;
    scene.update({mode:'development',stage:0,stageProgress:p});
    operator.updateMatrixWorld(true);
    gasket.updateWorldMatrix(true,false);
    const ring=box.setFromObject(gasket).clone();
    const coverHeld=p>=.1&&p<=.3||p>=.8&&p<=.96;
    const gasketHeld=p>=.45&&p<=.71;
    assert.ok(ring.min.y>=.913-1e-6);
    if(p>=.16&&p<=.25||p>=.84&&p<=.91)assert.ok(cover.position.y>1.0);
    if(p>=.50&&p<=.57)assert.ok(ring.min.y>1.0);
    if(n===0){
      assert.equal(cover.position.x,input.position.x);
      assert.equal(gasket.position.z,foam.position.z);
    }else{
      assert.ok(cover.position.distanceTo(prevCover)<.0011);
      assert.ok(gasket.position.distanceTo(prevGasket)<.0011);
    }
    if(p>=.63)assert.deepEqual(gasket.position.toArray(),cover.position.toArray());
    if(p===1){
      assert.equal(cover.position.x,output.position.x);
      assert.equal(cover.position.y,output.position.y+.011);
    }
    prevCover=cover.position.clone();
    prevGasket=gasket.position.clone();
    let grounded=0;
    for(const limb of limbs){
      const {glove,foot}=limb,elbow=limb.elbow.position,shoulder=limb.shoulder.position;
      const elbowWorld=limb.elbow.getWorldPosition(new Vector3());
      if(limb.lastElbow)assert.ok(elbowWorld.distanceTo(limb.lastElbow)<.005,'elbow jump at '+p);
      limb.lastElbow=elbowWorld;
      const sole=foot.getWorldPosition(new Vector3());
      const bottom=box.setFromObject(foot).min.y;
      assert.ok(bottom>=-1e-8);
      if(bottom<1e-8){
        grounded++;
        if(limb.anchor)assert.ok(sole.distanceTo(limb.anchor)<1e-6,'foot slipped at '+p);
        else limb.anchor=sole;
      }else if(limb.anchor){
        limb.steps++;
        limb.anchor=null;
      }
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
    assert.ok(grounded>=1,'both feet off floor at '+p);
  }
  assert.deepEqual(limbs.map(l=>l.steps),[4,4]);
});
