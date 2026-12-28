import { mkdir, copyFile, cp, readFile, writeFile } from 'node:fs/promises';
import { withPolicy, withoutPolicy } from './page-policy.mjs';
// Every page carries the version it belongs to (the cache name in sw.js), so an installed app can tell that it is old.
const version=(await readFile('sw.js','utf8')).match(/souq-shatra-design-v\d+/)[0];
const withVersion=html=>{const line=/<meta name="site-build" content="[^"]*">/;if(!line.test(html))throw new Error('Missing site-build');return html.replace(line,`<meta name="site-build" content="${version}">`)};
const main=withVersion(withoutPolicy(await readFile('index.html','utf8')));
await writeFile('index.html',withPolicy(main));
for(const page of ['terms.html','privacy.html','preview/index.html'])await writeFile(page,withPolicy(await readFile(page,'utf8'),false));
const appModule=main.match(/<script type="module">([\s\S]*?)<\/script>/);
if(!appModule)throw new Error('Missing application source module');
// Preserve the independent admin entry and its fast authorization gate.
const portalMain=main;
const adminTemplate=withVersion(await readFile('admin.html','utf8'));
const admin=adminTemplate.replace(/(product-variants\.(?:js|css)|seller-workspace\.js|delivery-workspace\.js)\?v=\d+/g,m=>(m.includes('?v=121')||m.includes('?v=130')||m.includes('?v=139')||m.includes('?v=156')||m.includes('?v=157')||m.includes('?v=158'))?m:m.replace(/\?v=\d+$/,'?v=110'));
await writeFile('admin.html',withPolicy(admin.replace(/admin-app\.js\?v=\d+/g,'admin-app.js?v=237')));
// The hub imports the admin app too: keep its version in step so no browser keeps an old copy.
await writeFile('admin-hub.js',(await readFile('admin-hub.js','utf8')).replace(/admin-app\.js\?v=\d+/g,'admin-app.js?v=237'));
await writeFile('catalog.html',withPolicy(main.replace('<title>سوق الشطرة</title>','<title>أقسام وبحث سوق الشطرة</title>')));
// Reuse the exact production interfaces, but replace their client at build time.
// Preview never imports real configuration, Supabase, or live authentication.
const preview=portalMain
 .replace(/const accountSession=[^\n]*\n/,'const accountSession=null;\n')
 .replace(/const sellerResumeHint=[^\n]*\n/,'const sellerResumeHint=false;\n')
 .replace('<head>','<head><script>if(window.top===window.self){const route=new URL("preview/",location.href);route.search=location.search;route.hash=location.hash;location.replace(route.href)}else{document.documentElement.setAttribute("data-embedded-preview","true");document.documentElement.setAttribute("data-tech-azure","")}</script><style>.az-account-appearance,.st-group:has(#stLook){display:none!important}</style>')
 .replace('<title>سوق الشطرة</title>','<title>مختبر معاينة واجهات سوق الشطرة</title><meta name="robots" content="noindex,nofollow">')
 .replace('<script src="demo-lab.js?v=51"></script>','')
 .replace(/<script src="vendor\/supabase\/supabase-2\.(?:57\.0|117\.3)\.js"><\/script>/,'').replace('const {createClient}=window.supabase;','import {createPreviewClient} from "./preview-lab.js?v=20261223";')
 .replace('import {SUPABASE_URL,SUPABASE_ANON_KEY} from "./config.js";','')
 .replace('const db=createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,storage:accountSession?.storage},global:{fetch:apiFetch}});','const db=createPreviewClient();')
 .replace("const response=await apiFetch(SUPABASE_URL+'/auth/v1/settings',{headers:{apikey:SUPABASE_ANON_KEY}});","throw new Error('المعاينة تعمل بلا تسجيل دخول.');\n const response=null;")
 .replace("url:db.preview?'':SUPABASE_URL","url:''")
 .replaceAll('souq-shatra-online','souq-preview-cart-v1')
 .replaceAll('souq-shatra-theme','souq-preview-theme-v1')
 // The preview is light only: no night mode, whatever was saved or asked for.
 .replace("mode=mode==='dark'?'dark':'light';document.documentElement.dataset.theme=mode;","mode='light';document.documentElement.dataset.theme=mode;")
 .replaceAll('souq-shatra-mode-','souq-preview-mode-')
 .replaceAll('souq-shatra-pending-role','souq-preview-pending-role')
 .replaceAll("new URL('./',location.href)","new URL('preview.html',location.href)")
 .replace("cust:local.cust||{name:'',phone:'',addr:''}","cust:local.cust||{name:'معاينة زبون',phone:'00000000000',addr:'عنوان تجريبي'}")
 .replace('location.assign(url.href)','db.preview.navigate(url)');
if(preview.includes('SUPABASE_ANON_KEY')||preview.includes('import {createClient}'))throw new Error('Preview must not contain the production client');
await writeFile('preview.html',withPolicy(preview,false));
await mkdir('www', { recursive: true });
for (const file of ['figma-ui.css','figma-ui.js','delivery-zones.js','delivery-operations.js','delivery-operations.css']) await copyFile(file, `www/${file}`);
for (const file of ['monochrome.css', 'ui-polish.css', 'laser-theme.css', 'used-market.css', 'brand-unify.css','neon-theme.css', 'tech-azure.css', 'market-frames.css', 'order-cards.css', 'order-cards.js', 'section-rooms.js', 'product-help.js', 'photo-clean.js', 'azure-storefront.js', 'azure-bloom.js', 'seller-dashboard.css', 'checkout-review.css', 'returns.css', 'people.css', 'settings.css', 'admin-indigo.css', 'visual-identity.css', 'market-drawer.js', 'professional-login.js', 'whatsapp-login.js', 'chat.js', 'chat.css', 'push-client.js', 'terms.html', 'privacy.html', 'store-explorer.js', 'used-detail.js', 'store-explorer.css', 'market-refinement.css', 'interaction-motion.js', 'alert-strip.js', 'fresh-version.js', 'account-access.js', 'index.html', 'admin.html', 'catalog.html', 'preview.html', 'preview-lab.js', 'preview-lab.css', 'preview-promotion.js', 'preview-promotion.css', 'preview-all.js', 'admin-portal.css', 'admin-whatsapp.css', 'admin-workspace.js', 'stable-viewport.css', 'buyer-experience.css', 'admin-hub.js', 'admin-session.js', 'admin-network-loading.js', 'admin-app.js', 'demo-lab.js', 'catalog-filter.js', 'marketplace.js', 'marketplace.css', 'activity-center.js', 'delivery-workspace.js', 'operations.css', 'config.js', 'product-variants.js', 'product-editor.js', 'product-options.js', 'product-variants.css', 'category-seeds.js', 'manifest.webmanifest', 'admin-manifest.webmanifest', 'sw.js', 'seller-workspace.js', 'seller-records.js', 'seller-workspace.css', 'site-palette.css', 'aurora-theme.css', 'main-aurora.css', 'main-loading.js', 'page-navigation.js', 'latin-digits.js', 'avatars.js', 'location-picker.js']) await copyFile(file, `www/${file}`);
// Include every referenced image, including temporary startup artwork.
await cp('icons', 'www/icons', { recursive: true });
await cp('vendor', 'www/vendor', { recursive: true });
// The phone app (www/) is for customers, sellers and drivers only: the admin portal,
// the preview lab and the demo tools stay on the private web address and never ship in the store build.
import { rm } from 'node:fs/promises';
// The storefront itself uses azure-storefront.js, azure-bloom.js, tech-azure.css, preview-lab.css and
// preview-promotion.*, so those stay: only the preview lab's own pages and scripts are left out.
const APP_EXCLUDED=['admin.html','admin-app.js','admin-hub.js','admin-session.js','admin-network-loading.js','admin-portal.css','admin-indigo.css','admin-whatsapp.css','admin-manifest.webmanifest','preview.html','preview-lab.js','preview-all.js','demo-lab.js'];
for (const file of APP_EXCLUDED) await rm(`www/${file}`, { force: true });
// index.html and catalog.html are the same storefront page: both drop the admin and demo code.
for(const page of ['index.html','catalog.html']){
 // The phone app's shell adds its own script to the page, so the page rules stay with the website.
 const appPage=withoutPolicy(await readFile(`www/${page}`,'utf8'))
  .replace(/<script src="demo-lab\.js\?v=\d+"><\/script>/,'').replace(/<link rel="stylesheet" href="admin-portal\.css\?v=\d+">/,'')
  .replace(/import \{renderAdminWorkspace\} from "\.\/admin-workspace\.js\?v=\d+";/,'const renderAdminWorkspace=()=>"";');
 if(/demo-lab\.js|admin-workspace\.js|admin-portal\.css/.test(appPage))throw new Error(`The app build must not load admin or demo code (${page})`);
 await writeFile(`www/${page}`,appPage);
}
await rm('www/admin-workspace.js',{force:true});
const appWorker=(await readFile('www/sw.js','utf8')).replace(/const CORE = \[[^\]]*\]/,core=>core.replace(/,?\s*'\.\/(?:admin[^']*|preview(?:\.html|-lab\.js|-all\.js)[^']*|demo-lab[^']*)'/g,'').replace('[,','['));
await writeFile('www/sw.js',appWorker);

// Every file a page loads must be in the bundle: a missing module stops the whole app at its splash screen.
async function checkBundle(dir,entries){
 const {existsSync}=await import('node:fs');
 const seen=new Set(),missing=[];
 async function visit(file){
  if(seen.has(file))return;seen.add(file);
  const text=await readFile(`${dir}/${file}`,'utf8');
  const refs=new Set();
  const patterns=file.endsWith('.html')
   ?[/<(?:script|link|img|iframe)\b[^>]*?\b(?:src|href)="([^"#]+)"/g,/\bfrom\s*["'](\.\/[^"']+)["']/g,/\bimport\(\s*["'](\.\/[^"']+)["']\s*\)/g]
   :[/\bfrom\s*["'](\.\/[^"']+)["']/g,/\bimport\(\s*["'](\.\/[^"']+)["']\s*\)/g];
  for(const re of patterns)for(const m of text.matchAll(re))refs.add(m[1]);
  for(const ref of refs){
   if(/^(?:[a-z]+:|\/\/|data:)/i.test(ref)||ref.includes('${'))continue;
   const path=ref.replace(/^\.\//,'').split('?')[0];
   if(!path||path.endsWith('/'))continue;
   if(!existsSync(`${dir}/${path}`)){missing.push(`${file} → ${path}`);continue;}
   if(/\.(?:js|html)$/.test(path))await visit(path);
  }
 }
 for(const entry of entries)await visit(entry);
 if(missing.length)throw new Error(`${dir} is missing files it loads:\n`+missing.join('\n'));
}
await checkBundle('www',['index.html','catalog.html']);

// The administration is a separate app (apps/admin, its own store id) that only the owner installs.
// It gets the admin page and what it loads, never the customer storefront entry or the preview lab.
const ADMIN_WWW='apps/admin/www';
await rm(ADMIN_WWW,{recursive:true,force:true});
await mkdir(ADMIN_WWW,{recursive:true});
await cp('www',ADMIN_WWW,{recursive:true});
for(const file of ['admin.html','admin-app.js','admin-hub.js','admin-session.js','admin-network-loading.js','admin-portal.css','admin-indigo.css','admin-whatsapp.css','admin-manifest.webmanifest','admin-workspace.js','preview-promotion.js','preview-promotion.css'])await copyFile(file,`${ADMIN_WWW}/${file}`);
for(const file of ['catalog.html','manifest.webmanifest','sw.js'])await rm(`${ADMIN_WWW}/${file}`,{force:true});
// The app opens on index.html: send it straight to the administration.
await writeFile(`${ADMIN_WWW}/index.html`,'<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="only light"><title>إدارة سوق الشطرة</title><script>location.replace("admin.html")</script></head><body style="background:#fff"></body></html>\n');
const adminPage=withoutPolicy(await readFile(`${ADMIN_WWW}/admin.html`,'utf8')).replace(/<script src="demo-lab\.js\?v=\d+"><\/script>/,'');
await writeFile(`${ADMIN_WWW}/admin.html`,adminPage);
await checkBundle(ADMIN_WWW,['admin.html','admin-hub.js']);

// The public website (Cloudflare / any static host) is exactly the files a browser needs, in dist/.
// Source, tests, SQL, the phone-app projects and docs never go online.
{
 const {readdir}=await import('node:fs/promises');
 await rm('dist',{recursive:true,force:true});
 await mkdir('dist',{recursive:true});
 const SKIP=new Set(['.git','worker','.github','.claude','node_modules','www','dist','apps','supabase','tests','tests-browser','docs','scripts','db','design-refs','artifacts','android','ios','package.json','package-lock.json','capacitor.config.json','wrangler.jsonc','README.md','CLAUDE.md','skills-lock.json','.gitignore','.assetsignore']);
 for(const entry of await readdir('.',{withFileTypes:true})){
  if(SKIP.has(entry.name)||entry.name.startsWith('.'))continue;
  await cp(entry.name,`dist/${entry.name}`,{recursive:true});
 }
 await checkBundle('dist',['index.html','admin.html','preview/index.html']);
}
