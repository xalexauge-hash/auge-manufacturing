import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Matrix4, Scene} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createGuard} from '../public/cad-guard.js';
import {createPress} from '../public/cad-press.js';
import {createDose} from '../public/cad-dose.js';
import {flowAt, withHandling} from '../public/cad-flow.js';

// Keep separate envelopes for the posts, drawers and arm meshes. One box
// around an entire rack would fill its empty working spaces.
function envelopes(root, exclude = []) {
  const meshes = [];
  function visit(o) {
    if (!o.visible || exclude.includes(o)) return;
    if (o.isMesh) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      for (let i=0; i<(o.isInstancedMesh ? o.count : 1); i++) {
        const local = o.geometry.boundingBox.clone();
        if (o.isInstancedMesh) {
          const matrix = new Matrix4();
          o.getMatrixAt(i,matrix);
          local.applyMatrix4(matrix);
        }
        meshes.push({mesh:o, local, box:new Box3()});
      }
    }
    o.children.forEach(visit);
  }
  if (Array.isArray(root)) root.forEach(visit);
  else visit(root);
  assert.ok(meshes.length);
  const bounds = new Box3();
  return {
    meshes,bounds,
    update() {
      bounds.makeEmpty();
      for (const {mesh,box,local} of meshes)
        bounds.union(box.copy(local).applyMatrix4(mesh.matrixWorld));
    }
  };
}

// Use the rendered posts, feet and light-curtain housings, not the beams.
function guardBoxes(id,m) {
  const scene = new Scene();
  createGuard(scene,m)(id,true,false);
  scene.updateMatrixWorld(true);
  const exclude = [];
  scene.traverseVisible(o => {if(o.isMesh && !o.isInstancedMesh) exclude.push(o);});
  const guard = envelopes(scene,exclude);
  guard.update();
  return guard.meshes.map(o => o.box);
}

// A positive projected gap on any axis suffices to separate two AABBs.
function gap(a,b) {
  return Math.max(a.min.x-b.max.x,b.min.x-a.max.x,a.min.y-b.max.y,b.min.y-a.max.y,
    a.min.z-b.max.z,b.min.z-a.max.z);
}

const indices = [0,1,2,3];
for (const [id,create] of [['press',createPress],['dose',createDose]]) {
  test(id+' · loaded carts, telescoping trays and robot links stay clear over all eight transfers', t => {
    const m = createMaterials(), line = withHandling(m,id,create(m)), guard = guardBoxes(id,m);
    const find = name => line.group.getObjectByName(name);
    const drive = time => line.update({mode:'operation',time});
    drive(0);
    const parts = indices.map(i => find((id==='press'?'production housing ':'Deckel ')+(i+1)));
    const sleeves = id==='press' ? indices.map(i => find('production bushing '+(i+1))) : [];
    // Include the complete bead envelope even in the raw state. The press
    // sleeves are separate objects until the workpieces leave the cell.
    drive(91.5);
    const raw = parts.map(part=>envelopes(part));
    const finished = sleeves.length ? parts.map((part,i)=>envelopes([part,sleeves[i]])) : raw;
    drive(0);
    const minima = {};
    let time;
    function check(key,d) {
      if (!(d>0)) assert.fail(id+' '+key+' at '+time+' s, gap '+d+' m');
      if (!(minima[key]<=d)) minima[key]=d;
    }
    function clear(key,a,b) {
      // Disjoint group bounds give a conservative lower bound. Refine
      // overlapping bounds on individual mesh and instance envelopes.
      if (gap(a.bounds,b.bounds)>=minima[key]) return;
      for (const left of a.meshes) {
        if (gap(left.box,b.bounds)>=minima[key]) continue;
        for (const right of b.meshes) check(key,gap(left.box,right.box));
      }
    }
    const sides = [-1,1].map(side => {
      const rack=find('rack '+side), cart=rack.getObjectByName('rack cart');
      const drawers=indices.map(i=>cart.getObjectByName('rack tray '+i));
      const rails=indices.map(i=>cart.getObjectByName('rack slide '+i));
      const robot=find(side<0?'Belader':'Entlader'), tool=robot.getObjectByName('gripper');
      const upper=robot.getObjectByName('upper-arm'), lower=robot.getObjectByName('forearm');
      const pedestal=find('rack pedestal '+side);
      pedestal.updateWorldMatrix(true,true);
      const foot=envelopes(pedestal);
      foot.update();
      const links=[envelopes(robot,[upper]),envelopes(upper,[lower]),envelopes(lower,[tool]),envelopes(tool)];
      const frame=envelopes(cart,[...drawers,...rails]), dock=envelopes(rack.getObjectByName('rack dock'));
      const trays=drawers.map(o=>envelopes(o)), slides=rails.map(o=>envelopes(o));
      const moving=[frame,...trays,...slides];
      const box=new Box3();
      return {side,links,foot,frame,trays,slides,moving,box,dock,update(){
        rack.updateWorldMatrix(true,true);
        robot.updateWorldMatrix(true,true);
        box.makeEmpty();
        for (const item of moving) {item.update(); box.union(item.bounds);}
        for (const link of links) link.update();
        dock.update();
      }};
    });

    for (let tick=0;tick<=13350;tick++) {
      if (tick>4200 && tick<9150) continue; // Core cycle has no drawer or robot motion.
      time=tick/100;
      drive(time);
      const f=flowAt(id,time);
      const loads=f.side===1 ? finished : raw;
      for (const i of indices) {
        parts[i].updateWorldMatrix(true,true);
        if (sleeves.length && f.side>0) sleeves[i].updateWorldMatrix(true,false);
        loads[i].update();
      }
      const transit=time<=6 || time>=127.5;
      for (const station of sides) {
        if (!transit && station.side!==f.side) continue;
        station.update();
        const {box,links,moving,trays,slides,foot,frame,dock}=station;
        if (transit) {
          if (station.side===f.side) for (const load of loads) box.union(load.bounds);
          assert.ok(box.max.x-box.min.x<=.760001 && box.max.z-box.min.z<=.720001);
          assert.ok(Math.abs(box.min.y)<1e-6 && box.max.y<=1.680001);
          assert.ok(box.min.z>=f.z-.270001 && box.max.z<=f.z+.360001);
          for (const obstacle of guard) check('opening',gap(box,obstacle));
          // The drive housing seats against the two stops and the bolts.
          for (const a of frame.meshes) for (const b of dock.meshes) {
            const d=gap(a.box,b.box);
            if (a.mesh.name==='rack drive') assert.ok(d>=-1e-7);
            else check('chassis/dock',d);
          }
        }
        check('pedestal',gap(box,foot.bounds));
        for (const [k,link] of links.entries()) {
          const label=['base/rack','upper arm/rack','forearm and wrist/rack','tool/rack'][k];
          for (const obstacle of moving) clear(label,link,obstacle);
          if (k) clear('arm/pedestal',link,foot);
          for (const j of indices) {
            if (j!==f.i || transit) clear('arm/neighbour',link,loads[j]);
            else if (k!==3) clear('arm/load',link,loads[j]);
          }
        }
        if (station.side!==f.side) continue;
        const i=f.i, part=loads[i].bounds;
        clear('drawer/frame',trays[i],frame);
        check('load/pedestal',gap(part,foot.bounds));
        for (const {box} of frame.meshes) check('load/frame',gap(part,box));
        for (const j of indices) {
          for (const {box} of slides[j].meshes) check('load/rail',gap(part,box));
          if (i===j) {
            // A workpiece can rest on its own shelf, but cannot go
            // through it or touch its side stops.
            for (const {box} of trays[i].meshes) {
              if (box.max.y<=part.min.y+1e-7) continue;
              check('load/stops',gap(part,box));
            }
          } else {
            check('drawer/other shelf',gap(trays[i].bounds,trays[j].bounds));
            check('drawer/neighbour',gap(trays[i].bounds,loads[j].bounds));
            check('load/other shelf',gap(part,trays[j].bounds));
            check('load/neighbour',gap(part,loads[j].bounds));
          }
        }
      }
    }
    assert.ok(minima.opening>=.341-1e-6);
    t.diagnostic('Minimum sampled AABB gaps (mm): '+Object.entries(minima)
      .map(([k,v])=>k+' '+(v*1000).toFixed(2)).join(', '));
  });
}
