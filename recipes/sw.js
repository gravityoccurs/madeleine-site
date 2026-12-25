// App files: newest from the network, saved copy when offline.
const APP='recipes-app-v4';
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','style.css','app.js','../shared/acct.js','../sonny/config.js','../tools/style.css','../shared/motion.css','../shared/motion.js'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('recipes-')&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(APP).then(c=>c.put(e.request,copy)))}return r})
    .catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'?caches.match('./'):Response.error())));
});
