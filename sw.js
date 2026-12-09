// Setiap versi baru di hosting otomatis terambil saat internet ada.
const V='pdd-v22';
const SHELL=['./','index.html','config.js','pasang.html','manifest.json','icons/v2-192.png','icons/v2-512.png','icons/v2-favicon.png','lib/jszip.min.js','lib/space-grotesk-latin-500-normal.woff2','lib/space-grotesk-latin-700-normal.woff2','lib/archivo-black-latin-400-normal.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=='pdd-kecil').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  // Hanya berkas aplikasi sendiri; foto, video, dan data server tidak disentuh.
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||e.request.headers.has('range')||u.pathname.endsWith('.apk'))return;
  const simpan=r=>{if(r.status===200){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}return r};
  const lokal=()=>caches.match(e.request,{cacheName:V,ignoreSearch:true});
  // config.js selalu dicek ke internet; berkas lain dibuka dari perangkat agar cepat dan hemat kuota.
  // Versi baru terambil karena sw.js berubah setiap pembaruan.
  e.respondWith(u.pathname.endsWith('config.js')
    ?fetch(e.request).then(simpan).catch(lokal)
    :lokal().then(m=>m||fetch(e.request).then(simpan).catch(()=>e.request.mode==='navigate'?caches.match('index.html'):Response.error())));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(w=>w[0]?w[0].focus():clients.openWindow('./')))});
