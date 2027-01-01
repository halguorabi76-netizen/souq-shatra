const CACHE = 'souq-shatra-design-v381';
// What the market itself opens with (customers, sellers, drivers). tests/saved-copies.test.mjs keeps this list equal to what index.html loads,
// so a phone never downloads the administration, the preview lab or a file nobody uses.
const FIGMA_CORE=['./delivery-zones.js?v=165','./figma-ui.css?v=164','./monochrome.css?v=21','./ui-polish.css?v=15','./laser-theme.css?v=2','./used-market.css?v=12','./used-detail.js?v=2','./brand-unify.css?v=31','./checkout-review.css?v=2','./returns.css?v=1','./people.css?v=2','./settings.css?v=4','./seller-dashboard.css?v=6','./figma-ui.js?v=169','./section-rooms.js?v=5','./product-help.js?v=3','./photo-clean.js?v=1'];
const CORE = ['./icons/category-vehicles-v2.webp', './icons/used-category-car.webp', './icons/used-category-motorcycle.webp', './azure-storefront.js?v=11', './azure-bloom.js?v=9', './tech-azure.css?v=5', './market-frames.css?v=8', './preview-lab.css?v=20261243', './preview-promotion.css?v=14', './preview-promotion.js?v=10', './icons/preview-general-category-stories.webp', './neon-theme.css?v=10', './delivery-operations.js?v=173', './delivery-operations.css?v=172', './vendor/supabase/supabase-2.117.3.js', './visual-identity.css?v=142', './market-drawer.js?v=139', './icons/shatra-smile-display-v139.png', './professional-login.js?v=140', './whatsapp-login.js?v=4', './chat.js?v=8', './chat.css?v=1', './push-client.js?v=1', './store-explorer.js?v=2', './store-explorer.css?v=1', './market-refinement.css?v=137', './interaction-motion.js?v=142', './product-editor.js?v=111', './product-options.js?v=103', './account-access.js?v=89', './location-picker.js?v=164', './vendor/leaflet/leaflet.js', './vendor/leaflet/leaflet.css', './seller-workspace.js?v=203', './activity-center.js?v=184', './alert-strip.js?v=1', './fresh-version.js?v=1', './page-navigation.js?v=81', './latin-digits.js?v=2', './avatars.js?v=1', './main-aurora.css?v=172', './main-loading.js?v=155', './index.html', './buyer-experience.css?v=87', './stable-viewport.css?v=65', './admin-portal.css?v=66', './admin-workspace.js?v=203', './catalog-filter.js?v=63', './marketplace.js?v=139', './delivery-workspace.js?v=190', './operations.css?v=171', './demo-lab.js?v=51', './config.js', './product-variants.js?v=111', './product-variants.css?v=110', './seller-records.js?v=65', './seller-workspace.css?v=175', './site-palette.css?v=56', './manifest.webmanifest', './icons/shatra-map-192-v203.png', './icons/basket-mascot-v70.webp', './marketplace.css?v=94', './icons/figma-shatra-logo-transparent-v147.webp', './product-variants.js?v=110', './delivery-operations.js?v=172'];
// The administration's own files: saved only on a device that opens the administration.
const ADMIN_CORE = ['./admin-manifest.webmanifest?v=123', './icons/shatra-admin-192-v205.png', './admin-app.js?v=236', './admin-session.js?v=154', './admin-whatsapp.css?v=5', './seller-workspace.css?v=174', './marketplace.css?v=85', './aurora-theme.css?v=96', './admin-indigo.css?v=20', './admin-network-loading.js?v=152', './page-navigation.js?v=79', './location-picker.js?v=103', './product-help.js?v=1', './marketplace.js?v=130', './interaction-motion.js?v=112', './admin-hub.js?v=20261240'];

self.addEventListener('install', event => {
  const requests = CORE.concat(FIGMA_CORE).map(entry => new Request(entry, {cache:'reload'}));
  const unique = Array.from(new Map(requests.map(request => [request.url, request])).values());
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(unique)).then(() => self.skipWaiting()));
});

// One missing file never stops the others, and files already saved are not downloaded again.
const saveAdmin = cache => Promise.all(ADMIN_CORE.map(async entry => { if (!await cache.match(entry)) await cache.add(new Request(entry, {cache:'reload'})).catch(() => {}); }));

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  // The page reads this very file to learn whether a new version is out: a saved copy would always say no.
  if (new URL(request.url).pathname.endsWith('/sw.js')) return;

  // Refresh install metadata instead of retaining an obsolete launch identity.
  if (new URL(request.url).pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(request, {cache:'no-cache', signal:controller.signal});
        if (!response.ok) throw new Error('Manifest unavailable');
        await cache.put('./manifest.webmanifest', response.clone());
        return response;
      } catch {
        return await cache.match('./manifest.webmanifest') || Response.error();
      } finally {
        clearTimeout(timer);
      }
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const controller = new AbortController();
      let timer = setTimeout(() => controller.abort(), 8000);
      const path=new URL(request.url).pathname;
      // Cloudflare shows admin.html as /admin: both are the administration, never the market page.
      const pageKey=/\/preview\/(?:index\.html)?$/.test(path)?'./preview/':path.endsWith('/preview.html')?'./preview.html':/\/admin(?:\.html)?$/.test(path)?'./admin.html':path.endsWith('/catalog.html')?'./catalog.html':/\/(?:index\.html)?$/.test(path)?'./index.html':path;
      try {
        const response = await fetch(request, {signal: controller.signal, cache:'no-cache'});
        // The site answered, so a slow line gets time for the whole new page instead of the saved old one.
        clearTimeout(timer);
        timer = setTimeout(() => controller.abort(), 20000);
        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(pageKey, response.clone());
          // The administration opens offline too, but only the device that uses it keeps its files.
          if (pageKey === './admin.html') event.waitUntil?.(saveAdmin(cache));
        }
        return response;
      } catch {
        return await caches.match(pageKey) || new Response('تعذّر الاتصال. أعد المحاولة عند توفر الإنترنت.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
      } finally {
        clearTimeout(timer);
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      event.waitUntil(cache.put(request, response.clone()));
    }
    return response;
  })());
});



// A notice from the shop, shown even when the site is closed. Tapping it opens the conversation it is about.
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data.json(); } catch {}
  event.waitUntil(self.registration.showNotification(data.title || 'سوق الشطرة', {
    body: data.body || '', tag: data.tag || 'souq-shatra', renotify: true, dir: 'rtl', lang: 'ar',
    icon: './icons/shatra-map-192-v203.png', badge: './icons/shatra-map-192-v203.png', data: {url: data.url || './?notices=1'}
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || './', self.registration.scope);
  if (url.origin !== self.location.origin) return;
  event.waitUntil((async () => {
    const pages = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const page = pages.find(p => !/\/(?:admin|preview)/.test(new URL(p.url).pathname));
    if (page) { page.postMessage({type: 'open-notice', url: url.href}); return page.focus(); }
    return self.clients.openWindow(url.href);
  })());
});
