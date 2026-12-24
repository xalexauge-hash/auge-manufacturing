import test from 'node:test';
import assert from 'node:assert/strict';
import Eleventy from '@11ty/eleventy';
import services from '../_data/serviceDetails.js';

const build=new Eleventy('.', 'work/structure-test', {quietMode:true});
const pages=new Map((await build.toJSON()).filter(p=>p.url).map(p=>[p.url,p.content]));
const main=url=>pages.get(url).match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const links=html=>Array.from(html.matchAll(/<a\b[^>]*href="([^"]+)"/g),m=>m[1]);

test('all pages have one primary heading and the same four menu destinations',()=>{
  const targets=['/leistungen/','/maschinenpark/','/ueber-uns/','/kontakt/'];
  for(const [url,html] of pages){
    const menu=html.match(/<nav class="dock-nav"[\s\S]*?<\/nav>/)[0];
    assert.deepEqual(links(menu),targets,url);
    assert.equal(main(url).match(/<h1\b/g)?.length,1,url);
    assert.doesNotMatch(html,/&amp;amp;/,url);
    assert.ok(links(main(url)).filter(h=>h==='/kontakt/').length<=1,url);
    if(targets.includes(url))assert.ok(menu.includes('href="'+url+'" aria-current="page"'),url);
    else if(url.startsWith('/leistungen/'))assert.match(menu,/href="\/leistungen\/" aria-current="location"/);
  }
});

test('home lists each service once and links from the overview land on its checklist',()=>{
  for(const {id,inputs} of services){
    const detail='/leistungen/'+id+'/';
    assert.equal(links(main('/')).filter(h=>h===detail).length,1,detail);
    assert.ok(links(main('/leistungen/')).includes(detail+'#einstieg'));
    const page=main(detail);
    assert.equal(page.match(/id="einstieg"/g)?.length,1);
    assert.equal(links(page).filter(h=>h==='/kontakt/').length,1);
    for(const input of inputs){
      assert.equal(page.split(input).length,2,input);
      assert.ok(!main('/leistungen/').includes(input),input);
    }
  }
  assert.ok(links(main('/leistungen/cnc/')).includes('/maschinenpark/'));
});

test('machining, machine construction and automation each pair one description with the detail photo',()=>{
  for(const id of ['cnc','sondermaschinen','steuerungstechnik']){
    const page=main('/leistungen/'+id+'/');
    const service=services.find(s=>s.id===id);
    assert.equal(page.match(/id="ergebnisse"/g)?.length,1);
    assert.equal(page.match(/<h2\b/g)?.length,service.project?3:2);
    assert.ok(page.includes(service.detailImage));
    for(const paragraph of service.delivery)assert.equal(page.split(paragraph).length,2);
  }
  assert.match(main('/leistungen/sondermaschinen/'),/Unsere Partnerfirmen erstellen das Sicherheitskonzept/);
  assert.match(main('/leistungen/steuerungstechnik/'),/FAIRINO, Stäubli oder ein anderer Hersteller.*Roboter Ihrer Wahl/);
});

test('AI services explain process signals, cycle times and early signs of wear',()=>{
  const url='/leistungen/digitalisierung-ki/';
  const page=main(url);
  assert.match(page,/Prozessabbild Ihrer Anlage mit KI/);
  assert.match(page,/Wo verliert die Linie Zeit\?/);
  assert.match(page,/Wechsel einer vollen Kiste/);
  assert.match(page,/Verschleiß früh erkennen/);
  for(const path of ['/leistungen/',url])assert.doesNotMatch(pages.get(path),/Maschinenhandbuch|Suchfunktionen|Suche in Ihren technischen Unterlagen/);
});

test('workshop photos and MIBS specifications appear on the corresponding services',()=>{
  const cnc=main('/leistungen/cnc/');
  assert.match(cnc,/services\/serienteile\.jpg/);
  assert.match(cnc,/services\/fraesen\.jpg/);
  const controls=main('/leistungen/steuerungstechnik/').split('</section>')[0].replace(/&nbsp;|\u00a0/g,' ');
  assert.match(main('/leistungen/'),/services\/mibs\.jpg/);
  assert.match(main('/'),/Kundenprojekt MIBS/);
  assert.match(main('/leistungen/'),/\(MIBS\) ist eine Sonderanfertigung/);
  assert.match(pages.get('/leistungen/steuerungstechnik/'),/<meta name="description" content="[^"]*Sonderanfertigung/);
  assert.match(controls,/Sonderanfertigung/);
  assert.match(controls,/services\/mibs\.jpg/);
  assert.match(controls,/Mobiles Inbetriebnahmesystem/);
  assert.ok(controls.includes('Auf Kundenwunsch legten wir das MIBS für den Betrieb mit 230/400 V AC bzw. 48 V DC aus.'));
  for(const [url,html] of pages){
    if(url.startsWith('/leistungen/'))assert.ok(!links(html).includes('/impressum/#bildnachweise'));
  }
  assert.match(main('/impressum/'),/id="bildnachweise"/);
});

test('Karina has a selectable vacuum plate and a text description without the reference photo',()=>{
  const machines=main('/maschinenpark/');
  assert.match(machines,/data-feature="vacuum"/);
  assert.match(machines,/data-detail="vacuum"/);
  assert.match(machines,/Vakuumpumpe BUSCH R5/);
  for(const html of pages.values())assert.doesNotMatch(html,/karina-vakuum\.jpg/);
});

test('both 3D entry points share one slider, one status and all four examples',()=>{
  assert.ok(links(main('/')).includes('#engineering'));
  for(const url of ['/','/entwicklung/']){
    const html=main(url);
    for(const token of ['id="engineering"','data-scene-seek','data-cad-status']){
      assert.equal(html.split(token).length,2,token);
    }
    assert.doesNotMatch(html,/ax-explorer|data-part-button|data-part-text/);
    assert.equal(html.match(/data-case-button=/g)?.length,4);
    for(const id of ['inspection','packaging','press','dose']){
      assert.equal(html.split('data-application="'+id+'"').length,2);
    }
    assert.equal(html.match(/data-stage-button=/g)?.length,7);
    assert.equal(html.match(/type="range"/g)?.length,1);
  }
});

test('about page has two portrait timelines with five scroll-highlighted milestones each',()=>{
  const team=main('/ueber-uns/');
  const profiles=[...team.matchAll(/<section class="milestone-profile" aria-labelledby="([^"]+)">([\s\S]*?)<\/section>/g)];
  assert.deepEqual(profiles.map(match=>match[1]),['alexander','sebestyen']);
  for(const [,id,profile] of profiles){
    assert.ok(profile.includes('<h2 id="'+id+'">'));
    assert.match(profile,/<figure class="milestone-portrait"><img /);
    const list=profile.match(/<ol class="milestone-list">([\s\S]*?)<\/ol>/)[1];
    assert.equal(list.match(/<li>/g)?.length,5);
  }
  assert.match(team,/href="\/public\/milestones\.css/);
  assert.match(team,/src="\/public\/milestones\.js/);
});
