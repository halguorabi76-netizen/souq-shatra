import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
// Everything a page loads: its own tags, the modules they import and the pictures they name.
function loads(page) {
  const seen = new Set();
  const visit = ref => {
    const name = ref.replace(/^\.\//, ''), path = name.split('?')[0];
    if (!path || seen.has(name) || /^(?:https?:|data:|%23)/.test(ref) || ref.includes('${')) return;
    seen.add(name);
    if (/\.(?:js|css)$/.test(path) && !path.startsWith('vendor/')) scan(read(path), path);
  };
  const scan = (text, path) => {
    const patterns = path.endsWith('.css') ? [/url\(["']?([^"')]+)["']?\)/g]
      : [/\bfrom\s*["'](\.\/[^"']+)["']/g, /\bimport\(\s*["'](\.\/[^"']+)["']/g, /["'`](icons\/[\w.-]+)["'`]/g, /["'](\.?\/?vendor\/leaflet[^"']+)["']/g];
    if (path.endsWith('.html')) patterns.push(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"#]+)"/g);
    for (const pattern of patterns) for (const m of text.matchAll(pattern)) visit(m[1]);
  };
  scan(read(page), page);
  return seen;
}
const list = name => [...read('sw.js').match(new RegExp('const ' + name + ' ?= ?\\[([^\\n]*)\\];'))[1].matchAll(/'\.\/([^']*)'/g)].map(m => m[1]);
const saved = [...list('CORE'), ...list('FIGMA_CORE')];
test('a phone saves exactly what the market loads: nothing missing, nothing for the admin, the preview or an old version', () => {
  // The three large city photos belong to an old banner and load only if it shows; the manifest is saved without its number.
  const needed = [...loads('index.html')].filter(f => !f.endsWith('.jpeg')).map(f => f.replace(/^(manifest\.webmanifest)\?.*/, '$1'));
  assert.deepEqual(needed.filter(f => !saved.includes(f)), []);
  assert.deepEqual(saved.filter(f => !needed.includes(f) && f !== 'index.html'), []);
  assert.equal(new Set(saved).size, saved.length);
  for (const f of saved) assert.ok(existsSync(new URL(f.split('?')[0], root)), f);
});
test('the administration keeps its own files, apart from the market list', () => {
  const needed = [...loads('admin.html')].filter(f => !f.endsWith('.jpeg') && !saved.includes(f)), admin = list('ADMIN_CORE');
  assert.deepEqual(needed.filter(f => !admin.includes(f)), []);
  assert.deepEqual(admin.filter(f => !needed.includes(f)), []);
});
test('no picture in the first download is heavier than 60 KB', () => {
  for (const f of saved.filter(f => f.startsWith('icons/'))) assert.ok(statSync(new URL(f, root)).size < 60000, f);
});
