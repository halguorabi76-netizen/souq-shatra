const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms)),pre=document.getElementById('out');
const d=()=>f.contentDocument,q=s=>d()?.querySelector(s),all=s=>[...d().querySelectorAll(s)],say=x=>{out.push(x);pre.textContent=out.join('\n')};
const until=async(t,n=100)=>{for(let i=0;i<n;i++){try{if(t())return true}catch{}await w(100)}return false};
const type=(s,v)=>{const e=q(s);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
const toast=()=>q('#toast')?.textContent.trim(),note=()=>q('#stockNote')?.textContent+(q('#stockNote')?.classList.contains('is-hidden-product')?' [red]':'');
const market=async()=>{f.src='try-index.html?as=buyer';await w(800);await until(()=>q('.market-materials h3,.market-materials .empty'),400);await w(1200);return all('.market-materials h3').map(x=>x.textContent).join(' | ')||q('.market-materials .empty')?.textContent};
const seller=async()=>{f.src='try-index.html?as=seller';await w(800);await until(()=>q('.sw-shell'),200);await w(1200)};
(async()=>{
 f.src='try-index.html?as=seller&reset';await until(()=>q('#sellerNav [data-v="listings"]')&&q('.se-alert,.sw-dashboard'),400);await w(1500);
 say('home alert: '+all('.se-alert').map(x=>x.innerText.replace(/\s+/g,' ')).join(' || '));
 q('#sellerNav [data-v="listings"]').click();await w(700);say('list alert: '+q('.sw-hidden-alert')?.innerText.replace(/\s+/g,' '));
 say('tiles: '+all('.sw-ptile').map(x=>x.innerText.replace(/\s+/g,' ')).join(' || '));
 q('.sw-hidden-alert').click();await w(700);say('after alert: '+all('.sw-product').length+' cards: '+q('.sw-product')?.innerText.replace(/\s+/g,' '));
 q('.sw-product .sw-fill-stock').click();await w(500);say('dialog focus '+(d().activeElement.id)+' value "'+q('#swStockCount').value+'"');type('#swStockCount','4');q('[data-s=saveStock]').click();await w(900);say('toast: '+toast()+' | zero cards now '+all('.sw-product').length);
 // a new product
 q('.sw-fab').click();await until(()=>q('#fs'));await w(500);say('new form: '+q('#fs').value+' / '+note());
 type('#fs','0');say('0: '+note());type('#fs','');say('empty: '+note());type('#fs','3');say('3: '+note());
 type('#fn','ساعة حائط');type('#fpr','12000');q('input[name=productReturnable][value=no]').click();type('#vaRoot',q('#vaRoot').options[1].value);await w(200);say('after section: '+q('#fs').value);
 type('#fs','0');q('[data-a=psave]').click();await until(()=>q('.zero-stock'));say('asked: '+q('.zero-stock')?.innerText.replace(/\s+/g,' ')+' focus '+d().activeElement.id);
 q('.zero-stock .cd-close').click();await w(500);say('closed: saved? '+!!f.contentWindow.__saved+' button "'+q('[data-a=psave]').textContent+'" disabled '+q('[data-a=psave]').disabled);
 q('[data-a=psave]').click();await until(()=>q('.zero-stock'));q('.zero-stock .confirm-ok').click();await w(200);say('empty answer: '+toast()+' still open '+!!q('.zero-stock'));
 q('.zero-stock input').value='6';q('.zero-stock .confirm-ok').click();await until(()=>f.contentWindow.__saved);await w(1200);say('saved stock '+f.contentWindow.__saved.p_product.stock+' toast: '+toast());
 // sold out on purpose
 f.contentWindow.__saved=null;await until(()=>q('.sw-ptile, .sw-product'));q('[data-s=clearProducts]')?.click();const b=all('[data-a=pform]').find(x=>x.dataset.v);b.click();await until(()=>q('#fs'));await w(300);say('edit form: '+q('#fs').value+' / '+note());
 if(!q('input[name=productReturnable]:checked'))q('input[name=productReturnable][value=no]').click();if(!q('#vaRoot').value){type('#vaRoot',q('#vaRoot').options[1].value);await w(200)}
 type('#fs','0');q('[data-a=psave]').click();await until(()=>q('.zero-stock'));q('.zero-stock .confirm-no').click();await until(()=>f.contentWindow.__saved);await w(1200);say('sold out: stock '+f.contentWindow.__saved?.p_product.stock+' toast: '+toast());
 // options
 f.contentWindow.__saved=null;q('.sw-fab').click();await until(()=>q('#fs'));await w(300);type('#fn','حذاء');type('#fpr','25000');q('input[name=productReturnable][value=no]').click();type('#vaRoot',q('#vaRoot').options[1].value);await w(200);
 q('#vaEnabled').click();await w(200);q('[data-ve-axis=color]').click();await w(200);q('[data-ve=addRow]').click();await w(200);
 say('options: base '+q('#veBaseStock').value+' second "'+q('#vstock1')?.value+'" / total '+q('#fs').value+' / '+note());
 all('[data-ve-attribute]').forEach((e,i)=>{e.value=['أسود','أبيض'][i];e.dispatchEvent(new Event('input',{bubbles:true}))});
 q('[data-a=psave]').click();await w(700);say('no quantity: '+toast()+' saved '+!!f.contentWindow.__saved);
 type('#veBaseStock','0');type('#vstock1','0');say('both 0: '+note());q('[data-a=psave]').click();await until(()=>q('.zero-stock'));say('asked: '+q('.zero-stock')?.innerText.replace(/\s+/g,' '));q('.zero-stock .confirm-ok').click();await w(500);type('#vstock1','2');
 say('fixed: '+q('#fs').value+' '+note());q('[data-a=psave]').click();await until(()=>f.contentWindow.__saved);await w(1000);say('saved options '+f.contentWindow.__saved?.p_variants.map(v=>v.label+':'+v.stock)+' toast: '+toast());
 say('wide? '+(d().documentElement.scrollWidth>384));
 say('customer sees: '+await market());
 say('DONE')})().catch(e=>say('ERR '+e.stack));
