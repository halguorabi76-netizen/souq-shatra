const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms)),show=x=>{out.push(x);document.getElementById('out').textContent=out.join('\n')};
const id=(a,n)=>a+'0000000-0000-4000-8000-'+String(n).padStart(12,'0'),B=id('b',4);
const d=()=>f.contentDocument,q=s=>d()?.querySelector(s),pop=()=>q('#chatPop');
const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number),lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]},ratio=(a,b)=>{const x=lum(rgb(a)),y=lum(rgb(b));return ((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(1)};
const tap=(el,x,y)=>{const W=f.contentWindow;for(const t of ['pointerdown','pointerup','click'])el.dispatchEvent(new (t==='click'?W.MouseEvent:W.PointerEvent)(t,{bubbles:true,cancelable:true,clientX:x||1,clientY:y||1}))};
async function go(as,extra=''){f.src='try-chat.html?as='+as+'&reset'+extra;await w(1500);for(let i=0;i<80&&!q('.app .tabs, .sw-nav, .dw-v2');i++)await w(200);await w(2500)}
(async()=>{
 localStorage.setItem('try-block','0');
 await go('buyer','&chat='+encodeURIComponent('used:'+id('f',2)+':'+B));
 const cs=s=>f.contentWindow.getComputedStyle(q(s));
 show('open from link: '+!!pop()+' | page visible behind: '+cs('.app').visibility+' | title: '+q('#chatTitle').textContent);
 show('mine text contrast '+ratio(cs('.chat-msg.mine p').color,cs('.chat-msg.mine').backgroundColor)+' time '+ratio(cs('.chat-msg.mine .chat-meta').color,cs('.chat-msg.mine').backgroundColor)+' theirs '+ratio(cs('.chat-msg:not(.mine) p').color,cs('.chat-msg:not(.mine)').backgroundColor)+' title '+cs('#chatTitle').color+' font '+cs('.chat-msg p').fontFamily.slice(0,20));
 const r=q('.chat-window').getBoundingClientRect(),n=q('.chat-name').getBoundingClientRect();show('window '+[r.left,r.top,r.width,r.height].map(Math.round)+' name width '+Math.round(n.width)+' sideways overflow '+(q('.chat-window').scrollWidth>q('.chat-window').clientWidth));
 tap(q('.chat-msg p'));show('tap inside keeps it: '+!!pop());
 tap(pop());await w(100);show('tap outside closes: '+!pop()+' | page scroll free: '+cs('body').overflow+' | list did not open: '+!q('#activityPanel'));
 tap(q('.azure-messages'));await w(900);show('messages button opens list: '+q('#activityPanel [aria-selected=true]')?.textContent+' rows '+d().querySelectorAll('#activityPanel .chat-thread').length+' | badges bell '+q('.azure-bell [data-notice-count]').textContent+' messages '+q('.azure-messages .top-count').textContent);
 for(const [k,re] of [['used','حذاء'],['store','مراسلة (?!سائق)'],['driver','سائق']]){if(!q('#activityPanel')){tap(q('.azure-messages'));await w(900)}
  const b=[...d().querySelectorAll('#activityPanel .chat-thread')].find(x=>new RegExp(re).test(x.textContent));if(!b){show(k+' NOT IN LIST');continue}tap(b);await w(900);show(k+' opens: '+q('#chatTitle')?.textContent+' | msgs '+d().querySelectorAll('.chat-msg').length+' names '+[...d().querySelectorAll('.chat-msg small')].map(x=>x.textContent)+' quick '+d().querySelectorAll('.chat-quick button').length+' panel gone '+!q('#activityPanel'));
  if(k==='used'){f.contentWindow.history.back();await w(1200);show(' phone back returns to list: '+(!pop()&&!!q('#activityPanel')))}else{tap(q('[data-chat-close]'));await w(200);show(' x closes: '+!pop()+' list stays closed: '+!q('#activityPanel'))}}
 // over an item's page
 f.contentWindow.document.querySelector('[data-a=usedOpen][data-v="'+id('f',2)+'"]').click();await w(700);show('item page open: '+q('#sheet h2')?.textContent);
 q('#sheet .chat-open').click();await w(900);show('chat over item: '+!!pop()+' item still there: '+!q('#shade').hidden);
 q('.chat-quick button').click();await w(900);show('quick reply sent: '+[...d().querySelectorAll('.chat-msg.mine p')].at(-1).textContent);
 q('#chatInput').value='تجربة إرسال';q('#chatForm button').click();await w(900);show('typed sent: '+[...d().querySelectorAll('.chat-msg.mine p')].at(-1).textContent+' field empty: '+!q('#chatInput').value+' at end: '+(q('#chatLog').scrollHeight-q('#chatLog').scrollTop-q('#chatLog').clientHeight<5));
 q('[data-chat-menu]').click();show('menu: '+[...d().querySelectorAll('.chat-tools button')].filter(b=>!b.hidden).map(b=>b.textContent));
 q('[data-chat-tool=block]').click();await w(200);show('confirm above: '+(+f.contentWindow.getComputedStyle(q('.confirm-modal')).zIndex>+f.contentWindow.getComputedStyle(pop()).zIndex));q('.confirm-ok').click();await w(700);show('blocked: form hidden '+q('#chatForm').hidden+' quick hidden '+q('.chat-quick').hidden+' note '+q('#chatClosed').textContent+' button '+q('[data-chat-tool=block]').textContent);
 q('[data-chat-menu]').click();q('[data-chat-tool=block]').click();await w(700);show('unblocked: form shown '+!q('#chatForm').hidden);
 pop().style.setProperty('--chat-height','380px');await w(100);const i=q('#chatForm').getBoundingClientRect();show('keyboard (380 free): form bottom '+Math.round(i.bottom)+' log height '+Math.round(q('#chatLog').getBoundingClientRect().height));
 f.contentWindow.history.back();await w(500);show('phone back from item chat: chat closed '+!pop()+' item still open '+!q('#shade').hidden);
 q('#sheet .chat-open').click();await w(500);q('[data-chat-menu]').click();q('[data-chat-tool=report]').click();await w(300);show('report: chat closed '+!pop()+' form '+!!q('#reportForm'));
 q('#sheet [data-a=back]').click();await w(300);q('#sheet .chat-open')&&q('#sheet .chat-open').click();await w(500);q('.chat-window').dispatchEvent(new (f.contentWindow.KeyboardEvent)('keydown',{key:'Escape',bubbles:true}));show('escape closes: '+!pop());
 await go('seller');show('seller: customer button hidden '+!(q('.azure-messages')?.offsetParent)+' | seller messages icon '+!!q('.sw-sitebar [data-v=messages]'));q('.sw-sitebar [data-v=messages]').click();await w(900);const st=[...d().querySelectorAll('[data-a=chatOpen]')];show(' seller threads '+st.length);if(st[0]){st[0].click();await w(800);show(' opens '+q('#chatTitle')?.textContent+' quick '+q('.chat-quick button')?.textContent);tap(pop());show(' tap outside closes '+!pop())}
 await go('driver');show('driver: customer button hidden '+!(q('.azure-messages')?.offsetParent)+' bell '+!!q('#activityBell'));const dr=q('[data-a=chatOpen]');if(dr){dr.click();await w(800);show(' opens '+q('#chatTitle')?.textContent+' quick '+q('.chat-quick button')?.textContent)}else show(' no chat button on this page');
 show('DONE')})().catch(e=>show('ERR '+e.stack));
