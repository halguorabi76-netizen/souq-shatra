// In-app messages: used items (buyer ↔ owner) and orders (customer ↔ store ↔ driver).
// The database decides who belongs to a thread; this module only shows and sends messages.
const QUICK={
 driver:['أنا في الطريق إليك 🛵','وصلت، أنا عند الباب 🚪','هل أترك الطلب عند الباب؟','أرسل لي أقرب نقطة دالة 📍','تم التسليم، شكرًا لك ✅'],
 buyer:['أين وصلت؟','اترك الطلب عند الباب من فضلك','سأنزل خلال دقيقة','لا تتصل، راسلني هنا فقط 🔕','شكرًا لك 🌷'],
 buyerStore:['هل المنتج متوفر؟','أريد تعديل الطلب','متى يكون الطلب جاهزًا؟','هل يمكن تبديل المنتج؟','شكرًا لكم 🌷'],
 seller:['طلبك قيد التجهيز','طلبك جاهز وسيُسلَّم للسائق','نفدت إحدى المواد، هل نبدّلها؟','شكرًا لطلبك من متجرنا 🌷'],
 owner:['نعم، ما زال متوفرًا','السعر نهائي','يمكنك المعاينة اليوم'],
 usedBuyer:['هل ما زال متوفرًا؟','هل السعر قابل للتفاوض؟','أين يمكنني معاينته؟']
};
export function createChat(ctx){
 const E=ctx.esc;let state={mine:false,closed:false,can_block:false},current=null,timer=null,messages=[],busy=false,loaded=false,seenBy=0,marked='';
 const key=t=>t.kind+':'+t.ref+':'+t.buyer;
 const parse=v=>{const [kind,ref,buyer]=String(v||'').split(/[:|]/);return kind&&ref&&buyer?{kind,ref,buyer}:null;};
 function role(t){const me=ctx.user()?.id,info=ctx.thread(t);if(t.kind==='used')return me===t.buyer?'usedBuyer':'owner';if(t.kind==='store')return me===t.buyer?'buyerStore':'seller';if(t.kind==='driver')return me===t.buyer?'buyer':'driver';if(me===info?.driver)return 'driver';if(me===t.buyer)return 'buyer';return 'seller';}
 // The admin page does not load the shared icons, so the window carries the three it needs.
 const ICONS={chat:'<path d="M4 5h16v11H8l-4 4z"/>',close:'<path d="M18 6 6 18M6 6l12 12"/>',send:'<path d="M21 3 3 10l7 3 3 7z"/><path d="m10 13 4-4"/>'};
 const icon=name=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
 const DOTS='<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>';
 const EMPTY='<p class="chat-empty">ابدأ المحادثة. رسائلك تبقى داخل سوق الشطرة ولا يظهر رقمك.</p>';
 // Two ticks on my messages: faint = reached the server, bright = the other person has read it.
 function ticks(m){const read=seenBy&&new Date(m.created_at).getTime()<=seenBy,label=read?'تمت المشاهدة':'وصلت';return `<span class="chat-ticks ${read?'is-read':''}" role="img" aria-label="${label}" title="${label}"><svg viewBox="0 0 22 12" width="19" height="11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1.5 6.5 4 4L14 1.5M9.5 9 11 10.5l8.5-9"/></svg></span>`}
 const clock=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleTimeString('ar-IQ-u-nu-latn',{hour:'numeric',minute:'2-digit'})};
 function dayName(t){const d=new Date(t),start=new Date();start.setHours(0,0,0,0);const yesterday=new Date(start);yesterday.setDate(start.getDate()-1);return isNaN(d)?'':d>=start?'اليوم':d>=yesterday?'أمس':d.toLocaleDateString('ar-IQ-u-nu-latn',{day:'numeric',month:'long'})}
 // The day is written once above its messages, and a name once above what one person sent in a row.
 function bubbles(list){let day='',sender='';return list.map(m=>{const me=m.sender_id===ctx.user()?.id,name=dayName(m.created_at),newDay=name!==day,first=newDay||m.sender_id!==sender,who=me||!first?'':ctx.thread(current)?.names?.[m.sender_id]||'';day=name;sender=m.sender_id;return `${newDay?`<p class="chat-day">${name}</p>`:''}<div class="chat-msg ${me?'mine':''} ${first?'is-first':''}">${who?`<small>${E(who)}</small>`:''}<p dir="auto">${E(m.body)}</p><span class="chat-meta"><time datetime="${E(m.created_at)}">${clock(m.created_at)}</time>${me?ticks(m):''}</span></div>`}).join('')}
 function paint(){const box=document.getElementById('chatLog');if(!box)return;const atEnd=box.scrollHeight-box.scrollTop-box.clientHeight<60;box.innerHTML=messages.length?bubbles(messages):EMPTY;if(atEnd)box.scrollTop=box.scrollHeight;}
 async function load(){if(!current)return;const t=current,r=await ctx.db.from('chat_messages').select('*').eq('kind',t.kind).eq('ref_id',t.ref).eq('buyer_id',t.buyer).order('created_at',{ascending:true}).limit(300);if(current!==t)return;if(r.error){if(!messages.length){const box=document.getElementById('chatLog');if(box)box.innerHTML='<p class="chat-empty">تعذّر تحميل الرسائل. تحقق من الاتصال.</p>';}return;}const before=messages.length,first=!loaded,seenBefore=seenBy;loaded=true;messages=r.data||[];
  const me=ctx.user()?.id,reads=await ctx.db.from('chat_reads').select('user_id,read_at').eq('kind',t.kind).eq('ref_id',t.ref).eq('buyer_id',t.buyer).then(x=>x,()=>({data:null}));if(current!==t)return;
  seenBy=Math.max(0,...(reads?.data||[]).filter(x=>x.user_id!==me).map(x=>new Date(x.read_at).getTime()));
  const last=[...messages].reverse().find(m=>m.sender_id!==me),key=last?last.id:'';if(key&&key!==marked&&!document.hidden){marked=key;ctx.db.rpc('mark_chat_read',{p_kind:t.kind,p_ref:t.ref,p_buyer:t.buyer}).then(()=>{},()=>{})}
  if(first&&last&&ctx.heard){ctx.heard({...t,heard:last});const line=layer?.querySelector('.chat-name p'),info=ctx.thread(t)||{};if(line)line.textContent=info.about||info.subtitle||''}
  if(first||messages.length!==before||seenBy!==seenBefore)paint();}
 // A block closes the conversation for both sides; an order still on its way always stays open.
 async function loadState(){const t=current;if(!t||ctx.db.preview)return;const r=await ctx.db.rpc('chat_block_state',{p_kind:t.kind,p_ref:t.ref,p_buyer:t.buyer}).then(x=>x,()=>({error:true}));if(current!==t||r.error||!r.data)return;state=r.data;paintState();}
 function paintState(){const tools=document.getElementById('chatTools'),form=document.getElementById('chatForm'),quick=document.querySelector('.chat-quick'),note=document.getElementById('chatClosed');if(!tools)return;const block=tools.querySelector('[data-chat-tool="block"]');block.hidden=!state.can_block&&!state.mine;const menu=layer?.querySelector('[data-chat-menu]');if(menu)menu.hidden=block.hidden&&!ctx.report;block.textContent=state.mine?'رفع الحظر':'حظر هذا الشخص';form.hidden=!!state.closed;if(quick)quick.hidden=!!state.closed;note.hidden=!state.closed;note.textContent=state.mine?'حظرت هذا الشخص، فلا تصل الرسائل بينكما.':'هذه المحادثة مغلقة، ولا يمكن إرسال رسائل فيها.';}
 async function toggleBlock(){const t=current,on=!state.mine,run=async()=>{const r=await ctx.db.rpc('set_chat_block',{p_kind:t.kind,p_ref:t.ref,p_buyer:t.buyer,p_on:on});if(r.error){ctx.toast('تعذّر تنفيذ ذلك الآن');return;}ctx.toast(on?'تم حظر هذا الشخص':'رُفع الحظر');if(current===t)await loadState();};if(on&&ctx.confirm)ctx.confirm('حظر هذا الشخص؟','لن تصل رسائل بينكما بعد الآن. يمكنك رفع الحظر متى شئت.','حظر',()=>run().catch(()=>{}),true,'تراجع');else await run();}
 function stop(){state={mine:false,closed:false,can_block:false};clearInterval(timer);timer=null;current=null;messages=[];loaded=false;seenBy=0;marked='';}
 // The conversation is a window over the page: a tap outside it, the phone's back button or Escape closes it,
 // and the page underneath stays exactly as it was. `back` says the person asked for the previous step, not just to leave.
 let layer=null,opener=null;
 const isOpen=()=>!!layer;
 function close({back=false}={}){if(!layer)return;const thread=current;stop();layer.remove();layer=null;globalThis.visualViewport?.removeEventListener('resize',fit);globalThis.visualViewport?.removeEventListener('scroll',fit);if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;document.dispatchEvent(new CustomEvent('souq-chat-closed',{detail:{back,thread}}));}
 // Stay inside the part of the screen the phone's keyboard leaves free.
 function fit(){const v=globalThis.visualViewport;if(!layer||!v)return;const box=document.getElementById('chatLog'),atEnd=box&&box.scrollHeight-box.scrollTop-box.clientHeight<60;layer.style.setProperty('--chat-top',v.offsetTop+'px');layer.style.setProperty('--chat-height',v.height+'px');if(atEnd)box.scrollTop=box.scrollHeight;}
 function toggleMenu(on){const menu=document.getElementById('chatTools'),button=layer?.querySelector('[data-chat-menu]');if(!menu||!button)return;menu.hidden=!on;button.setAttribute('aria-expanded',String(on));}
 function onKey(e){
  if(e.key==='Escape'){e.stopPropagation();if(!document.getElementById('chatTools')?.hidden)toggleMenu(false);else close();return}
  if(e.key!=='Tab')return;const stops=[...layer.querySelectorAll('button,input')].filter(x=>x.offsetParent),first=stops[0],last=stops.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
 function open(value){
  const t=typeof value==='string'?parse(value):value;if(!t)return;
  if(!ctx.user()){ctx.login();return;}
  const from=layer?opener:document.activeElement;stop();layer?.remove();current=t;opener=from;const info=ctx.thread(t)||{},about=info.about||info.subtitle;
  layer=document.createElement('div');layer.id='chatPop';layer.className='chat-pop';
  layer.innerHTML=`<section class="chat-window" role="dialog" aria-modal="true" aria-labelledby="chatTitle" tabindex="-1"><header class="chat-head"><span class="chat-photo">${info.photo?`<img src="${E(info.photo)}" width="44" height="44" alt="">`:icon('chat')}</span><div class="chat-name"><h2 id="chatTitle">${E(info.name||info.title||'المحادثة')}</h2>${about?`<p>${E(about)}</p>`:''}</div><button type="button" data-chat-menu${ctx.report?'':' hidden'} aria-label="خيارات المحادثة" aria-haspopup="true" aria-expanded="false" aria-controls="chatTools">${DOTS}</button><button type="button" data-chat-close aria-label="إغلاق المحادثة">${icon('close')}</button><div id="chatTools" class="chat-tools" hidden>${ctx.report?'<button type="button" data-chat-tool="report">إبلاغ عن هذا الشخص</button>':''}<button type="button" data-chat-tool="block" hidden>حظر</button></div></header><div id="chatLog" class="chat-log" aria-live="polite"><p class="chat-empty">جارٍ تحميل الرسائل…</p></div><div class="chat-quick">${(QUICK[role(t)]||[]).map(q=>`<button type="button" data-chat-quick="${E(q)}">${E(q)}</button>`).join('')}</div><p id="chatClosed" class="chat-closed" role="status" hidden></p><form id="chatForm" class="chat-form"><input id="chatInput" maxlength="1000" autocomplete="off" enterkeyhint="send" placeholder="اكتب رسالتك…" aria-label="نص الرسالة"><button type="submit" aria-label="إرسال">${icon('send')}</button></form></section>`;
  document.body.append(layer);
  // Only a tap that starts and ends outside the window closes it, so selecting text never does.
  let outside=false;layer.addEventListener('pointerdown',e=>{outside=e.target===layer});
  layer.addEventListener('click',e=>{
   if(e.target===layer){if(outside)close();return}
   if(e.target.closest('[data-chat-close]')){close();return}
   if(e.target.closest('[data-chat-menu]')){toggleMenu(document.getElementById('chatTools').hidden);return}
   const tool=e.target.closest('[data-chat-tool]')?.dataset.chatTool;toggleMenu(false);
   if(tool==='report'){close();ctx.report?.(t)}if(tool==='block')toggleBlock().catch(()=>{});
   const q=e.target.closest('[data-chat-quick]');if(q)send(q.dataset.chatQuick);
  });
  layer.addEventListener('keydown',onKey);
  document.getElementById('chatForm').addEventListener('submit',e=>{e.preventDefault();send(document.getElementById('chatInput').value)});
  globalThis.visualViewport?.addEventListener('resize',fit);globalThis.visualViewport?.addEventListener('scroll',fit);fit();
  layer.querySelector('.chat-window').focus({preventScroll:true});
  loadState();load();timer=setInterval(()=>{if(!document.hidden)load()},4000);
 }
 async function send(text){
  const body=String(text||'').trim();if(!body||busy||!current)return;busy=true;const input=document.getElementById('chatInput');
  try{const r=await ctx.db.rpc('send_chat_message',{p_kind:current.kind,p_ref:current.ref,p_buyer:current.buyer,p_body:body});
   if(r.error&&/conversation closed/.test(r.error.message)){ctx.toast('هذه المحادثة مغلقة');await loadState();return;}
   if(r.error){ctx.toast(/too many/.test(r.error.message)?'أرسلت رسائل كثيرة؛ انتظر دقيقة':/item unavailable/.test(r.error.message)?'هذا الغرض لم يعد معروضًا':'تعذّر إرسال الرسالة');return;}
   if(input&&input.value.trim()===body)input.value='';ctx.toast?.('تم إرسال الرسالة');await load();const box=document.getElementById('chatLog');if(box)box.scrollTop=box.scrollHeight;}
  finally{busy=false;}
 }
 // Threads the user takes part in, newest first: [{kind,ref,buyer,last,heard}]; heard = the last message from someone else
 async function threads(){const r=await ctx.db.from('chat_messages').select('kind,ref_id,buyer_id,sender_id,body,created_at').order('created_at',{ascending:false}).limit(400);if(r.error)return null;const me=ctx.user()?.id,seen=new Map();for(const m of r.data||[]){const t={kind:m.kind,ref:m.ref_id,buyer:m.buyer_id};if(!seen.has(key(t)))seen.set(key(t),{...t,last:m});if(m.sender_id!==me)seen.get(key(t)).heard||=m;}return [...seen.values()];}
 return {open,close,isOpen,threads,key,parse};
}
