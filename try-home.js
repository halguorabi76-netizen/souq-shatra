const P=new URLSearchParams(location.search),box=document.getElementById('box'),out=document.getElementById('out');
const w=ms=>new Promise(r=>setTimeout(r,ms)),log=x=>{out.textContent+=x+'\n'};
let f,W,D;const q=s=>D.querySelector(s),qa=s=>[...D.querySelectorAll(s)],row=()=>q('.azure-home .sq-stores'),x=()=>Math.abs(row().scrollLeft);
async function open(n){
 f?.remove();await w(100);localStorage.clear();sessionStorage.clear();
 f=document.createElement('iframe');f.inert=true;f.style.cssText='flex:none;width:384px;height:832px;border:0;background:#fff';f.src='preview.html?role=buyer&n='+n;box.append(f);
 await w(500);for(let i=0;i<80&&!f.contentDocument?.querySelector('.azure-home .sq-store');i++)await w(200);
 W=f.contentWindow;D=f.contentDocument;W.addEventListener('error',e=>log('ERR '+e.message));await w(1500);
 // No page scrollbar inside the frame, as on a phone.
 const st=D.createElement('style');st.textContent='::-webkit-scrollbar{display:none}';D.head.append(st);
 row().closest('section').scrollIntoView({block:'center'});await w(900);
}
const ptr=(el,type)=>el.dispatchEvent(new W.PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch'}));
const touch=(el,type)=>{const t=new W.Touch({identifier:1,target:el});el.dispatchEvent(new W.TouchEvent(type,{bubbles:true,touches:type==='touchend'?[]:[t],changedTouches:[t]}))};
async function watch(ms){ // the biggest jump of any card that is on the screen, frame to frame
 let worst=0,frames=0,wraps=0,first=row().firstElementChild,seen=new Map(),t0=performance.now(),from=x();
 while(performance.now()-t0<ms){await new Promise(W.requestAnimationFrame);frames++;
  if(row().firstElementChild!==first){wraps++;first=row().firstElementChild}
  for(const c of row().children){const b=c.getBoundingClientRect(),on=b.right>12&&b.left<372,p=seen.get(c);if(p&&p.on&&on)worst=Math.max(worst,Math.abs(b.left-p.left));seen.set(c,{left:b.left,on})}}
 return `frames ${frames} wraps ${wraps} biggest step ${worst.toFixed(2)}px x ${from.toFixed(1)}->${x().toFixed(1)}`;
}
async function motion(){
 for(const n of [1,2,3,4,6]){await open(n);log(`stores ${row().children.length} room ${row().scrollWidth-row().clientWidth} sway ${row().hasAttribute('data-sway')} | `+await watch(n===6?14000:n>2?9000:4000));}
 let c=row().children[1];touch(c,'touchstart');let a=x();await w(1500);log('finger on: moved '+(x()-a).toFixed(2));touch(c,'touchend');await w(700);log('0.7s after: '+(x()-a).toFixed(2));await w(2000);log('2.7s after: '+(x()-a).toFixed(2));
 row().scrollLeft=-250;await w(600);log('after own swipe to 250: '+x().toFixed(1));await w(1800);log('later: '+x().toFixed(1)+' first '+row().firstElementChild.dataset.v.slice(-2));
 await w(300);const name=row().firstElementChild.dataset.v,at=x();q('#view').innerHTML=q('#view').innerHTML;await w(60);log('drawn again: same first store '+(row().firstElementChild.dataset.v===name)+' x '+at.toFixed(1)+' -> '+x().toFixed(1));await w(1000);log('goes on: '+x().toFixed(1));
 W.scrollTo(0,0);await w(400);a=x();await w(1500);log('off screen: moved '+(x()-a).toFixed(2)+' lit '+qa('.sq-store[data-lit]').length);
 row().closest('section').scrollIntoView({block:'center'});await w(500);
 qa('.sq-store').forEach(s=>{const b=W.getComputedStyle(s,'::before');if(s===row().children[1])log('strip anim '+b.animationName+' '+b.translate)});
 c=row().children[1];const id=c.dataset.v;touch(c,'touchstart');ptr(c,'pointerdown');await w(80);ptr(c,'pointerup');touch(c,'touchend');c.click();log('tap opens store at once: '+(new URL(W.location.href).searchParams.get('store')===id));
}
async function pulse(){
 await open(6);W.scrollTo(0,0);await w(600);
 const list={bell:'.azure-bell',heartTop:'.azure-favorites',cart:'.header-cart',category:'.category-card',filter:'#buyerSearch .market-filter-trigger',heart:'.boutique-favorite',add:'.figma-add',store:'.sq-store',all:'.section-title button',product:'.product-title-open',tab:'.tabs button[data-v="stores"]'};
 for(const [k,s] of Object.entries(list)){const el=qa(s).find(e=>e.offsetWidth);if(!el){log(k+' missing');continue}
  const moved=()=>[el,...el.querySelectorAll('*')].filter(e=>e.getAnimations().some(a=>a.effect.getKeyframes().some(z=>z.scale==='0.86')));
  ptr(el,'pointerdown');await w(180);const m=moved()[0],down=m?W.getComputedStyle(m).scale:'-';ptr(el,'pointerup');let top=0,low=2;const t=performance.now();
  while(m&&performance.now()-t<600){await new Promise(W.requestAnimationFrame);const v=parseFloat(W.getComputedStyle(m).scale)||1;top=Math.max(top,v);low=Math.min(low,v)}
  log(`${k}: moves ${m?(m===el?'whole ':'inner ')+m.tagName+'.'+String(m.className.baseVal??m.className).slice(0,22):'nothing'} held ${down} then up to ${top.toFixed(2)} ends ${m?W.getComputedStyle(m).scale:'-'}`);}
 const tab=q('.tabs button[data-v="stores"]');ptr(tab,'pointerdown');await w(60);ptr(tab,'pointerup');const t=performance.now();tab.click();log('page changed after click in '+(performance.now()-t).toFixed(0)+'ms, title '+q('#view h1,#view h2')?.textContent+' old button kept '+tab.isConnected);
 let top=0;while(performance.now()-t<600){await new Promise(W.requestAnimationFrame);const i=q('.tabs button[data-v="stores"] .navicon');if(i)top=Math.max(top,parseFloat(W.getComputedStyle(i).scale)||1)}log('new icon springs to '+top.toFixed(2));
}
(async()=>{try{if(P.get('t')==='pulse')await pulse();else await motion()}catch(e){log('FAIL '+e.stack)}log('ALLDONE')})();
