const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms)),show=x=>{out.push(x);document.getElementById('out').textContent=out.join('\n')};
const id=(a,n)=>a+'0000000-0000-4000-8000-'+String(n).padStart(12,'0'),B=id('b',4);
const d=()=>f.contentDocument,q=s=>d()?.querySelector(s),pop=()=>q('#chatPop');
const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number),lum=c=>{const a=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]},ratio=(a,b)=>{const x=lum(rgb(a)),y=lum(rgb(b));return ((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(1)};
const tap=(el,x,y)=>{const W=f.contentWindow;for(const t of ['pointerdown','pointerup','click'])el.dispatchEvent(new (t==='click'?W.MouseEvent:W.PointerEvent)(t,{bubbles:true,cancelable:true,clientX:x||1,clientY:y||1}))};
async function go(as,extra=''){f.src='try-chat.html?as='+as+'&reset'+extra;await w(1500);for(let i=0;i<80&&!q('.app .tabs, .sw-nav, .dw-v2');i++)await w(200);await w(2500)}
(async()=>{
 localStorage.setItem('try-block','0');const T=s=>q(s)?.textContent.trim(),all=s=>[...d().querySelectorAll(s)],nt=re=>all('#activityPanel [data-n=notice]').find(x=>re.test(x.textContent));
 const W=()=>f.contentWindow;
 await go('buyer');
 show('BUYER home: chat icons in header '+all('.top [data-a=messages],.azure-messages').length+' | bell '+T('.azure-bell [data-notice-count]'));
 q('.azure-bell').click();await w(900);show(' bell tabs '+all('#activityPanel [role=tab]').length+' | message notice there '+!!nt(/حذاء/));
 nt(/حذاء/).click();await w(1200);show(' notice opens: item '+T('#sheet h2')+' + chat '+T('#chatTitle')+' msgs '+all('.chat-msg').length+' menu '+all('.chat-tools button').map(b=>b.textContent));
 tap(pop());await w(200);show(' tap outside: chat closed '+!pop()+' item still open '+!q('#shade').hidden+' panel '+!!q('#activityPanel'));
 q('#sheet .chat-open').click();await w(700);show(' item button reopens '+!!pop());W().history.back();await w(400);show(' phone back: chat closed '+!pop()+' item open '+!q('#shade').hidden);
 q('#sheet [data-a=back]').click();await w(300);q('.azure-nav [data-v=profilePage], .tabs button:last-child').click();await w(1200);show(' account: chat lists '+all('#chatInbox,.app .chat-thread').length+' | page '+(T('h1')||T('.az-account b')));
 const go2=v=>{const b=d().createElement('button');b.dataset.a='tab';b.dataset.v=v;q('.app').append(b);b.click();b.remove()};
 go2('orders');await w(1500);show(' orders chat buttons: '+all('.customer-orders .chat-open, #view .chat-open').map(b=>b.textContent+' '+b.dataset.v.split(':')[0]+b.dataset.v.split(':')[1].slice(-1)).join(' , '));
 for(const re of [/متجر/,/سائق/]){const b=all('#view .chat-open').find(x=>re.test(x.textContent));if(!b){show('  missing '+re);continue}b.click();await w(700);show('  opens '+T('#chatTitle')+' '+T('.chat-name p')+' msgs '+all('.chat-msg').length);tap(pop());await w(150)}
 await go('owner');show('OWNER bell '+T('.azure-bell [data-notice-count]')+' header chat icons '+all('.azure-messages').length);
 q('.azure-bell').click();await w(900);nt(/أم حسين/).click();await w(1200);show(' notice opens item '+T('#sheet h2')+' + chat '+T('#chatTitle')+' / '+T('.chat-name p')+' msgs '+all('.chat-msg').length);
 tap(pop());await w(900);show(' item lists buyers: '+all('#itemChats .chat-thread').map(x=>x.textContent.trim()+(x.classList.contains('is-unread')?' *':'')).join(' | '));
 all('#itemChats .chat-thread')[1].click();await w(800);show(' second buyer opens: '+T('.chat-name p')+' msgs '+all('.chat-msg').length+' quick '+T('.chat-quick button'));q('[data-chat-close]').click();await w(200);
 q('#sheet [data-a=back]').click();await w(300);q('.tabs button:last-child').click();await w(1200);show(' my items: '+all('.used-mine-open').map(x=>x.textContent)+' | chat lists in account '+all('#chatInbox,.app .chat-thread').length);
 all('.used-mine-open').find(x=>/مروحة/.test(x.textContent)).click();await w(1200);show(' sold item: '+T('#sheet h2')+' buyers '+all('#itemChats .chat-thread').map(x=>x.textContent.trim()));
 await go('seller');q('.sw-sitebar [data-v=messages]').click();await w(900);show('SELLER list '+all('[data-a=chatOpen]').length);
 await go('driver');q('#activityBell').click();await w(900);const tab=all('#activityPanel [role=tab]');tab[1]?.click();await w(700);show('DRIVER tabs '+tab.length+' threads '+all('#activityPanel .chat-thread').length);all('#activityPanel .chat-thread')[0]?.click();await w(700);show(' opens '+T('#chatTitle'));W().history.back();await w(900);show(' back to list '+!!q('#activityPanel'));
 show('DONE')})().catch(e=>show('ERR '+e.stack+'\nDONE'));
