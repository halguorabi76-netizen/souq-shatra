/* A used item's own page, drawn once for the storefront and for the administration's review,
 * so the owner decides on exactly what customers will see. Only the tail differs:
 * the buyer gets the contact buttons, the owner gets the decision buttons. */
const ORDINALS=['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'];
// Spoken by screen readers; the eye sees numbers only, always read left to right: 1/3.
export const photoCount=(index,total)=>`الصورة ${ORDINALS[index]||index+1} من أصل ${total}`;
const photoLabel=(index,total)=>`<bdi dir="ltr" aria-hidden="true">${index+1}/${total}</bdi><i>${photoCount(index,total)}</i>`;
// The row of small photos under the big one. Set to false to leave only swiping and the counter.
const SMALL_PHOTOS=true;

// Photos side by side: swipe them, or tap a small one below. The counter says which one is on screen.
export function photoGallery(photos,title,esc){
 if(!photos.length)return '';
 const many=photos.length>1;
 return `<div class="used-gallery-wrap"><div class="used-gallery" data-no-pull>${photos.map((u,i)=>`<img src="${esc(u)}" width="800" height="800" alt="${esc(title)} ${i+1}" loading="${i?'lazy':'eager'}" decoding="async">`).join('')}</div>${many?`<span class="used-gallery-count" data-shot="0" aria-live="polite">${photoLabel(0,photos.length)}</span>`:''}</div>${many&&SMALL_PHOTOS?`<div class="used-thumbs" role="group" aria-label="الصور">${photos.map((u,i)=>`<button type="button" data-used-shot="${i}" aria-label="${photoCount(i,photos.length)}" aria-pressed="${i===0}"><img src="${esc(u)}" width="120" height="120" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>`:''}`;
}
export function showPhoto(root,index,behavior='smooth'){
 const gallery=root?.querySelector('.used-gallery'),shot=gallery?.querySelectorAll('img')[index];
 if(!shot)return;
 // Move the gallery alone (left or right, whichever way the page reads), never the page around it.
 gallery.scrollBy({left:shot.getBoundingClientRect().left-gallery.getBoundingClientRect().left,behavior});
}
export function mountPhotoGallery(doc=document){
 doc.addEventListener('click',e=>{const b=e.target.closest?.('[data-used-shot]');if(b)showPhoto(b.closest('.used-detail'),+b.dataset.usedShot)});
 doc.addEventListener('scroll',e=>{
  const g=e.target;if(!g?.classList?.contains('used-gallery'))return;
  // Right-to-left pages count sideways scrolling in negative numbers.
  const total=g.querySelectorAll('img').length,n=Math.min(total-1,Math.round(Math.abs(g.scrollLeft)/Math.max(1,g.clientWidth))),root=g.closest('.used-detail');
  root?.querySelectorAll('[data-used-shot]').forEach((x,i)=>x.setAttribute('aria-pressed',String(i===n)));
  const label=root?.querySelector('.used-gallery-count');if(label&&label.dataset.shot!==String(n)){label.dataset.shot=String(n);label.innerHTML=photoLabel(n,total)}
 },true);
}

export const USED_DETAILS=[['make','الشركة والموديل'],['year','سنة الصنع'],['km','العدّاد (كم)'],['gear','ناقل الحركة'],['fuel','الوقود'],['color','اللون']];
export const usedPhotoList=l=>(l.image_paths?.length?l.image_paths:[l.image_path]).filter(Boolean);
export const usedPrice=(l,fmt)=>l.price==null?'السعر عند التواصل':l.price?fmt(l.price):'مجانًا';
export const usedTag=l=>({car:'سيارة',motorcycle:'دراجة نارية'})[l.details?.vehicle]||'مستعمل';
export const usedSafety='<p class="used-safety"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4"/></svg><span>الاتفاق والدفع يتمّان بينك وبين صاحب الغرض مباشرة. قابل البائع في مكان عام، وعاين الغرض قبل الدفع.</span></p>';

export function usedDetail(l,{esc,fmt,image,chips=[],tail=''}){
 const d=l.details||{},facts=USED_DETAILS.filter(([k])=>d[k]).map(([k,t])=>`<div><small>${t}</small><b>${esc(k==='km'?Number(d[k]).toLocaleString('en-US'):d[k])}</b></div>`).join('');
 return `<div class="used-detail used-v2">${photoGallery(usedPhotoList(l).map(image),l.title,esc)}<div class="used-detail-top"><em class="used-tag">${usedTag(l)}</em><p class="used-detail-price">${esc(usedPrice(l,fmt))}${d.negotiable&&l.price?' <i class="used-nego">قابل للتفاوض</i>':''}</p><div class="used-meta">${chips.filter(Boolean).map(c=>`<span>${esc(c)}</span>`).join('')}</div></div>${facts?`<section class="used-facts"><h3>${d.vehicle==='motorcycle'?'تفاصيل الدراجة':'تفاصيل السيارة'}</h3><div>${facts}</div></section>`:''}${l.description?`<section class="used-about"><h3>الوصف</h3><p class="used-detail-desc">${esc(l.description)}</p></section>`:''}${tail}</div>`;
}
