import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Vector3} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createPress, pressInfo} from '../public/cad-press.js';
import {flowAt} from '../public/cad-flow.js';

const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-6, message ?? a + ' vs ' + b);
const external = (scene, name) => scene.group.getObjectByName(name);
const operation = (scene, time) => scene.update({mode: 'operation', time});
const development = (scene, stage, stageProgress) =>
  scene.update({mode: 'development', stage, stageProgress});

test('each of the four bushings seats coaxially and moves with its housing into the outfeed', () => {
  const scene = createPress(createMaterials());
  const carrier = external(scene, 'four-part workpiece carrier');
  const ram = external(scene, 'press ram');
  for (let i = 0; i < 4; i++) {
    const part = external(scene, 'production housing ' + (i + 1));
    const bushing = external(scene, 'production bushing ' + (i + 1));
    const start = i * 12;
    operation(scene, start + 6);
    near(bushing.position.x, 0);
    near(bushing.position.z, 0);
    const top = new Box3().setFromObject(part).max.y;
    near(bushing.position.y, top);
    operation(scene, start + 8.5);
    near(bushing.position.y, top - .065);
    near(ram.position.y, new Box3().setFromObject(bushing).max.y);
    operation(scene, pressInfo.duration);
    near(bushing.position.x, part.position.x + carrier.position.x);
    assert.ok(bushing.position.x > 0 && bushing.position.x < 1.565);
  }
  assert.equal(operation(scene, 49.49).complete, false);
  assert.equal(operation(scene, 49.5).complete, true);
});

test('reference stroke fails without touching the bushing and the corrected stroke seats it', () => {
  const scene = createPress(createMaterials());
  const ram = external(scene, 'press ram');
  const bushing = external(scene, 'reference bushing');
  development(scene, 5, .15);
  const approach = bushing.position.y;
  const fault = development(scene, 5, .31);
  assert.equal(fault.signal, 'fault');
  assert.ok(new Box3().setFromObject(ram).min.y > new Box3().setFromObject(bushing).max.y);
  near(bushing.position.y, approach);
  assert.equal(development(scene, 5, .805).signal, 'ok');
  near(bushing.position.y, approach - .065);
  near(ram.position.y, new Box3().setFromObject(bushing).max.y);
  operation(scene, 0);
  assert.equal(bushing.visible, false);
});

test('only the customer receives a loaded cassette, followed by a dry stroke with empty carriers', () => {
  const scene = createPress(createMaterials());
  const carrier = external(scene, 'four-part workpiece carrier');
  const magazine = external(scene, 'indexing magazine');
  const ram = external(scene, 'press ram');
  const housings = [1, 2, 3, 4].map(i => external(scene, 'production housing ' + i));
  const bushings = [1, 2, 3, 4].map(i => external(scene, 'production bushing ' + i));
  operation(scene, 49.5);
  for (const direction of [1, -1]) {
    for (let n = 0; n <= 100; n++) {
      const p = (direction > 0 ? n : 100 - n) / 100;
      development(scene, 6, p);
      assert.equal(carrier.visible, true);
      assert.equal(magazine.visible, p >= .47);
      housings.forEach(part => assert.equal(part.visible, false));
      bushings.forEach((bushing, i) => {
        assert.equal(bushing.visible, magazine.visible);
        near(bushing.position.x - magazine.position.x, i * .18);
        near(bushing.position.y, 1.113);
        near(bushing.position.z, -.437);
      });
      if (p <= .64) near(magazine.position.x, .9);
      if (p >= .72) near(magazine.position.x, 0);
      if (p <= .72 || p >= .84) near(ram.position.y, 1.49);
      if (p === .77) near(ram.position.y, 1.335);
      if (p >= .84) near(carrier.position.x, -3 * .34);
    }
  }
});

test('deployment matches the initial handling state after arbitrary seeks', () => {
  const scene = createPress(createMaterials());
  const snapshot = () => {
    scene.transfer(flowAt('press', 0));
    scene.group.updateMatrixWorld(true);
    const visible = [];
    scene.group.traverseVisible(object => {
      if (object.isMesh) visible.push([object.id, object.material.id, object.matrixWorld.toArray()]);
    });
    return visible;
  };
  development(scene, 6, 1);
  const deployed = snapshot();
  operation(scene, 49.5);
  development(scene, 4, .45);
  operation(scene, 0);
  assert.deepEqual(snapshot(), deployed);
});

test('pusher and rods clear the cassette throughout insertion, all three indexes and all four strokes', () => {
  const scene = createPress(createMaterials());
  const magazine = external(scene, 'indexing magazine');
  const slide = external(scene, 'feed pusher');
  const rods = external(scene, 'pusher rods');
  const bushing = [1, 2, 3, 4].map(i => external(scene, 'production bushing ' + i));
  const check = () => {
    magazine.updateWorldMatrix(true, true);
    const tip = new Box3().setFromObject(slide);
    const shafts = new Box3().setFromObject(rods);
    for (const obstacle of magazine.children) {
      const bounds = new Box3().setFromObject(obstacle);
      assert.ok(!tip.intersectsBox(bounds));
      assert.ok(!shafts.intersectsBox(bounds));
    }
    return tip.max.z;
  };
  for (let n = 0; n <= 280; n++) {
    development(scene, 6, .64 + .08 * n / 280);
    check();
  }
  for (let n = 0; n < 4800; n++) {
    operation(scene, n / 100);
    const z = check();
    const current = bushing[Math.floor(n / 1200)];
    if (n % 1200 <= 450) near(current.position.z, Math.max(-.437, z + .0582));
  }
});

test('operator hand targets stay within anatomical reach throughout manual pressing and the test', () => {
  const scene = createPress(createMaterials());
  const operators = [[0, 'manual operator'], [5, 'service technician']];
  for (const [phase, name] of operators) {
    const actor = external(scene, name);
    for (let n = 0; n <= 100; n++) {
      development(scene, phase, n / 100);
      for (const side of ['left', 'right']) {
        const shoulder = actor.getObjectByName(side + ' shoulder');
        const elbow = actor.getObjectByName(side + ' elbow');
        const glove = actor.getObjectByName(side + ' glove');
        const description = name + ', ' + side + ' arm, progress ' + n;
        assert.ok(shoulder.position.distanceTo(glove.position) < .6771, description);
        near(shoulder.position.distanceTo(elbow.position), .32, description);
        near(elbow.position.distanceTo(glove.position), .357, description);
      }
    }
  }
});

test('manual pressing follows both components from their trays to the finished tray', () => {
  const scene = createPress(createMaterials());
  const housing = external(scene, 'manual housing');
  const bushing = external(scene, 'manual bushing');
  const manual = external(scene, 'manual bushing press');
  const actor = external(scene, 'manual operator');
  const ram = manual.getObjectByName('press ram');
  const left = actor.getObjectByName('left glove');
  const right = actor.getObjectByName('right glove');
  const support = name => external(scene, name).children[0];
  const contact = (hand, part, offset) => {
    scene.group.updateMatrixWorld(true);
    const position = hand.getWorldPosition(new Vector3()).sub(part.getWorldPosition(new Vector3()));
    assert.ok(position.distanceTo(offset) < 1e-6);
  };
  development(scene, 0, 0);
  near(housing.position.x, support('manual raw housing tray').parent.position.x);
  near(housing.position.y, new Box3().setFromObject(support('manual raw housing tray')).max.y);
  near(bushing.position.x, support('manual bushing tray').parent.position.x);
  near(bushing.position.y, new Box3().setFromObject(support('manual bushing tray')).max.y);
  const lastHousing = housing.position.clone();
  const lastBushing = bushing.position.clone();
  for (let frame = 1; frame <= 1000; frame++) {
    const p = frame / 1000;
    development(scene, 0, p);
    assert.ok(housing.position.distanceTo(lastHousing) < .02);
    assert.ok(bushing.position.distanceTo(lastBushing) < .02);
    lastHousing.copy(housing.position);
    lastBushing.copy(bushing.position);
    if (p >= .055 && p <= .215) contact(right, housing, new Vector3(-.1, .073, .045));
    if (p >= .305 && p <= .459) contact(right, bushing, new Vector3(-.06, .063, .034));
    if (p >= .825 && p <= .967) contact(left, housing, new Vector3(.074, .076, .046));
    if (p >= .59) {
      near(bushing.position.x, housing.position.x);
      near(bushing.position.z, housing.position.z);
    }
    if (p >= .59 && p <= .705)
      near(ram.position.y, new Box3().setFromObject(bushing).max.y);
    if (p >= .69) near(bushing.position.y - housing.position.y, .043);
  }
  near(housing.position.x, support('manual completed housing tray').parent.position.x);
  near(housing.position.y, new Box3().setFromObject(support('manual completed housing tray')).max.y);
});
