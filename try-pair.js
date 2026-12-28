const w=ms=>new Promise(r=>setTimeout(r,ms)),P=new URLSearchParams(location.search);
async function go(id,base){const f=document.getElementById(id);f.src=base+'try-admin.html?reset&more';const q=s=>f.contentDocument?.querySelector(s);for(let i=0;i<100&&!q('#adminBar');i++)await w(150);await w(500);
const st=f.contentDocument.createElement('style');st.textContent='*{scrollbar-width:none!important}';f.contentDocument.head.append(st);
const b=f.contentDocument.createElement('button');b.dataset.a='adminTab';b.dataset.v=P.get('t');q('.app').append(b);b.click();b.remove();await w(900);if(P.get('to'))f.contentWindow.scrollBy({top:q(P.get('to')).getBoundingClientRect().top-90,behavior:'instant'});await w(600)}
go('a','../f672e2ed51ae86f0e7b12e9c1907c48868f28ba5/').then(()=>go('b','./')).then(()=>{document.title='READY'});
