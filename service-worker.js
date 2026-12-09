var CACHE_NAME = "kasir-sembako-v2";
var APP_SHELL = [
    "./",
    "./index.html",
    "./css/style.css",
    "./js/database.js",
    "./js/catalog.js",
    "./js/app.js",
    "./manifest.json",
    "./assets/icons/icon.svg"
];

self.addEventListener("install", function(event) {
    event.waitUntil(caches.open(CACHE_NAME).then(function(cache) {
        return cache.addAll(APP_SHELL);
    }).then(function() {
        return self.skipWaiting();
    }));
});

self.addEventListener("activate", function(event) {
    event.waitUntil(caches.keys().then(function(keys) {
        return Promise.all(keys.filter(function(key) {
            return key.indexOf("kasir-sembako-") === 0 && key !== CACHE_NAME;
        }).map(function(key) {
            return caches.delete(key);
        }));
    }).then(function() {
        return self.clients.claim();
    }));
});

self.addEventListener("fetch", function(event) {
    if (event.request.method !== "GET") return;
    var requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin) return;

    event.respondWith(caches.match(event.request).then(function(cached) {
        if (cached) return cached;
        return fetch(event.request).then(function(response) {
            if (response.ok) {
                var copy = response.clone();
                caches.open(CACHE_NAME).then(function(cache) {
                    cache.put(event.request, copy);
                });
            }
            return response;
        }).catch(function() {
            if (event.request.mode === "navigate") return caches.match("./index.html");
            return new Response("Offline", { status: 503, statusText: "Offline" });
        });
    }));
});
