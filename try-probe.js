window.__errs=[];addEventListener("error",e=>__errs.push("ERR "+e.message));addEventListener("unhandledrejection",e=>__errs.push("REJ "+(e.reason?.message||e.reason)));
(()=>{
const q=location.search,rf=fetch.bind(window);
if(/newver/.test(q)){window.fetch=(u,i)=>/sw\.js/.test(String(u?.url||u))&&!localStorage.probeReloaded?Promise.resolve(new Response("const CACHE='souq-shatra-design-v999'")):rf(u,i);
 if(window.name!=='going'){window.name='going';sessionStorage.clear();localStorage.removeItem('probeLog');localStorage.removeItem('probeReloaded')}const log=JSON.parse(localStorage.probeLog||'[]');log.push({at:Date.now(),kind:'page'});addEventListener('pagehide',()=>{const l=JSON.parse(localStorage.probeLog),p=read();l.push({at:Date.now(),kind:'left',splashShown:!!p&&!p.gone,river:p?.river,name:p?.name});localStorage.probeLog=JSON.stringify(l)});localStorage.probeLog=JSON.stringify(log);if(log.filter(x=>x.kind==='page').length>1)localStorage.probeReloaded=1}
const burn=ms=>{const t=performance.now();while(performance.now()-t<ms);};
// slow: about one fifth of the processor is left, all the time; freeze: one long stop while the river runs.
if(/slow/.test(q)){const go=()=>{burn(80);setTimeout(go,20)};go()}
const S=window.__s={frames:0,jump:{river:0,pin:0,name:0},gaps:0};let prev=null,froze=false;const t0=performance.timeOrigin;
const read=()=>{const sp=document.getElementById('startupSplash');if(!sp)return null;const g=x=>getComputedStyle(sp.querySelector(x));
 const river=1-parseFloat(g('.ss-river').strokeDashoffset)/1200,clip=g('.ss-name').clipPath,mm=/inset\(0(?:px)? 0(?:px)? 0(?:px)? ([\d.]+)%/.exec(clip),name=mm?1-mm[1]/100:/inset\(0(px)?\)/.test(clip)?1:0,pin=sp.classList.contains('play')?parseFloat(g('.ss-pin').opacity):0;
 return {river,name,pin,gone:sp.hidden,leaving:sp.classList.contains('leaving'),play:sp.classList.contains('play')}};
const ch=new MessageChannel();let want=false;
ch.port1.onmessage=()=>{const r=read(),now=Math.round(performance.now());if(r){S.frames++;
 if(r.play&&S.play==null)S.play=now;
 if(prev&&prev.play&&!r.gone)for(const k of ['river','pin','name'])S.jump[k]=Math.max(S.jump[k],+(r[k]-prev[k]).toFixed(2));
 if(/freeze/.test(q)&&!froze&&r.river>.2){froze=true;burn(2000)}
 if(r.river>.999&&S.river==null)S.river=now;if(r.name>.999&&S.name==null)S.name=now;
 if(r.leaving&&S.leave==null){S.leave=now;S.last={river:+r.river.toFixed(2),pin:+r.pin.toFixed(2),name:+r.name.toFixed(2)}}
 if(r.gone&&S.play!=null&&S.gone==null){S.gone=now;S.ready=document.documentElement.dataset.appReady||'no';if(/newver/.test(q)){const l=JSON.parse(localStorage.probeLog);l.push({at:Date.now(),kind:'splash ended',last:S.last});localStorage.probeLog=JSON.stringify(l)}show()}
 prev=r}};
const raf=()=>{ch.port2.postMessage(0);if(S.gone==null)requestAnimationFrame(raf)};requestAnimationFrame(raf);
const show=()=>{if(/bare/.test(q))for(const e of [...document.body.children])if(!/SCRIPT|STYLE/.test(e.tagName)&&e.id!=='startupSplash')e.style.display='none';const d=document.createElement('pre');d.id='probe';d.style.cssText='position:fixed;top:0;left:0;right:0;z-index:999999;background:#000;color:#0f0;font:12px monospace;margin:0;padding:6px;white-space:pre-wrap;direction:ltr;pointer-events:none';d.textContent='PROBE '+JSON.stringify(S)+' errs '+JSON.stringify(__errs)+(/newver/.test(q)?' LOG '+localStorage.probeLog:'');document.body.append(d)};
if(/newver/.test(q)){setTimeout(()=>{if(!document.getElementById('probe'))show()},7000)}
if(/tap/.test(q)){const w=setInterval(()=>{const r=read();if(r?.river>.3){clearInterval(w);const sp=document.getElementById('startupSplash');S.tap=Math.round(performance.now());sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}},20)}
})();
