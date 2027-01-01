import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('customer navigation keeps four destinations and a centre «السلة» button in physical left-to-right order',()=>{
 const nav=read('index.html').match(/<nav class="tabs"[^]*?<\/nav>/)[0];
 assert.deepEqual([...nav.matchAll(/data-v="([^"]+)"/g)].map(m=>m[1]),['profilePage','materials','stores','market']);
 assert.doesNotMatch(nav,/aria-disabled="true"/);assert.match(nav,/class="media-placeholder offers-tab cart-centre"[^>]*data-a="cart"/);assert.match(read('index.html'),/offers:\(\)=>\{[^\n]*tab='offers'/);assert.match(read('index.html'),/function offersPage\(\)\{[^]*?window\.SouqMarketplace\.discounted/);assert.equal((nav.match(/<button /g)||[]).length,5);assert.match(read('figma-ui.css'),/\.tabs\{direction:ltr!important/);assert.match(read('visual-identity.css'),/\.tabs\[hidden\]\{display:none!important/);
 assert.match(read('market-drawer.js'),/data-v="settings"/);
});
test('supplied app icons are used and interaction confirmations follow stored changes',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));assert.equal(manifest.background_color,'#ffffff','the phone\'s own launch screen has the same background as the map screen');assert.ok(manifest.icons.every(i=>i.src.includes('shatra-map-')));assert.ok(manifest.icons.some(i=>i.purpose==='maskable'));
 const main=read('index.html');assert.doesNotMatch(main,/brand-classic-purple/);assert.match(main,/if\(await activity.react\(v,'favorite'\)\)/);
 assert.match(read('interaction-motion.js'),/count>cartCount/);assert.match(read('figma-ui.css'),/prefers-reduced-motion:reduce/);
 assert.match(read('market-drawer.js'),/root.inert=true/);
});
