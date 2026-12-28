if(new URLSearchParams(location.search).has('veh'))for(const f of [b,a])f.src=f.getAttribute('src')+'&veh';
const want=new URLSearchParams(location.search),w=ms=>new Promise(r=>setTimeout(r,ms));
for(const f of [b,a])(async()=>{for(let i=0;i<200;i++){await w(150);const d=f.contentDocument;if(d?.querySelector('.sq-used .used-card')&&d.querySelector('.category-card'))break}await w(4500);
const d=f.contentDocument,W=f.contentWindow,tap=s=>{const e=[...d.querySelectorAll(s)][0];if(e)e.click();return !!e};
const st=d.createElement('style');st.textContent='*{scrollbar-width:none!important}';d.head.append(st);
for(const s of want.getAll('tap')){tap(s);await w(1200)}
const to=want.get('to');if(to){const e=d.querySelector(to);if(e)W.scrollTo(0,e.getBoundingClientRect().top+W.scrollY-(+want.get('off')||120))}
await w(600);out.textContent+=f.id+' ready ';document.title='ready '+out.textContent})();
