import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {b64,unb64,pushHost,encrypt,vapid,target,createHandler} from '../supabase/functions/push/index.ts';
import {createPush} from '../push-client.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),html=read('index.html');
const enc=new TextEncoder(),dec=new TextDecoder();
async function phone(){
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),auth=crypto.getRandomValues(new Uint8Array(16));
 const pub=new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey));
 // What a browser does when a notice arrives (RFC 8291).
 async function open(body){
  const salt=body.slice(0,16),n=body[20],server=body.slice(21,21+n),data=body.slice(21+n);
  const key=await crypto.subtle.importKey('raw',server,{name:'ECDH',namedCurve:'P-256'},false,[]),shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:key},pair.privateKey,256));
  const hkdf=async(s,ikm,info,len)=>new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:s,info},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),len*8));
  const ikm=await hkdf(auth,shared,new Uint8Array([...enc.encode('WebPush: info\0'),...pub,...server]),32);
  const aes=await crypto.subtle.importKey('raw',await hkdf(salt,ikm,enc.encode('Content-Encoding: aes128gcm\0'),16),'AES-GCM',false,['decrypt']);
  const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:await hkdf(salt,ikm,enc.encode('Content-Encoding: nonce\0'),12)},aes,data));
  assert.equal(plain.at(-1),2);return dec.decode(plain.slice(0,-1));
 }
 return {p256dh:b64(pub),auth:b64(auth),open};
}
test('a phone notice is encrypted so that only that phone can read it',async()=>{
 const p=await phone(),text='{"title":"رسالة جديدة"}',body=await encrypt(p.p256dh,p.auth,text);
 assert.equal(await p.open(body),text);assert.ok(!dec.decode(body).includes('رسالة'));
 const other=await phone();await assert.rejects(other.open(body));
});
test('the sender proves who it is with a signature the notification service can check',async()=>{
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),pub=b64(await crypto.subtle.exportKey('raw',pair.publicKey));
 const header=await vapid('https://fcm.googleapis.com',pub,await crypto.subtle.exportKey('jwk',pair.privateKey),'https://example.test'),[,jwt,k]=/^vapid t=([^,]+), k=(.+)$/.exec(header),[h,c,s]=jwt.split('.');
 assert.equal(k,pub);assert.ok(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pair.publicKey,unb64(s),enc.encode(h+'.'+c)));
 const claims=JSON.parse(dec.decode(unb64(c)));assert.equal(claims.aud,'https://fcm.googleapis.com');assert.ok(claims.exp*1000-Date.now()<=24*3600e3);
});
test('notices only ever go to the browsers\' own services, and a tap opens the right conversation',()=>{
 for(const ok of ['https://fcm.googleapis.com/fcm/send/x','https://web.push.apple.com/x','https://updates.push.services.mozilla.com/x'])assert.ok(pushHost(ok));
 for(const no of ['https://evil.test/x','http://fcm.googleapis.com/x','https://fcm.googleapis.com.evil.test/x','https://fcm.googleapis.com:8443/x','https://a@fcm.googleapis.com/x','nonsense'])assert.equal(pushHost(no),null);
 const id='11111111-2222-3333-4444-555555555555';
 assert.equal(target({event_key:`chat:used:${id}:${id}`}),'./?chat='+encodeURIComponent(`used:${id}:${id}`));assert.equal(target({event_key:'order:1'}),'./?notices=1');assert.equal(target({event_key:'chat:https://evil.test'}),'./?notices=1');
});
async function server({phones,row={recipient_id:'u',event_key:'order:1',title:'طلب جديد',body:'وصلك طلب',read_at:null},status=201}={}){
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),calls=[];
 const cfg={public_key:b64(await crypto.subtle.exportKey('raw',pair.publicKey)),private_jwk:await crypto.subtle.exportKey('jwk',pair.privateKey),hook_secret:'s'.repeat(48)};
 const handler=createHandler({url:'https://db.invalid',serviceKey:'server-only',fetcher:async(url,o={})=>{calls.push({url,method:o.method,body:o.body,headers:o.headers});
  if(url.endsWith('/rpc/push_config'))return Response.json(cfg);if(url.includes('/account_notifications'))return Response.json(row?[row]:[]);if(url.includes('/push_subscriptions'))return o.method==='DELETE'?new Response(null,{status:204}):Response.json(phones);
  return new Response(null,{status})}});
 const id='11111111-2222-3333-4444-555555555555';
 return {calls,cfg,get:()=>handler(new Request('https://fn.invalid')),post:(secret=cfg.hook_secret)=>handler(new Request('https://fn.invalid',{method:'POST',headers:{'x-push-secret':secret},body:JSON.stringify({id})}))};
}
test('the push function sends one readable notice, hides its secrets, and forgets a phone that is gone',async()=>{
 const p=await phone(),sub={id:'s1',endpoint:'https://fcm.googleapis.com/fcm/send/abc',p256dh:p.p256dh,auth:p.auth};
 const a=await server({phones:[sub]});assert.deepEqual(await (await a.get()).json(),{key:a.cfg.public_key});
 assert.deepEqual(await (await a.post()).json(),{sent:1});
 const sent=a.calls.find(c=>c.url===sub.endpoint);assert.deepEqual(JSON.parse(await p.open(new Uint8Array(sent.body))),{title:'طلب جديد',body:'وصلك طلب',tag:'order:1',url:'./?notices=1'});
 assert.ok(!JSON.stringify(sent.headers).includes('server-only'));
 const wrong=await server({phones:[sub]});assert.equal((await wrong.post('guess')).status,403);assert.ok(!wrong.calls.some(c=>c.url===sub.endpoint));
 const gone=await server({phones:[sub],status:410});assert.deepEqual(await (await gone.post()).json(),{sent:0});assert.ok(gone.calls.some(c=>c.method==='DELETE'&&c.url.endsWith('id=eq.s1')));
 const read=await server({phones:[sub],row:{recipient_id:'u',event_key:'x',title:'t',read_at:'2026-01-01'}});assert.deepEqual(await (await read.post()).json(),{sent:0});assert.ok(!read.calls.some(c=>c.url===sub.endpoint));
});
function device({permission='default',answer='granted',keyOk=true}={}){
 const store=new Map(),saved=[],removed=[];let sub=null;const key=b64(new Uint8Array(65).fill(4));
 const reg={pushManager:{getSubscription:async()=>sub,subscribe:async o=>sub={endpoint:'https://fcm.googleapis.com/fcm/send/1',options:o,toJSON:()=>({keys:{p256dh:'p',auth:'a'}}),unsubscribe:async()=>{sub=null}}}};
 const env={PushManager:class{},Notification:{permission,requestPermission:async()=>env.Notification.permission=answer},navigator:{serviceWorker:{ready:Promise.resolve(reg),getRegistration:async()=>reg}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},fetch:async()=>keyOk?Response.json({key}):new Response('',{status:404})};
 const db={rpc:async(name,args)=>{saved.push([name,args]);return {error:null}},from:()=>({delete:()=>({eq:async(c,v)=>{removed.push(v)}})})};
 return {env,saved,removed,push:createPush({db,url:'https://db.invalid',user:()=>({id:'u'}),env}),has:()=>!!sub};
}
test('a phone is linked after the person allows notices, and unlinked on sign-out',async()=>{
 const d=device();assert.equal(await d.push.canAsk(),true);assert.equal(await d.push.enable(),'on');assert.equal(d.saved[0][0],'save_push_subscription');assert.ok(d.push.on());
 d.push.asked();await d.push.forget();assert.deepEqual(d.removed,['https://fcm.googleapis.com/fcm/send/1']);assert.ok(!d.has());assert.ok(!d.push.on());
 await d.push.sync();assert.equal(d.saved.length,2,'signing in again links the same phone without asking');
 assert.equal(await d.push.disable(),'off');await d.push.sync();assert.equal(d.saved.length,2,'a person who turned notices off is not linked again');
});
test('no question is shown where notices cannot work, were refused, or the server is not ready',async()=>{
 assert.equal(await device({permission:'denied'}).push.canAsk(),false);assert.equal(await device({keyOk:false}).push.canAsk(),false);
 assert.equal(await device({answer:'denied'}).push.enable(),'blocked');
 const bare=createPush({db:{},url:'https://x',user:()=>1,env:{}});assert.equal(bare.supported(),false);assert.equal(await bare.enable(),'failed');assert.equal(await bare.canAsk(),false);
});
test('no field shows an example, and nobody is asked to type an address',()=>{
 for(const file of ['index.html','chat.js','delivery-operations.js','delivery-workspace.js','seller-workspace.js','seller-records.js'])for(const [,text] of read(file).matchAll(/placeholder="([^"]*)"/g))
  assert.doesNotMatch(text,/كاظم|حي|بناية|نقطة دالة|^\d{2,}$|مثال|07x/,file+': '+text);
 assert.doesNotMatch(html,/id="addressText"|id="profileAddress"/);assert.match(html,/أضف موقعي \(GPS\)/);
});
test('people reach each other inside the app: no call or WhatsApp links between customers, shops and drivers',()=>{
 for(const file of ['index.html','chat.js','delivery-operations.js','delivery-workspace.js','seller-workspace.js','seller-records.js'])assert.doesNotMatch(read(file),/href="tel:/,file);
 assert.doesNotMatch(html,/used_listing_contact/);
});
test('the account page has every row: joining, notices, addresses, password, terms, sharing and deletion',()=>{
 const page=html.slice(html.indexOf('function profilePage(){'),html.indexOf('const SETTING_ICONS='));
 assert.ok(page.indexOf('data-v="seller"')<page.indexOf('data-v="driver"'));assert.match(page,/التسجيل كمندوب توصيل','وصّل/);
 for(const action of ['notifications','myAddresses','changePassword','deleteAccountAsk'])assert.match(page,new RegExp('data-a="'+action+'"'));
 assert.equal((page.match(/settingRow\('pin'/g)||[]).length,1);
 assert.match(html,/href="terms\.html"/);assert.match(html,/data-a="shareApp"/);
 const actions=html.slice(html.indexOf('const A={'));for(const name of ['joinAs','proLogin','myAddresses','changePassword','shareApp','legalPage','reportUsed','pushToggle','storeDeleteAsk'])assert.match(actions,new RegExp('\\n  '+name+':'));
 assert.doesNotMatch(html,/driverDeleteAsk/);
 const seller=read('seller-workspace.js');for(const text of ['كلمة السر','شروط الاستخدام','سياسة الخصوصية','شرح التطبيق'])assert.match(seller,new RegExp(text));
});
test('a new seller or driver must choose a password, and it is never kept in long-term storage',()=>{
 const code=html.slice(html.indexOf('function waDraftProblem(d){'),html.indexOf('function passwordField('));
 const check=new Function(code+';return waDraftProblem')(),d={name:'اسم كامل',phone:'07800000000',zone:'shatra',point:{},join:'seller',storeName:'متجر',storeKind:'physical'};
 assert.equal(check(d)[0],'waPassword');assert.equal(check({...d,password:'secret1',password2:'other'})[0],'waPassword2');assert.equal(check({...d,password:'secret1',password2:'secret1'}),null);
 assert.equal(check({...d,join:'driver',vehicle:'دراجة'})[0],'waPassword');assert.equal(check({...d,join:'buyer'}),null);
 const box=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),all:()=>[...m.values()].join()}},local=box(),session=box();
 const keep=html.match(/function waKeep\(r,number\)\{[^\n]*/)[0];
 new Function('db','localStorage','sessionStorage','waMode','waDraft','WA_PENDING',keep+';waKeep({code:"1",secret:"2",until:3},"4")')({},local,session,'new',{...d,password:'secret1',password2:'secret1'},'k');
 assert.doesNotMatch(local.all(),/secret1/);assert.match(local.all(),/07800000000/);assert.equal(session.getItem('k'),'secret1');
});
test('terms, privacy and the notices module are part of the site and the phone app',()=>{
 const build=read('scripts/build.mjs');for(const f of ['terms.html','privacy.html','push-client.js'])assert.ok(build.includes(`'${f}'`),f);
 assert.match(read('terms.html'),/href="privacy\.html"/);assert.match(read('privacy.html'),/href="terms\.html"/);
 const worker=read('sw.js');assert.match(worker,/addEventListener\('push'/);assert.match(worker,/addEventListener\('notificationclick'/);
});
test('the endless home feed has its own phrases for each kind of product and never stops',()=>{
 const code=html.slice(html.indexOf('const FEED_PHRASES=['),html.indexOf('var homeFeedCount='));const title=new Function(code+';return feedTitle')();
 assert.equal(title('عطور وتجميل',0),'مختار لك من المكياج');assert.equal(title('قطع سيارات',0),'تصلّح سيارتك؟');
 const shown=Array.from({length:7},(_,i)=>title('قسم جديد',i));assert.ok(new Set(shown).size>=4);assert.ok(shown.every(t=>t.includes('قسم جديد')));
 assert.doesNotMatch(html.slice(html.indexOf('function startHomeFeed('),html.indexOf('function storesPage(')),/n>=max/);
});

test('the shop has one banner system: the admin\'s banners, or the three built-in slides when none is shown',async()=>{
 const b=await import('../home-banner.js'),page=read('index.html'),admin=read('admin-app.js')+read('admin-workspace.js')+read('admin-banners.js');
 assert.doesNotMatch(page+admin,/azure_promotion_config|hbTrack|preview-promotion/);
 const row={active:true,product_id:'p1',image_path:null,title:'<b>عرض</b>',subtitle:'',cta:'تسوق',palette:'orange',link:''};
 const at={product:id=>id==='p1'?{id,img:'https://x/p.jpg'}:undefined,url:p=>'https://x/'+p};
 const html=b.bannerStage(b.bannerSlide(row,at));
 assert.match(html,/data-product/);assert.match(html,/https:\/\/x\/p\.jpg/);assert.match(html,/data-a="bannerGo" data-v="product:p1"/);assert.match(html,/&lt;b&gt;عرض/);assert.doesNotMatch(html,/<b>عرض/);
 assert.equal(b.bannerSlide({...row,product_id:'gone'},at),null,'a banner whose product is not on sale is skipped');
 const wide=b.bannerStage(b.bannerSlide({...row,product_id:null,image_path:'w.jpg',link:'offers'},at));assert.match(wide,/data-cover/);assert.match(wide,/data-v="offers"/);
 const now=Date.now(),day=864e5,t=d=>new Date(now+d*day).toISOString();
 assert.equal(b.bannerLive({active:true},now),true);assert.equal(b.bannerLive({active:false},now),false);
 assert.equal(b.bannerLive({active:true,starts_at:t(1)},now),false);assert.equal(b.bannerLive({active:true,ends_at:t(-1)},now),false);
});
test('on a phone the admin has five tabs, and every other section is reachable from «المزيد»',()=>{
 const source=read('admin-workspace.js');
 const tabs=[...source.match(/ADMIN_TABS=\[(.*?)\];/)[1].matchAll(/\['(\w+)'/g)].map(m=>m[1]),more=[...source.match(/MORE_GROUPS=(.*?);\n/)[1].matchAll(/\['(\w+)'/g)].map(m=>m[1]);
 const all=[...source.match(/ADMIN_SECTIONS=(.*?);\n/)[1].matchAll(/\['(\w+)'/g)].map(m=>m[1]);
 assert.equal(tabs.length,5);assert.deepEqual([...tabs.filter(t=>t!=='more'),...more].sort(),all.sort());
});
