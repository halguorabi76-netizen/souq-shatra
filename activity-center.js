export const bellIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';
export function visibleNotices(notices,mode,adminPortal=false){return notices.filter(n=>adminPortal?!['like','favorite'].includes(n.event_kind):['order','status','assigned','delivery_offer','app_update','site_update','warning','approval','message'].includes(n.event_kind));}
export function unreadCount(notices,offers,seen){return notices.filter(n=>!['like','favorite'].includes(n.event_kind)&&!n.read_at).length+offers.filter(o=>!seen.has(o.order_id)).length;}
export function noticeTone(n){return n.event_kind==='warning'?'warning':/إلغاء|ملغي|أُلغي/.test(n.title||'')?'error':/اكتمل|تم التسليم|تم تسليم|تم قبول|قادم إليك|في طريقه إليك|تمت الموافقة|تم اعتمادك|نُشر غرضك/.test(n.title||'')?'success':'info';}
const noticeIcon=t=>`<svg viewBox="0 0 24 24" aria-hidden="true">${t==='warning'?'<path d="m12 3 10 18H2Z"/><path d="M12 9v5M12 17h.01"/>':`<circle cx="12" cy="12" r="9"/>${t==='success'?'<path d="m7 12 3 3 7-7"/>':'<path d="M12 7v6M12 17h.01"/>'}`}</svg>`;
// What an administration notice is about: its label, its colour (CSS class) and its line icon.
const ADMIN_KINDS={
 message:['رسالة','<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'],report:['بلاغ','<path d="M6 21V4h12l-3 4 3 4H6"/>'],
 order:['طلب','<path d="M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0"/>'],join:['طلب انضمام','<circle cx="10" cy="8" r="4"/><path d="M2 21c1-5 4-7 8-7 1.5 0 2.8.3 4 .9M18 14v6M15 17h6"/>'],
 login:['دخول حساب','<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'],section:['قسم جديد','<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13.500v6M13.5 16.500h6"/>'],
 used:['غرض مستعمل','<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.5" cy="8.5" r="1.3"/>'],stock:['المخزون','<path d="m12 3 8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.5 12 12l8-4.500M12 12v9"/>'],
 pay:['المستحقات','<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'],warning:['تنبيه','<path d="m12 3 10 18H2Z"/><path d="M12 9v5M12 17h.01"/>'],update:['تحديث','<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>']
};
export function adminNoticeKind(n){
 const kind=n.event_kind,key=n.event_key||'';
 if(kind==='message')return 'message';if(kind==='content_report')return 'report';if(kind==='professional_login')return 'login';if(kind==='section_request')return 'section';
 if(['join_request','professional_join'].includes(kind)||key.startsWith('hidden-number:'))return 'join';
 if(key.startsWith('used:'))return 'used';if(kind==='inventory')return 'stock';if(kind==='payment'||key.startsWith('payment:'))return 'pay';
 if(n.order_id||kind==='order')return 'order';return kind==='warning'?'warning':'update';
}
// The place a tap on an administration notice opens. Null: the notice says everything itself.
export function adminNoticeTarget(n){
 const kind=n.event_kind,key=n.event_key||'',part=key.split(':');
 if(kind==='message')return {to:'chat',id:key.replace(/^chat:/,'')};
 if(kind==='content_report')return {to:'report',id:part[1]};
 if(kind==='join_request')return {to:'join',id:part[1]};
 if(['professional_login','professional_join'].includes(kind))return {to:'account',role:part[1],id:part[3]};
 if(key.startsWith('hidden-number:'))return {to:'account',role:part[1],id:part[2]};
 if(key.startsWith('section:'))return {to:'section',id:part[1]};
 if(key.startsWith('used:published:'))return {to:'used',id:part[2]};
 if(n.order_id)return {to:'order',id:n.order_id};
 if(n.product_id)return {to:'product',id:n.product_id};
 if(kind==='payment'||key.startsWith('payment:'))return {to:'payments'};
 return null;
}
// How long ago a notice came, in the site's own wording; from two days on, «منذ» and the date.
export function noticeAge(t,now=Date.now()){
 const d=new Date(t);if(t==null||isNaN(d))return '';
 const count=(n,one,two,few,many)=>'منذ '+(n===1?one:n===2?two:n<=10?`${n} ${few}`:`${n} ${many}`),m=Math.floor(Math.max(0,now-d)/60000),h=Math.floor(m/60);
 if(m<1)return 'الآن';if(m<60)return count(m,'دقيقة','دقيقتين','دقائق','دقيقة');if(h<24)return count(h,'ساعة','ساعتين','ساعات','ساعة');if(h<48)return 'منذ يوم';
 return 'منذ '+d.toLocaleDateString('ar-IQ-u-nu-latn',{day:'numeric',month:'long',...(d.getFullYear()===new Date(now).getFullYear()?{}:{year:'numeric'})});
}
// The strip shows a title only. A request that can be accepted on the spot also says who is asking.
export function adminNoticeTitle(n,can=false){
 const field=name=>(n.body||'').match(new RegExp('^'+name+': (.+)$','m'))?.[1].trim();
 if(!can)return n.title||'';
 const seller=(n.event_key||'').split(':')[1]==='seller',who=[field('الاسم الكامل')||field('الاسم'),seller&&field('المتجر')].filter(Boolean).join('، ');
 return `طلب انضمام ${seller?'بائع':'سائق توصيل'}${who?': '+who:''}`;
}
export function interactionControls(productId,rows,E){return `<div class="ac-reactions">${[['favorite','☆','المفضلة'],['like','♡','أعجبني']].map(([kind,icon,label])=>{const active=rows.some(r=>r.product_id===productId&&r.kind===kind);return `<button data-a="react" data-v="${E(productId)}|${kind}" aria-pressed="${active}">${active?(kind==='favorite'?'★':'♥'):icon} ${label}</button>`}).join('')}</div>`;}
export function createActivityCenter(ctx){
 const E=ctx.esc;let owner=null,rows=[],offers=[],interactions=[],seen=new Set(),open=false,busy=false,generation=0,loaded=false,interactionVersion=0,orderVersion='';const reactionBusy=new Set(),dismissed=new Set();let returnFocus=null;
 // Conversations live beside the notices in the same panel: view = which of the two is showing.
 const fresh=new Set(),opened=new Set();let settling=false,again=false;
 let view='notices',threads=null,threadsFailed=false,backToList=false;
 // A customer has no list here: a message is a notice like the others and opens its own item or order.
 const hasMessages=()=>!!ctx.messages&&!get().adminPortal&&get().mode!=='buyer';
 const get=()=>ctx.get();
 function removePanel(){document.getElementById('activityPanel')?.remove();document.getElementById('activityShade')?.remove();fresh.clear();opened.clear();settling=false;}
 function reset(id){dismissed.clear();view='notices';threads=null;threadsFailed=false;backToList=false;document.getElementById('activityToasts')?.remove();orderVersion='';generation++;owner=id;rows=[];offers=[];interactions=[];seen=new Set();loaded=false;busy=false;open=false;removePanel();try{seen=new Set(JSON.parse(localStorage.getItem('souq-offers-read-'+id)||'[]'))}catch{}}
 function sync(){const g=get(),id=g.user?.id||null;rows=visibleNotices(rows,g.mode,g.adminPortal);if(owner!==id)reset(id);const enabled=!!id&&!g.profile?.disabled&&(g.adminPortal?g.profile?.role==='admin':['buyer','seller','driver'].includes(g.mode));const bell=document.querySelector?.('.azure-bell');if(bell)bell.hidden=!!g.profile?.disabled||!['buyer','guest'].includes(g.mode);let button=document.getElementById('activityBell');if(!enabled){document.getElementById('activityToasts')?.remove();button?.remove();if(!id||g.profile?.disabled){removePanel();open=false;}return;}if(!button){button=document.createElement('button');button.id='activityBell';button.className='ac-floating';button.dataset.a='notifications';button.innerHTML=bellIcon+'<span data-notice-count hidden></span>';button.setAttribute('aria-label','الإشعارات');button.setAttribute('aria-controls','activityPanel');document.body.append(button);}
 // The driver's bell sits in the top bar beside the theme button instead of floating over the cards.
 const adminSlot=g.adminPortal?document.querySelector('#adminTop [data-a="out"]'):null,anchor=!g.adminPortal&&g.mode==='driver'?document.querySelector('.topline #themeToggle'):null;if(typeof adminSlot?.before==='function'){if(button.nextElementSibling!==adminSlot)adminSlot.before(button)}else if(typeof anchor?.after==='function'){if(button.previousElementSibling!==anchor)anchor.after(button)}else if(button.parentElement!==document.body)document.body.append(button);
 paint();if(!loaded)poll().catch(ctx.error);}
 // A new message is counted once, as an unread conversation, not again as its notice.
 function noticeCount(){return unreadCount(hasMessages()?rows.filter(n=>n.event_kind!=='message'):rows,offers,seen);}
 function messageCount(){return hasMessages()?(threads||[]).filter(t=>t.unread).length:0;}
 async function loadThreads(){if(!hasMessages()||!get().user)return;const gen=generation,list=await ctx.messages.list().catch(()=>null);if(gen!==generation)return;threadsFailed=!list;if(list)threads=list;paint();}
 // Opening the panel is seeing the notices: the red number goes at once, and comes back only if saving that failed.
 function paint(){const count=(open&&settling?0:noticeCount())+messageCount();document.querySelectorAll('[data-notice-count]').forEach(el=>{el.hidden=!count;el.textContent=count>99?'99+':count});document.getElementById('activityBell')?.setAttribute('aria-expanded',String(open));if(open)paintPanel();ctx.painted?.();}
 async function poll(){const g=get();if(!g.user||g.profile?.disabled||document.hidden)return;if(busy){again=true;return;}again=false;loadThreads();const id=g.user.id;if(owner!==id)reset(id);const gen=generation,version=interactionVersion;busy=true;try{
  const results=await Promise.all([(g.adminPortal?ctx.db.from('account_notifications').select('*').eq('recipient_id',id).not('event_kind','in','(like,favorite)'):ctx.db.from('account_notifications').select('*').eq('recipient_id',id).in('event_kind',['order','status','assigned','delivery_offer','app_update','site_update','warning','approval','message'])).order('created_at',{ascending:false}).limit(100),ctx.db.from('product_interactions').select('product_id,kind').eq('user_id',id),g.mode==='driver'&&g.driver?.approved?ctx.db.rpc('delivery_offer_details'):Promise.resolve({data:[]})]);
  // Saved used ads live in their own table; a site opened before that table exists simply has none.
  const savedUsed=g.adminPortal?[]:await Promise.resolve(ctx.db.from('used_favorites').select('listing_id').eq('user_id',id)).then(r=>r?.error?[]:r?.data||[],()=>[]);
  const values=results.map(ctx.check);if(gen!==generation||get().user?.id!==id)return;const previous=new Set(rows.map(n=>n.id)),wasLoaded=loaded;rows=visibleNotices(values[0]||[],g.mode,g.adminPortal);if(wasLoaded&&!g.adminPortal){const fresh=rows.filter(n=>!n.read_at&&!previous.has(n.id));if(!open)showToasts(fresh);if(fresh.some(n=>n.event_key?.startsWith('used:')))ctx.usedChanged?.();}if(g.adminPortal)rows=rows.filter(n=>n.event_kind!=='professional_login'||!rows.some(join=>join.event_kind==='professional_join'&&join.event_key.split(':').slice(1,4).filter((_,i)=>i!==1).join(':')===n.event_key.split(':').slice(1,4).filter((_,i)=>i!==1).join(':')&&new Date(join.created_at)>=new Date(n.created_at)));if(version===interactionVersion)interactions=[...(values[1]||[]),...savedUsed.map(r=>({product_id:r.listing_id,kind:'favorite'}))];offers=values[2]||[];loaded=true;ctx.offers?.(offers);paint();const nextOrderVersion=rows.filter(n=>n.order_id).map(n=>n.id+'|'+n.event_key).join(',');if(nextOrderVersion!==orderVersion){await ctx.ordersChanged?.([...new Set(rows.filter(n=>n.order_id).map(n=>n.order_id))]);if(gen!==generation||get().user?.id!==id)return;orderVersion=nextOrderVersion;}if(open&&!document.hidden)await markViewed();
 }finally{if(gen===generation){busy=false;/* Something arrived while this look was on its way. */if(again){again=false;poll().catch(()=>{});}}}}
 function close(){open=false;removePanel();paint();if(returnFocus?.isConnected)returnFocus.focus();else document.getElementById('activityBell')?.focus();}
 // The administration panel. Every card names its kind and opens its own place; what was new when the panel opened stays marked until it closes.
 function dayOf(t){const d=new Date(t),today=new Date();today.setHours(0,0,0,0);const yesterday=new Date(today);yesterday.setDate(today.getDate()-1);return isNaN(d)?'أقدم':d>=today?'اليوم':d>=yesterday?'أمس':'أقدم';}
 function adminCard(n){
  const kind=adminNoticeKind(n),[label,path]=ADMIN_KINDS[kind],target=adminNoticeTarget(n),isNew=!n.read_at||fresh.has(n.id),parts=(n.event_key||'').split(':'),can=n.event_kind==='professional_join'&&ctx.canApproveProfessional?.(parts[1],parts[3]);
  // One slim strip: what the notice is, and how long ago. A tap opens its place; a notice with no place unfolds its own text.
  const more=!target&&!!n.body,unfolded=more&&opened.has(n.id),inside=`<span class="ac-kind-icon" role="img" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg></span><span class="ac-notice-text"><span class="ac-notice-top"><b>${E(adminNoticeTitle(n,can))}</b>${isNew?'<i class="ac-new" role="img" aria-label="جديد"></i>':''}</span><small>${noticeAge(n.created_at)}</small>${unfolded?`<span class="ac-notice-body">${E(n.body)}</span>`:''}</span>`,arrow=`<svg class="ac-go" viewBox="0 0 24 24" aria-hidden="true"><path d="${more?(unfolded?'m6 14 6-6 6 6':'m6 10 6 6 6-6'):'m14 6-6 6 6 6'}"/></svg>`;
  return `<article class="ac-card is-${kind}${isNew?' is-new':''}${can?' is-ask':''}${unfolded?' is-open':''}">${target?`<button class="ac-notice" data-n="notice" data-v="${E(n.id)}">${inside}${arrow}</button>`:more?`<button class="ac-notice" data-n="more" data-v="${E(n.id)}" aria-expanded="${unfolded}">${inside}${arrow}</button>`:`<div class="ac-notice">${inside}</div>`}${can?`<button class="buy ac-accept" data-n="approve" data-v="${E(n.id)}">قبول الطلب مباشرة</button>`:''}</article>`;
 }
 function paintAdminPanel(){
  let panel=document.getElementById('activityPanel');
  if(!panel){const shade=document.createElement('div');shade.id='activityShade';shade.dataset.n='close';document.body.append(shade);panel=document.createElement('aside');panel.id='activityPanel';panel.className='ac-panel ac-admin';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','الإشعارات');document.body.append(panel);}
  const count=rows.filter(n=>!n.read_at||fresh.has(n.id)).length;let day='';
  const list=rows.map(n=>{const d=dayOf(n.created_at),title=d===day?'':`<h3>${d}</h3>`;day=d;return title+adminCard(n);}).join('');
  setPanel(panel,`<header><div><h2>الإشعارات</h2>${count?`<span class="ac-unread-label">${count} جديدة</span>`:''}</div><button data-n="refresh" aria-label="تحديث الإشعارات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 0 1 14-4.300L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.300L4 15M4 20v-5h5"/></svg></button><button data-n="close" aria-label="إغلاق الإشعارات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="ac-feed">${list||`<p class="ac-empty">${loaded?'لا توجد إشعارات بعد. ستظهر هنا الرسائل والبلاغات والطلبات وطلبات الانضمام.':'جارٍ التحميل…'}</p>`}</div>`,panel.querySelector?.('.ac-feed')?.scrollTop||0);
 }
 async function openAdminPlace(n){
  const t=adminNoticeTarget(n);if(!t)return;
  if(t.to==='chat')ctx.chat?.(t.id,n);else if(t.to==='report')ctx.contentReports?.(t.id);else if(t.to==='join')ctx.joinRequests?.(t.id);else if(t.to==='account')await ctx.professional?.(t.role,t.id);else if(t.to==='section')ctx.sectionRequest?.(t.id);else if(t.to==='used')ctx.used?.(t.id);else if(t.to==='order')await ctx.order(t.id);else if(t.to==='product')ctx.product(t.id);else if(t.to==='payments')ctx.payments?.();
 }
 function card(n,action='notice'){const tone=noticeTone(n);return `<article class="ac-toast-card ac-${tone}"><span class="ac-toast-icon">${noticeIcon(tone)}</span><button class="ac-toast-copy" data-n="${action}" data-v="${E(n.id)}"><b>${E(n.title)}</b><span>${E(n.body||'')}</span>${n.created_at?`<small>${ctx.when(n.created_at)}</small>`:''}</button><button class="ac-toast-dismiss" data-n="dismiss" data-v="${E(n.id)}" aria-label="إخفاء الإشعار">×</button></article>`;}
 function showToasts(notices){if(!notices.length)return;if(typeof globalThis.SouqToast==='function'){const n=notices[0],text=notices.length>1?`وصلتك ${notices.length} إشعارات جديدة`:(n.title||'وصلك إشعار جديد');globalThis.SouqToast(text,{kind:'ok',ms:4500,tap:()=>{const only=notices.length===1&&n.event_kind==='message'&&ctx.chat;if(only)ctx.chat(n.event_key.replace(/^chat:/,''));else show();}});return;}let host=document.getElementById('activityToasts');if(!host){host=document.createElement('div');host.id='activityToasts';host.setAttribute('role','status');host.setAttribute('aria-live','polite');document.body.append(host);}host.innerHTML=notices.slice(0,3).map(n=>card(n)).join('');}
 // The panel refreshes itself while it is open; nothing is redrawn under a finger when nothing changed.
 function setPanel(panel,html,scroll){if(panel.shownHtml===html&&panel.isConnected!==false)return;panel.shownHtml=html;panel.innerHTML=html;const feed=panel.querySelector?.('.ac-feed');if(feed&&scroll)feed.scrollTop=scroll;}
 function paintPanel(){if(get().adminPortal){paintAdminPanel();return;}let panel=document.getElementById('activityPanel');if(!panel){panel=document.createElement('aside');panel.id='activityPanel';panel.className='ac-panel ac-corner';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');panel.setAttribute('aria-label','الإشعارات');document.body.append(panel);}const items=rows.filter(n=>!dismissed.has(n.id)),available=offers.filter(o=>!dismissed.has(o.order_id));const messages=hasMessages();if(!messages)view='notices';const scroll=panel.dataset?.view===view?panel.querySelector?.('.ac-feed')?.scrollTop||0:0;if(panel.dataset)panel.dataset.view=view;const tabButton=(id,label,n)=>`<button type="button" role="tab" data-n="tab" data-v="${id}" aria-selected="${view===id}">${label}${n?`<span class="ac-tab-count">${n>99?'99+':n}</span>`:''}</button>`;const header=messages?`<header class="ac-tabs"><div role="tablist" aria-label="الإشعارات والرسائل">${tabButton('notices','الإشعارات',noticeCount())}${tabButton('messages','الرسائل',messageCount())}</div><button data-n="close" aria-label="إغلاق الإشعارات">×</button></header>`:`<header><b>الإشعارات <span class="ac-unread-label">${unreadCount(rows,offers,seen)} جديدة</span></b><button data-n="close" aria-label="إغلاق الإشعارات">×</button></header>`;if(view==='messages'){const html=header+`<div class="ac-feed ac-threads">${threads?threads.map(t=>`<button type="button" class="chat-thread${t.unread?' is-unread':''}" data-n="thread" data-v="${E(t.value)}"><b>${E(t.title)}</b><small>${E(t.text)}</small>${ctx.when(t.at)}</button>`).join('')||'<p class="ac-empty">لا توجد محادثات بعد. راسل صاحب أي غرض مستعمل من صفحته، أو المتجر من صفحة طلبك.</p>':`<p class="ac-empty" role="status">${threadsFailed?'تعذّر تحميل المحادثات. تحقق من الاتصال.':'جارٍ التحميل…'}</p>`}</div>`;setPanel(panel,html,scroll);return;}setPanel(panel,header+`<div class="ac-panel-tools"><button data-n="refresh">تحديث</button><button data-n="read">تعليم الكل كمقروء</button></div><div class="ac-feed">${available.map(o=>card({id:o.order_id,title:'طلب متاح للتوصيل · '+o.store_name,body:(o.items||[]).map(i=>i.name+' × '+i.quantity).join('، '),event_kind:'delivery_offer'},'offer')).join('')}${items.map(n=>card(n)).join('')}${!items.length&&!available.length?'<p class="ac-empty">لا توجد إشعارات جديدة.<br>الطلبات وتحديثات التطبيق وإنذارات الإدارة تظهر هنا.</p>':''}</div>`,scroll);}
 async function markViewed(){
  const id=owner,gen=generation;if(!id||get().user?.id!==id||!open||document.hidden)return;
  // Only acknowledge the feed actually shown, never newer/unloaded notifications.
  const ids=rows.filter(n=>!n.read_at).map(n=>n.id),viewedOffers=offers.map(o=>o.order_id),readAt=new Date().toISOString();
  if(get().adminPortal)ids.forEach(x=>fresh.add(x));
  if(ids.length)ctx.check(await ctx.db.from('account_notifications').update({read_at:readAt}).eq('recipient_id',id).in('id',ids).is('read_at',null));
  if(gen!==generation||get().user?.id!==id)return;
  const readIds=new Set(ids);rows.forEach(n=>{if(readIds.has(n.id)&&!n.read_at)n.read_at=readAt;});
  viewedOffers.forEach(orderId=>seen.add(orderId));saveSeen();paint();
 }
 async function markAll(){await markViewed();await poll();}
 function saveSeen(){try{localStorage.setItem('souq-offers-read-'+owner,JSON.stringify([...seen].slice(-200)))}catch{}}
 async function show(tab){const id=get().user?.id;if(!id){ctx.login();return;}if(owner!==id)reset(id);backToList=false;if(typeof tab==='string'&&hasMessages())view=tab;else if(hasMessages())view=!noticeCount()&&messageCount()?'messages':'notices';returnFocus=document.activeElement;dismissed.clear();document.getElementById('activityToasts')?.remove();open=true;settling=true;paint();document.querySelector('#activityPanel [data-n="close"]')?.focus();try{if(loaded)await markViewed();await poll();}finally{settling=false;paint();}}
 document.addEventListener('click',e=>{const button=e.target.closest('[data-n]');if(!button)return;const action=button.dataset.n;ctx.run(async()=>{if(action==='dismiss'){dismissed.add(button.dataset.v);button.closest('.ac-toast-card')?.remove();if(open)paintPanel();return;}if(action==='close')close();if(action==='tab'){view=button.dataset.v==='messages'?'messages':'notices';paint();if(view==='messages')await loadThreads();document.querySelector('#activityPanel [aria-selected="true"]')?.focus();return;}if(action==='thread'){const value=button.dataset.v;close();ctx.messages.open(value);backToList=true;return;}if(action==='more'){const id=button.dataset.v;opened.has(id)?opened.delete(id):opened.add(id);paintPanel();[...document.querySelectorAll('#activityPanel [data-n="more"]')].find(b=>b.dataset.v===id)?.focus();return;}if(action==='refresh'){button.classList.add('is-turning');try{await poll();}finally{button.classList.remove('is-turning');}}if(action==='read')await markAll();if(action==='offer'){seen.add(button.dataset.v);saveSeen();close();ctx.driverOrders();}if(action==='approve'&&get().adminPortal){const n=rows.find(r=>r.id===button.dataset.v);if(!n||n.event_kind!=='professional_join'||button.disabled)return;const parts=n.event_key.split(':');button.disabled=true;try{await ctx.approveProfessional?.(parts[1],parts[3]);ctx.check(await ctx.db.from('account_notifications').update({read_at:new Date().toISOString()}).eq('id',n.id).eq('recipient_id',owner));await poll();}finally{if(button.isConnected)button.disabled=false;}}if(action==='notice'){const n=rows.find(r=>r.id===button.dataset.v);if(!n)return;if(!n.read_at){ctx.check(await ctx.db.from('account_notifications').update({read_at:new Date().toISOString()}).eq('id',n.id).eq('recipient_id',owner));n.read_at=new Date().toISOString();}close();if(get().adminPortal)await openAdminPlace(n);else if(n.event_kind==='message'&&ctx.chat)(ctx.messages?.open||ctx.chat)(n.event_key.replace(/^chat:/,''));else if(n.event_kind==='delivery_offer')ctx.driverOrders();else if(n.order_id)await ctx.order(n.order_id);else if(n.product_id)ctx.product(n.product_id);else if(/^used:published:/.test(n.event_key||'')&&ctx.used)await ctx.used(n.event_key.split(':')[2]);else if(get().mode==='driver')ctx.driverOrders();}});});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open)close();});
 // A tap outside the panel closes it; the phone's back button never leaves it standing over another page.
 document.addEventListener('pointerdown',e=>{if(open&&!get().adminPortal&&!e.target.closest?.('#activityPanel,[data-a="notifications"],#activityToasts,#toast'))close();});
 globalThis.addEventListener?.('popstate',()=>{if(open&&!get().adminPortal)close();});
 // Going back (the phone's button) from a conversation opened in the panel returns to the list; leaving it any other way just closes it.
 document.addEventListener('souq-chat-closed',e=>{const back=backToList&&e.detail?.back;backToList=false;if(back&&get().user&&!open)show('messages').catch(ctx.error);});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&get().user)poll().catch(ctx.error);});
 let beat=0;
 // The live line brings news at once; this is the net under it, closer for a driver, who races others for an order.
 setInterval(()=>{const g=get(),racing=g.mode==='driver'&&g.driver?.approved;if(++beat%(racing?1:3)===0&&g.user&&(!g.adminPortal||g.profile?.role==='admin'))poll().catch(()=>{});},7000);
 async function react(productId,kind,used=false){const g=get();if(!g.user||g.mode==='guest'){ctx.login();return false;}const key=productId+'|'+kind;if(g.profile?.disabled||!['favorite','like'].includes(kind)||reactionBusy.has(key))return false;reactionBusy.add(key);const active=interactions.some(r=>r.product_id===productId&&r.kind===kind);try{ctx.check(await (used?(active?ctx.db.from('used_favorites').delete().eq('user_id',g.user.id).eq('listing_id',productId):ctx.db.from('used_favorites').insert({user_id:g.user.id,listing_id:productId})):active?ctx.db.from('product_interactions').delete().eq('user_id',g.user.id).eq('product_id',productId).eq('kind',kind):ctx.db.from('product_interactions').insert({user_id:g.user.id,product_id:productId,kind})));if(get().user?.id!==g.user.id)return false;interactionVersion++;interactions=interactions.filter(r=>r.product_id!==productId||r.kind!==kind);if(!active)interactions.push({product_id:productId,kind});paint();return true;}finally{reactionBusy.delete(key);}}
 return {sync,show,close,poll,react,messages:()=>loadThreads(),notice:key=>rows.find(n=>n.event_key===key),controls:id=>interactionControls(id,interactions,E),favorites:()=>interactions.filter(r=>r.kind==='favorite').map(r=>r.product_id)};
}

