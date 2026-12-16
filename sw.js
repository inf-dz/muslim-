const CACHE='rafiq-muslim-shell-v3';
const CORE=['./','./index.html','./style.css?v=3','./app.js?v=3','./manifest.webmanifest','./icon.svg'];

self.addEventListener('install',event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache=>cache.addAll(CORE))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(
        keys.filter(key=>key.startsWith('rafiq-muslim-')&&key!==CACHE)
          .map(key=>caches.delete(key))
      ))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;

  const refreshFirst=request.mode==='navigate'||/\\.(html|js|css|webmanifest)$/.test(url.pathname);
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(refreshFirst){
      try{
        const response=await fetch(request);
        if(response&&response.ok)await cache.put(request,response.clone());
        return response;
      }catch(error){
        return await cache.match(request)||await cache.match('./index.html')||Response.error();
      }
    }

    const cached=await cache.match(request);
    if(cached)return cached;
    try{
      const response=await fetch(request);
      if(response&&response.ok)await cache.put(request,response.clone());
      return response;
    }catch(error){
      return await cache.match('./index.html')||Response.error();
    }
  })());
});