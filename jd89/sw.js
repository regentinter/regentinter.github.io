/* ===================================================================
   중동고 89회 동기회 — 서비스워커 (jd89/ 범위 전용 · 최소 안전 버전)
   -------------------------------------------------------------------
   [하는 일]
   1) 안드로이드 크롬이 "홈 화면에 앱 설치" 창(beforeinstallprompt)을
      띄울 수 있도록 install · activate · fetch 를 제공합니다.
   2) 인터넷이 안 될 때만, 방문했던 화면과 자산을 보관본에서 꺼내 보여 줍니다.

   [절대 하지 않는 일 — 안전 규칙]
   · 로그인·인증·OAuth 복귀 주소(/auth/v1/, ?code=, ?state=, ?error=)와
     카카오(kauth.kakao.com), Supabase(supabase.co) 등 다른 도메인 요청은
     아예 가로채지 않고 그대로 통과(pass-through)시킵니다.
   · 인터넷이 되면 항상 네트워크에서 새로 받아 옵니다(network-first).
     → 오래된 HTML · JS · 데이터가 캐시에서 나오는 일이 없습니다.
   =================================================================== */
'use strict';

var SW_VERSION = '3';
var SCOPE_PATH = '/jd89/';
var CACHE_NAME = 'jd89-shell-v' + SW_VERSION;

/* 설치: 새 서비스워커를 기다리지 않고 바로 활성화 */
self.addEventListener('install', function (event) {
  event.waitUntil(self.skipWaiting());
});

/* 활성화: 예전 보관본 정리 + 열려 있는 화면 바로 제어 */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('jd89-shell-') === 0 && k !== CACHE_NAME;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* 카카오맵 타일·SDK 호스트 — 서비스워커가 절대 가로채지 않음(패스스루) */
var KMAP_PASS_THROUGH = /(^|\.)(dapi\.kakao\.com|t1\.daumcdn\.net|mts\.daumcdn\.net|map[0-9]*\.daumcdn\.net|t1\.kakaocdn\.net|mts\.kakaocdn\.net|map\.kakaocdn\.net)$/i;

/* 이 요청은 서비스워커가 손대지 않고 그대로 통과시킬지 판단 */
function isBypass(url) {
  /* 0) 카카오맵 SDK·타일(daumcdn)은 그대로 통과 */
  if (KMAP_PASS_THROUGH.test(url.hostname)) return true;
  /* 1) 다른 도메인(Supabase · Kakao · CDN 등)은 전부 패스스루 */
  if (url.origin !== self.location.origin) return true;
  /* 2) jd89/ 범위 밖도 패스스루 */
  if (url.pathname.indexOf(SCOPE_PATH) !== 0) return true;
  /* 3) 로그인·인증·OAuth 복귀(?code=, ?state=, ?error=)는 절대 가로채지 않음 */
  if (url.pathname.indexOf('/auth/') !== -1) return true;
  if (url.searchParams.has('code') || url.searchParams.has('state') ||
      url.searchParams.has('error') || url.searchParams.has('error_description')) return true;
  /* 4) 서비스워커 자신과 매니페스트는 항상 네트워크에서 */
  if (/\/sw\.js$/.test(url.pathname)) return true;
  if (/\.webmanifest$/.test(url.pathname)) return true;
  return false;
}

/* 소리 파일처럼 큰 파일은 보관하지 않음 */
function isBigAsset(url) {
  return /\.(mp3|wav|ogg|m4a|mp4)$/i.test(url.pathname);
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return; /* POST 등은 손대지 않음 */
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (isBypass(url)) return; /* respondWith 없음 = 브라우저가 원래대로 처리 (완전 패스스루) */
  event.respondWith(networkFirst(req, url));
});

function networkFirst(req, url) {
  /* 같은 파일이라도 쿼리(?v= 등)는 보관 구분에서 뺍니다 */
  var key = url.origin + url.pathname;
  var skipStore = isBigAsset(url);
  return fetch(req).then(function (res) {
    /* 정상 응답(200)만 새로 보관 — 오류 응답은 보관하지 않음 */
    if (!skipStore && res && res.ok && res.status === 200) {
      try {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put(key, copy).catch(function () {}); }).catch(function () {});
      } catch (e) {}
    }
    return res;
  }).catch(function () {
    /* === 여기부터는 "인터넷이 안 될 때"에만 실행 === */
    return caches.open(CACHE_NAME).then(function (c) { return c.match(key); }).then(function (hit) {
      if (hit) return hit;
      if (req.mode === 'navigate') return offlinePage();
      return new Response('', { status: 504, statusText: 'Offline' });
    });
  });
}

function offlinePage() {
  var html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>인터넷 연결 확인</title>' +
    '<style>body{margin:0;font-family:"Pretendard","Apple SD Gothic Neo",sans-serif;background:#FFD60A;color:#111;' +
    'display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px;box-sizing:border-box}' +
    'b{display:block;font-size:22px;font-weight:900;letter-spacing:-.03em;margin-bottom:10px}' +
    'p{margin:0 0 18px;font-size:15px;font-weight:700;line-height:1.6;word-break:keep-all}' +
    'button{font:inherit;font-weight:900;font-size:16px;background:#111;color:#FFD60A;border:0;border-radius:14px;padding:14px 22px}' +
    '</style></head><body><div><b>📡 인터넷 연결을 확인해 주세요</b>' +
    '<p>지금은 인터넷이 연결되어 있지 않아요.<br>연결한 뒤 다시 눌러 주세요.</p>' +
    '<button type="button" onclick="location.reload()">다시 시도</button></div></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
