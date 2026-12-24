import {lineInfo,textState} from './cad-flow.js';
import {pressInfo} from './cad-press.js';
import {doseInfo} from './cad-dose.js';
import {cartState,lineCycle,CART_DURATION,LINE_DURATION,MANUAL_PACK_DURATION,PACK_DEPLOYMENT} from './cad-timeline.js';

// Keep the project descriptions and timelines available if the renderer fails to load.
const {createCadExperience}=await import('./cad-scenes.js').catch(error=>{
  console.warn('3D-Modul nicht verfügbar',error);
  return {};
});
  const inspectionStages = [
    ['Bohrbild von Hand prüfen','Ein Mitarbeiter bringt vier Tabletts mit je vier Gehäusen. Sein Kollege prüft jedes Bohrbild unter der Lupe und protokolliert das Ergebnis auf Papier und am PC.','Die doppelte Erfassung lässt sich vermeiden.'],
    ['Tabletts auf Greifhöhe bringen','Ein Mikrocontroller im IoT-Wagen steuert den Teleskophub. Nach jeder Prüfung hebt er den Stapel um eine Ebene an.','Die Prüfzelle zieht alle vier Tabletts auf derselben Höhe ein.'],
    ['Griffflächen festlegen','Die Backen greifen das Gehäuse außen. Die Aufnahme richtet es zur Kamera aus.','Die Bohrungen bleiben im Sichtfeld.'],
    ['Prüfaufnahme fräsen','Die Aufnahme erhält zwei Freistellungen und vier Passbohrungen. Roboter, Kamera und Steuerung sind Zukaufteile.','Die rot markierte Aufnahme passt unter die Kamera.'],
    ['Prüfzelle montieren','Wir montieren Greifer, Aufnahme und Kamerahalterung und verbinden den Roboter mit der Steuerung.','Die Zelle ist bereit für das Musterteil.'],
    ['Kamera ausrichten','Beim ersten Probelauf liegt das Merkmal außerhalb des Bilds. Das Gehäuse bleibt gespannt, bis die neu ausgerichtete Kamera es erfasst.','Der Roboter legt das geprüfte Muster ab.'],
    ['Prüfzelle vor Ort aufbauen','Prüftisch, Kameraportal, Roboter und Steuerung reisen getrennt zum Kunden. Nach dem Aufbau folgt ein Test mit Musterteilen.','Die Anlage ist für Abnahme und Einweisung vorbereitet.']
  ];
  const parts = {
    gripper:['Greiferbacken','Form und Gewicht des Gehäuses bestimmen die nötigen Kontaktflächen.'],
    fixture:['Lage zur Kamera','Die Aufnahme positioniert jedes Gehäuse anhand derselben Bezugspunkte.'],
    sensor:['Kameraprüfung','Die Kamera prüft das Bohrbild, sobald das Gehäuse ruhig in der Aufnahme sitzt.'],
    software:['Zuordnung der Prüfergebnisse','Die Steuerung ordnet jedes Ergebnis einem Tablett und einer Position zu.']
  };
  const packagingStages = [
    ['Kisten von Hand packen','Alle 4,5 Sekunden kommt ein Gehäuse an. A und B wechseln nach vier Teilen, stellen volle Kisten auf die Palette und richten neue auf. C liefert Faltkisten und holt zwölf volle Kisten ab.','Drei Stellplätze wechseln ihre Funktion. Die letzten beiden Wechsel sind zeitlich gerafft.'],
    ['Förderwege planen','Unten fahren Faltkisten zum Aufrichtroboter, oben offene Kisten in Gegenrichtung zur Befüllung und Palettierung.','Drei Roboterstationen teilen sich zwei Förderebenen.'],
    ['Übergaben festlegen','Greifer und Anschläge richten sich nach den Maßen der Kisten. Für das Stapeln zählen Traglast und Lagenbild.','Die Greifer erreichen ihre Übergabepunkte.'],
    ['Sensorhalter fräsen','Jeder gelb markierte Halter erhält zwei Langlöcher. Roboter, Sensoren und Antriebe sind Zukaufteile.','Die Sensorhöhe am Band ist einstellbar.'],
    ['Roboter anschließen','Wir montieren die Fördertechnik, richten Greifer und Sensoren aus und verbinden die drei Roboter mit der Steuerung.','Die Stationen sind für den Probelauf verbunden.'],
    ['Lichtschranke einstellen','Die Kiste steht am Anschlag, doch die Lichtschranke erkennt sie nicht. Der Roboter wartet. Wir versetzen den Sensor und wiederholen den Test.','Erst die erkannte Kiste gibt die Befüllung frei.'],
    ['Linie beim Kunden anschließen','Förderstrecken, Roboter und Steuerung reisen getrennt zum Kunden. Dort verbinden wir sie mit der Kennzeichnungsmaschine.','Der Probelauf zeigt, ob die Übernahme im Maschinentakt gelingt.']
  ];
  const operationCopy={
    inspection:[
      ['IoT-Wagen andocken','Eine Fachkraft dockt den Wagen an. Die Zelle zieht das erste Tablett ein.'],
      ['Gehäuse greifen','Der Roboter greift das Gehäuse außen und führt es zur Prüfaufnahme.'],
      ['Positionieren','Der Greifer setzt das Gehäuse ab und verlässt den Prüfbereich.'],
      ['Bohrbild prüfen','Die Kamera erfasst die Bohrungen des ruhenden Gehäuses.'],
      ['Gehäuse zurücklegen','Das Gehäuse kehrt an seinen Platz zurück. Die Steuerung speichert das Ergebnis mit Tablettnummer und Position.'],
      ['Stapel anheben','Sobald das geprüfte Tablett zurück ist, hebt der Teleskopantrieb das nächste auf Greifhöhe.'],
      ['Wagen wechseln','Nach vier Tabletts gibt die Zelle den Wagen frei. Eine Fachkraft holt die geprüften Teile ab und bringt die nächste Charge.']
    ],
    packaging:[
      ['Faltkisten nachliefern','Eine Fachkraft setzt vier Stapel zu je drei Faltkisten von der Palette auf das untere Band. Oben läuft die Verpackung weiter.'],
      ['Kiste aufrichten','Roboter 01 richtet die oberste Faltkiste auf und setzt sie auf das obere Band.'],
      ['Zur Befüllung fördern','Die Kiste fährt bis zum Anschlag an der zweiten Station.'],
      ['Kiste befüllen','Roboter 02 legt alle 4,5 Sekunden ein Gehäuse in die Kiste. Roboter 01 richtet bereits die nächste Kiste auf.'],
      ['Volle Kiste freigeben','Nach dem vierten Teil fährt die Kiste zur Palettierstation.'],
      ['Palettieren','Roboter 03 stapelt drei Lagen zu je vier Kisten und fährt in Parkposition.'],
      ['Palette abholen','Der Hubwagen unterbricht den Lichtvorhang. Der Palettierer steht still, die nächste Kiste wartet. Erst nach dem Palettenwechsel und der Freigabe greift der Roboter wieder zu.']
    ]
  };
  const packagingParts={
    gripper:['Greifer für Kisten und Teile','Aufrichten, Einlegen und Stapeln erfordern unterschiedliche Griffflächen und Traglasten.'],
    fixture:['Anschläge und Führungen','Die Anschläge positionieren die Kiste zur Teilezuführung.'],
    sensor:['Kistenerkennung','Sensoren melden Kistenposition und Teilezahl an die Steuerung.'],
    software:['Palettiermuster','Die Steuerung koordiniert Freigaben, Teilezählung und Stapelfolge.']
  };
  const projects={
    inspection:{
      duration:CART_DURATION,durations:[32,8,11,13,16,20,36],stages:inspectionStages,
      label:'PRÜFZELLE / 4 TABLETTS · 16 GEHÄUSE',parts,
      partNames:['01 Greifer','02 Prüfaufnahme','03 Sensorik','04 Software'],
      cycle:operationCopy.inspection,labels:['Andocken','Greifen','Positionieren','Prüfen','Ablegen','IoT-Wagen','Wagenwechsel'],
      times:[2,7.5,8.5,9.4,11.6,32.45,124],
      done:['Charge abgeschlossen.','Das Prüfprotokoll für alle 16 Gehäuse ist gespeichert. Der erste Wagen ist abgeholt, der nächste angedockt.']
    },
    packaging:{
      duration:LINE_DURATION,durations:[MANUAL_PACK_DURATION,8,11,13,16,20,PACK_DEPLOYMENT],stages:packagingStages,
      label:'VERPACKUNGSLINIE / 4 TEILE JE KISTE',parts:packagingParts,
      partNames:['01 Greifer','02 Fördertechnik','03 Sensorik','04 Steuerung'],
      cycle:operationCopy.packaging,labels:['Anliefern','Aufrichten','Fördern','Befüllen','Weiterfördern','Palettieren','Abholen'],
      times:[3.25,27,36.16,51.8,53,57,69.5],
      done:['Palette voll. Das Band läuft weiter.','Zwölf Kisten mit 48 Gehäusen stehen auf der neuen Palette. Die nächste Kiste wird bereits befüllt.']
    },
    press:lineInfo(pressInfo,'press'),dose:lineInfo(doseInfo,'dose')
  };
  const playlist=Object.keys(projects);
  document.querySelectorAll('[data-experience]').forEach(root=>{
    const q=s=>root.querySelector(s),all=s=>[...root.querySelectorAll(s)];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const host=q('[data-cad-host]'),canvas=q('[data-cad-canvas]'),seek=q('[data-scene-seek]');
    // Reveal the viewport before measuring it for the first 3D frame.
    root.classList.add('ax-ready');
    let viewer;
    try {viewer=createCadExperience?.(root);}
    catch(error){console.warn('3D-Ansicht nicht verfügbar',error);}
    if(!viewer)host.classList.add('cad-unavailable');
    const motion=q('[data-motion]'),stageButtons=all('[data-stage-button]'),cycleButtons=all('[data-cycle]'),partButtons=all('[data-part-button]');
    let currentCase='inspection',mode='development',stage=0,elapsed=0,lastTime=0,lastPhase=-1,visible=false,paused=reduced.matches,raf=0,speed=1,lastRender=0;
    let durations,starts,developmentTime;

    const project=()=>projects[currentCase];
    const operationDuration=()=>project().duration;
    const setText=(s,v)=>{const el=q(s);if(el.textContent!==v)el.textContent=v;};
    function operationText(){
      if(currentCase==='inspection')return cartState(elapsed);
      if(currentCase==='packaging')return lineCycle(elapsed);
      return textState(currentCase,elapsed);
    }
    function updateMotion(){
      root.dataset.paused=String(paused||reduced.matches);
      motion.textContent=reduced.matches?'Reduzierte Bewegung aktiv':paused?'Animation fortsetzen':'Animation pausieren';
      motion.disabled=reduced.matches;
      q('[data-speed]').hidden=reduced.matches;
      setText('.ax-autoplay-label',reduced.matches?'Schritt oder Zeitpunkt wählen':
        paused?'Pausiert':'Nach der Charge folgt das nächste Beispiel.');
    }
    function render(){
      const textOnly=host.classList.contains('cad-unavailable');
      const state=textOnly
        ? (mode==='operation'?operationText():null)
        : viewer.update({example:currentCase,mode,stage,time:elapsed,stageProgress:mode==='development'?(elapsed-starts[stage])/durations[stage]:1,selectedPart:root.dataset.selectedPart});
      if(textOnly)setText('[data-cad-status]',state?.caption??project().stages[stage][2]);
      seek.max=mode==='development'?durations[stage]:operationDuration();
      seek.value=mode==='development'?elapsed-starts[stage]:elapsed;
      const readout=paused?seek.value.replace('.',','):Math.floor(seek.value);
      setText('[data-scene-time]',readout+' / '+seek.max.replace('.',',')+' s');
      if(mode==='operation'&&state){
        cycleButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.phase)));
        if(lastPhase!==(state.complete?-2:state.phase)){
          const entry=state.complete?project().done:project().cycle[state.phase];
          setText('[data-story-title]',entry[0]);
          setText('[data-story-text]',entry[1]);
          lastPhase=state.complete?-2:state.phase;
        }
      }
      const title=q('[data-story-title]').textContent,caption=q('[data-cad-status]').textContent;
      const description=caption.startsWith(title)?caption:title+' · '+caption;
      if(canvas.getAttribute('aria-label')!==description)canvas.setAttribute('aria-label',description);
      // Announce deliberate navigation, never the running animation's individual frames.
      if(paused)setText('[data-announcement]',description);
      const total=developmentTime+operationDuration(),done=mode==='development'?elapsed:developmentTime+elapsed;q('[data-timeline]').style.transform=`scaleX(${done/total})`;
    }
    function showStage(index){
      stage=index;root.dataset.stage=String(index);delete root.dataset.selectedPart;stageButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      const entry=project().stages[index];setText('[data-story-title]',entry[0]);setText('[data-story-text]',entry[1]);setText('[data-story-result]',entry[2]);
    }
    function setMode(next,start=0,index=0){
      mode=next;root.dataset.mode=mode;elapsed=start;lastPhase=-1;delete root.dataset.selectedPart;all('[data-mode-button]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modeButton===mode)));q('.ax-stages').hidden=mode==='operation';
      const development=mode==='development';
      seek.setAttribute('aria-label',development?'Zeit in der Entwicklungsphase':'Zeit im Chargenablauf');
      q('.ax-result').hidden=!development;
      if(development){
        showStage(index);
        cycleButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
      }else{
        stage=6;root.dataset.stage='6';
        stageButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
      }
      render();
    }
    function setCase(next,saved){
      durations=projects[next].durations;
      starts=durations.map((_,i)=>durations.slice(0,i).reduce((a,b)=>a+b,0));
      developmentTime=starts.at(-1)+durations.at(-1);
      currentCase=next;root.dataset.case=next;viewer?.reset();
      all('[data-case-button]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.caseButton===next)));
      partButtons.forEach((b,i)=>{b.textContent=project().partNames[i];});
      describePart('gripper');
      setText('[data-case-label]',project().label);
      const labels=project().labels??project().cycle.map(row=>row[0]);cycleButtons.forEach((b,i)=>{b.hidden=i>=labels.length;if(!b.hidden)b.textContent=`${i+1} ${labels[i]}`;});
      setMode(saved?.mode??'development',saved?.elapsed,saved?.stage);
    }
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0;}
    function run(){if(!raf&&visible&&!document.hidden&&!paused&&!reduced.matches)raf=requestAnimationFrame(tick);}
    function tick(now){
      raf=0;const dt=lastTime?Math.min((now-lastTime)/1000,.25)*speed:0;lastTime=now;elapsed+=dt;
      if(mode==='development'){if(elapsed>=developmentTime)setMode('operation');else{const next=starts.findLastIndex(t=>t<=elapsed);if(next!==stage)showStage(next);}}
      else if(elapsed>=operationDuration())setCase(playlist[(playlist.indexOf(currentCase)+1)%playlist.length]);
      if(now-lastRender>32){render();lastRender=now;}run();
    }
    function pause(){paused=true;stop();updateMotion();}
    function resume(){paused=reduced.matches;updateMotion();run();}
    // Keyboard and assistive activation have detail 0 and preserve a manual pause.
    function navigate(event){
      setText('[data-announcement]',canvas.getAttribute('aria-label'));
      if(event.detail>0)resume();
    }
    stageButtons.forEach(b=>b.addEventListener('click',event=>{
      const i=Number(b.dataset.stageButton);
      if(mode!=='development')setMode('development');
      elapsed=starts[i]+(reduced.matches?durations[i]*.7:0);
      showStage(i);render();navigate(event);
    }));
    cycleButtons.forEach((b,i)=>b.addEventListener('click',()=>{
      if(b.hidden)return;
      pause();
      setMode('operation',project().times?.[i]??project().cycle[i][2]);
    }));
    all('[data-case-button]').forEach(b=>b.addEventListener('click',event=>{setCase(b.dataset.caseButton);navigate(event);}));
    all('[data-mode-button]').forEach(b=>b.addEventListener('click',event=>{setMode(b.dataset.modeButton);navigate(event);}));
    function describePart(key){
      partButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.partButton===key)));
      const entry=project().parts[key];
      setText('[data-part-title]',entry[0]);setText('[data-part-text]',entry[1]);
    }
    function selectPart(key){
      root.dataset.selectedPart=key;
      describePart(key);
      render();
    }
    partButtons.forEach(button=>button.addEventListener('click',()=>{
      pause();
      if(mode!=='operation')setMode('operation');
      selectPart(button.dataset.partButton);
    }));
    [stageButtons,cycleButtons,partButtons,all('[data-case-button]'),all('[data-mode-button]')].forEach(buttons=>buttons.forEach(b=>b.addEventListener('keydown',e=>{const available=buttons.filter(x=>!x.hidden),i=available.indexOf(b);let next;if(e.key==='ArrowRight'||e.key==='ArrowDown')next=(i+1)%available.length;if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=(i-1+available.length)%available.length;if(e.key==='Home')next=0;if(e.key==='End')next=available.length-1;if(next!==undefined){e.preventDefault();available[next].focus();available[next].click();}})));
    function bindSeek(slider){
      let pointer=null;
      function release(event){
        if(pointer===null||('pointerId' in event&&event.pointerId!==pointer))return;
        pointer=null;
        resume();
      }
      slider.addEventListener('pointerdown',event=>{
        if(!event.isPrimary||event.button!==0)return;
        pointer=event.pointerId;
        pause();
      });
      // A native range can release outside the track, even at its original value.
      for(const type of ['pointerup','pointercancel'])window.addEventListener(type,release,true);
      window.addEventListener('blur',release);
      slider.addEventListener('input',()=>{
        const value=Number(slider.value);
        delete root.dataset.selectedPart;
        elapsed=(mode==='development'?starts[stage]:0)+value;
        lastPhase=-1;
        render();
        // Keyboard seeking respects a manual pause. Pointer release resumes above.
      });
    }
    bindSeek(seek);
    q('[data-speed]').addEventListener('click',()=>{speed=speed===1?2:1;q('[data-speed]').textContent=`Tempo ${speed}×`;});q('[data-view-reset]').addEventListener('click',()=>{delete root.dataset.selectedPart;viewer?.reset();render();});
    canvas.addEventListener('webglcontextlost',render);
    canvas.addEventListener('webglcontextrestored',render);
    motion.hidden=false;motion.addEventListener('click',()=>paused?resume():pause());reduced.addEventListener('change',()=>{if(reduced.matches)pause();updateMotion();});document.addEventListener('visibilitychange',()=>document.hidden?stop():run());
    if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;root.classList.toggle('ax-offscreen',!visible);if(visible)run();else stop();},{threshold:.08}).observe(q('[data-cad-host]'));else visible=true;
    // Keep progress with this browser history entry, including a direct jump
    // into the operating cycle. Never add a new entry for a playback frame.
    function remember(){
      const description=partButtons.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.partButton;
      const progress={currentCase,mode,stage,elapsed,paused,speed,part:root.dataset.selectedPart,description};
      history.replaceState({...history.state,auge3D:progress},'');
    }
    function restore(saved){
      if(!playlist.includes(saved?.currentCase)||typeof saved.paused!=='boolean')return false;
      const {mode,stage,elapsed}=saved;
      const {durations,duration}=projects[saved.currentCase];
      if(!['development','operation'].includes(mode)||!Number.isInteger(stage)||stage<0||stage>=durations.length)return false;
      const start=mode==='development'?durations.slice(0,stage).reduce((a,b)=>a+b,0):0;
      const end=mode==='development'?start+durations[stage]:duration;
      if(!Number.isFinite(elapsed)||elapsed<start||elapsed>end)return false;
      paused=saved.paused||reduced.matches;
      speed=saved.speed===2?2:1;
      setText('[data-speed]',`Tempo ${speed}×`);
      setCase(saved.currentCase,saved);
      if(mode==='operation'&&partButtons.some(b=>b.dataset.partButton===saved.part))selectPart(saved.part);
      else if(partButtons.some(b=>b.dataset.partButton===saved.description))describePart(saved.description);
      return true;
    }
    if(!restore(history.state?.auge3D))setCase('inspection');
    document.addEventListener('click',event=>{if(event.target.closest('a[href]'))remember();},true);
    window.addEventListener('pagehide',remember);
    updateMotion();run();
  });
