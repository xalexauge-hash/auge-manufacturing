import test from 'node:test';
import assert from 'node:assert/strict';
import Eleventy from '@11ty/eleventy';
import services from '../_data/serviceDetails.js';

const build=new Eleventy('.', 'work/structure-test', {quietMode:true});
const output=await build.toJSON();
const pages=new Map(output.filter(p=>p.url && p.url.endsWith("/")).map(p=>[p.url,p.content]));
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
    const work=page.match(/<section[^>]*id="vorgehen"[^>]*>([\s\S]*?)<\/section>/)[1];
    assert.equal(work.match(/<h2\b/g)?.length,1);
    assert.ok(page.includes(service.detailImage));
    for(const paragraph of service.delivery)assert.equal(page.split(paragraph).length,2);
  }
  assert.match(main('/leistungen/sondermaschinen/'),/Unsere Partnerfirmen erstellen das Sicherheitskonzept/);
  assert.match(main('/leistungen/steuerungstechnik/'),/FAIRINO, Stäubli oder ein anderer Hersteller.*Roboter Ihrer Wahl/);
});

test('service links, machine controls and 3D selectors use labels and icons without serial numbers',()=>{
  for(const path of ['/','/entwicklung/','/maschinenpark/']){
    assert.doesNotMatch(main(path),/>(?:\s*<span[^>]*>)?\s*0[1-9](?:\s|<)/);
  }
  const machines=main('/maschinenpark/');
  for(const kind of ['feature','detail']){
    const buttons=[...machines.matchAll(new RegExp('<button[^>]+data-'+kind+'="[^"]+"[^>]*>([\\s\\S]*?)</button>','g'))];
    assert.equal(buttons.length,5);
    for(const [,body] of buttons)assert.match(body,/<svg /);
  }
});

test('home introduces the four strengths and retains both project and service routes',()=>{
  const home=main('/');
  assert.ok(links(home).includes('/leistungen/'));
  assert.ok(links(home).includes('/kontakt/'));
  assert.equal(home.match(/class="technical-drawing"/g)?.length,4);
  for(const name of ['Eigene Fertigung','Herstellerunabhängigkeit','Industrial AI','Direkter Kontakt'])assert.ok(home.includes('<h3>'+name+'</h3>'));
});

test('each service includes its specialties, technical diagram and named contact',()=>{
  const counts={sondermaschinen:6,steuerungstechnik:6,'digitalisierung-ki':5,cnc:5};
  for(const {id,title,capabilities} of services){
    const page=main('/leistungen/'+id+'/');
    assert.equal(page.match(/<details>/g)?.length,counts[id]);
    assert.equal(page.match(/class="technical-drawing"/g)?.length,1);
    for(const [label,copy] of capabilities){
      assert.ok(page.includes('<summary>'+label+'</summary>'));
      assert.ok(page.includes('<p>'+copy+'</p>'));
    }
    const person='Alexander Augé';
    const mail=links(page).filter(h=>h.startsWith('mailto:'));
    assert.equal(mail.length,1);
    assert.equal(decodeURIComponent(mail[0]),'mailto:info@auge-manufacturing.de?subject=An '+person+' – '+title);
  }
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
  assert.match(main('/'),/<small>Roboterintegration und Steuerungstechnik<\/small>/);
  assert.match(main('/leistungen/'),/\(MIBS\) ist eine Sonderanfertigung/);
  assert.match(pages.get('/leistungen/steuerungstechnik/'),/<meta name="description" content="[^"]*SPS-Steuerungen.*Roboter.*Betrieb/);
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
    assert.doesNotMatch(html,/ax-explorer|data-application|data-cycle=|data-part-button|data-part-text/);
    assert.equal(html.match(/data-case-button=/g)?.length,4);
    for(const id of ['inspection','packaging','press','dose']){
      assert.equal(html.split('data-case-button="'+id+'"').length,2);
    }
    assert.equal(html.match(/data-stage-button=/g)?.length,7);
    const phases=[...html.matchAll(/data-stage-button="\d"[^>]*>\s*([^<]+)<\/button>/g)].map(m=>m[1]);
    assert.deepEqual(phases,['Aufgabenstellung','Konzeptentwicklung','Engineering','Teilefertigung','Maschinenmontage','Inbetriebnahme','Auslieferung &amp; Integration']);
    assert.doesNotMatch(html,/Deployment/i);
    assert.equal(html.match(/type="range"/g)?.length,1);
  }
});

test('about page has three portrait timelines with professional milestones',()=>{
  const team=main('/ueber-uns/');
  assert.match(team,/<h1>Über AUGÉ Manufacturing<\/h1>/);
  assert.doesNotMatch(team,/Zusammenhänge verstehen|Machbarkeit offen besprechen|Praxisnah entwickeln/);
  assert.equal(links(team).filter(h=>h.startsWith('mailto:')).length,3);
  assert.match(team,/<h2>Ihre Ansprechpartner<\/h2>/);
  assert.doesNotMatch(team,/Kuchenbauer, M\.Sc/);
  for(const company of ['BMW Werk München','XXL Mechanika Kft.','Wescaling Ltd.','QED-Tech Kft.','Tolokai AI BV','NeoScout OÜ','Siemens','Mercedes-Benz Consulting','QUARTERBACK'])assert.ok(team.includes(company),company);
  const profiles=[...team.matchAll(/<section class="milestone-profile" aria-labelledby="([^"]+)">([\s\S]*?)<\/section>/g)];
  assert.deepEqual(profiles.map(match=>match[1]),['alexander','sebestyen','maximilian']);
  for(const [,id,profile] of profiles){
    assert.ok(profile.includes('<h2 id="'+id+'">'));
    assert.match(profile,/<figure class="milestone-portrait"><img /);
    const list=profile.match(/<ol class="milestone-list">([\s\S]*?)<\/ol>/)[1];
    assert.equal(list.match(/<li>/g)?.length,id==='sebestyen'?6:5);
  }
  assert.match(team,/href="\/public\/milestones\.css/);
  assert.match(team,/src="\/public\/milestones\.js/);
});

const origin='https://auge-manufacturing.de';
test('sitemap, robots, metadata and organization agree across all public routes',()=>{
  const sitemap=output.find(p=>p.url==='/sitemap.xml').content;
  const robots=output.find(p=>p.url==='/robots.txt').content;
  assert.equal(robots.trim(),'User-agent: *\nAllow: /\n\nSitemap: '+origin+'/sitemap.xml');
  const locations=Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]);
  const titles=new Set(), expected=[];
  for(const [url,html] of pages){
    const title=html.match(/<title>(.+?)<\/title>/)[1];
    assert.ok(!titles.has(title),title);
    titles.add(title);
    assert.ok(!html.includes('https://www.auge-manufacturing.de'),url);
    assert.deepEqual([...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m=>m[1]),[origin+url]);
    assert.ok(html.includes('property="og:url" content="'+origin+url+'"'));
    if(url==='/success/')assert.match(html,/noindex/);
    if(!html.includes('noindex'))expected.push(origin+url);
    const schema=Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),m=>JSON.parse(m[1]));
    const [org,service]=schema;
    assert.equal(org['@type'],'Organization');
    assert.equal(org['@id'],origin+'/#organization');
    assert.equal(org.url,origin+'/');
    const detail=services.find(s=>url==='/leistungen/'+s.id+'/');
    assert.equal(schema.length,detail?2:1);
    if(detail){
      assert.equal(service['@type'],'Service');
      assert.equal(service['@id'],origin+url+'#service');
      assert.equal(service.provider['@id'],org['@id']);
      assert.equal(service.description,detail.description);
      assert.ok(main(url).includes(service.description));
      assert.ok(links(main('/kontakt/')).includes(url+'#einstieg'));
    }
  }
  assert.deepEqual(locations.sort(),expected.sort());
});

test('internal page links and fragments resolve, models are readable without scripts',()=>{
  for(const [url,html] of pages){
    for(const href of links(html)){
      const target=new URL(href,origin+url);
      if(target.origin!==origin||target.pathname.startsWith('/public/'))continue;
      assert.ok(pages.has(target.pathname),url+' → '+href);
      if(target.hash)assert.ok(pages.get(target.pathname).includes('id="'+target.hash.slice(1)+'"'),url+' → '+href);
    }
  }
  for(const url of ['/','/entwicklung/']){
    const models=main(url).match(/<details class="ax-models">([\s\S]+?)<\/details>/)[1];
    assert.equal(models.match(/<dd>[^<]+<\/dd>/g)?.length,4);
  }
});
