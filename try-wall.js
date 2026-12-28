const w=ms=>new Promise(r=>setTimeout(r,ms)),set=new URLSearchParams(location.search).get('set')||'1';
const open=async(title,src,sel)=>{const b=document.createElement('div');b.append(title);const f=document.createElement('iframe');b.append(f);document.body.append(b);f.src=src;const q=s=>f.contentDocument?.querySelector(s);for(let i=0;i<200&&!q(sel);i++)await w(200);const st=f.contentDocument.createElement('style');st.textContent='*{scrollbar-width:none!important}';f.contentDocument.head.append(st);await w(1800);return {f,q,d:f.contentDocument}};
const S='try-index.html?as=seller',N='#sellerNav [data-v="listings"]',B='try-index.html?as=buyer';
const type=(o,s,v)=>{const e=o.q(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
const form=async o=>{o.q('.sw-fab').click();await w(900);type(o,'#fn','ساعة حائط');type(o,'#fpr','12000');o.q('input[name=productReturnable][value=no]').click();type(o,'#vaRoot',o.q('#vaRoot').options[1].value);await w(300)};
(async()=>{
 if(set==='1'){
  const a=await open('منتجات البائع',S+'&reset',N);a.q(N).click();await w(900);a.q('.sw-shell').ownerDocument.defaultView.scrollTo(0,150);await w(900);
  const b=await open('خانة الكمية',S,N);await form(b);type(b,'#fs','0');b.q('#fs').scrollIntoView({block:'center'});await w(300);
  const c=await open('عند الحفظ بكمية صفر',S,N);await form(c);type(c,'#fs','0');c.q('#fs').scrollIntoView({block:'center'});c.q('[data-a=psave]').click();await w(900);c.d.activeElement.blur();
 }else if(set==='2'){
  const a=await open('home',S+'&reset',N);await w(500);
  const b=await open('stock',S,N);b.q(N).click();await w(700);b.q('.sw-hidden-alert').click();await w(900);
  const c=await open('dialog',S,N);c.q(N).click();await w(700);c.q('.sw-fill-stock').click();await w(700);
  const d=await open('auto',S,N);await form(d);d.q('#fs').scrollIntoView({block:'center'});
 }else{
  const a=await open('admin','try-admin.html?reset','#adminBar [data-v=products]');a.q('#adminBar [data-v=products]').click();await w(900);
  const k='try-zero-1',db=JSON.parse(localStorage.getItem(k));db.products.forEach(p=>p.stock=0);localStorage.setItem(k,JSON.stringify(db));
  const b=await open('home',B,'.market-materials .empty');b.q('.market-materials').scrollIntoView({block:'center'});
  const c=await open('all',B,'.market-materials .empty');c.q('.market-materials [data-v=materials]').click();await w(900);
  const d=await open('store',B,'.market-materials .empty');d.q('[data-a=visitStore],[data-a=storeFrom]')?.click();await w(900);
 }
 document.body.append(Object.assign(document.createElement('i'),{textContent:'READY',style:'position:absolute;top:0;left:0;font-size:8px;color:#fff'}));
})().catch(e=>document.body.prepend('ERR '+e.stack));
