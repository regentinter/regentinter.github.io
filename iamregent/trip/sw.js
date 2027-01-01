/* ============================================================
   I am Trip Regent — service worker (2026-12-27)
   경로: /iamregent/trip/sw.js · scope: /iamregent/trip/
   원칙
     - network-first: 온라인이면 항상 최신 파일을 받고, 받은 것만 캐시에 갱신
     - 캐시는 '기본 껍데기(shell)'만 — index.html · manifest · 아이콘
     - Supabase API/Storage/Auth(다른 출처) 와 ../regent-auth.js · ../img/* 는
       절대 가로채지도, 캐시하지도 않는다 → 로그인·인증샷 데이터는 항상 최신
     - 오프라인일 때만 캐시로 폴백
   ============================================================ */
var TRIP_CACHE = 'iamregent-trip-shell-v26';
var TRIP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png?v=7',
  './icon-512.png?v=7',
  './icon-maskable-512.png?v=7',
  './apple-touch-icon.png?v=7',
  './phase3-planner.js?v=p10'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(TRIP_CACHE)
      .then(function (cache) { return cache.addAll(TRIP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (k) {
          if (k.indexOf('iamregent-trip-') === 0 && k !== TRIP_CACHE) return caches.delete(k);
          return null;
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function isNeverCache(url) {
  /* Supabase · 인증 · 외부 API 는 이름으로 한 번 더 차단 (출처 검사와 이중 방어) */
  return /supabase|hotspot_posts|hotspot-photos|\/auth\/|\/rest\/v1\/|\/storage\/v1\/|\/realtime\/|\/functions\/v1\//i.test(url.pathname + url.search);
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* 1) 다른 출처(Supabase · CDN · 폰트 등)는 손대지 않는다 */
  if (url.origin !== self.location.origin) return;
  /* 2) /iamregent/trip/ 범위 밖(../regent-auth.js · ../img/* · 메인 쇼핑몰)도 손대지 않는다 */
  if (url.pathname.indexOf('/iamregent/trip/') !== 0) return;
  if (isNeverCache(url)) return;

  event.respondWith(
    fetch(req)
      .then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(TRIP_CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      })
      .catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return Response.error();
        });
      })
  );
});
