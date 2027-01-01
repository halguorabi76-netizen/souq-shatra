const w=ms=>new Promise(r=>setTimeout(r,ms)),log=x=>out.textContent+=x+"\n";
(async()=>{f.src='try-index.html?as=buyer';for(let i=0;i<100&&!f.contentDocument?.querySelector('.azure-home .used-card');i++)await w(200);await w(2500);
const W=f.contentWindow,D=f.contentDocument,q=s=>D.querySelector(s);W.addEventListener('error',e=>log('ERR '+e.message));
const ptr=(el,type,x,y,o={})=>el.dispatchEvent(new W.PointerEvent(type,{bubbles:true,cancelable:true,isPrimary:true,pointerType:'touch',clientX:x,clientY:y,...o}));
const touch=(el,type,pts)=>{const ts=pts.map(([x,y],i)=>new W.Touch({identifier:i,target:el,clientX:x,clientY:y}));const e=new W.TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchend'?[]:ts,changedTouches:ts});el.dispatchEvent(e);return e.defaultPrevented};
const menu=el=>{const e=new W.MouseEvent('contextmenu',{bubbles:true,cancelable:true});el.dispatchEvent(e);return e.defaultPrevented};
const mid=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
const layer=()=>q('.hold-layer');
const hold=async(el,ms=1000)=>{el.scrollIntoView({block:'center'});await w(400);const [x,y]=mid(el);touch(el,'touchstart',[[x,y]]);ptr(el,'pointerdown',x,y);await w(ms);ptr(el,'pointerup',x,y);touch(el,'touchend',[[x,y]]);el.click();await w(200);return layer()?.innerText.replace(/\n/g,' | ')||'none'};
const shut=async()=>{const l=layer();if(l){ptr(l,'pointerdown',5,5);l.click?.()}await w(100)};
log('two fingers blocked '+touch(q('#view'),'touchstart',[[50,50],[90,90]])+' '+touch(q('#view'),'touchmove',[[40,40],[99,99]])+', one finger free '+!touch(q('#view'),'touchmove',[[50,50]]));
for(const s of ['.azure-home .used-thumb img','.azure-home .figma-product-media img','.category-card img','.sq-store','.banner img, .home-banners img, .figma-hero img','.tabs button'])log('menu blocked on '+s+': '+(q(s)?menu(q(s)):'(not here)'));
log('menu kept in search '+!menu(q('#q')));
log('sheet hidden before '+q('#shade').hidden);
for(const s of ['.azure-home .used-thumb','.azure-home .figma-product-media','.azure-home .used-info']){if(!q(s)){log(s+' missing');continue}log(s+' short 500ms: '+await hold(q(s),500)+' opened page '+!q('#shade').hidden);W.history.back();await w(900);if(!q('#shade').hidden)q('#sheet [data-a=back],#sheet [data-a=close]')?.click();await w(600);log(s+' long: '+await hold(q(s))+' page stays '+q('#shade').hidden);await shut();log(' closed '+!layer()+' page stays '+q('#shade').hidden)}
log('heart long: '+await hold(q('.azure-home .used-card .boutique-favorite')));await shut();
q('.azure-home .figma-product-media,.azure-home [data-a=prod]').click();await w(1200);log('product photo long: '+await hold(q('#productPhoto')));const b=layer()?.querySelector('button');if(b){ptr(b,'pointerdown',9,9);ptr(b,'pointerup',9,9);b.click();await w(600);log('sheet: '+q('#sheet').innerText.slice(0,160).replace(/\n+/g,' | '));q('#reportForm [type=submit]').click();await w(900);log('toast: '+q('#toast')?.innerText)}
log('page scale '+W.visualViewport.scale);log('errors '+JSON.stringify(W.__errs));log('DONE')})().catch(e=>log('FAIL '+e.stack));