self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.destination==='style'||/\.css/.test(e.request.url))e.respondWith((async()=>{await new Promise(r=>setTimeout(r,12000));return fetch(e.request)})())});
