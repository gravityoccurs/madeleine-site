// Opens from the saved copy right away, and refreshes that copy in the background.
// Change the number below (and "Version" in app.js settings) with every update, so phones switch over on the next open.
const APP='desk-app-v8';
const FILES=['./','style.css','app.js','planner.js','vault.js','money.js','wellness.js','social.js','../shared/acct.js','../shared/hub.js','../sonny/config.js','fonts/aston.woff2','fonts/jost.woff2','img/leopard.webp','img/foil.webp','img/dots.webp','img/wings.webp','img/strip-leopard.webp','img/strip-foil.webp','img/strip-dots.webp','img/strip-wings.webp','img/wing-l.webp','img/wing-r.webp'];
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('desk-')&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const nav=e.request.mode==='navigate',key=nav?new URL('./',self.registration.scope).href:u.origin+u.pathname;
  const fresh=fetch(nav?key:e.request,{cache:'no-cache'}).then(async r=>{if(r.ok&&!r.redirected)await (await caches.open(APP)).put(key,r.clone());return r});
  e.respondWith(caches.open(APP).then(c=>c.match(key)).then(hit=>hit||fresh));
  e.waitUntil(fresh.catch(()=>{}));
});
