/* An installed app is rarely closed: the phone keeps it and brings back the page that was open, so a page can
 * stay days old. This compares the version written in the page (site-build, put there by the build) with the one
 * on the site, and loads the new one by itself at a quiet moment: on opening, on coming back to the app, or after
 * two minutes without a touch. Never while something is open, being typed, being picked or being saved.
 * Shared by the market and the administration. */
const NUMBER=/souq-shatra-design-v(\d+)/,TRIED='souq-fresh-tried',AGAIN=10*60e3,QUIET=2*60e3,PICKING=3*60e3;
export const OPEN='#shade:not([hidden]),.confirm-modal,#chatPop,#activityPanel,dialog[open],.hold-layer,input:focus,textarea:focus,select:focus';
const number=text=>Number(NUMBER.exec(text||'')?.[1]||0);

export function createFreshVersion({busy=()=>false,save=()=>{},env=globalThis}={}){
 const doc=env.document,now=()=>env.Date.now(),mine=number(doc.querySelector('meta[name="site-build"]')?.content);
 const typed=new Set(),opened=now();let waiting=0,touched=opened,picking=0,asking=null;
 // The question in the address keeps an older saved copy of sw.js from answering in place of the site.
 async function live(){try{const r=await env.fetch('./sw.js?now='+now(),{cache:'no-store'});return r.ok?number(await r.text()):0}catch{return 0}}
 async function newer(){
  asking||=live().finally(()=>{asking=null});const there=await asking;
  if(mine&&there>mine){waiting=there;env.navigator.serviceWorker?.getRegistration?.().then(r=>r?.update()).catch(()=>{})}
  return !!waiting;
 }
 // Words, ticks and chosen photos still on the page. A search is only a question, so it does not count.
 const filled=()=>[...typed].some(el=>{if(!el.isConnected){typed.delete(el);return false}return el.type!=='search'&&(['checkbox','radio','file'].includes(el.type)||!!el.value)});
 const blocked=()=>!!doc.querySelector(OPEN)||filled()||now()-picking<PICKING||busy();
 // The same version is tried once in ten minutes: a phone that keeps getting the old page must not reload forever.
 function tried(){try{const t=JSON.parse(env.sessionStorage.getItem(TRIED)||'null');return t?.v===waiting&&now()-t.at<AGAIN}catch{return false}}
 function load(){try{env.sessionStorage.setItem(TRIED,JSON.stringify({v:waiting,at:now()}))}catch{}save();env.location.reload()}
 async function attempt(){if(await newer()&&!blocked()&&!tried()){load();return true}return false}
 function watch(){
  const note=e=>{touched=now();const el=e.target;if(e.type==='click'&&el?.type==='file')picking=now();if(e.type==='change'&&el?.type==='file')picking=0;if((e.type==='input'||e.type==='change')&&el?.matches?.('input,textarea,select'))typed.add(el)};
  for(const type of ['pointerdown','keydown','scroll','click','input','change'])doc.addEventListener(type,note,{capture:true,passive:true});
  doc.addEventListener('visibilitychange',()=>{if(doc.visibilityState==='visible')attempt()});
  env.setTimeout(async()=>{if(await newer()&&now()-opened<15e3&&!blocked()&&!tried())load()},1500);
  env.setInterval(()=>{if(doc.visibilityState==='visible'&&now()-touched>QUIET)attempt()},5*60e3);
 }
 return {newer,load,attempt,watch,blocked};
}

// The saved copies that make the app open fast. A page whose own code arrives after it has loaded still gets them.
export function keepSavedCopies(env=globalThis){
 if(!env.navigator?.serviceWorker||!env.location.protocol.startsWith('http'))return;
 const start=()=>env.navigator.serviceWorker.register('./sw.js?v=185',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});
 if(env.document.readyState==='complete')start();else env.addEventListener('load',start,{once:true});
}
