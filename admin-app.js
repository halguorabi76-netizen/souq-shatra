import {mountPreviewPromotion,loadPublishedPromotion} from "./preview-promotion.js?v=10";

const {createClient}=window.supabase;
import {SUPABASE_URL,SUPABASE_ANON_KEY} from "./config.js";
import {createAdminSession} from "./admin-session.js?v=154";
import {createProductEditor,createCatalogAdmin,catalogAdmin,categoryDefinitions,specifications,inventoryVariants,selectedProduct,variantPrice,cartKey,variantChoices,chooseVariant} from './product-variants.js?v=111';
import {createSellerWorkspace} from "./seller-workspace.js?v=203";
import {showAlert} from "./alert-strip.js?v=1";
import {createFreshVersion,keepSavedCopies} from "./fresh-version.js?v=1";
import {createActivityCenter,bellIcon} from "./activity-center.js?v=184";
import {createChat} from "./chat.js?v=8";
import {renderAdminWorkspace,ADMIN_SECTIONS,ADMIN_TABS,adminIcon,tellApproved,driverApprovedText,joinApprovedText} from "./admin-workspace.js?v=204";
import {createDriverWorkspace,driverContact} from "./delivery-workspace.js?v=191";
import {usedDetail,usedSafety,photoGallery,showPhoto,mountPhotoGallery} from "./used-detail.js?v=2";
async function apiFetch(resource,init={}){
  const controller=new AbortController(),source=init.signal||resource?.signal;
  const abort=()=>controller.abort();
  if(source?.aborted)abort();else source?.addEventListener('abort',abort,{once:true});
  const token=window.SouqLoading?.begin();
  const timer=setTimeout(abort,20000);
  try{const response=await fetch(resource,{...init,signal:controller.signal});window.SouqLoading?.requestSucceeded?.();return response}
  catch(e){if(e?.name==='TypeError'||(e?.name==='AbortError'&&!source?.aborted))window.SouqLoading?.failed?.();throw e}
  finally{clearTimeout(timer);source?.removeEventListener('abort',abort);window.SouqLoading?.end(token)}
}
const accountSession=window.SouqAccountAccess?.createStorage(localStorage,sessionStorage,'sb-'+new URL(SUPABASE_URL).hostname.split('.')[0]+'-auth-token');
accountSession?.choose("device");
const adminSession=createAdminSession({url:SUPABASE_URL,key:SUPABASE_ANON_KEY,storage:accountSession?.storage||localStorage,location,history,fetchImpl:apiFetch});
const db=createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{accessToken:adminSession.accessToken,global:{fetch:apiFetch}});
db.auth=adminSession.auth;
/* طبقة التخزين: حالياً في متصفح الجهاز. عند الانتقال لتطبيق حقيقي تُستبدل بقاعدة بيانات (Firebase / Supabase). */
const KEY='souq-shatra-online';
const local=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')||{}}catch{return {}}})();
let D={m:[],p:[],o:[],people:[],cart:Array.isArray(local.cart)?local.cart:[],me:null,comm:10,opin:'',cust:local.cust||{name:'',phone:'',addr:''}};
let user=null,profile=null,ownStore=null,refreshId=0,dataReady=false,adminAccessReady=false,adminLoadError=null,adminPhase='قراءة جلسة الهاتف';
let productSaveBusy=false,storeSaveBusy=false;
let storeQuery='';
let driverAccount=null,driverProfile=null,deliverySettings={platform_fee:0,delivery_fee:0,qi_number:''},deliveryOffers=[],deliveryPayments=[],deliveryZones=[];
function savedSellerView(storage,sessionKey){
 try{const session=JSON.parse(storage.getItem(sessionKey)||'null'),id=session?.user?.id;if(!/^[0-9a-f-]{36}$/i.test(id||''))return false;return storage.getItem('souq-shatra-mode-'+id)==='seller';}catch{return false;}
}
// Saved mode chooses only the initial layout; it grants no permissions.
const sellerResumeHint=(()=>{if(document.documentElement.dataset.portal)return false;try{return savedSellerView(localStorage,'sb-'+new URL(SUPABASE_URL).hostname.split('.')[0]+'-auth-token');}catch{return false;}})();

let viewMode=sellerResumeHint?'seller':'guest',geoPoint=null;
const rememberMode=mode=>{viewMode=mode;try{if(user&&mode!=='guest')localStorage.setItem('souq-shatra-mode-'+user.id,mode);else if(!user&&mode!=='guest')sessionStorage.setItem('souq-shatra-pending-role',mode)}catch{}};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({cart:D.cart,cust:D.cust}))}catch{toast('تعذّر حفظ السلة على هذا الجهاز')}};
const check=r=>{if(r.error)throw r.error;return r.data};
function withTimeout(promise,ms=12000){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Object.assign(new Error('انتهت مهلة الاتصال. تحقق من الإنترنت وأعد المحاولة.'),{name:'TimeoutError'})),ms)})]).finally(()=>clearTimeout(timer));
}
function error(e){if(e?.name==='TimeoutError'||e?.name==='TypeError')window.SouqLoading?.failed?.();if(e?.message?.includes('username:')){toast('اسم المستخدم من ٣ إلى ٣٠ حرفًا إنجليزيًا أو رقمًا أو شرطة سفلية، يبدأ بحرف');return;}if(e?.code==='23505'){toast('اسم المستخدم أو رمز النسخة مستخدم بالفعل؛ اختر اسمًا آخر');return;}if(e?.message?.includes('inventory changed')){toast('تغيّر مخزون هذا المنتج أثناء التعديل. أعد فتح المنتج لتحميل الكميات الجديدة ثم احفظ.');return;}if(e?.message?.includes('product unavailable')){toast('المنتج أو الكمية المطلوبة غير متوفرة حاليًا. عدّل الكمية وحاول مجددًا.');return;}if(e?.message?.includes('invalid quantity')){toast('اختر كمية صحيحة من ١ إلى ١٠٠ قطعة للطلب الواحد.');return;}if(e?.message?.includes('customer blocked by store')){toast('هذا الحساب محظور من الطلب في هذا المتجر. تواصل مع البائع.');return;}toast(e?.name==='AbortError'||e?.name==='TimeoutError'?'انتهت مهلة الاتصال. تحقق من الإنترنت وأعد المحاولة.':'تعذّر إكمال العملية: '+(e?.message||e))}
import {readOrders,addressContainsPhone,STAGES,createDeliveryOperations} from './delivery-operations.js?v=173';
function orderRead(){return readOrders(db)}
const STCODE=['new','accepted','delivery','delivered','cancelled'];
const fromOrder=o=>({id:o.id,mid:o.store_id,tracking:o.tracking||{},can_report_late:!!o.can_report_late,delivery_batch_id:o.delivery_batch_id,route_km:o.route_km,customer_lat:o.customer_lat,customer_lng:o.customer_lng,internal:o.internal,customer_action:Array.isArray(o.order_customer_actions)?o.order_customer_actions[0]:o.order_customer_actions,cancel_reason:o.cancel_reason||'',items:(o.order_items||[]).map(i=>({pid:i.product_id,name:i.product_name,price:i.price,q:i.quantity,vid:i.variant_id,variant_snapshot:i.variant_snapshot||{}})),total:o.total,st:Math.max(0,STCODE.indexOf(o.status)),ts:o.created_at,cust:{name:o.customer_name,phone:o.customer_phone||'',addr:o.address,note:o.note}});
function unavailableSession(e){
 return ['refresh_token_not_found','refresh_token_already_used','session_not_found','user_not_found'].includes(e?.code);
}
async function clearUnavailableAccount(){
 check(await withTimeout(db.auth.signOut({scope:'local'})));
 if(user?.id)try{localStorage.removeItem('souq-shatra-mode-'+user.id)}catch{}
 try{sessionStorage.removeItem('souq-shatra-pending-role');sessionStorage.removeItem('souq-role-login');sessionStorage.removeItem('souq-role-request')}catch{}
 user=null;profile=null;ownStore=null;driverAccount=null;driverProfile=null;dataReady=false;adminAccessReady=false;viewMode='guest';
 D.me=null;D.people=[];D.drivers=[];D.driverProfiles=[];D.driverContacts=[];D.pickups=[];D.stockMovements=[];D.o=[];
 deliveryOffers=[];deliveryPayments=[];publicStoreId=null;tab='market';A.close();render();
}
// This device last opened the panel as the admin: show the panel at once while the server re-checks.
// The hint only decides what to draw first; every dataset still loads under the server's own checks.
const ADMIN_HINT='souq-admin-device';
const adminHint=()=>{try{return localStorage.getItem(ADMIN_HINT)==='1'}catch{return false}};
const setAdminHint=on=>{try{on?localStorage.setItem(ADMIN_HINT,'1'):localStorage.removeItem(ADMIN_HINT)}catch{}};
async function refreshAdmin(id,nextUser){
 if(user?.id!==nextUser?.id){
  adminAccessReady=false;dataReady=false;profile=null;ownStore=null;
  D.m=[];D.p=[];D.o=[];D.people=[];D.drivers=[];D.driverProfiles=[];D.pickups=[];D.stockMovements=[];D.variants=[];D.catalog=[];deliveryPayments=[];
 }
 user=nextUser;adminPhase='التحقق من صلاحية الإدارة';
 const result=nextUser?await withTimeout(db.from('profiles').select('*').eq('id',nextUser.id).maybeSingle(),25000):{data:null};
 if(id!==refreshId)return;
 const nextProfile=check(result);
 if(nextUser&&!nextProfile){await clearUnavailableAccount();return refresh()}
 profile=nextProfile;adminAccessReady=true;if(typeof setAdminHint==='function')setAdminHint(!!user&&profile?.role==='admin'&&!profile?.disabled);
 if(!user||profile?.role!=='admin'||profile?.disabled){dataReady=true;render();window.SouqLoading?.recovered?.();return;}
 viewMode='buyer';D.me='owner';D.loading=!dataReady;
 // Show the authorized workspace now; independent datasets load together.
 render();
 adminPhase='تحميل بيانات الإدارة';
 const results=await withTimeout(Promise.all([
  db.from('stores').select('*'),
  db.from('products').select('*').order('created_at',{ascending:false}),
  orderRead().order('created_at',{ascending:false}),
  db.rpc('admin_account_profiles'),
  db.from('catalog_categories').select('*').order('position'),
  db.from('product_variants').select('*'),
  db.from('product_stock_movements').select('*').order('created_at',{ascending:false}).limit(200),
  db.from('delivery_workers').select('*').order('created_at',{ascending:false}),
  db.from('driver_profiles').select('*'),
  db.from('delivery_payments').select('*').order('created_at',{ascending:false}),
  db.from('delivery_settings').select('*').limit(1).maybeSingle(),
  db.from('store_pickups').select('*')
 ]),25000);
 if(id!==refreshId)return;
 const [stores,products,orders,people,catalog,variants,movements,drivers,driverProfiles,payments,settings,pickups]=results.map(check);
 D.catalog=catalog||[];D.variants=variants||[];D.stockMovements=movements||[];D.drivers=drivers||[];D.driverProfiles=driverProfiles||[];D.pickups=pickups||[];D.publicCategories=[];
 deliveryPayments=payments||[];deliverySettings=settings||{platform_fee:0,delivery_fee:0,qi_number:''};
 const sellerOnly=false,approvedStore=null;
  D.m=(sellerOnly?[approvedStore]:stores).map(m=>({id:m.id,prep_time_min:m.prep_time_min,open_time:m.open_time,close_time:m.close_time,name:m.name,phone:m.phone,address:m.address,store_kind:m.store_kind,pickup_address:(D.pickups||[]).find(x=>x.store_id===m.id)?.pickup_address,pickup_latitude:(D.pickups||[]).find(x=>x.store_id===m.id)?.latitude,pickup_longitude:(D.pickups||[]).find(x=>x.store_id===m.id)?.longitude,username:m.username,verified:m.verified,ok:m.approved,removed:m.removed,owner_id:m.owner_id,created_at:m.created_at,description:m.description,image_path:m.image_path||null,image_url:m.image_path?db.storage.from('products').getPublicUrl(m.image_path).data.publicUrl:'',appearance:m.storefront_settings||{}}));
  const variantsByProduct=new Map();for(const v of D.variants||[]){let rows=variantsByProduct.get(v.product_id);if(!rows)variantsByProduct.set(v.product_id,rows=[]);rows.push({...v,img:v.image_path?db.storage.from('products').getPublicUrl(v.image_path).data.publicUrl:''});}
  D.p=products.map(p=>({review_status:p.review_status||'approved',pending_changes:p.pending_changes||null,review_hold:!!p.review_hold,check_id:p.check_id||null,section_request_id:p.section_request_id||null,id:p.id,code:p.code??null,mid:p.store_id,name:p.name,desc:p.description,cat:p.category,price:p.price,compare_at_price:p.compare_at_price??null,stock:p.stock,img:p.image_path?db.storage.from('products').getPublicUrl(p.image_path).data.publicUrl:'',image_path:p.image_path,active:p.active,blocked:p.blocked,sku:p.sku||'',variant:p.variant||'',threshold:p.low_stock_threshold??5,created_at:p.created_at,store_category:p.store_category||'',catalog_category_id:p.catalog_category_id,attributes:p.attributes||{},has_variants:!!p.has_variants,legacy_stock_reserve:p.legacy_stock_reserve||0,variants:variantsByProduct.get(p.id)||[]}));
 D.o=orders.map(o=>({...fromOrder(o),buyer_id:o.buyer_id,driver_id:o.driver_id,platform_fee:o.platform_fee||0,delivery_fee:o.delivery_fee||0}));D.people=people;
 ownStore=D.m.find(m=>m.owner_id===user.id)||null;D.loading=false;dataReady=true;
 render();window.SouqLoading?.recovered?.();
}
async function refresh(){
  const id=++refreshId;
  if(ADMIN_PORTAL){adminLoadError=null;adminPhase='قراءة جلسة الهاتف';render();}
  // Keep the storefront visible while session and product requests finish.
  try{
  const sessionResult=await withTimeout(db.auth.getSession(),ADMIN_PORTAL?25000:12000);
  if(id!==refreshId)return;
  if(unavailableSession(sessionResult.error)){await clearUnavailableAccount();return refresh()}
  const session=check(sessionResult);
  const nextUser=session.session?.user||null;
  if(id!==refreshId)return;
  if(ADMIN_PORTAL)return await refreshAdmin(id,nextUser);
  // Restore the saved identity before querying the marketplace. A slow or failed
  // product/delivery request must never send a signed-in person back to welcome.
  if(user?.id!==nextUser?.id){profile=null;ownStore=null;viewMode='';dataReady=false}
  user=nextUser;
  if(user){
    if(!viewMode){
      try{viewMode=sessionStorage.getItem('souq-shatra-pending-role')||localStorage.getItem('souq-shatra-mode-'+user.id)||''}catch{}
      if(viewMode==='guest')viewMode='';
    }
    if(tab==='welcome'){
      tab=viewMode==='seller'||viewMode==='driver'?'account':'market';
      render();
    }
  }else if(viewMode!=='guest'){
    profile=null;ownStore=null;
    // Every device opens the storefront. Guests choose a role from the account menu.
    viewMode='guest';
    tab='market';
    render();
  }
  const [pr,ms]=await withTimeout(Promise.all([
    nextUser?db.from('profiles').select('*').eq('id',nextUser.id).maybeSingle():Promise.resolve({data:null,error:null}),
    db.from('stores').select('*')
  ]));
  if(id!==refreshId)return;
  const nextProfile=check(pr);
  if(nextUser&&!nextProfile){await clearUnavailableAccount();return refresh()}
  const stores=check(ms);
  const approvedStore=nextUser&&!nextProfile?.disabled?stores.find(m=>m.owner_id===nextUser.id&&m.approved&&!m.removed):null;
  const sellerOnly=!!approvedStore&&nextProfile?.role!=='admin'&&!ADMIN_PORTAL;
  let productQuery=db.from('products').select('*').order('created_at',{ascending:false});
  let orderQuery=nextUser?orderRead().order('created_at',{ascending:false}):Promise.resolve({data:[],error:null});
  let categoryQuery=db.from('seller_categories').select('store_id,name').eq('active',true).is('deleted_at',null);
  if(sellerOnly){productQuery=productQuery.eq('store_id',approvedStore.id);orderQuery=orderQuery.eq('store_id',approvedStore.id);categoryQuery=categoryQuery.eq('store_id',approvedStore.id);}
  const [ps,rs,cs]=await withTimeout(Promise.all([productQuery,orderQuery,categoryQuery]));
  const products=check(ps),orders=check(rs);
  const catalogResult=await withTimeout(db.from('catalog_categories').select('*').order('position'));D.catalog=check(catalogResult)||[];
  const variantResult=products.length?await withTimeout(db.from('product_variants').select('*').in('product_id',products.map(p=>p.id))):{data:[]};D.variants=check(variantResult)||[];
  D.stockMovements=nextUser&&(sellerOnly||nextProfile?.role==='admin')?check(await withTimeout(db.from('product_stock_movements').select('*').order('created_at',{ascending:false}).limit(200))):[];
  for(const c of D.catalog.filter(c=>!c.parent_id&&c.active))if(!CATS.includes(c.name))CATS.push(c.name);
  const people=nextProfile?.role==='admin'&&!nextProfile.disabled?check(await withTimeout(db.from('profiles').select('id,full_name,phone,role,disabled,created_at').order('created_at',{ascending:false}))):[];
  const dl=await withTimeout(Promise.all([
    db.from('delivery_settings').select('*').limit(1).maybeSingle(),
    nextUser?db.from('delivery_workers').select('*').eq('user_id',nextUser.id).maybeSingle():Promise.resolve({data:null}),
    nextUser?db.from('delivery_payments').select('*').order('created_at',{ascending:false}):Promise.resolve({data:[]}),
    nextProfile?.role==='admin'&&!nextProfile.disabled?db.from('delivery_workers').select('*').order('created_at',{ascending:false}):Promise.resolve({data:[]}),
    nextUser?db.from('driver_profiles').select('*').eq('user_id',nextUser.id).maybeSingle():Promise.resolve({data:null}),
    nextUser?db.rpc('assigned_delivery_contacts'):Promise.resolve({data:[]}),
    nextProfile?.role==='admin'&&!nextProfile.disabled?db.from('driver_profiles').select('*'):Promise.resolve({data:[]}),
    nextUser?db.from('store_pickups').select('*'):Promise.resolve({data:[]}),db.from('delivery_zones').select('*').order('name')
  ]));
  // An older deployment can load the rest of the market before the migration is installed.
  if(id!==refreshId)return;
  deliveryZones=dl[8].data||[];deliverySettings=dl[0].data||{platform_fee:0,delivery_fee:0,qi_number:''};
  driverAccount=dl[1].data||null;deliveryPayments=check(dl[2])||[];D.drivers=check(dl[3])||[];
  driverProfile=check(dl[4]);D.driverContacts=check(dl[5])||[];D.driverProfiles=check(dl[6])||[];D.pickups=check(dl[7])||[];
  if(nextUser&&driverAccount?.approved&&driverAccount.amount_due<driverAccount.debt_limit){
    const offers=await withTimeout(db.rpc('delivery_offer_details'));if(id!==refreshId)return;deliveryOffers=check(offers)||[];
  }else deliveryOffers=[];
  if(id!==refreshId)return;
  profile=nextProfile;
  D.publicCategories=check(cs);
  D.m=(sellerOnly?[approvedStore]:stores).map(m=>({id:m.id,prep_time_min:m.prep_time_min,open_time:m.open_time,close_time:m.close_time,name:m.name,phone:m.phone,address:m.address,store_kind:m.store_kind,pickup_address:(D.pickups||[]).find(x=>x.store_id===m.id)?.pickup_address,pickup_latitude:(D.pickups||[]).find(x=>x.store_id===m.id)?.latitude,pickup_longitude:(D.pickups||[]).find(x=>x.store_id===m.id)?.longitude,username:m.username,verified:m.verified,ok:m.approved,removed:m.removed,owner_id:m.owner_id,created_at:m.created_at,description:m.description,image_path:m.image_path||null,image_url:m.image_path?db.storage.from('products').getPublicUrl(m.image_path).data.publicUrl:'',appearance:m.storefront_settings||{}}));
  const variantsByProduct=new Map();for(const v of D.variants||[]){let rows=variantsByProduct.get(v.product_id);if(!rows)variantsByProduct.set(v.product_id,rows=[]);rows.push({...v,img:v.image_path?db.storage.from('products').getPublicUrl(v.image_path).data.publicUrl:''});}
  D.p=products.map(p=>({review_status:p.review_status||'approved',pending_changes:p.pending_changes||null,review_hold:!!p.review_hold,check_id:p.check_id||null,section_request_id:p.section_request_id||null,id:p.id,code:p.code??null,mid:p.store_id,name:p.name,desc:p.description,cat:p.category,price:p.price,compare_at_price:p.compare_at_price??null,stock:p.stock,img:p.image_path?db.storage.from('products').getPublicUrl(p.image_path).data.publicUrl:'',image_path:p.image_path,active:p.active,blocked:p.blocked,sku:p.sku||'',variant:p.variant||'',threshold:p.low_stock_threshold??5,created_at:p.created_at,store_category:p.store_category||'',catalog_category_id:p.catalog_category_id,attributes:p.attributes||{},has_variants:!!p.has_variants,legacy_stock_reserve:p.legacy_stock_reserve||0,variants:variantsByProduct.get(p.id)||[]}));
  ownStore=user?D.m.find(m=>m.owner_id===user.id):null;
  let workspaceRow=null;
  if(ownStore&&canSell()){workspaceRow=check(await withTimeout(db.from('seller_workspace_settings').select('settings').eq('store_id',ownStore.id).maybeSingle()));}
  if(id!==refreshId)return;
  await workspace.load(workspaceRow?.settings,ownStore?.appearance,ownStore?.id||null);
  if(id!==refreshId)return;
  if(sellerOnly){rememberMode('seller');if(!dataReady||!['account','market','listings','myMarket','chats','settings','profilePage','postPage','orders'].includes(tab))tab='account';if(publicStoreId!==approvedStore.id)publicStoreId=null;}
  if(user&&!viewMode)viewMode=nextProfile?.role==='admin'?'buyer':ownStore?.ok&&!ownStore?.removed?'seller':nextProfile?.role==='driver'?'driver':'buyer';
  if(viewMode==='seller'&&!canSell())viewMode='buyer';
  if(user&&viewMode!=='guest'){rememberMode(viewMode);try{sessionStorage.removeItem('souq-shatra-pending-role')}catch{}}
  if(user&&viewMode&&tab==='welcome')tab=viewMode==='seller'||viewMode==='driver'?'account':'market';
  if(!user&&viewMode===''){viewMode='guest';tab='market'}
  D.me=profile?.role==='admin'?'owner':ownStore?.id||null;
  D.o=orders.map(o=>({...fromOrder(o),buyer_id:o.buyer_id,driver_id:o.driver_id,platform_fee:o.platform_fee||0,delivery_fee:o.delivery_fee||0}));
  D.people=people;
  dataReady=true;
  D.cart=D.cart.filter(x=>D.p.some(p=>p.id===x.pid));save();render();resumePurchaseAfterLogin();
  finishAccountEntry();window.SouqLoading?.recovered?.();
  }catch(e){
    if(ADMIN_PORTAL&&id===refreshId){adminLoadError=e;D.loading=false;render();}
    throw e;
  }finally{if(id===refreshId)$('#loading').hidden=true}
}
let acting=0;
async function act(f){const token=window.SouqLoading?.begin();acting++;try{await f();window.SouqLoading?.recovered?.()}catch(e){error(e)}finally{acting--;window.SouqLoading?.end(token)}}
const $=s=>document.querySelector(s),fmt=n=>(+n||0).toLocaleString('en-US')+' د.ع';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID();
const CATS=['مواد غذائية','خضار وفواكه','تمور','ملابس','أجهزة','منزلية','أخرى'],CI=['🛒','🥬','🌴','👕','📱','🏠','📦'];
const CP=['<path d="M4 9h20l-2 14H6L4 9Zm5-4v4m10-4v4M9 14h10m-9 5h8"/>','<path d="M16 25c-7-3-9-9-4-14 5 1 8 6 4 14Zm1-2c-2-9 3-15 11-16 1 8-3 14-11 16ZM6 10C5 6 8 4 11 5"/>','<path d="M16 27V10m0 3C10 11 7 9 5 5c6-1 10 1 11 5m0 3c4-5 8-7 12-7-1 5-5 8-12 9M11 27h10"/>','<path d="m10 5-6 4 3 6 3-2v14h12V13l3 2 3-6-6-4-4 4h-4l-4-4Z"/>','<rect x="9" y="3" width="14" height="26" rx="2"/><path d="M14 25h4M12 7h8"/>','<path d="m3 14 13-10 13 10M7 13v15h18V13M13 28v-9h6v9"/>','<path d="M4 10 16 4l12 6v16l-12 5-12-5V10Zm0 0 12 6 12-6M16 16v15"/>'];
// The admin page has no shared icon set; these icons render only on the site.
const flowIcon=name=>globalThis.SouqFigmaUI?.icon?.(name)||'';
const catIcon=i=>`<svg viewBox="0 0 32 32" aria-hidden="true">${CP[i]||CP[6]}</svg>`;
const ST=['جديد','قيد التجهيز','خرج للتوصيل','تم التسليم','ملغي'];
const mrec=id=>D.m.find(x=>x.id===id)||{};
const mname=id=>id==='owner'?(ownStore?.name||'سوق الشطرة'):mrec(id).name||'—';
const mok=id=>id==='owner'||!!mrec(id).ok&&!mrec(id).removed;
const thumb=p=>p.img&&(p.img.startsWith('data:image/')||p.img.startsWith('https://'))?`<img src="${esc(p.img)}" loading="lazy" decoding="async" alt="">`:`<span class="thumb-icon">${catIcon(Math.max(0,CATS.indexOf(p.cat)))}</span>`;
const prod=id=>D.p.find(x=>x.id===id);
const sid=o=>'#'+o.id.slice(-4).toUpperCase();
const when=t=>new Date(t).toLocaleString('ar-IQ-u-nu-latn',{dateStyle:'medium',timeStyle:'short'});
let publicStoreId=new URLSearchParams(location.search).get('store');
if(!/^[0-9a-f-]{36}$/i.test(publicStoreId||''))publicStoreId=null;
const ADMIN_PORTAL=document.documentElement.dataset.portal==='admin';
let adminSearch='',adminFilter='all',adminDetail=null,checkoutNote='',cartReceipt=null;
const catalogParams=new URLSearchParams(location.search);
const catalogEntry=location.pathname.endsWith('/catalog.html');
let tab=publicStoreId?'market':catalogParams.get('view')==='stores'?'stores':catalogParams.get('view')==='materials'||catalogEntry?'catalog':'market',cat=catalogEntry?(catalogParams.get('category')||'all').slice(0,80):'all',q=catalogEntry?(catalogParams.get('q')||'').slice(0,200):'',dt='p',cur=null,infoRole='seller',adminTab='overview',bannerIndex=0;
const BANNERS=[['icons/shatra-river.jpeg','اكتشفوا سحر الشطرة'],['icons/shatra-square.jpeg','اكتشفوا أسواق الشطرة'],['icons/shatra-bridge.jpeg','الشطرة تجمعنا']];
const filt={min:'',max:'',sort:'newest',condition:'all',location:''};
if(catalogEntry){for(const k of ['min','max']){const v=catalogParams.get(k);if(v!==null&&v!==''&&Number.isFinite(+v)&&+v>=0)filt[k]=v}if(['newest','oldest','cheap','expensive'].includes(catalogParams.get('sort')))filt.sort=catalogParams.get('sort')}
const PURCHASE_RETURN_KEY=KEY+'-purchase-return';
function validPurchaseReturn(value){
 if(!value||!(/^[0-9a-f-]{36}$/i.test(value.pid||'')))return null;
 const n=Number(value.n);if(!Number.isInteger(n)||n<1||n>100)return null;
 const vid=value.vid==null||value.vid===''?null:value.vid;if(vid&&!/^[0-9a-f-]{36}$/i.test(vid))return null;
 return {pid:value.pid,vid,n,tab:['market','catalog','stores','cartPage'].includes(value.tab)?value.tab:'market',publicStoreId:/^[0-9a-f-]{36}$/i.test(value.publicStoreId||'')?value.publicStoreId:null,cat:String(value.cat||'all').slice(0,80),q:String(value.q||'').slice(0,200),filt:value.filt&&typeof value.filt==='object'?value.filt:{}};
}
function readPurchaseReturn(){
 const params=new URLSearchParams(location.search);
 if(params.has('resumeProduct'))return validPurchaseReturn({pid:params.get('resumeProduct'),vid:params.get('resumeVariant'),n:Number(params.get('resumeQuantity')||1),tab:catalogEntry?'catalog':'market',publicStoreId,cat,q,filt});
 try{return validPurchaseReturn(JSON.parse(sessionStorage.getItem(PURCHASE_RETURN_KEY)||'null'))}catch{return null}
}
let pendingPurchase=readPurchaseReturn();
function clearPurchaseReturn(){
 pendingPurchase=null;try{sessionStorage.removeItem(PURCHASE_RETURN_KEY)}catch{}
 const url=new URL(location.href);if(url.searchParams.has('resumeProduct')){for(const key of ['resumeProduct','resumeVariant','resumeQuantity'])url.searchParams.delete(key);history.replaceState(null,'',url)}
}
function purchaseAuthRedirect(){
 const url=new URL(location.href);url.hash='';
 if(pendingPurchase){url.searchParams.set('resumeProduct',pendingPurchase.pid);if(pendingPurchase.vid)url.searchParams.set('resumeVariant',pendingPurchase.vid);else url.searchParams.delete('resumeVariant');url.searchParams.set('resumeQuantity',pendingPurchase.n)}
 return url.href;
}
function requirePurchaseLogin(){
 if(user)return false;
 pendingPurchase=validPurchaseReturn({pid:cur.p.id,vid:cur.vid||null,n:cur.n,tab,publicStoreId,cat,q,filt:{...filt}});
 try{sessionStorage.setItem(PURCHASE_RETURN_KEY,JSON.stringify(pendingPurchase))}catch{}
 rememberMode('buyer');lsheet('m');return true;
}
function resumePurchaseAfterLogin(){
 if(!pendingPurchase||!user||!dataReady||ADMIN_PORTAL)return false;
 const destination=pendingPurchase;
 if(profile?.disabled||sellerAccount()){clearPurchaseReturn();A.close();toast(profile?.disabled?'هذا الحساب معطّل':'سجّل بحساب زبون لشراء المادة');return false}
 const p=prod(destination.pid);
 if(!p||!p.active||p.blocked||!mok(p.mid)){clearPurchaseReturn();A.close();toast('هذه المادة لم تعد متاحة للشراء');return false}
 tab=destination.tab;publicStoreId=destination.publicStoreId;cat=destination.cat;q=destination.q;Object.assign(filt,destination.filt);
 A.close();render();cur={p,n:destination.n,vid:destination.vid};
 if(p.has_variants&&!p.variants?.some(v=>v.id===cur.vid&&!v.archived))cur.vid=null;
 clearPurchaseReturn();psheet();return true;
}
function openCatalog(){const url=new URL('catalog.html',location.href);if(cat!=='all')url.searchParams.set('category',cat);if(q)url.searchParams.set('q',q);for(const k of ['min','max'])if(filt[k]!=='')url.searchParams.set(k,filt[k]);url.searchParams.set('sort',filt.sort);location.assign(url.href)}

function toast(t,kind){showAlert(t,kind)}
const pageNav=window.SouqPageNavigation?.create()||null;
const backIcon='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 5 7 7-7 7M16 12H3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function trackPage(){if(!ADMIN_PORTAL&&!db.preview)pageNav?.track({tab,dt,publicStoreId,cat,q,filt:{...filt},url:location.href,scroll:window.scrollY||0},(user?.id||'guest')+':'+viewMode);}
function pageBackbar(){
 if(ADMIN_PORTAL||db.preview||!pageNav)return;
 document.body.dataset.mainPage=tab;
 document.querySelectorAll('.header-page-back').forEach(el=>el.remove());
 const view=$('#view'),root=viewMode==='seller'?'account':'market';
 const nativeBack=view.querySelector('[data-a="back"],[data-s="recordsBack"]');
 const atHome=!publicStoreId&&(tab===root||(viewMode==='seller'&&tab==='market'));
 const needed=!atHome;
 document.body.classList.toggle('has-page-back',!!needed);
 if(!needed)return;
 const bar=view.querySelector('.sw-sitebar')||$('.topline');
 if(!bar)return;
 const button=nativeBack||document.createElement('button');
 button.type='button';button.className='header-page-back '+(bar.classList.contains('sw-sitebar')?'sw-icon':'header-icon');
 if(!nativeBack)button.dataset.a='back';
 button.setAttribute('aria-label','الرجوع إلى الواجهة السابقة');button.title='رجوع';button.innerHTML=backIcon;
 bar.prepend(button);
}
function closePage(){
 if($('#sheet').classList.contains('auth-sheet')&&pendingPurchase)clearPurchaseReturn();
 window.SouqLocationPicker?.close();
 $('#shade').hidden=true;pageNav?.closeSheets();$('.app').inert=false;
}
function goBack(){
 if(!$('#shade').hidden){
  window.SouqLocationPicker?.close();
  const previous=pageNav?.backSheet();
  if(pendingPurchase&&$('#sheet').classList.contains('auth-sheet')&&!previous?.className?.includes('auth-sheet'))clearPurchaseReturn();
  if(previous){$('#sheet').replaceChildren(...previous.nodes);$('#sheet').className=previous.className;$('#shade').className=previous.shadeClass;cur=previous.cur;infoRole=previous.infoRole;$('#sheet').scrollTop=previous.scroll;$('#sheet [data-a="back"],#sheet [data-a="close"]')?.focus();return;}
  closePage();return;
 }
 captureCheckout();
 const previous=pageNav?.backRoute();
 if(previous){({tab,dt,publicStoreId,cat,q}=previous);Object.assign(filt,previous.filt);history.replaceState(null,'',previous.url);render();scrollTo(0,previous.scroll||0);return;}
 publicStoreId=null;tab=viewMode==='seller'?'account':'market';render();scrollTo(0,0);
}

// Right after approving a driver: one tap opens WhatsApp with the message ready.
function tellDriver(id){const d=D.driverProfiles?.find(p=>p.user_id===id),p=D.people.find(x=>x.id===id),name=d?.full_name||p?.full_name||'';
 tellSheet(name,d?.phone||p?.phone,driverApprovedText(name));}
function tellSheet(name,phone,text){sheet(head('تمت الموافقة على المندوب')+`<div class="admin-tell-box"><p>أبلغ ${esc(name||'المندوب')} الآن ليعود إلى التطبيق. الرسالة جاهزة.</p>${tellApproved(phone,text)}</div><button class="alt" data-a="close">لاحقًا</button>`);}
function sheet(h){
 window.SouqLocationPicker?.close();
 const el=$('#sheet'),shade=$('#shade');
 if(!ADMIN_PORTAL&&!db.preview){const key=(h.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/)?.[1]||h.slice(0,80))+'|'+(cur?.p?.id||cur?.id||'');pageNav?.openSheet(key,shade.hidden?null:{nodes:Array.from(el.childNodes),className:el.className,shadeClass:shade.className,scroll:el.scrollTop,cur:cur?{...cur}:null,infoRole},{cur:cur?{...cur}:null,infoRole});$('.app').inert=true;}
 shade.classList.remove('auth-open');el.classList.remove('auth-sheet');el.innerHTML=h;shade.hidden=false;el.scrollTop=0;
 const c=$('#sheet [data-a="back"],#sheet [data-a="close"]');c&&c.focus();
}
const head=t=>`<div class="sh"><h2>${t}</h2><button class="x" data-a="${ADMIN_PORTAL?'close':'back'}" aria-label="${ADMIN_PORTAL?'إغلاق':'الرجوع إلى الواجهة السابقة'}">${ADMIN_PORTAL?'✕':backIcon}</button></div>`;
// Where a typed section goes (sectionOpen): what the admin chose so far, the search, and the two bodies of the box.
let sectionPlace=null;
function sectionEntry(catalog,id){const c=id&&(catalog||[]).find(x=>x.id===id&&x.active!==false);if(!c)return null;if(!c.parent_id)return {id:c.id,name:c.name,parent:''};const p=catalog.find(x=>x.id===c.parent_id&&x.active!==false);return p?{id:c.id,name:c.name,parent:p.name}:null}
// Names that hold what was typed, then close spellings, then what sits inside a section with that name.
function findSections(typed,catalog,limit=8){
 const {key,similar}=window.SouqProductHelp,t=key(typed);if(!t)return [];
 const all=(catalog||[]).map(c=>sectionEntry(catalog,c.id)).filter(Boolean),at=e=>(' '+key(e.name)).indexOf(' '+t)>=0?0:key(e.name).includes(t)?1:9;
 const named=all.filter(e=>at(e)<9).sort((a,b)=>at(a)-at(b)||Number(!!a.parent)-Number(!!b.parent));
 const found=[...named,...similar(typed,catalog,limit).map(e=>sectionEntry(catalog,e.id)),...all.filter(e=>e.parent&&key(e.parent).includes(t))];
 return found.filter((e,i)=>e&&found.findIndex(x=>x?.id===e.id)===i).slice(0,limit);
}
function sectionFoundHtml(s,catalog){
 const typed=s.find.trim(),list=typed?findSections(typed,catalog):window.SouqProductHelp.similar(s.name,catalog,4).map(e=>sectionEntry(catalog,e.id)).filter(Boolean);
 if(!list.length)return `<p class="note">${typed?'لا يوجد قسم بهذا الاسم. جرّب كلمة أخرى.':'اكتب أول حروف القسم ليظهر هنا.'}</p>`;
 return `<p class="note">${typed?'اضغط على القسم لاختياره':'أقرب الأقسام إلى الاسم المكتوب'}</p>`+list.map(e=>`<button type="button" class="admin-place-row" data-a="sectionPick" data-v="${esc(e.id)}"><b>${esc(e.name)}</b><small>${e.parent?'داخل '+esc(e.parent):'قسم رئيسي'}</small></button>`).join('');
}
const sectionNameField=s=>`<label for="secName">اسم القسم كما يراه الزبائن</label><input id="secName" maxlength="80" autocomplete="off" value="${esc(s.name)}">`;
function sectionInsideHtml(s,catalog){
 const t=s.target,id=esc(s.q.id),goods=Number(s.q.products)>1?'المنتجات':'المنتج';
 if(!t)return `<label for="secFind">ابحث عن القسم</label><input id="secFind" type="search" enterkeyhint="search" autocomplete="off" placeholder="مثال: ملابس" value="${esc(s.find)}"><div id="secFound" class="admin-place-found" aria-live="polite">${sectionFoundHtml(s,catalog)}</div>`;
 const move=main=>`<button type="button" ${main?'class="buy" ':''}data-a="sectionMerge" data-v="${id}">انقل ${goods} إلى «${esc(t.name)}» فقط</button><p class="note">لا يُضاف قسم جديد.</p>`;
 return `<div class="admin-place-picked"><span><small>${t.parent?'داخل '+esc(t.parent):'قسم رئيسي'}</small><b>${esc(t.name)}</b></span><button type="button" data-a="sectionUnpick">تغيير</button></div>`
  +(t.parent?move(true):`${sectionNameField(s)}<button type="button" class="buy" data-a="sectionApprove" data-v="${id}">أضفه قسما داخل «${esc(t.name)}»</button><p class="note">يظهر قسم فرعي جديد، وينتقل إليه ${goods}.</p><p class="admin-place-or">أو</p>${move(false)}`);
}
function paintSectionPlace(){
 const s=sectionPlace,main=$('#secMain'),inside=$('#secInside');if(!s||!main||!inside)return;const on=s.mode==='main';main.hidden=!on;inside.hidden=on;
 main.innerHTML=on?`${sectionNameField(s)}<button type="button" class="buy" data-a="sectionApprove" data-v="${esc(s.q.id)}">أضفه قسما رئيسيا</button>`:'';
 inside.innerHTML=on?'':sectionInsideHtml(s,D.catalog);
}
const val=id=>($('#'+id)||{}).value?.trim()||'';
// Confirmations are a small centred box, never a full page.
function confirmBox(title,msg,ok,onOk,danger=false,no='تراجع'){
 if(!document.getElementById('confirmBoxCss')){const st=document.createElement('style');st.id='confirmBoxCss';st.textContent='.confirm-modal{position:fixed;inset:0;z-index:999;display:grid;place-items:center;padding:16px;background:#0d0f1a8c}.confirm-card{width:min(100%,340px);background:var(--bg,#fff);color:var(--ink,#1c1f33);border-radius:20px;padding:22px 18px 16px;text-align:center;box-shadow:0 18px 50px #0006}.confirm-card h2{margin:0 0 8px;font-size:19px}.confirm-card p{margin:0 0 18px;line-height:1.7;font-size:14.5px;opacity:.85}.confirm-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}.confirm-actions button{padding:13px 8px;border-radius:13px;font-weight:700;font-size:15px;cursor:pointer}.confirm-ok{background:#2e3a8c;color:#fff;border:0}.confirm-ok.danger{background:#b3261e}.confirm-no{background:transparent;color:inherit;border:1px solid #9aa0b866}';document.head.append(st)}
 document.querySelector('.confirm-modal')?.remove();
 const box=document.createElement('div');box.className='confirm-modal';box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');
 box.innerHTML=`<div class="confirm-card"><h2>${title}</h2><p>${msg}</p><div class="confirm-actions"><button class="confirm-ok${danger?' danger':''}">${ok}</button><button class="confirm-no">${no}</button></div></div>`;
 const close=()=>box.remove();
 box.addEventListener('click',e=>{e.stopPropagation();if(e.target===box||e.target.closest('.confirm-no'))close();else if(e.target.closest('.confirm-ok')){close();onOk()}});
 box.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 document.body.append(box);box.querySelector('.confirm-no').focus();
}
const ask=(msg,act,v)=>confirmBox('تأكيد',msg,'نعم',()=>A[act]?.(v,null),/إلغاء|حذف|إزالة|تعطيل|رفض|إيقاف/.test(msg));

const sellerAccount=()=>!!user&&profile?.role!=='admin'&&!profile?.disabled&&!!(ownStore?.ok&&!ownStore?.removed);
function buyerAccountLogin(){if(db.preview){db.preview.selectRole('buyer');return}sheet(head('الدخول بحساب زبون')+'<p>هذا حساب متجرك. لتصفح السوق والشراء، سجّل الخروج وادخل بحساب زبون آخر.</p><button class="buy" data-a="loginBuyerAccount">تسجيل الخروج والدخول كزبون</button><button class="alt" data-a="close">البقاء في متجري</button>')}
const canSell=()=>!!user&&!profile?.disabled&&(profile?.role==='admin'||!!(ownStore?.ok&&!ownStore?.removed));

function confirmProductDelete(id,source){
 if(ADMIN_PORTAL){ask('حذف هذا المنتج؟','pdel2',id);return;}
 const trigger=source||Array.from(document.querySelectorAll('[data-a="pdel"]')).find(el=>el.dataset.v===id);
 const card=trigger?.closest('.sw-product,.item,.owner-product');
 if(!card){toast('افتح قائمة المنتجات لتأكيد حذف المنتج');return;}
 document.querySelectorAll('.product-delete-confirm').forEach(el=>el.remove());
 const panel=document.createElement('div');panel.className='product-delete-confirm';panel.setAttribute('role','group');panel.setAttribute('aria-label','تأكيد حذف المنتج');
 panel.innerHTML='<p>هل تريد حذف هذا المنتج؟</p><div><button type="button" data-a="pdel2" data-v="'+esc(id)+'">حذف</button><button type="button" data-a="cancelProductDelete">تراجع</button></div>';
 card.append(panel);panel.querySelector('[data-a="cancelProductDelete"]')?.focus();
}

function buyerEntry(){
 sessionStorage.removeItem('souq-role-request');sessionStorage.removeItem('souq-role-login');sessionStorage.removeItem('souq-seller-onboarding');
 closeAccountMenu();accountSession?.choose('device');rememberMode('buyer');
 if(user){tab='market';A.close();render();return}
 lsheet('m');
}
function roleAccess(role){
 clearPurchaseReturn();closeAccountMenu();const seller=role==='seller',name=seller?'بائع':'عامل توصيل',request=seller?'اطلب الانضمام كتاجر':'اطلب الانضمام كسائق توصيل';
 sheet(head('الدخول ك'+name)+`<p>هل لديك حساب في سوق الشطرة؟</p><button class="buy" data-a="roleExisting" data-v="${role}">نعم، لدي حساب</button><p class="auth-switch">ليس لديك حساب؟ <button data-a="roleRequest" data-v="${role}">${request}</button></p>`);
}
async function existingRole(role){
 if(!['seller','driver'].includes(role))return;
 if(user&&((role==='seller'&&canSell())||(role==='driver'&&driverAccount))){rememberMode(role);tab='account';A.close();render();return}
 if(user){check(await db.auth.signOut());user=null;profile=null;ownStore=null;driverAccount=null;driverProfile=null;dataReady=false;D.o=[];D.cart=[];save()}
 accountSession?.choose('device');sessionStorage.removeItem('souq-role-request');sessionStorage.setItem('souq-role-login',role);rememberMode(role);lsheet('m');
}
function requestRole(role){
 if(!['seller','driver'].includes(role))return;
 sessionStorage.removeItem('souq-role-login');
 if(user){if(role==='seller')sellerRequest();else{rememberMode('driver');driverWorkspace.application()}return}
 accountSession?.choose('device');sessionStorage.setItem('souq-role-request',role);rememberMode(role);lsheet('r');
}
function finishAccountEntry(){
 if(!user||ADMIN_PORTAL)return;
 let request='',role='';try{request=sessionStorage.getItem('souq-role-request')||'';role=sessionStorage.getItem('souq-role-login')||'';if(sessionStorage.getItem('souq-seller-onboarding')==='1')request='seller';sessionStorage.removeItem('souq-role-request');sessionStorage.removeItem('souq-role-login');sessionStorage.removeItem('souq-seller-onboarding')}catch{}
 if(request==='seller'){sellerRequest();return}
 if(request==='driver'){rememberMode('driver');driverWorkspace.application();return}
 if(!['seller','driver'].includes(role))return;
 const exists=role==='seller'?!!ownStore:!!driverAccount;
 if(exists){if(role==='seller'&&!canSell())sellerRequest();else{rememberMode(role);tab='account';render()}return}
 sheet(head('هذا الحساب غير مسجّل '+(role==='seller'?'كتاجر':'كسائق توصيل'))+`<p>استخدم بريدك أو حساب Google المرتبط بحسابك القديم، أو أرسل طلب انضمام بهذا الحساب.</p><button class="buy" data-a="roleRequest" data-v="${role}">${role==='seller'?'طلب الانضمام كتاجر':'طلب الانضمام كسائق توصيل'}</button><button class="alt" data-a="roleExisting" data-v="${role}">الدخول بحساب آخر</button>`);
}
function sellerRequest(){
 if(db.preview){db.preview.selectRole('seller');return}
 closeAccountMenu();
 if(user&&canSell()&&ownStore){rememberMode('seller');tab='account';render();return}
 if(!user){requestRole('seller');return}
 tab='sellerJoin';render();scrollTo(0,0);
}
const STORE_KINDS=[['physical','محل في المدينة'],['online','متجر إلكتروني / من البيت'],['social','صفحة على مواقع التواصل (إنستغرام، تيك توك، فيسبوك)'],['personal','بائع فردي (قطعة أو سلعة واحدة)'],['other','غير ذلك']];
function storeLocationFields(prefix,m){
 const kind=m?.store_kind||'',address=m?.pickup_address||m?.address||'',id=prefix==='join'?'joinAddress':'editStoreAddress';
 return `<label for="${prefix}StoreKind">نوع المتجر</label><select id="${prefix}StoreKind" required data-location="${prefix}"><option value="">اختر نوع المتجر</option>${STORE_KINDS.map(([k,t])=>`<option value="${k}" ${kind===k?'selected':''}>${t}</option>`).join('')}</select><label id="${prefix}LocationLabel" for="${id}">${kind&&kind!=='physical'?'عنوان استلام البضاعة للسائق':'عنوان المحل أو المتجر'}</label><input id="${id}" required maxlength="500" autocomplete="street-address" value="${esc(address)}"><p class="op-location-note" id="${prefix}LocationNote">${kind&&kind!=='physical'?'عنوان الاستلام خاص بك وبالسائق المكلّف، ولا يظهر للزبائن.':'اكتب المدينة والحي وأقرب نقطة دالة. عنوان المحل يظهر للزبائن ولسائق التوصيل.'}</p>`;
}
function sellerJoinPage(){
 if(!user){sellerRequest();return}
 const names=(profile?.full_name||'').trim().split(/\s+/),first=names.shift()||'',last=names.join(' '),pending=ownStore&&!ownStore.ok&&!ownStore.removed;
 $('#view').innerHTML=`<div class="box"><button class="profile-link" data-a="tab" data-v="market">سوق الشطرة · الرئيسية</button><h1>${pending?'طلبك بانتظار موافقة الإدارة':'طلب الانضمام كتاجر'}</h1><p>${pending?'وصل طلبك إلى المدير. يمكنك تحديث بياناته أدناه، وستفتح أدوات متجرك بعد الموافقة.':'أكمل البيانات لتصل إلى لوحة المدير. لا يُفعّل المتجر قبل الموافقة.'}</p><p dir="ltr">${esc(user.email||'')}</p><form id="sellerJoinForm"><label for="sellerFirst">الاسم الأول</label><input id="sellerFirst" required maxlength="80" autocomplete="given-name" value="${esc(first)}"><label for="sellerLast">اسم العائلة</label><input id="sellerLast" required maxlength="80" autocomplete="family-name" value="${esc(last)}"><label for="joinStoreName">اسم المتجر</label><input id="joinStoreName" required maxlength="100" value="${esc(ownStore?.name||'')}"><label for="joinPhone">رقم الهاتف</label><input id="joinPhone" type="tel" required inputmode="tel" autocomplete="tel" value="${esc(ownStore?.phone||profile?.phone||'')}">${storeLocationFields('join',ownStore)}<label for="joinDescription">نبذة عن نشاط المتجر</label><textarea id="joinDescription" maxlength="1000">${esc(ownStore?.description||'')}</textarea><button class="buy" type="submit" data-a="submitSellerJoin">${pending?'تحديث بيانات الطلب':'إرسال الطلب إلى الإدارة'}</button></form></div>`;
 $('#sellerJoinForm').addEventListener('submit',e=>{e.preventDefault();A.submitSellerJoin()});
}
/* ===== الواجهات ===== */
function sellerResume(){
 document.body.classList.add('seller-workspace');
 document.body.classList.remove('welcome-mode','profile-mode','buyer-cart-mode');
 $('.tabs').hidden=true;
 $('#view').innerHTML='<div class="sw-sitebar seller-session-brand" aria-label="سوق الشطرة"><span></span><span class="sw-sitebrand"><img src="icons/shatra-smile-display-v139.png" alt=""><b>سوق الشطرة</b></span></div>';
}

function render(){
  trackPage();
  if(document.documentElement)delete document.documentElement.dataset.sellerResume;
  activity.sync();
  if(db.preview?.isHome()){db.preview.home();return;}
  if(ADMIN_PORTAL){renderAdminPortal();return}
  if(pendingPurchase&&!dataReady&&!db.preview){$('.tabs').hidden=true;$('#view').innerHTML='<div class="empty" role="status">جارٍ العودة إلى المادة…</div>';return}
  try{if(user&&sessionStorage.getItem('souq-admin-return')==='1'){sessionStorage.removeItem('souq-admin-return');location.replace('admin.html');return}}catch{}
  // Public browsing must not wait for account, delivery or workspace requests.
  // Private actions still use the existing account checks and database policies.
  if(!dataReady&&viewMode==='seller'&&!db.preview&&!publicStoreId){sellerResume();return}
  if(sellerAccount())viewMode='seller';
  if(dataReady&&viewMode==='seller'&&!canSell())viewMode='buyer';
  if(canSell()&&viewMode==='seller'&&ownStore){if(publicStoreId&&publicStoreId!==ownStore.id)publicStoreId=null;if(!['account','market','listings','myMarket','chats','settings','profilePage','postPage','orders'].includes(tab))tab='account';}
  window.SouqTheme.set(window.SouqTheme.get(),false);
  document.body.classList.toggle('demo-mode',!!window.SouqDemo?.isActive());
  if(window.SouqDemo?.isActive()){document.body.classList.remove('seller-workspace','seller-storefront');document.getElementById('sellerNav')?.remove();}
  if(window.SouqDemo?.isActive()){window.SouqDemo.render();return}
  closeAccountMenu();
  document.body.classList.remove('welcome-mode','profile-mode');document.body.classList.toggle('buyer-cart-mode',tab==='cartPage');const searchInput=$('#q');if(searchInput&&searchInput.value!==q)searchInput.value=q;
  if(publicStoreId&&tab==='market'){workspace.storefront(publicStoreId);pageBackbar();return;}
  if(workspace.render(tab)){activity.sync();pageBackbar();return;}
  const n=D.cart.reduce((s,c)=>s+c.q,0);
  document.body.classList.toggle('welcome-mode',tab==='welcome');
  document.body.classList.toggle('profile-mode',tab==='profilePage');
  $('.tabs').hidden=tab==='welcome';
  const sellerView=canSell()&&viewMode==='seller';
  const marketButton=$('.tabs [data-v="myMarket"]');marketButton.innerHTML=`<span class="navicon">${sellerView?'▤':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h3l3 13h11l3-9H6M9 20h.01M18 20h.01" stroke-linecap="round" stroke-linejoin="round"/></svg>' }</span>${sellerView?'إعلاناتي':'السلة'}<i id="cc" hidden></i>`;
  const roleNav=$('.tabs [data-v="chats"]');roleNav.innerHTML=viewMode==='driver'?'<span class="navicon">▣</span>التوصيل':'<span class="navicon">▣</span>الطلبات';
  const badge=$('#cc');badge.textContent=n;badge.hidden=!n;
  document.querySelectorAll('.tabs button').forEach(b=>b.dataset.v===(['account','profilePage','settings'].includes(tab)?'settings':tab==='cartPage'?'myMarket':tab)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  ({welcome,market,catalog:market,stores:storesPage,orders,account,chats,listings,admin,categories,myMarket,cartPage:csheet,searchPage,postPage,settings,profilePage,sellerJoin:sellerJoinPage})[tab]();
  if(viewMode==='seller'&&canSell()&&ownStore)($('#view .sw-shell')||$('#view')).insertAdjacentHTML('afterbegin',workspace.chrome());
  activity.sync();pageBackbar();
}
function welcome(){
  $('#view').innerHTML=`<div class="welcome"><div class="welcome-content"><h1>أهلًا بك في سوق الشطرة</h1><p>اختر دورك مرة واحدة، ويمكنك شراء المنتجات من أي حساب</p>${bannerHtml()}<div class="welcome-roles"><button class="welcome-option" data-a="enter" data-v="buyer" aria-label="الدخول كزبون"><span class="symbol"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="15" r="7" fill="#F0C3A5"/><path d="M26 12q6-9 13 0v4H26Z" fill="#443a31"/><path d="M23 26q8-8 18 0l4 17H19Z" fill="#b49f8e"/><path d="M20 29l-5 11m29-11 5 11"/><path d="M9 38h46l-6 16H15Z" fill="#b69070"/><path d="M17 38l4 16m8-16 1 16m8-16-1 16m10-16-4 16M14 47h36" stroke="#48392d"/><path d="M24 35l4 5m12-5-4 5"/></svg></span><strong>زبون</strong></button><button class="welcome-option" data-a="enter" data-v="seller" aria-label="الدخول كبائع"><span class="symbol"><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="35" width="48" height="19" rx="2" fill="#8e7057"/><rect x="12" y="39" width="40" height="9" rx="1" fill="#e5d5c7"/><rect x="18" y="27" width="26" height="8" rx="1" fill="#8BB8A4"/><rect x="21" y="15" width="23" height="14" rx="2" fill="#e5d5c7"/><rect x="25" y="18" width="15" height="8" fill="#A4CFB8"/><path d="M26 33h12m-30 2h48M21 44h8m6 0h8M9 55h46"/><rect x="8" y="16" width="10" height="15" rx="1" fill="#F2DAB4"/><path d="M11 20h4m-4 4h4"/></svg></span><strong>بائع</strong></button><button class="welcome-option" data-a="enter" data-v="driver" aria-label="الدخول كعامل توصيل"><span class="symbol"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="17" cy="49" r="8" fill="#efeae5"/><circle cx="49" cy="49" r="8" fill="#efeae5"/><circle cx="17" cy="49" r="3" fill="#866c56"/><circle cx="49" cy="49" r="3" fill="#866c56"/><path d="M17 49l9-17h17l6 17H17Zm9-17 11 17m-1-17 7 17M12 32h15" fill="#c8b2a0"/><rect x="6" y="24" width="16" height="14" rx="2" fill="#D99A5E"/><path d="M6 29h16m-8-5v14"/><circle cx="38" cy="17" r="6" fill="#EFC4A9"/><path d="M31 15q1-9 11-6l2 7Z" fill="#453b33"/><path d="M33 24l-7 9 12 4 7-13-7-3Z" fill="#ae9580"/><path d="M38 37l6 10m-16-14-6 13"/></svg></span><strong>عامل توصيل</strong></button></div></div><button class="welcome-guest" data-a="enter" data-v="guest"><span>الدخول كضيف دون تسجيل</span></button></div>`;
}
function profilePage(){
 if(canSell()&&viewMode==='seller'&&ownStore){$('#view').innerHTML=`<div class="sw-shell"><section class="sw-card"><h1>حساب متجري</h1><h2>${esc(ownStore.name)}</h2>${ownStore.username?`<p dir="ltr">@${esc(ownStore.username)}</p>`:''}<p>${esc(profile?.full_name||'')}</p><p dir="ltr">${esc(user.email||'')}</p><p>رقم الحساب: <span dir="ltr">${esc(user.id)}</span></p><p dir="ltr">${esc(profile?.phone||ownStore.phone||'')}</p><p>${esc(ownStore.address||'')}</p><div class="sw-actions"><button data-a="editprofile">تعديل بيانات حسابي</button><button data-a="storeEdit">تعديل معلومات المتجر</button><button data-a="editEmail">تغيير البريد الإلكتروني</button></div></section><section class="sw-card"><button class="sw-primary" data-a="tab" data-v="account">العودة إلى إدارة متجري</button><button data-a="switchrole" data-v="buyer">الدخول بحساب زبون</button><button data-a="changeaccount">تسجيل الخروج</button></section></div>`;return}
 if(!user){$('#view').innerHTML='<div class="box"><h2>حساب سوق الشطرة</h2><p>تستطيع تصفح السوق كضيف. سجّل الدخول للشراء أو البيع أو العمل بالتوصيل.</p><button class="buy" data-a="enter" data-v="buyer">الدخول كزبون</button><button class="alt" data-a="enter" data-v="seller">بائع</button><button class="alt" data-a="enter" data-v="driver">الدخول كعامل توصيل</button></div>';return}
 const name=profile?.full_name||user.user_metadata?.full_name||'مستخدم سوق الشطرة';
 const mine=D.o.filter(o=>o.buyer_id===user.id),completed=mine.filter(o=>o.st===3),last=mine.length?new Date(mine[0].ts).toLocaleDateString('ar-IQ'):'';
 let address='',avatar='';try{address=localStorage.getItem('souq-shatra-address-'+user.id)||'';avatar=localStorage.getItem('souq-shatra-avatar-'+user.id)||''}catch{}
 let location=null;try{const saved=JSON.parse(localStorage.getItem('souq-shatra-location-'+user.id)||'null');if(saved&&Number.isFinite(+saved.lat)&&Number.isFinite(+saved.lon))location=saved}catch{}
 $('#view').innerHTML=`<div class="profile-page"><section class="profile-card profile-hero"><div class="profile-photo"><div class="portrait" aria-label="صورة الحساب">${avatar.startsWith('data:image/jpeg;base64,')?`<img src="${avatar}" alt="صورة الحساب">`:esc(name.trim().slice(0,1))}</div><button data-a="chooseAvatar" aria-label="إضافة صورة للحساب">✎</button><input id="avatarInput" type="file" accept="image/*" hidden></div><div><b>${esc(name)}</b><small>${esc(user.email||'')}</small></div></section><section class="profile-card"><div class="profile-heading"><h2>بيانات الحساب الأساسية</h2>${profile?.username?`<p dir="ltr">@${esc(profile.username)}</p>`:''}<button class="profile-edit" data-a="editprofile" aria-label="تعديل بيانات الحساب">✎</button></div><div class="profile-detail"><span class="picon">♙</span><span>${esc(name)}</span></div><div class="profile-detail"><span class="picon">☎</span><button class="buyer-phone-action" data-a="editCustomerPhone" ${profile?.phone?'dir="ltr"':''}>${esc(profile?.phone||'أضف رقم هاتفك')}</button></div><div class="profile-detail"><span class="picon">✉</span><span dir="ltr">${esc(user.email||'')}</span></div></section><div class="profile-pair"><section class="profile-card"><h3>ملخص الطلبات</h3><p>${completed.length} طلب مكتمل</p><small>${last?'آخر طلب: '+esc(last):'لم تطلب بعد'}</small><button class="profile-action" data-a="tab" data-v="orders">عرض طلباتي</button></section><section class="profile-card"><h3>عنوان التوصيل</h3><p>${address?esc(address):'لم تُضف عنوانًا بعد'}</p><div class="profile-address-actions"><button class="profile-action" data-a="editaddress">${address?'تعديل العنوان':'إضافة عنوان'}</button><button class="profile-gps" data-a="saveProfileLocation" aria-label="تحديد موقعي عبر GPS" title="تحديد موقعي عبر GPS">📍</button></div><small class="profile-location-status">${location?'الموقع محفوظ ويمكن مشاركته عند الطلب':'اضغط علامة الموقع لتحديد مكانك'}</small></section></div><section class="profile-card"><button class="profile-link" data-a="tab" data-v="orders">♧ طلباتي <span>‹</span></button><button class="profile-link" data-a="paymentinfo">▣ طريقة الدفع <span>‹</span></button><button class="profile-link" data-a="editaddress">⌖ عنواني <span>‹</span></button><button class="profile-link" data-a="editEmail">✉ تغيير البريد الإلكتروني <span>‹</span></button></section><section class="profile-card"><h3>استخدام الحساب</h3><div class="profile-role-actions"><button data-a="profileSwitch" data-v="buyer" aria-pressed="${viewMode==='buyer'}">🛒 الدخول كزبون</button><button data-a="profileSwitch" data-v="seller" aria-pressed="${viewMode==='seller'}">${canSell()?'▤ إدارة متجري':'طلب الانضمام كبائع'}</button></div><p class="note">${sellerAccount()?'حسابك مخصص لإدارة متجرك. للشراء ادخل بحساب زبون آخر.':'تُفتح أدوات البيع بعد اعتماد الإدارة لمتجرك.'}</p></section><button class="profile-logout" data-a="changeaccount">تسجيل الخروج من الحساب</button></div>`;
}
function settings(){
 $('#view').innerHTML=`<div class="section-title"><h2>الإعدادات</h2></div><section class="box" aria-labelledby="appearanceTitle"><h2 id="appearanceTitle">مظهر التطبيق</h2><p>اختر الوضع الذي يناسبك</p><div class="theme-options" role="group" aria-label="مظهر التطبيق"><button data-a="theme" data-v="light" aria-pressed="${window.SouqTheme.get()==='light'}">☀ الوضع الفاتح</button><button data-a="theme" data-v="dark" aria-pressed="${window.SouqTheme.get()==='dark'}">☾ الوضع الغامق</button></div></section><div class="box"><button class="setting-row" data-a="tab" data-v="account">حسابي وإدارة نشاطي</button><button class="setting-row" data-a="tab" data-v="profilePage"><span class="avatar"><svg viewBox="0 0 32 32" width="25" height="25" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="16" cy="10" r="5"/><path d="M5 28v-3c0-5 4-9 11-9s11 4 11 9v3"/></svg></span>ملفي الشخصي ومعلوماتي</button>${ownStore&&viewMode==='seller'?'<button class="setting-row" data-a="tab" data-v="listings">إعلاناتي ومنتجاتي</button>':''}<button class="setting-row" data-a="tab" data-v="orders">طلباتي</button><button class="setting-row" data-a="tab" data-v="market">الإعلانات والمنتجات الجديدة</button><button class="setting-row" data-a="info">شرح التطبيق والأسئلة الشائعة</button><button class="setting-row" data-demo="open">لوحة التجربة</button><button class="setting-row" data-a="support">تواصل مع الدعم</button></div>`;
}
function supportSheet(){sheet(head('تواصل مع الدعم')+`<p>مصمم ومبرمج تقني لتطبيق سوق الشطرة.</p><p><a href="https://wa.me/9647837271707" target="_blank" rel="noopener noreferrer">واتساب: 07837271707</a></p><p><a href="https://www.instagram.com/haider.alguorabi?stkn=Nzd2eTluem9oNnNr" target="_blank" rel="noopener noreferrer">حساب إنستغرام</a></p>`)}

function bannerHtml(){const [src,caption]=BANNERS[bannerIndex];return `<div class="banner-wrap"><div class="banner" aria-label="صور الشطرة؛ اسحب للتنقل بين الصور"><img src="${src}" alt="مشهد من مدينة الشطرة" decoding="async" draggable="false"><span class="banner-caption">${caption}</span></div><div class="banner-dots" aria-label="صور الشطرة">${BANNERS.map((_,i)=>`<button data-a="banner" data-v="${i}" aria-label="الصورة ${i+1}" aria-current="${i===bannerIndex}"></button>`).join('')}</div></div>`}
function categories(){
  $('#view').innerHTML=`<div class="section-title"><h2>الأقسام</h2></div><div class="category-cards" style="flex-wrap:wrap;justify-content:center">${CATS.map((c,i)=>`<button class="category-card" data-a="pickcat" data-v="${c}"><span aria-hidden="true">${catIcon(i)}</span>${c}</button>`).join('')}</div>`;
}
function myMarket(){
  if(canSell()&&viewMode==='seller'){listings();return}
  $('#view').innerHTML='<div class="section-title"><h2>سوقي</h2></div><div class="market-section"><h2>تسوّقك</h2><button data-a="cart">🛒 السلة · '+D.cart.reduce((s,c)=>s+c.q,0)+' منتج</button></div>';
}
function postPage(){
  if(!canSell()){sellerRequest();tab='settings';settings();return}
  const original=cur?.id?prod(cur.id):null,baseVariant=original?.variants?.find(v=>v.id===original.attributes?._base_variant_id)||original?.variants?.find(v=>!v.archived),baseOverrides=baseVariant&&(!original.attributes?._manual_variants||!(original.attributes?._variant_inherit||[]).includes(baseVariant.id));
  const p=baseOverrides?{...original,price:variantPrice(baseVariant),compare_at_price:baseVariant.sale_price?baseVariant.price:null}:original;const sellingUnit=p?.attributes?._selling?.unit||p?.attributes?.sale_unit||'قطعة';
  const field=(id,label,value,type='text',extra='')=>`<div class="pe-field"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(value??'')}" ${extra}></div>`;
  $('#view').innerHTML=`<div class="sw-shell pe-shell"><header class="pe-header"><button type="button" data-a="tab" data-v="listings" aria-label="العودة إلى المنتجات">${authIcon('back')}</button><h1>${p?'تعديل المنتج':'إضافة منتج'}</h1><span></span></header><form id="productCreateForm" class="pe-form">
  <section class="post-card pe-images"><h2>صورة المنتج الرئيسية</h2><label class="pe-upload" for="pimg">${authIcon('image')}<span>إضافة صورة المنتج</span></label><input id="pimg" class="pe-file" type="file" accept="image/*"><div class="tile" id="pv">${p?thumb(p):authIcon('image')}</div></section>
  <section class="post-card pe-basic">
  ${field('fn','اسم المنتج *',p?.name,'text','required minlength="2" maxlength="150"')}
  <label for="fd">وصف المنتج</label><textarea id="fd" rows="4" maxlength="5000">${esc(p?.desc||'')}</textarea>
  <label for="funit">وحدة البيع</label><select id="funit">${['قطعة','زوج','كيلوغرام','غرام','متر','أخرى'].map(u=>`<option ${((['قطعة','زوج','كيلوغرام','غرام','متر'].includes(sellingUnit)?sellingUnit:sellingUnit?'أخرى':'قطعة')===u)?'selected':''}>${u}</option>`).join('')}</select>
  <div id="customUnitBox" ${sellingUnit&&!['قطعة','زوج','كيلوغرام','غرام','متر'].includes(sellingUnit)?'':'hidden'}>${field('funitCustom','وحدة البيع الأخرى',sellingUnit,'text','maxlength="80"')}</div>
  ${field('fpr','سعر البيع / السعر بعد التخفيض (د.ع) *',p?.price,'number','required min="1" max="2147483647" step="1" inputmode="numeric"')}
  </section>
  <section class="post-card"><label class="va-check"><input id="baseDiscount" type="checkbox" ${p?.compare_at_price?'checked':''}>هل يوجد تخفيض للنسخة الأساسية؟</label><div id="baseDiscountFields" ${p?.compare_at_price?'':'hidden'}>${field('fcompare','السعر قبل التخفيض (د.ع)',p?.compare_at_price,'number','min="1" max="2147483647" step="1"')}<p class="note">السعر بعد التخفيض هو سعر البيع المكتوب أعلاه.</p></div></section>
  <section class="post-card"><label for="productCondition">حالة المادة</label><select id="productCondition"><option value="new" ${p?.attributes?._selling?.condition!=='used'?'selected':''}>جديد</option><option value="used" ${p?.attributes?._selling?.condition==='used'?'selected':''}>مستعمل</option></select><p class="note" id="productUsedHint" ${p?.attributes?._selling?.condition==='used'?'':'hidden'}>يظهر في متجرك وفي قسمه بعلامة «مستعمل». سوق المستعمل لما يبيعه الناس من بيوتهم فقط.</p><div id="productSaleBox" ${p?.attributes?._selling?.condition==='used'?'hidden':''}><label for="productSale">طريقة البيع</label><select id="productSale"><option value="retail" ${!p?.attributes?._selling?.sale_mode||p?.attributes?._selling?.sale_mode==='retail'?'selected':''}>مفرد</option><option value="wholesale" ${p?.attributes?._selling?.sale_mode==='wholesale'?'selected':''}>جملة</option><option value="both" ${p?.attributes?._selling?.sale_mode==='both'?'selected':''}>مفرد وجملة</option></select></div></section>
  <fieldset class="post-card pe-return" id="returnChoice"><legend>هل هذا المنتج قابل للإرجاع؟</legend><p class="note">يظهر جوابك للزبون قبل الشراء، ويُسمح له بطلب الإرجاع فقط إذا كان المنتج قابلاً للإرجاع.</p><div class="pe-return-options"><label><input type="radio" name="productReturnable" value="yes" ${p?.attributes?._returnable===true?'checked':''}><span>${flowIcon('undo')}نعم، قابل للإرجاع</span></label><label><input type="radio" name="productReturnable" value="no" ${p?.attributes?._returnable===false?'checked':''}><span>${flowIcon('close')}لا، غير قابل للإرجاع</span></label></div></fieldset>
  <section class="post-card" id="variantEditor"></section>
  <section class="post-card">${field('fs','المخزون',p?.stock??0,'number','required min="0" max="2147483647" step="1" inputmode="numeric"')}<p class="note">عند تفعيل النسخ، تُدخل كمية كل نسخة أعلاه؛ هذا مجموع المتاح للبيع.</p></section>
  <section class="post-card"><label class="va-check"><input id="advancedEnabled" type="checkbox">الخيارات المتقدمة</label><div id="productAdvanced" hidden>
  <div id="productSpecs"></div>
  ${field('fcCustom','مجموعة المنتج داخل متجرك',p?.store_category,'text','maxlength="80" list="sellerGroupNames"')}<datalist id="sellerGroupNames">${workspace.categoryNames().map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  ${field('fstoreCode','رمز المنتج الخاص بالمتجر',p?.attributes?._selling?.store_code,'text','maxlength="80"')}
  ${field('fsku','SKU',p?.sku,'text','maxlength="80"')}
  ${field('fbarcode','Barcode',p?.attributes?._selling?.barcode,'text','maxlength="80"')}

  ${field('fthreshold','تنبيه المخزون عند الكمية',p?.threshold??5,'number','min="0" max="2147483647" step="1"')}
  ${p?.variant?field('fvariant','وصف الخيار القديم',p.variant,'text','maxlength="120"'):''}
  <label for="factive">حالة النشر</label><select id="factive"><option value="true" ${p?.active!==false?'selected':''}>متاح — منشور</option><option value="false" ${p?.active===false?'selected':''}>مؤرشف — غير منشور</option></select>
  </div></section>
  <footer class="post-actions pe-actions"><button class="buy" type="submit" data-a="psave">${p?'حفظ التعديلات':'إنشاء'}</button><button class="alt" type="button" data-a="tab" data-v="listings">إلغاء</button></footer></form></div>`;
  $('#productCreateForm').addEventListener('submit',e=>{e.preventDefault();A.psave()});
  productEditor.mount($('#variantEditor'),p);
  updatePostProgress();
}
function updatePostProgress(){const bar=$('#post-progress');if(!bar)return;const fields=['fn','fpr','fs','fd'].map(id=>val(id)),image=cur?.img||cur?.id&&prod(cur.id)?.img;bar.style.width=Math.round((fields.filter(Boolean).length+(image?1:0))/5*100)+'%'}
function searchPage(){
  $('#view').innerHTML=`<div class="search-page"><h2>البحث عن منتج أو متجر</h2><p class="note">اكتب في حقل البحث أعلى الصفحة، ثم عدّل خيارات البحث هنا.</p><div class="filter-group"><h3>القسم</h3><div class="filter-chips">${['all',...CATS].map(c=>`<button data-a="searchcat" data-v="${c}" aria-pressed="${cat===c}">${c==='all'?'الكل':c}</button>`).join('')}</div></div><div class="filter-group"><h3>الموقع</h3><select disabled aria-label="اختر المحافظة"><option>اختر المحافظة</option></select><p class="note">سيعمل هذا الخيار بعد إضافة موقع الإعلان.</p></div><div class="filter-group"><h3>السعر (د.ع)</h3><div class="filter-range"><label>من<input id="fmin" type="number" inputmode="numeric" min="0" placeholder="0" value="${esc(filt.min)}"></label><label>إلى<input id="fmax" type="number" inputmode="numeric" min="0" placeholder="بدون حد" value="${esc(filt.max)}"></label></div></div><div class="filter-group"><h3>الحالة</h3><div class="filter-chips"><button disabled>الكل</button><button disabled>جديد</button><button disabled>مستعمل</button></div><p class="note">سيعمل هذا الخيار بعد إضافة حالة المنتج إلى الإعلان.</p></div><div class="filter-group"><h3>الترتيب</h3><div class="filter-chips">${[['newest','الأحدث'],['oldest','الأقدم'],['cheap','السعر الأقل'],['expensive','السعر الأعلى']].map(([v,t])=>`<button data-a="searchsort" data-v="${v}" aria-pressed="${filt.sort===v}">${t}</button>`).join('')}</div></div><div class="filter-actions"><button class="buy" data-a="searchapply">عرض النتائج</button><button class="alt" data-a="searchclear">حذف الفلاتر</button></div></div>`;
}
function renderAdminPortal(){
 if(adminLoadError||!user||profile&&profile.role!=='admin')document.getElementById('adminBar')?.remove();
 document.body.classList.add('admin-portal');
 document.body.classList.remove('seller-workspace','seller-storefront','demo-mode','welcome-mode','profile-mode');
 document.getElementById('sellerNav')?.remove();
 $('.tabs').hidden=true;
 if(!document.getElementById('adminTop')){
 const header=document.createElement('header');header.id='adminTop';
 header.innerHTML='<a href="admin.html" class="admin-brand">سوق الشطرة <small>لوحة الإدارة</small></a><div><a href="https://halguorabi76-netizen.github.io/souq-shatra/" target="_blank" rel="noopener">فتح الموقع</a><button data-a="out">تسجيل الخروج</button></div>';
 $('#view').before(header);
 }
 $('#adminTop [data-a="out"]').hidden=!user;
 window.SouqTheme.set(window.SouqTheme.get(),false);
 if(adminLoadError){$('#view').innerHTML='<div class="admin-gate" data-admin-recovery role="alert"><h1>تعذّر فتح لوحة الإدارة</h1><p>لم يكتمل الاتصال للتحقق من الحساب أو تحميل بيانات الإدارة. هذا لا يعني أن حسابك بلا صلاحية.</p><small>الإصدار 154 — '+esc(typeof adminPhase==='string'?adminPhase:'التحقق من الحساب')+'</small><button class="buy" data-a="adminRetry">إعادة المحاولة</button>'+(user?'<button class="alt" data-a="out">تبديل الحساب</button>':'<button class="alt" data-a="login" data-v="m">تسجيل الدخول</button>')+'<a href="https://halguorabi76-netizen.github.io/souq-shatra/" target="_blank" rel="noopener">فتح موقع السوق</a></div>';return;}
 if((!adminAccessReady||(user&&!profile))&&typeof adminHint==='function'&&adminHint()&&!adminLoadError){D.loading=true;tab='admin';admin();return}
 if(!adminAccessReady||(user&&!profile)){ $('#view').innerHTML='<div class="admin-gate"><h1>لوحة إدارة سوق الشطرة</h1><p>جارٍ التحقق من حسابك…</p><small>الإصدار 154 — '+esc(typeof adminPhase==='string'?adminPhase:'قراءة جلسة الهاتف')+'</small></div>';return}
 if(!user){$('#view').innerHTML='<div class="admin-gate"><span class="admin-gate-mark admin-wordmark admin-mark" aria-hidden="true"><small>سوق</small><b>الشطرة</b></span><h1>لوحة إدارة سوق الشطرة</h1><p>الدخول مخصص لحساب المالك المعتمد. تسجيل الدخول بحساب آخر لا يمنحه صلاحية الإدارة.</p><button class="buy" data-a="login" data-v="m">تسجيل الدخول</button><a href="https://halguorabi76-netizen.github.io/souq-shatra/" target="_blank" rel="noopener">فتح موقع السوق</a></div>';return}
 if(profile?.role!=='admin'||profile?.disabled){$('#view').innerHTML='<div class="admin-gate"><h1>هذا الحساب لا يملك صلاحية الإدارة</h1><p>الحساب المسجّل حاليًا: <b dir="ltr">'+esc(user.email||'')+'</b></p><p>استخدم حساب المدير المعتمد.</p><button class="buy" data-a="out">تبديل الحساب</button><a href="https://halguorabi76-netizen.github.io/souq-shatra/" target="_blank" rel="noopener">فتح موقع السوق</a></div>';return}
 tab='admin';admin();
}

// WhatsApp sign-in status for the admin notice and activation page.
let waAdmin=null,waAdminLoading=false;
async function loadWaAdmin(){
 if(waAdminLoading)return;waAdminLoading=true;
 try{const r=await db.rpc('admin_whatsapp_login_status');waAdmin=r.error?{error:'تعذّر تحميل حالة واتساب. إذا كانت هذه أول مرة، تأكد من تحديث قاعدة البيانات.'}:r.data}catch{waAdmin={error:'تعذّر الاتصال. تحقق من الإنترنت.'}}finally{waAdminLoading=false}
 if(tab==='admin')admin(true);
}
// Numbers the admin approved beforehand as sellers or drivers.
let inviteAdmin=null,inviteLoading=false;
async function loadInvites(){
 if(inviteLoading)return;inviteLoading=true;
 try{const [r,q,z]=await Promise.all([db.rpc('admin_professional_invites'),db.rpc('admin_join_requests'),db.rpc('admin_reset_phones')]);inviteAdmin=r.error?{error:'تعذّر التحميل. إذا كانت هذه أول مرة، تأكد من تحديث قاعدة البيانات.'}:{list:r.data||[],requests:q.error?null:q.data||[],resetPhones:z.error?null:z.data||[]}}catch{inviteAdmin={error:'تعذّر الاتصال. تحقق من الإنترنت.'}}finally{inviteLoading=false}
 if(tab==='admin')admin(true);
}
// «بِع غرضك»: settings and live listings for the admin.
let contentReports=null,contentReportsLoading=false,contentReportsFailed=false;
async function loadContentReports(){
 if(contentReportsLoading)return;contentReportsLoading=true;
 try{const r=await db.rpc('admin_reports');contentReportsFailed=!!r.error;contentReports=r.error?[]:(r.data||[])}catch{contentReportsFailed=true;contentReports=[]}finally{contentReportsLoading=false}
 if(tab==='admin'&&adminTab==='overview')admin(true);
}
// The check before publishing: its state, the list of what is not allowed, typed sections and what was said about waiting items.
let checksAdmin=null,checksLoading=false;
async function loadChecks(){
 if(checksLoading)return;checksLoading=true;
 try{const r=await db.rpc('admin_check_overview');checksAdmin=r.error?{error:'تعذّر التحميل. إذا كانت هذه أول مرة، تأكد من تحديث قاعدة البيانات.'}:r.data}catch{checksAdmin={error:'تعذّر التحميل.'}}finally{checksLoading=false}
 if(tab==='admin'&&['overview','checks'].includes(adminTab))admin(true);
}
let usedReview=null,usedReviewLoading=false;
async function loadUsedReview(){
 if(usedReviewLoading)return;usedReviewLoading=true;
 try{const r=await db.from('used_listings').select('*').eq('status','pending').order('created_at');usedReview=r.error?[]:(r.data||[])}catch{usedReview=[]}finally{usedReviewLoading=false}
 if(tab==='admin'&&adminTab==='overview')admin(true);
}
let usedAdmin=null,usedAdminLoading=false,auditAdmin=null,auditLoading=false;
async function loadAuditAdmin(){
 if(auditLoading)return;auditLoading=true;
 try{const r=await db.from('admin_audit').select('*').order('created_at',{ascending:false}).limit(200);auditAdmin=r.error?{error:'تعذّر تحميل السجل. إذا كانت هذه أول مرة، شغّل ملف قاعدة البيانات الخاص بسجل الإدارة.'}:{list:r.data||[]}}
 catch{auditAdmin={error:'تعذّر الاتصال. تحقق من الإنترنت.'}}finally{auditLoading=false}
 if(tab==='admin')admin(true);
}
async function loadUsedAdmin(){
 if(usedAdminLoading)return;usedAdminLoading=true;
 try{const [cfg,list]=await Promise.all([db.from('platform_settings').select('used_monthly_limit,used_listing_days,used_listing_price').limit(1).maybeSingle(),db.from('used_listings').select('*').eq('status','active').order('created_at',{ascending:false}).limit(500)]);
  usedAdmin=cfg.error||list.error?{error:'تعذّر تحميل «بِع غرضك». إذا كانت هذه أول مرة، تأكد من تحديث قاعدة البيانات.'}:{settings:cfg.data||{},list:list.data||[]}}
 catch{usedAdmin={error:'تعذّر الاتصال. تحقق من الإنترنت.'}}finally{usedAdminLoading=false}
 if(tab==='admin')admin(true);
}
let adminDrawn='',placeNow=null;
// The bottom bar stays in place while the sections change under it.
function adminBar(){
 let bar=document.getElementById('adminBar');const pending=D.loading?0:D.m.filter(m=>!m.ok&&!m.removed).length+D.p.filter(p=>p.review_status==='pending'||p.pending_changes).length+(usedReview||[]).length+(contentReports||[]).length+(checksAdmin?.sections||[]).length;
 if(!bar){bar=document.createElement('nav');bar.id='adminBar';bar.setAttribute('aria-label','أقسام الإدارة');bar.innerHTML=ADMIN_TABS.map(([k,t])=>`<button data-a="adminTab" data-v="${k}"><span class="admin-bar-icon" aria-hidden="true">${adminIcon(k)}</span>${t}${k==='overview'?'<i hidden></i>':''}</button>`).join('');document.body.append(bar);}
 const current=ADMIN_TABS.some(([k])=>k===adminTab)?adminTab:'more';
 bar.querySelectorAll('button').forEach(b=>{if(b.dataset.v===current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const badge=bar.querySelector('i');badge.hidden=!pending;badge.textContent=pending>99?'99+':pending;badge.setAttribute('aria-label','بانتظار قرارك');
}
function admin(){
 const quiet=arguments[0]===true;
 if(!ADMIN_PORTAL){location.assign('admin.html');return}
 if(profile?profile.disabled||profile.role!=='admin':!(typeof adminHint==='function'&&adminHint()))return;
 $('#view').setAttribute?.('data-bloom-route',JSON.stringify([adminTab,adminDetail?.id,adminDetail?.kind]));
 if(!waAdmin)loadWaAdmin();
 if(adminTab==='used'&&!usedAdmin)loadUsedAdmin();
 if(adminTab==='audit'){if(!auditAdmin)loadAuditAdmin();}else auditAdmin=null;
 if(adminTab==='overview'&&!usedReview)loadUsedReview();
 if(adminTab==='overview'&&!contentReports)loadContentReports();
 if(['overview','checks'].includes(adminTab)&&!checksAdmin)loadChecks();
 if(adminTab==='invites'&&!inviteAdmin)loadInvites();
 const next=renderAdminWorkspace({usedReview:usedReview||[],reports:contentReports||[],checks:checksAdmin,productImg:p=>p?db.storage.from('products').getPublicUrl(p).data.publicUrl:'',usedImg:p=>p?db.storage.from('used-items').getPublicUrl(p).data.publicUrl:'',audit:auditAdmin,used:usedAdmin,invites:inviteAdmin,data:D,esc,fmt,when,sid,status:ST,storeName:mname,payments:deliveryPayments,settings:deliverySettings,catalog:()=>catalogAdmin(D.catalog||[]),inventoryVariants:p=>inventoryVariants(p,fmt),whatsapp:waAdmin,webhookUrl:SUPABASE_URL+'/functions/v1/whatsapp-login',state:{tab:adminTab,search:adminSearch,filter:adminFilter,detail:adminDetail}});
 // Data that arrives in the background and changes nothing on screen must not redraw the page under his finger.
 if(quiet&&next===adminDrawn&&$('#view .admin-layout'))return;
 adminDrawn=next;$('#view').innerHTML=next;markPlace();
 const row=$('#view .admin-list-filters'),on=row?.querySelector('[aria-pressed="true"]');
 if(on){const a=row.getBoundingClientRect(),b=on.getBoundingClientRect();row.scrollBy({left:b.left+b.width/2-a.left-a.width/2,behavior:'instant'})}
 if(adminScroll&&!D.loading){const y=adminScroll;adminScroll=0;requestAnimationFrame(()=>scrollTo(0,y))}
 adminBar();
 $('#waAdminForm')?.addEventListener('submit',e=>{e.preventDefault();A.waAdminSave()});
 $('#usedAdminForm')?.addEventListener('submit',e=>{e.preventDefault();A.usedAdminSave()});
 $('#checkKeyForm')?.addEventListener('submit',e=>{e.preventDefault();A.checkKeySave()});
 if(adminTab==='banners'&&profile?.role==='admin'&&!profile.disabled){
  const launch=document.querySelector('[data-live-promotion-editor]');
  if(launch)launch.addEventListener('click',()=>{
   if(!document.querySelector('.promo-editor'))mountPreviewPromotion({
    products:()=>D.p.filter(p=>p.active&&!p.blocked),format:fmt,openProduct:()=>{},preview:false,
    editor:{load:()=>loadPublishedPromotion(db),async save(slides){
     const {error}=await db.from('azure_promotion_config').upsert({id:1,slides});
     if(error)throw error;
    }}
   });
   document.dispatchEvent(new Event('souq:open-promotion-editor'));
  });
 }
 $('#inviteForm')?.addEventListener('submit',e=>{e.preventDefault();A.inviteAdd()});$('#resetPhoneForm')?.addEventListener('submit',e=>{e.preventDefault();A.resetPhoneAdd()});
 $('#adminAccountSearch')?.addEventListener('submit',e=>{e.preventDefault();adminSearch=val('adminQuery');admin()});
}

// The section, its filter and the scroll place survive a reload (a new version, or a pull down), and only that.
const ADMIN_PLACE='souq-admin-place';let adminScroll=0,adminListAt=0;
function keepAdminPlace(){if(tab!=='admin'||!adminDrawn)return;try{sessionStorage.setItem(ADMIN_PLACE,JSON.stringify({tab:adminTab,filter:adminFilter,search:adminSearch,detail:adminDetail,scroll:Math.round(window.scrollY||0),at:Date.now()}))}catch{}}
(()=>{
 if(!ADMIN_PORTAL)return;
 try{
  const p=JSON.parse(sessionStorage.getItem(ADMIN_PLACE)||'null');sessionStorage.removeItem(ADMIN_PLACE);
  if(!p||performance.getEntriesByType('navigation')[0]?.type!=='reload'||Date.now()-p.at>6*3600e3||![...ADMIN_SECTIONS,['more']].some(([k])=>k===p.tab))return;
  adminTab=p.tab;adminFilter=p.filter||'all';adminSearch=p.search||'';adminDetail=p.detail||null;adminScroll=p.scroll||0;
 }catch{}
})();
// The phone's back button goes one step back inside the administration, and leaves it only on a second press at the first page.
function backSteps(){
 const arm=()=>history.pushState({souqGuard:true},'',location.href);
 // Lists return to their own place; the phone's memory of the first page would pull them to the top.
 try{history.scrollRestoration='manual';history.replaceState({souqBase:true},'',location.href);arm()}catch{return}
 let asked=0;
 addEventListener('popstate',e=>{
  if(e.state?.souqGuard)return;
  const modal=document.querySelector('.confirm-modal'),dialog=document.querySelector('dialog[open]');
  if(modal)modal.remove();else if(chat.isOpen())chat.close({back:true});else if(dialog)dialog.querySelector('[data-editor="close"]')?.click();
  else if(document.getElementById('activityPanel'))activity.close();else if(!$('#shade').hidden)A.close();
  else if(adminDetail)A.adminBack();else if(tab==='admin'&&adminTab!=='overview'&&adminDrawn)A.adminTab(ADMIN_TABS.some(([k])=>k===adminTab)?'overview':'more');
  else if(Date.now()-asked<2000){history.back();return}
  else{asked=Date.now();toast('ارجع مرة أخرى للخروج من الإدارة')}
  arm();
 });
}
// A tap on an empty place of a card opens what the card is about; its own buttons and links keep their work,
// and so does a finger that moved or a text being selected.
let cardPress=null;
document.addEventListener('pointerdown',e=>{cardPress=e.isPrimary&&e.button===0?{card:e.target.closest?.('[data-open]')||null,x:e.clientX,y:e.clientY}:null},{passive:true});
function openCard(e){
 const card=e.target.closest?.('[data-open]');if(!card||e.target.closest('a,button,input,select,textarea,label,summary'))return;
 if(cardPress?.card!==card||Math.hypot(e.clientX-cardPress.x,e.clientY-cardPress.y)>10||String(getSelection?.()||''))return;
 const at=card.dataset.open.indexOf(':');A[card.dataset.open.slice(0,at)]?.(card.dataset.open.slice(at+1));
}
function materialCategories(){
 return '<div class="section-title"><h2>أقسام المواد</h2></div><div class="category-cards">'+CATS.map((c,i)=>'<button class="category-card" data-a="pickcat" data-v="'+esc(c)+'"><span aria-hidden="true">'+catIcon(i)+'</span>'+esc(c)+'</button>').join('')+'</div>';
}
function market(){
 const options={category:cat,query:q,min:filt.min,max:filt.max,sort:filt.sort};
 const l=window.SouqCatalog.select(D.p.filter(p=>p.active&&!p.blocked&&mok(p.mid)),options,p=>mname(p.mid));
 const results=tab==='catalog'||cat!=='all'||!!q;
 const title=q?'نتائج البحث عن «'+q+'»':cat!=='all'?cat:'المواد المعروضة';
 const cards=items=>window.SouqMarketplace.productCards(items,{esc,fmt,thumb,mname});
 if(results){
  $('#view').innerHTML=materialCategories()+'<section class="market-materials"><div class="section-title"><h2>'+esc(title)+'</h2><span class="note">'+l.length+' منتج</span></div><div class="box"><button class="alt" data-a="filters">تصفية النتائج</button></div>'+ (l.length?cards(l):'<div class="empty">'+(!dataReady?'':'لا توجد مواد مطابقة. جرّب قسمًا آخر أو عدّل البحث.')+'</div>')+'</section>';
  return;
 }
 const stores=D.m.filter(m=>m.ok&&!m.removed);
 $('#view').innerHTML=bannerHtml()+window.SouqMarketplace.switcher('home')+
 '<section class="market-materials">'+materialCategories()+'<div class="section-title"><h2>المواد المعروضة</h2><span class="note">'+l.length+' منتج</span><button data-a="marketSection" data-v="materials">عرض الكل ‹</button></div>'+
 (l.length?cards(l.slice(0,6)):'<div class="empty">'+(!dataReady?'':'تظهر هنا منتجات التجار المعتمدين.')+'</div>')+'</section>'+
 '<section class="market-stores"><div class="section-title"><h2>المتاجر</h2><span class="note">'+stores.length+' متجر</span><button data-a="marketSection" data-v="stores">عرض الكل ‹</button></div>'+
 (stores.length?window.SouqMarketplace.storeCards(stores.slice(0,4),D.p,{esc}):'<div class="empty">'+(!dataReady?'':'تظهر هنا المتاجر المعتمدة.')+'</div>')+'</section>';
}
function storesPage(){
 storeQuery=q;
 const approved=D.m.filter(m=>m.ok&&!m.removed);
 const published=D.p.filter(p=>p.active&&!p.blocked&&approved.some(m=>m.id===p.mid));
 const categories=CATS.filter(c=>published.some(p=>p.cat===c));
 const stores=approved.filter(m=>window.SouqCatalog.matches([m.name,m.description,m.address].join(' '),storeQuery)&&(cat==='all'||published.some(p=>p.mid===m.id&&p.cat===cat)));
 const sections='<div class="section-title"><h2>أقسام المتاجر</h2></div><div class="category-cards store-category-cards">'+['all',...categories].map(c=>'<button class="category-card" data-a="storeCategory" data-v="'+esc(c)+'" aria-pressed="'+(cat===c)+'"><span aria-hidden="true">'+(c==='all'?window.SouqMarketplace.icon('stores'):catIcon(Math.max(0,CATS.indexOf(c))))+'</span>'+esc(c==='all'?'كل المتاجر':c)+'</button>').join('')+'</div>';
 $('#view').innerHTML=sections+'<section class="market-stores"><div class="section-title"><h2>متاجر سوق الشطرة</h2><span class="note">'+stores.length+' متجر</span></div>'+
 (stores.length?window.SouqMarketplace.storeCards(stores,D.p,{esc}):'<div class="empty">'+(!dataReady?'':'لا توجد متاجر مطابقة لهذا القسم أو البحث.')+'</div>')+'</section>';
}
function marketSection(section){
 publicStoreId=null;cat='all';q='';filt.min='';filt.max='';filt.sort='newest';tab=section==='stores'?'stores':section==='materials'?'catalog':'market';
 const url=new URL('./',location.href);if(tab==='stores')url.searchParams.set('view','stores');if(tab==='catalog')url.searchParams.set('view','materials');history.pushState(null,'',url);render();scrollTo(0,0);
}
function chats(){
  if(viewMode==='driver'){driverPage();return}
  if(user&&viewMode==='seller'&&ownStore){const incoming=D.o.filter(o=>o.mid===ownStore.id);$('#view').innerHTML='<div class="section-title"><h2>طلبات منتجاتي</h2></div>'+(incoming.length?incoming.map(o=>ordCard(o,true)).join(''):'<div class="empty">لا توجد طلبات لمنتجاتك بعد.</div>');return}
  $('#view').innerHTML='<div class="section-title"><h2>طلباتي وإشعاراتي</h2></div><div class="box"><button class="buy" data-a="tab" data-v="orders">متابعة مشترياتي</button></div>';
}
function driverPage(){driverWorkspace.render();}

function listings(){
  if(!canSell()){$('#view').innerHTML='<div class="box"><h2>البيع يحتاج موافقة الإدارة</h2><p>تواصل معنا لاعتماد حسابك. منتجاتك وطلباتك السابقة محفوظة.</p><button class="buy" data-a="sellerRequest">طلب الانضمام كبائع</button></div>';return}
  if(!user){$('#view').innerHTML='<div class="box"><h2>إعلاناتي</h2><p>سجّل الدخول لعرض منتجاتك وإدارتها.</p><button class="buy" data-a="login" data-v="m">دخول</button></div>';return}
  if(!ownStore){$('#view').innerHTML='<div class="box"><h2>إعلاناتي</h2><p>سجّل متجرك أولًا لتضيف المنتجات. يمكن للأفراد أيضًا التسجيل لعرض ما يريدون بيعه.</p><button class="buy" data-a="login" data-v="store">تسجيل بائع</button></div>';return}
  const mine=D.p.filter(p=>p.mid===ownStore.id);
  $('#view').innerHTML=`<div class="section-title"><h2>إعلاناتي</h2><button data-a="pform" data-v="">إضافة منتج ＋</button></div><div class="chips"><span class="chip">الكل ${mine.length}</span></div>`+(mine.length?mine.map(p=>`<div class="item"><div class="tile">${thumb(p)}</div><div><b>${esc(p.name)}</b><small>${fmt(p.price)} · المتوفر ${p.stock}</small><div class="acts"><button data-a="pform" data-v="${p.id}">تعديل</button><button data-a="pdel" data-v="${p.id}">حذف</button></div></div></div>`).join(''):'<div class="empty">لا توجد إعلانات بعد.</div>');
}
async function acceptSellerOrder(id,button){
 const order=D.o.find(o=>o.id===id);if(!order||!user)return;
 const identity=user.id,busy=acceptSellerOrder.busy||(acceptSellerOrder.busy=new Set());
 if(busy.has(id))return;
 if(order.st!==0){A.close();render();toast('تم قبول الطلب بالفعل');return;}
 busy.add(id);if(button){button.disabled=true;button.textContent='جارٍ قبول الطلب…';}
 try{
  check(await withTimeout(db.rpc('set_order_status',{p_order:id,p_status:'accepted'})));
  if(user?.id!==identity)return;
  // RPC success confirms acceptance; do not wait for unrelated market requests.
  D.o=D.o.map(o=>o.id===id?{...o,st:1}:o);A.close();render();toast('تم قبول الطلب وإبلاغ الزبون');
  activity.poll().catch(()=>{});
  withTimeout(orderRead().eq('id',id).single()).then(result=>{
   if(user?.id!==identity)return;const row=check(result);
   const updated={...fromOrder(row),buyer_id:row.buyer_id,driver_id:row.driver_id,platform_fee:row.platform_fee||0,delivery_fee:row.delivery_fee||0};
   D.o=D.o.map(o=>o.id===id?updated:o);render();
  }).catch(()=>{window.SouqLoading?.recovered?.();});
 }finally{busy.delete(id);if(button?.isConnected){button.disabled=false;button.textContent='قبول الطلب';}}
}
async function syncNotifiedOrders(ids){
 if(!user||!ids.length)return;const identity=user.id;
 const rows=check(await withTimeout(orderRead().in('id',ids)));
 if(user?.id!==identity)return;
 const updated=new Map((rows||[]).map(row=>[row.id,{...fromOrder(row),buyer_id:row.buyer_id,driver_id:row.driver_id,platform_fee:row.platform_fee||0,delivery_fee:row.delivery_fee||0}]));
 for(const [id,row] of updated){const i=D.o.findIndex(o=>o.id===id);if(i<0)D.o.push(row);else D.o[i]=row;}
 const card=$('#sheet .ord[data-order-id]'),current=updated.get(card?.dataset?.orderId);if(current)card.outerHTML=ordCard(current,ownStore?.id===current.mid);
 if(['chats','account','orders'].includes(tab)&&$('#shade').hidden)render();
}
function orderProgress(o){
 if(o.st===4)return '<section class="order-progress cancelled"><p>تم إلغاء الطلب</p></section>';
 const seller=o.st>0,driver=!!o.driver_id,both=seller&&driver,done=o.st===3;
 const mark=(ok,active=false)=>'<span class="progress-mark" aria-hidden="true">'+(ok?'✓':active?'●':'○')+'</span>';
 return `<section class="order-progress" aria-label="متابعة طلبك"><ol>
 <li class="complete" data-stage="sent">${mark(true)}<b>تم إرسال الطلب</b></li>
 <li class="approval-stage"><div class="order-approvals"><div class="${seller?'approved':'pending'}" data-approval="seller"><span>موافقة البائع</span><strong>${seller?'✓ تمت الموافقة':'بانتظار الموافقة'}</strong></div><div class="${driver?'approved':'pending'}" data-approval="driver"><span>موافقة السائق</span><strong>${driver?'✓ تمت الموافقة':'بانتظار الموافقة'}</strong></div></div></li>
 <li class="${done?'complete':both?'active':'pending'}" data-stage="processing">${mark(done,both&&!done)}<b>جارٍ تجهيز وتوصيل طلبك</b></li>
 <li class="${done?'complete':'pending'}" data-stage="delivered">${mark(done)}<b>تم التسليم</b></li>
 </ol></section>`;
}
function ordCard(o,m){
  return `<div class="ord" data-order-id="${esc(o.id)}"><div class="r"><b>${sid(o)} · ${esc(m?o.cust.name:mname(o.mid))}</b><span class="pill s${o.st}">${ST[o.st]}</span></div>${m&&o.st>0&&o.st<4?'<p class="note">✓ تم قبول الطلب من قبل البائع</p>':''}<small>${when(o.ts)}</small>${!m?orderProgress(o):''}${o.customer_action?.request_kind?'<p class="note">↩ '+(o.customer_action.request_kind==='return'?'طلب إرجاع من الزبون':'طلب إلغاء من الزبون')+' · '+esc(o.customer_action.reason||'بدون سبب')+'</p>':''}
  ${o.items.map(i=>`<div class="r"><span>${esc(i.name)} × ${i.q}</span><span>${fmt(i.price*i.q)}</span></div>`).join('')}
  <div class="r"><b>الإجمالي</b><b>${fmt(o.total)}</b></div>
  ${m&&o.cust.phone?`<small>📞 <a href="tel:${esc(o.cust.phone)}">${esc(o.cust.phone)}</a> · 📍 ${esc(o.cust.addr)}${o.cust.note?' · '+esc(o.cust.note):''}</small>`:''}
  ${o.st<3&&m&&!o.driver_id?`<div class="acts">${m&&o.st===0?`<button class="go" data-a="st" data-v="${o.id}">قبول الطلب</button>`:''}${m?`<button data-a="cancel" data-v="${o.id}">إلغاء الطلب</button>`:''}</div>`:''}</div>`;
}
function orders(){
  const l=D.o.filter(o=>user&&o.buyer_id===user.id);
  $('#view').innerHTML='<div class="dh"><h2 style="margin:0">طلباتي</h2></div>'+(l.length?l.map(o=>ordCard(o,false)).join(''):'<div class="empty">ما عندك طلبات بعد.<br>اختر منتجاً من السوق وأرسل طلبك.</div>');
}
function account(){
  if(!user){$('#view').innerHTML=`<div class="box"><h2>حساب سوق الشطرة</h2><p>يمكنك التصفح دون حساب. سجّل الدخول لإرسال طلب أو عرض منتجاتك.</p><button class="buy" data-a="enter" data-v="buyer">الدخول كزبون</button><button class="alt" data-a="enter" data-v="seller">بائع</button><button class="alt" data-a="enter" data-v="driver">الدخول كعامل توصيل</button><button class="alt" data-a="info">عن التطبيق</button></div>`;return}
  if(profile?.disabled){$('#view').innerHTML='<div class="box"><h2>الحساب معطّل</h2><p>تم إيقاف استخدام هذا الحساب في السوق. تواصل مع إدارة التطبيق إذا كان لديك استفسار.</p><button class="alt" data-a="out">خروج</button></div>';return}
  if(viewMode==='guest'){$('#view').innerHTML=`<div class="box"><h2>تتصفح السوق كضيف</h2><p>اختر حساب الزبون للشراء، أو حساب البائع لنشر المواد.</p><button class="buy" data-a="enter" data-v="buyer">الدخول كزبون</button><button class="alt" data-a="enter" data-v="seller">بائع</button><button class="alt" data-a="out">تسجيل الخروج من الحساب المحفوظ</button></div>`;return}
  if(viewMode==='driver'&&profile?.role!=='admin'){driverPage();return}
  if(viewMode==='buyer'){$('#view').innerHTML=`<div class="account-head"><b>حساب الزبون</b><small>${esc(user.email)}</small></div><div class="account-shortcuts"><button data-a="tab" data-v="orders">🛒<br>متابعة مشترياتي</button><button data-a="cart">▣<br>السلة</button><button data-a="favorites">★<br>المفضلة</button></div><div class="box"><button class="alt" data-a="info">عن التطبيق</button><button class="alt" data-a="notifications">الإشعارات</button><button class="alt" data-a="switchrole" data-v="seller">${canSell()?'إدارة متجري':'طلب الانضمام كبائع'}</button><button class="alt" data-a="out">خروج</button></div>`;return}
  if(!D.me){$('#view').innerHTML=`<div class="account-head"><b>حساب البائع</b><small>${esc(user.email)}</small></div><div class="box"><p>تواصل مع الإدارة لاعتماد متجرك وتفعيل أدوات البيع.</p><button class="buy" data-a="login" data-v="store">بائع</button><button class="alt" data-a="switchrole" data-v="buyer">الانتقال إلى وضع الزبون</button><button class="alt" data-a="info">عن التطبيق</button><button class="alt" data-a="out">خروج</button></div>`;return}
  const me=D.me,own=me==='owner',T=[...(ownStore?[['p','منتجاتي'],['o','الطلبات']]:[]),...(own?[['m','التجار والأرباح']]:[])];
  let h=`<div class="account-head"><b>${esc(mname(me))}</b><small>${esc(user.email)}</small>${mok(me)?'':ownStore?.removed?'<small>أزالت الإدارة هذا البائع من السوق.</small>':'<small>بانتظار موافقة الإدارة. منتجاتك لا تظهر بعد.</small>'}</div><div class="account-shortcuts"><button data-a="tab" data-v="orders">🛒<br>طلباتي</button><button data-a="tab" data-v="${own?'admin':'listings'}">${own?'▦<br>لوحة الإدارة':'▤<br>إعلاناتي'}</button></div><div class="box"><button class="buy" data-a="addentry">＋ إضافة إعلان</button><button class="alt" data-a="storeEdit">تعديل اسم المتجر وعنوانه</button><button class="alt" data-a="info">عن التطبيق</button><button class="alt" data-a="notifications">الإشعارات</button><button class="alt" data-a="switchrole" data-v="buyer">الانتقال إلى وضع الزبون</button></div><div class="dh"><b>إدارة المتجر</b><button class="link" data-a="out">خروج</button></div><div class="chips">${T.map(t=>`<button class="chip" data-a="dtab" data-v="${t[0]}" aria-pressed="${t[0]===dt}">${t[1]}</button>`).join('')}</div>`;
  const mine=D.p.filter(p=>p.mid===(own?ownStore?.id:me)),mo=D.o.filter(o=>o.mid===(own?ownStore?.id:me));
  if(dt==='p'&&!ownStore)dt='m';
  if(dt==='p')h+=`<div style="padding:0 16px"><button class="buy" style="margin-top:0" data-a="pform" data-v="">＋ إضافة منتج</button></div>`+(mine.length?mine.map(p=>`<div class="item"><div class="tile">${thumb(p)}</div><div><b>${esc(p.name)}</b><small>${fmt(p.price)} · المتوفر ${p.stock}</small><div class="acts"><button data-a="pform" data-v="${p.id}">تعديل</button><button data-a="pdel" data-v="${p.id}">حذف</button></div></div></div>`).join(''):'<div class="empty">ما أضفت منتجات بعد.</div>');
  else if(dt==='o')h+=mo.length?mo.map(o=>ordCard(o,true)).join(''):'<div class="empty">ما وصلتك طلبات بعد.</div>';
  else{
    const dn=D.o.filter(o=>o.st===3),tot=dn.reduce((s,o)=>s+o.total,0),ext=dn.filter(o=>o.mid!=='owner').reduce((s,o)=>s+o.total,0),cm=Math.round(ext*D.comm/100);
    h+=`${!ownStore?'<div class="box"><button class="buy" data-a="login" data-v="store">تسجيل متجر خاص بك</button></div>':''}<div class="box"><div class="row" style="border:0"><span>مبيعات مكتملة</span><b>${fmt(tot)}</b></div><div class="row"><span>مبيعات التجار</span><b>${fmt(ext)}</b></div><div class="row"><span>عمولتك التقديرية (${D.comm}%)</span><b>${fmt(cm)}</b></div><p class="note">النسبة المعروضة تقديرية في هذا الجهاز.</p></div>`+
    (D.m.length?D.m.map(m=>{const s=D.o.filter(o=>o.mid===m.id&&o.st===3).reduce((a,o)=>a+o.total,0);return `<div class="item"><div><b>${esc(m.name)}</b><small>📞 ${esc(m.phone)} · مبيعات ${fmt(s)}</small><div class="acts"><button class="${m.ok?'':'go'}" data-a="mok" data-v="${m.id}">${m.ok?'إيقاف المتجر':'قبول المتجر'}</button></div></div></div>`}).join(''):'<div class="empty">ما سجّل أي تاجر بعد.</div>');
  }
  $('#view').innerHTML=h;
}

/* ===== النوافذ ===== */
async function prepareStoreImage(file){
 const url=URL.createObjectURL(file);
 try{const image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('تعذّر قراءة الصورة'));image.src=url});
 const scale=Math.min(1,768/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
 return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('تعذّر تجهيز الصورة')),'image/jpeg',.85));
 }finally{URL.revokeObjectURL(url)}
}
async function saveProduct(){
    if(productSaveBusy)return;
    if(!canSell()){sellerRequest();return}
    if(!ownStore){toast('سجّل متجرًا أولًا');return}
    const button=$('[data-a="psave"]');
    productSaveBusy=true;if(button){button.disabled=true;button.textContent='جارٍ حفظ المنتج…'}
    try{
    const bundle=await productEditor.collect();
    const name=val('fn'),price=+val('fpr'),stock=productEditor.hasVariants()?bundle.variants.filter(v=>!v.archived&&v.available).reduce((n,v)=>n+v.stock,0):+val('fs');
    if(name.length<2||!Number.isSafeInteger(price)||price<1||price>2147483647||!Number.isSafeInteger(stock)||stock<0||stock>2147483647||(!productEditor.hasVariants()&&val('fs')==='')||val('fthreshold')===''||!Number.isSafeInteger(+val('fthreshold'))||+val('fthreshold')<0||+val('fthreshold')>2147483647){toast('اكتب الاسم والسعر والكمية');return}
    const compare=$('#baseDiscount').checked?val('fcompare'):'',compare_at_price=compare?+compare:null;
    if(compare&&(!Number.isSafeInteger(compare_at_price)||compare_at_price<=price||compare_at_price>2147483647)){toast('السعر قبل التخفيض يجب أن يكون أكبر من سعر البيع');return}
    const returnChoice=document.querySelector('input[name="productReturnable"]:checked')?.value;
    if(!returnChoice){toast('حدد هل المنتج قابل للإرجاع');document.getElementById('returnChoice')?.scrollIntoView({block:'center'});return}
    const draft=cur,storeId=ownStore.id,image=draft.img;
    const f={name,price,compare_at_price,stock,category:bundle.category,description:val('fd'),store_category:val('fcCustom'),store_id:storeId,sku:val('fsku').slice(0,80),variant:val('fvariant').slice(0,120),low_stock_threshold:+val('fthreshold'),active:$('#factive').value==='true'};
    let image_path=draft.id?prod(draft.id)?.image_path:null;
    if(image&&image.startsWith('data:image/')){
      const blob=await (await fetch(image)).blob();if(blob.size>2097152)throw Error('الصورة كبيرة؛ اختر صورة أصغر');
      image_path=`${storeId}/${uid()}.jpg`;
      check(await db.storage.from('products').upload(image_path,blob,{contentType:'image/jpeg'}));
    }
    f.image_path=image_path;f.catalog_category_id=bundle.catalog_category_id;f.attributes=bundle.attributes;const unit=val('funit')==='أخرى'?val('funitCustom'):val('funit');if(!unit||unit.length>80){toast('اكتب وحدة البيع');return;}f.attributes.sale_unit=unit;f.attributes._selling={...f.attributes._selling,condition:val('productCondition')||'new',sale_mode:val('productCondition')==='used'?null:val('productSale')||'retail',unit,store_code:val('fstoreCode'),barcode:val('fbarcode')};f.attributes._returnable=returnChoice==='yes';f.expected_stock=bundle.expected_stock;
    draft.id=check(await db.rpc('save_product_bundle',{p_id:draft.id||null,p_store:storeId,p_product:f,p_variants:bundle.variants}));
    tab='listings';await refresh();A.close();render();toast('تم حفظ المنتج');
    }finally{productSaveBusy=false;if(button?.isConnected){button.disabled=false;button.textContent=cur?.id?'حفظ التعديلات':'إنشاء'}}
}

// The decision stays under his thumb while he looks at the item the way a customer will see it.
mountPhotoGallery();
function reviewBar(kind,id,held){
 const b=(decision,label,cls)=>`<button type="button" class="${cls}" data-a="reviewDo" data-v="${esc(kind+'|'+id+'|'+decision)}">${label}</button>`;
 return `<div class="admin-review-bar"><small>${held?'قيد الانتظار. ':''}هكذا يراه الزبون بعد موافقتك.</small><div>${b('approve','موافقة','go')}${b('reject','رفض','danger')}${b('hold','قيد الانتظار','hold')}</div></div>`;
}
// A waiting edit is shown as already made: that is what his approval publishes.
function productAfterReview(p){
 const c=p.pending_changes;if(!c)return p;
 return {...p,name:c.name??p.name,price:c.price??p.price,desc:'description' in c?c.description:p.desc,cat:c.category??p.cat,compare_at_price:'compare_at_price' in c?c.compare_at_price:p.compare_at_price,img:c.image_path?db.storage.from('products').getPublicUrl(c.image_path).data.publicUrl:p.img};
}
function productPhotos(p){
 const held=(checksAdmin?.variant_photos||[]).filter(v=>v.product_id===p.id).map(v=>db.storage.from('products').getPublicUrl(v.image_path).data.publicUrl);
 return [...new Set([p.img,...(p.variants||[]).filter(v=>!v.archived).map(v=>v.img),...held].filter(Boolean))];
}
function productDetailBody(){
 const p=productAfterReview(cur.p),chosen=selectedProduct(p,cur.vid),display=chosen||p,m=mrec(p.mid),owner=canSell()&&ownStore?.id===p.mid;
 const defs=[...categoryDefinitions(D.catalog||[],p.catalog_category_id),...(p.attributes?._custom_options||[])],photos=productPhotos(p),specs=specifications(p,D.catalog||[]);
 const unit=p.attributes?._selling?.unit||p.attributes?.sale_unit||'قطعة',cat=(D.catalog||[]).find(c=>c.id===p.catalog_category_id)?.name||p.cat||'',back=p.attributes?._returnable;
 const chips=[p.code?'رمز المنتج '+esc(p.code):'',window.SouqCatalog.productType(p).condition==='used'?'مستعمل':'',typeof back==='boolean'?(back?'قابل للإرجاع':'غير قابل للإرجاع'):'',display.stock<1&&!p.has_variants?'غير متوفر':''].filter(Boolean);
 return `<div class="used-detail used-v2 admin-product-view">${photos.length?photoGallery(photos,p.name,esc):`<div class="tile big" id="productPhoto">${thumb(display)}</div>`}<div class="used-detail-top">${cat?`<small>${esc(cat)}</small>`:''}<h1>${esc(p.name)}</h1><div id="productPrice" class="used-detail-price">${window.SouqMarketplace.price(display,fmt)} <small>/ ${esc(unit)}</small></div>${chips.length?`<div class="used-meta">${chips.map(c=>`<span>${c}</span>`).join('')}</div>`:''}</div>${m.id?`<div class="admin-view-store">${window.SouqMarketplace.avatar(m,esc)}<span><b>${esc(m.name)}</b><small>${esc(m.verified?'متجر موثّق':m.address||'متجر في الشطرة')}</small></span></div>`:''}${p.has_variants?`<section class="va-choice" aria-label="خيارات المنتج">${variantChoices(p,defs,cur.options||{})}<p role="status">${chosen?esc(chosen.selectedVariant.label):'اختر النوع المطلوب'}</p></section>`:''}${owner?`<section class="item owner-product"><h2>إدارة منتجي</h2><div class="acts"><button data-a="pform" data-v="${p.id}">تعديل</button><button data-a="archiveProduct" data-v="${p.id}">${p.active?'أرشفة':'إعادة نشر'}</button><button data-a="pdel" data-v="${p.id}">حذف</button></div>${inventoryVariants(p,fmt)}</section>`:''}${p.desc?`<section class="used-about"><h3>الوصف</h3><p class="used-detail-desc">${esc(p.desc)}</p></section>`:''}${specs?`<details class="admin-view-specs"><summary>المواصفات</summary>${specs}</details>`:''}${p.review_status==='pending'||p.pending_changes?reviewBar('product',p.id,p.review_hold):''}</div>`;
}
function psheet(){if(cur?.vid&&!cur.options)cur.options={...(cur.p.variants||[]).find(v=>v.id===cur.vid)?.attributes};if(!cur?.p){toast('المنتج غير متاح');return;}sheet(head('تفاصيل المنتج')+'<div id="productDetailBody">'+productDetailBody()+'</div>');}
function updateProductDetail(){
 const el=$('#productDetailBody');if(!el)return;el.innerHTML=productDetailBody();
 const p=productAfterReview(cur.p),chosen=selectedProduct(p,cur.vid);if(chosen)showPhoto(el,productPhotos(p).indexOf(chosen.img),'instant');
}
function updateProductQuantity(){const chosen=selectedProduct(cur.p,cur.vid),el=$('#productQuantity'),add=$('#sheet [data-a="add"]');if(el)el.textContent=cur.n;if(add&&chosen)add.textContent='أضف للسلة · '+fmt(chosen.price*cur.n);}
function cartRows(){return D.cart.map(c=>({c,p:selectedProduct(prod(c.pid),c.vid)}));}
function captureCheckout(){if(tab!=='cartPage'||!$('#cn'))return;D.cust={name:val('cn'),phone:val('cp'),addr:val('ca')};checkoutNote=val('cno');save()}
function checkoutLocationCard(){
 if(!geoPoint)return '';
 return `<div class="checkout-map-card"><span aria-hidden="true">📍</span><div><b>موقع التوصيل المحدد</b><small dir="ltr">${Number(geoPoint.lat).toFixed(5)}, ${Number(geoPoint.lon).toFixed(5)}</small><a href="https://www.google.com/maps?q=${Number(geoPoint.lat)},${Number(geoPoint.lon)}" target="_blank" rel="noopener">عرض الموقع على الخريطة</a></div><button class="checkout-map-edit" data-a="geolocate" type="button" aria-label="تعديل موقع التوصيل" title="تعديل الموقع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15Z"/></svg></button><iframe class="checkout-map-preview" title="الموقع المختار للتوصيل" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${Number(geoPoint.lon)-.003}%2C${Number(geoPoint.lat)-.003}%2C${Number(geoPoint.lon)+.003}%2C${Number(geoPoint.lat)+.003}&amp;layer=mapnik&amp;marker=${Number(geoPoint.lat)}%2C${Number(geoPoint.lon)}"></iframe></div>`;
}
function chooseCheckoutLocation(value=geoPoint){
 captureCheckout();
 window.SouqLocationPicker.show({value,sheet,head,onConfirm:point=>{geoPoint=point;A.close();csheet();toast('تم اعتماد موقع التوصيل')}});
}
function csheet(){
 const heading='<div class="buyer-cart-heading"><h1>سلة التسوق</h1><button data-a="tab" data-v="market">العودة إلى السوق ‹</button></div>';
 if(cartReceipt){$('#view').innerHTML=heading+`<section class="buyer-checkout-card done"><div class="ck" aria-hidden="true">✓</div><h2>تم تأكيد طلبك</h2><p>في انتظار موافقة البائع وسائق التوصيل</p><p class="note">رقم الطلب ${cartReceipt.map(esc).join('، ')} · الدفع عند الاستلام.</p><button class="buy" data-a="tab" data-v="orders">متابعة طلباتي</button></section>`;return;}
  const it=cartRows(),tot=it.reduce((s,x)=>s+(x.p?.price||0)*x.c.q,0);
  if(!it.length){$('#view').innerHTML=heading+'<section class="buyer-checkout-card empty"><h2>سلتك فارغة</h2><p>اختر مشترياتك من السوق لتظهر هنا.</p><button class="buy" data-a="tab" data-v="market">تصفح المنتجات</button></section>';return}
  const u={name:D.cust.name||profile?.full_name||'',phone:D.cust.phone||profile?.phone||'',addr:D.cust.addr||''},fees=(deliverySettings.platform_fee||0)+(deliverySettings.delivery_fee||0),orderCount=new Set(it.map(x=>x.p?.mid).filter(Boolean)).size;
  $('#view').innerHTML=heading+'<div class="buyer-checkout-layout"><section class="buyer-checkout-card"><h2>مشترياتك</h2>'+it.map(x=>`<div class="row"><div><b>${esc(x.p?.name||prod(x.c.pid)?.name||'منتج غير متاح')}</b><small class="note" style="display:block;margin:0">${esc(x.p?.selectedVariant?.label||x.p?.variant||'')} · ${x.p?esc(mname(x.p.mid))+' · '+fmt(x.p.price):'هذه النسخة غير متاحة؛ أزلها من السلة'}</small>${x.p&&(!x.p.active||x.p.blocked||x.p.stock<x.c.q)?'<small class="va-unavailable">الكمية المطلوبة غير متاحة حاليًا</small>':''}</div><div class="qty"><button data-a="cq" data-v="${cartKey(x.c)}|-1" aria-label="أقل">−</button><b>${x.c.q}</b><button data-a="cq" data-v="${cartKey(x.c)}|1" aria-label="أكثر">+</button><button data-a="cartRemove" data-v="${cartKey(x.c)}" aria-label="إزالة">×</button></div></div>`).join('')+
  `<div class="row"><span>المنتجات</span><b>${fmt(tot)}</b></div><div class="row buyer-total"><b>المبلغ النهائي المطلوب</b><b>${fmt(tot+fees*orderCount)}</b></div>
  </section><section class="buyer-checkout-card"><h2>بيانات استلام الطلب</h2><label for="cn">الاسم</label><input id="cn" value="${esc(u.name)}" autocomplete="name">
  <label for="cp">رقم الهاتف</label><input id="cp" type="tel" inputmode="numeric" value="${esc(u.phone)}" autocomplete="tel">
  <label for="ca">عنوان التوصيل</label><input id="ca" value="${esc(u.addr)}" placeholder="المنطقة، الحي، أقرب نقطة دالة"><div class="checkout-location"><button class="alt" data-a="geolocate" type="button">📍 ${geoPoint?'تعديل الموقع على الخريطة':'اختيار الموقع على الخريطة'}</button>${user?'<button class="alt" data-a="useProfileLocation" type="button">📍 استخدام الموقع المحفوظ</button>':''}</div>${checkoutLocationCard()}<small id="geoStatus" class="note">${geoPoint?'تم اعتماد الموقع وسيُرفق بالطلب.':'اختر موقع التوصيل ثم اضغط موافق، واكتب العنوان ورقم الهاتف أيضًا.'}</small>
  <label for="cno">ملاحظات (اختياري)</label><input id="cno" value="${esc(checkoutNote)}">
  <button class="buy" data-a="order">إرسال الطلب · الدفع عند الاستلام</button></section></div>`;
}
function isInvalidPasswordLogin(error){
 return error?.code==='invalid_credentials'||(!error?.code&&/invalid login credentials|invalid credentials/i.test(error?.message||''));
}
function loginAccountNotice(email){
 document.getElementById('loginAccountNotice')?.remove();
 const dialog=document.createElement('dialog');dialog.id='loginAccountNotice';dialog.className='auth-login-notice';
 dialog.setAttribute('aria-labelledby','loginNoticeTitle');dialog.setAttribute('aria-describedby','loginNoticeText');
 dialog.innerHTML='<h2 id="loginNoticeTitle">تعذّر تسجيل الدخول</h2><p id="loginNoticeText">تأكد من البريد وكلمة المرور. إذا لم يكن لديك حساب بهذا البريد، اضغط «إنشاء حساب». وإذا سجّلت سابقًا باستخدام Google، ادخل بالطريقة نفسها.</p><button type="button" data-notice="signup">إنشاء حساب</button><button type="button" data-notice="retry" autofocus>المحاولة مرة أخرى</button>';
 dialog.addEventListener('close',()=>{dialog.remove();$('#lk')?.focus()},{once:true});
 dialog.querySelector('[data-notice="retry"]').addEventListener('click',()=>dialog.close());
 dialog.querySelector('[data-notice="signup"]').addEventListener('click',()=>{dialog.close();if(['seller','driver'].includes(viewMode))requestRole(viewMode);else lsheet('r');const field=$('#lp');if(field)field.value=email;$('#ln')?.focus()});
 document.body.append(dialog);dialog.showModal();
}
function authIcon(name){
 const paths={back:'<path d="m10 6 6 6-6 6M16 12H4"/>',image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1"/><path d="m3 17 5-5 4 4 3-3 6 6"/>',person:'<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',phone:'<rect x="7" y="2" width="10" height="20" rx="3"/><path d="M10 18h4"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 7 9-7"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',eyeOff:'<path d="m3 3 18 18M9 5.5A11 11 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.5M6 6.5A20 20 0 0 0 2 12s4 7 10 7a12 12 0 0 0 5-1M10 10a3 3 0 0 0 4 4"/>',sms:'<path d="M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-9l-6 4v-4H3V5a2 2 0 0 1 2-2Z"/><path d="M7 8h10M7 12h6"/>',whatsapp:'<path d="M20 12a8 8 0 0 1-12 7l-5 2 1.5-5A8 8 0 1 1 20 12Z"/><path d="M8 7c-2 4 3 9 7 8l1-2-3-1-1 1-2-2 1-1-1-3Z"/>',support:'<path d="M4 14v-3a8 8 0 0 1 16 0v3M20 18c0 3-4 3-7 3"/><rect x="2" y="11" width="4" height="8" rx="2"/><rect x="18" y="11" width="4" height="8" rx="2"/>'};
 return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.person}</svg>`;
}
function authField(id,label,type,icon,attrs=''){
 return `<label for="${id}">${label}</label><div class="auth-field"><span class="auth-field-icon">${authIcon(icon)}</span><input id="${id}" type="${type}" ${attrs}>${type==='password'?`<button class="auth-eye" type="button" data-a="showPassword" data-v="${id}" aria-label="إظهار كلمة المرور${id==='lkConfirm'?' المؤكدة':''}" aria-pressed="false">${authIcon('eyeOff')}</button>`:''}</div>`;
}
function lsheet(m){
 if(ADMIN_PORTAL&&m==='r')m='m';
 if(m==='store'){sellerRequest();return}
 const signup=m==='r',professional=['seller','driver'].includes(viewMode),role=ADMIN_PORTAL?'المالك':viewMode==='seller'?'بائع':viewMode==='driver'?'عامل توصيل':'زبون';
 const phone=signup?authField('lphone','رقم هاتفك <small>(اختياري للتواصل)</small>','tel','phone','dir="ltr" inputmode="tel" autocomplete="tel"'):'';
 sheet(`<div class="auth-handle" aria-hidden="true"></div><div class="auth-top"><strong>سوق الشطرة<small>SOUQ AL-SHATRA</small></strong><button class="x" data-a="${ADMIN_PORTAL?'close':'back'}" aria-label="الرجوع إلى الواجهة السابقة">${ADMIN_PORTAL?'✕':backIcon}</button></div><h2 class="auth-title">${signup?'إنشاء حساب':'تسجيل الدخول'} ${role}</h2><p class="auth-subtitle">${professional?(signup?'أنشئ حساب الدخول أولًا، ثم أكمل طلب الانضمام.':'استخدم البريد أو حساب Google نفسه الذي ربطت به حسابك القديم.'):signup?'أهلاً بك في سوق الشطرة.':'أهلًا بعودتك إلى سوق الشطرة.'}</p><div id="authProviders" class="auth-providers" hidden></div><form id="authForm" data-mode="${m}">${signup?authField('ln','الاسم الكامل <span class="auth-required">*</span>','text','person','required autocomplete="name" placeholder="اكتب اسمك"')+phone:''}${authField('lp','البريد الإلكتروني <span class="auth-required">*</span>','email','mail','required dir="ltr" inputmode="email" autocomplete="email" placeholder="name@example.com"')}${authField('lk','كلمة المرور <span class="auth-required">*</span>','password','lock',`required minlength="${signup?8:6}" autocomplete="${signup?'new-password':'current-password'}" placeholder="اكتب كلمة المرور"`)}${signup?authField('lkConfirm','تأكيد كلمة المرور <span class="auth-required">*</span>','password','lock','required minlength="8" autocomplete="new-password" placeholder="أعد كتابة كلمة المرور"')+'<p class="note">استخدم 8 أحرف على الأقل.</p>':'<button class="auth-forgot" type="button" data-a="forgotPassword">نسيت كلمة المرور؟</button>'}<button class="buy auth-submit" type="submit" data-a="dologin" data-v="${m}">${signup?'إنشاء حساب':'تسجيل الدخول'}</button></form><p class="auth-switch">${signup?'لديك حساب بالفعل؟':'ليس لديك حساب؟'} <button data-a="${professional?signup?'roleExisting':'roleRequest':'login'}" data-v="${professional?viewMode:signup?'m':'r'}">${signup?'تسجيل الدخول':professional?viewMode==='seller'?'اطلب الانضمام كتاجر':'اطلب الانضمام كسائق توصيل':'إنشاء حساب'}</button></p><a class="auth-support" href="https://wa.me/9647837271707" target="_blank" rel="noopener noreferrer">${authIcon('support')}خدمة العملاء</a>`);
 if(ADMIN_PORTAL){$('#sheet .auth-switch')?.remove();$('#sheet .auth-subtitle').textContent='ادخل بحساب المالك مرة واحدة. سيُحفظ الدخول على هذا الهاتف.';}
 $('#shade').classList.add('auth-open');$('#sheet').classList.add('auth-sheet');
 loadAuthProviders();
}
function roleIcon(role){
  const paths=role==='seller'?'<path d="M4 12h24v16H4zM3 12l3-8h20l3 8M11 28V18h10v10M3 12q3 5 6 0 3 5 7 0 4 5 7 0 3 5 6 0"/>':role==='driver'?'<circle cx="8" cy="24" r="5"/><circle cx="25" cy="24" r="5"/><circle cx="18" cy="5" r="3"/><path d="M8 24l8-12 5 3 4 9M16 12l-2 7 7 5M5 8h7v8H5M21 15h5"/>':'<circle cx="16" cy="8" r="4"/><path d="M9 18q7-8 14 0M3 19h26l-4 10H7zM10 22v4M16 22v4M22 22v4"/>';
  return `<svg viewBox="0 0 32 32" aria-hidden="true">${paths}</svg>`;
}
function closeAccountMenu(){const menu=$('#accountMenu');if(menu)menu.hidden=true;$('#accountTrigger')?.setAttribute('aria-expanded','false')}
async function authProviderSettings(){
  const response=await apiFetch(SUPABASE_URL+'/auth/v1/settings',{headers:{apikey:SUPABASE_ANON_KEY}});
  if(!response.ok)throw new Error('تعذر التحقق من خدمة الدخول. حاول مجددًا.');
  return response.json();
}
async function loadAuthProviders(){
  const target=$('#authProviders');if(!target)return;
  const providers=[['google','Google','G']];
  function paint(){
    if(!target.isConnected)return;
    target.innerHTML=providers.map(([provider,name,icon])=>`<button type="button" class="auth-provider ${provider}" data-a="oauth" data-v="${provider}"><span aria-hidden="true">${icon}</span>المتابعة باستخدام ${name}</button>`).join('')+'<div class="auth-divider">أو بالبريد الإلكتروني</div>';
    target.hidden=false;
  }
  paint();
  try{
    const settings=await authProviderSettings();
    for(const item of [['facebook','Facebook','f'],['apple','Apple','●']])if(settings.external?.[item[0]])providers.push(item);
    paint();
  }catch{}
}
function recoverySheet(){
  sheet(head('تعيين كلمة مرور جديدة')+'<label for="recoveryPassword">كلمة المرور الجديدة</label><input id="recoveryPassword" type="password" minlength="8" autocomplete="new-password"><label for="recoveryConfirm">تأكيد كلمة المرور</label><input id="recoveryConfirm" type="password" autocomplete="new-password"><button class="buy" data-a="saveRecoveryPassword">حفظ كلمة المرور</button>');
}
function fsheet(id){
  if(!canSell()){sellerRequest();return}
  const p=id?prod(id):null;if(id&&(!p||p.mid!==ownStore?.id)){toast('هذا المنتج لا يتبع متجرك');return;}cur={img:p?p.img:'',id};tab='postPage';render();scrollTo(0,0);
}
function filterSheet(){
  sheet(head('فلتر')+`<div class="filter-group"><h3>القسم</h3><div class="filter-chips">${['all',...CATS].map(c=>`<button data-a="fcat" data-v="${c}" aria-pressed="${cat===c}">${c==='all'?'الكل':c}</button>`).join('')}</div></div>
  <div class="filter-group"><h3>الموقع</h3><p class="note">تصفية المحافظة ستتوفر حين تصبح مواقع المنتجات محفوظة في التطبيق.</p></div>
  <div class="filter-group"><h3>السعر (د.ع)</h3><div class="filter-range"><label>من<input id="fmin" type="number" inputmode="numeric" min="0" placeholder="0" value="${esc(filt.min)}"></label><label>إلى<input id="fmax" type="number" inputmode="numeric" min="0" placeholder="بدون حد" value="${esc(filt.max)}"></label></div></div>
  <div class="filter-group"><h3>الحالة</h3><p class="note">فلتر جديد أو مستعمل سيُفعّل بعد إضافة حالة المنتج إلى بيانات الإعلان.</p></div>
  <div class="filter-group"><h3>الترتيب</h3><div class="filter-chips">${[['newest','الأحدث'],['oldest','الأقدم'],['cheap','السعر: الأقل أولًا'],['expensive','السعر: الأعلى أولًا']].map(([v,t])=>`<button data-a="fsort" data-v="${v}" aria-pressed="${filt.sort===v}">${t}</button>`).join('')}</div></div><div class="filter-actions"><button class="buy" data-a="fapply">عرض النتائج</button><button class="alt" data-a="fclear">حذف الفلاتر</button></div>`);
}
function infoSheet(){
  const seller=[['من يستطيع البيع؟','البيع متاح للتجار الذين تعتمدهم إدارة سوق الشطرة بعد التواصل والتحقق من بياناتهم.'],['كيف أنشر منتجًا؟','أنشئ حساب زبون، ثم تواصل مع الإدارة لطلب الانضمام كبائع. بعد الاعتماد تظهر أدوات إضافة المنتجات.'],['هل توجد نسبة من البيع؟','يعرض التطبيق سعر المنتج، وأجرة التوصيل وحصة التطبيق قبل إرسال الطلب. يدفع عامل التوصيل ثمن المنتج للبائع من ماله عند الاستلام.']];
  const buyer=[['كيف أجد منتجًا؟','تصفح الأقسام أو اكتب اسم المنتج في البحث، واستعمل خيارات السعر والترتيب للوصول إلى ما يناسبك.'],['كيف أشتري؟','افتح المنتج، أضفه إلى السلة وأدخل رقم هاتفك وعنوانك. بعد قبول الطلب يستلمه عامل التوصيل من البائع. ادفع للعامل إجمالي الطلب الظاهر لك عند التسليم، وتابع الحالة من طلباتي.'],['هل أستطيع البيع أيضًا؟','نعم. سجّل كبائع واعرض المنتج الذي تملكه حتى لو لم يكن لديك متجر.']];
  const rows=infoRole==='seller'?seller:buyer;
  sheet(head('عن سوق الشطرة')+`<p class="note">سوق محلي يعرض منتجات المتاجر والأفراد في الشطرة.</p><div class="info-tabs"><button data-a="inforole" data-v="seller" aria-pressed="${infoRole==='seller'}">للبائع</button><button data-a="inforole" data-v="buyer" aria-pressed="${infoRole==='buyer'}">للمشتري</button></div><div class="faq">${rows.map(([title,body])=>`<details><summary>${title}</summary><p>${body}</p></details>`).join('')}</div>`);
}

/* ===== الإجراءات ===== */
const A={
  marketSection,
  visitStore:id=>{if(!/^[0-9a-f-]{36}$/i.test(id||''))return;closeAccountMenu();A.close();publicStoreId=id;tab='market';const url=new URL(db.preview?'preview.html':'./',location.href);url.searchParams.set('store',id);history.pushState(null,'',url);render();scrollTo(0,0)},
  submitSellerJoin:()=>act(async()=>{if(!user||profile?.disabled)return;const first=val('sellerFirst'),last=val('sellerLast'),name=val('joinStoreName'),phone=val('joinPhone').replace(/\D/g,''),address=val('joinAddress'),description=val('joinDescription'),kind=val('joinStoreKind');if(!first||!last||name.length<2||phone.length<10||address.length<3||!kind){toast('أكمل الاسم واسم المتجر والهاتف والعنوان');return}const button=$('#sellerJoinForm [type="submit"]');if(button?.disabled)return;if(button)button.disabled=true;try{check(await db.rpc('request_seller_join_location',{p_first:first,p_last:last,p_name:name,p_phone:phone,p_address:address,p_description:description,p_kind:kind}));tab='sellerJoin';await refresh();toast('وصل طلبك إلى الإدارة وبانتظار الموافقة');}finally{if(button?.isConnected)button.disabled=false;}}),
  buyerAccountLogin,
  loginBuyerAccount:()=>act(async()=>{check(await db.auth.signOut());user=null;profile=null;ownStore=null;dataReady=false;publicStoreId=null;D.p=[];D.o=[];D.cart=[];save();rememberMode('buyer');tab='market';A.close();await refresh();buyerEntry()}),
  sellerRequest,
  activateSeller:v=>{if(profile?.role!=='admin')return;const p=D.people.find(p=>p.id===v);if(!p||p.disabled)return;const m=D.m.find(m=>m.owner_id===v);sheet(head('تفعيل حساب تاجر')+`<p>بعد التحقق من التاجر، أدخل بيانات متجره لتفعيل البيع.</p><p>${esc(p.full_name||'الحساب')} · <span dir="ltr">${esc(v)}</span></p><label for="sellerName">اسم المتجر</label><input id="sellerName" value="${esc(m?.name||'')}"><label for="sellerPhone">رقم الهاتف</label><input id="sellerPhone" type="tel" value="${esc(m?.phone||p.phone||'')}"><label for="sellerAddress">عنوان المتجر</label><input id="sellerAddress" value="${esc(m?.address||'')}"><button class="buy" data-a="saveSellerActivation" data-v="${esc(v)}">اعتماد التاجر وتفعيل البيع</button>`)},
  saveSellerActivation:v=>act(async()=>{if(profile?.role!=='admin')return;const name=val('sellerName'),phone=val('sellerPhone'),address=val('sellerAddress');if(name.length<2||phone.replace(/\D/g,'').length<10||address.length<3){toast('أدخل اسم المتجر ورقم هاتف صحيح والعنوان');return}check(await db.rpc('admin_activate_seller',{p_user:v,p_name:name,p_phone:phone,p_address:address}));A.close();await refresh();toast('تم اعتماد التاجر وتفعيل البيع')}),
  toggleTheme:()=>{window.SouqTheme.set(window.SouqTheme.get()==='dark'?'light':'dark');if(tab==='settings')settings()},
  theme:mode=>{window.SouqTheme.set(mode);settings()},
  accountMenu:()=>{
    const menu=$('#accountMenu');if(!menu.hidden){closeAccountMenu();return}
    menu.innerHTML=(user?'<button data-a="tab" data-v="profilePage">حسابي وبياناتي</button>':'')+'<p>اختر طريقة استخدام حسابك</p>'+[['buyer','زبون'],['seller','بائع'],['driver','عامل توصيل']].map(([role,label])=>`<button data-a="enter" data-v="${role}"><span class="account-role-icon">${roleIcon(role)}</span>${label}</button>`).join('');menu.hidden=false;$('#accountTrigger').setAttribute('aria-expanded','true');
  },
  showPassword:id=>{const input=$('#'+(id||'lk')),button=$('#sheet [data-a="showPassword"][data-v="'+(id||'lk')+'"]');if(!input||!button)return;const show=input.type==='password';input.type=show?'text':'password';button.innerHTML=authIcon(show?'eye':'eyeOff');button.setAttribute('aria-pressed',String(show));button.setAttribute('aria-label',(show?'إخفاء كلمة المرور':'إظهار كلمة المرور')+(id==='lkConfirm'?' المؤكدة':''))},
  oauth:provider=>act(async()=>{
    const settings=await authProviderSettings();
    if(!settings.external?.[provider]){toast('الدخول باستخدام '+provider+' لم يُفعّل بعد من إدارة التطبيق. يمكنك استخدام البريد مؤقتًا.');return}
    rememberMode(['seller','driver'].includes(viewMode)?viewMode:'buyer');
    if(ADMIN_PORTAL)sessionStorage.setItem('souq-admin-return','1');
    check(await withTimeout(db.auth.signInWithOAuth({provider,options:{redirectTo:ADMIN_PORTAL?new URL('admin.html?v=154',location.href).href:location.origin+location.pathname,...(provider==='google'?{queryParams:{prompt:'select_account'}}:{})}})));
  }),
  forgotPassword:()=>act(async()=>{
    const email=val('lp');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){toast('اكتب بريدك الإلكتروني أولًا');$('#lp')?.focus();return}
    const button=$('#sheet [data-a="forgotPassword"]');if(button.disabled)return;button.disabled=true;
    try{check(await withTimeout(db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname})));sheet(head('راجع بريدك الإلكتروني')+'<p>إذا كان هذا البريد مسجلًا، سيصلك رابط لتعيين كلمة مرور جديدة. افحص مجلد الرسائل غير المرغوبة أيضًا.</p><button class="buy" data-a="login" data-v="m">العودة لتسجيل الدخول</button>')}finally{if(button.isConnected)button.disabled=false}
  }),
  saveRecoveryPassword:()=>act(async()=>{
    const password=val('recoveryPassword');if(password.length<8||password!==val('recoveryConfirm')){toast('استخدم 8 أحرف على الأقل وتأكد من تطابق الكلمتين');return}
    const button=$('#sheet [data-a="saveRecoveryPassword"]');if(button.disabled)return;button.disabled=true;
    try{check(await withTimeout(db.auth.updateUser({password})));A.close();toast('تم تحديث كلمة المرور');refresh().catch(error)}finally{if(button.isConnected)button.disabled=false}
  }),
  retry:()=>{ $('#loading').hidden=false;refresh().catch(error) },
  chooseAvatar:()=>$('#avatarInput')?.click(),
  profileSwitch:v=>{if(db.preview){db.preview.selectRole(v);return}if(sellerAccount()&&v!=='seller'){buyerAccountLogin();return}if(v==='seller'&&!canSell()){sellerRequest();return}if(!user)return;rememberMode(v);tab='account';render();scrollTo(0,0);toast(v==='seller'?'انتقلت إلى وضع البائع':'انتقلت إلى وضع الزبون')},
  editEmail:()=>{if(!user)return;sheet(head('تغيير البريد الإلكتروني')+`<p class="note">بريدك الحالي: <span dir="ltr">${esc(user.email||'')}</span></p><label for="newEmail">البريد الإلكتروني الجديد</label><input id="newEmail" type="email" autocomplete="email" inputmode="email"><p class="note">سيصلك رابط تأكيد. قد يطلب النظام تأكيد البريد الحالي أيضًا. يبقى بريد الدخول القديم حتى يكتمل التحقق.</p><button class="buy" data-a="saveEmail">إرسال رابط التأكيد</button>`)},
  saveEmail:()=>act(async()=>{if(!user)return;const email=val('newEmail').toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email===user.email?.toLowerCase()){toast('اكتب بريدًا جديدًا صحيحًا');return}check(await withTimeout(db.auth.updateUser({email})));A.close();toast('أُرسل رابط التحقق. افتح بريدك الجديد لإكمال التغيير.')}),
  editCustomerPhone:()=>{if(!user||profile?.disabled)return;sheet(head('رقم الهاتف')+`<form id="customerPhoneForm"><label for="customerPhone">رقم هاتفك</label><input id="customerPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="15" required value="${esc(profile?.phone||'')}"><button class="buy" type="submit">حفظ رقم الهاتف</button></form>`);$('#customerPhone').focus()},
  saveCustomerPhone:()=>act(async()=>{if(!user||profile?.disabled)return;const phone=val('customerPhone').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c<='٩'?1632:1776))).replace(/[\s()+-]/g,'');if(!/^[0-9]{10,15}$/.test(phone)){toast('اكتب رقم هاتف صحيح');$('#customerPhone')?.focus();return}check(await db.from('profiles').update({phone}).eq('id',user.id));D.cust.phone=phone;save();A.close();await refresh();toast('تم حفظ رقم الهاتف')}),
  editprofile:()=>{if(!user)return;sheet(head('تعديل بيانات الحساب')+`<label for="pfname">الاسم</label><input id="pfname" autocomplete="name" value="${esc(profile?.full_name||user.user_metadata?.full_name||'')}"><label for="pfphone">رقم الهاتف</label><input id="pfphone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(profile?.phone||'')}"><p class="note">البريد الإلكتروني مرتبط بحساب الدخول ولا يتغير من هذه الصفحة.</p><button class="buy" data-a="saveprofile">حفظ المعلومات</button>`)},
  editaddress:()=>{if(!user)return;let address='';try{address=localStorage.getItem('souq-shatra-address-'+user.id)||''}catch{}sheet(head('عنوان التوصيل')+`<label for="profileAddress">اكتب العنوان بالتفصيل</label><textarea id="profileAddress" rows="3" placeholder="المدينة، الحي، أقرب نقطة دالة">${esc(address)}</textarea><button class="alt" data-a="saveProfileLocation" type="button">📍 تحديد موقعي عبر GPS</button><p class="note">الموقع المحفوظ اختياري. اكتب عنوانًا واضحًا للتوصيل ويمكنك تغييره عند كل طلب.</p><button class="buy" data-a="saveaddress">حفظ العنوان</button>`)},
  saveaddress:()=>{if(!user)return;const address=val('profileAddress');if(address.length<5){toast('اكتب عنوانًا واضحًا');return}try{localStorage.setItem('souq-shatra-address-'+user.id,address)}catch{toast('تعذّر حفظ العنوان على هذا الجهاز');return}D.cust.addr=address;save();A.close();render();toast('تم حفظ العنوان على هذا الجهاز')},
  saveProfileLocation:()=>{if(!user||!navigator.geolocation){toast('خدمة الموقع غير متاحة');return}const status=$('#profileLocationStatus');if(status)status.textContent='جارٍ طلب إذن الموقع وتحديده…';navigator.geolocation.getCurrentPosition(pos=>{const point={lat:+pos.coords.latitude.toFixed(6),lon:+pos.coords.longitude.toFixed(6)};try{localStorage.setItem('souq-shatra-location-'+user.id,JSON.stringify(point))}catch{toast('تعذّر حفظ الموقع على هذا الجهاز');return}if(!$('#shade').hidden)A.close();render();toast('تم حفظ موقعك. اختر مشاركته عند الشراء.')},()=>{const status=$('#profileLocationStatus');if(status)status.textContent='تعذّر تحديد الموقع. فعّل GPS واسمح للموقع بالوصول إليه ثم حاول مجددًا.';toast('تعذّر تحديد الموقع. تحقق من إذن GPS.')},{enableHighAccuracy:true,timeout:15000,maximumAge:0})},
  useProfileLocation:()=>{if(!user)return;try{const saved=window.SouqLocationPicker.point(JSON.parse(localStorage.getItem('souq-shatra-location-'+user.id)||'null'));if(!saved)throw new Error();chooseCheckoutLocation(saved)}catch{toast('لم تحفظ موقعًا في ملفك بعد')}},
  paymentinfo:()=>sheet(head('طريقة الدفع')+'<p>الدفع نقدًا عند استلام الطلب من عامل التوصيل، وفق المبلغ المعروض عند تأكيد الشراء.</p>'),
  support:supportSheet,
  storeEdit:()=>{if(!ownStore||!canSell())return;sheet(head('هوية متجري')+`<label for="editStoreUsername">اسم المستخدم المميز</label><input id="editStoreUsername" dir="ltr" maxlength="30" value="${esc(ownStore.username||'')}"><label for="editStoreName">اسم المتجر</label><input id="editStoreName" maxlength="100" value="${esc(ownStore.name)}"><label for="editStoreImage">صورة المتجر</label>${ownStore.image_url?`<img class="mp-store-image-preview" src="${esc(ownStore.image_url)}" alt="صورة المتجر الحالية"><label><input id="removeStoreImage" type="checkbox"> إزالة الصورة الحالية</label>`:''}<input id="editStoreImage" type="file" accept="image/*"><p class="mp-deal-note">تظهر الصورة في قائمة المتاجر وفي صفحة متجرك.</p><label for="editStoreDescription">نبذة عن المتجر</label><textarea id="editStoreDescription" maxlength="1000" rows="3">${esc(ownStore.description||'')}</textarea><label for="editStorePhone">رقم المتجر</label><input id="editStorePhone" type="tel" value="${esc(ownStore.phone||'')}">${storeLocationFields('edit',ownStore)}<button class="alt" data-op="store" type="button">موقع الاستلام ووقت التجهيز</button><button class="buy" data-a="storeSave">حفظ معلومات المتجر</button>`)},
  storeSave:()=>act(async()=>{
   if(storeSaveBusy||!ownStore||!canSell())return;
   const storeId=ownStore.id,name=val('editStoreName'),phone=val('editStorePhone').replace(/\D/g,''),address=val('editStoreAddress'),kind=val('editStoreKind'),description=val('editStoreDescription'),file=$('#editStoreImage')?.files?.[0];
   let image_path=$('#removeStoreImage')?.checked?null:ownStore.image_path;
   if(name.length<2||name.length>100||phone.length<10||address.length<3||!kind){toast('أكمل اسم المتجر والهاتف والعنوان');return}
   if(file&&(!file.type.startsWith('image/')||file.size>10485760)){toast('اختر صورة بحجم أقل من ١٠ ميغابايت');return}
   const button=$('[data-a="storeSave"]');storeSaveBusy=true;if(button)button.disabled=true;
   try{
    if(file){const blob=await prepareStoreImage(file);image_path=`${storeId}/store-${uid()}.jpg`;check(await db.storage.from('products').upload(image_path,blob,{contentType:'image/jpeg'}));}
    check(await db.rpc('save_store_location',{p_store:storeId,p_kind:kind,p_address:address}));
    const username=val('editStoreUsername').replace(/^@/,'').toLowerCase();if(username)check(await db.rpc('set_professional_username',{p_username:username}));check(await db.from('stores').update({name,phone,description,image_path}).eq('id',storeId).select('id').single());A.close();await refresh();toast('تم تحديث هوية المتجر');
   }finally{storeSaveBusy=false;if(button?.isConnected)button.disabled=false}
  }),
  registerDriver:()=>driverWorkspace.application(),
  claimAsk:v=>ask('ستدفع ثمن المنتج للبائع من مالك، ثم تقبض من الزبون إجمالي الطلب. هل تقبل؟','claimOrder',v),
  claimOrder:v=>act(async()=>{check(await db.rpc('claim_route_delivery',{p_order:v}));A.close();await refresh();driverWorkspace.assigned(1);toast('أُسند إليك الطلب')}),
  ignoreOffer:v=>act(async()=>{check(await db.rpc('decline_delivery',{p_order:v}));deliveryOffers=deliveryOffers.filter(o=>o.order_id!==v);driverPage();toast('لن يظهر لك هذا الطلب مرة أخرى')}),
  driverStepAsk:v=>{const [id,status]=v.split('|');ask(status==='delivered'?'هل سلّمت المنتج وقبضت المبلغ كاملًا؟':'هل دفعت ثمن المنتج واستلمته من البائع؟','driverStep',v)},
  driverStep:(v,button)=>act(async()=>{const [id,status]=v.split('|');if(button?.disabled)return;if(button)button.disabled=true;try{check(await withTimeout(db.rpc('delivery_step',{p_order:id,p_status:status})));D.o=D.o.map(o=>o.id===id?{...o,st:status==='delivered'?3:2}:o);A.close();driverWorkspace.assigned(status==='delivered'?3:2);toast(status==='delivered'?'تم تأكيد تسليم الطلب وإبلاغ الزبون':'تم تحديث الطلب');refresh().catch(error);}finally{if(button?.isConnected)button.disabled=false;}}),
  paySheet:()=>sheet(head('إثبات تحويل المستحقات')+`<p>حوّل إلى رقم Qi: <b dir="ltr">${esc(deliverySettings.qi_number||'لم يُحدد بعد')}</b></p><label for="payAmount">المبلغ المحوّل بالدينار</label><input id="payAmount" type="number" min="1" value="${driverAccount?.amount_due||''}"><label for="payRef">رقم العملية أو تفاصيل الوصل</label><input id="payRef" maxlength="400"><p class="note">لا يُخصم المبلغ حتى يتحقق المدير من وصوله ويؤكد الاستلام.</p><button class="buy" data-a="sendPayment">إرسال طلب التأكيد</button>`),
  sendPayment:()=>act(async()=>{const amount=+val('payAmount'),receipt=val('payRef');if(!Number.isInteger(amount)||amount<1||receipt.length<3){toast('أدخل المبلغ ورقم العملية');return}check(await db.rpc('submit_delivery_payment',{p_amount:amount,p_receipt:receipt}));A.close();await refresh();toast('أُرسل طلب المراجعة إلى المدير')}),
  approveDriver:v=>act(async()=>{if(profile?.role!=='admin'||profile?.disabled)return;const w=D.drivers.find(x=>x.user_id===v);if(!w)return;const approve=!w.approved;check(await db.rpc('admin_approve_driver',{p_driver:v,p_approved:approve}));A.close();await refresh();if(approve)tellDriver(v);else toast('تم إيقاف المندوب')}),
  deliveryConfig:()=>sheet(head('إعداد التوصيل')+`<h3>أجور المناطق والمدن</h3>${deliveryZones.map(z=>`<div class="row"><span>${esc(z.name)} · ${fmt(z.fee)} ${z.enabled?'':'(غير متاحة)'}</span><button class="alt" data-a="deliveryZoneEdit" data-v="${esc(z.id)}">تعديل</button></div>`).join('')}<button class="alt" data-a="deliveryZoneEdit" data-v="">إضافة مدينة وأجرة توصيلها</button><hr><label>حصة التطبيق لكل طلب (د.ع)</label><input id="cfgFee" type="number" min="0" value="${deliverySettings.platform_fee}"><input id="cfgDelivery" type="hidden" min="0" value="${deliverySettings.delivery_fee}"><label>رقم Qi المخصص للتطبيق</label><input id="cfgQi" value="${esc(deliverySettings.qi_number)}"><button class="buy" data-a="saveDeliveryConfig">حفظ</button>`),
  deliveryZoneEdit:v=>{if(profile?.role!=='admin'||profile.disabled)return;const z=deliveryZones.find(z=>z.id===v);sheet(head(z?'تعديل أجرة المنطقة':'إضافة مدينة أخرى')+`<label for="zoneName">اسم المدينة / المنطقة</label><input id="zoneName" maxlength="80" value="${esc(z?.name||'')}"><label for="zoneFee">أجرة التوصيل لكل متجر (د.ع)</label><input id="zoneFee" type="number" min="0" max="100000" value="${z?.fee??''}"><label><input id="zoneEnabled" type="checkbox" ${z?.enabled!==false?'checked':''}> التوصيل متاح لهذه المنطقة</label><button class="buy" data-a="saveDeliveryZone" data-v="${esc(v)}">حفظ</button>`);},
  saveDeliveryZone:v=>act(async()=>{if(profile?.role!=='admin'||profile.disabled)return;const name=val('zoneName'),feeText=val('zoneFee'),fee=Number(feeText);if(name.length<2||!feeText||!Number.isInteger(fee)||fee<0||fee>100000){toast('أدخل اسم المدينة وأجرة صحيحة');return}check(await db.rpc('admin_set_delivery_zone',{p_id:v,p_name:name,p_fee:fee,p_enabled:$('#zoneEnabled').checked}));A.close();await refresh();A.deliveryConfig();toast('تم حفظ أجرة المدينة للطلبات الجديدة');}),
  saveDeliveryConfig:()=>act(async()=>{const fee=+val('cfgFee'),delivery=+val('cfgDelivery');if(!Number.isInteger(fee)||!Number.isInteger(delivery)||fee<0||delivery<0){toast('أدخل مبالغ صحيحة');return}check(await db.rpc('admin_set_delivery_settings',{p_platform_fee:fee,p_delivery_fee:delivery,p_qi_number:val('cfgQi')}));A.close();await refresh();toast('تم حفظ الأسعار للطلبات الجديدة')}),
  reviewPayment:v=>{const [id,yes]=v.split('|');ask(yes==='true'?'تأكدت من وصول المبلغ إلى بطاقتك؟ سيتم خصمه من مستحقات العامل.':'رفض طلب التحويل؟','confirmPayment',v)},
  confirmPayment:v=>act(async()=>{const [id,yes]=v.split('|');check(await db.rpc('admin_review_delivery_payment',{p_payment:id,p_approved:yes==='true'}));A.close();await refresh();toast('تمت مراجعة التحويل')}),
  saveprofile:()=>act(async()=>{if(!user)return;const name=val('pfname'),phone=val('pfphone').replace(/\D/g,'');if(name.length<2||phone.length<10){toast('اكتب الاسم ورقم هاتف صحيح');return}check(await db.from('profiles').update({full_name:name,phone}).eq('id',user.id));await refresh();toast('تم حفظ الملف الشخصي')}),
  changeaccount:()=>ask('تسجيل الخروج والانتقال إلى حساب آخر؟','out',''),
  geolocate:()=>chooseCheckoutLocation(),
  roleExisting:v=>act(()=>existingRole(v)),
  roleRequest:v=>act(()=>requestRole(v)),
  enter:v=>{if(db.preview&&['buyer','seller','driver'].includes(v)){db.preview.selectRole(v);return}if(sellerAccount()&&v==='buyer'){buyerAccountLogin();return}if(v==='buyer'){act(buyerEntry);return}if(['seller','driver'].includes(v)){roleAccess(v);return}closeAccountMenu();if(v==='guest'){rememberMode('guest');tab='market';render();scrollTo(0,0)}},
  switchrole:v=>{if(db.preview){db.preview.selectRole(v);return}if(sellerAccount()&&v!=='seller'){buyerAccountLogin();return}if(v==='seller'&&!canSell()){sellerRequest();return}rememberMode(v);tab=['seller','driver'].includes(v)?'account':'market';render();scrollTo(0,0)},
  tab:v=>{closeAccountMenu();captureCheckout();if(v==='myMarket'&&viewMode!=='seller'&&!ADMIN_PORTAL){A.cart();return}if(['market','stores'].includes(v)&&viewMode!=='seller'&&!ADMIN_PORTAL){marketSection(v);return}if(viewMode==='buyer'&&['listings','postPage'].includes(v)){toast('انتقل إلى وضع البائع من حسابي أولًا');return}if(v==='market'){cat='all';q='';filt.min='';filt.max='';filt.sort='newest'}tab=v;render();scrollTo(0,0)},
  allocateReserve:v=>{const [pid,vid]=v.split('|'),p=prod(pid);if(!p||(p.mid!==ownStore?.id&&profile?.role!=='admin')||!p.legacy_stock_reserve)return;sheet(head('توزيع مرتجع قديم')+`<p>الكمية التي لم تحدد نسختها: ${p.legacy_stock_reserve}</p><label for="reserveQty">الكمية التي تخص هذه النسخة</label><input id="reserveQty" type="number" min="1" max="${p.legacy_stock_reserve}" value="1"><button class="buy" data-a="saveReserve" data-v="${v}">تأكيد توزيع الكمية</button>`);},
  saveReserve:v=>act(async()=>{const [pid,vid]=v.split('|'),qty=Number(val('reserveQty'));check(await db.rpc('allocate_legacy_variant_stock',{p_product:pid,p_variant:vid,p_quantity:qty}));await refresh();A.close();render();toast('تم توزيع المرتجع على النسخة المحددة');}),
  catalogEdit:v=>catalogManager.show(v),
  adminTab:v=>{if(profile?.role!=='admin'||profile?.disabled)return;adminTab=v;adminFilter='all';adminSearch='';adminDetail=null;admin();scrollTo(0,0)},
  adminVerifyStore:v=>act(async()=>{if(profile?.role!=='admin'||profile?.disabled)return;const m=mrec(v);if(!m)return;check(await db.from('stores').update({verified:!m.verified}).eq('id',v).select('id').single());await refresh();toast('تم تحديث حالة توثيق المتجر')}),
  adminDetail:v=>{if(profile?.role!=='admin'||profile?.disabled)return;const [kind,id]=v.split('|');if(!adminDetail)adminListAt=window.scrollY||0;adminDetail={kind,id};admin();scrollTo(0,0)},
  adminBack:()=>{adminDetail=null;admin();scrollTo(0,adminListAt);adminListAt=0},
  waAdminReload:()=>{waAdmin=null;admin()},
  waAdminCopy:v=>{navigator.clipboard?.writeText(v).then(()=>toast('تم النسخ'),()=>toast('انسخه يدويًا'))||toast('انسخه يدويًا')},
  joinDecide:v=>{const [id,ok]=String(v).split('|');const run=()=>act(async()=>{const asked=inviteAdmin?.requests?.find(r=>r.id===id);check(await db.rpc('admin_decide_join_request',{p_id:id,p_approve:ok==='1'}));inviteAdmin=null;await loadInvites();if(ok==='1'&&asked?.role==='driver')tellSheet(asked.name,asked.phone,joinApprovedText(asked.name));else toast(ok==='1'?'تمت الموافقة؛ أبلغه أن يفتح «حساب جديد» ويكمل التسجيل':'رُفض الطلب')});if(ok==='1')run();else confirmBox('تأكيد','رفض طلب الانضمام هذا؟','رفض',run,true)},
  driverReject:v=>{confirmBox('تأكيد','رفض طلب هذا السائق وحذف بيانات التوصيل؟ يبقى حسابه كزبون.','نعم',()=>act(async()=>{check(await db.rpc('admin_reject_driver',{p_driver:v}));adminDetail=null;await refresh();toast('رُفض طلب السائق')}),true)},
  invitesReload:()=>{inviteAdmin=null;loadInvites()},
  resetPhoneAdd:()=>act(async()=>{const phone=val('resetPhone').replace(/[^0-9]/g,'');if(!/^0?7[0-9]{9}$/.test(phone)){toast('اكتب رقمًا عراقيًا صحيحًا يبدأ بـ 07');return}check(await db.rpc('admin_set_reset_phone',{p_phone:phone,p_allowed:true}));inviteAdmin=null;await loadInvites();toast('أُضيف رقم التجربة')}),
  resetPhoneRemove:v=>act(async()=>{check(await db.rpc('admin_set_reset_phone',{p_phone:v,p_allowed:false}));inviteAdmin=null;await loadInvites();toast('أُزيل الرقم')}),
  inviteAdd:()=>act(async()=>{if(profile?.role!=='admin'||profile?.disabled)return;const phone=val('invitePhone').replace(/[^0-9]/g,''),role=val('inviteRole'),note=val('inviteNote');
    if(!/^(07|9647|7)[0-9]{8,10}$/.test(phone)){toast('اكتب رقمًا صحيحًا مثل 07xxxxxxxxx');return}
    check(await db.rpc('admin_add_professional_invite',{p_phone:phone,p_role:role,p_note:note}));inviteAdmin=null;await loadInvites();toast('تمت الموافقة على الرقم؛ أخبره أن يفتح «حساب جديد» ويختار '+(role==='seller'?'«بائع»':'«سائق توصيل»'))}),
  inviteRemove:v=>{confirmBox('تأكيد','إلغاء الموافقة على هذا الرقم؟','نعم',()=>act(async()=>{check(await db.rpc('admin_remove_professional_invite',{p_id:v}));inviteAdmin=null;await loadInvites();toast('أُلغيت الموافقة')}),true)},
  usedAdminReload:()=>{usedAdmin=null;loadUsedAdmin()},
  usedAdminSave:()=>act(async()=>{if(profile?.role!=='admin'||profile?.disabled)return;const n=id=>Math.round(Number(val(id)));const limit=n('usedLimit'),days=n('usedDays'),price=n('usedPrice');
    if(!(limit>=0&&limit<=100)||!(days>=1&&days<=90)||!(price>=0&&price<=1000000)){toast('تحقق من الأرقام: الأغراض 0–100، الأيام 1–90');return}
    check(await db.rpc('admin_set_used_settings',{p_limit:limit,p_days:days,p_price:price}));usedAdmin=null;await loadUsedAdmin();toast('تم حفظ إعدادات «بِع غرضك»')}),
  reviewDo:v=>act(async()=>{const [kind,id,decision]=String(v).split('|');
   if(kind==='product')check(await db.rpc('review_product',{p_id:id,p_decision:decision}));
   else if(kind==='used'){check(await db.rpc('review_used',{p_id:id,p_decision:decision}));usedReview=null;}
   else if(decision==='hold')check(await db.rpc('set_review_hold',{p_kind:kind,p_id:id,p_on:true}));
   else if(kind==='store'){if(decision==='approve')check(await db.rpc('approve_store',{p_store:id,p_approved:true}));else{A.storeRemoveAsk(id);return}}
   else if(kind==='driver'){if(decision==='approve'){A.adminDriverAsk(id);return}A.driverReject(id);return}
   if($('#sheet .admin-review-bar')&&!$('#shade').hidden)A.close();
   await refresh();if(!usedReview)await loadUsedReview();checksAdmin=null;await loadChecks();
   toast(decision==='approve'?'تمت الموافقة':decision==='hold'?'وُضع قيد الانتظار':'تم الرفض',decision==='approve'?'ok':decision==='hold'?'warn':'error')}),
  checksReload:()=>{checksAdmin=null;loadChecks()},
  checksToggle:v=>{const run=()=>act(async()=>{check(await db.rpc('admin_save_check_settings',{p_enabled:v==='1',p_key:null}));checksAdmin=null;await loadChecks();toast(v==='1'?'شُغّل الفحص':'أُوقف الفحص')});if(v==='1')run();else confirmBox('إيقاف الفحص؟','ستُنشر منتجات المتاجر الموثوقة دون أن تُفحص صورها وكلامها.','أوقفه',run,true)},
  checkKeySave:()=>act(async()=>{const key=val('checkKey').trim();if(!/^[A-Za-z0-9_.-]{20,300}$/.test(key)){toast('المفتاح غير مكتمل؛ انسخه كاملا ثم الصقه');return}check(await db.rpc('admin_save_check_settings',{p_enabled:null,p_key:key}));checksAdmin=null;await loadChecks();toast('حُفظ المفتاح')}),
  ruleOpen:v=>{const r=(checksAdmin?.rules||[]).find(x=>x.id===v)||{id:'',label:'',details:'',action:'block',active:true};
   sheet(head(r.id?'تعديل الممنوع':'إضافة شيء ممنوع')+`<form id="ruleForm" class="admin-wa-form" data-id="${esc(r.id)}"><label for="ruleLabel">الاسم</label><input id="ruleLabel" maxlength="80" value="${esc(r.label)}"><label for="ruleDetails">توضيح يساعد الفحص <small>(اختياري)</small></label><textarea id="ruleDetails" rows="3" maxlength="300">${esc(r.details)}</textarea><label for="ruleAction">عند العثور عليه</label><select id="ruleAction"><option value="block" ${r.action==='block'?'selected':''}>يُرفض ويُخبر البائع بالسبب</option><option value="review" ${r.action==='review'?'selected':''}>ينتظر قرارك</option></select><label class="va-check"><input id="ruleActive" type="checkbox" ${r.active?'checked':''}>مفعّل</label><button class="buy" type="submit">حفظ</button></form>`);
   $('#ruleForm').addEventListener('submit',e=>{e.preventDefault();A.ruleSave()})},
  ruleSave:()=>act(async()=>{const id=$('#ruleForm')?.dataset.id||null,label=val('ruleLabel').trim();if(label.length<2){toast('اكتب الاسم');return}check(await db.rpc('admin_save_rule',{p_id:id,p_label:label,p_details:val('ruleDetails'),p_action:val('ruleAction'),p_active:$('#ruleActive').checked}));checksAdmin=null;await loadChecks();A.close();toast('حُفظت القائمة')}),
  // One box decides where a typed section goes: a main section, or among the ones that exist, found by searching.
  sectionOpen:v=>{const q=(checksAdmin?.sections||[]).find(x=>x.id===v);if(!q)return;const inside=sectionEntry(D.catalog,q.parent_id);sectionPlace={q,mode:inside?'inside':'main',name:q.name,find:'',target:inside};
   sheet(head('قسم جديد: '+esc(q.name))+`<div class="admin-section-form"><p class="note">كتبه ${esc(q.store||'تاجر')}. منتجه معروض الآن تحت «${esc(q.parent||'أخرى')}»، وينتقل وحده بعد قرارك.</p>
    <section class="admin-panel"><h2>أين تريد هذا القسم؟</h2><div id="secPlace">
     <label class="admin-place-opt"><input type="radio" name="secMode" value="main" ${inside?'':'checked'}><span><b>قسم رئيسي</b><small>يظهر مع الأقسام الرئيسية في السوق</small></span></label><div id="secMain" class="admin-wa-form admin-place-body"></div>
     <label class="admin-place-opt"><input type="radio" name="secMode" value="inside" ${inside?'checked':''}><span><b>ضمن الأقسام الموجودة</b><small>ابحث عن القسم ثم اختره</small></span></label><div id="secInside" class="admin-wa-form admin-place-body"></div></div></section>
    <button type="button" class="danger" data-a="sectionReject" data-v="${esc(q.id)}">رفض القسم وإبقاء المنتج تحت «${esc(q.parent||'أخرى')}»</button></div>`);
   $('#secPlace').addEventListener('input',e=>{const t=e.target;if(t.name==='secMode'){sectionPlace.mode=t.value;paintSectionPlace()}else if(t.id==='secName'){sectionPlace.name=t.value}else if(t.id==='secFind'){sectionPlace.find=t.value;$('#secFound').innerHTML=sectionFoundHtml(sectionPlace,D.catalog)}});
   paintSectionPlace()},
  sectionPick:v=>{sectionPlace.target=sectionEntry(D.catalog,v);paintSectionPlace()},
  sectionUnpick:()=>{sectionPlace.target=null;sectionPlace.find='';paintSectionPlace();$('#secFind')?.focus()},
  sectionDecide:(id,decision,args={})=>act(async()=>{const r=check(await db.rpc('review_section',{p_id:id,p_decision:decision,p_name:args.name||null,p_parent:args.parent||null,p_target:args.target||null}));A.close();checksAdmin=null;await refresh();await loadChecks();toast(decision==='reject'?'رُفض القسم، وبقي المنتج مكانه':(decision==='merge'?'نُقل المنتج إلى قسمه':'أُضيف القسم إلى السوق')+(r?.moved>1?' ومعه '+r.moved+' منتجات':''),'ok')}),
  sectionApprove:v=>{const {mode,target}=sectionPlace,name=sectionPlace.name.trim();if(name.length<2){toast('اكتب اسم القسم');return}if(mode==='inside'&&(!target||target.parent)){toast('اختر القسم');return}A.sectionDecide(v,'approve',{name,parent:mode==='inside'?target.id:''})},
  sectionMerge:v=>{const {mode,target}=sectionPlace;if(mode!=='inside'||!target){toast('اختر القسم');return}A.sectionDecide(v,'merge',{target:target.id})},
  sectionReject:v=>confirmBox('رفض القسم؟','لن يُضاف القسم، ويبقى المنتج معروضا مكانه.','ارفضه',()=>A.sectionDecide(v,'reject'),true),
  reportClose:v=>{const [id,action]=String(v).split('|'),run=()=>act(async()=>{if(profile?.role!=='admin'||profile?.disabled)return;const r=await db.rpc('admin_close_report',{p_id:id,p_action:action});if(r.error&&!/report closed/.test(r.error.message))throw r.error;contentReports=null;usedReview=null;await loadContentReports();if(action==='disable_account')await refresh();toast(action==='dismiss'?'أُغلق البلاغ بلا مخالفة':action==='remove_listing'?'أُزيل الإعلان':action==='disable_account'?'أُوقف الحساب':'أُغلق البلاغ')});
   if(['disable_account','remove_listing'].includes(action))confirmBox('تأكيد',action==='disable_account'?'سيُوقف هذا الحساب وتختفي إعلاناته المستعملة. تستطيع إعادة تفعيله لاحقًا.':'سيختفي هذا الإعلان من السوق.','نعم',run,true);else run()},
  reviewUsedOpen:v=>{const l=(usedReview||[]).find(x=>x.id===v);if(!l)return;
   sheet(head(esc(l.title))+usedDetail(l,{esc,fmt,image:p=>db.storage.from('used-items').getPublicUrl(p).data.publicUrl,chips:[deliveryZones.find(z=>z.id===l.zone_id)?.name],tail:usedSafety+reviewBar('used',l.id,l.review_hold)}))},
  usedLiveOpen:v=>{const l=(usedAdmin?.list||[]).find(x=>x.id===v);if(!l)return;const p=D.people.find(x=>x.id===l.owner_id),on=!!l.details?.bargain;
   sheet(head(esc(l.title))+usedDetail(l,{esc,fmt,image:p=>db.storage.from('used-items').getPublicUrl(p).data.publicUrl,chips:[deliveryZones.find(z=>z.id===l.zone_id)?.name],tail:`<p class="admin-item-owner">صاحب الغرض: <b>${esc(p?.full_name||'زبون')}</b>${p?.phone?` <a href="tel:${esc(p.phone)}" dir="ltr">${esc(p.phone)}</a>`:''}</p><div class="admin-review-bar"><p>معروض الآن في السوق.</p><div><button type="button" class="hold" data-a="usedAdminBargain" data-v="${esc(l.id)}:${on?'0':'1'}">${on?'إلغاء لگطة':'لگطة'}</button><button type="button" class="danger" data-a="usedAdminRemove" data-v="${esc(l.id)}">إزالة</button></div></div>`}))},
  usedAdminBargain:v=>act(async()=>{const [id,on]=String(v).split(':');check(await db.rpc('set_used_bargain',{p_id:id,p_on:on==='1'}));A.close();usedAdmin=null;await loadUsedAdmin();toast(on==='1'?'أُضيف إلى «لگطة»':'أُزيل من «لگطة»')}),
  usedAdminRemove:v=>{confirmBox('تأكيد','إزالة هذا الغرض من السوق؟','نعم',()=>act(async()=>{check(await db.rpc('used_listing_action',{p_id:v,p_action:'delete'}));A.close();usedAdmin=null;await loadUsedAdmin();toast('أُزيل الغرض')}),true)},
  waAdminSave:()=>act(async()=>{if(profile?.role!=='admin'||profile?.disabled)return;const number=val('waNumber'),secret=val('waSecret').trim(),token=val('waToken').trim(),digits=number.replace(/\D/g,'');if(token&&(token.length<40||/[•●*\s]/.test(token))){toast('رمز الإرسال غير صحيح؛ انسخه كاملًا من Meta (يبدأ بـ EAA)');$('#waToken')?.focus();return}if(digits&&digits.length<10){toast('رقم واتساب غير مكتمل؛ اكتبه مثل 07xxxxxxxxx أو اتركه فارغًا الآن');$('#waNumber')?.focus();return}if(/[•●*]/.test(secret)){toast('هذه نقاط الإخفاء وليست المفتاح؛ اضغط «إظهار» في Meta أولًا ثم انسخ النص الطويل');$('#waSecret')?.focus();return}if(secret&&secret.length<16){toast('المفتاح السري قصير؛ اضغط «إظهار» في Meta ثم انسخه كاملًا (حوالي 32 حرفًا)');$('#waSecret')?.focus();return}if(!digits&&!secret&&!token){toast('الصق App secret أو اكتب رقم واتساب ثم اضغط حفظ');$('#waSecret')?.focus();return}waAdmin=check(await db.rpc('admin_save_whatsapp_login',{p_number:number,p_app_secret:secret||null,...(token?{p_access_token:token}:{})}));admin();toast(waAdmin.enabled?'تم الحفظ — الدخول عبر واتساب مفعّل':waAdmin.has_secret&&!waAdmin.number?'تم حفظ المفتاح السري ✓ — أضف رقم واتساب بعد تسجيله في Meta':'تم الحفظ')}),
  adminRefresh:()=>act(async()=>{await refresh();toast('تم تحديث البيانات')}),
  adminOrder:v=>{if(profile?.role!=='admin'||profile?.disabled)return;adminDetail={kind:'order',id:v};admin();scrollTo(0,0)},
  adminDriverAsk:v=>{if(profile?.role!=='admin'||profile?.disabled)return;const w=D.drivers.find(x=>x.user_id===v);if(!w)return;ask(w.approved?'إيقاف السائق عن قبول طلبات جديدة؟ ستبقى طلباته السابقة محفوظة.':'الموافقة على تسجيل هذا السائق؟','approveDriver',v)},
  adminStat:v=>{if(profile?.role!=='admin'||profile?.disabled)return;adminSearch='';adminTab=v==='pending'?'sellers':v==='accounts'?'customers':'activity';adminFilter=v==='accounts'?'all':v;admin();$('#adminResults')?.scrollIntoView({block:'start',behavior:'smooth'})},
  adminListFilter:v=>{adminFilter=v;admin();$('#adminResults')?.scrollIntoView({block:'start',behavior:'smooth'})},
  adminOrdersOpen:v=>{adminTab='activity';adminFilter=v||'all';admin();scrollTo(0,0)},
  cat:v=>{cat=v;tab='catalog';render()},
  pickcat:v=>{cat=v;q='';filt.min='';filt.max='';filt.sort='newest';openCatalog()},
  storeCategory:v=>{cat=v;render();},
  allcat:()=>{cat='all';tab='catalog';render()},
  searchfocus:()=>{$('#q')?.focus();$('#q')?.scrollIntoView({block:'center',behavior:'instant'})},
  searchcat:v=>{q=val('q');filt.min=val('fmin');filt.max=val('fmax');cat=v;searchPage()},
  searchsort:v=>{q=val('q');filt.min=val('fmin');filt.max=val('fmax');filt.sort=v;searchPage()},
  searchapply:()=>{const min=$('#fmin')?val('fmin'):filt.min,max=$('#fmax')?val('fmax'):filt.max;if((min&&+min<0)||(max&&+max<0)||(min&&max&&+min>+max)){toast('تحقق من حدود السعر');return}q=val('q');filt.min=min;filt.max=max;publicStoreId=null;if(tab!=='stores')tab='catalog';A.close();render()},
  searchclear:()=>{q='';cat='all';filt.min='';filt.max='';filt.sort='newest';searchPage()},
  banner:v=>{bannerIndex=+v;updateBanner()},
  filters:filterSheet,
  fcat:v=>{cat=v;filterSheet()},
  fsort:v=>{filt.sort=v;filterSheet()},
  fapply:()=>{const min=val('fmin'),max=val('fmax');if((min&&+min<0)||(max&&+max<0)||(min&&max&&+min>+max)){toast('تحقق من حدود السعر');return}filt.min=min;filt.max=max;A.close();market()},
  fclear:()=>{cat='all';filt.min='';filt.max='';filt.sort='newest';A.close();market()},
  info:infoSheet,
  inforole:v=>{infoRole=v;infoSheet()},
  notifications:()=>act(()=>activity.show()),
  reloadNotice:()=>act(()=>activity.poll()),
  react:v=>act(async()=>{const [id,kind]=v.split('|');if(await activity.react(id,kind))psheet()}),
  favorites:()=>act(async()=>{if(!user){A.enter('buyer');return}const body=()=>{const list=D.p.filter(p=>activity.favorites().includes(p.id)&&p.active&&!p.blocked);return list.length?window.SouqMarketplace.productCards(list,{esc,fmt,thumb,mname}):'<div class="empty">لم تضف مواد إلى المفضلة بعد.</div>'};sheet(head('المفضلة')+'<div id="favoritesBody">'+body()+'</div>');const target=$('#favoritesBody');await activity.poll();if(target?.isConnected)target.innerHTML=body();}),
  addentry:()=>{if(!canSell()){sellerRequest();return}if(!user){A.enter('seller');return}if(profile?.disabled){toast('هذا الحساب معطّل');return}if(viewMode!=='seller'&&profile?.role!=='admin'){toast('انتقل إلى وضع البائع من حسابي أولًا');return}if(!ownStore){lsheet('store');return}if(ownStore.removed){toast('أزالت الإدارة هذا البائع من السوق');return}fsheet('')},
  close:closePage,
  back:goBack,
  prod:v=>{const p=prod(v);if(!p)return;if(sellerAccount()&&p.mid!==ownStore?.id)return;cur={p,n:1,vid:null,options:{},added:false};psheet()},
  chooseVariantOption:(_,button)=>{if(!cur?.p||button.disabled)return;const choice=chooseVariant(cur.p.variants,cur.options||{},button.dataset.axis,button.dataset.option);cur.options=choice.options;cur.vid=choice.vid;cur.n=1;cur.added=false;updateProductDetail()},
  resetVariantOptions:()=>{cur.options={};cur.vid=null;cur.n=1;cur.added=false;updateProductDetail()},
  pq:v=>{if(!cur?.p)return;const d=Number(v),chosen=selectedProduct(cur.p,cur.vid);if(!chosen){toast('اختر النسخة أولًا');return;}if(![1,-1].includes(d))return;const n=Math.max(1,Number(cur.n)+d);if(n>Math.min(100,chosen.stock)){toast('الكمية المطلوبة غير متوفرة');return;}cur.n=n;updateProductQuantity()},
  add:()=>{const button=$('#sheet [data-a="add"]');if(button?.disabled||!cur?.p||cur.added)return;if(sellerAccount()){buyerAccountLogin();return;}const {p}=cur,n=Number(cur.n),chosen=selectedProduct(p,cur.vid);if(!chosen||!Number.isInteger(n)||n<1){toast('اختر النسخة والكمية');return;}const key=cartKey({pid:p.id,vid:cur.vid}),c=D.cart.find(x=>cartKey(x)===key),quantity=(Number(c?.q)||0)+n;if(quantity>100||!p.active||p.blocked||quantity>chosen.stock){toast('الكمية المطلوبة غير متوفرة');return;}if(requirePurchaseLogin())return;cur.added=true;if(button)button.disabled=true;if(c)c.q=quantity;else D.cart.push({pid:p.id,vid:cur.vid||null,q:n,attributes:chosen.selectedVariant?.attributes||{},price:chosen.price});save();A.close();render();toast('أُضيف للسلة')},
  archiveProduct:v=>act(async()=>{const p=prod(v);if(!canSell()||p?.mid!==ownStore?.id)return;check(await db.from('products').update({active:!p.active}).eq('id',v).eq('store_id',ownStore.id).select('id').single());await refresh();cur={p:prod(v),n:1,options:{}};updateProductDetail();toast(p.active?'تمت الأرشفة دون حذف البيانات':'تم نشر المنتج')}),
  cart:()=>{if(sellerAccount()){buyerAccountLogin();return}A.close();cartReceipt=null;tab='cartPage';render();scrollTo(0,0)},
  cartRemove:v=>{captureCheckout();D.cart=D.cart.filter(c=>cartKey(c)!==v);save();render()},
  cq:v=>{captureCheckout();const [id,d]=v.split('|'),c=D.cart.find(x=>cartKey(x)===id),p=c?selectedProduct(prod(c.pid),c.vid):null;if(!c)return;const quantity=c.q+ +d;if(+d>0&&(!p||quantity>p.stock||quantity>100)){toast('الكمية المطلوبة غير متوفرة لهذا الطلب');return}if(quantity<1)D.cart=D.cart.filter(x=>x!==c);else c.q=quantity;save();render()},
  order:()=>act(async()=>{
    captureCheckout();
    if(sellerAccount()){buyerAccountLogin();return}
    if(!user||viewMode==='guest'){A.close();A.enter('buyer');toast('سجّل الدخول لإرسال الطلب');return}
    if(profile?.disabled){toast('هذا الحساب معطّل');return}
    const name=val('cn'),phone=val('cp').replace(/\D/g,''),addr=val('ca'),note=val('cno');
    const orderNote=[note,geoPoint?'موقع الزبون: https://www.google.com/maps?q='+geoPoint.lat+','+geoPoint.lon:''].filter(Boolean).join(' | ');
    if(name.length<2||addr.length<3||!/^\d{10,11}$/.test(phone)){toast('اكتب الاسم ورقم هاتف صحيح والعنوان');return}
    const latestFees=check(await withTimeout(db.from('delivery_settings').select('*').limit(1).single()));
    if(latestFees.platform_fee!==deliverySettings.platform_fee||latestFees.delivery_fee!==deliverySettings.delivery_fee){deliverySettings=latestFees;toast('تغيرت أجور الطلب. راجع الإجمالي ثم أرسل من جديد');csheet();return}
    if(!D.cart.length){toast('السلة فارغة');return}if(cartRows().some(x=>!x.p||!x.p.active||x.p.blocked||x.p.stock<x.c.q)){toast('راجع النسخ والكمية غير المتاحة في السلة');csheet();return}
    const groups=new Map();for(const c of D.cart){const p=prod(c.pid);if(!p)throw Error('product unavailable');if(!groups.has(p.mid))groups.set(p.mid,[]);groups.get(p.mid).push({id:p.id,variant_id:c.vid||null,quantity:c.q})}
    const ids=[];for(const [store,lines] of groups){
      const id=check(await db.rpc('place_order',{p_store:store,p_lines:lines,p_name:name,p_phone:phone,p_address:addr,p_note:orderNote}));
      ids.push('#'+id.slice(-4).toUpperCase());D.cart=D.cart.filter(c=>!lines.some(l=>l.id===c.pid&&(l.variant_id||null)===(c.vid||null)));save();
    }
    D.cust={name,phone,addr};geoPoint=null;checkoutNote='';save();cartReceipt=ids;await refresh();

    tab='cartPage';render();scrollTo(0,0);
  }),
  adminRetry:()=>act(refresh),
  login:v=>lsheet(v),
  dologin:m=>act(async()=>{
    const email=val('lp'),password=val('lk');if(!email.includes('@')||password.length<6){toast('اكتب البريد وكلمة مرور من 6 أحرف على الأقل');return}
    const button=$('#sheet [data-a="dologin"]');
    if(button.disabled)return;
    button.disabled=true;button.textContent='جارٍ الاتصال…';
    try{
      let signedIn;
      if(m==='r'){
        const name=val('ln'),phone=val('lphone').replace(/[\s()+-]/g,'');if(name.length<2){toast('اكتب اسمك');return}if(password.length<8){toast('اختر كلمة مرور من 8 أحرف على الأقل');$('#lk')?.focus();return}if(phone&&!/^[0-9]{10,15}$/.test(phone)){toast('اكتب رقم هاتف صحيح');$('#lphone')?.focus();return}if(password!==val('lkConfirm')){toast('كلمتا المرور غير متطابقتين');$('#lkConfirm')?.focus();return}
        const data=check(await withTimeout(db.auth.signUp({email,password,options:{data:{full_name:name,contact_phone:phone},emailRedirectTo:pendingPurchase?purchaseAuthRedirect():location.origin+location.pathname}})));
        if(!data.session){if(pendingPurchase){lsheet('m');toast('تحقق من بريدك الإلكتروني، ثم سجّل الدخول للعودة إلى المادة')}else{A.close();toast('تحقق من بريدك الإلكتروني، ثم سجّل الدخول')}return}
        signedIn=data.user;
      }else{const result=await withTimeout(db.auth.signInWithPassword({email,password}));if(result.error&&isInvalidPasswordLogin(result.error)){loginAccountNotice(email);return}signedIn=check(result).user;}
      user=signedIn;rememberMode(['seller','driver'].includes(viewMode)?viewMode:'buyer');profile=null;ownStore=null;if(pendingPurchase){await refresh();toast('تم الدخول؛ يمكنك متابعة شراء المادة');return}dt='m';tab=['seller','driver'].includes(viewMode)?'account':'market';A.close();render();toast('تم الدخول');
      await refresh();
    }finally{
      if(button.isConnected){button.disabled=false;button.textContent=m==='r'?'إنشاء الحساب':'دخول'}
    }
  }),
  register:()=>sellerRequest(),
  out:()=>act(async()=>{if(typeof setAdminHint==='function')setAdminHint(false);check(await db.auth.signOut());clearPurchaseReturn();user=null;profile=null;ownStore=null;D.people=[];D.drivers=[];D.driverProfiles=[];D.o=[];deliveryPayments=[];adminDetail=null;viewMode='guest';tab='market';dt='p';render();refresh().catch(error)}),
  dtab:v=>{dt=v;render()},
  pform:v=>{if(!canSell()){sellerRequest();return}if(viewMode!=='seller'&&profile?.role!=='admin'){toast('انتقل إلى وضع البائع من حسابي أولًا');return}closePage();fsheet(v)},
  psave:()=>act(saveProduct),
  pdel:(v,source)=>confirmProductDelete(v,source),
  cancelProductDelete:()=>{const panel=document.querySelector('.product-delete-confirm'),card=panel?.closest('.sw-product,.item');panel?.remove();card?.querySelector('[data-a="pdel"]')?.focus();},
  pdel2:v=>act(async()=>{if(!canSell()||!ownStore||!D.p.some(p=>p.id===v&&p.mid===ownStore.id))return;check(await db.rpc('delete_product_safely',{p_product:v}));await refresh();A.close();render()}),
  st:(v,button)=>act(()=>acceptSellerOrder(v,button)),
  cancel:v=>ask('إلغاء هذا الطلب؟','cancel2',v),
  cancel2:v=>act(async()=>{check(await db.rpc('set_order_status',{p_order:v,p_status:'cancelled'}));await refresh();A.close();render()}),
  mok:v=>act(async()=>{const m=mrec(v);check(await db.rpc('approve_store',{p_store:v,p_approved:!m.ok}));await refresh()}),
  userDisableAsk:v=>{if(profile?.role!=='admin')return;const p=D.people.find(x=>x.id===v);if(!p||p.role==='admin')return;ask(p.disabled?'إعادة تفعيل هذا الحساب؟':'تعطيل هذا الحساب ومنعه من الطلب أو البيع؟ ستبقى الطلبات السابقة محفوظة.','userDisable2',v)},
  userDisable2:v=>act(async()=>{if(profile?.role!=='admin')return;const p=D.people.find(x=>x.id===v);if(!p)return;check(await db.rpc('admin_set_account_disabled',{p_user:v,p_disabled:!p.disabled}));A.close();await refresh();toast('تم تحديث الحساب')}),
  storeRemoveAsk:v=>{if(profile?.role!=='admin')return;const m=mrec(v);if(!m.id)return;ask(m.removed?'إعادة هذا البائع إلى قائمة المراجعة؟ ستحتاج إلى قبوله من جديد.':'إزالة هذا البائع ومنتجاته من السوق؟ تبقى الطلبات السابقة محفوظة.','storeRemove2',v)},
  storeRemove2:v=>act(async()=>{if(profile?.role!=='admin')return;const m=mrec(v);check(await db.rpc('admin_set_store_removed',{p_store:v,p_removed:!m.removed}));A.close();await refresh();toast('تم تحديث البائع')}),
  productBlockAsk:v=>{if(profile?.role!=='admin')return;const p=prod(v);if(!p)return;ask(p.blocked?'إعادة هذا المنتج للظهور إذا كان متجره معتمدًا؟':'إزالة هذا المنتج من السوق؟ ستبقى تفاصيل الطلبات السابقة محفوظة.','productBlock2',v)},
  productBlock2:v=>act(async()=>{if(profile?.role!=='admin')return;const p=prod(v);check(await db.rpc('admin_set_product_blocked',{p_product:v,p_blocked:!p.blocked}));A.close();await refresh();toast('تم تحديث المنتج')}),
  adminAcceptAsk:v=>{if(profile?.role==='admin')ask('تحديث حالة هذا الطلب إلى مقبول؟','adminAccept2',v)},
  adminAccept2:v=>act(async()=>{if(profile?.role!=='admin')return;check(await db.rpc('set_order_status',{p_order:v,p_status:'accepted'}));A.close();await refresh();toast('تم قبول الطلب')}),
  adminCancelAsk:v=>{if(profile?.role==='admin')ask('إلغاء هذا الطلب وإعادة الكمية إلى المخزون؟','adminCancel2',v)},
  adminCancel2:v=>act(async()=>{if(profile?.role!=='admin')return;check(await db.rpc('set_order_status',{p_order:v,p_status:'cancelled'}));A.close();await refresh();toast('تم إلغاء الطلب')}),
  comm:()=>{toast('إعداد العمولة يحتاج تفعيلًا في قاعدة البيانات')}

};
const productEditor=createProductEditor({categories:()=>D.catalog||[],getProduct:prod,toast,base:()=>({price:Number(val('fpr'))||0,compare_at_price:$('#baseDiscount')?.checked?Number(val('fcompare')):null}),upload:async file=>{const blob=await prepareStoreImage(file),path=`${ownStore.id}/${uid()}.jpg`;check(await db.storage.from('products').upload(path,blob,{contentType:'image/jpeg'}));return path;}});
const catalogManager=createCatalogAdmin({categories:()=>D.catalog||[],db,check,sheet,head,toast,refresh,render});
const workspace=createSellerWorkspace({db,esc,fmt,when,thumb,status:ST,bell:bellIcon,editProduct:fsheet,inventoryVariants:p=>inventoryVariants(p,fmt),stockMovements:()=>D.stockMovements||[],driverContact:c=>driverContact(c,esc),check,sheet,head,toast,refresh,render,run:act,close:()=>A.close(),tab:v=>{tab=v;render();scrollTo(0,0)},buyerAccount:buyerAccountLogin,get:()=>({store:ownStore,data:D,dataReady,profile,mode:viewMode,canSell:canSell()}),publicStore:id=>{publicStoreId=id;tab=id?'market':viewMode==='seller'?'account':'stores';const url=new URL('./',location.href);if(id)url.searchParams.set('store',id);else if(tab==='stores')url.searchParams.set('view','stores');history.pushState(null,'',url);render();scrollTo(0,0)}});
// A tap on a notice brings the admin to the very thing it is about and lights it up for a moment.
function markPlace(scroll){
 if(!placeNow||Date.now()>placeNow.until)return false;
 const el=document.querySelector(`[data-place="${CSS.escape(placeNow.name)}"]`);if(!el)return false;
 el.classList.add('is-target');if(scroll)el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});return true;
}
// ready() says the list has arrived; only then does a missing item mean it was already dealt with.
function openPlace(name,ready,gone){
 const mine=placeNow={name,until:Date.now()+12000};let tries=0;
 const look=()=>{if(placeNow!==mine)return;if(markPlace(true)){mine.until=Date.now()+3500;return;}const r=ready();if(r==='failed'){placeNow=null;toast('تعذّر التحميل. تحقق من الإنترنت.');return;}if(r){placeNow=null;toast(gone,'ok');return;}if(++tries<60)setTimeout(look,200);};look();
}
function adminGo(name){adminTab=name;adminFilter='all';adminSearch='';adminDetail=null;A.close();admin();scrollTo(0,0);}
const chatTitles=new Map();
const chat=createChat({db,esc,when,toast,sheet,head,user:()=>user,login:()=>{},confirm:confirmBox,thread:t=>({title:chatTitles.get(t.kind+':'+t.ref+':'+t.buyer)||'محادثة',subtitle:'',names:Object.fromEntries(D.people.map(p=>[p.id,p.full_name]).filter(x=>x[1]))})});
const activity=createActivityCenter({contentReports:id=>{contentReports=null;adminGo('overview');openPlace('report-'+id,()=>contentReportsFailed?'failed':!!contentReports&&!contentReportsLoading,'عولج هذا البلاغ من قبل')},joinRequests:id=>{inviteAdmin=null;adminGo('invites');openPlace('join-'+id,()=>inviteAdmin?.error||inviteAdmin&&!inviteAdmin.requests?'failed':!!inviteAdmin,'حُسم هذا الطلب من قبل')},
 sectionRequest:id=>{checksAdmin=null;adminGo('overview');let tries=0;const look=()=>{if(checksAdmin?.error||++tries>60){toast('تعذّر التحميل. تحقق من الإنترنت.');return;}if(!checksAdmin){setTimeout(look,200);return;}if(checksAdmin.sections?.some(x=>x.id===id))A.sectionOpen(id);else toast('حُسم أمر هذا القسم من قبل','ok');};look();},
 used:id=>{usedAdmin=null;adminGo('used');openPlace('used-'+id,()=>usedAdmin?.error?'failed':!!usedAdmin,'لم يعد هذا الغرض معروضًا')},payments:()=>adminGo('notifications'),
 chat:(value,n)=>{chatTitles.set(value,String(n?.title||'').replace(/^رسالة/,'محادثة'));chat.open(value)},
 db,esc,fmt,when,check,error,ordersChanged:syncNotifiedOrders,run:act,login:()=>A.enter('buyer'),get:()=>({user,profile,mode:viewMode,driver:driverAccount,adminPortal:ADMIN_PORTAL}),offers:rows=>{deliveryOffers=rows},driverOrders:()=>driverWorkspace.available(),product:id=>{if(D.p.some(p=>p.id===id))A.prod(id);else toast('لم يعد هذا المنتج موجودًا','ok')},order:async id=>{if(!D.o.some(o=>o.id===id))await refresh();if(!D.o.some(o=>o.id===id)){toast('لم يعد هذا الطلب موجودًا','ok');return}adminGo('activity');adminDetail={kind:'order',id};admin()},canApproveProfessional:(role,id)=>profile?.role==='admin'&&!profile.disabled&&(role==='seller'?D.m.some(m=>m.owner_id===id&&!m.ok&&!m.removed):role==='driver'&&D.drivers.some(w=>w.user_id===id&&!w.approved)&&D.driverProfiles.some(p=>p.user_id===id)),approveProfessional:async(role,id)=>{if(profile?.role!=='admin'||profile.disabled)return;await refresh();if(role==='seller'){const store=D.m.find(m=>m.owner_id===id&&!m.ok&&!m.removed);if(!store)return;check(await db.rpc('approve_store',{p_store:store.id,p_approved:true}));}else if(role==='driver'){check(await db.rpc('admin_approve_driver',{p_driver:id,p_approved:true}));}else return;await refresh();if(role==='driver'){activity.close();tellDriver(id);}else toast('تم قبول الطلب');},professional:(role,id)=>{if(profile?.role!=='admin')return;if(!D.people.some(p=>p.id===id)){toast('لم يعد هذا الحساب موجودًا','ok');return}const store=D.m.find(m=>m.owner_id===id);adminDetail={kind:role==='seller'&&store?'seller':role==='driver'&&D.driverProfiles.some(p=>p.user_id===id)?'driver':'customer',id:role==='seller'&&store?store.id:id};adminTab=role==='seller'?'sellers':'drivers';A.close();admin();scrollTo(0,0);}});
const driverWorkspace=createDriverWorkspace({db,esc,fmt,when,status:ST,bell:bellIcon,check,sheet,head,toast,refresh,run:act,noticeSync:()=>activity.sync(),tab:v=>{tab=v;render()},get:()=>({user,profile,driver:driverAccount,driverProfile,data:D,offers:deliveryOffers,payments:deliveryPayments})});
const deliveryOps=createDeliveryOperations({db,esc,fmt,check,sheet,head,toast,refresh,error,reloadOrders:refresh,get:()=>({user,profile,store:ownStore,data:D})});
db.preview?.init({sheet,close:()=>A.close(),role:role=>{refreshId++;dataReady=false;user=null;profile=null;ownStore=null;driverAccount=null;driverProfile=null;D.cart=[];D.o=[];activity.close();viewMode=role||'guest';rememberMode(viewMode);publicStoreId=null;tab=role==='buyer'?'market':'account';history.replaceState(null,'',new URL('preview.html',location.href));A.close();render();refresh().catch(error);},navigate:url=>{publicStoreId=url.searchParams.get('store');tab=publicStoreId?'market':url.searchParams.get('view')==='stores'?'stores':'market';cat=url.searchParams.get('category')||'all';q=url.searchParams.get('q')||'';const route=new URL('preview.html',location.href);route.search=url.search;history.pushState(null,'',route);A.close();render();scrollTo(0,0);}});
async function showOrderNotice(id){
 const row=check(await orderRead().eq('id',id).single()),o={...fromOrder(row),buyer_id:row.buyer_id,driver_id:row.driver_id,platform_fee:row.platform_fee||0,delivery_fee:row.delivery_fee||0};
 const contacts=check(await db.rpc('assigned_delivery_contacts'))||[];D.driverContacts=contacts;
 if(viewMode==='driver'){await refresh();driverWorkspace.assigned(o.st);return;}
 sheet(head('تفاصيل الطلب '+sid(o))+ordCard(o,ownStore?.id===o.mid)+driverContact(contacts.find(c=>c.order_id===id),esc));
}
document.addEventListener('change',e=>{if(e.target.id==='productCondition'){document.getElementById('productSaleBox').hidden=e.target.value==='used';document.getElementById('productUsedHint').hidden=e.target.value!=='used';return}if(e.target.id==='baseDiscount'){$('#baseDiscountFields').hidden=!e.target.checked;return;}if(e.target.dataset.variantType==='true'){A.chooseVariantOption(null,{disabled:false,dataset:{axis:e.target.dataset.axis,option:e.target.value}});return;}if(e.target.id==='funit'){$('#customUnitBox').hidden=e.target.value!=='أخرى';return;}if(e.target.id==='advancedEnabled'){$('#productAdvanced').hidden=!e.target.checked;return;}if(e.target.id==='buyerVariant'){cur.vid=e.target.value||null;cur.n=1;updateProductDetail();return}const prefix=e.target.dataset.location;if(!prefix)return;const online=!!e.target.value&&e.target.value!=='physical';document.getElementById(prefix+'LocationLabel').textContent=online?'عنوان استلام البضاعة للسائق':'عنوان المحل أو المتجر';document.getElementById(prefix+'LocationNote').textContent=online?'عنوان الاستلام خاص بك وبالسائق المكلّف، ولا يظهر للزبائن.':'عنوان المحل إلزامي ويظهر للزبائن والسائق.';});
document.addEventListener('click',e=>{
  if(e.target.id==='shade'){A.close();return}
  if(!e.target.closest('#accountMenu')&&!e.target.closest('#accountTrigger'))closeAccountMenu();
  const t=e.target.closest('[data-a]');if(t?.dataset.a==='visitStore'){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();}if(t?.matches('#authForm [type="submit"],#sellerJoinForm [type="submit"],#productCreateForm [type="submit"]'))return;if(t&&A[t.dataset.a])A[t.dataset.a](t.dataset.v,t);else if(ADMIN_PORTAL)openCard(e);
});
document.addEventListener('change',async e=>{
  if(e.target.id==='avatarInput'&&e.target.files[0]){
    if(!user)return;const id=user.id,file=e.target.files[0];if(!file.type.startsWith('image/')){toast('اختر صورة فقط');return}
    const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);if(user?.id!==id)return;const scale=Math.min(1,160/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));c.getContext('2d').drawImage(im,0,0,c.width,c.height);try{localStorage.setItem('souq-shatra-avatar-'+id,c.toDataURL('image/jpeg',.72));render();toast('تم حفظ صورتك على هذا الجهاز')}catch{toast('تعذّر حفظ الصورة. اختر صورة أصغر')}};im.onerror=()=>{URL.revokeObjectURL(url);toast('تعذّر قراءة الصورة')};im.src=url;return
  }
  if(e.target.id!=='pimg'||!e.target.files[0])return;
  const im=new Image();im.onload=()=>{const s=Math.min(1,480/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);cur.img=c.toDataURL('image/jpeg',.72);$('#pv').innerHTML=`<img src="${cur.img}" alt="">`;updatePostProgress()};
  im.src=URL.createObjectURL(e.target.files[0]);
});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;publicStoreId=null;if(tab!=='stores')tab='catalog';clearTimeout(A.searchTimer);A.searchTimer=setTimeout(()=>render(),150);}if(['fn','fpr','fs','fd'].includes(e.target.id))updatePostProgress()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='q'){e.preventDefault();A.searchapply();return}if(e.key==='Escape'){if(document.querySelector('.product-delete-confirm')){A.cancelProductDelete();return}closeAccountMenu();if(ADMIN_PORTAL)A.close();else A.back()}});
document.addEventListener('submit',e=>{if(e.target.id==='customerPhoneForm'){e.preventDefault();A.saveCustomerPhone();return}if(e.target.id==='buyerSearch'){e.preventDefault();clearTimeout(A.searchTimer);A.searchapply();return}if(e.target.id==='authForm'){e.preventDefault();A.dologin(e.target.dataset.mode)}});
function updateBanner(){const banner=$('.banner');if(!banner)return;banner.querySelector('img').src=BANNERS[bannerIndex][0];banner.querySelector('.banner-caption').textContent=BANNERS[bannerIndex][1];document.querySelectorAll('.banner-dots button').forEach((b,i)=>b.setAttribute('aria-current',String(i===bannerIndex)))}
let bannerTouch=null,lastBannerInteraction=0;
$('#view').addEventListener('touchstart',e=>{
  bannerTouch=e.touches.length===1&&e.target.closest('.banner')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;
},{passive:true});
$('#view').addEventListener('touchend',e=>{
  if(!bannerTouch||e.changedTouches.length!==1)return;
  const dx=e.changedTouches[0].clientX-bannerTouch.x,dy=e.changedTouches[0].clientY-bannerTouch.y;
  bannerTouch=null;
  if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.2)return;
  bannerIndex=(bannerIndex+(dx<0?1:-1)+BANNERS.length)%BANNERS.length;
  lastBannerInteraction=Date.now();updateBanner();
},{passive:true});
$('#view').addEventListener('touchcancel',()=>{bannerTouch=null},{passive:true});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(()=>{if(['market','welcome'].includes(tab)&&!document.hidden&&Date.now()-lastBannerInteraction>5500){bannerIndex=(bannerIndex+1)%BANNERS.length;updateBanner()}},5500);
window.addEventListener('online',()=>refresh().catch(error));
let deliveryLive=null,deliveryLiveUser=null,deliverySyncTimer=null;
function connectDeliveryLive(){
 if(db.preview||deliveryLiveUser===user?.id)return;if(deliveryLive)db.removeChannel(deliveryLive);deliveryLive=null;deliveryLiveUser=user?.id||null;if(!user)return;
 deliveryLive=db.channel('delivery-tracking-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'delivery_tracking'},()=>{clearTimeout(deliverySyncTimer);deliverySyncTimer=setTimeout(()=>{if(!document.hidden&&!document.querySelector('input:focus,textarea:focus'))syncNotifiedOrders(D.o.map(o=>o.id)).catch(()=>{});},250);}).subscribe();
}
setInterval(()=>{connectDeliveryLive();if(!document.hidden&&user&&dataReady&&['orders','cartPage','chats','account'].includes(tab)&&!document.querySelector('input:focus,textarea:focus'))syncNotifiedOrders(D.o.map(o=>o.id)).catch(()=>{});},15000);
db.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')setTimeout(recoverySheet,0)});
if(!ADMIN_PORTAL)window.SouqDemo?.init(render);
if(!ADMIN_PORTAL)window.addEventListener('popstate',()=>{if(chat.isOpen())chat.close();const params=new URLSearchParams(location.search);publicStoreId=params.get('store');if(!/^[0-9a-f-]{36}$/i.test(publicStoreId||''))publicStoreId=null;tab=publicStoreId?'market':params.get('view')==='stores'?'stores':params.get('view')==='materials'||location.pathname.endsWith('/catalog.html')?'catalog':'market';cat=params.get('category')||'all';q=params.get('q')||'';A.close();render()});
render();
refresh().catch(e=>{
  if(!dataReady&&!window.SouqDemo?.isActive()){
    render();
  }
  error(e);
});
setInterval(()=>{if(!document.hidden&&user&&dataReady&&((viewMode==='driver'&&['chats','account'].includes(tab))||(profile?.role==='admin'&&ADMIN_PORTAL)||(ownStore&&!ownStore.ok&&!ownStore.removed)))refresh().catch(()=>{})},60000);
// Coming back to the admin shows a new application at once, not at the next minute.
let shownAt=Date.now();
document.addEventListener('visibilitychange',()=>{if(document.hidden||!user||!dataReady||profile?.role!=='admin'||acting>0||Date.now()-shownAt<5000||!$('#shade')?.hidden||document.querySelector('.confirm-modal,input:focus,textarea:focus'))return;shownAt=Date.now();refresh().catch(()=>{});});
// This file is loaded by the page after it has opened, so waiting for the page's own load would mean never.
keepSavedCopies();
const fresh=createFreshVersion({busy:()=>acting>0});
if(ADMIN_PORTAL&&!db.preview){fresh.watch();addEventListener('pagehide',keepAdminPlace);backSteps()}
