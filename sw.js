const CACHE_NAME = 'wordgames-v19';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './style.css',
  './words.json',
  './videos.json',
  './app.js',
  './art.js',
  './audio.js',
  './catalog.js',
  './cloud.js',
  './srs.js',
  './store.js',
  './videos.js',
  './helpers.js',
  './puzzles.js',
  './classic.js',
  './fast.js',
  './action.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Network-first for words.json, videos.json, and subtitle files so updates always arrive fresh!
  if (
    event.request.url.includes('words.json') ||
    event.request.url.includes('videos.json') ||
    event.request.url.includes('/subs/')
  ) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
