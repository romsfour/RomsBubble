// Offline support: the game is served from the cache right away, and the cache
// is refreshed in the background so the next launch gets the latest version.
// Bump CACHE_NAME when the list of files changes.
const CACHE_NAME = 'romsbubble-v1';
const APP_FILES = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './src/audio.js',
  './src/config.js',
  './src/effects.js',
  './src/game.js',
  './src/grid.js',
  './src/input.js',
  './src/main.js',
  './src/physics.js',
  './src/random.js',
  './src/render.js',
  './src/rules.js',
  './src/storage.js',
  './src/ui.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// `cache: 'reload'` and `'no-cache'` skip the browser's HTTP cache, which would
// otherwise hand back the previous version for a few minutes after a deploy.
async function precache() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(
    APP_FILES.map(async (url) => {
      const response = await fetch(new Request(url, { cache: 'reload' }));
      if (!response.ok) {
        throw new Error(`RomsBubble: cannot cache ${url} (HTTP ${response.status})`);
      }
      await cache.put(url, response);
    }),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

async function refresh(cache, request) {
  // A navigation request cannot be re-created with options, so fetch its URL instead.
  const target = request.mode === 'navigate' ? request.url : request;
  const response = await fetch(target, { cache: 'no-cache' });
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function cachedThenRefresh(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request, { ignoreSearch: true });
  const update = refresh(cache, event.request);
  if (!cached) {
    return update;
  }
  event.waitUntil(
    update.catch((error) => console.warn('RomsBubble: background refresh failed (offline?)', error)),
  );
  return cached;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return;
  }
  event.respondWith(cachedThenRefresh(event));
});
