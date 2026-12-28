import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('index.html','utf8');
const source=html.slice(html.indexOf('const HOME_PANELS='),html.indexOf("document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches?.('[role=\"link\"]"));
// A small page: a tap lands on `target`, which answers closest() from the list of what it sits in.
function page({open=false,focus=false,selection=''}={}){
 const calls=[],listeners={},link=(a,v)=>({dataset:{a,v}});
 const panel={querySelector:s=>s.includes('.sq-head [data-a]')?link('tab','usedPage'):null},other={querySelector:()=>link('marketSection','stores')};
 const context={A:{tab:(v)=>calls.push('tab:'+v),usedOpen:v=>calls.push('usedOpen:'+v),marketSection:v=>calls.push('marketSection:'+v)},Math,String,getSelection:()=>selection,
  document:{addEventListener:(type,fn)=>{listeners[type]=fn},querySelector:()=>open?{}:null,activeElement:{matches:()=>focus}}};
 vm.createContext(context);vm.runInContext(source,context);
 const target=inside=>({closest:s=>s.includes('home-feed-chunk')?inside.panel||null:s==='article'?inside.item||null:s.startsWith('button')?inside.button||null:null});
 const tap=(inside,{from=inside,dx=0,button=0}={})=>{listeners.pointerdown({isPrimary:true,button,target:target(from),clientX:100,clientY:100});context.event={target:target(inside),clientX:100+dx,clientY:100};vm.runInContext('openHomePanel(event)',context);return calls.splice(0)};
 return {tap,panel,other,item:{querySelector:()=>link('usedOpen','one')}};
}
test('a tap on an empty place of a home panel opens the page its title leads to',()=>{
 const {tap,panel}=page();assert.deepEqual(tap({panel}),['tab:usedPage']);
});
test("a tap on an item's card opens the item, and its own buttons keep their own action",()=>{
 const {tap,panel,item}=page();assert.deepEqual(tap({panel,item}),['usedOpen:one']);assert.deepEqual(tap({panel,item,button:{}}),[]);
});
test('a drag, another mouse button, a press that began elsewhere and a tap outside the panels open nothing',()=>{
 const {tap,panel,other}=page();
 assert.deepEqual(tap({panel},{dx:40}),[]);assert.deepEqual(tap({panel},{button:2}),[]);assert.deepEqual(tap({panel},{from:{panel:other}}),[]);assert.deepEqual(tap({}),[]);
});
test('a tap that only closes something open over the page, or leaves a field, opens nothing',()=>{
 for(const state of [{open:true},{focus:true},{selection:'نص'}]){const {tap,panel}=page(state);assert.deepEqual(tap({panel}),[],JSON.stringify(state))}
});
test('every home panel has one way in: its «الكل» button, or its title where there is no such button',()=>{
 const home=html.slice(html.indexOf('const sectionRow='),html.indexOf('var homeFeedIO=null'));
 for(const [title,action,value] of [['الأقسام','marketSection','materials'],['سوق المستعمل','tab','usedPage'],['سوق الجديد','marketSection','materials'],['متاجر الشطرة','marketSection','stores']]){
  const at=home.indexOf(title+'</h2>');assert.ok(at>0,title);assert.match(home.slice(at,at+260),new RegExp('<button[^>]*data-a="'+action+'" data-v="'+value+'"'),title);
 }
 assert.match(home,/<h2><span role="link" tabindex="0" data-a="marketSection" data-v="materials">لبيتك وعائلتك</);
 const feed=html.slice(html.indexOf('function startHomeFeed('),html.indexOf('function storesPage('));
 assert.match(feed,/role="link" tabindex="0" data-a="'\+go\[0\]/);
 for(const go of ["['marketSection','materials']","['pickcat',c]","['tab','usedPage']","['offers','']"])assert.ok(feed.includes('go:'+go),go);
 // iPhones report a tap on a plain area only when it shows a pointer.
 assert.match(readFileSync('market-frames.css','utf8'),/\.home-feed-chunk\{cursor:pointer/);
});
