'use strict';
const CACHE='lapki-release-v26';
const root=new URL('./',self.registration.scope);
const files=new Set(['','index.html','manifest.json','icon-180.png','icon-192.png','icon-512.png','icon-maskable.png','help.html','qr.png','diploma-template.jpg','marck-script-cyr.woff2','marck-script-lat.woff2']);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([...files].map(name=>new Request(new URL(name,root),{credentials:'same-origin',cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>(k==='lapki-v8'||/^lapki-release-v/.test(k))&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
  // One-time: v25 clients had the update bar overlapped by the feedback button; reload them into v26.
  const clients=await self.clients.matchAll({type:'window'});
  await Promise.all(clients.map(c=>{try{return c.navigate(c.url).catch(()=>{})}catch(e){return Promise.resolve()}}));
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
  const name=url.pathname.slice(root.pathname.length);
  if(name==='calendar.ics'){
    event.respondWith(caches.open('ics').then(cache=>cache.match('calendar.ics')).then(response=>response||new Response('',{status:404})));
    return;
  }
  if(!files.has(name))return;
  const cacheUrl=new URL(name,root).href;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    let response;
    try{response=await fetch(request);}
    catch{return await cache.match(cacheUrl)||Response.error();}
    if(response.ok&&!response.redirected){
      try{await cache.put(cacheUrl,response.clone());}catch{}
    }
    return response;
  })());
});

self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
