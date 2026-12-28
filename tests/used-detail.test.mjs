import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {photoCount,photoGallery,mountPhotoGallery,usedDetail} from '../used-detail.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=n=>n+' د.ع',image=p=>'https://img.invalid/'+p;
const item={id:'x',title:'غرض <b>',description:'وصف',price:5000,image_paths:['1.jpg','2.jpg','3.jpg'],details:{negotiable:true}};

test('the spoken counter says which photo is on screen and out of how many',()=>{
 assert.equal(photoCount(0,3),'الصورة الأولى من أصل 3');assert.equal(photoCount(1,3),'الصورة الثانية من أصل 3');assert.equal(photoCount(2,3),'الصورة الثالثة من أصل 3');
 assert.equal(photoCount(11,12),'الصورة 12 من أصل 12');
});
test('photos sit in one sideways gallery; no small photos under it, and a single photo has no counter',()=>{
 const html=usedDetail(item,{esc,fmt,image});
 assert.equal((html.match(/class="used-gallery"/g)||[]).length,1);assert.equal((html.match(/<img /g)||[]).length,3);assert.doesNotMatch(html+read('used-market.css'),/used-thumbs|data-used-shot/);
 assert.match(html,/used-gallery-count[^>]*><bdi dir="ltr" aria-hidden="true">1\/3<\/bdi><i>الصورة الأولى من أصل 3</);assert.match(html,/5000 د\.ع/);assert.match(html,/قابل للتفاوض/);assert.doesNotMatch(html,/غرض <b>/);
 assert.doesNotMatch(photoGallery(['a'],'t',esc),/used-gallery-count/);assert.equal(photoGallery([],'t',esc),'');
});
test('swiping moves the counter, with the negative positions of right-to-left pages',()=>{
 const on={};mountPhotoGallery({addEventListener:(type,fn)=>{on[type]=fn}});
 const label={innerHTML:'',dataset:{shot:'0'}};
 const root={querySelector:()=>label};
 const gallery={classList:{contains:c=>c==='used-gallery'},clientWidth:358,scrollLeft:0,querySelectorAll:()=>[1,2,3],closest:()=>root};
 for(const [left,text] of [[-366,'2/3'],[-732,'3/3'],[0,'1/3'],[366,'2/3']]){
  gallery.scrollLeft=left;on.scroll({target:gallery});assert.ok(label.innerHTML.includes('>'+text+'</bdi>'));
 }
});
test('with a mouse, a click on the photo brings the next one and goes round; on a phone a tap does nothing',t=>{
 const on={},moves=[];mountPhotoGallery({addEventListener:(type,fn)=>{on[type]=fn}});
 const label={dataset:{shot:'0'}},shots=[0,1,2].map(i=>({getBoundingClientRect:()=>({left:-i*366})})),root={querySelector:s=>s==='.used-gallery'?gallery:label};
 const gallery={querySelectorAll:()=>shots,getBoundingClientRect:()=>({left:0}),scrollBy:o=>moves.push(o.left),closest:()=>root},target={closest:()=>gallery};
 const before=globalThis.matchMedia;t.after(()=>{globalThis.matchMedia=before});
 globalThis.matchMedia=()=>({matches:false});on.click({target});assert.deepEqual(moves,[]);
 globalThis.matchMedia=()=>({matches:true});on.click({target});label.dataset.shot='2';on.click({target});assert.deepEqual(moves.map(Math.abs),[366,0]);
});
test('the storefront and the administration draw the item with the same page, and only the tail differs',()=>{
 const shop=read('index.html'),admin=read('admin-app.js'),version=/from "(\.\/used-detail\.js\?v=\d+)"/;
 assert.equal(shop.match(version)[1],admin.match(version)[1]);assert.ok(read('sw.js').includes(shop.match(version)[1]));
 const sheet=admin.slice(admin.indexOf('reviewUsedOpen:'),admin.indexOf('usedAdminBargain:'));
 assert.match(sheet,/usedDetail\(l,/);assert.match(sheet,/reviewBar\('used',l\.id/);assert.doesNotMatch(sheet,/usedDirect|chatButton|reportUsed/);
 assert.match(shop.slice(shop.indexOf('function usedOpenSheet('),shop.indexOf('var usedPhotos=')),/usedDetail\(l,[\s\S]*usedDirect/);
 assert.match(read('admin.html'),/used-market\.css\?v=\d+[\s\S]*admin-indigo\.css/);
});
test('a product waiting for a decision shows its waiting edit, all its photos and the three decisions, never a basket button',()=>{
 const admin=read('admin-app.js'),part=(a,b)=>admin.slice(admin.indexOf(a),admin.indexOf(b));
 const make=new Function('db','checksAdmin',part('function productAfterReview(','function productDetailBody(')+';return {productAfterReview,productPhotos}');
 const db={storage:{from:()=>({getPublicUrl:p=>({data:{publicUrl:image(p)}})})}};
 const {productAfterReview,productPhotos}=make(db,{variant_photos:[{product_id:'p',image_path:'held.jpg'},{product_id:'other',image_path:'no.jpg'}]});
 const p={id:'p',name:'قديم',price:1000,desc:'و',cat:'أخرى',compare_at_price:1500,img:image('old.jpg'),variants:[{img:image('v.jpg')},{img:image('gone.jpg'),archived:true}],pending_changes:{name:'جديد',price:900,compare_at_price:null,image_path:'new.jpg'}};
 const after=productAfterReview(p);assert.deepEqual([after.name,after.price,after.compare_at_price,after.desc,after.img],['جديد',900,null,'و',image('new.jpg')]);
 assert.deepEqual(productPhotos(after),[image('new.jpg'),image('v.jpg'),image('held.jpg')]);assert.equal(productAfterReview({...p,pending_changes:null}).name,'قديم');
 const body=part('function productDetailBody(','function psheet(');assert.match(body,/reviewBar\('product'/);assert.doesNotMatch(body,/data-a="add"|data-a="pq"/);
 for(const d of ['approve','reject','hold'])assert.ok(part('function reviewBar(','function productAfterReview(').includes(`b('${d}'`));
});
test('the message button carries the site\'s small outline message icon, never an icon that does not exist',()=>{
 const shop=read('index.html'),button=shop.match(/const chatButton=.*/)[0];
 assert.match(button,/flowIcon\('chat'\)/);assert.match(read('figma-ui.js'),/\n\s*chat:'<path/);assert.match(shop,/\.chat-open svg\{flex:none;width:18px;height:18px\}/);
 // authIcon draws a person when it does not know the name, and gives no size.
 const drawn=shop.slice(shop.indexOf('function authIcon('),shop.indexOf('function authField('));
 for(const [,name] of shop.matchAll(/authIcon\('(\w+)'\)/g))assert.ok(drawn.includes(name+":'"),'authIcon has no drawing for '+name);
});
test('the item page shows no publishing or ending time; the seller still sees the days left in his own list',()=>{
 const shop=read('index.html'),admin=read('admin-app.js'),page=shop.slice(shop.indexOf('function usedOpenSheet('),shop.indexOf('var usedPhotos='));
 assert.match(page,/chips=\[usedZone\(l\.zone_id\)\]/);assert.doesNotMatch(page,/usedAgo|usedDaysLeft/);
 assert.doesNotMatch(admin.slice(admin.indexOf('reviewUsedOpen:'),admin.indexOf('usedAdminBargain:')),/created_at/);
 assert.match(shop.slice(shop.indexOf('function usedMine('),shop.indexOf('function usedOpenSheet(')),/ينتهي بعد/);
});
