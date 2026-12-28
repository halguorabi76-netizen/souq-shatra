import {test} from 'node:test';
import assert from 'node:assert/strict';
import {orderStep,orderSteps,orderNow,etaText,orderLines,orderCardShell} from '../order-cards.js';
const now=Date.parse('2026-12-28T18:00:00Z'),at=m=>new Date(now+m*60000).toISOString();
test('the customer follows four steps, and no store approval stands among them',()=>{
 const o={st:0};assert.equal(orderStep(o),0);assert.match(orderNow(o)[0],/نبحث عن مندوب/);
 assert.equal(orderStep({st:1}),0,'an order without a driver has not been accepted');
 const taken={st:1,driver_id:'d',driver_name:'علي'};assert.equal(orderStep(taken),1);assert.equal(orderNow(taken)[0],'تم قبول طلبك');assert.match(orderNow(taken)[1],/المندوب علي ذاهب إلى المتجر/);
 const road={...taken,st:2};assert.equal(orderNow(road)[0],'طلبك في طريقه إليك');assert.equal((orderSteps(road).match(/is-done/g)||[]).length,2);assert.match(orderSteps(road),/is-now" aria-current="step"[\s\S]*في الطريق إليك/);
 const done={...taken,st:3};assert.equal((orderSteps(done).match(/is-done/g)||[]).length,4);assert.equal(orderNow(done)[0],'تم تسليم طلبك');
 for(const x of [o,taken,road,done])assert.doesNotMatch(orderSteps(x)+orderNow(x).join(),/موافقة|البائع/);
});
test('collected from one store while another waits is not called on its way',()=>{const x={st:1,driver_id:'d',tracking:{picked_up_at:at(0)}};assert.equal(orderNow(x)[0],'استلم المندوب طلبك');assert.match(orderNow(x)[1],/بقية المتاجر/);});
test('a cancelled order says why and never looks delivered',()=>{const x={st:4,cancel_reason:'المنتج غير متوفر'};assert.equal(orderSteps(x),'');assert.deepEqual(orderNow(x),['أُلغي الطلب','السبب: المنتج غير متوفر']);});
test('the time is a span that shrinks, and says nothing when it is not known',()=>{
 const o=m=>({st:1,driver_id:'d',eta_at:at(m)});
 assert.equal(etaText(o(21),now),'يصل خلال 20 إلى 30 دقيقة');assert.equal(etaText(o(8),now),'يصل خلال 10 إلى 20 دقيقة');assert.equal(etaText(o(4),now),'يصل خلال دقائق');assert.equal(etaText(o(-3),now),'يصل خلال دقائق');assert.match(etaText(o(-11),now),/تأخر قليلًا/);assert.match(etaText(o(300),now),/أكثر/);
 assert.equal(etaText({st:1,driver_id:'d'},now),'');assert.equal(etaText({st:0,eta_at:at(20)},now),'');assert.equal(etaText({st:3,driver_id:'d',eta_at:at(20)},now),'');
});
test('every line shows its picture or a drawing, long orders fold, and names are escaped',()=>{
 const line=(name,img)=>({name,q:1,price:1000,img}),html=orderLines([line('<b>x','https://a.test/x.jpg'),line('ب','javascript:alert(1)'),line('ج'),line('د'),line('هـ')],n=>n+' د.ع');
 assert.match(html,/src="https:\/\/a\.test\/x\.jpg"/);assert.doesNotMatch(html,/javascript:|<b>x/);assert.match(html,/<summary>ومنتجان آخران/);
 assert.match(orderCardShell({id:'"x',head:'h',body:''}),/data-order-id="&quot;x"/);
});
