const P=new URLSearchParams(location.search),V=P.get('v')||'a',PER=V==='a'?3:V==='b'?6:1,FPS=15,FROM=Number(P.get('from')||0),box=document.getElementById('box'),Z=1.5;
const w=ms=>new Promise(r=>setTimeout(r,ms));
const EV=V==='a'?[['.header-cart',.2,.42],['.azure-favorites',.75,.97],['.category-card:nth-child(2)',1.3,1.52],['.tabs button[data-v="stores"]',1.9,2.12]]:[];
const TOTAL=V==='a'?42:V==='b'?72:1;
async function phone(k){
 const clip=document.createElement('div');clip.style.cssText=`position:absolute;overflow:clip;width:576px;height:${V==='b'?390:992}px;left:${k%3*576}px;top:${Math.floor(k/3)*400}px`;
 const f=document.createElement('iframe');f.inert=true;f.style.cssText=`position:absolute;left:0;top:0;width:384px;height:661px;border:0;background:#fff;transform:scale(${Z});transform-origin:0 0`;f.src='preview.html?role=buyer&n=6';clip.append(f);box.append(clip);
 for(let i=0;i<100&&!f.contentDocument?.querySelector('.azure-home .sq-store');i++)await w(200);
 const W=f.contentWindow,D=f.contentDocument,st=D.createElement('style');st.textContent='::-webkit-scrollbar{display:none}nav:has(>[data-preview]),.preview-toolbar,[data-preview]{display:none!important}#dot{position:fixed;z-index:99999;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:#0b1f3a55;border:2px solid #ffffffcc;box-shadow:0 2px 8px #0005;pointer-events:none;display:none}';D.head.append(st);
 const dot=D.createElement('div');dot.id='dot';D.body.append(dot);await w(1200);
 const row=D.querySelector('.sq-stores');
 if(V==='a')W.scrollTo(0,0);else row.closest('section').scrollIntoView({block:'center'});
 await w(1500);
 const t0=new W.Touch({identifier:1,target:row.children[1]});row.children[1].dispatchEvent(new W.TouchEvent('touchstart',{bubbles:true,touches:[t0]}));
 for(let i=W.setTimeout(()=>{},0);i>0;i--){W.clearTimeout(i);W.clearInterval(i)}
 if(V==='b')f.style.top=-(row.closest('section').getBoundingClientRect().top*Z-8)+'px';
 const loops=[];for(const a of D.getAnimations()){if(a.effect.getComputedTiming().iterations===Infinity){a.pause();loops.push(a)}else try{a.finish()}catch{}}
 const mine=[],done={};
 const ptr=(el,type)=>el.dispatchEvent(new W.PointerEvent(type,{bubbles:true,pointerType:'touch'}));
 const grab=(at)=>{for(const a of D.getAnimations())if(a.effect.getComputedTiming().iterations!==Infinity&&!mine.some(m=>m.a===a)){a.pause();mine.push({a,at})}};
 const set=t=>{for(const m of mine)if(m.a.playState!=='idle'){m.a.pause();m.a.currentTime=Math.max(0,(t-m.at)*1000)}};
 return {clip,seek(t){
  for(const a of D.getAnimations())if(a.effect.getComputedTiming().iterations===Infinity){a.pause();
   const el=a.effect.target,k=[...row.children].indexOf(el);
   a.currentTime=a.animationName==='mf-shine'?a.effect.getTiming().delay+(k<0?-5000:t*1000+900-k*1300):3000+t*1000;}
  EV.forEach(([s,down,up],i)=>{const el=D.querySelector(s),e=done[i]??={};
   if(t>=down&&!e.d){e.d=1;ptr(el,'pointerdown');grab(down)}
   if(t>=up&&!e.u){e.u=1;set(up);ptr(el,'pointerup');grab(up)}});
  set(t);dot.style.display='none';
  EV.forEach(([s,down,up])=>{if(t>=down-.09&&t<=up+.03){const b=(D.querySelector(s+' .navicon')||D.querySelector(s+'>span')||D.querySelector(s)).getBoundingClientRect();dot.style.left=b.left+b.width/2+'px';dot.style.top=b.top+b.height*.62+'px';dot.style.display='block'}});
  row.scrollLeft=-(10+22*t);
  if(V==='b')f.style.top=-(row.closest('section').getBoundingClientRect().top*Z-8)+'px';
 }};
}
(async()=>{await w(6000);
 const phones=await Promise.all(Array.from({length:PER},(_,k)=>phone(k)));
 const n=document.getElementById('n'),bits=document.getElementById('bits');
 const paint=(v)=>{bits.innerHTML=[...Array(8)].map((_,i)=>`<div style="width:60px;height:60px;background:${v===null?'#f00':v>>i&1?'#000':'#fff'}"></div>`).join('')};
 for(let s=FROM;;s=s+1){if(s*PER>=TOTAL){if(V==='b'){s=0}else break}paint(null);phones.forEach((p,k)=>p.seek(Math.min(TOTAL-1,s*PER+k)/FPS));await w(60);phones.forEach((p,k)=>p.seek(Math.min(TOTAL-1,s*PER+k)/FPS));await w(60);n.textContent=s;paint(s);window.now=s;await w(Number(P.get('ms')||2600));}
 n.textContent='FILMEND';
})();
