const C='ua-20261207152604';
const FILES=['./','./index.html','./events.json','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // Safari refuses redirected responses from a service worker: rebuild them as plain responses
  const clean=r=>r&&r.redirected?r.blob().then(b=>new Response(b,{status:r.status,statusText:r.statusText,headers:r.headers})):r;
  const fromCache=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'));
  // network first, but give up after 4 s and use the cache, so a slow or hanging network never blocks the app
  const net=fetch(e.request).then(clean).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r});
  e.respondWith(new Promise(res=>{let done=false;const t=setTimeout(()=>fromCache().then(r=>{if(r&&!done){done=true;res(r)}}),4000);
    net.then(r=>{if(!done){done=true;clearTimeout(t);res(r)}}).catch(()=>fromCache().then(r=>{if(!done){done=true;clearTimeout(t);res(r||Response.error())}}))}));
});
