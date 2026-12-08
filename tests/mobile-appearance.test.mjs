import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

// preview.html is light only (see admin-hub.test.mjs).
for (const page of ['index.html', 'catalog.html']) {
 test(page + ': mobile palette ignores system changes and restores page chrome after splash', async () => {
  const html = await readFile(page, 'utf8');
  const marker = '<meta name="theme-color" content="#00126e">';
  assert.ok(html.includes('<meta name="color-scheme" content="only light">'), 'the phone night mode must never darken the site');
  const start = html.indexOf('<script>', html.indexOf(marker)) + '<script>'.length;
  const source = html.slice(start, html.indexOf('</script>', start));
  const root = {dataset: {}}, meta = {content: '#00126e'}, scheme = {content: 'only light', setAttribute(k, v) {this.content = v;}}, values = new Map();
  const events = {}, documentEvents = {};
  let starting = false, resize, systemColor = 'dark';
  const mobile = {matches: true, addEventListener: (name, fn) => {if (name === 'change') resize = fn;}};
  const matchMedia = query => {
   if (query.includes('prefers-color-scheme')) throw Error('Theme depends on system ' + systemColor);
   return mobile;
  };
  const window = {addEventListener:(name, fn) => {events[name] = fn;}};
  const localStorage = {
   getItem: key => values.get(key),
   setItem: (key, value) => values.set(key, value),
  };
  const document = {
   documentElement: root, body: {classList: {contains: () => starting}},
   querySelector: sel => String(sel).includes('color-scheme') ? scheme : meta, getElementById: () => null, visibilityState: 'visible',
   addEventListener: (name, fn) => {documentEvents[name] = fn;},
  };
  vm.runInNewContext(source, {window, document, localStorage, matchMedia, URLSearchParams, location: {search: ''}});
  assert.equal(root.dataset.theme, 'light');
  assert.equal(meta.content, '#ffffff');
  starting = true;
  meta.content = '#001a8c';
  systemColor = 'light';
  window.SouqTheme.set('dark');
  assert.equal(scheme.content, 'only dark');
  assert.equal(meta.content, '#001a8c');
  starting = false;
  window.SouqTheme.syncChrome();
  assert.equal(meta.content, '#050608');
  meta.content = '#ffffff';
  events.pageshow();
  assert.equal(meta.content, '#050608');
  meta.content = '#ffffff';
  documentEvents.visibilitychange();
  assert.equal(meta.content, '#050608');
  mobile.matches = false;
  resize();
  assert.equal(meta.content, '#0B1424');
  assert.equal(values.size, 1);
  assert.equal([...values.values()][0], 'dark');
 });
}
