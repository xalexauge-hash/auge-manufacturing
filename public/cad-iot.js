import * as T from './vendor/three.module.js';
import {box,chamferBox,fastener} from './cad-components.js';
import {mount,rod,V} from './cad-cart.js';

function silkscreen(group){
  const c=document.createElement('canvas');
  c.width=1536;c.height=960;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#09493f';ctx.fillRect(0,0,c.width,c.height);
  // Copper tracks under solder mask, in the same grid as the IC pins.
  for(let i=0;i<16;i++){
    const y=298+i*20,x=776+11*i;
    ctx.fillStyle=i%3?'#1a6753':'#27745c';
    ctx.fillRect(600,y,x-600,5);ctx.fillRect(x,y,5,701+i*7-y);
    ctx.fillRect(x,701+i*7,1220-x,5);
    ctx.fillRect(230,y,155,5);ctx.fillRect(230-i*9,y,5,810-y);
    ctx.fillRect(230-i*9,y,i*9+5,5);
    ctx.fillStyle='#c2ae70';ctx.fillRect(x-2,701+i*7-2,9,9);
    ctx.fillRect(228-i*9,y-2,9,9);
  }
  ctx.fillStyle='#e3f3ed';ctx.font='bold 54px Arial';
  ctx.fillText('AUGÉ',66,90);ctx.fillRect(235,50,5,44);
  ctx.font='bold 33px monospace';ctx.fillText('IoT   /   HUBSTEUERUNG',266,84);
  ctx.fillStyle='#a7d6c6';ctx.font='bold 24px monospace';
  for(const [text,x,y] of [['24 V',125,650],['CAN',442,650],['MOTOR',733,650],['SENSOR',1032,650],
    ['MCU',456,262],['RF',913,216],['PWR',1374,219],['LINK',1374,391],['HUB',1374,563],['REV 01',1280,874]])
    ctx.fillText(text,x,y);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const surface=new T.Mesh(new T.PlaneGeometry(.31,.194),new T.MeshStandardMaterial({map:texture,roughness:.48,metalness:.14}));
  surface.position.z=.0006;group.add(surface);
}

export function createCartController(cart,m,batch){
  const panel=mount(cart,new T.Group(),-.09,.61,.504);
  // Fixed side bracket outside the four travelling shelf uprights.
  for(const y of [-.08,.08]){
    box(panel,m.satin,-.192,y,-.041,.36,.027,.014);
    box(panel,m.steel,-.364,y,-.061,.026,.034,.039);
    fastener(panel,m,-.364,y,-.033,.008,'z');
  }
  chamferBox(panel,m.navy,0,0,-.02,.37,.254,.038,.012);
  for(const s of [-1,1]){
    chamferBox(panel,m.steel,s*.176,0,.017,.016,.25,.058,.004);
    chamferBox(panel,m.steel,0,s*.117,.017,.343,.018,.058,.004);
    for(const sy of [-1,1]){
      fastener(panel,m,s*.174,sy*.112,.05,.006,'z');
      fastener(panel,m,s*.149,sy*.091,.002,.003,'z');
    }
  }
  box(panel,m.crate,0,0,-.002,.311,.195,.005);
  silkscreen(panel);
  const clear=m.glass.clone();clear.opacity=.1;clear.depthWrite=false;
  const cover=chamferBox(panel,clear,0,0,.047,.36,.243,.004,.0015);
  cover.castShadow=false;cover.receiveShadow=false;
  // Quad flat package with 64 gull-wing leads.
  const cx=-.052,cy=.006;
  chamferBox(panel,m.black,cx,cy,.006,.052,.052,.009,.002);
  for(const s of [-1,1])for(let i=0;i<16;i++){
    const q=(i-7.5)*.003;
    box(panel,m.bright,cx+s*.029,cy+q,.003,.008,.0013,.003);
    box(panel,m.bright,cx+q,cy+s*.029,.003,.0013,.008,.003);
  }
  box(panel,m.satin,cx-.019,cy+.019,.0106,.004,.004,.0005);
  box(panel,m.steel,cx,cy,.0106,.025,.004,.0005);
  chamferBox(panel,m.satin,.046,.023,.009,.069,.049,.016,.002);
  for(const s of [-1,1])for(let i=0;i<11;i++)
    box(panel,m.brass,.046+s*.036,.003+i*.004,.002,.006,.002,.003);
  for(let i=0;i<8;i++){
    box(panel,m.brass,.016+i*.008,.061,.001,.002,.019,.0007);
    box(panel,m.brass,.02+i*.008,i%2?.052:.07,.001,.01,.002,.0007);
  }
  for(const x of [-.128,-.104]){
    rod(panel,m.black,V(x,.03,.002),V(x,.03,.027),.011);
    rod(panel,m.satin,V(x,.03,.027),V(x,.03,.028),.01);
    for(const a of [-1,1])box(panel,m.dark,x,.03,.0284,.014,.001,.001).rotation.z=a*.785;
  }
  for(let i=0;i<7;i++)for(const x of [-.123,-.107,.018,.037,.056,.075]){
    const y=-.033+i*.004;
    box(panel,m.bright,x,y,.002,.01,.0025,.002);
    box(panel,i%3?m.dark:m.brass,x,y,.003,.006,.0026,.0024);
  }
  for(const x of [-.122,-.061,0,.061]){
    chamferBox(panel,m.crate,x,-.062,.012,.05,.029,.022,.002);
    for(let i=-1;i<=1;i++){
      const u=x+i*.015;
      fastener(panel,m,u,-.061,.024,.004,'z');
      box(panel,m.black,u,-.073,.024,.007,.004,.002);
    }
    rod(panel,m.brass,V(x,-.139,.018),V(x,-.126,.018),.011);
    rod(panel,m.dark,V(x,-.151,.018),V(x,-.139,.018),.009);
    for(const s of [-1,1])rod(panel,s>0?m.amber:m.red,V(x+s*.014,-.076,.016),V(x+s*.003,-.112,.018),.0025);
    const path=new T.CatmullRomCurve3([
      V(x,-.151,.018),V(x,-.18,.018),V(x*.46,-.221,.015),V(x*.46,-.38,.009),V(x*.46,-.431,-.065)
    ]);
    const wire=new T.Mesh(new T.TubeGeometry(path,27,.005,8,false),m.rubber);
    wire.castShadow=true;panel.add(wire);
  }
  for(const y of [-.271,-.354])box(panel,m.steel,-.015,y,.01,.117,.012,.018);
  box(panel,m.navy,-.016,-.41,-.034,.137,.063,.065);
  rod(panel,m.brass,V(.109,.123,.01),V(.109,.15,.01),.011);
  rod(panel,m.black,V(.109,.148,.01),V(.109,.286,.01),.01,.006);
  for(let i=0;i<5;i++)rod(panel,m.rubber,V(.109,.15+i*.007,.01),V(.109,.154+i*.007,.01),.012);
  const power=new T.MeshBasicMaterial({color:0x57ff95});
  const active=new T.MeshBasicMaterial({color:0xffae22});
  const linked=new T.MeshBasicMaterial({color:0x59ddff});
  const leds=[.055,.02,-.015].map(y=>{
    box(panel,m.black,.11,y,.006,.023,.023,.01);
    const led=box(panel,m.dark,.11,y,.013,.014,.014,.007);
    led.userData.dynamic=true;return led;
  });
  leds[0].material=power;
  batch(panel);
  return ({lift,approach,extension})=>{
    const moving=Math.abs(lift-Math.round(lift))>1e-5;
    leds[1].material=approach===1?linked:m.dark;
    leds[2].material=moving?active:m.dark;
    panel.userData.status=moving?'lift':extension>0?'transfer':'standby';
  };
}
