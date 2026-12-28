const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms)),pre=document.getElementById('out');
const d=()=>f.contentDocument,q=s=>d()?.querySelector(s),all=s=>[...d().querySelectorAll(s)],say=x=>{out.push(x);pre.textContent=out.join('\n')},txt=s=>all(s).map(e=>e.textContent.trim()).join(' | ');
const until=async(t,n=150)=>{for(let i=0;i<n;i++){try{if(t())return true}catch{}await w(100)}return false},go=async s=>{const e=q(s);if(!e){say('MISSING '+s);return}e.click();await w(900)};
const open=async(role)=>{f.src='try-index.html?reset&veh&as='+role;await w(1000);await until(()=>q('.sq-used .used-card')||q('.sw-shell'));await w(2500)};
(async()=>{try{
 await open('buyer');
 say('home band: '+txt('.sq-used .used-title')+' / '+txt('.sq-used .sq-head p'));
 say('home new: '+txt('#view>.market-materials .figma-product-name'));
 await go('.sq-used .sq-more');say('used page: '+txt('.used-grid .used-title')+' / kinds '+all('.used-kinds').length);
 q('#usedSearch').value='قاعة';q('#usedSearch').dispatchEvent(new Event('input',{bubbles:true}));await w(400);say('used search: '+txt('#usedResults .empty')+' / '+txt('.ls-empty'));
 q('#usedSearch').value='';q('#usedSearch').dispatchEvent(new Event('input',{bubbles:true}));
 await go('.sq-bargain');say('bargain: '+txt('.used-hero h1')+' / '+txt('.used-list-head h2')+' / '+txt('.used-grid .used-title')+' / tile '+txt('.sq-bargain'));
 await go('.sq-bargain');say('back: '+txt('.used-hero h1')+' '+all('.used-grid .used-card').length);
 for(const name of ['الأزياء والإكسسوارات','المركبات','الإلكترونيات','الإطارات والأدوات']){await go('.tabs [data-v=materials]');await go('.directory-category[data-v="'+name+'"]');const n=[...all('section.market-materials>.grid .figma-product-name')].map(e=>e.textContent),u=txt('.shop-used .figma-product-name'),h=txt('.shop-used .used-tag');say(name+': '+txt('[role=status]')+' new['+n+'] shopused['+u+'] tags['+h+'] people['+txt('.used-vehicles .used-title')+'] mark['+txt('.kind-mark')+'] empty['+txt('.rm-empty,.empty')+'] over '+(d().documentElement.scrollWidth>390))}
 const chips=all('.azure-category-children button').map(b=>b.textContent).join(',');say('sections with other: ');
 await go('.tabs [data-v=materials]');for(const name of all('.directory-category').map(b=>b.dataset.v)){await go('.tabs [data-v=materials]');await go('.directory-category[data-v="'+name+'"]');if(/قاعة شحن(?! مست)/.test(txt('.shop-used .figma-product-name')))say(' typed-section item is in: '+name)}
 await go('.tabs [data-v=materials]');await go('.directory-category[data-v="المركبات"]');for(const b of all('.azure-category-children button').map(b=>b.textContent)){all('.azure-category-children button').find(x=>x.textContent===b).click();await w(700);say(' '+b+': new['+txt('section.market-materials>.grid .figma-product-name')+'] shopused['+txt('.shop-used .figma-product-name')+'] people['+txt('.used-vehicles .used-title')+'] empty['+!!q('.rm-empty')+']')}
 const m=q('[data-a=usedVehiclesAll]');if(m){m.click();await w(800);say('vehicles more -> '+txt('.used-hero h1')+' '+all('.used-grid .used-card').length)}
 await go('.tabs [data-v=stores]');await go('[data-a=storeDirectoryMode][data-v=used]');say('stores used: '+txt('.directory-name strong'));await go('.directory-category[data-v=clothing]');say('clothing stores: '+txt('.directory-store strong'));
 const s=q('.directory-store');if(s){s.click();await w(1500);say('store page used tags: '+all('#view .used-tag').length+' of '+all('#view .figma-product-card').length)}
 const W=f.contentWindow;const input=q('#q');input.value='مستعملة';input.dispatchEvent(new Event('input',{bubbles:true}));await w(500);say('suggest: '+txt('#marketSuggestions b'));
 await open('seller');say('seller '+(q('.sw-shell')?'open':'no')+' '+txt('.sw-shell button').slice(0,200));
 let add=all('button').find(b=>/إضافة منتج|أضف منتج|منتج جديد/.test(b.textContent+(b.getAttribute('aria-label')||'')));if(add){add.click();await until(()=>q('#productCondition'),40);const c=q('#productCondition');if(c){say('hint hidden at start '+q('#productUsedHint').hidden);c.value='used';c.dispatchEvent(new Event('change',{bubbles:true}));await w(200);say('hint after used: hidden '+q('#productUsedHint').hidden+' height '+q('#productUsedHint').offsetHeight+' sale hidden '+q('#productSaleBox').hidden)}else say('no form')}else say('no add button');
 say('DONE')}catch(e){say('ERR '+e.stack)}})();
