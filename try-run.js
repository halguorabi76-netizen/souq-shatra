const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms)),pre=document.getElementById('out');f.src='try-admin.html?reset';
const d=()=>f.contentDocument,q=s=>d()?.querySelector(s),all=s=>[...d().querySelectorAll(s)],say=x=>{out.push(x);pre.textContent=out.join('\n')};
const until=async(t,n=100)=>{for(let i=0;i<n;i++){if(t())return true;await w(100)}return false};
(async()=>{
 say('admin '+await until(()=>q('#adminBar [data-v=products]'),200));await w(1500);
 q('#adminBar [data-v=products]').click();await w(1500);say('list first '+q('.admin-table-wrap tbody tr small')?.textContent+' rows '+all('.admin-table-wrap tbody tr').length);
 q('#adminBar [data-v=banners]').click();await until(()=>q('[data-live-promotion-editor]'));f.contentWindow.__sent=[];
 q('[data-live-promotion-editor]').click();await until(()=>q('.promo-editor[open]'));await w(500);
 q('.promo-slot-settings [data-pick="0"]').click();await w(700);
 const rows=()=>all('.promo-results>button').map(b=>b.querySelector('b').textContent+'|'+b.querySelector('.promo-code')?.textContent+'|'+b.querySelector('small').textContent);
 const input=q('#promo-product-search');say('open: '+q('.promo-results p')?.textContent+' '+rows().length+' focus '+(d().activeElement===input));
 for(const t of ['1500','١٥٠٠','رمز 1500','حقيبه يد ابيض','معرض البيت غلايه','معرض البيت','99999','الاناقه غلايه','قاعة شحن','a),or(']){const t0=performance.now();input.value=t;input.dispatchEvent(new Event('input',{bubbles:true}));await w(40);await until(()=>q('.promo-results').getAttribute('aria-busy')==='false');say(t+' => '+q('.promo-results p')?.textContent+' n='+rows().length+' | '+rows().slice(0,2).join(' ; ')+' '+Math.round(performance.now()-t0)+'ms')}
 // quick typing: only the last search counts
 for(const t of ['1','15','150','1502']){input.value=t;input.dispatchEvent(new Event('input',{bubbles:true}));await w(60)}await w(900);say('typed fast => '+rows()[0]);
 q('.promo-results>button').click();await w(400);say('slot 1: '+q('.promo-slot-settings span').textContent+' picker closed '+q('.promo-picker').hidden+' picture '+!!q('.promo-editor-stage .promo-product img'));
 q('.promo-slot-settings [data-pick="1"]').click();await w(700);input.value='1507';input.dispatchEvent(new Event('input',{bubbles:true}));await w(900);q('.promo-results>button').click();await w(300);
 q('[data-editor=publish]').click();await w(700);say('publish: '+q('.promo-editor header p').textContent);
 const sent=f.contentWindow.__sent;say('requests '+sent.length+', most rows '+Math.max(...sent.map(s=>+s.split('-> ')[1])));
 const st=d().createElement('style');st.textContent='*{scrollbar-width:none!important}';d().head.append(st);await w(200);say('overflow x '+(q('.promo-editor').scrollWidth>q('.promo-editor').clientWidth));
 // open again after a reload: the products on the banner still have their names
 f.src='try-admin.html';await w(800);await until(()=>q('#adminBar [data-v=banners]'),200);await w(1200);q('#adminBar [data-v=banners]').click();await until(()=>q('[data-live-promotion-editor]'));q('[data-live-promotion-editor]').click();await w(1500);say('again: '+all('.promo-slot-settings span').slice(0,2).map(x=>x.textContent).join(' ; '));
 q('[data-editor=close]').click();
 say('DONE')})().catch(e=>say('ERR '+e.stack));
