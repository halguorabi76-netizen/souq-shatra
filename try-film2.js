const P=new URLSearchParams(location.search),S=P.get('s')||'1',FPS=15,Z=1.25,PER=8,box=document.getElementById('box'),w=ms=>new Promise(r=>setTimeout(r,ms));
const ease=k=>k<=0?0:k>=1?1:1-Math.pow(1-k,3);
const swipe=(t,list)=>{let x=list.x0||0;for(const [a,b,to] of list.s){if(t<=a)break;x+= (to-x)*ease((t-a)/(b-a))}return x};
const SC={
 1:{total:28,top:0,taps:[['.azure-bell',.15,.38],['.azure-favorites',.65,.88],['.header-cart',1.15,1.38]]},
 2:{total:56,sel:'.azure-categories .category-cards',item:'.category-card',box:'.azure-categories',taps:[['.azure-categories .category-card:nth-child(2)',.15,.38]],swipe:{s:[[.95,1.7,300],[2.15,2.9,0]]}},
 3:{total:56,sel:'.market-materials .figma-product-grid',item:'.figma-product-card',box:'.market-materials',taps:[['.market-materials .figma-product-card:nth-child(1)',.15,.38]],swipe:{s:[[.9,1.7,520],[2.1,2.9,0]]}},
 4:{total:72,sel:'.azure-home .sq-stores',item:'.sq-store',box:'.market-stores',taps:[],roll:22,swipe:{x0:10,s:[[2.9,3.6,300]]}}
}[S];
async function phone(k){
 const clip=document.createElement('div');clip.style.cssText=`position:absolute;overflow:clip;width:480px;height:480px;left:${k%4*480}px;top:${Math.floor(k/4)*480}px`;
 const f=document.createElement('iframe');f.inert=true;f.style.cssText=`position:absolute;left:0;top:0;width:384px;height:661px;border:0;background:#fff;transform:scale(${Z});transform-origin:0 0`;f.src='preview.html?role=buyer&n=6';clip.append(f);box.append(clip);
 for(let i=0;i<150&&!f.contentDocument?.querySelector('.azure-home .sq-store');i++)await w(200);
 const W=f.contentWindow,D=f.contentDocument,st=D.createElement('style');st.textContent='::-webkit-scrollbar{display:none}nav:has(>[data-preview]),.preview-toolbar,[data-preview]{display:none!important}.tabs{visibility:hidden}.category-cards,.figma-product-grid,.sq-stores{scroll-snap-type:none!important}#dot{position:fixed;z-index:99999;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:#0b1f3a55;border:2px solid #ffffffcc;box-shadow:0 2px 8px #0005;pointer-events:none;display:none}';D.head.append(st);
 const dot=D.createElement('div');dot.id='dot';D.body.append(dot);await w(1200);
 const row=SC.sel&&D.querySelector(SC.sel),stores=D.querySelector('.sq-stores');
 stores.dispatchEvent(new W.TouchEvent('touchstart',{bubbles:true,touches:[new W.Touch({identifier:1,target:stores})]}));
 if(row){D.querySelector(SC.box).scrollIntoView({block:'center'});if(SC.swipe?.x0)row.scrollLeft=-SC.swipe.x0}else W.scrollTo(0,0);
 await w(2200);
 if(row){const b=D.querySelector(SC.box).getBoundingClientRect(),r=row.getBoundingClientRect(),mid=(Math.max(b.top,r.top-70)+Math.min(b.bottom,r.bottom+24))/2;f.style.top=-Math.max(0,Math.min(661-384,mid-192))*Z+'px'}
 // Time belongs to the film from here: timers and animations go forward one film frame at a time.
 for(let i=W.setTimeout(()=>{},0);i>0;i--){W.clearTimeout(i);W.clearInterval(i)}
 let vt=0,ids=1e6;const q=new Map(),mine=new Map(),done={};
 W.setTimeout=(fn,ms=0)=>{q.set(++ids,[vt+ms/1000,fn]);return ids};W.clearTimeout=id=>q.delete(id);
 for(const a of D.getAnimations())if(a.effect.getComputedTiming().iterations!==Infinity)try{a.finish()}catch{}
 const frame=()=>new Promise(W.requestAnimationFrame);
 const ptr=(el,type)=>el.dispatchEvent(new W.PointerEvent(type,{bubbles:true,pointerType:'touch'}));
 const tidy=()=>{for(const a of D.getAnimations({subtree:true})){const c=a.effect.getComputedTiming();
   if(c.iterations===Infinity){a.pause();const i=[...stores.children].indexOf(a.effect.target);a.currentTime=a.animationName==='mf-shine'?a.effect.getTiming().delay+(i<0?-5000:vt*1000+900-i*1300):3000+vt*1000;continue}
   if(!mine.has(a)){a.pause();mine.set(a,vt)}
   const at=(vt-mine.get(a))*1000;if(at>=c.endTime)a.finish();else a.currentTime=Math.max(0,at)}};
 let i=-1;
 return async to=>{while(i<to){i++;vt=i/FPS;
  for(const [id,[at,fn]] of [...q])if(at<=vt){q.delete(id);fn()}
  tidy();dot.style.display='none';
  SC.taps.forEach(([s,a,b],n)=>{const el=D.querySelector(s),e=done[n]??={};if(vt>=a&&!e.d){e.d=1;ptr(el,'pointerdown')}if(vt>=b&&!e.u){e.u=1;ptr(el,'pointerup')}
   if(vt>=a-.09&&vt<=b+.03){const r=el.getBoundingClientRect();dot.style.left=r.left+r.width/2+'px';dot.style.top=r.top+r.height*.5+'px';dot.style.display='block'}});
  if(SC.swipe){let x=swipe(vt,SC.swipe);if(SC.roll){const [a,b,to]=SC.swipe.s[0],x1=SC.swipe.x0+SC.roll*a;x=vt<=a?SC.swipe.x0+SC.roll*vt:vt<=b?x1+(to-x1)*ease((vt-a)/(b-a)):to+SC.roll*Math.max(0,vt-b-.5)}
   row.scrollLeft=-x;
   SC.swipe.s.forEach(([a,b,to],n)=>{const e=done['s'+n]??={},r=row.getBoundingClientRect(),back=n%2,k=(vt-a)/.33;if(vt>=a-.09&&k<=1){const from=back?300:90,p=from+(back?-210:210)*Math.max(0,k);dot.style.left=p+'px';dot.style.top=r.top+r.height*.6+'px';dot.style.display='block';
     if(!e.d){e.d=1;e.el=D.elementFromPoint(from,r.top+r.height*.3)?.closest(SC.item);if(e.el)ptr(e.el,'pointerdown')}}
     if(vt>=a+.07&&e.d&&!e.u){e.u=1;if(e.el)ptr(e.el,'pointercancel')}})}
  await frame();await frame();tidy();}}
}
(async()=>{await w(6000);
 const phones=await Promise.all(Array.from({length:PER},(_,k)=>phone(k))),n=document.getElementById('n'),bits=document.getElementById('bits');
 const paint=v=>{bits.innerHTML=[...Array(8)].map((_,i)=>`<div style="width:60px;height:30px;background:${v===null?'#f00':v>>i&1?'#000':'#fff'}"></div>`).join('')};
 for(let s=Number(P.get('from')||0);s*PER<SC.total;s++){paint(null);await Promise.all(phones.map((p,k)=>p(Math.min(SC.total-1,s*PER+k))));await w(80);n.textContent=S+'/'+s;paint(s);await w(Number(P.get('ms')||2400))}
 n.textContent='FILMEND';
})().catch(e=>{document.getElementById('n').textContent='FAIL '+e.stack});
