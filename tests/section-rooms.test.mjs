import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {CATALOG_SEEDS} from '../category-seeds.js';
const context={window:{}};vm.runInNewContext(readFileSync(new URL('../section-rooms.js',import.meta.url),'utf8'),context);
const rooms=context.window.SouqRooms,html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
test('every main section has its own drawing, and a subsection without one wears its section\'s',()=>{
 const fallback=rooms.icon('قسم غير معروف');
 for(const {name} of CATALOG_SEEDS.filter(c=>!c.parent_id&&c.name!=='أخرى'))assert.notEqual(rooms.icon(name),fallback,name);
 assert.equal(rooms.icon('غسالات','أجهزة كهربائية'),rooms.icon('أجهزة كهربائية'));
});
const home=html.slice(html.indexOf("'<section class=\"figma-section azure-categories\"><div class=\"section-title\"><div><h2>الأقسام"),html.indexOf('startHomeFeed(products,cards);'));
test('the home page keeps each thing in its own place: sections, used, new, stores, then the same sections again',()=>{
 const places=['<h2>الأقسام','homeUsedBlock()','سوق الجديد','متاجر الشطرة','sectionPicks()','id="homeFeed"'].map(mark=>home.indexOf(mark));
 assert.ok(places.every((at,i)=>at>(places[i-1]??-1)),places.join());
 assert.doesNotMatch(html,/sectionRooms|rowWith|allSections|usedSections|rm-tile|rm-kind/);
});
test('«سوق الجديد» shows new products only, the discounted ones first',()=>{
 const line=html.match(/ const fresh=l\.filter.*slice\(0,12\);/)[0],pick=(l,window)=>new Function('l','window',line+'return pick')(l,window);
 const window={SouqCatalog:{productType:p=>({condition:p.used?'used':'new'})}};
 const out=pick([{id:1,price:5},{id:2,price:5,used:1,compare_at_price:9},{id:3,price:5,compare_at_price:9},{id:4,price:5}],window);
 assert.deepEqual(out.map(p=>p.id),[3,1,4]);assert.match(home,/data-a="newMarket"/);assert.match(html,/newMarket:\(\)=>\{marketSection\('materials'\);matTab='new'/);
});
test('the sections under the stores are the eight at the top, each once, with the same photos',()=>{
 const groups=new Function(html.slice(html.indexOf('const PREVIEW_GROUPS=['),html.indexOf('];',html.indexOf('const PREVIEW_GROUPS=['))+2)+'return PREVIEW_GROUPS')().map(g=>g[0]);
 const picks=new Function(html.match(/const SECTION_PICKS=.*;/)[0]+'return SECTION_PICKS')();
 assert.deepEqual(picks.flatMap(p=>p[1]).sort(),[...groups].sort());assert.match(html,/sectionPicks=.*groupCard\(name,PREVIEW_GROUPS\.findIndex/);assert.match(html,/previewGroupCards=.*groupCard\(name,i\)/);
});
test('an opened empty section says that it is empty and invites people to sell; a search or a price filter keeps the plain message',()=>{
 assert.match(rooms.empty({symbol:'تمور',title:'هذا القسم فارغ حاليًا',note:'x',button:{action:'usedSell',label:'بِع غرضك'}},esc),/data-a="usedSell"/);
 assert.match(html,/!q&&cat!=='all'&&!l\.length&&filt\.min===''&&filt\.max===''/);
 assert.match(html,/لا توجد مواد مطابقة متوفرة حاليًا\./);
});
