try{sessionStorage.removeItem('souq-fresh-tried')}catch{}
const f=document.getElementById('f'),out=[],w=ms=>new Promise(r=>setTimeout(r,ms));f.src='try-admin.html?reset&more';
const W=()=>f.contentWindow,d=()=>f.contentDocument,q=s=>d()?.querySelector(s),say=(t,ok)=>{out.push((ok?'ok   ':'FAIL ')+t);document.getElementById('out').textContent=out.join('\n')};
const title=()=>q('.admin-page-title h1')?.textContent,sheetOpen=()=>!q('#shade').hidden,ready=async()=>{for(let i=0;i<120&&!(q('#adminBar')&&q('.admin-page-title'));i++)await w(100);await w(900)};
const go=async tab=>{const b=d().createElement('button');b.dataset.a='adminTab';b.dataset.v=tab;q('.app').append(b);b.click();b.remove();await w(500)};
// A tap at a point of the page: whatever is really there gets it.
const tap=async(el,fx=.5,fy=.5,move=0)=>{el.scrollIntoView({block:'center'});await w(60);const r=el.getBoundingClientRect(),x=r.left+r.width*fx,y=r.top+r.height*fy,t=d().elementFromPoint(x,y),o={bubbles:true,cancelable:true,view:W(),clientX:x,clientY:y,isPrimary:true,button:0};
 t.dispatchEvent(new (W().PointerEvent)('pointerdown',o));t.dispatchEvent(new (W().PointerEvent)('click',{...o,clientX:x+move}));await w(500);return t};
const back=async()=>{W().history.back();await w(450)};
(async()=>{await ready();
await go('products');let row=q('tr.admin-tap');await tap(row,.5,.95);say('product: empty place opens it, '+q('#sheet h2')?.textContent,sheetOpen());await back();say('back closes it and stays on '+title(),!sheetOpen()&&title()==='المنتجات');
await tap(row=q('tr.admin-tap'),.5,.95,40);say('a moved finger opens nothing',!sheetOpen());
await tap(q('tr.admin-tap td:last-child button'));say('its own button asks its own question only',!!q('.confirm-modal')||sheetOpen()&&!q('.admin-product-view'));q('.confirm-modal')?.remove();q('#shade').hidden=true;
await go('used');row=d().querySelectorAll('.admin-used-live')[0];await tap(row,.7,.2);say('used item opens with photos and counter '+q('.used-gallery-count bdi')?.textContent,sheetOpen()&&!!q('.used-gallery'));
const g=q('.used-gallery');if(g){g.scrollBy({left:-g.clientWidth});await w(700);say('swiped: '+q('.used-gallery-count bdi')?.textContent,q('.used-gallery-count bdi')?.textContent==='2/3')}await back();say('back closes it',!sheetOpen());
const over=[...d().querySelectorAll('.admin-used-live,.admin-used-live button')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=384});say('used rows and buttons inside the screen',over);
await go('sellers');const cards=d().querySelectorAll('.admin-record');cards[2].scrollIntoView();await w(100);const at=W().scrollY;await tap(cards[2],.5,.6);say('account card opens '+q('.admin-profile-head h2')?.textContent,!!q('.admin-back'));await back();say('back to the list at its place '+Math.round(at)+' '+Math.round(W().scrollY),!q('.admin-back')&&W().scrollY>0);
await go('activity');const r=q('.admin-list-filters');say('filters in one row '+r.clientHeight+'px, moves sideways '+(r.scrollWidth>r.clientWidth),r.clientHeight<90);d().querySelectorAll('.admin-list-filters button')[6].click();await w(500);const on=q('.admin-list-filters [aria-pressed=true]').getBoundingClientRect();say('the chosen filter is in view',on.left>=0&&on.right<=384);
await tap(q('.admin-order'),.5,.35);say('order card opens',!!q('.admin-back'));await back();
W().scrollTo(0,150);const mark=()=>W().__mark;W().__mark=1;
const field=d().createElement('input');field.id='tryField';q('.app').append(field);field.value='كلام';field.dispatchEvent(new (W().Event)('input',{bubbles:true}));W().__site=999;
const come=async()=>{d().dispatchEvent(new (W().Event)('visibilitychange'));await w(1200)};await come();say('new version waits while words are written',mark()===1);
field.remove();q('tr,.admin-order');await come();await ready();say('then it loads by itself, back in '+title()+' filter '+q('.admin-list-filters [aria-pressed=true]')?.textContent+' scroll '+Math.round(W().scrollY),mark()!==1&&title()==='الطلبات'&&q('.admin-list-filters [aria-pressed=true]')?.textContent==='المسلّمة');
await go('checks');await back();say('back from an inner section: '+title(),title()==='المزيد');await back();say('then: '+title(),title()==='الرئيسية');await back();say('then a hint: '+q('#toast')?.textContent,/ارجع مرة أخرى/.test(q('#toast')?.textContent)&&!!q('.admin-layout'));
q('#activityBell').click();await w(500);await back();say('back closes the notices',!q('#activityPanel'));
say('page wider than the phone: '+d().documentElement.scrollWidth,d().documentElement.scrollWidth<=384);
out.push('DONE');document.getElementById('out').textContent=out.join('\n');document.title='READY'})().catch(e=>{out.push('ERR '+e.stack);document.getElementById('out').textContent=out.join('\n')});
