(() => {
  'use strict';
  const canvas = document.getElementById('machine-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const root = document.querySelector('.machine-lab');
  root.querySelector('.machine-explorer').hidden = false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let machine = 'karina', yaw = -28, door = 0, targetDoor = 0, frame = 0;
  let focus = 0, pitch = .28, baseline = 0;
  let width = 700, height = 500, scale = 1, faces = [];
  const vacuum = root.querySelector('[data-spec="vacuum"]');
  vacuum.hidden = true;
  const features = {
    vacuum: vacuum.querySelector('p').textContent,
    workspace: 'Spannmittel und Werkzeuglänge begrenzen die nutzbare Werkstückgröße.',
    spindle: 'Drehzahl und Vorschub stimmen wir auf Werkzeug und Werkstoff ab.',
    tools: 'Der Wechsler setzt das nächste Werkzeug aus dem Magazin in die Spindel ein.',
    coolant: 'Die sichtbaren Düsen kühlen von außen. Bei innerer Zufuhr fließt Kühlschmierstoff durch das Werkzeug zur Schneide.'
  };
  const caption = document.getElementById('machine-caption-name');
  const modelName = document.getElementById('machine-model').textContent;
  const title = document.getElementById('machine-feature-title');
  const value = document.getElementById('machine-feature-value');
  const status = document.getElementById('machine-feature-copy');
  const instruction = status.textContent;
  const details = root.querySelectorAll('[data-detail]');
  const machines = root.querySelectorAll('[data-machine]');
  let selected = null;
  function info(key) {
    if (machine !== 'karina' && key === 'vacuum') key = 'workspace';
    root.querySelector('[data-detail="vacuum"]').hidden = machine !== 'karina';
    selected = key;
    targetDoor = key ? 1 : 0;
    details.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.detail === key)));
    root.querySelectorAll('[data-feature]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.feature === key)));
    // Keep the live readout and the static comparison on the same data.
    const active = root.querySelector('[data-machine][aria-pressed=true]');
    caption.textContent = active.querySelector('strong').textContent + ' / ' + modelName;
    title.hidden = value.hidden = !key;
    if (key) {
      const tools = key === 'tools';
      const spec = tools ? active : document.querySelector(`[data-spec="${key}"]`);
      title.textContent = spec.querySelector(tools ? '[data-changer]' : 'dt').textContent;
      value.textContent = spec.querySelector(tools ? '[data-capacity]' : 'dd').textContent;
    }
    status.textContent = key ? features[key] : instruction;
    draw();
    start();
  }
  function project(p) {
    const a = yaw * Math.PI / 180;
    const x = p[0]*Math.cos(a) + p[2]*Math.sin(a), z = -p[0]*Math.sin(a)+p[2]*Math.cos(a);
    return [width/2 + x*scale, baseline-(p[1]*Math.cos(pitch)-z*Math.sin(pitch))*scale, z*Math.cos(pitch)+p[1]*Math.sin(pitch)];
  }
  function box(x,y,z,w,h,d,color) {
    const v=[[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],[x,y,z+d],[x+w,y,z+d],[x+w,y+h,z+d],[x,y+h,z+d]];
    const orders=[[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]];
    const shades=[.65,1,.58,1.18,.8,.88];
    orders.forEach((o,i)=>{
      const points=o.map(j=>project(v[j]));
      const rgb=color.map(c=>Math.min(255,Math.round(c*shades[i])));
      faces.push({points, depth:points.reduce((a,p)=>a+p[2],0)/4, color:`rgb(${rgb.join(',')})`});
    });
  }
  function pane(vertices,color) {
    const points=vertices.map(project);
    faces.push({points,depth:points.reduce((sum,p)=>sum+p[2],0)/points.length,color});
  }
  function cylinder(x,y,z,r,h,color) {
    const n=12, bottom=[],top=[];
    for(let i=0;i<n;i++){const a=i*Math.PI*2/n;bottom.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r]);top.push([x+Math.cos(a)*r,y+h,z+Math.sin(a)*r]);}
    for(let i=0;i<n;i++){const j=(i+1)%n;const shade=.78+.2*Math.cos(i*Math.PI*2/n);pane([bottom[i],bottom[j],top[j],top[i]],`rgb(${color.map(c=>Math.round(c*shade)).join(',')})`);}
    pane(top,`rgb(${color.join(',')})`);
  }
  function model(machine,door,{box,pane,cylinder,hose,setDoorGroup=()=>{}}) {
    // Proportions traced from the two supplied photographs, not manufacturer CAD.
    // Red door frames belong to Karina; dark frames and blue-grey head to Katrina.
    const shell=[220,224,221], dark=[45,51,53], metal=[156,168,171];
    const accent=machine==='karina'?[188,32,39]:[65,76,82];
    const head=machine==='karina'?[191,35,39]:[65,76,82];
    // Cast base, levelling feet and white fixed splash apron.
    box(-127,12,-88,254,24,166,dark);
    [-111,106].forEach(x=>[-68,60].forEach(z=>{cylinder(x,5,z,7,7,metal);cylinder(x,0,z,10,4,dark);}));
    box(-123,35,-80,246,20,154,[68,77,79]);
    const apron=faces.length;
    box(-128,40,72,256,36,8,shell);
    faces.slice(apron).forEach(f=>{f.layer=.5;});
    box(-127,38,80,254,3,3,[29,34,36]);
    // Rear column and cabinet; seams, side ventilation and access panel fasteners.
    box(-119,56,-82,238,171,13,[204,209,205]);
    box(-30,54,-74,61,211,54,[91,104,108]);
    box(-125,76,-76,30,151,151,shell);box(95,76,-76,30,151,151,shell);
    box(-124,227,-75,248,13,150,shell);
    box(-120,239,-65,106,22,85,shell);
    box(94,86,-63,32,126,109,[207,213,209]);
    for(let y=113;y<180;y+=5)box(126,y,-45,1,1.5,64,[102,115,116]);
    for(let y of [92,205])for(let z of [-56,35])box(127,y,z,1,2,2,metal);
    // Telescoping axis covers, saddle and finely slotted worktable.
    box(-91,64,-54,182,13,105,[92,101,104]);
    for(let i=0;i<8;i++)box(-89,77+i*.75,-54+i*8,178,1.4,8,[144+i*5,153+i*4,157+i*3]);
    box(-77,80,-17,154,11,70,[104,117,121]);
    box(-83,91,-22,166,9,76,[185,195,197]);
    // T-slots run across the table in X, not front-to-back.
    for(let z=-16;z<54;z+=14){box(-83,100,z,166,.7,2.3,[44,54,58]);box(-83,100,z+2.3,166,.7,.7,[222,227,228]);}
    for(let x=-78;x<84;x+=14)box(x,92,54,1,6,.6,[91,108,113]);
    if(machine==='karina'){
      // Low, layered fixture on the T-slot table. The spindle ends at y=114.
      // Leave clearance to the rear way cover and the moving doors.
      const start=faces.length,alloy=[186,196,196],rim=[204,211,211];
      box(-76,100.7,-11,152,3,62,[122,136,140]);
      box(-76,103.7,-11,152,.35,62,dark);
      box(-76,104.05,-11,152,3.8,62,alloy);
      box(-71,107.85,-8,142,1,56,[67,84,89]);
      for(const x of [-76,71])box(x,107.85,-11,5,1.9,62,rim);
      for(const z of [-11,48])box(-71,107.85,z,142,1.9,3,rim);
      const topStart=faces.length;
      // Square sealing grid with a thin web between adjacent grooves.
      for(let x=-69;x<=69;x+=3)box(x-.29,108.85,-8,.58,.9,56,rim);
      for(let z=-7;z<=47;z+=3)box(-71,108.85,z-.29,142,.88,.58,alloy);
      for(const x of [-73.5,73.5])for(const z of [-6,11,29,46]){
        cylinder(x,109.75,z,1.7,.12,dark);
        cylinder(x,109.87,z,1.08,.12,metal);
      }
      for(const z of [-5,20,45])cylinder(0,109.75,z,1.3,.12,dark);
      // The fallback sorts broad faces by their centres. Keep the top grid
      // together so its rear half stays visible against the table.
      faces.slice(start,topStart).forEach(f=>{f.layer=.2;});
      faces.slice(topStart).forEach(f=>{f.layer=.3;});
      hose([[10,106,51],[10,106,56],[11,105,60],[15,100,64],[22,92,67],[30,79,68],[34,62,68],[35,54,65]]);
    }
    // Peaked stainless front way cover and drainage channels below the saddle.
    for(let i=0;i<6;i++){
      const z=25+i*8,y=54-i*2;
      pane([[-49,y,z],[0,y+5,z],[0,y+3,z+8],[-49,y-2,z+8]],'#b9c3c5');
      pane([[0,y+5,z],[49,y,z],[49,y-2,z+8],[0,y+3,z+8]],'#929fa3');
    }
    // Vertical guideway cover and exposed characteristic narrow spindle head.
    for(let y=105;y<232;y+=6)box(-26,y,-18,52,3,5,[60,69,73]);
    const spindleStart=faces.length;
    box(-23,156,-12,46,94,43,head);
    box(-18,250,-15,36,47,40,head);
    box(18,254,-24,16,31,25,dark);
    for(let y=257;y<283;y+=4)box(34,y,-21,1,1,20,[111,121,123]);
    box(-14,184,32,28,25,2,[188,194,190]);
    box(-10,187,35,20,18,1,[108,119,121]);
    cylinder(0,144,9,17,12,[138,152,157]);
    cylinder(0,131,9,12,13,[62,73,79]);
    cylinder(0,124,9,8,7,[187,199,201]);
    cylinder(0,114,9,4,10,[113,130,139]);
    for(let y=115;y<124;y+=2)cylinder(0,y,9,4.2,.7,[209,217,219]);
    faces.slice(spindleStart).forEach(f=>{f.layer=.5;});
    // User-confirmed tool changer types, illustrated with simplified pocket geometry.
    if(machine==='karina'){
      cylinder(-62,178,7,35,25,[221,222,211]); cylinder(-62,177,7,33,2,dark);
      for(let i=0;i<22;i++){const a=i*Math.PI*2/22;const tx=-62+28*Math.cos(a),tz=7+28*Math.sin(a);cylinder(tx,170,tz,3.5,8,dark);cylinder(tx,163-(i%3)*2,tz,1.6,7+(i%3)*2,metal);}
    }else{
      // Reference interior: enclosed changer left of spindle, rounded lower-left shell.
      // Only the visible housing and transfer area are modelled, not an exposed wheel.
      const outline=[[-94,224],[-39,224],[-39,166],[-63,164],[-77,167],[-86,176],[-92,191]];
      const front=outline.map(([x,y])=>[x,y,20]);
      const back=outline.map(([x,y])=>[x,y,-35]);
      pane(back,'#bbbeb5');pane(front,'#dedfd2');
      outline.forEach((_,i)=>{const j=(i+1)%outline.length;pane([back[i],back[j],front[j],front[i]],i>3?'#c7cbbf':'#e8e9dd');});
      // Narrow inspection/transfer aperture with metal surround, near spindle side.
      box(-60,181,21,17,32,1,[134,143,139]);
      box(-58,183,23,13,28,1,[36,42,42]);
      for(const x of [-59,-45])for(const y of [182,211])box(x,y,24,1.4,1.4,1,metal);
      box(-77,160,-2,27,6,18,[46,54,55]);
      box(-54,157,9,29,5,8,[93,104,105]);
      cylinder(-36,151,13,4,7,metal);
      cylinder(-28,153,13,3,5,dark);
    }
    // Articulated coolant nozzles, steel end tips and conduit behind head.
    for(let side of [-1,1])for(let i=0;i<6;i++)cylinder(side*(17+i*1.1),147-i*2,17+i*1.7,2.2,2.4,[43,85,122]);
    cylinder(-24,133,26,1.7,3,[196,156,62]);cylinder(24,133,26,1.7,3,[196,156,62]);
    // Front-mounted sliding doors travel outside the fixed side panels.
    box(-98,224,77,196,5,6,metal);box(-98,74,77,196,4,6,metal);
    const doorFaceStart=faces.length;
    [-1,1].forEach(side=>{
      setDoorGroup(side);
      const opening=door*(machine==='karina'?79:67);
      const x=side===-1?-94-opening:opening;
      box(x,78,79,94,9,6,accent);box(x,215,79,94,12,6,accent);
      // Deep pressed-sheet bevels around the tall inset glazing, visible in supplied listings.
      const ac='rgb('+accent.join(',')+')';
      pane([[x,78,87],[x+94,78,87],[x+81,101,92],[x+14,101,92]],ac);
      pane([[x,78,87],[x+14,101,92],[x+14,214,92],[x,227,87]],ac);
      pane([[x+94,78,87],[x+94,227,87],[x+81,214,92],[x+81,101,92]],ac);
      box(x+13,101,92,2,113,1,[29,33,34]);box(x+80,101,92,2,113,1,[29,33,34]);
      box(x,87,79,10,128,6,accent);box(x+84,87,79,10,128,6,accent);
      // Muted glazing remains translucent, allowing depth and the spindle behind it.
      pane([[x+10,87,82],[x+84,87,82],[x+84,215,82],[x+10,215,82]],'rgba(166,193,198,.22)');
      box(x+10,87,85,2,128,1,metal);box(x+82,87,85,2,128,1,metal);
      box(x+12,211,85,70,2,1,[228,233,232]);
      const hx=x+(side===-1?83:9);
      box(hx,119,87,3,5,7,metal);box(hx,176,87,3,5,7,metal);box(hx,111,93,3,77,3,[24,28,29]);
      for(let xx of [x+5,x+89])for(let yy of [82,221])cylinder(xx,yy,86,1,1,metal);
    });
    setDoorGroup(0);
    // The doors are entirely in front of the enclosure (z >= 79; wall ends at 75).
    // Render them as a front assembly: mean-depth sorting alone lets large side-wall
    // faces incorrectly cover the opened door frames. Preserve depth order within it.
    faces.slice(doorFaceStart).forEach(face=>{face.layer=1;});
    // Controller support, console chassis, screen bezel, soft keys and keyboard.
    box(116,12,30,51,7,30,dark);box(145,19,39,9,74,12,dark);
    box(137,80,32,27,8,16,metal);box(135,72,36,53,139,15,metal);
    box(138,89,52,42,119,2,[191,200,199]);
    box(140,165,55,38,39,2,[48,58,63]);box(144,169,58,30,30,1,[28,91,124]);
    box(147,194,60,17,2,.5,[212,187,68]);
    for(let y=174;y<190;y+=4)box(147,y,60,21,1,.5,[119,184,195]);
    // Photo-based iTNC panel: separate screen softkeys, alphanumeric and numeric banks.
    const key=(x,y,w=2.1,h=1.7,color=[34,40,43])=>{
      box(x,y,56,w,h,1,color);
      box(x+w*.25,y+h*.47,57.1,w*.48,.22,.15,[221,225,221]);
    };
    for(let n=0;n<8;n++)key(142+n*4.3,160,2.5,2,[209,214,207]);
    for(let n=0;n<6;n++)key(176,173+n*4.2,1.5,2,[209,214,207]);
    box(138,155,55,42,.5,1,[90,101,101]);
    for(let row=0;row<6;row++)for(let col=0;col<13;col++)key(140+col*2.15+(row%2)*.35,150-row*2.6,1.75,1.8);
    // Amber axis/function column and distinct numeric keypad at right.
    for(let row=0;row<6;row++){
      key(170,150-row*2.6,1.8,1.8,[222,156,34]);
      for(let col=0;col<3;col++)key(172.5+col*2.3,150-row*2.6,1.8,1.8);
    }
    for(let row=0;row<2;row++)for(let col=0;col<3;col++)key(146+col*2.6,128-row*2.8);
    for(let row=0;row<2;row++)for(let col=0;col<5;col++)key(158+col*2.5,128-row*2.8,1.8,1.8,[188,195,190]);
    for(let row=0;row<2;row++)for(let col=0;col<10;col++)key(145+col*2.5,118-row*2.8);
    for(const y of [127,117]){
      const ring=[];for(let i=0;i<20;i++){const a=i*Math.PI/10;ring.push([141+2*Math.cos(a),y+2*Math.sin(a),58]);}pane(ring,'#303839');
      box(140.8,y,58.2,.4,1.6,.2,[210,216,212]);
    }
    box(138,110,55,42,.6,1,[91,100,98]);
    box(140,99,56,7,8,1,[230,190,38]);
    const stop=[];for(let i=0;i<20;i++){const a=i*Math.PI/10;stop.push([143.5+2.8*Math.cos(a),103+2.8*Math.sin(a),59]);}pane(stop,'#d4262e');
    for(let row=0;row<3;row++)for(let col=0;col<3;col++)key(151+col*2.8,105-row*2.7);
    for(let row=0;row<2;row++)for(let col=0;col<7;col++)key(161+col*2.4,106-row*4,1.8,2.7);
    for(let n=0;n<4;n++)key(150+n*6,91,4,4,[[24,150,103],[205,40,43],[53,63,65],[31,103,194]][n]);
    box(138,86,55,42,3,2,[181,32,39]);
    // Full-height black side handle and mounting lugs.
    box(182,94,48,5,4,8,dark);box(182,184,48,5,4,8,dark);box(186,94,54,2.5,94,3,dark);
    // Karina's conveyor is clearly visible in the supplied photograph.
    {
      box(-163,16,-30,36,17,48,dark);
      for(let i=0;i<8;i++){box(-161-i*5,28+i*7,-26,12,7,39,[57,66,70]);box(-161-i*5,35+i*7,-26,2,2,39,metal);}
      box(-201,79,-27,34,8,42,dark);box(-204,61,-27,7,24,42,dark);
      cylinder(-167,5,-11,5,11,metal);
    }
    // Roof signal lamp and fasteners complete the visible enclosure assembly.
    cylinder(89,240,35,2,10,dark);cylinder(89,250,35,4,4,[219,175,40]);cylinder(89,254,35,4,2,dark);
  }
  function hose(path){
    const points=path.map(project);
    faces.push({points,layer:.4,depth:0,hose:true});
  }
  function drawFallback(){
    ctx.clearRect(0,0,width,height);
    ctx.save();ctx.translate(width/2,height*.81);ctx.scale(1,.22);
    const shadow=ctx.createRadialGradient(0,0,5,0,0,150*scale);shadow.addColorStop(0,'#182c2740');shadow.addColorStop(1,'#182c2700');ctx.fillStyle=shadow;ctx.fillRect(-200*scale,-200*scale,400*scale,400*scale);ctx.restore();
    // Ground datum: deliberately schematic rather than a dimensional CAD drawing.
    ctx.strokeStyle='#899c8d24';ctx.lineWidth=1;
    for(let i=-200;i<=200;i+=40){const a=project([i,0,-130]),b=project([i,0,140]),c=project([-200,0,i*.65]),d=project([200,0,i*.65]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.moveTo(c[0],c[1]);ctx.lineTo(d[0],d[1]);ctx.stroke();}
    faces=[];
    model(machine,door,{box,pane,cylinder,hose});
    faces.sort((a,b)=>(a.layer||0)-(b.layer||0)||a.depth-b.depth).forEach(f=>{
      ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
      if(f.hose){
        ctx.strokeStyle='#3b474a';ctx.lineWidth=2.3*scale;ctx.stroke();
        ctx.strokeStyle='#b8bca9';ctx.lineWidth=1.3*scale;ctx.stroke();
        return;
      }
      ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle='#243c2c20';ctx.lineWidth=.6;ctx.stroke();
    });
  }
  let stage=canvas,render3d=null;
  function draw(){
    if(!width||!height)return;
    const wide=Math.min(width/490,height/390);
    scale=wide+(Math.min(width/185,height/139)-wide)*focus;
    yaw=-28*(1-focus);
    pitch=.28+.29*focus;
    const tableHeight=109*Math.cos(pitch)-20*Math.sin(pitch);
    baseline=height*.79+focus*(tableHeight*scale-height*.22);
    if(render3d) render3d(machine,door,yaw,width,height,scale,pitch,baseline);
    else drawFallback();
    const pins={workspace:[0,101,25],spindle:[0,143,20],tools:[-65,181,30],coolant:[24,134,30],vacuum:[-48,110,40]};
    root.querySelectorAll('.machine-hotspots button').forEach(b=>{
      let point;
      if(b.dataset.door==='open'){b.hidden=Boolean(targetDoor);point=[0,150,95];}
      else if(b.dataset.door==='close'){b.hidden=!targetDoor;point=[-125,155,95];}
      else{
        const key=b.dataset.feature;
        b.hidden=!targetDoor || (key==='vacuum' ? machine!=='karina' : selected==='vacuum'||focus>.2);
        point=pins[key];
      }
      const [x,y]=project(point);
      let dx=0,dy=0;
      // Preserve the worktable marker. Fan the two closely spaced
      // spindle and nozzle labels out from their actual projected anchors.
      if(b.dataset.feature==='spindle')dy=-Math.max(0,49-39*scale);
      if(b.dataset.feature==='coolant')dx=Math.max(0,49-17*scale);
      if(b.dataset.feature==='tools')dy=-Math.max(0,40-54*scale);
      if(b.dataset.feature==='vacuum'){
        dx=-Math.max(0,58-49*scale);
        dy=42+5*scale;
      }
      if(b.dataset.door==='close' && (selected==='vacuum'||focus>.2)){
        dx=width-32-x;dy=32-y;
      }
      b.style.left=(x+dx)+'px';b.style.top=(y+dy)+'px';
      b.style.setProperty('--pin-length',Math.max(0,Math.hypot(dx,dy)-14)+'px');
      b.style.setProperty('--pin-angle',Math.atan2(-dy,-dx)+'rad');
    });
  }

  function animate() {
    frame=0;
    const targetFocus=selected==='vacuum'?1:0;
    if(reduced.matches){focus=targetFocus;door=targetDoor;}
    else{
      door+=(targetDoor-door)*.14;
      if(!targetFocus||door>.7)focus+=(targetFocus-focus)*.15;
      if(Math.abs(focus-targetFocus)<.002)focus=targetFocus;
      if(Math.abs(door-targetDoor)<.003)door=targetDoor;
    }
    draw();
    if(focus!==targetFocus||door!==targetDoor)frame=requestAnimationFrame(animate);
  }
  function start(){if(!frame)frame=requestAnimationFrame(animate);}
  machines.forEach(button=>{
    button.disabled=false;
    button.setAttribute('aria-pressed',String(button.dataset.machine===machine));
    button.addEventListener('click',()=>{
      machine=button.dataset.machine;
      if(machine!=='karina')focus=0;
      machines.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
      info(selected);
    });
  });
  details.forEach(button=>{
    const key=button.dataset.detail;
    button.addEventListener('click',event=>{
      info(button.getAttribute('aria-pressed')==='true'?null:key);
      if(event.detail && selected==='vacuum' && stage.getBoundingClientRect().top<80){
        stage.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
      }
    });
  });
  root.querySelectorAll('[data-feature]').forEach(b=>b.addEventListener('click',()=>{
    const key=b.dataset.feature;
    info(key==='vacuum'&&selected===key?'workspace':key);
  }));
  root.querySelectorAll('[data-door]').forEach(button=>button.addEventListener('click',()=>{
    const open=button.dataset.door==='open';
    if(open)focus=0;
    info(open?'workspace':null);
    root.querySelector(open?'[data-feature="workspace"]':'[data-door="open"]').focus({preventScroll:true});
  }));
  function resize(){
    const r=stage.getBoundingClientRect();
    width=r.width;height=r.height;
    if(!render3d){
      const dpr=Math.min(window.devicePixelRatio||1,2);
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    draw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);resize();info(null);
  // Keep the interactive canvas available until WebGL has drawn its first frame.
  function swap(next,render){
    observer.unobserve(stage);
    stage.replaceWith(next);stage=next;render3d=render;
    observer.observe(stage);resize();
  }
  if(window.WebGL2RenderingContext){
    import('./machine-renderer.js?v=vakuum').then(({machineRenderer})=>{
      const display=canvas.cloneNode(false);
      const render=machineRenderer(display,model);
      if(!render)return;
      render(machine,door,yaw,width,height,scale,pitch,baseline);
      display.addEventListener('webglcontextlost',()=>swap(canvas,null),{once:true});
      swap(display,render);
    }).catch(()=>{ /* The original 2D view remains usable without WebGL. */ });
  }
})();
