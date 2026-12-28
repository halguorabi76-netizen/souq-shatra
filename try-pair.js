if(new URLSearchParams(location.search).has('veh'))for(const f of [b,a])f.src=f.getAttribute('src')+'&veh';
const want=new URLSearchParams(location.search),w=ms=>new Promise(r=>setTimeout(r,ms));
for(const f of [b,a])(async()=>{const hide=setInterval(()=>{const h=f.contentDocument?.head;if(h&&!h.querySelector('#nosb'))h.insertAdjacentHTML('beforeend','<style id="nosb">*{scrollbar-width:none!important}</style>')},50);for(let i=0;i<200;i++){await w(150);const d=f.contentDocument;if(d?.querySelector('.sq-used .used-card')&&d.querySelector('.category-card'))break}
const d=f.contentDocument,W=f.contentWindow,tap=s=>{const e=[...d.querySelectorAll(s)][0];if(e)e.click();return !!e};
const st=d.createElement('style');st.textContent='*{scrollbar-width:none!important}';d.head.append(st);
tap('.tabs [data-v=market]');await w(4500);for(const s of want.getAll('tap')){tap(s);await w(1200)}
const to=want.get('to');if(to){const e=d.querySelector(to);if(e)W.scrollTo(0,e.getBoundingClientRect().top+W.scrollY-(+want.get('off')||120))}
if(want.get('y'))W.scrollTo(0,+want.get('y'));await w(1800);out.textContent+=f.id+' ready ';document.title='ready '+out.textContent})();
