/* ==========================================================================
   iamregent · K-Saju & Daily Fortune (무료 K-사주 · 오늘의 운세)
   LIVE build 2026-12-31 (v2) · pure client-side JS · no server calls · no storage of birth data
   Engine: KASI 24 solar-term ingress times (KST) + Julian Day (60 cycle) + KARI lunar table
   ========================================================================== */
(function () {
  'use strict';

  var D = window.KS_DATA || {};
  var TXT = window.KS_TEXT || {};
  var STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCHS = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];            /* wood fire earth metal water */
  var BRANCH_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var ELK = ['wood', 'fire', 'earth', 'metal', 'water'];
  var EL_COLOR = ['#22A06B', '#E5484D', '#D39A1E', '#7C8798', '#3B6DFC'];
  var MENU = [
    { k: 'total', ic: '☯️', g: 1 }, { k: 'newyear', ic: '🐑', g: 1 }, { k: 'month', ic: '📅', g: 1 }, { k: 'wealth', ic: '💰', g: 1 },
    { k: 'today', ic: '🌤️', g: 2 }, { k: 'week', ic: '🗓️', g: 2 }, { k: 'tarot', ic: '🃏', g: 2 }, { k: 'lucky', ic: '🍀', g: 2 },
    { k: 'compat', ic: '💞', g: 3 }, { k: 'match', ic: '💘', g: 3 }
  ];
  var GROUPS = [{ n: 1, k: 'g1' }, { n: 2, k: 'g2' }, { n: 3, k: 'g3' }];
  var CATS = ['money', 'biz', 'social', 'family', 'health', 'timing'];
  var STATES = ['stuck', 'restart', 'people', 'future'];
  var QS = ['why', 'when', 'how'];
  var YU = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];            /* 六合 partner branch */
  var SAM = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];    /* 三合 groups */
  var HOUR_CHECK_KEY = {};

  /* ---------------- v2: Digital Talisman data (original vector/canvas art) ---------------- */
  var WISHES = [
    { k: 'wealth' }, { k: 'all' }, { k: 'pass' }, { k: 'health' }, { k: 'harmony' }, { k: 'ward' }
  ];
  var WISH_HANJA = { wealth: '財數大吉符', all: '萬事大吉符', pass: '合格符', health: '無病健康符', harmony: '夫婦和合符', ward: '三災消滅符' };
  var EL_HANJA = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
  /* Thai ทักษา 8-day colour rule (traditional): lucky colours (ศรี · เดช · บริวาร · มนตรี) and กาลกิณี colour to avoid */
  var THAI_TAKSA = {
    0: { lucky: ['green', 'pink', 'red', 'grey'], avoid: 'blue' },     /* Sunday */
    1: { lucky: ['purple', 'green', 'yellow', 'blue'], avoid: 'red' },  /* Monday */
    2: { lucky: ['orange', 'purple', 'pink', 'red'], avoid: 'yellow' }, /* Tuesday */
    3: { lucky: ['grey', 'orange', 'green', 'yellow'], avoid: 'pink' }, /* Wednesday day */
    4: { lucky: ['red', 'blue', 'orange', 'green'], avoid: 'purple' },   /* Thursday */
    5: { lucky: ['pink', 'yellow', 'blue', 'orange'], avoid: 'grey' },  /* Friday */
    6: { lucky: ['blue', 'grey', 'purple', 'pink'], avoid: 'green' },   /* Saturday */
    7: { lucky: ['yellow', 'red', 'grey', 'purple'], avoid: 'orange' }  /* Wednesday night = Rahu */
  };
  var THAI_DAY_COLORS = {
    red:    { sw: '#D32F2F', c1: '#3A0F14', c2: '#7A1C28', gold: '#F3D9A4' },
    yellow: { sw: '#E0A100', c1: '#3A2A05', c2: '#7E5C12', gold: '#F8E6B0' },
    pink:   { sw: '#E0559B', c1: '#40132E', c2: '#7A2757', gold: '#F6DCE8' },
    green:  { sw: '#1F8A5B', c1: '#0B2E24', c2: '#14513C', gold: '#D9EBD3' },
    grey:   { sw: '#6B7280', c1: '#1C2029', c2: '#3A4150', gold: '#E3E6EC' },
    orange: { sw: '#E07B1A', c1: '#3A1F08', c2: '#7A4310', gold: '#F6DFC0' },
    blue:   { sw: '#2563EB', c1: '#0B1F45', c2: '#16387A', gold: '#D8E4F7' },
    purple: { sw: '#6D3FC0', c1: '#241040', c2: '#44207A', gold: '#E4D8F5' }
  };
  var BASE_PALETTES = [
    { id: 'navy', color: 'blue', hex: '#16387A' },
    { id: 'jade', color: 'green', hex: '#14513C' },
    { id: 'rose', color: 'pink', hex: '#7A2757' },
    { id: 'amber', color: 'orange', hex: '#7A4310' },
    { id: 'indigo', color: 'purple', hex: '#44207A' }
  ];
  var CLOVER_SRC = './img/fate-clover-180.png';
  var cloverImg = null;

  /* ---------------- state ---------------- */
  var S = {
    view: 'hub', pending: null, formError: '', compatError: '', toast: '', wstep: 1, formReturn: '',
    form: emptyForm(), profile: null,
    tarotPick: null, tarotDate: '',
    exOpen: false, exTab: 1,
    partner: emptyForm(), compat: null,
    qa: { q: '', intent: '', done: false, draft: '' },
    ta: { wish: 'wealth', style: 'classic', showName: false, showDate: false, name: '', pal: '' }
  };
  function emptyForm() { return { cal: 'solar', y: '', m: '', d: '', leap: false, hour: '', gender: '', cat: '', hsub: 'self', st: '', q: '', note: '' }; }

  /* ---------------- text helpers ---------------- */
  function lang() { var l = document.documentElement.getAttribute('lang'); return (l === 'ko' || l === 'en' || l === 'th') ? l : 'ko'; }
  function t(key, vars) {
    var d = TXT[lang()] || TXT.ko || {};
    var s = d[key];
    if (s === undefined) s = (TXT.ko || {})[key];
    if (s === undefined) s = key;
    if (!vars) return s;
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
  }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function byId(id) { return document.getElementById(id); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------- calendar / engine ---------------- */
  function jdn(y, m, d) { var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; }
  function jdnToYMD(j) { var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4), d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153); return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 }; }
  function daysInYM(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function addDays(y, m, d, n) { var v = jdnToYMD(jdn(y, m, d) + n); return v; }
  function wdIdx(y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
  function dateKey(y, m, d) { return y + '-' + p2(m) + '-' + p2(d); }
  function todayBkk() {
    try {
      var s = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      var a = s.split('-'); return { y: +a[0], m: +a[1], d: +a[2] };
    } catch (e) { var n = new Date(); return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() }; }
  }
  function hash(str) { var h = 2166136261; str = String(str); for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }

  function gen(x) { return (x + 1) % 5; }         /* x 生 (x+1) */
  function ctrl(x) { return (x + 2) % 5; }        /* x 剋 (x+2) */
  function genInv(x) { return (x + 4) % 5; }      /* element that 生 x */
  function relOf(dm, other) {
    if (dm === other) return 'same';
    if (gen(dm) === other) return 'output';
    if (gen(other) === dm) return 'resource';
    if (ctrl(dm) === other) return 'wealth';
    return 'pressure';
  }
  function ganjiWord(s, b) { return lang() === 'ko' ? (t('st.' + s).charAt(0) + t('br.' + b).charAt(0)) : (STEMS[s] + BRANCHS[b]); }
  function ganjiDay(idx) { return STEMS[idx % 10] + BRANCHS[idx % 12]; }

  /* KASI 24-term ingress: order per year = 소한, 입춘, 경칩, 청명, 입하, 망종, 소서, 입추, 백로, 한로, 입동, 대설 (month branch = (k+1)%12) */
  function termMs(y, k) {
    if (y < D.TERMS_Y0 || y > D.TERMS_Y0 + D.TERMS.length - 1) return null;
    var s = D.TERMS[y - D.TERMS_Y0].substr(k * 8, 8);
    var mo = +s.substr(0, 2), dd = +s.substr(2, 2), hh = +s.substr(4, 2), mi = +s.substr(6, 2);
    if (hh === 24) { hh = 0; mi = 0; }
    return Date.UTC(y, mo - 1, dd, hh, mi);
  }
  var LUN = (D.LUNAR || []).join('');
  function lunarInfo(y) { var i = (y - D.LUNAR_Y0) * 9; if (i < 0 || i + 9 > LUN.length) return null; var s = LUN.substr(i, 9); return { mm: +s.substr(0, 2), dd: +s.substr(2, 2), leap: parseInt(s.substr(4, 1), 16), mask: parseInt(s.substr(5, 3), 16), leapBig: +s.substr(8, 1) }; }
  function lmdays(info, m) { return ((info.mask >> (12 - m)) & 1) ? 30 : 29; }
  function lunarToSolar(y, m, d, leap) {
    var info = lunarInfo(y); if (!info) return { err: 'range' };
    if (leap && info.leap !== m) return { err: 'lunar' };
    var lim = leap ? (info.leapBig ? 30 : 29) : lmdays(info, m);
    if (d < 1 || d > lim) return { err: 'lunar' };
    var off = 0;
    for (var i = 1; i < m; i++) { off += lmdays(info, i); if (info.leap === i) off += (info.leapBig ? 30 : 29); }
    if (leap) off += lmdays(info, m);
    off += d - 1;
    var v = jdnToYMD(jdn(y, info.mm, info.dd) + off);
    v.leap = !!leap; return v;
  }

  function computePillars(sy, sm, sd, hour, gender, cal, focus) {
    if (sy < 1925 || sy > 2100) return { error: 'range' };
    var bms = Date.UTC(sy, sm - 1, sd, hour === null || hour === undefined ? 12 : hour, 0);
    var ic = termMs(sy, 1);
    var sajuYear = (ic !== null && bms < ic) ? sy - 1 : sy;
    var yi = (((sajuYear - 1984) % 60) + 60) % 60;
    var yp = { stem: yi % 10, branch: yi % 12 };

    var mBranch = -1;
    var prev = termMs(sy - 1, 11);
    if (prev !== null && prev <= bms) mBranch = 0;  /* 대설 → 子 */
    for (var k = 0; k < 12; k++) { var tk = termMs(sy, k); if (tk !== null && tk <= bms) mBranch = (k + 1) % 12; else break; }
    if (mBranch < 0) mBranch = 0;
    var mBase = (((yp.stem % 5) * 2) + 2) % 10;
    var mStem = (mBase + ((mBranch - 2 + 12) % 12)) % 10;
    var mp = { stem: mStem, branch: mBranch };

    var ey = sy, em = sm, ed = sd;
    if (hour === 23) { var nx = addDays(sy, sm, sd, 1); ey = nx.y; em = nx.m; ed = nx.d; }  /* late Rat hour (23:xx, 야자시) = next day's day pillar; 12-shijin UI maps 자시 to hour 0 of the entered date */
    var di = (((jdn(ey, em, ed) + 49) % 60) + 60) % 60;
    var dp = { stem: di % 10, branch: di % 12 };

    var hp = null;
    if (hour !== null && hour !== undefined) {
      var hb = Math.floor(((hour + 1) % 24) / 2);
      var hs = ((dp.stem % 5) * 2 + hb) % 10;
      hp = { stem: hs, branch: hb };
    }

    var chars = [yp.stem, yp.branch, mp.stem, mp.branch, dp.stem, dp.branch];
    if (hp) chars.push(hp.stem, hp.branch);
    var counts = [0, 0, 0, 0, 0];
    for (var i = 0; i < chars.length; i++) { var idx = chars[i]; if (i % 2 === 0) counts[STEM_EL[idx]]++; else counts[BRANCH_EL[idx]]++; }
    var total = chars.length;
    var dmEl = STEM_EL[dp.stem];
    var strong = 0; for (i = 1; i < 5; i++) if (counts[i] > counts[strong]) strong = i;
    var pref = [dmEl, genInv(dmEl)]; for (i = 0; i < 5; i++) if (pref.indexOf(i) < 0) pref.push(i);
    var weak = pref[0]; for (i = 1; i < 5; i++) { var e = pref[i]; if (counts[e] < counts[weak]) weak = e; }

    return {
      sy: sy, sm: sm, sd: sd, hour: hour === undefined ? null : hour, hourKnown: hour !== null && hour !== undefined,
      gender: gender || 'male', cal: cal || 'solar', by: sy, bm: sm, bd: sd,
      yp: yp, mp: mp, dp: dp, hp: hp, dayIdx: di, dmEl: dmEl, nchars: total,
      counts: counts, strong: strong, weak: weak, sajuYear: sajuYear, focus: focus || emptyForm()
    };
  }

  function ganjiStr(P) { return [P.yp, P.mp, P.dp, P.hp].map(function (p) { return p ? (STEMS[p.stem] + BRANCHS[p.branch]) : '—'; }).join(' '); }
  function dayIdxOf(y, m, d) { return (((jdn(y, m, d) + 49) % 60) + 60) % 60; }
  function pyp(P) { return { y: P.yp.stem, m: P.mp.stem }; }

  /* ---------------- derived readings ---------------- */
  function scoreDay(P, idx, seed) {
    var sEl = STEM_EL[idx % 10], bEl = BRANCH_EL[idx % 12];
    var r1 = relOf(P.dmEl, sEl), r2 = relOf(P.dmEl, bEl);
    var bs = { resource: 22, output: 16, same: 11, wealth: 15, pressure: -10 };
    var bb = { resource: 10, output: 7, same: 5, wealth: 6, pressure: -9 };
    var v = (hash(seed + '|' + P.dayIdx + '|' + idx) % 5) - 2;
    return { idx: idx, score: clamp(58 + bs[r1] + bb[r2] + v, 44, 96), rel: r1, rel2: r2 };
  }

  function todayInfo(P) {
    var td = todayBkk(); var idx = dayIdxOf(td.y, td.m, td.d);
    var r = scoreDay(P, idx, 'td' + dateKey(td.y, td.m, td.d));
    r.date = td;
    r.luckyEl = (hash('lk' + dateKey(td.y, td.m, td.d) + P.dayIdx) % 3 === 0) ? P.dmEl : genInv(P.dmEl);
    return r;
  }
  function weekInfo(P) {
    var td = todayBkk(); var rows = []; var sum = 0;
    for (var i = 0; i < 7; i++) {
      var dt = addDays(td.y, td.m, td.d, i); var idx = dayIdxOf(dt.y, dt.m, dt.d);
      var r = scoreDay(P, idx, 'wk' + dateKey(dt.y, dt.m, dt.d)); r.date = dt; r.wd = wdIdx(dt.y, dt.m, dt.d); r.i = i;
      rows.push(r); sum += r.score;
    }
    var avg = Math.round(sum / 7);
    var best = rows[0], worst = rows[0];
    for (i = 1; i < 7; i++) { if (rows[i].score > best.score) best = rows[i]; if (rows[i].score < worst.score) worst = rows[i]; }
    return { rows: rows, avg: avg, best: best, worst: worst, td: td };
  }

  function monthInfo(P) {
    var td = todayBkk();
    var cur = computePillars(td.y, td.m, td.d, 12, P.gender, 'solar', null);
    var rel = relOf(P.dmEl, BRANCH_EL[cur.mp.branch]);
    var add = { resource: 22, output: 15, wealth: 17, same: 10, pressure: -4 }[rel];
    var score = clamp(60 + add + (hash('mo' + P.dayIdx + cur.mp.stem + cur.mp.branch) % 7) - 3, 48, 95);
    var days = daysInYM(td.y, td.m);
    var good = [], care = [];
    function scan(from, to) {
      for (var d = from; d <= to; d++) {
        var idx = dayIdxOf(td.y, td.m, d); var r = relOf(P.dmEl, STEM_EL[idx % 10]);
        var o = { d: d, idx: idx, wd: wdIdx(td.y, td.m, d) };
        if (r === 'resource' || r === 'output') good.push(o); else if (r === 'pressure') care.push(o);
      }
    }
    scan(td.d, days); if (good.length < 2) scan(1, td.d - 1); if (care.length < 2) scan(1, td.d - 1);
    good.sort(function (a, b) { return a.d - b.d; }); care.sort(function (a, b) { return a.d - b.d; });
    return { y: td.y, m: td.m, mp: cur.mp, rel: rel, score: score, good: good.slice(0, 3), care: care.slice(0, 2), td: td };
  }

  function wealthInfo(P) {
    var wEl = ctrl(P.dmEl);
    var n = P.counts[wEl];
    var score = clamp(52 + n * 11 + (hash('w' + P.dayIdx) % 7) - 3, 40, 96);
    var lvl = score < 62 ? 0 : score < 74 ? 1 : score < 86 ? 2 : 3;
    return { el: wEl, n: n, score: score, lvl: lvl };
  }

  var NY_BASE = {
    0: { wealth: [84, 'wealth'], love: [78, 'output'], work: [86, 'output'], health: [72, 'output'] },
    1: { wealth: [68, 'output'], love: [80, 'same'], work: [76, 'output'], health: [62, 'output'] },
    2: { wealth: [74, 'same'], love: [76, 'resource'], work: [80, 'resource'], health: [82, 'same'] },
    3: { wealth: [72, 'resource'], love: [66, 'pressure'], work: [85, 'pressure'], health: [64, 'resource'] },
    4: { wealth: [83, 'wealth'], love: [73, 'wealth'], work: [70, 'pressure'], health: [66, 'pressure'] }
  };
  function ny2027(P) {
    var tbl = NY_BASE[P.dmEl], areas = ['wealth', 'love', 'work', 'health'], out = {}, sum = 0;
    var names = { wealth: 'wealth', love: 'love', work: 'work', health: 'health' };
    for (var i = 0; i < 4; i++) {
      var a = areas[i], b = tbl[a], rel = b[1];
      var sc = clamp(b[0] + (hash('ny' + P.dayIdx + a) % 9) - 4, 52, 96);
      out[a] = { score: sc, rel: rel }; sum += sc;
    }
    var tot = Math.round(sum / 4);
    return { total: tot, areas: out, head: t('ny.head.' + ELK[P.dmEl]), para: t('ny.para.' + ELK[P.dmEl]) };
  }

  function monthBranch2027(m) {
    var p = computePillars(2027, m, 15, 12, 'male', 'solar', null);
    return p.mp.branch;
  }
  function timing2027(P) {
    var list = [];
    for (var m = 1; m <= 12; m++) {
      var b = monthBranch2027(m);
      var rel = relOf(P.dmEl, BRANCH_EL[b]);
      var sc = { resource: 2, output: 2, same: 1, wealth: 1, pressure: -2 }[rel];
      list.push({ m: m, rel: rel, sc: sc });
    }
    var open = list.filter(function (x) { return x.sc >= 2; }).map(function (x) { return x.m; });
    var care = list.filter(function (x) { return x.sc <= -2; }).map(function (x) { return x.m; });
    if (!open.length) { var mx = list.slice().sort(function (a, b) { return b.sc - a.sc; })[0]; open = [mx.m]; }
    if (!care.length) { var mn = list.slice().sort(function (a, b) { return a.sc - b.sc; })[0]; care = [mn.m]; }
    function fmt(arr) { return arr.map(function (m) { return lang() === 'ko' ? (m + '월') : t('mon.' + m); }).join(lang() === 'th' ? ' · ' : ', '); }
    return {
      list: list, open: open, care: care,
      openStr: fmt(open), careStr: fmt(care),
      firstStr: lang() === 'ko' ? (open[0] + '월') : t('mon.' + open[0]),
      firstNum: open[0]
    };
  }

  function idealZodiac(P) {
    var b = P.yp.branch; var arr = [YU[b]];
    for (var g = 0; g < SAM.length; g++) if (SAM[g].indexOf(b) !== -1) { SAM[g].forEach(function (x) { if (x !== b && arr.indexOf(x) < 0) arr.push(x); }); }
    return arr.map(function (x) { return t('zod.' + x); }).join(' · ');
  }

  function compatInfo(PA, PB) {
    var rel = relOf(PA.dmEl, PB.dmEl);
    var base = { output: 80, resource: 80, same: 72, wealth: 68, pressure: 60 }[rel];
    var a = PA.yp.branch, b = PB.yp.branch;
    var type = branchRel(a, b);
    var bonus = { yu: 10, sam: 8, chung: -12, hyung: -6, hae: -4, same: 3, plain: 0 }[type];
    var v = (hash('cp' + PA.dayIdx + '-' + PB.dayIdx) % 9) - 4;
    var score = clamp(base + bonus + v, 42, 96);
    var band = score < 60 ? 0 : score < 72 ? 1 : score < 84 ? 2 : 3;
    return { score: score, band: band, rel: rel, branch: type, dmPair: [PA, PB] };
  }
  function branchRel(a, b) {
    if (a === b) return ([4, 6, 9, 11].indexOf(a) !== -1) ? 'hyung' : 'same';
    if (YU[a] === b) return 'yu';
    if ((a + 6) % 12 === b) return 'chung';
    for (var g = 0; g < SAM.length; g++) if (SAM[g].indexOf(a) !== -1 && SAM[g].indexOf(b) !== -1) return 'sam';
    if (hyung(a, b)) return 'hyung';
    if (hae(a, b)) return 'hae';
    return 'plain';
  }
  function hyung(a, b) {
    var g1 = [2, 5, 8], g2 = [1, 7, 10];
    if (g1.indexOf(a) !== -1 && g1.indexOf(b) !== -1) return true;
    if (g2.indexOf(a) !== -1 && g2.indexOf(b) !== -1) return true;
    if ((a === 0 && b === 3) || (a === 3 && b === 0)) return true;
    return false;
  }
  function hae(a, b) { var pairs = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]]; for (var i = 0; i < pairs.length; i++) { if ((pairs[i][0] === a && pairs[i][1] === b) || (pairs[i][1] === a && pairs[i][0] === b)) return true; } return false; }

  function tarotDeck(P, dk, dayIdx) {
    var rng = mulberry32(hash('tarot|' + dk + '|' + dayIdx));
    var deck = []; for (var i = 0; i < 22; i++) deck.push(i);
    for (i = 21; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp; }
    var out = [];
    for (i = 0; i < 3; i++) out.push({ card: deck[i], rev: (hash('rev|' + dk + '|' + dayIdx + '|' + i) % 100) < 35 });
    return out;
  }
  function luckyNums(P, dk, dayIdx) {
    var rng = mulberry32(hash('lucky|' + dk + '|' + P.dayIdx));
    var pool = []; for (var i = 1; i <= 45; i++) pool.push(i);
    for (i = pool.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    var nums = pool.slice(0, 6).sort(function (a, b) { return a - b; });
    return { nums: nums, bonus: pool[6] };
  }

  function detectIntent(text) {
    var s = String(text || '').toLowerCase();
    function has(arr) { for (var i = 0; i < arr.length; i++) if (s.indexOf(arr[i]) !== -1) return true; return false; }
    if (has(['주의', '조심', '제일 위험', '어느 달', '어떤 달', '어느달', 'worst month', 'careful month', 'which month', 'risky month', 'เดือนไหน', 'เดือนระวัง', 'ระวังที่สุด', 'เดือนใด'])) return 'careMonth';
    /* v2: clear romance words win over the generic friend keyword (e.g. 남자친구 / boyfriend) */
    if (has(['남자친구', '여자친구', '남친', '여친', '애인', '썸', '연애', '결혼', '짝사랑', '이 사람', '그 사람', '계속 갈', 'boyfriend', 'girlfriend', 'dating', 'marry', 'relationship', 'คบต่อ', 'คนนี้', 'ความรัก', 'เนื้อคู่', 'แฟน'])) return 'love';
    if (has(['동업', '파트너', '합작', 'joint', 'partner', 'cofound', 'หุ้นส่วน', 'ร่วมทุน', 'ร่วมหุ้น'])) return 'partner';
    /* v2: friend (친구·배신) — placed right after partner, before job/love/family */
    if (has(['친구', '배신', '뒤통수', '뒷담', '인간관계', '사람 때문', '동료', '의리', '손절', '왕따', 'friend', 'betray', 'backstab', 'gossip', 'toxic', 'colleague', 'trust', 'cutoff', 'drama', 'fake', 'เพื่อน', 'หักหลัง', 'นินทา', 'แทงข้างหลัง', 'คนรอบข้าง', 'ตัดขาด', 'เพื่อนร่วมงาน', 'ไว้ใจ', 'ความสัมพันธ์', 'คนท็อกซิก'])) return 'friend';
    if (has(['이직', '퇴사', '새 출발', '새출발', '취업', '면접', '새로 시작', 'new job', 'change job', 'quit', 'new start', 'interview', 'resign', 'เปลี่ยนงาน', 'ลาออก', 'งานใหม่', 'เริ่มใหม่', 'สมัครงาน'])) return 'job';
    if (has(['이사', 'move house', 'moving', 'relocat', 'ย้าย'])) return 'move';
    if (has(['시험', '자격', '공부', '성적', 'exam', 'study', 'test', 'สอบ', 'เรียน'])) return 'exam';
    if (has(['사업', '장사', '창업', '가게', '개업', '오픈', 'business', 'shop', 'store', 'startup', 'launch', 'ธุรกิจ', 'ร้าน', 'เปิดร้าน', 'ค้าขาย'])) return 'biz';
    if (has(['돈', '재물', '모으', '저축', '투자', '수입', '월급', 'money', 'save', 'saving', 'invest', 'income', 'cash', 'satang', 'เงิน', 'ออม', 'ลงทุน', 'รายได้'])) return 'money';
    if (has(['이 사람', '그 사람', '계속 갈', '연애', '썸', '남친', '여친', '짝사랑', '결혼', 'this person', 'stay with', 'relationship', 'love', 'dating', 'marry', 'boyfriend', 'girlfriend', 'คบต่อ', 'คนนี้', 'ความรัก', 'เนื้อคู่', 'แฟน'])) return 'love';
    if (has(['건강', '아프', '병원', '컨디션', 'health', 'sick', 'ill', 'doctor', 'hospital', 'สุขภาพ', 'ป่วย', 'ไม่สบาย'])) return 'health';
    if (has(['가족', '부모', '엄마', '아빠', '형제', '자매', '아이', '자녀', 'family', 'parents', 'mother', 'father', 'child', 'ครอบครัว', 'พ่อแม่', 'ลูก'])) return 'family';
    if (has(['언제', '시기', '타이밍', '때가', '몇 월', '몇월', 'when', 'timing', 'which month', 'best time', 'เมื่อไร', 'เมื่อไหร่', 'จังหวะ', 'เดือนไหน'])) return 'timing';
    return 'general';
  }

  /* ---------------- localized date helpers ---------------- */
  function wdName(i) { return t('wd.' + i) + t('wdSuf'); }
  function monShort(m) { return lang() === 'th' ? t('mon.' + m) : m; }
  function fmtDate(y, m, d) {
    var l = lang();
    if (l === 'ko') return y + '.' + p2(m) + '.' + p2(d);
    if (l === 'en') return t('mon.' + m).slice(0, 3) + ' ' + d + ', ' + y;
    return d + ' ' + t('mon.' + m) + ' ' + y;
  }
  function fmtDateRange(y1, m1, d1, y2, m2, d2) {
    var l = lang();
    if (l === 'ko') return p2(m1) + '.' + d1 + ' ~ ' + p2(m2) + '.' + d2;
    if (l === 'en') return t('mon.' + m1).slice(0, 3) + ' ' + d1 + ' – ' + t('mon.' + m2).slice(0, 3) + ' ' + d2;
    return d1 + ' ' + t('mon.' + m1) + ' – ' + d2 + ' ' + t('mon.' + m2);
  }
  function shortDM(m, d) { return lang() === 'ko' ? (p2(m) + '.' + d) : lang() === 'en' ? (m + '/' + d) : (d + ' ' + t('mon.' + m)); }
  /* 12 shijin (30-min Korean standard) — labels come from hbr.0..11; option values are the representative hour 0,2,...,22 */
  function hourLabel(h) { var b = Math.floor(((h + 1) % 24) / 2); return t('hbr.' + b); }

  /* ======================================================================
     VIEW RENDERERS
     ====================================================================== */
  function panelHead() {
    var l = lang(); var codes = { ko: 'KR', en: 'EN', th: 'TH' };
    return '<header class="ks-head"><div class="ks-head-l"><span class="ks-logo" aria-hidden="true"><img class="ks-logo-img" src="./img/fate-clover.png" alt="" width="30" height="30" decoding="async"></span><div><strong id="ksTitle">' + esc(t('p.title')) + '</strong><span class="ks-head-sub">' + esc(t('p.sub')) + '</span></div></div>'
      + '<div class="ks-head-r"><div class="ks-lang" role="group" aria-label="Language">'
      + ['ko', 'en', 'th'].map(function (x) { return '<button type="button" class="' + (x === l ? 'on' : '') + '" onclick="KS.setLang(\'' + x + '\')">' + codes[x] + '</button>'; }).join('')
      + '</div><button class="ks-x" type="button" onclick="KS.close()" aria-label="' + esc(t('p.close')) + '">✕</button></div></header>';
  }
  function panelFoot() { return '<footer class="ks-foot"><p class="ks-privacy">' + esc(t('p.privacy')) + '</p><p class="ks-disclaimer">' + esc(t('p.disclaimer')) + '</p></footer>'; }

  function focusLabel(f) {
    if (f.cat === 'health') return '🏥 ' + t(f.hsub === 'family' ? 'cf.hfam' : 'cf.hsel');
    return t('cf.' + f.cat);
  }

  function profChip(P) {
    var f = P.focus || {};
    var h = '<div class="ks-prof"><span class="ks-prof-av" aria-hidden="true"><b>' + STEMS[P.dp.stem] + '</b><small>' + esc(t('total.dmTag')) + '</small></span><div class="ks-prof-tx">';
    h += '<strong>' + esc(fmtDate(P.by, P.bm, P.bd)) + ' (' + esc(t('cal.' + P.cal)) + ')' + (P.hourKnown ? ' · ' + esc(hourLabel(P.hour)) : '') + ' · ' + esc(t('gen.' + P.gender)) + '</strong>';
    h += '<span>' + esc(ganjiStr(P)) + ' · ' + esc(t('zod.' + P.yp.branch)) + ' · ' + esc(t('st.' + P.dp.stem)) + ' ' + esc(t('stemTitle.' + P.dp.stem)) + '</span>';
    if (f.cat) h += '<span class="ks-focus-chip">' + esc(focusLabel(f)) + '</span>';
    h += '</div><button class="ks-ghost" type="button" onclick="KS.openForm()">' + esc(t('p.edit')) + '</button></div>';
    return h;
  }

  function vHub() {
    var P = S.profile, h = '<div class="ks-hub">';
    if (P) { h += profChip(P); h += '<p class="ks-hubhi">' + esc(t('hub.hi')) + '</p>'; }
    else h += '<div class="ks-prof ks-prof-empty"><span class="ks-prof-av" style="background:linear-gradient(150deg,#FDC121,#FFD968);color:#5C4200" aria-hidden="true"><b>?</b></span><div class="ks-prof-tx"><strong>' + esc(t('hub.noProfile')) + '</strong><span>' + esc(t('hub.hi')) + '</span></div><button class="ks-ghost" type="button" onclick="KS.openForm()">' + esc(t('hub.setProfile')) + '</button></div>';
    h += '<h2 class="ks-h2" style="margin:2px 2px 10px">' + esc(t('hub.greeting')) + '</h2>';
    h += '<div class="ks-groups">';
    GROUPS.forEach(function (g) {
      h += '<section class="ks-group"><div class="ks-ghead"><span class="ks-gnum">0' + g.n + '</span><div><h3>' + esc(t(g.k + '.name')) + '</h3><p>' + esc(t(g.k + '.sub')) + '</p></div></div><div class="ks-grid">';
      MENU.filter(function (m) { return m.g === g.n; }).forEach(function (m) {
        h += '<button class="ks-menu" type="button" onclick="KS.openMenu(\'' + m.k + '\')"><span class="ks-mico" aria-hidden="true">' + m.ic + '</span><span class="ks-mtxt"><b>' + esc(t('m.' + m.k + '.t')) + '</b><small>' + esc(t('m.' + m.k + '.d')) + '</small></span><span class="ks-marrow" aria-hidden="true">→</span></button>';
      });
      h += '</div></section>';
    });
    h += '</div>';
    h += '<button class="ks-ta-hub" type="button" onclick="KS.openMenu(\'talisman\')"><span class="ks-ta-hub-ic" aria-hidden="true">🍀</span><span class="ks-ta-hub-tx"><span class="ks-ta-hub-kick">' + esc(t('ta.hubKick')) + '</span><b>' + esc(t('ta.hubT')) + '</b><small>' + esc(t('ta.hubD')) + '</small></span><span class="ks-ta-hub-btn">' + esc(t('ta.hubBtn')) + '</span></button>';
    h += explainer();
    h += '<a class="ks-triplink" href="https://regentinter.com/iamregent/trip/" target="_blank" rel="noopener"><span aria-hidden="true">🗺️</span> ' + esc(t('ex.trip').replace('🗺️ ', '')) + '</a>';
    h += '</div>';
    return h;
  }

  function explainer() {
    var h = '<div class="ks-explain" id="ksExplain">';
    h += '<button type="button" class="ks-ex-sum" aria-expanded="' + (S.exOpen ? 'true' : 'false') + '" onclick="KS.toggleEx()"><span>📖 ' + esc(t('ex.title')) + '</span><i class="ks-ex-chev' + (S.exOpen ? ' on' : '') + '" aria-hidden="true">▾</i></button>';
    if (S.exOpen) {
      h += '<div class="ks-exbody">';
      h += '<div class="ks-extabs" role="tablist">';
      [[1, 'ex.tab1'], [2, 'ex.tab2'], [3, 'ex.tab3']].forEach(function (p) {
        h += '<button type="button" role="tab" class="ks-extab' + (S.exTab === p[0] ? ' on' : '') + '" aria-selected="' + (S.exTab === p[0] ? 'true' : 'false') + '" onclick="KS.exTab(' + p[0] + ')">' + esc(t(p[1])) + '</button>';
      });
      h += '</div>';
      if (S.exTab === 1) {
        h += '<p>' + esc(t('ex.lead')) + '</p>';
        [1, 2, 3, 4].forEach(function (n) { h += '<div class="ks-exstep"><span class="n">0' + n + '</span><div><b>' + esc(t('ex.s' + n + 't')) + '</b><span>' + esc(t('ex.s' + n + 'd')) + '</span></div></div>'; });
        h += '<p class="ks-exuse">' + esc(t('ex.use')) + '</p><p class="ks-exclose">' + esc(t('ex.close')) + '</p>';
      } else if (S.exTab === 2) {
        /* Official notice (th-en-kr-notice.md): background → sinjeom vs saju → three pillars → disclaimer */
        h += '<p class="ks-exsub">' + esc(t('ex.noticeBgT')) + '</p>';
        h += '<p>' + esc(t('ex.bg')) + '</p>';
        h += '<div class="ks-exstep"><span class="n">神</span><div><b>' + esc(t('ex.sinT')) + '</b><span>' + esc(t('ex.sinD')) + '</span></div></div>';
        h += '<div class="ks-exstep"><span class="n">✦</span><div><b>' + esc(t('ex.sinHowT')) + '</b><span>' + esc(t('ex.sinHowD')) + '</span></div></div>';
        h += '<div class="ks-exstep"><span class="n">⌘</span><div><b>' + esc(t('ex.sinTypeT')) + '</b><span>' + esc(t('ex.sinTypeD')) + '</span></div></div>';
        h += '<div class="ks-exstep"><span class="n">八</span><div><b>' + esc(t('ex.sajuT')) + '</b><span>' + esc(t('ex.sajuD')) + '</span></div></div>';
        h += '<div class="ks-extri"><b>' + esc(t('ex.triT')) + '</b><span>' + esc(t('ex.triD')) + '</span></div>';
        h += '<div class="ks-cmp"><b class="ks-cmp-t">' + esc(t('ex.cmpT')) + '</b><div class="ks-cmp-col"><i class="ks-cmp-badge a">' + esc(t('ex.cmpAT')) + '</i><p>' + esc(t('ex.cmpAD')) + '</p></div><div class="ks-cmp-col"><i class="ks-cmp-badge b">' + esc(t('ex.cmpBT')) + '</i><p>' + esc(t('ex.cmpBD')) + '</p></div></div>';
        h += '<p class="ks-exsub">' + esc(t('ex.warnT')) + '</p>';
        h += '<p class="ks-exclose">' + esc(t('ex.noticeEnd')) + '</p>';
      } else {
        /* Theory tab (saju-5step-theory.md) */
        h += '<p>' + esc(t('ex.tyLead')) + '</p>';
        h += '<div class="ks-exstep"><span class="n">易</span><div><b>' + esc(t('ex.ty1t')) + '</b><span>' + esc(t('ex.ty1d')) + '</span></div></div>';
        h += '<div class="ks-exstep"><span class="n">命</span><div><b>' + esc(t('ex.ty2t')) + '</b><span>' + esc(t('ex.ty2d')) + '</span></div></div>';
        h += '<div class="ks-exquote">' + esc(t('ex.tyKey')) + '</div>';
        h += '<p class="ks-exsub">' + esc(t('ex.ty3t')) + '</p>';
        for (var i = 1; i <= 5; i++) {
          h += '<div class="ks-exstep"><span class="n">0' + i + '</span><div><b>' + esc(t('ex.ts' + i + 't')) + '</b><span>' + esc(t('ex.ts' + i + 'd')) + '</span></div></div>';
        }
        h += '<div class="ks-cmp"><b class="ks-cmp-t">' + esc(t('ex.ty4t')) + '</b><div class="ks-cmp-col"><i class="ks-cmp-badge a">' + esc(t('ex.tyUseT')) + '</i><p>' + esc(t('ex.tyUseD')) + '</p></div><div class="ks-cmp-col"><i class="ks-cmp-badge b">' + esc(t('ex.tyCareT')) + '</i><p>' + esc(t('ex.tyCareD')) + '</p></div></div>';
        h += '<p class="ks-exnote">' + esc(t('ex.tyNote')) + '</p>';
      }
      h += '</div>';
    }
    h += '</div>';
    return h;
  }
  function toggleEx() { S.exOpen = !S.exOpen; renderPanel(true); }
  function exTab(n) { S.exTab = n; renderPanel(true); }

  /* ---------- form ---------- */
  function yearOptions(sel) {
    var h = '<option value="">' + esc(t('f.selectY')) + '</option>';
    for (var y = 2024; y >= 1925; y--) h += '<option value="' + y + '"' + (String(sel) === String(y) ? ' selected' : '') + '>' + y + '</option>';
    return h;
  }
  function monthOptions(sel) {
    var h = '<option value="">' + esc(t('f.selectM')) + '</option>';
    for (var m = 1; m <= 12; m++) h += '<option value="' + m + '"' + (String(sel) === String(m) ? ' selected' : '') + '>' + esc(t('mon.' + m)) + '</option>';
    return h;
  }
  function maxDayFor(f) {
    if (!f.y || !f.m) return 31;
    var y = +f.y, m = +f.m;
    if (f.cal === 'lunar') { var info = lunarInfo(y); if (!info) return 30; if (f.leap && info.leap === m) return info.leapBig ? 30 : 29; return lmdays(info, m); }
    return daysInYM(y, m);
  }
  function dayOptions(f) {
    var mx = maxDayFor(f); var h = '<option value="">' + esc(t('f.selectD')) + '</option>';
    for (var d = 1; d <= mx; d++) h += '<option value="' + d + '"' + (String(f.d) === String(d) ? ' selected' : '') + '>' + d + '</option>';
    return h;
  }
  /* 12 shijin options (자시 23:30~01:29 … 해시 21:30~23:29) + 시간 모름.
     Option value = representative hour: branch b -> hour 2b (0,2,…,22); computePillars() maps hour h to branch floor(((h+1)%24)/2).
     자시 maps to hour 0 (00:xx of the entered date → that date's day pillar); births at 23:30~23:59 enter the next day's date (see f.note).
     The engine's hour===23 (late Rat hour → next day's day pillar) branch is kept intact in computePillars(). */
  function hourOptions(sel) {
    var h = '<option value="">' + esc(t('f.hourUnknown')) + '</option>';
    for (var b = 0; b < 12; b++) { var v = b * 2; h += '<option value="' + v + '"' + (String(sel) === String(v) ? ' selected' : '') + '>' + esc(t('hbr.' + b)) + '</option>'; }
    return h;
  }
  /* ---------- 3-step progressive wizard form (2026-12-31 PC hub page) ---------- */
  function wizRecap() {
    var f = S.form; if (!f.y || !f.m || !f.d) return '';
    var h = '<div class="ks-wizsum">';
    h += '<span>📅 ' + esc(fmtDate(+f.y, +f.m, +f.d)) + ' · ' + esc(t('cal.' + (f.cal === 'lunar' ? 'lunar' : 'solar'))) + '</span>';
    h += '<span>🕐 ' + esc(f.hour === '' || f.hour === null || f.hour === undefined ? t('f.hourUnknown') : hourLabel(+f.hour)) + '</span>';
    if (f.gender) h += '<span>' + esc(t('gen.' + f.gender)) + '</span>';
    if (f.cat) h += '<span class="on">' + esc(focusLabel(f)) + '</span>';
    h += '</div>';
    return h;
  }
  function wizStepsBar() {
    var st = S.wstep || 1, names = [t('w.s1'), t('w.s2'), t('w.s3')], h = '';
    h += '<div class="ks-wizbar"><div class="ks-wizprog"><i style="width:' + (st === 1 ? 33 : st === 2 ? 66 : 100) + '%"></i></div><div class="ks-wizsteps">';
    for (var i = 1; i <= 3; i++) {
      h += '<span class="ks-wstep' + (i === st ? ' on' : i < st ? ' done' : '') + '"><i>' + (i < st ? '✓' : i) + '</i>' + esc(names[i - 1]) + '</span>';
    }
    h += '<b class="ks-wcount">' + st + ' / 3</b></div></div>';
    return h;
  }
  function wizStep1() {
    var f = S.form, h = '';
    h += '<h2 class="ks-h2">' + esc(t('f.title')) + '</h2><p class="ks-sub">' + esc(t('f.sub')) + '</p>';
    if (S.pending) h += '<div class="ks-pending">🎯 ' + esc(t('f.pending', { menu: t('m.' + S.pending + '.t') })) + '</div>';
    h += '<div class="ks-wcard">';
    h += '<div class="ks-field"><span class="ks-flabel"><i class="ks-step">1</i>' + esc(t('f.cal')) + '</span><div class="ks-seg">'
      + '<button type="button" class="' + (f.cal === 'solar' ? 'on' : '') + '" onclick="KS.pickCal(\'solar\')">' + esc(t('f.solar')) + '</button>'
      + '<button type="button" class="' + (f.cal === 'lunar' ? 'on' : '') + '" onclick="KS.pickCal(\'lunar\')">' + esc(t('f.lunar')) + '</button>'
      + (f.cal === 'lunar' ? '<button type="button" class="' + (f.leap ? 'on' : '') + '" onclick="KS.toggleLeap()">' + (f.leap ? '✓ ' : '') + esc(t('f.leap')) + '</button>' : '')
      + '</div></div>';
    h += '<div class="ks-row"><select id="ksY" class="ks-sel" aria-label="' + esc(t('f.year')) + '" onchange="KS.onSelChange()">' + yearOptions(f.y) + '</select>'
      + '<select id="ksM" class="ks-sel" aria-label="' + esc(t('f.month')) + '" onchange="KS.onSelChange()">' + monthOptions(f.m) + '</select>'
      + '<select id="ksD" class="ks-sel" aria-label="' + esc(t('f.day')) + '" onchange="KS.onSelChange()">' + dayOptions(f) + '</select></div>';
    h += '<div class="ks-field" style="margin-top:12px"><label class="ks-flabel" for="ksH"><i class="ks-step">2</i>' + esc(t('f.hour')) + '</label><select id="ksH" class="ks-sel" onchange="KS.onSelChange()">' + hourOptions(f.hour) + '</select><p class="ks-trinote">🕐 ' + esc(t('f.triNote')) + '</p><p class="ks-note">' + esc(t('f.note')) + '</p></div>';
    h += '<div class="ks-field"><span class="ks-flabel"><i class="ks-step">3</i>' + esc(t('f.gender')) + '</span><div class="ks-seg">'
      + '<button type="button" class="' + (f.gender === 'male' ? 'on' : '') + '" onclick="KS.pickGender(\'male\')">' + esc(t('f.male')) + '</button>'
      + '<button type="button" class="' + (f.gender === 'female' ? 'on' : '') + '" onclick="KS.pickGender(\'female\')">' + esc(t('f.female')) + '</button></div></div>';
    h += '</div>';
    return h;
  }
  function wizStep2() {
    var f = S.form, h = '';
    h += '<h2 class="ks-h2">' + esc(t('w.step2T')) + '</h2><p class="ks-sub">' + esc(t('w.step2Sub')) + '</p>' + wizRecap();
    h += '<div class="ks-wcard">';
    h += '<div class="ks-field"><span class="ks-flabel"><i class="ks-step">1</i>' + esc(t('cf.catT')) + '</span><div class="ks-chips ks-wchips">';
    CATS.forEach(function (c) { h += '<button type="button" class="ks-chip' + (f.cat === c ? ' on' : '') + '" onclick="KS.pickCat(\'' + c + '\')" aria-pressed="' + (f.cat === c ? 'true' : 'false') + '">' + esc(t('cf.' + c)) + '</button>'; });
    h += '</div>';
    if (f.cat === 'health') h += '<div class="ks-seg soft" style="margin-top:8px"><button type="button" class="' + (f.hsub !== 'family' ? 'on' : '') + '" onclick="KS.pickHsub(\'self\')">' + esc(t('cf.hsel')) + '</button><button type="button" class="' + (f.hsub === 'family' ? 'on' : '') + '" onclick="KS.pickHsub(\'family\')">' + esc(t('cf.hfam')) + '</button></div>';
    h += '</div>';
    h += '<div class="ks-field ks-wlast"><span class="ks-flabel"><i class="ks-step">2</i>' + esc(t('cf.stateT')) + ' <span class="ks-opt">' + esc(t('cf.opt')) + '</span></span><div class="ks-chips ks-wchips">';
    STATES.forEach(function (x) { h += '<button type="button" class="ks-chip' + (f.st === x ? ' on' : '') + '" onclick="KS.pickSt(\'' + x + '\')" aria-pressed="' + (f.st === x ? 'true' : 'false') + '">' + esc(t('st2.' + x)) + '</button>'; });
    h += '</div></div></div>';
    return h;
  }
  function wizStep3() {
    var f = S.form, h = '';
    h += '<h2 class="ks-h2">' + esc(t('w.step3T')) + '</h2><p class="ks-sub">' + esc(t('w.step3Sub')) + '</p>' + wizRecap();
    h += '<div class="ks-wcard">';
    h += '<div class="ks-field"><span class="ks-flabel"><i class="ks-step">1</i>' + esc(t('cf.qT')) + '</span><div class="ks-chips ks-wqchips">';
    QS.forEach(function (x) { h += '<button type="button" class="ks-chip ks-qbig' + (f.q === x ? ' on' : '') + '" onclick="KS.pickQ(\'' + x + '\')" aria-pressed="' + (f.q === x ? 'true' : 'false') + '">' + esc(t('q2.' + x)) + '</button>'; });
    h += '</div></div>';
    h += '<div class="ks-field ks-wlast" style="margin-bottom:0"><label class="ks-flabel" for="ksNote"><i class="ks-step">2</i>' + esc(t('cf.noteT')) + '</label><input id="ksNote" class="ks-sel" type="text" maxlength="90" autocomplete="off" value="' + esc(f.note) + '" placeholder="' + esc(t('cf.notePh')) + '" oninput="KS.noteInput(this.value)"></div>';
    h += '</div>';
    return h;
  }
  function vForm() {
    var step = S.wstep || 1;
    var h = '<div class="ks-wiz ks-wiz-s' + step + '">';
    h += '<div class="ks-wizhead"><button class="ks-back" type="button" onclick="KS.go(\'hub\')">← ' + esc(t('p.back')) + '</button>';
    if (S.pending) h += '<span class="ks-wiztarget">🎯 ' + esc(t('m.' + S.pending + '.t')) + '</span>';
    h += '</div>';
    h += wizStepsBar();
    if (S.formError) h += '<p class="ks-err">' + esc(S.formError) + '</p>';
    h += step === 1 ? wizStep1() : step === 2 ? wizStep2() : wizStep3();
    h += '<div class="ks-wiznav">';
    if (step > 1) h += '<button class="ks-btn-line" type="button" onclick="KS.wPrev()">' + esc(t('w.prev')) + '</button>';
    if (step < 3) h += '<button class="ks-btn-go" type="button" onclick="KS.wNext()">' + esc(t('w.next')) + '</button>';
    else h += '<button class="ks-btn-go" type="button" onclick="KS.submitForm()">' + esc(t('w.submit')) + '</button>';
    h += '</div>';
    h += '</div>';
    return h;
  }

  /* ---------- shared bits ---------- */
  function viewHead(titleKey) {
    return '<div class="ks-viewhead"><button class="ks-back" type="button" onclick="KS.go(\'hub\')">← ' + esc(t('p.back')) + '</button><button class="ks-share" type="button" onclick="KS.copy()">' + esc(t('p.share')) + '</button></div><h2 class="ks-h2">' + esc(t(titleKey)) + '</h2>';
  }
  function psum(P) {
    var h = '<div class="ks-psum"><span class="ks-pa">' + esc(fmtDate(P.by, P.bm, P.bd)) + ' (' + esc(t('cal.' + P.cal)) + ')' + (P.hourKnown ? ' · ' + esc(hourLabel(P.hour)) : '') + ' · ' + esc(t('gen.' + P.gender)) + '</span>';
    h += '<span>' + esc(ganjiStr(P)) + '</span><span>' + esc(t('zod.' + P.yp.branch)) + '</span><span>' + esc(t('st.' + P.dp.stem)) + ' · ' + esc(t('stemTitle.' + P.dp.stem)) + '</span></div>';
    return h;
  }
  function pillarsHtml(P) {
    var defs = [['total.py', P.yp, false], ['total.pm', P.mp, false], ['total.pd', P.dp, true], ['total.ph', P.hp, false]];
    var h = '<div class="ks-pillars">';
    defs.forEach(function (x) {
      var p = x[1];
      if (!p) { h += '<div class="ks-pil ks-pil-off"><b>' + esc(t('total.hourOff')) + '</b><small>' + esc(t('total.hourOffSub')) + '</small></div>'; return; }
      var stEl = STEM_EL[p.stem], brEl = BRANCH_EL[p.branch];
      h += '<div class="ks-pil' + (x[2] ? ' me' : '') + '"><span class="ks-pil-t">' + esc(t(x[0])) + (x[2] ? ' <span class="ks-medm">· ' + esc(t('total.dmTag')) + '</span>' : '') + '</span>'
        + '<div class="ks-pil-g">' + STEMS[p.stem] + BRANCHS[p.branch] + '</div>'
        + '<div class="ks-pil-n"><i class="ks-ela el-' + ELK[stEl] + '"></i>' + esc(t('st.' + p.stem)) + '</div>'
        + '<div class="ks-pil-n"><i class="ks-ela el-' + ELK[brEl] + '"></i>' + esc(t('br.' + p.branch)) + '</div></div>';
    });
    h += '</div>';
    return h;
  }
  function elemHtml(P) {
    var h = '<div class="ks-card"><h3>' + esc(t('total.elemT')) + '</h3><p class="ks-note" style="margin:0 0 12px">' + esc(t('total.elemSub')) + '</p><div class="ks-elem">';
    for (var i = 0; i < 5; i++) {
      var n = P.counts[i], pct = Math.round(n / P.nchars * 100);
      h += '<div class="ks-erow"><span class="ks-ename"><i class="ks-ela el-' + ELK[i] + '"></i>' + esc(t('elShort.' + ELK[i])) + '</span><span class="ks-ebar"><i style="width:' + Math.max(pct, 4) + '%;background:' + EL_COLOR[i] + '"></i></span><span class="ks-eval">' + n + ' · ' + pct + '%</span></div>';
    }
    h += '</div>';
    h += '<div class="ks-etags"><span class="ks-etag strong"><i class="ks-ela el-' + ELK[P.strong] + '"></i>' + esc(t('total.elemStrong')) + ' ' + esc(t('elShort.' + ELK[P.strong])) + '</span><span class="ks-etag weak"><i class="ks-ela el-' + ELK[P.weak] + '"></i>' + esc(t('total.elemWeak')) + ' ' + esc(t('elShort.' + ELK[P.weak])) + '</span></div>';
    h += '<p class="ks-eadv"><b class="ks-strong">' + esc(t('total.elemAdviceT')) + '</b> — ' + esc(t('el.advice.' + ELK[P.weak])) + '</p></div>';
    return h;
  }
  function personaHtml(P) {
    var h = '<div class="ks-card"><h3>' + esc(t('total.personaT')) + '</h3>';
    h += '<div class="ks-chiprow" style="margin:0 0 8px"><span class="ks-mini">' + esc(t('total.dmT')) + ' · ' + esc(t('st.' + P.dp.stem)) + ' ' + esc(t('stemTitle.' + P.dp.stem)) + '</span><span class="ks-mini y">' + esc(t('total.zodiacT')) + ' · ' + esc(t('zod.' + P.yp.branch)) + '</span></div>';
    h += '<p>' + esc(t('stemPara.' + P.dp.stem)) + '</p></div>';
    return h;
  }

  function donut(score, size) {
    var pct = clamp(score, 0, 100);
    var col = pct >= 80 ? '#3B6DFC' : pct >= 65 ? '#5B85FD' : '#FDC121';
    var bg = 'conic-gradient(' + col + ' 0% ' + pct + '%, #E2ECFF ' + pct + '% 100%)';
    return '<div class="ks-donut" style="background:' + bg + '"><span style="position:absolute;inset:7px;border-radius:50%;background:#fff"></span><b style="position:relative">' + score + '</b></div>';
  }

  /* ---------- deep reading (5-step Master Consultation, v2) ---------- */
  function deepReading(P) {
    var f = P.focus || {};
    if (!f.cat) {
      return '<div class="ks-ins-none"><span>' + esc(t('dr.none')) + '</span><button class="ks-ghost" type="button" onclick="KS.openForm()">' + esc(t('dr.change')) + '</button></div>';
    }
    var tw = timing2027(P);
    var V = qaVars(P);
    var weakN = t('elN.' + ELK[P.weak]), strongN = t('elN.' + ELK[P.strong]);
    var stKey = (f.st && STATES.indexOf(f.st) !== -1) ? f.st : 'stuck';
    var meta = ['<span class="ks-dc on">' + esc(focusLabel(f)) + '</span>'];
    if (f.st) meta.push('<span class="ks-dc">' + esc(t('st2.' + f.st)) + '</span>');
    if (f.q) meta.push('<span class="ks-dc">' + esc(t('q2.' + f.q)) + '</span>');

    var h = '<section class="ks-deep" id="ksDeep">';
    h += '<div class="ks-deep-head"><div class="ks-deep-tt"><span class="ks-deep-kick">' + esc(t('dr.kick')) + '</span><h3>' + esc(t('dr.head')) + '</h3><p>' + esc(t('dr.headSub')) + '</p></div><button class="ks-ghost" type="button" onclick="KS.openForm()">' + esc(t('dr.change')) + '</button></div>';
    h += '<div class="ks-deep-meta">' + meta.join('') + '</div>';
    if (f.note) h += '<p class="ks-deep-note">' + esc(t('dr.note', { note: f.note })) + '</p>';

    /* ① 기질의 양면성 — dr.face.{strong}.high + dr.face.{weak}.low */
    h += '<div class="ks-part"><h4 class="ks-ph"><i>①</i>' + esc(t('dr.t1')) + '</h4>';
    h += '<div class="ks-face"><p>' + esc(t('dr.face.' + ELK[P.strong] + '.high', V)) + '</p><p>' + esc(t('dr.face.' + ELK[P.weak] + '.low', V)) + '</p></div>';
    if (f.st) h += '<p>' + esc(t('dr.state.' + f.st)) + '</p>';
    h += '<div class="ks-pdata">' + esc(t('dr.data', { strong: strongN, n: P.counts[P.strong], weak: weakN, w: P.counts[P.weak] })) + '</div>';
    h += '</div>';

    /* ② 지금 막힌 이유 — 생활 비유 (dr.meta.{weakEl}) + dr.why.dm */
    h += '<div class="ks-part"><h4 class="ks-ph"><i>②</i>' + esc(t('dr.t2')) + '</h4>';
    if (f.q === 'why') h += '<p class="ks-pq">' + esc(t('dr.qwhy')) + '</p>';
    h += '<p class="ks-metaquote">' + esc(t('dr.meta.' + ELK[P.weak])) + '</p>';
    h += '<p>' + esc(t('dr.why.dm.' + ELK[P.dmEl], { weak: weakN })) + '</p>';
    h += '</div>';

    /* ③ 2027 월별 신호 — dr.push.* / dr.stop.* */
    var openChips = tw.open.map(function (m) { return '<span class="ks-mc good">' + esc(lang() === 'ko' ? (m + '월') : t('mon.' + m)) + '</span>'; }).join('');
    var careChips = tw.care.map(function (m) { return '<span class="ks-mc care">' + esc(lang() === 'ko' ? (m + '월') : t('mon.' + m)) + '</span>'; }).join('');
    h += '<div class="ks-part"><h4 class="ks-ph"><i>③</i>' + esc(t('dr.t3')) + '</h4>';
    if (f.q === 'when') h += '<p class="ks-pq">' + esc(t('dr.qwhen')) + '</p>';
    h += '<div class="ks-mchiprow"><span class="ks-mcl">' + esc(t('mo.good')) + '</span>' + openChips + '<span class="ks-mcl">' + esc(t('mo.caution')) + '</span>' + careChips + '</div>';
    h += '<p class="ks-pfirst">⭐ ' + esc(t('dr.win.first', { m: monShort(tw.firstNum) })) + '</p>';
    h += '<p class="ks-push">' + esc(t('dr.push.1', V)) + '</p>';
    h += '<p class="ks-push">' + esc(t('dr.push.2', V)) + '</p>';
    h += '<p class="ks-stopline">' + esc(t('dr.stop.1', V)) + '</p>';
    h += '<p class="ks-stopline">' + esc(t('dr.stop.2', V)) + '</p>';
    h += '</div>';

    /* ④ 해야 할 1가지 / 절대 피할 1가지 + 방향·사람 */
    h += '<div class="ks-part"><h4 class="ks-ph"><i>④</i>' + esc(t('dr.t4')) + '</h4>';
    if (f.q === 'how') h += '<p class="ks-pq">' + esc(t('dr.qhow')) + '</p>';
    h += '<div class="ks-ta2">';
    h += '<div class="ks-tcard2 do"><b>✅ ' + esc(t('dr.doL')) + '</b><p>' + esc(t('dr.todo.' + f.cat, V)) + '</p></div>';
    h += '<div class="ks-tcard2 avoid"><b>⛔ ' + esc(t('dr.avoidL')) + '</b><p>' + esc(t('dr.avoid.' + f.cat, V)) + '</p></div>';
    h += '</div>';
    h += '<div class="ks-dirbox"><b>' + esc(t('dr.dirT')) + '</b>';
    h += '<p>' + esc(t('dr.dir.ind', { weak: weakN, ind: t('dr.ind.' + ELK[P.weak]) })) + '</p>';
    h += '<p>' + esc(t('dr.dir.zod', { zod: idealZodiac(P) })) + '</p>';
    h += '<p>' + esc(t('dr.dir.peer', { peer: t('dr.peer.' + ELK[genInv(P.dmEl)]) })) + '</p></div>';
    if (f.st) h += '<p class="ks-pcomfort">🫶 ' + esc(t('dr.comfort.' + f.st)) + '</p>';
    if (f.cat === 'health') h += '<p class="ks-premind">' + esc(t('dr.remind.health')) + '</p>';
    if (f.cat === 'money') h += '<p class="ks-premind">' + esc(t('dr.remind.money')) + '</p>';
    h += '</div>';

    /* ⑤ 힘이 되는 마무리 한 문장 */
    h += '<div class="ks-part"><h4 class="ks-ph"><i>⑤</i>' + esc(t('dr.t5')) + '</h4>';
    h += '<blockquote class="ks-closeq">' + esc(t('dr.close.' + stKey, V)) + '</blockquote>';
    h += '</div>';

    h += '</section>';
    return h;
  }

  /* ---------- 1:1 mini Q&A chat ---------- */
  function qaVars(P) {
    var tw = timing2027(P);
    var helper = ELK[genInv(P.dmEl)];
    return {
      dm: t('st.' + P.dp.stem), strongEl: t('elN.' + ELK[P.strong]), weakEl: t('elN.' + ELK[P.weak]),
      bestMonths: tw.openStr, careMonths: tw.careStr, firstBest: tw.firstStr,
      zod: idealZodiac(P), peer: t('dr.peer.' + helper), ind: t('dr.ind.' + ELK[P.weak]),
      weakAdvice: t('el.advice.' + ELK[P.weak])
    };
  }
  function qaBox(P) {
    var q = S.qa, h = '<section class="ks-qa" id="ksQa">';
    h += '<div class="ks-qa-head"><strong>' + esc(t('qa.title')) + '</strong><span>' + esc(t('qa.sub')) + '</span></div>';
    h += '<div class="ks-qa-body">';
    if (!q.done) {
      h += '<div class="ks-qa-chips">';
      ['qa.c1', 'qa.c2', 'qa.c3', 'qa.c4', 'qa.c5'].forEach(function (k) { h += '<button type="button" class="ks-qchip" onclick="KS.qaAsk(\'' + k + '\')">' + esc(t(k)) + '</button>'; });
      h += '</div>';
      h += '<div class="ks-qa-inputrow"><input id="ksQaIn" class="ks-qa-in" type="text" maxlength="120" autocomplete="off" value="' + esc(q.draft || '') + '" placeholder="' + esc(t('qa.ph')) + '" oninput="KS.qaDraft(this.value)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();KS.qaSend();}"><button type="button" class="ks-qa-send" onclick="KS.qaSend()">' + esc(t('qa.send')) + '</button></div>';
      h += '<p class="ks-qa-privacy">🔒 ' + esc(t('qa.privacy')) + '</p>';
    } else {
      h += '<div class="ks-qa-line"><span class="ks-qa-who">' + esc(t('qa.qLabel') === '' ? 'Q' : 'Q') + '</span><div class="ks-qa-q">' + esc(q.q) + '</div></div>';
      h += '<div class="ks-qa-line"><span class="ks-qa-who bot" aria-hidden="true">🔮</span><div class="ks-qa-a"><b>' + esc(t('qa.aLabel')) + '</b><p>' + esc(t('qa.a.' + q.intent, qaVars(P))) + '</p></div></div>';
      h += '<p class="ks-qa-limit">💡 ' + esc(t('qa.limit')) + '</p>';
      h += '<div class="ks-qa-after"><button type="button" class="ks-ghost" onclick="KS.qaReset()">↺ ' + esc(t('qa.reset')) + '</button><span>🔒 ' + esc(t('qa.privacy')) + '</span></div>';
    }
    h += '<p class="ks-qa-deeper">' + esc(t('qa.deeper')) + '</p>';
    h += '</div></section>';
    return h;
  }

  /* ---------- total view ---------- */
  function vTotal() {
    var P = S.profile, ny = ny2027(P), td = todayInfo(P);
    var h = viewHead('m.total.t') + psum(P);
    h += deepReading(P);
    if (P.focus && P.focus.cat) h += qaBox(P);
    h += pillarsHtml(P);
    h += elemHtml(P);
    h += personaHtml(P);

    /* mini 2027 */
    h += '<div class="ks-card ks-mini-card"><div class="ks-mc-h"><span class="ks-kicker">2027</span><h3>' + esc(t('total.newyearMiniT')) + '</h3></div>'
      + '<div class="ks-scorebox">' + donut(ny.total) + '<div class="ks-sbmain"><p class="hl">' + esc(ny.head) + '</p><div class="ks-chiprow">' + kwChips('ny.kw.' + ELK[P.dmEl]) + '</div></div></div>'
      + '<button class="ks-linkbtn" type="button" onclick="KS.openMenu(\'newyear\')">' + esc(t('total.more')) + '</button></div>';

    /* mini today */
    h += '<div class="ks-card ks-mini-card"><div class="ks-mc-h"><span class="ks-kicker y">TODAY</span><h3>' + esc(t('total.todayMiniT')) + '</h3></div>'
      + '<div class="ks-scorebox">' + donut(td.score) + '<div class="ks-sbmain"><p class="hl">' + esc(t('td.headline.' + td.rel)) + '</p><p class="ks-mut">' + esc(t('td.luckyColor')) + ' · <i class="ks-ela el-' + ELK[td.luckyEl] + '"></i>' + esc(t('col.' + ELK[td.luckyEl])) + '</p></div></div>'
      + '<button class="ks-linkbtn" type="button" onclick="KS.openMenu(\'today\')">' + esc(t('total.more')) + '</button></div>';
    h += talismanCta();
    h += '<p class="ks-note">' + esc(t('total.note')) + '</p>';
    return h;
  }
  function kwChips(key) {
    return t(key).split('|').map(function (k) { return '<span class="ks-mini y">' + esc(k) + '</span>'; }).join('');
  }

  /* ---------- newyear ---------- */
  function vNewyear() {
    var P = S.profile, ny = ny2027(P), h = viewHead('m.newyear.t') + psum(P);
    h += '<div class="ks-card ks-nytop"><span class="ks-kicker">2027 · 丁未</span><h3 style="font-size:18px">' + esc(t('ny.badge')) + '</h3>'
      + '<div class="ks-scorebox" style="margin-top:10px">' + donut(ny.total) + '<div class="ks-sbmain"><span class="ks-mini">' + esc(t('ny.scoreT')) + ' ' + ny.total + esc(t('scoreUnit')) + '</span><p class="hl" style="margin-top:5px">' + esc(ny.head) + '</p></div></div>'
      + '<p style="margin-top:10px">' + esc(ny.para) + '</p>'
      + '<div class="ks-chiprow">' + kwChips('ny.kw.' + ELK[P.dmEl]) + '</div></div>';
    h += '<div class="ks-areas">';
    ['wealth', 'love', 'work', 'health'].forEach(function (a) {
      var o = ny.areas[a];
      h += '<div class="ks-area"><div class="ks-area-h"><b>' + esc(t('ny.a.' + a)) + '</b><i>' + o.score + esc(t('scoreUnit')) + '</i></div><div class="ks-area-bar"><i style="width:' + o.score + '%"></i></div><p>' + esc(t('ny.rel.' + a + '.' + o.rel)) + '</p></div>';
    });
    h += '</div>';
    h += '<p class="ks-note">' + esc(t('p.disclaimer')) + '</p>';
    return h;
  }

  /* ---------- month ---------- */
  function vMonth() {
    var P = S.profile, mi = monthInfo(P), h = viewHead('m.month.t') + psum(P);
    var g = ganjiWord(mi.mp.stem, mi.mp.branch);
    var mLabel = lang() === 'ko' ? mi.m : (lang() === 'en' ? t('mon.' + mi.m) : t('mon.' + mi.m));
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('mo.badge', { y: mi.y, m: mLabel, ganji: g })) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:4px">' + donut(mi.score) + '<div class="ks-sbmain"><span class="ks-mini">' + esc(t('mo.scoreT')) + ' ' + mi.score + esc(t('scoreUnit')) + '</span><p style="margin-top:6px">' + esc(t('mo.para.' + mi.rel)) + '</p></div></div></div>';
    h += '<div class="ks-card"><h3>' + esc(t('mo.good')) + ' <span class="ks-opt">· ' + esc(t('mo.goodSub')) + '</span></h3><div class="ks-daylist">';
    if (mi.good.length) mi.good.forEach(function (o) { h += '<span class="ks-daypill good">' + esc(t('mo.dayItem', { m: monShort(mi.m), d: o.d, wd: wdName(o.wd), ganji: ganjiDay(o.idx) })) + '</span>'; });
    else h += '<span class="ks-mut">' + esc(t('mo.none')) + '</span>';
    h += '</div><h3 style="margin-top:14px">' + esc(t('mo.caution')) + ' <span class="ks-opt">· ' + esc(t('mo.cautionSub')) + '</span></h3><div class="ks-daylist">';
    if (mi.care.length) mi.care.forEach(function (o) { h += '<span class="ks-daypill care">' + esc(t('mo.dayItem', { m: monShort(mi.m), d: o.d, wd: wdName(o.wd), ganji: ganjiDay(o.idx) })) + '</span>'; });
    else h += '<span class="ks-mut">' + esc(t('mo.none')) + '</span>';
    h += '</div><p class="ks-note">' + esc(t('mo.note')) + '</p></div>';
    return h;
  }

  /* ---------- wealth ---------- */
  function vWealth() {
    var P = S.profile, w = wealthInfo(P), h = viewHead('m.wealth.t') + psum(P);
    h += '<div class="ks-card"><span class="ks-kicker y">' + esc(t('w.badge', { score: w.score })) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:4px">' + donut(w.score) + '<div class="ks-sbmain"><p class="hl">' + esc(t('w.lvl.' + w.lvl)) + '</p><p class="ks-mut">' + esc(t('w.count', { n: w.n })) + '</p></div></div>';
    h += '<p style="margin-top:10px">' + esc(t('w.para.' + ELK[P.dmEl])) + '</p></div>';
    h += '<div class="ks-card"><h3>' + esc(t('w.tipT')) + '</h3><ol class="ks-ol"><li>' + esc(t('w.tip1.' + ELK[P.dmEl])) + '</li><li>' + esc(t('w.tip2.' + ELK[P.dmEl])) + '</li></ol><p class="ks-note">' + esc(t('w.note')) + '</p></div>';
    return h;
  }

  /* ---------- today ---------- */
  function vToday() {
    var P = S.profile, td = todayInfo(P), dt = td.date, h = viewHead('m.today.t') + psum(P);
    var wdi = wdIdx(dt.y, dt.m, dt.d);
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('td.badge', { y: dt.y, m: monShort(dt.m), d: dt.d, wd: wdName(wdi), ganji: ganjiDay(td.idx) })) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:6px">' + donut(td.score) + '<div class="ks-sbmain"><span class="ks-mini">' + esc(t('td.relTag.' + td.rel)) + ' · ' + td.score + esc(t('scoreUnit')) + '</span><p class="hl" style="margin-top:5px">' + esc(t('td.headline.' + td.rel)) + '</p></div></div>';
    h += '<p style="margin-top:8px">' + esc(t('td.para.' + td.rel)) + '</p>';
    h += '<p class="ks-do">👉 ' + esc(t('td.do.' + td.rel)) + '</p>';
    h += '</div>';
    h += '<div class="ks-luckyrow">'
      + '<div class="ks-lkcard"><small>' + esc(t('td.luckyColor')) + '</small><b><i class="ks-swatch el-' + ELK[td.luckyEl] + '"></i>' + esc(t('col.' + ELK[td.luckyEl])) + '</b></div>'
      + '<div class="ks-lkcard"><small>' + esc(t('td.luckyNum')) + '</small><b>' + luckyNumFor(td.luckyEl) + '</b></div>'
      + '</div>';
    h += '<div class="ks-kcard"><small>' + esc(t('td.kitem')) + '</small><b>' + esc(t('ki.' + ELK[td.luckyEl])) + '</b><a class="ks-klink" href="' + kitLink(td.luckyEl) + '">' + esc(t('td.kitemLink')) + '</a></div>';
    h += '<p class="ks-note">' + esc(t('td.note')) + '</p>';
    return h;
  }
  function luckyNumFor(elIdx) { var a = { wood: '3 · 8', fire: '2 · 7', earth: '5 · 0', metal: '4 · 9', water: '1 · 6' }[ELK[elIdx]]; return a; }
  function kitLink(elIdx) { return 'https://regentinter.com/iamregent/' + { wood: '#cat-beauty', fire: '#cat-beauty', earth: '#cat-living', metal: '#cat-stationery', water: '#cat-beauty' }[ELK[elIdx]]; }

  /* ---------- week ---------- */
  function vWeek() {
    var P = S.profile, wk = weekInfo(P), h = viewHead('m.week.t') + psum(P);
    var a = wk.rows[0].date, b = wk.rows[6].date;
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('wk.badge', { start: fmtDate(a.y, a.m, a.d), end: fmtDate(b.y, b.m, b.d) })) + '</span>';
    var sumKey = wk.avg >= 76 ? 'high' : wk.avg >= 63 ? 'mid' : 'low';
    h += '<p>' + esc(t('wk.summary.' + sumKey)) + '</p>';
    h += '<div class="ks-chiprow"><span class="ks-mini">' + esc(t('wk.bestLine', { wd: wdName(wk.best.wd), m: monShort(wk.best.date.m), d: wk.best.date.d, head: t('td.relTag.' + wk.best.rel) })) + '</span></div>';
    h += '<div class="ks-chiprow"><span class="ks-mini y">' + esc(t('wk.careLine', { wd: wdName(wk.worst.wd), m: monShort(wk.worst.date.m), d: wk.worst.date.d })) + '</span></div></div>';
    h += '<div class="ks-card">';
    wk.rows.forEach(function (r, i) {
      var col = r.score >= 80 ? '#3B6DFC' : r.score >= 65 ? '#7FA0FF' : r.score >= 50 ? '#FDC121' : '#E5484D';
      h += '<div class="ks-dayrow' + (i === 0 ? ' today' : '') + '"><span class="ks-dd">' + esc(shortDM(r.date.m, r.date.d)) + '</span>'
        + '<span class="ks-dw">' + esc(wdName(r.wd)) + '</span>'
        + '<span class="ks-dbar"><i style="width:' + r.score + '%;background:' + col + '"></i></span>'
        + '<span class="ks-dsc">' + r.score + '</span></div>';
    });
    h += '<p class="ks-note">' + esc(t('wk.note')) + '</p></div>';
    return h;
  }

  /* ---------- tarot ---------- */
  function ensureTarot(P) {
    var td = todayBkk(); var dk = dateKey(td.y, td.m, td.d);
    if (S.tarotDate !== dk) { S.tarotDate = dk; S.tarotDeck = tarotDeck(P, dk, P.dayIdx); S.tarotPick = null; }
    return S.tarotDeck;
  }
  function vTarot() {
    var P = S.profile, deck = ensureTarot(P), h = viewHead('m.tarot.t') + psum(P);
    h += '<p class="ks-sub">' + esc(t('tr.sub')) + '</p>';
    if (S.tarotPick === null) {
      h += '<div class="ks-tarot">';
      ['tr.t1', 'tr.t2', 'tr.t3'].forEach(function (k, i) {
        h += '<button type="button" class="ks-tcard" onclick="KS.pickTarot(' + i + ')" aria-label="' + esc(t(k)) + '"><span aria-hidden="true">✦</span><b>' + esc(t(k)) + '</b></button>';
      });
      h += '</div>';
    } else {
      var c = deck[S.tarotPick], rev = c.rev, n = c.card;
      var ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
      h += '<div class="ks-tres"><div class="ks-tface' + (rev ? ' rev' : '') + '"><small class="ks-tnum">' + ROMAN[n] + '</small><b aria-hidden="true">' + (rev ? '⤵' : '✨') + '</b><span>' + esc(t(rev ? 'tr.reversed' : 'tr.upright')) + '</span><small class="ks-tslot">' + esc(t('tr.t' + (S.tarotPick + 1))) + '</small></div>'
        + '<div class="ks-tinfo"><span class="ks-mini y">' + esc(t('tr.picked')) + '</span><h3>' + esc(t('tr.name.' + n)) + '</h3><span class="kw">' + esc(t(rev ? 'tr.revkw.' + n : 'tr.upkw.' + n)) + '</span>'
        + '<p>' + esc(t(rev ? 'tr.revmsg.' + n : 'tr.upmsg.' + n)) + '</p>'
        + '<div class="ks-chiprow"><button type="button" class="ks-ghost" onclick="KS.redrawTarot()">↺ ' + esc(t('tr.redraw')) + '</button></div></div></div>';
    }
    h += '<p class="ks-note">' + esc(t('tr.note')) + ' · ' + esc(t('tr.seedNote')) + '</p>';
    return h;
  }

  /* ---------- lucky numbers ---------- */
  function vLucky() {
    var P = S.profile, td = todayBkk(), dk = dateKey(td.y, td.m, td.d), idx = dayIdxOf(td.y, td.m, td.d);
    var ln = luckyNums(P, dk, idx), h = viewHead('m.lucky.t') + psum(P);
    function ballCls(n) { return n <= 10 ? 'b1' : n <= 20 ? 'b2' : n <= 30 ? 'b3' : n <= 40 ? 'b4' : 'b5'; }
    h += '<div class="ks-card" style="text-align:center"><span class="ks-kicker">' + esc(t('ln.badge', { y: td.y, m: monShort(td.m), d: td.d, wd: wdName(wdIdx(td.y, td.m, td.d)), ganji: ganjiDay(idx) })) + '</span>';
    h += '<h3>' + esc(t('ln.sumT')) + '</h3><div class="ks-balls">';
    ln.nums.forEach(function (n) { h += '<button type="button" class="ks-ball ' + ballCls(n) + '" onclick="KS.copyNums()" aria-label="' + n + '">' + n + '</button>'; });
    h += '</div><p class="ks-scoreline">' + esc(t('ln.bonusT')) + ': <b class="ks-strong">' + ln.bonus + '</b> · ' + esc(t('ln.hint')) + '</p>';
    h += '<p class="ks-note">' + esc(t('ln.note')) + '</p></div>';
    h += '<p class="ks-note">' + esc(t('ln.sub')) + '</p>';
    return h;
  }

  /* ---------- compat ---------- */
  function partnerFormHtml() {
    var f = S.partner, h = '';
    h += '<div class="ks-card"><h3>' + esc(t('cp.formTitle')) + '</h3><p class="ks-note" style="margin:0 0 10px">' + esc(t('cp.sub')) + '</p>';
    h += '<div class="ks-field"><div class="ks-seg"><button type="button" class="' + (f.cal === 'solar' ? 'on' : '') + '" onclick="KS.pCal(\'solar\')">' + esc(t('f.solar')) + '</button><button type="button" class="' + (f.cal === 'lunar' ? 'on' : '') + '" onclick="KS.pCal(\'lunar\')">' + esc(t('f.lunar')) + '</button>'
      + (f.cal === 'lunar' ? '<button type="button" class="' + (f.leap ? 'on' : '') + '" onclick="KS.pLeap()">' + (f.leap ? '✓ ' : '') + esc(t('f.leap')) + '</button>' : '') + '</div></div>';
    h += '<div class="ks-row"><select id="ptY" class="ks-sel" aria-label="' + esc(t('f.year')) + '" onchange="KS.pSelChange()">' + yearOptions(f.y) + '</select>'
      + '<select id="ptM" class="ks-sel" aria-label="' + esc(t('f.month')) + '" onchange="KS.pSelChange()">' + monthOptions(f.m) + '</select>'
      + '<select id="ptD" class="ks-sel" aria-label="' + esc(t('f.day')) + '" onchange="KS.pSelChange()">' + pDayOptions(f) + '</select></div>';
    h += '<div class="ks-row two" style="margin-top:10px"><select id="ptH" class="ks-sel" aria-label="' + esc(t('f.hour')) + '" onchange="KS.pSelChange()">' + hourOptions(f.hour) + '</select>'
      + '<div class="ks-seg soft"><button type="button" class="' + (f.gender === 'male' ? 'on' : '') + '" onclick="KS.pGender(\'male\')">' + esc(t('f.male')) + '</button><button type="button" class="' + (f.gender === 'female' ? 'on' : '') + '" onclick="KS.pGender(\'female\')">' + esc(t('f.female')) + '</button></div></div>';
    if (S.compatError) h += '<p class="ks-err" style="margin-top:10px">' + esc(S.compatError) + '</p>';
    h += '<button class="ks-primary" type="button" onclick="KS.compatSubmit()">' + esc(t('cp.submit')) + '</button></div>';
    return h;
  }
  function pDayOptions(f) {
    var mx = 31;
    if (f.y && f.m) { mx = f.cal === 'lunar' ? (function () { var info = lunarInfo(+f.y); if (!info) return 30; if (f.leap && info.leap === +f.m) return info.leapBig ? 30 : 29; return lmdays(info, +f.m); })() : daysInYM(+f.y, +f.m); }
    var h = '<option value="">' + esc(t('f.selectD')) + '</option>';
    for (var d = 1; d <= mx; d++) h += '<option value="' + d + '"' + (String(f.d) === String(d) ? ' selected' : '') + '>' + d + '</option>';
    return h;
  }
  function vCompat() {
    var P = S.profile, h = viewHead('m.compat.t') + psum(P);
    if (!S.compat) { h += partnerFormHtml(); h += '<p class="ks-note">' + esc(t('cp.note')) + '</p>'; return h; }
    var PB = S.compat.P, R = S.compat.R;
    var bandCls = R.band >= 2 ? 'good' : '';
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('cp.score')) + '</span><div class="ks-scorebox" style="margin-top:4px">' + donut(R.score)
      + '<div class="ks-sbmain"><span class="ks-band">' + esc(t('cp.band.' + R.band)) + '</span><p style="margin-top:8px">' + esc(t('cp.dmPair', { a: t('st.' + P.dp.stem), b: t('st.' + PB.dp.stem) })) + '</p><p class="ks-mut">' + esc(t('cp.zodiacPair', { a: t('zod.' + P.yp.branch), b: t('zod.' + PB.yp.branch) })) + '</p></div></div>';
    h += '<div class="ks-vs" style="margin-top:12px"><div class="ks-vsc"><small>' + esc(t('cp.me')) + '</small><b>' + esc(t('st.' + P.dp.stem)) + '</b><span>' + esc(t('stemTitle.' + P.dp.stem)) + ' · ' + esc(t('zod.' + P.yp.branch)) + '</span></div><span class="ks-vsmid" aria-hidden="true">×</span><div class="ks-vsc"><small>' + esc(t('cp.partner')) + '</small><b>' + esc(t('st.' + PB.dp.stem)) + '</b><span>' + esc(t('stemTitle.' + PB.dp.stem)) + ' · ' + esc(t('zod.' + PB.yp.branch)) + '</span></div></div></div>';
    h += '<div class="ks-card"><h3>' + esc(t('cp.relTitle')) + '</h3><p>' + esc(t('cp.rel.' + R.rel)) + '</p></div>';
    h += '<div class="ks-twocol"><div class="ks-card"><h3>' + esc(t('cp.branchTitle')) + '</h3><p>' + esc(t('cp.branch.' + R.branch)) + '</p></div><div class="ks-card"><h3>' + esc(t('cp.adviceTitle')) + '</h3><p>' + esc(t('cp.advice.' + R.rel)) + '</p></div></div>';
    h += '<div class="ks-viewhead" style="margin-top:4px"><button class="ks-ghost" type="button" onclick="KS.compatReset()">↺ ' + esc(t('cp.again')) + '</button></div>';
    h += '<p class="ks-note">' + esc(t('cp.note')) + '</p>';
    return h;
  }

  /* ---------- match ---------- */
  function vMatch() {
    var P = S.profile, e = ELK[P.dmEl], helperEl = genInv(P.dmEl);
    var h = viewHead('m.match.t') + psum(P);
    h += '<p class="ks-sub">' + esc(t('mt.sub')) + '</p>';
    h += '<div class="ks-card"><div class="ks-chiprow" style="margin:0 0 10px"><span class="ks-mini">' + esc(t('mt.idealElemT')) + ' · ' + esc(t('el.' + ELK[helperEl])) + '</span><span class="ks-mini y">' + esc(t('mt.idealZodiacT')) + ' · ' + esc(idealZodiac(P)) + '</span></div>';
    h += '<h3>' + esc(t('mt.traitT')) + '</h3><div class="ks-chiprow" style="margin-bottom:10px">' + t('mt.kw.' + e).split('|').map(function (k) { return '<span class="ks-mini">' + esc(k) + '</span>'; }).join('') + '</div>';
    h += '<p>' + esc(t('mt.para.' + e)) + '</p></div>';
    h += '<div class="ks-card"><h3>' + esc(t('mt.tipT')) + '</h3><p>' + esc(t('mt.tip.' + e)) + '</p><p class="ks-note">' + esc(t('mt.zodiacNote')) + '</p></div>';
    h += '<p class="ks-note">' + esc(t('mt.note')) + '</p>';
    return h;
  }

  /* =====================================================================
     v2 · FREE PERSONALIZED DIGITAL TALISMAN (1080×1920 canvas, $0 server)
     - 6 traditional Korean wish names · 2 styles · Five-Element balancing
     - Thai ทักษา 8-day colour rule (excludes กาลกิณี)
     - no localStorage, no network: all drawn in this browser
     ===================================================================== */
  function thaiDayOf(P) {
    if (!P) return 0;
    var wd = wdIdx(P.sy, P.sm, P.sd);
    if (wd === 3 && P.hourKnown && P.hour >= 18) return 7;   /* Wednesday 18:00+ = Rahu */
    return wd;
  }
  function taPalettes(P) {
    var day = thaiDayOf(P), tk = THAI_TAKSA[day], list = [];
    function pushColor(id, color, name, lucky) {
      var c = THAI_DAY_COLORS[color];
      list.push({ id: id, color: color, hex: c.sw, name: name, c1: c.c1, c2: c.c2, gold: c.gold, lucky: !!lucky });
    }
    if (lang() === 'th') {
      tk.lucky.forEach(function (c) { pushColor('th_' + c, c, t('ta.col.' + c), true); });
    } else {
      BASE_PALETTES.forEach(function (p) { if (p.color !== tk.avoid) pushColor(p.id, p.color, t('ta.pal.' + p.id), false); });
      var lc = tk.lucky[0];
      if (!list.some(function (x) { return x.color === lc; })) pushColor('th_' + lc, lc, t('ta.col.' + lc), true);
    }
    return list;
  }
  function taPal(P) {
    var list = taPalettes(P);
    for (var i = 0; i < list.length; i++) if (list[i].id === S.ta.pal) return list[i];
    S.ta.pal = list[0].id; return list[0];
  }
  function vTalisman() {
    var P = S.profile;
    if (!P) return viewHead('m.talisman.t') + '<p class="ks-sub">' + esc(t('ta.needProfile')) + '</p><button class="ks-primary" type="button" onclick="KS.openForm()">' + esc(t('ta.needBtn')) + '</button>';
    if (!WISH_HANJA[S.ta.wish]) S.ta.wish = 'wealth';
    if (S.ta.style !== 'modern') S.ta.style = 'classic';
    var list = taPalettes(P); taPal(P); vaCheck(P);
    var wish = S.ta.wish, day = thaiDayOf(P), tk = THAI_TAKSA[day], weakEl = ELK[P.weak];
    var elName = t('el.' + weakEl);
    var h = viewHead('m.talisman.t') + psum(P);
    h += '<p class="ks-sub">' + esc(t('ta.sub')) + '</p>';
    /* balancing element box */
    h += '<div class="ks-card ks-ta-el"><span class="ks-kicker">' + esc(t('ta.elBoxT')) + '</span><div class="ks-ta-elrow"><b>' + esc(elName) + '</b><i aria-hidden="true">' + EL_HANJA[weakEl] + '</i></div><p>' + esc(t('ta.elBoxD', { el: elName })) + '</p></div>';
    /* step 1 — wish */
    h += '<div class="ks-card"><h3>' + esc(t('ta.step1T')) + '</h3><div class="ks-wishes">';
    WISHES.forEach(function (w) {
      h += '<button type="button" class="ks-wish' + (wish === w.k ? ' on' : '') + '" onclick="KS.taWish(\'' + w.k + '\')" aria-pressed="' + (wish === w.k ? 'true' : 'false') + '"><i aria-hidden="true">' + WISH_HANJA[w.k] + '</i><b>' + esc(t('ta.wish.' + w.k + '.name')) + '</b><span>' + esc(t('ta.wish.' + w.k + '.desc')) + '</span></button>';
    });
    h += '</div></div>';
    /* step 2 — style */
    h += '<div class="ks-card"><h3>' + esc(t('ta.step2T')) + '</h3><div class="ks-styles">';
    ['classic', 'modern'].forEach(function (s) {
      h += '<button type="button" class="ks-styl' + (S.ta.style === s ? ' on' : '') + '" onclick="KS.taStyle(\'' + s + '\')" aria-pressed="' + (S.ta.style === s ? 'true' : 'false') + '"><b>' + esc(t('ta.style.' + s + '.t')) + '</b><span>' + esc(t('ta.style.' + s + '.d')) + '</span></button>';
    });
    h += '</div>';
    if (S.ta.style === 'modern') {
      h += '<div class="ks-ta-palbox"><span class="ks-flabel">' + esc(t('ta.palT')) + '</span><div class="ks-swatches">';
      list.forEach(function (p) {
        h += '<button type="button" class="ks-swatchbtn' + (p.id === S.ta.pal ? ' on' : '') + '" onclick="KS.taPal(\'' + p.id + '\')" aria-pressed="' + (p.id === S.ta.pal ? 'true' : 'false') + '"><i style="background:' + p.hex + '" aria-hidden="true"></i><span>' + esc(p.name) + '</span></button>';
      });
      h += '</div></div>';
    }
    h += '</div>';
    /* step 3 — personalization (privacy: memory only) */
    h += '<div class="ks-card"><h3>' + esc(t('ta.step3T')) + '</h3>';
    h += '<div class="ks-toggles"><button type="button" class="ks-tog' + (S.ta.showName ? ' on' : '') + '" onclick="KS.taToggle(\'showName\')" aria-pressed="' + (S.ta.showName ? 'true' : 'false') + '">' + (S.ta.showName ? '✓ ' : '') + esc(t('ta.showName')) + '</button>'
      + '<button type="button" class="ks-tog' + (S.ta.showDate ? ' on' : '') + '" onclick="KS.taToggle(\'showDate\')" aria-pressed="' + (S.ta.showDate ? 'true' : 'false') + '">' + (S.ta.showDate ? '✓ ' : '') + esc(t('ta.showDate')) + '</button></div>';
    if (S.ta.showName) h += '<input id="taName" class="ks-sel ks-ta-namein" type="text" maxlength="20" autocomplete="off" value="' + esc(S.ta.name) + '" placeholder="' + esc(t('ta.namePh')) + '" oninput="KS.taName(this.value)">';
    h += '<p class="ks-note">🔒 ' + esc(t('ta.nameNote')) + '</p></div>';
    /* Thai ทักษา 8-day colour box */
    h += '<div class="ks-card ks-taksa"><h3>' + esc(t('ta.thDayLabel')) + ' · <span>' + esc(t('ta.day.' + day)) + '</span></h3>';
    h += '<div class="ks-taksa-row"><span class="ks-taksa-l">' + esc(t('ta.thLucky')) + '</span><div class="ks-taksa-chips">';
    tk.lucky.forEach(function (c) { h += '<span class="ks-ckchip"><i style="background:' + THAI_DAY_COLORS[c].sw + '" aria-hidden="true"></i>' + esc(t('ta.col.' + c)) + '</span>'; });
    h += '</div></div>';
    h += '<div class="ks-taksa-row"><span class="ks-taksa-l">' + esc(t('ta.thAvoid')) + '</span><span class="ks-ckchip avoid"><i style="background:' + THAI_DAY_COLORS[tk.avoid].sw + '" aria-hidden="true"></i>' + esc(t('ta.col.' + tk.avoid)) + '</span></div>';
    if (day === 3 && !P.hourKnown) h += '<p class="ks-note">' + esc(t('ta.thUnknownHour')) + '</p>';
    h += '<p class="ks-note">' + esc(t('ta.thNote')) + '</p></div>';
    /* preview canvas */
    h += '<div class="ks-card ks-ta-prevcard"><h3>' + esc(t('ta.previewT')) + ' <span class="ks-opt">· ' + esc(t('ta.sizeNote')) + '</span></h3><div class="ks-ta-stage"><canvas id="taCanvas" width="1080" height="1920" role="img" aria-label="' + esc(t('ta.wish.' + wish + '.name')) + '"></canvas></div></div>';
    h += '<button class="ks-primary ks-ta-dl" type="button" onclick="KS.taDownload()">' + esc(t('ta.download')) + '</button>';
    h += '<p class="ks-ta-cultural">' + esc(t('ta.culturalNote')) + '</p>';
    return h;
  }
  function vaCheck(P) { if (!S.ta.pal) { var l = taPalettes(P); S.ta.pal = l[0].id; } }
  function taWish(k) { if (WISH_HANJA[k]) { S.ta.wish = k; renderPanel(true); } }
  function taStyle(s) { if (s === 'classic' || s === 'modern') { S.ta.style = s; renderPanel(true); } }
  function taPalPick(id) { S.ta.pal = id; renderPanel(true); }
  function taToggle(k) { if (k === 'showName' || k === 'showDate') { S.ta[k] = !S.ta[k]; renderPanel(true); } }
  function taName(v) { S.ta.name = String(v || '').slice(0, 20); if (byId('taCanvas')) { try { drawTalisman(); } catch (e) { } } }
  function taDownload() {
    var c = byId('taCanvas'); if (!c) return;
    var fname = 'iamfate-talisman-' + S.ta.wish + '-' + S.ta.style + '.png';
    function save(url, revoke) {
      var a = document.createElement('a'); a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
      if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      showToast(t('ta.dlOk'));
    }
    try {
      if (c.toBlob) {
        c.toBlob(function (blob) {
          if (blob) save(URL.createObjectURL(blob), true);
          else { try { save(c.toDataURL('image/png'), false); } catch (e) { showToast(t('ta.dlFail')); } }
        }, 'image/png');
      } else save(c.toDataURL('image/png'), false);
    } catch (e) { showToast(t('ta.dlFail')); }
  }

  /* ----- canvas art (100% original procedural vector drawings) ----- */
  var CF_KO = '"Pretendard","Noto Sans CJK KR","Noto Sans KR","Malgun Gothic",sans-serif';
  var CF_EN = '"AmazonLatin","Inter","Noto Sans CJK KR",Arial,sans-serif';
  var CF_TH = '"Prompt","Noto Sans Thai","Noto Sans CJK KR",sans-serif';
  var CF_HJ = '"Noto Serif CJK KR","Noto Serif KR","Nanum Myeongjo","Batang","Noto Serif CJK JP",serif';
  function cf(l) { return l === 'ko' ? CF_KO : l === 'en' ? CF_EN : CF_TH; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
  function drawTalisman() {
    var c = byId('taCanvas'); if (!c) return;
    var P = S.profile; if (!P) return;
    var ctx = c.getContext('2d'), W = 1080, H = 1920, lc = lang();
    var wish = WISH_HANJA[S.ta.wish] ? S.ta.wish : 'wealth';
    var hanja = WISH_HANJA[wish], weakEl = ELK[P.weak];
    var pal = taPal(P);
    var rnd = mulberry32(hash('ta|' + wish + '|' + S.ta.style + '|' + P.dayIdx + '|' + S.ta.pal));
    ctx.clearRect(0, 0, W, H);
    if (S.ta.style === 'classic') paintClassic(ctx, W, H, rnd, hanja, wish, weakEl, lc);
    else paintModern(ctx, W, H, rnd, hanja, wish, weakEl, lc, pal);
    paintFooter(ctx, W, H, S.ta.style === 'classic', lc);
    if (!cloverImg) {
      cloverImg = new Image();
      cloverImg.onload = function () { try { drawTalisman(); } catch (e) { } };
      cloverImg.onerror = function () { };
      cloverImg.src = CLOVER_SRC;
    } else if (cloverImg.complete && cloverImg.naturalWidth > 0) {
      /* already drawn (loaded flag handled before this call) */
    }
  }
  function paintCloverIfReady(ctx, x, y, s) {
    if (cloverImg && cloverImg.complete && cloverImg.naturalWidth > 0) { ctx.drawImage(cloverImg, x, y, s, s); return true; }
    return false;
  }
  function paintPersonal(ctx, W, cx, y0, lc, dark) {
    var P = S.profile; var y = y0;
    var nm = (S.ta.name || '').trim();
    if (S.ta.showName && nm) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = dark ? '#F6E3B0' : '#7A1A12';
      ctx.font = '700 54px ' + cf(lc);
      ctx.fillText(nm.slice(0, 20), cx, y); y += 74;
    }
    if (S.ta.showDate) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = dark ? 'rgba(246,227,176,0.85)' : '#5A3A1E';
      ctx.font = '500 34px ' + cf(lc);
      ctx.fillText(fmtDate(P.by, P.bm, P.bd) + ' · ' + t('cal.' + P.cal), cx, y);
    }
  }
  function paintWishTitleLines(ctx, W, cx, lc, dark) {
    var wish = S.ta.wish, weakEl = ELK[S.profile.weak];
    var col = dark ? 'rgba(246,227,176,0.92)' : '#7A1A12';
    var col2 = dark ? 'rgba(246,227,176,0.72)' : '#5A3A1E';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = col; ctx.font = '700 46px ' + cf(lc);
    ctx.fillText(t('ta.wish.' + wish + '.name'), cx, 1388);
    ctx.fillStyle = col2; ctx.font = '400 32px ' + cf(lc);
    ctx.fillText(t('ta.wish.' + wish + '.desc'), cx, 1448);
    ctx.fillStyle = dark ? 'rgba(246,227,176,0.78)' : '#8A4A20'; ctx.font = '600 30px ' + cf(lc);
    ctx.fillText(t('ta.canvas.elWord') + ' · ' + t('elShort.' + weakEl) + ' (' + EL_HANJA[weakEl] + ')', cx, 1312);
  }
  function paintClassic(ctx, W, H, rnd, hanja, wish, weakEl, lc) {
    var ink = '#9E1F16', deep = '#7A1A12', cx = W / 2, i;
    ctx.fillStyle = '#F3E6C8'; ctx.fillRect(0, 0, W, H);
    for (i = 0; i < 10; i++) {
      var mx = rnd() * W, my = rnd() * H, mr = 240 + rnd() * 380;
      var mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      mg.addColorStop(0, 'rgba(150,100,40,0.075)'); mg.addColorStop(1, 'rgba(150,100,40,0)');
      ctx.fillStyle = mg; ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }
    ctx.strokeStyle = 'rgba(120,85,35,0.10)'; ctx.lineWidth = 1.5;
    for (i = 0; i < 950; i++) {
      var fx = rnd() * W, fy = rnd() * H, fl = 20 + rnd() * 80, fa = rnd() * Math.PI;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); ctx.stroke();
    }
    /* vermilion frame */
    ctx.strokeStyle = ink; ctx.lineWidth = 16; ctx.strokeRect(46, 46, W - 92, H - 92);
    ctx.lineWidth = 4; ctx.strokeRect(82, 82, W - 164, H - 164);
    /* corner ornaments */
    [[82, 82], [W - 82, 82], [82, H - 82], [W - 82, H - 82]].forEach(function (pt) {
      ctx.fillStyle = '#F3E6C8'; ctx.beginPath(); ctx.arc(pt[0], pt[1], 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(pt[0], pt[1], 17, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(pt[0], pt[1], 7, 0, Math.PI * 2); ctx.fill();
    });
    /* top tagline + ornament */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = deep; ctx.font = '600 36px ' + cf(lc);
    ctx.fillText(t('ta.canvas.tagline'), cx, 162);
    ctx.strokeStyle = ink; ctx.lineWidth = 4;
    [0, 1, 2].forEach(function (k) { var dx = cx + (k - 1) * 46; ctx.beginPath(); ctx.moveTo(dx, 206); ctx.lineTo(dx + 12, 218); ctx.lineTo(dx, 230); ctx.lineTo(dx - 12, 218); ctx.closePath(); ctx.stroke(); });
    /* seal (top-right) */
    ctx.save(); ctx.translate(W - 172, 214); ctx.rotate(-0.06); ctx.fillStyle = ink; rr(ctx, -54, -54, 108, 108, 12); ctx.fill();
    ctx.fillStyle = '#F7ECD5'; ctx.font = '700 72px ' + CF_HJ; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('吉', 0, 5); ctx.restore();
    /* element ring sigil */
    ctx.strokeStyle = ink; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, 388, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, 388, 116, 0, Math.PI * 2); ctx.stroke();
    /* swirl hooks left/right of ring (original abstract strokes) */
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    [-1, 1].forEach(function (sgn) {
      ctx.beginPath(); ctx.arc(cx + sgn * 196, 388, 30, Math.PI * 0.1, Math.PI * 0.95); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + sgn * 196, 388, 16, Math.PI * 1.05, Math.PI * 1.9); ctx.stroke();
    });
    ctx.fillStyle = ink; ctx.font = '700 92px ' + CF_HJ; ctx.fillText(EL_HANJA[weakEl], cx, 392);
    /* vertical Hanja wish title */
    var chars = hanja.split(''), fs, step, start;
    if (chars.length >= 5) { fs = 132; step = 152; start = 610; }
    else if (chars.length === 4) { fs = 148; step = 172; start = 650; }
    else { fs = 172; step = 214; start = 712; }
    ctx.save(); ctx.shadowColor = 'rgba(158,31,22,0.28)'; ctx.shadowBlur = 7; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3;
    ctx.fillStyle = ink; ctx.font = '700 ' + fs + 'px ' + CF_HJ; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    chars.forEach(function (ch, k) { ctx.fillText(ch, cx, start + k * step); });
    ctx.restore();
    paintWishTitleLines(ctx, W, cx, lc, false);
    paintPersonal(ctx, W, cx, 1548, lc, false);
  }
  function paintModern(ctx, W, H, rnd, hanja, wish, weakEl, lc, pal) {
    var cx = W / 2, i, gold = pal.gold || '#E8C77B';
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, pal.c1); g.addColorStop(0.52, pal.c2); g.addColorStop(1, pal.c1);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(cx, 700, 30, cx, 700, 820);
    rg.addColorStop(0, 'rgba(255,236,190,0.20)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    /* star specks */
    for (i = 0; i < 190; i++) {
      var sx = rnd() * W, sy = rnd() * H, sr = 0.8 + rnd() * 2.4;
      ctx.fillStyle = 'rgba(255,240,205,' + (0.05 + rnd() * 0.30).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    /* faint five-element pentagon emblem */
    ctx.save(); ctx.translate(cx, 760); ctx.strokeStyle = 'rgba(232,199,123,0.13)'; ctx.lineWidth = 4;
    var kk, a2, px2, py2;
    [400, 330].forEach(function (R) {
      ctx.beginPath();
      for (kk = 0; kk < 5; kk++) { a2 = -Math.PI / 2 + kk * Math.PI * 2 / 5; px2 = Math.cos(a2) * R; py2 = Math.sin(a2) * R; if (kk === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2); }
      ctx.closePath(); ctx.stroke();
    });
    ctx.beginPath();
    for (kk = 0; kk < 5; kk++) { a2 = -Math.PI / 2 + kk * 4 * Math.PI / 5; px2 = Math.cos(a2) * 400; py2 = Math.sin(a2) * 400; if (kk === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2); }
    ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 300, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    /* gold frame + corner brackets */
    ctx.strokeStyle = 'rgba(232,199,123,0.50)'; ctx.lineWidth = 3; ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.strokeStyle = gold; ctx.lineWidth = 9; ctx.lineCap = 'square';
    [[54, 54, 1, 1], [W - 54, 54, -1, 1], [54, H - 54, 1, -1], [W - 54, H - 54, -1, -1]].forEach(function (c) {
      ctx.beginPath(); ctx.moveTo(c[0] + c[2] * 96, c[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(c[0], c[1] + c[3] * 96); ctx.stroke();
    });
    /* tagline */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(246,227,176,0.86)'; ctx.font = '600 34px ' + cf(lc);
    ctx.fillText(t('ta.canvas.tagline'), cx, 164);
    /* medallion with balancing element */
    ctx.strokeStyle = gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, 404, 150, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, 404, 172, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.setLineDash([5, 18]); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, 404, 206, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.shadowColor = 'rgba(246,227,176,0.55)'; ctx.shadowBlur = 22;
    ctx.fillStyle = gold; ctx.font = '700 140px ' + CF_HJ; ctx.fillText(EL_HANJA[weakEl], cx, 414); ctx.restore();
    /* vertical Hanja wish title */
    var chars = hanja.split(''), fs, step, start;
    if (chars.length >= 5) { fs = 108; step = 124; start = 706; }
    else if (chars.length === 4) { fs = 126; step = 148; start = 730; }
    else { fs = 148; step = 184; start = 764; }
    ctx.save(); ctx.shadowColor = 'rgba(255,230,170,0.35)'; ctx.shadowBlur = 14;
    ctx.fillStyle = gold; ctx.font = '700 ' + fs + 'px ' + CF_HJ; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    chars.forEach(function (ch, k) { ctx.fillText(ch, cx, start + k * step); });
    ctx.restore();
    paintWishTitleLines(ctx, W, cx, lc, true);
    /* lucky colour line */
    ctx.fillStyle = 'rgba(246,227,176,0.80)'; ctx.font = '600 30px ' + cf(lc);
    ctx.fillText(t('ta.canvas.lucky') + ' · ' + pal.name, cx, 1518);
    paintPersonal(ctx, W, cx, 1582, lc, true);
  }
  function paintFooter(ctx, W, H, darkClassic, lc) {
    var y = 1738, gold = darkClassic ? '#7A1A12' : '#E8C77B';
    var note = darkClassic ? 'rgba(90,58,30,0.86)' : 'rgba(246,227,176,0.68)';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = darkClassic ? 'rgba(158,31,22,0.40)' : 'rgba(232,199,123,0.42)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(W / 2 - 240, y - 62); ctx.lineTo(W / 2 + 240, y - 62); ctx.stroke();
    var brand = 'iamFate REGENT';
    ctx.font = '700 40px ' + CF_EN; var tw = ctx.measureText(brand).width, cs = 78, gp = 16;
    var total = cs + gp + tw, x0 = (W - total) / 2;
    if (!paintCloverIfReady(ctx, x0, y - cs / 2 - 2, cs)) {
      ctx.fillStyle = '#1FA971'; ctx.beginPath(); ctx.arc(x0 + cs / 2, y - 2, cs / 2 - 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'left'; ctx.fillStyle = gold; ctx.font = '700 40px ' + CF_EN;
    ctx.fillText(brand, x0 + cs + gp, y + 2);
    ctx.textAlign = 'center'; ctx.fillStyle = note; ctx.font = '400 28px ' + cf(lc);
    ctx.fillText(t('ta.canvas.note'), W / 2, y + 72);
  }

  /* ======================================================================
     2026-12-31 · PC portal page extras (all built from the live engine data)
     ====================================================================== */
  function talismanCta() {
    return '<button class="ks-tacta" type="button" onclick="KS.openMenu(\'talisman\')">'
      + '<span class="ks-tacta-ic" aria-hidden="true">🍀</span>'
      + '<span class="ks-tacta-tx"><span class="ks-tacta-k">' + esc(t('cta.talismanKick')) + '</span><b>' + esc(t('cta.talisman')) + '</b><small>' + esc(t('ta.hubD')) + '</small></span>'
      + '<span class="ks-tacta-go" aria-hidden="true">→</span></button>';
  }
  /* 2027 건강운 — ny2027().areas.health + fi.mind (per Day-Master) + 5-step deep reading (health focus) + 1:1 Q&A */
  function vHealth() {
    var P = S.profile, ny = ny2027(P), hs = ny.areas.health, f = P.focus || {};
    var PX = {}, k; for (k in P) PX[k] = P[k];
    PX.focus = { cat: 'health', hsub: f.hsub === 'family' ? 'family' : 'self', st: f.st || '', q: f.q || '', note: f.note || '' };
    var el = ELK[P.dmEl];
    var h = viewHead('m.health.t') + psum(PX);
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('health.kick')) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:6px">' + donut(hs.score) + '<div class="ks-sbmain"><span class="ks-mini">' + esc(t('health.scoreT')) + ' ' + hs.score + esc(t('scoreUnit')) + '</span><p class="hl" style="margin-top:5px">' + esc(t('ny.head.' + el)) + '</p></div></div>';
    h += '<p style="margin-top:10px">' + esc(t('ny.rel.health.' + hs.rel)) + '</p>';
    h += '<p style="margin-top:8px">' + esc(t('fi.mind.dm.' + el)) + '</p>';
    h += '<p class="ks-do">👉 ' + esc(t('fi.mind.do')) + '</p>';
    h += '</div>';
    h += deepReading(PX);
    h += qaBox(PX);
    h += talismanCta();
    h += '<p class="ks-note">' + esc(t('p.disclaimer')) + '</p>';
    return h;
  }
  /* 내 운명의 배우자 — match module + fi.love (per Day-Master) + 2027 love flow */
  function vSoulmate() {
    var P = S.profile, e = ELK[P.dmEl], helperEl = genInv(P.dmEl), ny = ny2027(P), lv = ny.areas.love;
    var h = viewHead('m.soulmate.t') + psum(P);
    h += '<p class="ks-sub">' + esc(t('m.soulmate.d')) + '</p>';
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('mt.idealElemT')) + ' · ' + esc(t('el.' + ELK[helperEl])) + '</span>';
    h += '<div class="ks-chiprow"><span class="ks-mini y">' + esc(t('mt.idealZodiacT')) + ' · ' + esc(idealZodiac(P)) + '</span></div>';
    h += '<h3 style="margin-top:10px">' + esc(t('mt.traitT')) + '</h3><div class="ks-chiprow" style="margin:0 0 10px">' + t('mt.kw.' + e).split('|').map(function (x) { return '<span class="ks-mini">' + esc(x) + '</span>'; }).join('') + '</div>';
    h += '<p>' + esc(t('fi.love.dm.' + e)) + '</p>';
    h += '<p class="ks-do">👉 ' + esc(t('fi.love.do')) + '</p></div>';
    h += '<div class="ks-card"><span class="ks-kicker y">2027 · ' + esc(t('ny.a.love')) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:4px">' + donut(lv.score) + '<div class="ks-sbmain"><span class="ks-mini y">' + esc(t('ny.a.love')) + ' ' + lv.score + esc(t('scoreUnit')) + '</span><p style="margin-top:6px">' + esc(t('ny.rel.love.' + lv.rel)) + '</p></div></div></div>';
    h += '<div class="ks-card"><h3>' + esc(t('mt.tipT')) + '</h3><p>' + esc(t('mt.tip.' + e)) + '</p><p class="ks-note">' + esc(t('mt.zodiacNote')) + '</p></div>';
    h += '<p class="ks-note">' + esc(t('mt.note')) + '</p>';
    return h;
  }
  /* K-Saju 101 — 3-tab guide (incl. 신점 vs 사주팔자) */
  function vTheory() {
    S.exOpen = true;
    var h = '<div class="ks-viewhead"><button class="ks-back" type="button" onclick="KS.go(\'hub\')">← ' + esc(t('p.back')) + '</button></div>';
    h += '<h2 class="ks-h2">' + esc(t('m.theory.t')) + '</h2><p class="ks-sub">' + esc(t('m.theory.d')) + '</p>';
    h += '<div class="ks-theory">' + explainer() + '</div>';
    return h;
  }
  /* 딱 1가지씩만! 1:1 질문 — engine qaBox */
  function vQa() {
    var P = S.profile;
    var h = viewHead('m.qa.t') + psum(P);
    h += '<p class="ks-sub">' + esc(t('m.qa.d')) + '</p>';
    h += qaBox(P);
    h += talismanCta();
    h += '<p class="ks-note">' + esc(t('p.disclaimer')) + '</p>';
    return h;
  }

  /* ---------- body router ---------- */
  function bodyHtml() {
    switch (S.view) {
      case 'form': return vForm();
      case 'total': return vTotal();
      case 'newyear': return vNewyear();
      case 'month': return vMonth();
      case 'wealth': return vWealth();
      case 'today': return vToday();
      case 'week': return vWeek();
      case 'tarot': return vTarot();
      case 'lucky': return vLucky();
      case 'compat': return vCompat();
      case 'match': return vMatch();
      case 'talisman': return vTalisman();
      case 'health': return vHealth();
      case 'soulmate': return vSoulmate();
      case 'theory': return vTheory();
      case 'qa': return vQa();
      default: return vHub();
    }
  }

  function renderPanel(keepScroll) {
    var p = byId('ksPanel'); if (!p) return;
    var old = byId('ksBody'); var st = old ? old.scrollTop : 0;
    p.innerHTML = panelHead() + '<div class="ks-body" id="ksBody">' + bodyHtml() + '</div>' + panelFoot();
    if (keepScroll) { var nb = byId('ksBody'); if (nb) nb.scrollTop = st; }
    if (byId('taCanvas')) setTimeout(function () { try { drawTalisman(); } catch (e) { } }, 30);
  }

  /* ---------------- static (entry strip) i18n ---------------- */
  function applyStatic() {
    document.querySelectorAll('[data-ks]').forEach(function (n) { n.textContent = t(n.getAttribute('data-ks')); });
    document.querySelectorAll('[data-ks-aria]').forEach(function (n) { n.setAttribute('aria-label', t(n.getAttribute('data-ks-aria'))); });
  }

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function showToast(msg) {
    var ex = byId('ksToast'); if (ex) ex.remove();
    var d = document.createElement('div'); d.id = 'ksToast'; d.className = 'ks-toast'; d.textContent = msg;
    var host = byId('ksBody') || byId('ksPanel'); if (host) host.appendChild(d);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { var e = byId('ksToast'); if (e) e.remove(); }, 2400);
  }

  /* ---------------- copy / share ---------------- */
  function tarotLine(P) {
    if (S.tarotPick === null || !S.tarotDeck) return null;
    var c = S.tarotDeck[S.tarotPick], n = c.card;
    return t('share.tarot', { name: t('tr.name.' + n), dir: t(c.rev ? 'tr.reversed' : 'tr.upright'), kw: t(c.rev ? 'tr.revkw.' + n : 'tr.upkw.' + n) });
  }
  function shareText() {
    var P = S.profile; var L = [];
    L.push(t('share.title'));
    L.push(t('share.pillars', { p: ganjiStr(P) }));
    L.push(t('share.dm', { dm: t('st.' + P.dp.stem) + ' ' + t('stemTitle.' + P.dp.stem), zod: t('zod.' + P.yp.branch) }));
    var ny = ny2027(P);
    L.push(t('share.ny', { score: ny.total, head: ny.head }));
    var td = todayInfo(P);
    L.push(t('share.today', { score: td.score, head: t('td.headline.' + td.rel) }));
    var tl = tarotLine(P); if (tl) L.push(tl);
    if (S.view === 'compat' && S.compat) L.push(t('share.compat', { score: S.compat.R.score, band: t('cp.band.' + S.compat.R.band) }));
    if (S.view === 'lucky') { var dt = todayBkk(); var ln = luckyNums(P, dateKey(dt.y, dt.m, dt.d), dayIdxOf(dt.y, dt.m, dt.d)); L.push(t('share.lucky', { nums: ln.nums.join(', ') })); }
    L.push(t('share.foot'));
    return L.join('\n');
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); showToast(okMsg); } catch (e) { showToast(t('p.shareFail')); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { showToast(okMsg); }, fallback);
    else fallback();
  }

  /* ======================================================================
     ACTIONS (exposed on window.KS)
     ====================================================================== */
  function readSelects() {
    var y = byId('ksY'), m = byId('ksM'), d = byId('ksD'), h = byId('ksH');
    if (y) S.form.y = y.value; if (m) S.form.m = m.value; if (d) S.form.d = d.value; if (h) S.form.hour = h.value;
  }
  function readPartnerSelects() {
    var y = byId('ptY'), m = byId('ptM'), d = byId('ptD'), h = byId('ptH');
    if (y) S.partner.y = y.value; if (m) S.partner.m = m.value; if (d) S.partner.d = d.value; if (h) S.partner.hour = h.value;
  }
  function buildProfile(f) {
    if (!f.y || !f.m || !f.d || !f.gender) return { error: t('f.errRequired') };
    var y = +f.y, m = +f.m, d = +f.d;
    var sy = y, sm = m, sd = d;
    if (f.cal === 'lunar') {
      var ls = lunarToSolar(y, m, d, f.leap);
      if (ls.err) return { error: t('f.errLunar') };
      sy = ls.y; sm = ls.m; sd = ls.d;
    } else {
      if (d < 1 || d > daysInYM(y, m)) return { error: t('f.errDate') };
    }
    var hour = f.hour === '' || f.hour === null || f.hour === undefined ? null : +f.hour;
    if (hour !== null && (isNaN(hour) || hour < 0 || hour > 23)) hour = null;
    var P = computePillars(sy, sm, sd, hour, f.gender, f.cal, {
      cat: f.cat || '', hsub: f.hsub || 'self', st: f.st || '', q: f.q || '', note: (f.note || '').trim()
    });
    if (P.error) return { error: t('f.errDate') };
    P.by = y; P.bm = m; P.bd = d; /* show the birth date the user entered (lunar chosen stays lunar) */
    return { P: P };
  }

  function pageHook(name, arg) { try { if (window.FatePage && typeof FatePage[name] === 'function') FatePage[name](arg); } catch (e) { } }
  function reveal() { var ov = byId('ksajuOv'); if (ov) ov.classList.add('open'); }
  function open() { reveal(); S.view = 'hub'; renderPanel(false); }
  function close() { var ov = byId('ksajuOv'); if (ov) ov.classList.remove('open'); pageHook('onClose'); }
  function go(view) {
    if (view === 'hub') { close(); return; }
    S.view = view; S.pending = null; S.formError = ''; reveal(); renderPanel(false);
    var b = byId('ksBody'); if (b) b.scrollTop = 0;
    pageHook('onView', view);
  }
  function openMenu(k) {
    if (!S.profile) { S.pending = k; S.view = 'form'; S.wstep = 1; S.formError = ''; applyWizDefaults(k); reveal(); renderPanel(false); pageHook('onView', 'form'); return; }
    S.qa = { q: '', intent: '', done: false, draft: '' };
    go(k);
  }
  function openForm() { if (S.view && S.view !== 'form' && S.view !== 'hub') S.formReturn = S.view; readSelects(); if (S.profile) { S.form.cat = S.profile.focus.cat || ''; S.form.hsub = S.profile.focus.hsub || 'self'; S.form.st = S.profile.focus.st || ''; S.form.q = S.profile.focus.q || ''; S.form.note = S.profile.focus.note || ''; } S.pending = null; S.formError = ''; S.view = 'form'; S.wstep = 1; reveal(); renderPanel(false); pageHook('onView', 'form'); }
  /* page hub card tapped → always start the 3-step wizard (prefilled when a profile already exists) */
  function applyWizDefaults(view) {
    var map = { health: 'health', wealth: 'money', compat: 'social', match: 'social', soulmate: 'social' };
    S.form.cat = map[view] || '';
    if (S.form.cat === 'health') S.form.hsub = 'self';
  }
  function prefillFromProfile() {
    var P = S.profile; if (!P) return;
    S.form.cal = P.cal === 'lunar' ? 'lunar' : 'solar'; S.form.leap = false;
    S.form.y = String(P.by || P.sy); S.form.m = String(P.bm || P.sm); S.form.d = String(P.bd || P.sd);
    S.form.hour = P.hourKnown ? String(P.hour) : '';
    S.form.gender = P.gender || '';
    S.form.note = '';
  }
  function begin(view) {
    if (!byId('ksajuOv')) return;
    S.form.cat = ''; S.form.st = ''; S.form.q = ''; S.form.note = ''; S.form.hsub = 'self'; S.formError = '';
    if (S.profile) prefillFromProfile();
    S.pending = view; S.view = 'form'; S.wstep = 1; S.formError = '';
    applyWizDefaults(view);
    reveal(); renderPanel(false); pageHook('onView', 'form');
  }
  function wNext() {
    readSelects();
    if (S.wstep === 1) {
      var r = buildProfile(S.form);
      if (r.error) { S.formError = r.error; renderPanel(true); return; }
      S.formError = ''; S.wstep = 2; renderPanel(false); pageHook('onView', 'form'); return;
    }
    if (S.wstep === 2) {
      if (!S.form.cat) { S.formError = t('w.errCat'); renderPanel(true); return; }
      S.formError = ''; S.wstep = 3; renderPanel(false); pageHook('onView', 'form'); return;
    }
  }
  function wPrev() {
    readSelects();
    if (S.wstep > 1) { S.wstep -= 1; S.formError = ''; renderPanel(false); pageHook('onView', 'form'); }
  }

  /* form interactions */
  function pickCal(v) { readSelects(); S.form.cal = v; if (v === 'solar') S.form.leap = false; S.formError = ''; renderPanel(true); }
  function toggleLeap() { readSelects(); S.form.leap = !S.form.leap; renderPanel(true); }
  function pickGender(g) { readSelects(); S.form.gender = g; S.formError = ''; renderPanel(true); }
  function onSelChange() { readSelects(); if (S.form.d && +S.form.d > maxDayFor(S.form)) S.form.d = ''; renderPanel(true); }
  function pickCat(k) { readSelects(); S.form.cat = (S.form.cat === k) ? '' : k; renderPanel(true); }
  function pickHsub(k) { readSelects(); S.form.hsub = k; renderPanel(true); }
  function pickSt(k) { readSelects(); S.form.st = (S.form.st === k) ? '' : k; renderPanel(true); }
  function pickQ(k) { readSelects(); S.form.q = (S.form.q === k) ? '' : k; renderPanel(true); }
  function noteInput(v) { S.form.note = v; }

  function submitForm() {
    readSelects();
    if (!S.form.cat) { S.formError = t('w.errCat'); S.wstep = 2; renderPanel(false); pageHook('onView', 'form'); return; }
    if (!S.form.q) { S.formError = t('w.errQ'); S.wstep = 3; renderPanel(true); return; }
    var r = buildProfile(S.form);
    if (r.error) { S.formError = r.error; S.wstep = 1; renderPanel(false); pageHook('onView', 'form'); return; }
    S.profile = r.P; S.formError = '';
    S.qa = { q: '', intent: '', done: false, draft: '' };
    S.tarotPick = null; S.tarotDate = ''; S.compat = null; S.compatError = '';
    if (S.pending) { var nx = S.pending; S.pending = null; S.view = nx; }
    else if (S.view === 'form' && S.formReturn) { S.view = S.formReturn; S.formReturn = ''; }
    else if (S.view === 'form') S.view = 'hub';
    S.formReturn = '';
    if (S.view === 'hub') { close(); return; }
    renderPanel(false); var b = byId('ksBody'); if (b) b.scrollTop = 0;
    pageHook('onView', S.view);
  }

  /* tarot */
  function pickTarot(i) { S.tarotPick = i; renderPanel(true); }
  function redrawTarot() { S.tarotPick = null; renderPanel(true); }

  /* qa */
  function qaDraft(v) { S.qa.draft = v; }
  function qaAsk(key) {
    var intentMap = { 'qa.c1': 'partner', 'qa.c2': 'careMonth', 'qa.c3': 'money', 'qa.c4': 'job', 'qa.c5': 'love' };
    S.qa = { q: t(key), intent: intentMap[key] || detectIntent(t(key)), done: true, draft: '' };
    renderPanel(true); var b = byId('ksBody'); if (b) b.scrollTop = Math.max(0, b.scrollTop);
  }
  function qaSend() {
    var inp = byId('ksQaIn'); var v = inp ? inp.value.trim() : (S.qa.draft || '').trim();
    if (!v) { showToast(t('qa.empty')); return; }
    S.qa = { q: v, intent: detectIntent(v), done: true, draft: '' };
    renderPanel(true);
  }
  function qaReset() {
    S.qa = { q: '', intent: '', done: false, draft: '' };
    renderPanel(true);
    setTimeout(function () { var i = byId('ksQaIn'); if (i) i.focus(); }, 30);
  }

  /* lucky copy */
  function copyNums() {
    var P = S.profile; if (!P) return; var dt = todayBkk();
    var ln = luckyNums(P, dateKey(dt.y, dt.m, dt.d), dayIdxOf(dt.y, dt.m, dt.d));
    copyText(ln.nums.join(', ') + ' + ' + ln.bonus, t('ln.copiedNums'));
  }

  /* compat */
  function pCal(v) { readPartnerSelects(); S.partner.cal = v; if (v === 'solar') S.partner.leap = false; renderPanel(true); }
  function pLeap() { readPartnerSelects(); S.partner.leap = !S.partner.leap; renderPanel(true); }
  function pGender(g) { readPartnerSelects(); S.partner.gender = g; renderPanel(true); }
  function pSelChange() { readPartnerSelects(); renderPanel(true); }
  function compatSubmit() {
    readPartnerSelects();
    var f = S.partner, r = '';
    if (!f.y || !f.m || !f.d) { S.compatError = t('f.errRequired'); renderPanel(true); return; }
    var y = +f.y, m = +f.m, d = +f.d, sy = y, sm = m, sd = d;
    if (f.cal === 'lunar') { var ls = lunarToSolar(y, m, d, f.leap); if (ls.err) { S.compatError = t('f.errLunar'); renderPanel(true); return; } sy = ls.y; sm = ls.m; sd = ls.d; }
    else if (d < 1 || d > daysInYM(y, m)) { S.compatError = t('f.errDate'); renderPanel(true); return; }
    var hour = (f.hour === '' || f.hour === undefined) ? null : +f.hour;
    var PB = computePillars(sy, sm, sd, hour, f.gender || 'female', f.cal, emptyForm());
    if (PB.error) { S.compatError = t('f.errDate'); renderPanel(true); return; }
    PB.by = y; PB.bm = m; PB.bd = d;
    S.compatError = ''; S.compat = { P: PB, R: compatInfo(S.profile, PB) };
    renderPanel(false); var b = byId('ksBody'); if (b) b.scrollTop = 0;
  }
  function compatReset() { S.compat = null; S.compatError = ''; renderPanel(true); }

  /* copy */
  function copy() { if (!S.profile) return; copyText(shareText(), t('p.copied')); }

  /* language */
  function setLang(l) { if (typeof window.setLang === 'function') window.setLang(l, true); }
  function onLang() { applyStatic(); if (byId('ksajuOv') && byId('ksajuOv').classList.contains('open')) renderPanel(true); }

  /* init */
  function init() {
    /* overlay shell (kept light; contents rendered by renderPanel) */
    var ov = document.createElement('div');
    ov.className = 'ov ks-ov'; ov.id = 'ksajuOv';
    ov.innerHTML = '<aside class="ks-panel" id="ksPanel" role="dialog" aria-modal="true" aria-labelledby="ksTitle"></aside>';
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var host = byId('fStage') || document.body;
    host.appendChild(ov);
    applyStatic();
    var prev = window.setLang;
    if (typeof prev === 'function') {
      window.setLang = function (l, manual) { prev.call(window, l, manual); try { onLang(); } catch (e) {} };
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { var o = byId('ksajuOv'); if (o && o.classList.contains('open')) close(); }
    });
  }

  window.KS = {
    open: open, close: close, go: go, openMenu: openMenu, openForm: openForm, setLang: setLang,
    begin: begin, wNext: wNext, wPrev: wPrev,
    pickCal: pickCal, toggleLeap: toggleLeap, pickGender: pickGender, onSelChange: onSelChange,
    pickCat: pickCat, pickHsub: pickHsub, pickSt: pickSt, pickQ: pickQ, noteInput: noteInput, submitForm: submitForm,
    pickTarot: pickTarot, redrawTarot: redrawTarot,
    qaDraft: qaDraft, qaAsk: qaAsk, qaSend: qaSend, qaReset: qaReset,
    copyNums: copyNums, copy: copy,
    pCal: pCal, pLeap: pLeap, pGender: pGender, pSelChange: pSelChange, compatSubmit: compatSubmit, compatReset: compatReset,
    toggleEx: toggleEx, exTab: exTab,
    taWish: taWish, taStyle: taStyle, taPal: taPalPick, taToggle: taToggle, taName: taName, taDownload: taDownload,
    /* exposed for QA / verification */
    _talisman: { thaiDayOf: thaiDayOf, taPalettes: taPalettes, WISH_HANJA: WISH_HANJA, THAI_TAKSA: THAI_TAKSA, draw: drawTalisman },
    _engine: {
      computePillars: computePillars, lunarToSolar: lunarToSolar, jdn: jdn, dayIdxOf: dayIdxOf, relOf: relOf,
      ny2027: ny2027, timing2027: timing2027, todayInfo: todayInfo, weekInfo: weekInfo, monthInfo: monthInfo,
      wealthInfo: wealthInfo, compatInfo: compatInfo, tarotDeck: tarotDeck, luckyNums: luckyNums,
      detectIntent: detectIntent, ganjiStr: ganjiStr, todayBkk: todayBkk, hourLabel: hourLabel
    },
    _state: S,
    _render: function () { renderPanel(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
