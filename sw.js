// WHEAT's service worker is scoped to the app path, so its cache namespace is too.
const SCOPE_URL = new URL(self.registration.scope);
const SCOPE_PATH = SCOPE_URL.pathname;
const APP_ROOT = new URL('./', SCOPE_URL).href;
const INDEX_URL = new URL('index.html', SCOPE_URL).href;
const VERSION_URL = new URL('version.json', SCOPE_URL).href;
const CACHE_PREFIX = 'wheat-app-' + encodeURIComponent(SCOPE_PATH) + '-';
const CACHE = CACHE_PREFIX + 'shell';
const LEGACY_CACHE = 'WHEAT-v3';
const APP_ASSETS = [
  APP_ROOT,
  INDEX_URL,
  new URL('manifest.json', SCOPE_URL).href,
  new URL('icon-192.png', SCOPE_URL).href,
  new URL('icon-512.png', SCOPE_URL).href
];

async function fetchAndCacheShell(){
  const cache = await caches.open(CACHE);
  for(const url of APP_ASSETS){
    const response = await fetch(new Request(url, { cache: 'reload' }));
    if(!response.ok || response.type !== 'basic'){
      throw new Error(`Could not cache app file: ${url} (${response.status})`);
    }
    await cache.put(url, response);
  }
}

self.addEventListener('install', event=>{
  event.waitUntil(fetchAndCacheShell());
});

self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key=>key === LEGACY_CACHE || (key.startsWith(CACHE_PREFIX) && key !== CACHE))
      .map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event=>{
  if(!event.data) return;
  if(event.data.type === 'SKIP_WAITING'){
    event.waitUntil(self.skipWaiting());
    return;
  }
  if(event.data.type !== 'PREPARE_UPDATE') return;
  event.waitUntil((async()=>{
    try{
      const version = Number(event.data.version);
      if(!Number.isSafeInteger(version) || version < 1) throw new Error('Invalid app version.');
      await fetchAndCacheShell();
      if(event.ports[0]) event.ports[0].postMessage({ ok: true, version });
    }catch(error){
      console.error('Could not prepare WHEAT update:', error);
      if(event.ports[0]) event.ports[0].postMessage({ ok: false, error: error.message });
    }
  })());
});

self.addEventListener('fetch', event=>{
  const request = event.request;
  if(request.method !== 'GET') return;
  const url = new URL(request.url);
  if(url.origin !== SCOPE_URL.origin || !url.pathname.startsWith(SCOPE_PATH)) return;

  if(url.pathname === new URL(VERSION_URL).pathname){
    event.respondWith(fetch(new Request(request, { cache: 'no-store' })));
    return;
  }

  const isNavigation = request.mode === 'navigate';
  const cacheKey = isNavigation ? INDEX_URL : request;
  event.respondWith((async()=>{
    try{
      const networkResponse = await fetch(new Request(request, { cache: 'no-cache' }));
      if(networkResponse.ok && networkResponse.type === 'basic'){
        try{
          const cache = await caches.open(CACHE);
          await cache.put(cacheKey, networkResponse.clone());
        }catch(error){
          console.warn('Could not refresh the WHEAT offline cache:', error);
        }
      }
      return networkResponse;
    }catch(error){
      const cache = await caches.open(CACHE);
      const cachedResponse = await cache.match(cacheKey) || (isNavigation ? await cache.match(APP_ROOT) : null);
      if(cachedResponse) return cachedResponse;
      throw error;
    }
  })());
});
