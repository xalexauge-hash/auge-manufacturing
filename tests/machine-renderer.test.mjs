import test from 'node:test';
import assert from 'node:assert/strict';
import {OrthographicCamera,Vector3} from '../public/vendor/three.module.js';
import {setView} from '../public/machine-renderer.js';

test('orthographic machine view and HTML pin positions agree on mobile and desktop',()=>{
  const camera=new OrthographicCamera(-1,1,1,-1,1,1600);
  for(const [w,h] of [[285,340],[520,500],[860,500]]){
    const scale=Math.min(w/490,h/390),angle=-28*Math.PI/180;
    setView(camera,-28,w,h,scale);
    for(const [x,y,z] of [[0,101,25],[0,143,20],[-65,181,30],[24,134,30],[0,150,95],[-125,155,95]]){
      const p=new Vector3(x,y,z).project(camera);
      const depth=-x*Math.sin(angle)+z*Math.cos(angle);
      const px=w/2+scale*(x*Math.cos(angle)+z*Math.sin(angle));
      const py=.79*h-scale*(y*Math.cos(.28)-depth*Math.sin(.28));
      assert.ok(Math.abs((p.x+1)*w/2-px)<1e-6);
      assert.ok(Math.abs((1-p.y)*h/2-py)<1e-6);
      assert.ok(Math.abs(p.z)<1);
    }
  }
});
