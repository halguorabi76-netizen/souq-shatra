import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productCode,searchPatterns,searchPublished} from '../preview-promotion.js';
import {filterSellerProducts} from '../seller-workspace.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

test('a product number is understood however it is typed',()=>{
 for(const q of ['1001',' 1001 ','١٠٠١','۱۰۰۱','#1001','رمز 1001','رمز المنتج: 1001'])assert.equal(productCode(q),1001,q);
 for(const q of ['','قميص','iphone 13','10012345678','0'])assert.ok(!productCode(q),q);
});
test('spelling variants find the same product, and signs cannot change the query',()=>{
 assert.deepEqual(searchPatterns('قاعة شحن'),['*ق_ع_*','*شحن*']);
 assert.deepEqual(searchPatterns('قاعه'),searchPatterns('قاعة'));
 assert.doesNotMatch(searchPatterns('a),or(id.gt.0"*%,(').join(''),/[(),."%]/);
});
test('the number comes first, then the name and the store, and nothing loads the whole catalogue',async()=>{
 const asked=[],row=(id,code)=>({id,code,name:id});
 const products=async f=>{asked.push(f);return f.code?[row('exact',1002)]:[row('named',1500),row('exact',1002)]};
 const rows=await searchPublished('1002',products,async()=>[]);
 assert.deepEqual(rows.map(r=>r.id),['exact','named']);assert.equal(asked[0].code,'eq.1002');
 asked.length=0;await searchPublished('معرض حسين',products,async f=>{assert.equal(f.or,'(name.ilike.*معرض*,name.ilike.*حس_ن*)');return [{id:'s1',name:'معرض حسين'},{id:'s2',name:'معرض البيت'}]});
 assert.equal(asked.length,1);assert.equal(asked[0].and,'(or(name.ilike.*معرض*,sku.ilike.*معرض*,store_id.in.(s1,s2)),or(name.ilike.*حس_ن*,sku.ilike.*حس_ن*,store_id.in.(s1)))');
 asked.length=0;await searchPublished('  ',products,async()=>assert.fail('no store search'));assert.deepEqual(asked,[{}]);
 assert.deepEqual(await searchPublished('***',products,async()=>[]),[]);
 assert.match(read('preview-promotion.js'),/limit:String\(RESULTS\)/);assert.doesNotMatch(read('preview-promotion.js'),/searchParams\.set\('offset'/);
});
test('the admin and the seller see the number, the customer page does not show it',()=>{
 assert.match(read('admin-workspace.js'),/p\.code&&'رمز '\+p\.code/);
 assert.match(read('admin-app.js'),/'رمز المنتج '\+esc\(p\.code\)/);
 const page=read('index.html');assert.equal(page.match(/esc\(p\.code\)/g).length,1);assert.match(page,/إدارة منتجي<\/h2>\$\{p\.code\?/);
 assert.match(read('seller-workspace.js'),/رمز المنتج: <b>\$\{E\(p\.code\)\}/);
 const mine=[{mid:'s',name:'قميص',code:1001,active:true,stock:1},{mid:'s',name:'حذاء',code:1002,active:true,stock:1}];
 assert.deepEqual(filterSellerProducts(mine,'s',{},'1002').map(p=>p.name),['حذاء']);
});
