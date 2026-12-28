const w=ms=>new Promise(r=>setTimeout(r,ms)),P=new URLSearchParams(location.search),old=P.get('old');
const text=P.get('t')||'تم تحديث الصفحة',opt=JSON.parse(P.get('o')||'{}');
async function go(id,base){const f=document.getElementById(id);f.src=base+'preview.html?role='+(P.get('role')||'buyer');f.style.height=(P.get('h')||440)+'px';const win=()=>f.contentWindow,q=s=>f.contentDocument?.querySelector(s);
 for(let i=0;i<80&&!win()?.SouqToast;i++)await w(200);await w(1500);
 await w(2500);
 const st=f.contentDocument.createElement('style');st.textContent='*{scrollbar-width:none!important}#previewToolbar{display:none!important}';f.contentDocument.head.append(st);
 const o={...opt,ms:9e6};if(P.has('act')){o.action={label:'عرضها',run(){}}}win().SouqToast(text,o);await w(900);
 const r=q('#toast').getBoundingClientRect();if(P.has('v'))document.getElementById('out').textContent+=id+' '+Math.round(r.width)+'x'+Math.round(r.height)+' top '+Math.round(r.top)+' left '+Math.round(r.left)+'\n';}
go('a',old?'../'+old+'/':'./').then(()=>go('b','./')).then(()=>{document.title='READY'});
