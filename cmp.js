const P=new URLSearchParams(location.search);let W=384;const H=+(P.get('h')||780),roles=(P.get('as')||'buyer,guest,seller,driver,admin').split(','),only=P.get('only'),wait=+(P.get('wait')||450);
const out=document.getElementById('out'),w=ms=>new Promise(r=>setTimeout(r,ms)),log=x=>{out.textContent+=x+'\n'};
let admin=false;const F={},frames=()=>{for(const s of ['old','new']){F[s]?.remove();const f=document.createElement('iframe');f.width=W;f.height=H;document.getElementById('fr').append(f);F[s]=f}};
const norm=(v,s)=>v.replaceAll('/'+s+'/','/X/').replace(/basket-mascot-v\d+\.\w+|figma-shatra-logo-transparent-v\d+\.\w+/g,'PIC');
const nameOf=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).join('.'):'');
const list=s=>[...F[s].contentDocument.body.querySelectorAll('*')].filter(e=>!(e.tagName==='IMG'&&e.closest('.avatar-circle'))&&!/^(SCRIPT|STYLE|LINK|TITLE|TEMPLATE)$/.test(e.tagName));
const still=s=>{for(const a of F[s].contentDocument.getAnimations())try{if(a.transitionProperty)a.finish();else a.cancel()}catch{}};
const go=s=>{for(const a of F[s].contentDocument.getAnimations())try{if(!a.transitionProperty)a.play()}catch{}};
let ok=0,bad=0,seen=new Set(),checked=0;
async function compare(name,left=7){const s0=new Set(seen);still('old');still('new');const a=list('old'),b=list('new');let d=[];const root=s=>F[s].contentDocument.documentElement;
 a.unshift(root('old'),F.old.contentDocument.body);b.unshift(root('new'),F.new.contentDocument.body);
 const n=Math.min(a.length,b.length);let miss='';for(let i=0;i<n;i++)if(nameOf(a[i])!==nameOf(b[i])){miss=`#${i} ${a.slice(i-1,i+3).map(nameOf)} | ${b.slice(i-1,i+3).map(nameOf)}`;break}
 if(!miss)for(let i=0;i<n;i++)for(const ps of [null,'::before','::after']){const x=F.old.contentWindow.getComputedStyle(a[i],ps),y=F.new.contentWindow.getComputedStyle(b[i],ps);if(ps&&x.content==='none'&&y.content==='none')continue;
  if(x.display==='none'&&y.display==='none')continue;if(!ps&&!a[i].getClientRects().length&&!b[i].getClientRects().length)continue;checked++;
  for(let k=0;k<x.length;k++){const p=x[k];if(p.startsWith('--')||/^outline/.test(p))continue;const u=x.getPropertyValue(p),v=y.getPropertyValue(p);if(u!==v&&norm(u,'old')!==norm(v,'new')){const key=nameOf(a[i])+(ps||'')+'|'+p;if(seen.has(key))continue;seen.add(key);d.push(`${nameOf(a[i])}${ps||''} ${p}: ${u.slice(0,80)} => ${v.slice(0,80)}`)}}}
 if((a.length!==b.length||miss||d.length)&&left){seen=s0;await w(900);return compare(name,left-1)}
 if(a.length!==b.length||miss)log(`  ${name}: DOM differs ${a.length}/${b.length} ${miss}`);
 bad+=d.length;if(d.length)log(`DIFF ${name} (${n})`);else ok++;d.slice(0,10).forEach(x=>log('    '+x));if(d.length>10)log('    +'+(d.length-10));}
const both=async(fn,ms=wait)=>{for(const s of ['old','new'])try{fn(F[s].contentDocument,F[s].contentWindow,s)}catch(e){log('  '+s+' ERR '+e.message)}await w(ms)};
const act=(a,v)=>d=>{const b=d.createElement('button');b.dataset.a=a;if(v!==undefined)b.dataset.v=v;b.hidden=true;(d.querySelector('.app')||d.body).append(b);b.click();b.remove()};
const tap=sel=>d=>{const e=d.querySelector(sel);if(!e)throw Error('no '+sel);e.click()};
const ALL={
 buyer:[['home'],['tab:profilePage'],['tab:settings'],['marketSection:materials'],['marketSection:stores'],['tab:usedPage'],['usedKind:all'],['tap','[data-a=usedOpen]'],['close'],['tab:market'],['tap','.azure-home .figma-product-media,.azure-home [data-a=prod]'],['cq:1'],['add'],['close'],['tab:market'],['cart'],['cartPane:orders'],['cartPane:items'],['order'],['tab:market'],['usedSell'],['close'],['usedMineSheet'],['close'],['myAddresses'],['addressNew'],['close'],['notifications'],['close'],['favorites'],['close'],['filters'],['close'],['tab:chats'],['tab:orders'],['customerAsk:d0000000-0000-4000-8000-000000000001|cancel'],['close'],['joinAs:seller'],['close'],['joinAs:driver'],['close'],['editprofile'],['close'],['paymentinfo'],['close'],['deleteAccountAsk'],['close'],['info'],['support'],['storeGroup:all'],['tap','#marketMenuToggle'],['accountMenu'],['visitStore:c0000000-0000-4000-8000-000000000002'],['tab:categories']],
 guest:[['home'],['tab:profilePage'],['enter:buyer'],['close'],['waMode:new'],['waMode:existing'],['waMode:pro'],['close'],['enter:seller'],['close'],['enter:driver'],['close'],['login:m'],['close'],['forgotPassword'],['close'],['cart'],['marketSection:materials'],['tab:usedPage'],['usedSell']],
 seller:[['home'],['tab:orders'],['tab:chats'],['tab:listings'],['pform'],['close'],['tap','[data-a=pform]'],['close'],['tap','[data-a=pdel]'],['tab:more'],['storeEdit'],['close'],['tab:account'],['tab:settings'],['s:customers'],['s:records'],['s:menu'],['s:closeMenu'],['s:share'],['close'],['s:appearance'],['s:preview'],['close'],['s:notifications'],['tab:sales'],['tab:market'],['notifications'],['s:arrange'],['tab:returns'],['tab:stock']],
 driver:[['home'],['tab:orders'],['tab:trips'],['tab:wallet'],['tab:chats'],['tab:account'],['tab:profilePage'],['d:application'],['close'],['sendPayment'],['close'],['notifications'],['close'],['profileDriver']],
 admin:[['home'],...'overview,products,used,orders,sellers,drivers,customers,sections,banner,settings,activity,payments,delivery,reports,rules,stock,categories,notices,invites,audit,stores,approvals,promo'.split(',').map(t=>['adminTab:'+t]),['adminTab:products'],['tap','[data-open]'],['close'],['adminTab:used'],['tap','[data-open]'],['close'],['adminTab:orders'],['tap','[data-open]'],['close'],['notifications'],['op:config'],['close'],['op:admin']]};
async function run(as){admin=as==='admin';frames();const S=ALL[as];const url=s=>admin?`${s}/try-admin.html?reset&more&check`:`${s}/try-index.html?reset${as==='guest'?'':'&as='+as}`;
 const first=admin?'#adminBar':'.figma-product-media,.used-card,.sw-card,.ord,.dw-card,.wa-top';
 // one after the other: both pages share the same saved session
 if(admin)localStorage.setItem('souq-admin-gate','1');
 for(const s of ['old','new']){F[s].src=url(s);for(let i=0;i<60&&!F[s].contentDocument?.querySelector(first);i++)await w(150)}
 for(const s of ['old','new'])F[s].contentWindow.addEventListener('error',e=>log('  '+s+' PAGE ERROR '+e.message));
 for(let i=0;i<80&&['old','new'].some(s=>F[s].contentDocument.body.classList.contains('starting'));i++)await w(150);await w(1800);
 for(const [step,sel] of S){if(only&&!step.includes(only)&&step!=='home')continue;if(step==='tap')await both(tap(sel));else if(step!=='home'){const [k,...v]=step.split(':');if(k==='s'||k==='d'||k==='op')await both(d=>{const b=d.createElement('button');b.dataset[k]=v[0];b.hidden=true;d.querySelector('.app').append(b);b.click();b.remove()});else await both(act(k,v.length?v.join(':'):undefined))}
  await compare(step+(sel?' '+sel.slice(0,30):''))}
 log('done '+as+' w='+W+': same '+ok+', differences '+bad+', boxes checked '+checked);ok=bad=checked=0}
(async()=>{for(const x of (P.get('w')||'384').split(',')){W=+x;for(const r of roles)await run(r)}for(const s of ['old','new'])F[s].remove();log('FINISHED');document.title='READY'})();
