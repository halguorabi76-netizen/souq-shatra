import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const sandbox={};vm.createContext(sandbox);vm.runInContext(read('activity-center.js').replace(/export /g,''),sandbox);
const target=n=>JSON.parse(JSON.stringify(sandbox.adminNoticeTarget(n))),kind=n=>sandbox.adminNoticeKind(n);

test('every administration notice names its kind and opens its own place',()=>{
 for(const [n,k,t] of [
  [{event_kind:'message',event_key:'chat:used:item:buyer'},'message',{to:'chat',id:'used:item:buyer'}],
  [{event_kind:'content_report',event_key:'report:r1'},'report',{to:'report',id:'r1'}],
  [{event_kind:'join_request',event_key:'join:j1'},'join',{to:'join',id:'j1'}],
  [{event_kind:'professional_join',event_key:'professional:seller:join:u1'},'join',{to:'account',role:'seller',id:'u1'}],
  [{event_kind:'professional_login',event_key:'professional:driver:login:u2:s'},'login',{to:'account',role:'driver',id:'u2'}],
  [{event_kind:'warning',event_key:'hidden-number:seller:u3'},'join',{to:'account',role:'seller',id:'u3'}],
  [{event_kind:'section_request',event_key:'section:q1'},'section',{to:'section',id:'q1'}],
  [{event_kind:'approval',event_key:'used:published:l1'},'used',{to:'used',id:'l1'}],
  [{event_kind:'order',event_key:'order:new:o1',order_id:'o1'},'order',{to:'order',id:'o1'}],
  [{event_kind:'status',event_key:'order:status:o1:delivered',order_id:'o1'},'order',{to:'order',id:'o1'}],
  [{event_kind:'warning',event_key:'payment:refund:o2',order_id:'o2'},'pay',{to:'order',id:'o2'}],
  [{event_kind:'inventory',event_key:'inventory:p1:x',product_id:'p1'},'stock',{to:'product',id:'p1'}],
  [{event_kind:'warning',event_key:'payment:proof:v1'},'pay',{to:'payments'}],
  [{event_kind:'app_update',event_key:'app:1'},'update',null]
 ]){assert.equal(kind(n),k,n.event_key);assert.deepEqual(target(n),t,n.event_key);}
});
test('the page can find the item a notice is about, and says so when it is gone',()=>{
 const workspace=read('admin-workspace.js'),app=read('admin-app.js');
 for(const place of ['report-','join-','used-']){assert.ok(workspace.includes(`data-place="${place}`),place);assert.ok(app.includes(`openPlace('${place}'+id`),place);}
 for(const text of ['عولج هذا البلاغ من قبل','حُسم هذا الطلب من قبل','لم يعد هذا الغرض معروضًا','لم يعد هذا الطلب موجودًا'])assert.ok(app.includes(text),text);
});
test('one place styles the administration panel: no older theme forces its own colours on it',()=>{
 assert.doesNotMatch(read('aurora-theme.css'),/\.ac-(panel|notice)/);assert.doesNotMatch(read('operations.css'),/\.ac-notice/);assert.match(read('admin-indigo.css'),/#activityPanel \.ac-notice\{/);
});
test('the administration panel refreshes with an icon that keeps its name, and has no mark-all button',()=>{
 const source=read('activity-center.js'),panel=source.slice(source.indexOf('function paintAdminPanel'),source.indexOf('async function openAdminPlace'));
 assert.match(panel,/data-n="refresh" aria-label="تحديث الإشعارات"><svg/);assert.doesNotMatch(panel,/data-n="read"/);
 // Opening the panel is what marks notices as seen.
 assert.match(source.slice(source.indexOf('async function show(')),/open=true[^}]*await markViewed\(\)/);
});
test('a notice strip says what it is and how long ago; one that can be accepted names who is asking',()=>{
 const now=new Date(2026,11,28,15,0).getTime(),ago=h=>sandbox.noticeAge(now-h*3600e3,now);
 assert.equal(ago(0),'الآن');assert.equal(ago(1/60),'منذ دقيقة');assert.equal(ago(5/60),'منذ 5 دقائق');assert.equal(ago(.5),'منذ 30 دقيقة');assert.equal(ago(1),'منذ ساعة');assert.equal(ago(2),'منذ ساعتين');assert.equal(ago(3),'منذ 3 ساعات');assert.equal(ago(20),'منذ 20 ساعة');assert.equal(ago(30),'منذ يوم');
 assert.match(ago(72),/^منذ 25 .+[^\d]$/);assert.match(ago(24*400),/^منذ .*2025/);assert.equal(sandbox.noticeAge(null),'');
 const title=sandbox.adminNoticeTitle,join={title:'طلب انضمام / تحديث بيانات بائع',event_key:'professional:seller:join:u',body:'الاسم: علي\nالبريد: a@b.c\nالمتجر: متجر النور\nالهاتف: 0770'};
 assert.equal(title(join,true),'طلب انضمام بائع: علي، متجر النور');assert.equal(title(join),join.title);
 assert.equal(title({event_key:'professional:driver:join:u',body:'الاسم: ع\nالاسم الكامل: علي حسن'},true),'طلب انضمام سائق توصيل: علي حسن');assert.equal(title({event_key:'professional:seller:join:u'},true),'طلب انضمام بائع');
});
