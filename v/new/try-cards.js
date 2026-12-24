/* Throwaway: four proposals (?n=1..4) for the product card and the shared "frame" look, shown on the real home page with invented products. */
(()=>{history.scrollRestoration='manual';const Q=new URLSearchParams(location.search),N=Q.get('n')||'1';
const K='try-db-7',id=x=>'a0000000-0000-4000-8000-'+String(x).padStart(12,'0');
// his own banner, filled with four products
let db=JSON.parse(localStorage.getItem(K));db.products=db.products.filter(p=>!/^c-/.test(p.image_path));
['phone','kettle','shoes','shirt'].forEach((k,i)=>db.products.push({...db.products[0],id:id(21+i),name:k,price:1000,compare_at_price:null,image_path:'c-'+k+'.png'}));
db.azure_promotion_config=[{id:1,slides:[{title:'كل اللي تحتاجه بمكان واحد',description:'اكتشف منتجات ومتاجر الشطرة',cta:'تسوق الآن',palette:'lavender',size:17,x:0,y:0,enabled:true,slots:[21,22,24,23].map(n=>({id:id(n),visible:true}))},{enabled:false},{enabled:false}]}];
localStorage.setItem(K,JSON.stringify(db));
const HIS='https://nbktyynshqldyerqtjrd.supabase.co/storage/v1/object/public/',I='try-img/';
const P=[
 {i:I+'q-perfume.jpg',n:'عطر نسائي زهري مع أحمر شفاه، علبة هدية',s:'متجر الأناقة',p:46000},
 {i:I+'q-phone.jpg',n:'هاتف ذكي مع سماعات لاسلكية وشاحن سريع وكفر حماية شفاف',s:'معرض حسين الزيدي',p:285000,o:320000},
 {i:HIS+'products/0ec2de20-1c99-47fa-9fbe-b1b0dba8b580/ca2acec2-5c6e-4d50-b674-1620b8944f7a.jpg',n:'قاعه شحن داخليه',s:'معرض حسين الزيدي',p:5000},
 {i:I+'q-shoes.jpg',n:'حذاء جلد رجالي',s:'متجر الأناقة',p:35000},
 {i:I+'q-teddy.jpg',n:'دب قطني كبير للأطفال',s:'بيت الطفل',p:12000,o:16000},
 {i:I+'q-kettle.jpg',n:'غلاية ماء ستيل',s:'أدوات البيت',p:18000}];
const D=[P[4],{i:I+'q-bag.jpg',n:'حقيبة يد نسائية جلد',s:'متجر الأناقة',p:28000,o:40000},{i:I+'q-shirt.jpg',n:'قميص رجالي قطن',s:'متجر الأناقة',p:15000,o:20000},{i:I+'q-blocks.jpg',n:'مكعبات بناء للأطفال',s:'بيت الطفل',p:9000,o:12000}];
const U=[{i:HIS+'used-items/bc06a251-63fb-4340-ac8a-0aef66103ead/0dd6374e-37e4-407f-b189-057eb4938051.jpg',n:'ناركيله',s:'من أهالي الشطرة',p:5000,u:1},
 {i:HIS+'products/0ec2de20-1c99-47fa-9fbe-b1b0dba8b580/4bad029e-fb8c-4dbb-9241-4343318f7ab7.jpg',n:'قاعه شحن خارجيه',s:'معرض حسين الزيدي',p:5000,u:1},
 {i:I+'q-chair.jpg',n:'كرسي استقبال مريح بحالة ممتازة مع الوسادة',s:'من أهالي الشطرة',p:75000,u:1},{i:I+'q-drill.jpg',n:'دريل شحن مع البطارية',s:'من أهالي الشطرة',p:40000,u:1}];
[...P,...D,...U].forEach((x,i)=>x.k=x.k??i);const ALL=Object.fromEntries([...P,...D,...U].map(x=>[x.k,x]));
const CATS=['الأغذية','الإلكترونيات','الأزياء','المنزل','الجمال','الأطفال','السيارات','الهوايات'].map((n,i)=>[n,I+'p'+(i+1)+'.jpg']);
const sv=(d,x='')=>`<svg viewBox="0 0 24 24" aria-hidden="true" ${x}>${d}</svg>`;
const HEART=sv('<path d="M12 20.3S4 15.4 4 9.4A4.4 4.4 0 0 1 12 6.8a4.4 4.4 0 0 1 8 2.6c0 6-8 10.9-8 10.9Z"/>'),
 CART=sv('<path d="M2.5 4h2.2l2.2 10.6a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L20.5 8.2"/><circle cx="9.4" cy="19.6" r="1.3"/><circle cx="16.6" cy="19.6" r="1.3"/><path d="M13.6 3.2v7.2M10 6.8h7.2"/>'),
 ARROW=sv('<path d="M19 12H5m6-6-6 6 6 6"/>'),PLUS=sv('<path d="M12 5v14M5 12h14"/>'),CAM=sv('<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.2-2h6.2l1.2 2h2.2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5Z"/><circle cx="12" cy="13" r="3.4"/>');
const IC={used:sv('<path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/>'),new:sv('<path d="M12 3l2.300 5.900L20 11l-5.700 2.100L12 19l-2.300-5.900L4 11l5.700-2.100Z"/>'),shop:sv('<path d="M4 10v9h16v-9M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z"/>'),off:sv('<path d="M12.500 3H20v7.500L11 19.500a1.500 1.500 0 0 1-2 0L3.500 14a1.500 1.500 0 0 1 0-2Z"/><circle cx="16" cy="7" r="1.200"/>'),cat:sv('<rect x="4" y="4" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="2"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="2"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="2"/>')};
const money=v=>v.toLocaleString('en')+' <small>د.ع</small>';
/* notched picture outline (design 4): w x h, corner r, a bite b at the bottom left for the button */
const notch=(w,h,r,b,q,g=1.5)=>{const L=g,R=w-g,T=g,B=h-g;return `M${L+r} ${T}H${R-r}Q${R} ${T} ${R} ${T+r}V${B-r}Q${R} ${B} ${R-r} ${B}H${L+b+q}Q${L+b} ${B} ${L+b} ${B-q}V${B-b+q}Q${L+b} ${B-b} ${L+b-q} ${B-b}H${L+q}Q${L} ${B-b} ${L} ${B-b-q}V${T+r}Q${L} ${T} ${L+r} ${T}Z`};
const btns=x=>`<button class="heart" data-h="${x.k}" aria-label="إضافة ${x.n} إلى المفضلة" aria-pressed="false">${HEART}</button>`,
 basket=x=>x.u?'':`<button class="cart" data-c="${x.k}" aria-label="إضافة ${x.n} إلى السلة">${CART}<b hidden></b></button>`,
 tag=x=>x.u?'<em class="tag t-used">مستعمل</em>':x.o?`<em class="tag">خصم ${Math.round((1-x.p/x.o)*100)}%</em>`:'';
const price=x=>`<p class="price"><strong>${money(x.p)}</strong>${x.o?`<del>${x.o.toLocaleString('en')}</del><u>-${Math.round((1-x.p/x.o)*100)}%</u>`:''}</p>`;
const words=x=>`<div class="words"><span class="store">${x.s}</span><h3>${x.n}</h3>${price(x)}</div>`;
const pic=x=>`<img src="${x.i}" alt="${x.n}" loading="eager">`;
const G2=Math.floor((innerWidth-44)/2);
const card={
 1:x=>`<article class="card" tabindex="0"><div class="pic fr">${pic(x)}${tag(x)}${btns(x)}${basket(x)}</div>${words(x)}</article>`,
 2:x=>`<article class="card fr" tabindex="0">${pic(x)}${tag(x)}${btns(x)}<div class="glass">${words(x)}${basket(x)}</div></article>`,
 3:(x,c='')=>`<article class="card ${c}" tabindex="0"><div class="pic">${pic(x)}${tag(x)}${btns(x)}${basket(x)}</div>${words(x)}</article>`,
 4:(x,small)=>{const w=small===1?G2:224,h=Math.round(w*1.25),d=notch(w,h,28,x.u?0.01:62,x.u?0:20);const dd=x.u?`M29.5 1.5H${w-29.5}Q${w-1.5} 1.5 ${w-1.5} 29.5V${h-29.5}Q${w-1.5} ${h-1.5} ${w-29.5} ${h-1.5}H29.5Q1.5 ${h-1.5} 1.5 ${h-29.5}V29.5Q1.5 1.5 29.5 1.5Z`:d;return `<article class="card" tabindex="0"><div class="pic" style="width:${w}px;height:${h}px"><div class="cut" style="clip-path:path('${dd}')">${pic(x)}</div><svg class="line" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="g${x.k}${small?'s':''}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0A93EC"/><stop offset=".42" stop-color="#0878E8"/><stop offset="1" stop-color="#4F46E5"/></linearGradient></defs><path class="g" stroke="url(#g${x.k}${small?'s':''})" pathLength="100" d="${dd}"/></svg>${tag(x)}${btns(x)}${basket(x)}</div>${words(x)}</article>`}}[N];
const all='<button class="all" aria-label="عرض الكل"><span>الكل</span>'+ARROW+'</button>';
const head=(t,ic)=>`<header class="head"><h2>${N==='1'||N==='4'?IC[ic]:''}<span>${t}</span></h2>${N==='4'?'<i class="run"></i>':''}${all}</header>`;
const row=l=>N==='3'?`<div class="row">${bento(l)}</div>`:`<div class="row">${l.map(x=>card(x)).join('')}</div>`;
const bento=l=>{let o='';for(let i=0;i<l.length;i+=3){const g=l.slice(i,i+3);if(g.length<3)g.push(...l.slice(0,3-g.length));o+=`<div class="bento ${i%2?'flip':''}">${card(g[0],'big')}${card(g[1],'sm')}${card(g[2],'sm')}</div>`}return o};
const sec=(c,t,ic,b)=>`<section class="sec ${c}">${head(t,ic)}${b}</section>`;
const cats=`<div class="cats">${CATS.map(([n,i],k)=>`<button class="cat${k?'':' on'}"><span class="fr"><img src="${i}" alt=""></span><b>${n}</b></button>`).join('')}</div>`;
const SHOPS=[['متجر الأناقة','أ','#0878E8'],['معرض حسين الزيدي','ح','#4F46E5'],['بيت الطفل','ط','#0E7490'],['أدوات البيت','ب','#1D4ED8']];
const shops=`<div class="shops">${SHOPS.map(([n,l,c])=>`<button class="shop"><i style="--c:${c}">${l}</i><b>${n}</b></button>`).join('')}</div>`;
const sell=`<button class="sell"><i>${CAM}</i><b>بِع غرضك</b><span>صوّره واكتب سعره</span>${PLUS}</button>`;
const html=`<main class="d${N}">${sec('s-cat','الأقسام','cat',cats)}${sec('s-used','سوق المستعمل','used',row(U)+sell)}${sec('s-new','منتجات جديدة','new',row(P))}${sec('s-shop','متاجر الشطرة','shop',shops)}${sec('s-off','عروض لا تفوّت','off',row(D))}</main>
${Q.get('pick')?`<nav class="pick">${[1,2,3,4].map(i=>`<a href="?as=buyer&pick=1&n=${i}"${i==N?' aria-current="page"':''}>${i}</a>`).join('')}</nav>`:''}<div class="toast" role="status" hidden><i></i><span></span><button data-open>عرضها</button></div>
<div class="favs" hidden><header class="head"><h2>${HEART}<span>المفضلة</span></h2><button class="all" data-close><span>إغلاق</span></button></header><div class="grid"></div></div>`;
const css=`
:host{all:initial;display:block;--ink:#132F4F;--soft:#52677F;--link:#0660BD;--q:#C6D9EE;--grad:linear-gradient(135deg,#0A93EC,#0878E8 42%,#4F46E5);
 --r1:12px;--r2:16px;--r3:28px;--r4:36px;--w1:1.5px;--w2:2.5px;
 font-family:Cairo,system-ui,sans-serif;direction:rtl;color:var(--ink);-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;margin:0;font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
button{border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation}h2,h3,em,i{font-style:normal}
svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none}
img{display:block;width:100%;height:100%;object-fit:cover}
/* the one frame that matters */
.fr,.gf{border:var(--w2) solid transparent;background:linear-gradient(#fff,#fff) padding-box,var(--grad) border-box}
main{padding:8px 0 110px;background:#fff}
.sec{position:relative}
.head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.head h2{display:flex;align-items:center;gap:8px;font-size:20px;line-height:1.3;font-weight:800;white-space:nowrap}
.head h2 svg{color:#0878E8}
.all{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;padding:0 14px;border:var(--w1) solid var(--q);border-radius:999px;font-size:14px;font-weight:700;color:var(--link);background:#fff}
.all svg{width:17px;height:17px;stroke-width:2.2}
.row,.cats,.shops{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;gap:12px;padding:4px 16px;scroll-padding:16px}
.row::-webkit-scrollbar,.cats::-webkit-scrollbar,.shops::-webkit-scrollbar{display:none}
.row>*,.cats>*,.shops>*{scroll-snap-align:start;flex:none}
.row{align-items:stretch}.card{position:relative;display:flex;flex-direction:column;transition:scale .18s cubic-bezier(.3,.7,.3,1);outline:none;cursor:pointer}
.card:active{scale:.975}
.pic{position:relative;overflow:hidden;background-color:#fff}
.words{padding:12px 4px 0;flex:1;display:flex;flex-direction:column}.words .price{margin-top:auto;padding-top:4px}
.store{display:block;font-size:13px;line-height:1.5;font-weight:600;color:var(--link);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
h3{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:15px;line-height:1.55;font-weight:600}
.price{display:flex;align-items:baseline;gap:8px;white-space:nowrap}
.price strong{font-size:20px;line-height:1.4;font-weight:800;letter-spacing:-.01em}.price small{font-size:13px;font-weight:700}
u{display:none;text-decoration:none;font-size:13px;font-weight:700;color:#4F46E5;direction:ltr}
del{font-size:13px;color:var(--soft)}
.tag{position:absolute;z-index:2;top:12px;right:12px;padding:0 12px;height:28px;line-height:28px;border-radius:999px;background:#4F46E5;color:#fff;font-size:12.5px;font-weight:700}
.t-used{background:#fff;color:#7A4A12}
.heart{position:absolute;z-index:3;top:8px;left:8px;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#fffffff2;color:var(--ink);box-shadow:0 2px 8px #132f4f1f;transition:color .2s}
.heart[aria-pressed=true]{color:#E11D48}.heart[aria-pressed=true] svg{fill:currentColor;animation:pop .42s cubic-bezier(.3,1.6,.5,1)}
@keyframes pop{0%{scale:.5}60%{scale:1.22}100%{scale:1}}
.cart{position:absolute;z-index:3;left:8px;bottom:8px;width:48px;height:48px;border-radius:16px;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#0878E8,#4F46E5);transition:scale .15s,border-radius .25s}
.cart:active{scale:.9;border-radius:24px}.cart svg{width:25px;height:25px;stroke-width:1.8}
.cart b{position:absolute;top:-6px;right:-6px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#fff;color:#4338CA;box-shadow:0 0 0 2px #4F46E5;font-size:12.5px;line-height:22px;font-weight:800;text-align:center}
.cat{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:13.5px;font-weight:700;transition:scale .18s}.cat:active{scale:.95}
.cat span{display:block;overflow:hidden}
.shop{display:flex;flex-direction:column;align-items:center;gap:10px;font-size:14px;font-weight:700;transition:scale .18s}.shop:active{scale:.97}
.shop i{display:grid;place-items:center;background:var(--c);color:#fff;font-size:28px;font-weight:800;line-height:1}
/* sell strip: a light runs along its frame */
.sell{position:relative;display:flex;align-items:center;gap:10px;width:calc(100% - 32px);min-height:56px;margin:20px 16px 0;padding:0 14px;border-radius:var(--r2);border:2px solid transparent;font-size:14px;
 background:linear-gradient(#fff,#fff) padding-box,conic-gradient(from var(--spin,0deg),#0878E8,#4F46E5 30%,#7DD3FC 44%,#fff 50%,#7DD3FC 56%,#0878E8 70%,#4F46E5 88%,#0878E8) border-box;animation:spin 5s linear infinite}
@keyframes spin{to{--spin:360deg}}
.sell b{font-size:16px;font-weight:800}.sell span{color:var(--soft);flex:1;text-align:start}.sell svg{color:#0878E8}.sell i{display:grid}
.pick{position:fixed;z-index:40;left:50%;translate:-50% 0;bottom:calc(var(--foot,72px) + 14px);display:flex;gap:4px;padding:5px;border-radius:20px;background:#10294A;box-shadow:0 10px 26px -8px #0b1f3b99}.pick a{display:grid;place-items:center;width:46px;height:46px;border-radius:15px;color:#fff;font-size:18px;font-weight:800;text-decoration:none}.pick a[aria-current]{background:#fff;color:#0B4FA3}
/* line of thanks after adding */
.toast{position:fixed;z-index:60;inset:auto 12px calc(var(--foot,72px) + 14px);display:flex;align-items:center;gap:10px;min-height:60px;padding:8px 18px 8px 8px;border-radius:20px;background:#10294A;color:#fff;font-size:15px;font-weight:700;box-shadow:0 12px 32px -8px #0b1f3b80;animation:up .32s cubic-bezier(.2,.9,.3,1.1)}
.toast[hidden],.favs[hidden]{display:none}.toast span{flex:1}.toast i{display:grid;color:#FF6B8A}.toast i svg{fill:currentColor}.toast.c i svg{fill:none;color:#7DD3FC}
.toast button{min-height:44px;padding:0 18px;border-radius:14px;background:#fff;color:#0B4FA3;font-weight:800;font-size:15px}
@keyframes up{from{translate:0 24px;opacity:0}}
.favs{position:fixed;z-index:50;inset:0;overflow:auto;background:#fff;padding:14px 16px 120px}.favs .head{margin:0 0 18px}.favs .head h2 svg{color:#E11D48;fill:currentColor}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:24px 12px}.grid .card{width:auto!important}.d3 .grid .pic{aspect-ratio:4/5}.d2 .grid .card{height:310px}.d2 .grid .glass{padding:10px}.d2 .grid .words .price strong{font-size:17px}.d2 .grid h3{-webkit-line-clamp:1}.favs{scrollbar-width:none}.favs::-webkit-scrollbar{display:none}.favs.d3 .head{position:static;height:auto}.d2 .grid del{display:none}.d2 .grid .cart{width:44px;height:44px;border-radius:15px}.d2 .grid .store{display:none}.d2 .grid .glass{align-items:center;gap:4px}.grid:empty::after{content:"لا توجد منتجات محفوظة بعد";grid-column:1/3;text-align:center;padding:60px 0;color:var(--soft)}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

/* 1. soft coloured room, big picture straight on it */
.d1 .sec{margin:0 8px 16px;padding:18px 0 24px;border-radius:var(--r4);overflow:hidden}
.d1 .head{padding:0 16px;margin-bottom:16px}
.d1 .head h2{height:46px;padding:0 16px;border-radius:999px;border:2px solid transparent;background:linear-gradient(#fff,#fff) padding-box,var(--grad) border-box;font-size:18px}
.d1 .all{border-color:#fff;background:#ffffff8c}
.d1 .s-cat{background:none;padding-top:8px}.d1 .s-cat .all{background:#fff;border-color:var(--q)}
.d1 .s-used{background:#FBEDDC}.d1 .s-new{background:#E1EDFF}.d1 .s-shop{background:#EDE7FF}.d1 .s-off{background:#DFF5F6}
.d1 .card{width:212px}.d1 .pic{aspect-ratio:4/5;border-radius:var(--r3)}.d1 .pic img{border-radius:25px}
.d1 .pic{overflow:visible}.d1 .card:active .pic{border-width:4px}
.d1 .tag{top:10px;right:10px}
.d1 .cat span{width:84px;height:84px;border-radius:50%;padding:3px;border-width:3px}.d1 .cat img{border-radius:50%}
.d1 .shop{width:132px;padding:18px 8px 14px;border-radius:var(--r3);background:#fff}.d1 .shop i{width:64px;height:64px;border-radius:50%}

/* 2. the picture is the card */
.d2 .sec{margin:0 0 34px}
.d2 .head{padding:0 16px;margin-bottom:18px}
.d2 .head h2{position:relative;padding:7px 18px;font-size:22px}
.d2 .head h2::before,.d2 .head h2::after{content:"";position:absolute;width:22px;height:22px;border:3px solid #0878E8}
.d2 .head h2::before{top:0;right:0;border-width:3px 3px 0 0;border-radius:0 12px 0 0}
.d2 .head h2::after{bottom:0;left:0;border-width:0 0 3px 3px;border-radius:0 0 0 12px;border-color:#4F46E5}
.d2 .card{width:276px;height:396px;border-radius:var(--r4);overflow:hidden;border-width:3px}
.d2 .card>img{position:absolute;inset:0;border-radius:33px}
.d2 .card:active{border-width:5px}
.d2 .tag{top:16px;right:14px}.d2 .heart{top:10px;left:10px}
.d2 .glass{position:absolute;z-index:2;inset:auto 8px 8px;display:flex;align-items:flex-end;gap:8px;padding:12px 14px 12px 10px;border-radius:25px;background:#ffffffd4;backdrop-filter:blur(18px) saturate(1.5);-webkit-backdrop-filter:blur(18px) saturate(1.5)}
.d2 .store{color:#0B4A9E}.d2 .words{flex:1;min-width:0;padding:0}.d2 h3{min-height:0;font-weight:700}
.d2 .cart{position:relative;left:auto;bottom:auto;width:52px;height:52px;border-radius:17px;flex:none}
.d2 .cat span{width:86px;height:112px;border-radius:43px 43px 20px 20px;padding:3px;border-width:2.5px}.d2 .cat img{border-radius:39px 39px 16px 16px}
.d2 .shop{position:relative;width:150px;height:132px;justify-content:center;border-radius:var(--r3);background:linear-gradient(#fff,#fff) padding-box,var(--q) border-box;border:var(--w1) solid var(--q)}.d2 .shop i{width:60px;height:60px;border-radius:30px 30px 14px 14px}

/* 3. one frame holds the section, its title sits on the line */
.d3 .sec{margin:22px 8px 40px;padding:34px 0 18px;border-radius:32px}
.d3 .sec::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:2.5px;background:var(--grad);-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);pointer-events:none;z-index:2}
.d3 .head{z-index:3;position:absolute;inset:-22px 22px auto;height:44px}
.d3 .head h2{padding:0 12px;background:#fff;font-size:21px}
.d3 .all{border:0;background:#fff;padding:0 10px}
.d3 .row{padding:0 12px;scroll-padding:12px;gap:16px}
.d3 .bento{width:calc(100% - 26px);display:grid;grid-template-columns:1.18fr 1fr;grid-template-rows:auto auto;gap:14px 12px}
.d3 .flip{grid-template-columns:1fr 1.18fr}.d3 .flip .big{grid-column:2;grid-row:1/3}
.d3 .big{grid-row:1/3}.d3 .big .pic{flex:1}.d3 .words{flex:none}
.d3 .pic{border-radius:22px;outline:0 solid #0878E8;transition:outline-width .15s}.d3 .card:active .pic{outline-width:3px}
.d3 .sm .pic{aspect-ratio:1/1}.d3 .sm .words{padding-top:6px}.d3 .sm .store{display:none}.d3 .sm h3{font-size:13.5px;-webkit-line-clamp:1;min-height:0}.d3 .sm .price{padding:0}.d3 .sm .price strong{font-size:17px}.d3 .sm del,.d3 .sm .tag{display:none}.d3 .sm .price u{display:inline}
.d3 .sm .heart{top:5px;left:5px;box-shadow:none}.d3 .sm .cart{left:6px;bottom:6px;width:44px;height:44px;border-radius:15px}
.d3 .big h3{font-size:16px}.d3 .big .price strong{font-size:22px}
.d3 .cats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px 10px;padding:0 14px}.d3 .cat span{width:100%;aspect-ratio:1;border:0;border-radius:20px}.d3 .cat{font-size:13px;gap:6px}.d3 .cat{min-width:0}
.d3 .sell{border:0;background:#E6F1FF;animation:none;width:calc(100% - 24px);margin:18px 12px 0}
.d3 .shops{padding:0 14px}.d3 .shop{width:104px}.d3 .shop i{width:84px;height:84px;border-radius:24px}
.d3 .shop b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}

/* 4. the frame bends around the basket */
.d4 .sec{padding:22px 0 26px}.d4 .sec+.sec{margin-top:10px}
.d4 .s-used{background:linear-gradient(#FFF6EA,#FDF0E0)}.d4 .s-new{background:linear-gradient(#EFF6FF,#E3EEFF)}.d4 .s-shop{background:none}.d4 .s-off{background:linear-gradient(#F4F1FF,#EAE5FF)}
.d4 .head{padding:0 16px;margin-bottom:18px;gap:0}
.d4 .head h2{height:46px;padding:0 16px;border-radius:16px;border:2.5px solid transparent;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(270deg,#4F46E5,#0878E8) border-box;font-size:19px}
.d4 .run{flex:1;height:2.5px;background:linear-gradient(270deg,#0878E8,#0A93EC)}
.d4 .head .all{height:46px;border-radius:16px;border:2.5px solid #0A93EC}
.d4 .row{gap:16px}.d4 .card{width:224px}.d4 .pic{width:224px;height:280px;overflow:visible;background:none}.d4 .cut{position:absolute;inset:0;background:#fff}
.line{position:absolute;inset:0;width:100%;height:100%;stroke-width:2.5;pointer-events:none;overflow:visible}.line .g{stroke-dasharray:100;stroke-dashoffset:100;transition:stroke-dashoffset .9s cubic-bezier(.4,.1,.2,1),stroke-width .15s}
.card.in .g{stroke-dashoffset:0}.card:active .g{stroke-width:5}
.d4 .cart{left:0;bottom:0;width:54px;height:54px;border-radius:19px}.d4 .tag{top:14px;right:14px}.d4 .heart{top:10px;left:10px}
.d4 .words{padding:12px 2px 0}
.d4 .cats{gap:10px;display:grid;grid-auto-flow:column;grid-template-rows:auto auto;justify-content:start}.d4 .cat{flex-direction:row;height:60px;padding:0 6px 0 18px;border:var(--w1) solid var(--q);border-radius:20px;gap:10px;font-size:15px;background:#fff}.d4 .cat{border-width:2px}
.d4 .cat.on{border:2.5px solid transparent;background:linear-gradient(#fff,#fff) padding-box,var(--grad) border-box}
.d4 .cat span{width:46px;height:46px;border:0;border-radius:14px}
.d4 .sell{border-radius:20px;min-height:60px}
.d4 .shop{flex-direction:row;height:76px;padding:0 10px 0 20px;border:2px solid var(--q);border-radius:24px;font-size:15px}.d4 .shop i{width:54px;height:54px;border-radius:16px;font-size:24px}
`;
try{CSS.registerProperty({name:'--spin',syntax:'<angle>',inherits:true,initialValue:'0deg'})}catch{}
addEventListener('DOMContentLoaded',()=>{
 const st=document.createElement('style');st.textContent='#view>*:not(.preview-promotion):not(#_){display:none!important}#view:not(#_){min-height:0!important;padding-bottom:0!important}html{scrollbar-width:none}::-webkit-scrollbar{display:none}';document.head.append(st);
 const host=document.createElement('div');host.id='tryCards';const r=host.attachShadow({mode:'open'});r.innerHTML='<style>'+css+'</style>'+html;
 const imp=(e,o)=>{for(const k in o)e.style.setProperty(k,o[k],'important')};
 const G='linear-gradient(135deg,#0A93EC,#0878E8 42%,#4F46E5)';
 const dress=()=>{const v=document.getElementById('view');if(!v||!document.querySelector('.preview-promotion'))return setTimeout(dress,200);if(!host.isConnected)v.after(host);
  imp(host,{display:'block'});
  const s=document.getElementById('buyerSearch'),R={1:'26px',2:'20px',3:'16px',4:'20px'}[N];
  imp(s,{border:'2.5px solid transparent','border-radius':R,'min-height':'52px',background:'linear-gradient(#fff,#fff) padding-box,'+G+' border-box','box-shadow':'none',transition:'box-shadow .25s'});
  const q=document.getElementById('q');const lit=on=>imp(s,{'box-shadow':on?'0 0 0 5px #0878E826,0 8px 24px -8px #4F46E566':'none'});q.addEventListener('focus',()=>lit(1));q.addEventListener('blur',()=>lit(0));
  document.querySelectorAll('.header-cart,.azure-favorites,.azure-bell').forEach(b=>imp(b,{border:'1.5px solid #C6D9EE',background:'#fff',...(N==='3'||N==='4'?{'border-radius':'16px'}:{})}));
  const nav=document.querySelector('.app>.tabs');host.style.setProperty('--foot',(nav?.offsetHeight||72)+'px');
  const go=()=>{const y=Q.get('y');if(!y)return;if(/^\d+$/.test(y))return scrollTo(0,+y);const t=r.querySelector('.'+y);scrollTo(0,t.getBoundingClientRect().top+scrollY-(+Q.get('off')||12))};[600,1400,2400,3400,4400].forEach(t=>setTimeout(go,t));setTimeout(act,Q.get('y')?5000:600)};
 const fav=new Set(),bag={};
 const badge=(sel,n)=>{const b=document.querySelector(sel);if(!b)return;let s=b.querySelector('.try-n');if(!s){b.querySelectorAll('span,b').forEach(x=>x.style.setProperty('display','none','important'));s=document.createElement('strong');s.className='try-n';imp(s,{position:'absolute',top:'-5px',right:'-5px','min-width':'22px',height:'22px',padding:'0 5px','border-radius':'11px',color:'#fff','-webkit-text-fill-color':'#fff',font:'800 12.5px/22px Cairo','text-align':'center','box-shadow':'0 0 0 2px #fff'});b.append(s)}imp(s,{background:/fav/.test(sel)?'#E11D48':'#4F46E5',display:n?'block':'none'});s.textContent=n};
 let T;const toast=(t,c,go)=>{const e=r.querySelector('.toast');e.hidden=true;void e.offsetWidth;e.className='toast'+(c?' c':'');e.querySelector('i').innerHTML=c?CART:HEART;e.querySelector('span').textContent=t;e.querySelector('button').hidden=!go;e.hidden=false;clearTimeout(T);if(!Q.get('hold'))T=setTimeout(()=>e.hidden=true,4500)};
 const paint=()=>{r.querySelectorAll('.heart').forEach(b=>b.setAttribute('aria-pressed',fav.has(b.dataset.h)));badge('.azure-favorites',fav.size);badge('.header-cart',Object.values(bag).reduce((a,b)=>a+b,0));r.querySelectorAll('.cart').forEach(b=>{const n=bag[b.dataset.c],e=b.querySelector('b');e.hidden=!n;e.textContent=n||''})};
 const show=()=>{const g=r.querySelector('.favs');g.className='favs d'+N;g.querySelector('.grid').innerHTML=[...fav].map(k=>card(ALL[k],1)).join('');g.hidden=false;g.querySelectorAll('.card').forEach(c=>c.classList.add('in'));r.querySelector('.toast').hidden=true;paint()};
 r.addEventListener('click',e=>{const h=e.target.closest('.heart'),c=e.target.closest('.cart');
  if(h){const k=h.dataset.h;if(fav.delete(k)){toast('أزيل من المفضلة')}else{fav.add(k);toast('أضيف إلى المفضلة',0,1);h.closest('.card').classList.add('lit')}paint()}
  else if(c){bag[c.dataset.c]=(bag[c.dataset.c]||0)+1;toast('أضيف إلى السلة',1);c.closest('.card').classList.add('lit');paint()}
  else if(e.target.closest('[data-open]'))show();else if(e.target.closest('[data-close]'))r.querySelector('.favs').hidden=true});
 addEventListener('click',e=>{if(e.target.closest?.('.tabs,.header-cart,.azure-bell,.market-filter-trigger,.preview-promotion,.header-brand')){e.stopImmediatePropagation();e.preventDefault();return toast('هذه الصفحة لتجربة الشكل فقط',1)}if(e.target.closest?.('.azure-favorites')){e.stopImmediatePropagation();e.preventDefault();show()}},true);
 const seen=new IntersectionObserver(l=>l.forEach(e=>e.target.classList.toggle('in',e.isIntersecting)),{threshold:.12});r.querySelectorAll('.card').forEach(c=>seen.observe(c));
 const act=()=>{(Q.get('do')||'').split(',').filter(Boolean).forEach(a=>{if(a==='open')return show();if(a==='q')return void(r.querySelector('.toast').hidden=true);const [t,k]=a.split(':');r.querySelector(`[data-${t}="${k}"]`)?.click()});if(Q.get('quiet'))r.querySelector('.toast').hidden=true;document.title='ready'};
 dress()});
})();
