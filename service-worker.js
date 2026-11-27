// Minimal offline cache for the BCA Life Tracker PWA.
// Bump this version string whenever you change index.html so
// installed devices pick up the update instead of an old cached copy.
var CACHE_NAME = 'bca-tracker-v1';
var CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function(event){
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.addAll(CORE_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(names){
      return Promise.all(
        names.filter(function(n){ return n !== CACHE_NAME; })
             .map(function(n){ return caches.delete(n); })
      );
    })
  );
  self.clients.claim();
});

// Cache-first for our own files, network-first fallback for everything else
// (like the Google Fonts CSS/woff, which should stay fresh when online).
self.addEventListener('fetch', function(event){
  var url = new URL(event.request.url);
  var isSameOrigin = url.origin === self.location.origin;

  if(isSameOrigin){
    event.respondWith(
      caches.match(event.request).then(function(cached){
        return cached || fetch(event.request).then(function(response){
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function(cache){ cache.put(event.request, copy); });
          return response;
        });
      }).catch(function(){ return caches.match('./index.html'); })
    );
  } else {
    event.respondWith(
      fetch(event.request)
        .then(function(response){
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function(cache){ cache.put(event.request, copy); });
          return response;
        })
        .catch(function(){ return caches.match(event.request); })
    );
  }
});
