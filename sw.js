// Offline support: saves the whole app on the phone the first time it's opened.
// Bump VERSION whenever files change so phones pick up the new version.
var VERSION = 'home-v26';
var FILES = [
  "./",
  "app.js",
  "fonts.css",
  "fonts/ArchivoBlack-400.woff2",
  "fonts/LibreBaskerville-400.woff2",
  "fonts/LibreBaskerville-400i.woff2",
  "fonts/LibreBaskerville-700.woff2",
  "fonts/MrDafoe-400.woff2",
  "icons/airfryer.png",
  "icons/home-180.png",
  "icons/home-192.png",
  "icons/home-512.png",
  "icons/ferment.png",
  "icons/oven.png",
  "icons/stove.png",
  "img/cover-home.jpg",
  "index.html",
  "manifest.webmanifest",
  "recipes.js",
  "styles.css",
  "tides.js",
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Network first (so updates show up), fall back to the saved copy when offline.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (res) {
    var copy = res.clone();
    caches.open(VERSION).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('./'); });
  }));
});
