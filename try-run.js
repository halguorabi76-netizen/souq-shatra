const w=ms=>new Promise(r=>setTimeout(r,ms)),P=new URLSearchParams(location.search),n=P.get('n')||'1',log=[];
async function go(id,page){const f=document.getElementById(id);f.src=page+'?reset&as=buyer&co='+n;const q=s=>f.contentDocument?.querySelector(s);
 for(let i=0;i<100&&!q('.tabs [data-v=cartPage],[data-a=tab][data-v=cart],[data-v=cartPage]');i++)await w(200);await w(2500);
 q('[data-v=cartPage],[data-a=tab][data-v=cart]').click();await w(1200);log.push(id+' cart '+!!q('[data-a=checkoutAddresses]'));
 q('[data-a=cartPane][data-v=items]')?.click();await w(800);q('[data-a=checkoutAddresses]')?.click();await w(3000);
 const t=q('.buyer-total');log.push(id+' text: '+(t?.parentElement?.innerText||'none').replace(/\n+/g,' | '));t?.scrollIntoView({block:'end'});f.contentWindow.scrollBy(0,140);}
(async()=>{await go('a','try-old.html');await go('b','try-new.html');document.getElementById('out').textContent=log.join('\n');document.title='READY'})().catch(e=>{document.getElementById('out').textContent=log.join('\n')+e.stack;document.title='ERR'});
