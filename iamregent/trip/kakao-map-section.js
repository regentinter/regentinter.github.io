/* ==========================================================================
   I am Trip Regent · 네이버 지도 v3 지도 섹션 (기존 파일명 유지) — kakao-map-section.js
   --------------------------------------------------------------------------
   [2026-12-30 #51782] 지도 엔진: Naver Maps v3 (KO language=ko · EN/TH language=en)
     · 파일명은 기존 호환을 위해 kakao-map-section.js 그대로 (API: window.IamregentKakaoMap / window.IamregentNaverMap)
     · 지도 타일·마커·클러스터·클릭·GPS 전부 Naver Maps v3. Kakao 지도 SDK 는 쓰지 않는다.
     · 주소 역지오코딩(내 핀)·플래너 숙소 주소 검색만 필요할 때만 Kakao Geocoding 을 지연 로드(지도 엔진 아님).
   필요 파일: spots-data.js (window.IAMREGENT_MAP_DATA) + kakao-map-section.css
   HTML:
     <link rel="stylesheet" href="/iamregent/trip/kakao-map-section.css">
     <div id="ikm-root" data-ikm-root></div>
     <script src="/iamregent/trip/spots-data.js"></script>
     <script>window.IAMREGENT_NAVER_MAP_KEY = 'zcf7ytuta2';</script>
     <script src="/iamregent/trip/kakao-map-section.js" data-naver-key="zcf7ytuta2"></script>
   옵션 (선택): window.IAMREGENT_KAKAO_MAP_OPTIONS = {
      lang:'ko'|'en'|'th', key:'', mount:'#ikm-root',
      imgOverride:{ hansamo:'img/hansamo-card.webp' }, imgBase:'',
      simulateFail:false   // 테스트용: SDK 안 불러오고 폴백 UI 강제
   }
   API: window.IamregentKakaoMap.getInstance().setLang('en') / .setRegion('seoul') / .setCat('bts') / .select('yujeong') / .close()
   ========================================================================== */
(function () {
  'use strict';

  var CURRENT_SCRIPT = typeof document !== 'undefined' ? document.currentScript : null;
  var SCRIPT_KEY = (CURRENT_SCRIPT && (CURRENT_SCRIPT.getAttribute('data-naver-key') || CURRENT_SCRIPT.getAttribute('data-kakao-key'))) || '';
  var D = window.IAMREGENT_MAP_DATA;
  if (!D) { if (window.console) console.warn('[ikm] spots-data.js 를 먼저 불러와야 합니다.'); return; }

  /* [2026-12-29] 권역(region) — spots-data.js 의 D.regions · 기본 선택 'seoul'(서울권) */
  var D_REGIONS = (D.regions && D.regions.length) ? D.regions : [
    { k: 'all', label: { ko: '전체', en: 'All', th: 'ทั้งหมด' } },
    { k: 'seoul', label: { ko: '서울권', en: 'Seoul', th: 'โซล' } }
  ];
  var DEFAULT_REGION = 'seoul';

  var STR = {
    ko: {
      title: '핫플 지도', regionTitle: '{r} 핫플 지도', regionsAria: '권역 선택', starsNote: '★ 에디터 추천도',
      soon: '준비 중', soonTitle: '{r} 핫플은 준비 중이에요', soonBody: '곧 추가 예정이에요! 그동안 다른 권역의 핫플을 둘러보세요.', soonFilterTitle: '이 카테고리는 아직 준비 중이에요', soonFilterBody: '곧 추가 예정이에요! 다른 카테고리를 골라 보세요.',
      hintT: '지도에서 핫플 핀을 눌러 보세요',
      hintB: '핀을 누르면 사진·별점·주소와 <b>네이버 지도 · 카카오맵 · 구글맵</b> 버튼이 여기에 열려요. 버튼을 누르면 장소 상세 화면이 열려요.',
      ttHead: '탑승 안내', ttTip: '가장 가까운 지하철역', ttHint: '네이버 지도 → 카카오맵 순서로 대중교통 길찾기를 열어 실시간 하차 알림을 켜 두세요.',
      route: '네이버 지도 길찾기 →', book: '예약 · 문의하기 →', close: '닫기',
      kakaoMap: '카카오맵', naverMap: '네이버 지도', googleMap: '구글맵', copy: '주소 복사', copied: '복사됨', share: '공유하기', shareCopied: '공유 문구를 복사했어요!', copyKrAddr: '한글 주소 복사', driverView: '기사님 화면', krCopied: '✓ 복사됨! 카카오 T·k.ride에 붙여넣기', noAddr: '주소를 확인할 수 없어요', aiBadge: 'AI 이미지',
      loading: '지도를 불러오는 중…',
      fbNote: '지도를 불러오지 못했어요. 아래 목록에서 네이버 지도로 장소를 확인하세요.',
      pillsAria: '카테고리 필터', sheetAria: '핫플 상세',
      /* [Phase 2] 직접 위치 찍기 · GPS · 도착 */
      hintTip: '빈 곳을 눌러 원하는 위치를 직접 찍을 수도 있어요',
      selTitle: '선택한 위치', selLabel: '선택한 위치', clearPin: '핀 지우기', nowLabel: '현재 위치',
      nearest: '가장 가까운 핫플', gotoSpot: '이 핫플 보기', distUnit: '',
      addrLoading: '주소를 확인하는 중…', jibun: '지번',
      gpsBtn: '📍 내 위치', gpsFinding: '현재 위치를 확인하는 중…',
      gpsOutside: "태국 위치가 감지되어 '태국에서 · 출국 전' 화면을 유지해요.",
      gpsDenied: '위치 권한이 꺼져 있어 서울 기본 지도를 보여 드려요.',
      gpsNoGeo: '이 기기에서는 위치 확인을 쓸 수 없어 서울 기본 지도를 보여 드려요.',
      selDeleted: '선택한 핀을 지웠어요'
    },
    en: {
      title: 'Hotspot map', regionTitle: '{r} hotspots', regionsAria: 'Choose a region', starsNote: '★ Editor’s rating',
      soon: 'Coming soon', soonTitle: '{r} hotspots are coming soon', soonBody: 'Coming soon! In the meantime, explore the other regions.', soonFilterTitle: 'This category is coming soon', soonFilterBody: 'Coming soon! Try another category.',
      hintT: 'Tap a hotspot pin on the map',
      hintB: 'Photo, rating, address and <b>Naver Map · KakaoMap · Google Maps</b> buttons open here. Each button opens the place page.',
      ttHead: 'How to get there', ttTip: 'Nearest station', ttHint: 'Open transit directions in Naver Map first, then KakaoMap, and turn on stop alerts.',
      route: 'Naver Map directions →', book: 'Book · Inquire →', close: 'Close',
      kakaoMap: 'KakaoMap', naverMap: 'Naver Map', googleMap: 'Google Maps', copy: 'Copy Address', copied: 'Copied', share: 'Share', shareCopied: 'Share text copied!', copyKrAddr: 'Copy Korean Address', driverView: 'Driver Screen', krCopied: '✓ Copied! Paste into Kakao T · k.ride', noAddr: 'Address unavailable', aiBadge: 'AI image',
      loading: 'Loading the map…',
      fbNote: 'Couldn’t load the map. Use the list below to check the place on Naver Map.',
      pillsAria: 'Filter hotspots by category', sheetAria: 'Hotspot details',
      hintTip: 'You can also tap an empty spot on the map to drop your own pin',
      selTitle: 'Selected Location', selLabel: 'Selected Location', clearPin: 'Clear pin', nowLabel: 'Current location',
      nearest: 'Closest hotspot', gotoSpot: 'View hotspot', distUnit: '',
      addrLoading: 'Checking the address…', jibun: 'Jibun',
      gpsBtn: '📍 My Location', gpsFinding: 'Checking your current location…',
      gpsOutside: "We detected a location in Thailand — keeping the ‘In Thailand · Pre-Trip’ view.",
      gpsDenied: 'Location permission is off, so we are showing the default Seoul map.',
      gpsNoGeo: 'Location is not available on this device — showing the default Seoul map.',
      selDeleted: 'Pin removed'
    },
    th: {
      title: 'แผนที่ฮอตสปอต', regionTitle: 'ฮอตสปอต{r}', regionsAria: 'เลือกภูมิภาค', starsNote: '★ คะแนนแนะนำโดยกองบรรณาธิการ',
      soon: 'เร็ว ๆ นี้', soonTitle: 'ฮอตสปอต{r} กำลังเตรียมการ', soonBody: 'กำลังจะเพิ่มเร็ว ๆ นี้! ระหว่างนี้ลองดูสถานที่ยอดนิยมในภูมิภาคอื่นก่อนนะคะ', soonFilterTitle: 'หมวดนี้กำลังเตรียมการ', soonFilterBody: 'กำลังจะเพิ่มเร็ว ๆ นี้! ลองเลือกหมวดอื่นก่อนนะคะ',
      hintT: 'แตะหมุดสถานที่บนแผนที่',
      hintB: 'รูป คะแนน ที่อยู่ และปุ่ม <b>Naver Map · KakaoMap · Google Maps</b> จะแสดงที่นี่ กดปุ่มเพื่อเปิดหน้าสถานที่',
      ttHead: 'วิธีไป', ttTip: 'สถานีรถไฟใต้ดินใกล้สุด', ttHint: 'เปิดเส้นทางขนส่งสาธารณะใน Naver Map ก่อน แล้วค่อย KakaoMap พร้อมเปิดแจ้งเตือนถึงป้าย',
      route: 'เส้นทาง Naver Map →', book: 'จอง · สอบถาม →', close: 'ปิด',
      kakaoMap: 'KakaoMap', naverMap: 'Naver Map', googleMap: 'Google Maps', copy: 'คัดลอกที่อยู่', copied: 'คัดลอกแล้ว', share: 'แชร์', shareCopied: 'คัดลอกข้อความแชร์แล้ว!', copyKrAddr: 'คัดลอกที่อยู่เกาหลี', driverView: 'ให้คนขับดู', krCopied: '✓ คัดลอกแล้ว! วางใน Kakao T · k.ride', noAddr: 'ไม่พบที่อยู่', aiBadge: 'ภาพ AI',
      loading: 'กำลังโหลดแผนที่…',
      fbNote: 'โหลดแผนที่ไม่ได้ — ใช้รายการด้านล่างเพื่อตรวจสอบสถานที่บน Naver Map',
      pillsAria: 'ตัวกรองตามหมวดหมู่', sheetAria: 'รายละเอียดสถานที่',
      hintTip: 'แตะพื้นที่ว่างบนแผนที่เพื่อปักหมุดตำแหน่งที่ต้องการได้เอง',
      selTitle: 'ตำแหน่งที่เลือก', selLabel: 'ตำแหน่งที่เลือก', clearPin: 'ลบหมุด', nowLabel: 'ตำแหน่งปัจจุบัน',
      nearest: 'สถานที่ใกล้ที่สุด', gotoSpot: 'ดูสถานที่นี้', distUnit: '',
      addrLoading: 'กำลังตรวจสอบที่อยู่…', jibun: 'ที่ดิน',
      gpsBtn: '📍 ตำแหน่งของฉัน', gpsFinding: 'กำลังตรวจสอบตำแหน่งปัจจุบัน…',
      gpsOutside: "ตรวจพบตำแหน่งในไทย — จึงคงหน้าจอ 'ที่ไทย · ก่อนเดินทาง' ไว้",
      gpsDenied: 'สิทธิ์เข้าถึงตำแหน่งปิดอยู่ จึงแสดงแผนที่โซลค่าเริ่มต้นให้ก่อน',
      gpsNoGeo: 'อุปกรณ์นี้ไม่รองรับการระบุตำแหน่ง จึงแสดงแผนที่โซลค่าเริ่มต้นให้ก่อน',
      selDeleted: 'ลบหมุดที่เลือกแล้ว'
    }
  };

  /* [2027-01-01 #58280 #58283] ❄️ 눈썰매장·스키장 — 겨울 시즌 한정 지도 범례 (12월 1일 ~ 3월 8일)
     · 범례 점 색 = 지도 핀 색(#0EA5E9 아이스 블루, spots-data.js 8곳 catColor)
     · 시즌 밖이면 _hintHtml 이 이 항목을 자동으로 그리지 않는다 (3/8 이후 수동 수정 불필요) */
  var SNOW_LEGEND = {
    color: '#0EA5E9',
    ico: '❄️',
    label: { ko: '눈썰매장 · 스키장', en: 'Sledding · Ski', th: 'ลานเลื่อนหิมะ · สกี' }
  };
  function snowSeasonNow(now) {
    var d = now || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return m === 12 || m <= 2 || (m === 3 && day <= 8);   /* Dec 1 – Mar 8 */
  }

  /* [2026-12-30 #51841] 핫플 메타 배지 — 소요시간 · 성격 · 식사 시간대 (3언어) */
  var ACT_META = {
    photo: { ico: '📸', label: { ko: '포토스팟', en: 'Photo spot', th: 'จุดถ่ายรูป' } },
    activity: { ico: '🎭', label: { ko: '체험·액티비티', en: 'Activity', th: 'กิจกรรม' } },
    shopping: { ico: '🛍️', label: { ko: '쇼핑', en: 'Shopping', th: 'ช้อปปิ้ง' } },
    cafe: { ico: '☕', label: { ko: '카페', en: 'Café', th: 'คาเฟ่' } },
    food: { ico: '🍽️', label: { ko: '식사', en: 'Meal', th: 'มื้ออาหาร' } },
    club: { ico: '🎧', label: { ko: '클럽', en: 'Club', th: 'คลับ' } },
    fortune: { ico: '🔮', label: { ko: '방송 권역', en: 'Broadcast area', th: 'พื้นที่รายการ' } }
  };
  var MEAL_META = {
    lunch: { ico: '🍽️', label: { ko: '점심 추천', en: 'Lunch', th: 'มื้อกลางวัน' } },
    dinner: { ico: '🌙', label: { ko: '저녁 추천', en: 'Dinner', th: 'มื้อเย็น' } },
    both: { ico: '🍽️', label: { ko: '점심·저녁 OK', en: 'Lunch · Dinner', th: 'กลางวัน·เย็น' } }
  };
  function fmtDurMin(m, lang) {
    m = +m || 0; if (!m) return '';
    if (lang === 'en') { if (m < 60) return '~' + m + ' min'; var h = Math.round((m / 60) * 10) / 10; return '~' + String(h).replace(/\.0$/, '') + ' hr'; }
    if (lang === 'th') { if (m < 60) return '~' + m + ' นาที'; var h2 = Math.round((m / 60) * 10) / 10; return '~' + String(h2).replace(/\.0$/, '') + ' ชม.'; }
    if (m < 60) return '약 ' + m + '분';
    var h3 = Math.round((m / 60) * 10) / 10; return '약 ' + String(h3).replace(/\.0$/, '') + '시간';
  }
  /* 지도 타일 언어: KO → ko, EN/TH → en (네이버 지도 태국어 타일 미지원) */
  function mapLangOf(lang) { return normLang(lang) === 'ko' ? 'ko' : 'en'; }

  /* Kakao Geocoding(지연 로드) — 지도 엔진이 아니라 내 핀 주소 표시·플래너 숙소 주소 검색에만 사용 */
  function loadKakaoGeo() {
    if (window.kakao && window.kakao.maps && window.kakao.maps.services && window.kakao.maps.load) {
      return new Promise(function (resolve, reject) {
        try { window.kakao.maps.load(function () { resolve(window.kakao.maps.services); }); } catch (e) { reject(e); }
      });
    }
    if (window.__ikmKakaoGeoPromise) return window.__ikmKakaoGeoPromise;
    var key = window.IAMREGENT_KAKAO_GEOCODE_KEY || window.IAMREGENT_KAKAO_MAP_KEY || '36105e9897b8d635c781b17520186ad8';
    window.__ikmKakaoGeoPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.type = 'text/javascript'; s.async = true;
      s.src = 'https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&libraries=services&appkey=' + encodeURIComponent(key);
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; window.__ikmKakaoGeoPromise = null; reject(new Error('Kakao geocoder timeout')); } }, 8000);
      s.onload = function () {
        if (done) return;
        try { window.kakao.maps.load(function () { if (done) return; done = true; clearTimeout(timer); resolve(window.kakao.maps.services); }); }
        catch (e) { done = true; clearTimeout(timer); window.__ikmKakaoGeoPromise = null; reject(e); }
      };
      s.onerror = function () { if (done) return; done = true; clearTimeout(timer); window.__ikmKakaoGeoPromise = null; reject(new Error('Kakao geocoder load error')); };
      document.head.appendChild(s);
    });
    return window.__ikmKakaoGeoPromise;
  }
  window.IamregentTripGeo = { load: loadKakaoGeo };

  var CLUSTER_STYLES = [
    { width: '44px', height: '44px', background: '#FEE500', border: '2px solid #191919', color: '#191919', borderRadius: '22px', textAlign: 'center', lineHeight: '40px', fontSize: '14px', fontWeight: '800' },
    { width: '52px', height: '52px', background: '#FEE500', border: '3px solid #3B6DFC', color: '#191919', borderRadius: '26px', textAlign: 'center', lineHeight: '46px', fontSize: '16px', fontWeight: '800' },
    { width: '60px', height: '60px', background: '#3B6DFC', border: '3px solid #FEE500', color: '#ffffff', borderRadius: '30px', textAlign: 'center', lineHeight: '54px', fontSize: '19px', fontWeight: '800' }
  ];

  // ---------------- action icons (inline SVG · original clean geometry) ----------------
  /* [2026-12-28 steering] 액션 3버튼 — 둥근 사각 앱 아이콘 배지 + 짧은 라벨 (1:1:1 · 클리핑 0) */
  var ICON_KAKAO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.9c-4.45 0-8 3.45-8 7.8 0 5.75 7.05 12.25 7.6 12.65.24.17.56.17.8 0 .55-.4 7.6-6.9 7.6-12.65 0-4.35-3.55-7.8-8-7.8z" fill="#191919"/><circle cx="12" cy="9.75" r="3.05" fill="#FEE500"/></svg>';
  var ICON_NAVER = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.8 3.6h4.4l5.6 8.7V3.6h4.4v16.8h-4.4l-5.6-8.7v8.7H4.8z" fill="#03C75A"/></svg>';  /* [2026-12-30 #50928] 흰 배경 3버튼 통일 → 네이버 그린 N */
  var ICON_GMAP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><defs><clipPath id="ikm-gmp-clip"><path d="M12 1.9c-4.45 0-8 3.45-8 7.8 0 5.75 7.05 12.25 7.6 12.65.24.17.56.17.8 0 .55-.4 7.6-6.9 7.6-12.65 0-4.35-3.55-7.8-8-7.8z"/></clipPath></defs><g clip-path="url(#ikm-gmp-clip)"><rect x="3" y="1" width="9" height="10.3" fill="#EA4335"/><rect x="12" y="1" width="9" height="10.3" fill="#FBBC04"/><rect x="3" y="11.3" width="9" height="12" fill="#34A853"/><rect x="12" y="11.3" width="9" height="12" fill="#4285F4"/></g><circle cx="12" cy="9.75" r="3.05" fill="#FFFFFF"/><circle cx="12" cy="9.75" r="1.35" fill="#4285F4"/></svg>';
  var ICON_SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="6.2" cy="12" r="2.85"/><circle cx="17.8" cy="5.5" r="2.85"/><circle cx="17.8" cy="18.5" r="2.85"/></g><path d="M8.9 10.6l6.3-3.6M8.9 13.4l6.3 3.6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var ICON_TT_SUB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16"/><path d="m8 21-2-4"/><path d="m16 21 2-4"/><path d="M8.5 15h.01"/><path d="M15.5 15h.01"/></svg>';
  var ICON_CLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="8" y="2.8" width="8" height="4" rx="1.2"/><path d="M16 4.8h1.4A2.4 2.4 0 0 1 19.8 7.2v11.4a2.4 2.4 0 0 1-2.4 2.4H6.6a2.4 2.4 0 0 1-2.4-2.4V7.2A2.4 2.4 0 0 1 6.6 4.8H8"/></svg>';
  /* [2026-12-29] 기사님 화면 버튼 아이콘 — 앞모습 자동차 (currentColor) */
  var ICON_DRIVER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.6 11.2l1.7-4.1A2.3 2.3 0 0 1 8.5 5.6h7a2.3 2.3 0 0 1 2.2 1.5l1.7 4.1"/><rect x="2.8" y="11.2" width="18.4" height="6.6" rx="2.1"/><path d="M6.6 17.8v1.6M17.4 17.8v1.6"/><circle cx="7.4" cy="14.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="16.6" cy="14.5" r="1.1" fill="currentColor" stroke="none"/></svg>';

  // Kakao MarkerClusterer: calculator(클러스터 개수) → styles 배열 인덱스, texts(개수) → 표시 숫자
  function clusterStyleIndex(n) {
    if (n >= 9) return 2;
    if (n >= 5) return 1;
    return 0;
  }
  function clusterText(n) { return String(n); }

  // ---------------- utils ----------------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function normLang(l) { l = String(l || '').toLowerCase().slice(0, 2); return (l === 'en' || l === 'th') ? l : 'ko'; }
  function catOf(k) { for (var i = 0; i < D.cats.length; i++) if (D.cats[i].k === k) return D.cats[i]; return D.cats[D.cats.length - 1]; }
  /* [2026-12-29] 권역에 따라 실제 포함 지역 이름으로 보정 — 서울권의 outskirts 는 도봉·쌍문(2곳), 경기·인천권은 양평(1곳) */
  var ZONE_LABEL_BY_REGION = {
    outskirts: {
      seoul: { ko: '도봉·쌍문', en: 'Dobong·Ssangmun', th: 'โดบง·ซังมุน' },
      gyeonggi: { ko: '양평', en: 'Yangpyeong', th: 'ยางพยอง' }
    }
  };
  function zoneLabel(k, lang, region) {
    var ov = ZONE_LABEL_BY_REGION[k] && region && ZONE_LABEL_BY_REGION[k][region];
    if (ov) return ov[lang] || ov.ko;
    for (var i = 0; i < D.zones.length; i++) if (D.zones[i].k === k) return D.zones[i].label[lang] || D.zones[i].label.ko;
    return k;
  }
  function inZone(s, z) {
    if (z === 'all') return true;
    if (z === 'best') return !!s.best;
    if (z === 'bts') return s.cat === 'bts';
    return s.zone === z;
  }
  /* [2026-12-29 #49581] 지도 상단 칩 = 리스트 하단 카테고리 칩과 같은 조건 (region + category) */
  function inCat(s, c) {
    if (!c || c === 'all') return true;
    return s.cat === c;
  }
  /* [2026-12-29] 권역 탭 — 실제 위치 기준 (seoul 기본 · gyeonggi · gangwon · busan · jeju · gyeongju-jeonju) */
  function regionDef(k) {
    for (var i = 0; i < D_REGIONS.length; i++) if (D_REGIONS[i].k === k) return D_REGIONS[i];
    return null;
  }
  function regionLabel(k, lang) {
    var r = regionDef(k);
    return r ? (r.label[lang] || r.label.ko) : k;
  }
  function inRegion(s, r) {
    if (!r || r === 'all') return true;
    return (s.region || DEFAULT_REGION) === r;
  }
  function spotCountInRegion(k) {
    if (!k || k === 'all') return D.spots.length;
    return D.spots.filter(function (s) { return inRegion(s, k); }).length;
  }
  function spotsInZone(z) { return D.spots.filter(function (s) { return inZone(s, z); }); }
  function fmtStars(n) {
    n = Math.max(0, Math.min(5, parseInt(n, 10) || 0));
    var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '★' : '☆';
    return s;
  }
  function isMobileView() { return window.matchMedia && window.matchMedia('(max-width: 768px)').matches; }
  function isTel(u) { return /^tel:/i.test(u || ''); }

  function pinSvg(color, w, h, active, isBts) {
    var stroke = active ? '#3B6DFC' : '#FFFFFF';
    var sw = active ? 3.6 : 2.4;
    var inner = isBts
      ? '<path d="M17 22.6 C16.6 22.2 11.2 18.6 11.2 14.7 C11.2 12.6 12.8 11 14.8 11 C15.8 11 16.6 11.5 17 12.3 C17.4 11.5 18.2 11 19.2 11 C21.2 11 22.8 12.6 22.8 14.7 C22.8 18.6 17.4 22.2 17 22.6 Z" fill="#ffffff"/>'
      : '<circle cx="17" cy="16.6" r="5" fill="#ffffff"/>';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 34 44">' +
      '<path d="M17 1.9C8.9 1.9 2.4 8.4 2.4 16.5c0 10.3 12.1 22.5 13.5 23.9a1.5 1.5 0 0 0 2.2 0c1.4-1.4 13.5-13.6 13.5-23.9 0-8.1-6.5-14.6-14.6-14.6z" fill="' + color + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>' +
      inner + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* [Phase 2] 직접 위치 찍기 — 내 핀(SVG · #111827 / #FDC121) · GPS 파란 점 */
  var SELPIN_SVG = '<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><path d="M17 1.9C8.9 1.9 2.4 8.4 2.4 16.5c0 10.3 12.1 22.5 13.5 23.9a1.5 1.5 0 0 0 2.2 0c1.4-1.4 13.5-13.6 13.5-23.9 0-8.1-6.5-14.6-14.6-14.6z" fill="#111827" stroke="#FDC121" stroke-width="2.6"/><circle cx="17" cy="16.6" r="5.6" fill="#FDC121"/><path d="M17 12.9l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="#111827"/></svg>';
  var GPSDOT_HTML = '<div class="ikm-gpsdot" data-ikm-gpsdot aria-hidden="true"><span class="ikm-gpsdot-ring"></span><span class="ikm-gpsdot-core"></span></div>';

  /* 대한민국(본토) 대략 범위 — 인천공항·서울·제주 포함 */
  function inKorea(lat, lng) {
    return typeof lat === 'number' && typeof lng === 'number' &&
      lat >= 33.0 && lat <= 38.7 && lng >= 124.5 && lng <= 131.9;
  }
  /* [2026-12-28] 큰 지도 버튼 → 대중교통 길찾기
     · 카카오맵 /link/by/traffic/{출발지명,lat,lng}/{도착지명,lat,lng}  (link/to 는 target=car 자동차, link/search 는 검색)
     · 네이버지도 /p/directions/{출발지lng,lat,명}/{도착지lng,lat,명}/-/transit  (실브라우저에서 대중교통 경로 목록 확인)
     · 한국 GPS(gpsPos)가 있으면 '현재 위치 → 장소', 없으면 '인천공항 T1 → 장소' (공항버스·목적지 칸과 같은 폴백) */
  function transitOrigin() {
    var o = window.TRIP_AIRPORT_ORIGIN;
    if (o && isFinite(o.lat) && isFinite(o.lng)) return { name: o.name || '인천공항 T1', lat: Number(o.lat), lng: Number(o.lng) };
    return { name: '인천공항 T1', lat: 37.4497, lng: 126.4505 };
  }
  function transitUrl(o, name, lat, lng) {
    return 'https://map.kakao.com/link/by/traffic/' + encodeURIComponent(o.name) + ',' + o.lat + ',' + o.lng + '/' + encodeURIComponent(name) + ',' + lat + ',' + lng;
  }
  function naverTransitUrl(o, name, lat, lng) {
    return 'https://map.naver.com/p/directions/' + o.lng + ',' + o.lat + ',' + encodeURIComponent(o.name) + '/' + lng + ',' + lat + ',' + encodeURIComponent(name) + '/-/transit';
  }
  /* Haversine 거리(m) */
  function haversine(lat1, lng1, lat2, lng2) {
    var R = 6371000, toRad = Math.PI / 180;
    var dLat = (lat2 - lat1) * toRad, dLng = (lng2 - lng1) * toRad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function fmtDist(m) {
    if (!isFinite(m)) return '';
    if (m < 1000) return Math.max(1, Math.round(m)) + 'm';
    return (m / 1000).toFixed(m >= 10000 ? 0 : 1) + 'km';
  }

  var instances = [];

  // ---------------- Widget ----------------
  function Widget(mount, opts) {
    var self = this;
    self.opts = opts || {};
    self.root = mount;
    self.lang = normLang(self.opts.lang || (document.documentElement && document.documentElement.lang) || 'ko');
    self.key = self.opts.key || window.IAMREGENT_NAVER_MAP_KEY || window.IAMREGENT_KAKAO_MAP_KEY || SCRIPT_KEY || '';
    self.clusterMarkers = [];
    self.cat = 'all';
    self.region = (self.opts.region && regionDef(self.opts.region)) ? self.opts.region : DEFAULT_REGION;
    self.selected = null;
    self.ready = false;
    self.fallback = false;
    self.markersById = {};
    self.markerList = [];
    self._sheetTimer = null;
    /* [Phase 2] 내 핀 · GPS 상태 */
    self.selPin = null;
    self.selOverlay = null;
    self.gpsOverlay = null;
    self.gpsPos = null;
    self.sheetIsSel = false;
    self.lastSpotClickAt = 0;
    self._geoToken = 0;
    self._geocoder = null;
    self._toastTimer = null;
    self._pendingGps = null;
    self._geoStartAt = 0;
    self._focusPin = null;

    self.root.classList.add('ikm');
    self.root.setAttribute('data-lang', self.lang);
    self._renderSkeleton();
    self._bind();
    self._boot();
  }

  Widget.prototype._t = function () { return STR[this.lang] || STR.ko; };

  /* [2026-12-29] 권역 탭 (1단 · 지도 최상단) — 전체 / 서울권(기본) / 경기·인천권 / 강원권 / 부산권 / 제주권 / 경주·전주 */
  Widget.prototype._regionsHtml = function () {
    var self = this, T = self._t();
    return D_REGIONS.map(function (r) {
      var n = spotCountInRegion(r.k);
      var on = r.k === self.region;
      var soon = n === 0;
      return '<button type="button" class="ikm-region' + (on ? ' is-on' : '') + (soon ? ' is-soon' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-ikm-region="' + esc(r.k) + '">' +
        esc(regionLabel(r.k, self.lang)) + (soon ? ' <span class="ikm-soon">' + esc(T.soon) + '</span>' : ' <b>' + n + '</b>') + '</button>';
    }).join('');
  };

  Widget.prototype._titleText = function () {
    var T = this._t();
    if (this.region === 'all' || catSpansRegions(this.cat)) return T.title;
    return String(T.regionTitle || '{r}').replace('{r}', regionLabel(this.region, this.lang));
  };

  /* [2026-12-29 #49581] 카테고리 필터(2단) — 리스트 하단 칩(hspChipDefs)과 같은 순서·같은 이름·같은 개수.
     전체(✨) + other 제외 · 선택한 권역 안에 0곳인 카테고리는 숨김 */
  Widget.prototype._pillsHtml = function () {
    var self = this;
    var base = D.spots.filter(function (s) { return inRegion(s, self.region); });
    var defs = [{ k: 'all', ico: '✨', label: { ko: '전체', en: 'All', th: 'ทั้งหมด' } }];
    var pillCount = function (k) {
      if (k === 'all') return base.length;
      if (catSpansRegions(k)) return fortuneTotal();
      return base.filter(function (s) { return s.cat === k; }).length;
    };
    D.cats.forEach(function (c) {
      /* [2026-12-31] '기타(other)' 도 칩으로 노출 — 칩 합계 = 전체 수 */
      if (pillCount(c.k) > 0) defs.push(c);
    });
    return defs.map(function (c) {
      var n = pillCount(c.k);
      var on = c.k === self.cat;
      return '<button type="button" class="ikm-pill' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-ikm-cat="' + esc(c.k) + '">' +
        (c.ico ? c.ico + ' ' : '') + esc(c.label[self.lang] || c.label.ko) + ' <b>' + n + '</b></button>';
    }).join('');
  };

  /* [2026-12-31] 권역·칩 개수 100% 합산 일치 — 운명전쟁49 권역(areaOnly)도 권역별로 센다:
     전체 42 = 서울 38(핫플 35 + 권역 3) + 경기·인천 1 + 강원 1 + 충청 2(천안·대전).
     '전체' 수 = 칩 합계 (기존엔 fortune 만 권역을 넘나들어 서울 38 vs 칩 합 40 불일치). */
  function catSpansRegions(c) { return false; }
  function fortuneTotal() { return D.spots.filter(function (s) { return s.cat === 'fortune'; }).length; }
  Widget.prototype._visibleSpots = function () {
    var self = this;
    return D.spots.filter(function (s) {
      if (catSpansRegions(self.cat)) return inCat(s, self.cat);
      return inRegion(s, self.region) && inCat(s, self.cat);
    });
  };

  Widget.prototype._updateHead = function () {
    var T = this._t(), self = this;
    if (self.elTitle) self.elTitle.textContent = self._titleText();
    if (self.elCount) self.elCount.textContent = String(self._visibleSpots().length);
    if (self.elRegions) { self.elRegions.setAttribute('aria-label', T.regionsAria); self.elRegions.innerHTML = self._regionsHtml(); }
    if (self.elPills) {
      self.elPills.setAttribute('aria-label', T.pillsAria);
      self.elPills.innerHTML = self._pillsHtml();
      self.elPills.hidden = spotCountInRegion(self.region) === 0;
    }
  };

  Widget.prototype._emptyHtml = function (variant) {
    var T = this._t(), rl = regionLabel(this.region, this.lang);
    var regionEmpty = spotCountInRegion(this.region) === 0;
    var t = regionEmpty ? String(T.soonTitle || '').replace('{r}', rl) : (T.soonFilterTitle || '');
    var b = regionEmpty ? (T.soonBody || '') : (T.soonFilterBody || '');
    if (variant === 'side') {
      return '<div class="ikm-hint ikm-hint--soon"><div class="ikm-hint-ico" aria-hidden="true">🗺️</div><b>' + esc(t) + '</b><p>' + esc(b) + '</p></div>';
    }
    return '<div class="ikm-empty-ico" aria-hidden="true">🗺️</div><b>' + esc(t) + '</b><p>' + esc(b) + '</p>';
  };

  Widget.prototype._showEmpty = function (empty) {
    if (!this.elEmpty) return;
    if (!empty) { this.elEmpty.hidden = true; return; }
    this.elEmpty.innerHTML = this._emptyHtml();
    this.elEmpty.hidden = false;
  };

  Widget.prototype._hintHtml = function () {
    var T = this._t();
    var legend = D.cats.map(function (c) {
      return '<li><span class="ikm-dot" style="background:' + c.color + '"></span>' + c.ico + ' ' + esc(c.label[this.lang] || c.label.ko) + '</li>';
    }, this).join('');
    /* [2027-01-01 #58280 #58283] ❄️ 눈썰매장·스키장 — 겨울 시즌(12/1~3/8)에만 범례에 표시 */
    if (snowSeasonNow()) {
      legend += '<li data-ikm-snow-legend><span class="ikm-dot" style="background:' + SNOW_LEGEND.color + '"></span>' + SNOW_LEGEND.ico + ' ' + esc(SNOW_LEGEND.label[this.lang] || SNOW_LEGEND.label.ko) + '</li>';
    }
    return '<div class="ikm-hint">' +
      '<div class="ikm-hint-head"><span class="ikm-hint-ico" aria-hidden="true">🗺️</span>' +
      '<b>' + esc(T.hintT) + '</b></div>' +
      '<p class="ikm-hint-lead">' + T.hintB + '</p>' +
      '<ul class="ikm-hint-list">' + legend + '</ul>' +
      '<p class="ikm-hint-tip"><span aria-hidden="true">📌</span> ' + esc(T.hintTip) + '</p>' +
      '</div>';
  };

  Widget.prototype._renderSkeleton = function () {
    var T = this._t();
    this.root.innerHTML =
      '<div class="ikm-head">' +
        '<div class="ikm-head-top">' +
          '<h2 class="ikm-title"><span class="ikm-ico" aria-hidden="true">🗺️</span> <span data-ikm-title>' + esc(this._titleText()) + '</span> <span class="ikm-count" data-ikm-count>' + spotCountInRegion(this.region) + '</span></h2>' +
          '<span class="ikm-starnote" data-ikm-starnote>' + esc(T.starsNote) + '</span>' +
        '</div>' +
        '<div class="ikm-regions" role="tablist" aria-label="' + esc(T.regionsAria) + '" data-ikm-regions>' + this._regionsHtml() + '</div>' +
        '<div class="ikm-pills" role="tablist" aria-label="' + esc(T.pillsAria) + '" data-ikm-pills>' + this._pillsHtml() + '</div>' +
      '</div>' +
      '<div class="ikm-body" data-ikm-body>' +
        '<div class="ikm-mapcol">' +
          '<div class="ikm-mapwrap">' +
            '<div class="ikm-map" data-ikm-map></div>' +
            '<div class="ikm-loading" data-ikm-loading><span class="ikm-spin" aria-hidden="true"></span>' + esc(T.loading) + '</div>' +
            '<div class="ikm-empty" data-ikm-empty role="status" hidden></div>' +
            '<button type="button" class="ikm-gps" data-ikm-gps aria-label="' + esc(T.gpsBtn) + '"><span data-ikm-gps-lbl>' + esc(T.gpsBtn) + '</span></button>' +
            '<div class="ikm-toast" data-ikm-toast role="status" aria-live="polite" hidden></div>' +
          '</div>' +
        '</div>' +
        '<aside class="ikm-side" data-ikm-side>' + this._hintHtml() + '</aside>' +
      '</div>' +
      '<div class="ikm-fallback" data-ikm-fallback hidden></div>' +
      '<div class="ikm-sheet-bg" data-ikm-sheet-bg hidden></div>' +
      '<div class="ikm-sheet" data-ikm-sheet hidden role="dialog" aria-modal="true" aria-label="' + esc(T.sheetAria) + '">' +
        '<div class="ikm-sheet-grab" aria-hidden="true"></div>' +
        '<div class="ikm-sheet-in" data-ikm-sheet-in></div>' +
        '<div class="ikm-toast ikm-toast--sheet" data-ikm-sheet-toast role="status" aria-live="polite" hidden></div>' +
      '</div>';

    this.elTitle = this.root.querySelector('[data-ikm-title]');
    this.elCount = this.root.querySelector('[data-ikm-count]');
    this.elRegions = this.root.querySelector('[data-ikm-regions]');
    this.elStarNote = this.root.querySelector('[data-ikm-starnote]');
    this.elPills = this.root.querySelector('[data-ikm-pills]');
    this.elBody = this.root.querySelector('[data-ikm-body]');
    this.elMap = this.root.querySelector('[data-ikm-map]');
    this.elEmpty = this.root.querySelector('[data-ikm-empty]');
    this.elLoading = this.root.querySelector('[data-ikm-loading]');
    this.elSide = this.root.querySelector('[data-ikm-side]');
    this.elFallback = this.root.querySelector('[data-ikm-fallback]');
    this.elSheetBg = this.root.querySelector('[data-ikm-sheet-bg]');
    this.elSheet = this.root.querySelector('[data-ikm-sheet]');
    this.elSheetIn = this.root.querySelector('[data-ikm-sheet-in]');
  };

  Widget.prototype._bind = function () {
    var self = this;
    this.root.addEventListener('click', function (e) {
      var t = e.target;
      var kkm = t.closest ? t.closest('a[data-kk-map][data-kk-lat]') : null;
      if (kkm && self.root.contains(kkm)) self._refreshTransit(kkm);
      var rg = t.closest ? t.closest('[data-ikm-region]') : null;
      if (rg && self.root.contains(rg)) { self._userSetRegion(rg.getAttribute('data-ikm-region')); return; }
      var pill = t.closest ? t.closest('[data-ikm-cat]') : null;
      if (pill && self.root.contains(pill)) { self._userSetCat(pill.getAttribute('data-ikm-cat')); return; }
      var x = t.closest ? t.closest('[data-ikm-close]') : null;
      if (x) { self.closeSheet(); return; }
      var cp = t.closest ? t.closest('[data-ikm-copy]') : null;
      if (cp && self.root.contains(cp)) { self._copyAddr(cp.getAttribute('data-ikm-copy'), cp); return; }
      var gps = t.closest ? t.closest('[data-ikm-gps]') : null;
      if (gps && self.root.contains(gps)) { self.locate(false); return; }
      var clr = t.closest ? t.closest('[data-ikm-clear]') : null;
      if (clr && self.root.contains(clr)) { self.clearPin(); return; }
      var gt = t.closest ? t.closest('[data-ikm-goto]') : null;
      if (gt && self.root.contains(gt)) { self.gotoSpot(gt.getAttribute('data-ikm-goto')); return; }
      var shs = t.closest ? t.closest('[data-ikm-share-sel]') : null;
      if (shs && self.root.contains(shs)) { self._shareSel(shs); return; }
      var shp = t.closest ? t.closest('[data-ikm-share]') : null;
      if (shp && self.root.contains(shp)) { self._shareSpot(shp.getAttribute('data-ikm-share'), shp); return; }
      /* [2026-12-29] 보조 2버튼 — 한글 주소 복사(순수 한글 도로명) · 기사님 화면(기존 전광판) */
      var ckr = t.closest ? t.closest('[data-ikm-copykr]') : null;
      if (ckr && self.root.contains(ckr)) { self._copyKrSpot(ckr.getAttribute('data-ikm-copykr'), ckr); return; }
      var ckrs = t.closest ? t.closest('[data-ikm-copykr-sel]') : null;
      if (ckrs && self.root.contains(ckrs)) { self._copyKrSel(ckrs); return; }
      var drv = t.closest ? t.closest('[data-ikm-driver]') : null;
      if (drv && self.root.contains(drv)) { self._openDriverSpot(drv.getAttribute('data-ikm-driver')); return; }
      var drvs = t.closest ? t.closest('[data-ikm-driver-sel]') : null;
      if (drvs && self.root.contains(drvs)) { self._openDriverSel(); return; }
      var cps = t.closest ? t.closest('[data-ikm-copy-sel]') : null;
      if (cps && self.root.contains(cps)) { if (self.selPin) self._copyText(self._selAddrText(self.selPin), cps); return; }
      if (t.closest && t.closest('[data-ikm-sheet-bg]')) { self.closeSheet(); }
    });
    this._onKey = function (e) { if (e.key === 'Escape' || e.keyCode === 27) self.closeSheet(); };
    document.addEventListener('keydown', this._onKey);
  };

  Widget.prototype._boot = function () {
    var self = this;
    var cfgP = this.opts.configPromise || window.IAMREGENT_KAKAO_CONFIG_PROMISE || null;
    Promise.resolve(cfgP).catch(function () { return null; }).then(function (cfg) {
      if (cfg) {
        if (!self.key && cfg.javascriptKey) self.key = cfg.javascriptKey;
        self.config = cfg;
      }
    }).then(function () {
      if (self.opts.simulateFail) { self.showFallback(); return; }
      if (!self.key) { self.showFallback(); return; }
      self.loadSdk(self.lang).then(function () {
        /* [2026-12-30] 언어 전환 레이스 방지 — 로드 중 페이지 언어가 바뀌었으면 원하는 지도 언어로 한 번 더 로드 */
        if (window.__ikmSdkLang !== mapLangOf(self.lang)) return self.loadSdk(self.lang);
      }).then(function () {
        try { self.initMap(); } catch (e) { if (window.console) console.warn('[ikm] initMap 실패', e); self.showFallback(); }
      }).catch(function (e) {
        if (window.console) console.warn('[ikm] Naver Maps SDK 로드 실패 → 폴백 UI', e && e.message);
        self.showFallback();
      });
    });
  };

  /* [2026-12-30 #51782] Naver Maps v3 동적 로드 — 언어별 maps.js (KO=ko · EN/TH=en)
     언어가 바뀌면 이전 SDK(naver 전역·script)를 정리하고 새 언어 maps.js 를 다시 불러 지도를 재구성한다. */
  Widget.prototype.loadSdk = function (lang) {
    var ml = mapLangOf(lang || this.lang);
    if (window.naver && window.naver.maps && window.naver.maps.Map && window.__ikmSdkLang === ml) return Promise.resolve();
    if (window.__ikmSdkPromise && window.__ikmSdkLang === ml) return window.__ikmSdkPromise;
    var self = this;
    try { delete window.naver; } catch (e) { try { window.naver = undefined; } catch (e2) {} }
    try {
      document.querySelectorAll('script[src*="oapi.map.naver.com/openapi/v3/maps.js"]').forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    } catch (e3) {}
    window.__ikmSdkLang = ml;
    window.__ikmSdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.type = 'text/javascript';
      s.async = true;
      s.src = 'https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=' + encodeURIComponent(self.key) + '&language=' + ml;
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; window.__ikmSdkPromise = null; window.__ikmSdkLang = null; reject(new Error('Naver Maps SDK timeout')); }
      }, 12000);
      s.onload = function () {
        if (done) return;
        if (window.naver && window.naver.maps && window.naver.maps.Map) { done = true; clearTimeout(timer); resolve(); }
        else { done = true; clearTimeout(timer); window.__ikmSdkPromise = null; window.__ikmSdkLang = null; reject(new Error('Naver Maps SDK unavailable')); }
      };
      s.onerror = function () { if (done) return; done = true; clearTimeout(timer); window.__ikmSdkPromise = null; window.__ikmSdkLang = null; reject(new Error('Naver Maps SDK load error')); };
      document.head.appendChild(s);
    });
    return window.__ikmSdkPromise;
  };

  // ---------------- map (Naver Maps v3) ----------------
  Widget.prototype.initMap = function () {
    var self = this;
    var nv = window.naver && window.naver.maps;
    if (!nv || !nv.Map || !nv.LatLng) throw new Error('Naver Maps SDK unavailable');
    var pinDim = isMobileView() ? { w: 42, h: 54 } : { w: 34, h: 44 };
    self.pinDim = pinDim;

    try { self.elMap.innerHTML = ''; } catch (e) {}
    self.map = new nv.Map(self.elMap, {
      center: new nv.LatLng(37.5665, 126.9850),
      zoom: 12,
      minZoom: 6,
      maxZoom: 20,
      mapTypeId: nv.MapTypeId.NORMAL,
      zoomControl: true,
      zoomControlOptions: { position: nv.Position.TOP_LEFT },
      scaleControl: true,
      scaleControlOptions: { position: nv.Position.BOTTOM_RIGHT },
      mapDataControl: false
    });
    /* index.html 의 tripMapRelayout 이 ikm.map.relayout() 을 호출 */
    try {
      self.map.relayout = function () {
        try { nv.Event.trigger(self.map, 'resize'); if (self.map.refresh) self.map.refresh(); } catch (e) {}
      };
    } catch (e) {}

    self.markersById = {};
    self.markerList = [];
    self.clusterMarkers = [];
    D.spots.forEach(function (s) {
      var m = self._makeMarker(s);
      self.markersById[s.id] = m;
      self.markerList.push(m);
    });

    self.ready = true;
    if (self.elLoading) self.elLoading.hidden = true;
    self.applyZone(true);

    /* [Phase 2] 빈 곳 클릭/탭 → 내 핀. 핫플 핀·클러스터 클릭이 우선 */
    nv.Event.addListener(self.map, 'click', function (me) {
      var c = me && me.coord;
      if (!c || !c.lat) return;
      var lat = c.lat(), lng = c.lng();
      setTimeout(function () {
        if (Date.now() - self.lastSpotClickAt < 400) return;   /* 핫플 핀/클러스터 클릭 우선 */
        self.dropPin(lat, lng);
      }, 0);
    });
    /* 지도 이동·확대·축소가 끝나면 줌에 맞춰 경량 클러스터 다시 계산 */
    nv.Event.addListener(self.map, 'idle', function () {
      if (self.ready) self._refreshMarkers();
    });

    /* [Phase 2] 한국 도착 자동 확인 — 권한이 이미 granted 일 때만 조용히 체크 (팝업 금지) */
    self._permissionSilentCheck();
    if (self._pendingGps) {
      var pg = self._pendingGps; self._pendingGps = null;
      self._applyGps(pg.lat, pg.lng, true);
    }
  };

  Widget.prototype._permissionSilentCheck = function () {
    var self = this;
    try {
      if (navigator.permissions && navigator.permissions.query) {
        navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
          if (st && st.state === 'granted') self.locate(true);
        }).catch(function () {});
      }
    } catch (e) {}
  };

  /* 핀 마커 아이콘 — 컬러 핀 SVG (Naver Marker content). active 면 1.16배 + 파란 테두리 */
  Widget.prototype._markerIcon = function (s, active) {
    var dim = this.pinDim || { w: 34, h: 44 };
    var w = active ? Math.round(dim.w * 1.16) : dim.w;
    var h = active ? Math.round(dim.h * 1.16) : dim.h;
    var url = pinSvg(s.catColor, w, h, !!active, s.cat === 'bts');
    var html = '<img class="ikm-pinimg" src="' + url + '" width="' + w + '" height="' + h + '" alt="" draggable="false" style="display:block;pointer-events:auto;cursor:pointer;filter:drop-shadow(0 2px 3px rgba(15,23,42,.28));">';
    return { content: html, size: new window.naver.maps.Size(w, h), anchor: new window.naver.maps.Point(w / 2, h) };
  };

  Widget.prototype._makeMarker = function (s) {
    var self = this;
    var nv = window.naver.maps;
    var m = new nv.Marker({
      position: new nv.LatLng(s.lat, s.lng),
      icon: self._markerIcon(s, false),
      title: s.name[self.lang] || s.name.ko,
      zIndex: 10
    });
    m.__spot = s;
    m.__active = false;
    nv.Event.addListener(m, 'click', function () { self.lastSpotClickAt = Date.now(); self.onPinClick(s.id); });
    return m;
  };

  Widget.prototype._setMarkerActive = function (id, active) {
    var m = this.markersById[id]; if (!m || !m.__spot) return;
    try { m.__active = !!active; m.setIcon(this._markerIcon(m.__spot, !!active)); m.setZIndex(active ? 40 : 10); } catch (e) {}
  };

  /* [2026-12-30 #51782] 경량 JS 클러스터 — 지도 투영 좌표에서 핀끼리 가까우면(<= 58px) 묶어 개수 배지로 표시.
     확대하면 자연스럽게 풀리고, 클러스터 클릭 시 그 위치로 2단계 확대. (Kakao MarkerClusterer 대체) */
  Widget.prototype._clearMarkers = function () {
    var self = this;
    (self.clusterMarkers || []).forEach(function (m) { try { m.setMap(null); } catch (e) {} });
    self.clusterMarkers = [];
    Object.keys(self.markersById || {}).forEach(function (id) { try { self.markersById[id].setMap(null); } catch (e) {} });
  };

  Widget.prototype._clusterGroups = function (list) {
    var self = this;
    var nv = window.naver && window.naver.maps;
    if (!nv || !self.map) return null;
    var size = isMobileView() ? 46 : 58;
    var offs = null;
    try {
      var proj = self.map.getProjection();
      if (proj && proj.fromCoordToOffset) {
        offs = {};
        for (var i = 0; i < list.length; i++) {
          var s = list[i];
          var p = proj.fromCoordToOffset(new nv.LatLng(s.lat, s.lng));
          if (p && isFinite(p.x) && isFinite(p.y)) offs[s.id] = { x: p.x, y: p.y };
        }
      }
    } catch (e) { offs = null; }
    if (!offs) return null;
    var groups = [];
    list.forEach(function (s) {
      var o = offs[s.id];
      if (!o) { groups.push({ items: [s], lat: s.lat, lng: s.lng, noOff: true }); return; }
      var hit = null;
      for (var k = 0; k < groups.length; k++) {
        var g = groups[k];
        if (g.noOff) continue;
        var dx = g.x - o.x, dy = g.y - o.y;
        if (dx * dx + dy * dy <= size * size) { hit = g; break; }
      }
      if (!hit) groups.push({ items: [s], sx: o.x, sy: o.y, x: o.x, y: o.y, slat: s.lat, slng: s.lng, lat: s.lat, lng: s.lng });
      else {
        hit.items.push(s); hit.sx += o.x; hit.sy += o.y; hit.slat += s.lat; hit.slng += s.lng;
        hit.x = hit.sx / hit.items.length; hit.y = hit.sy / hit.items.length;
        hit.lat = hit.slat / hit.items.length; hit.lng = hit.slng / hit.items.length;
      }
    });
    return groups;
  };

  Widget.prototype._refreshMarkers = function () {
    var self = this;
    var nv = window.naver && window.naver.maps;
    if (!self.ready || !self.map || !nv) return;
    var list = self.zoneSpots || self._visibleSpots();
    self._clearMarkers();
    if (!list.length) return;
    var groups = self._clusterGroups(list);
    if (!groups) {
      list.forEach(function (s) { var m = self.markersById[s.id]; if (m) m.setMap(self.map); });
      return;
    }
    groups.forEach(function (g) {
      var n = g.items.length;
      if (n === 1) {
        var m = self.markersById[g.items[0].id];
        if (m) m.setMap(self.map);
        return;
      }
      var st = CLUSTER_STYLES[clusterStyleIndex(n)];
      var w = parseInt(st.width, 10) || 44, h = parseInt(st.height, 10) || 44;
      var html = '<div class="ikm-cluster" data-ikm-cluster="' + n + '" role="button" aria-label="' + clusterText(n) + '" style="box-sizing:border-box;width:' + st.width + ';height:' + st.height + ';background:' + st.background + ';border:' + st.border + ';color:' + st.color + ';border-radius:' + st.borderRadius + ';text-align:center;line-height:' + st.lineHeight + ';font-size:' + st.fontSize + ';font-weight:' + st.fontWeight + ';cursor:pointer;box-shadow:0 4px 12px rgba(15,23,42,.24);font-family:inherit;">' + clusterText(n) + '</div>';
      var cm = new nv.Marker({
        map: self.map,
        position: new nv.LatLng(g.lat, g.lng),
        icon: { content: html, size: new nv.Size(w, h), anchor: new nv.Point(w / 2, h / 2) },
        zIndex: 30,
        clickable: true
      });
      nv.Event.addListener(cm, 'click', function () {
        self.lastSpotClickAt = Date.now();
        var z = self.map.getZoom();
        var nz = Math.min(19, (isFinite(z) ? z : 12) + 2);
        try { self.map.morph(new nv.LatLng(g.lat, g.lng), nz); } catch (e) { self.map.setZoom(nz); }
      });
      self.clusterMarkers.push(cm);
    });
  };

  Widget.prototype.applyZone = function (fit) {
    var self = this;
    var list = self._visibleSpots();
    self.zoneSpots = list;
    self._updateHead();
    self._showEmpty(list.length === 0);
    if (self.selected && !list.some(function (s) { return s.id === self.selected; })) self.select(null);
    if (self.elSide && !self.selected && !self.selPin) self.elSide.innerHTML = list.length ? self._hintHtml() : self._emptyHtml('side');
    if (!self.ready || !self.map) return;
    self._refreshMarkers();
    if (fit) {
      if (list.length) self.fitList(list);
      else {
        var rdef = regionDef(self.region);
        if (rdef && rdef.bounds) self.fitBounds(rdef.bounds);
      }
      self._refreshMarkers();
    }
  };

  Widget.prototype.fitList = function (list) {
    var nv = window.naver && window.naver.maps;
    if (!this.map || !nv || !list || !list.length) return;
    var minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    list.forEach(function (s) {
      minLat = Math.min(minLat, s.lat); maxLat = Math.max(maxLat, s.lat);
      minLng = Math.min(minLng, s.lng); maxLng = Math.max(maxLng, s.lng);
    });
    try {
      this.map.fitBounds(new nv.LatLngBounds(new nv.LatLng(minLat, minLng), new nv.LatLng(maxLat, maxLng)));
    } catch (e) {}
    var z = this.map.getZoom();
    var maxZ = list.length <= 1 ? 14 : 17;   /* 1곳뿐인 권역(강원권 등)은 동네 단위 */
    var span = Math.max(Math.abs(maxLat - minLat), Math.abs(maxLng - minLng));
    var dense = (list.length > 1 && span < 0.004);
    if (dense) maxZ = 18;                    /* 한 동네에 밀집한 카테고리(홍대 클럽 6곳)는 더 가까이 */
    if (dense) { if (z !== maxZ) this.map.setZoom(maxZ); }
    else if (z > maxZ) this.map.setZoom(maxZ);
  };

  /* 핫플이 아직 없는 권역(부산·제주·경주·전주) — 권역 범위만 보여 주고 "준비 중" 안내 */
  Widget.prototype.fitBounds = function (arr) {
    var nv = window.naver && window.naver.maps;
    if (!this.map || !nv || !arr || !arr.length) return;
    var minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    arr.forEach(function (p) {
      minLat = Math.min(minLat, p[0]); maxLat = Math.max(maxLat, p[0]);
      minLng = Math.min(minLng, p[1]); maxLng = Math.max(maxLng, p[1]);
    });
    try {
      this.map.fitBounds(new nv.LatLngBounds(new nv.LatLng(minLat, minLng), new nv.LatLng(maxLat, maxLng)));
    } catch (e) {}
    var z = this.map.getZoom();
    if (z > 17) this.map.setZoom(17);
  };

  /* 카테고리 전환 — 같은 권역 안에서 카테고리만 바꾸고 그 핀들에 맞춰 지도를 좁힌다 */
  Widget.prototype.setCat = function (c) {
    if (!c) return;
    this.cat = c;
    this.closeSheet(true);
    this.select(null);
    if (this.fallback) { this._updateHead(); this.renderFallback(); this._showEmpty(this._visibleSpots().length === 0); return; }
    this.applyZone(true);
  };

  /* 권역 전환 — 카테고리 필터는 '전체'로 초기화하고 그 권역 범위에 맞춰 지도를 좁힌다 */
  Widget.prototype.setRegion = function (r) {
    if (!r || !regionDef(r)) return;
    this.region = r;
    this.cat = 'all';
    this.closeSheet(true);
    this.select(null);
    if (this.fallback) { this._updateHead(); this.renderFallback(); this._showEmpty(this._visibleSpots().length === 0); return; }
    this.applyZone(true);
  };

  /* 사용자가 지도 상단 카테고리 칩을 눌렀을 때 — index.html 목록 칩·카드와 동기화(window.tripOnFilterChange) */
  Widget.prototype._userSetCat = function (c) {
    if (!c || c === this.cat) return;
    this.setCat(c);
    try { if (typeof window.tripOnFilterChange === 'function') window.tripOnFilterChange(c); } catch (e) {}
  };

  /* 사용자가 지도 상단 권역 탭을 눌렀을 때 — index.html 목록 탭과 동기화(window.tripOnRegionChange) */
  Widget.prototype._userSetRegion = function (r) {
    if (!r || r === this.region) return;
    this.setRegion(r);
    try { if (typeof window.tripOnRegionChange === 'function') window.tripOnRegionChange(r); } catch (e) {}
  };

  Widget.prototype.onPinClick = function (id) {
    this.select(id, true);
  };

  Widget.prototype.select = function (id, fromPin) {
    var self = this;
    var prev = self.selected;
    self.selected = id || null;
    if (prev && prev !== id && self.ready) self._setMarkerActive(prev, false);
    if (!id) {
      if (self.elSide) self.elSide.innerHTML = self.selPin ? self.selHtml({ variant: 'side', closable: false }) : self._hintHtml();
      self.closeSheet(true);
      return;
    }
    var s = D.spots.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    if (self.ready) self._setMarkerActive(id, true);
    if (isMobileView()) {
      self.openSheet(s);
      if (fromPin && self.map) self._focusMobile(s);
    } else {
      if (self.elSide) self.elSide.innerHTML = self.cardHtml(s, { variant: 'side', closable: false });
      if (fromPin && self.map) self.map.panTo(new window.naver.maps.LatLng(s.lat, s.lng));
    }
  };

  // 모바일: 시트를 연 뒤에도 핀이 보이도록 — 시트 위에 남은 지도 영역의 가운데로 핀을 옮긴다
  Widget.prototype._focusMobile = function (s) {
    var self = this;
    try {
      var mapRect = self.elMap.getBoundingClientRect();
      var sheetRect = self.elSheet.getBoundingClientRect();
      var pos = new window.naver.maps.LatLng(s.lat, s.lng);
      var proj = self.map.getProjection();
      var p0 = proj.fromCoordToOffset(pos);
      if (!p0 || !isFinite(p0.x) || !isFinite(p0.y)) return;
      var visTop = Math.max(mapRect.top, 0) + 6;
      var sheetH = self.elSheet ? (self.elSheet.offsetHeight || 0) : 0;
      var sheetTopFinal = window.innerHeight - sheetH;   // 시트는 fixed bottom:0 · 전환(translateY) 중에도 최종 위치를 계산
      var visBottom = (self.elSheet && !self.elSheet.hidden && sheetH > 0) ? Math.min(sheetTopFinal, mapRect.bottom) : mapRect.bottom;
      if (visBottom <= visTop + 60) return;
      var targetY = (visTop + visBottom) / 2 + 16;   // 핀 몸통이 보이도록 꼬리(anchor) 기준 살짝 아래
      var curX = mapRect.left + p0.x;
      var curY = mapRect.top + p0.y;
      var centerX = mapRect.left + mapRect.width / 2;
      var dx = Math.round(curX - centerX);
      var dy = Math.round(curY - targetY);
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) { if (typeof self.map.panBy === 'function') self.map.panBy(dx, dy); }
    } catch (e) {}
  };

  Widget.prototype._altNames = function (s) {
    var lang = this.lang, main = s.name[lang] || s.name.ko, alts = [];
    ['ko', 'en', 'th'].forEach(function (l) {
      if (l === lang) return;
      var v = s.name[l];
      if (v && v !== main && alts.indexOf(v) < 0) alts.push(v);
    });
    return alts.join(' · ');
  };

  // ---------------- card html ----------------
  Widget.prototype.resolveImg = function (s) {
    if (this.opts.imgOverride && this.opts.imgOverride[s.id]) return this.opts.imgOverride[s.id];
    return (this.opts.imgBase || '') + (s.img || '');
  };

  /* [2026-12-29 steering] Share 버튼 — 상호명(언어별) + 순수 한글 도로명 주소 + 네이버 지도 직통 링크
     · navigator.share({ title, text }) 우선 — url 파라미터로 홈페이지 루트를 덮어쓰지 않음
     · 미지원/데스크톱: 같은 공유 문구를 클립보드에 복사 + 토스트 */
  Widget.prototype._shareText = function (name, addr, fallbackQuery, naverUrl) {
    var nm = name || '';
    var ad = addr || '';
    var q = ad || fallbackQuery || nm;
    var nv = naverUrl || ('https://map.naver.com/p/search/' + encodeURIComponent(q));
    return nm + '\n📍 ' + ad + '\n🗺️ 네이버 지도: ' + nv;
  };

  Widget.prototype._shareOrCopy = function (title, text, copyText, btn) {
    var self = this, T = self._t();
    var fallback = function () {
      self._copyText(copyText, btn);
      self._toast(T.shareCopied, 2600);
    };
    try {
      if (navigator.share) {
        navigator.share({ title: title || '', text: text || '' }).then(function () {}, function (err) {
          if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) return;
          fallback();
        });
        return;
      }
    } catch (e) {}
    fallback();
  };

  Widget.prototype._shareSpot = function (id, btn) {
    var s = D.spots.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var name = s.name[this.lang] || s.name.ko;
    var addr = (this.lang === 'ko' ? s.addr : (s.addrEn || s.addr)) || '';
    var text = this._shareText(name, addr, s.name.ko, s.naverUrl);
    this._shareOrCopy(name, text, text, btn);
  };

  Widget.prototype._shareSel = function (btn) {
    var p = this.selPin; if (!p) return;
    var T = this._t();
    var addr = p.road || p.jibun || this._selAddrText(p);
    var text = this._shareText(T.selTitle, addr, T.selLabel);
    this._shareOrCopy(T.selTitle, text, text, btn);
  };

  Widget.prototype._copyAddr = function (id, btn) {
    var s = D.spots.filter(function (x) { return x.id === id; })[0];
    if (!s || !s.addr) return;
    this._copyText((this.lang === 'ko' ? s.addr : (s.addrEn || s.addr)) || s.addr, btn);
  };

  /* [2026-12-29] 지도 상세 카드/시트 보조 2버튼 — 한글 주소 복사 · 기사님 화면
     · 한글 주소 복사: spot.addr(순수 한글 도로명 주소)만 클립보드로 — URL·영문·상호명 없음
     · 기사님 화면: index.html 의 100vw×100vh 초고대비 전광판(#hspDriverOv)을 그대로 호출 */
  /* [2026-12-30] 카카오 T 스타일 탑승 안내 — 핫플 상세 카드 안 타임라인 블록 */
  Widget.prototype.transitBoxHtml = function (s) {
    try {
      if (!s || !s.id) return '';
      var M = window.TRIP_METRO || {};
      var metro = M[s.id];
      if (!metro || (!metro.station && !(metro.lines && metro.lines.length))) return '';
      var T = this._t(), lang = this.lang || 'ko';
      var st = metro.station ? (metro.station[lang] || metro.station.ko || '') : '';
      var cols = { '1': '#0052A4', '2': '#00A84D', '3': '#EF7C1C', '4': '#00A4E3', '5': '#996CAC', '6': '#CD7C2F', '7': '#747F00', '8': '#E6186C', '9': '#BDB092', 'AREX': '#0090D2', 'GJ': '#77C4A3', 'SB': '#ECA300', 'SHIN': '#D4003B', 'UI': '#BACC50' };
      var badges = (metro.lines || []).map(function (c) {
        var col = cols[c] || '#334155';
        var txt = (c === 'GJ' || c === 'SB' || c === 'SHIN' || c === 'UI') ? c : c;
        var lum = (function(hex){ try { var r=parseInt(hex.slice(1,3),16)/255, g=parseInt(hex.slice(3,5),16)/255, b=parseInt(hex.slice(5,7),16)/255; var f=function(v){ return v<=0.04045? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); } catch (e) { return 0; } })(col);
        var crW = 1.05 / (lum + 0.05), crD = (lum + 0.05) / 0.057;
        var st = (Math.max(crW, crD) < 4.5) ? ('background:#fff;color:#0B1220;border:2px solid ' + col) : ('background:' + col + ';' + (crD > crW ? 'color:#0B1220' : 'color:#fff'));
        return '<span class="ikm-tt-lineb" style="' + st + '">' + txt + '</span>';
      }).join('');
      return '<div class="ikm-tt" data-ikm-tt>' +
        '<div class="ikm-tt-head">' + ICON_TT_SUB + '<span>' + esc(T.ttHead || '탑승 안내') + '</span></div>' +
        '<div class="ikm-tt-row">' + badges + '<span>' + esc(T.ttTip || '') + ' · ' + esc(st) + '</span></div>' +
        '<p class="ikm-tt-hint">' + esc(T.ttHint || '') + '</p>' +
      '</div>';
    } catch (e) { return ''; }
  };

  Widget.prototype.subRowHtml = function (s) {
    var T = this._t();
    var id = esc((s && s.id) || '');
    var hasAddr = !!(s && s.addr);
    var copy = hasAddr
      ? '<button type="button" class="ikm-btn2 ikm-btn2-copy" data-ikm-copykr="' + id + '" title="' + esc(T.copyKrAddr) + '" aria-label="' + esc(T.copyKrAddr) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_CLIP + '</span><span class="ikm-btn-lbl">' + esc(T.copyKrAddr) + '</span></button>'
      : '';
    var drv = '<button type="button" class="ikm-btn2 ikm-btn2-drv" data-ikm-driver="' + id + '" title="' + esc(T.driverView) + '" aria-label="' + esc(T.driverView) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_DRIVER + '</span><span class="ikm-btn-lbl">' + esc(T.driverView) + '</span></button>';
    return '<div class="ikm-btnrow2' + (copy ? '' : ' ikm-btnrow2--one') + '">' + copy + drv + '</div>';
  };

  Widget.prototype.selSubRowHtml = function () {
    var T = this._t(), p = this.selPin;
    if (!p) return '';
    var hasAddr = !!(p.road || p.jibun);
    var copy = hasAddr
      ? '<button type="button" class="ikm-btn2 ikm-btn2-copy" data-ikm-copykr-sel="1" title="' + esc(T.copyKrAddr) + '" aria-label="' + esc(T.copyKrAddr) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_CLIP + '</span><span class="ikm-btn-lbl">' + esc(T.copyKrAddr) + '</span></button>'
      : '';
    var drv = '<button type="button" class="ikm-btn2 ikm-btn2-drv" data-ikm-driver-sel="1" title="' + esc(T.driverView) + '" aria-label="' + esc(T.driverView) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_DRIVER + '</span><span class="ikm-btn-lbl">' + esc(T.driverView) + '</span></button>';
    return '<div class="ikm-btnrow2' + (copy ? '' : ' ikm-btnrow2--one') + '">' + copy + drv + '</div>';
  };

  Widget.prototype._copyKrText = function (txt, btn) {
    var T = this._t();
    if (!txt) { this._toast(T.noAddr, 2200); return; }
    this._copyText(txt, btn);
    this._toast(T.krCopied, 2600);
  };

  Widget.prototype._copyKrSpot = function (id, btn) {
    var s = D.spots.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    this._copyKrText(s.addr || '', btn);
  };

  Widget.prototype._copyKrSel = function (btn) {
    var p = this.selPin; if (!p) return;
    this._copyKrText(p.road || p.jibun || '', btn);
  };

  Widget.prototype._openDriverOverlay = function (nameKo, addrKo, copyFn) {
    var self = this, T = this._t();
    if (!addrKo) { this._toast(T.noAddr, 2200); return; }
    var ov = document.getElementById('hspDriverOv');
    if (!ov) { this._toast(addrKo, 3200); return; }
    this._prepDriverOverlay();
    var nm = document.getElementById('hspDriverName'); if (nm) nm.textContent = nameKo || '';
    var ad = document.getElementById('hspDriverAddr'); if (ad) ad.textContent = addrKo;
    var cb = document.getElementById('drvCopyBtn');
    if (cb) {
      cb.textContent = T.copyKrAddr;
      cb.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        if (typeof copyFn === 'function') copyFn(cb); else self._copyKrText(addrKo, null);
      };
    }
    if (typeof window.openOv === 'function') window.openOv('hspDriverOv');
    else ov.classList.add('open');
  };

  /* 모바일 지도 시트(z-index 1001) 위로 전광판(1300)·토스트(1400)를 올린다 — 시트를 연 채로 기사님 화면을 열어도 가려지지 않게 */
  Widget.prototype._prepDriverOverlay = function () {
    var ov = document.getElementById('hspDriverOv');
    if (ov) ov.style.zIndex = '1300';
    var tt = document.getElementById('toast');
    if (tt) tt.style.zIndex = '1400';
    return ov;
  };

  Widget.prototype._openDriverSpot = function (id) {
    var self = this;
    var s = D.spots.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var HS = (typeof window.HSP_SPOTS !== 'undefined' && window.HSP_SPOTS) ? window.HSP_SPOTS : null;
    var idx = -1;
    if (HS) { for (var i = 0; i < HS.length; i++) { if (HS[i] && HS[i].id === id) { idx = i; break; } } }
    /* index.html 기사님 전광판 함수(hspOpenDriver)를 그대로 호출 — 주소가 비어 있는 항목(hansamo 등)만 지도 데이터로 채워 연다 */
    if (idx >= 0 && HS[idx].addr && HS[idx].addr === s.addr && typeof window.hspOpenDriver === 'function') {
      window.hspOpenDriver(idx);
      this._prepDriverOverlay();
      return;
    }
    var koName = (s.name && s.name.ko) || '';
    var nm = String(koName).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim() || koName;
    this._openDriverOverlay(nm, s.addr || '', function (btn) { self._copyKrText(s.addr || '', btn); });
  };

  Widget.prototype._openDriverSel = function () {
    var p = this.selPin; if (!p) return;
    var T = this._t();
    var koAddr = p.road || p.jibun || '';
    if (!koAddr) { this._toast(T.noAddr, 2200); return; }
    var near = this.nearestSpot(p.lat, p.lng);
    var nm = (near && near.s && near.m < 150) ? (near.s.name.ko || T.selLabel) : T.selLabel;
    this._openDriverOverlay(nm, koAddr, null);
  };

  Widget.prototype._copyText = function (txt, btn) {
    if (!txt) return;
    var self = this;
    var mark = function () {
      if (!btn) return;
      var lab = btn.querySelector('span:not(.ikm-btn-ico)');
      if (btn.__ikmBusy) return;
      btn.__ikmBusy = true;
      var old = lab ? lab.textContent : '';
      var T = self._t();
      if (lab) lab.textContent = T.copied;
      btn.classList.add('is-copied');
      clearTimeout(btn.__ikmT);
      btn.__ikmT = setTimeout(function () { if (lab) lab.textContent = old; btn.classList.remove('is-copied'); btn.__ikmBusy = false; }, 1600);
    };
    var legacy = function () {
      try {
        var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      } catch (e) {}
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(mark, function () { legacy(); mark(); }); return; }
    } catch (e) {}
    legacy(); mark();
  };

  /* [2026-12-28] 대중교통 길찾기 — GPS(한국) 있으면 현재 위치에서 출발 */
  Widget.prototype._transitOrigin = function () {
    var g = this.gpsPos;
    if (g && inKorea(g.lat, g.lng)) return { name: this._t().nowLabel || '현재 위치', lat: Math.round(Number(g.lat) * 1e6) / 1e6, lng: Math.round(Number(g.lng) * 1e6) / 1e6 };
    return transitOrigin();
  };
  Widget.prototype._transitUrl = function (name, lat, lng) {
    lat = Number(lat); lng = Number(lng);
    if (!name || !isFinite(lat) || !isFinite(lng)) return '';
    return transitUrl(this._transitOrigin(), name, lat, lng);
  };
  Widget.prototype._naverUrl = function (name, lat, lng) {
    lat = Number(lat); lng = Number(lng);
    if (!name || !isFinite(lat) || !isFinite(lng)) return '';
    return naverTransitUrl(this._transitOrigin(), name, lat, lng);
  };
  Widget.prototype._refreshTransit = function (a) {
    var name = a.getAttribute('data-kk-name') || '';
    var la = a.getAttribute('data-kk-lat'), ln = a.getAttribute('data-kk-lng');
    if (!name || !la || !ln) return;
    var u = a.getAttribute('data-kk-map') === 'naver' ? this._naverUrl(name, la, ln) : this._transitUrl(name, la, ln);
    if (u) a.setAttribute('href', u);
  };

  /* [2026-12-29 대표님 #49093] 네이버·카카오 버튼 = 길찾기(1번) 대신 '장소 상세 화면'(3번) 직통
     · 네이버 지도  https://map.naver.com/p/search/<장소명 + 도로명 주소>
     · 카카오맵    https://map.kakao.com/link/search/<장소명 + 도로명 주소>
     · 순서는 네이버 → 카카오 → 구글 3버튼 (공유 버튼은 2026-12-29 #50101 로 제거). data-kk-* 를 붙이지 않아 방향 전환으로 덮어쓰이지 않는다. */
  Widget.prototype.buttonsHtml = function (s) {
    var T = this._t();
    var query = (s.searchKo || ((s.name.ko || '') + ' ' + (s.addr || ''))).replace(/\s+/g, ' ').trim();
    var gq = encodeURIComponent(query);
    /* [2026-12-31 #54576] spots-data.js 의 검증 링크 사용 — 네이버 장소 entry · 카카오 좌표 pin · 구글 좌표 */
    var nvUrl = s.naverUrl || ('https://map.naver.com/p/search/' + encodeURIComponent(query));
    var kkUrl = s.kakaoUrl || ('https://map.kakao.com/link/search/' + encodeURIComponent(query));
    var gUrl = s.googleUrl || ('https://www.google.com/maps/search/?api=1&query=' + gq);
    var row = '<div class="ikm-btnrow">' +
      '<a class="ikm-btn ikm-btn-naver" href="' + esc(nvUrl) + '" target="_blank" rel="noopener" data-ikm-naver="' + esc(s.id) + '" title="' + esc(T.naverMap) + '" aria-label="' + esc(T.naverMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_NAVER + '</span></a>' +
      '<a class="ikm-btn ikm-btn-kakao" href="' + esc(kkUrl) + '" target="_blank" rel="noopener" data-ikm-route="' + esc(s.id) + '" title="' + esc(T.kakaoMap) + '" aria-label="' + esc(T.kakaoMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_KAKAO + '</span></a>' +
      '<a class="ikm-btn ikm-btn-google" href="' + esc(gUrl) + '" target="_blank" rel="noopener" data-ikm-google="' + esc(s.id) + '" title="' + esc(T.googleMap) + '" aria-label="' + esc(T.googleMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_GMAP + '</span></a>' +
      /* [2026-12-29 대표님 #50101] 지도 상세 카드 4번째 [공유하기] 버튼 제거 — 네이버지도·카카오맵·구글맵 3버튼만 (지도 앱 자체 공유로 대체) */
      '</div>';
    var book = '';
    if (s.bookingUrl) {
      var label = (s.bookingLabel && (s.bookingLabel[this.lang] || s.bookingLabel.ko)) || T.book;
      var ext = isTel(s.bookingUrl) ? '' : ' target="_blank" rel="noopener"';
      book = '<a class="ikm-btn ikm-btn-book" href="' + esc(s.bookingUrl) + '"' + ext + ' data-ikm-book="' + esc(s.id) + '">' + esc(label) + '</a>';
    }
    return '<div class="ikm-actions">' + row + (s.areaOnly ? '' : this.subRowHtml(s) + book) + '</div>';
  };

  Widget.prototype.metaBadgesHtml = function (s) {
    var lang = this.lang || 'ko';
    var out = [];
    if (s.durMin) out.push('<span class="ikm-mbadge ikm-mbadge-dur" data-ikm-dur="' + esc(s.durMin) + '">⏱ ' + esc(fmtDurMin(s.durMin, lang)) + '</span>');
    var a = ACT_META[s.actType];
    if (a) out.push('<span class="ikm-mbadge ikm-mbadge-act" data-ikm-act="' + esc(s.actType) + '">' + a.ico + ' ' + esc(a.label[lang] || a.label.ko) + '</span>');
    var m = MEAL_META[s.meal];
    if (m) out.push('<span class="ikm-mbadge ikm-mbadge-meal" data-ikm-meal="' + esc(s.meal) + '">' + m.ico + ' ' + esc(m.label[lang] || m.label.ko) + '</span>');
    return out.length ? '<div class="ikm-meta">' + out.join('') + '</div>' : '';
  };

  Widget.prototype.cardHtml = function (s, o) {
    o = o || {};
    var T = this._t();
    var cat = catOf(s.cat);
    var name = s.name[this.lang] || s.name.ko;
    var alt = this._altNames(s);
    var area = (s.area && (s.area[this.lang] || s.area.ko)) || '';
    var addr = this.lang === 'ko' ? s.addr : (s.addrEn || s.addr);
    var img = this.resolveImg(s);
    var closeBtn = o.closable ? '<button type="button" class="ikm-x" data-ikm-close aria-label="' + esc(T.close) + '">✕</button>' : '';
    /* [2026-12-30 #50855] 🔮 운명전쟁49 권역 핀 — 사진·별점·상세 주소 없이 권역 안내 + 필수 고지 카드 (예약·판매 버튼 0) */
    if (s.areaOnly) {
      var desc = (s.desc && (s.desc[this.lang] || s.desc.ko)) || '';
      var notice = (s.notice && (s.notice[this.lang] || s.notice.ko)) || '';
      return '<article class="ikm-card ikm-card--' + (o.variant || 'side') + ' ikm-card--area" data-ikm-card="' + esc(s.id) + '">' +
        '<div class="ikm-card-media ikm-card-media--area">' +
          '<div class="ikm-card-tags"><span class="ikm-cat" style="background:' + esc(cat.color) + '">' + cat.ico + ' ' + esc(cat.label[this.lang] || cat.label.ko) + '</span></div>' +
          '<span class="ikm-area-ico" aria-hidden="true">🔮</span>' + closeBtn +
        '</div>' +
        '<div class="ikm-card-body">' +
          '<h3 class="ikm-name">' + esc(name) + '</h3>' +
          '<p class="ikm-alt">' + esc(alt) + '</p>' +
          this.metaBadgesHtml(s) +
          '<p class="ikm-addr"><span aria-hidden="true">📍</span><span>' + esc(area) + '</span></p>' +
          (desc ? '<p class="ikm-area-desc">' + esc(desc) + '</p>' : '') +
          (notice ? '<p class="ikm-area-notice"><span aria-hidden="true">ℹ️</span> ' + esc(notice) + '</p>' : '') +
          this.buttonsHtml(s) +
        '</div>' +
      '</article>';
    }
    return '<article class="ikm-card ikm-card--' + (o.variant || 'side') + '" data-ikm-card="' + esc(s.id) + '">' +
      '<div class="ikm-card-media">' +
        (img ? '<img class="ikm-card-img" src="' + esc(img) + '" alt="' + esc(name) + '" loading="lazy">' : '<div class="ikm-card-img ikm-card-ph" aria-hidden="true" style="background:linear-gradient(135deg,' + esc(cat.color) + '26 0%,#FFFFFF 58%,' + esc(cat.color) + '14 100%)">' + cat.ico + '</div>') +
        '<div class="ikm-card-tags">' +
          '<span class="ikm-cat" style="background:' + esc(cat.color) + '">' + cat.ico + ' ' + esc(cat.label[this.lang] || cat.label.ko) + '</span>' +
          '<span class="ikm-stars" aria-label="' + s.stars + ' / 5"><i aria-hidden="true">' + fmtStars(s.stars) + '</i>' + Number(s.stars).toFixed(1) + '</span>' +
          (s.ai ? '<span class="ikm-ai">' + esc(T.aiBadge) + '</span>' : '') +
        '</div>' +
        closeBtn +
      '</div>' +
      '<div class="ikm-card-body">' +
        '<h3 class="ikm-name">' + esc(name) + '</h3>' +
        '<p class="ikm-alt">' + esc(alt) + '</p>' +
        this.metaBadgesHtml(s) +
        '<p class="ikm-addr"><span aria-hidden="true">📍</span><span>' + esc(area ? area + ' · ' : '') + esc(addr) + (s.phone ? ' · ☎ ' + esc(s.phone) : '') + '</span></p>' +
        this.transitBoxHtml(s) +
        this.buttonsHtml(s) +
      '</div>' +
    '</article>';
  };

  // ---------------- [Phase 2] 내 핀 · 가까운 핫플 · GPS · 한국 도착 ----------------
  Widget.prototype._selAddrText = function (p) {
    if (!p) return '';
    return p.addr || (Number(p.lat).toFixed(5) + ', ' + Number(p.lng).toFixed(5));
  };

  Widget.prototype.nearestSpot = function (lat, lng) {
    var best = null, bd = Infinity;
    for (var i = 0; i < D.spots.length; i++) {
      var s = D.spots[i];
      var d = haversine(lat, lng, s.lat, s.lng);
      if (d < bd) { bd = d; best = s; }
    }
    return { s: best, m: bd };
  };

  Widget.prototype.dropPin = function (lat, lng) {
    var self = this;
    if (!self.ready || !self.map) return;
    var nv = window.naver && window.naver.maps; if (!nv) return;
    lat = Number(lat); lng = Number(lng);
    if (!isFinite(lat) || !isFinite(lng)) return;
    if (self.selected) { self._setMarkerActive(self.selected, false); self.selected = null; }
    var token = ++self._geoToken;
    self.selPin = { lat: lat, lng: lng, road: '', jibun: '', addr: '', loading: true };
    try {
      if (self.selOverlay) self.selOverlay.setMap(null);
      self.selOverlay = new nv.Marker({
        map: self.map,
        position: new nv.LatLng(lat, lng),
        icon: { content: '<div class="ikm-selpin" data-ikm-selpin aria-hidden="true" style="pointer-events:none;">' + SELPIN_SVG + '</div>', size: new nv.Size(34, 44), anchor: new nv.Point(17, 44) },
        zIndex: 20,
        clickable: false
      });
    } catch (e) {}
    self._renderSelPanel();
    self._geocodeSel(lat, lng, token);
  };

  /* 내 핀 주소 — 필요할 때만 Kakao Geocoding SDK 를 지연 로드해 역지오코딩 (실패 시 좌표 표시로 폴백) */
  Widget.prototype._geocodeSel = function (lat, lng, token) {
    var self = this;
    var finish = function (road, jibun) {
      if (token !== self._geoToken || !self.selPin) return;
      self.selPin.road = road || '';
      self.selPin.jibun = jibun || '';
      self.selPin.addr = road || jibun || (Number(lat).toFixed(5) + ', ' + Number(lng).toFixed(5));
      self.selPin.loading = false;
      self._renderSelPanel();
    };
    var timed = false;
    setTimeout(function () { if (!timed && token === self._geoToken && self.selPin && self.selPin.loading) { timed = true; finish('', ''); } }, 5000);
    loadKakaoGeo().then(function (Svc) {
      if (timed || token !== self._geoToken) return;
      try {
        var Ctor = Svc && Svc.Geocoder;
        if (!Ctor) { timed = true; finish('', ''); return; }
        if (!self._geocoder) self._geocoder = new Ctor();
        self._geocoder.coord2Address(lng, lat, function (res, status) {
          if (timed) return;
          var road = '', jibun = '';
          try {
            if (status === Svc.Status.OK && res && res.length) {
              var r0 = res[0];
              var ra = r0.roadAddress || r0.road_address || null;
              var ja = r0.address || null;
              if (ra && ra.address_name) road = ra.address_name;
              if (ja && ja.address_name) jibun = ja.address_name;
            }
          } catch (e) {}
          timed = true; finish(road, jibun);
        });
      } catch (e) { timed = true; finish('', ''); }
    }).catch(function () { if (!timed) { timed = true; finish('', ''); } });
  };

  Widget.prototype.selHtml = function (o) {
    o = o || {};
    var T = this._t(), p = this.selPin;
    if (!p) return '';
    var road = p.road || '', jibun = p.jibun || '';
    var addrMain = p.loading ? T.addrLoading : (road || jibun || this._selAddrText(p));
    var subs = [];
    if (road && jibun && jibun !== road) subs.push(T.jibun + ' ' + jibun);
    subs.push(Number(p.lat).toFixed(5) + ', ' + Number(p.lng).toFixed(5));
    var near = this.nearestSpot(p.lat, p.lng);
    var nearHtml = '';
    if (near.s) {
      var nm = near.s.name[this.lang] || near.s.name.ko;
      nearHtml = '<div class="ikm-sel-near" data-ikm-sel-near>' +
        '<span class="ikm-sel-near-lbl">' + esc(T.nearest) + '</span>' +
        '<span class="ikm-sel-near-row"><b>' + esc(nm) + '</b> <span class="ikm-sel-dist">(' + esc(fmtDist(near.m)) + ')</span></span>' +
        '<button type="button" class="ikm-sel-goto" data-ikm-goto="' + esc(near.s.id) + '">' + esc(T.gotoSpot) + ' →</button>' +
        '</div>';
    }
    var label = T.selLabel || 'Selected Location';
    var kurl = this._transitUrl(label, p.lat, p.lng) || ('https://map.kakao.com/link/map/' + encodeURIComponent(label) + ',' + p.lat + ',' + p.lng);
    var nurl = this._naverUrl(label, p.lat, p.lng) || ('https://map.naver.com/p/search/' + encodeURIComponent(label));
    var gurl = 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lng;
    var sattr = ' data-kk-name="' + esc(label) + '" data-kk-lat="' + esc(p.lat) + '" data-kk-lng="' + esc(p.lng) + '"';
    var row = '<div class="ikm-btnrow">' +
      '<a class="ikm-btn ikm-btn-naver" href="' + esc(nurl) + '"' + sattr + ' data-kk-map="naver" target="_blank" rel="noopener" data-ikm-sel-naver title="' + esc(T.naverMap) + '" aria-label="' + esc(T.naverMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_NAVER + '</span></a>' +
      '<a class="ikm-btn ikm-btn-kakao" href="' + esc(kurl) + '"' + sattr + ' data-kk-map="kakao" target="_blank" rel="noopener" data-ikm-sel-kakao title="' + esc(T.kakaoMap) + '" aria-label="' + esc(T.kakaoMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_KAKAO + '</span></a>' +
      '<a class="ikm-btn ikm-btn-google" href="' + esc(gurl) + '" target="_blank" rel="noopener" data-ikm-sel-google title="' + esc(T.googleMap) + '" aria-label="' + esc(T.googleMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_GMAP + '</span></a>' +
      '<button type="button" class="ikm-btn ikm-btn-share" data-ikm-share-sel title="' + esc(T.share) + '" aria-label="' + esc(T.share) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_SHARE + '</span></button>' +
      '</div>';
    var closeBtn = o.closable ? '<button type="button" class="ikm-sel-x" data-ikm-close aria-label="' + esc(T.close) + '">✕</button>' : '';
    return '<article class="ikm-card ikm-card--' + (o.variant || 'side') + ' ikm-selcard" data-ikm-selcard>' +
      '<div class="ikm-sel-body">' +
        '<div class="ikm-sel-head">' +
          '<h3 class="ikm-sel-title" data-ikm-sel-title>📌 ' + esc(T.selTitle) + '</h3>' +
          '<span class="ikm-sel-tools"><button type="button" class="ikm-sel-clear" data-ikm-clear>' + esc(T.clearPin) + '</button>' + closeBtn + '</span>' +
        '</div>' +
        '<p class="ikm-sel-addr" data-ikm-sel-addr>' + esc(addrMain) + '</p>' +
        '<p class="ikm-sel-sub" data-ikm-sel-sub>' + esc(subs.join(' · ')) + '</p>' +
        nearHtml +
        '<div class="ikm-actions">' + row + this.selSubRowHtml() + '</div>' +
      '</div>' +
    '</article>';
  };

  Widget.prototype._renderSelPanel = function () {
    var self = this;
    if (!self.selPin) return;
    if (isMobileView()) {
      if (!self.elSheet || self.elSheet.hidden) self.openSheetHtml(self.selHtml({ variant: 'sheet', closable: true }), true);
      else if (self.sheetIsSel) self.elSheetIn.innerHTML = self.selHtml({ variant: 'sheet', closable: true });
    } else if (self.elSide) {
      self.elSide.innerHTML = self.selHtml({ variant: 'side', closable: false });
    }
  };

  Widget.prototype.clearPin = function () {
    var self = this;
    self._geoToken++;
    self.selPin = null;
    try { if (self.selOverlay) self.selOverlay.setMap(null); } catch (e) {}
    self.selOverlay = null;
    if (self.selected) return;   /* 핫플 카드가 열려 있으면 그대로 */
    if (isMobileView()) {
      if (self.sheetIsSel) { self.sheetIsSel = false; self.closeSheet(); }
    } else if (self.elSide) {
      self.elSide.innerHTML = self._hintHtml();
    }
  };

  Widget.prototype.gotoSpot = function (id) {
    var self = this;
    var s = D.spots.filter(function (x) { return x.id === id; })[0];
    if (!s || !self.ready || !self.map) return;
    if (catSpansRegions(s.cat)) {
      if (self.cat !== s.cat) {
        self.cat = s.cat;
        self.applyZone(false);
        try { if (typeof window.tripOnFilterChange === 'function') window.tripOnFilterChange(self.cat); } catch (e) {}
      }
    } else if (!inRegion(s, self.region)) {
      self.region = s.region || DEFAULT_REGION;
      self.cat = 'all';
      self.applyZone(false);
      try { if (typeof window.tripOnRegionChange === 'function') window.tripOnRegionChange(self.region); } catch (e) {}
    }
    if (!inCat(s, self.cat)) {
      self.cat = 'all';
      self.applyZone(false);
      try { if (typeof window.tripOnFilterChange === 'function') window.tripOnFilterChange('all'); } catch (e) {}
    }
    try {
      self.map.setZoom(16);
      self.map.panTo(new window.naver.maps.LatLng(s.lat, s.lng));
    } catch (e) {}
    self.sheetIsSel = false;
    self.select(s.id, true);
  };

  /* ---------- GPS ---------- */
  Widget.prototype.locate = function (silent) {
    var self = this, T = self._t();
    if (!navigator.geolocation || !navigator.geolocation.getCurrentPosition) {
      self._toast(T.gpsNoGeo, 4200);
      return;
    }
    if (!silent) self._toast(T.gpsFinding, 1500);
    var opts = { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 };
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        if (!pos || !pos.coords) { self._toast(self._t().gpsDenied, 4200); return; }
        self._onGeo(pos.coords.latitude, pos.coords.longitude);
      }, function () {
        self._toast(self._t().gpsDenied, 4200);
      }, opts);
    } catch (e) { self._toast(T.gpsDenied, 4200); }
  };

  Widget.prototype._onGeo = function (lat, lng) {
    var self = this;
    if (inKorea(lat, lng)) {
      self._pendingGps = null;
      self._hideToast();
      /* 탭 자동 전환(내부에서 지도 relayout→전체 핀 fit)을 먼저 끝낸 뒤 GPS 로 pan */
      try { if (typeof window.tripOnGpsKorea === 'function') window.tripOnGpsKorea(); } catch (e) {}
      if (self.ready && self.map) self._applyGps(lat, lng, true);
      else self._pendingGps = { lat: lat, lng: lng };
    } else {
      self._toast(self._t().gpsOutside, 4500);
    }
  };

  Widget.prototype._applyGps = function (lat, lng, pan) {
    var self = this;
    var nv = window.naver && window.naver.maps;
    self.gpsPos = { lat: lat, lng: lng };
    /* [2026-12-28] GPS 확보 즉시 열려 있는 카드·내 핀의 지도 링크 출발지를 '현재 위치'로 갱신 */
    try {
      if (self.selected) {
        var gs = D.spots.filter(function (x) { return x.id === self.selected; })[0];
        if (gs) {
          if (!isMobileView() && self.elSide) self.elSide.innerHTML = self.cardHtml(gs, { variant: 'side', closable: false });
          if (self.elSheet && !self.elSheet.hidden) self.elSheetIn.innerHTML = self.cardHtml(gs, { variant: 'sheet', closable: true });
        }
      } else if (self.selPin) {
        self._renderSelPanel();
      }
    } catch (e) {}
    try {
      if (self.gpsOverlay) self.gpsOverlay.setMap(null);
      if (nv && self.map) {
        self.gpsOverlay = new nv.Marker({
          map: self.map,
          position: new nv.LatLng(lat, lng),
          icon: { content: GPSDOT_HTML, size: new nv.Size(22, 22), anchor: new nv.Point(11, 11) },
          zIndex: 15,
          clickable: false
        });
      }
      if (pan) { self.map.setZoom(16); self.map.panTo(new nv.LatLng(lat, lng)); }
    } catch (e) {}
  };

  Widget.prototype._toast = function (msg, ms) {
    var el = this.root.querySelector('[data-ikm-toast]');
    var sel = this.root.querySelector('[data-ikm-sheet-toast]');
    var sheetOn = !!(this.elSheet && !this.elSheet.hidden);
    clearTimeout(this._toastTimer);
    if (el) { el.textContent = msg; el.hidden = false; el.classList.add('is-on'); }
    if (sel) { sel.textContent = msg; sel.hidden = !sheetOn; sel.classList.toggle('is-on', sheetOn); }
    this._toastTimer = setTimeout(function () {
      if (el) { el.classList.remove('is-on'); el.hidden = true; }
      if (sel) { sel.classList.remove('is-on'); sel.hidden = true; }
    }, ms || 3200);
    /* 지도가 화면에 안 보일 때(출국 전 탭·이동 가이드 탭)는 페이지 토스트로도 보여 준다 */
    try {
      var visible = this.root.offsetParent !== null && this.root.getBoundingClientRect().width > 0;
      if (!visible && typeof window.tripToast === 'function') window.tripToast(msg);
    } catch (e) {}
  };
  Widget.prototype._hideToast = function () {
    var el = this.root.querySelector('[data-ikm-toast]');
    var sel = this.root.querySelector('[data-ikm-sheet-toast]');
    clearTimeout(this._toastTimer);
    if (el) { el.classList.remove('is-on'); el.hidden = true; }
    if (sel) { sel.classList.remove('is-on'); sel.hidden = true; }
  };

  // ---------------- mobile bottom sheet ----------------
  Widget.prototype.openSheet = function (s) {
    this.openSheetHtml(this.cardHtml(s, { variant: 'sheet', closable: true }), false);
  };
  Widget.prototype.openSheetHtml = function (html, isSel) {
    var self = this;
    clearTimeout(self._sheetTimer);
    self.sheetIsSel = !!isSel;
    self.elSheetIn.innerHTML = html;
    self.elSheetIn.scrollTop = 0;
    self.elSheetBg.hidden = false;
    self.elSheet.hidden = false;
    // force reflow → transition
    void self.elSheet.offsetHeight;
    self.elSheet.classList.add('is-open');
    self.elSheetBg.classList.add('is-open');
  };

  Widget.prototype.closeSheet = function (instant) {
    var self = this;
    if (!self.elSheet || self.elSheet.hidden) return;
    clearTimeout(self._sheetTimer);
    self.elSheet.classList.remove('is-open');
    self.elSheetBg.classList.remove('is-open');
    if (instant) { self._afterSheetClose(); return; }
    self._sheetTimer = setTimeout(function () { self._afterSheetClose(); }, 260);
  };

  Widget.prototype.close = function () { this.closeSheet(); };

  Widget.prototype._afterSheetClose = function () {
    this.elSheet.hidden = true; this.elSheetBg.hidden = true;
    this.sheetIsSel = false;
    if (this.selected) {
      if (this.ready) this._setMarkerActive(this.selected, false);
      this.selected = null;
    }
  };

  // ---------------- fallback ----------------
  Widget.prototype.showFallback = function () {
    this.fallback = true;
    this.ready = false;
    this.root.classList.add('is-fallback');
    if (this.elBody) this.elBody.hidden = true;
    if (this.elFallback) this.elFallback.hidden = false;
    this.renderFallback();
  };

  Widget.prototype.fallbackCard = function (s) {
    var T = this._t();
    var cat = catOf(s.cat);
    var name = s.name[this.lang] || s.name.ko;
    var alt = this._altNames(s);
    var area = (s.area && (s.area[this.lang] || s.area.ko)) || '';
    var addr = this.lang === 'ko' ? s.addr : (s.addrEn || s.addr);
    if (s.areaOnly) {
      var fdesc = (s.desc && (s.desc[this.lang] || s.desc.ko)) || '';
      var fnotice = (s.notice && (s.notice[this.lang] || s.notice.ko)) || '';
      return '<article class="ikm-fbcard" data-ikm-fb="' + esc(s.id) + '">' +
        '<div class="ikm-fbthumb ikm-fbthumb--area"><span aria-hidden="true">🔮</span></div>' +
        '<div class="ikm-fbmain">' +
          '<div class="ikm-fbtags"><span class="ikm-cat" style="background:' + esc(cat.color) + '">' + cat.ico + ' ' + esc(cat.label[this.lang] || cat.label.ko) + '</span></div>' +
          '<h4>' + esc(name) + '</h4>' +
          '<p class="ikm-alt">' + esc(alt) + '</p>' +
          this.metaBadgesHtml(s) +
          '<p class="ikm-addr"><span aria-hidden="true">📍</span><span>' + esc(area) + '</span></p>' +
          (fdesc ? '<p class="ikm-area-desc">' + esc(fdesc) + '</p>' : '') +
          (fnotice ? '<p class="ikm-area-notice"><span aria-hidden="true">ℹ️</span> ' + esc(fnotice) + '</p>' : '') +
          this.buttonsHtml(s) +
        '</div>' +
      '</article>';
    }
    return '<article class="ikm-fbcard" data-ikm-fb="' + esc(s.id) + '">' +
      (this.resolveImg(s) ? '<div class="ikm-fbthumb"><img src="' + esc(this.resolveImg(s)) + '" alt="' + esc(name) + '" loading="lazy"></div>' : '<div class="ikm-fbthumb ikm-fbthumb-ph" aria-hidden="true">' + cat.ico + '</div>') +
      '<div class="ikm-fbmain">' +
        '<div class="ikm-fbtags">' +
          '<span class="ikm-cat" style="background:' + esc(cat.color) + '">' + cat.ico + ' ' + esc(cat.label[this.lang] || cat.label.ko) + '</span>' +
          '<span class="ikm-stars" aria-label="' + s.stars + ' / 5"><i aria-hidden="true">' + fmtStars(s.stars) + '</i>' + Number(s.stars).toFixed(1) + '</span>' +
          (s.ai ? '<span class="ikm-ai">' + esc(T.aiBadge) + '</span>' : '') +
        '</div>' +
        '<h4>' + esc(name) + '</h4>' +
        '<p class="ikm-alt">' + esc(alt) + '</p>' +
        this.metaBadgesHtml(s) +
        '<p class="ikm-addr"><span aria-hidden="true">📍</span><span>' + esc(area ? area + ' · ' : '') + esc(addr) + (s.phone ? ' · ☎ ' + esc(s.phone) : '') + '</span></p>' +
        this.transitBoxHtml(s) +
        this.buttonsHtml(s) +
      '</div>' +
    '</article>';
  };

  Widget.prototype.renderFallback = function () {
    var T = this._t();
    var list = this._visibleSpots();
    if (!this.elFallback) return;
    this.elFallback.innerHTML = '<p class="ikm-fbnote">⚠️ ' + esc(T.fbNote) + '</p>' +
      '<div class="ikm-fblist">' + list.map(function (s) { return this.fallbackCard(s); }, this).join('') + '</div>';
  };

  // ---------------- language ----------------
  Widget.prototype.setLang = function (lang) {
    this.lang = normLang(lang);
    var T = this._t();
    var ml = mapLangOf(this.lang);
    this.root.setAttribute('data-lang', this.lang);
    if (this.elStarNote) this.elStarNote.textContent = T.starsNote;
    this._updateHead();
    this._showEmpty(this._visibleSpots().length === 0);
    if (this.elSheet) this.elSheet.setAttribute('aria-label', T.sheetAria);
    var gLbl = this.root.querySelector('[data-ikm-gps-lbl]');
    if (gLbl) gLbl.textContent = T.gpsBtn;
    var gBtn = this.root.querySelector('[data-ikm-gps]');
    if (gBtn) gBtn.setAttribute('aria-label', T.gpsBtn);
    if (this.fallback) { this.renderFallback(); return; }
    if (this.sheetIsSel && this.selPin && this.elSheet && !this.elSheet.hidden) {
      this.elSheetIn.innerHTML = this.selHtml({ variant: 'sheet', closable: true });
    }
    if (this.selected) {
      var s = D.spots.filter(function (x) { return x.id === this.selected; }, this)[0];
      if (s) {
        if (!isMobileView() && this.elSide) this.elSide.innerHTML = this.cardHtml(s, { variant: 'side', closable: false });
        if (!this.elSheet.hidden) this.elSheetIn.innerHTML = this.cardHtml(s, { variant: 'sheet', closable: true });
      }
    } else if (this.elSide) {
      this.elSide.innerHTML = this.selPin ? this.selHtml({ variant: 'side', closable: false }) : this._hintHtml();
    }
    /* [2026-12-30 #51782] 지도 타일 언어 전환 — KO(ko) ↔ EN·TH(en) 이면 maps.js 를 새 언어로 다시 불러 지도 재구성 */
    if (!this.fallback && this.ready) {
      if (window.__ikmSdkLang && window.__ikmSdkLang !== ml) { this._reloadForLang(ml); }
      else {
        var self = this;
        Object.keys(this.markersById).forEach(function (id) {
          var m = self.markersById[id];
          if (m && m.__spot) { try { m.setTitle(m.__spot.name[self.lang] || m.__spot.name.ko); } catch (e) {} }
        });
      }
    }
  };

  Widget.prototype._reloadForLang = function (ml) {
    var self = this;
    var token = (self._langToken = (self._langToken || 0) + 1);
    self.ready = false;
    try { if (self.map && window.naver && window.naver.maps) window.naver.maps.Event.clearInstanceListeners(self.map); } catch (e) {}
    try { self._clearMarkers(); } catch (e) {}
    self.markerList = []; self.markersById = {}; self.clusterMarkers = [];
    try { if (self.selOverlay) { self.selOverlay.setMap(null); self.selOverlay = null; } } catch (e) {}
    try { if (self.gpsOverlay) { self.gpsOverlay.setMap(null); self.gpsOverlay = null; } } catch (e) {}
    try { self.elMap.innerHTML = ''; } catch (e) {}
    if (self.elLoading) self.elLoading.hidden = false;
    self.loadSdk(ml).then(function () {
      if (token !== self._langToken) return;
      try {
        self.initMap();
        if (self.selected) {
          var s = D.spots.filter(function (x) { return x.id === self.selected; })[0];
          if (s) { self.select(s.id); if (self.selPin) self._renderSelPanel(); }
        } else if (self.selPin) {
          self.dropPin(self.selPin.lat, self.selPin.lng);
        }
        if (self.gpsPos) self._applyGps(self.gpsPos.lat, self.gpsPos.lng, false);
      } catch (e) { if (window.console) console.warn('[ikm] Naver map 언어 전환 재초기화 실패', e); self.showFallback(); }
    }).catch(function (e) {
      if (token !== self._langToken) return;
      if (window.console) console.warn('[ikm] Naver Maps SDK(언어 전환) 로드 실패 → 폴백', e && e.message);
      self.showFallback();
    });
  };

  // ---------------- public ----------------
  function init(opts) {
    opts = opts || {};
    var mount = null;
    if (typeof opts.mount === 'string') mount = document.querySelector(opts.mount);
    else if (opts.mount && opts.mount.nodeType === 1) mount = opts.mount;
    if (!mount) mount = document.querySelector('[data-ikm-root]') || document.getElementById('ikm-root');
    if (!mount) return null;
    if (mount.__ikmInstance) return mount.__ikmInstance;
    var w = new Widget(mount, opts);
    mount.__ikmInstance = w;
    instances.push(w);
    return w;
  }

  window.IamregentKakaoMap = {
    version: '2026-12-31-maplinks',
    init: init,
    getInstance: function (root) {
      if (root) { var el = typeof root === 'string' ? document.querySelector(root) : root; if (el && el.__ikmInstance) return el.__ikmInstance; }
      return instances[instances.length - 1] || null;
    }
  };

  window.IamregentNaverMap = window.IamregentKakaoMap;   /* [2026-12-30] 새 이름 별칭 (기존 이름도 유지) */

  function autoInit() {
    if (window.IAMREGENT_KAKAO_MAP_DISABLE_AUTO) return;
    var mount = document.querySelector('[data-ikm-root]') || document.getElementById('ikm-root');
    if (!mount) return;
    var o = window.IAMREGENT_KAKAO_MAP_OPTIONS || {};
    init(Object.assign({}, o, { mount: mount }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoInit);
  else autoInit();
})();
