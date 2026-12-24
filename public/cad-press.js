import * as THREE from './vendor/three.module.js';
import {box, chamferBox, extrusion, fastener} from './cad-components.js';
import {mount, solid, technician, V, ramp, track, rod} from './cad-cart.js';
import {fixturePlate} from './cad-machined.js';

const cycleTime = 12;
const pitch = .34;
const count = 4;
const batchEnd = count * cycleTime;
const bed = .91;
const housingBase = 1.005;
const housingTop = housingBase + .108;
const leadBottom = housingTop;
const seatBottom = housingTop - .065;
const sleeveHeight = .078;
// Keep the sliding cassette behind the two rear frame uprights.
const feedZ = -.437;
const upperFace = 1.49;
const contactFace = leadBottom + sleeveHeight;
const seatFace = seatBottom + sleeveHeight;
const servoMount = 1.82;
const magazinePitch = .18;
const pusherHome = -.525;
const sleeveRadius = .0582;
const pusherTravel = -sleeveRadius - pusherHome;
// The slide crosses the rear stops only after the magazine has indexed.
const fedZ = fraction => Math.max(feedZ, pusherHome + fraction * pusherTravel + sleeveRadius);

export const pressInfo = {
  label: 'Servopresse',
  duration: 52,
  durations: [19, 14, 12, 16, 15, 19, 35],
  stages: [
    ['Den Handarbeitsplatz verstehen', 'Die Bedienerin nimmt Gehäuse und Bundbuchse aus getrennten Ablagen, richtet beide in der Aufnahme aus und presst die Buchse mit einer Handhebelpresse ein. Das fertige Gehäuse legt sie rechts ab.', 'Materialbereitstellung, Fügefolge und Fertigteilablage sind erfasst.', 'BEOBACHTEN'],
    ['Pressstation und Zuführung auslegen', 'Wir ordnen Servopresse, Magazin und linear geführten Werkstückträger so an, dass jede Buchse senkrecht zur Bohrung steht.', 'Bauraum und Bewegungsfolge sind im 3D-Modell abgestimmt.', 'KONSTRUIEREN'],
    ['Kraft und Position auswerten', 'Die Steuerung prüft die Kraft auf dem Weg und die Endlage. So erkennt sie auch einen Hub, der endet, bevor die Buchse berührt wurde.', 'Ablauf, Freigaben und Auswertung sind im Programm hinterlegt.', 'PROGRAMMIEREN'],
    ['Aufnahme fertigen und Teile bereitstellen', 'Die Aufspannplatte und die Anschläge werden gefräst. Elektromechanischer Antrieb, Führungen und Sensoren kommen als Zukaufteile dazu.', 'Aufspannplatte und Zukaufteile liegen für die Montage bereit.', 'FERTIGEN'],
    ['Zelle montieren und ausrichten', 'Presse, Schieber und Werkstückträger werden auf dem Gestell ausgerichtet. Schutzhaube, Verriegelung und Bedienpanel kommen hinzu.', 'Die Station ist montiert und bereit für den Prüflauf.', 'MONTIEREN'],
    ['Den Prüflauf auswerten', 'Beim ersten Hub stoppt der Stempel vor der Buchse. Nach der Korrektur des Endwegs erreicht der Stempel den Bund und setzt die Buchse vollständig.', 'Der zweite Hub erreicht die vorgegebene Endlage und den Kraftbereich.', 'TESTEN'],
    ['Anliefern und in Betrieb nehmen', 'Die Station wird transportsicher aufgesetzt, beim Kunden aufgestellt und angeschlossen. Nach dem Referenzieren steht die erste Charge mit vier Gehäusen bereit.', 'Die Station ist für die erste Charge freigegeben.', 'ÜBERGEBEN']
  ],
  cycle: [
    ['Vorschub', 'Der Werkstückträger rückt um eine Teilung vor. Die Gehäusebohrung steht mittig unter der Pressachse.', 0],
    ['Spannen', 'Die Auflage nimmt die Fügekraft auf. Seitliche Backen halten das Gehäuse in Position.', 1.5],
    ['Buchse zuführen', 'Der Schieber setzt eine Bundbuchse auf die Bohrung, und der Zentrierdorn taucht in die Buchse ein.', 2.4],
    ['Stempel anfahren', 'Der Schieber zieht sich zurück, nachdem der Dorn die Buchse zentriert hat. Die Druckfläche fährt bis zum Bund.', 4.5],
    ['Einpressen', 'Der Stempel drückt über den Bund. Die Buchse wandert entlang der Bohrungsachse in das Gehäuse.', 6],
    ['Kraft und Weg prüfen', 'Die Steuerung bewertet die Kraft auf dem Einpressweg und die erreichte Endlage.', 8.5],
    ['Lösen und weitergeben', 'Der Stempel zieht sich zurück. Sobald die Anlage frei ist, öffnen die Backen und der Transport kann weitertakten.', 9.5]
  ],
  parts: {
    gripper: ['Zuführschieber und Zentrierdorn', 'Der Schieber bringt jeweils eine Bundbuchse unter den Stempel. Der Dorn hält sie beim Rückzug des Schiebers in Position.'],
    fixture: ['Aufnahme mit Gegenlager', 'Das Gehäuse liegt während des Presshubs auf dem Gegenlager. Die Backen halten es mittig zur Pressachse.'],
    sensor: ['Messung von Kraft und Weg', 'Der Kraftsensor sitzt im Kraftfluss am Stempel. Der Geber im Servo erfasst die Position. Beide Signale werden für den Presshub ausgewertet.'],
    software: ['Steuerung und Bedienpanel', 'Die Steuerung koordiniert Vorschub, Spannen, Zuführung und Presshub. Das Bedienpanel zeigt das Ergebnis für jedes Gehäuse.']
  },
  partNames: ['01 Zuführung', '02 Aufnahme', '03 Messung', '04 Steuerung'],
  done: ['Charge abgeschlossen.', 'Vier Bundbuchsen sind eingepresst und vier Fügevorgänge ausgewertet. Alle Gehäuse stehen im zugänglichen Auslauf.']
};

const mix = THREE.MathUtils.lerp;
const groupAt = (parent, name, x = 0, y = 0, z = 0) => {
  const group = mount(parent, new THREE.Group(), x, y, z);
  group.name = name;
  return group;
};
const cylinders = new THREE.CylinderGeometry(1, 1, 1, 32);
function cylinder(parent, mat, x, y, z, radius, height, axis = 'y') {
  const mesh = solid(parent, cylinders, mat, x, y, z);
  mesh.scale.set(radius, height, radius);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  return mesh;
}
function revolve(profile) {
  return new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 64);
}
const housingBody = revolve([
  [.063, 0], [.087, 0], [.094, .006], [.094, .024], [.082, .031], [.078, .04],
  [.078, .099], [.074, .108], [.063, .108], [.058, .103], [.058, .005], [.063, 0]
]);
const housingEar = revolve([
  [.014, 0], [.034, 0], [.038, .004], [.038, .023], [.033, .027],
  [.014, .027], [.012, .024], [.012, .003], [.014, 0]
]);
const sleeveBody = revolve([
  [.041, 0], [.054, 0], [sleeveRadius, .004], [sleeveRadius, .065], [.072, .065],
  [.074, .067], [.074, .075], [.071, .078], [.043, .078], [.04, .075],
  [.04, .003], [.041, 0]
]);
const nestBody = revolve([
  [.052, 0], [.094, 0], [.109, .006], [.109, .032], [.098, .0395],
  [.052, .0395], [.052, 0]
]);

function housing(parent, m, name) {
  const group = groupAt(parent, name);
  solid(group, housingBody, m.aluminum);
  for (const x of [-.092, .092]) {
    solid(group, housingEar, m.satin, x, 0, 0);
    chamferBox(group, m.aluminum, x * .87, .012, 0, .051, .024, .053, .003);
  }
  return group;
}
function sleeve(parent, m, name) {
  const piece = solid(parent, sleeveBody, m.brass);
  piece.name = name;
  return piece;
}
function table(g, m, width, depth, y, wood = false) {
  chamferBox(g, wood ? m.woodLight : m.steel, 0, y - .034, 0, width, .068, depth, .008);
  for (const x of [-width / 2 + .09, width / 2 - .09]) {
    for (const z of [-depth / 2 + .08, depth / 2 - .08]) {
      mount(g, extrusion(m, y - .101), x, .033, z);
      cylinder(g, m.rubber, x, .0165, z, .045, .033);
      fastener(g, m, x, y + .001, z, .012);
    }
    chamferBox(g, m.navy, x, .35, 0, .06, .05, depth - .16);
  }
  chamferBox(g, m.navy, 0, .35, -depth / 2 + .08, width - .18, .056, .054);
}
function ram(parent, m, top) {
  const group = groupAt(parent, 'press ram');
  const piston = cylinder(group, m.chrome, 0, .135, 0, .034, .33);
  cylinder(group, m.dark, 0, .119, 0, .071, .034);
  cylinder(group, m.steel, 0, .096, 0, .068, .013);
  cylinder(group, m.chrome, 0, .045, 0, .049, .095);
  cylinder(group, m.bright, 0, .009, 0, .069, .018);
  cylinder(group, m.chrome, 0, -.024, 0, .035, .048);
  group.position.y = top;
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    fastener(group, m, .057 * Math.sin(angle), .101, .057 * Math.cos(angle), .005);
  }
  return {group, setY(y, anchor) {
    group.position.y = y;
    const length = anchor - y - .135;
    piston.position.y = .135 + length / 2;
    piston.scale.y = length;
  }};
}
function renderPanel(parent, m) {
  const group = groupAt(parent, 'press controls', -.925, 1.38, .56);
  rod(parent, m.steel, V(-.925, bed, .54), V(-.925, 1.26, .54), .034);
  chamferBox(group, m.navy, 0, 0, -.032, .37, .246, .077, .012);
  chamferBox(group, m.black, 0, .021, .009, .34, .177, .024, .007);
  box(group, m.display, 0, .024, .022, .302, .146, .004);
  cylinder(group, m.amber, -.117, -.087, .016, .016, .011, 'z');
  cylinder(group, m.red, -.117, -.087, .027, .011, .018, 'z');
  cylinder(group, m.green, .116, -.083, .016, .011, .014, 'z');
  const lamps = Array.from({length: count}, (_, i) =>
    box(group, m.dark, -.101 + i * .067, .055, .025, .049, .024, .005));
  const graph = groupAt(group, 'force displacement graph', -.129, -.031, .028);
  box(graph, m.plastic, .125, 0, 0, .25, .003, .003);
  box(graph, m.plastic, 0, .031, 0, .003, .062, .003);
  const response = [
    [.008, .005], [.037, .005], [.065, .005], [.095, .014], [.128, .025],
    [.163, .031], [.197, .038], [.225, .047], [.24, .061]
  ];
  const readings = response.slice(0, -1).map(([x, y], i) => {
    const [nx, ny] = response[i + 1];
    const segment = box(graph, m.green, (x + nx) / 2, (y + ny) / 2, .002,
      Math.hypot(nx - x, ny - y), .004, .003);
    segment.rotation.z = Math.atan2(ny - y, nx - x);
    return segment;
  });
  return {group, display(processed, amount, fail = false) {
    readings.forEach((segment, i) => {
      segment.visible = fail ? i < 2 : i + 1 <= Math.round(amount * readings.length);
      segment.material = fail ? m.red : m.green;
    });
    lamps.forEach((lamp, i) => {
      lamp.material = i < processed ? m.green : fail && i === processed ? m.red : m.dark;
    });
  }};
}

function pressMechanics(parent, m) {
  const frame = groupAt(parent, 'press frame');
  chamferBox(frame, m.navy, 0, .882, -.2, .7, .092, .83, .012);
  for (const x of [-.29, .29])
    chamferBox(frame, m.navy, x, 1.375, -.28, .118, .945, .13, .011);
  chamferBox(frame, m.navy, 0, servoMount, -.09, .73, .14, .53, .015);
  chamferBox(frame, m.satin, 0, 1.746, 0, .33, .044, .24, .007);
  for (const x of [-.139, .139]) {
    for (const z of [-.09, .094]) fastener(frame, m, x, 1.772, z, .012);
    cylinder(frame, m.chrome, x, 1.497, 0, .018, .505);
    cylinder(frame, m.dark, x, 1.75, 0, .029, .036);
  }
  const drive = groupAt(frame, 'electric servo', 0, servoMount + .017, 0);
  chamferBox(drive, m.satin, 0, .095, 0, .245, .19, .23, .012);
  chamferBox(drive, m.dark, 0, .268, 0, .223, .182, .204, .012);
  for (let i = 0; i < 8; i++) {
    const x = -.091 + i * .026;
    box(drive, m.navy, x, .273, .109, .012, .129, .023);
  }
  for (const y of [.189, .351]) chamferBox(drive, m.satin, 0, y, 0, .238, .024, .226, .007);
  chamferBox(drive, m.navy, .133, .288, -.022, .031, .087, .10, .004);
  const curve = new THREE.CatmullRomCurve3([
    V(.15, .29, -.045), V(.205, .29, -.09), V(.197, .23, -.28), V(.16, .03, -.34), V(.16, -.29, -.34)
  ]);
  solid(drive, new THREE.TubeGeometry(curve, 27, .009, 8, false), m.rubber);
  const plunger = ram(frame, m, upperFace);
  const carriage = chamferBox(plunger.group, m.satin, 0, .18, 0, .33, .045, .116, .005);
  for (const x of [-.139, .139]) {
    cylinder(plunger.group, m.navy, x, carriage.position.y, 0, .031, .075);
    cylinder(plunger.group, m.bright, x, carriage.position.y + .039, 0, .025, .008);
  }
  return {frame, plunger};
}

function guard(parent, m) {
  const outer = groupAt(parent, 'interlocked guarding');
  for (const x of [-.64, .64]) for (const z of [-.71, .49]) {
    mount(outer, extrusion(m, 1.44), x, bed, z);
    fastener(outer, m, x, bed + .002, z, .021);
  }
  for (const y of [1.32, 2.34]) {
    box(outer, m.aluminum, 0, y, -.71, 1.34, .05, .051);
    for (const x of [-.64, .64]) box(outer, m.aluminum, x, y, -.11, .049, .049, 1.21);
  }
  const shade = m.glass.clone();
  shade.opacity = .072;
  for (const x of [-.64, .64]) {
    const window = box(outer, shade, x, 1.824, -.11, .009, .981, 1.16);
    window.castShadow = false;
  }
  box(outer, m.navy, 0, 2.34, .49, 1.34, .072, .072);
  const door = groupAt(outer, 'front safety door', -.623, 0, .535);
  const pane = box(door, shade, .623, 1.626, 0, 1.211, 1.337, .012);
  pane.castShadow = false;
  for (const y of [.971, 2.289]) box(door, m.satin, .623, y, 0, 1.248, .036, .038);
  for (const x of [.013, 1.234]) box(door, m.satin, x, 1.629, 0, .036, 1.33, .038);
  for (const y of [1.16, 2.13]) cylinder(door, m.dark, -.015, y, -.021, .026, .067);
  rod(door, m.dark, V(1.13, 1.47, .049), V(1.13, 1.68, .049), .012);
  for (const y of [1.47, 1.68]) box(door, m.dark, 1.13, y, .025, .028, .028, .055);
  chamferBox(outer, m.black, .643, 1.642, .509, .054, .115, .052, .005);
  const tower = groupAt(outer, 'status lamp', .60, 2.38, -.67);
  cylinder(tower, m.dark, 0, .027, 0, .044, .054);
  const status = [.077, .124, .171].map(y => cylinder(tower, m.dark, 0, y, 0, .034, .043));
  cylinder(tower, m.dark, 0, .199, 0, .035, .019);
  return {outer, door, status};
}

function support(parent, m) {
  const group = groupAt(parent, 'press fixture');
  const foundation = groupAt(group, 'machined plate support', 0, .9225, 0);
  chamferBox(foundation, m.navy, 0, .0125, 0, .435, .025, .365, .005);
  fixturePlate(foundation, m);
  cylinder(group, m.bright, 0, .9635, 0, .105, .004);
  // Guide the jaws from the front and back so they clear the X-axis carrier.
  const jaws = [-1, 1].map(side => {
    const jaw = groupAt(group, 'fixture clamp');
    chamferBox(jaw, m.satin, 0, 1.044, 0, .142, .052, .052, .005);
    chamferBox(jaw, m.navy, 0, 1.039, side * .054, .136, .082, .07, .006);
    rod(jaw, m.chrome, V(0, 1.043, side * .067), V(0, 1.043, side * .209), .014);
    for (const x of [-.047, .047]) fastener(jaw, m, x, 1.072, side * .029, .008);
    return jaw;
  });
  return {group, jaws};
}

function feeder(parent, m) {
  const group = groupAt(parent, 'bushing feed');
  const magazine = groupAt(group, 'indexing magazine');
  const guide = groupAt(group, 'bushing guide');
  for (const side of [-1, 1]) {
    box(group, m.steel, .092 * side, leadBottom - .007, -.199, .025, .028, .21);
    box(guide, m.satin, .064 * side, leadBottom - .013, -.21, .029, .026, .255);
    box(guide, m.navy, .092 * side, leadBottom + .013, -.218, .022, .028, .239);
    fastener(group, m, .092 * side, leadBottom + .022, -.163, .006);
  }
  box(group, m.steel, .45, leadBottom - .036, feedZ, 2.30, .028, .176);
  for (const x of [-.61, .61, 1.51])
    box(group, m.navy, x, (leadBottom - .05 + bed) / 2, feedZ, .09, leadBottom - .05 - bed, .16);
  box(magazine, m.satin, .257, leadBottom - .011, feedZ, .77, .022, .161);
  for (let i = 0; i < count; i++) {
    const x = i * magazinePitch;
    for (const side of [-1, 1]) {
      // A 70 mm slot between the stops clears the 50 mm pusher and both rods.
      box(magazine, m.navy, x + side * .057, leadBottom + .014, feedZ - .063, .044, .028, .022);
      box(magazine, m.navy, x + side * .078, leadBottom + .015, feedZ - .027, .012, .03, .05);
    }
  }
  chamferBox(group, m.navy, 0, leadBottom + .034, -.631, .153, .08, .123, .01);
  box(group, m.steel, 0, (leadBottom - .006 + bed) / 2, -.62, .132, leadBottom - .006 - bed, .087);
  const pusher = groupAt(group, 'feed pusher');
  chamferBox(pusher, m.steel, 0, leadBottom + .026, pusherHome - .0175, .05, .047, .035, .006);
  const guides = groupAt(group, 'pusher rods');
  const shafts = [-.012, .012].map(x => ({
    x, position: rod(guides, m.chrome, V(x, leadBottom + .031, -.632), V(x, leadBottom + .031, pusherHome - .03), .009)
  }));
  return {group, magazine, setTravel(amount) {
    pusher.position.z = amount;
    for (const {x, position} of shafts)
      position(V(x, leadBottom + .031, -.632), V(x, leadBottom + .031, pusherHome - .03 + amount));
  }};
}

function transport(parent, m) {
  const g = groupAt(parent, 'shipping skid');
  for (const z of [-.56, 0, .56]) {
    chamferBox(g, m.wood, 0, .041, z, 5.4, .082, .112, .004);
    for (const x of [-2.4,-1.2,0,1.2,2.4])
      chamferBox(g, m.wood, x, .139, z, .203, .113, .128, .003);
  }
  for (const x of [-2.42,-1.82,-1.21,-.61,0,.61,1.21,1.82,2.42])
    chamferBox(g, m.woodLight, x, .222, 0, .45, .053, 1.46, .003);
  for (const x of [-2.48, 2.48]) for (const z of [-.53, .53]) {
    box(g, m.steel, x, .254, z, .22, .014, .12);
    fastener(g, m, x, .262, z, .017);
    box(g, m.wood, x + Math.sign(x) * .101, .292, z, .105, .086, .124);
  }
  return g;
}

function manualBench(parent, m) {
  const group = groupAt(parent, 'manual bushing press');
  table(group, m, 1.65, .82, .91, true);
  chamferBox(group, m.dark, 0, .934, .02, .44, .048, .43, .009);
  chamferBox(group, m.navy, 0, 1.238, -.16, .18, .617, .155, .009);
  chamferBox(group, m.navy, 0, 1.545, -.037, .182, .133, .44, .008);
  cylinder(group, m.steel, 0, housingBase - .025, .08, .097, .05);
  for (const x of [-.092, .092])
    cylinder(group, m.chrome, x, housingBase + .003, .08, .009, .029).name = 'manual locator ' + Math.sign(x);
  const piece = housing(group, m, 'manual housing');
  function tray(name, mat, x, z, width, depth) {
    const basket = groupAt(group, name, x, 0, z);
    box(basket, mat, 0, .92, 0, width, .02, depth);
    for (const side of [-1, 1]) {
      box(basket, mat, side * (width / 2 - .007), .942, 0, .014, .024, depth);
      box(basket, mat, 0, .942, side * (depth / 2 - .007), width - .028, .024, .014);
    }
    return V(x, .93, z);
  }
  const housingSource = tray('manual raw housing tray', m.navy, -.523, .239, .308, .243);
  const bushingSource = tray('manual bushing tray', m.plastic, -.264, .281, .189, .205);
  const completedTray = tray('manual completed housing tray', m.crate, .39, .256, .324, .256);
  const nest = V(0, housingBase, .08);
  const aligned = V(0, leadBottom, .08);
  const lift = V(0, .098, 0);
  // The thumb touches the side wall above the mounting ears. The lowest
  // fingertip is 68 mm below the wrist, clear of the ears and locator pins.
  const housingGrip = V(-.122, .097, .045);
  const completedGrip = V(.122, .097, .045);
  const bushingGrip = V(-.108, .097, .034);
  const lever = groupAt(group, 'hand lever', .10, 1.546, .13);
  cylinder(group, m.chrome, .071, 1.546, .13, .023, .11, 'x');
  cylinder(lever, m.steel, 0, 0, 0, .059, .076, 'x');
  rod(lever, m.chrome, V(0, 0, 0), V(0, .012, .32), .013);
  const gripStart = V(0, .01, .266), gripEnd = V(0, .016, .368);
  rod(lever, m.rubber, gripStart, gripEnd, .025);
  lever.children.at(-1).name = 'lever grip';
  const gripTilt = Math.atan2(gripEnd.y - gripStart.y, gripEnd.z - gripStart.z);
  const plunger = ram(group, m, 1.42);
  plunger.group.position.z = .08;
  const bushing = sleeve(group, m, 'manual bushing');
  const actor = groupAt(group, 'manual operator', -.07, 0, .35);
  actor.rotation.y = Math.PI;
  const pose = technician(actor, m, false, 0x274658, true);
  const leverHand = actor.getObjectByName('left glove');
  const handLocal = point => V(-(point.x - actor.position.x), point.y, actor.position.z - point.z);
  const leftIdle = V(-.34, 1.09, -.12);
  const rightIdle = V(.25, 1.09, -.12);
  return {group, update(p) {
    const approach = ramp(p, .53, .59);
    const push = ramp(p, .59, .69);
    const pull = ramp(p, .705, .77);
    const housingPosition = track(p, [
      [.055, housingSource], [.105, housingSource.clone().add(lift)],
      [.18, nest.clone().add(lift)], [.215, nest], [.825, nest],
      [.865, nest.clone().add(lift)], [.932, completedTray.clone().add(lift)], [.967, completedTray]
    ]);
    piece.position.copy(housingPosition);
    const bushingPosition = track(p, [
      [.305, bushingSource], [.354, V(bushingSource.x, 1.206, bushingSource.z)],
      [.416, V(aligned.x, 1.206, aligned.z)], [.459, aligned]
    ]);
    bushingPosition.y -= (leadBottom - seatBottom) * push;
    if (p >= .825) bushingPosition.add(housingPosition.clone().sub(nest));
    bushing.position.copy(bushingPosition);
    lever.rotation.x = (.47 * approach + .35 * push) * (1 - pull);
    const manualFace = 1.42 - (1.42 - contactFace) * approach - (contactFace - seatFace) * push;
    plunger.setY(mix(manualFace, 1.42, pull), 1.607);
    lever.updateMatrix();
    // Keep the palm tangent to the handle's end face. The forearm stays
    // beyond that plane while the hand follows the lever down and back up.
    const handle = handLocal(gripEnd.clone().applyMatrix4(lever.matrix));
    const loading = ramp(p, .003, .055) * (1 - ramp(p, .215, .255));
    const guiding = ramp(p, .258, .305) * (1 - ramp(p, .459, .495));
    const working = ramp(p, .47, .53) * (1 - ramp(p, .77, .804));
    const unloading = ramp(p, .797, .825) * (1 - ramp(p, .967, 1));
    leverHand.rotation.x = (gripTilt - lever.rotation.x) * working;
    handle.sub(V(0, .006, .053).applyQuaternion(leverHand.quaternion));
    const left = leftIdle.clone().lerp(handle, working)
      .lerp(handLocal(housingPosition.clone().add(completedGrip)), unloading);
    left.z -= .12 * working * (1 - working);
    const right = rightIdle.clone().lerp(handLocal(housingPosition.clone().add(housingGrip)), loading)
      .lerp(handLocal(bushingPosition.clone().add(bushingGrip)), guiding);
    // Reach over the housing before lowering the fingers to the side wall.
    // On release, clear the installed bushing before crossing back to idle.
    if (p < .055) {
      const grip = handLocal(housingSource.clone().add(housingGrip));
      right.copy(track(p, [[.003, rightIdle], [.038, grip.clone().add(lift)], [.055, grip]]));
    }
    if (p > .967) {
      const grip = handLocal(completedTray.clone().add(completedGrip));
      left.copy(track(p, [[.967, grip], [.98, grip.clone().add(lift)], [1, leftIdle]]));
    }
    // Turn toward the next pickup while the hand releases. The same focus
    // drives the shoulders, so interpolate the target even when seeking.
    const focus = track(p, [
      [.22, housingPosition], [.27, bushingPosition],
      [.459, bushingPosition], [.493, aligned],
      [.77, aligned], [.81, housingPosition]
    ]);
    pose(left, right, handLocal(focus), 0, [.25 * working + .3 * unloading, .41 * loading + .48 * guiding]);
    if (p < .255) return 'Rohgehäuse aus der Ablage nehmen und in die Pressaufnahme setzen';
    if (p < .493) return 'Bundbuchse aus dem Behälter nehmen und auf die Bohrung setzen';
    if (p < .77) return 'Buchse mit dem Handhebel bis zum Bund einpressen';
    if (p < .967) return 'Gefügtes Gehäuse aus der Aufnahme heben und rechts ablegen';
    return 'Fertigteil liegt in der Ablage';
  }};
}

function componentBench(parent, m) {
  const group = groupAt(parent, 'manufactured and purchased components', 0, 0, .05);
  table(group, m, 1.85, .8, .91, true);
  const plate = groupAt(group, 'machined fixture plate', -.41, .885, .125);
  fixturePlate(plate, m);
  const component = groupAt(group, 'purchased servo and guides', .35, .91, -.065);
  chamferBox(component, m.navy, 0, .115, -.055, .38, .23, .232, .012);
  for (let i = 0; i < 9; i++)
    box(component, m.satin, -.153 + i * .038, .237, -.055, .018, .015, .18);
  chamferBox(component, m.satin, 0, .115, .079, .31, .206, .039, .006);
  cylinder(component, m.chrome, 0, .113, .174, .036, .165, 'z');
  rod(component, m.chrome, V(-.22, .018, .23), V(.29, .018, .23), .015);
  rod(component, m.chrome, V(-.22, .018, .3), V(.29, .018, .3), .015);
  const sample = housing(group, m, 'housing sample');
  sample.position.set(-.65, .91, -.204);
  const sampleBushing = sleeve(group, m, 'bushing sample');
  sampleBushing.position.set(-.39, .91, -.22);
  return group;
}

function stateAt(time) {
  const t = THREE.MathUtils.clamp(time, 0, pressInfo.duration);
  const index = Math.min(count - 1, Math.floor(t / cycleTime));
  // Removing the loading lead-in can put an exact jump just below its phase boundary.
  const local = Math.min(cycleTime, Math.round((t - cycleTime * index) * 1e9) / 1e9);
  const phase = pressInfo.cycle.findLastIndex(([, , start]) => start <= local);
  const active = t < batchEnd;
  const pressed = active ? index + Number(local >= 8.5) : count;
  const units = active ? index + ramp(local, 0, 1.5) : count + ramp(t, batchEnd, batchEnd + 1.5);
  const magazine = index + (index > 0 ? ramp(local, 0, 1.25) - 1 : 0);
  const clamp = ramp(local, 1.5, 2.4) * (1 - ramp(local, 11.1, 12));
  const feed = ramp(local, 2.4, 3.75);
  const push = feed * (1 - ramp(local, 4.5, 5.85));
  const seat = ramp(local, 6, 8.5);
  const face = upperFace - (upperFace - (contactFace + .03)) * ramp(local, 3.8, 4.5)
    - .03 * ramp(local, 4.5, 6) - (contactFace - seatFace) * seat;
  const ramY = mix(face, upperFace, ramp(local, 9.5, 11.2));
  return {index, local, phase: active ? phase : 6, units, magazine, pressed, clamp, feed, push, seat, ramY,
    active, complete: t >= batchEnd + 1.5};
}

export {stateAt as pressState};

const wide = {camera: [3.18, 2.58, 4.62], target: [0, 1.14, -.045]};
const detail = {camera: [1.01, 1.79, 1.91], target: [0, 1.233, -.055]};
const exit = {camera: [2.91, 2.11, 3.2], target: [.49, 1.08, .035]};
function blend(a, b, amount) {
  return {
    camera: V(...a.camera).lerp(V(...b.camera), amount).toArray(),
    target: V(...a.target).lerp(V(...b.target), amount).toArray()
  };
}

export function createPress(m) {
  const group = new THREE.Group();
  const machine = groupAt(group, 'servo assembly cell');
  const base = groupAt(machine, 'machine base');
  table(base, m, 5.2, 1.35, bed);
  chamferBox(base, m.navy, -.88, .53, -.13, .80, .64, .62, .014);
  chamferBox(base, m.satin, -.89, .534, .194, .723, .553, .039, .008);
  box(base, m.dark, -.574, .529, .223, .051, .133, .034);
  for (let i = 0; i < 7; i++)
    box(base, m.steel, -.982, .298 + i * .020, .215, .346, .008, .004);
  for (const z of [-.123, .123]) {
    box(base, m.navy, 0, .934, z, 5.18, .047, .047);
    box(base, m.chrome, 0, .96, z, 5.18, .012, .032);
    for (let i = -12; i <= 12; i += 1) fastener(base, m, i * .204, .968, z, .009);
  }
  const platen = support(machine, m);
  const mechanics = pressMechanics(machine, m);
  const feed = feeder(machine, m);
  const shield = guard(machine, m);
  const panel = renderPanel(machine, m);
  const carrier = groupAt(machine, 'four-part workpiece carrier');
  for (const z of [-.123, .123])
    chamferBox(carrier, m.navy, -pitch * 2.5, .983, z, 1.328, .023, .067, .006);
  const pieces = Array.from({length: count}, (_, i) => {
    const x = -(i + 1) * pitch;
    solid(carrier, nestBody, m.satin, x, .9655, 0);
    for (const z of [-.113, .113]) {
      chamferBox(carrier, m.satin, x, .993, z, .222, .024, .053, .005);
      for (const dx of [-.081, .081]) fastener(carrier, m, x + dx, 1.005, z, .009);
    }
    const part = housing(carrier, m, 'production housing ' + (i + 1));
    part.position.set(x, housingBase, 0);
    const bushing = sleeve(machine, m, 'production bushing ' + (i + 1));
    return {part, bushing};
  });
  const test = groupAt(machine, 'reference workpiece');
  chamferBox(test, m.navy, 0, .981, 0, .345, .041, .286);
  const referenceHousing = housing(test, m, 'reference housing');
  referenceHousing.position.y = housingBase;
  const referenceSleeve = sleeve(machine, m, 'reference bushing');
  const manual = manualBench(group, m);
  const parts = componentBench(group, m);
  const skid = transport(group, m);
  const worker = groupAt(group, 'service technician', -.755, 0, .73);
  worker.rotation.y = Math.PI;
  const poseWorker = technician(worker, m, false, 0x365668, true);

  function actor(p, touching) {
    const reach = touching * ramp(p, 0, .85);
    poseWorker(V(-.24, 1.01, -.31),
      V(.24, 1.01, -.31).lerp(V(.17, 1.30, .143), reach),
      V(.17, 1.38, .17));
  }
  function jawPosition(clamp) {
    platen.jaws.forEach((jaw, i) => jaw.position.z = (i ? 1 : -1) * mix(.189, .102, clamp));
  }
  function status(mode) {
    const mats = [m.red, m.amber, m.green];
    shield.status.forEach((lamp, i) => lamp.material = mode === i ? mats[i] : m.dark);
  }
  function display(t) {
    const motion = stateAt(t);
    const {index, units, magazine, pressed, clamp, push, feed: feedTravel, seat, ramY, phase, complete} = motion;
    carrier.visible = true;
    carrier.position.x = units * pitch;
    jawPosition(clamp);
    feed.magazine.position.x = -magazine * magazinePitch;
    feed.setTravel(push * pusherTravel);
    mechanics.plunger.setY(ramY, servoMount + .085);
    pieces.forEach(({part, bushing}, i) => {
      bushing.visible = true;
      if (i < index || !motion.active) {
        bushing.position.set(part.position.x + carrier.position.x, seatBottom, 0);
      } else if (i === index) {
        bushing.position.set((i - magazine) * magazinePitch, mix(leadBottom, seatBottom, seat), fedZ(feedTravel));
      } else {
        bushing.position.set((i - magazine) * magazinePitch, leadBottom, feedZ);
      }
    });
    status(phase === 4 ? 1 : 2);
    panel.display(pressed, motion.active ? seat : 1);
    const firstZoom = ramp(t, 1.25, 3.35) * (1 - ramp(t, 9.6, 11.6));
    const lastZoom = ramp(t, 36.2, 39.5) * (1 - ramp(t, 45.4, 48));
    const view = blend(blend(wide, detail, Math.max(firstZoom, lastZoom)), exit, ramp(t, 46, 51));
    const caption = complete ? 'Charge vollständig · 4 / 4 Buchsen eingepresst' :
      t >= batchEnd ? 'Auslauf · Werkstückträger fährt aus der Pressstation' :
      pressInfo.cycle[phase][0] + ' · Teil ' + (index + 1) + ' / 4';
    return {...view, phase, complete, caption};
  }
  function trial(p) {
    carrier.visible = true;
    carrier.position.x = -3 * pitch + .15;
    const firstTravel = ramp(p, .11, .26) * (1 - ramp(p, .37, .48));
    const secondTravel = ramp(p, .55, .66);
    const seating = ramp(p, .66, .78);
    const returnStroke = ramp(p, .84, .93);
    const failed = p >= .26 && p < .53;
    const finished = p >= .78;
    const trialFeed = ramp(p, .015, .10);
    test.visible = true;
    test.position.x = ramp(p, .93, 1) * .49;
    referenceSleeve.visible = true;
    referenceSleeve.position.set(test.position.x, mix(leadBottom, seatBottom, seating), fedZ(trialFeed));
    feed.setTravel(trialFeed * (1 - ramp(p, .13, .20)) * pusherTravel);
    const position = upperFace - (upperFace - contactFace - .062) * firstTravel
      - (upperFace - contactFace) * secondTravel - (contactFace - seatFace) * seating;
    mechanics.plunger.setY(mix(position, upperFace, returnStroke), servoMount + .085);
    jawPosition(ramp(p, 0, .07) * (1 - ramp(p, .93, .97)));
    panel.display(Number(finished), seating, failed);
    status(failed ? 0 : finished ? 2 : 1);
    worker.visible = p >= .26 && p < .56;
    actor(ramp(p, .35, .48), 1);
    const caption = p < .26 ? 'Prüfhub am Referenzgehäuse' :
      p < .38 ? 'Stopp · Endlage vor Kontakt, keine Fügekraft' :
      p < .55 ? 'Stempel zurückfahren · Endweg korrigieren' :
      p < .78 ? 'Zweiter Hub · Buchse bis zum Bund einpressen' :
      p < .93 ? 'Kraft-Weg-Verlauf und Endlage im Soll' : 'Referenzteil freigeben';
    const close = ramp(p, 0, .13) * (1 - ramp(p, .34, .41) + ramp(p, .47, .55)) * (1 - ramp(p, .91, .99));
    return {...blend(wide, detail, close), caption, phase: 5, complete: false, signal: failed ? 'fault' : finished ? 'ok' : ''};
  }
  function update(state) {
    const development = state.mode === 'development';
    const step = development ? state.stage : -1;
    const p = THREE.MathUtils.clamp(state.stageProgress ?? 0, 0, 1);
    for (const mesh of [manual.group, parts, skid, worker, carrier, test, referenceSleeve]) mesh.visible = false;
    machine.visible = step !== 0 && step !== 3;
    machine.position.set(0, 0, 0);
    for (const obj of [base, platen.group, mechanics.frame, feed.group, shield.outer, panel.group]) {
      obj.visible = true;
      obj.position.y = 0;
    }
    panel.group.position.y = 1.38;
    shield.door.rotation.y = 0;
    feed.magazine.visible = true;
    feed.magazine.position.x = 0;
    feed.setTravel(0);
    mechanics.plunger.setY(upperFace, servoMount + .085);
    test.position.x = 0;
    pieces.forEach(({part, bushing}, i) => {
      part.visible = step === -1;
      part.position.set(-(i+1)*pitch, housingBase, 0);
      bushing.visible = false;
    });
    jawPosition(0);
    panel.display(0, 0);
    status(-1);

    if (step === -1) {
      const current = display(state.time ?? 0);
      const features = {gripper: [0, leadBottom + .03, -.19], fixture: [0, 1.05, 0],
        sensor: [0, mechanics.plunger.group.position.y + .12, 0], software: [-.925, 1.38, .56]};
      const target = features[state.selectedPart];
      return target ? {...current, target, camera: V(...target).add(V(.83, .52, 1.15)).toArray()} : current;
    }
    if (step === 0) {
      manual.group.visible = true;
      const feedView = {camera: [-2.04, 2.56, 1.92], target: [-.19, 1.08, .19]};
      const outfeedView = {camera: [1.78, 2.44, 2.34], target: [.17, 1.08, .16]};
      const distance = ramp(p, .443, .577);
      const view = blend(feedView, outfeedView, distance);
      view.camera[1] += .56 * Math.sin(distance * Math.PI);
      view.camera[2] += .72 * Math.sin(distance * Math.PI);
      return {...view, caption: manual.update(p), phase: 0, complete: false};
    }
    if (step === 3) {
      parts.visible = true;
      return {camera: [1.74, 2.11, 2.31], target: [0, .96, -.2], caption: 'Aufspannplatte, Referenzteile und Zukaufkomponenten',
        phase: 3, complete: false};
    }
    if (step === 5) return trial(p);
    if (step === 6) {
      // The detachable cassette is supplied at the customer site, separately
      // from the shipping skid. It slides into place before the dry stroke.
      feed.magazine.visible = p >= .47;
      feed.magazine.position.x = .9 * (1 - ramp(p, .64, .72));
      pieces.forEach(({bushing}, i) => {
        bushing.visible = feed.magazine.visible;
        bushing.position.set(feed.magazine.position.x + i * magazinePitch, leadBottom, feedZ);
      });
      carrier.visible = true;
      carrier.position.x = -3 * pitch + .15 * (1 - ramp(p, .72, .82));
      mechanics.plunger.setY(upperFace - .155 * ramp(p, .72, .76) * (1 - ramp(p, .78, .84)),
        servoMount + .085);
      status(p < .72 ? -1 : p < .84 ? 1 : 2);
      skid.visible = p >= .20 && p <= .58;
      machine.position.x = mix(0, -.67, ramp(p, .30, .47)) + .67 * ramp(p, .47, .60);
      skid.position.x = machine.position.x;
      machine.position.y = .2485 * ramp(p, .10, .20) * (1 - ramp(p, .58, .64));
      const caption = p < .20 ? 'Pressstation für den Transport anheben' : p < .47 ? 'Pressstation auf dem Transportgestell' :
        p < .64 ? 'Pressstation beim Kunden aufstellen' : p < .72 ? 'Magazin mit vier Buchsen einschieben' :
        p < .84 ? 'Leerhub · Pressachse und leere Träger referenzieren' : 'Vier Buchsen im Magazin · Träger leer';
      return {...wide, caption, phase: 6, complete: false};
    }
    if (step === 4) {
      carrier.visible = p >= .32;
      carrier.position.x = -3 * pitch + .15;
      const modules = [platen.group, mechanics.frame, feed.group, panel.group, shield.outer];
      modules.forEach((module, i) => {
        const start = .12 + i * .13;
        const progress = ramp(p, start, start + .20);
        module.visible = p >= start;
        module.position.y += (1 - progress) * (.28 + i * .085);
      });
      shield.door.rotation.y = -1.72 * (1 - ramp(p, .80, .98));
      worker.visible = p >= .76;
      actor(ramp(p, .79, .97), 1);
      const caption = p < .36 ? 'Gegenlager und Pressenrahmen ausrichten' : p < .69 ?
        'Stempel und Zuführschieber zur Bohrung ausrichten' : 'Schutzhaube und Bedienpanel montieren';
      return {...wide, caption, phase: 4, complete: false};
    }
    shield.outer.visible = false;
    panel.group.visible = false;
    if (step === 1) {
      mechanics.frame.visible = p >= .24;
      feed.group.visible = p >= .52;
      feed.group.position.y = 0;
    } else {
      panel.group.visible = p >= .65;
      panel.display(Number(p >= .81), ramp(p, .53, .8));
      jawPosition(ramp(p, .14, .26) * (1 - ramp(p, .91, 1)));
      feed.setTravel(pusherTravel * ramp(p, .26, .4) * (1 - ramp(p, .47, .55)));
      const programmedHub = (upperFace - seatFace) * ramp(p, .48, .80) * (1 - ramp(p, .86, 1));
      mechanics.plunger.setY(upperFace - programmedHub, servoMount + .085);
    }
    const caption = step === 1 ? '3D-Modell · Pressachse, Gegenlager und Zuführung' :
      'Ablaufprogramm · Freigaben, Endlage und Kraft-Weg-Auswertung';
    return {...wide, caption, phase: step, complete: false};
  }
  function transfer(f){
    carrier.visible=true;
    carrier.position.x=(f.side<0?0:5*pitch)+f.travel;
    if(!f.side)carrier.position.x=stateAt(f.core).units*pitch;
    if(f.side)status(f.access?0:2);
    pieces.forEach(({part,bushing},i)=>{
      const pos=f.parts[i];
      part.visible=true;
      if(pos)part.position.set(pos.x-carrier.position.x,pos.y,pos.z);
      if(f.side>0)bushing.position.set(part.position.x+carrier.position.x,part.position.y+seatBottom-housingBase,part.position.z);
    });
  }
  return {group, update, transfer};
}
