import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {STAGES} from '../delivery-operations.js';
import {renderAdminWorkspace,driverApprovedText,tellApproved} from '../admin-workspace.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const {replyText}=await import('data:text/javascript;base64,'+Buffer.from(read('supabase/functions/whatsapp-login/index.ts')).toString('base64'));
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function start(g,row={approved:false}){
 const view={innerHTML:''},events={},timers=[],store=new Map(),sheets=[],toasts=[];let refreshed=0,asked=0;
 const document={hidden:false,querySelector:()=>view,addEventListener:(type,fn)=>(events[type]||=[]).push(fn),getElementById:()=>null};
 const context={STAGES,document,setInterval:fn=>timers.push(fn),setTimeout:fn=>fn(),localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
 vm.createContext(context);vm.runInContext(read('delivery-workspace.js').replace(/^import .*;$/gm,'').replace(/export /g,''),context);
 const chain={select:()=>chain,eq:()=>chain,maybeSingle:async()=>{asked++;return {data:row}}};
 const w=context.createDriverWorkspace({db:{from:()=>chain},check:r=>r.data,run:f=>f(),get:()=>g,esc:E,fmt:n=>n+' د.ع',when:()=>'',status:[],sheet:h=>sheets.push(h),head:t=>`<h2>${t}</h2>`,toast:t=>toasts.push(t),noticeSync(){},tab(){},
  refresh:async()=>{refreshed++;g.driver={...g.driver,...row};w.render()}});
 return {w,view,events,timers,sheets,toasts,document,context,count:()=>({refreshed,asked})};
}
const driver=(approved,due=0)=>({user:{id:'u1'},profile:{},driver:{approved,amount_due:due,debt_limit:5000},driverProfile:{full_name:'علي',phone:'07800000000',email:'wau1@phone.souq-shatra.invalid',address:'الشطرة',vehicle:'دراجة نارية'},data:{o:[],m:[]},offers:[],payments:[],fee:0});
const settle=()=>new Promise(r=>setImmediate(r));

test('a waiting driver sees the steps: message support, wait, come back to the app',()=>{
 const {w,view}=start(driver(false));w.render();
 assert.match(view.innerHTML,/راسل الدعم الآن[\s\S]*انتظر الموافقة[\s\S]*عد إلى التطبيق[\s\S]*ستجد نفسك مندوبًا/);
 assert.match(view.innerHTML,/class="dw-whatsapp dw-join-wa" href="https:\/\/wa\.me\/9647837271707/);assert.match(view.innerHTML,/data-d="approval"/);
});
test('the ready message names the vehicle and leaves out the made-up address of a WhatsApp account',()=>{
 const {context}=start(driver(false)),text=p=>new URL(context.driverWhatsapp(p,'id-1')).searchParams.get('text');
 assert.match(text(driver(false).driverProfile),/نوع المركبة: دراجة نارية/);assert.doesNotMatch(text(driver(false).driverProfile),/invalid|البريد/);
 assert.match(text({...driver(false).driverProfile,email:'a@example.com'}),/البريد: a@example\.com/);
});
test('the open app notices the approval by itself, and at once on coming back, and says so one time',async()=>{
 const row={approved:false},g=driver(false),s=start(g,row);s.w.render();
 s.timers.forEach(f=>f());await settle();assert.deepEqual(s.count(),{refreshed:0,asked:1});assert.equal(s.sheets.length,0);
 s.document.hidden=true;s.timers.forEach(f=>f());await settle();assert.equal(s.count().asked,1,'a hidden page asks nothing');
 row.approved=true;s.document.hidden=false;s.events.visibilitychange.forEach(f=>f());await settle();
 assert.equal(s.count().refreshed,1);assert.equal(s.sheets.length,1);assert.match(s.sheets[0],/أصبحت مندوبًا الآن/);assert.match(s.view.innerHTML,/حساب معتمد/);
 s.w.render();s.timers.forEach(f=>f());await settle();assert.equal(s.sheets.length,1);assert.equal(s.count().asked,2,'an approved driver asks no more');
});
test('the refresh button answers when the approval has not arrived',async()=>{
 const s=start(driver(false));s.w.render();s.events.click.forEach(f=>f({target:{closest:q=>q==='[data-d]'?{dataset:{d:'approval'}}:null}}));await settle();
 assert.match(s.toasts[0],/لم تصل الموافقة بعد/);
});
test('a driver who was already approved gets no welcome window',()=>{const s=start(driver(true));s.w.render();assert.equal(s.sheets.length,0)});
test('free delivery shows no balance or limit; a fee or a debt brings them back',()=>{
 for(const view of ['home','wallet']){
  const free=start(driver(true));free.w.render(view);assert.doesNotMatch(free.view.innerHTML,/رصيد مستحق|يتوقف قبول|التسويات/);
  const paid=start({...driver(true),fee:500});paid.w.render(view);assert.match(paid.view.innerHTML,/يتوقف قبول طلبات جديدة عند بلوغ 5000/);
  const owing=start(driver(true,5000));owing.w.render(view);assert.match(owing.view.innerHTML,/بلغت حد المستحقات/);
 }
 assert.match(read('index.html'),/canReset,fee:deliverySettings\.platform_fee\}\),close:/);
});
test('the kind of vehicle is asked for, never a description',()=>{
 for(const f of ['index.html','delivery-workspace.js'])assert.doesNotMatch(read(f),/وسيلة التوصيل ووصفها/);
 assert.match(read('delivery-workspace.js'),/<label for="driverVehicle">نوع المركبة<\/label>/);assert.match(read('index.html'),/<label for="waVehicle">نوع المركبة /);
});
test('the approval message to a driver sends them back to the app and carries no link; the seller message is unchanged',()=>{
 const text=driverApprovedText('علي');assert.match(text,/عد إلى التطبيق وحدّثه/);assert.doesNotMatch(text,/https?:|github|workers\.dev/);
 const link=tellApproved('07800000000',text);assert.match(link,/https:\/\/wa\.me\/9647800000000\?text=/);
 const data={people:[{id:'d',role:'driver',full_name:'علي'},{id:'s',role:'buyer',full_name:'تاجر'}],m:[{id:'m',owner_id:'s',name:'متجر',ok:true,phone:'07811111111'}],drivers:[{user_id:'d',approved:true}],driverProfiles:[{user_id:'d',full_name:'علي',phone:'07800000000',vehicle:'دراجة'}],o:[],p:[]};
 const page=detail=>renderAdminWorkspace({data,esc:E,fmt:String,when:String,status:[],sid:o=>o.id,storeName:()=>'',state:{tab:'drivers',filter:'all',search:'',detail}});
 const sent=html=>decodeURIComponent(html.match(/class="admin-tell" href="https:\/\/wa\.me\/\d+\?text=([^"]+)"/)[1]);
 assert.equal(sent(page({kind:'driver',id:'d'})),text);assert.match(sent(page({kind:'seller',id:'m'})),/github\.io\/souq-shatra/);
});
test('the automatic WhatsApp replies carry no link either',()=>{for(const linked of [true,false]){assert.match(replyText(linked),/عد (الآن )?إلى التطبيق/);assert.doesNotMatch(replyText(linked),/https?:/)}});
test('approving a driver opens the ready message, and the admin refreshes on coming back',()=>{
 const app=read('admin-app.js');assert.equal(app.split('tellDriver(').length-1,3);assert.match(app,/visibilitychange',\(\)=>\{if\(document\.hidden\|\|!user\|\|!dataReady\|\|profile\?\.role!=='admin'/);
});
