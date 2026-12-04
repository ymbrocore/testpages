// Copyright 2026 Yandex LLC. All rights reserved.
'use strict';
const VERSION = 'v1';
const CACHE = 'ymbrocore-merge-smoke-s3-' + VERSION;
const PREFIX = 'ymbrocore-merge-smoke-s3-';
const url = path => new URL(path, self.location.href).href;
const assets = ['s3.html', 'style.css', 'common.js', 's3.js', 'sw-' + VERSION + '-content.json', 'sw-' + VERSION + '-theme.css'].map(url);
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(assets))));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener('message', event => {
  if (event.data?.type === 'VERSION') event.ports[0]?.postMessage({version: VERSION});
  if (event.data?.type === 'ACTIVATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const pathname = new URL(event.request.url).pathname;
    let target;
    if (pathname === new URL('sw-content.json', self.location.href).pathname) target = url('sw-' + VERSION + '-content.json');
    if (pathname === new URL('sw-theme.css', self.location.href).pathname) target = url('sw-' + VERSION + '-theme.css');
    const cached = await cache.match(target || event.request, {ignoreSearch: true});
    return cached || fetch(event.request);
  })());
});
