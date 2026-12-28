import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {renderAdminWorkspace,ADMIN_SECTIONS} from '../admin-workspace.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),app=read('admin-app.js');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const data={m:[{id:'m1',owner_id:'u2',name:'متجر',ok:true}],p:[{id:'p1',mid:'m1',name:'حذاء <b>',price:5,stock:9,active:true,img:'shoe.jpg'}],people:[{id:'u2',role:'seller',full_name:'بائع'},{id:'u3',role:'buyer',full_name:'زبون'}],o:[{id:'o1',mid:'m1',buyer_id:'u3',st:0,ts:'2026-12-28',cust:{name:'زبون',phone:'1',addr:'x'},items:[{pid:'p1',name:'حذاء',price:5,q:1}],total:5}],drivers:[],driverProfiles:[]};
const draw=(tab,more={})=>renderAdminWorkspace({data,esc,fmt:String,when:String,sid:()=>'#1',status:['جديد'],storeName:()=>'متجر',usedImg:p=>'used/'+p,used:{settings:{},list:[{id:'l1',owner_id:'u3',title:'كرسي',price:3,image_path:'a.jpg',status:'active',expires_at:'2999-01-01',created_at:'2026-12-28'}]},state:{tab,search:'',filter:'all',detail:null,...more}});

test('lists show photos, and a card opens with a tap anywhere on it',()=>{
 const products=draw('products');assert.match(products,/<tr class="admin-tap" data-open="prod:p1">/);assert.match(products,/src="shoe\.jpg"/);assert.match(products,/data-a="prod" data-v="p1">حذاء &lt;b&gt;</);
 const used=draw('used');assert.match(used,/data-open="usedLiveOpen:l1"/);assert.match(used,/src="used\/a\.jpg"/);
 assert.match(draw('sellers'),/data-open="adminDetail:seller\|m1"/);assert.match(draw('customers'),/data-open="adminDetail:customer\|u3"/);
 const orders=draw('activity');assert.match(orders,/data-open="adminDetail:order\|o1"/);assert.match(orders,/src="shoe\.jpg"/);
 assert.doesNotMatch(draw('activity',{detail:{kind:'order',id:'o1'}}),/data-open="adminDetail:order/,'the open order does not open itself');
 for(const [,action] of [products,used,orders].join('').matchAll(/data-open="(\w+):/g))assert.ok(new RegExp(`\\n  ${action}:`).test(app),action);
});
test('a card leaves its own buttons, a moved finger and selected text alone',()=>{
 const start=app.indexOf('let cardPress=null;'),source=app.slice(start,app.indexOf('function materialCategories(){',start));
 const opened=[],on={};let selected='';const card={dataset:{open:'adminDetail:order|o1'}};
 const c={A:{adminDetail:v=>opened.push(v)},document:{addEventListener:(t,f)=>{on[t]=f}},getSelection:()=>selected,Math,String};vm.createContext(c);vm.runInContext(source,c);
 const target=button=>({closest:s=>s==='[data-open]'?card:button?{}:null}),tap=({button=false,move=0}={})=>{on.pointerdown({isPrimary:true,button:0,target:target(button),clientX:5,clientY:5});c.e={target:target(button),clientX:5+move,clientY:5};vm.runInContext('openCard(e)',c);return opened.splice(0)};
 assert.deepEqual(tap(),['order|o1']);assert.deepEqual(tap({button:true}),[]);assert.deepEqual(tap({move:30}),[]);selected='0770';assert.deepEqual(tap(),[]);
});
test("the administration's back button and reload keep the place",()=>{
 assert.match(app,/if\(!ADMIN_PORTAL\)window\.addEventListener\('popstate'/);assert.match(app,/fresh\.watch\(\);addEventListener\('pagehide',keepAdminPlace\);backSteps\(\)/);
 assert.ok(ADMIN_SECTIONS.length>10);assert.match(read('admin-indigo.css'),/\.admin-list-filters\{flex-wrap:nowrap/);
});
