import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../public/vendor/three.module.js';
import {createMaterials} from '../public/cad-components.js';
import {createPress,pressInfo} from '../public/cad-press.js';
import {createDose,doseInfo} from '../public/cad-dose.js';
import {lineInfo,flowAt,withHandling,total} from '../public/cad-flow.js';

for(const [id,create] of [['press',createPress],['dose',createDose]]){
  test(id+' · every cycle shortcut lands on its named step',()=>{
    const m=createMaterials(),scene=withHandling(m,id,create(m));
    const {cycle}=lineInfo(id==='press'?pressInfo:doseInfo,id);
    cycle.forEach(([name,,time],i)=>{
      assert.equal(scene.update({mode:'operation',time}).phase,i,name);
    });
  });
  test(id+' · continuous pallet transfers, no reach clipping or loss of finished parts',()=>{
    const m=createMaterials(),scene=withHandling(m,id,create(m));
    const find=name=>scene.group.getObjectByName(name);
    const pos=obj=>obj.getWorldPosition(new Vector3());
    const parts=Array.from({length:4},(_,i)=>id==='press'?find('production housing '+(i+1)):find('Werkstückträger '+(i+1)).children[2]);
    scene.update({mode:'development',stage:6,stageProgress:1});
    let last=parts.map(pos);
    assert.ok(last.every(v=>v.x<0&&Math.abs(v.y-.184)<1e-6));
    for(let n=0;n<=total*20;n++){
      const time=n/20,f=flowAt(id,time);
      const view=scene.update({mode:'operation',time});
      assert.equal(view.complete,time>=105.5);
      const points=parts.map(pos);
      for(const name of ['Belader','Entlader'])assert.equal(find(name).userData.clamped,false,name+' at '+time);
      for(let j=0;j<4;j++){
        const point=points[j];
        assert.ok(point.distanceTo(last[j])<.135,'jump '+time+' part '+j);
        if(f.parts[j])assert.ok(point.distanceTo(f.parts[j])<1e-6);
        if(f.side&&f.i===j&&f.u>=2.25&&f.u<=5.55){
          const tcp=pos(find(f.side<0?'Belader':'Entlader').getObjectByName('gripper'));
          assert.ok(tcp.distanceTo(point.clone().add(new Vector3(0,id==='dose'?.018:.082,0)))<1e-6,'contact '+time);
        }
        if(time>=77.5&&id==='press'){
          const sleeve=pos(find('production bushing '+(j+1)));
          assert.ok(sleeve.distanceTo(point.clone().add(new Vector3(0,.043,0)))<1e-6);
        }
      }
      last=points;
    }
    assert.ok(last.every(v=>v.x>0&&Math.abs(v.y-.184)<1e-6));
    assert.equal(new Set(last.map(v=>v.toArray().join())).size,4);
  });
}
