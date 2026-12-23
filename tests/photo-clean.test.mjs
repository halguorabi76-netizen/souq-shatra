import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const context={window:{},setTimeout,clearTimeout,AbortController,Uint8Array};vm.runInNewContext(read('photo-clean.js'),context);const photo=context.window.SouqPhotoClean;
// Cuts of ordinary product photos (only the outline is kept, run-length packed in eighths).
const masks=JSON.parse(read('tests/photo-masks.json')),mask=k=>{const [w,h,rle]=masks[k],a=new Uint8Array(w*h);let i=0;for(let n=0;n<rle.length;n+=2){a.fill(Math.min(255,rle[n]*32+16),i,i+rle[n+1]);i+=rle[n+1]}return photo.judge(a,w,h)};
test('clean cuts of ordinary shop photos are accepted',()=>{for(const k of ['a1','a3','a4'])assert.equal(mask(k).ok,true,k)});
// A drawn outline, for the cuts that must be refused: value(x,y) from 0 to 255 on a 100 by 100 photo.
const drawn=value=>{const a=new Uint8Array(10000);for(let i=0;i<a.length;i++)a[i]=value(i%100,i/100|0);return photo.judge(a,100,100)};
test('a cropped product, a hand from the edge and a smudged cut keep the original photo',()=>{
 assert.equal(drawn((x,y)=>x>30&&x<70&&y>40?255:0).why,'cropped');
 assert.equal(drawn((x,y)=>(x>30&&x<70&&y>20&&y<70)||(x<=30&&y>45&&y<60)?255:0).why,'cropped');
 assert.equal(drawn((x,y)=>{const d=Math.hypot(x-50,y-50);return Math.max(0,Math.min(255,255-d*6))}).ok,false);
 assert.equal(drawn((x,y)=>x>30&&x<70&&y>20&&y<70?255:0).ok,true);
 assert.equal(drawn(()=>0).why,'empty');assert.equal(drawn(()=>255).why,'empty');
});
test('no answer, a refusal or a slow service never reach the seller as an error',async()=>{
 const run=fetcher=>photo.clean({path:'x',token:'t',wait:20,fetcher,make:async()=>({ok:true,image:'data:'})});
 assert.equal((await run(async()=>{throw Error('offline')})).ok,false);assert.equal((await run(async()=>({ok:false,status:503}))).ok,false);
 assert.equal((await run((u,o)=>new Promise((_,no)=>o.signal.addEventListener('abort',()=>no(Error('x')))))).ok,false);assert.equal((await run(async()=>({ok:true,blob:async()=>1}))).ok,true);assert.equal(photo.tip('off'),'');assert.match(photo.tip('cropped'),/كما هي/);
});
test('both photos are offered as one choice and nothing in them runs',()=>{const h=photo.choice('data:a"><script>','data:b',s=>String(s).replace(/[<>"]/g,''));assert.equal(h.match(/role="radio"/g).length,2);assert.match(h,/صورتك الأصلية/);assert.doesNotMatch(h,/<script/)});
const source=read('worker/index.js').replace(/^import .*$/m,"const SUPABASE_URL='https://db',SUPABASE_ANON_KEY='anon';");const {cut,default:site}=await import('data:text/javascript,'+encodeURIComponent(source));
const path='11111111-1111-4111-8111-111111111111/a.jpg';
function setup({allowed=true,fail=false}={}){const log=[];const env={IMAGES:{input:b=>({transform:o=>{log.push(o);return {output:async()=>{if(fail)throw Error('9422');return {response:()=>new Response('webp')}}}}})},ASSETS:{fetch:()=>new Response('page')}};
 const fetcher=async(u,o)=>{log.push([u,o?.headers?.Authorization]);return u.includes('/rpc/')?new Response(JSON.stringify(allowed)):new Response('jpg')};
 return {log,env,post:(body,h={Authorization:'Bearer '+'t'.repeat(30)})=>cut(new Request('https://s/photo/cut',{method:'POST',headers:h,body:JSON.stringify(body)}),env,fetcher)}}
test('the website address cuts only a photo the database allows for this seller',async()=>{
 const s=setup(),r=await s.post({path});assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/webp');assert.equal(s.log[0][1],'Bearer '+'t'.repeat(30));assert.equal(s.log.at(-1).segment,'foreground');
 assert.equal((await setup({allowed:false}).post({path})).status,403);assert.equal((await setup({fail:true}).post({path})).status,503);
 for(const bad of ['../x','http://evil/a.jpg',path+'/../b',null])assert.equal((await setup().post({path:bad})).status,400);assert.equal((await setup().post({path},{})).status,400);
 assert.equal((await setup().post({path},{Authorization:'Bearer '+'t'.repeat(30),Origin:'https://evil.example'})).status,403);
 assert.equal(await (await site.fetch(new Request('https://s/index.html'),s.env)).text(),'page');
});
test('the site keeps its files and the worker code stays off the public pages',()=>{const cfg=JSON.parse(read('wrangler.jsonc').replace(/^\s*\/\/.*$/gm,''));assert.equal(cfg.assets.directory,'./dist');assert.equal(cfg.assets.html_handling,'auto-trailing-slash');assert.equal(cfg.images.binding,'IMAGES');assert.deepEqual(cfg.assets.run_worker_first,['/photo/*']);assert.match(read('scripts/build.mjs'),/SKIP=new Set\(\['\.git','worker'/)});
