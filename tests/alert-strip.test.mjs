import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

// A small stand-in for the page: one line, one button elsewhere, and the clock in our hands.
let copy=0;
async function page(t,{calm=false}={}){
 t.mock.timers.enable({apis:['setTimeout','Date'],now:1000});
 const on={},classes=new Set(),doc={};
 const strip={hidden:true,dataset:{},style:{},children:[],offsetWidth:1,isConnected:true,
  classList:{add:(...c)=>c.forEach(x=>classes.add(x)),remove:(...c)=>c.forEach(x=>classes.delete(x)),contains:c=>classes.has(c),toggle:(c,v)=>{v?classes.add(c):classes.delete(c)}},
  addEventListener:(type,fn)=>{on[type]=fn},append(b){this.children.push(b)},contains:n=>n===strip||strip.children.includes(n),setPointerCapture(){},getAnimations:()=>[],
  set textContent(v){this.text=v;this.children=[]},get textContent(){return this.text}};
 globalThis.document={getElementById:id=>id==='toast'?strip:null,addEventListener:(type,fn)=>{doc[type]=fn},createElement:()=>({closest(){return this}})};
 globalThis.innerWidth=384;globalThis.matchMedia=()=>({matches:calm});
 const {showAlert}=await import('../alert-strip.js?test='+ ++copy);
 const event=(target,x=0,y=0,at=0,type='')=>({target,pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,timeStamp:at,type,stopped:false,preventDefault(){},stopPropagation(){this.stopped=true}});
 const face={closest:()=>null},outsider={closest:()=>null},tick=ms=>{for(let i=0;i<ms;i+=10)t.mock.timers.tick(Math.min(10,ms-i))};
 return {strip,classes,showAlert,tick,face,
  tapElsewhere(){const e=event(outsider);doc.pointerdown(e);return e},
  tapStrip(target=face){on.pointerdown(event(target));on.pointerup(event(target,0,0,60,'pointerup'));on.click(event(target))},
  swipe(dx,{dy=0,time=300,end='pointerup'}={}){on.pointerdown(event(face,200,20,0));on.pointermove(event(face,200+dx/2,20+dy/2,time/2));on.pointermove(event(face,200+dx,20+dy,time));on[end](event(face,200+dx,20+dy,time,end));on.click(event(face))}};
}

test('a tap anywhere hides the line and is not swallowed',async t=>{
 const p=await page(t);p.showAlert('تم تحديث الصفحة');assert.equal(p.strip.hidden,false);
 p.tick(1000);const e=p.tapElsewhere();assert.equal(e.stopped,false);p.tick(220);assert.equal(p.strip.hidden,true);
});
test('a double tap does not hide the line the moment it shows, and an error is held a little longer',async t=>{
 const p=await page(t);p.showAlert('تم الحفظ');p.tick(200);p.tapElsewhere();p.tick(300);assert.equal(p.strip.hidden,false);p.tapElsewhere();p.tick(220);assert.equal(p.strip.hidden,true);
 p.showAlert('تعذّر الحفظ');assert.equal(p.strip.dataset.kind,'error');p.tick(500);p.tapElsewhere();p.tick(230);assert.equal(p.strip.hidden,false);p.tapElsewhere();p.tick(220);assert.equal(p.strip.hidden,true);
});
test('left alone it leaves by itself, an error later than good news',async t=>{
 const p=await page(t);p.showAlert('تم الحفظ');p.tick(2999);assert.equal(p.classes.has('is-leaving'),false);p.tick(260);assert.equal(p.strip.hidden,true);
 p.showAlert('تعذّر الحفظ');p.tick(4900);assert.equal(p.strip.hidden,false);p.tick(400);assert.equal(p.strip.hidden,true);
});
test('a swipe to either side hides it without opening what it leads to',async t=>{
 const p=await page(t);let opened=0;
 for(const dx of [90,-90]){p.showAlert('رسالة جديدة',{tap:()=>opened++});p.swipe(dx);assert.equal(p.strip.style.translate,(dx>0?'':'-')+'384px 0');p.tick(220);assert.equal(p.strip.hidden,true);}
 p.showAlert('رسالة جديدة',{tap:()=>opened++});p.swipe(24,{time:40});p.tick(220);assert.equal(p.strip.hidden,true,'a short quick flick');
 assert.equal(opened,0);
});
test('a small slow move, an up and down move or a broken gesture leaves it in place, then it leaves by itself',async t=>{
 const p=await page(t);
 for(const move of [[20,{}],[90,{end:'pointercancel'}]]){p.showAlert('تم الحفظ');p.swipe(...move);assert.equal(p.strip.hidden,false);assert.equal(p.strip.style.translate,'');p.tick(1700);assert.equal(p.strip.hidden,false);p.tick(400);assert.equal(p.strip.hidden,true);}
});
test('a tap on it opens its place, its button does its own work, and a plain line just goes',async t=>{
 const p=await page(t);const did=[];
 p.showAlert('رسالة جديدة',{tap:()=>did.push('open')});p.tapStrip();assert.deepEqual(did,['open']);p.tick(220);assert.equal(p.strip.hidden,true);
 p.showAlert('أضيف إلى المفضلة',{icon:'heart',tap:()=>did.push('wrong'),action:{label:'عرضها',run:()=>did.push('saved')}});p.tapStrip(p.strip.children[0]);assert.deepEqual(did,['open','saved']);p.tick(220);
 p.showAlert('تم الحفظ');p.tapStrip();p.tick(220);assert.equal(p.strip.hidden,true);assert.deepEqual(did,['open','saved']);
});
test('a new line replaces a leaving one and is not taken away with it',async t=>{
 const p=await page(t);p.showAlert('الأول');p.tick(1000);p.tapElsewhere();p.tick(100);p.showAlert('الثاني','warn');p.tick(200);
 assert.equal(p.strip.hidden,false);assert.equal(p.strip.textContent,'الثاني');assert.equal(p.strip.dataset.kind,'warn');assert.equal(p.classes.has('is-leaving'),false);
});
test('with reduced motion it goes at once',async t=>{const p=await page(t,{calm:true});p.showAlert('تم الحفظ');p.tick(500);p.tapElsewhere();assert.equal(p.strip.hidden,true);});
test('every page uses the same line, still read aloud, and small',()=>{
 for(const f of ['index.html','catalog.html','admin.html'])assert.match(read(f),/<div id="toast" hidden role="status"><\/div>/);
 for(const f of ['index.html','catalog.html','admin-app.js'])assert.match(read(f),/import \{showAlert\} from "\.\/alert-strip\.js\?v=\d+";/);
 for(const f of ['brand-unify.css','admin-indigo.css']){const css=read(f);assert.match(css,/#toast:not\(#_\)\{[^}]*min-height:34px[^}]*font:500 13px/);assert.match(css,/prefers-reduced-motion:reduce\)\{[^{]*#toast/);}
 assert.match(read('sw.js'),/'\.\/alert-strip\.js\?v=\d+'/);
});
