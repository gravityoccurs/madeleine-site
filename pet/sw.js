// App files: newest from the network, saved copy when offline.
const APP='pet-app-v2';
self.addEventListener('install',e=>e.waitUntil(caches.open(APP).then(c=>c.addAll(['./','style.css','app.js','engine.js','three.js','models.js','scene.js','games.js','sound.js','push.js','../shared/acct.js','../sonny/config.js'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("pet-")&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(APP).then(c=>c.put(e.request,copy)))}return r})
    .catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||(e.request.mode==='navigate'?caches.match('./'):Response.error())));
});

// Phone notifications
self.addEventListener('push',e=>{let m={};try{m=e.data.json()}catch{}
  e.waitUntil(self.registration.showNotification(m.title||'Our Pet',{body:m.body||'Your pet wants to say hi.',icon:'/pet/icon-192.png',badge:'/pet/icon-192.png',tag:m.tag||'pet',renotify:true,data:{url:m.url||'/pet/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data||{}).url||'/pet/',location.origin).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{const w=ws.find(w=>new URL(w.url).pathname.startsWith('/pet/'));if(w){w.postMessage({open:new URL(url).hash.slice(1)});return w.focus()}return clients.openWindow(url)}))});
