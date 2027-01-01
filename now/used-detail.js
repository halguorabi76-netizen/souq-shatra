/* A used item's own page, drawn once for the storefront and for the administration's review,
 * so the owner decides on exactly what customers will see. Only the tail differs:
 * the buyer gets the contact buttons, the owner gets the decision buttons. */
const ORDINALS=['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'];
// Spoken by screen readers; the eye sees numbers only, always read left to right: 1/3.
export const photoCount=(index,total)=>`الصورة ${ORDINALS[index]||index+1} من أصل ${total}`;
const photoLabel=(index,total)=>`<bdi dir="ltr" aria-hidden="true">${index+1}/${total}</bdi><i>${photoCount(index,total)}</i>`;

// Photos side by side: swipe them. The counter says which one is on screen.
export function photoGallery(photos,title,esc){
 if(!photos.length)return '';
 const many=photos.length>1;
 return `<div class="used-gallery-wrap"><div class="used-gallery" data-no-pull>${photos.map((u,i)=>`<img src="${esc(u)}" width="800" height="800" alt="${esc(title)} ${i+1}" loading="${i?'lazy':'eager'}" decoding="async">`).join('')}</div>${many?`<span class="used-gallery-count" data-shot="0" aria-live="polite">${photoLabel(0,photos.length)}</span>`:''}</div>`;
}
export function showPhoto(root,index,behavior='smooth'){
 const gallery=root?.querySelector('.used-gallery'),shot=gallery?.querySelectorAll('img')[index];
 if(!shot)return;
 // Move the gallery alone (left or right, whichever way the page reads), never the page around it.
 gallery.scrollBy({left:shot.getBoundingClientRect().left-gallery.getBoundingClientRect().left,behavior});
}
export function mountPhotoGallery(doc=document){
 // A mouse cannot swipe, so there a click on the photo brings the next one, and after the last the first.
 doc.addEventListener('click',e=>{
  const g=e.target.closest?.('.used-gallery');if(!g||!globalThis.matchMedia?.('(hover:hover) and (pointer:fine)').matches)return;
  const root=g.closest('.used-detail'),total=g.querySelectorAll('img').length;if(total>1)showPhoto(root,(Number(root.querySelector('.used-gallery-count')?.dataset.shot)+1)%total);
 });
 doc.addEventListener('scroll',e=>{
  const g=e.target;if(!g?.classList?.contains('used-gallery'))return;
  // Right-to-left pages count sideways scrolling in negative numbers.
  const total=g.querySelectorAll('img').length,n=Math.min(total-1,Math.round(Math.abs(g.scrollLeft)/Math.max(1,g.clientWidth))),root=g.closest('.used-detail');
  const label=root?.querySelector('.used-gallery-count');if(label&&label.dataset.shot!==String(n)){label.dataset.shot=String(n);label.innerHTML=photoLabel(n,total)}
 },true);
}

export const USED_DETAILS=[['make','الشركة والموديل'],['year','سنة الصنع'],['km','العدّاد (كم)'],['gear','ناقل الحركة'],['fuel','الوقود'],['color','اللون']];
export const usedPhotoList=l=>(l.image_paths?.length?l.image_paths:[l.image_path]).filter(Boolean);
export const usedPrice=(l,fmt)=>l.price==null?'السعر عند التواصل':l.price?fmt(l.price):'مجانًا';
export const usedTag=l=>({car:'سيارة',motorcycle:'دراجة نارية',ebike:'دراجة كهربائية',bicycle:'دراجة هوائية'})[l.details?.vehicle]||'مستعمل';
export const usedSafety='<p class="used-safety"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4"/></svg><span>الاتفاق والدفع يتمّان بينك وبين صاحب الغرض مباشرة. قابل البائع في مكان عام، وعاين الغرض قبل الدفع.</span></p>';

export function usedDetail(l,{esc,fmt,image,chips=[],tail=''}){
 const d=l.details||{},shown=chips.filter(Boolean),facts=USED_DETAILS.filter(([k])=>d[k]).map(([k,t])=>`<div><small>${t}</small><b>${esc(k==='km'?Number(d[k]).toLocaleString('en-US'):d[k])}</b></div>`).join('');
 return `<div class="used-detail used-v2">${photoGallery(usedPhotoList(l).map(image),l.title,esc)}<div class="used-detail-top"><em class="used-tag">${usedTag(l)}</em><p class="used-detail-price">${esc(usedPrice(l,fmt))}${d.negotiable&&l.price?' <i class="used-nego">قابل للتفاوض</i>':''}</p>${shown.length?`<div class="used-meta">${shown.map(c=>`<span>${esc(c)}</span>`).join('')}</div>`:''}</div>${facts?`<section class="used-facts"><h3>${d.vehicle==='car'?'تفاصيل السيارة':'تفاصيل الدراجة'}</h3><div>${facts}</div></section>`:''}${l.description?`<section class="used-about"><h3>الوصف</h3><p class="used-detail-desc">${esc(l.description)}</p></section>`:''}${tail}</div>`;
}
