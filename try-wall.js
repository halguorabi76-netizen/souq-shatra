const w=ms=>new Promise(r=>setTimeout(r,ms)),set=new URLSearchParams(location.search).get('set')||'1';
const open=async(title,src,sel)=>{const b=document.createElement('div');b.append(title);const f=document.createElement('iframe');b.append(f);document.body.append(b);f.src=src;const q=s=>f.contentDocument?.querySelector(s);for(let i=0;i<200&&!q(sel);i++)await w(200);if(!q(sel))throw Error('missing '+sel+' in '+title);const st=f.contentDocument.createElement('style');st.textContent='*{scrollbar-width:none!important}';f.contentDocument.head.append(st);await w(1500);return {f,q,d:f.contentDocument,w:f.contentWindow}};
document.body.setAttribute('aria-hidden','true');
const P='try-index.html?as=';
(async()=>{
 const y=(o,s,off=90)=>{const e=o.q(s);if(e)o.w.scrollTo(0,o.w.scrollY+e.getBoundingClientRect().top-off)};
 const a=await open('الزبون: تتبع طلبي',P+'buyer&reset',set==='x'?'body':'.tabs [data-v],.azure-nav button');
 (a.q('.azure-nav [data-v="account"]')||[...a.d.querySelectorAll('nav button')].find(x=>x.textContent.includes('حسابي')))?.click();for(let i=0;i<40&&!a.q('#view [data-a="tab"][data-v="orders"]');i++)await w(200);a.q('#view [data-a="tab"][data-v="orders"]')?.click();for(let i=0;i<40&&!a.q('.oc');i++)await w(200);y(a,set==='2'?'.oc:nth-of-type(3)':'.customer-orders',set==='2'?52:70);
 const b=await open('التاجر: الطلبات',P+'seller','#sellerNav [data-v="chats"]');b.q('#sellerNav [data-v="chats"]').click();await w(700);y(b,set==='2'?'.sw-order-group:nth-of-type(2)':'.sw-order-group',70);
 const c=await open('المندوب',P+'driver','.dw-offers');y(c,'.dw-title',70);
 const d=await open('المندوب: طلبات جديدة',P+'driver','.dw-offers');y(d,'.dw-offers',70);
 await w(1500);const m=[a,b,c,d].map(o=>[...o.d.querySelectorAll('.oc')].map(x=>Math.round(x.getBoundingClientRect().height)).join('/')+(o.d.documentElement.scrollWidth>o.w.innerWidth?' WIDE':''));
 document.body.setAttribute('aria-hidden','true');document.title='READY '+m.join(' | ');
})().catch(e=>document.body.prepend('ERR '+e.stack));
