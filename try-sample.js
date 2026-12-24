/* Throwaway: shows one banner sample on the real home page, with invented products. */
(()=>{const n=new URLSearchParams(location.search).get('n')||'1',I='try-img/c-';
const K='try-db-7',id=x=>'a0000000-0000-4000-8000-'+String(x).padStart(12,'0');
const P={phone:[21,'هاتف وسماعات',285000],kettle:[22,'غلاية ماء',18000],shoes:[23,'حذاء جلد',35000],shirt:[24,'قميص رجالي',15000],drill:[25,'دريل شحن',65000],blocks:[26,'مكعبات أطفال',12000]};
let db=JSON.parse(localStorage.getItem(K));
db.products=db.products.filter(p=>!/^c-/.test(p.image_path));for(const [k,[i,name,price]] of Object.entries(P))db.products.push({...db.products[0],id:id(i),name,price,compare_at_price:null,image_path:'c-'+k+'.png'});
const slot=k=>({id:id(P[k][0]),visible:true});
db.azure_promotion_config=n==='1'?[{id:1,slides:[{title:'كل اللي تحتاجه بمكان واحد',description:'اكتشف منتجات ومتاجر الشطرة',cta:'تسوق الآن',palette:'lavender',size:17,x:0,y:0,enabled:true,slots:['phone','kettle','shirt','shoes'].map(slot)},{enabled:false},{enabled:false}]}]:[];
localStorage.setItem(K,JSON.stringify(db));
if(n==='1')return;
const item=(k,w,extra='')=>`<figure class="s-item i-${k}" style="--w:${w}"><img src="${I+k}.png" alt="">${extra}</figure>`;
const tag=k=>`<span class="s-tag">${P[k][2].toLocaleString('en')} <small>د.ع</small></span>`;
const plank='<i class="s-plank"></i>';
const copy=(t,d)=>`<div class="s-copy"><h2>${t}</h2><p>${d}</p><span class="s-cta">تسوق الآن</span></div>`;
const S={
 '2':`<div class="s s2" data-c="turquoise"><div class="s-shelves"><div class="s-row">${item('kettle',40)}${item('blocks',46)}</div>${plank}<div class="s-row s-low">${item('shoes',74)}</div>${plank}</div>${copy('تسوّق براحتك','اختيارات متنوعة وأسعار تناسبك')}</div>`,
 '2b':`<div class="s s2 s-swap" data-c="lavender"><div class="s-shelves"><div class="s-row">${item('phone',43)}${item('drill',40)}</div>${plank}<div class="s-row s-low">${item('shirt',70)}</div>${plank}</div>${copy('كل اللي تحتاجه بمكان واحد','اكتشف منتجات ومتاجر الشطرة')}</div>`,
 '3':`<div class="s s3" data-c="orange">${copy('عروض تستاهل تشوفها','اكتشف أحدث العروض والمنتجات')}<div class="s-shelves"><div class="s-row">${item('phone',27)}${item('shoes',35)}${item('kettle',25)}</div>${plank}</div></div>`,
 '4':`<div class="s s4" data-c="blue"><div class="s-sign">${copy('كل اللي تحتاجه بمكان واحد','اكتشف منتجات ومتاجر الشطرة')}</div><div class="s-case">${['drill','shirt','kettle'].map((k,i)=>`<div class="s-cell">${item(k,[72,86,66][i])}${tag(k)}</div>`).join('')}</div></div>`};
const css=`
.preview-promotion{display:none!important}
.s-wrap{width:calc(100% - 24px);margin:10px auto 18px}
.s{position:relative;isolation:isolate;overflow:hidden;border-radius:20px;direction:rtl;font-family:var(--az-font,Tajawal,sans-serif);color:var(--ink);background:linear-gradient(125deg,var(--light),var(--base))}
.s::before{content:"";position:absolute;z-index:-1;width:62%;aspect-ratio:1;border-radius:50%;background:#fff;opacity:.2;inset:-34% -20% auto auto}
.s[data-c=turquoise]{--light:#D5F5EE;--base:#8EDFD5;--ink:#175D57}.s[data-c=lavender]{--light:#E9DEFF;--base:#C9B5F5;--ink:#49328C}.s[data-c=orange]{--light:#FFE5D1;--base:#FFBC85;--ink:#934619}.s[data-c=blue]{--light:#DCEBFF;--base:#A3C8FA;--ink:#0B4A9E}
.s-copy{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:8px;min-width:0}
html body .s .s-copy h2:not(#_):not(#_){margin:0!important;font-size:23px!important;line-height:1.3!important;font-weight:700!important;color:var(--ink)!important;font-family:var(--az-font)!important;text-wrap:balance}
html body .s .s-copy h2:not(#_)::after{display:none!important}
html body .s .s-copy p:not(#_):not(#_){margin:0!important;font-size:13.5px!important;line-height:1.5!important;color:var(--ink)!important;text-wrap:balance}
.s-cta{display:grid;place-items:center;min-height:40px;padding:0 18px;margin-top:4px;border-radius:12px;background:var(--ink);color:#fff;font-size:14px;font-weight:700}
.s-row{display:flex;align-items:flex-end;justify-content:space-evenly;flex:1;min-height:0;padding:0 4%}
.s-item{position:relative;margin:0;width:calc(var(--w)*1%);display:flex;align-items:flex-end;justify-content:center;z-index:2;margin-bottom:-5px}
.s-item::after{content:"";position:absolute;z-index:-1;inset:auto 4% 0;height:9px;border-radius:50%;background:#3b210e;opacity:.5;filter:blur(4px)}
.i-drill::after{left:46%;right:2%}.i-kettle::after{right:20%}
.s-item img{display:block;width:100%;height:auto;max-height:var(--mh,120px);object-fit:contain;object-position:bottom}
.s-plank{position:relative;display:block;height:21px;border-radius:3px;box-shadow:0 9px 13px -4px #5a34167a;background:
 linear-gradient(#fff4,#fff0 12%) 0 9px/100% 12px no-repeat,
 repeating-linear-gradient(90deg,#0000 0 61px,#8a572c3d 61px 62px,#0000 62px 118px) 0 9px/100% 12px no-repeat,
 repeating-linear-gradient(178.6deg,#bf8a52 0 2px,#cd9c63 2px 4px,#b98149 4px 5px,#d0a069 5px 7px) 0 9px/100% 12px no-repeat,
 linear-gradient(#d9ab74,#efcd9c) 0 0/100% 9px no-repeat}
.s-plank::before{content:"";position:absolute;inset:0 0 auto;height:9px;background:repeating-linear-gradient(178deg,#0000 0 2px,#a9713a2e 2px 3px);clip-path:polygon(2% 0,98% 0,100% 100%,0 100%)}
.s-plank{clip-path:none;-webkit-mask:linear-gradient(#000 0 0)}
.s2{display:grid;grid-template-columns:55fr 45fr;height:264px;padding:14px 12px 16px 14px;gap:14px}
.s2.s-swap{grid-template-columns:45fr 55fr;padding:14px 16px 16px 12px}.s-swap .s-shelves{order:2}
.s2 .s-shelves{display:flex;flex-direction:column;min-width:0;--mh:88px}.s2 .s-low{--mh:86px}
.s3{display:flex;flex-direction:column;height:326px;padding:18px 0 18px}
.s3 .s-copy{align-items:center;text-align:center;gap:5px;padding:0 16px}html body .s3 .s-copy h2:not(#_):not(#_){font-size:26px!important}html body .s3 .s-copy p:not(#_):not(#_){font-size:14.5px!important}
.s3 .s-shelves{flex:1;display:flex;flex-direction:column;min-height:0;--mh:134px}.s3 .s-row{padding:0 5%}.s3 .s-plank{border-radius:0}
.s4{padding:0;height:318px;display:flex;flex-direction:column;border:9px solid #bf8a52;border-image:none;box-shadow:inset 0 0 0 2px #8a572c66,0 8px 18px -8px #5a341688;border-radius:18px}
.s4 .s-sign{padding:14px 16px 10px}.s4 .s-copy{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:center}.s4 .s-copy p{grid-row:2}.s4 .s-cta{grid-column:2;grid-row:1/3;margin:0}
html body .s4 .s-copy h2:not(#_):not(#_){font-size:21px!important}
.s-case{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;min-height:0;background:repeating-linear-gradient(178.6deg,#bf8a52 0 2px,#cd9c63 2px 4px,#b98149 4px 5px,#d0a069 5px 7px);box-shadow:inset 0 3px 0 #efcd9c}
.s-cell{position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;min-width:0;border-radius:6px 6px 2px 2px;padding-bottom:38px;--mh:122px;
 background:linear-gradient(#0000 calc(100% - 46px),#c5915a 0,#e9c391 calc(100% - 33px),#b07a43 0,#c99658 100%),radial-gradient(90% 60% at 50% 0,#fffdf2,#fdeccb 55%,#ecc994);box-shadow:inset 0 0 0 1px #8a572c80,inset 0 12px 16px -10px #5a341699}
.s-cell .s-item{margin-bottom:0}
.s-tag{position:absolute;bottom:5px;padding:2px 9px;border-radius:7px;background:#fff;color:#0B4A9E;font-size:13px;font-weight:700;line-height:1.6;box-shadow:0 2px 4px #5a341655;white-space:nowrap}.s-tag small{font-size:10px!important;color:inherit!important}
`;
addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent=css;document.head.append(st);
 new MutationObserver(()=>{const o=document.querySelector('.preview-promotion');if(o&&!document.querySelector('.s-wrap')){const w=document.createElement('section');w.className='s-wrap';w.innerHTML=S[n];o.after(w)}}).observe(document.body,{childList:true,subtree:true})});
})();
