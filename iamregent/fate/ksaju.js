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

  /* ---------------- v4: 정본 한국 부적 7종 (한국민족문화대백과 · 국립민속박물관) ---------------- */
  var TALISMANS = [
    { k: 'jaesu', hanja: '財數大吉符', seal: '財' },
    { k: 'sonjae', hanja: '損財防止符', seal: '防' },
    { k: 'samjae', hanja: '三災消滅符', seal: '安' },
    { k: 'hapgyeok', hanja: '合格符', seal: '合' },
    { k: 'bubuhwahap', hanja: '夫婦和合符', seal: '和' },
    { k: 'jilbyeong', hanja: '疾病消滅符', seal: '壽' },
    { k: 'mansa', hanja: '萬事大吉符', seal: '吉' }
  ];
  var TAL_BY = {}; TALISMANS.forEach(function (x) { TAL_BY[x.k] = x; });
  var EL_HANJA = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
  /* ---------------- state ---------------- */
  var S = {
    view: 'hub', pending: null, formError: '', compatError: '', toast: '', wstep: 1, formReturn: '',
    form: emptyForm(), profile: null,
    tarotPick: null, tarotDate: '',
    exOpen: false, exTab: 1,
    partner: emptyForm(), compat: null,
    qa: { q: '', intent: '', done: false, draft: '' },
    ta: { wish: '', autoFor: '', from: '', showName: false, showDate: false, name: '' },
    prevView: '', scenario: '', concern: 'all', role: '', rfOpen: false, remember: false
  };
  function emptyForm() { return { cal: 'solar', y: '', m: '', d: '', leap: false, hour: '', gender: '', cat: '', hsub: 'self', st: '', q: '', note: '' }; }

  /* ---------------- text helpers ---------------- */
  function lang() { var l = document.documentElement.getAttribute('lang'); return (l === 'ko' || l === 'en' || l === 'th') ? l : 'ko'; }
  /* [2026-12-31] 한국어 조사 자동 선택 — "임수과"(X) → "임수와"(O) · 받침 유무로 과/와 · 이/가 · 은/는 · 을/를 */
  function hasBatchim(ch) { var c = String(ch).charCodeAt(0); if (!(c >= 0xAC00 && c <= 0xD7A3)) return null; return ((c - 0xAC00) % 28) !== 0; }
  function josaWith(word, j) {
    var b = hasBatchim(String(word).slice(-1)); if (b === null) return j;
    if (j === '과' || j === '와') return b ? '과' : '와';
    if (j === '이' || j === '가') return b ? '이' : '가';
    if (j === '은' || j === '는') return b ? '은' : '는';
    if (j === '을' || j === '를') return b ? '을' : '를';
    return j;
  }
  function fillVars(s, vars) {
    s = String(s).replace(/\{(\w+)\}(과|와|이|가|은|는|을|를)/g, function (m, k, j) {
      return vars[k] !== undefined ? (vars[k] + josaWith(vars[k], j)) : m;
    });
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
  }
  /* [2026-12-31] age<20 학생 눈높이 — 만세력 엔진·계산은 그대로 두고 문구만 window.KS_TEEN 으로 교체 */
  function ageOfProfile(P) {
    try {
      var td = todayBkk();
      var y = P.by || P.sy, m = P.bm || P.sm, d = P.bd || P.sd;
      var age = td.y - y - ((td.m < m || (td.m === m && td.d < d)) ? 1 : 0);
      return age < 0 ? 0 : age;
    } catch (e) { return 99; }
  }
  function isTeen() { return !!(S.profile && ageOfProfile(S.profile) < 20); }
  function t(key, vars) {
    var l = lang();
    var d = TXT[l] || TXT.ko || {};
    var s;
    if (window.KS_TEEN && window.KS_TEEN[l] && window.KS_TEEN[l][key] !== undefined && S.profile && ageOfProfile(S.profile) < 20) {
      s = window.KS_TEEN[l][key];
    }
    if (s === undefined) s = d[key];
    if (s === undefined) s = (TXT.ko || {})[key];
    if (s === undefined) s = key;
    if (!vars) return s;
    return fillVars(s, vars);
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
    /* [2027-01-02] 월건 기준 통일 — 달력 달(1월~12월)의 월건은 절기 월건(그 달 15일 기준)으로 계산한다.
       monthly2027() 표·SPOTLIGHT 월별 행과 같은 기준 → 한 화면에 庚子월/辛丑월이 섞이지 않는다.
       (예: 2027년 1월 = 辛丑월 · 小寒 1/5 이후 ~ 立春 2/4 전) */
    var cur = computePillars(td.y, td.m, 15, 12, P.gender, 'solar', null);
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
  function panelFoot() { return ''; /* v4 #54761 — privacy/disclaimer live once, in the navy footer */ }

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

  /* ============================================================
     [2027-01-01 #56003 #56008 #56013] 고민 우선 선택(선택형) + 먼저 보는 핵심 풀이 SPOTLIGHT
     · 생년월일 입력 폼 바로 아래 1줄 칩(기본값 전체 보기) — 아무것도 안 고르면 기존과 완전히 동일
     · 세션 저장소(sessionStorage)에 생년월일과 함께 기억
     · 만 20세 미만은 별도 칩(학업·시험 / 진로·미래 / 용돈 / 친구·관계 / 가족 / 건강)만 노출
     · 선택한 고민은 오늘의 운세 · 2027 신토정비결 · 월별 운세 · 평생 사주 맨 위에 스포트라이트로 승격
       (계산 엔진·사주·만세력·대운·일진은 전혀 바꾸지 않고, 이미 계산된 값만 먼저 보여줌)
     ============================================================ */
  var CONCERN_ADULT = ['all', 'money', 'biz', 'work', 'social', 'family', 'health', 'timing'];
  var CONCERN_TEEN = ['all', 'study', 'future', 'pocket', 'friend', 'family', 'health'];
  var CONCERN_SPEC = {
    money: { areas: ['wealth'], mArea: 'wealth' },
    biz: { areas: ['wealth', 'work'], mArea: 'wealth' },
    work: { areas: ['work'], mArea: 'total' },
    social: { areas: ['love'], mArea: 'total' },
    family: { areas: ['love'], mArea: 'total' },
    health: { areas: ['health'], mArea: 'health' },
    timing: { areas: [], mArea: 'total' },
    study: { areas: ['work'], mArea: 'total' },
    future: { areas: ['work'], mArea: 'total' },
    pocket: { areas: ['wealth'], mArea: 'wealth' },
    friend: { areas: ['love'], mArea: 'total' }
  };
  var CONCERN_INIT_TEEN = { study: 1, future: 1, pocket: 1, friend: 1 };
  var CONCERN_KEY = 'ksaju_concern_v1';
  function formAgeYears() {
    var f = S.form || {};
    if (!f.y || !f.m || !f.d) return null;
    var y = +f.y, m = +f.m, d = +f.d, sy = y, sm = m, sd = d;
    if (f.cal === 'lunar') { var ls = lunarToSolar(y, m, d, f.leap); if (ls && !ls.err) { sy = ls.y; sm = ls.m; sd = ls.d; } else return null; }
    if (!(sd >= 1 && sd <= daysInYM(sy, sm))) return null;
    var td = todayBkk();
    var age = td.y - sy - ((td.m < sm || (td.m === sm && td.d < sd)) ? 1 : 0);
    return age < 0 ? null : age;
  }
  function concernTeenMode() {
    var a = formAgeYears();
    if (a !== null) return a < 20;
    return isTeen();
  }
  function saveConcern() { try { sessionStorage.setItem(CONCERN_KEY, S.concern || 'all'); } catch (e) { } }
  function loadConcern() {
    try {
      var v = sessionStorage.getItem(CONCERN_KEY);
      if (v && (CONCERN_ADULT.indexOf(v) !== -1 || CONCERN_TEEN.indexOf(v) !== -1)) S.concern = v;
    } catch (e) { }
  }
  function validateConcern() {
    if (!S.profile) return;
    var ok = (ageOfProfile(S.profile) < 20) ? CONCERN_TEEN : CONCERN_ADULT;
    if (ok.indexOf(S.concern) === -1) { S.concern = 'all'; saveConcern(); }
  }
  function pickConcern(k) {
    var list = concernTeenMode() ? CONCERN_TEEN : CONCERN_ADULT;
    if (list.indexOf(k) === -1) k = 'all';
    S.concern = k;
    saveConcern();
    renderPanel(true);
  }
  function concernPickHtml() {
    var teen = concernTeenMode();
    var list = teen ? CONCERN_TEEN : CONCERN_ADULT;
    var pre = teen ? 'csp.t.' : 'csp.c.';
    var h = '<div class="csp-pick" id="cspPick"><span class="csp-pick-l" id="cspPickL">' + esc(t('csp.label')) + '</span><div class="csp-chips" role="group" aria-labelledby="cspPickL">';
    list.forEach(function (k) {
      var on = (S.concern === k);
      h += '<button type="button" class="csp-chip' + (on ? ' on' : '') + '" data-csp="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="KS.pickConcern(\'' + k + '\')">' + esc(t(pre + k)) + '</button>';
    });
    h += '</div><p class="csp-pick-h">' + esc(t('csp.hint')) + '</p></div>';
    return h;
  }
  function cspBand(score) { return score >= 78 ? 'hi' : score >= 62 ? 'mid' : 'lo'; }
  function cspScoreRow(label, score, text, color) {
    return '<div class="ks-sp-row"><div class="ks-sp-rowh"><b>' + esc(label) + '</b><em>' + score + '<small>' + esc(t('scoreUnit')) + '</small></em></div>'
      + '<div class="ks-sp-bar"><i style="width:' + clamp(score, 0, 100) + '%;background:' + color + '"></i></div>'
      + (text ? '<p>' + esc(text) + '</p>' : '') + '</div>';
  }
  function cspMonths(label, arr) {
    if (!arr || !arr.length) return '';
    return '<div class="ks-sp-months"><span class="ks-sp-ml">' + esc(label) + '</span>'
      + arr.map(function (m) { return '<span class="ks-sp-mc">' + esc(t('mon.' + m)) + '</span>'; }).join('') + '</div>';
  }
  function cspDayChips(label, arr, dt) {
    if (!arr || !arr.length) return '';
    return '<div class="ks-sp-months ks-sp-days"><span class="ks-sp-ml">' + esc(label) + '</span>'
      + arr.map(function (x) { return '<span class="ks-sp-dc">' + esc(t('mo.dayItem', { m: (lang() === 'th' ? monthLbl(dt.m) : dt.m), d: x.d, wd: wdName(x.wd), ganji: ganjiDay(x.idx) })) + '</span>'; }).join('') + '</div>';
  }
  function concernSpot(P, view) {
    var ck = S.concern || 'all';
    if (ck === 'all') return '';
    var teen = ageOfProfile(P) < 20;
    var okList = teen ? CONCERN_TEEN : CONCERN_ADULT;
    if (okList.indexOf(ck) === -1) return '';
    var spec = CONCERN_SPEC[ck] || { areas: [], mArea: 'total' };
    var label = t((teen ? 'csp.t.' : 'csp.c.') + ck);
    var h = '<section class="ks-sp" id="ksSpot" data-ks-spot="' + esc(ck) + '" data-ks-spot-view="' + esc(view) + '">';
    h += '<div class="ks-sp-head"><span class="ks-sp-kick">SPOTLIGHT</span><h3 class="ks-sp-t">' + esc(t('csp.kick', { c: label })) + '</h3>'
      + '<button type="button" class="ks-sp-change" onclick="KS.openForm()">' + esc(t('csp.change')) + '</button></div>';

    if (view === 'today') {
      var td = todayInfo(P), areas = todayAreas(P, td.idx), tf = todayTimeFlow(P);
      if (ck === 'timing' && !teen) {
        h += '<div class="ks-sp-times">'
          + '<div class="ks-sp-time best"><span>' + esc(t('csp.best')) + '</span><b>' + esc(t('td.time.' + tf.best)) + ' <small>' + esc(t('td.timeRange.' + tf.best)) + '</small></b><p>' + esc(t('td.timeNote.hi')) + '</p></div>'
          + '<div class="ks-sp-time care"><span>' + esc(t('csp.caution')) + '</span><b>' + esc(t('td.time.' + tf.care)) + ' <small>' + esc(t('td.timeRange.' + tf.care)) + '</small></b><p>' + esc(t('td.timeNote.lo')) + '</p></div>'
          + '</div>';
      } else {
        spec.areas.forEach(function (a) {
          var o = areas[a];
          var lbl = teen ? t('csp.a.' + a) : t('td.area.' + a);
          var tx = teen ? t('csp.lvl.' + o.lvl) : t('td.areaTxt.' + a + '.' + o.lvl);
          h += cspScoreRow(lbl, o.score, tx, todayBarColor(o.score));
        });
      }
      /* [2027-01-02] SPOTLIGHT 안에도 오전 / 오후 요약 두 칸 */
      h += halfSpotHtml(P);
    } else if (view === 'newyear' || view === 'total') {
      var ny = ny2027(P);
      if (view === 'total') {
        var dn = daeunInfo(P), curD = dn.list[dn.cur], drel = relOf(P.dmEl, BRANCH_EL[curD.branch]);
        var dgp = STEMS[curD.stem] + BRANCHS[curD.branch];
        if (teen) h += '<p class="ks-sp-lead">' + esc(t('csp.dnTeen', { age: dn.age, gp: dgp })) + '</p>';
        else h += '<p class="ks-sp-lead">' + esc(t('nw.dn.' + drel, { age: dn.age, dgp: dgp, dsib: t('sib.' + tenGodKey(P.dp.stem, curD.stem)) })) + '</p>';
        if (!teen) h += '<p class="ks-sp-note">' + esc(t('dr.data', { strong: t('elN.' + ELK[P.strong]), n: P.counts[P.strong], weak: t('elN.' + ELK[P.weak]), w: P.counts[P.weak] })) + '</p>';
        if (!teen && (ck === 'money' || ck === 'biz')) {
          var w = wealthInfo(P);
          h += '<div class="ks-sp-w"><span class="ks-sp-wk">' + esc(t('w.title')) + ' · ' + esc(t('w.badge', { score: w.score })) + '</span><b>' + esc(t('w.lvl.' + w.lvl)) + '</b><p>' + esc(t('w.para.' + ELK[P.dmEl])) + '</p>'
            + '<ul class="ks-sp-tips"><li>' + esc(t('w.tip1.' + ELK[P.dmEl])) + '</li><li>' + esc(t('w.tip2.' + ELK[P.dmEl])) + '</li></ul></div>';
        }
      }
      spec.areas.forEach(function (a) {
        var o = ny.areas[a];
        var lbl = teen ? t('csp.a.' + a) : t('ny.a.' + a);
        var tx = teen ? t('csp.lvl.' + cspBand(o.score)) : t('ny.rel.' + a + '.' + o.rel);
        h += cspScoreRow(lbl, o.score, tx, o.score >= 78 ? '#059669' : o.score >= 62 ? '#3B6DFC' : '#F59E0B');
      });
      var mo = monthly2027(P, spec.mArea);
      h += cspMonths(t('csp.good'), mo.open) + cspMonths(t('csp.care'), mo.care);
      if (ck === 'timing' && !teen) h += '<p class="ks-sp-first">⭐ ' + esc(t('dr.win.first', { m: monShort(mo.open[0]) })) + '</p>';
    } else if (view === 'month') {
      var mi = monthInfo(P), tdm = todayBkk();
      h += '<p class="ks-sp-lead">' + esc(t('mo.badge', { y: mi.y, m: (lang() === 'ko' ? mi.m : monthLbl(mi.m)), ganji: ganjiWord(mi.mp.stem, mi.mp.branch) })) + ' · ' + esc(t('mo.scoreT')) + ' ' + mi.score + esc(t('scoreUnit')) + '<br>' + esc(t('mo.para.' + mi.rel)) + '</p>';
      if (spec.areas.length) {
        var mo2 = monthly2027(P, spec.mArea), row = null;
        if (tdm.y === 2027) mo2.rows.forEach(function (r) { if (r.m === tdm.m) row = r; });
        if (row) {
          h += '<div class="ks-sp-mrow"><b class="ks-sp-pill" style="' + mtPillStyle(row.pill) + '">' + esc(mtPillText(row.pill)) + '</b><span>' + esc(t('mon.' + row.m)) + ' · ' + esc(teen ? t('csp.a.' + spec.areas[0]) : t('ny.a.' + spec.areas[0])) + '</span></div>';
          h += '<p class="ks-sp-mtext">' + esc(mtRowText(P, spec.mArea, row)) + '</p>';
        }
      }
      if (mi.good && mi.good.length) h += cspDayChips(t('csp.daysGood'), mi.good, tdm);
      if (mi.care && mi.care.length) h += cspDayChips(t('csp.daysCare'), mi.care, tdm);
    }

    h += '<div class="ks-sp-foot"><span class="ks-sp-actl">' + esc(t('csp.actLbl')) + '</span><p class="ks-sp-act">✅ ' + esc(t((CONCERN_INIT_TEEN[ck] ? 'csp.at.' : 'csp.act.') + ck)) + '</p><p class="ks-sp-cont">' + esc(t('csp.cont')) + '</p></div>';
    h += '</section>';
    return h;
  }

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
    return '';
  }
  function wizStep1() {
    var f = S.form, h = '';
    h += '<h2 class="ks-h2">' + esc(t('f.title')) + '</h2><p class="ks-sub">' + esc(t('f.sub')) + '</p>';
    if (S.pending) h += '<div class="ks-pending">🎯 ' + esc(pendingLabel()) + '</div>';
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
  function pendingLabel() {
    if (S.pending === 'consult' && SCEN_BY[S.scenario]) return t('cs.kick') + ' · ' + t('sc.' + S.scenario);
    var mn = t('m.' + S.pending + '.t');
    /* [2027-01-01] KO 조사 선택 — 「월간 종합운세」를 / 「오늘의 타로」를 · 받침에 따라 을/를 */
    return t('f.pending', { menu: mn, josa: josaWith(String(mn).slice(-1), '을') });
  }
  function vForm() {
    var h = '<div class="ks-wiz ks-wiz-s1">';
    h += '<div class="ks-wizhead"><button class="ks-back" type="button" onclick="KS.go(\'hub\')">← ' + esc(t('p.back')) + '</button>';
    h += '</div>';
    if (S.formError) h += '<p class="ks-err">' + esc(S.formError) + '</p>';
    h += wizStep1();
    h += concernPickHtml();
    h += rolePickHtml();
    h += rememberHtml();
    h += '<div class="ks-wiznav"><button class="ks-btn-go" type="button" onclick="KS.submitForm()">' + esc(t('w.submit')) + '</button></div>';
    h += '</div>';
    return h;
  }

  /* ---------- shared bits ---------- */
  function viewHead(titleKey) {
    return '<div class="ks-viewhead"><button class="ks-back" type="button" onclick="KS.go(\'hub\')">← ' + esc(t('p.back')) + '</button><button class="ks-share" type="button" onclick="KS.copy()">' + esc(t('p.share')) + '</button></div><h2 class="ks-h2">' + esc(t(titleKey)) + '</h2>';
  }
  function psum(P) {
    var h = '<div class="ks-psum"><span class="ks-pa">' + esc(fmtDate(P.by, P.bm, P.bd)) + ' (' + esc(t('cal.' + P.cal)) + ')' + (P.hourKnown ? ' · ' + esc(hourLabel(P.hour)) : '') + ' · ' + esc(t('gen.' + P.gender)) + '</span>';
    h += '<span>' + esc(ganjiStr(P)) + '</span><span>' + esc(t('zod.' + P.yp.branch)) + '</span><span>' + esc(t('st.' + P.dp.stem)) + ' · ' + esc(t('stemTitle.' + P.dp.stem)) + '</span>';
    h += '<button class="ks-psum-edit" type="button" onclick="KS.openForm()">✎ ' + esc(t('psum.edit')) + '</button></div>';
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
    var P = S.profile, ny = ny2027(P), td0 = todayBkk();
    var h = viewHead('m.total.t') + psum(P);
    h += concernSpot(P, 'total');
    h += realisticHtml(P, 'total');
    h += pillarsMatrixHtml(P);
    h += daeunHtml(P);
    h += narrativeHtml(P, 'life');
    h += pillarsHtml(P);
    h += elemHtml(P);
    h += personaHtml(P);

    /* mini 2027 */
    h += '<div class="ks-card ks-mini-card"><div class="ks-mc-h"><span class="ks-kicker">2027</span><h3>' + esc(t('total.newyearMiniT')) + '</h3></div>'
      + '<div class="ks-scorebox">' + donut(ny.total) + '<div class="ks-sbmain"><p class="hl">' + esc(ny.head) + '</p><div class="ks-chiprow">' + kwChips('ny.kw.' + ELK[P.dmEl]) + '</div></div></div>'
      + '<button class="ks-linkbtn" type="button" onclick="KS.openMenu(\'newyear\')">' + esc(t('total.more')) + '</button></div>';

    /* mini today */
    var td = todayInfo(P);
    h += '<div class="ks-card ks-mini-card"><div class="ks-mc-h"><span class="ks-kicker y">TODAY</span><h3>' + esc(t('total.todayMiniT')) + '</h3></div>'
      + '<div class="ks-scorebox">' + donut(td.score) + '<div class="ks-sbmain"><p class="hl">' + esc(t('td.headline.' + td.rel)) + '</p><p class="ks-mut">' + esc(t('td.luckyColor')) + ' · <i class="ks-ela el-' + ELK[td.luckyEl] + '"></i>' + esc(t('col.' + ELK[td.luckyEl])) + '</p></div></div>'
      + '<button class="ks-linkbtn" type="button" onclick="KS.openMenu(\'today\')">' + esc(t('total.more')) + '</button></div>';
    h += loveCalendarHtml(P, td0.y, td0.m);
    h += dailyTableHtml(P, td0.y, td0.m);
    h += goodDaysHtml(P, td0.y, td0.m);
    h += remedyHtml(P, td0.y, td0.m);
    h += finaleHtml(P);
    h += qaBox(P);
    h += talismanCta();
    h += '<p class="ks-note">' + esc(t('total.note')) + '</p>';
    return h;
  }
  function kwChips(key) {
    return t(key).split('|').map(function (k) { return '<span class="ks-mini y">' + esc(k) + '</span>'; }).join('');
  }

  /* ---------- newyear ---------- */
  function vNewyear() {
    var P = S.profile, ny = ny2027(P), tdy = todayBkk(), h = viewHead('m.newyear.t') + psum(P);
    h += concernSpot(P, 'newyear');
    h += realisticHtml(P, 'newyear');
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
    h += pillarsMatrixHtml(P);
    h += daeunHtml(P);
    h += narrativeHtml(P, 'year');
    h += monthlyTableHtml(P, 'total', { title: 'mt.title.total' });
    h += goodDaysHtml(P, tdy.y, tdy.m);
    h += remedyHtml(P, tdy.y, tdy.m);
    h += finaleHtml(P);
    h += qaBox(P);
    h += talismanCta();
    return h;
  }

  /* ---------- month ---------- */
  function vMonth() {
    var P = S.profile, mi = monthInfo(P), tdm = todayBkk(), h = viewHead('m.month.t') + psum(P);
    h += concernSpot(P, 'month');
    h += realisticHtml(P, 'month');
    var g = ganjiWord(mi.mp.stem, mi.mp.branch);
    var mLabel = monthLbl(mi.m);
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('mo.badge', { y: mi.y, m: (lang() === 'ko' ? mi.m : mLabel), ganji: g })) + '</span>'; /* [2027-01-01] ko '1월월' 중복 수정 */
    h += '<div class="ks-scorebox" style="margin-top:4px">' + donut(mi.score) + '<div class="ks-sbmain"><span class="ks-mini">' + esc(t('mo.scoreT')) + ' ' + mi.score + esc(t('scoreUnit')) + '</span><p style="margin-top:6px">' + esc(t('mo.para.' + mi.rel)) + '</p></div></div></div>';
    h += pillarsMatrixHtml(P);
    h += daeunHtml(P);
    h += narrativeHtml(P, 'month');
    h += loveCalendarHtml(P, tdm.y, tdm.m);
    h += dailyTableHtml(P, tdm.y, tdm.m);
    h += goodDaysHtml(P, tdm.y, tdm.m);
    h += remedyHtml(P, tdm.y, tdm.m);
    h += monthlyTableHtml(P, 'total', { title: 'mt.title.month' });
    h += finaleHtml(P);
    h += qaBox(P);
    h += talismanCta();
    return h;
  }

  /* ---------- wealth ---------- */
  function vWealth() {
    var P = S.profile, w = wealthInfo(P), tdw = todayBkk(), h = viewHead('m.wealth.t') + psum(P);
    h += realisticHtml(P, 'wealth');
    h += '<div class="ks-card"><span class="ks-kicker y">' + esc(t('w.badge', { score: w.score })) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:4px">' + donut(w.score) + '<div class="ks-sbmain"><p class="hl">' + esc(t('w.lvl.' + w.lvl)) + '</p><p class="ks-mut">' + esc(t('w.count', { n: w.n })) + '</p></div></div>';
    h += '<p style="margin-top:10px">' + esc(t('w.para.' + ELK[P.dmEl])) + '</p></div>';
    h += '<div class="ks-card"><h3>' + esc(t('w.tipT')) + '</h3><ol class="ks-ol"><li>' + esc(t('w.tip1.' + ELK[P.dmEl])) + '</li><li>' + esc(t('w.tip2.' + ELK[P.dmEl])) + '</li></ol><p class="ks-note">' + esc(t('w.note')) + '</p></div>';
    h += pillarsMatrixHtml(P);
    h += daeunHtml(P);
    h += narrativeHtml(P, 'wealth');
    h += monthlyTableHtml(P, 'wealth', { title: 'mt.title.wealth' });
    h += goodDaysHtml(P, tdw.y, tdw.m);
    h += remedyHtml(P, tdw.y, tdw.m);
    h += finaleHtml(P);
    h += qaBox(P);
    h += talismanCta();
    return h;
  }

  /* ---------- today (v4 full rich · #54772) ---------- */
  function todayAreas(P, idx) {
    var se = STEM_EL[idx % 10], be = BRANCH_EL[idx % 12], td = todayBkk();
    var seed = 'tda' + dateKey(td.y, td.m, td.d) + '|' + P.dayIdx;
    var W = {
      wealth: { wealth: 2.6, output: 2.0, resource: 0.0, same: -1.6, pressure: -1.6 },
      work: { resource: 1.6, output: 1.8, same: 1.2, wealth: 1.2, pressure: -1.4 },
      love: { output: 1.6, wealth: 0.8, resource: 0.8, same: 0.8, pressure: -1.6 },
      health: { resource: 2.2, same: 0.4, output: -0.6, wealth: -0.6, pressure: -1.0 }
    };
    function ben(area, e) {
      var rel = relOf(P.dmEl, e), b = W[area][rel];
      if (e === P.weak) b += (area === 'wealth' ? 0.4 : 1.3);
      if (e === P.strong) b -= (area === 'wealth' ? 1.1 : 1.6);
      return b;
    }
    var out = {}, ss = sinsalOf(P, idx);
    ['wealth', 'work', 'love', 'health'].forEach(function (a) {
      var B = 0.45 * ben(a, se) + 0.55 * ben(a, be);
      var sc = clamp(Math.round(64 + 8.5 * B + (hash(seed + a) % 5) - 2), 22, 97);
      if (a === 'love') {
        if (be === YU[P.dp.branch]) sc = clamp(sc + 8, 22, 97);
        if (ss.indexOf('dohwa') !== -1 || ss.indexOf('hongyeom') !== -1) sc = clamp(sc + 6, 22, 97);
        if (be === (P.dp.branch + 6) % 12) sc = clamp(sc - 12, 22, 97);
      }
      if (a === 'work' && be === (P.dp.branch + 6) % 12) sc = clamp(sc - 6, 22, 97);
      out[a] = { score: sc, lvl: sc >= 78 ? 'hi' : sc >= 55 ? 'mid' : 'lo' };
    });
    return out;
  }
  function todayTimeFlow(P) {
    var td = todayBkk(), seed = 'tdt' + dateKey(td.y, td.m, td.d) + '|' + P.dayIdx;
    var groups = [{ k: 'am', br: [3, 4, 5] }, { k: 'pm', br: [6, 7, 8, 9] }, { k: 'ev', br: [10, 11, 0, 1] }];
    var list = groups.map(function (g) {
      var sum = 0;
      g.br.forEach(function (b) {
        var rel = relOf(P.dmEl, BRANCH_EL[b]);
        var v = { resource: 1.6, output: 1.2, same: 0.7, wealth: 1.0, pressure: -1.4 }[rel];
        if (BRANCH_EL[b] === P.weak) v += 1.0;
        if (BRANCH_EL[b] === P.strong) v -= 0.9;
        sum += v;
      });
      var avg = sum / g.br.length;
      var sc = clamp(Math.round(63 + 9 * avg + (hash(seed + g.k) % 5) - 2), 25, 96);
      return { k: g.k, score: sc, lvl: sc >= 76 ? 'hi' : sc >= 55 ? 'mid' : 'lo' };
    });
    var best = list[0], care = list[0];
    list.forEach(function (x) { if (x.score > best.score) best = x; if (x.score < care.score) care = x; });
    return { list: list, best: best.k, care: care.k };
  }
  function todayBarColor(sc) { return sc >= 78 ? '#059669' : sc >= 55 ? '#3B6DFC' : '#F59E0B'; }
  /* [2027-01-02] 오늘의 운세 — 오전(00:00–11:59) / 오후(12:00–23:59) 두 칸.
     사주 일진(천간·지지 오행) + 그 시간대 6시진(오전 자~사시 / 오후 오~해시) 지지 오행 + 내 일간·신강약으로 결정론 계산
     (같은 생년월일 + 같은 날짜 → 항상 같은 값 · 랜덤 없음) */
  function hourRangeOfBranch(b) {
    function p2f(n) { return (n < 10 ? '0' : '') + n; }
    var sm = ((b * 2 + 23) % 24) * 60 + 30, em = sm + 119;
    return p2f(Math.floor(sm / 60) % 24) + ':' + p2f(sm % 60) + '–' + p2f(Math.floor(em / 60) % 24) + ':' + p2f(em % 60);
  }
  function todayHalfInfo(P) {
    var td = todayBkk(), idx = dayIdxOf(td.y, td.m, td.d);
    var se = STEM_EL[idx % 10];
    var seed = 'tdh' + dateKey(td.y, td.m, td.d) + '|' + P.dayIdx;
    var sBen = { resource: 2.0, output: 1.4, same: 0.8, wealth: 1.2, pressure: -1.8 }[relOf(P.dmEl, se)];
    if (se === P.weak) sBen += 1.2;
    if (se === P.strong) sBen -= 1.2;
    function half(k, brs) {
      var sum = 0, bestB = brs[0], bestV = -99;
      brs.forEach(function (b) {
        var el = BRANCH_EL[b], rel = relOf(P.dmEl, el);
        var v = { resource: 1.6, output: 1.2, same: 0.7, wealth: 1.0, pressure: -1.4 }[rel];
        if (el === P.weak) v += 1.0;
        if (el === P.strong) v -= 0.9;
        sum += v;
        if (v > bestV) { bestV = v; bestB = b; }
      });
      var avg = sum / brs.length;
      var sc = clamp(Math.round(62 + 7.2 * avg + 2.6 * sBen + (hash(seed + k) % 5) - 2), 25, 96);
      var lvl = sc >= 76 ? 'hi' : sc >= 55 ? 'mid' : 'lo';
      return { k: k, score: sc, lvl: lvl, branch: bestB, rel: relOf(P.dmEl, BRANCH_EL[bestB]), win: hourRangeOfBranch(bestB) };
    }
    var nowH = new Date().getHours();
    return { am: half('am', [0, 1, 2, 3, 4, 5]), pm: half('pm', [6, 7, 8, 9, 10, 11]), now: (nowH >= 0 && nowH < 12) ? 'am' : 'pm' };
  }
  function halfCardHtml(x, hf) {
    var k = x.k, on = (hf.now === k);
    var h = '<div class="ks-hf-card' + (on ? ' now' : '') + '" data-ks-half="' + k + '" data-score="' + x.score + '" data-lvl="' + x.lvl + '">';
    h += '<div class="ks-hf-top"><b>' + (k === 'am' ? '🌅 ' : '🌇 ') + esc(t('td.half.' + k)) + '</b><span class="ks-hf-time">' + (k === 'am' ? '00:00–11:59' : '12:00–23:59') + '</span>' + (on ? '<em class="ks-hf-now">' + esc(t('td.half.now')) + '</em>' : '') + '</div>';
    h += '<div class="ks-hf-score"><b>' + x.score + '</b><small>' + esc(t('scoreUnit')) + '</small></div>';
    h += '<p class="ks-hf-tone">' + esc(t('td.half.tone.' + k + '.' + x.lvl)) + '</p>';
    h += '<p class="ks-hf-focus"><span>🎯 ' + esc(t('td.half.focusT')) + ' · ' + x.win + '</span><b>' + esc(t('td.half.focus.' + x.rel)) + '</b></p>';
    h += '<p class="ks-hf-tip">👉 ' + esc(t('td.half.tip.' + k + '.' + x.lvl)) + '</p>';
    h += '</div>';
    return h;
  }
  function halfTodayHtml(P) {
    var hf = todayHalfInfo(P);
    return '<section class="ks-hf" id="ksHalfToday" data-ks-half-now="' + hf.now + '"><h3 class="ks-mt-title">' + esc(t('td.half.T')) + '</h3>'
      + '<div class="ks-hf-grid">' + halfCardHtml(hf.am, hf) + halfCardHtml(hf.pm, hf) + '</div></section>';
  }
  function halfSpotHtml(P) {
    var hf = todayHalfInfo(P);
    function cell(x) {
      var k = x.k, on = (hf.now === k);
      return '<div class="ks-sp-hfc' + (on ? ' now' : '') + '"><span class="ks-sp-hfk">' + (k === 'am' ? '🌅 ' : '🌇 ') + esc(t('td.half.' + k)) + '</span>'
        + (on ? '<em class="ks-sp-now">' + esc(t('td.half.now')) + '</em>' : '')
        + '<b>' + x.score + '<small>' + esc(t('scoreUnit')) + '</small></b>'
        + '<p>' + esc(t('td.half.tone.' + k + '.' + x.lvl)) + '</p></div>';
    }
    return '<div class="ks-sp-hf" data-ks-half-now="' + hf.now + '">' + cell(hf.am) + cell(hf.pm) + '</div>';
  }
  function vToday() {
    var P = S.profile, td = todayInfo(P), dt = td.date, h = viewHead('m.today.t') + psum(P);
    h += concernSpot(P, 'today');
    h += realisticHtml(P, 'today');
    var wdi = wdIdx(dt.y, dt.m, dt.d);
    var ganji = ganjiDay(td.idx), se = STEM_EL[td.idx % 10];
    var sibName = t('sib.' + tenGodKey(P.dp.stem, td.idx % 10));
    var lEl = ELK[td.luckyEl];
    var areas = todayAreas(P, td.idx), tf = todayTimeFlow(P);
    var elKey = 'td.elMid';
    if (se === P.weak) elKey = 'td.elGood'; else if (se === P.strong) elKey = 'td.elBad';
    var elVars = { el: t('elN.' + ELK[se]) };

    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('td.badge', { y: dt.y, m: monShort(dt.m), d: dt.d, wd: wdName(wdi), ganji: ganji })) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:6px">' + donut(td.score) + '<div class="ks-sbmain"><span class="ks-mini">' + esc(t('td.relTag.' + td.rel)) + ' · ' + td.score + esc(t('scoreUnit')) + '</span><p class="hl" style="margin-top:5px">' + esc(t('td.headline.' + td.rel)) + '</p></div></div>';
    h += '<p class="ks-trich" style="margin-top:10px">' + esc(t('td.rich.1', { ganji: ganji, dm: t('st.' + P.dp.stem), sib: sibName })) + '</p>';
    h += '<p class="ks-trich">' + esc(t('td.para.' + td.rel)) + '</p>';
    h += '<p class="ks-trich">' + esc(t(elKey, elVars)) + '</p>';
    h += '<p class="ks-trich">' + esc(t('td.rich.4.' + td.rel)) + '</p>';
    h += '<p class="ks-do">👉 ' + esc(t('td.do.' + td.rel)) + '</p></div>';

    /* [2027-01-02] 오전 / 오후 두 칸 카드 */
    h += halfTodayHtml(P);

    /* 4 area fortune gauges */
    h += '<section class="ks-tg"><h3 class="ks-mt-title">' + esc(t('td.gaugeT')) + '</h3><div class="ks-tg-grid">';
    ['wealth', 'work', 'love', 'health'].forEach(function (a) {
      var x = areas[a], col = todayBarColor(x.score);
      h += '<div class="ks-tg-card"><div class="ks-tg-head"><b>' + esc(t('td.area.' + a)) + '</b><em>' + x.score + '<small>' + esc(t('scoreUnit')) + '</small></em></div>'
        + '<div class="ks-tg-bar"><i style="width:' + x.score + '%;background:' + col + '"></i></div>'
        + '<p>' + esc(t('td.areaTxt.' + a + '.' + x.lvl)) + '</p></div>';
    });
    h += '</div></section>';

    /* 3 time-of-day flow */
    h += '<section class="ks-tt"><h3 class="ks-mt-title">' + esc(t('td.timeT')) + '</h3><div class="ks-tt-row">';
    tf.list.forEach(function (x) {
      var cls = x.k === tf.best ? ' best' : x.k === tf.care ? ' care' : '';
      var col = todayBarColor(x.score);
      var noteLvl = x.k === tf.best ? 'hi' : x.k === tf.care ? 'lo' : x.lvl;
      h += '<div class="ks-tt-cell' + cls + '"><div class="ks-tt-top"><b>' + esc(t('td.time.' + x.k)) + '</b><span>' + esc(t('td.timeRange.' + x.k)) + '</span></div>'
        + '<div class="ks-tt-score"><em>' + x.score + '</em><span class="ks-tt-bar"><i style="width:' + x.score + '%;background:' + col + '"></i></span></div>'
        + '<p>' + esc(t('td.timeNote.' + noteLvl)) + '</p></div>';
    });
    h += '</div><div class="ks-tt-badges">'
      + '<span class="ks-tt-badge best">✅ ' + esc(t('td.bestLine', { t: t('td.time.' + tf.best), range: t('td.timeRange.' + tf.best) })) + '</span>'
      + '<span class="ks-tt-badge care">⚠️ ' + esc(t('td.careLine', { t: t('td.time.' + tf.care), range: t('td.timeRange.' + tf.care) })) + '</span>'
      + '</div></section>';

    /* do / avoid */
    h += '<section class="ks-tdo"><div class="ks-tdo-grid">'
      + '<div class="ks-tdo-card"><b>⭕ ' + esc(t('td.doTitle')) + '</b><p>' + esc(t('td.act.do.' + td.rel)) + '</p></div>'
      + '<div class="ks-tdo-card avoid"><b>❌ ' + esc(t('td.avoidTitle')) + '</b><p>' + esc(t('td.act.avoid.' + td.rel)) + '</p></div>'
      + '</div></section>';

    /* lucky colour · number · direction · food */
    h += '<div class="ks-luckyrow ks-lucky4">'
      + '<div class="ks-lkcard"><small>' + esc(t('td.luckyColor')) + '</small><b><i class="ks-swatch el-' + lEl + '"></i>' + esc(t('col.' + lEl)) + '</b></div>'
      + '<div class="ks-lkcard"><small>' + esc(t('td.luckyNum')) + '</small><b>' + luckyNumFor(td.luckyEl) + '</b></div>'
      + '<div class="ks-lkcard"><small>' + esc(t('td.direction')) + '</small><b>' + esc(t('rx.dir.' + lEl)) + '</b></div>'
      + '<div class="ks-lkcard"><small>' + esc(t('td.food')) + '</small><b>' + esc(t('td.food.' + lEl)) + '</b></div>'
      + '</div>';
    h += '<div class="ks-kcard"><small>' + esc(t('td.kitem')) + '</small><b>' + esc(t('ki.' + lEl)) + '</b><a class="ks-klink" href="' + kitLink(td.luckyEl) + '">' + esc(t('td.kitemLink')) + '</a></div>';
    h += '<p class="ks-note">' + esc(t('td.note')) + '</p>';
    return h;
  }
  function luckyNumFor(elIdx) { var a = { wood: '3 · 8', fire: '2 · 7', earth: '5 · 0', metal: '4 · 9', water: '1 · 6' }[ELK[elIdx]]; return a; }
  function kitLink(elIdx) { return 'https://regentinter.com/iamregent/' + { wood: '#cat-beauty', fire: '#cat-beauty', earth: '#cat-living', metal: '#cat-stationery', water: '#cat-beauty' }[ELK[elIdx]]; }

  /* ---------- week ---------- */
  function vWeek() {
    var P = S.profile, wk = weekInfo(P), h = viewHead('m.week.t') + psum(P);
    h += realisticHtml(P, 'week');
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
  /* [2026-12-31] 메이저 아르카나 22장 — 정식 카드명 + 미니멀 라인 심볼 + 3D 슬로우 플립(0.8s) + 큰 결론 */
  var TAROT_ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
  /* [2026-12-31 #55967] 실제 1909 라이더-웨이트-스미스(Rider-Waite-Smith) 메이저 아르카나 22장 공개 도메인 일러스트
     — tarot/ar00.webp … ar21.webp (360×620, WebP q80). 역방향은 CSS에서 180° 회전. */
  function tarotArtUrl(n) { return 'tarot/ar' + (n < 10 ? '0' : '') + n + '.webp'; }
  /* [2027-01-02] 타로 결론(tr.*msg)과 '오늘의 흐름'(tr.*flow) 중복 제거 —
     이전에는 결론 전문이 flow 맨 앞에 그대로 붙을 때(indexOf===0)만 잘랐으나,
     첫 문장만 같거나 문장을 살짝 바꿔 쓴 경우(조사 차이 등)도 중복으로 남았다.
     → 문장 단위로 결론(전문·문장·구절)과 유사도(문자 bigram Dice)를 비교해 앞의 중복 문장을 잘라낸다.
     · KO/EN: 결론의 문장·구절(—, ;)과 겹치는 앞 문장들을 제거, 남는 문장이 없거나 전체가 결론의 반복이면 섹션을 숨긴다('')
     · TH: 문장부호가 없는 대신 전체가 결론의 바꿔쓰기면 Dice>=0.70 으로 보고 숨긴다 */
  function _tqNorm(s) { return String(s || '').toLowerCase().replace(/[\s.,!?;:·…—–\-"'“”‘’()\[\]]/g, ''); }
  function _tqDice(a, b) {
    a = _tqNorm(a); b = _tqNorm(b);
    if (!a || !b) return 0;
    var A = [], B = [], i, m = {}, inter = 0;
    for (i = 0; i < a.length - 1; i++) A.push(a.substr(i, 2)); if (!A.length) A.push(a);
    for (i = 0; i < b.length - 1; i++) B.push(b.substr(i, 2)); if (!B.length) B.push(b);
    for (i = 0; i < A.length; i++) m[A[i]] = (m[A[i]] || 0) + 1;
    for (i = 0; i < B.length; i++) { if (m[B[i]]) { inter++; m[B[i]]--; } }
    return 2 * inter / (A.length + B.length);
  }
  function _tqSents(s) {
    var out = [], re = /[\s\S]+?[.!?](?=\s|$)|[\s\S]+$/g, m;
    while ((m = re.exec(String(s || '')))) { var x = m[0].trim(); if (x) out.push(x); }
    return out;
  }
  function _tqClauses(s) {
    return String(s || '').split(/\s*[—–;]\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function dedupeTarotFlow(flow, concl) {
    flow = String(flow || '').trim(); concl = String(concl || '').trim();
    if (!flow || !concl) return flow;
    if (flow.indexOf(concl) === 0) flow = flow.slice(concl.length).replace(/^[\s.,;:!?·—–-]+/, '').trim();
    if (!flow || flow === concl) return '';
    if (lang() === 'th') return _tqDice(flow, concl) >= 0.70 ? '' : flow;
    var T = [], seen = {};
    function push(x) { x = String(x || '').trim(); var n = _tqNorm(x); if (n && !seen[n]) { seen[n] = 1; T.push(x); } }
    push(concl);
    _tqClauses(concl).forEach(push);
    _tqSents(concl).forEach(function (s) { push(s); _tqClauses(s).forEach(push); });
    var fs = _tqSents(flow), k = 0;
    while (k < fs.length) {
      var best = 0;
      for (var i = 0; i < T.length; i++) { var d = _tqDice(fs[k], T[i]); if (d > best) best = d; }
      if (best < 0.75) break;
      k++;
    }
    var rest = fs.slice(k).join(' ').trim();
    if (!rest) return '';
    if (_tqDice(rest, concl) >= 0.78) return '';
    return rest;
  }
  function tarotFrontHtml(n, rev) {
    var nm = esc(t('tr.name.' + n));
    return '<div class="ks-tf-front' + (rev ? ' rev' : '') + '">' +
      '<div class="ks-tart-frame"><img class="ks-tart" src="' + tarotArtUrl(n) + '" alt="' + nm + '" width="360" height="620" decoding="async" draggable="false"></div>' +
      '<div class="ks-tart-cap"><small class="ks-tnum">' + TAROT_ROMAN[n] + '</small><b class="ks-tnm">' + nm + '</b><em class="ks-tdir">' + esc(t(rev ? 'tr.reversed' : 'tr.upright')) + '</em></div>' +
      '</div>';
  }
  function ensureTarot(P) {
    var td = todayBkk(); var dk = dateKey(td.y, td.m, td.d);
    if (S.tarotDate !== dk) { S.tarotDate = dk; S.tarotDeck = tarotDeck(P, dk, P.dayIdx); S.tarotPick = null; }
    return S.tarotDeck;
  }
  function vTarot() {
    var P = S.profile, deck = ensureTarot(P), h = viewHead('m.tarot.t') + psum(P);
    h += '<p class="ks-sub">' + esc(t('tr.sub')) + '</p>';
    var pick = S.tarotPick;
    h += '<div class="ks-tarot' + (pick === null ? '' : ' ks-tarot-live') + '">';
    ['tr.t1', 'tr.t2', 'tr.t3'].forEach(function (k, i) {
      var c = deck[i], on = pick === i;
      if (on) {
        /* 고른 카드 — 탭하면 1.1초 3D rotateY(180deg) 뒤집혀 앞면(실제 라이더-웨이트 일러스트 + 로마숫자·정식 카드명·방향 배지) 공개 */
        h += '<button type="button" class="ks-tcard ks-tcard-flip is-picked" onclick="KS.pickTarot(' + i + ')" aria-label="' + esc(t(k) + ' · ' + t('tr.name.' + c.card) + ' · ' + t(c.rev ? 'tr.reversed' : 'tr.upright')) + '">' +
          '<div class="ks-tflip">' +
            '<div class="ks-tf-back" aria-hidden="true"><i>✦</i><em>' + esc(t(k)) + '</em></div>' +
            tarotFrontHtml(c.card, c.rev) +
          '</div></button>';
      } else {
        h += '<button type="button" class="ks-tcard' + (pick === null ? '' : ' is-idle') + '" onclick="KS.pickTarot(' + i + ')" aria-label="' + esc(t(k)) + '"><span aria-hidden="true">✦</span><b>' + esc(t(k)) + '</b></button>';
      }
    });
    h += '</div>';
    if (pick !== null) {
      var c = deck[pick], rev = c.rev, n = c.card;
      /* [2026-12-31 #55967] 1.1초 3D 플립이 끝난 뒤(1.1s) 리딩이 부드럽게 열린다 —
         키커 → 카드명(17px·600) → 로마숫자·방향 → 키워드 알약 → 큰 결론(21px·600) →
         오늘의 흐름 → 관계·일/학업·돈(학생은 공부·학교/용돈 문구로 자동 교체) → 오늘 실천 1가지 → 다시 뽑기 */
      var kw = t(rev ? 'tr.revkw.' + n : 'tr.upkw.' + n);
      var concl = t(rev ? 'tr.revmsg.' + n : 'tr.upmsg.' + n);
      var flow = t(rev ? 'tr.revflow.' + n : 'tr.upflow.' + n);
      /* [2027-01-02] 결론과 '오늘의 흐름' 첫 문장/문장 단위 중복까지 제거 (전문 일치 + 유사 문장) */
      flow = dedupeTarotFlow(flow, concl);
      var rel = t(rev ? 'tr.revrel.' + n : 'tr.uprel.' + n);
      var wrk = t(rev ? 'tr.revwork.' + n : 'tr.upwork.' + n);
      var mny = t(rev ? 'tr.revmoney.' + n : 'tr.upmoney.' + n);
      var act = t(rev ? 'tr.revact.' + n : 'tr.upact.' + n);
      h += '<div class="ks-tres ks-tres-live">' +
        '<div class="ks-tinfo ks-treveal">' +
          '<span class="ks-tkick">' + esc(t('tr.picked')) + '</span>' +
          '<h3 class="ks-tname">' + esc(t('tr.name.' + n)) + '</h3>' +
          '<span class="ks-tmeta">' + esc(TAROT_ROMAN[n]) + ' · ' + esc(t(rev ? 'tr.reversed' : 'tr.upright')) + '</span>' +
          '<span class="kw">' + esc(kw) + '</span>' +
          '<p class="ks-tconcl">' + esc(concl) + '</p>' +
          (flow ? '<section class="ks-tflow"><h4>' + esc(t('tr.flowT')) + '</h4><p>' + esc(flow) + '</p></section>' : '') +
          '<div class="ks-tgrid">' +
            '<div class="ks-titem"><span class="ks-tlab">' + esc(t('tr.relT')) + '</span><p>' + esc(rel) + '</p></div>' +
            '<div class="ks-titem"><span class="ks-tlab">' + esc(t('tr.workT')) + '</span><p>' + esc(wrk) + '</p></div>' +
            '<div class="ks-titem"><span class="ks-tlab">' + esc(t('tr.moneyT')) + '</span><p>' + esc(mny) + '</p></div>' +
          '</div>' +
          '<section class="ks-tact"><span class="ks-tactk">' + esc(t('tr.actT')) + '</span><p>' + esc(act) + '</p></section>' +
          '<div class="ks-chiprow"><button type="button" class="ks-ghost" onclick="KS.redrawTarot()">↺ ' + esc(t('tr.redraw')) + '</button></div>' +
        '</div></div>';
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
    var tdm = todayBkk();
    h += loveCalendarHtml(P, tdm.y, tdm.m);
    h += '<div class="ks-card"><h3>' + esc(t('mt.tipT')) + '</h3><p>' + esc(t('mt.tip.' + e)) + '</p><p class="ks-note">' + esc(t('mt.zodiacNote')) + '</p></div>';
    h += '<p class="ks-note">' + esc(t('mt.note')) + '</p>';
    return h;
  }

  /* =====================================================================
     v4 · 정본 한국 부적 7종 (1080×1920 canvas, 100% client-side)
       #54872 #54839 #54844 #54862 #54898 #54900
     - 7 verified classic types (한국민족문화대백과 · 국립민속박물관)
     - auto-matched to the current reading menu + calculated saju pillars
     - flat smooth golden-yellow hanji · cinnabar-red real Hanja · NO logo / NO brand
     ===================================================================== */
  function samjae2027(P) {
    /* 2027 丁未(未)년 — 申子辰생은 삼재(巳午未) · 丑(세운 未와 沖)은 대립 */
    return [8, 0, 4].indexOf(P.yp.branch) >= 0 || P.dp.branch === 1 || P.yp.branch === 1;
  }
  function bigeopStrong(P) {
    return P.counts[P.dmEl] >= 3 || (P.strScore && P.strScore.lvl === 'strong' && P.counts[P.dmEl] >= 2);
  }
  function healthCare2027(P) {
    try { return ny2027(P).areas.health.score <= 66; } catch (e) { return false; }
  }
  /* [2027-01-02] 선택한 고민(SPOTLIGHT 고민 칩)에 맞는 부적을 1순위로.
     영역 최저점(삼재·비겁강·건강주의) 기반 추천은 고민이 없거나 '전체'일 때의 기본값으로 내린다. */
  function concernTalismanKey(P) {
    var c = S.concern || 'all';
    if (!c || c === 'all') return '';
    var ok = (ageOfProfile(P) < 20) ? CONCERN_TEEN : CONCERN_ADULT;
    if (ok.indexOf(c) === -1) return '';
    if (c === 'money' || c === 'biz' || c === 'pocket') return bigeopStrong(P) ? 'sonjae' : 'jaesu';
    if (c === 'health') return 'jilbyeong';
    if (c === 'social' || c === 'family' || c === 'friend') return 'bubuhwahap';
    if (c === 'study' || c === 'future' || c === 'work') return 'hapgyeok';
    if (c === 'timing') return 'mansa';
    return '';
  }
  function areaTalismanKey(P) {
    if (samjae2027(P)) return 'samjae';
    if (bigeopStrong(P)) return 'sonjae';
    if (healthCare2027(P)) return 'jilbyeong';
    return 'mansa';
  }
  function lowestArea2027(P) {
    try {
      var a = ny2027(P).areas, best = null, bestK = 'health';
      ['wealth', 'love', 'work', 'health'].forEach(function (k) { if (!best || a[k].score < best.score) { best = a[k]; bestK = k; } });
      return { k: bestK, score: best.score };
    } catch (e) { return null; }
  }
  function autoTalismanKey(P, from) {
    if (from === 'wealth') return bigeopStrong(P) ? 'sonjae' : 'jaesu';
    if (from === 'health') return 'jilbyeong';
    if (from === 'match' || from === 'soulmate' || from === 'compat') return 'bubuhwahap';
    var ck = concernTalismanKey(P);
    if (ck) return ck;
    return areaTalismanKey(P);
  }
  function talismanReason(P, key) {
    var hs = '';
    try { hs = ny2027(P).areas.health.score; } catch (e) { hs = ''; }
    return t('ta.rec.' + key, { n: P.counts[P.dmEl], strongEl: t('elN.' + ELK[P.strong]), weakEl: t('elN.' + ELK[P.weak]), zod: t('zod.' + P.yp.branch), dm: t('st.' + P.dp.stem), hscore: hs });
  }
  function talismanEnsure(P) {
    var from = (S.prevView && ['talisman', 'form', 'hub', 'theory', 'qa'].indexOf(S.prevView) < 0) ? S.prevView : '';
    var token = from + '|' + ganjiStr(P) + '|' + P.by + '-' + P.bm + '-' + P.bd;
    if (S.ta.autoFor !== token) {
      S.ta.autoFor = token; S.ta.from = from; S.ta.wish = autoTalismanKey(P, from);
    }
    if (!TAL_BY[S.ta.wish]) S.ta.wish = 'mansa';
    return S.ta.wish;
  }
  function vTalisman() {
    var P = S.profile;
    if (!P) return viewHead('m.talisman.t') + '<p class="ks-sub">' + esc(t('ta.needProfile')) + '</p><button class="ks-primary" type="button" onclick="KS.openForm()">' + esc(t('ta.needBtn')) + '</button>';
    var wish = talismanEnsure(P);
    var auto = autoTalismanKey(P, S.ta.from || '');
    var cKey = concernTalismanKey(P), aKey = areaTalismanKey(P);
    var whyTx = talismanReason(P, wish), altTx = '';
    if (cKey && wish === cKey) {
      /* 선택한 고민 1순위 매칭 — 사유도 고민 기준으로 */
      whyTx = t('ta.rec.concern', { concern: t((ageOfProfile(P) < 20 ? 'csp.t.' : 'csp.c.') + S.concern), name: t('ta.name.' + wish) });
      /* 영역 최저점 부적은 보조 안내로 */
      var la = lowestArea2027(P);
      if (aKey && aKey !== wish && la) {
        altTx = t('ta.areaAlt', { area: t('ny.a.' + la.k), score: la.score, name: t('ta.name.' + aKey) });
      }
    }
    var h = viewHead('m.talisman.t') + psum(P);
    h += '<p class="ks-sub">' + esc(t('ta.sub')) + '</p>';
    /* why this talisman — auto matched */
    h += '<div class="ks-card ks-ta-why"><span class="ks-kicker">' + esc(t('ta.whyKick')) + '</span><h3>' + esc(t('ta.whyT')) + '</h3>'
      + '<p class="ks-ta-why-tx">' + esc(whyTx) + '</p>'
      + (wish === auto ? '<span class="ks-ta-autochip">✨ ' + esc(t('ta.autoChip')) + '</span>'
        : '<span class="ks-ta-autochip">' + esc(t('ta.manualChip', { name: t('ta.name.' + auto) })) + '</span>')
      + (altTx ? '<p class="ks-note ks-ta-alt" style="margin:8px 0 0">' + esc(altTx) + '</p>' : '')
      + '</div>';
    /* the 7 verified classic types */
    h += '<div class="ks-card"><h3>' + esc(t('ta.pickT')) + '</h3><div class="ks-wishes ks-tal7">';
    TALISMANS.forEach(function (x) {
      h += '<button type="button" class="ks-wish ks-tal' + (wish === x.k ? ' on' : '') + '" onclick="KS.taWish(\'' + x.k + '\')" aria-pressed="' + (wish === x.k ? 'true' : 'false') + '">'
        + '<i aria-hidden="true">' + x.hanja + '</i><b>' + esc(t('ta.name.' + x.k)) + '</b><span>' + esc(t('ta.mean.' + x.k)) + '</span><small>📍 ' + esc(t('ta.place.' + x.k)) + '</small></button>';
    });
    h += '</div></div>';
    /* personalisation (optional, memory only) */
    h += '<div class="ks-card"><h3>' + esc(t('ta.step3T')) + '</h3>';
    h += '<div class="ks-toggles"><button type="button" class="ks-tog' + (S.ta.showName ? ' on' : '') + '" onclick="KS.taToggle(\'showName\')" aria-pressed="' + (S.ta.showName ? 'true' : 'false') + '">' + (S.ta.showName ? '✓ ' : '') + esc(t('ta.showName')) + '</button>'
      + '<button type="button" class="ks-tog' + (S.ta.showDate ? ' on' : '') + '" onclick="KS.taToggle(\'showDate\')" aria-pressed="' + (S.ta.showDate ? 'true' : 'false') + '">' + (S.ta.showDate ? '✓ ' : '') + esc(t('ta.showDate')) + '</button></div>';
    if (S.ta.showName) h += '<input id="taName" class="ks-sel ks-ta-namein" type="text" maxlength="20" autocomplete="off" value="' + esc(S.ta.name) + '" placeholder="' + esc(t('ta.namePh')) + '" oninput="KS.taName(this.value)">';
    h += '<p class="ks-note">🔒 ' + esc(t('ta.nameNote')) + '</p></div>';
    /* preview canvas */
    h += '<div class="ks-card ks-ta-prevcard"><h3>' + esc(t('ta.previewT')) + ' <span class="ks-opt">· ' + esc(t('ta.sizeNote')) + '</span></h3><div class="ks-ta-stage"><canvas id="taCanvas" width="1080" height="1920" role="img" aria-label="' + esc(t('ta.name.' + wish)) + '"></canvas></div></div>';
    h += '<button class="ks-primary ks-ta-dl" type="button" onclick="KS.taDownload()">' + esc(t('ta.download')) + '</button>';
    /* why yellow paper & cinnabar red — cultural note (#54898 #54900) */
    h += '<div class="ks-card ks-ta-culture"><h3>🎨 ' + esc(t('ta.whyYT')) + '</h3>'
      + '<div class="ks-ta-culrow"><i class="ks-ta-yellow" aria-hidden="true"></i><div><b>' + esc(t('ta.whyYT1')) + '</b><p>' + esc(t('ta.whyYD1')) + '</p></div></div>'
      + '<div class="ks-ta-culrow"><i class="ks-ta-red" aria-hidden="true"></i><div><b>' + esc(t('ta.whyYT2')) + '</b><p>' + esc(t('ta.whyYD2')) + '</p></div></div>'
      + '<p class="ks-note">' + esc(t('ta.whySrc')) + '</p><p class="ks-note">' + esc(t('ta.whyNote')) + '</p></div>';
    return h;
  }
  function taWish(k) { if (TAL_BY[k]) { S.ta.wish = k; renderPanel(true); } }
  function taToggle(k) { if (k === 'showName' || k === 'showDate') { S.ta[k] = !S.ta[k]; renderPanel(true); } }
  function taName(v) { S.ta.name = String(v || '').slice(0, 20); if (byId('taCanvas')) { try { drawTalisman(); } catch (e) { } } }
  function taDownload() {
    var c = byId('taCanvas'); if (!c) return;
    var fname = 'iamfate-talisman-' + (S.ta.wish || 'mansa') + '.png';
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

  /* ----- canvas art : flat smooth golden-yellow hanji · cinnabar red real Hanja · no logo ----- */
  var CF_KO = '"Pretendard","Noto Sans CJK KR","Noto Sans KR","Malgun Gothic",sans-serif';
  var CF_EN = '"AmazonLatin","Inter","Noto Sans CJK KR",Arial,sans-serif';
  var CF_TH = '"Prompt","Noto Sans Thai","Noto Sans CJK KR",sans-serif';
  var CF_HJ = '"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo","Batang","Noto Serif CJK JP",serif';
  function cf(l) { return l === 'ko' ? CF_KO : l === 'en' ? CF_EN : CF_TH; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
  function talGraphemes(str) {
    try {
      if (window.Intl && Intl.Segmenter) {
        var seg = new Intl.Segmenter('und', { granularity: 'grapheme' }), out = [], it = seg.segment(str), st = it[Symbol.iterator](), r = st.next();
        while (!r.done) { out.push(r.value.segment); r = st.next(); }
        return out;
      }
    } catch (e) { }
    return String(str).split('');
  }
  function talSegTh(text) {
    try {
      if (window.Intl && Intl.Segmenter) {
        var seg = new Intl.Segmenter('th', { granularity: 'word' }), out = [], it = seg.segment(String(text || '')), st = it[Symbol.iterator](), r = st.next();
        while (!r.done) { out.push(r.value.segment); r = st.next(); }
        return out;
      }
    } catch (e) { }
    return talGraphemes(text);
  }
  function talWrapAll(ctx, text, maxW, lc, noBal) {
    text = String(text || ''); var lines = [], i;
    if (lc !== 'th' && text.indexOf(' ') !== -1) {
      var words = text.split(/\s+/).filter(function (w) { return w !== ''; }), cur = '';
      for (i = 0; i < words.length; i++) {
        var tst = cur ? (cur + ' ' + words[i]) : words[i];
        if (ctx.measureText(tst).width <= maxW) { cur = tst; continue; }
        if (cur) { lines.push(cur); cur = ''; }
        if (ctx.measureText(words[i]).width <= maxW) cur = words[i];
        else {
          var gs = talGraphemes(words[i]), part = '';
          for (var k = 0; k < gs.length; k++) { if (part && ctx.measureText(part + gs[k]).width > maxW) { lines.push(part); part = ''; } part += gs[k]; }
          cur = part;
        }
      }
      if (cur) lines.push(cur);
    } else {
      /* 태국어는 Intl.Segmenter 단어 경계로 줄바꿈 — 단어가 통째로 넘칠 때만 글자 단위로 나눈다 */
      var units = (lc === 'th') ? talSegTh(text) : talGraphemes(text), cur2 = '';
      for (i = 0; i < units.length; i++) {
        var u = units[i];
        if (!cur2 && /^\s+$/.test(u)) continue;
        if (ctx.measureText(cur2 + u).width <= maxW) { cur2 += u; continue; }
        if (cur2) { lines.push(cur2.replace(/\s+$/, '')); cur2 = ''; }
        if (/^\s+$/.test(u)) continue;
        var u2 = u.replace(/^\s+/, '');
        if (ctx.measureText(u2).width <= maxW) cur2 = u2;
        else {
          var gs2 = talGraphemes(u2), part2 = '';
          for (var k2 = 0; k2 < gs2.length; k2++) { if (part2 && ctx.measureText(part2 + gs2[k2]).width > maxW) { lines.push(part2); part2 = ''; } part2 += gs2[k2]; }
          cur2 = part2;
        }
      }
      if (cur2) lines.push(cur2.replace(/\s+$/, ''));
    }
    /* 마지막 줄에 한두 글자만 남는 고아 줄 방지 — 줄 수를 유지한 채 살짝 좁혀 균형 있게 */
    if (!noBal && lines.length > 1 && maxW > 300) {
      var lastW = ctx.measureText(lines[lines.length - 1]).width;
      if (lastW < maxW * 0.30) {
        for (var shr = 0.94; shr >= 0.82; shr -= 0.03) {
          var t2 = talWrapAll(ctx, text, maxW * shr, lc, true);
          if (t2.length === lines.length && ctx.measureText(t2[t2.length - 1]).width >= maxW * 0.32) return t2;
        }
      }
    }
    return lines;
  }
  function talWrap(ctx, text, maxW, maxLines) {
    var lines = talWrapAll(ctx, text, maxW, lang());
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      var gl = talGraphemes(lines[maxLines - 1]);
      while (gl.length > 1 && ctx.measureText(gl.join('') + '…').width > maxW) gl.pop();
      lines[maxLines - 1] = gl.join('') + '…';
    }
    return lines;
  }
  /* [2027-01-01] 정본 부적 캔버스 — 말줄임(…) 없이 maxLines 안에 들어오도록 폰트 크기를 자동 축소 */
  function talFit(ctx, text, maxW, maxLines, sizes, weight, fam, lc) {
    var i, lines;
    for (i = 0; i < sizes.length; i++) {
      ctx.font = weight + ' ' + sizes[i] + 'px ' + fam;
      lines = talWrapAll(ctx, text, maxW, lc);
      if (lines.length <= maxLines) return { fs: sizes[i], lines: lines, fit: true };
    }
    var fs = sizes[sizes.length - 1];
    ctx.font = weight + ' ' + fs + 'px ' + fam;
    return { fs: fs, lines: talWrapAll(ctx, text, maxW, lc), fit: false };
  }
  function paintHanji(ctx, W, H, rnd) {
    /* smooth, completely flat, unfolded warm golden-yellow mulberry hanji — zero fold creases */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#F5C25C'); g.addColorStop(0.5, '#F2BD54'); g.addColorStop(1, '#F0B94E');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var i;
    /* soft uneven tone — broad low-contrast washes (no lines, no folds) */
    for (i = 0; i < 14; i++) {
      var mx = rnd() * W, my = rnd() * H, mr = 240 + rnd() * 440;
      var mg = ctx.createRadialGradient(mx, my, 0, mx, my, mr);
      var warm = rnd() > 0.5 ? '255,236,170' : '202,142,42';
      mg.addColorStop(0, 'rgba(' + warm + ',0.10)'); mg.addColorStop(1, 'rgba(' + warm + ',0)');
      ctx.fillStyle = mg; ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);
    }
    /* mulberry fibres — short, thin, curved, very low contrast */
    ctx.save(); ctx.lineCap = 'round';
    for (i = 0; i < 560; i++) {
      var fx = rnd() * W, fy = rnd() * H, fl = 14 + rnd() * 50, fa = rnd() * Math.PI * 2, bend = (rnd() - 0.5) * 10;
      var dark = rnd() > 0.45;
      ctx.strokeStyle = dark ? 'rgba(168,118,32,' + (0.05 + rnd() * 0.07).toFixed(2) + ')' : 'rgba(255,240,190,' + (0.10 + rnd() * 0.14).toFixed(2) + ')';
      ctx.lineWidth = 0.8 + rnd() * 1.1;
      var ex = fx + Math.cos(fa) * fl, ey = fy + Math.sin(fa) * fl;
      var cxx = (fx + ex) / 2 - Math.sin(fa) * bend, cyy = (fy + ey) / 2 + Math.cos(fa) * bend;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(cxx, cyy, ex, ey); ctx.stroke();
    }
    for (i = 0; i < 240; i++) {
      ctx.fillStyle = 'rgba(150,100,30,' + (0.04 + rnd() * 0.06).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 0.6 + rnd() * 1.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function paintTalismanFrame(ctx, W, H) {
    var ink = '#9E1F16';
    ctx.strokeStyle = ink; ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
    ctx.lineWidth = 12; ctx.strokeRect(66, 66, W - 132, H - 132);
    ctx.lineWidth = 4; ctx.strokeRect(100, 100, W - 200, H - 200);
    /* 回紋 corner frets at the four corners of the inner frame */
    function fret(x, y, sx, sy) {
      ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
      ctx.strokeStyle = ink; ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, 84, 84);
      ctx.strokeRect(14, 14, 56, 56);
      ctx.strokeRect(28, 28, 28, 28);
      ctx.fillStyle = ink; ctx.fillRect(38, 38, 8, 8);
      ctx.beginPath(); ctx.moveTo(84, 42); ctx.lineTo(102, 42); ctx.lineTo(102, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(42, 84); ctx.lineTo(42, 102); ctx.lineTo(0, 102); ctx.stroke();
      ctx.restore();
    }
    fret(100, 100, 1, 1); fret(W - 100, 100, -1, 1); fret(100, H - 100, 1, -1); fret(W - 100, H - 100, -1, -1);
  }
  function drawTalisman() {
    var c = byId('taCanvas'); if (!c) return;
    var P = S.profile; if (!P) return;
    var ctx = c.getContext('2d'), W = 1080, H = 1920, lc = lang();
    var key = TAL_BY[S.ta.wish] ? S.ta.wish : 'mansa';
    var T = TAL_BY[key];
    var rnd = mulberry32(hash('tal7|' + key + '|' + P.dayIdx));
    ctx.clearRect(0, 0, W, H);
    paintHanji(ctx, W, H, rnd);
    paintTalismanFrame(ctx, W, H);
    paintTalismanText(ctx, W, H, T, key, P, lc);
    /* make sure the Korean serif webfont is ready for the Hanja, then redraw once */
    try {
      if (document.fonts && document.fonts.load && !window.__fateSerifTried) {
        window.__fateSerifTried = true;
        document.fonts.load('700 100px "Noto Serif KR"', T.hanja + T.seal).then(function () { try { drawTalisman(); } catch (e) { } }, function () { });
      }
    } catch (e) { }
  }
  function paintTalismanText(ctx, W, H, T, key, P, lc) {
    var ink = '#991B1B', deep = '#7F1D1D', sub = '#6B2A16', cx = W / 2, maxW = W - 240;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    /* top tagline (plain, no brand) */
    ctx.fillStyle = deep; ctx.font = '700 42px ' + cf(lc);
    ctx.fillText(t('ta.canvas.tagline'), cx, 214);
    /* three small diamonds */
    ctx.strokeStyle = ink; ctx.lineWidth = 4;
    [-1, 0, 1].forEach(function (k) {
      var dx = cx + k * 56, dy = 272;
      ctx.beginPath(); ctx.moveTo(dx, dy - 13); ctx.lineTo(dx + 13, dy); ctx.lineTo(dx, dy + 13); ctx.lineTo(dx - 13, dy); ctx.closePath();
      if (k === 0) { ctx.fillStyle = ink; ctx.fill(); } else ctx.stroke();
    });
    /* subtle vermilion seal — top-right, slightly tilted */
    ctx.save(); ctx.translate(W - 218, 300); ctx.rotate(-0.05); ctx.globalAlpha = 0.9;
    ctx.fillStyle = ink; rr(ctx, -64, -64, 128, 128, 16); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#F7E9CB'; ctx.font = '700 86px ' + CF_HJ; ctx.fillText(T.seal, 0, 6);
    ctx.restore();
    /* vertical Hanja title — exact classical characters in deep cinnabar red */
    var chars = T.hanja.split(''), fs, step, mid;
    if (chars.length >= 5) { fs = 144; step = 150; mid = 820; }
    else if (chars.length === 4) { fs = 186; step = 190; mid = 820; }
    else { fs = 226; step = 244; mid = 800; }
    var start = mid - (chars.length - 1) * step / 2;
    ctx.save();
    ctx.fillStyle = ink; ctx.font = '700 ' + fs + 'px ' + CF_HJ;
    ctx.shadowColor = 'rgba(110,20,10,0.20)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3;
    chars.forEach(function (ch, k) { ctx.fillText(ch, cx, start + k * step); });
    ctx.restore();
    /* side ornaments — small cinnabar curls left & right of the column */
    [-1, 1].forEach(function (sgn) {
      var ox = cx + sgn * 352;
      ctx.save(); ctx.strokeStyle = 'rgba(153,27,27,0.50)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      [0, 1, 2].forEach(function (i2) {
        var oy = 700 + i2 * 120;
        ctx.beginPath(); ctx.arc(ox, oy, 15, 0.25 + i2 * 0.4, Math.PI * 1.35 + i2 * 0.4); ctx.stroke();
        ctx.beginPath(); ctx.arc(ox + sgn * 24, oy + 20, 8, 0, Math.PI * 1.6); ctx.stroke();
      });
      ctx.restore();
    });
    /* Korean name — auto-fit so long Thai/English names never clip the frame */
    var F = cf(lc);
    var nFit = talFit(ctx, t('ta.name.' + key), 860, 1, [66, 60, 54, 48, 42], '700', F, lc);
    ctx.fillStyle = deep; ctx.font = '700 ' + nFit.fs + 'px ' + F;
    ctx.fillText(nFit.lines[0] || '', cx, 1250);
    /* concise meaning — up to 2 lines, auto-fit, zero ellipsis */
    var mTxt = t('ta.mean.' + key);
    var mFit = talFit(ctx, mTxt, maxW, 1, [40, 38, 36, 34, 32], '500', F, lc);
    if (!mFit.fit) mFit = talFit(ctx, mTxt, maxW, 2, [40, 38, 36, 34, 32, 30, 28, 26, 24], '500', F, lc);
    ctx.fillStyle = sub; ctx.font = '500 ' + mFit.fs + 'px ' + F;
    var mStart = 1312;
    mFit.lines.forEach(function (ln, i) { ctx.fillText(ln, cx, mStart + i * 48); });
    var mLast = mStart + (mFit.lines.length - 1) * 48;
    /* divider */
    var divY = mLast + 34;
    ctx.strokeStyle = 'rgba(153,27,27,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 220, divY); ctx.lineTo(cx + 220, divY); ctx.stroke();
    /* why this talisman now — up to 3 lines, auto-fit, zero ellipsis */
    var labY = divY + 40;
    ctx.fillStyle = deep; ctx.font = '700 34px ' + F;
    ctx.fillText(t('ta.canvas.reasonLabel'), cx, labY);
    var rFit = talFit(ctx, talismanReason(P, key), maxW, 3, [36, 34, 32, 30, 28, 26, 24, 22], '500', F, lc);
    ctx.fillStyle = sub; ctx.font = '500 ' + rFit.fs + 'px ' + F;
    var rStart = labY + 44, rLH = 44;
    rFit.lines.forEach(function (ln, i) { ctx.fillText(ln, cx, rStart + i * rLH); });
    var rLast = rStart + (rFit.lines.length - 1) * rLH;
    /* traditional placement */
    var py = rLast + 48;
    var pFit = talFit(ctx, t('ta.canvas.placeLabel') + ' · ' + t('ta.place.' + key), maxW, 1, [38, 34, 30, 26], '700', F, lc);
    ctx.fillStyle = deep; ctx.font = '700 ' + pFit.fs + 'px ' + F;
    ctx.fillText(pFit.lines[0] || '', cx, py);
    /* optional personal name / birth date */
    var nm = (S.ta.name || '').trim(), py2 = py;
    if (S.ta.showName && nm) { py2 += 50; ctx.fillStyle = sub; ctx.font = '600 34px ' + F; ctx.fillText(nm.slice(0, 20), cx, py2); }
    if (S.ta.showDate) { py2 += 42; ctx.fillStyle = 'rgba(107,42,22,0.85)'; ctx.font = '500 30px ' + F; ctx.fillText(fmtDate(P.by, P.bm, P.bd) + ' · ' + t('cal.' + P.cal), cx, py2); }
    /* tiny cultural footnote — no logo, no brand */
    ctx.fillStyle = 'rgba(107,42,22,0.72)'; ctx.font = '500 27px ' + cf(lc);
    ctx.fillText(t('ta.canvas.note'), cx, 1776);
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
    var P = S.profile, ny = ny2027(P), hs = ny.areas.health, tdh = todayBkk();
    var el = ELK[P.dmEl];
    var h = viewHead('m.health.t') + psum(P);
    h += realisticHtml(P, 'health');
    h += '<div class="ks-card"><span class="ks-kicker">' + esc(t('health.kick')) + '</span>';
    h += '<div class="ks-scorebox" style="margin-top:6px">' + donut(hs.score) + '<div class="ks-sbmain"><span class="ks-mini">' + esc(t('health.scoreT')) + ' ' + hs.score + esc(t('scoreUnit')) + '</span><p class="hl" style="margin-top:5px">' + esc(t('ny.head.' + el)) + '</p></div></div>';
    h += '<p style="margin-top:10px">' + esc(t('ny.rel.health.' + hs.rel)) + '</p>';
    h += '<p style="margin-top:8px">' + esc(t('fi.mind.dm.' + el)) + '</p>';
    h += '<p class="ks-do">👉 ' + esc(t('fi.mind.do')) + '</p>';
    h += '</div>';
    h += pillarsMatrixHtml(P);
    h += daeunHtml(P);
    h += narrativeHtml(P, 'health');
    h += monthlyTableHtml(P, 'health', { title: 'mt.title.health' });
    h += goodDaysHtml(P, tdh.y, tdh.m);
    h += remedyHtml(P, tdh.y, tdh.m);
    h += finaleHtml(P);
    h += qaBox(P);
    h += talismanCta();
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
    var tdm = todayBkk();
    h += loveCalendarHtml(P, tdm.y, tdm.m);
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
    return h;
  }

  /* ======================================================================
     v3 REPORT ENGINE (2026-12-31)
       #54343 sharp scenario consult · #54247 monthly score table
       #54377 four-pillars matrix · daeun · long narrative · daily table
       #54388 love calendar · #54399 auspicious days · #54402 prescription
       #54414 report-first flow → finale consult at the bottom
     ====================================================================== */
  var SCEN = [
    { k: 'money_cash', cat: 'money', q: 'why', hsub: 'self', area: 'wealth' },
    { k: 'money_big', cat: 'money', q: 'when', hsub: 'self', area: 'wealth' },
    { k: 'money_debt', cat: 'money', q: 'how', hsub: 'self', area: 'wealth' },
    { k: 'biz_start', cat: 'biz', q: 'when', hsub: 'self', area: 'wealth' },
    { k: 'biz_partner', cat: 'biz', q: 'how', hsub: 'self', area: 'wealth' },
    { k: 'biz_sales', cat: 'biz', q: 'why', hsub: 'self', area: 'wealth' },
    { k: 'job_move', cat: 'timing', q: 'when', hsub: 'self', area: 'total' },
    { k: 'job_promo', cat: 'timing', q: 'how', hsub: 'self', area: 'total' },
    { k: 'job_new', cat: 'timing', q: 'why', hsub: 'self', area: 'total' },
    { k: 'rel_trust', cat: 'social', q: 'how', hsub: 'self', area: 'total' },
    { k: 'rel_distance', cat: 'social', q: 'how', hsub: 'self', area: 'total' },
    { k: 'rel_benefactor', cat: 'social', q: 'how', hsub: 'self', area: 'total' },
    { k: 'fam_worry', cat: 'family', q: 'why', hsub: 'self', area: 'total' },
    { k: 'fam_conflict', cat: 'family', q: 'how', hsub: 'self', area: 'total' },
    { k: 'fam_event', cat: 'family', q: 'when', hsub: 'self', area: 'total' },
    { k: 'health_self', cat: 'health', q: 'why', hsub: 'self', area: 'health' },
    { k: 'health_fam', cat: 'health', q: 'why', hsub: 'family', area: 'health' },
    { k: 'time_when', cat: 'timing', q: 'when', hsub: 'self', area: 'total' },
    { k: 'time_contract', cat: 'timing', q: 'how', hsub: 'self', area: 'total' },
    { k: 'time_move', cat: 'timing', q: 'when', hsub: 'self', area: 'total' }
  ];
  var SCEN_BY = {}; SCEN.forEach(function (s) { SCEN_BY[s.k] = s; });
  var SCEN_GROUPS = [
    { g: 'money', ks: ['money_cash', 'money_big', 'money_debt'] },
    { g: 'biz', ks: ['biz_start', 'biz_partner', 'biz_sales'] },
    { g: 'job', ks: ['job_move', 'job_promo', 'job_new'] },
    { g: 'rel', ks: ['rel_trust', 'rel_distance', 'rel_benefactor'] },
    { g: 'fam', ks: ['fam_worry', 'fam_conflict', 'fam_event'] },
    { g: 'health', ks: ['health_self', 'health_fam'] },
    { g: 'time', ks: ['time_when', 'time_contract', 'time_move'] }
  ];
  /* [2026-12-31] age<20 — 학생 고민 8가지만 노출 (문구는 window.KS_TEEN 이 교체) */
  var SCEN_GROUPS_TEEN = [
    { g: 'money', ks: ['money_cash'] },
    { g: 'biz', ks: ['biz_start'] },
    { g: 'job', ks: ['job_promo', 'job_new'] },
    { g: 'rel', ks: ['rel_trust'] },
    { g: 'fam', ks: ['fam_worry'] },
    { g: 'health', ks: ['health_self'] },
    { g: 'time', ks: ['time_when'] }
  ];

  /* ---------- ten gods (십성) · hidden stems (지장간) ---------- */
  var HIDDEN_STEMS = [[8, 9], [9, 7, 5], [4, 2, 0], [0, 1], [1, 9, 4], [4, 6, 2], [2, 5, 3], [3, 1, 5], [4, 8, 6], [6, 7], [7, 3, 4], [4, 0, 8]];
  var BRANCH_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
  var SIB_KEY = { same: ['bj', 'gj'], output: ['ss', 'sg'], wealth: ['pj', 'jz'], pressure: ['pg', 'jg'], resource: ['pn', 'jn'] };
  function tenGodKey(dmStem, otherStem) {
    var rel = relOf(STEM_EL[dmStem], STEM_EL[otherStem]);
    var samePol = (dmStem % 2) === (otherStem % 2);
    return SIB_KEY[rel][samePol ? 0 : 1];
  }
  function isYangStem(s) { return s % 2 === 0; }
  function isYangBranch(b) { return isYangStem(BRANCH_MAIN[b]); }

  function strengthInfo(P) {
    var w = [0, 0, 0, 0, 0], i;
    var st = [P.yp.stem, P.mp.stem, P.dp.stem, P.hp ? P.hp.stem : -1];
    for (i = 0; i < 4; i++) { if (st[i] >= 0) w[STEM_EL[st[i]]] += (i === 2 ? 1.3 : 0.8); }
    var br = [P.yp.branch, P.mp.branch, P.dp.branch, P.hp ? P.hp.branch : -1];
    for (i = 0; i < 4; i++) { if (br[i] >= 0) { var we = 1.0; if (i === 1) we = 1.5; else if (i === 2) we = 1.2; w[BRANCH_EL[br[i]]] += we; } }
    var sup = [P.dmEl, genInv(P.dmEl)], a = 0, b = 0;
    for (i = 0; i < 5; i++) { if (sup.indexOf(i) >= 0) a += w[i]; else b += w[i]; }
    var pct = Math.round(a / (a + b) * 100);
    var lvl = pct >= 58 ? 'strong' : pct <= 42 ? 'weak' : 'mid';
    return { a: pct, b: 100 - pct, lvl: lvl, pct: pct };
  }

  function monthLbl(m) { return lang() === 'ko' ? (m + '월') : t('mon.' + m); }
  function monthList(arr) { return arr.map(function (m) { return monthLbl(m); }).join(lang() === 'th' ? ' · ' : ', '); }

  /* ---------- color score badges (#54247) ---------- */
  /* (#55159) refined soft-pastel score badges: tint bg + thin crisp border + readable 600 text (was heavy solid rainbow) */
  var MT_COLOR = {
    '90': { bg: '#EFF6FF', bd: '#BFDBFE', fg: '#1D4ED8' },
    '80': { bg: '#ECFDF5', bd: '#A7F3D0', fg: '#047857' },
    '70': { bg: '#F0F9FF', bd: '#BAE6FD', fg: '#0369A1' },
    '60': { bg: '#F0FDF4', bd: '#BBF7D0', fg: '#15803D' },
    '50': { bg: '#FEFCE8', bd: '#FDE68A', fg: '#854D0E' },
    '40': { bg: '#FFF7ED', bd: '#FED7AA', fg: '#C2410C' },
    '30': { bg: '#FEF2F2', bd: '#FECACA', fg: '#B91C1C' },
    'worst': { bg: '#FFF1F2', bd: '#FECDD3', fg: '#9F1239' },
    'cg': { bg: '#FFF1F2', bd: '#FECDD3', fg: '#9F1239' },
    'cb': { bg: '#FFF1F2', bd: '#FECDD3', fg: '#9F1239' }
  };
  function mtPillStyle(pill) { var c = MT_COLOR[pill] || MT_COLOR['60']; return 'background:' + c.bg + ';color:' + c.fg + ';border-color:' + c.bd; }
  function mtPillText(pill) {
    if (pill === 'cg') return t('mt.pill.cg');
    if (pill === 'cb') return t('mt.pill.cb');
    if (pill === 'worst') return t('mt.pill.worst');
    return String(pill);
  }
  function mtBandOf(raw) { return raw >= 85 ? 90 : raw >= 75 ? 80 : raw >= 65 ? 70 : raw >= 55 ? 60 : raw >= 45 ? 50 : raw >= 35 ? 40 : raw >= 25 ? 30 : 0; }
  function mtBandKey(band) { return band >= 80 ? 'hi' : band >= 60 ? 'mid' : 'lo'; }

  /* ---------- 2027 monthly scoring (#54247) ---------- */
  function areaBenefit(P, area, e) {
    var rel = relOf(P.dmEl, e), b;
    if (area === 'health') b = { resource: 2.0, same: 0.4, output: -0.8, wealth: -0.5, pressure: -0.8 }[rel];
    else if (area === 'wealth') b = { wealth: 2.6, output: 2.0, resource: 0.0, same: -1.6, pressure: -1.6 }[rel];
    else b = { resource: 2.0, output: 1.6, same: 1.0, wealth: 1.0, pressure: -2.4 }[rel];
    if (e === P.weak) b += (area === 'wealth' ? 0.4 : 1.4);
    if (e === P.strong) b -= (area === 'wealth' ? 1.2 : 1.8);
    return b;
  }
  function monthly2027(P, area) {
    var rows = [], yearBranch = 7 /* 未 */;
    for (var m = 1; m <= 12; m++) {
      var p = computePillars(2027, m, 15, 12, 'male', 'solar', null);
      var se = STEM_EL[p.mp.stem], be = BRANCH_EL[p.mp.branch];
      var B = 0.45 * areaBenefit(P, area, se) + 0.55 * areaBenefit(P, area, be);
      var raw = clamp(B >= 0 ? 64 + 8 * B : 64 + 13 * B, 10, 96);
      var band = mtBandOf(raw);
      var cy = p.mp.branch === (yearBranch + 6) % 12;
      var cd = p.mp.branch === (P.dp.branch + 6) % 12;
      var clash = cy || cd;
      var pill = clash ? (raw >= 60 ? 'cg' : 'cb') : (band === 0 ? 'worst' : String(band));
      rows.push({ m: m, stem: p.mp.stem, branch: p.mp.branch, ganji: STEMS[p.mp.stem] + BRANCHS[p.mp.branch], se: se, be: be, relS: relOf(P.dmEl, se), relB: relOf(P.dmEl, be), raw: raw, band: band, clashY: cy, clashD: cd, clash: clash, pill: pill });
    }
    function topN(n, dir) { return rows.slice().sort(function (a, b) { return dir * (a.raw - b.raw) || a.m - b.m; }).slice(0, n).sort(function (a, b) { return a.m - b.m; }).map(function (r) { return r.m; }); }
    var open = rows.filter(function (r) { return r.band >= 80; }).map(function (r) { return r.m; });
    var care = rows.filter(function (r) { return r.band <= 50; }).map(function (r) { return r.m; });
    if (!open.length) open = topN(2, -1);
    if (!care.length) care = topN(2, 1);
    return { area: area, rows: rows, open: open, care: care, best2: topN(2, -1), care2: topN(2, 1) };
  }

  /* ---------- monthly table HTML (#54247) ---------- */
  function legendHtml() {
    /* #55397 — editorial legend: 2 clean centered rows (7 score bands / 3 special bands) inside a light hairline box */
    var h = '<div class="ks-mt-box"><div class="ks-mt-legend"><div class="ks-mt-legend-row">';
    ['90', '80', '70', '60', '50', '40', '30'].forEach(function (b) { h += '<span class="ks-mt-lg"><b style="' + mtPillStyle(b) + '">' + b + '</b>' + esc(t('mt.lg.' + b)) + '</span>'; });
    h += '</div><div class="ks-mt-legend-row">';
    h += '<span class="ks-mt-lg brk"><b style="' + mtPillStyle('worst') + '">' + esc(t('mt.pill.worst')) + '</b>' + esc(t('mt.lg.worst')) + '</span>';
    h += '<span class="ks-mt-lg"><b style="' + mtPillStyle('cg') + '">' + esc(t('mt.pill.cg')) + '</b>' + esc(t('mt.lg.cg')) + '</span>';
    h += '<span class="ks-mt-lg"><b style="' + mtPillStyle('cb') + '">' + esc(t('mt.pill.cb')) + '</b>' + esc(t('mt.lg.cb')) + '</span>';
    return h + '</div></div></div>';
  }
  function mtPillarLabel(r) {
    if (lang() === 'ko') return r.m + '월(' + r.ganji + '월)';
    if (lang() === 'en') return t('monF.' + r.m) + ' (' + r.ganji + ')';
    return t('monF.' + r.m) + ' (ธาตุ' + t('elN.' + ELK[r.se]) + '–' + t('elN.' + ELK[r.be]) + ')';
  }
  function mtRowText(P, area, r) {
    var vars = { mp: mtPillarLabel(r), dm: t('st.' + P.dp.stem), strongEl: t('elN.' + ELK[P.strong]), weakEl: t('elN.' + ELK[P.weak]), sEl: t('elN.' + ELK[r.se]), mEl: t('elN.' + ELK[r.be]) };
    var a = t('mt.why.' + area + '.' + r.relB, vars);
    var note = '';
    if (r.clashY) note = ' ' + t('mt.clashY', { ybr: t('br.7'), mb: t('br.' + r.branch) });
    else if (r.clashD) note = ' ' + t('mt.clashD', { db: t('br.' + P.dp.branch), mb: t('br.' + r.branch) });
    var bk = r.clash ? (r.pill === 'cg' ? 'mid' : 'lo') : mtBandKey(r.band);
    return a + note + ' ' + t('mt.do.' + area + '.' + bk, vars);
  }
  function monthlyTableHtml(P, area, opt) {
    opt = opt || {};
    var mo = monthly2027(P, area);
    var cur = todayBkk();
    var h = '<section class="ks-mt" id="ksMt">';
    h += '<h3 class="ks-mt-title">' + esc(t(opt.title || ('mt.title.' + area))) + '</h3>';
    h += legendHtml();
    h += '<div class="ks-mt-table" role="table">';
    h += '<div class="ks-mt-row head" role="row"><span class="ks-mt-m" role="columnheader">' + esc(t('mt.th.m')) + '</span><span class="ks-mt-f" role="columnheader">' + esc(t('mt.th.f')) + '</span><span class="ks-mt-s" role="columnheader">' + esc(t('mt.th.s')) + '</span></div>';
    mo.rows.forEach(function (r) {
      var isNow = (cur.y === 2027 && cur.m === r.m);
      h += '<div class="ks-mt-row' + (isNow ? ' now' : '') + '" role="row">';
      h += '<span class="ks-mt-m" role="cell"><b>' + esc(monthLbl(r.m)) + '</b>' + (isNow ? '<i class="ks-mt-now">' + esc(t('mt.now')) + '</i>' : '') + '</span>';
      h += '<span class="ks-mt-f" role="cell">' + esc(mtRowText(P, area, r)) + '</span>';
      h += '<span class="ks-mt-s" role="cell"><b class="ks-mt-pill" style="' + mtPillStyle(r.pill) + '">' + esc(mtPillText(r.pill)) + '</b></span>';
      h += '</div>';
    });
    h += '</div>';
    h += '<p class="ks-note">' + esc(t('mt.note')) + '</p>';
    h += '</section>';
    return h;
  }

  /* ---------- timing2027 uses the same computed total score ---------- */
  function timing2027(P) {
    var mo = monthly2027(P, 'total');
    var list = mo.rows.map(function (r) { return { m: r.m, rel: r.relB, sc: r.band >= 80 ? 2 : r.band <= 50 ? -2 : r.band >= 70 ? 1 : 0 }; });
    return {
      list: list, open: mo.open, care: mo.care, openStr: monthList(mo.open), careStr: monthList(mo.care),
      firstStr: lang() === 'ko' ? (mo.open[0] + '월') : t('mon.' + mo.open[0]), firstNum: mo.open[0], rows: mo.rows
    };
  }

  /* ---------- four pillars matrix (#54377) ---------- */
  function pillarsMatrixHtml(P) {
    var dm = P.dp.stem;
    var cols = [{ key: 'mx.year', p: P.yp }, { key: 'mx.month', p: P.mp }, { key: 'mx.day', p: P.dp, me: true }, { key: 'mx.hour', p: P.hp }];
    var h = '<section class="ks-mx" id="ksMx">';
    h += '<h3 class="ks-mt-title">' + esc(t('mx.title')) + '</h3>';
    h += '<div class="ks-mx-grid" role="table">';
    h += '<div class="ks-mx-row head" role="row"><span class="ks-mx-l"></span>';
    cols.forEach(function (c) { h += '<span class="ks-mx-colh" role="columnheader">' + esc(t(c.key)) + '</span>'; });
    h += '</div>';
    h += '<div class="ks-mx-row" role="row"><span class="ks-mx-l">' + esc(t('mx.hStem')) + '</span>';
    cols.forEach(function (c) {
      if (!c.p) { h += '<span class="ks-mx-cell empty">' + esc(t('mx.ell')) + '</span>'; return; }
      var st = c.p.stem;
      var tg = c.me ? t('mx.dm') : t('sib.' + tenGodKey(dm, st));
      h += '<span class="ks-mx-cell"><span class="ks-mx-top"><i class="ks-yy">' + esc(t(isYangStem(st) ? 'mx.yang' : 'mx.yin')) + '</i><b class="ks-hj">' + STEMS[st] + '</b><small>' + esc(t('elShort.' + ELK[STEM_EL[st]])) + '</small></span><em class="ks-sib' + (c.me ? ' me' : '') + '">' + esc(tg) + '</em></span>';
    });
    h += '</div>';
    h += '<div class="ks-mx-row" role="row"><span class="ks-mx-l">' + esc(t('mx.hBranch')) + '</span>';
    cols.forEach(function (c) {
      if (!c.p) { h += '<span class="ks-mx-cell empty">' + esc(t('mx.ell')) + '</span>'; return; }
      var br = c.p.branch;
      h += '<span class="ks-mx-cell"><span class="ks-mx-top"><i class="ks-yy">' + esc(t(isYangBranch(br) ? 'mx.yang' : 'mx.yin')) + '</i><b class="ks-hj">' + BRANCHS[br] + '</b><small>' + esc(t('elShort.' + ELK[BRANCH_EL[br]])) + '</small></span><em class="ks-sib">' + esc(t('sib.' + tenGodKey(dm, BRANCH_MAIN[br]))) + '</em></span>';
    });
    h += '</div>';
    h += '<div class="ks-mx-row hidrow" role="row"><span class="ks-mx-l">' + esc(t('mx.hHidden')) + '</span>';
    cols.forEach(function (c) {
      if (!c.p) { h += '<span class="ks-mx-cell empty">' + esc(t('mx.ell')) + '</span>'; return; }
      var hs = HIDDEN_STEMS[c.p.branch], x = '<span class="ks-mx-cell hid">';
      hs.forEach(function (si) {
        x += '<span class="ks-hs"><b>' + STEMS[si] + '</b><small>' + esc(t('elShort.' + ELK[STEM_EL[si]])) + '</small><i>' + esc(t(isYangStem(si) ? 'mx.yang' : 'mx.yin')) + '</i><em>' + esc(t('sib.' + tenGodKey(dm, si))) + '</em></span>';
      });
      h += x + '</span>';
    });
    h += '</div></div>';
    var tot = P.nchars;
    h += '<div class="ks-mx-sum">';
    for (var i = 0; i < 5; i++) {
      var pct = Math.round(P.counts[i] / tot * 100);
      h += '<span class="ks-mx-el"><i class="ks-ela el-' + ELK[i] + '"></i><b>' + esc(t('elShort.' + ELK[i])) + '</b><small>' + P.counts[i] + ' · ' + pct + '%</small></span>';
    }
    var stg = P.strScore;
    h += '<span class="ks-mx-str"><b>' + esc(t('mx.strengthT')) + '</b><em>' + esc(t('mx.' + stg.lvl)) + '</em><small>' + esc(t('mx.strFmt', { a: stg.a, b: stg.b })) + '</small></span>';
    h += '</div>';
    h += '<p class="ks-note">' + esc(t('mx.note')) + '</p></section>';
    return h;
  }

  /* ---------- 10-year daeun timeline (#54377) ---------- */
  function daeunInfo(P) {
    var yangYear = (P.yp.stem % 2) === 0;
    var male = P.gender !== 'female';
    var fwd = (yangYear && male) || (!yangYear && !male);
    var hour = (P.hourKnown && P.hour !== null && P.hour !== undefined) ? P.hour : 12;
    var bms = Date.UTC(P.sy, P.sm - 1, P.sd, hour, 0);
    var arr = [], i, k, yy;
    for (yy = P.sy - 1; yy <= P.sy + 1; yy++) { for (k = 0; k < 12; k++) { var tt = termMs(yy, k); if (tt !== null) arr.push(tt); } }
    arr.sort(function (a, b) { return a - b; });
    var prev = null, next = null;
    for (i = 0; i < arr.length; i++) { if (arr[i] <= bms) prev = arr[i]; else { next = arr[i]; break; } }
    var diffMs = fwd ? (next - bms) : (bms - prev);
    var days = diffMs / 86400000;
    var startAge = Math.max(1, Math.round(days / 3));
    var mIdx = 0; for (i = 0; i < 60; i++) { if (i % 10 === P.mp.stem && i % 12 === P.mp.branch) { mIdx = i; break; } }
    var list = [];
    for (i = 0; i < 10; i++) { var idx = ((mIdx + (fwd ? i + 1 : -(i + 1))) % 60 + 60) % 60; list.push({ i: i, from: startAge + 10 * i, stem: idx % 10, branch: idx % 12 }); }
    var td = todayBkk();
    var age = td.y - P.by - ((td.m < P.bm || (td.m === P.bm && td.d < P.bd)) ? 1 : 0);
    if (age < 0) age = 0;
    var cur = 0; for (i = 0; i < 10; i++) { if (age >= list[i].from) cur = i; }
    return { fwd: fwd, startAge: startAge, list: list, age: age, cur: cur };
  }
  function daeunHtml(P) {
    var dn = daeunInfo(P);
    var h = '<section class="ks-dn" id="ksDn">';
    h += '<h3 class="ks-mt-title">' + esc(t('dn.title')) + '</h3>';
    h += '<p class="ks-dn-lead">' + esc(t('dn.lead', { age: dn.startAge })) + '</p>';
    h += '<div class="ks-dn-scroll"><div class="ks-dn-tbl" role="table">';
    h += '<div class="ks-dn-row head" role="row"><span class="ks-dn-l">' + esc(t('dn.age')) + '</span>';
    dn.list.forEach(function (c) { h += '<span class="ks-dn-c' + (c.i === dn.cur ? ' now' : '') + '">' + esc(t('dn.col', { a: c.from, b: c.from + 9 })) + '</span>'; });
    h += '</div><div class="ks-dn-row" role="row"><span class="ks-dn-l">' + esc(t('dn.ganji')) + '</span>';
    dn.list.forEach(function (c) {
      var sel = c.i === dn.cur;
      h += '<span class="ks-dn-c' + (sel ? ' now' : '') + '"><b>' + STEMS[c.stem] + '</b><small>' + esc(t('elShort.' + ELK[STEM_EL[c.stem]])) + '</small><b>' + BRANCHS[c.branch] + '</b><small>' + esc(t('elShort.' + ELK[BRANCH_EL[c.branch]])) + '</small>' + (sel ? '<i>' + esc(t('dn.now')) + '</i>' : '') + '</span>';
    });
    h += '</div></div></div>';
    h += '<p class="ks-note">' + esc(t('dn.note')) + '</p></section>';
    return h;
  }

  /* ---------- long narrative (총론) ---------- */
  function narrativeHtml(P, kind) {
    var td = todayBkk();
    var dn = daeunInfo(P), curD = dn.list[dn.cur];
    var drel = relOf(P.dmEl, BRANCH_EL[curD.branch]);
    var per = { rel: drel, gp: STEMS[curD.stem] + BRANCHS[curD.branch], stem: curD.stem };
    if (kind === 'month') {
      var mi = monthInfo(P);
      per.rel = mi.rel; per.gp = ganjiWord(mi.mp.stem, mi.mp.branch) + (lang() === 'ko' ? '월' : ''); per.stem = mi.mp.stem;
    } else if (kind !== 'life') {
      per.stem = 3; per.gp = '丁未'; per.rel = relOf(P.dmEl, BRANCH_EL[7]);
    }
    var vars = {
      dm: t('st.' + P.dp.stem), strongEl: t('elN.' + ELK[P.strong]), weakEl: t('elN.' + ELK[P.weak]),
      gp: per.gp, sibMain: t('sib.' + tenGodKey(P.dp.stem, per.stem)), month: monthLbl(td.m), year: '2027',
      age: dn.age, dgp: STEMS[curD.stem] + BRANCHS[curD.branch], dsib: t('sib.' + tenGodKey(P.dp.stem, curD.stem))
    };
    var tk = kind === 'month' ? 'nw.monthT' : kind === 'life' ? 'nw.lifeT' : kind === 'wealth' ? 'nw.wealthT' : kind === 'health' ? 'nw.healthT' : 'nw.yearT';
    var h = '<section class="ks-nw" id="ksNw">';
    h += '<h3 class="ks-mt-title">' + esc(t(tk, { m: monthLbl(td.m) })) + '</h3>';
    h += '<p class="ks-nw-dn">' + esc(t('nw.dn.' + drel, vars)) + '</p>';
    for (var i = 1; i <= 6; i++) {
      h += '<div class="ks-nw-block"><h4>' + esc(t('nw.h' + i)) + '</h4>';
      h += '<p>' + esc(t('nw.p' + i + '.' + ELK[P.dmEl], vars)) + ' ' + esc(t('nw.t' + i + '.' + per.rel, vars)) + '</p></div>';
    }
    h += '<p class="ks-note">' + esc(t('nw.note')) + '</p></section>';
    return h;
  }

  /* ---------- daily table (일자별 운세) · sinsal · love calendar ---------- */
  function sinsalOf(P, idx) {
    var b = idx % 12, st = P.dp.stem, res = [];
    var base = P.dp.branch, gi = -1, g;
    for (g = 0; g < SAM.length; g++) if (SAM[g].indexOf(base) !== -1) gi = g;
    if (gi < 0) gi = 0;
    var DOHWA = [9, 0, 3, 6], YEOKMA = [2, 5, 8, 11], HWAGAE = [4, 7, 10, 1];
    var CE = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [5, 3], [5, 3]];
    var MC = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
    var YI = [3, 2, 6, 5, 6, 5, 9, 8, 0, 11];
    var HY = [6, 6, 2, 7, 4, 4, 10, 9, 0, 8];
    if (CE[st].indexOf(b) !== -1) res.push('ceoneul');
    if (MC[st] === b) res.push('munchang');
    if (DOHWA[gi] === b) res.push('dohwa');
    if (YEOKMA[gi] === b) res.push('yeokma');
    if (HWAGAE[gi] === b) res.push('hwagae');
    if (HY[st] === b) res.push('hongyeom');
    if (YI[st] === b) res.push('yangin');
    return res.slice(0, 2);
  }
  function dailyList(P, y, m) {
    var days = daysInYM(y, m), out = [];
    for (var d = 1; d <= days; d++) {
      var idx = dayIdxOf(y, m, d);
      var r = scoreDay(P, idx, 'dd' + dateKey(y, m, d));
      var raw = r.score, band = mtBandOf(raw);
      var dbr = idx % 12, dst = idx % 10;
      var chung = dbr === (P.dp.branch + 6) % 12;
      var pill = chung ? (raw >= 62 ? 'cg' : 'cb') : (band === 0 ? 'worst' : String(band));
      out.push({ d: d, idx: idx, wd: wdIdx(y, m, d), raw: raw, band: band, pill: pill, rel: relOf(P.dmEl, STEM_EL[dst]), relB: relOf(P.dmEl, BRANCH_EL[dbr]), dbr: dbr, sinsal: sinsalOf(P, idx), chung: chung });
    }
    return out;
  }
  function dayLabel(r, m) {
    var w = t('wds.' + r.wd);
    if (lang() === 'ko') return r.d + '일(' + w + ')';
    if (lang() === 'en') return t('mon.' + m).slice(0, 3) + ' ' + r.d + ' (' + w + ')';
    return r.d + ' ' + t('mon.' + m) + ' (' + w + ')';
  }
  function dayChip(r, m) {
    if (lang() === 'ko') return r.d + '일(' + t('wds.' + r.wd) + ')';
    if (lang() === 'en') return t('mon.' + m).slice(0, 3) + ' ' + r.d;
    return r.d + ' ' + t('mon.' + m);
  }
  function dailyTableHtml(P, y, m) {
    var rows = dailyList(P, y, m), td = todayBkk();
    var h = '<section class="ks-mt" id="ksDaily">';
    h += '<h3 class="ks-mt-title">' + esc(t('dd.title', { m: monthLbl(m) })) + '</h3>';
    h += legendHtml();
    h += '<div class="ks-dt" role="table">';
    h += '<div class="ks-dt-row head" role="row"><span role="columnheader">' + esc(t('dd.th.d')) + '</span><span role="columnheader">' + esc(t('dd.th.s')) + '</span><span role="columnheader">' + esc(t('dd.th.f')) + '</span><span role="columnheader">' + esc(t('dd.th.sc')) + '</span></div>';
    rows.forEach(function (r) {
      var isNow = (td.y === y && td.m === m && td.d === r.d);
      h += '<div class="ks-dt-row' + (isNow ? ' now' : '') + '" role="row">';
      h += '<span class="ks-dt-d" role="cell"><b>' + esc(dayLabel(r, m)) + '</b></span>';
      h += '<span class="ks-dt-s" role="cell">' + esc(r.sinsal.length ? r.sinsal.map(function (k) { return t('ss.' + k); }).join(' · ') : '—') + '</span>';
      var dtxt = t('td.para.' + r.rel);
      if (r.relB !== r.rel) { var dextra = t('dd.x.' + r.relB); if (dextra && dtxt.indexOf(dextra) === -1) dtxt += ' ' + dextra; }
      h += '<span class="ks-dt-f" role="cell">' + esc(dtxt) + '</span>';
      h += '<span class="ks-dt-sc" role="cell"><b class="ks-mt-pill" style="' + mtPillStyle(r.pill) + '">' + esc(mtPillText(r.pill)) + '</b></span>';
      h += '</div>';
    });
    h += '</div>';
    h += '<p class="ks-note">' + esc(t('dd.note')) + '</p></section>';
    return h;
  }
  function heartSvg(good) {
    if (good) return '<svg class="ks-heart good" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S3.6 15.3 3.6 8.9A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 8.4 2.9c0 6.4-8.4 11.4-8.4 11.4z"/><path class="smile" d="M8.7 11.7c.9 1.2 2 1.8 3.3 1.8s2.4-.6 3.3-1.8"/></svg>';
    return '<svg class="ks-heart bad" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S3.6 15.3 3.6 8.9A4.9 4.9 0 0 1 12 6a4.9 4.9 0 0 1 8.4 2.9c0 6.4-8.4 11.4-8.4 11.4z"/><path class="crack" d="M12 6.3l-1.9 4.1 3.3 2.4-2.7 3.7 1.7 2.6"/></svg>';
  }
  function loveScore(P, idx) {
    var st = idx % 10, br = idx % 12;
    var r1 = relOf(P.dmEl, STEM_EL[st]), r2 = relOf(P.dmEl, BRANCH_EL[br]);
    var base = { output: 78, wealth: 68, resource: 58, same: 50, pressure: 36 };
    var s = base[r1] * 0.55 + base[r2] * 0.45;
    s += (hash('lv' + P.dayIdx + '|' + idx) % 7) - 3;
    var ss = sinsalOf(P, idx);
    if (ss.indexOf('dohwa') !== -1 || ss.indexOf('hongyeom') !== -1) s += 6;
    if (ss.indexOf('ceoneul') !== -1) s += 4;
    if (br === (P.dp.branch + 6) % 12) s -= 14;
    if (br === YU[P.dp.branch]) s += 6;
    return clamp(Math.round(s), 30, 95);
  }
  function loveCalendarHtml(P, y, m) {
    var days = daysInYM(y, m), first = wdIdx(y, m, 1), td = todayBkk();
    var h = '<section class="ks-lc" id="ksLove">';
    h += '<h3 class="ks-mt-title">' + esc(t('lc.title', { m: monthLbl(m) })) + '</h3>';
    h += '<div class="ks-lc-box">';
    h += '<div class="ks-lc-legend"><span class="ks-lc-lg">' + heartSvg(true) + esc(t('lc.good')) + '</span><span class="ks-lc-lg">' + heartSvg(false) + esc(t('lc.bad')) + '</span></div>';
    h += '<div class="ks-lc-grid">';
    ['lc.sun', 'lc.mon', 'lc.tue', 'lc.wed', 'lc.thu', 'lc.fri', 'lc.sat'].forEach(function (k, i) { h += '<span class="ks-lc-wd' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + esc(t(k)) + '</span>'; });
    for (var i = 0; i < first; i++) h += '<span class="ks-lc-cell empty"></span>';
    for (var d = 1; d <= days; d++) {
      var wd = wdIdx(y, m, d), idx = dayIdxOf(y, m, d), sc = loveScore(P, idx);
      var heart = sc >= 70 ? heartSvg(true) : sc <= 40 ? heartSvg(false) : '';
      h += '<span class="ks-lc-cell' + (wd === 0 ? ' sun' : wd === 6 ? ' sat' : '') + ((td.y === y && td.m === m && td.d === d) ? ' today' : '') + '">' + heart + '<b>' + d + '</b></span>';
    }
    h += '</div></div>';
    h += '<p class="ks-note">' + esc(t('lc.note')) + '</p></section>';
    return h;
  }

  /* ---------- auspicious days (#54399) + prescription (#54402) ---------- */
  function goodDaysInfo(P, y, m) {
    var rows = dailyList(P, y, m);
    function pick(fn, n, asc) { return rows.filter(fn).sort(function (a, b) { return (asc ? a.raw - b.raw : b.raw - a.raw) || a.d - b.d; }).slice(0, n); }
    var move = pick(function (r) { return (r.rel === 'output' || r.sinsal.indexOf('yeokma') !== -1) && r.pill !== 'cb' && r.raw >= 58; }, 2, false);
    var doc = pick(function (r) { return r.rel === 'resource' || r.sinsal.indexOf('munchang') !== -1 || r.sinsal.indexOf('ceoneul') !== -1; }, 2, false);
    var money = pick(function (r) { return r.pill !== 'cb' && (r.rel === 'wealth' || (r.rel === 'output' && r.relB === 'wealth')); }, 2, false);
    var meet = pick(function (r) { return r.sinsal.indexOf('dohwa') !== -1 || r.sinsal.indexOf('hongyeom') !== -1 || r.dbr === YU[P.dp.branch]; }, 2, false);
    var ben = pick(function (r) { return r.sinsal.indexOf('ceoneul') !== -1 || r.dbr === YU[P.dp.branch] || r.dbr === P.dp.branch; }, 2, false);
    var avoid = pick(function (r) { return r.pill === 'cb' || r.raw <= 50; }, 3, true);
    return { move: move, doc: doc, money: money, meet: meet, ben: ben, avoid: avoid };
  }
  function goodDaysHtml(P, y, m) {
    var g = goodDaysInfo(P, y, m), td = todayBkk();
    function chips(arr) { if (!arr.length) return '<span class="ks-gd-none">' + esc(t('gd.none')) + '</span>'; return arr.map(function (r) { var c = MT_COLOR[r.pill] || MT_COLOR['60']; return '<span class="ks-gd-chip" style="background:' + c.bg + ';border-color:' + c.bd + ';color:' + c.fg + '">' + esc(dayChip(r, m)) + '</span>'; }).join(''); }
    var h = '<section class="ks-gd" id="ksGd">';
    h += '<h3 class="ks-mt-title">' + esc(t('gd.title', { m: monthLbl(m) })) + '</h3>';
    h += '<div class="ks-gd-grid">';
    [['gd.moveT', g.move, 'move'], ['gd.docT', g.doc, 'doc'], ['gd.moneyT', g.money, 'money'], ['gd.meetT', g.meet, 'meet'], ['gd.benT', g.ben, 'ben'], ['gd.avoidT', g.avoid, 'avoid']].forEach(function (x) {
      h += '<div class="ks-gd-card ' + x[2] + '"><b>' + esc(t(x[0])) + '</b><div class="ks-gd-chips">' + chips(x[1]) + '</div></div>';
    });
    h += '</div>';
    h += '<p class="ks-note">' + esc(t('gd.basis', { dm: t('st.' + P.dp.stem) })) + '</p></section>';
    return h;
  }
  function remedyHtml(P, y, m) {
    var g = goodDaysInfo(P, y, m);
    var wEl = ELK[P.weak];
    var car = g.avoid.slice(0, 2);
    var h = '<section class="ks-rx" id="ksRx">';
    h += '<h3 class="ks-mt-title">' + esc(t('rx.title', { weakEl: t('elN.' + wEl) })) + '</h3>';
    h += '<div class="ks-rx-grid">';
    h += '<div class="ks-rx-card wide"><b>' + esc(t('rx.careT')) + '</b><p>' + (car.length ? car.map(function (r) { return esc(dayChip(r, m)); }).join(' · ') : esc(t('gd.none'))) + '</p></div>';
    h += '<div class="ks-rx-card"><b>' + esc(t('rx.itemT')) + '</b><p>' + esc(t('rx.item.' + wEl)) + '</p></div>';
    h += '<div class="ks-rx-card"><b>' + esc(t('td.luckyColor')) + '</b><p><i class="ks-swatch el-' + wEl + '"></i>' + esc(t('col.' + wEl)) + '</p></div>';
    h += '<div class="ks-rx-card"><b>' + esc(t('td.luckyNum')) + '</b><p>' + luckyNumFor(P.weak) + '</p></div>';
    h += '<div class="ks-rx-card"><b>' + esc(t('rx.dirT')) + '</b><p>' + esc(t('rx.dir.' + wEl)) + '</p></div>';
    h += '<div class="ks-rx-card"><b>' + esc(t('rx.initT')) + '</b><p>' + esc(t('rx.init.' + wEl)) + '</p></div>';
    h += '</div>';
    h += '<p class="ks-note">' + esc(t('rx.note', { weakEl: t('elN.' + wEl) })) + '</p></section>';
    return h;
  }

  /* ---------- sharp scenario consult card (#54343) ---------- */
  function consultCardHtml(P, sc) {
    var tw = timing2027(P), V = qaVars(P);
    var dmStem = P.dp.stem;
    var relS = relOf(P.dmEl, STEM_EL[3]), relB = relOf(P.dmEl, BRANCH_EL[7]);
    var yrel = t('rels.' + relS) + '·' + t('rels.' + relB);
    var ySi = t('rels.' + relS) + (lang() === 'ko' ? '·' : '-') + t('rels.' + relB);
    var stKey = (P.focus && P.focus.st && STATES.indexOf(P.focus.st) !== -1) ? P.focus.st : 'stuck';
    var vars = {
      dm: t('st.' + dmStem), strongEl: V.strongEl, weakEl: V.weakEl, n: P.counts[P.strong], w: P.counts[P.weak],
      ya: t('elN.fire'), yb: t('elN.earth'), relA: t('rels.' + relS), relB: t('rels.' + relB), yrel: yrel, ySi: ySi,
      zod: V.zod, peer: V.peer, ind: V.ind, bestMonths: V.bestMonths, careMonths: V.careMonths, firstBest: V.firstBest,
      openMonths: tw.openStr, careMonths2: tw.careStr
    };
    var zone = (sc.area === 'wealth') ? 'wealth' : sc.area === 'health' ? 'health' : 'total';
    var h = '<section class="ks-cs" id="ksConsult">';
    h += '<div class="ks-cs-head"><span class="ks-cs-kick">🔮 ' + esc(t('cs.kick')) + '</span><span class="ks-cs-scen">' + esc(t('cd.g.' + sc.k.split('_')[0])) + ' › ' + esc(t('sc.' + sc.k)) + '</span></div>';
    h += '<div class="ks-cs-data"><span class="ks-cs-dl">' + esc(t('cs.dataT')) + '</span>';
    h += '<span>' + esc(t('cs.d1', vars)) + '</span><span>' + esc(t('cs.d2', vars)) + '</span><span>' + esc(t('cs.d3', vars)) + '</span><span>' + esc(t('cs.d4', vars)) + '</span></div>';
    h += '<p class="ks-cs-year">' + esc(t('cs.year', vars)) + '</p>';

    h += '<div class="ks-cs-part"><h4 class="ks-cs-h"><i>1</i>' + esc(t('cs.causeT')) + '</h4>';
    h += '<p class="ks-cs-p">' + esc(t('cs.why.' + sc.k, vars)) + '</p></div>';

    var openChips = tw.open.map(function (m) { return '<span class="ks-mchip good">' + esc(monthLbl(m)) + '</span>'; }).join('');
    var careChips = tw.care.map(function (m) { return '<span class="ks-mchip care">' + esc(monthLbl(m)) + '</span>'; }).join('');
    h += '<div class="ks-cs-part"><h4 class="ks-cs-h"><i>2</i>' + esc(t('cs.whenT')) + '</h4>';
    h += '<div class="ks-cs-months"><span class="l">' + esc(t('cs.openL')) + '</span>' + openChips + '<span class="l">' + esc(t('cs.careL')) + '</span>' + careChips + '</div>';
    h += '<p class="ks-cs-p">' + esc(t('cs.when.' + zone, vars)) + '</p></div>';

    h += '<div class="ks-cs-part"><h4 class="ks-cs-h"><i>3</i>' + esc(t('cs.whoT')) + '</h4>';
    h += '<ul class="ks-cs-dirs"><li><b>' + esc(t('cs.dirIndL')) + '</b> ' + esc(t('dr.dir.ind', { weak: V.weakEl, ind: V.ind })) + '</li>';
    h += '<li><b>' + esc(t('cs.dirZodL')) + '</b> ' + esc(t('dr.dir.zod', { zod: V.zod })) + '</li>';
    h += '<li><b>' + esc(t('cs.dirPeerL')) + '</b> ' + esc(t('dr.dir.peer', { peer: V.peer })) + '</li></ul>';
    h += '<p class="ks-cs-p" style="margin-top:6px">' + esc(t('cs.dir.' + sc.k, vars)) + '</p></div>';

    h += '<div class="ks-cs-part"><h4 class="ks-cs-h"><i>4</i>' + esc(t('dr.t4')) + '</h4>';
    h += '<div class="ks-cs-ta2"><div class="ks-cs-card do"><b>✅ ' + esc(t('cs.doTitle')) + '</b><p>' + esc(t('cs.do.' + sc.k, vars)) + '</p></div>';
    h += '<div class="ks-cs-card avoid"><b>⛔ ' + esc(t('cs.avoidTitle')) + '</b><p>' + esc(t('cs.avoid.' + sc.k, vars)) + '</p></div></div>';
    if (sc.cat === 'health') h += '<p class="ks-premind">' + esc(t('dr.remind.health')) + '</p>';
    if (sc.cat === 'money') h += '<p class="ks-premind">' + esc(t('dr.remind.money')) + '</p>';
    h += '</div>';

    h += '<blockquote class="ks-cs-close">' + esc(t('dr.close.' + stKey, V)) + '</blockquote>';
    h += '<div class="ks-cs-actions"><button type="button" class="ks-ghost" onclick="KS.openMenu(\'' + (zone === 'wealth' ? 'wealth' : zone === 'health' ? 'health' : 'total') + '\')">' + esc(t('cs.more')) + '</button>';
    h += '<button type="button" class="ks-ghost" onclick="KS.clearScenario()">' + esc(t('cs.again')) + '</button></div>';
    h += '</section>';
    return h;
  }

  /* ---------- finale consult block at the bottom (#54414) ---------- */
  function finaleHtml(P) {
    var sc = S.scenario && SCEN_BY[S.scenario] ? SCEN_BY[S.scenario] : null;
    var f = P.focus || {};
    var h = '<section class="ks-fin" id="ksFin">';
    h += '<div class="ks-fin-head"><span class="ks-fin-kick">🎯 ' + esc(t('cs.scenT')) + '</span>';
    h += '<h3 class="ks-fin-t">' + esc(t('fin.title')) + '</h3><p class="ks-fin-sub">' + esc(t('fin.sub')) + '</p></div>';
    h += '<div class="ks-fin-step"><i>1</i>' + esc(t('fin.s1')) + '</div>';
    h += '<div class="ks-fin-groups">';
    ((isTeen() && window.KS_TEEN) ? SCEN_GROUPS_TEEN : SCEN_GROUPS).forEach(function (G) {
      h += '<div class="ks-fin-g"><span class="ks-fin-gt">' + esc(t('cd.g.' + G.g)) + '</span><div class="ks-fin-chips">';
      G.ks.forEach(function (k) {
        h += '<button type="button" class="ks-fin-chip' + (S.scenario === k ? ' on' : '') + '" data-sc="' + k + '" aria-pressed="' + (S.scenario === k ? 'true' : 'false') + '" onclick="KS.pickScenario(\'' + k + '\')">' + esc(t('sc.' + k)) + '</button>';
      });
      h += '</div></div>';
    });
    h += '</div>';
    h += '<div class="ks-fin-step"><i>2</i>' + esc(t('fin.s2')) + '<span class="ks-opt">' + esc(t('fin.opt')) + '</span></div><div class="ks-fin-chips wide">';
    STATES.forEach(function (x) { h += '<button type="button" class="ks-fin-chip small' + (f.st === x ? ' on' : '') + '" data-st="' + x + '" aria-pressed="' + (f.st === x ? 'true' : 'false') + '" onclick="KS.pickFinSt(\'' + x + '\')">' + esc(t('st2.' + x)) + '</button>'; });
    h += '</div>';
    h += '<div class="ks-fin-step"><i>3</i>' + esc(t('fin.s3')) + '<span class="ks-opt">' + esc(t('fin.opt')) + '</span></div><div class="ks-fin-chips wide">';
    QS.forEach(function (x) { h += '<button type="button" class="ks-fin-chip small' + (f.q === x ? ' on' : '') + '" data-q="' + x + '" aria-pressed="' + (f.q === x ? 'true' : 'false') + '" onclick="KS.pickFinQ(\'' + x + '\')">' + esc(t('q2.' + x)) + '</button>'; });
    h += '</div>';
    h += '<div class="ks-cs-out" id="ksCsOut">' + (sc ? consultCardHtml(P, sc) : '<p class="ks-fin-hint">' + esc(t('fin.hint')) + '</p>') + '</div>';
    h += '</section>';
    return h;
  }
  function pickScenario(key) {
    var sc = SCEN_BY[key]; if (!sc || !S.profile) return;
    S.scenario = key;
    S.profile.focus = { cat: sc.cat, hsub: sc.hsub || 'self', st: S.profile.focus.st || '', q: sc.q, note: S.profile.focus.note || '' };
    var out = byId('ksCsOut');
    if (out) out.innerHTML = consultCardHtml(S.profile, sc);
    document.querySelectorAll('.ks-fin-chip[data-sc]').forEach(function (b) { var on = b.getAttribute('data-sc') === key; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('.ks-fin-chip[data-q]').forEach(function (b) { var on = b.getAttribute('data-q') === sc.q; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (out) { try { var y = out.getBoundingClientRect().top + window.pageYOffset - 84; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); } catch (e) { } }
  }
  function refreshConsult() {
    var sc = S.scenario && SCEN_BY[S.scenario] ? SCEN_BY[S.scenario] : null; var out = byId('ksCsOut');
    if (sc && out) out.innerHTML = consultCardHtml(S.profile, sc);
  }
  function pickFinSt(k) {
    if (!S.profile) return;
    S.profile.focus.st = (S.profile.focus.st === k) ? '' : k;
    document.querySelectorAll('.ks-fin-chip[data-st]').forEach(function (b) { var on = b.getAttribute('data-st') === S.profile.focus.st; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    refreshConsult();
  }
  function pickFinQ(k) {
    if (!S.profile) return;
    S.profile.focus.q = (S.profile.focus.q === k) ? '' : k;
    document.querySelectorAll('.ks-fin-chip[data-q]').forEach(function (b) { var on = b.getAttribute('data-q') === S.profile.focus.q; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    refreshConsult();
  }
  function clearScenario() {
    S.scenario = '';
    if (S.profile) S.profile.focus.q = '';
    document.querySelectorAll('.ks-fin-chip[data-sc],.ks-fin-chip[data-q]').forEach(function (b) { b.classList.toggle('on', false); b.setAttribute('aria-pressed', 'false'); });
    var out = byId('ksCsOut'); if (out) out.innerHTML = '<p class="ks-fin-hint">' + esc(t('fin.hint')) + '</p>';
  }


  /* ============================================================
     [2027-01-01] 현실 적용형 사주 풀이 — ① 현재 상황(역할) 보정 · ② 모듈형 4대 카드 · ③ 명리 근거 + 1탭 운세 회고
     · 서버비 0원: 계산은 이 브라우저 안에서 끝나고, 역할 선택과 회고만 localStorage에 남긴다.
     · 모든 문구는 t('kr.*') (fate-realistic.text.js) 의 KO/EN/TH 를 그대로 쓴다.
     ============================================================ */
  var ROLE_KEY = 'fate_role_v1';
  var REFLECT_KEY = 'fate_reflect_v1';
  var ROLE_IDS = ['employee', 'business', 'freelancer', 'jobseeker', 'student'];
  var ROLE_GEN = 'gen';
  var MOD_VIEWS = ['total', 'newyear', 'month', 'wealth', 'health', 'today', 'week'];
  var REFLECT_VIEWS = ['total', 'newyear', 'month', 'wealth', 'health', 'today', 'week', 'soulmate', 'match', 'tarot', 'lucky'];
  var RF_TOPICS = ['work', 'money', 'people', 'health', 'timing'];

  /* ---------- ① 현재 상황(역할) — 선택값은 기기에 저장 ---------- */
  function loadRole() {
    try {
      var v = localStorage.getItem(ROLE_KEY) || sessionStorage.getItem(ROLE_KEY);
      if (v && ROLE_IDS.indexOf(v) !== -1) S.role = v;
    } catch (e) { }
  }
  function saveRole() {
    try {
      if (S.role && ROLE_IDS.indexOf(S.role) !== -1) { localStorage.setItem(ROLE_KEY, S.role); sessionStorage.setItem(ROLE_KEY, S.role); }
      else { localStorage.removeItem(ROLE_KEY); sessionStorage.removeItem(ROLE_KEY); }
    } catch (e) { }
  }
  function normalizeRole() {
    if (S.profile && ageOfProfile(S.profile) < 20 && S.role && S.role !== 'student') { S.role = ''; saveRole(); }
  }
  function effRole() {
    if (S.role && ROLE_IDS.indexOf(S.role) !== -1) return S.role;
    if (S.profile && ageOfProfile(S.profile) < 20) return 'student';
    return ROLE_GEN;
  }
  function formRole() {
    if (S.role && ROLE_IDS.indexOf(S.role) !== -1) return S.role;
    if (concernTeenMode()) return 'student';
    return ROLE_GEN;
  }
  function pickRole(k) {
    if (ROLE_IDS.indexOf(k) === -1) return;
    readSelects();
    S.role = (S.role === k) ? '' : k;
    saveRole();
    renderPanel(true);
  }
  function roleChipsHtml(cur) {
    return ROLE_IDS.map(function (k) {
      var on = (cur === k);
      return '<button type="button" class="ksr-rp' + (on ? ' on' : '') + '" data-role="' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="KS.pickRole(\'' + k + '\')">' + esc(t('kr.role.' + k)) + '</button>';
    }).join('');
  }
  function rolePickHtml() {
    var teenNote = concernTeenMode() ? ' ' + t('kr.role.teenAuto') : '';
    var h = '<div class="ksr-pick" id="ksrFormRole">';
    h += '<div class="ksr-rolebar"><span class="ksr-role-l" id="ksrFormRoleL">' + esc(t('kr.role.label')) + '</span><div class="ksr-roles" role="group" aria-labelledby="ksrFormRoleL">' + roleChipsHtml(formRole()) + '</div></div>';
    h += '<p class="ksr-roleh">' + esc(t('kr.role.hint') + teenNote) + '</p></div>';
    return h;
  }
  function roleStripHtml() {
    return '<div class="ksr-rolebar ksr-rolebar-res"><span class="ksr-role-l" id="ksrResRoleL">' + esc(t('kr.role.resLbl')) + '</span><div class="ksr-roles" role="group" aria-labelledby="ksrResRoleL">' + roleChipsHtml(effRole()) + '</div></div>';
  }

  /* ---------- ② 모듈형 4대 카드 — 기간·근거·타이밍은 이미 계산된 엔진 값만 사용 ---------- */
  function periodInfo(P, view) {
    if (view === 'total') {
      var dn = daeunInfo(P), cd = dn.list[dn.cur];
      return { rel: relOf(P.dmEl, BRANCH_EL[cd.branch]), branch: cd.branch, key: 'kr.p.total', vars: { gp: STEMS[cd.stem] + BRANCHS[cd.branch], sib: t('sib.' + tenGodKey(P.dp.stem, cd.stem)) } };
    }
    if (view === 'month') {
      var mi = monthInfo(P);
      var ml = (lang() === 'en') ? t('mon.' + mi.m).slice(0, 3) : monthLbl(mi.m);
      return { rel: mi.rel, branch: mi.mp.branch, key: 'kr.p.month', vars: { mon: ml, gp: STEMS[mi.mp.stem] + BRANCHS[mi.mp.branch], sib: t('sib.' + tenGodKey(P.dp.stem, mi.mp.stem)) } };
    }
    if (view === 'today' || view === 'week') {
      var td = todayInfo(P), idx = td.idx;
      return { rel: td.rel, branch: idx % 12, key: view === 'week' ? 'kr.p.week' : 'kr.p.today', vars: { gp: ganjiDay(idx), sib: t('sib.' + tenGodKey(P.dp.stem, idx % 10)) } };
    }
    if (view === 'wealth') {
      var w = wealthInfo(P);
      return { rel: relOf(P.dmEl, BRANCH_EL[7]), branch: 7, key: 'kr.p.wealth', vars: { gp: '丁未', sib: t('sib.' + tenGodKey(P.dp.stem, 3)), wEl: t('elN.' + ELK[w.el]), wN: w.n } };
    }
    if (view === 'health') {
      var hs = ny2027(P).areas.health.score;
      return { rel: relOf(P.dmEl, BRANCH_EL[7]), branch: 7, key: 'kr.p.health', vars: { gp: '丁未', sib: t('sib.' + tenGodKey(P.dp.stem, 3)), hs: hs } };
    }
    return { rel: relOf(P.dmEl, BRANCH_EL[7]), branch: 7, key: 'kr.p.newyear', vars: { gp: '丁未', sib: t('sib.' + tenGodKey(P.dp.stem, 3)) } };
  }
  function realEvidence(P, view) {
    var per = periodInfo(P, view), st = P.strScore || strengthInfo(P);
    var s = t('kr.ev.base', {
      dm: t('st.' + P.dp.stem), strongEl: t('elN.' + ELK[P.strong]), n: P.counts[P.strong],
      lvl: t('mx.' + st.lvl), a: st.a, b: st.b, period: t(per.key, per.vars)
    });
    var bt = branchRel(P.dp.branch, per.branch);
    if (bt !== 'plain') s += ' · ' + t('kr.ev.hap.' + bt, { db: t('br.' + P.dp.branch), pb: t('br.' + per.branch) });
    return s;
  }
  function cpLab(area, role) {
    return t('kr.cp.lab.' + area + (role === 'student' ? '.student' : ''));
  }
  function realEvidence2(P, role) {
    var a = ny2027(P).areas, st = P.strScore || strengthInfo(P);
    return t('kr.ev2', {
      workLab: cpLab('work', role), moneyLab: cpLab('money', role), relLab: cpLab('rel', role),
      work: a.work.score, money: a.wealth.score, rel: a.love.score, health: a.health.score, lvl: t('mx.' + st.lvl)
    });
  }
  function realTiming(P) {
    var td = todayBkk(), seq = [], i;
    for (i = 0; i < 21; i++) {
      var dt = addDays(td.y, td.m, td.d, i);
      var idx = dayIdxOf(dt.y, dt.m, dt.d);
      var sc = scoreDay(P, idx, 'dd' + dateKey(dt.y, dt.m, dt.d));
      var dbr = idx % 12, dst = idx % 10;
      seq.push({
        i: i, m: dt.m, d: dt.d, wd: wdIdx(dt.y, dt.m, dt.d), idx: idx, score: sc.score,
        rel: relOf(P.dmEl, STEM_EL[dst]), relB: relOf(P.dmEl, BRANCH_EL[dbr]),
        chung: dbr === (P.dp.branch + 6) % 12, sinsal: sinsalOf(P, idx)
      });
    }
    function aScore(x) {
      var s = x.score;
      if (x.rel === 'resource' || x.rel === 'output' || x.rel === 'wealth') s += 5;
      if (x.relB === 'resource' || x.relB === 'output' || x.relB === 'wealth') s += 5;
      if (x.sinsal.indexOf('munchang') !== -1 || x.sinsal.indexOf('ceoneul') !== -1) s += 3;
      if (x.sinsal.indexOf('yeokma') !== -1) s += 2;
      if (x.rel === 'pressure' || x.relB === 'pressure') s -= 8;
      return s;
    }
    function cScore(x) {
      var s = 100 - x.score;
      if (x.chung) s += 30;
      if (x.rel === 'pressure') s += 10;
      if (x.relB === 'pressure') s += 10;
      return s;
    }
    var action = seq.filter(function (x) { return !x.chung; }).sort(function (a, b) { return aScore(b) - aScore(a) || a.i - b.i; }).slice(0, 3);
    var ach = {}; action.forEach(function (x) { ach[x.idx] = 1; });
    var check = seq.filter(function (x) { return !ach[x.idx]; }).sort(function (a, b) { return cScore(b) - cScore(a) || a.i - b.i; }).slice(0, 3);
    action.sort(function (a, b) { return a.i - b.i; });
    check.sort(function (a, b) { return a.i - b.i; });
    return { action: action, check: check };
  }
  function realDayPill(x) {
    return dayLabel(x, x.m) + ' · ' + ganjiDay(x.idx) + (lang() === 'ko' ? '일' : '');
  }
  function realisticHtml(P, view) {
    if (!P || MOD_VIEWS.indexOf(view) === -1) return '';
    var role = effRole();
    var per = periodInfo(P, view);
    var tm = realTiming(P);
    var td = todayBkk(), tidx = dayIdxOf(td.y, td.m, td.d);
    if (!P.strScore) P.strScore = strengthInfo(P);
    var h = '<section class="ksr" id="ksReal" data-ksr-view="' + esc(view) + '" data-ksr-role="' + esc(role) + '">';
    h += '<div class="ksr-head"><span class="ksr-kicker">' + esc(t('kr.kick')) + '</span><h3 class="ksr-title">' + esc(t('kr.title')) + '</h3>' + roleStripHtml() + '</div>';

    /* 01 국면 요약 */
    h += '<div class="ksr-block" id="ksrB1"><div class="ksr-bh"><span class="ksr-bn">01</span><h4 class="ksr-bt">' + esc(t('kr.b1.t')) + '</h4></div>';
    h += '<p class="ksr-theme"><span class="ksr-tlab">' + esc(t('kr.b1.themeLab')) + '</span>' + esc(t('kr.theme.' + per.rel)) + '</p>';
    h += '<div class="ksr-duo"><div class="ksr-do"><b>✓ ' + esc(t('kr.b1.doLab')) + '</b><p>' + esc(t('kr.b1.do.' + role)) + '</p></div>';
    h += '<div class="ksr-avoid"><b>✕ ' + esc(t('kr.b1.avoidLab')) + '</b><p>' + esc(t('kr.b1.avoid.' + role)) + '</p></div></div>';
    h += '<p class="ksr-ev"><span>' + esc(t('kr.evLbl')) + '</span>' + esc(realEvidence(P, view)) + '</p></div>';

    /* 02 영역별 체크포인트 */
    h += '<div class="ksr-block" id="ksrB2"><div class="ksr-bh"><span class="ksr-bn">02</span><h4 class="ksr-bt">' + esc(t('kr.b2.t')) + '</h4></div>';
    h += '<p class="ksr-bsub">' + esc(t('kr.b2.sub')) + '</p><div class="ksr-cps">';
    ['work', 'money', 'rel'].forEach(function (a) {
      h += '<div class="ksr-cp" data-ksr-cp="' + a + '"><b>' + esc(cpLab(a, role)) + '</b><p>' + esc(t('kr.b2.' + a + '.' + role)) + '</p></div>';
    });
    h += '</div><p class="ksr-ev"><span>' + esc(t('kr.evLbl')) + '</span>' + esc(realEvidence2(P, role)) + '</p></div>';

    /* 03 타이밍 캘린더 */
    function pills(arr) {
      if (!arr.length) return '<span class="ksr-tm-none">' + esc(t('kr.b3.none')) + '</span>';
      return arr.map(function (x) { return '<span class="ksr-tm-pill">' + esc(realDayPill(x)) + '</span>'; }).join('');
    }
    h += '<div class="ksr-block" id="ksrB3"><div class="ksr-bh"><span class="ksr-bn">03</span><h4 class="ksr-bt">' + esc(t('kr.b3.t')) + '</h4></div>';
    h += '<p class="ksr-bsub">' + esc(t('kr.b3.sub')) + '</p><div class="ksr-tm">';
    h += '<div class="ksr-tm-col act"><div class="ksr-tm-h"><b>' + esc(t('kr.b3.action')) + '</b><span>' + esc(t('kr.b3.actionSub' + (role === 'student' ? '.student' : ''))) + '</span></div><div class="ksr-tm-pills">' + pills(tm.action) + '</div><p class="ksr-tm-hint">' + esc(t('kr.b3.act.' + role)) + '</p></div>';
    h += '<div class="ksr-tm-col chk"><div class="ksr-tm-h"><b>' + esc(t('kr.b3.check')) + '</b><span>' + esc(t('kr.b3.checkSub' + (role === 'student' ? '.student' : ''))) + '</span></div><div class="ksr-tm-pills">' + pills(tm.check) + '</div><p class="ksr-tm-hint">' + esc(t('kr.b3.chk.' + role)) + '</p></div>';
    h += '</div><p class="ksr-ev"><span>' + esc(t('kr.evLbl')) + '</span>' + esc(t('kr.ev3', { g: ganjiDay(tidx), sib: t('sib.' + tenGodKey(P.dp.stem, tidx % 10)), na: tm.action.length, nc: tm.check.length })) + '</p></div>';

    /* 04 3단 대비 시나리오 */
    h += '<div class="ksr-block" id="ksrB4"><div class="ksr-bh"><span class="ksr-bn">04</span><h4 class="ksr-bt">' + esc(t('kr.b4.t')) + '</h4></div>';
    h += '<p class="ksr-bsub">' + esc(t('kr.b4.sub')) + '</p><div class="ksr-scen">';
    [['best', 'kr.b4.best'], ['mid', 'kr.b4.mid'], ['var', 'kr.b4.var']].forEach(function (x) {
      h += '<div class="ksr-sc ' + x[0] + '"><b>' + esc(t(x[1])) + '</b><p>' + esc(t('kr.b4.' + x[0] + '.' + role)) + '</p></div>';
    });
    h += '</div></div>';

    h += '<p class="ksr-disc">' + esc(t(isTeen() ? 'kr.disc.teen' : 'kr.disc')) + '</p></section>';
    return h;
  }

  /* ---------- ③ 1탭 '오늘의 운세 회고' (localStorage fate_reflect_v1 · 서버 전송 0) ---------- */
  function reflectLoad() {
    try { var raw = localStorage.getItem(REFLECT_KEY); var o = raw ? JSON.parse(raw) : {}; return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; }
  }
  function reflectStore(o) {
    try {
      var ks = Object.keys(o).sort();
      if (ks.length > 60) ks.slice(0, ks.length - 60).forEach(function (k) { delete o[k]; });
      localStorage.setItem(REFLECT_KEY, JSON.stringify(o));
    } catch (e) { }
  }
  function reflectDay() { var td = todayBkk(); return dateKey(td.y, td.m, td.d); }
  function reflectEntry(o, tk) {
    var e = o[tk] || {};
    return {
      good: (Array.isArray(e.good) ? e.good : []).filter(function (x) { return RF_TOPICS.indexOf(x) !== -1; }),
      bad: (Array.isArray(e.bad) ? e.bad : []).filter(function (x) { return RF_TOPICS.indexOf(x) !== -1; }),
      goodMemo: String(e.goodMemo || '').slice(0, 90), badMemo: String(e.badMemo || '').slice(0, 90)
    };
  }
  function reflectHas(e) { return !!(e && (e.good.length || e.bad.length || e.goodMemo || e.badMemo)); }
  function reflectToggle(kind, key) {
    if ((kind !== 'good' && kind !== 'bad') || RF_TOPICS.indexOf(key) === -1) return;
    var o = reflectLoad(), tk = reflectDay(), e = reflectEntry(o, tk), arr = e[kind];
    var i = arr.indexOf(key);
    if (i === -1) arr.push(key); else arr.splice(i, 1);
    if (reflectHas(e)) { e.at = Date.now(); o[tk] = e; } else delete o[tk];
    reflectStore(o);
    renderPanel(true);
  }
  function reflectMemo(kind, val) {
    if (kind !== 'good' && kind !== 'bad') return;
    var o = reflectLoad(), tk = reflectDay(), e = reflectEntry(o, tk);
    e[kind + 'Memo'] = String(val || '').slice(0, 90);
    if (reflectHas(e)) { e.at = Date.now(); o[tk] = e; } else delete o[tk];
    reflectStore(o);
  }
  function reflectSave() {
    var o = reflectLoad(), tk = reflectDay(), e = reflectEntry(o, tk);
    var gi = byId('ksrRfGoodMemo'), bi = byId('ksrRfBadMemo');
    if (gi) e.goodMemo = String(gi.value || '').slice(0, 90);
    if (bi) e.badMemo = String(bi.value || '').slice(0, 90);
    if (reflectHas(e)) { e.at = Date.now(); o[tk] = e; } else delete o[tk];
    reflectStore(o);
    renderPanel(true);
    showToast(t('kr.rf.saved'));
  }
  function reflectOpen() { S.rfOpen = !S.rfOpen; renderPanel(true); }
  function reflectClear() {
    try { localStorage.removeItem(REFLECT_KEY); } catch (e) { }
    S.rfOpen = false;
    renderPanel(true);
    showToast(t('kr.rf.cleared'));
  }
  function rfChips(kind, selected) {
    return RF_TOPICS.map(function (k) {
      var on = selected.indexOf(k) !== -1;
      return '<button type="button" class="ksr-rf-chip' + (on ? ' on' : '') + '" data-rf="' + kind + ':' + k + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="KS.reflectToggle(\'' + kind + '\',\'' + k + '\')">' + esc(t('kr.rf.chip.' + k)) + '</button>';
    }).join('');
  }
  function reflectHtml() {
    if (!S.profile) return '';
    var o = reflectLoad(), tk = reflectDay(), e = reflectEntry(o, tk);
    var days = Object.keys(o).filter(function (k) { return reflectHas(reflectEntry(o, k)); }).sort().reverse();
    var loggedToday = reflectHas(e);
    var h = '<section class="ksr-rf" id="ksReflect">';
    h += '<div class="ksr-bh"><span class="ksr-rf-mark" aria-hidden="true">✓</span><span class="ksr-kicker">' + esc(t('kr.rf.kick')) + '</span><h4 class="ksr-bt">' + esc(t('kr.rf.t')) + '</h4></div>';
    h += '<p class="ksr-rf-sub">' + esc(t('kr.rf.sub')) + '</p>';
    ['good', 'bad'].forEach(function (kind) {
      var arr = e[kind] || [];
      var id = kind === 'good' ? 'ksrRfGoodMemo' : 'ksrRfBadMemo';
      h += '<div class="ksr-rf-group"><span class="ksr-rf-lab ' + kind + '">' + esc(t('kr.rf.' + kind)) + '</span><div class="ksr-rf-chips">' + rfChips(kind, arr) + '</div>';
      h += '<input id="' + id + '" class="ksr-rf-memo" type="text" maxlength="90" autocomplete="off" value="' + esc(e[kind + 'Memo'] || '') + '" placeholder="' + esc(t('kr.rf.memoPh')) + '" oninput="KS.reflectMemo(\'' + kind + '\',this.value)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();KS.reflectSave();}"></div>';
    });
    h += '<div class="ksr-rf-actions"><button type="button" class="ksr-rf-btn" onclick="KS.reflectSave()">' + esc(t('kr.rf.save')) + '</button>';
    if (days.length) h += '<button type="button" class="ksr-rf-link" onclick="KS.reflectOpen()">' + esc(t(S.rfOpen ? 'kr.rf.less' : 'kr.rf.more')) + '</button>';
    if (days.length) h += '<button type="button" class="ksr-rf-link danger" onclick="KS.reflectClear()">' + esc(t('kr.rf.clear')) + '</button>';
    h += '</div>';
    h += '<p class="ksr-rf-status" id="ksrRfStatus"><b>' + esc(t(loggedToday ? 'kr.rf.todayOn' : 'kr.rf.todayOff')) + '</b> · ' + esc(days.length ? t('kr.rf.count', { n: days.length }) : t('kr.rf.none')) + '</p>';
    if (S.rfOpen && days.length) {
      h += '<div class="ksr-rf-log"><span class="ksr-rf-logt">' + esc(t('kr.rf.logTitle')) + '</span>';
      days.slice(0, 7).forEach(function (k) {
        var d = reflectEntry(o, k);
        var g = d.good.map(function (x) { return t('kr.rf.chip.' + x); }).join(' · ');
        var b = d.bad.map(function (x) { return t('kr.rf.chip.' + x); }).join(' · ');
        h += '<div class="ksr-rf-row"><b>' + esc(k) + '</b><div class="ksr-rf-rowx">';
        if (g) h += '<span class="g">' + esc(t('kr.rf.goodShort')) + ' · ' + esc(g) + '</span>';
        if (b) h += '<span class="b">' + esc(t('kr.rf.badShort')) + ' · ' + esc(b) + '</span>';
        if (d.goodMemo) h += '<span class="m">' + esc(d.goodMemo) + '</span>';
        if (d.badMemo) h += '<span class="m">' + esc(d.badMemo) + '</span>';
        h += '</div></div>';
      });
      h += '</div>';
    }
    h += '</section>';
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

  /* v4 #54761 — bottom quick-switch bar under every result card */
  var QUICK_VIEWS = ['today', 'month', 'total', 'newyear', 'wealth', 'health', 'match', 'soulmate', 'compat', 'week', 'tarot', 'lucky', 'talisman'];
  /* hub-side label keys, so the pills read exactly like the hub menu (4대 통일성) */
  var QUICK_LABEL = { today: 'h.today', month: 'h.month', total: 'h.life', newyear: 'h.newyear', wealth: 'h.wealth', health: 'h.health', match: 'h.match', soulmate: 'h.soulmate', compat: 'h.compat', week: 'h.week', tarot: 'h.tarot', lucky: 'h.lucky', talisman: 'h.talisman' };
  function isResultView(v) { return QUICK_VIEWS.indexOf(v) >= 0; }
  function quickBarHtml() {
    var h = '<section class="ks-qbar" id="ksQbar"><div class="ks-qbar-t">✨ ' + esc(t('qbar.title')) + '</div><div class="ks-qbar-pills">';
    QUICK_VIEWS.forEach(function (k) {
      if (k === S.view) return;
      var lab = QUICK_LABEL[k] ? t(QUICK_LABEL[k]) : t('m.' + k + '.t');
      if (lab === (QUICK_LABEL[k] || '')) lab = t('m.' + k + '.t');
      h += '<button type="button" class="ks-qpill" onclick="KS.openMenu(\'' + k + '\')">' + esc(lab) + '</button>';
    });
    h += '</div><button type="button" class="ks-qbar-hub" onclick="KS.go(\'hub\')">🏠 ' + esc(t('qbar.hub')) + '</button></section>';
    return h;
  }
  function renderPanel(keepScroll) {
    var p = byId('ksPanel'); if (!p) return;
    var old = byId('ksBody'); var st = old ? old.scrollTop : 0;
    var bh = bodyHtml();
    if (isResultView(S.view)) { if (REFLECT_VIEWS.indexOf(S.view) !== -1) bh += reflectHtml(); bh += quickBarHtml(); }
    p.innerHTML = panelHead() + '<div class="ks-body" id="ksBody">' + bh + '</div>' + panelFoot();
    /* [2027-01-01 Phase 2] 판정 레이어(FLOW/MIXED/FRICTION · 출생요일 · 공유 2줄) — window.FATE_V2_CARDS=false 면 레이어가 스스로 작동하지 않는다 */
    try { if (window.FATE_V2_CARDS !== false && window.FateVerdictLayer && typeof window.FateVerdictLayer.enhance === 'function') window.FateVerdictLayer.enhance(p); } catch (e) { }
    if (keepScroll) { var nb = byId('ksBody'); if (nb) nb.scrollTop = st; }
    if (byId('taCanvas')) setTimeout(function () { try { drawTalisman(); } catch (e) { } }, 30);
    /* centre the current-age column of the daeun timeline on narrow screens */
    try {
      var dnc = p.querySelector('.ks-dn-c.now'), dns = p.querySelector('.ks-dn-scroll');
      if (dnc && dns && dns.scrollWidth > dns.clientWidth) { var r1 = dnc.getBoundingClientRect(), r0 = dns.getBoundingClientRect(); dns.scrollLeft += (r1.left + r1.width / 2) - (r0.left + r0.width / 2); }
    } catch (e) { }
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
    /* [2027-01-01] 공유 텍스트에 Fate 공유 URL 포함 (&ref=share) */
    L.push('https://regentinter.com/iamregent/fate/?lang=' + encodeURIComponent(lang()) + '&ref=share');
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
    P.strScore = strengthInfo(P);
    return { P: P };
  }

  function pageHook(name, arg) { try { if (window.FatePage && typeof FatePage[name] === 'function') FatePage[name](arg); } catch (e) { } }
  function reveal() { var ov = byId('ksajuOv'); if (ov) ov.classList.add('open'); }
  function open() { reveal(); S.view = 'hub'; renderPanel(false); }
  function close() { var ov = byId('ksajuOv'); if (ov) ov.classList.remove('open'); S.view = 'hub'; pageHook('onClose'); }
  function go(view) {
    if (view === 'hub') { close(); return; }
    var from = S.view;
    S.view = view; S.prevView = from; S.pending = null; S.formError = ''; reveal(); renderPanel(false);
    var b = byId('ksBody'); if (b) b.scrollTop = 0;
    pageHook('onView', view);
  }
  function openMenu(k) {
    S.scenario = '';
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
    /* v4 #54761 — birth info kept for this session → open the reading straight away, no re-typing */
    if (S.profile && view !== 'form' && view !== 'hub') { S.qa = { q: '', intent: '', done: false, draft: '' }; go(view); return; }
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
    var r = buildProfile(S.form);
    if (r.error) { S.formError = r.error; S.wstep = 1; renderPanel(false); pageHook('onView', 'form'); return; }
    S.profile = r.P; S.formError = '';
    saveSession();
    if (S.remember) saveSavedProfile(); else removeSavedProfile();
    validateConcern();
    normalizeRole();
    S.qa = { q: '', intent: '', done: false, draft: '' };
    S.tarotPick = null; S.tarotDate = ''; S.compat = null; S.compatError = '';
    S.scenario = '';
    S.prevView = 'form';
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

  /* v4 #54761 — birth info lives in sessionStorage only (cleared when the tab/browser closes · no localStorage · no server) */
  var SESSION_KEY = 'ksaju_birth_v1';
  function saveSession() {
    try {
      var f = S.form; if (!f || !f.y || !f.m || !f.d || !f.gender) return;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ cal: f.cal || 'solar', leap: !!f.leap, y: String(f.y), m: String(f.m), d: String(f.d), hour: (f.hour === '' || f.hour === null || f.hour === undefined) ? '' : String(f.hour), gender: f.gender }));
    } catch (e) { }
  }
  function loadSession() {
    try {
      var raw = sessionStorage.getItem(SESSION_KEY); if (!raw) return false;
      var o = JSON.parse(raw); if (!o || !o.y || !o.m || !o.d || !o.gender) return false;
      var f = emptyForm();
      f.cal = o.cal === 'lunar' ? 'lunar' : 'solar'; f.leap = !!o.leap;
      f.y = String(o.y); f.m = String(o.m); f.d = String(o.d);
      f.hour = (o.hour === '' || o.hour === null || o.hour === undefined) ? '' : String(o.hour);
      f.gender = o.gender;
      var r = buildProfile(f); if (r.error) return false;
      S.profile = r.P; S.form = f;
      return true;
    } catch (e) { return false; }
  }

  /* ======================================================================
     [2027-01-02] 「내 정보 기억하기」 — 기기(localStorage)에만 저장 · 서버 전송 0
     key: fate_saved_profile_v1 · 생년월일·시간(모름 포함)·양/음력·성별·직업(선택)·고민 우선
     · 페이지를 다시 열면 자동 채움 + S.profile 복원 → 메뉴를 누르면 바로 결과가 열린다
     · 체크 해제 또는 「저장된 정보 지우기」 → 즉시 삭제
     ====================================================================== */
  var SAVED_KEY = 'fate_saved_profile_v1';
  function readSavedProfile() {
    try {
      var raw = localStorage.getItem(SAVED_KEY); if (!raw) return null;
      var o = JSON.parse(raw); if (!o || !o.y || !o.m || !o.d || !o.gender) return null;
      return o;
    } catch (e) { return null; }
  }
  function hasSavedProfile() { return !!readSavedProfile(); }
  function removeSavedProfile() { try { localStorage.removeItem(SAVED_KEY); } catch (e) { } }
  function saveSavedProfile() {
    try {
      var f = S.form;
      if (!f || !f.y || !f.m || !f.d || !f.gender) return false;
      localStorage.setItem(SAVED_KEY, JSON.stringify({
        v: 1, cal: f.cal === 'lunar' ? 'lunar' : 'solar', leap: !!f.leap,
        y: String(f.y), m: String(f.m), d: String(f.d),
        hour: (f.hour === '' || f.hour === null || f.hour === undefined) ? '' : String(f.hour),
        gender: f.gender,
        role: (S.role && ROLE_IDS.indexOf(S.role) !== -1) ? S.role : '',
        concern: S.concern || 'all',
        savedAt: new Date().toISOString()
      }));
      return true;
    } catch (e) { return false; }
  }
  function loadSavedProfile() {
    var o = readSavedProfile(); if (!o) return false;
    S.remember = true;
    if (S.profile) return false;               /* 이번 탭에서 이미 입력한 프로필이 있으면 그대로 둔다 */
    var f = emptyForm();
    f.cal = o.cal === 'lunar' ? 'lunar' : 'solar'; f.leap = !!o.leap;
    f.y = String(o.y); f.m = String(o.m); f.d = String(o.d);
    f.hour = (o.hour === '' || o.hour === null || o.hour === undefined) ? '' : String(o.hour);
    f.gender = o.gender;
    var r = buildProfile(f); if (r.error) return false;
    S.profile = r.P; S.form = f;
    if (o.concern && o.concern !== 'all') {
      var okc = (ageOfProfile(r.P) < 20) ? CONCERN_TEEN : CONCERN_ADULT;
      if (okc.indexOf(o.concern) !== -1) S.concern = o.concern;
    }
    if (o.role && ROLE_IDS.indexOf(o.role) !== -1) S.role = o.role;
    return true;
  }
  function toggleRemember() {
    readSelects();
    S.remember = !S.remember;
    if (S.remember) {
      if (saveSavedProfile()) showToast(t('rm.saved'));
    } else {
      removeSavedProfile();
      showToast(t('rm.cleared'));
    }
    renderPanel(true);
  }
  function clearSavedProfile() {
    removeSavedProfile();
    S.remember = false;
    showToast(t('rm.cleared'));
    renderPanel(true);
  }
  function rememberHtml() {
    var on = !!S.remember, has = hasSavedProfile();
    var h = '<div class="ks-rm" id="ksRemember">';
    h += '<label class="ks-rm-l" for="ksRememberCk"><input type="checkbox" id="ksRememberCk" class="ks-rm-ck"' + (on ? ' checked' : '') + ' onchange="KS.toggleRemember()"><span class="ks-rm-t">' + esc(t('rm.label')) + '</span></label>';
    h += '<p class="ks-rm-hint">🔒 ' + esc(t('rm.hint')) + '</p>';
    if (has) h += '<button type="button" class="ks-rm-clear" onclick="KS.clearSavedProfile()">' + esc(t('rm.clear')) + '</button>';
    h += '</div>';
    return h;
  }

  /* init */
  function init() {
    /* overlay shell (kept light; contents rendered by renderPanel) */
    var ov = document.createElement('div');
    ov.className = 'ov ks-ov'; ov.id = 'ksajuOv';
    ov.innerHTML = '<aside class="ks-panel" id="ksPanel" role="dialog" aria-modal="true" aria-labelledby="ksTitle"></aside>';
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var host = byId('fStage') || document.body;
    host.appendChild(ov);
    loadSession();
    loadConcern();
    loadRole();
    loadSavedProfile();
    validateConcern();
    normalizeRole();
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
    pickConcern: pickConcern,
    pickRole: pickRole, toggleRemember: toggleRemember, clearSavedProfile: clearSavedProfile, reflectToggle: reflectToggle, reflectMemo: reflectMemo, reflectSave: reflectSave, reflectOpen: reflectOpen, reflectClear: reflectClear,
    pickTarot: pickTarot, redrawTarot: redrawTarot,
    qaDraft: qaDraft, qaAsk: qaAsk, qaSend: qaSend, qaReset: qaReset,
    copyNums: copyNums, copy: copy,
    pCal: pCal, pLeap: pLeap, pGender: pGender, pSelChange: pSelChange, compatSubmit: compatSubmit, compatReset: compatReset,
    toggleEx: toggleEx, exTab: exTab,
    pickScenario: pickScenario, pickFinSt: pickFinSt, pickFinQ: pickFinQ, clearScenario: clearScenario,
    taWish: taWish, taToggle: taToggle, taName: taName, taDownload: taDownload,
    /* exposed for QA / verification */
    _talisman: { TALISMANS: TALISMANS, TAL_BY: TAL_BY, autoTalismanKey: autoTalismanKey, talismanReason: talismanReason, draw: drawTalisman },
    _engine: {
      computePillars: computePillars, lunarToSolar: lunarToSolar, jdn: jdn, dayIdxOf: dayIdxOf, relOf: relOf,
      ny2027: ny2027, timing2027: timing2027, todayInfo: todayInfo, weekInfo: weekInfo, monthInfo: monthInfo,
      wealthInfo: wealthInfo, compatInfo: compatInfo, tarotDeck: tarotDeck, luckyNums: luckyNums,
      detectIntent: detectIntent, ganjiStr: ganjiStr, todayBkk: todayBkk, hourLabel: hourLabel,
      monthly2027: monthly2027, daeunInfo: daeunInfo, dailyList: dailyList, goodDaysInfo: goodDaysInfo, strengthInfo: strengthInfo, tenGodKey: tenGodKey, loveScore: loveScore, sinsalOf: sinsalOf, consultCardHtml: consultCardHtml, todayAreas: todayAreas, todayTimeFlow: todayTimeFlow, branchRel: branchRel
    },
    _real: { roles: ROLE_IDS, effRole: effRole, periodInfo: periodInfo, realEvidence: realEvidence, realEvidence2: realEvidence2, realTiming: realTiming, reflectLoad: reflectLoad },
    _state: S,
    _render: function () { renderPanel(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
