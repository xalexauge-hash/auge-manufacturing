// Pure deterministic choreography. Positions use metres; Y is vertical.
export const INSPECTION_COUNT=4, CRATE_COUNT=4, PARTS_PER_CRATE=4;
export const INSPECTION_DURATION=74, PACKAGING_DURATION=110;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*ease(t));
const at=(t,a,b,start,end)=>lerp(a,b,(t-start)/(end-start));
export const INSPECTION_BASE=[0,.985,0];
export const INPUTS=[[-1.35,1.0915,.56],[-.99,1.0915,.56],[-1.35,1.0915,.94],[-.99,1.0915,.94]];
export const OUTPUTS=[[.99,1.0915,.56],[1.35,1.0915,.56],[.99,1.0915,.94],[1.35,1.0915,.94]];
export const NEST=[0,1.1215,-.95], PARK=[-1.05,1.72,.35];
const above=p=>[p[0],1.72,p[2]];
// A Cartesian chord between opposing stations cuts through axis 1. Sweep the
// shoulder around its base, reducing the radius before passing the rear posts.
function transfer(t,from,to,start,end){
  if(t<=start)return from;
  if(t>=end)return to;
  const u=ease((t-start)/(end-start));
  const theta=Math.atan2(from[2],from[0]);
  const delta=Math.atan2(to[2],to[0])-theta;
  const a=theta+Math.atan2(Math.sin(delta),Math.cos(delta))*u;
  const r0=Math.hypot(from[0],from[2]),r1=Math.hypot(to[0],to[2]);
  const radius=r0+(r1-r0)*(to===topOfNest?1-(1-u)**2:from===topOfNest?u*u:u);
  return [Math.cos(a)*radius,from[1]+(to[1]-from[1])*u,Math.sin(a)*radius];
}
const topOfNest=above(NEST);
export function inspectionState(time,returnToSource=false){
  const destinations=returnToSource?INPUTS:OUTPUTS;
  time=clamp(time,0,INSPECTION_DURATION);
  const index=Math.min(3,Math.floor(time/18)),t=Math.min(18,time-index*18),input=INPUTS[index],out=destinations[index],topIn=above(input),topNest=topOfNest,topOut=above(out);
  let tcp=PARK,grip=0,owner='input',clampAmount=0,capture=false,phase=0;
  if(t<.8)tcp=transfer(t,PARK,topIn,0,.8);
  else if(t<1.5)tcp=at(t,topIn,input,.8,1.5);
  else if(t<1.9){tcp=input;grip=ease((t-1.5)/.4);phase=1;}
  else if(t<2.7){tcp=at(t,input,topIn,1.9,2.7);grip=1;owner='held';phase=1;}
  else if(t<4.1){tcp=transfer(t,topIn,topNest,2.7,4.1);grip=1;owner='held';phase=1;}
  else if(t<4.9){tcp=at(t,topNest,NEST,4.1,4.9);grip=1;owner='held';phase=2;}
  else if(t<5.3){tcp=NEST;grip=1-ease((t-4.9)/.4);owner='held';phase=2;}
  else if(t<6.1){tcp=at(t,NEST,topNest,5.3,6.1);owner='nest';phase=2;}
  else if(t<7){tcp=transfer(t,topNest,PARK,6.1,7);owner='nest';phase=2;}
  else if(t<7.4){owner='nest';clampAmount=ease((t-7)/.4);phase=3;}
  else if(t<9){owner='nest';clampAmount=1;capture=true;phase=3;}
  else if(t<9.4){owner='nest';clampAmount=1-ease((t-9)/.4);phase=3;}
  else if(t<10.3){tcp=transfer(t,PARK,topNest,9.4,10.3);owner='nest';phase=4;}
  else if(t<11.1){tcp=at(t,topNest,NEST,10.3,11.1);owner='nest';phase=4;}
  else if(t<11.5){tcp=NEST;grip=ease((t-11.1)/.4);owner='nest';phase=4;}
  else if(t<12.3){tcp=at(t,NEST,topNest,11.5,12.3);grip=1;owner='held';phase=4;}
  else if(t<13.8){tcp=transfer(t,topNest,topOut,12.3,13.8);grip=1;owner='held';phase=4;}
  else if(t<14.6){tcp=at(t,topOut,out,13.8,14.6);grip=1;owner='held';phase=4;}
  else if(t<15){tcp=out;grip=1-ease((t-14.6)/.4);owner='held';phase=4;}
  else if(t<15.8){tcp=at(t,out,topOut,15,15.8);owner='output';phase=4;}
  else if(t<17){tcp=transfer(t,topOut,PARK,15.8,17);owner='output';phase=4;}
  else{owner='output';phase=4;}
  const parts=INPUTS.map((p,i)=>({id:i,owner:i<index?'output':i>index?'input':owner,position:i<index?destinations[i]:i>index?p:owner==='held'?tcp:owner==='nest'?NEST:owner==='output'?out:p}));
  return {tcp,grip,parts,clampAmount,capture,phase,index,complete:time>=72,processed:parts.filter(p=>p.owner==='output').length};
}
export const LOWER=.65,UPPER=1.65,CRATE_HEIGHT=.34,FOLDED_HEIGHT=.10;
export const PACK_BASES=[[4.12,0,-.91],[0,0,-1.4],[-4.06,0,.98]];
export const PACK_PARKS=[[3.4,2.25,0],[-.96,2.25,-1.4],[-3.15,2.2,.35]];
export const FEED_PICK=[0,1.69875,-2.35];
export const palletSlot=i=>[-3.295+(i%2)*.59,.157+Math.floor(i/2)*.348,1.3];
// Pass the filling robot on the free side, opposite its control cabinet.
function acrossFeed(from,to,t){
  const u=ease(t),v=1-u;
  return [v*v*from[0]-3.6*v*u+u*u*to[0],2.25,from[2]+(to[2]-from[2])*u];
}
const crateTop=p=>[p[0],p[1]+CRATE_HEIGHT,p[2]];
export function packagingState(time){
  time=clamp(time,0,PACKAGING_DURATION);
  const local=Math.max(0,time-3),index=Math.min(3,Math.floor(local/26)),t=Math.min(26,local-index*26),started=time>=3;
  const stackX=time<3?-5.55+8.95*ease(time/3):3.4;
  const stackBase=[stackX,LOWER+.01,0],pick=[3.4,LOWER+.01+(3-index)*FOLDED_HEIGHT+CRATE_HEIGHT,0],drop=[2.4,UPPER+.01,0],fill=[0,UPPER+.01,0],pickup=[-2.4,UPPER+.01,0],dest=palletSlot(index);
  let r1=PACK_PARKS[0],r2=PACK_PARKS[1],r3=PACK_PARKS[2],g1=0,g2=0,g3=0,phase=0,owner='stack',fold=0,box=[...pick],filled=0,movingPart=null;
  if(started){
    phase=1;
    if(t<1)r1=at(t,PACK_PARKS[0],pick,0,1);
    else if(t<1.4){r1=pick;g1=ease((t-1)/.4);}
    else if(t<2.4){r1=at(t,pick,[3.4,1.45,0],1.4,2.4);g1=1;owner='erector';}
    else if(t<4){r1=at(t,[3.4,1.45,0],[3.4,2.25,0],2.4,4);g1=1;owner='erector';fold=(t-2.4)/1.6;}
    else if(t<5.4){r1=t<4.96?at(t,[3.4,2.25,0],[2.4,2.25,0],4,4.96):at(t,[2.4,2.25,0],crateTop(drop),4.96,5.4);g1=1;owner='erector';fold=1;}
    else if(t<5.8){r1=crateTop(drop);g1=1-ease((t-5.4)/.4);owner='erector';fold=1;}
    else if(t<6.4){r1=t<6.06?at(t,crateTop(drop),[2.4,2.46,0],5.8,6.06):[2.4+ease((t-6.06)/.34),2.46-.21*ease((t-6.22)/.18),0];owner='upper';fold=1;box=drop;}
    else if(t<8){owner='upper';fold=1;box=at(t,drop,fill,6.4,8);phase=2;}
    else if(t<17.6){
      owner='filling';fold=1;box=fill;phase=3;
      const n=Math.min(3,Math.floor((t-8)/2.4)),p=(t-8)-n*2.4,source=[n%2?.115:-.115,FEED_PICK[1],FEED_PICK[2]],target=[(n%2?1:-1)*.10,UPPER+.09875,(n<2?-1:1)*.075],lift=[source[0],2.25,-2.35],over=[target[0],2.25,target[2]];
      filled=n+(p>=1.95?1:0);
      if(p<.35)r2=p<.21?at(p,PACK_PARKS[1],lift,0,.21):at(p,lift,source,.21,.35);
      else if(p<.55){r2=source;g2=ease((p-.35)/.2);}
      else if(p<.9){r2=at(p,source,lift,.55,.9);g2=1;}
      else if(p<1.4){r2=acrossFeed(lift,over,(p-.9)/.5);g2=1;}
      else if(p<1.75){r2=at(p,over,target,1.4,1.75);g2=1;}
      else if(p<1.95){r2=target;g2=1-ease((p-1.75)/.2);}
      else if(p<2.15)r2=at(p,target,over,1.95,2.15);
      else r2=at(p,over,PACK_PARKS[1],2.15,2.4);
      if(p>=.55&&p<1.95)movingPart={id:index*4+n,position:r2};
    }
    else if(t<19.4){owner='upper';fold=1;filled=4;box=at(t,fill,pickup,17.6,19.4);phase=4;}
    else{
      phase=5;owner='upper';fold=1;filled=4;box=pickup;
      const grasp=crateTop(pickup),high=[-2.4,2.5,0],aboveDest=[dest[0],2.5,dest[2]],place=crateTop(dest);
      if(t<20.2)r3=t<19.9?at(t,PACK_PARKS[2],high,19.4,19.9):at(t,high,grasp,19.9,20.2);
      else if(t<20.6){r3=grasp;g3=ease((t-20.2)/.4);}
      else if(t<21.3){r3=at(t,grasp,high,20.6,21.3);g3=1;owner='palletizer';}
      else if(t<23){r3=at(t,high,aboveDest,21.3,23);g3=1;owner='palletizer';}
      else if(t<23.6){r3=at(t,aboveDest,place,23,23.6);g3=1;owner='palletizer';}
      else if(t<24){r3=place;g3=1-ease((t-23.6)/.4);owner='palletizer';}
      else if(t<25){r3=at(t,place,aboveDest,24,25);owner='pallet';box=dest;}
      else{r3=at(t,aboveDest,PACK_PARKS[2],25,26);owner='pallet';box=dest;}
    }
  }
  // Keep the bottom rim fixed relative to the fingers through the whole lift.
  if(owner==='erector')box=[r1[0],r1[1]-CRATE_HEIGHT,r1[2]];
  if(owner==='palletizer')box=[r3[0],r3[1]-CRATE_HEIGHT,r3[2]];
  const crates=Array.from({length:4},(_,i)=>i<index?{id:i,owner:'pallet',position:palletSlot(i),fold:1,filled:4}:i===index&&owner!=='stack'?{id:i,owner,position:box,fold,filled}:{id:i,owner:'stack',position:[stackBase[0],stackBase[1]+(3-i)*FOLDED_HEIGHT,0],fold:0,filled:0});
  const loaded=crates.reduce((n,c)=>n+c.filled,0),consumed=loaded+(movingPart?1:0);
  return {robots:[r1,r2,r3],grips:[g1,g2,g3],crates,movingPart,consumed,loaded,index,phase,stackRemaining:crates.filter(c=>c.owner==='stack').length,palletized:crates.filter(c=>c.owner==='pallet').length,complete:time>=107};
}

// Each exchange is deterministic so seeking backwards restores the entire load.
// Three seconds of simulated robot time per presentation second.
export const MANUAL_PACK_DURATION=120;
const pickupStart=122;
export const PICKUP_SECONDS=10;
const exchange=pickupStart+PICKUP_SECONDS;
export const CART_DURATION=exchange+6;

// Floor coordinates relative to the dock. Pull clear of the transfer rails,
// then push around a half circle measured at the fixed rear axle.
export const CART_AXLE=.376, TURN_RADIUS=.90;
export function cartPickup(t){
  const pull=1.34*ease(t/2);
  const angle=Math.PI*ease((t-2)/4);
  const exit=(6-1.34-2*CART_AXLE)*ease((t-6)/4);
  const c=Math.cos(angle),s=Math.sin(angle);
  return {
    x:-pull+CART_AXLE*(c-1)+TURN_RADIUS*s-exit,
    z:TURN_RADIUS*(1-c)+CART_AXLE*s,
    angle,straight:exit-pull,
    steering:ease((t-1.8)/.4)-ease((t-5.8)/.4)
  };
}
export function cartState(time){
  const t=clamp(time,0,CART_DURATION);
  const ramp=(a,b)=>ease((t-a)/(b-a));
  const tray=clamp(Math.floor((t-5)/29),0,3);
  const start=5+tray*29;
  const extension=ramp(start,start+1.7)-ramp(start+25.7,start+27.4);
  const lift=tray+(tray<3?ramp(start+27.4,start+29):-3*ramp(119.4,121));
  const local=clamp((t-start-1.7)*3,0,72);
  const part=inspectionState(local,true);
  const count=tray*4+part.processed;
  const next=t>=exchange;
  const pickup=next?0:Math.max(0,t-pickupStart);
  const approach=next?ramp(exchange,exchange+5):ramp(0,4)-ramp(pickupStart,exchange);
  const returning=t>=117.8&&t<pickupStart;
  const away=returning?clamp((pickupStart-t)/4.2):t>=pickupStart?0:clamp((t-4)/4.2);
  const changing=tray<3&&t>=start+25.7;
  const phase=t>=119.4?6:changing?5:extension<1?0:part.phase;
  const caption=t<4?'16 Gehäuse anliefern':next?'Wagen mit neuer Charge andocken':
    changing?(t<start+27.4?'IoT-Wagen · Mikrocontroller für den Teleskophub':'Teleskophub · Tablett '+(tray+2)+' auf Übergabehöhe'):
      t>=pickupStart?'Geprüfte Charge abholen':t>=119.4?'Prüfprotokoll gespeichert · Wagen freigeben':
    'Tablett '+(tray+1)+' / 4 · '+(extension<1?(local===0?'Einziehen':'Zurückgeben'):count+' / 16 geprüft');
  return {tray,extension,lift,local,count,next,approach,away,returning,pickup,phase,caption,complete:t>=CART_DURATION-1};
}


// The filling station keeps its own clock while the palletizer is stopped.
export const PART_PERIOD=4.5;
export const LINE_DURATION=278;
export function pickupOffset(t){
  return 5.55*(1-ease((t-66)/3)+ease((t-70)/6)-ease((t-76)/2)+ease((t-79)/2));
}

// Separate drives let a new stack pass through the free bays without
// moving the stacks already waiting at the pickup end.
export const BAYS=[.08,.91,1.74,2.57,3.4];
export const HANDOFFS=[8,14,20,26];
const indexes=[50,104,158,212];
export function magazineState(t){
  const advance=indexes.reduce((d,start)=>d+.83*ease((t-start)/1.8),0);
  const runs=HANDOFFS.map((start,i)=>(BAYS.at(-2-i)+5.55)*ease((t-start)/5.15));
  const travel=[runs.reduce((a,b)=>a+b,0),...BAYS.map((x,i)=>
    advance+runs.slice(0,HANDOFFS.length-i).reduce((a,b)=>a+b,0))];
  const stops=BAYS.map((x,i)=>{
    if(i===BAYS.length-1)return 1;
    const ready=ease((t-HANDOFFS.at(-1-i)+.5)/.4);
    return ready-indexes.reduce((v,start)=>v+ease((t-start+.45)/.35)-ease((t-start-1.36)/.36),0);
  });
  return {advance,runs,travel,stops};
}

// Run the customer's marking machine from an empty feed to the first
// pickup. The zero of this clock is shared with the operating sequence.
export const FEED_TRAVEL=12, MARK_DWELL=.7;
export const STARTUP=FEED_TRAVEL+MARK_DWELL;
export const PACK_DEPLOYMENT=30+STARTUP;
export function deploymentClock(progress){
  const seconds=clamp(progress)*PACK_DEPLOYMENT;
  return {assembly:Math.min(.83,seconds/30*.83),time:Math.min(0,seconds-PACK_DEPLOYMENT)};
}

// Two open boxes and two folded ones are already in the cell at entry.
// A new box indexes into the filling station every four picks. Parallel
// clocks reuse the commissioned paths without advancing any other robot.
export function lineCycle(time,delivery){
  if(time<0){
    const s=lineCycle(0,delivery);
    const above=[0,2.25,FEED_PICK[2]];
    s.robots[1]=time<-.6?at(time,PACK_PARKS[1],above,-2,-.6):at(time,above,FEED_PICK,-.6,0);
    s.grips[1]=ease((time+.16)/.16);
    s.movingPart=null;
    return s;
  }
  const t=clamp(time,0,LINE_DURATION),period=PART_PERIOD*4;
  const access=pickupOffset(t)<=1.5625;
  const robots=PACK_PARKS.slice(),grips=[0,0,0],crates=[];
  const pick=Math.floor(t/PART_PERIOD),p=t-pick*PART_PERIOD;
  const index=Math.floor(pick/4),n=pick%4;
  const target=[(n%2?1:-1)*.10,UPPER+.09875,(n<2?-1:1)*.075];
  const high=[0,2.25,-2.35],over=[target[0],2.25,target[2]];
  const tcp=p<.55?at(p,FEED_PICK,high,0,.55):
    p<1.78?acrossFeed(high,over,(p-.55)/1.23):
    p<2.35?at(p,over,target,1.78,2.35):
    p<2.55?target:p<3?at(p,target,over,2.55,3):
    p<4.08?acrossFeed(over,high,(p-3)/1.08):at(p,high,FEED_PICK,4.08,4.5);
  robots[1]=tcp;grips[1]=1-ease((p-2.35)/.2)+ease((p-4.34)/.16);
  const movingPart=p<2.55?{id:pick,position:tcp}:null;
  const loaded=pick+(movingPart?0:1);
  let phase=3,palletized=0;
  // The lower deck indexes all waiting stacks together. The pickup end
  // clears before the queue advances by one stack pitch.
  const magazine=magazineState(t),lowerTravel=magazine.advance;
  const transfer=u=>ease((u-16.6)/1.72);
  for(let i=0;i<16;i++){
    const u=t-i*period,filled=clamp(loaded-4*i,0,4);
    let owner='upper',position=[2.4,1.66,0],fold=1;
    const start=i*period-12;
    const stack=Math.floor((i-4)/3),layer=i<4?3-i:2-(i-4)%3;
    if(i>=2&&t<start){
      owner='stack';fold=0;
      const handoff=HANDOFFS[stack];
      if(stack<0)position=[3.4,.66+layer*.1,0];
      else if(t<handoff){
        const [x,y,z]=delivery?.stacks[stack]??[-5.55,.66,0];
        position=[x,y+layer*.1,z];
      }else{
        position=[-5.55+magazine.runs[stack]+lowerTravel,.66+layer*.1,0];
      }
    }else if(i>=2&&t<start+6.4){
      const row=3-layer,path=packagingState(3+row*26+t-start);
      const c=path.crates[row];
      ({position,owner,fold}=c);robots[0]=path.robots[0];grips[0]=path.grips[0];
      if(t<start+5.8)phase=1;
    }else if(u<16.6){
      const slide=i===0?1:transfer(u+period);
      position=[2.4*(1-slide),1.66,0];
      if(slide===1)owner='filling';
      else if(slide>0)phase=2;
    }else{
      const unload=Math.max(i*period+18.4,i===3?81.5:0);
      const slot=i<3?[7,10,11][i]:i-3;
      const dest=[-3.295+(slot%2)*.59,.157+Math.floor(slot/4)*.348,slot%4<2?1.52:1.08];
      const v=(t-unload)/1.21;
      position=[-2.4*transfer(u),1.66,0];
      if(v<0)phase=4;
      else if(v<6.6){
        const sample=packagingState(3+19.4+v);
        let point=sample.robots[2];
        const rise=ease((v-1.9)/1.7)-ease((v-5.6)/1);
        point=point.map((a,k)=>a+(dest[k]-palletSlot(0)[k])*
          (k===1?ease((v-3.6)/.6)-ease((v-4.6)/1):rise));
        robots[2]=point;grips[2]=sample.grips[2];phase=5;
        if(v>=1.2&&v<4.6){owner='palletizer';position=[point[0],point[1]-.34,point[2]];}
      }
      if(v>=4.6){owner='pallet';position=dest;palletized++;}
    }
    crates.push({id:i,position,owner,filled,fold});
  }
  if(t<HANDOFFS.at(-1))phase=0;
  else if(t%period>=16.6)phase=4;
  else if(t%period<.32)phase=2;
  if(t>=65&&t<81.5)phase=6;
  const complete=t>=277.2;
  const stackRemaining=crates.filter(c=>c.owner==='stack').length;
  const caption=complete?'12 Kisten palettiert · Nächste Kiste in Arbeit':t<HANDOFFS.at(-1)+1?'Magazin · '+HANDOFFS.filter(v=>t>=v).length+' / 4 Stapel übergeben':
    phase===6?(access?'Lichtvorhang unterbrochen · Palettierer gestoppt':'Palettenwechsel · Teilezufuhr läuft weiter'):
    'Takt 4,5 s · '+loaded+' Teile verpackt · '+stackRemaining+' Faltkisten im Magazin';
  return {robots,grips,crates,movingPart,loaded,index,phase,access,caption,complete,palletized,
    stackRemaining,magazine,lowerTravel,upperTravel:2.4*crates.reduce((d,c)=>d+transfer(t-c.id*period),0)};
}
