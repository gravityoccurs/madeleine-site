// App files: newest from the network, saved copy when offline.
const APP='desk-app-v7';
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','style.css','app.js','planner.js','vault.js','money.js','wellness.js','social.js','../shared/acct.js','../sonny/config.js','fonts/aston.woff2','fonts/jost.woff2','img/leopard.webp','img/foil.webp','img/dots.webp','img/wings.webp','img/strip-leopard.webp','img/wing-l.webp','img/wing-r.webp'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("desk-")&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(APP).then(c=>c.put(e.request,copy)))}return r})
    .catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'?caches.match('./'):Response.error())));
});
