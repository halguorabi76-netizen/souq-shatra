import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const html=readFileSync('index.html','utf8');
const code=name=>html.match(new RegExp('function '+name+'\\([^]*?(?=\\nfunction )'))[0];
function ui(tab='market',cat='all'){
 const view={innerHTML:''},context={URLSearchParams,location:{search:''},tab,cat,q:'',filt:{},storeQuery:'',dataReady:true,CATS:['ملابس','أجهزة'],D:{p:[{id:'one',mid:'a',cat:'ملابس',active:true,blocked:false},{id:'two',mid:'b',cat:'أجهزة',active:true,blocked:false}],m:[{id:'a',name:'Store A',ok:true},{id:'b',name:'Store B',ok:true},{id:'removed',name:'Removed',ok:true,removed:true}]},esc:s=>s,fmt:s=>s,thumb:()=>'',mname:()=>'',mok:()=>true,catIcon:()=>'',flowIcon:()=>'',bannerHtml:()=>'<div>banner</div>',usedSection:()=>'',marketKinds:()=>'',homeUsedBlock:()=>'<section class="sq-used"></section>',usedAll:()=>[],matTab:'used',storeSub:'all',storeIdx:0,storeView:'list',storeGroup:'all',backIcon:'',STORE_KINDS:[],USED_KINDS:[['all','الكل',''],['car','سيارات','']],usedSvg:()=>'',$:()=>view,window:{SouqCatalog:{category:value=>value,productType:p=>({condition:p.condition}),matches:(s,q)=>!q||s.includes(q),select:(items,options)=>items.filter(p=>options.category==='all'||p.cat===options.category)},SouqMarketplace:{switcher:()=>'<nav class="switcher">المواد والمتاجر</nav>',icon:()=>'',forSale:p=>p.active&&!p.blocked,searchProducts:items=>items,searchStores:(stores,products,query)=>stores.filter(m=>!query||m.name.includes(query)).map(store=>({store,products:products.filter(p=>p.mid===store.id)})),productCards:items=>'<div class="product-cards">'+items.map(p=>p.id).join(',')+'</div>',storeMatches:rows=>'<div class="store-cards">'+rows.map(x=>x.store.name).join(',')+'</div>',storeCards:items=>'<div class="store-cards">'+items.map(m=>m.name).join(',')+'</div>'}}};
 const groups=html.slice(html.indexOf('const PREVIEW_GROUPS='),html.indexOf('function categories(){'));
 vm.createContext(context);vm.runInContext(groups+html.slice(html.indexOf('const USED_KINDS='),html.indexOf('const usedKindOf=')),context);vm.runInContext(['storeFace','storeCircles','directoryEntries','directoryTabs','directoryRows','materialsHome','storeHours','storePager','startHomeFeed','publicMarketplace','market','storesPage'].map(code).join('\n'),context);return {context,view};
}
test('home opens with the used market, then new materials and the stores row, with one destination chooser',()=>{
 const {context,view}=ui();vm.runInContext('market()',context);assert.match(view.innerHTML,/market-materials/);assert.match(view.innerHTML,/market-stores/);assert.ok(view.innerHTML.indexOf('sq-used')<view.innerHTML.indexOf('product-cards'));assert.ok(view.innerHTML.indexOf('product-cards')<view.innerHTML.indexOf('sq-stores'));assert.equal((view.innerHTML.match(/class="switcher"/g)||[]).length,1);
});
test('the sections page lists the new sections only, with no kind switch and no used section',()=>{
 const {context,view}=ui('catalog');vm.runInContext('market()',context);
 assert.match(view.innerHTML,/directory-categories/);
 assert.match(view.innerHTML,/data-a="newCategory" data-v="الإلكترونيات"/);
 assert.equal((view.innerHTML.match(/class="directory-category"/g)||[]).length,9);
 assert.doesNotMatch(view.innerHTML,/directory-tabs|usedCategory|مستعمل|سيارات<|دراجات نارية|product-cards|store-cards/);
});
test('stores use the shared categories and list only the stores for the selected section',()=>{
 const {context,view}=ui('stores');
 vm.runInContext('storesPage()',context);
 assert.match(view.innerHTML,/directory-categories/);
 assert.match(view.innerHTML,/data-a="storeDirectoryCategory" data-v="الأزياء والإكسسوارات"/);
 context.location.search='?storeMode=used';
 vm.runInContext('storesPage()',context);
 assert.match(view.innerHTML,/used-category-car.webp/);
 assert.match(view.innerHTML,/دراجات نارية/);
 context.location.search='?'+new URLSearchParams({storeCategory:'الأزياء والإكسسوارات',storeSubcategory:'ملابس'});
 vm.runInContext('storesPage()',context);
 assert.match(view.innerHTML,/directory-stores|data-a="visitStore"/);
 assert.match(view.innerHTML,/Store A/);
 assert.doesNotMatch(view.innerHTML,/Store B|Removed|product-cards/);
 context.location.search='';context.q='Store B';vm.runInContext('storesPage()',context);
 assert.match(view.innerHTML,/Store B/);assert.doesNotMatch(view.innerHTML,/Store A/);
 context.D.m=[];vm.runInContext('storesPage()',context);
 assert.doesNotMatch(view.innerHTML,/directory-stores|directory-store"/);
});
test('materials and stores chooser routes to dedicated pages while home stays home',()=>{
 for(const [section,expected] of [['materials','catalog'],['stores','stores'],['market','market']]){
  const context={section,publicStoreId:null,cat:'',q:'',filt:{},tab:'',URL,location:{href:'https://example.test/'},history:{pushState(){},replaceState(){}},render(){},scrollTo(){}};vm.createContext(context);vm.runInContext(code('marketSection')+'\nmarketSection(section);',context);assert.equal(context.tab,expected);
 }
});

// One market with a new and a used item of the same shop, in the same section.
function mixedMarket(tab,cat){
 const page=ui(tab,cat);Object.assign(page.context.D,{p:[{id:'fresh',mid:'a',cat:'ملابس',active:true,condition:'new',price:5},{id:'worn',mid:'a',cat:'ملابس',active:true,condition:'used',price:5,compare_at_price:9}]});
 page.context.window.SouqCatalog.productType=p=>({condition:p.condition});
 page.context.window.SouqCatalog.select=products=>products;
 const shown=list=>'<div class="product-cards">'+list.map(p=>'['+p.id+']').join('')+'</div>';
 for(const lib of [page.context.window.SouqMarketplace,page.context.window.SouqFigmaUI].filter(Boolean))lib.productCards=shown;
 return page;
}
test('the home shows one row of new sections, and the used market keeps its own band without any sections',()=>{
 const {context,view}=mixedMarket();vm.runInContext('market()',context);const home=view.innerHTML,at=mark=>home.indexOf(mark);
 const order=['<h2>الأقسام','sq-used','سوق الجديد</h2>','متاجر الشطرة','لبيتك وعائلتك</span></h2>','id="homeFeed"'].map(at);
 assert.ok(order.every((n,i)=>n>(order[i-1]??-1)),order.join());
 assert.doesNotMatch(home,/أقسام المستعمل|من المستعمل<|usedCategory|used-category-|data-kind="used"/);
 const rows=home.split('<section class="figma-section azure-categories').slice(1).map(x=>x.split('</section>')[0]);
 assert.deepEqual(rows.map(row=>[...row.matchAll(/class="category-card[^"]*" data-a="newCategory"/g)].length),[9,4]);
 assert.doesNotMatch(code('usedPage'),/used-kinds|USED_KINDS|USED_EXTRA_SECTIONS|customSections/);
});
test('no button asks for an action that is gone',()=>{
 for(const file of ['index.html','azure-storefront.js','marketplace.js','market-drawer.js','figma-ui.js'])assert.doesNotMatch(readFileSync(file,'utf8'),/newMarket|usedCategory\b|matTab/,file);
});
test("a shop's used item stays out of «سوق الجديد», and in its own section it comes under the new ones",()=>{
 const home=mixedMarket();vm.runInContext('market()',home.context);assert.match(home.view.innerHTML,/\[fresh\]/);assert.doesNotMatch(home.view.innerHTML,/\[worn\]/);
 const section=mixedMarket('catalog','الأزياء والإكسسوارات');section.context.filt.condition='all';
 const shown=()=>{vm.runInContext('market()',section.context);return section.view.innerHTML};
 assert.match(shown(),/\[fresh\].*مستعمل من المتاجر<\/h2>.*\[worn\]/);assert.match(shown(),/2 مادة/);assert.doesNotMatch(shown(),/kind-mark/);
 section.context.filt.condition='new';assert.doesNotMatch(shown(),/\[worn\]|مستعمل/);assert.match(shown(),/kind-mark" data-kind="new">جديد/);
 section.context.filt.condition='all';section.context.D.p=section.context.D.p.filter(p=>p.id==='worn');
 assert.match(shown(),/\[worn\]/);assert.doesNotMatch(shown(),/rm-empty|لا توجد مواد/);
});
test('the used market holds what people post from home, never a product of a shop',()=>{
 const context={D:{used:[{id:'old',status:'active',created_at:'2026-12-01'},{id:'gone',status:'sold'},{id:'late',status:'active',created_at:'2026-12-20'}]},publicMarketplace(){throw new Error('shops are not asked')},usedLive:l=>l.status==='active'};
 vm.createContext(context);vm.runInContext(html.match(/const usedTime=.*/)[0]+code('usedAll'),context);
 assert.deepEqual([...vm.runInContext('usedAll()',context)].map(l=>l.id),['late','old']);
 assert.doesNotMatch(html,/usedFromStores|ومتاجرها|\['used','سوق المستعمل'\]/);assert.doesNotMatch(readFileSync('azure-storefront.js','utf8'),/ومتاجرها/);
});
test("on the stores page a shop's used item is found in the used section of its own group",()=>{
 const {context}=mixedMarket();
 const has=(cat,section)=>vm.runInContext('usedStoreIn('+JSON.stringify(cat)+','+JSON.stringify(section)+')',context);
 for(const [cat,section] of [['أحذية','clothing'],['أثاث','furniture'],['تلفزيونات','electronics'],['مستلزمات أطفال','kids'],['إطارات وبطاريات','parts'],['رياضة','hobbies']])assert.equal(has(cat,section),true,cat);
 assert.equal(has('أحذية','kids'),false);assert.equal(has('دراجات كهربائية','hobbies'),false);
});
// A section a seller typed, and the administration did not add, is named to nobody but the seller and the administration.
const typedRules=html.slice(html.indexOf('const approvedSection='),html.indexOf("const CATS=['مواد غذائية'"));
function typedMarket(tab,cat,own=null){
 const page=mixedMarket(tab,cat);vm.runInContext('var ownStore=null;'+typedRules,page.context);
 Object.assign(page.context,{ownStore:own});
 page.context.D.catalog=[{id:'1',name:'ملابس',active:true},{id:'2',name:'مسابح',active:true},{id:'3',name:'أقلام',active:false}];
 const p=(id,cat,condition='new')=>({id,mid:'a',cat,active:true,condition,price:5,img:''});
 page.context.D.p=[p('shirt','ملابس'),p('beads','مسابح'),p('horn','دراجات'),p('plug','للدراجات الكهربائيه','used'),p('pen','أقلام')];
 vm.runInContext('hideTypedSections()',page.context);return page;
}
test('customers never read a section name that is not on the list, and its products stay in the market',()=>{
 const {context,view}=typedMarket();
 assert.deepEqual([...context.D.p].map(p=>p.cat),['ملابس','مسابح','أخرى','أخرى','أخرى']);
 vm.runInContext('market()',context);assert.doesNotMatch(view.innerHTML,/دراجات|أقلام/);for(const id of ['shirt','beads','horn','pen'])assert.match(view.innerHTML,new RegExp('\\['+id+'\\]'));
 assert.match(view.innerHTML,/data-v="مسابح"/,'a main section the administration added keeps its own button');
 assert.deepEqual(JSON.parse(vm.runInContext("JSON.stringify(customSections().map(c=>c.name))",context)),['مسابح']);
});
test('an old link with such a name opens the sections page instead',()=>{
 const {context,view}=typedMarket('catalog','للدراجات الكهربائيه');vm.runInContext('market()',context);
 assert.match(view.innerHTML,/directory-categories/);assert.doesNotMatch(view.innerHTML,/للدراجات/);
});
test('the seller keeps the name they typed in their own products, so saving a product never changes it, and no button carries it',()=>{
 const {context,view}=typedMarket('market','all',{id:'a'});assert.equal(context.D.p[2].cat,'دراجات');
 vm.runInContext('market()',context);assert.doesNotMatch(view.innerHTML,/data-v="دراجات"/);
});
test('before the list of sections has loaded nothing is renamed',()=>{
 const {context}=typedMarket();context.D.catalog=[];context.D.p=[{id:'x',mid:'a',cat:'دراجات'}];vm.runInContext('hideTypedSections()',context);assert.equal(context.D.p[0].cat,'دراجات');
 assert.equal(html.match(/hideTypedSections\(\);/g).length,2,'both ways of loading the market use it');
});
test('neighbouring stores never wear the same blue, also where the moving row meets its own start',()=>{
 const {context}=ui();
 for(const count of [1,2,5,6,7,13,16]){
  context.list=Array.from({length:count},(_,i)=>({id:'s'+i,name:'متجر '+i}));
  const blues=[...vm.runInContext('storeCircles(list)',context).matchAll(/data-blue="(\d)"/g)].map(m=>m[1]);
  assert.equal(blues.length,count);if(count>1)blues.forEach((blue,i)=>assert.notEqual(blue,blues[(i+1)%count],count+' stores'));
 }
 const css=readFileSync('market-frames.css','utf8');for(const n of [1,2,3,4,5])assert.match(css,new RegExp('\\.sq-store\\[data-blue="'+n+'"\\]'));
});
