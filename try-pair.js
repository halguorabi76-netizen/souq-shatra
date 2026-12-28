const w=ms=>new Promise(r=>setTimeout(r,ms));
async function go(id,base){const f=document.getElementById(id);f.src=base+'try-admin.html?reset';const q=s=>f.contentDocument?.querySelector(s);for(let i=0;i<80&&!q('#adminReports');i++)await w(200);const st=f.contentDocument.createElement('style');st.textContent='*{scrollbar-width:none!important}';f.contentDocument.head.append(st);await w(1200);q('#activityBell').click();await w(1500);}
go('a','../29962ec8bf63065a5816b0ea51f1418ca4e11bd1/').then(()=>go('b','./')).then(()=>{document.title='READY'});
