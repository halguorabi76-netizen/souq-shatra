// The order card that the customer, the store and the driver share: the goods with their picture first, so one order is
// never taken for another, small words, and one thin moving blue frame (order-cards.css).
const OC=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BOX='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 7 9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10"/></svg>',TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
export const orderNumber=id=>'#'+String(id||'').slice(-4).toUpperCase();
export const safePicture=url=>/^(?:https:\/\/|data:image\/)/.test(url||'')?url:'';
// lines: {name,q,price,img}. More than three fold under one line, so a long order stays as small as a short one.
export function orderLines(lines,fmt){
 const line=i=>`<li><span class="oc-photo">${safePicture(i.img)?`<img src="${OC(i.img)}" width="96" height="96" loading="lazy" decoding="async" alt="">`:BOX}</span><span class="oc-name">${OC(i.name)}</span><span class="oc-q">× ${OC(i.q)}</span>${fmt&&i.price!=null?`<b>${fmt(i.price*i.q)}</b>`:''}</li>`;
 const rest=lines.slice(3);
 return `<ul class="oc-lines">${lines.slice(0,3).map(line).join('')}</ul>`+(rest.length?`<details class="oc-more"><summary>${rest.length===1?'ومنتج آخر':rest.length===2?'ومنتجان آخران':`و${rest.length} منتجات أخرى`}</summary><ul class="oc-lines">${rest.map(line).join('')}</ul></details>`:'');
}
// Where an order stands. 0 sent, 1 a driver took it, 2 on its way, 3 delivered; cancelled apart.
export function orderStep(o){return o.st===4?-1:o.st===3?3:o.st===2?2:o.driver_id?1:0;}
export function orderSteps(o){
 const at=orderStep(o);if(at<0)return '';
 return `<ol class="oc-steps" aria-label="مراحل الطلب">${['أُرسل','قبله المندوب','في الطريق إليك','سُلّم'].map((label,i)=>`<li class="${i<at||at===3?'is-done':i===at?'is-now':''}"${i===at?' aria-current="step"':''}><i aria-hidden="true">${i<=at?TICK:''}</i><span>${label}</span></li>`).join('')}</ol>`;
}
// «يصل خلال 20 إلى 30 دقيقة»: a span, never a promise to the minute. Nothing when the server has no time for it.
export function etaText(o,now=Date.now()){
 const at=new Date(o.eta_at||NaN).getTime();if(!Number.isFinite(at)||![1,2].includes(orderStep(o)))return '';
 const left=(at-now)/60000;if(left<=-10)return 'تأخر قليلًا عن الوقت المتوقع';
 if(left<=5)return 'يصل خلال دقائق';
 const from=Math.max(5,Math.round(left/5)*5);return from+10<=90?`يصل خلال ${from} إلى ${from+10} دقيقة`:'يصل خلال ساعة ونصف أو أكثر';
}
// The customer's line under the steps: what is happening now, in one sentence.
export function orderNow(o){
 const who=o.driver_name?'المندوب '+o.driver_name:'المندوب';
 if(o.st===4)return ['أُلغي الطلب',o.cancel_reason?'السبب: '+o.cancel_reason:''];
 return [['وصل طلبك، ونبحث عن مندوب','أول مندوب يقبله يبدأ توصيله.'],o.tracking?.picked_up_at?['استلم المندوب طلبك',who+' يكمل بقية المتاجر ثم يأتي إليك.']:['تم قبول طلبك',who+' ذاهب إلى المتجر لاستلامه.'],['طلبك في طريقه إليك',who+' استلمه من المتجر.'],['تم تسليم طلبك','']][orderStep(o)];
}
export function orderCardShell({id,head,meta='',pill='',tone='',body,attrs=''}){
 return `<article class="oc${tone?' is-'+tone:''}" data-order-id="${OC(id)}" ${attrs}><div class="oc-in"><header class="oc-head"><b>${head}</b>${meta?`<small>${meta}</small>`:''}${pill?`<span class="oc-pill">${pill}</span>`:''}</header>${body}</div></article>`;
}
