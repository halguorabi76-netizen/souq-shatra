import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {CATALOG_SEEDS} from '../category-seeds.js';
import {usedTag} from '../used-detail.js';
import {categoryDefinitions} from '../product-variants.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),html=read('index.html');
const code=name=>html.match(new RegExp('function '+name+'\\([^]*?(?=\\nfunction )'))[0];
const names=['دراجات هوائية','دراجات نارية','دراجات كهربائية','قطع غيار دراجات','قطع غيار سيارات'],kinds=names.slice(0,3);
const root=CATALOG_SEEDS.find(c=>c.name==='المركبات'),child=name=>CATALOG_SEEDS.find(c=>c.parent_id===root.id&&c.name===name);
const win={};vm.runInNewContext(read('product-help.js'),{window:win,setTimeout,clearTimeout});vm.runInNewContext(read('section-rooms.js'),{window:win});vm.runInNewContext(read('catalog-filter.js'),{window:win});
function market({products=[],used=[],sub='',q=''}={}){
 const view={innerHTML:''},show=list=>list.map(p=>'['+p.id+']').join('');
 const ui={searchProducts:list=>list,searchStores:()=>[],productCards:show,storeMatches:()=>'',searchRank:()=>NaN,switcher:()=>''};
 const context={URLSearchParams,location:{search:sub?'?subcategory='+sub:''},tab:'catalog',cat:'المركبات',q,filt:{min:'',max:'',sort:'newest',condition:'all',saleMode:'all'},dataReady:true,CATS:['المركبات','رياضة'],D:{catalog:CATALOG_SEEDS},esc:String,fmt:String,thumb:()=>'',mname:()=>'',flowIcon:()=>'',$:()=>view,window:{...win,SouqMarketplace:ui},publicMarketplace:()=>({stores:[],products}),usedAll:()=>used,usedCard:l=>'('+l.id+')'};
 vm.createContext(context);
 vm.runInContext(html.slice(html.indexOf('const PREVIEW_GROUPS='),html.indexOf('function categories(){'))+html.slice(html.indexOf('const USED_KINDS='),html.indexOf('\n',html.indexOf('const usedKindOf='))+1)+[code('usedVehicles'),code('market')].join('\n'),context);
 vm.runInContext('market()',context);return {html:view.innerHTML,context};
}
const item=(id,name,extra={})=>({id,cat:'المركبات',catalog_category_id:child(name).id,price:5,...extra});
test('«المركبات» holds three kinds of bikes and two of parts, no whole cars, and each has its own fields and drawing',()=>{
 assert.deepEqual(CATALOG_SEEDS.filter(c=>c.parent_id===root.id&&c.active).sort((a,b)=>a.position-b.position).map(c=>c.name),names);
 for(const name of ['سيارات','قطع سيارات','قطع محرك'])assert.equal(CATALOG_SEEDS.find(c=>c.name===name).active,false,name);
 assert.ok(!CATALOG_SEEDS.some(c=>c.name==='دراجات'));
 const has=(name,key)=>categoryDefinitions(CATALOG_SEEDS,child(name).id).some(d=>d.key===key);
 for(const name of names)for(const key of ['brand','model','year','color'])assert.ok(has(name,key),name+key);
 assert.ok(has('قطع غيار سيارات','part_group')&&has('قطع غيار دراجات','fits')&&has('دراجات نارية','km')&&has('دراجات كهربائية','battery')&&has('دراجات هوائية','wheel'));
 assert.ok(!has('دراجات هوائية','fuel')&&!has('دراجات هوائية','km'));
 for(const name of names)assert.notEqual(win.SouqRooms.icon(name),win.SouqRooms.icon('قسم غير معروف'),name);
});
test('the migration carries the same categories and fields as the page',()=>{
 const sql=['20261228150000_vehicles_section','20261228160000_bike_parts_category','20261228170000_vehicles_five_categories'].map(f=>read('supabase/migrations/'+f+'.sql')).join('');
 for(const c of [root,...names.map(child)]){assert.ok(sql.includes(c.id));assert.ok(sql.includes(JSON.stringify(c.attributes)),c.name)}
 assert.doesNotMatch(sql,/delete from|drop /i);
});
test('the section opens on its categories, and one of them shows its own only',()=>{
 const products=[item('car','قطع غيار سيارات'),item('bike','دراجات هوائية')];
 const all=market({products}).html;for(const name of names)assert.match(all,new RegExp('>'+name+'</button>'));
 assert.match(all,/\[car\]\[bike\]/);
 const bikes=market({products,sub:child('دراجات هوائية').id}).html;assert.match(bikes,/\[bike\]/);assert.doesNotMatch(bikes,/\[car\]/);
});
test("people's used vehicles show under the shops' new ones, by the chosen category",()=>{
 const used=[{id:'u1',title:'x',details:{vehicle:'motorcycle'}},{id:'u2',title:'بايسكل اطفال',details:{}},{id:'u3',title:'شاحن دراجة كهربائية',details:{}},{id:'u4',title:'دراجة كهربائية نظيفة',details:{}}];
 const all=market({used}).html;assert.match(all,/\(u1\)\(u2\)\(u4\)/);assert.doesNotMatch(all,/u3|rm-empty/);
 const bikes=market({used,sub:child('دراجات هوائية').id}).html;assert.match(bikes,/\(u2\)/);assert.doesNotMatch(bikes,/u1|u4/);assert.match(bikes,/data-a="usedVehiclesAll">سوق المستعمل/);
 const worn={attributes:{_selling:{condition:'used'}}},both=market({used,products:[item('n1','دراجات هوائية'),item('s1','دراجات هوائية',worn),item('s2','دراجات نارية',worn)],sub:child('دراجات هوائية').id}).html;
 assert.match(both,/\[n1\].*مستعمل من المتاجر.*\[s1\].*مستعمل من أهالي الشطرة.*\(u2\)/);assert.doesNotMatch(both,/s2/);
 const cars=market({used:[...used,{id:'u5',title:'سيارة',details:{vehicle:'car'}}]}).html;assert.match(cars,/\(u1\)/);assert.doesNotMatch(cars,/u5/);
 const ebikes=market({sub:child('دراجات كهربائية').id}).html;assert.match(ebikes,/rm-empty/);assert.match(ebikes,/بِع دراجتك/);
 const parts=market({used,sub:child('قطع غيار سيارات').id}).html;assert.match(parts,/ستظهر قطع الغيار هنا/);assert.doesNotMatch(parts,/دراجتك|u1/);
 assert.doesNotMatch(market({used,q:'x'}).html,/used-vehicles/);
});
test("a shop's used vehicle takes its kind from the section its seller chose",()=>{
 const {context}=market();const kind=p=>{context.p=p;return vm.runInContext('vehicleOfProduct(p)',context)};
 assert.deepEqual(names.map(n=>kind(item('x',n))),['bicycle','motorcycle','ebike','','']);assert.equal(kind({cat:'رياضة'}),'');
});
test('the used market and its sell form know the same four kinds; a bicycle is not asked for fuel or mileage',()=>{
 const kinds=html.match(/const USED_KINDS=.*/)[0];for(const [id,name] of [['car','سيارات'],['motorcycle','دراجات نارية'],['ebike','دراجات كهربائية'],['bicycle','دراجات هوائية']])assert.ok(kinds.includes("['"+id+"','"+name+"'"),id);
 assert.match(html,/data-used-for="car motorcycle ebike"><label for="usedKm"/);assert.match(html,/data-used-for="car motorcycle"><div><label for="usedGear"/);
});
test('the categories of «المركبات» stand in one row that swipes, and only there',()=>{
 assert.match(market().html,/class="azure-category-children one-row"/);assert.match(html,/pageBackbar\(\);showChosenCategory\(\);/);
 assert.match(read('used-market.css'),/\.azure-category-children\.one-row\{flex-wrap:nowrap[^}]*overflow-x:auto/);
 const row={scrollLeft:0,getBoundingClientRect:()=>({left:0,width:390}),querySelector:()=>({getBoundingClientRect:()=>({left:-120,width:100})})};
 new Function('$',code('showChosenCategory')+'showChosenCategory()')(()=>({querySelector:()=>row}));assert.equal(row.scrollLeft,-265);
});
test('an ad says what it sells, for customers and for the admin',()=>assert.deepEqual(['car','motorcycle','ebike','bicycle',undefined].map(vehicle=>usedTag({details:{vehicle}})),['سيارة','دراجة نارية','دراجة كهربائية','دراجة هوائية','مستعمل']));
test('everyday words lead a seller to the right category',()=>{
 const first=t=>win.SouqProductHelp.similar(t,CATALOG_SEEDS)[0]?.name;
 assert.deepEqual(['بايسكل','ماطور','سيارة','دراجة كهربائية','دراجة هوائية','مركبة'].map(first),['دراجات هوائية','دراجات نارية','قطع غيار سيارات','دراجات كهربائية','دراجات هوائية','المركبات']);
});
test('a part is never taken for a whole vehicle, whatever its name says',()=>{
 const products=[{...item('horn','قطع غيار دراجات'),name:'هورن دراجة نارية'},{...item('door','قطع غيار سيارات'),name:'سيارة باب'}],page=market({products,sub:child('قطع غيار دراجات').id}).html;
 assert.match(page,/\[horn\]/);assert.doesNotMatch(page,/\[door\]/);
 const {context}=market();for(const p of products){context.p=p;assert.equal(vm.runInContext('isVehiclePart(p)',context),true)}
 context.p=item('b','دراجات هوائية');assert.equal(vm.runInContext('isVehiclePart(p)',context),false);
 assert.equal(html.match(/isVehiclePart\((p|product)\)\?'':/g).length,1);
});
