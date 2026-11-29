const CACHE_VERSION = "sapice-v9";
const STATIC_CACHE = `${CACHE_VERSION}:static`;
const PAGE_CACHE = `${CACHE_VERSION}:pages`;
const STATIC_SEED = [
  "/sr","/en","/sr/offline","/en/offline","/sr/hitno","/en/emergency",
  "/manifest-sr.webmanifest","/manifest-en.webmanifest","/icon.svg","/icon-192.png","/icon-512.png","/icon-maskable-512.png"
];
const OFFLINE_REQUIRED = ["/sr/offline","/en/offline","/offline-vault.html","/offline-vault.js","/offline-inspection.html","/offline-inspection.js"];
const publicPage = (url) => /^\/(sr|en)(\/|$)/.test(url.pathname) && !url.search;
const cacheable = (response) => response.ok && !response.redirected &&
  response.status === 200 && !/\b(no-store|private)\b/i.test(response.headers.get("cache-control") || "") &&
  response.headers.get("vary") !== "*";

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    // Offline fallbacks are required; optional assets must not prevent installation.
    const required=await Promise.all(OFFLINE_REQUIRED.map(async path=>{
      const request=new Request(path,{cache:"reload"});
      const response=await fetch(request);
      if(!cacheable(response))throw Error("Required offline response is not cacheable: "+path);
      return [request,response];
    }));
    for(const [request,response] of required)await cache.put(request,response);
    await Promise.allSettled(STATIC_SEED.filter(path=>!path.endsWith("/offline")).map(async path=>{
      const response=await fetch(path,{cache:"reload"});
      if(cacheable(response))await cache.put(path,response);
    }));
    // Do not force takeover while an older page is still open.
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(/^sapice-v\d+:(static|pages)$/.test(key)&&key!==STATIC_CACHE&&key!==PAGE_CACHE)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function matchCache(cacheName,request){
  try{return await (await caches.open(cacheName)).match(request);}catch{return undefined;}
}
async function store(cacheName,request,response,maxEntries){
  if(!cacheable(response))return;
  try{
    const cache=await caches.open(cacheName);
    await cache.put(request,response);
    const keys=await cache.keys();
    const evictable=keys.filter(key=>cacheName!==STATIC_CACHE||!OFFLINE_REQUIRED.includes(new URL(key.url).pathname));
    for(const key of evictable.slice(0,Math.max(0,keys.length-maxEntries)))await cache.delete(key);
  }catch{/* storage quota or unsupported response: keep network response usable */}
}

self.addEventListener("fetch",(event)=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin||url.pathname.startsWith("/api/")||request.headers.has("authorization")||request.headers.has("range"))return;
  // The standalone vault is seeded with the worker and needs no Next runtime.
  if(!url.search && ["/offline-vault.html","/offline-vault.js","/offline-inspection.html","/offline-inspection.js"].includes(url.pathname)){
    event.respondWith((async()=>{
      const saved=await matchCache(STATIC_CACHE,request);
      if(saved)return saved;
      try{const response=await fetch(request);await store(STATIC_CACHE,request,response.clone(),500);return response;}catch{return new Response("Offline resource unavailable",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});}
    })());return;
  }
  // Never store RSC payloads, arbitrary personalized query URLs, or third-party data.
  if(request.mode==="navigate"&&publicPage(url)){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        await store(PAGE_CACHE,request,response.clone(),100);
        return response;
      }catch{
        return (await matchCache(PAGE_CACHE,request))||(await matchCache(STATIC_CACHE,request))||(await matchCache(STATIC_CACHE,url.pathname.startsWith("/en")?"/en/offline":"/sr/offline"))||new Response("Offline",{status:503,headers:{"Content-Type":"text/plain"}});
      }
    })());
    return;
  }
  if(["style","script","image","font"].includes(request.destination)&&!url.search&&
    (url.pathname.startsWith("/_next/static/")||/^\/(icon[^/]*|images\/.*)$/.test(url.pathname))){
    event.respondWith((async()=>{
      const cached=await matchCache(STATIC_CACHE,request);
      if(cached)return cached;
      try{
        const response=await fetch(request);
        await store(STATIC_CACHE,request,response.clone(),500);
        return response;
      }catch{return new Response("",{status:503});}
    })());
  }
});
