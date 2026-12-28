import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sql=readFileSync(new URL('../supabase/migrations/20261017100000_used_listings.sql',import.meta.url),'utf8');
test('the used market leads the home page; «بِع غرضك» with its price is on its own page and the profile',()=>{
 assert.match(html,/بِع غرضك \$\{usedQuota\?\.price\?'بـ '\+usedPriceLabel\(\):usedPriceLabel\(\)\}/);
 assert.match(html,/homeUsedBlock\(\)\+ui\.switcher\('home'\)/);
 assert.match(html,/offers:offersPage,usedPage,/);
 assert.match(html,/\$\{usedMine\(\)\}\s*\$\{accountLegal\(deletion\)\}/);
});
test('used items have no call or WhatsApp button, only a direct request in the app chat, and the monthly limit points to opening a store',()=>{
 assert.match(html,/usedDirect:v=>\{if\(!user\)\{[^}]*waAccountSheet\('new'\)/);
 assert.doesNotMatch(html,/data-a="usedContact"/);
 assert.match(html,/وصلت حدك الشهري/);
 assert.match(sql,/if auth\.uid\(\) is null then raise exception 'login required'/);
 assert.match(sql,/used_monthly_limit integer not null default 3/);
 assert.match(sql,/raise exception 'monthly_limit'/);
});
test('an item waiting for review is said on the sheet after sending, on the market page and in the list, and its approval opens the item',()=>{
 assert.match(html,/if\(sent\?\.status==='active'\)toast\('نُشر غرضك في السوق'\);else usedSentSheet\(sent\)/);
 assert.match(html,/سننشره في السوق بعد الموافقة عليه، ويصلك إشعار فور نشره\./);
 assert.match(html,/<\/header>\$\{usedWaitStrip\(\)\}/);
 assert.match(html,/l\.owner_id===user\.id&&l\.status==='pending'/);
 assert.match(html,/used:async id=>\{await loadUsed\(\);usedOpenSheet\(id\)\}/);
 const notice=readFileSync(new URL('../supabase/migrations/20261228120000_used_published_notice.sql',import.meta.url),'utf8');
 assert.match(notice,/'used:published:'\|\|new\.id,'approval'/);
 assert.match(notice,/when \(old\.status='pending' and new\.status='active'\)/);
 assert.match(notice,/revoke all on function private\.used_published_notice\(\) from public,anon,authenticated/);
});
test('sending a used item uploads its photos together, asks the check only when it can answer, and shows the review message before the lists are read again',()=>{
 const save=html.slice(html.indexOf('  usedSave:()=>'),html.indexOf('  usedPhoneNotice:'));
 assert.match(save,/Promise\.allSettled\(photos\.map\(ph=>usedUpload\(ph\)/);
 assert.match(save,/if\(usedCheckReady\)\{[\s\S]*verdict==='block'\)\{notAllowed/);
 assert.match(save,/waits=!clean&&profile\?\.role!=='admin'/);
 assert.ok(save.indexOf('usedSentSheet(sent)')<save.indexOf('if(waits)loadUsed()'));
 assert.match(html,/if\(!r\.error&&r\.data===false\)usedCheckReady=false/);
});
