// Banner management in the admin panel: one list, one form, and a live preview drawn by the
// same code the shop uses (home-banner.js). Saving is allowed by the database to admins only.
import {BANNER_PALETTES,bannerLive,bannerSlide,bannerStage} from './home-banner.js?v=10';
const PLACES=[['','لا شيء'],['products','كل المنتجات'],['offers','صفحة العروض'],['stores','المتاجر'],['used','سوق المستعمل'],['bargain','خانة «لگطة»']];
const dayOf=t=>t?new Date(new Date(t).getTime()+3*36e5).toISOString().slice(0,10):'';

export function createBannerAdmin({db,esc:E,fmt,sheet,head,close,toast,check,act,confirm,data,render,siteUrl}){
 let state=null,loading=false,draft=null,busy=false;
 const url=p=>p?db.storage.from('banners').getPublicUrl(p).data.publicUrl:'';
 const stores=()=>data().m.filter(m=>m.ok&&!m.removed);
 // The same products customers see: published, approved, in an open store and in stock.
 const onSale=()=>{const open=new Set(stores().map(m=>m.id));return data().p.filter(p=>open.has(p.mid)&&p.review_status==='approved'&&window.SouqMarketplace.forSale(p))};
 const slide=b=>bannerSlide(b,{product:id=>onSale().find(p=>p.id===id),url});
 async function load(){
  if(loading)return;loading=true;
  try{const r=await db.from('home_banners').select('*').order('position');state=r.error?{error:'تعذّر تحميل البنرات. حدّث الصفحة وحاول مرة أخرى.'}:{list:r.data||[]}}
  catch{state={error:'تعذّر الاتصال. تحقق من الإنترنت.'}}finally{loading=false}
  render();
 }
 const reload=async()=>{state=null;await load()};
 const placeName=l=>{const [kind,id]=String(l||'').split(':');if(kind==='product')return 'المنتج: '+(data().p.find(p=>p.id===id)?.name||'محذوف');if(kind==='store')return 'المتجر: '+(data().m.find(m=>m.id===id)?.name||'محذوف');return PLACES.find(([k])=>k===l)?.[1]||l};
 function status(b){
  const now=Date.now();
  if(!b.active)return ['مخفي',''];
  if(b.starts_at&&new Date(b.starts_at)>now)return ['يبدأ '+dayOf(b.starts_at),''];
  if(b.ends_at&&new Date(b.ends_at)<=now)return ['انتهى موعده',''];
  return slide(b)?['ظاهر للزبائن','is-ok']:['متوقف، المنتج غير متوفر',''];
 }
 function html(){
  // Products can arrive after the form was opened: fill its list then.
  if(draft&&$('#bnProducts')&&$('#bnProducts').childElementCount<2&&onSale().length)queueMicrotask(paintPicker);
  if(!state)return '<div class="admin-empty">جارٍ تحميل البنرات…</div>';
  if(state.error)return `<section class="admin-panel"><p class="admin-alert">${E(state.error)}</p><button class="buy" data-a="bannerReload">إعادة المحاولة</button></section>`;
  const list=state.list,live=list.filter(b=>bannerLive(b)&&slide(b)).length;
  return `<section class="admin-banner-top"><p>${live?`يرى الزبائن الآن ${live===1?'بنرًا واحدًا':live===2?'بنرين':live<11?live+' بنرات':live+' بنرًا'} أعلى الصفحة الرئيسية.`:'لا يوجد بنر ظاهر، فيرى الزبائن اللوحات الجاهزة الثلاث.'}</p><div><button class="buy" data-a="bannerNew">إضافة بنر</button><a class="admin-soft" href="${E(siteUrl)}" target="_blank" rel="noopener">مشاهدة الموقع</a></div></section>`+
   (list.length?`<div class="admin-banners">${list.map((b,i)=>{const [text,ok]=status(b),s=slide(b)||{title:b.title,description:'المنتج غير متوفر الآن',cta:'',palette:b.palette,image:'',cover:false,go:''};return `<article class="admin-banner-card${b.active?'':' is-off'}"><div class="promo-window" inert>${bannerStage({...s,go:''})}</div><div class="admin-banner-info"><span class="admin-status ${ok}">${E(text)}</span><small>عند الضغط: ${E(placeName(b.link||(b.product_id?'product:'+b.product_id:'')))}</small></div><div class="admin-banner-acts"><button data-a="bannerEdit" data-v="${E(b.id)}">تعديل</button><button data-a="bannerToggle" data-v="${E(b.id)}">${b.active?'إخفاء':'إظهار'}</button><button data-a="bannerMove" data-v="${E(b.id)}:-1" aria-label="تقديم البنر" ${i?'':'disabled'}>↑</button><button data-a="bannerMove" data-v="${E(b.id)}:1" aria-label="تأخير البنر" ${i<list.length-1?'':'disabled'}>↓</button><button class="danger" data-a="bannerDelete" data-v="${E(b.id)}">حذف</button></div></article>`}).join('')}</div>`:'');
 }

 // ---- the form -------------------------------------------------------------------------
 const $=s=>document.querySelector('#sheet '+s);
 const draftSlide=()=>{const p=draft.mode==='product'?data().p.find(x=>x.id===draft.product_id):null;return {title:draft.title,description:draft.subtitle,cta:draft.cta,palette:draft.palette,image:draft.mode==='product'?p?.img||'':draft.preview||url(draft.image_path),cover:draft.mode==='upload'&&!!(draft.preview||draft.image_path),go:''}};
 function paint(){const box=$('#bnPreview');if(box)box.innerHTML=bannerStage(draftSlide())}
 function paintPicker(){
  const box=$('#bnProducts');if(!box)return;const q=(draft.search||'').trim().toLowerCase(),rows=onSale().filter(p=>!q||[p.name,p.sku].some(v=>String(v||'').toLowerCase().includes(q)));
  box.innerHTML=rows.length?rows.slice(0,60).map(p=>`<button type="button" data-bn-product="${E(p.id)}" aria-pressed="${p.id===draft.product_id}">${p.img?`<img src="${E(p.img)}" alt="" loading="lazy">`:'<span class="bn-noimg">بلا صورة</span>'}<b>${E(p.name)}</b><small>${E(fmt(p.price))}</small></button>`).join(''):`<p class="admin-empty">${q?'لا يوجد منتج بهذا الاسم.':'لا توجد منتجات متوفرة الآن. يمكنك رفع صورة من هاتفك.'}</p>`;
 }
 function mode(m){
  draft.mode=m;$('#bnPickProduct').hidden=m!=='product';$('#bnPickFile').hidden=m!=='upload';$('#bnColors').hidden=m!=='product';
  document.querySelectorAll('#sheet [data-bn-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bnMode===m)));paint();
 }
 function openForm(b){
  const link=b?.link||'',own=!b||!!b.product_id&&(!link||link==='product:'+b.product_id);
  draft={id:b?.id||null,mode:b&&!b.product_id?'upload':'product',product_id:b?.product_id||null,image_path:b?.image_path||null,file:null,preview:'',title:b?.title||'',subtitle:b?.subtitle||'',cta:b?b.cta:'تسوق الآن',palette:b?.palette||'blue',search:'',auto:!b};
  const web=/^https:/.test(link)?link:'';
  sheet(head(b?'تعديل البنر':'بنر جديد')+`<form id="bannerForm" class="admin-banner-form" novalidate>
   <div class="promo-window bn-preview" id="bnPreview" aria-label="هكذا يظهر للزبون"></div>
   <div class="bn-modes" role="group" aria-label="صورة البنر"><button type="button" data-bn-mode="product">صورة منتج</button><button type="button" data-bn-mode="upload">صورة من هاتفي</button></div>
   <div id="bnPickProduct"><input id="bnSearch" type="search" aria-label="البحث عن منتج" placeholder="ابحث باسم المنتج" autocomplete="off"><div id="bnProducts" class="bn-products"></div></div>
   <div id="bnPickFile"><label class="bn-file" for="bnFile">اختيار صورة<input id="bnFile" type="file" accept="image/*"></label><p class="note">الأفضل صورة عريضة، عرضها ضعف ارتفاعها أو أكثر.</p></div>
   <label for="bnTitle">العنوان</label><input id="bnTitle" maxlength="60" value="${E(draft.title)}">
   <label for="bnSub">سطر تحت العنوان</label><input id="bnSub" maxlength="100" value="${E(draft.subtitle)}">
   <label for="bnCta">نص الزر</label><input id="bnCta" maxlength="24" value="${E(draft.cta)}">
   <div id="bnColors"><span class="bn-label">لون الخلفية</span><div class="bn-colors">${BANNER_PALETTES.map(([k,t])=>`<button type="button" data-bn-color="${k}" aria-pressed="${k===draft.palette}" aria-label="${t}" title="${t}"></button>`).join('')}</div></div>
   <label for="bnLink">عند الضغط يفتح</label><select id="bnLink"><option value="own" ${own?'selected':''}>المنتج المختار</option>${PLACES.map(([k,t])=>`<option value="${k}" ${!own&&!web&&k===link?'selected':''}>${t}</option>`).join('')}${stores().length?`<optgroup label="متجر">${stores().map(m=>`<option value="store:${E(m.id)}" ${link==='store:'+m.id?'selected':''}>${E(m.name)}</option>`).join('')}</optgroup>`:''}${onSale().length?`<optgroup label="منتج">${onSale().slice(0,300).map(p=>`<option value="product:${E(p.id)}" ${!own&&link==='product:'+p.id?'selected':''}>${E(p.name)}</option>`).join('')}</optgroup>`:''}<option value="web" ${web?'selected':''}>رابط خارجي</option></select>
   <input id="bnUrl" dir="ltr" inputmode="url" aria-label="الرابط الخارجي" value="${E(web)}" ${web?'':'hidden'}>
   <details ${b?.starts_at||b?.ends_at?'open':''}><summary>موعد الظهور</summary><div class="admin-banner-dates"><div><label for="bnStart">يبدأ</label><input id="bnStart" type="date" value="${dayOf(b?.starts_at)}"></div><div><label for="bnEnd">ينتهي</label><input id="bnEnd" type="date" value="${dayOf(b?.ends_at)}"></div></div></details>
   <button class="buy" type="submit">${b?'حفظ التعديل':'نشر البنر'}</button></form>`);
  paintPicker();mode(draft.mode);
  const form=$('#bannerForm');
  form.addEventListener('submit',e=>{e.preventDefault();save()});
  form.addEventListener('input',e=>{const k={bnTitle:'title',bnSub:'subtitle',bnCta:'cta'}[e.target.id];if(k){draft[k]=e.target.value;draft.auto=draft.auto&&k!=='title';paint()}if(e.target.id==='bnSearch'){draft.search=e.target.value;paintPicker()}});
  form.addEventListener('change',e=>{
   if(e.target.id==='bnLink')$('#bnUrl').hidden=e.target.value!=='web';
   if(e.target.id==='bnFile'){const f=e.target.files?.[0];if(!f)return;if(!f.type.startsWith('image/')){toast('اختر ملف صورة');return}draft.file=f;if(draft.preview)URL.revokeObjectURL(draft.preview);draft.preview=URL.createObjectURL(f);if($('#bnLink').value==='own')$('#bnLink').value='products';paint()}
  });
  form.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;const d=b.dataset;
   if(d.bnMode)mode(d.bnMode);
   if(d.bnColor){draft.palette=d.bnColor;form.querySelectorAll('[data-bn-color]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paint()}
   if(d.bnProduct){draft.product_id=d.bnProduct;const p=data().p.find(x=>x.id===d.bnProduct);if(draft.auto){draft.title=(p?.name||'').slice(0,60);$('#bnTitle').value=draft.title}form.querySelectorAll('[data-bn-product]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paint()}
  });
 }
 // Phone photos are large: shrink them before they are uploaded.
 async function shrink(file){
  const src=URL.createObjectURL(file);
  try{const image=new Image();await new Promise((ok,no)=>{image.onload=ok;image.onerror=()=>no(Error('تعذّر قراءة الصورة، اختر صورة أخرى'));image.src=src});
   const scale=Math.min(1,1600/image.width),c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*scale));c.height=Math.max(1,Math.round(image.height*scale));c.getContext('2d').drawImage(image,0,0,c.width,c.height);
   return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('تعذّر تجهيز الصورة')),'image/jpeg',.86));
  }finally{URL.revokeObjectURL(src)}
 }
 const save=()=>act(async()=>{
  if(busy)return;const v=id=>$('#'+id)?.value?.trim()||'',upload=draft.mode==='upload',choice=v('bnLink'),web=v('bnUrl'),start=v('bnStart'),end=v('bnEnd');
  if(upload?!draft.file&&!draft.image_path:!draft.product_id){toast(upload?'اختر صورة من هاتفك':'اختر منتجًا من القائمة');return}
  if(choice==='web'&&!/^https:\/\/\S+$/.test(web)){toast('اكتب رابطًا يبدأ بـ https://');return}
  if(start&&end&&end<start){toast('تاريخ النهاية قبل تاريخ البداية','error');return}
  const link=choice==='web'?web:choice==='own'?(upload?'products':'product:'+draft.product_id):choice;
  const old=draft.id?state?.list?.find(b=>b.id===draft.id):null,button=$('#bannerForm button[type="submit"]'),label=button.textContent;
  busy=true;button.disabled=true;button.textContent='جارٍ الحفظ…';let fresh=null;
  try{
   if(upload&&draft.file){fresh=crypto.randomUUID()+'.jpg';check(await db.storage.from('banners').upload(fresh,await shrink(draft.file),{contentType:'image/jpeg'}))}
   const row={product_id:upload?null:draft.product_id,image_path:upload?fresh||draft.image_path:null,title:v('bnTitle'),subtitle:v('bnSub'),cta:v('bnCta'),palette:draft.palette,link,starts_at:start?new Date(start+'T00:00:00+03:00').toISOString():null,ends_at:end?new Date(end+'T23:59:59+03:00').toISOString():null};
   if(old)check(await db.from('home_banners').update(row).eq('id',old.id));
   else check(await db.from('home_banners').insert({...row,active:true,position:Math.max(0,...(state?.list||[]).map(b=>b.position||0))+1}));
   if(old?.image_path&&old.image_path!==row.image_path)await db.storage.from('banners').remove([old.image_path]);
   close();await reload();toast(old?'حُفظ التعديل':'نُشر البنر ويظهر الآن أعلى الصفحة الرئيسية');
  }catch(e){if(fresh)await db.storage.from('banners').remove([fresh]).catch(()=>{});throw e}
  finally{busy=false;if(button.isConnected){button.disabled=false;button.textContent=label}}
 });
 const find=id=>state?.list?.find(b=>b.id===id);
 return {html,load,ready:()=>!!state,actions:{
  bannerReload:()=>act(reload),bannerNew:()=>openForm(null),bannerEdit:id=>{const b=find(id);if(b)openForm(b)},
  bannerToggle:id=>act(async()=>{const b=find(id);if(!b)return;check(await db.from('home_banners').update({active:!b.active}).eq('id',id));await reload();toast(b.active?'أُخفي البنر عن الزبائن':'ظهر البنر للزبائن')}),
  bannerMove:v=>act(async()=>{const [id,dir]=String(v).split(':'),list=(state?.list||[]).slice(),i=list.findIndex(b=>b.id===id),j=i+Number(dir);if(i<0||j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];for(let k=0;k<list.length;k++)if(list[k].position!==k+1)check(await db.from('home_banners').update({position:k+1}).eq('id',list[k].id));await reload()}),
  bannerDelete:id=>confirm('حذف البنر','سيُحذف هذا البنر نهائيًا. إن أردت إيقافه فقط فاختر «إخفاء».','احذف',()=>act(async()=>{const b=find(id);check(await db.from('home_banners').delete().eq('id',id));if(b?.image_path)await db.storage.from('banners').remove([b.image_path]);await reload();toast('حُذف البنر')}),true)
 }};
}
