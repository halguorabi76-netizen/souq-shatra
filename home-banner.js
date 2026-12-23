// The banner at the top of the shop. The admin's banners (home_banners) take its place;
// while none is visible, the three built-in slides show. The admin panel draws its live
// preview with the same bannerStage(), so what the admin sees is what customers get.
export const BANNER_PALETTES=[['blue','أزرق'],['lavender','بنفسجي'],['turquoise','أخضر'],['orange','برتقالي']];
const DEFAULTS=[
 ['كل اللي تحتاجه بمكان واحد','اكتشف منتجات ومتاجر الشطرة','lavender'],
 ['تسوّق براحتك','اختيارات متنوعة وأسعار تناسبك','turquoise'],
 ['عروض تستاهل تشوفها','اكتشف أحدث العروض والمنتجات','orange']
].map(([title,description,palette])=>({title,description,palette,cta:'تسوق الآن'}));
const DURATION=6500;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export const bannerLive=(b,now=Date.now())=>!!b.active&&(!b.starts_at||new Date(b.starts_at).getTime()<=now)&&(!b.ends_at||new Date(b.ends_at).getTime()>now);
// One stored banner as a slide, or null when its product is no longer on sale.
export function bannerSlide(b,{product,url}){
 const p=b.product_id?product(b.product_id):null;
 if(b.product_id&&!p)return null;
 return {title:b.title||'',description:b.subtitle||'',cta:b.cta||'',palette:BANNER_PALETTES.some(([k])=>k===b.palette)?b.palette:'blue',
  image:b.product_id?p.img||'':url(b.image_path),cover:!b.product_id,go:b.link||(b.product_id?'product:'+b.product_id:'')};
}
export function bannerStage(slide){
 const own=slide.cover!==undefined,text=slide.title||slide.description||slide.cta;
 const cta=!slide.cta?'':own?'<span class="promo-cta">'+esc(slide.cta)+'</span>':'<button type="button" class="promo-cta" data-a="marketSection" data-v="materials">'+esc(slide.cta)+'</button>';
 const copy=text?'<div class="promo-copy">'+(slide.title?'<h2>'+esc(slide.title)+'</h2>':'')+(slide.description?'<p>'+esc(slide.description)+'</p>':'')+cta+'</div>':'';
 const image=slide.image?'<span class="promo-picture"><img src="'+esc(slide.image)+'" alt="" draggable="false"></span>':'';
 const hit=own&&slide.go?'<button type="button" class="promo-hit" data-a="bannerGo" data-v="'+esc(slide.go)+'" aria-label="'+esc(slide.title||'فتح الإعلان')+'"></button>':'';
 return '<div class="promo-stage" data-palette="'+slide.palette+'"'+(!image?' data-copy-only':slide.cover?' data-cover':' data-product')+'>'+(slide.cover?image+copy:copy+image)+hit+'</div>';
}
export function homeBannerMarkup(){return '<section class="home-banner" data-no-swipe aria-label="عروض سوق الشطرة"></section>'}

export function mountHomeBanner({slides:source=()=>[]}={}) {
 let slides=[],active=0,host,elapsed=0,last=0,timer=0,hover=false,pointer=null,suppressUntil=0,drawn='';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function read(){const own=source();slides=own.length?own:DEFAULTS;if(active>=slides.length)active=0;}
 function draw(direction=0,drag=0) {
  const previous=direction&&!reduced.matches?host?.querySelector('.promo-stage:not(.promo-outgoing)')?.cloneNode(true):null;
  if(!host?.isConnected)return;
  drawn=JSON.stringify(slides);
  host.dataset.palette=slides[active].palette;
  host.tabIndex=slides.length>1?0:-1;
  host.style.setProperty('--progress','0');
  host.style.setProperty('--promo-drag','0px');
  host.innerHTML='<div class="promo-window">'+bannerStage(slides[active])+'</div>'+
   (slides.length>1?'<div class="promo-progress" aria-hidden="true"><span></span></div>':'');
  if(previous){
   const incoming=host.querySelector('.promo-stage');
   const carousel=host.querySelector('.promo-window');
   previous.inert=true;previous.setAttribute('aria-hidden','true');previous.classList.add('promo-outgoing');
   carousel.prepend(previous);
   const options={duration:440,easing:'cubic-bezier(.25,.7,.25,1)'};
   previous.animate([{transform:'translateX('+drag+'px)'},{transform:'translateX('+(-direction*108)+'%) rotate('+(-direction*7)+'deg)'}],options).finished.then(()=>previous.remove(),()=>previous.remove());
   incoming.animate([{transform:'translateX('+(direction*100)+'%) rotate('+(direction*4)+'deg)'},{transform:'translateX(0)'}],options);
  }
  elapsed=0;last=0;
  if(slides.length>1&&!timer)timer=requestAnimationFrame(tick);
 }
 function step(direction,drag=0) {
  if(slides.length<2)return;
  active=(active+direction+slides.length)%slides.length;draw(direction,drag);
 }
 function tick(time) {
  timer=0;
  if(!host?.isConnected||slides.length<2)return;
  if(last&&!document.hidden&&!hover&&!pointer&&!host.contains(document.activeElement)&&!reduced.matches){
   elapsed+=time-last;
   if(elapsed>=DURATION){step(1);return}
  }
  last=time;
  host.style.setProperty('--progress',String(elapsed/DURATION));
  timer=requestAnimationFrame(tick);
 }
 let hostListeners=new AbortController();
 function bindHost() {
  const next=document.querySelector('.home-banner');
  if(!next||next===host)return;
  host=next;hover=false;pointer=null;bannerOffset=0;read();draw();centerBanner();
  host.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});
  host.addEventListener('pointerleave',()=>{hover=false});
  host.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)pointer={x:e.clientX,y:e.clientY,id:e.pointerId}});
  window.addEventListener('pointerup',onRelease,{signal:hostListeners.signal});
  window.addEventListener('pointermove',e=>{
   if(!pointer||pointer.id!==e.pointerId||slides.length<2)return;
   const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
   if(!pointer.axis&&Math.max(Math.abs(dx),Math.abs(dy))>8)pointer.axis=Math.abs(dx)>Math.abs(dy)*1.25?'x':'y';
   if(pointer.axis==='x')host.style.setProperty('--promo-drag',dx+'px');
  },{signal:hostListeners.signal,passive:true});
  host.addEventListener('pointercancel',()=>{pointer=null;host.style.setProperty('--promo-drag','0px')});
  host.addEventListener('keydown',e=>{
   if(e.target!==host||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();step(e.key==='ArrowLeft'?1:-1);
  });
  // A swipe ends with a click on the slide: that click must not open it.
  host.addEventListener('click',e=>{if(performance.now()<suppressUntil){e.stopPropagation();e.preventDefault()}},true);
 }
 function onRelease(e) {
  if(!pointer||pointer.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  const horizontal=pointer.axis==='x'||(!pointer.axis&&Math.abs(dx)>Math.abs(dy)*1.25);
  pointer=null;
  host.style.setProperty('--promo-drag','0px');
  if(!horizontal||Math.abs(dx)<35)return;
  suppressUntil=performance.now()+350;
  step(dx<0?1:-1,dx);
 }
 const view=document.getElementById('view');
 let bannerOffset=0;
 function centerBanner() {
  if(!host?.isConnected)return;
  const bounds=host.getBoundingClientRect();
  if(!bounds.width)return;
  const center=window.innerWidth/2;
  bannerOffset+=center-(bounds.left+bounds.width/2);
  host.style.setProperty('--promo-center-offset',bannerOffset+'px');
 }
 if(typeof ResizeObserver==='function')new ResizeObserver(centerBanner).observe(view);
 window.addEventListener('resize',centerBanner);
 window.visualViewport?.addEventListener('resize',centerBanner);
 new MutationObserver(()=>{
  if(document.querySelector('.home-banner')===host)return;
  hostListeners.abort();hostListeners=new AbortController();
  bindHost();
 }).observe(view,{childList:true});
 document.addEventListener('visibilitychange',()=>{last=0});
 bindHost();
 // New banners or products arrived: redraw only when something customers see has changed.
 return {refresh(){read();if(JSON.stringify(slides)!==drawn)draw()}};
}
