const box=document.getElementById('box'),out=document.getElementById('out'),w=ms=>new Promise(r=>setTimeout(r,ms)),log=x=>{out.textContent+=x+'\n'};
async function open(){
 const f=document.createElement('iframe');f.inert=true;f.style.cssText='flex:none;width:384px;height:832px;border:0;background:#fff';f.src='preview.html?role=buyer&n=6';box.append(f);
 for(let i=0;i<100&&!f.contentDocument?.querySelector('.azure-home .sq-store');i++)await w(200);
 const W=f.contentWindow,D=f.contentDocument;W.addEventListener('error',e=>log('ERR '+e.message));await w(1200);
 const st=D.createElement('style');st.textContent='::-webkit-scrollbar{display:none}';D.head.append(st);return {f,W,D,frame:()=>new Promise(W.requestAnimationFrame)};
}
async function row(name,sel,cardSel){
 const {W,D,frame}=await open(),r=D.querySelector(sel);if(!r){log(name+' missing');return}
 r.scrollIntoView({block:'center'});await w(1500);
 const cards=()=>[...r.querySelectorAll(cardSel)],plays=new Map();
 const orig=W.Element.prototype.animate;W.Element.prototype.animate=function(k,o){if(cards().includes(this))plays.set(this,(plays.get(this)||0)+1);return orig.call(this,k,o)};
 const room=r.scrollWidth-r.clientWidth;log(`${name}: cards ${cards().length} room ${room} waiting off screen ${r.querySelectorAll('[data-bloom-wait]').length}`);
 let faint=0,long=0,low=1,enter=0,since=new Map(),was=new Map(cards().map(c=>[c,true])),box0=r.getBoundingClientRect();
 const look=()=>{const now=performance.now(),b0=r.getBoundingClientRect();for(const c of cards()){const b=c.getBoundingClientRect(),shown=Math.min(b.right,b0.right)-Math.max(b.left,b0.left),on=shown>1;
   if(on&&was.get(c)===false)enter++;was.set(c,on);
   if(on&&shown>b.width*.5){const o=+W.getComputedStyle(c).opacity;low=Math.min(low,o)}
   if(on&&c.hasAttribute('data-bloom-wait')){since.has(c)||since.set(c,now);long=Math.max(long,now-since.get(c))}else since.delete(c)}};
 const glide=async(to,ms)=>{const from=r.scrollLeft,t0=performance.now();let k=0;while(k<1){await frame();k=Math.min(1,(performance.now()-t0)/ms);r.scrollLeft=from+(to-from)*k;look()}};
 r.dispatchEvent(new W.TouchEvent('touchstart',{bubbles:true,touches:[new W.Touch({identifier:1,target:r})]}));
 for(let i=0;i<2;i++){await glide(-room,900);await w(700);look();await glide(0,900);await w(700);look()}
 log(`${name} slow: entries ${enter} pulses ${[...plays.values()].reduce((a,b)=>a+b,0)} longest wait on screen ${long.toFixed(0)}ms`);
 plays.clear();enter=0;long=0;for(let i=0;i<8;i++)await glide(i%2?0:-room,180);await w(900);look();
 log(`${name} fast x8: entries ${enter} pulses ${[...plays.values()].reduce((a,b)=>a+b,0)} longest wait ${long.toFixed(0)}ms; after: waiting on screen ${cards().filter(c=>c.hasAttribute('data-bloom-wait')&&c.getBoundingClientRect().right>12&&c.getBoundingClientRect().left<372).length} faint ${cards().filter(c=>!c.hasAttribute('data-bloom-wait')&&+W.getComputedStyle(c).opacity<1).length} lowest opacity when half shown ${low.toFixed(2)}`);
 r.dispatchEvent(new W.TouchEvent('touchend',{bubbles:true,touches:[]}));
 plays.clear();const c=cards()[0];c.dispatchEvent(new W.PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));await w(150);const s=W.getComputedStyle(c).scale;c.dispatchEvent(new W.PointerEvent('pointerup',{bubbles:true}));log(`${name} tap: held at ${s}, card moves ${plays.get(c)||0}`);
 if(name==='stores'){r.scrollLeft=0;plays.clear();await w(12000);log('stores rolling 10s: x '+Math.abs(r.scrollLeft).toFixed(0)+' pulses '+[...plays.values()].reduce((a,b)=>a+b,0))}
}
(async()=>{await w(4000);await Promise.all([['sections','.azure-categories .category-cards','.category-card'],['products','.market-materials .figma-product-grid','.figma-product-card'],['stores','.sq-stores','.sq-store']].map(a=>row(...a).catch(e=>log('FAIL '+a[0]+e.stack))));box.remove();log('ALLDONE')})();
