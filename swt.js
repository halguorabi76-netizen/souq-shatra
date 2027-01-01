const o=document.getElementById('o'),log=x=>o.textContent+=x+'\n',w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{try{localStorage.clear();for(const r of await navigator.serviceWorker.getRegistrations())await r.unregister();for(const k of await caches.keys())await caches.delete(k);
for(const s of ['old','new']){const t=performance.now(),r=await navigator.serviceWorker.register(s+'/sw.js',{scope:s+'/'});const sw=r.installing||r.waiting||r.active;
 for(let i=0;i<300&&sw.state!=='activated'&&sw.state!=='redundant';i++)await w(100);
 const size=async()=>{let n=0,b=0;for(const k of await caches.keys()){const c=await caches.open(k);for(const q of await c.keys()){const x=await c.match(q);n++;b+=(await x.arrayBuffer()).byteLength}}return n+' files, '+Math.round(b/1024)+' KB'};
 log(s+': '+sw.state+' after '+Math.round(performance.now()-t)+' ms, saved '+await size());
 if(s==='new'){const f=document.createElement('iframe');document.body.append(f);f.src='new/admin.html';await w(6000);log('after opening the administration: '+await size());const c=await caches.open((await caches.keys())[0]);log('admin page kept '+!!await c.match(new URL('new/admin.html',location.href).href)+', admin-app kept '+(await c.keys()).some(q=>/admin-app/.test(q.url)));f.remove()}
 await r.unregister();for(const k of await caches.keys())await caches.delete(k)}
}catch(e){log('ERR '+e.message)}log('FINISHED')})();
