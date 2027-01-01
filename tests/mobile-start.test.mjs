import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const pages=['index.html','catalog.html','preview.html'];
test('first HTML paint defers buyer layout until account resolution and retains seller shell',async()=>{
 for(const path of pages){const t=await readFile(path,'utf8');assert(t.includes('<body>'));assert(t.includes('id="startupSplash" class="startup-splash" hidden'));assert(!t.includes('class="buyer-preflight"'));assert(t.includes('data-account-boot="true"'));assert(t.includes('initialAccountResolved'));assert(t.includes('class="boot-seller-shell')||t.includes('sw-shell boot-seller-shell'));assert(t.includes('id="sellerStartTemplate"'));assert(!t.includes('requestAnimationFrame(finish)'));assert(!t.includes('requestAnimationFrame(finish)')); assert(!t.includes('https://esm.sh/@supabase'));if(path!=='preview.html'){assert(t.includes('vendor/supabase/supabase-2.117.3.js'));assert(t.includes('const {createClient}=window.supabase;'));}
 const f=t.slice(t.indexOf('function sellerResume(){'),t.indexOf('function render(){'));assert(f.includes("$('#sellerStartTemplate').innerHTML"));assert(!f.includes('seller-session-brand'));
 }
});
test('actual seller refresh finishes while secondary customer records are unresolved; identity still verified first',async()=>{
 const t=await readFile('index.html','utf8'),source=t.slice(t.indexOf('async function refresh(){'),t.indexOf('async function act('));
 const uid='11111111-1111-4111-8111-111111111111',sid='22222222-2222-4222-8222-222222222222',calls=[];
 const tables={profiles:{id:uid,role:'seller',disabled:false},stores:[{id:sid,owner_id:uid,name:'متجر اختبار',approved:true,removed:false}],products:[],orders:[],seller_categories:[],catalog_categories:[],product_variants:[],product_stock_movements:[],delivery_settings:{platform_fee:500,delivery_fee:1000},delivery_workers:null,delivery_payments:[],driver_profiles:null,store_pickups:[],seller_workspace_settings:{settings:{}}};
 const query=table=>{const q={};for(const method of ['select','eq','order','limit','maybeSingle','is','in'])q[method]=()=>q;q.then=(resolve,reject)=>{calls.push(table);return Promise.resolve({data:tables[table]??[],error:null}).then(resolve,reject)};return q;};
 const ctx={refreshId:0,user:null,profile:null,ownStore:null,viewMode:'seller',dataReady:false,publicStoreId:null,tab:'account',ADMIN_PORTAL:false,D:{catalog:[],variants:[],pickups:[],cart:[]},CATS:[],hideTypedSections(){},db:{auth:{getSession:async()=>({data:{session:{user:{id:uid}}}})},from:query,rpc:async()=>({data:[]}),storage:{from:()=>({getPublicUrl:()=>({data:{publicUrl:''}})})}},withTimeout:p=>p,check:r=>r.data,unavailableSession:()=>false,sessionStorage:{getItem:()=>null,removeItem(){}},localStorage:{getItem:()=> 'seller'},workspace:{load:()=>new Promise(()=>{})},loadUsed:async()=>{},loadReset:async()=>{},loadRatings:async()=>{},restoreRoute(){},error:e=>{throw e},fromOrder:o=>o,rendered:0,save(){},resumePurchaseAfterLogin(){},finishAccountEntry(){},$:()=>({hidden:false})};
 ctx.canSell=()=>ctx.profile?.role==='seller'&&ctx.ownStore?.ok===true;ctx.rememberMode=m=>ctx.viewMode=m;ctx.render=()=>ctx.rendered++;
 ctx.orderRead=()=>ctx.db.from('orders').select('*,order_items(*),order_customer_actions(*)');vm.createContext(ctx);vm.runInContext(source,ctx);
 const done=ctx.refresh();let timer;try{await Promise.race([done,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('secondary records blocked page')),100)})]);}finally{clearTimeout(timer);}
 assert.equal(ctx.dataReady,true);assert.equal(ctx.profile.id,uid);assert.equal(ctx.ownStore.id,sid);assert(ctx.rendered>0);assert(calls.includes('profiles'));assert(calls.includes('stores'));assert(calls.includes('catalog_categories'));assert(calls.includes('delivery_settings'));assert.equal(ctx.deliverySettings.delivery_fee,1000);
});
test('pinned local browser SDK exposes the unchanged client/session/storage API without a CDN fetch',async()=>{
 const ctx={self:null,fetch,Headers,Request,Response,URL,URLSearchParams,AbortController,TextEncoder,TextDecoder,setTimeout,clearTimeout,setInterval,clearInterval,console,crypto:globalThis.crypto,WebSocket:globalThis.WebSocket};ctx.self=ctx;vm.createContext(ctx);vm.runInContext(await readFile('tests/supabase-2.57.0.js','utf8'),ctx);
 assert.equal(typeof ctx.supabase.createClient,'function');const client=ctx.supabase.createClient('https://example.supabase.co','test-public-anon-key',{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 assert.equal(typeof client.auth.getSession,'function');assert.equal(typeof client.from('products').select,'function');assert.equal(typeof client.rpc,'function');assert(client.storage.from('products').getPublicUrl('a.jpg').data.publicUrl.endsWith('/products/a.jpg'));
 const session=await client.auth.getSession();assert.equal(session.error,null);assert.equal(session.data.session,null);
});


test('the whole opening animation is seen, even on a slow phone; a tap leaves at once; it always hands over to the site',async()=>{
 const t=await readFile('index.html','utf8'),start=t.indexOf('<script>',t.indexOf('id="startupSplash"'))+8,source=t.slice(start,t.indexOf('</script>',start));
 assert.ok(t.includes('class="ss-logo"')&&t.includes('class="ss-name"'),'animated Shatra logo and name are in the splash');
 // Haider's own pace, and the page follows only when the last part has ended.
 const parts=Object.fromEntries([...t.matchAll(/#startupSplash\.play \.ss-\w+\{animation:(ss\w+) ([\d.]+)s ([\d.]+)s/g)].map(([,n,long,wait])=>[n,[+long,+wait]]));
 assert.deepEqual(parts,{ssFlow:[1.2,.6],ssDrop:[.7,1.9],ssShadow:[.7,1.9],ssWrite:[1.4,1.9]});
 const length=+/LENGTH=(\d+)/.exec(source)[1];assert.equal(length,Math.round(1000*Math.max(...Object.values(parts).map(([a,b])=>a+b))));
 const run=(ready=true)=>{const dataset=ready?{appReady:'true'}:{},timers=[],events={},page={},splashEvents={},classes=new Set(),cls=new Set(),sent=[],anims=[{animationName:'ssPop',currentTime:0},{animationName:'ssWrite',currentTime:0}];let now=1000,next=null;
  const splash={hidden:true,offsetWidth:1,getAnimations:()=>anims,classList:{add:(...k)=>k.forEach(x=>cls.add(x)),remove:(...k)=>k.forEach(x=>cls.delete(x)),contains:k=>cls.has(k)},addEventListener:(k,f)=>splashEvents[k]=f};
  const c={document:{getElementById:()=>splash,documentElement:{dataset},visibilityState:'visible',addEventListener:(k,f)=>page[k]=f,dispatchEvent:e=>sent.push(e.type),body:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}}},window:{addEventListener:(k,f)=>events[k]=f},setTimeout:(fn,ms)=>timers.push({fn,ms}),clearTimeout(){},Date:{now:()=>now},requestAnimationFrame:f=>{next=f},Event:class{constructor(type){this.type=type}}};
  vm.runInNewContext(source,c);const fire=ms=>timers.filter(x=>x.ms===ms).at(-1).fn();
  // One frame after `gap` ms: the browser moves every running part by the whole gap first, then calls the page.
  const frame=gap=>{now+=gap;for(const a of anims)a.currentTime+=gap;const f=next;next=null;f?.(now)},play=(ms,step=16)=>{for(let at=0;at<ms;at+=step)frame(step)};
  return {timers,fire,frame,play,events,page,splashEvents,classes,cls,splash,dataset,sent,anims};};
 let r=run();assert.equal(r.splash.hidden,false);assert.ok(r.classes.has('starting'));assert.ok(r.cls.has('open'),'the map itself shows at once');assert.equal(r.cls.has('play'),false,'waits for the page scripts before playing');
 r.page.DOMContentLoaded();assert.ok(r.cls.has('play'),'does not wait for pictures and fonts');
 r.play(3200);assert.equal(r.cls.has('leaving'),false,'the name is still being written');r.play(200);assert.ok(r.cls.has('leaving'),'no idle wait after it');
 r.fire(350);assert.equal(r.splash.hidden,true);assert.equal(r.classes.has('starting'),false);assert.deepEqual(r.sent,['souq:opened']);
 r=run();r.fire(900);assert.ok(r.cls.has('play'),'starts by itself on a slow connection');
 // A phone that freezes for two seconds while the river is running goes on from the same place.
 r=run();r.page.DOMContentLoaded();r.play(1008);r.frame(2000);assert.ok(r.anims[1].currentTime<1200,'nothing is jumped over');assert.ok(r.anims[0].currentTime>=3000,'the map itself is left alone');r.play(2000);assert.equal(r.cls.has('leaving'),false);r.play(300);assert.ok(r.cls.has('leaving'));
 // Ten frames a second is slow, not frozen: the animation keeps its own pace.
 r=run();r.page.DOMContentLoaded();r.play(3200,100);assert.equal(r.cls.has('leaving'),false);r.play(300,100);assert.ok(r.cls.has('leaving'));
 r=run(false);r.page.DOMContentLoaded();r.play(3400);assert.equal(r.cls.has('leaving'),false,'waits while the first screen is loading');r.dataset.appReady='true';r.fire(60);assert.ok(r.cls.has('leaving'),'then hands straight over to the ready screen');
 r=run(false);r.page.DOMContentLoaded();r.play(3400);r.frame(700);r.fire(60);assert.ok(r.cls.has('leaving'),'past 4 seconds the page shows its own loading');
 // A tap leaves at once, before the animation has started and even while the account is still loading.
 for(const type of ['pointerdown','click']){r=run(false);r.splashEvents[type]();assert.ok(r.cls.has('leaving')&&r.cls.has('skipped'),type);r.fire(100);assert.equal(r.splash.hidden,true);assert.equal(r.classes.has('starting'),false);}
 assert.match(t,/#startupSplash\.leaving\{[^}]*pointer-events:none/,'a second tap already reaches the page');
 r=run();r.fire(20000);assert.equal(r.splash.hidden,true,'never traps the user');
 r=run();r.events.pageshow({persisted:true});assert.equal(r.splash.hidden,true);
 // A new version of the site reloads the page by itself: never in the middle of the animation.
 assert.match(t,/createFreshVersion\(\{busy:[^}]*classList\.contains\('starting'\)/);assert.match(t,/addEventListener\('souq:opened',\(\)=>fresh\.attempt\(\)\)/);
});
test('the map screen comes before every stylesheet, on the phone launch colour, so nothing shows before it',async()=>{
 const launch=JSON.parse(await readFile('manifest.webmanifest','utf8')).background_color;
 for(const path of pages){const t=await readFile(path,'utf8'),map=t.indexOf('id="startupSplash"'),script=t.indexOf('</script>',map);
  assert.ok(map>0&&t.indexOf('<body>')<map);
  const before=t.slice(0,script).replace(/<!--[^]*?-->/g,'');assert.doesNotMatch(before,/rel="?stylesheet/,`${path}: no stylesheet may hold back the first paint`);assert.doesNotMatch(before,/<script[^>]* src=/,`${path}: no outside script may hold back the first paint`);
  assert.match(before,/html #startupSplash\{[^}]*background:#fff!important/);assert.match(before,/html body\.starting\{[^}]*background:#fff!important/);assert.match(before,/themeMeta\.content='#ffffff'/);assert.equal(launch,'#ffffff');
  assert.doesNotMatch(t,/body\.starting[^{}]*\{background:#(?!fff)/,`${path}: no older dark opening colour is left`);
 }
});
