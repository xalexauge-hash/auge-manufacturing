import test from 'node:test';
import assert from 'node:assert/strict';
import Eleventy from '@11ty/eleventy';
import services from '../_data/serviceDetails.js';

const build=new Eleventy('.', 'work/structure-test', {quietMode:true});
const pages=new Map((await build.toJSON()).filter(p=>p.url).map(p=>[p.url,p.content]));
const main=url=>pages.get(url).match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
const links=html=>Array.from(html.matchAll(/<a\b[^>]*href="([^"]+)"/g),m=>m[1]);

test('all pages have one primary heading and the same five menu destinations',()=>{
  const targets=['/leistungen/','/entwicklung/','/maschinenpark/','/ueber-uns/','/kontakt/'];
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

test('both 3D entry points share one slider, one status and all four examples',()=>{
  assert.ok(links(main('/')).includes('#engineering'));
  for(const url of ['/','/entwicklung/']){
    const html=main(url);
    for(const token of ['id="engineering"','data-scene-seek','data-cad-status']){
      assert.equal(html.split(token).length,2,token);
    }
    assert.equal(html.match(/data-case-button=/g)?.length,4);
    assert.equal(html.match(/data-stage-button=/g)?.length,7);
    assert.equal(html.match(/type="range"/g)?.length,1);
  }
});

test('profile navigation and station links always have a unique target',()=>{
  const team=main('/ueber-uns/');
  const anchors=links(team).filter(href=>href.startsWith('#'));
  assert.equal(anchors.length,10);
  assert.equal(new Set(anchors).size,anchors.length);
  for(const hash of anchors)assert.equal(team.split('id="'+hash.slice(1)+'"').length,2,hash);
  assert.equal(team.match(/class="milestone-list"/g)?.length,2);
  assert.match(team,/src="\/public\/milestones\.js/);
});
