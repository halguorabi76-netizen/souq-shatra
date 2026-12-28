const P=new URLSearchParams(location.search),box=document.getElementById('box'),out=document.getElementById('out');
const w=ms=>new Promise(r=>setTimeout(r,ms)),log=x=>{out.textContent+=x+'\n'};
const vis=new Set();
async function open(n,h=832){
 const f=document.createElement('iframe');f.inert=true;f.style.cssText='flex:none;width:384px;height:'+h+'px;border:0;background:#fff';f.src='preview.html?role=buyer&n='+n;box.append(f);
 for(let i=0;i<100&&!f.contentDocument?.querySelector('.azure-home .sq-store');i++)await w(200);
 const W=f.contentWindow,D=f.contentDocument;W.addEventListener('error',e=>log('ERR '+e.message));await w(1200);
 const st=D.createElement('style');st.textContent='::-webkit-scrollbar{display:none}';D.head.append(st);
 const q=s=>D.querySelector(s),qa=s=>[...D.querySelectorAll(s)],row=()=>q('.azure-home .sq-stores'),x=()=>Math.abs(row().scrollLeft);
 const c={f,W,D,q,qa,row,x,frame:()=>new Promise(W.requestAnimationFrame),show:()=>row().closest('section').scrollIntoView({block:'center'}),
 ptr:(el,type)=>el.dispatchEvent(new W.PointerEvent(type,{bubbles:true,cancelable:true,pointerType:'touch'})),
 touch:(el,type)=>{const t=new W.Touch({identifier:1,target:el});el.dispatchEvent(new W.TouchEvent(type,{bubbles:true,touches:type==='touchend'?[]:[t],changedTouches:[t]}))}};
 c.show();await w(900);return c;
}
async function watch({row,x,frame},ms){
 let worst=0,frames=0,wraps=0,first=row().firstElementChild,seen=new Map(),t0=performance.now(),from=x();
 while(performance.now()-t0<ms){await frame();frames++;
  if(row().firstElementChild!==first){wraps++;first=row().firstElementChild}
  for(const c of row().children){const b=c.getBoundingClientRect(),on=b.right>12&&b.left<372,p=seen.get(c);if(p&&p.on&&on)worst=Math.max(worst,Math.abs(b.left-p.left));seen.set(c,{left:b.left,on})}}
 return `frames ${frames} wraps ${wraps} biggest step ${worst.toFixed(2)}px x ${from.toFixed(1)}->${x().toFixed(1)}`;
}
async function motion(n){
 const c=await open(n),{row,x,q,qa,W,touch,ptr}=c;log(`stores ${row().children.length} room ${row().scrollWidth-row().clientWidth} sway ${row().hasAttribute('data-sway')} | `+await watch(c,14000));
 if(n===2)return pulse(c);if(n!==6)return;
 let k=row().children[1];touch(k,'touchstart');let a=x();await w(1500);log('finger on: moved '+(x()-a).toFixed(2));touch(k,'touchend');await w(700);log('0.7s after: '+(x()-a).toFixed(2));await w(2000);log('2.7s after: '+(x()-a).toFixed(2));
 row().scrollLeft=-250;await w(600);log('after own swipe to 250: '+x().toFixed(1));await w(1800);log('later: '+x().toFixed(1)+' first '+row().firstElementChild.dataset.v.slice(-2));
 const name=row().firstElementChild.dataset.v,at=x();q('#view').innerHTML=q('#view').innerHTML;await w(60);log('drawn again: same first store '+(row().firstElementChild.dataset.v===name)+' x '+at.toFixed(1)+' -> '+x().toFixed(1));await w(1000);log('goes on: '+x().toFixed(1));
 W.scrollTo(0,0);await w(400);a=x();await w(1500);log('off screen: moved '+(x()-a).toFixed(2)+' lit '+qa('.sq-store[data-lit]').length);c.show();await w(500);
 k=row().children[1];log('strip '+W.getComputedStyle(k,'::before').animationName);
 const id=k.dataset.v;touch(k,'touchstart');ptr(k,'pointerdown');await w(80);ptr(k,'pointerup');touch(k,'touchend');k.click();log('tap opens store at once: '+(new URL(W.location.href).searchParams.get('store')===id));
}
async function pulse({W,q,qa,ptr,frame}){
 W.scrollTo(0,0);await w(600);
 const list={bell:'.azure-bell',heartTop:'.azure-favorites',cart:'.header-cart',category:'.category-card',filter:'#buyerSearch .market-filter-trigger',heart:'.boutique-favorite',add:'.figma-add',store:'.sq-store',all:'.section-title button',product:'.product-title-open',tab:'.tabs button[data-v="stores"]'};
 for(const [k,s] of Object.entries(list)){const el=qa(s).find(e=>e.offsetWidth);if(!el){log(k+' missing');continue}
  const moved=()=>[el,...el.querySelectorAll('*')].filter(e=>e.getAnimations().some(a=>a.effect.getKeyframes().some(z=>z.scale==='0.86')));
  ptr(el,'pointerdown');await w(180);const m=moved()[0],down=m?W.getComputedStyle(m).scale:'-';ptr(el,'pointerup');let top=0;const t=performance.now();
  while(m&&performance.now()-t<600){await frame();top=Math.max(top,parseFloat(W.getComputedStyle(m).scale)||1)}
  log(`${k}: ${m?(m===el?'whole ':'inner ')+m.tagName+'.'+String(m.className.baseVal??m.className).slice(0,22):'nothing'} held ${down} up ${top.toFixed(2)} rest ${m?W.getComputedStyle(m).scale:'-'}`);}
 const tab=q('.tabs button[data-v="stores"]');ptr(tab,'pointerdown');await w(60);ptr(tab,'pointerup');const t=performance.now();tab.click();log('page changed after click in '+(performance.now()-t).toFixed(0)+'ms, title '+q('#view h1,#view h2')?.textContent+' old button kept '+tab.isConnected);
 let top=0;while(performance.now()-t<600){await frame();const i=q('.tabs button[data-v="stores"] .navicon');if(i)top=Math.max(top,parseFloat(W.getComputedStyle(i).scale)||1)}log('new icon springs to '+top.toFixed(2));
}
(async()=>{await w(4000);await Promise.all([1,2,3,4,6].map(n=>motion(n).catch(e=>log('FAIL '+n+' '+e.stack))));if(!P.has('keep'))box.remove();log('ALLDONE')})();
