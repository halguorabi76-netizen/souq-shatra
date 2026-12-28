try{sessionStorage.removeItem('souq-fresh-tried')}catch{}
const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms));f.src='try-index.html?reset&more&as=buyer';
const W=()=>f.contentWindow,d=()=>f.contentDocument,q=s=>d()?.querySelector(s),say=(t,ok)=>{out.push((ok?'ok   ':'FAIL ')+t);document.getElementById('out').textContent=out.join('\n')};
const come=async()=>{d().dispatchEvent(new (W().Event)('visibilitychange'));await w(1500)};
(async()=>{for(let i=0;i<100&&!q('.sq-head');i++)await w(150);await w(2500);say('market opens',!!q('.sq-head'));say('page says its version '+q('meta[name=site-build]')?.content,!!q('meta[name=site-build]'));
W().__mark=1;await come();say('same version: stays',W().__mark===1);
[...d().querySelectorAll('[data-a="tab"][data-v="usedPage"]')][0].click();await w(900);const where=q('#view').dataset.bloomRoute||q('h1')?.textContent;
W().__site=9999;q('#shade').hidden=false;await come();say('open window: waits',W().__mark===1);q('#shade').hidden=true;
await come();for(let i=0;i<60&&!q('.used-list-head,.used-page,.used-hero');i++)await w(150);say('comes back: loaded the new one, still on the used page',W().__mark!==1&&!!q('.used-list-head,.used-page,.used-hero'));
W().__mark=2;W().__site=9999;await come();say('does not repeat',W().__mark===2);out.push('DONE');document.getElementById('out').textContent=out.join('\n');document.title='READY'})().catch(e=>{out.push('ERR '+e.stack);document.getElementById('out').textContent=out.join('\n')});
