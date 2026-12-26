// Offline support: saves the whole app on the phone the first time it's opened.
// ALWAYS bump VERSION when any file changes. Files open straight from the saved copy,
// so without a bump phones keep using the old ones.
var VERSION = 'home-v57';
var PAGE_WAIT = 3000; // how long to wait for the internet before opening the saved page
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
  "icons/home-pot-180.png",
  "icons/home-pot-192.png",
  "icons/home-pot-512.png",
  "icons/ferment.png",
  "icons/oven.png",
  "icons/stove.png",
  "img/cover-home.jpg",
  "index.html",
  "manifest.webmanifest",
  "recipes.js",
  "styles.css",
  "vis.js"
];
// The saved copy is only ever written here, as one complete set. If any file fails to
// download, the install fails and the phone keeps its previous working copy.
// 'reload' skips the browser's own cache, so an update never saves outdated files.
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function saved(req) {
  return caches.open(VERSION).then(function (c) { return c.match(req, { ignoreSearch: true }); });
}
// The page itself: try the internet first, but use the saved copy if that is slow, fails,
// or answers with an error page.
function openPage(req) {
  return saved('./').then(function (copy) {
    var online = fetch(req, { cache: 'no-cache' });
    if (!copy) return online;
    var good = online.then(function (res) { return res.ok ? res : copy; }, function () { return copy; });
    var slow = new Promise(function (resolve) { setTimeout(function () { resolve(copy); }, PAGE_WAIT); });
    return Promise.race([good, slow]);
  });
}
// Everything else (code, styles, fonts, pictures): saved copy first, internet only if it isn't saved.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(openPage(e.request)); return; }
  e.respondWith(saved(e.request).then(function (copy) { return copy || fetch(e.request); }));
});
