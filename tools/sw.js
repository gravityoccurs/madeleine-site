// App files: newest from the network, saved copy when offline. Libraries are saved the first time they're used.
const APP='tools-app-v7';
const CORE=['./','style.css','app.js','t-convert.js','t-image.js','t-pdf.js','t-util.js','t-util2.js','t-discord.js','t-collage.js','t-vintage.js','t-voicemail.js','../shared/motion.css','../shared/motion.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tools-app-')&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.pathname.includes('/tools/'))return;
  e.respondWith(fetch(e.request,e.request.mode==='navigate'?undefined:{cache:'no-cache'}).then(r=>{if(r.ok&&r.status===200){const copy=r.clone();e.waitUntil(caches.open(APP).then(c=>c.put(e.request,copy)))}return r})
    .catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'?caches.match('./'):Response.error())));
});
