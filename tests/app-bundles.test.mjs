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
 const manifest=JSON.parse(read('admin-manifest.webmanifest'));assert.equal(manifest.scope,'./admin');assert.doesNotMatch(manifest.description,/معاينة/);
});
test('the preview site has its own offline cache entry and never replaces the market page',()=>{
 assert.match(read('sw.js'),/\/preview\\\/\(\?:index\\\.html\)\?\$\/\.test\(path\)\?'\.\/preview\/'/);
});

test('WhatsApp sign-in shows a please-wait message on the site when the customer returns', () => {
  const html = read('index.html');
  assert.match(html, /function waWaiting\(\)/);
  assert.match(html, /رجاءً انتظر قليلًا/);
  assert.match(html, /visibilitychange',\(\)=>\{if\(document\.visibilityState==='visible'&&waRequest\)\{waWaiting\(\)/);
});

test('the administration installs as its own app on both site addresses, with its own icon', async () => {
  const {existsSync} = await import('node:fs');
  const manifest = JSON.parse(read('admin-manifest.webmanifest')), main = JSON.parse(read('manifest.webmanifest'));
  // GitHub Pages opens admin.html; Cloudflare moves it to /admin. Both must sit inside the app's own range.
  for (const [base, page] of [['https://a.test/souq-shatra/', 'admin.html'], ['https://b.test/', 'admin.html'], ['https://b.test/', 'admin']]) {
    const scope = new URL(manifest.scope, base).pathname;
    assert.ok(new URL(page, base).pathname.startsWith(scope), base + page);
    assert.ok(new URL(manifest.start_url, base).pathname.startsWith(scope), 'start ' + base);
    assert.ok(!new URL('./', base).pathname.startsWith(scope), 'the market stays outside');
  }
  assert.equal(manifest.id, './admin.html');
  assert.deepEqual([main.id, main.start_url, main.scope], ['./', './', './']);
  assert.ok(manifest.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'));
  for (const icon of manifest.icons) {
    const file = new URL('../' + icon.src, import.meta.url);
    assert.ok(existsSync(file), icon.src);
    assert.equal(readFileSync(file).readUInt32BE(16) + 'x' + readFileSync(file).readUInt32BE(20), icon.sizes);
    assert.ok(!main.icons.some(m => m.src === icon.src), 'the two apps can be told apart');
  }
  const link = read('admin.html').match(/href="(admin-manifest\.webmanifest\?v=\d+)"/)[1];
  assert.ok(read('sw.js').includes(`'./${link}'`), 'the saved copy is the one the page asks for');
});
test('offline, the administration address never opens the market page or replaces it', async () => {
  const vm = await import('node:vm'), handlers = {}, saved = new Map();
  let online = true;
  const cache = {put: async (key, response) => saved.set(key, response)};
  const context = vm.createContext({URL, AbortController, setTimeout, clearTimeout, Map,
    Request: class { constructor(url) { this.url = String(url); } },
    Response: class { static error() { return 'error'; } },
    fetch: async request => { if (!online) throw new Error('offline'); return {ok: true, page: request.url, clone() { return this; }}; },
    caches: {open: async () => cache, match: async key => saved.get(key)},
    self: {location: {origin: 'https://b.test'}, addEventListener: (type, fn) => { handlers[type] = fn; }}});
  vm.runInContext(read('sw.js'), context);
  const visit = async path => { let answer; handlers.fetch({request: {method: 'GET', mode: 'navigate', url: 'https://b.test' + path}, respondWith: p => { answer = p; }}); return (await answer).page; };
  await visit('/'); await visit('/admin?v=154');
  online = false;
  assert.equal(await visit('/'), 'https://b.test/');
  for (const path of ['/admin', '/admin.html', '/admin?v=154']) assert.equal(await visit(path), 'https://b.test/admin?v=154');
});
