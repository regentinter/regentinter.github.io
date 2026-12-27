/* ==========================================================================
   iamregent Trip · 카카오 클러스터 지도 섹션 (drop-in) — kakao-map-section.js
   --------------------------------------------------------------------------
   필요 파일: spots-data.js (window.IAMREGENT_MAP_DATA) + kakao-map-section.css
   HTML:
     <link rel="stylesheet" href="/iamregent/trip/kakao-map-section.css">
     <div id="ikm-root" data-ikm-root></div>
     <script src="/iamregent/trip/spots-data.js"></script>
     <script>window.IAMREGENT_KAKAO_MAP_KEY = '<JavaScript 키>';</script>   (또는 script 태그에 data-kakao-key="...")
     <script src="/iamregent/trip/kakao-map-section.js"></script>
   옵션 (선택): window.IAMREGENT_KAKAO_MAP_OPTIONS = {
      lang:'ko'|'en'|'th', key:'', mount:'#ikm-root',
      imgOverride:{ hansamo:'img/hansamo-card.webp' }, imgBase:'',
      simulateFail:false   // 테스트용: SDK 안 불러오고 폴백 UI 강제
   }
   API: window.IamregentKakaoMap.getInstance().setLang('en') / .setZone('bts') / .select('yujeong') / .close()
   ========================================================================== */
(function () {
  'use strict';

  var CURRENT_SCRIPT = typeof document !== 'undefined' ? document.currentScript : null;
  var SCRIPT_KEY = (CURRENT_SCRIPT && CURRENT_SCRIPT.getAttribute('data-kakao-key')) || '';
  var D = window.IAMREGENT_MAP_DATA;
  if (!D) { if (window.console) console.warn('[ikm] spots-data.js 를 먼저 불러와야 합니다.'); return; }

  var STR = {
    ko: {
      title: '서울 핫플 지도', starsNote: '★ 에디터 추천도',
      hintT: '지도에서 핫플 핀을 눌러 보세요',
      hintB: '핀을 누르면 사진·별점·주소와 <b>카카오맵 길찾기 →</b> 버튼이 여기에 열려요.',
      route: '카카오맵 길찾기 →', book: '예약 · 문의하기 →', close: '닫기',
      kakaoMap: '카카오맵', googleMap: '구글맵', copy: '주소 복사', copied: '복사됨', aiBadge: 'AI 이미지',
      loading: '지도를 불러오는 중…',
      fbNote: '지도를 불러오지 못했어요. 아래 목록에서 카카오맵으로 바로 길찾기 하세요.',
      pillsAria: '지역별 핫플 필터', sheetAria: '핫플 상세'
    },
    en: {
      title: 'Seoul hotspot map', starsNote: '★ Editor’s rating',
      hintT: 'Tap a hotspot pin on the map',
      hintB: 'Photo, rating, address and a <b>KakaoMap directions →</b> button open here.',
      route: 'KakaoMap directions →', book: 'Book · Inquire →', close: 'Close',
      kakaoMap: 'KakaoMap', googleMap: 'Google Maps', copy: 'Copy Address', copied: 'Copied', aiBadge: 'AI image',
      loading: 'Loading the map…',
      fbNote: 'Couldn’t load the map. Use the list below for KakaoMap directions.',
      pillsAria: 'Filter hotspots by area', sheetAria: 'Hotspot details'
    },
    th: {
      title: 'แผนที่ฮอตสปอตโซล', starsNote: '★ คะแนนแนะนำโดยกองบรรณาธิการ',
      hintT: 'แตะหมุดสถานที่บนแผนที่',
      hintB: 'รูป คะแนน ที่อยู่ และปุ่ม <b>เส้นทาง KakaoMap →</b> จะแสดงที่นี่',
      route: 'เส้นทาง KakaoMap →', book: 'จอง · สอบถาม →', close: 'ปิด',
      kakaoMap: 'KakaoMap', googleMap: 'Google Maps', copy: 'คัดลอกที่อยู่', copied: 'คัดลอกแล้ว', aiBadge: 'ภาพ AI',
      loading: 'กำลังโหลดแผนที่…',
      fbNote: 'โหลดแผนที่ไม่ได้ — ใช้รายการด้านล่างเพื่อเปิดเส้นทาง KakaoMap',
      pillsAria: 'ตัวกรองสถานที่ตามย่าน', sheetAria: 'รายละเอียดสถานที่'
    }
  };

  var CLUSTER_STYLES = [
    { width: '44px', height: '44px', background: '#FEE500', border: '2px solid #191919', color: '#191919', borderRadius: '22px', textAlign: 'center', lineHeight: '40px', fontSize: '14px', fontWeight: '800' },
    { width: '52px', height: '52px', background: '#FEE500', border: '3px solid #3B6DFC', color: '#191919', borderRadius: '26px', textAlign: 'center', lineHeight: '46px', fontSize: '16px', fontWeight: '800' },
    { width: '60px', height: '60px', background: '#3B6DFC', border: '3px solid #FEE500', color: '#ffffff', borderRadius: '30px', textAlign: 'center', lineHeight: '54px', fontSize: '19px', fontWeight: '800' }
  ];

  // ---------------- action icons (inline SVG · original clean geometry) ----------------
  var ICON_KAKAO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.4c-3.9 0-7 3-7 6.8 0 4.9 6.3 11.4 6.6 11.7.2.2.6.2.8 0 .3-.3 6.6-6.8 6.6-11.7 0-3.8-3.1-6.8-7-6.8z" fill="currentColor"/><circle cx="12" cy="9.2" r="2.5" fill="#FEE500"/></svg>';
  var ICON_GMAP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.4C7.6 2.4 4 6 4 10.4c0 4.9 6.4 9.9 8 11.8 1.6-1.9 8-6.9 8-11.8C20 6 16.4 2.4 12 2.4z" fill="#4285F4"/><path d="M12 4.2a6.2 6.2 0 0 1 6.2 6.2" fill="none" stroke="#EA4335" stroke-width="2" stroke-linecap="round"/><path d="M18.2 10.4a6.2 6.2 0 0 1-6.2 6.2" fill="none" stroke="#FBBC05" stroke-width="2" stroke-linecap="round"/><path d="M12 16.6a6.2 6.2 0 0 1-6.2-6.2" fill="none" stroke="#34A853" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="10.4" r="2.4" fill="#fff"/></svg>';
  var ICON_CLIP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="8" y="2.8" width="8" height="4" rx="1.2"/><path d="M16 4.8h1.4A2.4 2.4 0 0 1 19.8 7.2v11.4a2.4 2.4 0 0 1-2.4 2.4H6.6a2.4 2.4 0 0 1-2.4-2.4V7.2a2.4 2.4 0 0 1 2.4-2.4H8"/><path d="M8.6 11.6h6.8M8.6 15.4h4.6"/></svg>';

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
  function zoneLabel(k, lang) {
    for (var i = 0; i < D.zones.length; i++) if (D.zones[i].k === k) return D.zones[i].label[lang] || D.zones[i].label.ko;
    return k;
  }
  function inZone(s, z) {
    if (z === 'all') return true;
    if (z === 'best') return !!s.best;
    if (z === 'bts') return s.cat === 'bts';
    return s.zone === z;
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

  var instances = [];

  // ---------------- Widget ----------------
  function Widget(mount, opts) {
    var self = this;
    self.opts = opts || {};
    self.root = mount;
    self.lang = normLang(self.opts.lang || (document.documentElement && document.documentElement.lang) || 'ko');
    self.key = self.opts.key || window.IAMREGENT_KAKAO_MAP_KEY || SCRIPT_KEY || '';
    self.zone = 'all';
    self.selected = null;
    self.ready = false;
    self.fallback = false;
    self.markersById = {};
    self.markerList = [];
    self._sheetTimer = null;

    self.root.classList.add('ikm');
    self.root.setAttribute('data-lang', self.lang);
    self._renderSkeleton();
    self._bind();
    self._boot();
  }

  Widget.prototype._t = function () { return STR[this.lang] || STR.ko; };

  Widget.prototype._pillsHtml = function () {
    var self = this;
    return D.zones.map(function (z) {
      var n = spotsInZone(z.k).length;
      var on = z.k === self.zone;
      return '<button type="button" class="ikm-pill' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-ikm-zone="' + esc(z.k) + '">' +
        esc(zoneLabel(z.k, self.lang)) + ' <b>' + n + '</b></button>';
    }).join('');
  };

  Widget.prototype._hintHtml = function () {
    var T = this._t();
    var legend = D.cats.map(function (c) {
      return '<li><span class="ikm-dot" style="background:' + c.color + '"></span>' + c.ico + ' ' + esc(c.label[this.lang] || c.label.ko) + '</li>';
    }, this).join('');
    return '<div class="ikm-hint">' +
      '<div class="ikm-hint-ico" aria-hidden="true">🗺️</div>' +
      '<b>' + esc(T.hintT) + '</b>' +
      '<p>' + T.hintB + '</p>' +
      '<ul class="ikm-hint-list">' + legend + '</ul>' +
      '</div>';
  };

  Widget.prototype._renderSkeleton = function () {
    var T = this._t();
    this.root.innerHTML =
      '<div class="ikm-head">' +
        '<div class="ikm-head-top">' +
          '<h2 class="ikm-title"><span class="ikm-ico" aria-hidden="true">🗺️</span> <span data-ikm-title>' + esc(T.title) + '</span> <span class="ikm-count" data-ikm-count>' + D.spots.length + '</span></h2>' +
          '<span class="ikm-starnote" data-ikm-starnote>' + esc(T.starsNote) + '</span>' +
        '</div>' +
        '<div class="ikm-pills" role="tablist" aria-label="' + esc(T.pillsAria) + '" data-ikm-pills>' + this._pillsHtml() + '</div>' +
      '</div>' +
      '<div class="ikm-body" data-ikm-body>' +
        '<div class="ikm-mapcol">' +
          '<div class="ikm-mapwrap">' +
            '<div class="ikm-map" data-ikm-map></div>' +
            '<div class="ikm-loading" data-ikm-loading><span class="ikm-spin" aria-hidden="true"></span>' + esc(T.loading) + '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="ikm-side" data-ikm-side>' + this._hintHtml() + '</aside>' +
      '</div>' +
      '<div class="ikm-fallback" data-ikm-fallback hidden></div>' +
      '<div class="ikm-sheet-bg" data-ikm-sheet-bg hidden></div>' +
      '<div class="ikm-sheet" data-ikm-sheet hidden role="dialog" aria-modal="true" aria-label="' + esc(T.sheetAria) + '">' +
        '<div class="ikm-sheet-grab" aria-hidden="true"></div>' +
        '<div class="ikm-sheet-in" data-ikm-sheet-in></div>' +
      '</div>';

    this.elTitle = this.root.querySelector('[data-ikm-title]');
    this.elStarNote = this.root.querySelector('[data-ikm-starnote]');
    this.elPills = this.root.querySelector('[data-ikm-pills]');
    this.elBody = this.root.querySelector('[data-ikm-body]');
    this.elMap = this.root.querySelector('[data-ikm-map]');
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
      var pill = t.closest ? t.closest('[data-ikm-zone]') : null;
      if (pill && self.root.contains(pill)) { self.setZone(pill.getAttribute('data-ikm-zone')); return; }
      var x = t.closest ? t.closest('[data-ikm-close]') : null;
      if (x) { self.closeSheet(); return; }
      var cp = t.closest ? t.closest('[data-ikm-copy]') : null;
      if (cp && self.root.contains(cp)) { self._copyAddr(cp.getAttribute('data-ikm-copy'), cp); return; }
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
      self.loadSdk(self.key).then(function () {
        try { self.initMap(); } catch (e) { if (window.console) console.warn('[ikm] initMap 실패', e); self.showFallback(); }
      }).catch(function (e) {
        if (window.console) console.warn('[ikm] Kakao SDK 로드 실패 → 폴백 UI', e && e.message);
        self.showFallback();
      });
    });
  };

  Widget.prototype.loadSdk = function (key) {
    if (window.kakao && window.kakao.maps && window.kakao.maps.load) return Promise.resolve();
    if (!window.__ikmSdkPromise) {
      window.__ikmSdkPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.type = 'text/javascript';
        s.async = true;
        s.src = 'https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&libraries=services,clusterer&appkey=' + encodeURIComponent(key);
        var done = false;
        var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('Kakao SDK timeout')); } }, 9000);
        s.onload = function () {
          if (done) return;
          try {
            window.kakao.maps.load(function () { if (done) return; done = true; clearTimeout(timer); resolve(); });
          } catch (e) { done = true; clearTimeout(timer); reject(e); }
        };
        s.onerror = function () { if (done) return; done = true; clearTimeout(timer); reject(new Error('Kakao SDK load error')); };
        document.head.appendChild(s);
      });
    }
    return window.__ikmSdkPromise;
  };

  // ---------------- map ----------------
  Widget.prototype.initMap = function () {
    var self = this;
    var K = window.kakao;
    var pinDim = isMobileView() ? { w: 42, h: 54 } : { w: 34, h: 44 };
    self.pinDim = pinDim;

    self.map = new K.maps.Map(self.elMap, {
      center: new K.maps.LatLng(37.5665, 126.9850),
      level: 8
    });

    self.markerList = D.spots.map(function (s) {
      var m = self._makeMarker(s);
      self.markersById[s.id] = m;
      return m;
    });

    self.clusterer = new K.maps.MarkerClusterer({
      map: self.map,
      markers: [],
      gridSize: 60,
      averageCenter: true,
      minLevel: 5,
      disableClickZoom: false,
      styles: CLUSTER_STYLES,
      texts: clusterText,
      calculator: clusterStyleIndex
    });

    self.ready = true;
    if (self.elLoading) self.elLoading.hidden = true;
    self.applyZone(true);
  };

  Widget.prototype._makeMarker = function (s) {
    var self = this;
    var K = window.kakao;
    var dim = self.pinDim;
    var img = new K.maps.MarkerImage(pinSvg(s.catColor, dim.w, dim.h, false, s.cat === 'bts'), new K.maps.Size(dim.w, dim.h), { offset: new K.maps.Point(dim.w / 2, dim.h) });
    var m = new K.maps.Marker({
      position: new K.maps.LatLng(s.lat, s.lng),
      image: img,
      title: s.name[self.lang] || s.name.ko,
      clickable: true
    });
    m.__spot = s;
    K.maps.event.addListener(m, 'click', function () { self.onPinClick(s.id); });
    return m;
  };

  Widget.prototype._markerImage = function (s, active) {
    var K = window.kakao;
    var dim = this.pinDim;
    var w = active ? Math.round(dim.w * 1.16) : dim.w;
    var h = active ? Math.round(dim.h * 1.16) : dim.h;
    return new K.maps.MarkerImage(pinSvg(s.catColor, w, h, active, s.cat === 'bts'), new K.maps.Size(w, h), { offset: new K.maps.Point(w / 2, h) });
  };

  Widget.prototype._setMarkerActive = function (id, active) {
    var m = this.markersById[id]; if (!m || !m.__spot) return;
    m.setImage(this._markerImage(m.__spot, active));
  };

  Widget.prototype.applyZone = function (fit) {
    var self = this;
    var list = spotsInZone(self.zone);
    self.zoneSpots = list;
    if (!self.ready || !self.clusterer) return;
    self.clusterer.clear();
    if (self.selected && !list.some(function (s) { return s.id === self.selected; })) self.select(null);
    var ms = list.map(function (s) { return self.markersById[s.id]; }).filter(Boolean);
    self.clusterer.addMarkers(ms);
    if (fit) self.fitList(list);
  };

  Widget.prototype.fitList = function (list) {
    var K = window.kakao;
    if (!this.map || !list || !list.length) return;
    var b = new K.maps.LatLngBounds();
    list.forEach(function (s) { b.extend(new K.maps.LatLng(s.lat, s.lng)); });
    this.map.setBounds(b);
    var lv = this.map.getLevel();
    if (lv < 4) this.map.setLevel(4);
  };

  Widget.prototype.setZone = function (z) {
    if (!z) return;
    this.zone = z;
    this.elPills.innerHTML = this._pillsHtml();
    this.closeSheet(true);
    this.select(null);
    if (this.fallback) { this.renderFallback(); return; }
    this.applyZone(true);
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
      if (self.elSide) self.elSide.innerHTML = self._hintHtml();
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
      if (fromPin && self.map) self.map.panTo(new window.kakao.maps.LatLng(s.lat, s.lng));
    }
  };

  // 모바일: 시트를 연 뒤에도 핀이 보이도록 — 시트 위에 남은 지도 영역의 가운데로 핀을 옮긴다
  Widget.prototype._focusMobile = function (s) {
    var self = this, K = window.kakao;
    try {
      var mapRect = self.elMap.getBoundingClientRect();
      var sheetRect = self.elSheet.getBoundingClientRect();
      var pos = new K.maps.LatLng(s.lat, s.lng);
      var proj = self.map.getProjection();
      var p0 = proj.containerPointFromCoords(pos);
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
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) self.map.panBy(dx, dy);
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

  Widget.prototype._copyAddr = function (id, btn) {
    var s = D.spots.filter(function (x) { return x.id === id; })[0];
    if (!s || !s.addr) return;
    var self = this;
    var txt = s.addr;
    var mark = function () {
      if (!btn) return;
      var lab = btn.querySelector('span:last-child');
      if (!lab || btn.__ikmBusy) return;
      btn.__ikmBusy = true;
      var old = lab.textContent;
      var T = self._t();
      lab.textContent = T.copied;
      btn.classList.add('is-copied');
      clearTimeout(btn.__ikmT);
      btn.__ikmT = setTimeout(function () { lab.textContent = old; btn.classList.remove('is-copied'); btn.__ikmBusy = false; }, 1600);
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

  Widget.prototype.buttonsHtml = function (s) {
    var T = this._t();
    var gq = encodeURIComponent(s.name.ko + ' ' + (s.addr || ''));
    var row = '<div class="ikm-btnrow">' +
      '<a class="ikm-btn ikm-btn-kakao" href="' + esc(s.kakaoToUrl) + '" target="_blank" rel="noopener" data-ikm-route="' + esc(s.id) + '" aria-label="' + esc(T.kakaoMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_KAKAO + '</span><span>' + esc(T.kakaoMap) + '</span></a>' +
      '<a class="ikm-btn ikm-btn-google" href="https://www.google.com/maps/search/?api=1&query=' + gq + '" target="_blank" rel="noopener" data-ikm-google="' + esc(s.id) + '" aria-label="' + esc(T.googleMap) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_GMAP + '</span><span>' + esc(T.googleMap) + '</span></a>' +
      '<button type="button" class="ikm-btn ikm-btn-copy" data-ikm-copy="' + esc(s.id) + '" aria-label="' + esc(T.copy) + '"><span class="ikm-btn-ico" aria-hidden="true">' + ICON_CLIP + '</span><span>' + esc(T.copy) + '</span></button>' +
      '</div>';
    var book = '';
    if (s.bookingUrl) {
      var label = (s.bookingLabel && (s.bookingLabel[this.lang] || s.bookingLabel.ko)) || T.book;
      var ext = isTel(s.bookingUrl) ? '' : ' target="_blank" rel="noopener"';
      book = '<a class="ikm-btn ikm-btn-book" href="' + esc(s.bookingUrl) + '"' + ext + ' data-ikm-book="' + esc(s.id) + '">' + esc(label) + '</a>';
    }
    return '<div class="ikm-actions">' + row + book + '</div>';
  };

  Widget.prototype.cardHtml = function (s, o) {
    o = o || {};
    var T = this._t();
    var cat = catOf(s.cat);
    var name = s.name[this.lang] || s.name.ko;
    var alt = this._altNames(s);
    var area = (s.area && (s.area[this.lang] || s.area.ko)) || '';
    var addr = this.lang === 'en' ? (s.addrEn || s.addr) : s.addr;
    var img = this.resolveImg(s);
    var closeBtn = o.closable ? '<button type="button" class="ikm-x" data-ikm-close aria-label="' + esc(T.close) + '">✕</button>' : '';
    return '<article class="ikm-card ikm-card--' + (o.variant || 'side') + '" data-ikm-card="' + esc(s.id) + '">' +
      '<div class="ikm-card-media">' +
        '<img class="ikm-card-img" src="' + esc(img) + '" alt="' + esc(name) + '" loading="lazy">' +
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
        '<p class="ikm-addr"><span aria-hidden="true">📍</span><span>' + esc(area ? area + ' · ' : '') + esc(addr) + (s.phone ? ' · ☎ ' + esc(s.phone) : '') + '</span></p>' +
        this.buttonsHtml(s) +
      '</div>' +
    '</article>';
  };

  // ---------------- mobile bottom sheet ----------------
  Widget.prototype.openSheet = function (s) {
    var self = this;
    clearTimeout(self._sheetTimer);
    self.elSheetIn.innerHTML = self.cardHtml(s, { variant: 'sheet', closable: true });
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
    var cat = catOf(s.cat);
    var name = s.name[this.lang] || s.name.ko;
    var alt = this._altNames(s);
    var area = (s.area && (s.area[this.lang] || s.area.ko)) || '';
    var addr = this.lang === 'en' ? (s.addrEn || s.addr) : s.addr;
    return '<article class="ikm-fbcard" data-ikm-fb="' + esc(s.id) + '">' +
      '<div class="ikm-fbthumb"><img src="' + esc(this.resolveImg(s)) + '" alt="' + esc(name) + '" loading="lazy"></div>' +
      '<div class="ikm-fbmain">' +
        '<div class="ikm-fbtags">' +
          '<span class="ikm-cat" style="background:' + esc(cat.color) + '">' + cat.ico + ' ' + esc(cat.label[this.lang] || cat.label.ko) + '</span>' +
          '<span class="ikm-stars" aria-label="' + s.stars + ' / 5"><i aria-hidden="true">' + fmtStars(s.stars) + '</i>' + Number(s.stars).toFixed(1) + '</span>' +
          (s.ai ? '<span class="ikm-ai">' + esc(T.aiBadge) + '</span>' : '') +
        '</div>' +
        '<h4>' + esc(name) + '</h4>' +
        '<p class="ikm-alt">' + esc(alt) + '</p>' +
        '<p class="ikm-addr"><span aria-hidden="true">📍</span><span>' + esc(area ? area + ' · ' : '') + esc(addr) + (s.phone ? ' · ☎ ' + esc(s.phone) : '') + '</span></p>' +
        this.buttonsHtml(s) +
      '</div>' +
    '</article>';
  };

  Widget.prototype.renderFallback = function () {
    var T = this._t();
    var list = spotsInZone(this.zone);
    if (!this.elFallback) return;
    this.elFallback.innerHTML = '<p class="ikm-fbnote">⚠️ ' + esc(T.fbNote) + '</p>' +
      '<div class="ikm-fblist">' + list.map(function (s) { return this.fallbackCard(s); }, this).join('') + '</div>';
  };

  // ---------------- language ----------------
  Widget.prototype.setLang = function (lang) {
    this.lang = normLang(lang);
    var T = this._t();
    this.root.setAttribute('data-lang', this.lang);
    if (this.elTitle) this.elTitle.textContent = T.title;
    if (this.elStarNote) this.elStarNote.textContent = T.starsNote;
    if (this.elPills) { this.elPills.setAttribute('aria-label', T.pillsAria); this.elPills.innerHTML = this._pillsHtml(); }
    if (this.elSheet) this.elSheet.setAttribute('aria-label', T.sheetAria);
    if (this.fallback) { this.renderFallback(); return; }
    if (this.selected) {
      var s = D.spots.filter(function (x) { return x.id === this.selected; }, this)[0];
      if (s) {
        if (!isMobileView() && this.elSide) this.elSide.innerHTML = this.cardHtml(s, { variant: 'side', closable: false });
        if (!this.elSheet.hidden) this.elSheetIn.innerHTML = this.cardHtml(s, { variant: 'sheet', closable: true });
      }
    } else if (this.elSide) {
      this.elSide.innerHTML = this._hintHtml();
    }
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
    version: '2026-12-27',
    init: init,
    getInstance: function (root) {
      if (root) { var el = typeof root === 'string' ? document.querySelector(root) : root; if (el && el.__ikmInstance) return el.__ikmInstance; }
      return instances[instances.length - 1] || null;
    }
  };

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
