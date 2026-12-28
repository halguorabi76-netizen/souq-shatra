const w=ms=>new Promise(r=>setTimeout(r,ms));
async function go(id,base){const f=document.getElementById(id);f.src=base+'try-admin.html?reset';const q=s=>f.contentDocument?.querySelector(s);for(let i=0;i<80&&!q('#adminReports');i++)await w(200);const st=f.contentDocument.createElement('style');st.textContent='*{scrollbar-width:none!important}';f.contentDocument.head.append(st);await w(1200);q('#activityBell').click();await w(1500);}
go('a','../e8089bcb420ccc47e8adf56933a262e7d5642dda/').then(()=>go('b','./')).then(()=>{document.title='READY'});
