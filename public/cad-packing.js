import {Group} from './vendor/three.module.js';
import {crate,housingPart} from './cad-components.js';
import {V,mount,ramp,technician} from './cad-cart.js';
import {createLine} from './cad-pack-line.js';
import {createExchange} from './cad-exchange.js';

// Start in steady production. B has just closed the preceding batch.
// Four housings at 4.5 s each leave 18 s for the other operator's round.

const batch=18,reach=.642;
const home=i=>i%2===0?-.56:.56;
const bench=i=>V(home(i),.88,.562);
const finished=i=>15.5+i*batch;
const dispatch=i=>V((i+1)%2?.29:-.29,.157+.348*Math.floor(((i+1)%4)/2),-.22);
const supply=i=>V(0,.157+.104*(3-(i+1)%4),-.22);
const base=i=>i<3?'full':'empty';
const feed=i=>i<3?'empty':'fresh';
const travel=(t,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-a)/(b-a))),d=.16;
  return u<d?u*u/(2*d*(1-d)):u>1-d?1-(1-u)**2/(2*d*(1-d)):(u-d/2)/(1-d);
};

// Each operator backs out through the aisle on their own side of the table.
// Keep both hands on the handles. Lower only once aligned over the pallet.
function route(i,t){
  const u=t-finished(i),x=home(i),edge=Math.sign(x)*1.4;
  const out=dispatch(i),source=i<3?1.6:3.2;
  const keys=[
    [0,x,-.08],[1.1,x,-.08],[2,edge,-.08],[3.3,edge,1.39],
    [4.76,out.x,1.39],[5.16,out.x,1.788],[5.98,out.x,1.788],
    [6.4,out.x,1.39],[i<3?8:8.95,source,1.39],
    [i<3?8.4:9.35,source,1.788],[i<3?9.25:10.2,source,1.788],
    [i<3?9.65:10.6,source,1.39],[12.52,edge,1.39],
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
  const pick=i<3?8.73:9.68;
  const folded=ramp(u,12.55,13.85);
  const a=ramp(u,.45,.77)-ramp(u,5.64,5.96);
  const b=ramp(u,pick-.32,pick)-ramp(u,15.23,15.6);
  const loaded=V(px,.88+.165*ramp(u,.77,1.1)+(out.y-1.045)*ramp(u,5.16,5.64),pz+reach);
  const fresh=V(px,supply(i).y+(.98-supply(i).y)*ramp(u,pick,pick+.49)-.10*ramp(u,14.74,15.23),pz+reach);
  return {px,pz,side,forward,loaded,fresh,folded,pick,a,b};
}

export function createPacking(g,m,view){
  const line=createLine(g,m),exchange=createExchange(g,m);
  const staff=['A','B'].map(id=>{
    const body=mount(g,new Group());body.name='Packplatz '+id;
    return {body,pose:technician(body,m,false,id==='A'?0x274658:0x996028)};
  });
  const crates=Array.from({length:10},(_,k)=>{
    const i=k-1,c=crate(m);mount(g,c.group);c.group.name='Faltkiste '+k;
    const cargo=Array.from({length:4},(_,j)=>{
      const part=mount(c.group,housingPart(m),j%2?.1:-.1,.04,j<2?.075:-.075);
      part.name='Gehäuse '+(j+1);part.scale.setScalar(.65);return part;
    });
    return {...c,cargo,i};
  });
  return t=>{
    const workers=line(t);
    // C starts after B has placed crate four and taken the last flat box.
    const pallets=exchange(48+(t-60.4)*1.2);
    for(const c of crates){
      const i=c.i,u=t-finished(i),v=t-finished(i-2);
      let pos=bench(i),fold=1;
      if(u>=5.64)pos=dispatch(i).add(pallets[base(i)]);
      else if(u>=.77)pos=route(i,t).loaded;
      else if(i>=1&&v<15.23){
        const r=route(i-2,t);
        pos=v<r.pick?supply(i-2).add(pallets[feed(i-2)]):r.fresh;
        fold=r.folded;
      }
      c.group.position.copy(pos);c.setFold(fold);
      c.cargo.forEach((p,j)=>p.visible=t>=2+i*batch+j*4.5);
    }
    staff.forEach(({body,pose},id)=>{
      const i=id+2*Math.floor((t-finished(id))/36);
      const u=t-finished(i),w=workers[id];
      if(u<.45||u>=15.65){
        body.position.set(home(id),0,.33);
        w.left.y+=w.over[0]*.05;w.right.y+=w.over[1]*.05;
        pose(w.left,w.right,w.focus,0,w.over,0,false,0,0);
        return;
      }
      const r=route(i,t);
      body.position.set(r.px,0,r.pz+.41);
      const hold=r.a+r.b;
      const height=r.a>0?r.loaded.y+.296:r.fresh.y+.064+.232*r.folded;
      const squat=Math.min(.46,Math.max(0,1.02-height)*.75)*hold;
      const back=.11*hold*(1-ramp(height,.5,.88));
      body.position.z-=back;
      const corner=ramp(u,5.02,5.32)-ramp(u,5.95,6.1);
      const grip=.301-.014*(ramp(u,5.22,5.52)-ramp(u,5.95,6.1));
      const hands=[-1,1].map(s=>V(s*.257,1.083,-.18).lerp(V(s*grip,height,reach-.455+back-.17*corner),hold));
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
    shot(35,39,[4.7,5.23,5.84],[.75,.86,1.12]);
    shot(48,52,[-3.5,5.85,6.2],[.4,.84,1.09]);
    shot(57,61,[8.4,9.3,5.95],[1.22,.72,2.4]);
    shot(66,69,[10.7,10.45,5.8],[1.24,.61,3.84]);
    shot(70,74,[7.34,7.88,5.91],[1.22,.72,1.81]);
    shot(78,83,[2.6,4.68,5.7],[.46,1,.38]);
    view.camera.copy(eye);view.target.copy(target);
    const active=Math.floor((t+2.5)/batch)%2?'B':'A',other=active==='A'?'B':'A';
    const action=(t+2.5)%18;
    const note=t>=60.4&&t<64.57?'C liefert neue Faltkisten':t>=64.57&&t<69.58?'C holt die volle Palette ab':
      t>=69.58&&t<73.74?'C setzt die leere Palette um':action<5.64?other+' palettiert':
      action<9?other+' holt eine Faltkiste':action<12.55?other+' bringt die Faltkiste zurück':action<14?other+' richtet die Kiste auf':other+' übernimmt gleich';
    return (active==='A'?'A (blau)':'B (ocker)')+' packt · '+note;
  };
}
