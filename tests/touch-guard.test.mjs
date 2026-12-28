import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(f,'utf8');
function page({portal=false}={}){
 const on={},timers=new Map();let n=0,made=[];
 const node=tag=>{const el={tag,style:{},children:[],attrs:{},isConnected:true,offsetWidth:236,offsetHeight:130,append(...k){this.children.push(...k)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,f){this['on'+k]=f},focus(){},remove(){this.isConnected=false},contains(x){return x===this||this.children.some(c=>c.contains?.(x))},closest(s){return s==='.hold-card'&&this.inCard?this:null}};made.push(el);return el};
 const document={documentElement:{dataset:portal?{portal:'admin'}:{}},head:node('head'),body:node('body'),activeElement:null,createElement:node,addEventListener:(k,f,o)=>(on[k]||=[]).push({f,o})};
 const window={addEventListener:(k,f)=>(on['w:'+k]||=[]).push({f})};
 vm.runInNewContext(read('touch-guard.js'),{document,window,navigator:{},innerWidth:384,innerHeight:832,Math,setTimeout:(f,ms)=>{timers.set(++n,{f,ms});return n},clearTimeout:i=>timers.delete(i)});
 const fire=(k,e={})=>{const ev={cancelable:true,isPrimary:true,button:0,pointerType:'touch',clientX:100,clientY:400,detail:1,stopped:false,preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){this.stopped=true},...e};for(const {f} of on[k]||[])f(ev);return ev};
 return {on,timers,fire,touch:window.SouqTouch,body:document.body,made,hold(){const [[i,t]]=[...timers];timers.delete(i);t.f();return t.ms}};
}
const at=(...own)=>({closest:s=>own.some(o=>s.split(',').some(x=>x.trim()===o))?{}:null});
test('two fingers never change the size of the page, one finger scrolls as before, in the market and the admin',()=>{
 for(const portal of [false,true]){const p=page({portal});
  for(const type of ['touchstart','touchmove']){assert.equal(p.on[type][0].o.passive,false);assert.ok(p.fire(type,{touches:[1,2]}).defaultPrevented);const one=p.fire(type,{touches:[1]});assert.ok(!one.defaultPrevented&&!one.stopped)}
  assert.ok(p.fire('gesturestart').defaultPrevented);}
 for(const f of ['index.html','catalog.html','preview.html','admin.html'])assert.match(read(f),/<script src="touch-guard\.js\?v=\d+"><\/script>/,f);
 assert.match(read('sw.js'),/'\.\/touch-guard\.js\?v=\d+'/);assert.match(read('scripts/build.mjs'),/'touch-guard\.js'/);
});
test('a long press opens no phone menu on pictures and buttons, but keeps it for writing, plain text and phone numbers',()=>{
 const p=page();p.fire('pointerdown',{target:at()});
 for(const s of ['img','button','a','svg'])assert.ok(p.fire('contextmenu',{target:at(s)}).defaultPrevented,s);
 for(const s of ['input','textarea','a[href^="tel:"]','p'])assert.ok(!p.fire('contextmenu',{target:at(s,...(s.startsWith('a')?['a']:[]))}).defaultPrevented,s);
 p.fire('pointerdown',{target:at(),pointerType:'mouse'});assert.ok(!p.fire('contextmenu',{target:at('img')}).defaultPrevented,'a mouse keeps its right click');
 assert.equal(page({portal:true}).on.contextmenu,undefined,'the admin may still save a picture');
});
test('the report window needs a longer press than the phone menu, and any movement or lift cancels it',()=>{
 let ran=0;const make=()=>{const p=page();p.touch.hold(t=>t.sale?{label:'إبلاغ عن المنتج',name:'كلنس',image:'x.jpg',icon:'<svg/>',run:()=>ran++}:null);return p},sale={sale:true,...at('button')};
 let p=make();p.fire('pointerdown',{target:at('button')});assert.equal(p.timers.size,0,'nothing for sale, nothing happens');
 for(const [k,e] of [['pointerup',{}],['pointercancel',{}],['pointermove',{clientX:130}],['pointerdown',{isPrimary:false,target:sale}]]){p.fire('pointerdown',{target:sale});assert.equal(p.timers.size,1);p.fire(k,e);assert.equal(p.timers.size,0,k)}
 p.fire('pointerdown',{target:sale});p.fire('pointermove',{clientX:104});assert.ok(p.hold()>=800);
 const layer=p.body.children.at(-1),card=layer.children[0],button=card.children[1];assert.equal(layer.className,'hold-layer');assert.equal(button.children[1],'إبلاغ عن المنتج');
 assert.ok(parseFloat(card.style.left)>=12&&parseFloat(card.style.left)+236<=372);
 // The same finger lifting must not open the product, and moving must not swipe the page.
 const move=p.fire('touchmove',{touches:[1]});assert.ok(move.stopped&&move.defaultPrevented);
 assert.ok(p.fire('click',{target:sale}).stopped);
 button.inCard=true;p.fire('pointerdown',{target:button});assert.ok(!p.fire('click',{target:button}).stopped);button.onclick();assert.equal(ran,1);assert.equal(layer.isConnected,false);
 p.fire('pointerdown',{target:sale});p.hold();p.fire('pointerdown',{target:sale});assert.equal(p.body.children.at(-1).isConnected,false,'a tap outside closes it');assert.ok(p.fire('click',{target:sale}).stopped,'and opens nothing');
 p.fire('pointerdown',{target:sale});p.fire('pointerup');assert.ok(!p.fire('click',{target:sale}).stopped,'the next tap opens the product');
});
test('products and used items can be reported, never your own, and the admin can hide a reported product',()=>{
 const html=read('index.html'),from=html.indexOf('function heldItem(t){'),src=html.slice(from,html.indexOf('window.SouqTouch?.hold',from));
 const ctx={db:{},viewMode:'buyer',user:{id:'me'},ownStore:null,cur:null,D:{used:[{id:'u1',owner_id:'x',title:'كلنس'},{id:'u2',owner_id:'me',title:'لي'}]},prod:id=>({p1:{id:'p1',mid:'s1',name:'ساعة',img:'a'}})[id],usedImg:x=>x,usedSvg:()=>'<svg/>',reportSheet:(t,title)=>ctx.sent=[t,title]};
 vm.runInNewContext(src+';this.held=heldItem',ctx);
 const el=(a,v)=>{const b={dataset:{a,v}};return {closest:s=>s.startsWith('[data-a="prod"]')||s.startsWith('button,a')?(s.startsWith('[data-a')&&!['prod','usedOpen'].includes(a)?null:b):null}};
 let h=ctx.held(el('prod','p1'));assert.equal(h.label,'إبلاغ عن المنتج');h.run();assert.equal(ctx.sent[0].p_kind,'product');assert.equal(ctx.sent[0].p_ref,'p1');
 h=ctx.held(el('usedOpen','u1'));h.run();assert.equal(ctx.sent[0].p_kind,'used');
 assert.equal(ctx.held(el('usedOpen','u2')),null,'my own item');assert.equal(ctx.held(el('usedFavorite','u1')),null,'the heart');
 ctx.ownStore={id:'s1'};assert.equal(ctx.held(el('prod','p1')),null,'my own store');ctx.ownStore=null;ctx.viewMode='driver';assert.equal(ctx.held(el('prod','p1')),null);
 const admin=read('admin-workspace.js');assert.match(admin,/منتج متجر/);assert.match(admin,/remove_listing','إخفاء المنتج'/);
});
test('the admin sees which product and store a report is about, with a button that hides it',async()=>{
 const {renderAdminWorkspace}=await import('../admin-workspace.js'),esc=v=>String(v??'').replaceAll('<','&lt;');
 const report=(kind,evidence)=>({id:'r-'+kind,kind,reason:'fraud',note:'',reported_id:'x',reported_name:'بائع',reported_role:'seller',reporter_name:'زبون',reported_total:1,created_at:'2026-12-28',evidence});
 const html=renderAdminWorkspace({data:{people:[],m:[],p:[],o:[],drivers:[],driverProfiles:[]},esc,fmt:String,when:String,sid:()=>'#1',status:['جديد'],storeName:()=>'',usedImg:p=>'used/'+p,productImg:p=>'products/'+p,payments:[],settings:{},reports:[report('product',{title:'ساعة <b>',image:'p.jpg',store:'متجر النور',code:1007,description:'وصف'}),report('used',{title:'كرسي',image:'u.jpg'}),report('chat',{messages:[{mine:true,body:'مرحبا'}]})],state:{tab:'overview',search:'',filter:'all',detail:null}});
 const [product,used,chat]=html.split('<article class="admin-report"').slice(1);
 assert.match(product,/منتج متجر/);assert.match(product,/ساعة &lt;b>/);assert.match(product,/متجر النور · الرمز 1007 · وصف/);assert.match(product,/src="products\/p\.jpg"/);assert.match(product,/r-product\|remove_listing"[^>]*>إخفاء المنتج/);
 assert.match(used,/إعلان مستعمل/);assert.match(used,/used\/u\.jpg/);assert.match(used,/إزالة الإعلان/);assert.match(chat,/مرحبا/);assert.doesNotMatch(chat.split('</article>')[0],/remove_listing/);
});
