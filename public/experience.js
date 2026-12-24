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
    ['Wie läuft die Prüfung heute ab?', 'Ein Mitarbeiter bringt vier Tabletts mit je vier Gehäusen zum Prüfplatz. Sein Kollege nimmt ein Tablett heraus, prüft das Bohrbild unter der Lupe und trägt das Ergebnis auf dem Prüfblatt und am PC ein.', 'Für jedes Gehäuse wiederholen sich Entnahme, Sichtprüfung und Ablage. Die Ergebnisse werden zweimal erfasst.', 'ANFORDERUNG'],
    ['Ein neuer Wagen für die Prüfzelle.', 'Für dieses Projekt haben wir einen eigenen IoT-Wagen entwickelt. Ein Mikrocontroller im Wagen steuert den Teleskophub. So erreicht jedes Tablett dieselbe Übergabehöhe und die Zelle kann es direkt einziehen.', 'Ein Stationslayout mit eindeutigen Übergaben.', 'KONZEPT'],
    ['Greifer und Aufnahme aufeinander abstimmen.', 'Formangepasste Greiferbacken halten das Gehäuse an geeigneten Außenflächen. Die Aufnahme legt seine Position zur Kamera fest. Befestigungen, Bezugspunkte und Freiräume werden so konstruiert, dass Greifen und Prüfen sich nicht behindern.', 'Ausgearbeitete Greiferbacken und Werkstückaufnahme.', 'KONSTRUKTION'],
    ['Die Prüfaufnahme entsteht.', 'Wir fräsen die Aufnahme mit zwei Freistellungen und vier Passbohrungen. Die roten Markierungen finden Sie am Prüfplatz unter der Kamera wieder. Roboter, Kamera und Anlagensteuerung kaufen wir zu.', 'Die Aufnahme legt das Gehäuse für die Kamera in einer definierten Position fest.', 'FERTIGUNG'],
    ['Aus Komponenten wird eine Prüfzelle.', 'Der Roboter kommt in einer Transportkiste an. Wir montieren Greifer, Werkstückaufnahme und Kamerahalterung und richten sie aus. Mechanische, elektrische und steuerungstechnische Schnittstellen werden zusammengeführt.', 'Eine montierte Zelle als Grundlage für die Funktionsprüfung.', 'MONTAGE'],
    ['Liegt das Bohrbild im Sichtfeld?', 'Beim Probelauf in unserer Werkstatt erfasst die Kamera das Merkmal zunächst nicht. Die Zelle hält das Teil gespannt. Wir richten die Kamera neu aus und wiederholen die Prüfung. Erst nach der Freigabe legt der Roboter das Gehäuse ab.', 'Der Prüfablauf funktioniert mit dem Musterteil.', 'INBETRIEBNAHME'],
    ['Von Riedering in Ihre Produktion.', 'Wir trennen Prüftisch, Kameraportal, Roboter und Steuerung an den vorgesehenen Schnittstellen und sichern die Module für den Transport. Bei Ihnen bauen wir die Anlage wieder auf, verbinden die Komponenten und prüfen den Ablauf mit Musterteilen.', 'Nach dem Probelauf vor Ort folgen Abnahme und Einweisung.', 'DEPLOYMENT']
  ];
  const parts = {
    gripper: ['Das Werkstück sicher handhaben.', 'Geometrie, Gewicht und Oberfläche bestimmen die Greifaufgabe. Zugänglichkeit, Teilevarianten und die Übergabe an die nächste Station fließen in das Konzept ein.', 'Welche Flächen dürfen berührt werden – und in welcher Lage kommt das Teil an?'],
    fixture: ['Die richtige Lage ist kein Zufall.', 'Eine passende Werkstückaufnahme stellt Bezüge her und macht den Prozess wiederholbar. Einlegen, Entnehmen, Bauteilvarianten und Fertigbarkeit werden zusammen betrachtet.', 'Welche Bezugspunkte braucht der Prozess, und wie wird das Werkstück gehalten?'],
    sensor: ['Der Prozess braucht Rückmeldung.', 'Sensorik kann Anwesenheit, Lage oder einen Prozesszustand erfassen. Wir klären, welche Information benötigt wird und wie sie sich in den Ablauf einbinden lässt.', 'Was muss vor dem nächsten Schritt zuverlässig erkannt werden?'],
    software: ['Aus Bewegung wird ein Ablauf.', 'Zustände, Freigaben und Schnittstellen verbinden die einzelnen Funktionen. Neben dem Normalablauf gehören verständliche Rückmeldungen und der Umgang mit Unterbrechungen zur Aufgabenklärung.', 'Wie reagiert der Prozess, wenn ein Teil fehlt oder ein Schritt unterbrochen wird?']
  };

  const packagingStages = [
    ['Wie wird heute verpackt?', 'Alle 4,5 Sekunden liefert die Kennzeichnungsmaschine ein Gehäuse. Am Bandende wechseln sich A und B nach jeweils vier Teilen ab. Wer gerade nicht packt, palettiert die volle Kiste und richtet die nächste auf. C bringt Faltkisten zum freien Stellplatz und holt zwölf volle Kisten ab. Auf der gerade geleerten Palette entsteht direkt der nächste Stapel.', 'Drei feste Stellplätze wechseln ihre Funktion. Die letzten beiden Wechsel zeigen wir mit Zeitsprüngen.', 'ANFORDERUNG'],
    ['Zwei Ebenen organisieren den Materialfluss.', 'Am CAD-Arbeitsplatz beim Kunden planen wir die Förderwege. Die untere Ebene führt Kistenstapel zum Aufrichtroboter. Oben laufen die aufgerichteten Kisten in Gegenrichtung: zuerst zur Befüllung, anschließend zur Palettierung. Die Teilezuführung bleibt separat.', 'Ein Anlagenlayout mit drei Roboterstationen.', 'KONZEPT'],
    ['Übergaben bis zum Greifer durchdenken.', 'Vereinzelung, Aufrichtgreifer, Kistenanschläge und Teilegreifer werden auf die Geometrien abgestimmt. Für die Palettierung sind Greifzugang, Lagenbild und Traglast maßgeblich.', 'Abgestimmte Baugruppen und klare Schnittstellen.', 'KONSTRUKTION'],
    ['Sensorhalter für das Förderband.', 'Wir fräsen zwei Langlöcher in jeden Halter. Damit lässt sich die Höhe des Sensors am Band einstellen. Die gelb markierten Halter fertigen wir selbst. Roboter, Sensoren und Antriebe kaufen wir zu.', 'Die Halter sind bereit für die Montage am Förderband.', 'FERTIGUNG'],
    ['Fördertechnik und Roboter zusammenführen.', 'Die drei Roboter werden in Transportkisten angeliefert. Wir montieren die Fördertechnik und integrieren die Roboterstationen. Greifer, Anschläge und Sensoren werden ausgerichtet und mit der Steuerung verbunden.', 'Eine montierte Anlage mit abgestimmten Übergabepunkten.', 'MONTAGE'],
    ['Was passiert, wenn die Freigabe fehlt?', 'Die Kiste steht am Anschlag, doch die Lichtschranke erkennt sie nicht. Der Roboter wartet. Wir versetzen den Sensor an die Halteposition und prüfen, ob Befüllung und Palettierung anschließend durchlaufen.', 'Die Befüllung startet erst, wenn die Kiste erkannt wird.', 'INBETRIEBNAHME'],
    ['Von Riedering in Ihre Produktion.', 'Wir transportieren Förderstrecken, Roboter und Steuerung in einzelnen Modulen. Bei Ihnen verbinden wir die Anlage mit der vorhandenen Kennzeichnungsmaschine. Im Probelauf prüfen wir, ob der Roboter jedes Gehäuse im Takt der Maschine übernimmt.', 'Nach dem Probelauf vor Ort folgen Abnahme und Einweisung.', 'DEPLOYMENT']
  ];
  const operationCopy={
    inspection:[['IoT-Wagen andocken','Eine Fachkraft dockt den von AUGÉ entwickelten IoT-Wagen an. Die Zelle zieht das erste Tablett ein.'],['Greifen und transportieren','Die Greiferbacken schließen. Das Teil wird übernommen und zur Prüfaufnahme geführt.'],['Positionieren','Das Teil wird in der Aufnahme abgelegt. Der Roboter zieht sich aus dem Prüfbereich zurück.'],['Prüfen','Das Werkstück liegt ruhig. Die Kamera erfasst das vorgesehene Merkmal.'],['Ablegen','Der Roboter legt das Gehäuse an seinen ursprünglichen Platz zurück. Die Steuerung speichert das Ergebnis mit Tablettnummer und Position.'],['Der Mikrocontroller steuert den Hub.', 'Sobald das geprüfte Tablett zurück im Wagen ist, hebt der Teleskopantrieb den Stapel um eine Ebene. Das nächste Tablett steht jetzt auf Greifhöhe.'],['Wagen wechseln','Nach vier Tabletts gibt die Zelle den Wagen frei. Eine Fachkraft holt die geprüften Teile ab und bringt die nächste Charge.']],
    packaging:[['Kistenstapel zuführen','Eine Fachkraft bringt eine Palette mit vier Stapeln zu je drei Faltkisten. Sie setzt die Stapel nacheinander auf das untere Förderband. Oben läuft die Verpackung mit dem bisherigen Vorrat weiter.'],['Kiste aufrichten','Roboter 01 nimmt die oberste gefaltete Kiste, richtet sie auf und setzt sie auf der oberen Förderebene ab.'],['Zur Befüllung fördern','Die leere Kiste fährt auf der oberen Ebene zur zweiten Station und wird dort angehalten.'],['Kiste befüllen','Die Kennzeichnungsmaschine liefert alle 4,5 Sekunden ein Gehäuse. Roboter 02 greift jedes Teil am Bandende und legt es in die Kiste. Gleichzeitig richtet Roboter 01 die nächste Kiste auf.'],['Volle Kiste freigeben','Nach dem vierten Teil gibt die Steuerung die Kiste frei. Sie fährt zur Palettierstation.'],['Palettieren','Roboter 03 hebt die volle Kiste vom oberen Band und setzt sie auf der Palette ab. Nach drei Lagen mit je vier Kisten fährt er in Parkposition.'],['Palette abholen','Die Schutzzäune begrenzen die Zelle. Sobald der Hubwagen den Lichtvorhang unterbricht, sperrt die Steuerung die Bewegung des Palettierroboters. Der Roboter bleibt während der Abholung gestoppt. Die nächste volle Kiste wartet währenddessen auf dem Band. Erst nach dem Palettenwechsel und der Freigabe greift der Palettierer wieder zu.']]
  };
  const packagingParts = {
    gripper: ['Drei Aufgaben. Drei passende Greifer.', 'Aufrichten, Teile einlegen und volle Kisten palettieren stellen unterschiedliche Anforderungen an Greifflächen, Traglast und Freiraum.', 'Wie werden gefaltete Kisten vereinzelt und volle Kisten sicher gehalten?'],
    fixture: ['Zwei Ebenen mit definierten Übergaben.', 'Führungen und Anschläge positionieren die Kiste an jeder Station. Die separate Teilezuführung wird mit dem Befüllablauf abgestimmt.', 'Wo braucht es Puffer, Positionierung und eine eindeutige Freigabe?'],
    sensor: ['Jede Übergabe bestätigen.', 'Kistenanwesenheit, Aufrichtzustand, Teilezahl und Palettenposition liefern die Rückmeldungen für den nächsten Schritt.', 'Welche Zustände müssen vor dem Weitertransport bestätigt sein?'],
    software: ['Drei Roboter zu einem Ablauf verbinden.', 'Stationsfreigaben, Teilezählung und das Palettiermuster werden zusammengeführt. Auch fehlende Kisten und Unterbrechungen gehören zum Ablauf.', 'Wie läuft die Anlage nach einer Unterbrechung kontrolliert weiter?']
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
    const host=q('[data-cad-host]'),canvas=q('[data-cad-canvas]');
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
      setText('.ax-autoplay-label',reduced.matches?'Schritte oder Zeitpunkt manuell wählen':
        paused?'Pausiert · Mit „Animation fortsetzen“ weiter':'Automatischer Wechsel nach vollständiger Charge');
    }
    function render(){
      const textOnly=host.classList.contains('cad-unavailable');
      const state=textOnly
        ? (mode==='operation'?operationText():null)
        : viewer.update({example:currentCase,mode,stage,time:elapsed,stageProgress:mode==='development'?(elapsed-starts[stage])/durations[stage]:1,selectedPart:root.dataset.selectedPart});
      if(textOnly)setText('[data-cad-status]',state?.caption??project().stages[stage][2]);
      const seek=q('[data-scene-seek]');
      seek.max=mode==='development'?durations[stage]:operationDuration();
      seek.value=mode==='development'?elapsed-starts[stage]:elapsed;
      setText('[data-scene-time]',Math.floor(seek.value)+' / '+seek.max+' s');
      if(mode==='operation'&&state){
        setText('[data-story-result]',state.caption);
        cycleButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.phase)));
        setText('[data-cycle-status]',state.caption);
        if(lastPhase!==(state.complete?-2:state.phase)){
          const entry=state.complete?project().done:project().cycle[state.phase];
          setText('[data-story-title]',entry[0]);
          setText('[data-story-text]',entry[1]);
          setText('[data-scene-label]',state.complete?(currentCase==='packaging'?'B / PALETTE VOLL':'B / CHARGE VOLLSTÄNDIG'):`B / ${entry[0].toUpperCase()}`);
          lastPhase=state.complete?-2:state.phase;
        }
      }
      const title=q('[data-story-title]').textContent,caption=q('[data-cad-status]').textContent;
      const description=caption.startsWith(title)?caption:title+' · '+caption;
      if(canvas.getAttribute('aria-label')!==description)canvas.setAttribute('aria-label',description);
      // Announce deliberate navigation, never the running animation's individual frames.
      if(paused)setText('[data-announcement]',description);
      const cycleSeek=q('[data-cycle-scrub]');
      cycleSeek.max=operationDuration();cycleSeek.value=mode==='operation'?elapsed:0;
      setText('[data-cycle-time]',Math.floor(cycleSeek.value)+' / '+cycleSeek.max+' s');
      const total=developmentTime+operationDuration(),done=mode==='development'?elapsed:developmentTime+elapsed;q('[data-timeline]').style.transform=`scaleX(${done/total})`;
    }
    function showStage(index){
      stage=index;root.dataset.stage=String(index);delete root.dataset.selectedPart;stageButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      const entry=project().stages[index];setText('[data-story-title]',entry[0]);setText('[data-story-text]',entry[1]);setText('[data-story-result]',entry[2]);setText('[data-scene-label]',`A / 0${index+1} · ${stageButtons[index].textContent.replace(/^\d+\s*/, "").toUpperCase()}`);
    }
    function setMode(next,start=0){
      mode=next;root.dataset.mode=mode;elapsed=start;lastPhase=-1;delete root.dataset.selectedPart;all('[data-mode-button]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modeButton===mode)));q('.ax-stages').hidden=mode==='operation';
      setText('[data-mode-label]',mode==='development'?'Entwicklung in sieben Schritten':'Die vollständige Charge im Betrieb');setText('[data-result-label]',mode==='development'?'Ergebnis dieser Phase':'Chargenfortschritt');
      if(mode==='development'){showStage(0);setText('[data-cycle-status]','Nach der Entwicklung folgt der vollständige Funktionsablauf.');cycleButtons.forEach(b=>b.setAttribute('aria-pressed','false'));}else{stage=6;root.dataset.stage='6';stageButtons.forEach(b=>b.setAttribute('aria-pressed','false'));}render();
    }
    function setCase(next){
      durations=projects[next].durations;
      starts=durations.map((_,i)=>durations.slice(0,i).reduce((a,b)=>a+b,0));
      developmentTime=starts.at(-1)+durations.at(-1);
      currentCase=next;root.dataset.case=next;viewer?.reset();
      all('[data-case-button]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.caseButton===next)));
      const names=project().partNames;partButtons.forEach((b,i)=>{b.textContent=names[i];b.setAttribute('aria-pressed',String(i===0));});
      const entry=project().parts.gripper;setText('[data-part-title]',entry[0]);setText('[data-part-text]',entry[1]);setText('[data-part-question]',entry[2]);
      setText('[data-case-label]',project().label);
      const labels=project().labels??project().cycle.map(row=>row[0]);cycleButtons.forEach((b,i)=>{b.hidden=i>=labels.length;if(!b.hidden)b.textContent=`${i+1} ${labels[i]}`;});
      setMode('development');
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
    partButtons.forEach(button=>button.addEventListener('click',()=>{pause();if(mode!=='operation')setMode('operation');root.dataset.selectedPart=button.dataset.partButton;partButtons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));const entry=project().parts[button.dataset.partButton];setText('[data-part-title]',entry[0]);setText('[data-part-text]',entry[1]);setText('[data-part-question]',entry[2]);render();}));
    [stageButtons,cycleButtons,partButtons,all('[data-case-button]'),all('[data-mode-button]')].forEach(buttons=>buttons.forEach(b=>b.addEventListener('keydown',e=>{const available=buttons.filter(x=>!x.hidden),i=available.indexOf(b);let next;if(e.key==='ArrowRight'||e.key==='ArrowDown')next=(i+1)%available.length;if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=(i-1+available.length)%available.length;if(e.key==='Home')next=0;if(e.key==='End')next=available.length-1;if(next!==undefined){e.preventDefault();available[next].focus();available[next].click();}})));
    function bindSeek(slider,cycle){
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
        if(cycle&&mode!=='operation')setMode('operation');
        delete root.dataset.selectedPart;
        elapsed=(mode==='development'?starts[stage]:0)+value;
        lastPhase=-1;
        render();
        // Keyboard seeking respects a manual pause. Pointer release resumes above.
      });
    }
    bindSeek(q('[data-scene-seek]'),false);
    bindSeek(q('[data-cycle-scrub]'),true);
    q('[data-speed]').addEventListener('click',()=>{speed=speed===1?2:1;q('[data-speed]').textContent=`Tempo ${speed}×`;});q('[data-view-reset]').addEventListener('click',()=>{delete root.dataset.selectedPart;viewer?.reset();render();});
    canvas.addEventListener('webglcontextlost',render);
    canvas.addEventListener('webglcontextrestored',render);
    motion.hidden=false;motion.addEventListener('click',()=>paused?resume():pause());reduced.addEventListener('change',()=>{if(reduced.matches)pause();updateMotion();});document.addEventListener('visibilitychange',()=>document.hidden?stop():run());
    if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;root.classList.toggle('ax-offscreen',!visible);if(visible)run();else stop();},{threshold:.08}).observe(q('[data-cad-host]'));else visible=true;
    setCase('inspection');updateMotion();run();
  });
