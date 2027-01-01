import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const run=promisify(execFile),root=new URL('../',import.meta.url);
// One stray brace in a file leaves its whole page blank (the admin, 1 Jan 2027): every script must at least parse.
test('every script file and every script inside a page parses',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'parse-')),names=[];
 const add=(name,code,module)=>{const file=join(dir,names.length+(module?'.mjs':'.cjs'));writeFileSync(file,code);names.push([name,file])};
 try{
  for(const f of readdirSync(root)){
   if(f.endsWith('.js')){const code=readFileSync(new URL(f,root),'utf8');add(f,code,/^\s*(import|export)\b/m.test(code));}
   if(f.endsWith('.html'))for(const [,attrs,code] of readFileSync(new URL(f,root),'utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g))if(code.trim()&&!/\bsrc=|application\/(ld\+)?json/.test(attrs))add(f+' (inline)',code,/type="module"/.test(attrs));
  }
  const bad=[],queue=[...names];
  await Promise.all(Array.from({length:4},async()=>{for(let job;job=queue.shift();)await run(process.execPath,['--check',job[1]]).catch(e=>bad.push(job[0]+': '+String(e.stderr).split('\n').find(l=>/Error/.test(l))))}));
  assert.deepEqual(bad,[]);assert.ok(names.length>40);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
