const w=ms=>new Promise(r=>setTimeout(r,ms));
const open=async(id,src,sel)=>{const f=document.getElementById(id);f.src=src;const q=s=>f.contentDocument?.querySelector(s);for(let i=0;i<150&&!q(sel);i++)await w(200);const st=f.contentDocument.createElement('style');st.textContent='*{scrollbar-width:none!important}';f.contentDocument.head.append(st);await w(1500);return {f,q}};
(async()=>{
 const a=await open('a','try-admin.html?reset','#adminBar [data-v=banners]');a.q('#adminBar [data-v=banners]').click();await w(800);a.q('[data-live-promotion-editor]').click();await w(900);
 a.q('.promo-slot-settings [data-pick="0"]').click();await w(700);const type=async t=>{const i=a.q('#promo-product-search');i.value=t;i.dispatchEvent(new Event('input',{bubbles:true}));await w(900)};
 await type('1507');a.q('.promo-results>button').click();await w(400);a.q('.promo-slot-settings [data-pick="1"]').click();await w(700);await type(new URLSearchParams(location.search).get('q')||'1505');
 const b=await open('b','try-admin.html','#adminBar [data-v=products]');b.q('#adminBar [data-v=products]').click();
 const c=await open('c','try-index.html?as=seller','#view');await w(2500);
 const nav=[...c.f.contentDocument.querySelectorAll('button')].filter(x=>/منتجات|المنتجات/.test(x.textContent));document.title='READY '+nav.map(x=>x.textContent.trim()+':'+(x.dataset.a||x.dataset.s)+':'+x.dataset.v).join(' | ').slice(0,400);
 const go=c.q('[data-v="listings"]')||nav[0];go?.click();await w(1500);document.title+=' DONE';document.body.append(Object.assign(document.createElement('i'),{textContent:'.'}));})();
