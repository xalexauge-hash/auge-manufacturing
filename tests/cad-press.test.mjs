import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createPress, pressInfo} from '../public/cad-press.js';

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

test('deployment leaves the tray and magazine in their initial production positions', () => {
  const scene = createPress(createMaterials());
  const objects = ['four-part workpiece carrier', 'indexing magazine', 'press ram',
    'production bushing 1', 'production bushing 4'].map(name => external(scene, name));
  development(scene, 6, 1);
  const deployed = objects.map(object => [object.position.toArray(), object.visible]);
  operation(scene, 0);
  assert.deepEqual(objects.map(object => [object.position.toArray(), object.visible]), deployed);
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
