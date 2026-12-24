import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {ramp} from '../public/cad-cart.js';
import {createPress,pressInfo} from '../public/cad-press.js';
import {createDose,doseInfo} from '../public/cad-dose.js';
import {lineInfo,flowAt,withHandling,total,textState} from '../public/cad-flow.js';

const indices = [0,1,2,3];
const sides = [-1,1];
const position = object => object.getWorldPosition(new Vector3());
const near = (a,b,label) => assert.ok(a.distanceTo(b) < 1e-6,
  label+' · '+a.toArray()+' vs '+b.toArray());
const operation = (scene,time) => scene.update({mode:'operation',time});
function visible(object){
  for(let node=object;node;node=node.parent) if(!node.visible)return false;
  return true;
}

// Include visibility, world transforms, indicator materials and seal progress.
function snapshot(scene,view){
  const meshes = [];
  scene.group.updateMatrixWorld(true);
  scene.group.traverseVisible(node=>{
    if(!node.isMesh)return;
    const {start,count}=node.geometry.drawRange;
    meshes.push([node.id,node.material.id,start,count,...node.matrixWorld.elements.map(x=>Math.round(x*1e8))]);
  });
  return {view:[view.camera,view.target,view.guard,view.access],meshes};
}

function sameFrame(a,b,label){
  assert.deepEqual(a.view,b.view,label);
  assert.equal(a.meshes.length,b.meshes.length,label+' visible mesh count');
  a.meshes.forEach((mesh,i)=>assert.deepEqual(mesh,b.meshes[i],label+' mesh '+mesh[0]));
}

function sampleTimes(info){
  const events=[0,.5,4.5,5.3,5.5,6,42,91.5,127.5,128,128.8,129,133,133.5,total];
  for(const i of indices){
    for(const start of [6,91.5]){
      for(const u of [0,1.1,1.35,2.5,2.8,4.05,5.15,6.35,6.65,7.9,9])events.push(start+9*i+u);
    }
    for(const [,,start] of info.cycle)events.push(42+12*i+start);
  }
  const boundaries=events.flatMap(t=>[t-1e-6,t,t+1e-6])
    .map(t=>Number(t.toFixed(6))).filter(t=>t>=0 && t<=total);
  const regular=Array.from({length:total*20+1},(_,i)=>i/20);
  const ordered=[...new Set([...regular,...boundaries])].sort((a,b)=>a-b);
  return [...ordered,...boundaries.reverse()];
}

for(const [id,create,info] of [['press',createPress,pressInfo],['dose',createDose,doseInfo]]){
  function setup(){
    const materials = createMaterials();
    return withHandling(materials,id,create(materials));
  }

  test(id+' · cycle shortcuts, deployment handoff and reverse seeks',()=>{
    const scene=setup(), {cycle,duration}=lineInfo(info,id);
    const find=name=>scene.group.getObjectByName(name);
    const parts=indices.map(i=>find((id==='press'?'production housing ':'Deckel ')+(i+1)));
    const carts=sides.map(side=>find('rack '+side).getObjectByName('rack cart'));
    assert.equal(duration,total);
    assert.equal(total,136);
    assert.deepEqual(cycle.map(c=>c[2]),[0,6,...info.cycle.map(c=>42+c[2]),91.5,127.5]);
    for(let n=0;n<100;n++){
      const view=scene.update({mode:'development',stage:6,stageProgress:n/100});
      assert.ok([...view.camera,...view.target].every(Number.isFinite));
      assert.equal(view.complete,false);
      for(const cart of carts)assert.equal(visible(cart),n>=84,'rack arrival at '+n+'%');
      parts.forEach((part,j)=>{
        assert.equal(visible(part),n>=84,'empty launch carriers at '+n+'%');
        if(n>=84)near(position(part),position(carts[0].getObjectByName('rack tray '+j)),'incoming rack');
      });
    }
    const deployed=snapshot(scene,scene.update({mode:'development',stage:6,stageProgress:1}));
    const start=snapshot(scene,operation(scene,0));
    sameFrame(deployed,start,'deployment to operation');
    cycle.forEach(([name,,time],i)=>{
      assert.equal(operation(scene,time).phase,i,name);
    });
    const samples=[0,3.2,12.25,44,49.5,91.5,97,131,133.5,total];
    const frames=samples.map(time=>snapshot(scene,operation(scene,time)));
    sameFrame(frames.at(-1),frames.at(-2),'stable final frame');
    for(let i=samples.length-1;i>=0;i--){
      sameFrame(snapshot(scene,operation(scene,samples[i])),frames[i],'seek to '+samples[i]);
    }
    sameFrame(snapshot(scene,operation(scene,0)),start,'restart');
  });

  test(id+' · access interlock, rack motion and four traceable transfers in each direction',()=>{
    const scene=setup(),find=name=>scene.group.getObjectByName(name);
    const press=id==='press',pitch=press?.34:.62,base=press?1.005:.976;
    const rackX=press?1.86:2.70,offset=press?.082:.018;
    const carriers=indices.map(i=>find(press?'four-part workpiece carrier':'Werkstückträger '+(i+1)));
    const parts=indices.map(i=>find((press?'production housing ':'Deckel ')+(i+1)));
    const finishes=indices.map(i=>press?find('production bushing '+(i+1)):parts[i].children.at(-1));
    const axis=find(press?'press ram':'Dosierdüse');
    const stations=sides.map(side=>{
      const rack=find('rack '+side),cart=rack.getObjectByName('rack cart');
      const robot=find(side<0?'Belader':'Entlader');
      return {side,cart,robot,tool:robot.getObjectByName('gripper'),
        trays:indices.map(i=>cart.getObjectByName('rack tray '+i)),
        wheels:indices.map(i=>cart.getObjectByName('rack wheel '+i)),
        locks:sides.map(d=>rack.getObjectByName('rack lock '+d))};
    });
    operation(scene,0);
    const axisStart=position(axis);
    for(const s of stations){
      s.park=position(s.tool);
      s.open=s.locks.map(position);
      s.initial=s.wheels.map(w=>w.rotation.x);
    }
    operation(scene,127.5);
    const axisEnd=position(axis);
    operation(scene,6);
    for(const s of stations){
      s.closed=s.locks.map(position);
      s.closed.forEach((v,i)=>assert.ok(v.distanceTo(s.open[i])>.001,'lock travel'));
    }
    let previous;
    for(const t of sampleTimes(info)){
      const f=flowAt(id,t),view=operation(scene,t),label=id+' at '+t;
      const text=textState(id,t);
      assert.equal(view.phase,text.phase,label);
      assert.equal(view.caption,text.caption,label);
      assert.equal(view.complete,text.complete,label);
      const side=t<42?-1:t>=91.5?1:0;
      const access=t<5.5 || t>=127.5 && t<133.5;
      assert.equal(f.side,side,label);
      assert.equal(f.access,access,label);
      assert.equal(view.access,access,label);
      assert.equal(view.guard,true,label);
      assert.equal(f.complete,t>=133.5,label);
      assert.equal(view.complete,f.complete,label);
      const local=Math.max(0,Math.min(36,t-(side<0?6:91.5)));
      const i=Math.min(3,Math.floor(local/9)),u=Number((local-i*9).toFixed(6));
      const held=!!side && u>=2.8 && u<6.65;
      assert.equal(f.held,held,label);
      if(side)assert.equal(f.deposited,i+Number(u>=6.65),label);
      const z=3.5-1.48*(ramp(t,.5,4.5)-ramp(t,129,133));
      const lock=ramp(t,4.5,5.3)-ramp(t,128,128.8);
      const draw=side ? ramp(u,0,1.1)-ramp(u,7.9,9) : 0;
      assert.ok(Math.abs(f.z-z)<1e-6 && Math.abs(f.lock-lock)<1e-6,label);
      assert.ok(Math.abs(f.draw-draw)<1e-6,label);
      if(access){
        assert.ok(!held && !draw && !f.motion.grip,label);
        near(position(axis),side<0?axisStart:axisEnd,label+' stationary axis');
      }
      for(const s of stations){
        const x=s.side*rackX;
        assert.ok(visible(s.cart) && visible(s.tool),label);
        assert.equal(s.robot.userData.clamped,false,label);
        const tcp=position(s.tool).sub(new Vector3(0,offset,0));
        if(s.side===side)assert.ok(tcp.distanceTo(f.motion.tcp)<=.001,label+' TCP');
        if(access || side!==s.side)near(position(s.tool),s.park,label+' park');
        s.locks.forEach((bolt,j)=>near(position(bolt),s.open[j].clone().lerp(s.closed[j],lock),label+' lock'));
        for(const j of indices){
          const tray=s.trays[j],extension=s.side===side && j===i?draw:0;
          assert.ok(visible(tray) && visible(s.wheels[j]),label);
          near(position(tray),new Vector3(x,.62+.29*j,z-.68*extension),label+' shelf '+j);
          const travel=(s.wheels[j].rotation.x-s.initial[j])*.075;
          assert.ok(Math.abs(travel-(z-3.5))<1e-6,label+' rolling');
        }
      }

      const points=parts.map(position);
      const core=Math.max(0,Math.min(t-42,49.5));
      const index=i+(i<3?ramp(u,7.9,9):0);
      const units=side<0?index-3:side>0?5+index:
        [0,12,24,36,48].reduce((n,start)=>n+ramp(core,start,start+1.5),0);
      for(const j of indices){
        const part=points[j],finish=finishes[j];
        assert.ok(visible(parts[j]) && visible(carriers[j]),label);
        const nest=new Vector3((units-j-1)*pitch,base,0);
        const seat=position(carriers[j]).add(press?new Vector3(-(j+1)*pitch,base,0):new Vector3(0,.033,0));
        near(seat,nest,label+' nest '+j);
        const source=side<0 && (j>i || j===i && u<2.8);
        const destination=side>0 && (j<i || j===i && u>=6.65);
        const expected=source?position(stations[0].trays[j]):destination?position(stations[1].trays[j]):
          held && j===i?f.motion.tcp:nest;
        near(part,expected,label+' piece '+j);
        if(held && j===i){
          assert.ok(Math.abs(f.motion.grip-(1-ramp(u,6.35,6.65)))<1e-6,label+' grip');
          if(u>=4.05 && u<=5.15)assert.ok(part.y>=1.68-1e-6,label+' lift');
        }
        if(previous && t>previous.t && t-previous.t<.051){
          assert.ok(part.distanceTo(previous.points[j])<.135,label+' jump '+j);
        }
        if(press){
          assert.ok(visible(finish),label);
          if(core>=12*j+8.5)near(position(finish),part.clone().add(new Vector3(0,.043,0)),label+' bushing');
          if(core===0)near(position(finish),new Vector3(j*.18,1.113,-.437),label+' magazine');
        }else{
          const geometry=finish.geometry;
          if(core<=12*j+4.2)assert.equal(visible(finish),false,label+' blank');
          if(core>=12*j+10){
            assert.ok(visible(finish),label+' seal');
            assert.equal(geometry.drawRange.count,geometry.index.count,label+' closed seal');
          }
        }
      }
      previous={t,points};
    }
  });
}
