(()=>{
  const form=document.querySelector('#contactForm');
  const zone=form.querySelector('#dropZone');
  const fields=[...form.querySelectorAll('input[type=file]')];
  const picker=fields[0], list=form.querySelector('#fileList');
  // Keep the 15 native Netlify fields available if enhancement is unavailable.
  if(!('multiple' in picker)||typeof fetch!=='function'||typeof FormData!=='function')return;
  const status=form.querySelector('#fileStatus'), error=form.querySelector('#sendError');
  const send=form.querySelector('[type=submit]');
  const limit=8*1024*1024;
  const files=[];
  let sending=false;

  function render(note=''){
    const size=files.reduce((sum,file)=>sum+file.size,0);
    send.disabled=sending||size>limit;
    status.classList.toggle('issue',!!note||size>limit);
    const total=files.length ? files.length+' von '+fields.length+' Anhängen · '+(size/1048576).toLocaleString('de-DE',{maximumFractionDigits:2})+' MB. ' : '';
    status.textContent=total+note+(size>limit?' Bitte Anhänge entfernen, bis insgesamt höchstens 8 MB ausgewählt sind.':'');
    list.replaceChildren();
    files.forEach((file,i)=>{
      const row=document.createElement('li'), name=document.createElement('span');
      name.textContent=file.name+' ('+Math.ceil(file.size/1024)+' KB)';
      const remove=document.createElement('button');
      remove.type='button';
      remove.textContent='Entfernen';
      remove.disabled=sending;
      remove.setAttribute('aria-label',file.name+' entfernen');
      remove.addEventListener('click',()=>{
        files.splice(i,1);
        render();
        (list.children[Math.min(i,files.length-1)]?.querySelector('button')??zone).focus();
      });
      row.append(name,remove);
      list.append(row);
    });
  }

  function add(incoming){
    if(sending)return;
    const rejected=[];
    for(const file of incoming){
      if(!/\.(pdf|step|stp)$/i.test(file.name)||files.length>=fields.length||
         files.some(f=>f.name===file.name&&f.size===file.size&&f.lastModified===file.lastModified)){
        rejected.push(file.name);
      }else files.push(file);
    }
    render(rejected.length?'Nicht übernommen (Format, Duplikat oder Anzahl prüfen) – '+rejected.join(', '):'');
  }
  picker.hidden=true;
  picker.multiple=true;
  form.querySelector('#moreFiles').hidden=true;
  zone.hidden=false;
  zone.addEventListener('click',()=>picker.click());
  picker.addEventListener('change',()=>{add(picker.files);picker.value='';});
  zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('dragging');});
  zone.addEventListener('dragleave',()=>zone.classList.remove('dragging'));
  zone.addEventListener('drop',e=>{
    e.preventDefault();
    zone.classList.remove('dragging');
    add(e.dataTransfer.files);
  });

  function enableForm(){
    sending=false;
    zone.disabled=false;
    send.textContent='Anfrage senden';
    render();
  }

  // Restoring this page from the back/forward cache also restores the
  // pending button state. Never reuse attachments from a sent request.
  let sent=false;
  window.addEventListener('pageshow',e=>{
    if(!e.persisted||!sent)return;
    sent=false;
    files.length=0;
    form.reset();
    enableForm();
  });

  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(sending||send.disabled)return;
    const data=new FormData(form);
    fields.forEach(field=>data.delete(field.name));
    files.forEach((file,i)=>data.append(fields[i].name,file));
    sending=true;
    zone.disabled=true;
    send.textContent='Anfrage wird gesendet …';
    error.textContent='';
    render();
    try{
      const response=await fetch('/',{method:'POST',body:data});
      if(!response.ok)throw new Error();
      sent=true;
      location.assign(form.action);
    }catch{
      sent=false;
      enableForm();
      error.textContent='Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder kontaktieren Sie uns per E-Mail.';
    }
  });
})();
