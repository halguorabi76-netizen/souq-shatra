import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('a conversation opens as its own window over the page, and a tap outside or the back button closes it',()=>{
 const chat=read('chat.js'),shop=read('index.html');
 assert.doesNotMatch(chat,/ctx\.sheet/);assert.match(chat,/layer\.id='chatPop'/);assert.match(chat,/if\(e\.target===layer\)\{if\(outside\)close\(\);return\}/);
 const back=shop.slice(shop.indexOf("addEventListener('popstate',e=>{\n  if(e.state?.souqGuard)"));
 assert.ok(back.indexOf('chat.close({back:true})')>0&&back.indexOf('chat.close({back:true})')<back.indexOf('goBack()'),'the back button closes the chat before anything under it');
 // A half-written message is never lost to an automatic reload or a pull to refresh.
 assert.match(read('fresh-version.js'),/OPEN='[^']*\.confirm-modal,#chatPop,/);assert.match(shop,/createFreshVersion\(/);assert.match(shop,/querySelector\('\.confirm-modal,#chatPop'\)\|\|t\.closest/);
});

test('words in the blue bubbles are white and no shared text colour reaches them',()=>{
 const css=read('chat.css');
 assert.match(css,/\.chat-msg\.mine\{[^}]*background:#0a52e6;color:#fff\}/);assert.match(css,/\.chat-pop \.chat-msg p\{[^}]*color:inherit/);
 // The rule that painted them dark covers .app and #sheet only; the window is added to the body, outside both.
 assert.match(read('chat.js'),/document\.body\.append\(layer\)/);
 const shop=read('index.html');assert.ok(shop.indexOf('chat.css?v=')>shop.indexOf('neon-theme.css?v='),'loaded after the shared styles');
 assert.match(read('sw.js'),/\.\/chat\.css\?v=/);assert.doesNotMatch(read('ui-polish.css'),/\.chat-log/);
});

test('messages live inside the used item and the order only, and no conversation is left without a way in',()=>{
 const shop=read('index.html'),center=read('activity-center.js');
 assert.doesNotMatch(read('azure-storefront.js'),/azure-messages/);
 assert.doesNotMatch(shop,/id="chatInbox"/,'the customer account has no list of conversations');
 // A customer is told by the bell, and the notice opens the item (or order) it belongs to.
 assert.match(center,/get\(\)\.mode!=='buyer'/);assert.match(center,/souq-chat-closed/);
 const open=shop.slice(shop.indexOf('function openThread(value)'),shop.indexOf('// The name of someone who wrote'));
 assert.ok(open.indexOf('usedOpenSheet(t.ref)')<open.indexOf('chat.open(t)'));assert.match(shop,/chat:v=>openThread\(v\)/);
 // The owner sees every buyer on the item's own page, and opens that page from «أغراضي للبيع» even after it is sold.
 assert.match(shop,/<section id="itemChats"/);assert.match(shop,/class="used-mine-open" data-a="usedOpen"/);
 // An order keeps the way to its store and driver conversations after delivery.
 for(const kind of ['driver','store','order'])assert.ok(shop.includes("orderChats.has('"+kind+":'+o.id)"),kind);
});

test('messages are escaped, named once for each person in a row and dated once for each day',async()=>{
 const box={innerHTML:'',scrollHeight:0,scrollTop:0,clientHeight:0},nodes={chatLog:box};
 const el=()=>({style:{setProperty(){}},addEventListener(){},append(){},remove(){},focus(){},querySelector:()=>el(),querySelectorAll:()=>[]});
 const rows=[['a','hi <b>',0],['s','one',1],['s','two',2]].map(([s,b,i])=>({id:String(i),sender_id:s,body:b,created_at:new Date(Date.now()-60000*(3-i)).toISOString()}));
 const q={select:()=>q,eq:()=>q,order:()=>q,limit:async()=>({data:rows}),then:f=>Promise.resolve(f({data:[]}))};
 const sandbox={document:{hidden:false,activeElement:null,body:{append(){}},createElement:el,getElementById:id=>nodes[id]||(id==='chatForm'?el():null),querySelector:()=>null,dispatchEvent(){}},CustomEvent:class{},setInterval:()=>1,clearInterval(){},Date,Promise,console};
 vm.createContext(sandbox);vm.runInContext(read('chat.js').replace(/export /g,'')+';globalThis.make=createChat',sandbox);
 const chat=sandbox.make({esc:s=>String(s).replace(/</g,'&lt;'),user:()=>({id:'a'}),thread:()=>({names:{s:'المتجر'}}),db:{preview:true,from:()=>q,rpc:async()=>({})}});
 chat.open('store:1:a');await new Promise(r=>setTimeout(r,20));
 assert.equal(chat.isOpen(),true);assert.match(box.innerHTML,/hi &lt;b>/);assert.equal(box.innerHTML.match(/<small>المتجر<\/small>/g).length,1);assert.ok(box.innerHTML.match(/chat-day/g).length<=2);
 assert.equal(box.innerHTML.match(/chat-msg mine/g).length,1);chat.close();assert.equal(chat.isOpen(),false);
});

test('the admin opens a conversation from a notice in the same window, without a report button',()=>{
 const admin=read('admin.html'),app=read('admin-app.js'),chat=read('chat.js');
 assert.ok(admin.indexOf('chat.css?v=')>admin.indexOf('neon-theme.css?v='));assert.doesNotMatch(read('admin-indigo.css'),/\.chat-/);
 const v=read('index.html').match(/chat\.js\?v=(\d+)/)[1];assert.match(app,new RegExp('chat\\.js\\?v='+v+'"'));
 assert.match(chat,/ctx\.report\?'<button type="button" data-chat-tool="report"/);assert.doesNotMatch(chat,/SouqFigmaUI/);
 assert.match(app,/if\(chat\.isOpen\(\)\)chat\.close\(\)/);
});
