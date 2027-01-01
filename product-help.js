/* Help while a seller adds a product: reads the photo, fills the empty fields, finds the section that already exists, and checks before publishing.
 * The answer comes from the server's «product-check»; this file only shows it. The database decides what is published (20261223160000_product_check.sql). */
(()=>{
 'use strict';
 // Same reading of a section's name as private.section_key in the database.
 const key=value=>(' '+String(value??'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و')+' ')
  .replace(/[^0-9a-z\u0621-\u064A]+/g,' ').replace(/ (وال|لل|ال|و )/g,' ').replace(/\s+/g,' ').trim();
 const oneLetterApart=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)};
 const stem=w=>w.length>4?w.replace(/(ات|ين|ون|ه)$/,''):w.replace(/ه$/,'');
 const alike=(a,b)=>a===b||stem(a)===stem(b)?3:a.length>2&&b.length>2&&(a.startsWith(b)||b.startsWith(a))?2:a.length>3&&b.length>3&&oneLetterApart(a,b)?2:0;
 // Everyday words for sections that carry another name.
 const words={'تمور':'تمر رطب','مشروبات':'ماء عصير عصائر','رياضة':'كره','سيارات':'تكسي بيكب','قطع غيار سيارات':'تكسي بيكب','قطع غيار دراجات':'بايسكل دبل هورن','دراجات نارية':'ماطور ماطورات موتور موتوسيكل سكوتر ستوته','دراجات كهربائية':'سكوتر','دراجات هوائية':'بايسكل بايسكلات','أجهزة':'موبايل موبايلات هاتف هواتف تلفون تلفونات جوال جوالات ايفون شاحنه شاحنات سماعه سماعات','حاسبات وتابلت':'لابتوب لابتوبات حاسبه كمبيوتر كومبيوتر ايباد','ملابس':'هدوم بدله بدلات قميص قمصان دشداشه دشاديش عبايه عبايات فستان فساتين بنطلون','أحذية':'قندره قنادر نعال حذاء بوت','عطور وتجميل':'عطر مكياج كريم كريمات','منزلية':'قدور صحون مطبخ سجاد','قطع سيارات':'سياره سيارات غيار','مستلزمات حيوانات':'طيور قطط علف','كتب وقرطاسية':'كتاب دفاتر مدرسه','ألعاب أطفال':'لعبه العاب دميه','مواد غذائية':'اكل طعام رز بهارات','زراعة وحدائق':'بذور شتلات سماد','أثاث':'كراسي طاوله كنبه قنفه قنفات','مجوهرات وإكسسوارات':'ذهب خاتم اسواره'};
 // Existing sections close to what was typed, best first: [{id,root,name,parent}]
 function similar(typed,catalog,limit=4){
  const tokens=key(typed).split(' ').filter(Boolean);if(!tokens.length||key(typed).length<2)return [];
  const active=(catalog||[]).filter(c=>c.active!==false),byId=new Map(active.map(c=>[c.id,c]));
  return active.map(c=>{
   const parent=c.parent_id?byId.get(c.parent_id):null;if(c.parent_id&&!parent)return null;
   const name=key(c.name),own=name.split(' ');let score=0;
   if(name===key(typed))score=100;
   else{const first=Math.max(...own.map(w=>alike(tokens[0],w)));if(first)score=first*10-(alike(tokens[0],own[0])?0:15)+tokens.slice(1).reduce((n,t)=>n+Math.max(...own.map(w=>alike(t,w))),0)*3-Math.max(0,own.length-tokens.length)*2;
    else if((words[c.name]||'').split(' ').some(w=>w&&tokens.some(t=>stem(t)===stem(w))))score=12}
   return score>7?{id:c.id,root:parent?.id||c.id,name:c.name,parent:parent?.name||'',score}:null;
  }).filter(Boolean).sort((a,b)=>b.score-a.score||Number(!!a.parent)-Number(!!b.parent)).slice(0,limit);
 }
 const label=e=>(e.parent?e.parent+'، ':'')+e.name;
 function sectionHint(typed,catalog,esc){
  if(key(typed).length<2)return '';
  const found=similar(typed,catalog),exact=found.find(e=>e.score===100);
  if(exact)return `<p>هذا القسم موجود. اضغط عليه ليوضع منتجك فيه.</p><div class="ph-chips">${chip(exact,esc)}</div>`;
  return (found.length?`<p>هل تقصد أحد هذه الأقسام؟</p><div class="ph-chips">${found.map(e=>chip(e,esc)).join('')}</div>`:'')+`<p class="ph-new">إن كان القسم جديدا فستراه الإدارة أولا، ويظهر منتجك تحت «أخرى» حتى الموافقة ثم ينتقل وحده.</p>`;
 }
 const chip=(e,esc)=>`<button type="button" data-ph-section="${esc(e.root)}|${esc(e.id)}">${esc(label(e))}</button>`;
 // One question to the server. No answer is never an error for the seller: the item simply waits for the admin.
 async function check(db,{bucket,paths,name='',description=''},wait=25000){
  let timer;
  try{const r=await Promise.race([db.functions.invoke('product-check',{body:{bucket,paths,name,description}}),new Promise((_,no)=>{timer=setTimeout(()=>no(Error('timeout')),wait)})]);
   return !r.error&&r.data?.verdict?r.data:{verdict:'none'}}
  catch{return {verdict:'none'}}finally{clearTimeout(timer)}
 }
 const refused=error=>/not_allowed:\s*(.*)$/s.exec(String(error?.message||error||''))?.[1]?.trim()??null;
 // What the seller reads after saving.
 function saved(p,isEdit){
  // None left: customers do not see it, whatever else is true.
  if(p?.active!==false&&p?.stock===0)return 'حُفظ المنتج، وهو مخفي عن الزبائن حتى تكتب كميته';
  if(p?.section_request_id)return p.review_status==='approved'?'نُشر منتجك تحت «أخرى»، وقسمك الجديد عند الإدارة':'وصل منتجك وقسمك الجديد إلى الإدارة';
  if(p?.review_status==='pending')return 'وصل منتجك إلى الإدارة، ويظهر للزبائن بعد موافقتها';
  if(p?.pending_changes)return 'حُفظ التعديل، وما يحتاج موافقة وصل إلى الإدارة';
  return isEdit?'تم حفظ التعديل':'نُشر منتجك';
 }
 window.SouqProductHelp={key,similar,label,sectionHint,check,refused,saved};
})();
