import {V,ramp} from './cad-cart.js';

// Grip the top rail at the near corners, leaving the forearms clear of
// neighbouring stacks. A returning crate stays supported at its rigid base
// even while the four panels unfold at different rates.
export function crateGrip(side,loaded){
  return loaded?V(side*.231,.378,-.144):V(side*.299,.070,-.112);
}

// Only the two packing operators curl their fingers around these loads.
// Interpolate from the technician's open glove on every seek. Local +X
// points outwards for the right hand and is mirrored on the left.
export function posePackingGloves(body,hold,loaded,yaw,pinch){
  for(const [j,name] of ['left glove','right glove'].entries()){
    const glove=body.getObjectByName(name),s=j?1:-1;
    const amount=ramp(hold,0,.7),rim=Math.abs(pinch?.[j]??0);
    const direction=pinch?.[j]<0?-1:1;
    glove.rotation.y=yaw*hold;
    const pose=(index,open,crate,part)=>{
      const finger=glove.children[index];
      const mix=i=>open[i]+(crate[i]-open[i])*amount+(part[i]-open[i])*rim;
      finger.position.set(s*mix(0),mix(1),mix(2));
      finger.scale.set(mix(3),mix(4),mix(5));
    };
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.019;
      // Grip the outer face of the 30 mm top rail or the 36 mm base.
      pose(i+1,[-.008,-.032,z,.016,.036,.011],
        loaded?[.035,-.045,i*.016-.004,.016,.032,.009]:[-.020,-.036,z,.014,.031,.011],
        [direction*.021,-.039,z,.016,.032,.011]);
      // Fold the fingertips in towards the bottom edge while keeping
      // them above the locating strips on the packing table.
      glove.children[i+1].rotation.z=loaded?0:-s*1.16*amount;
    }
    pose(5,[-.03,.005,.021,.017,.027,.02],
      loaded?[-.026,-.045,0,.015,.029,.02]:[-.019,-.002,.021,.017,.027,.02],
      [-direction*.021,-.039,0,.015,.029,.02]);
  }
}
