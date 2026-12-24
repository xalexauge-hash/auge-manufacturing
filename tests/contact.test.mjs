import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function contact(ok=false,multiple=true){
  const nodes=new Map();
  const fields=[];
  class Element {
    children=[];
    classList={toggle(){},remove(){}};
    addEventListener(name,fn){this[name]=fn;}
    querySelector(s){
      if(s==='button')return this.children[1];
      if(!nodes.has(s))nodes.set(s,new Element());
      return nodes.get(s);
    }
    querySelectorAll(){return fields;}
    append(...items){this.children.push(...items);}
    replaceChildren(){this.children=[];}
    setAttribute(){}
    focus(){}
  }
  const document=new Element(),window=new Element(),requests=[],redirects=[];
  for(let i=1;i<=15;i++){
    const field=Object.assign(new Element(),{name:'file'+i});
    if(multiple)field.multiple=false;
    fields.push(field);
  }
  document.createElement=()=>new Element();
  runInNewContext(readFileSync(new URL('../public/contact.js',import.meta.url),'utf8'),{
    window,location:{assign:url=>redirects.push(url)},document,FormData:class extends Map{append(k,v){this.set(k,v);}},fetch:async(url,{body})=>{requests.push(body);return {ok};}
  });
  const drop=files=>nodes.get('#dropZone').drop({preventDefault(){},dataTransfer:{files}});
  return {nodes,drop,requests,window,redirects,fields};
}

test('only replace the native attachment fields when multiple selection works',()=>{
  const basic=contact(false,false);
  assert.equal(basic.nodes.get('#contactForm').submit,undefined);
  assert.ok(basic.fields.every(field=>!field.hidden));
  assert.ok(!basic.nodes.get('#moreFiles')?.hidden);
  const enhanced=contact();
  assert.equal(enhanced.fields[0].multiple,true);
  assert.equal(enhanced.fields[0].hidden,true);
  assert.equal(enhanced.nodes.get('#moreFiles').hidden,true);
  assert.equal(enhanced.nodes.get('#dropZone').hidden,false);
});

test('removing the final oversized attachment restores submit and clears the error',()=>{
  const {nodes,drop}=contact();
  drop([{name:'Teil.step',size:8388609}]);
  const send=nodes.get('[type=submit]');
  assert.equal(send.disabled,true);
  nodes.get('#fileList').children[0].children[1].click();
  assert.equal(send.disabled,false);
  assert.equal(nodes.get('#fileStatus').textContent,'');
});

test('attachments respect formats and count, retain order and survive a failed request',async()=>{
  const {nodes,drop,requests}=contact();
  const part={name:'Profil.STP',size:1200};
  drop([{name:'Anfrage.txt',size:42},part,part,...Array.from({length:16},(_,i)=>({name:i+'.pdf',size:75}))]);
  const form=nodes.get('#contactForm');
  form[Symbol.iterator]=function*(){yield ['subject','Anfrage'];};
  await form.submit({preventDefault(){}});
  assert.equal(requests[0].size,16);
  assert.equal(requests[0].get('file1'),part);
  assert.equal(requests[0].get('file15').name,'13.pdf');
  assert.equal(nodes.get('#fileList').children.length,15);
  assert.equal(nodes.get('[type=submit]').disabled,false);
  assert.match(nodes.get('#sendError').textContent,/erneut/);
});

test('back navigation after success allows a fresh inquiry without resending prior files',async()=>{
  const {nodes,window,drop,redirects,requests}=contact(true);
  const form=nodes.get('#contactForm');
  form.action='/success/';
  form[Symbol.iterator]=function*(){yield ['subject','Anfrage'];};
  form.reset=()=>{form.cleared=true;};
  drop([{name:'Teil.step',size:1200}]);
  window.pageshow({persisted:true});
  assert.equal(nodes.get('#fileList').children.length,1);
  await form.submit({preventDefault(){}});
  assert.deepEqual(redirects,['/success/']);
  assert.equal(nodes.get('[type=submit]').disabled,true);
  window.pageshow({persisted:true});
  assert.ok(form.cleared);
  assert.equal(nodes.get('[type=submit]').disabled,false);
  assert.equal(nodes.get('#dropZone').disabled,false);
  assert.equal(nodes.get('#fileList').children.length,0);
  await form.submit({preventDefault(){}});
  assert.equal(requests[1].has('file1'),false);
});
