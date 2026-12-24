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
 // Two ticks on my messages: brown = reached the server, blue = the other person has read it.
 function ticks(m){const read=seenBy&&new Date(m.created_at).getTime()<=seenBy;return `<i class="chat-ticks ${read?'is-read':''}" aria-label="${read?'تمت المشاهدة':'وصلت'}" title="${read?'تمت المشاهدة':'وصلت'}">✓✓</i>`}
 function bubble(m){const me=m.sender_id===ctx.user()?.id,who=me?'':ctx.thread(current)?.names?.[m.sender_id]||'';return `<div class="chat-msg ${me?'mine':''}">${who?`<small>${E(who)}</small>`:''}<p>${E(m.body)}</p><time>${ctx.when(m.created_at)}${me?ticks(m):''}</time></div>`;}
 function paint(){const box=document.getElementById('chatLog');if(!box)return;const atEnd=box.scrollHeight-box.scrollTop-box.clientHeight<60;box.innerHTML=messages.length?messages.map(bubble).join(''):'<p class="chat-empty">ابدأ المحادثة. رسائلك تبقى داخل سوق الشطرة ولا يظهر رقمك.</p>';if(atEnd)box.scrollTop=box.scrollHeight;}
 async function load(){if(!current)return;const t=current,r=await ctx.db.from('chat_messages').select('*').eq('kind',t.kind).eq('ref_id',t.ref).eq('buyer_id',t.buyer).order('created_at',{ascending:true}).limit(300);if(current!==t)return;if(r.error){if(!messages.length){const box=document.getElementById('chatLog');if(box)box.innerHTML='<p class="chat-empty">تعذّر تحميل الرسائل. تحقق من الاتصال.</p>';}return;}const before=messages.length,first=!loaded,seenBefore=seenBy;loaded=true;messages=r.data||[];
  const me=ctx.user()?.id,reads=await ctx.db.from('chat_reads').select('user_id,read_at').eq('kind',t.kind).eq('ref_id',t.ref).eq('buyer_id',t.buyer).then(x=>x,()=>({data:null}));if(current!==t)return;
  seenBy=Math.max(0,...(reads?.data||[]).filter(x=>x.user_id!==me).map(x=>new Date(x.read_at).getTime()));
  const last=[...messages].reverse().find(m=>m.sender_id!==me),key=last?last.id:'';if(key&&key!==marked&&!document.hidden){marked=key;ctx.db.rpc('mark_chat_read',{p_kind:t.kind,p_ref:t.ref,p_buyer:t.buyer}).then(()=>{},()=>{})}
  if(first||messages.length!==before||seenBy!==seenBefore)paint();}
 // A block closes the conversation for both sides; an order still on its way always stays open.
 async function loadState(){const t=current;if(!t||ctx.db.preview)return;const r=await ctx.db.rpc('chat_block_state',{p_kind:t.kind,p_ref:t.ref,p_buyer:t.buyer}).then(x=>x,()=>({error:true}));if(current!==t||r.error||!r.data)return;state=r.data;paintState();}
 function paintState(){const tools=document.getElementById('chatTools'),form=document.getElementById('chatForm'),quick=document.querySelector('.chat-quick'),note=document.getElementById('chatClosed');if(!tools)return;const block=tools.querySelector('[data-chat-tool="block"]');block.hidden=!state.can_block&&!state.mine;block.textContent=state.mine?'رفع الحظر':'حظر';form.hidden=!!state.closed;if(quick)quick.hidden=!!state.closed;note.hidden=!state.closed;note.textContent=state.mine?'حظرت هذا الشخص، فلا تصل الرسائل بينكما.':'هذه المحادثة مغلقة، ولا يمكن إرسال رسائل فيها.';}
 async function toggleBlock(){const t=current,on=!state.mine,run=async()=>{const r=await ctx.db.rpc('set_chat_block',{p_kind:t.kind,p_ref:t.ref,p_buyer:t.buyer,p_on:on});if(r.error){ctx.toast('تعذّر تنفيذ ذلك الآن');return;}ctx.toast(on?'تم حظر هذا الشخص':'رُفع الحظر');if(current===t)await loadState();};if(on&&ctx.confirm)ctx.confirm('حظر هذا الشخص؟','لن تصل رسائل بينكما بعد الآن. يمكنك رفع الحظر متى شئت.','حظر',()=>run().catch(()=>{}),true,'تراجع');else await run();}
 function stop(){state={mine:false,closed:false,can_block:false};clearInterval(timer);timer=null;current=null;messages=[];loaded=false;seenBy=0;marked='';}
 function open(value){
  const t=typeof value==='string'?parse(value):value;if(!t)return;
  if(!ctx.user()){ctx.login();return;}
  stop();current=t;const info=ctx.thread(t)||{};
  ctx.sheet(ctx.head(E(info.title||'المحادثة'))+`<div class="chat">${info.subtitle?`<p class="chat-sub">${E(info.subtitle)}</p>`:''}<div id="chatTools" class="chat-tools"><button type="button" data-chat-tool="report">إبلاغ</button><button type="button" data-chat-tool="block" hidden>حظر</button></div><div id="chatLog" class="chat-log" aria-live="polite"><p class="chat-empty">جارٍ تحميل الرسائل…</p></div><div class="chat-quick">${(QUICK[role(t)]||[]).map(q=>`<button type="button" data-chat-quick="${E(q)}">${E(q)}</button>`).join('')}</div><p id="chatClosed" class="chat-closed" role="status" hidden></p><form id="chatForm" class="chat-form"><input id="chatInput" maxlength="1000" autocomplete="off" placeholder="اكتب رسالتك…" aria-label="نص الرسالة"><button type="submit" aria-label="إرسال">${globalThis.SouqFigmaUI?.icon?.('send')||'➤'}</button></form></div>`);
  document.getElementById('chatForm').addEventListener('submit',e=>{e.preventDefault();send(document.getElementById('chatInput').value)});
  document.querySelector('.chat-quick')?.addEventListener('click',e=>{const q=e.target.closest('[data-chat-quick]');if(q)send(q.dataset.chatQuick)});
  document.getElementById('chatTools').addEventListener('click',e=>{const tool=e.target.closest('[data-chat-tool]')?.dataset.chatTool;if(tool==='report')ctx.report?.(t);if(tool==='block')toggleBlock().catch(()=>{})});
  loadState();load();timer=setInterval(()=>{if(!document.getElementById('chatLog')){stop();return}if(!document.hidden)load()},4000);
 }
 async function send(text){
  const body=String(text||'').trim();if(!body||busy||!current)return;busy=true;const input=document.getElementById('chatInput');
  try{const r=await ctx.db.rpc('send_chat_message',{p_kind:current.kind,p_ref:current.ref,p_buyer:current.buyer,p_body:body});
   if(r.error&&/conversation closed/.test(r.error.message)){ctx.toast('هذه المحادثة مغلقة');await loadState();return;}
   if(r.error){ctx.toast(/too many/.test(r.error.message)?'أرسلت رسائل كثيرة؛ انتظر دقيقة':/item unavailable/.test(r.error.message)?'هذا الغرض لم يعد معروضًا':'تعذّر إرسال الرسالة');return;}
   if(input&&input.value.trim()===body)input.value='';ctx.toast?.('تم إرسال الرسالة');await load();const box=document.getElementById('chatLog');if(box)box.scrollTop=box.scrollHeight;}
  finally{busy=false;}
 }
 // Threads the user takes part in, newest first: [{kind,ref,buyer,last}]
 async function threads(){const r=await ctx.db.from('chat_messages').select('kind,ref_id,buyer_id,sender_id,body,created_at').order('created_at',{ascending:false}).limit(400);if(r.error)return null;const seen=new Map();for(const m of r.data||[]){const t={kind:m.kind,ref:m.ref_id,buyer:m.buyer_id};if(!seen.has(key(t)))seen.set(key(t),{...t,last:m});}return [...seen.values()];}
 return {open,threads,key,stop,parse};
}
