// আসকরবাড়ী প্রগতি গ্রুপ — Service Worker
// নীতি: পেজ/নেভিগেশন সবসময় আগে নেটওয়ার্ক (নতুন ইন্টারফেস সঙ্গে সঙ্গে পাওয়া যায়), অফলাইনে ক্যাশ থেকে।
// স্থির ফাইল (আইকন/ছবি/ডেটা) ক্যাশ-আগে। API (Apps Script) কল কখনো ক্যাশ করা হয় না।
var CACHE_NAME = "progoti-group-v6";
var SHELL = [
  "./",
  "./index.html",
  "./seed.js",
  "./emblem-data.js",
  "./seal-data.js",
  "./logo.jpg",
  "./emblem.png",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(SHELL); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE_NAME) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var url = event.request.url;
  // API (Apps Script) কল কখনো ক্যাশ নয় — সবসময় নেটওয়ার্ক
  if (url.indexOf("script.google.com") !== -1 || event.request.method !== "GET") return;
  var isPage = event.request.mode === "navigate" || url.indexOf("index.html") !== -1 || url.endsWith("/");
  if (isPage) {
    // পেজ: নেটওয়ার্ক-আগে — নতুন সংস্করণ থাকলে সেটাই আসবে; অফলাইনে ক্যাশ
    event.respondWith(
      fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put("./index.html", copy); });
        return res;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }
  // স্থির ফাইল: ক্যাশ-আগে
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return cached || fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
        return res;
      }).catch(function () { return caches.match("./index.html"); });
    })
  );
});
