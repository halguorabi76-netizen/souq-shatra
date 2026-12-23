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
test('a tile opens its section or subsection, and names are escaped',()=>{
 const out=rooms.tiles([{name:'تمور',under:['تمور محشوة']},{name:'<b>',parent:'ملابس',leaf:'id-1'}],esc);
 assert.match(out,/data-a="openSection" data-v="تمور"/);assert.match(out,/data-v="ملابس\|id-1"/);assert.doesNotMatch(out,/<b><b>/);
});
test('every section keeps its place: real products first, subsections fill the row until four products fill it alone',()=>{
 assert.match(html,/const FULL_ROW=4;/);assert.match(html,/rooms=dataReady\?sectionRooms\(products,cards\):\[\]/);assert.doesNotMatch(html,/ROOMS_UNTIL/);
 const g={name:'أجهزة',art:'',entries:[{name:'أجهزة'}],floor:1};
 for(const row of ['','<i>x</i>']){const out=rooms.room({...g,row},esc);assert.match(out,/الكل ‹<\/button>/);assert.match(out,/<h2>/);assert.equal(out.includes('rm-tiles'),!row)}
 const pairs=rooms.fill([{name:'تمور'},{name:'ملابس'},{name:'x',art:'<i></i>',action:'usedCategory',value:'v"'}],esc);assert.equal(pairs.match(/rm-pair/g).length,2);assert.match(pairs,/data-a="usedCategory" data-v="v&#34;"/);
 assert.match(html,/openSection:v=>/);assert.match(html,/storeSection:v=>/);
});
test('an opened empty section says that it is empty and invites people to sell; a search or a price filter keeps the plain message',()=>{
 assert.match(rooms.empty({symbol:'تمور',title:'هذا القسم فارغ حاليًا',note:'x',button:{action:'usedSell',label:'بِع غرضك'}},esc),/data-a="usedSell"/);
 assert.match(html,/!q&&cat!=='all'&&!l\.length&&filt\.min===''&&filt\.max===''/);
 assert.match(html,/لا توجد مواد مطابقة متوفرة حاليًا\./);
});
