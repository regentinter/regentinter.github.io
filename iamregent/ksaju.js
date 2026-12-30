/* ==========================================================================
   iamregent · K-Saju & Daily Fortune (무료 K-사주 · 오늘의 운세)
   LIVE build 2026-12-31 · pure client-side JS · no server calls · no storage of birth data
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

  /* ---------------- state ---------------- */
  var S = {
    view: 'hub', pending: null, formError: '', compatError: '', toast: '',
    form: emptyForm(), profile: null,
    tarotPick: null, tarotDate: '',
    exOpen: false, exTab: 1,
    partner: emptyForm(), compat: null,
    qa: { q: '', intent: '', done: false, draft: '' }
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
    if (hour === 23) { var nx = addDays(sy, sm, sd, 1); ey = nx.y; em = nx.m; ed = nx.d; }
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
    if (has(['동업', '파트너', '합작', 'joint', 'partner', 'cofound', 'หุ้นส่วน', 'ร่วมทุน', 'ร่วมหุ้น'])) return 'partner';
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
  function hourLabel(h) { var b = Math.floor(((h + 1) % 24) / 2); return (h < 10 ? '0' : '') + h + ':00 · ' + t('hbr.' + b); }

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
      h += '<div class="ks-extabs" role="tablist"><button type="button" role="tab" class="ks-extab' + (S.exTab === 1 ? ' on' : '') + '" aria-selected="' + (S.exTab === 1 ? 'true' : 'false') + '" onclick="KS.exTab(1)">' + esc(t('ex.tab1')) + '</button><button type="button" role="tab" class="ks-extab' + (S.exTab === 2 ? ' on' : '') + '" aria-selected="' + (S.exTab === 2 ? 'true' : 'false') + '" onclick="KS.exTab(2)">' + esc(t('ex.tab2')) + '</button></div>';
      if (S.exTab === 1) {
        h += '<p>' + esc(t('ex.lead')) + '</p>';
        [1, 2, 3, 4].forEach(function (n) { h += '<div class="ks-exstep"><span class="n">0' + n + '</span><div><b>' + esc(t('ex.s' + n + 't')) + '</b><span>' + esc(t('ex.s' + n + 'd')) + '</span></div></div>'; });
        h += '<p class="ks-exuse">' + esc(t('ex.use')) + '</p><p class="ks-exclose">' + esc(t('ex.close')) + '</p>';
      } else {
        h += '<p>' + esc(t('ex.bg')) + '</p>';
        h += '<div class="ks-exstep"><span class="n">神</span><div><b>' + esc(t('ex.sinT')) + '</b><span>' + esc(t('ex.sinD')) + '</span></div></div>';
        h += '<div class="ks-exstep"><span class="n">✦</span><div><b>' + esc(t('ex.sinHowT')) + '</b><span>' + esc(t('ex.sinHowD')) + '</span></div></div>';
        h += '<div class="ks-exstep"><span class="n">⌘</span><div><b>' + esc(t('ex.sinTypeT')) + '</b><span>' + esc(t('ex.sinTypeD')) + '</span></div></div>';
        h += '<div class="ks-exstep"><span class="n">八</span><div><b>' + esc(t('ex.sajuT')) + '</b><span>' + esc(t('ex.sajuD')) + '</span></div></div>';
        h += '<div class="ks-cmp"><b class="ks-cmp-t">' + esc(t('ex.cmpT')) + '</b><div class="ks-cmp-col"><i class="ks-cmp-badge a">' + esc(t('ex.cmpAT')) + '</i><p>' + esc(t('ex.cmpAD')) + '</p></div><div class="ks-cmp-col"><i class="ks-cmp-badge b">' + esc(t('ex.cmpBT')) + '</i><p>' + esc(t('ex.cmpBD')) + '</p></div></div>';
        h += '<p class="ks-exclose">' + esc(t('ex.noticeEnd')) + '</p>';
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
  function hourOptions(sel) {
    var h = '<option value="">' + esc(t('f.hourUnknown')) + '</option>';
    for (var x = 0; x < 24; x++) h += '<option value="' + x + '"' + (String(sel) === String(x) ? ' selected' : '') + '>' + esc(hourLabel(x)) + '</option>';
    return h;
  }
  function vForm() {
    var f = S.form, h = '';
    h += '<div class="ks-viewhead"><button class="ks-back" type="button" onclick="KS.go(\'hub\')">← ' + esc(t('p.back')) + '</button></div>';
    h += '<h2 class="ks-h2">' + esc(t('f.title')) + '</h2><p class="ks-sub">' + esc(t('f.sub')) + '</p>';
    if (S.pending) h += '<div class="ks-pending">🎯 ' + esc(t('f.pending', { menu: t('m.' + S.pending + '.t') })) + '</div>';
    if (S.formError) h += '<p class="ks-err">' + esc(S.formError) + '</p>';
    h += '<div class="ks-formcard">';
    h += '<div class="ks-field"><span class="ks-flabel">' + esc(t('f.cal')) + '</span><div class="ks-seg">'
      + '<button type="button" class="' + (f.cal === 'solar' ? 'on' : '') + '" onclick="KS.pickCal(\'solar\')">' + esc(t('f.solar')) + '</button>'
      + '<button type="button" class="' + (f.cal === 'lunar' ? 'on' : '') + '" onclick="KS.pickCal(\'lunar\')">' + esc(t('f.lunar')) + '</button>'
      + (f.cal === 'lunar' ? '<button type="button" class="' + (f.leap ? 'on' : '') + '" onclick="KS.toggleLeap()">' + (f.leap ? '✓ ' : '') + esc(t('f.leap')) + '</button>' : '')
      + '</div></div>';
    h += '<div class="ks-row"><select id="ksY" class="ks-sel" aria-label="' + esc(t('f.year')) + '" onchange="KS.onSelChange()">' + yearOptions(f.y) + '</select>'
      + '<select id="ksM" class="ks-sel" aria-label="' + esc(t('f.month')) + '" onchange="KS.onSelChange()">' + monthOptions(f.m) + '</select>'
      + '<select id="ksD" class="ks-sel" aria-label="' + esc(t('f.day')) + '" onchange="KS.onSelChange()">' + dayOptions(f) + '</select></div>';
    h += '<div class="ks-field" style="margin-top:12px"><label class="ks-flabel" for="ksH">' + esc(t('f.hour')) + '</label><select id="ksH" class="ks-sel" onchange="KS.onSelChange()">' + hourOptions(f.hour) + '</select><p class="ks-trinote">🕐 ' + esc(t('f.triNote')) + '</p><p class="ks-note">' + esc(t('f.note')) + '</p></div>';
    h += '<div class="ks-field"><span class="ks-flabel">' + esc(t('f.gender')) + '</span><div class="ks-seg soft">'
      + '<button type="button" class="' + (f.gender === 'male' ? 'on' : '') + '" onclick="KS.pickGender(\'male\')">' + esc(t('f.male')) + '</button>'
      + '<button type="button" class="' + (f.gender === 'female' ? 'on' : '') + '" onclick="KS.pickGender(\'female\')">' + esc(t('f.female')) + '</button></div></div>';
    h += '</div>';

    h += '<div class="ks-formcard" style="margin-top:12px"><h3 class="ks-focus-h">' + esc(t('cf.stepT')) + '</h3><p class="ks-note" style="margin:0 0 12px">' + esc(t('cf.stepSub')) + '</p>';
    h += '<div class="ks-field"><span class="ks-flabel"><i class="ks-step">1</i>' + esc(t('cf.catT')) + ' <span class="ks-opt">' + esc(t('cf.opt')) + '</span></span><div class="ks-chips">';
    CATS.forEach(function (c) { h += '<button type="button" class="ks-chip' + (f.cat === c ? ' on' : '') + '" onclick="KS.pickCat(\'' + c + '\')">' + esc(t('cf.' + c)) + '</button>'; });
    h += '</div>';
    if (f.cat === 'health') h += '<div class="ks-seg soft" style="margin-top:8px"><button type="button" class="' + (f.hsub !== 'family' ? 'on' : '') + '" onclick="KS.pickHsub(\'self\')">' + esc(t('cf.hsel')) + '</button><button type="button" class="' + (f.hsub === 'family' ? 'on' : '') + '" onclick="KS.pickHsub(\'family\')">' + esc(t('cf.hfam')) + '</button></div>';
    h += '</div>';
    h += '<div class="ks-field"><span class="ks-flabel"><i class="ks-step">2</i>' + esc(t('cf.stateT')) + '</span><div class="ks-chips">';
    STATES.forEach(function (x) { h += '<button type="button" class="ks-chip' + (f.st === x ? ' on' : '') + '" onclick="KS.pickSt(\'' + x + '\')">' + esc(t('st2.' + x)) + '</button>'; });
    h += '</div></div>';
    h += '<div class="ks-field"><span class="ks-flabel"><i class="ks-step">3</i>' + esc(t('cf.qT')) + '</span><div class="ks-chips">';
    QS.forEach(function (x) { h += '<button type="button" class="ks-chip' + (f.q === x ? ' on' : '') + '" onclick="KS.pickQ(\'' + x + '\')">' + esc(t('q2.' + x)) + '</button>'; });
    h += '</div></div>';
    h += '<div class="ks-field" style="margin-bottom:4px"><label class="ks-flabel" for="ksNote">' + esc(t('cf.noteT')) + '</label><input id="ksNote" class="ks-sel" type="text" maxlength="90" autocomplete="off" value="' + esc(f.note) + '" placeholder="' + esc(t('cf.notePh')) + '" oninput="KS.noteInput(this.value)"></div>';
    h += '</div>';
    h += '<p class="ks-note" style="margin:10px 2px 0">' + esc(t('p.privacy')) + '</p>';
    h += '<button class="ks-primary" type="button" onclick="KS.submitForm()">' + esc(t('f.submit')) + '</button>';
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

  /* ---------- deep reading (4 parts) ---------- */
  function deepReading(P) {
    var f = P.focus || {};
    if (!f.cat) {
      return '<div class="ks-ins-none"><span>' + esc(t('dr.none')) + '</span><button class="ks-ghost" type="button" onclick="KS.openForm()">' + esc(t('dr.change')) + '</button></div>';
    }
    var tw = timing2027(P);
    var weakN = t('elN.' + ELK[P.weak]), strongN = t('elN.' + ELK[P.strong]);
    var helper = ELK[genInv(P.dmEl)];
    var meta = ['<span class="ks-dc on">' + esc(focusLabel(f)) + '</span>'];
    if (f.st) meta.push('<span class="ks-dc">' + esc(t('st2.' + f.st)) + '</span>');
    if (f.q) meta.push('<span class="ks-dc">' + esc(t('q2.' + f.q)) + '</span>');

    var h = '<section class="ks-deep" id="ksDeep">';
    h += '<div class="ks-deep-head"><div class="ks-deep-tt"><span class="ks-deep-kick">' + esc(t('dr.kick')) + '</span><h3>' + esc(t('dr.head')) + '</h3><p>' + esc(t('dr.headSub')) + '</p></div><button class="ks-ghost" type="button" onclick="KS.openForm()">' + esc(t('dr.change')) + '</button></div>';
    h += '<div class="ks-deep-meta">' + meta.join('') + '</div>';
    if (f.note) h += '<p class="ks-deep-note">' + esc(t('dr.note', { note: f.note })) + '</p>';

    /* ① why */
    h += '<div class="ks-part"><h4 class="ks-ph"><i>①</i>' + esc(t('dr.t1')) + '</h4>';
    if (f.st) h += '<p>' + esc(t('dr.state.' + f.st)) + '</p>';
    h += '<p>' + esc(t('dr.why.dm.' + ELK[P.dmEl], { weak: weakN })) + '</p>';
    h += '<div class="ks-pdata">' + esc(t('dr.data', { strong: strongN, n: P.counts[P.strong], weak: weakN, w: P.counts[P.weak] })) + '</div>';
    if (f.q === 'why') h += '<p class="ks-pq">' + esc(t('dr.qwhy')) + '</p>';
    h += '</div>';

    /* ② timing */
    var openChips = tw.open.map(function (m) { return '<span class="ks-mc good">' + esc(lang() === 'ko' ? (m + '월') : t('mon.' + m)) + '</span>'; }).join('');
    var careChips = tw.care.map(function (m) { return '<span class="ks-mc care">' + esc(lang() === 'ko' ? (m + '월') : t('mon.' + m)) + '</span>'; }).join('');
    h += '<div class="ks-part"><h4 class="ks-ph"><i>②</i>' + esc(t('dr.t2')) + '</h4>';
    if (f.q === 'when') h += '<p class="ks-pq">' + esc(t('dr.qwhen')) + '</p>';
    h += '<div class="ks-mchiprow"><span class="ks-mcl">' + esc(t('mo.good')) + '</span>' + openChips + '<span class="ks-mcl">' + esc(t('mo.caution')) + '</span>' + careChips + '</div>';
    h += '<p>' + esc(t('dr.win.best', { months: tw.openStr })) + '</p>';
    h += '<p>' + esc(t('dr.win.care', { months: tw.careStr })) + '</p>';
    h += '<p class="ks-pfirst">⭐ ' + esc(t('dr.win.first', { m: monShort(tw.firstNum) })) + '</p>';
    h += '</div>';

    /* ③ direction & people */
    h += '<div class="ks-part"><h4 class="ks-ph"><i>③</i>' + esc(t('dr.t3')) + '</h4>';
    if (f.q === 'how') h += '<p class="ks-pq">' + esc(t('dr.qhow')) + '</p>';
    h += '<p>' + esc(t('dr.dir.ind', { weak: weakN, ind: t('dr.ind.' + ELK[P.weak]) })) + '</p>';
    h += '<p>' + esc(t('dr.dir.zod', { zod: idealZodiac(P) })) + '</p>';
    h += '<p>' + esc(t('dr.dir.peer', { peer: t('dr.peer.' + helper) })) + '</p>';
    h += '</div>';

    /* ④ two actions */
    h += '<div class="ks-part"><h4 class="ks-ph"><i>④</i>' + esc(t('dr.t4')) + '</h4><ol class="ks-ol">';
    h += '<li>' + esc(t('dr.act.' + f.cat + '.a')) + '</li><li>' + esc(t('dr.act.' + f.cat + '.b')) + '</li></ol>';
    if (f.st) h += '<p class="ks-pcomfort">🫶 ' + esc(t('dr.comfort.' + f.st)) + '</p>';
    if (f.cat === 'health') h += '<p class="ks-premind">' + esc(t('dr.remind.health')) + '</p>';
    if (f.cat === 'money') h += '<p class="ks-premind">' + esc(t('dr.remind.money')) + '</p>';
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
  function kitLink(elIdx) { return { wood: '#cat-beauty', fire: '#cat-beauty', earth: '#cat-living', metal: '#cat-stationery', water: '#cat-beauty' }[ELK[elIdx]]; }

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
      default: return vHub();
    }
  }

  function renderPanel(keepScroll) {
    var p = byId('ksPanel'); if (!p) return;
    var old = byId('ksBody'); var st = old ? old.scrollTop : 0;
    p.innerHTML = panelHead() + '<div class="ks-body" id="ksBody">' + bodyHtml() + '</div>' + panelFoot();
    if (keepScroll) { var nb = byId('ksBody'); if (nb) nb.scrollTop = st; }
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

  function open() {
    var ov = byId('ksajuOv'); if (!ov) return;
    ov.classList.add('open'); document.body.classList.add('lock');
    renderPanel(false);
    var b = byId('ksBody'); if (b) b.scrollTop = 0;
  }
  function close() {
    var ov = byId('ksajuOv'); if (!ov) return;
    ov.classList.remove('open');
    var others = document.querySelectorAll('.ov.open'); if (!others.length) document.body.classList.remove('lock');
  }
  function go(view) { S.view = view; S.pending = null; S.formError = ''; renderPanel(false); var b = byId('ksBody'); if (b) b.scrollTop = 0; }
  function openMenu(k) {
    if (!S.profile) { S.pending = k; S.view = 'form'; S.formError = ''; renderPanel(false); var b = byId('ksBody'); if (b) b.scrollTop = 0; return; }
    S.qa = { q: '', intent: '', done: false, draft: '' };
    go(k);
  }
  function openForm() { readSelects(); if (S.profile) { S.form.cat = S.profile.focus.cat || ''; S.form.hsub = S.profile.focus.hsub || 'self'; S.form.st = S.profile.focus.st || ''; S.form.q = S.profile.focus.q || ''; S.form.note = S.profile.focus.note || ''; } S.pending = null; S.formError = ''; S.view = 'form'; renderPanel(false); var b = byId('ksBody'); if (b) b.scrollTop = 0; }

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
    var r = buildProfile(S.form);
    if (r.error) { S.formError = r.error; renderPanel(true); return; }
    S.profile = r.P; S.formError = '';
    S.qa = { q: '', intent: '', done: false, draft: '' };
    S.tarotPick = null; S.tarotDate = ''; S.compat = null; S.compatError = '';
    if (S.pending) { var nx = S.pending; S.pending = null; S.view = nx; }
    else if (S.view === 'form') S.view = 'hub';
    renderPanel(false); var b = byId('ksBody'); if (b) b.scrollTop = 0;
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
    document.body.appendChild(ov);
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
    pickCal: pickCal, toggleLeap: toggleLeap, pickGender: pickGender, onSelChange: onSelChange,
    pickCat: pickCat, pickHsub: pickHsub, pickSt: pickSt, pickQ: pickQ, noteInput: noteInput, submitForm: submitForm,
    pickTarot: pickTarot, redrawTarot: redrawTarot,
    qaDraft: qaDraft, qaAsk: qaAsk, qaSend: qaSend, qaReset: qaReset,
    copyNums: copyNums, copy: copy,
    pCal: pCal, pLeap: pLeap, pGender: pGender, pSelChange: pSelChange, compatSubmit: compatSubmit, compatReset: compatReset,
    toggleEx: toggleEx, exTab: exTab,
    /* exposed for QA / verification */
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
