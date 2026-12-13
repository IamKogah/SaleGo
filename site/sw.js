const CACHE='radar-v6.2.3';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('radar-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(u.pathname.endsWith('/firebase-config.json')||u.pathname.endsWith('/push-config.json'))return;if(e.request.method!=='GET'||u.origin!==self.location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;e.respondWith((async()=>{let cache=await caches.open(CACHE);try{let r=await fetch(e.request);if(r.ok)await cache.put(e.request,r.clone()).catch(()=>{});return r}catch{let old=await cache.match(e.request,{ignoreSearch:true});if(!old&&e.request.mode==='navigate')old=await cache.match('./index.html');if(!old)return Response.error();let headers=new Headers(old.headers);headers.set('X-SaleGo-Cache','offline');return new Response(await old.blob(),{status:old.status,statusText:old.statusText,headers})}})())});
// Only fixed same-origin navigation and generic, bounded notification content.
// Modern WebKit displays immutable declarative messages itself. Older browsers
// dispatch a regular push event; handle both JSON shapes without trusting URLs.
self.addEventListener('push',e=>{
  let p={};try{p=e.data.json()||{}}catch{}
  const n=p.web_push===8030&&p.notification&&typeof p.notification==='object'?p.notification:p;
  const body=typeof n.body==='string'?n.body.slice(0,180):'Abre SaleGo para revisar tus beneficios.';
  const options={body,icon:new URL('./icon-192.png',self.registration.scope).href,tag:typeof n.tag==='string'?n.tag.slice(0,80):'salego',data:{url:new URL('./?push=1',self.registration.scope).href}};
  e.waitUntil(self.registration.showNotification('SaleGo',options).catch(()=>self.registration.showNotification('SaleGo',{body,data:options.data})));
});
self.addEventListener('notificationclick',e=>{e.notification.close();const target=new URL('./?push=1',self.registration.scope).href;e.waitUntil((async()=>{const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const c of clients){if(c.url.startsWith(self.registration.scope)){await c.navigate(target);return c.focus()}}return self.clients.openWindow(target)})())});
