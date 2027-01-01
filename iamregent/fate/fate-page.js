/* I am Fate Regent — PC hub page controller (2026-12-31 mockup)
   - owns the page language switch (window.setLang, wrapped by ksaju.js to re-render the reading view)
   - fills the hub texts ([data-fh]) in KO / EN / TH
   - starts the engine wizard (KS.begin) and keeps the inline reading stage in view            */
(function () {
  'use strict';
  var LANGS = ['ko', 'en', 'th'];
  var TITLES = {
    ko: 'I am Fate Regent — 운세 / 사주',
    en: 'I am Fate Regent — Fortune & Saju',
    th: 'I am Fate Regent — ดูดวง / ซาจู'
  };
  var DESC = {
    ko: 'I am Fate Regent — 한국 전통 사주풀이. 생년월일과 태어난 시진만 고르면 2027 건강운·평생운세·신토정비결·오늘의 운세·타로·궁합까지 무료로 볼 수 있어요.',
    en: 'I am Fate Regent — traditional Korean Saju readings. Pick your birth date and shijin hour for 2027 health, life reading, New Year fortune, today’s fortune, tarot and compatibility — free.',
    th: 'I am Fate Regent — ดูดวงซาจูแบบเกาหลีดั้งเดิม เลือกวันเกิดและชั่วยามเกิด เพื่อดูดวงสุขภาพ 2027 ดวงตลอดชีวิต ทำนายปี 2027 ดวงวันนี้ ไพ่ทาโรต์ และความเข้ากัน ฟรี'
  };
  function curLang() { var l = document.documentElement.getAttribute('lang'); return LANGS.indexOf(l) >= 0 ? l : 'ko'; }
  function tx(k, l) {
    var E = window.FATE_EXTRA || {};
    var v = (E[l || curLang()] || {})[k];
    if (v === undefined) v = (E.ko || {})[k];
    return v === undefined ? k : v;
  }
  function applyHub() {
    var l = curLang();
    document.querySelectorAll('[data-fh]').forEach(function (n) { n.textContent = tx(n.getAttribute('data-fh'), l); });
    document.querySelectorAll('[data-fh-aria]').forEach(function (n) { n.setAttribute('aria-label', tx(n.getAttribute('data-fh-aria'), l)); });
    var brand = document.getElementById('fBrand');
    if (brand) brand.setAttribute('aria-label', tx('hd.home', l));
  }

  /* page language switch — ksaju.js init wraps this to also re-render the open reading view */
  window.setLang = function (l, manual) {
    if (LANGS.indexOf(l) === -1) l = 'ko';
    document.documentElement.setAttribute('lang', l);
    document.documentElement.setAttribute('data-fate-lang', l);
    document.title = TITLES[l] || TITLES.ko;
    var md = document.querySelector('meta[name="description"]'); if (md) md.setAttribute('content', DESC[l] || DESC.ko);
    document.querySelectorAll('.flang button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-fl') === l); });
    applyHub();
    if (manual) {
      try { var u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u.toString()); } catch (e) { }
      try { localStorage.setItem('iam_lang', l); } catch (e2) { }
    }
  };

  function stageEl() { return document.getElementById('fStage'); }
  function scrollToStage() {
    var st = stageEl(); if (!st) return;
    /* [2027-01-01] 헤더가 95px로 커져 고정 76px 대신 실제 헤더 높이를 사용 */
    var hd = document.querySelector('header.fhd');
    var off = (hd ? hd.getBoundingClientRect().height : 94) + 2;
    var y = st.getBoundingClientRect().top + window.pageYOffset - off;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  function scrollToHub() { window.scrollTo({ top: 0, behavior: 'smooth' }); }

  window.FatePage = {
    lang: curLang,
    t: function (k) { return tx(k); },
    start: function (view) {
      if (!window.KS) return;
      if (view === 'theory') { window.KS.go('theory'); return; }
      window.KS.begin(view);
    },
    onView: function () {
      var st = stageEl(); if (!st) return;
      st.classList.add('on');
      scrollToStage();
    },
    onClose: function () {
      var st = stageEl(); if (st) st.classList.remove('on');
      scrollToHub();
    },
    goHub: function (e) {
      if (e && e.preventDefault) e.preventDefault();
      var ov = document.getElementById('ksajuOv');
      if (ov && ov.classList.contains('open')) { if (window.KS) window.KS.close(); }
      else scrollToHub();
      return false;
    }
  };

  /* floating ↑ back-to-top button (#54761) — visible after scrolling > 280px
     [2027-01-02] 모바일(≤640px): 부적 다운로드 버튼·본문을 가리지 않도록
       · 위로 스크롤할 때(up) 또는 문서 끝(푸터) 근접 시에만 노출하고, 아래로 내려가는 동안은 숨긴다.
       · 함께 CSS에서 작은 원형(40px · 아이콘만)으로 축소 + 하단 여백 확보 */
  function initTopBtn() {
    var b = document.getElementById('fateTop'); if (!b) return;
    var lastY = window.pageYOffset || 0;
    function upd() {
      var y = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
      var up = y < lastY - 3;                      /* 위로 스크롤 중 */
      var down = y > lastY + 3;                    /* 아래로 스크롤 중 */
      var docH = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      var nearBottom = (y + window.innerHeight) >= (docH - 220);   /* 푸터 근접 */
      var mobile = (window.matchMedia ? window.matchMedia('(max-width: 640px)').matches : window.innerWidth <= 640);
      var show = y > 280;
      if (mobile) show = show && (up || nearBottom);   /* 위로 스크롤 중이거나 푸터(문서 끝) 근접 — 아래로 내려가는 도중에도 끝에 닿으면 보인다 */
      b.classList.toggle('show', !!show);
      lastY = y;
    }
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  function boot() {
    var q = '';
    try { q = new URLSearchParams(location.search).get('lang') || ''; } catch (e) { }
    q = String(q).toLowerCase().slice(0, 2);
    var l = LANGS.indexOf(q) >= 0 ? q : '';
    /* [2027-01-01] ?lang= 이 없으면 Shop(iam_lang)·Trip(trip_lang)에서 고른 언어를 이어받는다 — TH→KO 되돌림 방지 */
    if (!l) {
      try {
        var s = localStorage.getItem('iam_lang') || localStorage.getItem('trip_lang') || '';
        s = String(s).toLowerCase().slice(0, 2);
        if (LANGS.indexOf(s) >= 0) l = s;
      } catch (e1) { }
    }
    if (!l) l = 'ko';
    if (LANGS.indexOf(q) >= 0) { try { localStorage.setItem('iam_lang', q); } catch (e2) { } }
    if (typeof window.setLang === 'function') window.setLang(l, false); else document.documentElement.setAttribute('lang', l);
    initTopBtn();
  }
  if (document.readyState === 'loading') {
    /* run after ksaju.js init() has mounted #ksajuOv and wrapped window.setLang */
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else { setTimeout(boot, 0); }
})();
