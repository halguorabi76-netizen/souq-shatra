/* Figma Make presentation adapted to the existing HTML/JS marketplace.
 * No database client, account switcher, fixture data, or persistence lives here.
 */
(()=>{
 'use strict';
 if(document.documentElement.hasAttribute('data-portal'))return;
 const base=window.SouqMarketplace;if(!base)return;
 const paths={
  media:'<path d="M3 10h18v10H3zM3 10l-1-5 18-3 1 5-18 3M7 4l3 4m4-5 3 4"/>',offer:'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z"/><path d="m9 15 6-6"/><circle cx="9.5" cy="9.5" r=".7"/><circle cx="14.5" cy="14.5" r=".7"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  bag:'<rect x="5" y="6" width="14" height="15" rx="3"/><path d="M8 6V4h8v2M8 10a4 4 0 0 0 8 0"/>',
  pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  home:'<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  store:'<path d="M4 10v10h16V10"/><path d="M3 10 5 4h14l2 6"/><path d="M8 20v-6h8v6"/><path d="M3 10c1 2 3 2 4 0 1 2 3 2 5 0 1 2 3 2 5 0 1 2 3 2 4 0"/>',
  cart:'<path d="M3 4h2l2 11h11l2-7H7"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  arrow:'<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  basketAdd:'<path d="M2.5 4h2.2l2.2 10.6a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L20.5 8.2"/><circle cx="9.4" cy="19.6" r="1.3"/><circle cx="16.6" cy="19.6" r="1.3"/><path d="M13.6 3.2v7.2M10 6.8h7.2"/>',
  orders:'<path d="M6 3h12v18H6z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  truck:'<path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  card:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  sparkle:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  recycle:'<path d="M7 19H4l3-5M17 19h3l-3-5M12 4l-2 3.5M12 4l2 3.5M8 12l-2.5-4.5h5M16 12l2.5-4.5h-5"/><path d="M7 19h10"/>',
  logout:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  close:'<path d="M18 6 6 18M6 6l12 12"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chat:'<path d="M4 5h16v11H8l-4 4z"/>',
  send:'<path d="M21 3 3 10l7 3 3 7z"/><path d="m10 13 4-4"/>'
 };
 const icon=name=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name==='stores'?'store':name]||paths.grid}</svg>`;
 // How many of this product are already in the basket, shown on its own basket button.
 const inCart=id=>{const n=window.SouqCartCount?.(id)||0;return `<b class="figma-add-count"${n?'':' hidden'}>${n||''}</b>`;};
 function productCards(products,{esc,fmt,thumb,mname,favorites=[]}){
  return `<div class="grid mp-products figma-product-grid">${products.map(p=>`<article class="mp-product figma-product-card"><div class="figma-product-frame">${base.favoriteButton(p,esc,favorites)}<button class="figma-product-media" data-a="prod" data-v="${esc(p.id)}" aria-label="عرض ${esc(p.name)}">${thumb(p)}${base.badge(p)}${window.SouqCatalog?.productType(p).condition==='used'?'<em class="used-tag">مستعمل</em>':''}</button><button class="figma-add" data-a="quickAdd" data-v="${esc(p.id)}" aria-label="إضافة ${esc(p.name)} إلى السلة" ${base.forSale(p)?'':'disabled'}>${icon('basketAdd')}${inCart(p.id)}</button></div><div class="figma-product-info"><a class="figma-store-link" href="./?store=${encodeURIComponent(p.mid)}" data-a="visitStore" data-v="${esc(p.mid)}">${esc(mname(p.mid))}</a><button class="figma-product-name" data-a="prod" data-v="${esc(p.id)}">${esc(p.name)}</button><div class="figma-product-row">${base.price(p,fmt)}</div></div></article>`).join('')}</div>`;
 }
 function storeCards(stores,products,{esc}){
  return `<div class="mp-stores figma-store-grid">${stores.map(m=>{const count=products.filter(p=>p.mid===m.id&&p.active&&!p.blocked).length;return `<a class="mp-store-card figma-store-card" href="./?store=${encodeURIComponent(m.id)}" data-a="visitStore" data-v="${esc(m.id)}">${base.avatar(m,esc)}<div><h3>${esc(m.name)}</h3>${m.username?`<small dir="ltr">@${esc(m.username)}</small>`:''}<p>${esc(m.description||m.address||'متجر في سوق الشطرة')}</p><small>${count} منتج${m.verified?' · '+icon('check')+'موثّق':''}</small></div>${icon('arrow')}</a>`;}).join('')}</div>`;
 }
 // Search, stock/variant eligibility and discount math stay owned by the app.
 const storeMatches=(rows,options)=>rows.map(({store:m,products})=>`<section class="mp-search-store"><div class="section-title"><a class="figma-store-link" href="./?store=${encodeURIComponent(m.id)}" data-a="visitStore" data-v="${options.esc(m.id)}"><h2>${options.esc(m.name)}</h2></a><small>${products.length} مادة مطابقة</small></div>${products.length?productCards(products,options):'<p class="note">لا توجد مواد متوفرة حاليًا.</p>'}</section>`).join('');
 const featuredProductId='d622e57b-ef25-4d91-a3fa-33a98a39659d';
 function featuredBanner(products,{esc,fmt,mname,fallback}){
  const product=products.find(p=>p.id===featuredProductId&&p.active&&!p.blocked&&p.img);
  const image=product?product.img:fallback[0],caption=product?product.name:fallback[1];
  return `<div class="banner-wrap"><div class="banner figma-hero ${product?'figma-product-hero':''}" aria-label="${product?'منتج من سوق الشطرة':'مشهد من مدينة الشطرة'}"><img src="${esc(image)}" width="1200" height="675" alt="${esc(product?product.name:'مشهد من مدينة الشطرة')}" fetchpriority="high" decoding="async" draggable="false"><div class="figma-hero-copy"><span class="figma-eyebrow">${product?esc(mname(product.mid)):'من الشطرة وإليها'}</span><h1>${product?esc(product.name):'اكتشف محلات مدينتك<br>من مكانك'}</h1><p>${product?esc((product.desc||'').slice(0,160)):'منتجات محلية، وتسوق أسهل كل يوم.'}</p>${product?`<div class="figma-hero-price">${base.price(product,fmt)}</div>`:''}<button class="figma-button" data-a="${product?'prod':'marketSection'}" data-v="${product?esc(product.id):'materials'}">${product?'عرض المنتج':'ابدأ التسوق'} ${icon('arrow')}</button></div><div class="figma-hero-note"><small>${product?'من متاجر الشطرة':'أسواق مدينتك'}</small><strong class="banner-caption">${esc(caption)}</strong></div></div></div>`;
 }
 window.SouqFigmaUI={...base,icon,productCards,storeCards,storeMatches,featuredBanner};
 const line=document.querySelector('.app>.top .topline');
 if(line){
  const group=document.createElement('div'),actions=document.createElement('div');group.className='figma-header-brand';actions.className='figma-header-actions';
  const menu=document.getElementById('marketMenuToggle'),brand=line.querySelector('.header-brand');
  if(menu)group.append(menu);if(brand){const image=brand.querySelector('.header-logo');if(image){const frame=document.createElement('span');frame.className='figma-logo-frame';image.src='icons/figma-shatra-logo-transparent-v147.webp';image.replaceWith(frame);frame.append(image);}const tagline=brand.querySelector('.header-brand-name small');if(tagline){tagline.textContent='كل المدينة في مكان واحد';tagline.removeAttribute('lang');tagline.removeAttribute('dir');}group.append(brand);}
  const notice=line.querySelector('[data-a="notifications"]'),theme=document.getElementById('themeToggle'),account=document.getElementById('accountTrigger');
  for(const el of [notice,theme,account,line.querySelector('.header-cart')])if(el)actions.append(el);
  line.prepend(group,actions);
 }
 function decorateDrawer(){
  const panel=document.querySelector('#marketDrawer .market-drawer-panel');
  if(panel&&!panel.dataset.figmaDecorated){
   panel.dataset.figmaDecorated='true';
   const image=panel.querySelector('.market-drawer-brand img');
   if(image){const frame=document.createElement('span');frame.className='figma-logo-frame';image.className='header-logo';image.src='icons/figma-shatra-logo-transparent-v147.webp';image.replaceWith(frame);frame.append(image);}
   for(const button of panel.querySelectorAll('nav button')){const name=button.dataset.a==='accountMenu'?'user':button.dataset.v==='stores'?'store':button.dataset.v==='myMarket'?'cart':button.dataset.v==='chats'?'orders':'grid';button.insertAdjacentHTML('afterbegin',icon(name));}
  }
  const sellerLogo=document.querySelector('#swDrawer .sw-market-logo img');
  if(sellerLogo)sellerLogo.src='icons/figma-shatra-logo-transparent-v147.webp';
 }
 const drawerObserver=new MutationObserver(decorateDrawer);drawerObserver.observe(document.body,{childList:true});
 const nav=document.querySelector('.app>.tabs');
 for(const [value,name] of [['stores','store'],['market','home'],['materials','grid'],['profilePage','user']]){const mark=nav?.querySelector(`[data-v="${value}"] .navicon`);if(mark)mark.innerHTML=icon(name);}
 // The existing render() replaces cart/order labels. Styling remains on their
 // existing actions, rather than creating a second set of navigation controls.
 const profile=document.getElementById('accountTrigger');if(profile)profile.classList.add('figma-profile-shortcut');
})();
