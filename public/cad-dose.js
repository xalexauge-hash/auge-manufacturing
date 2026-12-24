import * as THREE from './vendor/three.module.js';
import {box, cabinet, chamferBox, conveyor, extrusion, fastener} from './cad-components.js';
import {mount, ramp, rod, solid, technician, track, V} from './cad-cart.js';
import {planFeet, localFeet} from './cad-steps.js';
import {fixturePlate} from './cad-machined.js';

const pitch = .62;
const beltY = .94;
const lidY = beltY + .033;
const grooveY = .014;
const tipY = lidY + grooveY + .014;
const parkY = 1.32;
const batchEnd = 49.5;
const slices = 128;
const sides = 10;
const starts = [0, 1.5, 2.4, 3.5, 4.2, 9.5, 10];
const names = ['Werkstück zuführen', 'Träger verriegeln', 'Startpunkt anfahren', 'Düse absenken', 'Raupe dosieren', 'Naht schließen', 'Rückhub und Freigabe'];
const cycleCopy = [
  'Das Förderband taktet den nächsten Deckel unter das Portal.',
  'Die Aufnahme fixiert den Werkstückträger für den Materialauftrag.',
  'Die X- und Y-Achse fahren über den Startpunkt in der Dichtnut.',
  'Die Z-Achse bringt die Düse auf Arbeitsabstand.',
  'Der Mischkopf dosiert Zweikomponenten-Dichtschaum entlang der Nut.',
  'Der Mischkopf schließt die Raupe am Startpunkt.',
  'Die Düse hebt ab. Die Aufnahme gibt den Werkstückträger frei.'
];
export const doseInfo = {
  duration: 52,
  durations: [25, 14, 16, 23, 24, 21, 28],
  label: 'Dichtungsauftrag',
  stages: [
    ['Gehäusedeckel von Hand abdichten', 'Der Bediener entnimmt Deckel und Schaumdichtung aus ihren Behältern, legt die Dichtung ein und legt den fertigen Deckel ab.', 'Der manuelle Materialfluss und die Lage der Dichtkontur sind erfasst.', 'IST-PROZESS'],
    ['Dosiervorgang auslegen', 'Wir legen Förderteilung, Arbeitsraum und die Lage der Deckelnut fest.', 'Werkstück und Anlage sind räumlich aufeinander abgestimmt.', 'KONZEPT'],
    ['Dichtkontur programmieren', 'Wir definieren Startpunkt, Düsenabstand und die geschlossene Kontur im CNC-Programm.', 'Der Mischkopf kann den vorgesehenen Weg abfahren.', 'KONSTRUKTION'],
    ['Aufnahme fräsen', 'Wir fertigen die Trägeraufnahme und bereiten die zugekauften Linearachsen vor.', 'Eigenfertigung und Zukaufteile stehen für die Montage bereit.', 'FERTIGUNG'],
    ['Dosierzelle montieren', 'Wir montieren Transferband, Werkstückführung, Portal, Mischkopf und Schutzhaube.', 'Das Kernmodul ist für den ersten Test eingerichtet.', 'MONTAGE'],
    ['Trockenlauf und Musterauftrag', 'Im Trockenlauf erkennen wir den Versatz und korrigieren den Referenzpunkt vor dem Dosieren.', 'Die erste Dichtungsraupe folgt der Deckelnut.', 'ERPROBUNG'],
    ['Anlage übergeben', 'Wir sichern die Dosierzelle auf Transportkufen, richten sie beim Kunden ein und prüfen die Referenzpositionen mit leeren Trägern.', 'Die erste Charge kann auf dem Einschubwagen ankommen.', 'ÜBERGABE']
  ],
  cycle: names.map((name, i) => [name, cycleCopy[i], starts[i]]),
  parts: {
    gripper: ['Mischkopf und Düse', 'Der Mischkopf führt beide Komponenten zusammen. Die Düse legt die Raupe in der Nut ab.'],
    fixture: ['Werkstückaufnahme', 'Die Aufnahme zentriert den Deckel. Die Verriegelung hält den Träger beim Dosieren fest.'],
    sensor: ['Trägerabfrage', 'Der Sensor meldet einen eingelaufenen Träger an die Steuerung.'],
    software: ['CNC-Steuerung', 'Deckelreferenz, Konturbahn und Materialfreigabe sind im Ablauf verknüpft.']
  },
  partNames: ['01 Mischkopf', '02 Aufnahme', '03 Sensor', '04 Steuerung'],
  done: ['Charge vollständig', 'Vier Deckel mit geschlossener Dichtungsraupe liegen waagerecht im Auslauf.']
};

function roundedRect(path, w, d, r) {
  const x = w / 2, z = d / 2;
  path.moveTo(0, z);
  path.lineTo(x - r, z);
  path.absarc(x - r, z - r, r, Math.PI / 2, 0, true);
  path.lineTo(x, -z + r);
  path.absarc(x - r, -z + r, r, 0, -Math.PI / 2, true);
  path.lineTo(-x + r, -z);
  path.absarc(-x + r, -z + r, r, -Math.PI / 2, -Math.PI, true);
  path.lineTo(-x, z - r);
  path.absarc(-x + r, z - r, r, Math.PI, Math.PI / 2, true);
  path.lineTo(0, z);
  return path;
}

// Use the very same curve for tool travel and the visible material.
const contour = roundedRect(new THREE.Path(), .344, .244, .033);
function contourPoint(p) {
  const point = contour.getPointAt(THREE.MathUtils.clamp(p, 0, 1));
  return V(point.x, 0, point.y);
}
const beadCurve = new THREE.Curve();
beadCurve.getPoint = t => contourPoint(t).setY(grooveY + .003);
const ring = new THREE.TubeGeometry(beadCurve, slices, .0056, sides, false);

function shell(w, d, r, depth, holes = []) {
  const shape = roundedRect(new THREE.Shape(), w, d, r);
  shape.holes.push(...holes);
  const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled:false, curveSegments:12});
  g.rotateX(Math.PI / 2);
  g.translate(0, depth, 0);
  return g;
}

function cover(parent, m, poly, gasket, manual = false) {
  const g = mount(parent, new THREE.Group());
  solid(g, shell(.402, .302, .036, grooveY), poly);
  const rim = roundedRect(new THREE.Path(), .362, .262, .042);
  solid(g, shell(.402,.302,.036,.007,[rim]), poly, 0, grooveY, 0);
  solid(g, shell(.325,.225,.024,.004), poly, 0, grooveY, 0);
  for (const x of [-.181,.181]) for (const z of [-.13,.13]) {
    const boss = solid(g, new THREE.TorusGeometry(.008,.002,8,24), m.steel, x,.023,z);
    boss.rotation.x = Math.PI / 2;
  }
  const bead = solid(g, manual ? ring : ring.clone(), gasket);
  if (!manual) bead.geometry.setDrawRange(0, 0);
  return {group:g, bead};
}
function showBead(cover, fraction) {
  cover.bead.geometry.setDrawRange(0, Math.ceil(slices * fraction) * sides * 6);
  cover.bead.visible = fraction > 0;
}
function rail(g, m, x, y, z, length, alongX) {
  const p = mount(g, extrusion(m,length), x,y,z);
  if (alongX) p.rotation.z = -Math.PI / 2;
  else p.rotation.x = Math.PI / 2;
  return p;
}
function cylinder(g, mat, x, y, z, r, h, top = r) {
  return solid(g, new THREE.CylinderGeometry(top,r,h,28), mat,x,y,z);
}
function workbench(g,m,width,depth=.75) {
  chamferBox(g,m.woodLight,0,.883,0,width,.06,depth,.007);
  for (const x of [-width/2+.065,width/2-.065]) for (const z of [-.31,.31]) {
    mount(g,extrusion(m,.84),x,.015,z);
    cylinder(g,m.black,x,.015,z,.042,.03);
  }
  box(g,m.steel,0,.22,-.31,width-.12,.06,.065);
}

export function doseState(time) {
  const t = THREE.MathUtils.clamp(time,0,doseInfo.duration);
  const index = Math.min(3,Math.floor(t / 12));
  const local = Math.min(12,Math.round((t-index*12)*1e9)/1e9);
  const phase = starts.findLastIndex(start => local >= start);
  const exit = t >= 48;
  const travel = pitch * (index + ramp(local,0,1.5) + (exit ? ramp(t,48,49.5) : 0));
  const lock = (ramp(local,1.5,2.4) - ramp(local,11.3,12)) * (exit ? 0 : 1);
  const approach = ramp(local,2.4,3.5) - ramp(local,11.12,12);
  const lower = ramp(local,3.5,4.2) - ramp(local,10,11.08);
  const applied = THREE.MathUtils.clamp((local - 4.2) / 5.8, 0, 1);
  const point = contourPoint(applied);
  const tcp = [
    THREE.MathUtils.lerp(-.26,point.x,approach),
    THREE.MathUtils.lerp(parkY,tipY,lower),
    THREE.MathUtils.lerp(-.26,point.z,approach)
  ];
  return {
    index, local, phase:exit ? 6 : phase, travel, lock, tcp,
    dispensing:!exit && local >= 4.2 && local < 10,
    complete:t >= batchEnd,
    pieces:Array.from({length:4},(_,i) => ({
      x:travel - pitch * (i + 1),
      bead:i < index ? 1 : i === index ? applied : 0
    }))
  };
}
function makeCell(parent,m,poly,gasket) {
  const g = mount(parent,new THREE.Group());
  g.name = 'Dosierzelle';
  const belt = conveyor(m,{length:9.34,width:.64,height:beltY});
  g.add(belt.group);
  const fixed = mount(g,new THREE.Group());
  const portal = mount(g,new THREE.Group());
  const checks = mount(g,new THREE.Group());
  const housing = mount(g,new THREE.Group());
  const supply = mount(g,new THREE.Group());
  housing.name = 'Schutzhaube';
  const fixture = mount(fixed,new THREE.Group(),0,beltY,0);
  for (const z of [-.283,.283]) {
    chamferBox(fixture,m.navy,0,.026,z,.52,.064,.043,.005);
    rod(fixture,m.steel,V(-.25,.06,z),V(.25,.06,z),.009);
    for(const x of [-.22,.22]) fastener(fixture,m,x,.058,z,.009);
  }
  const jaws = [-1,1].map(side => {
    const z = side*.252;
    chamferBox(fixture,m.steel,0,.043,z,.13,.06,.065,.005);
    return chamferBox(fixture,m.amber,0,.039,z,.072,.036,.094,.004);
  });
  const lamp = box(checks,m.green,-.35,1.02,.282,.028,.022,.018);
  chamferBox(checks,m.navy,-.35,1.007,.304,.062,.074,.042,.006);
  const aperture = cylinder(checks,m.chrome,-.35,1.033,.281,.014,.025);
  aperture.rotation.x = Math.PI / 2;

  // Guide rails run in X. The bridging beam runs in Y (world Z).
  for (const z of [-.425,.425]) {
    for (const x of [-.512,.512]) {
      mount(portal,extrusion(m,.74),x,.975,z);
      chamferBox(portal,m.steel,x,.974,z,.17,.028,.16,.005);
      fastener(portal,m,x-.055,.991,z,.012);
      fastener(portal,m,x+.055,.991,z,.012);
    }
    rail(portal,m,-.547,1.71,z,1.094,true);
    rod(portal,m.chrome,V(-.52,1.784,z-.019),V(.52,1.784,z-.019),.009);
    rod(portal,m.steel,V(-.52,1.784,z+.02),V(.52,1.784,z+.02),.008);
  }
  const bridge = mount(portal,new THREE.Group());
  bridge.name = 'X-Portal';
  for (const z of [-.425,.425]) {
    chamferBox(bridge,m.steel,0,1.794,z,.185,.039,.127,.006);
    chamferBox(bridge,m.navy,0,1.83,z,.131,.054,.152,.006);
    for (const x of [-.055,.055]) fastener(bridge,m,x,1.86,z,.007);
  }
  rail(bridge,m,0,1.855,-.49,.98,false);
  rod(bridge,m.chrome,V(-.04,1.897,-.439),V(-.04,1.897,.439),.011);
  rod(bridge,m.chrome,V(.04,1.897,-.439),V(.04,1.897,.439),.011);
  chamferBox(bridge,m.navy,0,1.872,-.535,.125,.116,.131,.006);
  const cross = mount(bridge,new THREE.Group());
  cross.name = 'Y-Schlitten';
  chamferBox(cross,m.steel,0,1.936,0,.194,.065,.139,.006);
  chamferBox(cross,m.navy,0,1.801,0,.152,.273,.127,.008);
  for (const z of [-.057,.057])
    rod(cross,m.chrome,V(-.082,1.53,z),V(-.082,1.876,z),.009);
  const ram = mount(cross,new THREE.Group());
  ram.name = 'Dosierdüse';
  box(ram,m.satin,-.067,.42,0,.045,.36,.19);
  chamferBox(ram,m.navy,0,.278,0,.116,.155,.14,.012);
  cylinder(ram,m.bright,0,.19,0,.054,.055);
  cylinder(ram,m.steel,0,.126,0,.033,.075);
  cylinder(ram,m.chrome,0,.061,0,.014,.062);
  cylinder(ram,m.chrome,0,.015,0,.0036,.03,.0135);
  for (const sign of [-1,1]) {
    const connector = cylinder(ram,sign<0?m.brass:m.steel,sign*.044,.354,-.032,.015,.039);
    connector.name = sign<0?'Materialanschluss A':'Materialanschluss B';
    fastener(ram,m,sign*.043,.263,.071,.008,'z');
  }
  const hoses = [-1,1].map(side => {
    const count = 10;
    const link = Array.from({length:count},()=>{
      const part = solid(g,new THREE.CylinderGeometry(.009,.009,1,10),side < 0 ? m.plastic : m.rubber);
      return part;
    });
    const up = V(0,1,0);
    const delta = V();
    const knots = [V(),V(),V(),V(),V()];
    const curve = new THREE.CatmullRomCurve3(knots);
    const a=V(),b=V();
    return {
      move(x,y,z) {
        knots[0].set(side*.044,1.74,-.593);
        knots[1].set(x+side*.048,2.035,-.44);
        knots[2].set(x+side*.056,2.014,z-.13);
        knots[3].set(x+side*.054,y+.54,z-.058);
        knots[4].set(x+side*.044,y+.373,z-.032);
        curve.getPoint(0,a);
        link.forEach((segment,i)=>{
          curve.getPoint((i+1)/count,b);
          delta.subVectors(b,a);
          segment.position.copy(a).lerp(b,.5);
          segment.scale.y=delta.length()+.003;
          segment.quaternion.setFromUnitVectors(up,delta.normalize());
          a.copy(b);
        });
      },
      visible(active) { link.forEach(segment => segment.visible=active); }
    };
  });

  for (const x of [-.61,.61]) {
    for (const z of [-.54,.54]) mount(housing,extrusion(m,1.19),x,.9,z);
    box(housing,m.glass,x,1.62,0,.016,.92,1.04);
  }
  for(const z of [-.54,.54]) {
    rail(housing,m,-.61,2.08,z,1.22,true);
    rail(housing,m,-.61,1.16,z,1.22,true);
    const panel = box(housing,m.glass,0,1.62,z,1.18,.92,.013);
    panel.castShadow=false;
  }
  for (const x of [-.61,.61]) {
    rail(housing,m,x,2.08,-.54,1.08,false);
    box(housing,m.amber,x,.985,.517,.068,.12,.038);
  }
  chamferBox(housing,m.dark,.395,1.48,.57,.204,.031,.048,.01);
  const beacon = mount(housing,new THREE.Group(),.57,2.12,-.47);
  cylinder(beacon,m.dark,0,.021,0,.029,.042);
  const beaconLens = cylinder(beacon,m.green,0,.062,0,.026,.041);
  beaconLens.name='Signalleuchte der Dosierzelle';
  cylinder(beacon,m.black,0,.087,0,.027,.009);

  const control = cabinet(m);
  mount(supply,control,.93,0,-.8);
  for (const [i,x] of [-.72,-.39].entries()){
    const color=i?m.satin:m.plastic;
    cylinder(supply,m.dark,x,.057,-.885,.163,.1);
    cylinder(supply,color,x,.29,-.885,.145,.384);
    for (const y of [.119,.45]) cylinder(supply,m.bright,x,y,-.885,.152,.025);
    cylinder(supply,m.steel,x,.494,-.885,.145,.022);
    cylinder(supply,m.dark,x,.559,-.885,.044,.115);
    cylinder(supply,m.steel,x,.643,-.885,.023,.06);
    const gauge=cylinder(supply,m.bright,x,.659,-.845,.028,.023);
    gauge.rotation.x=Math.PI/2;
    rod(supply,m.rubber,V(x,.665,-.885),V(x,1.731,-.885),.01);
    rod(supply,m.rubber,V(x,1.731,-.885),V(i?.044:-.044,1.74,-.593),.01);
  }

  const trays = Array.from({length:4},(_,i) => {
    const tray = mount(g,new THREE.Group());
    tray.name = 'Werkstückträger '+(i+1);
    chamferBox(tray,m.navy,0,.0045,0,.47,.009,.399,.004);
    const plate = fixturePlate(tray,m);
    plate.name = 'Deckelaufnahme';
    plate.position.y=.009;
    plate.scale.set(1.02,1,1);
    // Four 8 mm pads support the cover clear of the mounting screws.
    for (const x of [-.155,.155]) for (const z of [-.07,.07])
      chamferBox(plate,m.plastic,x,.020,z,.048,.008,.035,.002);
    const piece = cover(tray,m,poly,gasket);
    piece.group.name = 'Deckel '+(i+1);
    piece.group.position.y=lidY-beltY;
    for(const x of [-.18,.18]) for(const z of [-.190,.190])
      chamferBox(tray,m.steel,x,.027,z,.051,.036,.018,.004);
    return {tray,piece};
  });

  // The machine ships on skids. A separate cross member supports the
  // cabinet and material supply behind the conveyor, outside its footprint.
  const skid = mount(parent,new THREE.Group());
  skid.name = 'Transportkufen der Dosierzelle';
  for(const x of [-4.47,-2.23,0,2.23,4.47]) {
    chamferBox(skid,m.wood,x,.06,0,.18,.12,1.46,.01);
    for(const z of [-.69,.67]) for(const d of [-.054,.054])
      fastener(skid,m,x+d,.124,z,.009);
  }
  for(const z of [-.28,.28])
    chamferBox(skid,m.woodLight,0,.148,z,9.34,.056,.16,.007);
  for(const x of [-.74,1.11]) chamferBox(skid,m.wood,x,.06,-.55,.18,.12,1.18,.01);
  chamferBox(skid,m.woodLight,.19,.148,-.825,2.32,.056,.53,.007);

  function setTool(tcp, lock, dispensing, fault, ready, connected) {
    const [x,y,z] = tcp;
    bridge.position.x=x;
    cross.position.z=z;
    ram.position.y=y;
    jaws.forEach((jaw,i)=>jaw.position.z=(i===0?-1:1)*(.254-.027*lock));
    hoses.forEach(h=>{h.visible(connected);h.move(x,y,z);});
    lamp.material = fault ? m.red : ready ? m.green : m.display;
    beaconLens.material = fault ? m.red : dispensing ? m.green : m.amber;
  }
  function apply(s, count=4, empty=false) {
    belt.animate(0,[s.travel]);
    setTool(s.tcp,s.lock,s.dispensing,s.fault,s.lock > 0,portal.visible && supply.visible);
    trays.forEach(({tray,piece},i)=>{
      piece.group.visible=!empty;
      piece.group.position.set(0,lidY-beltY,0);
      tray.position.set(s.pieces[i].x,beltY+.003,0);
      tray.visible=i<count;
      showBead(piece,s.pieces[i].bead);
    });
  }
  function assemble(p,moving) {
    fixed.visible=p>.22;
    portal.visible=p>.38;
    checks.visible=p>.58;
    supply.visible=p>.68;
    housing.visible=p>.82;
    fixed.position.y=moving?(1-ramp(p,.22,.38))*.25:0;
    portal.position.y=moving?(1-ramp(p,.38,.66))*.85:0;
    housing.position.y=moving?(1-ramp(p,.82,1))*.74:0;
    supply.position.x=moving?(1-ramp(p,.68,.83))*.45:0;
  }
  function locate(x,y) {
    g.position.set(x,y,0);
    skid.position.set(x,0,0);
  }
  function transfer(f){
    const s=doseState(f.core);
    if(f.side)beaconLens.material=f.access?m.red:m.green;
    belt.animate(0,[s.travel+f.travel]);
    trays.forEach(({tray,piece},i)=>{
      tray.visible=true;
      piece.group.visible=true;
      tray.position.x=s.pieces[i].x+f.travel;
      const pos=f.parts[i];
      if(pos)piece.group.position.copy(pos).sub(tray.position);
      else piece.group.position.set(0,lidY-beltY,0);
    });
  }
  return {group:g,apply,assemble,locate,skid,transfer};
}
const wide = {camera:[4.12,3.8,5.75],target:[0,1.07,0]};
const close = {camera:[.11,1.5,.51],target:[0,1.022,0]};
const outfeed = {camera:[2.98,2.58,2.44],target:[1.58,.995,0]};
const manualView = {camera:[-1.74,2.05,2.39],target:[0,1.09,0]};
const detail = {
  gripper:[.38,.42,.71],
  fixture:[.52,.62,.9],
  sensor:[-.6,.5,.75],
  software:[.56,.54,1.10]
};
function viewBlend(a,b,f) {
  return {
    camera:V(...a.camera).lerp(V(...b.camera),f).toArray(),
    target:V(...a.target).lerp(V(...b.target),f).toArray()
  };
}
function inspectPart(id,s) {
  if(!Object.hasOwn(detail,id)) return null;
  const target = {
    gripper:[s.tcp[0],s.tcp[1]+.135,s.tcp[2]],
    fixture:[0,1.0,0],
    sensor:[-.35,1.016,.291],
    software:[.93,1.085,-.55]
  }[id];
  return {target,camera:V(...target).add(V(...detail[id])).toArray()};
}

function makeManual(g,m,poly) {
  workbench(g,m,1.86,.85);
  const piece = cover(g,m,poly,m.rubber,true);
  piece.group.name='manual cover';
  g.add(piece.bead);
  piece.bead.name='manual gasket';
  const raw=V(-.47,.924,.073), work=V(0,.913,.073), finished=V(.47,.924,.073);
  const foam=V(0,.924+.0056-(grooveY+.003),-.251);
  function bin(name,at,w,d,color) {
    const tray=mount(g,new THREE.Group(),at.x,.913,at.z);
    tray.name=name;
    chamferBox(tray,color,0,.0055,0,w,.011,d,.004);
    for (const side of [-1,1]) {
      chamferBox(tray,color,side*(w/2-.006),.022,0,.012,.034,d,.004);
      chamferBox(tray,color,0,.022,side*(d/2-.006),w-.024,.034,.012,.004);
      chamferBox(tray,m.dark,side*(w/2+.006),.015,0,.018,.012,.072,.003);
    }
  }
  bin('Behälter Rohdeckel',raw,.46,.353,m.plastic);
  bin('Behälter Dichtungen',foam,.414,.295,m.crate);
  bin('Behälter Fertigteil',finished,.46,.353,m.navy);
  const operator=mount(g,new THREE.Group(),0,0,-.16);
  operator.name='gasket operator';
  const pose=technician(operator,m,false,0x345768,true);
  const operatorX=p=>.36*(ramp(p,.83,.92)-(1-ramp(p,.15,.26)));
  // Four short steps to the right for each transfer. Keep the stance foot
  // in the floor frame and the elbow guidance independent of lateral travel.
  const feetAt=planFeet(p=>({x:operatorX(p),z:operator.position.z-.41,width:.15}),
    [[.15,.26,4,1],[.83,.92,4,1]]);
  const raise=at=>at.clone().add(V(0,.104,0));
  const coverPath=[
    [0,raw],[.10,raw],[.16,raise(raw)],[.25,raise(work)],[.30,work],
    [.80,work],[.84,raise(work)],[.91,raise(finished)],[.96,finished],[1,finished]
  ];
  const foamPath=[
    [0,foam],[.45,foam],[.50,raise(foam)],[.57,raise(work)],[.63,work],[1,work]
  ];
  // Fingertips extend 68 mm below the wrist and 8 mm toward the center.
  const coverWrist=at=>at.clone().add(V(0,.021+.068,0));
  const gasketWrist=at=>at.clone().add(V(0,grooveY+.003+.0056+.068,0));
  const above=(at,amount=.075)=>at.clone().add(V(0,amount,0));
  const handPath=[
    [0,above(coverWrist(raw),.07)],[.05,above(coverWrist(raw),.05)],[.10,coverWrist(raw)],
    [.16,coverWrist(raise(raw))],[.25,coverWrist(raise(work))],[.30,coverWrist(work)],
    [.34,above(coverWrist(work))],[.40,above(gasketWrist(foam))],[.45,gasketWrist(foam)],
    [.50,gasketWrist(raise(foam))],[.57,gasketWrist(raise(work))],[.63,gasketWrist(work)],
    [.68,gasketWrist(work).add(V(0,-.001,0))],[.71,gasketWrist(work)],
    [.75,above(gasketWrist(work),.056)],[.77,above(coverWrist(work),.05)],[.80,coverWrist(work)],
    [.84,coverWrist(raise(work))],[.91,coverWrist(raise(finished))],[.96,coverWrist(finished)],
    [1,above(coverWrist(finished),.075)]
  ];
  return p=>{
    piece.group.position.copy(track(p,coverPath));
    piece.bead.position.copy(p>=.63?piece.group.position:track(p,foamPath));
    operator.position.x=operatorX(p);
    const wrist=track(p,handPath).sub(operator.position);
    const spread=.201-.021*(ramp(p,.34,.40)-ramp(p,.75,.77));
    const hands=[-1,1].map(side=>wrist.clone().add(V(side*spread,0,0)));
    pose(...hands,wrist.clone().add(V(0,-.068,0)),0,[.1,.1],undefined,false,0,undefined,
      localFeet(feetAt(p),operator.position));
    return p<.30?'Rohdeckel aus dem Behälter auf den Arbeitsplatz setzen':
      p<.50?'Schaumdichtung aus dem Vorratsbehälter aufnehmen':
      p<.63?'Schaumdichtung in die umlaufende Deckelnut einsetzen':
      p<.75?'Dichtung an beiden Seiten andrücken':
      p<.96?'Fertigen Deckel in den Ablagebehälter legen':'Deckel mit eingelegter Dichtung abgelegt';
  };
}

function makeFabrication(g,m,poly) {
  workbench(g,m,1.76);
  fixturePlate(g,m).position.set(-.32,.913,.076);
  const sample = cover(g,m,poly,m.rubber,true);
  sample.bead.visible=false;
  sample.group.position.set(-.29,.913,-.221);
  for(const z of [-.105,.105]) {
    rail(g,m,.04,.956,z,.67,true);
    rod(g,m.chrome,V(.08,.996,z),V(.66,.996,z),.01);
    chamferBox(g,m.steel,.37,1.019,z,.131,.039,.08,.006);
    for(const dx of [-.041,.041]) fastener(g,m,.37+dx,1.041,z,.008);
  }
  cylinder(g,m.steel,.43,.949,.27,.034,.075).rotation.z=Math.PI/2;
  cylinder(g,m.chrome,.491,.949,.27,.019,.053).rotation.z=Math.PI/2;
}

function trialState(p) {
  const close = ramp(p,.055,.15);
  const dry = ramp(p,.16,.34);
  const correction = ramp(p,.42,.53);
  const actual = ramp(p,.63,.94);
  const point = contourPoint(p<.54 ? dry*.44*(1-correction) : actual);
  const offset = .045*close*(1-correction);
  const descend = ramp(p,.54,.63)-ramp(p,.94,.995);
  return {
    travel:0,lock:ramp(p,0,.07),fault:p>=.34&&p<.49,dispensing:p>=.63&&p<.94,
    tcp:[THREE.MathUtils.lerp(-.26,point.x + offset,close),THREE.MathUtils.lerp(parkY,tipY,descend),THREE.MathUtils.lerp(-.26,point.z+offset*.44,close)],
    pieces:[{x:0,bead:actual},...doseState(0).pieces.slice(1)]
  };
}

export function createDose(m) {
  const group = new THREE.Group();
  group.name = 'Automatischer Dichtungsauftrag';
  const poly = new THREE.MeshStandardMaterial({color:0xd9e4e6,metalness:.1,roughness:.36});
  const gasket = new THREE.MeshStandardMaterial({color:0x293734,metalness:.06,roughness:.52});
  const cell = makeCell(group,m,poly,gasket);
  const manual = mount(group,new THREE.Group());
  const fabrication = mount(group,new THREE.Group());
  const manualUpdate = makeManual(manual,m,poly);
  makeFabrication(fabrication,m,poly);
  const fabricationView = {camera:[2.3,2.52,2.75],target:[0,1.125,0]};

  function update(state) {
    const stage = state.mode==='development'?state.stage:-1;
    const p = THREE.MathUtils.clamp(state.stageProgress??0,0,1);
    const time = state.time??0;
    manual.visible=stage===0;
    fabrication.visible=stage===3;
    cell.group.visible=stage!==0&&stage!==3;
    cell.skid.visible=false;
    cell.locate(0,0);
    cell.assemble(stage===1?.56:stage===2?.56+.44*p:stage===4?p:1,stage===4);
    let s = doseState(0),phase=0,complete=false,caption='',view=wide,count=0;
    let signal='';
    if(stage===0){
      caption=manualUpdate(p);
      view=manualView;
    }else if(stage===1||stage===2){
      count=4;
      caption=stage===1?'Förderteilung und Arbeitsraum festlegen':'Kontur und Düsenabstand programmieren';
      if(stage===2) {
        s=trialState(0);
        const point=contourPoint(ramp(p,.35,1));
        s.tcp=[point.x,parkY,point.z];
        count=1;
      }
    }else if(stage===3){
      caption=p<.72?'Werkstückaufnahme in der Kondia fräsen':'Gefräste Aufnahme und Linearachsen für die Montage';
      view=fabricationView;
    }else if(stage===4){
      view={camera:[3.8,4.0,5.2],target:[0,1.15,0]};
      const progress=[0,.22,.38,.58,.68,.82];
      caption=['Transferband und Unterbau ausrichten','Aufnahme auf der Förderstrecke montieren','Portal und Linearachsen montieren','Trägerabfrage anschließen','Mischkopf mit Dosierstation verbinden','Schutzhaube montieren'][progress.findLastIndex(t=>p>=t)];
    }else if(stage===5){
      s=trialState(p);
      count=1;
      view=viewBlend(wide,close,ramp(p,.02,.15)*(1-ramp(p,.94,1)));
      signal=s.fault?'fault':p>.53?'ok':'';
      caption=p<.15?'Musterdeckel positionieren':p<.34?'Trockenlauf · Mischkopf über der Kontur':p<.49?'Stopp · Referenzpunkt um 45 mm versetzt':p<.54?'Werkstückreferenz korrigieren':p<.63?'Mischkopf auf Arbeitsabstand absenken':p<.94?'Musterraupe in der Deckelnut dosieren':'Muster · Geschlossene Dichtungsraupe';
    }else if(stage===6){
      count=4;
      cell.skid.visible=p>=.13&&p<.52;
      const shift=p<.47?-1.5*ramp(p,.18,.44):1.5*(1-ramp(p,.48,.52));
      cell.locate(shift,.176*ramp(p,.035,.13)*(1-ramp(p,.52,.55)));
      view={camera:[wide.camera[0]+shift,wide.camera[1],wide.camera[2]],target:[shift,1.15,0]};
      caption=p<.13?'Leere Dosierzelle für den Transport anheben':
        p<.47?'Dosierzelle auf Transportkufen versenden':
        p<.55?'Dosierzelle beim Kunden aufstellen':
        p<.72?'Transferband ausrichten und Leitungen anschließen':
        p<.84?'Portal referenzieren und leere Träger zum Einlauf fahren':
        'Referenzfahrt beendet · Vier leere Träger am Einlauf';
      const home=ramp(p,.72,.78)-ramp(p,.78,.84);
      s.tcp[0]-=.17*home;
      s.tcp[2]-=.08*home;
      s.travel=-3*pitch*ramp(p,.72,.84);
      s.pieces.forEach(piece=>piece.x+=s.travel);
    }else{
      const clock = time;
      s=doseState(clock);
      count=4;
      phase=s.phase;
      complete=s.complete;
      caption=s.complete?'Charge vollständig · 4 / 4 Deckel im Auslauf':clock>=48?'Letzten Deckel in den Auslauf fördern':`Deckel ${s.index+1} / 4 · ${names[s.phase]}`;
      const zoom = ramp(clock,2.5,4.0)*(1-ramp(clock,9.8,11.8));
      view=viewBlend(wide,close,zoom);
      view=viewBlend(view,outfeed,ramp(clock,47.9,49.5));
      view=inspectPart(state.selectedPart,s)??view;
    }
    if(cell.group.visible)cell.apply(s,count,stage===6);
    return {...view,caption,phase,complete,signal};
  }
  update({mode:'operation',time:0});
  return {group,update,transfer:cell.transfer};
}
