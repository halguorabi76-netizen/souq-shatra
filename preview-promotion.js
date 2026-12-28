const KEY='souq-preview-promotion-v1';
const PALETTES=['lavender','turquoise','orange'];
const DEFAULTS=[
 ['كل اللي تحتاجه بمكان واحد','اكتشف منتجات ومتاجر الشطرة'],
 ['تسوّق براحتك','اختيارات متنوعة وأسعار تناسبك'],
 ['عروض تستاهل تشوفها','اكتشف أحدث العروض والمنتجات']
];
const DURATION=6500;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const defaults=()=>DEFAULTS.map(([title,description],i)=>({
 title,description,cta:'تسوق الآن',palette:PALETTES[i],size:17,x:0,y:0,enabled:true,
 slots:Array.from({length:4},()=>({id:'',visible:true}))
}));
const bounded=(v,f,min,max)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):f;
function normalizeSlides(saved) {
 const slides=defaults();
 try {

  return slides.map((base,i)=>{
   const s=saved?.[i];
   if(!s)return base;
   return {...base,...Object.fromEntries(['title','description','cta'].map(k=>[k,typeof s[k]==='string'?s[k].slice(0,90):base[k]])),
    palette:PALETTES.includes(s.palette)?s.palette:base.palette,enabled:s.enabled!==false,
    size:bounded(s.size,17,14,20),x:bounded(s.x,0,-8,8),y:bounded(s.y,0,-12,12),
    slots:base.slots.map((slot,j)=>({id:String(s.slots?.[j]?.id||''),visible:s.slots?.[j]?.visible!==false}))};
  });
 }catch{return slides}
}

function read() {
 try{return normalizeSlides(JSON.parse(localStorage.getItem(KEY)))}catch{return defaults()}
}
export async function loadPublishedPromotion(db) {
 const {data,error}=await db.from('azure_promotion_config').select('slides').eq('id',1).maybeSingle();
 if(error)throw error;
 return data?.slides||null;
}

// Products read from the published catalogue so far: what is on the banner, and what a search found.
const known=new Map();
const RESULTS=30;
const digits=text=>String(text??'').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15));
// «1001», «١٠٠١», «#1001» and «رمز 1001» all mean the same product.
export function productCode(query) {
 const code=digits(query).trim().match(/^(?:رمز\s*(?:المنتج)?\s*:?)?\s*#?\s*(\d{1,9})$/)?.[1];
 return code?Number(code):null;
}
// The words of a search as database patterns. Letters people write in more than one way
// (أ/ا، ة/ه، ى/ي) match any letter; signs that mean something to the server are dropped.
export function searchPatterns(query) {
 return digits(query).replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[^\p{L}\p{N}\s-]/gu,' ').split(/\s+/).filter(Boolean).slice(0,6)
  .map(word=>'*'+word.replace(/[اأإآٱةهىيئ]/g,'_')+'*');
}
async function readCatalog(table,filters) {
 const {SUPABASE_URL:url,SUPABASE_ANON_KEY:key}=await import('./config.js');
 const endpoint=new URL('/rest/v1/'+table,url);
 endpoint.search=new URLSearchParams(filters);
 const response=await fetch(endpoint,{headers:{apikey:key,Authorization:'Bearer '+key},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error('Catalog unavailable');
 return {url,rows:await response.json()};
}
async function readProducts(filters) {
 const {url,rows}=await readCatalog('products',{
  select:'id,code,store_id,name,sku,image_path,price,compare_at_price,description,category,stock,catalog_category_id,has_variants,store:stores!store_id(name)',
  active:'eq.true',blocked:'eq.false',review_status:'eq.approved',order:'created_at.desc',limit:String(RESULTS),...filters
 });
 return rows.map(p=>({...p,mid:p.store_id,store:p.store?.name||'',desc:p.description,cat:p.category,active:true,variants:[],
  img:p.image_path?new URL('/storage/v1/object/public/products/'+p.image_path.split('/').map(encodeURIComponent).join('/'),url).href:''}));
}
// The database does the searching, so thousands of products cost the phone no more than thirty.
export async function searchPublished(query,read=readProducts,stores=filters=>readCatalog('stores',filters).then(r=>r.rows)) {
 const code=productCode(query),words=searchPatterns(query);
 if(!words.length)return query.trim()?[]:read({});
 const [exact,shops]=await Promise.all([
  code?read({code:'eq.'+code}):[],
  stores({select:'id,name',or:'('+words.map(w=>'name.ilike.'+w).join(',')+')',limit:'40'})
 ]);
 // Every word is in the product's name, its SKU or its store's name: «معرض حسين هورن» finds that store's horn.
 const like=(w,name)=>new RegExp(w.replace(/\*/g,'.*').replace(/_/g,'.'),'iu').test(name);
 const each=words.map(w=>{const ids=shops.filter(s=>like(w,s.name)).map(s=>s.id);return 'or('+['name.ilike.'+w,'sku.ilike.'+w,...(ids.length?['store_id.in.('+ids.join(',')+')']:[])].join(',')+')'});
 const found=await read({and:'('+each.join(',')+')'});
 return [...new Map([...exact,...found].map(p=>[p.id,p])).values()].slice(0,RESULTS);
}
function stage(slide,products,editing=false) {
 const copy=['title','description','cta'].map((key,i)=>{
  const tag=['h2','p','span'][i],text='<'+tag+'>'+esc(slide[key])+'</'+tag+'>';
  if(editing&&i===2)return '<span class="promo-cta">'+text+'</span>';
  return i===2?'<button type="button" class="promo-cta" data-a="marketSection" data-v="materials">'+text+'</button>':text;
 }).join('');
 const hasProducts=slide.slots.some(s=>s.visible&&products.some(p=>p.id===s.id));
 const slots=slide.slots.map((slot,i)=>{
  const product=products.find(p=>p.id===slot.id),n=i+1;
  const image=product?.img?'<img src="'+esc(product.img)+'" alt="" draggable="false">':'';
  const content=image?'<span class="promo-float">'+image+'<i class="promo-glint" aria-hidden="true"></i></span>':
   product?'<span class="promo-product-name">'+esc(product.name)+'</span>':'';
  const item=editing?((content&&'<span class="promo-product">'+content+'</span>')||'<button type="button" class="promo-slot-plus" data-pick="'+i+'" aria-label="إضافة منتج إلى اللوح '+n+'">+</button>'):
   product?'<button type="button" class="promo-product" data-a="promoProduct" data-v="'+esc(product.id)+'" aria-label="'+esc(product.name)+'">'+content+'</button>':'';
  return '<div class="promo-slot" style="--slot:'+i+'"'+(!slot.visible?(editing?' data-off="true"':' hidden'):'')+'>'+item+'<span class="promo-wood" aria-hidden="true"></span></div>';
 }).join('');
 return '<div class="promo-stage" data-palette="'+slide.palette+'"'+(!editing&&!hasProducts?' data-copy-only':'')+'><div class="promo-copy" style="--title-size:'+slide.size+'px;--copy-x:'+slide.x+'px;--copy-y:'+slide.y+'px">'+copy+'</div><div class="promo-shelves">'+slots+'</div></div>';
}

export function previewPromotionMarkup(){return '<section class="preview-promotion" data-no-swipe aria-label="عروض سوق الشطرة"></section>'}

export function mountPreviewPromotion({products,format,openProduct,preview=true,published,editor}) {
 let slides=preview||editor?read():defaults(),active=0,editorSlide=0,pickedSlot=-1,host,elapsed=0,last=0,timer=0,hover=false,pointer=null,suppressUntil=0;
 let loading=false,failed=false,dialog=null,found=[],searchId=0,searchTimer=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const catalog=()=>[...new Map([...products(),...known.values()].map(p=>[p.id,p])).values()];
 const available=()=>slides.flatMap((s,i)=>s.enabled?[i]:[]);
 function draw(direction=0,drag=0) {
  const previous=direction&&!reduced.matches?host?.querySelector('.promo-stage:not(.promo-outgoing)')?.cloneNode(true):null;
  if(!host?.isConnected)return;
  const indexes=available();
  if(indexes.length&&!indexes.includes(active))active=indexes[0];
  host.hidden=!indexes.length;
  host.dataset.palette=indexes.length?slides[active].palette:'';
  host.tabIndex=indexes.length>1?0:-1;
  host.style.setProperty('--progress','0');
  host.style.setProperty('--promo-drag','0px');
  host.innerHTML=indexes.length?'<div class="promo-window">'+stage(slides[active],catalog())+'</div>'+
   (indexes.length>1?'<div class="promo-progress" aria-hidden="true"><span></span></div>':''):'';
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
  if(indexes.length>1&&!timer)timer=requestAnimationFrame(tick);
 }
 function step(direction,drag=0) {
  const indexes=available();
  if(indexes.length<2)return;
  active=indexes[(indexes.indexOf(active)+direction+indexes.length)%indexes.length];draw(direction,drag);
 }
 function tick(time) {
  timer=0;
  if(!host?.isConnected||available().length<2)return;
  if(last&&!document.hidden&&!hover&&!pointer&&!host.contains(document.activeElement)&&!dialog?.open&&!reduced.matches){
   elapsed+=time-last;
   if(elapsed>=DURATION){step(1);return}
  }
  last=time;
  host.style.setProperty('--progress',String(elapsed/DURATION));
  timer=requestAnimationFrame(tick);
 }
 // The products already on the banner, whatever their age.
 async function loadCatalog() {
  const have=new Set(catalog().map(p=>p.id)),missing=[...new Set(slides.flatMap(s=>s.slots.map(slot=>slot.id)))].filter(id=>/^[0-9a-f-]{36}$/i.test(id)&&!have.has(id));
  if(!missing.length)return;
  try{(await readProducts({id:'in.('+missing.join(',')+')'})).forEach(p=>known.set(p.id,p));draw();if(dialog?.open)drawEditor()}catch{}
 }
 async function search() {
  const id=++searchId,q=dialog.querySelector('input[type="search"]').value;
  loading=true;failed=false;renderResults();
  try{const rows=await searchPublished(q);if(id!==searchId)return;rows.forEach(p=>known.set(p.id,p));found=rows}
  catch{if(id!==searchId)return;found=[];failed=true}
  loading=false;renderResults();
 }
 function searchSoon(){clearTimeout(searchTimer);searchId++;loading=true;failed=false;renderResults();searchTimer=setTimeout(search,250)}
 function bindHost() {
  const next=document.querySelector('.preview-promotion');
  if(!next||next===host)return;
  host=next;hover=false;pointer=null;bannerOffset=0;draw();centerBanner();
  if((preview||editor)&&slides.some(s=>s.slots.some(slot=>slot.id)))void loadCatalog();
  host.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});
  host.addEventListener('pointerleave',()=>{hover=false});
  host.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)pointer={x:e.clientX,y:e.clientY,id:e.pointerId}});
  window.addEventListener('pointerup',onRelease,{signal:hostListeners.signal});
  window.addEventListener('pointermove',e=>{
   if(!pointer||pointer.id!==e.pointerId||available().length<2)return;
   const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
   if(!pointer.axis&&Math.max(Math.abs(dx),Math.abs(dy))>8)pointer.axis=Math.abs(dx)>Math.abs(dy)*1.25?'x':'y';
   if(pointer.axis==='x')host.style.setProperty('--promo-drag',dx+'px');
  },{signal:hostListeners.signal,passive:true});
  host.addEventListener('pointercancel',()=>{pointer=null;host.style.setProperty('--promo-drag','0px')});
  host.addEventListener('keydown',e=>{
   if(e.target!==host||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();step(e.key==='ArrowLeft'?1:-1);
  });
  host.addEventListener('click',e=>{
   if(performance.now()<suppressUntil){e.stopPropagation();e.preventDefault();return}
   const product=e.target.closest('[data-a="promoProduct"]');
   if(product){e.stopPropagation();openProduct(product.dataset.v)}
  },true);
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
 let hostListeners=new AbortController();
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
  if(document.querySelector('.preview-promotion')===host)return;
  hostListeners.abort();hostListeners=new AbortController();
  bindHost();
 }).observe(view,{childList:true});

 if(!preview&&!editor){
  document.addEventListener('visibilitychange',()=>{last=0});
  bindHost();
  if(published)void published.then(value=>{if(value){slides=normalizeSlides(value);draw()}},()=>{});
  return;
 }
 const inlineEditor=preview&&new URLSearchParams(location.search).get('bannerEditor')==='embedded';
 dialog=document.createElement('dialog');
 dialog.className='promo-editor';
 dialog.setAttribute('aria-labelledby','promo-editor-label');
 dialog.innerHTML=`<header><div><h1 id="promo-editor-label">إدارة البنر الترويجي</h1><p>تُحفظ التعديلات محليًا في هذا المتصفح للمعاينة فقط.</p></div><button type="button" data-editor="close" aria-label="إغلاق المحرر">×</button></header>
 <div class="promo-editor-tabs" role="group" aria-label="اختيار الشريحة"></div>
 <div class="promo-editor-grid"><div><div class="promo-editor-stage"></div><div class="promo-editor-actions"><button type="button" data-editor="phone" aria-pressed="false">معاينة الهاتف</button><button type="button" data-editor="replay">إعادة الحركة</button><button type="button" data-editor="text" aria-expanded="false" aria-controls="promo-copy-settings">✎ تعديل النص</button></div></div>
 <div class="promo-settings"></div></div>
 <section class="promo-picker" hidden><div class="promo-picker-head"><label for="promo-product-search">اختيار منتج</label><button type="button" data-editor="cancel-pick">إغلاق الاختيار</button></div><input id="promo-product-search" type="search" placeholder="اكتب رمز المنتج أو اسمه أو اسم المتجر" autocomplete="off" enterkeyhint="search"><div class="promo-results" aria-live="polite"></div></section>`;
 document.body.append(dialog);
 function drawEditorStage(){dialog.querySelector('.promo-editor-stage').innerHTML=stage(slides[editorSlide],catalog(),true)}
 function drawEditor() {
  const textOpen=dialog.querySelector('[data-editor="text"]').getAttribute('aria-expanded')==='true';
  const slide=slides[editorSlide];
  dialog.querySelector('.promo-editor-tabs').innerHTML=slides.map((s,i)=>'<button type="button" data-editor-slide="'+i+'" aria-pressed="'+(editorSlide===i)+'">الشريحة '+(i+1)+(s.enabled?'':' · مخفية')+'</button>').join('');
  drawEditorStage();
  dialog.querySelector('.promo-settings').innerHTML=`<div class="promo-text-controls">
  <label>لون الشريحة<select data-setting="palette">${PALETTES.map((p,i)=>'<option value="'+p+'" '+(p===slide.palette?'selected':'')+'>'+['لافندر','تركواز','برتقالي'][i]+'</option>').join('')}</select></label>
  <label class="promo-check"><input type="checkbox" data-setting="enabled" ${slide.enabled?'checked':''}>إظهار الشريحة</label>
  </div><div id="promo-copy-settings" class="promo-text-controls promo-copy-settings" ${textOpen?'':'hidden'}>
  ${[['title','العنوان'],['description','الوصف'],['cta','عبارة الزر']].map(([k,label])=>'<label>'+label+'<input data-setting="'+k+'" maxlength="'+(k==='cta'?24:60)+'" value="'+esc(slide[k])+'"></label>').join('')}
  ${[['size','حجم العنوان',14,20],['x','الموضع الأفقي',-8,8],['y','الموضع الرأسي',-12,12]].map(([k,label,min,max])=>'<label>'+label+'<input data-setting="'+k+'" type="range" min="'+min+'" max="'+max+'" value="'+slide[k]+'"></label>').join('')}</div>
  <div class="promo-slot-settings">${slide.slots.map((slot,i)=>{
   const p=catalog().find(p=>p.id===slot.id);
   return '<div><label><input type="checkbox" data-visible="'+i+'" '+(slot.visible?'checked':'')+'>اللوح '+(i+1)+'</label><span>'+esc(p?.name||(slot.id?'منتج مرتبط':'فارغ'))+(p?.code?' <small>رمز '+esc(p.code)+'</small>':'')+'</span><button type="button" data-pick="'+i+'">'+(slot.id?'استبدال':'إضافة')+'</button>'+(slot.id?'<button type="button" data-remove="'+i+'">إزالة</button>':'')+'</div>'
  }).join('')}</div>`;
 }
 function persist() {
  if(editor){draw();return;}
  try{localStorage.setItem(KEY,JSON.stringify(slides))}
  catch{dialog.querySelector('header p').textContent='تعذّر الحفظ في المتصفح. التعديلات متاحة في هذه الجلسة فقط.'}
  draw();
 }
 function renderResults() {
  if(pickedSlot<0)return;
  const q=dialog.querySelector('input[type="search"]').value.trim(),low=digits(q).toLocaleLowerCase();
  // The preview's own sample products are not in the published catalogue: look through them here.
  const samples=editor?[]:products().filter(p=>[p.name,p.sku,p.code].some(v=>String(v||'').toLocaleLowerCase().includes(low)));
  const matches=[...new Map([...samples,...found].map(p=>[p.id,p])).values()].slice(0,RESULTS);
  const line=p=>'<button type="button" data-product="'+esc(p.id)+'">'+(p.img?'<img src="'+esc(p.img)+'" alt="" loading="lazy">':'<i class="promo-no-photo" aria-hidden="true"></i>')+'<span><b>'+esc(p.name)+'</b><small>'+[p.store&&esc(p.store),esc(format(p.price))].filter(Boolean).join(' · ')+'</small>'+
   (!p.has_variants&&p.stock===0?'<small class="promo-out">الكمية صفر، لا يظهر للزبائن حتى يزيدها البائع</small>':'')+'</span>'+(p.code?'<em class="promo-code" aria-label="رمز المنتج '+esc(p.code)+'">'+esc(p.code)+'</em>':'')+'</button>';
  const box=dialog.querySelector('.promo-results');
  box.setAttribute('aria-busy',String(loading));
  box.innerHTML=failed?'<p>تعذّر البحث في المنتجات. <button type="button" data-editor="retry">إعادة المحاولة</button></p>':
   loading&&!matches.length?'<p>جارٍ البحث…</p>':
   matches.length?'<p>'+(loading?'جارٍ البحث…':q?matches.length===RESULTS?'أول '+RESULTS+' نتيجة. اكتب الرمز أو اسما أدق.':'النتائج':'أحدث المنتجات المنشورة')+'</p>'+matches.map(line).join(''):
   q?'<p>لا يوجد منتج منشور بهذا الرمز أو الاسم.</p>':'<p>لا توجد منتجات منشورة متاحة للربط حاليًا.</p>';
 }
 function closePicker(){pickedSlot=-1;clearTimeout(searchTimer);searchId++;dialog.querySelector('.promo-picker').hidden=true}
 dialog.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.editor==='close')dialog.close();
  if(d.editor==='cancel-pick')closePicker();
  if(d.editor==='retry')void search();
  if(d.editor==='replay')drawEditorStage();
  if(d.editor==='phone'){
   const phone=dialog.classList.toggle('promo-phone');
   b.setAttribute('aria-pressed',String(phone));
  }
  if(d.editorSlide!==undefined){editorSlide=Number(d.editorSlide);closePicker();drawEditor();dialog.querySelector('[data-editor-slide="'+editorSlide+'"]').focus()}
  if(d.editor==='text'){
   const panel=dialog.querySelector('#promo-copy-settings');
   panel.hidden=!panel.hidden;b.setAttribute('aria-expanded',String(!panel.hidden));
   if(!panel.hidden)panel.querySelector('input').focus();
  }
  if(d.pick!==undefined){
   pickedSlot=Number(d.pick);dialog.querySelector('.promo-picker').hidden=false;
   const input=dialog.querySelector('input[type="search"]');input.value='';input.focus({preventScroll:true});found=[];void search();
   // On a phone the keyboard takes the lower half: the search box goes to the top, its results under it.
   dialog.querySelector('.promo-picker').scrollIntoView({block:'start'});
  }
  if(d.product&&pickedSlot>=0){
   slides[editorSlide].slots[pickedSlot].id=d.product;persist();closePicker();drawEditor();
  }
  if(d.remove!==undefined){slides[editorSlide].slots[Number(d.remove)].id='';persist();drawEditor()}
 });
 dialog.addEventListener('input',e=>{
  const el=e.target,k=el.dataset.setting,slide=slides[editorSlide];
  if(el.type==='search'){searchSoon();return}
  if(el.dataset.visible!==undefined)slide.slots[Number(el.dataset.visible)].visible=el.checked;
  else if(k)slide[k]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
  else return;
  persist();drawEditorStage();
  if(k==='enabled')dialog.querySelector('[data-editor-slide="'+editorSlide+'"]').textContent='الشريحة '+(editorSlide+1)+(el.checked?'':' · مخفية');
 });
 dialog.addEventListener('close',closePicker);
 async function openEditor(){
  if(dialog.open)return;
  if(!editor)slides=read();
  drawEditor();if(inlineEditor)dialog.show();else dialog.showModal();void loadCatalog();
  if(editor){
   const publish=dialog.querySelector('[data-editor="publish"]');
   publish.disabled=true;
   try{const saved=await editor.load();if(saved){slides=normalizeSlides(saved);drawEditor();void loadCatalog()}publish.disabled=false}
   catch{dialog.querySelector('header p').textContent='تعذّر تحميل إعدادات النشر. تحقّق من تثبيت جدول البنر ثم أعد فتح المحرر.'}
  }
 }
 if(editor){
  const publish=document.createElement('button');
  publish.type='button';publish.className='buy';publish.dataset.editor='publish';publish.textContent='نشر البنر في الموقع';
  dialog.append(publish);
  const status=dialog.querySelector('header p');
  status.textContent='تظهر التعديلات للزوار بعد الضغط على نشر البنر.';
  publish.addEventListener('click',async()=>{
   publish.disabled=true;
   try{await editor.save(slides);status.textContent='نُشر البنر في الموقع.'}
   catch{status.textContent='تعذّر نشر البنر. راجع صلاحية الإدارة وتثبيت جدول البنر.'}
   finally{publish.disabled=false}
  });
 }
 document.addEventListener('souq:open-promotion-editor',openEditor);
 if(inlineEditor){document.documentElement.classList.add('promo-admin-embed');openEditor()}
 document.addEventListener('visibilitychange',()=>{last=0});
 window.addEventListener('storage',e=>{
  if(editor||e.key!==KEY)return;
  slides=read();draw();if(dialog.open)drawEditor();
  if((preview||editor)&&slides.some(s=>s.slots.some(slot=>slot.id)))void loadCatalog();
 });
 bindHost();
}
