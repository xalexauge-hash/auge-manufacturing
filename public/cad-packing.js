import {Group,InstancedMesh} from './vendor/three.module.js';
import {crate,housingPart} from './cad-components.js';
import {V,mount,ramp,technician} from './cad-cart.js';
import {createLine} from './cad-pack-line.js';
import {createExchange,baysFor} from './cad-exchange.js';

// Start in steady production. B has just closed the preceding batch.
// Four housings at 4.5 s each leave 18 s for the other operator's round.

const batch=18,reach=.642;
const home=i=>i%2===0?-.56:.56;
const bench=i=>V(home(i),.88,.562);
const finished=i=>15.5+i*batch;
const dispatch=i=>V(Math.sign(home(i))*.29,.157+.348*(i<3?1+Math.floor((i+1)/2):0),-.22);
const supply=i=>i<3?V(0,.157+.104*(2-i),-.22):V(.29,.157+.104*(5-i),-.22);
const base=i=>i<3?'full':'empty';
const feed=i=>i<3?'empty':'fresh';
const travel=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))),d=.16;
  return u<d?u*u/(2*d*(1-d)):u>1-d?1-(1-u)**2/(2*d*(1-d)):(u-d/2)/(1-d);
};

// Each operator backs out through the aisle on their own side of the table.
// Keep both hands on the handles. Lower only once aligned over the pallet.
function route(i,t,bays){
  const u=t-finished(i),x=home(i),edge=Math.sign(x)*1.4;
  const out=dispatch(i),source=bays[feed(i)]+supply(i).x;
  out.x+=bays[base(i)];
  const keys=[
    [0,x,-.08],[1.6,x,-.08],[2.31,edge,-.08],[3.42,edge,1.29],
    [4.76,out.x,1.29],[5.16,out.x,1.788],[5.98,out.x,1.788],
    [6.4,out.x,1.29],[i<3?8:8.51,source,1.29],
    [i<3?8.4:8.91,source,1.788],[i<3?9.25:9.76,source,1.788],
    [i<3?9.65:10.16,source,1.29],[12.78,edge,1.29],
    [13.87,edge,-.08],[14.72,x,-.08],[15.65,x,-.08]
  ];
  let px=x,pz=-.08,side=0,forward=0;
  for(let k=1;k<keys.length;k++){
    const [a,ax,az]=keys[k-1],[b,bx,bz]=keys[k],f=travel(u,a,b);
    px=ax+(bx-ax)*f;pz=az+(bz-az)*f;
    side+=Math.round((bx-ax)/.72)*.72*f;
    forward+=Math.round((bz-az)/.72)*.72*f;
    if(u<=b)break;
  }
  const pick=i<3?8.73:9.24;
  const folded=ramp(u,12.8,13.85);
  const a=ramp(u,.84,1.22)-ramp(u,5.64,5.96);
  const b=ramp(u,pick-.32,pick)-ramp(u,15.23,15.6);
  const carryHeight=i===1||i===2?.94:.85;
  const lift=.12*ramp(u,1.22,1.6)+(carryHeight-1)*ramp(u,2.31,3.4);
  const close=.15*(ramp(u,2.32,3.32)-ramp(u,4.35,5.16));
  const loaded=V(px,.88+lift+(out.y-carryHeight)*ramp(u,5.16,5.64),pz+reach-close);
  const fresh=V(px,supply(i).y+(.98-supply(i).y)*ramp(u,pick,pick+.49)-.10*ramp(u,14.74,15.23),pz+reach);
  return {px,pz,close,side,forward,loaded,fresh,folded,pick,a,b};
}

// The cycle starts with eight full crates. Only instance stock which stays
// on its own pallet for the entire shot, including its trip on the forks.
export function staticStock(g,m,filled,initial=false){
  const stock=mount(g,new Group()),sample=crate(m),positions=[];
  stock.name=filled?'Vorcharge':'Faltkistenvorrat';
  sample.setFold(filled?1:0);
  if(filled)for(const x of [-.1,.1])for(const z of [-.075,.075])
    mount(sample.group,housingPart(m),x,.04,z).scale.setScalar(.65);
  for(const z of [-.22,.22])for(const x of [-.29,.29])for(let n=0;n<3;n++){
    if(z<0&&(filled?n>0:x>0)&&!(initial&&x<0&&n===1))continue;
    positions.push(V(x,.157+n*(filled?.348:.104),z));
  }
  stock.userData.count=positions.length;
  const batches=new Map();
  sample.group.updateMatrixWorld(true);
  sample.group.traverse(o=>{
    if(!o.isMesh)return;
    const key=o.geometry.uuid+o.material.uuid;
    if(!batches.has(key))batches.set(key,{o,matrices:[]});
    const {matrices}=batches.get(key);
    for(const pos of positions){
      const matrix=o.matrixWorld.clone();
      matrix.elements[12]+=pos.x;matrix.elements[13]+=pos.y;matrix.elements[14]+=pos.z;
      matrices.push(matrix);
    }
  });
  for(const {o,matrices} of batches.values()){
    const mesh=new InstancedMesh(o.geometry,o.material,matrices.length);
    matrices.forEach((v,k)=>mesh.setMatrixAt(k,v));stock.add(mesh);
    mesh.castShadow=mesh.receiveShadow=true;
  }
  return stock;
}

export function createPacking(g,m,view){
  const line=createLine(g,m),exchange=createExchange(g,m);
  const staff=['A','B'].map(id=>{
    const body=mount(g,new Group());body.name='Packplatz '+id;
    return {body,pose:technician(body,m,false,id==='A'?0x274658:0x996028)};
  });
  const filledStack=staticStock(g,m,true),foldedStack=staticStock(g,m,false);
  const crates=Array.from({length:9},(_,k)=>{
    const i=k-1,c=crate(m);mount(g,c.group);c.group.name='Faltkiste '+k;
    const cargo=Array.from({length:4},(_,j)=>{
      const part=mount(c.group,housingPart(m),j%2?.1:-.1,.04,j<2?.075:-.075);
      part.name='Gehäuse '+(j+1);part.scale.setScalar(.65);return part;
    });
    return {...c,cargo,i};
  });
  return elapsed=>{
    // Two clearly labelled cuts omit the intervening twelve-box runs.
    const round=elapsed<90?0:elapsed<105?1:2;
    const t=round===0?elapsed:58+(elapsed-(round===1?90:105))*.907;
    const bays=baysFor(round);
    const workers=line(t);
    // The operator has taken the last flat box when the new stock arrives.
    const pallets=exchange(48+(t-60.4)*1.2,round);
    filledStack.position.copy(pallets.full);foldedStack.position.copy(pallets.fresh);
    for(const c of crates){
      const i=c.i,u=t-finished(i),v=t-finished(i-2);
      let pos=bench(i),fold=1;
      if(u>=5.64)pos=dispatch(i).add(pallets[base(i)]);
      else if(u>=1.22)pos=route(i,t,bays).loaded;
      else if(i>=1&&v<15.23){
        const r=route(i-2,t,bays);
        pos=v<r.pick?supply(i-2).add(pallets[feed(i-2)]):r.fresh;
        fold=r.folded;
      }
      c.group.position.copy(pos);c.setFold(fold);
      c.cargo.forEach((p,j)=>p.visible=t>=2+i*batch+j*4.5);
    }
    staff.forEach(({body,pose},id)=>{
      const i=id+2*Math.floor((t-finished(id))/36);
      const u=t-finished(i),w=workers[id];
      if(u<.84||u>=15.65){
        body.position.set(home(id),0,.33);
        w.left.y+=w.over[0]*.05;w.right.y+=w.over[1]*.05;
        pose(w.left,w.right,w.focus,0,w.over,0,false,0,0);
        return;
      }
      const r=route(i,t,bays);
      body.position.set(r.px,0,r.pz+.41);
      const hold=r.a+r.b;
      const height=r.a>0?r.loaded.y+.296:r.fresh.y+.064+.232*r.folded;
      const squat=Math.min(.46,Math.max(0,1.02-height)*.75)*hold;
      const back=.11*hold*(1-ramp(height,.5,.88));
      body.position.z-=back;
      const corner=(i===1||i===2?0:1)*(ramp(u,5.02,5.32)-ramp(u,5.95,6.1));
      const grip=.301-.014*(ramp(u,5.22,5.52)-ramp(u,5.95,6.1));
      const hands=[-1,1].map(s=>V(s*.257,1.083,-.18).lerp(V(s*grip,height,reach-.455+back-.17*corner-r.close),hold));
      hands.forEach((v,j)=>v.x+=(j?1:-1)*.025*Math.sin(Math.PI*hold));
      pose(...hands,V(0,1.02,.23),0,[0,0],r.forward,false,squat,r.side);
    });
    const eye=V(3.2,4.15,5.4),target=V(0,1,-1.85);
    function shot(a,b,x,y){
      const f=ramp(t,a,b);eye.lerp(V(...x),f);target.lerp(V(...y),f);
    }
    shot(2,5,[1.34,3.55,4.22],[0,1,.28]);
    shot(12,16,[-3.45,5.4,6.42],[0,1,.86]);
    shot(22,25,[3.55,4.56,6.1],[.48,1,.88]);
    shot(30,34,[2.46,3.79,4.17],[.24,1,.3]);
    shot(35,39,[4.7,5.23,5.84],[.05,.86,1.12]);
    shot(48,52,[-3.5,5.85,6.2],[.4,.84,1.09]);
    shot(56,60,[-1.55,10.6,9.46],[-.48,.65,3.35]);
    shot(64,68,[.65,13.4,10.25],[-.38,.61,4.35]);
    shot(70,74,[-1.35,8.6,7.35],[-.5,.72,1.85]);
    shot(76,80,[-3.4,5.4,6.12],[-.58,1,.67]);
    if(round){
      eye.set(-.65,13.3,9.3);
      target.set(-.65,.65,3.8);
    }
    view.camera.copy(eye);view.target.copy(target);
    const active=Math.floor((t+2.5)/batch)%2?'B':'A',other=active==='A'?'B':'A';
    const action=(t+2.5)%18;
    const note=action<5.64?other+' palettiert':
      action<9?other+' holt eine Faltkiste':action<12.55?other+' bringt die Faltkiste zurück':action<14?other+' richtet die Kiste auf':other+' übernimmt gleich';
    if(round||t>=60.4&&t<76){
      const side=x=>x===-.65?'Mitte':x<-.65?'links':'rechts';
      const label=round&&t<60.4?'Zeitsprung · Wechsel '+(round+1):'Wechsel '+(round+1)+'/3';
      return label+' · Nachschub '+side(bays.fresh)+' · Abholung '+side(bays.full)+' · Nächster Stapel '+side(bays.empty);
    }
    return (active==='A'?'A (blau)':'B (ocker)')+' packt · '+note;
  };
}
