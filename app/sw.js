const ROOT = new URL('./',self.location.href);
const NS = 'giroverbale:' + ROOT.pathname + ':';
const CACHE = NS + '1.1.0';
const FILES = ['','index.html','main.mjs','model.mjs','templates.mjs','style.css',
  'manifest.webmanifest','icons/icon.svg','icons/icon-192.png','icons/icon-512.png'];
const PRECACHE = FILES.map(f=>new URL(f,ROOT).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(PRECACHE))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()) if(name.startsWith(NS) && name!==CACHE) await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname)) return;
  if(r.mode==='navigate' && (u.pathname===ROOT.pathname || u.pathname===new URL('index.html',ROOT).pathname)) {
    event.respondWith(caches.open(CACHE).then(async c=>await c.match(new URL('index.html',ROOT).href)||fetch(r)));
  } else if(PRECACHE.includes(u.href)) {
    event.respondWith(caches.open(CACHE).then(async c=>await c.match(r)||fetch(r)));
  }
});
