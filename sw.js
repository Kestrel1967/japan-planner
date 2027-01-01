/* Japan Planner - lets the app open at once, with or without internet.
   The app's files are kept on the phone and always opened from there. When a new version is published, the browser sees that this file
   changed, fetches all files of the new version into their own box, and only then offers it to the app ("Update ready").
   BUILD must be the same as in app.js and must change with every release. */
var BUILD = '3.1.0';
var PREVIEW = /\/preview\//.test(self.location.pathname);        // the preview app keeps its files apart from the real app's
var PREFIX = PREVIEW ? 'jp-preview-' : 'japan-planner-', CACHE = PREFIX + BUILD;
var FILES = ['./', 'index.html', 'style.css', 'config.js', 'fflate.js', 'schema.js', 'xl.js', 'api.js', 'map.js', 'app.js', 'lib/maplibre-gl.js', 'lib/maplibre-gl.css', 'lib/pmtiles.js', 'template.js', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }));   // all or nothing
});
self.addEventListener('activate', function (e) {                 // the new version is in use: the boxes of older versions go
  e.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf(PREFIX) === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('message', function (e) {
  if (e.data === 'build' && e.ports[0]) e.ports[0].postMessage(BUILD);
  if (e.data === 'use') self.skipWaiting();
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url), base = new URL('./', self.location.href);
  if (e.request.method !== 'GET' || url.origin !== base.origin || url.pathname.indexOf(base.pathname) !== 0) return;   // Google goes straight out
  if (!PREVIEW && url.pathname.indexOf(base.pathname + 'preview') === 0) return;                                        // the preview app looks after itself
  if (url.pathname.indexOf(base.pathname + 'maps/') === 0) return;                                                      // the city maps: map.js keeps them itself
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true });
  }).then(function (m) { return m || fetch(e.request); }));
});
