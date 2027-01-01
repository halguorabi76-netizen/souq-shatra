import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('admin hub retains its independent authorization gate and shares product implementation with the site',()=>{
 const admin=read('admin.html'),main=read('index.html');
 assert.match(admin.match(/<script type="module">([\s\S]*?)<\/script>/)[1],/bootAdminHub/);
 assert.doesNotMatch(admin.match(/<script type="module">([\s\S]*?)<\/script>/)[1],/supabase|createClient/);
 const app=read('admin-app.js');assert.match(app,/async function refreshAdmin/);assert.match(app,/profile\?\.role!==['"]admin['"]/);
 assert.doesNotMatch(app,/seller-workspace\.js|ADMIN_PORTAL/);assert.doesNotMatch(main,/admin-workspace\.js|admin-portal\.css|ADMIN_PORTAL/);
 for(const file of ['product-variants.js','delivery-workspace.js']){const reference=new RegExp(file.replace('.', '\\.')+'\\?v=\\d+');assert.equal(app.match(reference)[0],main.match(reference)[0]);}
 const fn=(source,name)=>source.slice(source.indexOf('function '+name+'('),source.indexOf('\nfunction ',source.indexOf('function '+name+'(')+1));assert.doesNotMatch(app,/function postPage\(/);assert.match(fn(main,'psheet'),/تفاصيل المنتج/);assert.doesNotMatch(app,/flow-heading|customer_addresses/);
 const hub=read('admin-hub.js');assert.match(hub,/await import\('\.\/admin-app\.js/);assert.doesNotMatch(hub,/preview\.html|preview-all|toggleTheme/);
});
test('the admin header has no preview and no night mode; the market opens the public website',()=>{
 const c=vm.createContext({});vm.runInContext(read('admin-hub.js').replace(/export /g,''),c);
 const h=c.adminHubHeader();assert.doesNotMatch(h,/section=preview|preview\.html|المعاينة|toggleTheme/);assert.match(h,/href="https:\/\/halguorabi76-netizen\.github\.io\/souq-shatra\/" target="_blank"/);assert.match(h,/href="admin.html"/);
 const admin=read('admin.html');assert.match(admin,/dataset\.theme='light'/);assert.doesNotMatch(admin,/localStorage\.getItem\(key\)/);
 assert.doesNotMatch(read('admin-workspace.js'),/preview/);
});
test('the preview is its own page: preview.html opened alone goes to preview/, old admin links follow it',()=>{
 const preview=read('preview.html');assert.match(preview,/window.top===window.self/);assert.match(preview,/new URL\("preview\/",location.href\)/);assert.doesNotMatch(preview,/searchParams.set\("section","preview"\)/);assert.match(preview,/dataset.embeddedPreview/);assert.doesNotMatch(preview,/SUPABASE_ANON_KEY|import .*config.js|import \{createClient\}/);assert.match(preview,/const db=createPreviewClient/);
 assert.match(preview,/mode='light';document.documentElement.dataset.theme=mode;/);
 const host=read('preview/index.html');assert.match(host,/\.\.\/preview\.html/);assert.match(host,/only light/);assert.doesNotMatch(host,/admin|supabase|config\.js/i);
 assert.match(read('admin-hub.js'),/section'\)==='preview'\)\{[^}]*new URL\('preview\/'/);
});
