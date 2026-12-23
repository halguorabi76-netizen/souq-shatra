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
test('sections stand in for the empty rows only once the data has loaded, and step back as products arrive',()=>{
 assert.match(html,/rooms=dataReady&&products\.length<ROOMS_UNTIL\?sectionRooms\(\):\[\]/);
 assert.match(html,/openSection:v=>/);assert.match(html,/storeSection:v=>/);
});
test('an opened empty section says that it is empty and invites people to sell; a search or a price filter keeps the plain message',()=>{
 assert.match(rooms.empty({symbol:'تمور',title:'هذا القسم فارغ حاليًا',note:'x',button:{action:'usedSell',label:'بِع غرضك'}},esc),/data-a="usedSell"/);
 assert.match(html,/!q&&cat!=='all'&&!l\.length&&filt\.min===''&&filt\.max===''/);
 assert.match(html,/لا توجد مواد مطابقة متوفرة حاليًا\./);
});
