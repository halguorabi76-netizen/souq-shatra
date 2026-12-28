// A product whose quantity is 0 is hidden from customers. The seller always hears it: under the box, on saving, and on the product's own card.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {renderAdminWorkspace} from '../admin-workspace.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const page=read('index.html'),part=(from,to)=>page.slice(page.indexOf(from),page.indexOf(to,page.indexOf(from)));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function note(value,{auto,many=false}={}){
 const box={classes:new Set(),classList:{toggle(c,on){on?box.classes.add(c):box.classes.delete(c)}},textContent:''},field={value,dataset:auto?{new:auto}:{}};
 const c=vm.createContext({$:s=>s==='#stockNote'?box:field,productEditor:{hasVariants:()=>many}});
 vm.runInContext(part('function stockNote(){','// Saving with none')+';stockNote()',c);return {text:box.textContent,red:box.classes.has('is-hidden-product')};
}
test('the words under the quantity say when the product will be hidden, and that a number was filled in for him',()=>{
 assert.deepEqual(note('0'),{text:'بهذه الكمية لن يظهر المنتج للزبائن.',red:true});
 assert.match(note('1',{auto:'1'}).text,/تبدأ بقطعة واحدة/);assert.equal(note('1',{auto:'1'}).red,false);
 assert.doesNotMatch(note('5',{auto:'1'}).text,/تبدأ بقطعة/);assert.equal(note('').red,false);
 assert.match(note('0',{many:true}).text,/النسخ كلها صفر/);assert.equal(note('0',{many:true}).red,true);
});

function ask(many,type){
 const toasts=[];let watch,html='';
 const el=()=>({onclick:null,focus(){},value:''}),ok=el(),no=el(),input=many?null:el();
 const box={isConnected:true,remove(){this.isConnected=false;watch?.()},querySelector:s=>s==='input'?input:s==='.confirm-ok'?ok:no};
 const c=vm.createContext({centerBox:(t,h)=>{html=h;return box},toast:t=>toasts.push(t),document:{body:{}},$:()=>null,Promise,Number,
  MutationObserver:class{constructor(f){this.f=f}observe(){watch=()=>this.f()}disconnect(){watch=null}}});
 vm.runInContext(part('function askZeroStock(','// The section box: existing sections'),c);
 const answer=c.askZeroStock(many);type?.({ok,no,input,box});return {answer,toasts,html:()=>html};
}
test('saving with none asks for the number; sold out is still an answer, and closing saves nothing',async()=>{
 assert.equal(await ask(false,x=>{x.input.value='7';x.ok.onclick()}).answer,7);
 assert.equal(await ask(false,x=>x.no.onclick()).answer,0);
 assert.equal(await ask(false,x=>x.box.remove()).answer,null);
 assert.equal(await ask(true,x=>x.ok.onclick()).answer,null);
 const empty=ask(false,x=>{x.input.value='';x.ok.onclick();x.input.value='0';x.ok.onclick();x.input.value='1.5';x.ok.onclick()});
 assert.equal(empty.toasts.length,3);assert.match(empty.html(),/نفد عندي، احفظه مخفيا/);assert.doesNotMatch(empty.html(),/placeholder/);
});
test('the question comes before anything is sent, and only for a published product',()=>{
 const save=part('async function saveProduct(){','\n}\n'),at=save.indexOf('await askZeroStock(');
 assert.ok(at>0&&at<save.indexOf('uploadProductImage(')&&at<save.indexOf("db.rpc('save_product_bundle'"));
 assert.match(save,/if\(stock===0&&\$\('#factive'\)\.value==='true'\)/);assert.match(save,/answer===null\|\|cur!==draft\)return/);
});
test('every new product and every new option starts with one piece; an edit keeps the real number',()=>{
 const editor=read('product-editor.js');assert.match(editor,/s\.rows\.push\(fresh\(1\)\)/);assert.doesNotMatch(editor,/fresh\(0\)/);for(const f of ['index.html','admin-app.js'])assert.match(read(f),/'الكمية الموجودة عندك \*',p\?\.stock\?\?1,/);assert.doesNotMatch(page,/last\.stock/);assert.match(editor,/!v\.archived&&v\.stock===''\)throw Error\('اكتب كمية كل نسخة/);
});
test('what is read after saving does not promise that customers see it',()=>{
 const c={window:{},setTimeout,clearTimeout};vm.runInNewContext(read('product-help.js'),c);const {saved}=c.window.SouqProductHelp;
 assert.match(saved({active:true,stock:0,review_status:'approved'},false),/مخفي عن الزبائن/);assert.equal(saved({active:true,stock:3,review_status:'approved'},false),'نُشر منتجك');
});

function seller(products){
 const view={innerHTML:''},events={},toasts=[],saved=[];let sheet='';const count={value:'',focus(){},select(){}},limit={value:'5'};
 const document={body:{append(){},dataset:{},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}}},createElement:()=>({dataset:{},classList:{add(){},toggle(){}},setAttribute(){},append(){}}),getElementById:()=>null,querySelector:s=>s==='#view'?view:s==='#swStockCount'?count:s==='#swThreshold'?limit:s==='.app'?{append(){}}:null,querySelectorAll:()=>[],addEventListener(t,f){(events[t]||=[]).push(f)}};
 const c={window:{},document,structuredClone,createSellerRecords:()=>({load:async()=>{},names:()=>[],actions:{},render:()=>'',reset(){}})};
 vm.runInNewContext(read('catalog-filter.js'),c);vm.runInNewContext(read('marketplace.js'),c);
 vm.runInNewContext(read('seller-workspace.js').replace(/^import .*;$/gm,'').replace(/export /g,'')+';window.create=createSellerWorkspace;',c);
 const data={m:[{id:'one',name:'متجر',ok:true}],o:[],p:products},g={mode:'seller',data,store:data.m[0],canSell:true,dataReady:true};let tab='account',last;
 const db={from:()=>({update:row=>{last=row;const q={eq:(k,v)=>{if(k==='id')saved.push([v,row.stock]),Object.assign(data.p.find(p=>p.id===v),{stock:row.stock});return q},select:()=>q,single:()=>({})};return q}})};
 const w=c.window.create({get:()=>g,esc,fmt:String,thumb:()=>'',status:['جديد','قيد التجهيز','خرج','سُلم','ملغي'],when:String,publicStore(){},db,check:x=>x,refresh:async()=>{},close(){},toast:t=>toasts.push(t),sheet:h=>sheet=h,head:t=>t,run:f=>f(),tab:v=>{tab=v},render(){}});
 const press=(s,v)=>Promise.all((events.click||[]).map(f=>f({target:{closest:q=>q==='[data-s]'?{dataset:{s,v},disabled:false}:null},preventDefault(){}})));
 return {draw:t=>{w.render(t);return view.innerHTML},press,toasts,saved,count,sheet:()=>sheet};
}
const item=(id,stock,o={})=>({id,mid:'one',name:'منتج '+id,cat:'أخرى',price:5000,stock,threshold:1,active:true,blocked:false,review_status:'approved',attributes:{},variants:[],...o});
test("the seller's page counts the hidden ones, marks each card, and the number is typed from there",async()=>{
 const s=seller([item('a',0),item('b',0),item('c',9),item('d',0,{active:false})]);
 for(const tab of ['account','listings'])assert.match(s.draw(tab),/منتجان لا يراهما الزبائن/,tab);
 const html=s.draw('listings');assert.equal((html.match(/مخفي: الكمية صفر/g)||[]).length,2);
 assert.match(html,/class="sw-fill-stock" data-s="stockEdit" data-v="a"/);assert.doesNotMatch(html,/data-s="stockEdit" data-v="(c|d)"/);
 await s.press('stockEdit','a');assert.match(s.sheet(),/كم قطعة عندك الآن/);assert.match(s.sheet(),/id="swStockCount"[^>]*value=""/);
 s.count.value='4';await s.press('saveStock','a');await new Promise(r=>setTimeout(r,5));
 assert.deepEqual(s.saved,[['a',4]]);assert.match(s.toasts.at(-1),/عاد المنتج ظاهرا للزبائن/);assert.match(s.draw('listings'),/منتج واحد لا يراه الزبائن/);
 s.count.value='0';await s.press('saveStock','c');await new Promise(r=>setTimeout(r,5));assert.match(s.toasts.at(-1),/مخفي عن الزبائن/);
});
test('nothing is said when every product can be bought',()=>{const s=seller([item('c',9)]);assert.doesNotMatch(s.draw('listings')+s.draw('account'),/لا يراه|مخفي: الكمية صفر/)});
test("the administration's list does not call a hidden product published",()=>{
 const p=item('a',0,{review_status:'approved'}),draw=rows=>renderAdminWorkspace({data:{people:[],m:[{id:'one',name:'متجر',ok:true}],p:rows,o:[],drivers:[],driverProfiles:[]},esc,fmt:String,when:String,sid:()=>'#1',status:['جديد'],storeName:()=>'متجر',payments:[],settings:{},used:{settings:{},list:[]},state:{tab:'products',search:'',filter:'all',detail:null}});
 assert.match(draw([p]),/مخفي: الكمية صفر/);assert.doesNotMatch(draw([p]),/>منشور</);assert.match(draw([{...p,stock:3}]),/>منشور</);
});
