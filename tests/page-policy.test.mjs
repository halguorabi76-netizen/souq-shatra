import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {pagePolicy,withoutPolicy,withPolicy,inlineScripts} from '../scripts/page-policy.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const pages={'index.html':true,'catalog.html':true,'admin.html':true,'preview.html':false,'preview/index.html':false,'terms.html':false,'privacy.html':false};
const rules=html=>html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/)?.[1];
test('every page carries the rules for exactly the scripts it holds (run npm run build after editing a page script)',()=>{
 for(const [page,live] of Object.entries(pages)){
  const html=read(page);assert.equal(rules(html),pagePolicy(withoutPolicy(html),live),page+' is out of step: run npm run build and commit it');
  assert.equal(withPolicy(html,live),html,page);assert.ok(html.indexOf('<meta charset="utf-8">')<1024,page+' names its letters early');
 }
});
test('the rules allow no outside script and no script written into the page later',()=>{
 for(const page of Object.keys(pages)){
  const script=rules(read(page)).split('; ').find(r=>r.startsWith('script-src '));
  assert.doesNotMatch(script,/unsafe|https?:|\*|data:|blob:/,page);
 }
 for(const page of ['preview.html','terms.html','privacy.html'])assert.doesNotMatch(rules(read(page)),/supabase/);
});
test('no page or module writes an inline handler, because the browser would refuse it',()=>{
 const files=[...Object.keys(pages),...readdirSync(new URL('..',import.meta.url)).filter(f=>f.endsWith('.js'))];
 for(const file of files)assert.doesNotMatch(read(file),/\son(?:click|submit|error|load|change|input|toggle|focus|blur|key\w+|mouse\w+|pointer\w+|touch\w+)=\\?["']/,file);
});
test('a page of another site cannot show the market or the administration inside its own frame',()=>{
 for(const page of ['index.html','catalog.html','admin.html'])assert.ok(inlineScripts(read(page))[0].startsWith('if(self!==top)'),page);
 const headers=read('_headers');for(const line of ["X-Frame-Options: SAMEORIGIN","frame-ancestors 'self'",'X-Content-Type-Options: nosniff','Strict-Transport-Security: max-age=','Referrer-Policy: strict-origin-when-cross-origin','microphone=()'])assert.ok(headers.includes(line),line);
});
test('the phone apps keep their own shell script working: no page rules inside them',()=>{
 const build=read('scripts/build.mjs');assert.match(build,/appPage=withoutPolicy/);assert.match(build,/adminPage=withoutPolicy/);
});
