// Plan in the floor frame. A landing is immutable until the same foot
// lifts again, even if the body turns or the timeline is scrubbed backwards.
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function landing({x,z,yaw=0,width=.14,offset=-.03},foot){
  const across=foot?width:-width,c=Math.cos(yaw),s=Math.sin(yaw);
  return {x:x+across*c+offset*s,y:0,z:z-across*s+offset*c,yaw};
}

export function planFeet(at,segments){
  const start=at(segments[0][0]);
  const first=[landing(start,0),landing(start,1)],steps=[];
  let stance=first;
  for(const [a,b,n,lead=0] of segments){
    const dt=(b-a)/n;
    for(let i=0;i<n;i++){
      const foot=(lead+i)%2,begin=a+i*dt,end=a+(i+1)*dt;
      // Centre the placement in the next stance interval. Finish each
      // walk with both feet on the floor at the destination.
      const to=landing(at(i>=n-2?b:end+dt/2),foot);
      steps.push({begin,end,foot,stance,to});
      stance=stance.slice();
      stance[foot]=to;
    }
  }
  return t=>{
    const step=steps.find(s=>t<s.end);
    if(!step)return stance;
    const {begin,end,foot,stance:pair,to}=step;
    if(t<=begin)return pair;
    const from=pair[foot],dx=to.x-from.x,dz=to.z-from.z,turn=angle(to.yaw-from.yaw);
    if(Math.hypot(dx,dz,turn)<1e-8)return pair;
    const u=(t-begin)/(end-begin),f=u*u*(3-2*u);
    const feet=pair.slice();
    feet[foot]={x:from.x+dx*f,z:from.z+dz*f,yaw:from.yaw+turn*f,y:.056*Math.sin(Math.PI*u)**2};
    return feet;
  };
}

export function localFeet(feet,origin,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return feet.map(p=>{
    const dx=p.x-origin.x,dz=p.z-origin.z;
    return {...p,x:dx*c-dz*s,y:p.y-(origin.y??0),z:dx*s+dz*c,yaw:angle(p.yaw-yaw)};
  });
}
