// One administration entry point. Preview mode never loads the production client.
export const PUBLIC_SITE='https://halguorabi76-netizen.github.io/souq-shatra/';
export function adminHubHeader(){
 const out='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>';
 return `<a href="admin.html" class="admin-brand admin-wordmark" aria-label="سوق الشطرة، الإدارة"><span class="admin-mark"><small>سوق</small><b>الشطرة</b></span><span class="admin-role-chip">الإدارة</span></a><nav aria-label="الإدارة"><a class="admin-site-link" href="${PUBLIC_SITE}" target="_blank" rel="noopener" aria-label="فتح الموقع" title="فتح الموقع"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10h16l-1.5-5h-13zM5 10v9h14v-9M9 19v-5h6v5"/></svg></a><button class="admin-icon-btn" data-a="out" hidden aria-label="تسجيل الخروج" title="تسجيل الخروج">${out}</button></nav>`;
}
// The private door: the page shows only the logo and «منطقة خاصة». Three taps on the logo
// (the agreed secret) open it, and this device remembers it. Real protection stays on the server:
// without an admin account the database still refuses every admin request.
const ADMIN_GATE='souq-admin-gate';
function adminGate(){
 try{if(localStorage.getItem(ADMIN_GATE)==='1')return Promise.resolve()}catch{}
 return new Promise(resolve=>{
  document.body.classList.add('admin-gated');document.body.classList.remove('starting');
  const loading=document.getElementById('loading');if(loading)loading.hidden=true;
  const gate=document.createElement('main');gate.id='adminGate';
  gate.innerHTML='<button type="button" class="gate-mark" aria-label="سوق الشطرة"><small>سوق</small><b>الشطرة</b></button><p>منطقة خاصة</p>';
  document.body.append(gate);
  const mark=gate.querySelector('.gate-mark');let taps=0,timer=0;
  mark.addEventListener('click',()=>{
   taps++;clearTimeout(timer);timer=setTimeout(()=>{taps=0},1200);
   mark.classList.remove('tap');void mark.offsetWidth;mark.classList.add('tap');
   if(taps<3)return;
   try{localStorage.setItem(ADMIN_GATE,'1')}catch{}
   gate.remove();document.body.classList.remove('admin-gated');resolve();
  });
 });
}
export async function bootAdminHub(){
 const params=new URLSearchParams(location.search);
 // The preview now lives on its own page. Old saved links keep working by going there.
 if(params.get('section')==='preview'){params.delete('section');const url=new URL('preview/',location.href);url.search=params.toString();location.replace(url.href);return;}
 document.body.classList.add('admin-portal');
 await adminGate();
 const header=document.createElement('header');header.id='adminTop';header.innerHTML=adminHubHeader();document.getElementById('view').before(header);
 // The sections bar sticks right under the top bar, whatever height the top bar wraps to.
 const fit=()=>document.body.style.setProperty('--ad-top',Math.ceil(header.getBoundingClientRect().height)+'px');fit();if(typeof ResizeObserver==='function')new ResizeObserver(fit).observe(header);
 {
  // Light only: the administration has no night mode.
  const root=document.documentElement;
  window.SouqTheme?.set('light',false);
  root.setAttribute('data-tech-azure','');
  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';stylesheet.href='tech-azure.css?v=6';
  const ready=new Promise(resolve=>{stylesheet.onload=resolve;stylesheet.onerror=resolve;});
  document.head.append(stylesheet);
  const [{mountAzureBloom}]=await Promise.all([import('./azure-bloom.js?v=10'),ready]);
  mountAzureBloom();
 }
 await import('./admin-app.js?v=239');
}
