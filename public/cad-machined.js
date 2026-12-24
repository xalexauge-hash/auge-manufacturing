import * as T from './vendor/three.module.js';
import {box,fastener,chamferBox} from './cad-components.js';

// Common drawing for the CNC finish passes, the bench and the conveyor.
// The flat blank is machined in X/Z, with its bottom face at y=0.
const plate={half:.215,depth:.016,r:.022,halfSpan:.033,offset:.062,front:.127};
const bracket={half:.114,depth:.018,r:.016,halfSpan:.029,offset:.062,front:.031};
const stock=new Map();

function profile(spec){
  if(stock.has(spec))return stock.get(spec);
  const s=new T.Shape(),plateJob=spec===plate;
  // Relieve corners around the fixture bolts. On the bracket the shoulder
  // narrows toward the optical head, clear of the carton path.
  const contour=plateJob?
    [[-.215,-.139],[-.174,-.18],[.174,-.18],[.215,-.139],[.215,.139],[.174,.18],[-.174,.18],[-.215,.139]]:
    [[-.114,-.106],[.114,-.106],[.114,.033],[.049,.101],[-.049,.101],[-.114,.033]];
  contour.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  const hole=(x,z,r)=>{const a=new T.Path();a.absarc(x,-z,r,0,Math.PI*2,true);s.holes.push(a);};
  for(const side of [-1,1]){
    if(plateJob){
      for(const z of [-.075,.075])hole(side*.105,z,.0142);
      for(const z of [-.12,.12])hole(side*.158,z,.01);
    }else{
      hole(side*.024,-.071,.006);
      hole(side*.091,.084,.007);
    }
    const p=new T.Path(),{r,halfSpan:h,offset,front}=spec;
    const x=side*offset,y=-front;
    if(plateJob){
      p.absarc(x+h,y,r,-Math.PI/2,Math.PI/2);
      p.absarc(x-h,y,r,Math.PI/2,Math.PI*1.5);
    }else{
      p.absarc(x,y+h,r,0,Math.PI);
      p.absarc(x,y-h,r,Math.PI,Math.PI*2);
    }
    p.closePath();s.holes.push(p);
  }
  const geo=new T.ExtrudeGeometry(s,{depth:spec.depth-.0016,bevelThickness:.0008,
    bevelSize:.0008,bevelSegments:2,curveSegments:16});
  geo.rotateX(-Math.PI/2);geo.translate(0,.0008,0);
  stock.set(spec,geo);return geo;
}

function component(parent,m,spec){
  const g=new T.Group();parent.add(g);
  const item=new T.Mesh(profile(spec),m.satin);
  item.castShadow=item.receiveShadow=true;g.add(item);
  const wide=spec===plate;
  const color=wide?m.red:m.amber;
  for(let i=0;i<3;i++){
    const x=wide?-.156+i*.017:-.015+i*.015;
    box(g,color,x,spec.depth+.00018,wide?.154:.086,.009,.00035,wide?.029:.022);
  }
  return g;
}

export function fixturePlate(parent,m){
  const g=component(parent,m,plate);g.position.y=.025;
  for(const x of [-.158,.158])for(const z of [-.12,.12])fastener(g,m,x,.016,z,.012);
  return g;
}

export function sensorBracket(parent,m,x){
  const g=component(parent,m,bracket);
  g.userData.bracket=true;
  g.rotation.x=Math.PI/2;g.position.set(x,1.635,.419);
  for(const side of [-1,1]){
    fastener(g,m,side*.062,.019,.02,.016);
    fastener(g,m,side*.024,.019,-.071,.007);
  }
  // Body faces inwards across the conveyor. The backplate bolts into the T-slot.
  chamferBox(parent,m.amber,x,1.71,.387,.069,.069,.064,.005);
  box(parent,m.dark,x,1.711,.353,.048,.045,.006);
  box(parent,m.green,x,1.735,.391,.021,.022,.018);
  return g;
}

export function millSetup(table,m,inspection){
  const spec=inspection?plate:bracket;
  const g=new T.Group();table.add(g);
  // Center the working slot over the middle of the axis travel. Through
  // slots are clear underneath; the parallels support the outside rails.
  const z=.09-spec.front;
  chamferBox(g,m.navy,0,1.034,z,spec.half*2+.178,.054,inspection?.39:.245,.007);
  const work=component(g,m,spec);
  work.position.set(0,1.107,z);
  for(const sign of [-1,1]){
    chamferBox(g,m.satin,sign*(spec.half-.019),1.084,z,.032,.046,inspection?.24:.174,.002);
    const jawZ=z+(inspection?0:.034);
    chamferBox(g,m.steel,sign*(spec.half+.038),1.087,jawZ,.076,.052,inspection?.222:.118,.003);
    for(const dir of [-1,1])fastener(g,m,sign*(spec.half+.045),1.114,jawZ+dir*(inspection?.079:.032),.009);
  }
  return {group:g,pass(side,t){
    // Offset the cutter centre from the finished wall by its cutting radius.
    const r=spec.r-.0008-.0127,h=spec.halfSpan;
    const a=2*h,b=Math.PI*r;
    const d=t*2*(a+b);
    let u,v;
    if(d<a){u=d-h;v=r;}
    else if(d<a+b){const theta=(d-a)/r;u=h+r*Math.sin(theta);v=r*Math.cos(theta);}
    else if(d<2*a+b){u=h-(d-a-b);v=-r;}
    else{const theta=(d-2*a-b)/r;u=-h-r*Math.sin(theta);v=-r*Math.cos(theta);}
    return [side*spec.offset+(inspection?u:v),inspection?v:u];
  }};
}
