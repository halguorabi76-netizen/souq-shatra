import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createFreshVersion,keepSavedCopies,OPEN} from '../fresh-version.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const settle=()=>new Promise(r=>setTimeout(r,5));

// A page of version `mine` on a site that serves version `site`.
function page({mine=10,site=10,busy=()=>false}={}){
 let clock=1e6;const p={site,reloads:0,saved:0,asked:[],open:false,online:true,updated:0,on:{},timers:[],store:new Map()};
 const env={Date:{now:()=>clock},
  document:{visibilityState:'visible',readyState:'complete',addEventListener:(t,f)=>{(p.on[t]||=[]).push(f)},querySelector:s=>s.startsWith('meta')?{content:'souq-shatra-design-v'+mine}:s===OPEN&&p.open?{}:null},
  fetch:async url=>{p.asked.push(url);if(!p.online)throw new TypeError('offline');return new Response(`const CACHE = 'souq-shatra-design-v${p.site}';`)},
  navigator:{serviceWorker:{getRegistration:async()=>({update:async()=>{p.updated++}})}},
  sessionStorage:{getItem:k=>p.store.get(k)??null,setItem:(k,v)=>p.store.set(k,v)},location:{reload:()=>{p.reloads++}},
  setTimeout:(f,ms)=>p.timers.push([f,ms]),setInterval:(f,ms)=>p.timers.push([f,ms])};
 const fresh=createFreshVersion({env,busy,save:()=>{p.saved++}});fresh.watch();
 const fire=(type,target={})=>p.on[type].forEach(f=>f({type,target}));
 return Object.assign(p,{fresh,fire,pass:ms=>{clock+=ms},comeBack:async()=>{fire('visibilitychange');await settle()},opening:async()=>{p.timers[0][0]();await settle()},tick:async()=>{p.timers[1][0]();await settle()}});
}
const field=(value,type='text')=>({value,type,isConnected:true,matches:s=>/input/.test(s)});

test('coming back to an app that was left open loads the new version, and keeps the place',async()=>{
 const p=page({site:11});await p.comeBack();assert.equal(p.reloads,1);assert.equal(p.saved,1);assert.equal(p.updated,1);
});
test('nothing reloads when the page is the newest, when the site still serves an older one, or without a connection',async()=>{
 for(const site of [10,9]){const p=page({site});await p.comeBack();await p.opening();assert.equal(p.reloads,0)}
 const p=page({site:11});p.online=false;await p.comeBack();assert.equal(p.reloads,0);p.online=true;await p.comeBack();assert.equal(p.reloads,1);
});
test('a page that opened from an old saved copy notices it by its own number',async()=>{
 const p=page({mine:9,site:11});await p.opening();assert.equal(p.reloads,1);
 const slow=page({mine:9,site:11});slow.pass(20e3);await slow.opening();assert.equal(slow.reloads,0,'someone already reading is left alone');await slow.comeBack();assert.equal(slow.reloads,1);
});
test('words being written, an open window, a photo being picked and a save under way all come first',async()=>{
 let saving=true;const p=page({site:11,busy:()=>saving});await p.comeBack();assert.equal(p.reloads,0);saving=false;
 p.open=true;await p.comeBack();assert.equal(p.reloads,0);p.open=false;
 const words=field('وصف طويل');p.fire('input',words);await p.comeBack();assert.equal(p.reloads,0);
 const file=field('','file');words.value='';p.fire('click',file);await p.comeBack();assert.equal(p.reloads,0,'the photo list of the phone hides the page');
 p.fire('change',file);await p.comeBack();assert.equal(p.reloads,0,'the chosen photo is still on the page');
 file.isConnected=false;await p.comeBack();assert.equal(p.reloads,1);
});
test('a search is not something to lose, and an emptied field is not either',async()=>{
 const p=page({site:11});p.fire('input',field('حذاء','search'));p.fire('input',field(''));await p.comeBack();assert.equal(p.reloads,1);
});
test('a phone that keeps getting the old page does not reload forever',async()=>{
 const p=page({site:11});await p.comeBack();await p.comeBack();await p.comeBack();assert.equal(p.reloads,1);
 p.pass(11*60e3);await p.comeBack();assert.equal(p.reloads,2);p.site=12;await p.comeBack();assert.equal(p.reloads,3,'a newer one is tried at once');
});
test('a screen left open loads it after two quiet minutes only',async()=>{
 const p=page({site:11});p.pass(119e3);await p.tick();assert.equal(p.reloads,0);p.fire('scroll');p.pass(60e3);await p.tick();assert.equal(p.reloads,0);p.pass(70e3);await p.tick();assert.equal(p.reloads,1);
});
test('the saved copies are set up even when the page has already loaded',async()=>{
 for(const readyState of ['complete','loading']){
  const calls=[];let onload;const env={navigator:{serviceWorker:{register:async(...a)=>{calls.push(a);return {update:async()=>{}}}}},location:{protocol:'https:'},document:{readyState},addEventListener:(t,f)=>{onload=f}};
  keepSavedCopies(env);if(readyState==='loading'){assert.equal(calls.length,0);onload()}assert.equal(calls.length,1);
 }
 // One address for both, so the market and the administration do not replace each other's copies.
 for(const f of ['index.html','admin-app.js']){assert.match(read(f),/^keepSavedCopies\(\);$/m);assert.doesNotMatch(read(f),/serviceWorker\.register/)}
});

// The real sw.js, with saved copies kept in memory.
function worker(site){
 const store=new Map(),on={},key=r=>new URL(typeof r==='string'?r:r.url,'https://souq.test/shop/').href;
 const cache={put:async(r,res)=>{store.set(key(r),await res.text())},match:async r=>store.has(key(r))?new Response(store.get(key(r))):undefined,addAll:async()=>{}};
 const timers=[];
 const context={URL,Response,Request,AbortController,Promise,Array,Map,caches:{open:async()=>cache,match:cache.match,keys:async()=>[]},fetch:(r,o)=>site(key(r),o),clearTimeout:t=>{if(timers[t])timers[t].off=true},setTimeout:(f,ms)=>timers.push({f,ms})-1,
  self:{addEventListener:(t,f)=>{on[t]=f},location:{origin:'https://souq.test'}}};
 vm.runInNewContext(read('sw.js').replaceAll("new Request('./","new Request('https://souq.test/shop/"),context);
 const ask=(url,mode='cors')=>{let answer;on.fetch({request:{url,mode,method:'GET'},respondWith:p=>{answer=p},waitUntil:()=>{}});return answer};
 return {ask,store,timers};
}
test('the question about the newest version always reaches the site, never a saved copy',async()=>{
 const w=worker(async()=>new Response('new'));
 assert.equal(w.ask('https://souq.test/shop/sw.js?now=1'),undefined);assert.equal(w.ask('https://souq.test/shop/sw.js'),undefined);assert.equal(w.store.size,0);
 assert.equal(await (await w.ask('https://souq.test/shop/a.js?v=1')).text(),'new');
});
test('without a connection each page gives its own saved copy, and other pages never replace the market',async()=>{
 let on=true;const w=worker(async url=>{if(!on)throw new TypeError('offline');return new Response(url)}),base='https://souq.test/shop/';
 for(const p of ['','terms.html','admin.html','index.html?view=stores'])await w.ask(base+p,'navigate');on=false;
 assert.equal(await (await w.ask(base,'navigate')).text(),base+'index.html?view=stores');assert.equal(await (await w.ask(base+'terms.html','navigate')).text(),base+'terms.html');
 assert.equal(await (await w.ask(base+'admin','navigate')).text(),base+'admin.html');assert.equal((await w.ask(base+'privacy.html','navigate')).status,503);
});
test('a slow line gets longer once the site has answered',async()=>{
 const w=worker(async()=>new Response('page'));await w.ask('https://souq.test/shop/','navigate');
 assert.deepEqual(w.timers.map(t=>t.ms),[8000,20000]);assert.ok(w.timers.every(t=>t.off));
});
test('every page says which version it is, and it is the one the site announces',()=>{
 const version=read('sw.js').match(/souq-shatra-design-v\d+/)[0];
 for(const f of ['index.html','admin.html','catalog.html'])assert.equal(read(f).match(/<meta name="site-build" content="([^"]*)">/)?.[1],version,f+': run npm run build');
 assert.match(read('scripts/build.mjs'),/withVersion/);
});
