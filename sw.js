// Setiap versi baru di hosting otomatis terambil saat internet ada.
const V='pdd-v3';
const SHELL=['./','index.html','manifest.json','icons/icon-192.png','icons/icon-512.png','lib/jszip.min.js','lib/space-grotesk-latin-500-normal.woff2','lib/space-grotesk-latin-700-normal.woff2','lib/archivo-black-latin-400-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});
