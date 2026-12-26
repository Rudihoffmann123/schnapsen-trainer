/* Legt alle Dateien am Handy ab, damit der Trainer ohne Internet läuft.
   VERSION setzt "node test/pwa-test.js --setzen", sobald sich eine Datei geändert hat. */
const VERSION = '5471a099e4';
const DATEIEN = [
  './', 'index.html', 'manifest.webmanifest', 'css/stil.css',
  'js/regeln.js', 'js/denker.js', 'js/arbeiter.js', 'js/denken.js', 'js/karten.js', 'js/bilder.js', 'js/toene.js', 'js/effekte.js', 'js/app.js', 'js/coach.js', 'js/spiel.js', 'js/uebungen.js',
  'schrift/grenze-gotisch.woff2', 'schrift/grenze.woff2', 'schrift/alegreya-sans.woff2', 'schrift/alegreya-sans-fett.woff2',
  'bilder/holz.webp', 'bilder/icon-180.png', 'bilder/icon-192.png', 'bilder/icon-512.png', 'bilder/icon-maskable-512.png',
];
const LAGER = 'schnapsen-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(LAGER)
    .then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(namen => Promise.all(namen.filter(n => n.startsWith('schnapsen-') && n !== LAGER).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(treffer => treffer || fetch(e.request)));
});
