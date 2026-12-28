// Shared marketplace presentation. Routing and data access remain with the host.
// The bottom bar's moving disc and recess. The customer's, driver's and seller's bars all use it.
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function movingDisc(nav) {
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=document.createElementNS(svg.namespaceURI,'path');
 const recess=document.createElementNS(svg.namespaceURI,'path');
 recess.classList.add('azure-nav-recess');
 path.classList.add('azure-nav-surface');
 const disc=document.createElementNS(svg.namespaceURI,'circle');
 svg.classList.add('azure-nav-shape'); svg.setAttribute('aria-hidden','true');
 svg.setAttribute('preserveAspectRatio','xMidYMax meet');
 disc.setAttribute('cy','23');disc.setAttribute('r','20');svg.append(recess,path,disc);
 let center=null, frame=0, iconCenters=[], litIcon=null;
 function paint(x,width,height,depth=1) {
  const y=20, a=Math.min(35,width/10), b=23, d=(Number(disc.getAttribute('cy'))+24-y)*depth;
  svg.setAttribute('viewBox',`0 0 ${width} ${height+18}`);
  const curve=`C${x-b} ${y} ${x-b} ${y+d} ${x} ${y+d} S${x+b} ${y} ${x+a} ${y}`;
  recess.setAttribute('d',`M${x-a} ${y} ${curve} Z`);
  path.setAttribute('d',`M0 ${y} H${x-a} ${curve} H${width} V${height+18} H0 Z`);
  disc.setAttribute('cx',x);
  const lit=iconCenters.find(({at})=>Math.abs(at-x)<=10)?.icon;
  if(lit!==litIcon){
   litIcon?.removeAttribute('data-azure-disc-icon');
   lit?.setAttribute('data-azure-disc-icon','');
   litIcon=lit;
  }
  center=x;
 }
 function align() {
  const bounds=nav.getBoundingClientRect(), button=nav.querySelector('[aria-current=page]');
  const icon=button?.querySelector('.navicon')?.getBoundingClientRect();
  cancelAnimationFrame(frame);
  if(!nav.classList.contains('azure-nav')||!bounds.width)return;
  if(svg.parentElement!==nav)nav.prepend(svg);
  // An SVG element has no hidden property of its own, only the attribute.
  svg.toggleAttribute('hidden',!icon);
  if(!icon){
   litIcon?.removeAttribute('data-azure-disc-icon');litIcon=null;
   return;
  }
  iconCenters=[...nav.querySelectorAll('button .navicon')].map(icon=>{
   const rect=icon.getBoundingClientRect();
   return {icon,at:rect.left+rect.width/2-bounds.left};
  });
  const next=icon.left+icon.width/2-bounds.left;
  disc.setAttribute('cy',icon.top+icon.height/2-bounds.top+18);
  const previous=center??next, start=performance.now();
  const moving=previous!==next&&!reduce.matches;
  if(!moving){paint(next,bounds.width,bounds.height);return;}
  function tick(now) {
   const t=Math.min(1,(now-start)/365), ease=1-Math.pow(1-t,3);
   paint(previous+(next-previous)*ease,bounds.width,bounds.height,1-.13*Math.sin(Math.PI*t));
   if(t<1)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 new ResizeObserver(align).observe(nav);
 return align;
}

export function mountAzureStorefront() {
 const nav=document.querySelector('.app > .tabs'), view=document.getElementById('view');
 if(!nav||!view)return;
 const headerActions=document.querySelector('.figma-header-actions');
 if(headerActions){
  const favorite=document.createElement('button');
  favorite.type='button';favorite.className='header-icon azure-favorites';
  favorite.dataset.a='favorites';favorite.setAttribute('aria-label','المفضلة');
  favorite.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>';
  headerActions.querySelector('.header-cart')?.before(favorite);
  // Notices and messages: always in this place; a visitor who taps it is led to sign in.
  const bell=document.createElement('button');
  bell.type='button';bell.className='header-icon azure-bell';
  bell.dataset.a='notifications';bell.setAttribute('aria-label','الإشعارات والرسائل');
  bell.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span data-notice-count hidden></span>';
  favorite.before(bell);
 }
 const search=document.getElementById('buyerSearch'), query=document.getElementById('q');
 if(search&&query) {
  const app=nav.parentElement, bar=document.createElement('div'), back=document.createElement('button');
  bar.className='azure-search-actions';bar.hidden=true;
  back.type='button';back.className='azure-search-back';
  back.setAttribute('aria-label','العودة من البحث');
  back.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 6 6 6-6 6M4 12h12"/></svg>';
  bar.append(back);
  search.parentElement.before(bar);
  function syncQuery(){
   app.classList.toggle('azure-search-blank',!query.value.trim());
  }
  function setSearchMode(open){
   app.classList.toggle('azure-search-mode',open);
   bar.hidden=!open;
   if(open) syncQuery();
   else query.blur();
  }
  function openSearch(){
   if(!nav.classList.contains('azure-nav')||app.classList.contains('azure-search-mode'))return;
   history.pushState({...history.state,azureSearch:true},'');
   setSearchMode(true);
   window.scrollTo({top:0,behavior:'instant'});
  }
  function closeSearch(){
   if(!app.classList.contains('azure-search-mode'))return;
   if(history.state?.azureSearch)history.back();
   else setSearchMode(false);
  }
  query.addEventListener('focus',openSearch);
  query.addEventListener('click',openSearch);
  query.addEventListener('input',syncQuery);
  back.addEventListener('click',closeSearch);
  window.addEventListener('popstate',event=>setSearchMode(!!event.state?.azureSearch));
  search.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();closeSearch();}});
  nav.addEventListener('click',event=>{
   if(event.target.closest('button')&&app.classList.contains('azure-search-mode'))setSearchMode(false);
  });
 }
 const align=movingDisc(nav);
 function decorateNavigation() {
  const offer=nav.querySelector('.offers-tab,[data-a="offers"]');
  const driver=!offer&&!!nav.querySelector('[data-v="trips"]');
  nav.classList.toggle('azure-nav',!!offer||driver);
  if(!offer){
   if(driver)nav.append(...['account','trips','wallet','profilePage'].map(tab=>nav.querySelector(`[data-v="${tab}"]`)));
   align();return;
  }
  if(offer.dataset.a!=='offers'){
   offer.classList.remove('cart-centre','media-placeholder','offers-tab');
   offer.dataset.a='offers';offer.setAttribute('aria-label','العروض');
   const icon=offer.querySelector('.navicon');
   icon.textContent='٪';
   offer.replaceChildren(icon,document.createTextNode('العروض'));
   nav.append(nav.querySelector('[data-v="market"]'),nav.querySelector('[data-v="materials"]'),offer,nav.querySelector('[data-v="stores"]'),nav.querySelector('[data-v="profilePage"]'));
  }
  const offersPage=!!view.querySelector('.offers-page');
  if(offersPage)offer.setAttribute('aria-current','page');else offer.removeAttribute('aria-current');
  align();
 }
 const categoryTone=[['أجهزة','tech'],['إلكترونيات','tech'],['هواتف','tech'],['ملابس','fashion'],['سيارات','gold'],['منزل','mint'],['خضار','mint'],['عطور','rose'],['تجميل','rose'],['أثاث','violet'],['رياضة','sport'],['تمور','gold']];
 categoryTone.unshift(
  ['الأغذية والمشروبات','gold'],['الأزياء والإكسسوارات','fashion'],['المنزل والحديقة','mint'],
  ['الجمال والعناية','rose'],['السيارات والأدوات','amber'],['الهوايات والمتنوعات','sport'],
  ['حاسبات','indigo'],['حواسيب','indigo'],['تابلت','indigo'],['تلفزيونات','indigo'],
  ['أجهزة كهربائية','mint'],['أحذية','amber'],['حقائب','amber'],['هدايا','floral'],['ورود','floral'],
  ['أطفال','kids'],['كتب','paper'],['قرطاسية','paper'],['مواد غذائية','amber'],['مشروبات','kids']
 );
 const tone=name=>categoryTone.find(([key])=>name.includes(key))?.[1]||'violet';
 // The two rows of sections, used and new: each keeps its own place and its own small progress line.
 let categoryPageScroll=null;
 const rails=new Map();
 view.addEventListener('click',event=>{
  if(event.target.closest('.azure-categories .category-card,.azure-categories button[data-v="categories"]'))categoryPageScroll=window.scrollY;
 },true);
 function attachCategoryRail(section) {
  const row=section.querySelector('.category-cards'),key=section.dataset.kind||'',rail=rails.get(key)||{scroll:0};
  rails.set(key,rail);
  if(row===rail.row)return;
  rail.resize?.disconnect();
  rail.row=row;
  if(!row)return;
  row.tabIndex=0;
  const progress=document.createElement('div');
  progress.className='azure-category-progress';
  progress.setAttribute('aria-hidden','true');
  progress.innerHTML='<span></span>';
  row.after(progress);
  const updateProgress=()=>{
   const max=row.scrollWidth-row.clientWidth;
   progress.hidden=max<=1;
   if(max<=1)return;
   const thumb=Math.max(.2,row.clientWidth/row.scrollWidth);
   const offset=Math.min(1,Math.abs(row.scrollLeft)/max)*(1-thumb);
   progress.style.setProperty('--category-thumb',100*thumb+'%');
   progress.style.setProperty('--category-offset',100*offset+'%');
  };
  row.addEventListener('scroll',()=>{rail.scroll=row.scrollLeft;updateProgress()},{passive:true});
  rail.resize=new ResizeObserver(updateProgress);
  rail.resize.observe(row);
  row.scrollLeft=rail.scroll;
  if(categoryPageScroll!==null){
   const position=categoryPageScroll;
   categoryPageScroll=null;
   requestAnimationFrame(()=>{if(row.isConnected)window.scrollTo(0,position)});
  }
  updateProgress();
 }
 function decorateView() {
  const isHome=!!view.querySelector('.figma-section')&&!!view.querySelector('.sq-used');
  view.classList.toggle('azure-home',isHome);
  const rows=[...view.querySelectorAll('.azure-categories:not(.home-picks)')];
  if(!rows.length)for(const rail of rails.values()){rail.resize?.disconnect();rail.row=null}
  rows.forEach(attachCategoryRail);
  for(const button of view.querySelectorAll('.category-card[data-v]'))button.dataset.azureTone=tone(button.dataset.v);
  const title=view.querySelector('.market-materials .section-title h1');
  view.dataset.azureTone=title?tone(title.textContent):'';
  if(isHome) {
   const intro=view.querySelector('.sq-used .sq-head p');
   if(intro)intro.textContent='منتجات مستعملة من أهالي الشطرة ومتاجرها';
   const empty=view.querySelector('.sq-used .sq-empty');
   if(empty)empty.textContent='لا توجد إعلانات مستعملة حالياً.';
   const stores=view.querySelector(':scope > .market-stores');
   const shortcuts=view.querySelector(':scope > .mp-switcher');
   if(stores&&shortcuts)stores.after(shortcuts);
   for(const btn of view.querySelectorAll('.sq-more,.section-title button[data-a]'))btn.textContent='الكل',btn.setAttribute('aria-label','عرض الكل');
  }
  const categoryPage=view.querySelector('.azure-category-children');
  const currentCategory=new URLSearchParams(location.search).get('category');
  if(currentCategory&&currentCategory!=='all'&&title?.textContent===currentCategory)title.closest('.market-materials').classList.add('azure-category-page');
  if(categoryPage) {
   const empty=view.querySelector('.market-materials .empty');
   if(empty?.textContent.trim()){
    empty.textContent='لا توجد منتجات في هذه الفئة حالياً';
    const detail=document.createElement('p');
    detail.textContent='ستظهر المنتجات هنا فور إضافتها. يمكنك استكشاف الفئات الأخرى.';
    empty.append(detail);
   }
  }
  view.querySelectorAll('.category-card,.figma-product-card,.sq-store,.used-card,.sp-card').forEach((element,index)=>{
   element.style.setProperty('--az-delay',Math.min(index,9)*40+'ms');
  });
 }
 let pending=false;
 const update=()=>{
  if(pending)return;
  pending=true;queueMicrotask(()=>{
   pending=false;
   navObserver.disconnect();viewObserver.disconnect();
   decorateView();decorateNavigation();
   navObserver.observe(nav,{childList:true});viewObserver.observe(view,{childList:true});
  });
 };
 const navObserver=new MutationObserver(update),viewObserver=new MutationObserver(update);
 update();
 // The seller's bar is added when the store opens and rewritten on every page.
 let sellerNav=null, sellerAlign=null;
 const sellerObserver=new MutationObserver(()=>decorateSeller());
 function decorateSeller() {
  const found=document.getElementById('sellerNav');
  if(found!==sellerNav){sellerNav=found;sellerAlign=found&&movingDisc(found);}
  sellerObserver.disconnect();
  if(sellerNav){
   sellerNav.classList.add('azure-nav');
   sellerAlign();
   sellerObserver.observe(sellerNav,{childList:true});
  }
  sellerObserver.observe(nav.parentElement,{childList:true});
 }
 decorateSeller();
 mountStoresRow(view);
}


// The stores row on the home page moves slowly by itself, and stops while a finger, the mouse or the keyboard is on it.
// Enough stores: it rolls without end. A few: it goes to its end and back. All of them fit: a light sway (market-frames.css).
function mountStoresRow(view) {
 const speed=.022, mouse=matchMedia('(hover: hover)');
 let row=null, visible=false, held=false, focused=false, until=0, last=0, offset=0, way=1, step=0, room=0, set=0, frame=0, place=null;
 const measure=()=>{
  const first=row?.firstElementChild;if(!first)return;
  // From the cards' own widths: a card that waits at the edge is drawn smaller and would shorten scrollWidth.
  const style=getComputedStyle(row),gap=parseFloat(style.columnGap)||0;
  step=first.offsetWidth+gap;
  room=row.children.length*step-gap+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)-row.clientWidth;
  row.toggleAttribute('data-sway',visible&&room<=2);
  wake();
 };
 const size=new ResizeObserver(measure);
 const seen=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;measure();});
 const wake=()=>{if(!frame&&row&&visible&&room>2&&!reduce.matches){last=0;frame=requestAnimationFrame(move);}};
 const rest=ms=>{until=Math.max(until,performance.now()+ms);last=0;};
 function move(now) {
  frame=0;
  if(!row?.isConnected||!visible||room<=2||reduce.matches)return;
  frame=requestAnimationFrame(move);
  if(held||focused||now<until||(mouse.matches&&row.matches(':hover'))){last=0;return;}
  if(!last){last=now;offset=set=Math.abs(row.scrollLeft);return;}
  const by=Math.min(now-last,64)*speed;last=now;
  if(room>=step) {
   offset+=by;
   if(offset>=step){row.append(row.firstElementChild);offset-=step;}
  }else {
   offset+=by*way;
   if(offset>=room||offset<=0){offset=Math.max(0,Math.min(room,offset));way=offset?-1:1;until=now+900;}
  }
  set=offset;row.scrollLeft=-offset;
  place={store:row.firstElementChild.dataset.v,offset};
 }
 const on=(types,run)=>types.split(' ').forEach(type=>view.addEventListener(type,event=>{if(row&&row.contains(event.target))run(event);},{passive:true,capture:true}));
 on('touchstart',()=>{held=true;});
 on('pointerdown',event=>{if(event.pointerType!=='touch')rest(2500);});
 on('wheel',()=>rest(2500));
 // The row still glides after a swipe: wait until it settles.
 on('scroll',()=>{if(Math.abs(Math.abs(row.scrollLeft)-set)>3)rest(1200);});
 on('focusin',event=>{focused=event.target.matches(':focus-visible');});
 on('focusout',()=>{focused=false;});
 for(const type of ['touchend','touchcancel'])document.addEventListener(type,event=>{if(held&&!event.touches.length){held=false;rest(1200);}},{passive:true});
 reduce.addEventListener?.('change',wake);
 const find=()=>{
  const next=view.querySelector('.azure-home .sq-stores');
  if(next===row)return;
  seen.disconnect();size.disconnect();
  row=next;visible=held=focused=false;offset=set=until=0;way=1;
  if(!row)return;
  // The page is drawn again when new data arrives: carry on from the same store.
  if(place){
   const first=[...row.children].findIndex(store=>store.dataset.v===place.store);
   if(first>0)row.append(...[...row.children].slice(0,first));
   if(first>=0){set=place.offset;row.scrollLeft=-set;}
  }
  seen.observe(row);size.observe(row);
 };
 new MutationObserver(find).observe(view,{childList:true,attributes:true,attributeFilter:['class']});
 find();
}

const favoritesHeart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.6c0 4.5-8.8 9.9-8.8 9.9S3.2 13.1 3.2 8.6a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z"/></svg>';

export function openAzureFavorites({sheet, activity, products, used=()=>[], explore, cardOptions}) {
 const root=()=>document.querySelector('#sheet .azure-favorites-page');
 const header='<header class="azure-favorites-heading"><button type="button" data-a="back" aria-label="الرجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg></button><h2>المفضلة '+favoritesHeart+'</h2></header>';
 const empty='<div class="azure-favorites-empty"><div class="azure-favorites-art">'+favoritesHeart+'</div><h3>مفضلتك بانتظار اختياراتك</h3><p>احفظ المنتجات التي تعجبك لتعود إليها بسهولة في أي وقت.</p><button type="button" class="azure-favorites-explore" data-favorites-explore>استكشف المنتجات</button></div>';
 sheet('<section class="azure-favorites-page">'+header+'<div class="azure-favorites-content" role="status"></div></section>');
 const page=root(), content=page.querySelector('.azure-favorites-content');
 const paint=()=>{
  const favorites=activity.favorites(), list=products().filter(p=>p.active&&!p.blocked&&favorites.includes(p.id)), usedCards=used();
  if(!list.length&&!usedCards.length){content.innerHTML=empty;return;}
  const count=list.length+usedCards.length, label=count===1?'منتج واحد':count===2?'منتجان':count>=3&&count<=10?count+' منتجات':count+' منتجًا';
  content.innerHTML='<div class="azure-favorites-info"><strong>المنتجات المحفوظة</strong><span>'+label+'</span></div>'+(window.SouqFigmaUI||window.SouqMarketplace).productCards(list,{...cardOptions,favorites});
  content.querySelector('.mp-products').insertAdjacentHTML('beforeend',usedCards.join(''));
  content.querySelectorAll('.mp-product,.used-card').forEach((card,i)=>card.style.setProperty('--favorite-delay',Math.min(i,7)*40+'ms'));
 };
 async function load(){
  content.innerHTML='<p class="azure-favorites-status">جارٍ تحميل المفضلة…</p>';
  try{await activity.poll();if(page.isConnected)paint();}
  catch{if(page.isConnected)content.innerHTML='<div class="azure-favorites-status"><p>تعذّر تحميل المفضلة.</p><button type="button" class="azure-favorites-explore" data-favorites-retry>إعادة المحاولة</button></div>';}
 }
 page.addEventListener('click',event=>{if(event.target.closest('[data-favorites-retry]'))load();
  if(event.target.closest('[data-favorites-explore]'))explore();});
 page.addEventListener('souq-favorite-removed',event=>{
  const button=event.detail;
  const animation=matchMedia('(prefers-reduced-motion: reduce)').matches?null:button.animate([{transform:'scale(1)'},{transform:'scale(.72)'}],{duration:120,easing:'ease-out'});
  if(animation)animation.finished.then(paint,paint);else paint();
 });
 load();
}
