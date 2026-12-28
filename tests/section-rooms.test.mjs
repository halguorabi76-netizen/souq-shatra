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
test('no drawn tiles stand in the place of products and stores',()=>assert.doesNotMatch(html,/sectionRooms|rowWith|allSections|usedSections|rm-tile|rm-kind/));
test('«سوق الجديد» shows the discounted products first, and «الكل» opens the new sections',()=>{
 const line=html.match(/ const cheaper=.*slice\(0,12\);/)[0],pick=new Function('l',line+'return pick');
 assert.deepEqual(pick([{id:1,price:5},{id:3,price:5,compare_at_price:9},{id:4,price:5}]).map(p=>p.id),[3,1,4]);
 assert.match(html,/سوق الجديد<\/h2><p>[^<]*<\/p><\/div><button data-a="marketSection" data-v="materials">/);
});
test('offers and suggestions leave out used items, which carry their mark where they do show',()=>{
 assert.match(html,/discounted\(p\)&&!isUsed\(p\)/);assert.match(html,/startHomeFeed\(fresh,cards\)/);
 assert.match(readFileSync(new URL('../figma-ui.js',import.meta.url),'utf8'),/condition==='used'\?'<em class="used-tag">مستعمل/);
});
test('an opened empty section says that it is empty and invites people to sell; a search or a price filter keeps the plain message',()=>{
 assert.match(rooms.empty({symbol:'تمور',title:'هذا القسم فارغ حاليًا',note:'x',button:{action:'usedSell',label:'بِع غرضك'}},esc),/data-a="usedSell"/);
 assert.match(html,/!q&&cat!=='all'&&!l\.length&&!shopUsed\.length&&filt\.min===''&&filt\.max===''/);
 assert.match(html,/لا توجد مواد مطابقة متوفرة حاليًا\./);
});
