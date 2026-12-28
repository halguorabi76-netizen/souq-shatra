const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms));f.src='try-admin.html?reset';
(async()=>{const d=()=>f.contentDocument,q=s=>d()?.querySelector(s);
for(let i=0;i<80&&!q('#adminReports');i++)await w(200);await w(1500);
const badge=()=>{const b=q('#activityBell [data-notice-count]');return b?.hidden?'hidden':b?.textContent};
out.push('badge before '+badge());q('#activityBell').click();out.push('badge right after tap '+badge());await w(1000);out.push('badge 1s '+badge()+' new cards '+d().querySelectorAll('.ac-card.is-new').length+' label '+q('.ac-unread-label')?.textContent);
const n=d().querySelectorAll('.ac-notice').length;q('#activityShade').click();await w(200);out.push('shade closes: '+!q('#activityPanel')+' scroll free '+(f.contentWindow.getComputedStyle(d().body).overflow));
for(let i=0;i<n;i++){q('#adminBar [data-v=products]').click();await w(100);q('#activityBell').click();await w(500);const c=d().querySelectorAll('.ac-notice')[i],t=c.querySelector('b').textContent;const toast=q('#toast');toast.hidden=true;c.click();await w(1700);
 out.push(i+' '+t+' => title:'+(q('.admin-page-title h1')?.textContent)+' | panel h2:'+(q('.admin-main .admin-panel h2')?.textContent)+' | sheet:'+(q('#shade').hidden?'-':q('#sheet h2')?.textContent)+' | target:'+(q('.is-target')?.dataset.place||'-')+(q('.is-target')?' top '+Math.round(q('.is-target').getBoundingClientRect().top):'')+' | toast:'+(toast.hidden?'-':toast.textContent)+' | panel open:'+!!q('#activityPanel'));
 if(!q('#shade').hidden)q('#sheet [data-a=close]')?.click();await w(200);document.getElementById('out').textContent=out.join('\n');}
document.getElementById('out').textContent=out.join('\n')+'\nDONE'})().catch(e=>{document.getElementById('out').textContent=out.join('\n')+'\nERR '+e.stack});
