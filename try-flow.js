/* Throwaway: the order's way with invented people, kept in this browser only. */
(()=>{
const K='try-flow-1',now=Date.now(),ago=m=>new Date(now-m*60000).toISOString(),id=(a,n)=>a+'0000000-0000-4000-8000-'+String(n).padStart(12,'0');
const AS=(/as=(buyer|seller|driver2|driver)/.exec(location.search)||[])[1]||'',ME={buyer:id('b',4),seller:id('b',3),driver:id('b',6),driver2:id('b',8)}[AS];
const it=(n,name,price,q,img)=>({id:id('e',n),product_id:id('a',n),product_name:name,price,quantity:q,image_path:img});
const ord=(n,m,items,o={})=>({id:'d0000000-0000-4000-8000-0000000'+['','0a7c1','0b3f2','0c9e4','0d5a6','0e2b8','0f1d3'][n],store_id:id('c',2),buyer_id:id('b',4),driver_id:null,customer_name:['','أحمد جاسم','زينب علي','أحمد جاسم','مصطفى كريم','أحمد جاسم','نور حسين'][n],customer_phone:'0770 000 0000',address:['','حي المعلمين، قرب الجامع الكبير','الشارع العام، خلف المدرسة','حي المعلمين، قرب الجامع الكبير','حي الزهور، شارع 12','حي المعلمين، قرب الجامع الكبير','حي الحسين'][n],note:'',status:'new',total:items.reduce((a,i)=>a+i.price*i.quantity,0)+2000,platform_fee:0,delivery_fee:2000,created_at:ago(m),order_items:items,order_customer_actions:null,delivery_batch_id:id('7',n),route_km:2.4,customer_lat:31.4,customer_lng:46.17,tracking:{stage:'NEW',queue_rank:null},...o});
const taken=(m,road)=>({driver_id:id('b',6),driver_name:'علي كاظم',driver_vehicle:'دراجة نارية',status:road!=null?'delivery':'accepted',tracking:{stage:road!=null?'ON_THE_WAY':'DRIVER_ACCEPTED',driver_accepted_at:ago(m),queue_rank:road!=null?1:2,...(road!=null?{picked_up_at:ago(road),on_the_way_at:ago(road)}:{})}});
const fresh=()=>[
 ord(1,1,[it(1,'سماعة لاسلكية',18000,1,'q-phone.jpg')]),
 ord(2,2,[it(2,'حقيبة يد نسائية',28000,1,'q-bag.jpg'),it(3,'عطر نسائي',18000,2,'q-perfume.jpg')]),
 ord(3,6,[it(4,'حذاء رياضي — مقاس 42',25000,1,'q-shoes.jpg')],taken(5)),
 ord(5,24,[it(5,'غلاية ماء كهربائية',25000,1,'q-kettle.jpg')],taken(20,6)),
 ord(4,190,[it(6,'كرسي مكتب',65000,1,'q-chair.jpg')],{...taken(180,160),status:'delivered'}),
];
let db;const load=()=>{try{db=JSON.parse(localStorage.getItem(K))}catch{}if(!db)db=fresh()},save=()=>localStorage.setItem(K,JSON.stringify(db));
if(/reset/.test(location.search)){db=fresh();save()}else{load();save()}
const at=()=>new Date().toISOString(),eta=o=>{const t=o.tracking;return o.status==='delivery'?new Date(+new Date(t.on_the_way_at)+12*6e4).toISOString():o.status==='accepted'&&o.driver_id?new Date(+new Date(t.driver_accepted_at)+22*6e4).toISOString():null};
const NAME={[id('b',6)]:'علي كاظم',[id('b',8)]:'حسن عباس'};
const find=i=>db.find(o=>o.id===i),fail=m=>({__error:m});
const rpc={
 participant_orders:a=>db.filter(o=>[o.buyer_id,o.driver_id,id('b',3)].includes(ME)&&(AS!=='buyer'||o.buyer_id===ME)&&(!a.p_buyer||o.buyer_id===a.p_buyer)&&(!a.p_driver||o.driver_id===a.p_driver)&&(!a.p_store||o.store_id===a.p_store)&&(!a.p_order||o.id===a.p_order)).map(o=>({...o,eta_at:eta(o)})),
 delivery_offer_details:()=>/driver/.test(AS)?db.filter(o=>o.status==='new'&&!o.driver_id).map(o=>({order_id:o.id,batch_id:o.delivery_batch_id,store_name:'معرض البيت',stores:['معرض البيت'],address:o.address,route_km:2.4,delivery_fee:2000,latitude:31.4,longitude:46.17,created_at:o.created_at,items:o.order_items.map(i=>({name:i.product_name,quantity:i.quantity,image_path:i.image_path}))})):[],
 claim_route_delivery:a=>{const o=find(a.p_order);if(o.driver_id)return fail('order no longer available');Object.assign(o,{driver_id:ME,driver_name:NAME[ME],driver_vehicle:'دراجة نارية',status:'accepted'});Object.assign(o.tracking,{stage:'DRIVER_ACCEPTED',driver_accepted_at:at(),queue_rank:9});return null},
 delivery_stage:a=>{const o=find(a.p_order),t=o.tracking;if(a.p_stage==='READY'){t.ready_at=at();t.stage='READY'}else{t.picked_up_at=t.on_the_way_at=at();t.stage='ON_THE_WAY';o.status='delivery'}return null},
 delivery_step:a=>{const o=find(a.p_order);o.status=a.p_status;o.tracking.stage='DELIVERED';return null},
 customer_delivery_action:a=>{find(a.p_order).tracking.received_at=at();return {received:true}},
 set_order_status:a=>{const o=find(a.p_order);o.status=a.p_status;o.driver_id=null;o.tracking.stage='CANCELLED';return null},
 set_cancel_reason:a=>{find(a.p_order).cancel_reason=a.p_reason;return null},
 customer_order_action:a=>{const o=find(a.p_order);if(a.p_action==='cancel'){o.status='cancelled';return 'cancelled'}return a.p_action},
 decline_delivery:()=>null,store_rating_summary:()=>[],
 assigned_delivery_contacts:()=>db.filter(o=>o.driver_id).map(o=>({order_id:o.id,driver_id:o.driver_id,full_name:o.driver_name,vehicle:o.driver_vehicle,pickup_address:'سوق الشطرة، قرب الجسر'}))};
const next=window.fetch;window.__calls=[];
window.fetch=async(u,i={})=>{const s=typeof u==='string'?u:u.url||String(u),m=/\/rest\/v1\/rpc\/(\w+)/.exec(s);
 if(m&&rpc[m[1]]){load();let b=i.body;try{b=JSON.parse(b||'{}')}catch{b={}}window.__calls.push(m[1]);const slow=/claim|stage|step/.test(m[1])?350:120;await new Promise(r=>setTimeout(r,slow));load();const r=rpc[m[1]](b);save();return r?.__error?new Response(JSON.stringify({message:r.__error,code:'P0001'}),{status:400,headers:{'Content-Type':'application/json'}}):new Response(JSON.stringify(r),{status:200,headers:{'Content-Type':'application/json'}})}
 return next(u,i)};
})();
