const CACHE='radar-v7.0.0-planes.3';
const ASSETS=['./','./index.html','./health68.js','./cartola.js','./ahorro.js','./memberships.js','./lifecycle696.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./brand/visual-refresh.css','./brand/logo_claro.svg','./brand/logo_oscuro.svg','./brand/savings_ribbon.svg','./vendor/leaflet/leaflet.css','./vendor/leaflet/leaflet.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('radar-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// PWA Reliability 6.8: cached public resources are a fallback, not a dependency.
async function publicResponse68(request,key,scope){
  let cache=null;
  try{cache=await caches.open(CACHE)}catch{}
  let response=null;
  try{
    response=await fetch(request);
    if(response.ok){
      // Never let a query variant replace the canonical offline resource.
      if(cache&&!response.redirected&&!new URL(request.url).search)try{await cache.put(key,response.clone())}catch{}
      return response;
    }
    // Do not mask permanent errors (including 401, 403 and 404).
    if(response.status<500&&response.status!==408&&response.status!==429)return response;
  }catch{}
  if(cache)try{
    let old=await cache.match(key);
    if(!old&&request.mode==='navigate')old=await cache.match(new URL('index.html',scope).href);
    if(old&&old.ok){const headers=new Headers(old.headers);headers.set('X-SaleGo-Cache','offline');return new Response(await old.blob(),{status:old.status,statusText:old.statusText,headers})}
  }catch{}
  return response||Response.error();
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url), scope=new URL(self.registration.scope);
  if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
  const relative=u.pathname.slice(scope.pathname.length);
  const allowed=['','index.html','health68.js','cartola.js','ahorro.js','memberships.js','merchant-media.js','vendor/cartola/excel.mjs','vendor/cartola/pdf.min.mjs','vendor/cartola/pdf.worker.min.mjs','lifecycle696.js','manifest.webmanifest','icon-192.png','icon-512.png','brand/visual-refresh.css','brand/logo_claro.svg','brand/logo_oscuro.svg','brand/savings_ribbon.svg','vendor/leaflet/leaflet.css','vendor/leaflet/leaflet.js','ofertas.json','estado.json','locales.json','itau_expansion.json','itau_precision.json','tenpo_59.json'];
  if(!allowed.includes(relative))return;
  // Only navigation may use the existing canonical cache for query URLs.
  if(u.search&&e.request.mode!=='navigate')return;
  const key=new URL(relative||'index.html',scope).href;
  e.respondWith(publicResponse68(e.request,key,scope));
});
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
