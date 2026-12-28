// Cache just this game's static UI. Never cache MQTT traffic or room data.
const version='salem-static-1.4.1';
const files=['./','./index.html','./public/style.css','./public/moon.svg','./public/data.js',
  './public/art/town.webp','./public/art/title.woff','./public/art/deck.webp',
  './web/mqtt.min.js','./web/crypto.js','./web/engine.js','./web/online.js','./web/install.js','./public/app.js'];
const urls=files.map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>
  Promise.all(keys.filter(k=>k.startsWith('salem-static-')&&k!==version).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  u.search='';
  if(e.request.method!=='GET'||!urls.includes(u.href))return;
  e.respondWith(caches.open(version).then(async c=>(await c.match(u.href))||fetch(e.request)));
});
