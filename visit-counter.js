/*!
 * Regent family — visitor counter (daily + total), ₩0/mo, no PII.
 * Drop-in script, no dependencies. Renders one 12px line at the bottom of the
 * navy/gold footer (footer.fta). Hidden entirely if the RPC is unreachable.
 *
 * Usage (one line, just before </body>):
 *   <script src="/visit-counter.js" data-site="regent" defer></script>
 *
 * data-site (required, or auto-detected from the URL):
 *   regent | iamregent | trip | fate | samyang | goeunshop
 *
 * How it counts
 *   - KST business day: YYYY-MM-DD from UTC+9.
 *   - Once per browser per site per KST day: localStorage['vc_' + site] = day.
 *       first load today → rpc record_visit(p_site_key)  (+1 today, returns today+total)
 *       reload same day  → rpc get_visits(p_site_key)    (read-only, returns today+total)
 *   - Any failure (not deployed yet, offline, blocked) → nothing is shown,
 *     no numbers are invented, nothing is logged to the console.
 *
 * Backend: Supabase project regent-group-mall (see setup.sql in this folder).
 * The key below is the PUBLIC publishable (anon) key — never a service_role key.
 */
(function () {
  'use strict';

  /* ---- config ---------------------------------------------------------- */
  var SB_URL = 'https://wxmvlidpakywksdmodms.supabase.co';
  var SB_KEY = 'sb_publishable_BI1qxGCQrYJuJ047flZxjQ_meTriY8u';
  var SITE_KEYS = { regent: 1, iamregent: 1, trip: 1, fate: 1, samyang: 1, goeunshop: 1 };
  var KST_MS = 9 * 60 * 60 * 1000;
  var TIMEOUT_MS = 8000;
  var TEXT = {
    ko: { today: '오늘', total: '누적' },
    en: { today: 'Today', total: 'Total' },
    th: { today: 'วันนี้', total: 'รวม' }
  };

  if (window.__regentVisitCounter) return;   /* loaded twice → count once */
  window.__regentVisitCounter = true;

  /* ---- which site ------------------------------------------------------ */
  function detectSite() {
    var h = (location.hostname || '').toLowerCase().replace(/^www\./, '');
    var p = location.pathname || '/';
    if (h === 'goeunshop.com') return 'goeunshop';
    if (h === 'samyanglensmallth.com') return 'samyang';
    if (h === 'regentinter.com' || h === 'regentinter.github.io') {
      if (/^\/iamregent\/trip(\/|$)/.test(p)) return 'trip';
      if (/^\/iamregent\/fate(\/|$)/.test(p)) return 'fate';
      if (/^\/iamregent(\/|$)/.test(p)) return 'iamregent';
      if (/^\/samyang-preview(\/|$)/.test(p)) return 'samyang';
      return 'regent';
    }
    return '';
  }

  var self = document.currentScript;
  if (!self) {
    var cands = document.querySelectorAll('script[data-site]');
    self = cands.length ? cands[cands.length - 1] : null;
  }
  var site = self && self.getAttribute ? String(self.getAttribute('data-site') || '').trim().toLowerCase() : '';
  if (!SITE_KEYS[site]) site = detectSite();
  if (!SITE_KEYS[site]) return;

  /* ---- language (follows the site's own switcher live) ------------------ */
  function normLang(v) {
    v = String(v || '').toLowerCase();
    if (v.indexOf('ko') === 0) return 'ko';
    if (v.indexOf('th') === 0) return 'th';
    if (v.indexOf('en') === 0) return 'en';
    return '';
  }
  function pageLang() {
    var el = document.documentElement;
    var l = normLang(el.getAttribute('data-ui-lang')) ||
            normLang(el.getAttribute('data-lang-active')) ||
            normLang(el.getAttribute('lang'));
    if (!l) {
      var m = /(?:^|\s)lang-(ko|en|th)(?:\s|$)/.exec((document.body && document.body.className) || '');
      if (m) l = m[1];
    }
    return l || 'en';
  }

  /* ---- styles (injected once) ------------------------------------------ */
  function injectCss() {
    if (document.getElementById('vc-style')) return;
    var css = '' +
      '.vc-visits{display:block;margin:16px 0 0;padding:14px 0 0;border-top:1px solid rgba(127,127,127,.28);' +
      'font-size:12px;font-weight:500;line-height:1.6;letter-spacing:normal;color:inherit;text-align:left;direction:ltr;word-break:keep-all}' +
      '.vc-visits .vc-dot{display:inline-block;width:7px;height:7px;margin:0 6px 1px 0;border-radius:50%;background:#C59B27;vertical-align:middle}' +
      '.vc-visits .vc-n{font-weight:700;font-variant-numeric:tabular-nums}' +
      'footer.fta .vc-visits{color:#E2E8F0;border-top-color:rgba(255,255,255,.14)}' +
      'footer.fta .vc-visits .vc-n{color:#DBB857}' +
      'footer.fta .vc-visits .vc-dot{background:#C59B27;box-shadow:0 0 0 3px rgba(197,155,39,.22)}';
    var st = document.createElement('style');
    st.id = 'vc-style';
    st.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---- render ---------------------------------------------------------- */
  var lastData = null;
  var langObserver = null;

  function fmt(n) {
    n = Math.max(0, Math.round(Number(n) || 0));
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function numEl(n) {
    var b = document.createElement('b');
    b.className = 'vc-n';
    b.appendChild(document.createTextNode(fmt(n)));
    return b;
  }
  function paint(el, d) {
    var t = TEXT[pageLang()] || TEXT.en;
    while (el.firstChild) el.removeChild(el.firstChild);
    var dot = document.createElement('span');
    dot.className = 'vc-dot';
    dot.setAttribute('aria-hidden', 'true');
    el.appendChild(dot);
    el.appendChild(document.createTextNode(t.today + ' '));
    el.appendChild(numEl(d.today));
    el.appendChild(document.createTextNode(' · ' + t.total + ' '));
    el.appendChild(numEl(d.total));
  }
  function pickHost() {
    return document.querySelector('footer.fta .fta-in') ||
           document.querySelector('footer.fta') ||
           document.querySelector('footer');
  }
  function observeLang() {
    if (langObserver || typeof MutationObserver === 'undefined') return;
    langObserver = new MutationObserver(function () {
      var el = document.getElementById('vc-visits');
      if (el && lastData) paint(el, lastData);
    });
    langObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang', 'data-lang-active', 'data-ui-lang']
    });
    if (document.body) {
      langObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
  }
  function show(d) {
    lastData = d;
    var host = pickHost();
    if (!host) return;                       /* no footer on this page → stay hidden */
    injectCss();
    var el = document.getElementById('vc-visits');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vc-visits';
      el.className = 'vc-visits';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('data-vc', site);
      host.appendChild(el);
    }
    paint(el, d);
    observeLang();
  }

  /* ---- storage (per browser, per site, per KST day) ---------------------- */
  function kstDay() {
    return new Date(Date.now() + KST_MS).toISOString().slice(0, 10);
  }
  function storageGet(k) {
    try { return window.localStorage.getItem(k); } catch (e) { return null; }
  }
  function storageSet(k, v) {
    try { window.localStorage.setItem(k, v); } catch (e) { /* private mode → count still works */ }
  }

  /* ---- Supabase RPC over plain fetch (no supabase-js needed) ------------ */
  function pick(json) {
    var row = Array.isArray(json) ? json[0] : json;
    if (!row || typeof row !== 'object') return null;
    var t = Number(row.today), tot = Number(row.total);
    if (!isFinite(t) || !isFinite(tot)) return null;
    return { today: t, total: tot };
  }
  function rpc(fn, body) {
    if (typeof fetch !== 'function') return Promise.resolve(null);
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, TIMEOUT_MS) : null;
    var opts = {
      method: 'POST',
      headers: {
        'apikey': SB_KEY,
        'Authorization': 'Bearer ' + SB_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store'
    };
    if (ctrl) opts.signal = ctrl.signal;
    var done = function () { if (timer) { clearTimeout(timer); timer = null; } };
    return fetch(SB_URL + '/rest/v1/rpc/' + fn, opts).then(function (res) {
      done();
      if (!res || !res.ok) return null;
      return res.json().then(pick, function () { return null; });
    }).catch(function () {
      done();
      return null;                           /* offline / blocked → stay silent */
    });
  }

  /* ---- go ---------------------------------------------------------------- */
  function boot() {
    var key = 'vc_' + site;
    var day = kstDay();
    var countedToday = storageGet(key) === day;
    var p;
    if (countedToday) {
      p = rpc('get_visits', { p_site_key: site });
    } else {
      p = rpc('record_visit', { p_site_key: site }).then(function (d) {
        if (d) storageSet(key, day);
        return d;
      });
    }
    p.then(function (d) {
      if (!d) return;                        /* RPC not live / failed → hidden */
      try { show(d); } catch (e) { /* never break the page */ }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
