import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const page=fs.readFileSync('index.html','utf8');
// The driver's acceptance as the page runs it, with the network in the test's hands.
function claiming(rpc){
 const body=page.slice(page.indexOf('  claimOrder:v=>'),page.indexOf('  ignoreOffer:v=>')),said=[],read=[];
 const c={claimBusy:false,deliveryOffers:[{order_id:'one',batch_id:'route'},{order_id:'two',batch_id:'route'},{order_id:'three'}],document:{querySelectorAll:()=>[]},CSS:{escape:String},act:async f=>{try{await f()}catch(e){said.push('error:'+e.message)}},withTimeout:p=>p,db:{rpc},check:r=>{if(r.error)throw r.error;return r.data},toast:m=>said.push(m),activity:{poll:async()=>read.push('poll')},loadDriverOrders:async()=>read.push('orders'),refresh:async()=>read.push('whole site'),driverWorkspace:{assigned:()=>read.push('shown')},render(){}};
 vm.createContext(c);vm.runInContext('const A={close(){},'+body+'};globalThis.A=A;',c);return {c,said,read};
}
test('a driver who wins an order sees it at once, without a reload of the whole site',async()=>{
 const x=claiming(async()=>({data:null}));await x.c.A.claimOrder('one');
 assert.match(x.said[0],/الطلب لك/);assert.deepEqual(x.read,['orders','shown']);assert.deepEqual(x.c.deliveryOffers.map(o=>o.order_id),['three'],'the whole route leaves the offers');assert.equal(x.c.claimBusy,false);
});
test('a driver who comes second is told so in plain words, and the order leaves the list',async()=>{
 const x=claiming(async()=>({error:Error('order no longer available')}));await x.c.A.claimOrder('three');
 assert.match(x.said[0],/سبقك مندوب آخر/);assert.ok(!x.c.deliveryOffers.some(o=>o.order_id==='three'));assert.ok(!x.read.includes('shown'));
});
test('a second press while the first is on its way sends nothing',async()=>{
 let release,calls=0;const x=claiming(()=>{calls++;return new Promise(r=>release=r)}),first=x.c.A.claimOrder('one');x.c.A.claimOrder('one');release({data:null});await first;assert.equal(calls,1);
});
test('new offers appear by themselves, except under an open window or a running acceptance',()=>{
 const f=page.slice(page.indexOf('function takeOffers('),page.indexOf('async function syncNotifiedOrders('));let drawn=0;
 const shade={hidden:true},c={deliveryOffers:[],viewMode:'driver',dataReady:true,tab:'account',claimBusy:false,$:()=>shade,render:()=>drawn++};vm.createContext(c);vm.runInContext(f,c);
 c.takeOffers([{order_id:'a'}]);assert.equal(drawn,1);c.takeOffers([{order_id:'a'}]);assert.equal(drawn,1,'nothing new, nothing redrawn');
 shade.hidden=false;c.takeOffers([]);assert.equal(drawn,1);shade.hidden=true;c.claimBusy=true;c.takeOffers([{order_id:'b'}]);assert.equal(drawn,1);assert.equal(c.deliveryOffers.length,1);
});
test('the page listens for its own notices live and asks nobody for a store approval',()=>{
 assert.match(page,/table:'account_notifications',filter:'recipient_id=eq\.'\+user\.id/);assert.doesNotMatch(page,/موافقة البائع|acceptSellerOrder/);
});
test('notification-driven order synchronization updates buyer status from server rows',async()=>{
 const source=fs.readFileSync('index.html','utf8'),start=source.indexOf('async function syncNotifiedOrders('),end=source.indexOf('function ordCard(',start);let renders=0;
 const q={select:()=>q,in:async()=>({data:[{id:'order',status:'accepted',driver_id:null}]})},c={user:{id:'buyer'},D:{o:[{id:'order',st:0}]},db:{from:()=>q},withTimeout:p=>p,check:r=>r.data,fromOrder:r=>({id:r.id,st:r.status==='accepted'?1:0}),tab:'chats',$:()=>({hidden:true}),render:()=>renders++};c.orderRead=()=>c.db.from('orders').select('*,order_items(*),order_customer_actions(*)');vm.createContext(c);vm.runInContext(source.slice(start,end),c);await c.syncNotifiedOrders(['order']);assert.equal(c.D.o[0].st,1);assert.equal(renders,1);
});
test('open order tracking details update in place without closing the customer dialog',async()=>{
 const source=fs.readFileSync('index.html','utf8'),start=source.indexOf('async function syncNotifiedOrders('),end=source.indexOf('function ordCard(',start),card={dataset:{orderId:'order'},outerHTML:'old'};
 const q={select:()=>q,in:async()=>({data:[{id:'order',status:'accepted',driver_id:'driver'}]})},c={user:{id:'buyer'},ownStore:null,D:{o:[{id:'order',st:0}]},db:{from:()=>q},withTimeout:p=>p,check:r=>r.data,fromOrder:r=>({id:r.id,st:1}),tab:'chats',$:s=>s.includes('.ord')?card:{hidden:false},ordCard:r=>'updated:'+r.st+':'+r.driver_id,render(){throw Error('dialog must remain open')}};c.orderRead=()=>c.db.from('orders').select('*,order_items(*),order_customer_actions(*)');vm.createContext(c);vm.runInContext(source.slice(start,end),c);await c.syncNotifiedOrders(['order']);assert.equal(card.outerHTML,'updated:1:driver');
});
