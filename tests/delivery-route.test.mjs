import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addressContainsPhone,routeTotals,readOrders,prepMinutes} from '../delivery-operations.js';
const config={BASE_FEE:1000,PER_KM_FEE:500,EXTRA_STORE_FEE:500,FEE_ROUNDING:250,MIN_PER_KM:3,BUFFER_MIN:5,EXTRA_STORE_MIN:7};
test('two-store delivery example totals 3000 IQD and 31 internal minutes',()=>{assert.deepEqual(routeTotals(3,2,10,config),{delivery_fee:3000,expected_min:31});assert.equal(routeTotals(1.26,1,0,config).delivery_fee,1750)});
test('address guard covers Arabic, Persian and separated phone numbers but permits house numbers',()=>{for(const t of ['07812345678','٠٧٨١٢٣٤٥٦٧٨','۰۷۸۱۲۳۴۵۶۷۸','078 123 456 78','078-123-45678'])assert.equal(addressContainsPhone(t),true,t);for(const t of ['المنطقة الأولى، قرب المدرسة','محلة 12، منزل 4','شارع 123456'])assert.equal(addressContainsPhone(t),false,t)});
test('order reads use authorized API filters and preserve individual/multiple results',async()=>{let args;const db={rpc:async(name,params)=>{args={name,params};return {data:[{id:'one',buyer_id:'buyer'},{id:'two',buyer_id:'buyer'}],error:null}}};assert.equal((await readOrders(db).eq('buyer_id','buyer').in('id',['two'])).data[0].id,'two');assert.deepEqual(args,{name:'participant_orders',params:{p_buyer:'buyer'}});assert.equal((await readOrders(db).eq('id','one').single()).data.id,'one');});

test('preparation is optional and accepts hours including half hours',()=>{assert.equal(prepMinutes(''),null);assert.equal(prepMinutes(null),null);assert.equal(prepMinutes('2','hours'),120);assert.equal(prepMinutes('1.5','hours'),90);assert.equal(prepMinutes('45'),45);assert.throws(()=>prepMinutes('-1'));assert.throws(()=>prepMinutes('25','hours'));assert.throws(()=>prepMinutes('abc'));});

test('the checkout shows the delivery fee without the distance; drivers keep theirs',async()=>{
 const {readFile}=await import('node:fs/promises'),read=f=>readFile(new URL('../'+f,import.meta.url),'utf8');
 const source=(await read('index.html')).match(/^function checkoutSummary\(.*$/m)[0];
 const summary=new Function('fmt','flowIcon','esc','geoPoint','db','routeQuoteError',source+';return checkoutSummary')(n=>n+' د.ع',()=>'',String,{lat:1,lon:1},{},'');
 const quote={ready:true,delivery:2000,total:37000,route:{route_km:2.4,delivery_fee:2000}};
 const one=summary(quote,35000,1),two=summary(quote,35000,2),many=summary(quote,35000,3);
 for(const html of [one,two,many]){assert.match(html,/رسم التوصيل<\/span><b>2000 د\.ع/);assert.match(html,/المبلغ الإجمالي<\/b><b>37000 د\.ع/);assert.doesNotMatch(html,/مسافة|كم|2\.4/);}
 assert.doesNotMatch(one,/متاجر|متجر/);assert.match(two,/التوصيل من متجرين/);assert.match(many,/التوصيل من 3 متاجر/);
 assert.match(await read('delivery-workspace.js'),/مسافة المسار/);
});
