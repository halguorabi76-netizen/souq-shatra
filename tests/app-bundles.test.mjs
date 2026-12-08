import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('the store app keeps every storefront file it loads and the build checks it',()=>{
 const build=read('scripts/build.mjs'),excluded=build.match(/const APP_EXCLUDED=\[([^\]]*)\]/)[1];
 for(const file of ['azure-storefront.js','azure-bloom.js','tech-azure.css','preview-lab.css','preview-promotion.js','preview-promotion.css'])assert.doesNotMatch(excluded,new RegExp(file.replace('.','\\.')),file);
 assert.match(build,/await checkBundle\('www',\['index.html','catalog.html'\]\)/);
 assert.match(build,/for\(const page of \['index.html','catalog.html'\]\)/);
});
test('the administration is a separate app with its own id and no storefront entry',()=>{
 const main=JSON.parse(read('capacitor.config.json')),admin=JSON.parse(read('apps/admin/capacitor.config.json'));
 assert.notEqual(admin.appId,main.appId);assert.equal(admin.appId,'iq.shatra.souq.admin');
 const build=read('scripts/build.mjs');assert.match(build,/location\.replace\("admin\.html"\)/);assert.match(build,/await checkBundle\(ADMIN_WWW/);
 const manifest=JSON.parse(read('admin-manifest.webmanifest'));assert.equal(manifest.scope,'./admin.html');assert.doesNotMatch(manifest.description,/معاينة/);
});
test('the preview site has its own offline cache entry and never replaces the market page',()=>{
 assert.match(read('sw.js'),/\/preview\\\/\(\?:index\\\.html\)\?\$\/\.test\(path\)\?'\.\/preview\/'/);
});

import {readFileSync as __rf} from 'node:fs';
test('WhatsApp sign-in shows a please-wait message when the customer returns', () => {
  const html = __rf(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /function waWaiting\(\)/);
  assert.match(html, /رجاءً انتظر/);
  assert.match(html, /visibilitychange',\(\)=>\{if\(document\.visibilityState==='visible'&&waRequest\)\{waWaiting\(\)/);
});
