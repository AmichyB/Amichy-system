/* Keeps the game on the device once it has been opened: the pages are refreshed from the network when there is one,
   the recordings are downloaded once and then played from the device. (Not used inside a Claude artifact.) */
const SHELL='shell-v1',AUDIO='audio-v1';
const FILES=['./','index.html','game.js','adventures/common.js','adventures/bubbles.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  /* a recording never changes under the same address (a new take gets a new ?v=), so the saved copy is always right */
  if(u.origin===location.origin&&u.pathname.endsWith('.mp3'))return e.respondWith(caches.open(AUDIO).then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}))));
  if(u.origin===location.origin||/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))
    e.respondWith(fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(SHELL).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r,{ignoreSearch:u.origin===location.origin}).then(hit=>hit||Response.error())));
});
