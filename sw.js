// Network-First Offline Service Worker for Regne dels Escacs (auto-updates smoothly on iPhone!)
const CACHE_NAME = 'regne-escacs-v9';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/audio.js',
  './js/board-ui.js',
  './js/chess-engine.js',
  './js/confetti.js',
  './js/data-lessons.js',
  './js/lesson-solver.js',
  './js/data-paths.js',
  './js/data-puzzles.js',
  './js/data-videos.js',
  './js/pieces-svg.js',
  './js/video-player.js',
  './js/voice-lines.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './fonts/fredoka.woff2',
  './fonts/nunito.woff2'
];

// Recorded voice for offline use; a missing phrase must not spoil the rest
async function cacheVoice(cache) {
  const files = await (await fetch('./veu/llista.json')).json();
  await Promise.all(files.map((f) => cache.add(`./veu/${f}`).catch(() => {})));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS).then(() => cacheVoice(cache))).catch(() => {})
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

// Network-first so iPhone always gets the newest version when online, with full offline fallback
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.status === 200 && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
