// sw.js — 版本化缓存：每次发版改 CACHE_VERSION 并 skipWaiting，避免用户一直跑旧版。
const CACHE_VERSION = 'exam-quiz-app-v4';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/store.js', 'js/app.js', 'data/questions.json', 'data/categories.json', 'manifest.json'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(ASSETS))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))); });
self.addEventListener('fetch', e => { e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); });
