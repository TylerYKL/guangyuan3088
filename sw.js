// 光渊纪元 3088 · Service Worker（离线缓存 / PWA）
// 首次打开时把游戏所需的全部本地文件写入缓存；之后断网也能打开并继续游玩。
const CACHE = 'guangyuan3088-v28';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './bag_icons.js',
  './game.js',
  './diorama3d.js',
  './assets/bg-b01.jpg',
  './assets/bg-b02.jpg',
  './assets/bg-b03.jpg',
  './assets/bg-b04.jpg',
  './assets/bg-corridor.jpg',
  './vendor/three.module.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (ev) => {
  if (ev.data === 'SKIP_WAITING') self.skipWaiting();
});

function cacheKey(url) {
  try { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; } catch (e) { return url; }
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  // 页面导航：网络优先；断网时回退到缓存的 index.html
  if (req.mode === 'navigate') {
    ev.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(cacheKey('./index.html'), copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html').then((r) => r || caches.match('./')).then((r) => r || new Response('离线中，无法加载页面', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } })))
    );
    return;
  }

  // 静态资源：缓存优先，同时后台刷新（stale-while-revalidate）
  ev.respondWith(
    caches.match(cacheKey(req.url), { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(cacheKey(req.url), copy)).catch(() => {});
        }
        return res;
      }).catch(() => null);
      if (cached) {
        ev.waitUntil(network.then(() => {}).catch(() => {}));
        return cached;
      }
      return network.then((res) => res || new Response('离线中，资源不可用', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } }));
    })
  );
});
