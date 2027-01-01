/* ==========================================================================
   I am Fate Regent — fate-verdict-layer.js  (Phase 2 · 90점 기술·논리 뼈대 · 2027-01-01)
   ─ Verdict-First: 계산(ksaju.js) → 판정(FLOW · MIXED · FRICTION) → 4대 카드 보정 → 공유 2줄 → 익명 이벤트
   ─ ① 국면 판정 배지 + 합>충 상쇄(MIXED) · ② RISK_CAP=1(고위험 강조는 화면에 1장만)
     ③ 출생 요일(วันเกิด) 배지 + 기질 1줄 · ④ 공유용 1~2줄 카드(1탭 복사)
     ⑤ 익명 이벤트 훅 card_view / share_click / feedback_bad  (localStorage fate_events_v1 · 외부 전송 0)
   ─ 롤백 스위치: window.FATE_V2_CARDS = false (또는 window.USE_V2_CARDS = false) → 이 레이어는 아무것도 하지 않는다.
     (ksaju.js v47의 renderPanel 은 이 파일의 enhance(panel) 를 1줄 호출만 하므로, 되돌리면 v46 화면 그대로)
   ─ 개인정보(생년월일·시진·이름)는 어디에도 저장·전송하지 않는다. 계산은 이 브라우저 안에서만.
   ========================================================================== */
(function () {
  'use strict';

  var VERSION = '1.0.0';
  var RISK_CAP = 1;
  var SHARE_BASE = 'https://regentinter.com/iamregent/fate/';
  var EVT_KEY = 'fate_events_v1';
  var EVT_ALLOW = { card_view: 1, share_click: 1, feedback_bad: 1 };

  /* ------------------------------------------------------------------
     1) 문구 사전 (KO/EN/TH) — t('kr.*') 사전과 같은 납작한 키 구조.
        TH 는 기존 용어집(재물=การเงิน · 관계=ความสัมพันธ์ · ยันต์ · วันอาทิตย์ …) 표기와 맞춘 최소 라벨.
     ------------------------------------------------------------------ */
  var VT = {
    ko: {
      'v2.verdict.flow': '관계 순행',
      'v2.verdict.mixed': '관계 조율·상쇄',
      'v2.verdict.friction': '관계 방어 우선',
      'v2.verdict.aria.flow': '관계 흐름 판정 순행 — 충·형·해 없이 관계가 매끄러운 구간 (속도는 지금 날씨 기준)',
      'v2.verdict.aria.mixed': '관계 흐름 판정 조율·상쇄 — 충과 합이 함께 있어 조율이 필요한 구간',
      'v2.verdict.aria.friction': '관계 흐름 판정 방어 우선 — 충·형이 관계에 압박을 주는 구간, 지키는 쪽이 유리',
      'v2.vnote.flow': '충·형·해 없이 관계의 흐름은 매끄러운 국면이에요 — 속도는 바로 아래 ‘지금 날씨’ 기압에 맞춰 정하세요.',
      'v2.vnote.mixed': '충·형·해 {c}개와 합 {h}개가 함께 있어요 — 무거운 경고보다 조율과 확인이 먼저인 국면이에요.',
      'v2.vnote.friction': '충·형·해 {c}개 · 합 {h}개 — 새로 벌이기보다 확인·보류로 속도를 낮추는 편이 안전해요.',
      'v2.basis': '근거 · 기간 {pb} 기준: {list}',
      'v2.slot.y': '년지', 'v2.slot.m': '월지', 'v2.slot.d': '일지', 'v2.slot.h': '시지',
      'v2.rel.chung': '충', 'v2.rel.hyung': '형', 'v2.rel.hae': '해', 'v2.rel.yu': '육합', 'v2.rel.sam': '삼합',
      'v2.wd.pill': '{day}생',
      'v2.wd.k': '출생 요일',
      'v2.wd.0': '일요일',
      'v2.wd.1': '월요일',
      'v2.wd.2': '화요일',
      'v2.wd.3': '수요일',
      'v2.wd.4': '목요일',
      'v2.wd.5': '금요일',
      'v2.wd.6': '토요일',
      'v2.wd.trait.0': '{c} · 빛이 먼저 드는 자리 — 시작하는 힘, 그리고 지키려는 자존심.',
      'v2.wd.trait.1': '{c} · 달이 물을 부르는 자리 — 말보다 먼저 살피고, 오래 기억하는 힘.',
      'v2.wd.trait.2': '{c} · 불꽃이 먼저 움직이는 자리 — 결단이 빠르고, 앞장서는 쪽에 서요.',
      'v2.wd.trait.3': '{c} · 바람이 소식을 나르는 자리 — 생각과 말이 빠르고, 사람 사이를 잇는 힘.',
      'v2.wd.trait.4': '{c} · 큰 나무가 그늘을 드리우는 자리 — 배우고 가르치며 넓게 키우는 힘.',
      'v2.wd.trait.5': '{c} · 꽃이 사람을 부르는 자리 — 감각이 곱고, 마음을 움직이는 힘.',
      'v2.wd.trait.6': '{c} · 묵직한 산이 자리를 지키는 자리 — 느려도 끝내 완성하는 힘.',
      'v2.sh.k': '공유용 두 줄',
      'v2.sh.copy': '복사',
      'v2.sh.copied': '복사했어요 · 붙여넣기만 하면 돼요',
      'v2.sh.copiedSel': '텍스트를 선택했어요 · 길게 눌러 복사해 주세요',
      'v2.sh.hint': '한 번 누르면 두 줄과 링크가 함께 복사돼요.',
      'v2.sh.l1': '[{wd} · {v}] {theme}',
      'v2.sh.l2': '할 일: {do} · 부적 {tal}',
      'v2.mitigate.cp': '경고를 겹쳐 읽지 않도록, 아래 세 영역은 ‘확인할 신호’로만 가볍게 짚었어요.'
    },
    en: {
      'v2.verdict.flow': 'Flow (Relations)',
      'v2.verdict.mixed': 'Mixed (Relations)',
      'v2.verdict.friction': 'Defend first (Relations)',
      'v2.verdict.aria.flow': 'Relations verdict: Flow — no clash or penalty; relationships run smooth (pace follows Weather now below)',
      'v2.verdict.aria.mixed': 'Relations verdict: Mixed — clash and harmony together, so tune rather than push',
      'v2.verdict.aria.friction': 'Relations verdict: Defend first — clash and penalty press on relationships, so protect what you have',
      'v2.vnote.flow': 'No clash, penalty or harm — relationships and timing run smooth; set your pace by “Weather now” just below.',
      'v2.vnote.mixed': 'Clash {c} · harmony {h} — both are in play, so tune and confirm first instead of heavy warnings.',
      'v2.vnote.friction': 'Clash {c} · harmony {h} — clash leads here, so slow down to confirm and hold rather than start something new.',
      'v2.basis': 'Basis · against the period branch {pb}: {list}',
      'v2.slot.y': 'year', 'v2.slot.m': 'month', 'v2.slot.d': 'day', 'v2.slot.h': 'hour',
      'v2.rel.chung': 'clash', 'v2.rel.hyung': 'penalty', 'v2.rel.hae': 'harm', 'v2.rel.yu': 'combine', 'v2.rel.sam': 'trine',
      'v2.wd.pill': 'Born {day}',
      'v2.wd.k': 'Birth day',
      'v2.wd.0': 'Sunday',
      'v2.wd.1': 'Monday',
      'v2.wd.2': 'Tuesday',
      'v2.wd.3': 'Wednesday',
      'v2.wd.4': 'Thursday',
      'v2.wd.5': 'Friday',
      'v2.wd.6': 'Saturday',
      'v2.wd.trait.0': '{c} · where light arrives first — the power to begin, and a pride that holds its line.',
      'v2.wd.trait.1': '{c} · where the moon calls the water — watch before you speak, and remember for long.',
      'v2.wd.trait.2': '{c} · where the flame moves first — quick to decide, the one who steps forward.',
      'v2.wd.trait.3': '{c} · where the wind carries news — quick in thought and word, a bridge between people.',
      'v2.wd.trait.4': '{c} · where a great tree gives shade — learn, teach, and grow things wide.',
      'v2.wd.trait.5': '{c} · where the blossom draws people — a soft sense for what moves the heart.',
      'v2.wd.trait.6': '{c} · where the quiet mountain holds its place — slow, but finishes what it starts.',
      'v2.sh.k': 'Two lines to share',
      'v2.sh.copy': 'Copy',
      'v2.sh.copied': 'Copied · just paste it',
      'v2.sh.copiedSel': 'Text selected · press and hold to copy',
      'v2.sh.hint': 'One tap copies both lines and the link.',
      'v2.sh.l1': '[{wd} · {v}] {theme}',
      'v2.sh.l2': 'To do: {do} · Talisman {tal}',
      'v2.mitigate.cp': 'So warnings do not stack, the three areas below stay light signals to check.'
    },
    th: {
      'v2.verdict.flow': 'สายสัมพันธ์ไหลลื่น',
      'v2.verdict.mixed': 'สายสัมพันธ์สมดุล–ประคอง',
      'v2.verdict.friction': 'สายสัมพันธ์ตั้งรับก่อน',
      'v2.verdict.aria.flow': 'สถานะความสัมพันธ์ช่วงนี้ ไหลลื่น — ไม่มีชง ซิง หรือไห่ ความสัมพันธ์ราบรื่น (จังหวะความเร็วดูจากสภาพอากาศตอนนี้ด้านล่าง)',
      'v2.verdict.aria.mixed': 'สถานะความสัมพันธ์ช่วงนี้ สมดุล–ประคอง — มีทั้งชงและมุมรวมสมพงษ์อยู่ในช่วงเดียวกัน จึงควรประคองและเช็กให้ชัวร์',
      'v2.verdict.aria.friction': 'สถานะความสัมพันธ์ช่วงนี้ ตั้งรับก่อน — มีแรงชงและซิงกดันอยู่ เน้นประคองและรักษาสิ่งที่มีจะอุ่นใจกว่า',
      'v2.vnote.flow': 'ไม่มีชง ซิง หรือไห่ ความสัมพันธ์ไหลลื่นดี — ปรับจังหวะตามความกดอากาศใน “สภาพอากาศตอนนี้” ด้านล่างได้เลย',
      'v2.vnote.mixed': 'มีมุมชง–ซิง–ไห่ {c} จุด และมุมรวม {h} จุดอยู่ด้วยกัน — ช่วงนี้เน้นปรับจูนและเช็กให้รอบคอบ ดีกว่ากังวลเกินไป',
      'v2.vnote.friction': 'มุมชง–ซิง–ไห่ {c} จุด · มุมรวม {h} จุด — ชะลอจังหวะ เน้นเช็กและพักเรื่องที่ยังไม่ชัวร์ไว้ก่อน จะปลอดภัยกว่าเริ่มอะไรใหม่',
      'v2.basis': 'อ้างอิง · เทียบกับฐานช่วงนี้ {pb}: {list}',
      'v2.slot.y': 'ปี', 'v2.slot.m': 'เดือน', 'v2.slot.d': 'วัน', 'v2.slot.h': 'ยาม',
      'v2.rel.chung': 'ชง', 'v2.rel.hyung': 'ซิง', 'v2.rel.hae': 'ไห่', 'v2.rel.yu': 'ลิ่วเหอ', 'v2.rel.sam': 'ซานเหอ',
      'v2.wd.pill': 'เกิด{day}',
      'v2.wd.k': 'วันเกิด',
      'v2.wd.0': 'วันอาทิตย์',
      'v2.wd.1': 'วันจันทร์',
      'v2.wd.2': 'วันอังคาร',
      'v2.wd.3': 'วันพุธ',
      'v2.wd.4': 'วันพฤหัสบดี',
      'v2.wd.5': 'วันศุกร์',
      'v2.wd.6': 'วันเสาร์',
      'v2.wd.trait.0': 'สี{c} · จุดที่แสงส่องถึงก่อน — พลังของการเริ่มต้น และความภูมิใจที่ยืนหยัดในจุดยืน',
      'v2.wd.trait.1': 'สี{c} · จุดที่จันทร์เรียกสายน้ำ — สังเกตก่อนพูด และเป็นคนจำแม่นไม่ลืมง่าย',
      'v2.wd.trait.2': 'สี{c} · จุดที่เปลวไฟขยับก่อน — ตัดสินใจไว และกล้านำหน้าคนอื่นเสมอ',
      'v2.wd.trait.3': 'สี{c} · จุดที่สายลมพัดข่าวสาร — คิดไวพูดคล่อง และเป็นตัวกลางเชื่อมผู้คนเข้าด้วยกัน',
      'v2.wd.trait.4': 'สี{c} · จุดที่ไม้ใหญ่แผ่ร่มเงา — รักการเรียนรู้ ถ่ายทอด และต่อยอดให้เติบโตกว้างไกล',
      'v2.wd.trait.5': 'สี{c} · ดอกไม้ดึงดูดผู้คน — เซนส์ละเอียดอ่อน และมีเสน่ห์จับใจคน',
      'v2.wd.trait.6': 'สี{c} · จุดที่ภูผามั่นคงไม่หวั่นไหว — ค่อย ๆ ไปแต่ทำจนสำเร็จ',
      'v2.sh.k': 'สองบรรทัดสำหรับแชร์',
      'v2.sh.copy': 'คัดลอก',
      'v2.sh.copied': 'คัดลอกแล้ว · วางได้เลย',
      'v2.sh.copiedSel': 'เลือกข้อความแล้ว · แตะค้างเพื่อคัดลอก',
      'v2.sh.hint': 'แตะครั้งเดียว จะคัดลอกสองบรรทัดพร้อมลิงก์',
      'v2.sh.l1': '[{wd} · {v}] {theme}',
      'v2.sh.l2': 'ควรทำ: {do} · {tal}',
      'v2.mitigate.cp': 'เพื่อไม่ให้คำเตือนซ้อนทับกัน สามเรื่องด้านล่างนี้จึงเป็นเพียงสัญญาณให้เช็กดูเบา ๆ'
    }
  };

  /* 공유 2줄 안전 상한 (KO 140자 · TH 180~220자 · EN 220자) */
  var SHARE_CAP = {
    ko: { l1: 60, l2: 78, total: 140 },
    en: { l1: 122, l2: 138, total: 260 },
    th: { l1: 105, l2: 112, total: 217 }
  };

  /* 출생 요일 — 태국 전통 생일 색(สีประจำวัน) 대응 */
  var WD_COLOR = ['red', 'yellow', 'pink', 'green', 'orange', 'blue', 'purple'];
  var WD_HEX = { red: '#DC2626', yellow: '#EAB308', pink: '#EC4899', green: '#16A34A', orange: '#F97316', blue: '#3B82F6', purple: '#8B5CF6' };

  var CLASH_REL = { chung: 1, hyung: 1, hae: 1 };
  var HARM_REL = { yu: 1, sam: 1 };
  var BR_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var YU = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
  var SAM = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];

  var lastRender = null;   /* { l1, l2, url, verdict, view, role, locale } */
  var toastTimer = null;
  var delegateBound = false;

  /* ------------------------------------------------------------------
     helpers
     ------------------------------------------------------------------ */
  function langOf() {
    try { var l = document.documentElement.getAttribute('lang'); return (l === 'ko' || l === 'en' || l === 'th') ? l : 'ko'; } catch (e) { return 'ko'; }
  }
  function fill(s, vars) {
    return String(s === undefined || s === null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return (vars && vars[k] !== undefined) ? String(vars[k]) : m; });
  }
  function tv(key, vars) {
    var l = langOf();
    var m = VT[l] || VT.ko;
    var s = m[key];
    if (s === undefined) s = VT.ko[key];
    if (s === undefined) s = key;
    return vars ? fill(s, vars) : s;
  }
  function kt(key, l) {
    var K = window.KS_TEXT || {};
    var m = K[l || langOf()] || K.ko || {};
    var v = m[key];
    if (v === undefined) v = (K.ko || {})[key];
    return v === undefined ? '' : v;
  }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function debugOn() {
    try { return /[?&]debug=1(&|$)/.test(window.location.search || ''); } catch (e) { return false; }
  }

  /* ------------------------------------------------------------------
     명리 관계 — ksaju.js 의 branchRel 이 있으면 그걸 쓰고, 없으면 같은 표로 계산
     ------------------------------------------------------------------ */
  function hyung(a, b) {
    var g1 = [2, 5, 8], g2 = [1, 7, 10];
    if (g1.indexOf(a) !== -1 && g1.indexOf(b) !== -1) return true;
    if (g2.indexOf(a) !== -1 && g2.indexOf(b) !== -1) return true;
    if ((a === 0 && b === 3) || (a === 3 && b === 0)) return true;
    return false;
  }
  function hae(a, b) {
    var p = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
    for (var i = 0; i < p.length; i++) { if ((p[i][0] === a && p[i][1] === b) || (p[i][1] === a && p[i][0] === b)) return true; }
    return false;
  }
  function branchRelLocal(a, b) {
    if (a === b) return ([4, 6, 9, 11].indexOf(a) !== -1) ? 'hyung' : 'same';
    if (YU[a] === b) return 'yu';
    if ((a + 6) % 12 === b) return 'chung';
    for (var g = 0; g < SAM.length; g++) { if (SAM[g].indexOf(a) !== -1 && SAM[g].indexOf(b) !== -1) return 'sam'; }
    if (hyung(a, b)) return 'hyung';
    if (hae(a, b)) return 'hae';
    return 'plain';
  }
  function branchRel(a, b) {
    try {
      if (window.KS && window.KS._engine && typeof window.KS._engine.branchRel === 'function') return window.KS._engine.branchRel(a, b);
    } catch (e) { }
    return branchRelLocal(a, b);
  }

  /* ------------------------------------------------------------------
     deriveVerdict(P, view) → { verdict, mitigated, clashes, harmonies, periodBranch, periodRel }
       · 기간(대운·월·일) 지지와 내 사주 네 기둥(년·월·일·시)의 관계를 모두 본다
       · 충(沖)·형(刑)·해(害) = clash / 육합(六合)·삼합(三合) = harmony
       · 둘 다 있으면 MIXED(상쇄: mitigated), clash 만 있으면 FRICTION, 그 외 FLOW
     ------------------------------------------------------------------ */
  function periodInfo(P, view) {
    try { if (window.KS && window.KS._real && typeof window.KS._real.periodInfo === 'function') return window.KS._real.periodInfo(P, view); } catch (e) { }
    return null;
  }
  function deriveVerdict(P, view) {
    view = view || 'month';
    var per = P ? periodInfo(P, view) : null;
    var perB = (per && typeof per.branch === 'number') ? per.branch : 7;
    var perRel = (per && per.rel) || 'same';
    var out = { verdict: 'FLOW', mitigated: false, clashes: [], harmonies: [], periodBranch: perB, periodRel: perRel, view: view };
    if (!P) return out;
    var slots = [];
    if (P.dp) slots.push({ k: 'd', b: P.dp.branch });
    if (P.mp) slots.push({ k: 'm', b: P.mp.branch });
    if (P.yp) slots.push({ k: 'y', b: P.yp.branch });
    if (P.hp) slots.push({ k: 'h', b: P.hp.branch });
    for (var i = 0; i < slots.length; i++) {
      var r = branchRel(perB, slots[i].b);
      if (CLASH_REL[r]) out.clashes.push({ slot: slots[i].k, branch: slots[i].b, rel: r });
      else if (HARM_REL[r]) out.harmonies.push({ slot: slots[i].k, branch: slots[i].b, rel: r });
    }
    if (out.clashes.length && out.harmonies.length) { out.verdict = 'MIXED'; out.mitigated = true; }
    else if (out.clashes.length) { out.verdict = 'FRICTION'; out.mitigated = false; }
    else { out.verdict = 'FLOW'; out.mitigated = false; }
    return out;
  }

  /* 카드별 riskLevel(0 안전 · 1 관찰 · 2 주의) — RISK_CAP 를 넘는 카드는 1로 낮춘다 */
  function cardRisks(verdict) {
    return [
      { id: 'ksrB1', card: 'phase', risk: verdict === 'FRICTION' ? 2 : verdict === 'MIXED' ? 1 : 0 },
      { id: 'ksrB2', card: 'checkpoints', risk: verdict === 'FRICTION' ? 2 : verdict === 'MIXED' ? 1 : 0 },
      { id: 'ksrB3', card: 'timing', risk: 0 },
      { id: 'ksrB4', card: 'scenarios', risk: 1 }
    ];
  }
  function applyRiskCap(verdict) {
    var cards = cardRisks(verdict), seen = 0, capped = 0, out = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i], lvl = c.risk;
      if (lvl >= 2) {
        seen += 1;
        if (seen > RISK_CAP) { lvl = 1; capped += 1; }
      }
      out.push({ id: c.id, card: c.card, risk: lvl, capped: lvl !== c.risk });
    }
    return { cards: out, cappedRiskCards: capped };
  }

  /* ------------------------------------------------------------------
     출생 요일 (0=일 ~ 6=토) — 양력 생일 기준
     ------------------------------------------------------------------ */
  function weekdayOf(P) {
    if (!P) return 0;
    var y = (P.by || P.sy), m = (P.bm || P.sm), d = (P.bd || P.sd);
    var wd = new Date(y, m - 1, d).getDay();
    return (wd >= 0 && wd <= 6) ? wd : 0;
  }
  function weekdayName(wd) { return tv('v2.wd.' + wd); }
  function weekdayColor(wd) {
    var c = WD_COLOR[wd] || 'red';
    return { key: c, name: kt('ta.col.' + c) || c, hex: WD_HEX[c] || '#94A3B8' };
  }
  function weekdayTrait(wd) {
    var col = weekdayColor(wd).name || '';
    return tv('v2.wd.trait.' + wd, { c: col });
  }

  /* ------------------------------------------------------------------
     공유용 1~2줄 카드
     ------------------------------------------------------------------ */
  function parenSafe(cut) {
    /* 잘린 지점이 괄호 안이면, 열린 괄호 앞에서 끊어 '…' — 괄호가 반쯤 열린 채로 남지 않게 */
    var depth = 0, lastOpen = -1;
    for (var i = 0; i < cut.length; i++) {
      var ch = cut.charAt(i);
      if (ch === '(' || ch === '（') { depth += 1; lastOpen = i; }
      else if (ch === ')' || ch === '）') { if (depth > 0) depth -= 1; }
    }
    if (depth > 0 && lastOpen > 0) return cut.slice(0, lastOpen);
    return cut;
  }
  function clipText(s, max) {
    s = String(s === undefined || s === null ? '' : s).replace(/\s+/g, ' ').trim();
    if (max < 2) return '';
    if (s.length <= max) return s;
    var cut = s.slice(0, max - 1);
    var marks = [', ', ' — ', ' · ', '; ', ' และ', ' and ', ' but ', ' โดย', ' แล้ว', ' ให้', ' เพราะ', '. '];
    var best = -1;
    for (var i = 0; i < marks.length; i++) { var p = cut.lastIndexOf(marks[i]); if (p > best) best = p; }
    if (best >= Math.floor(max * 0.45)) return parenSafe(cut.slice(0, best)).replace(/[\s,·—;.]+$/, '') + '…';
    var sp = cut.lastIndexOf(' ');
    if (sp >= Math.floor(max * 0.4)) return parenSafe(cut.slice(0, sp)).replace(/[\s,·—;.]+$/, '') + '…';
    return parenSafe(cut).replace(/[\s,·—;.]+$/, '') + '…';
  }
  function shareUrl(locale) {
    return SHARE_BASE + '?lang=' + encodeURIComponent(locale || 'ko') + '&ref=share';
  }
  function talismanFor(P) {
    try { if (window.KS && window.KS._talisman && typeof window.KS._talisman.autoTalismanKey === 'function') return window.KS._talisman.autoTalismanKey(P, ''); } catch (e) { }
    return 'mansa';
  }
  function buildShare(P, view, role, vres) {
    var l = langOf();
    var cap = SHARE_CAP[l] || SHARE_CAP.ko;
    var wd = weekdayOf(P);
    var wdPill = fill(tv('v2.wd.pill'), { day: weekdayName(wd) });
    var vlabel = tv('v2.verdict.' + String(vres.verdict).toLowerCase());
    var rel = vres.periodRel || 'same';
    var theme = kt('kr.theme.' + rel);
    if (!theme) theme = kt('kr.theme.same');
    var doLine = kt('kr.b1.do.' + (role || 'gen'));
    if (!doLine) doLine = kt('kr.b1.do.gen');
    var talName = kt('ta.name.' + talismanFor(P));

    /* line 1 — [출생요일 · 판정] + 기압 한 줄 */
    var pre1 = fill(tv('v2.sh.l1'), { wd: wdPill, v: vlabel, theme: '' });
    var budget1 = Math.max(8, cap.l1 - pre1.length);
    var l1 = pre1 + clipText(theme, budget1);
    var cut1 = String(theme).length > budget1;

    /* line 2 — [상황 보정 행동 1줄] + [추천 부적 1키워드] */
    var tpl2 = fill(tv('v2.sh.l2'), { do: '\u0000', tal: talName });
    var parts = tpl2.split('\u0000');
    var pre2 = parts[0] || '', post2 = parts[1] || '';
    var budget2 = Math.max(8, cap.l2 - pre2.length - post2.length);
    var l2 = (pre2 + clipText(doLine, budget2) + post2).replace(/\s{2,}/g, ' ').trim();
    var cut2 = String(doLine).length > budget2;

    var url = shareUrl(l);
    return {
      locale: l, wd: wd, wdPill: wdPill, verdict: vres.verdict, vlabel: vlabel,
      line1: l1, line2: l2, url: url,
      maxChars: cap.total, chars: l1.length + l2.length,
      clipped: { l1: cut1, l2: cut2 },
      role: role || 'gen'
    };
  }

  /* ------------------------------------------------------------------
     익명 이벤트 훅 — 외부 전송 0 · localStorage fate_events_v1 · ?debug=1 일 때만 console
     개인정보(생년월일·시진·이름) 절대 없음: verdict/view/role/locale/textId/cardId 만
     ------------------------------------------------------------------ */
  function readEvents() {
    try {
      var raw = window.localStorage.getItem(EVT_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object') o = {};
      if (!o.counts || typeof o.counts !== 'object') o.counts = {};
      if (!Array.isArray(o.last)) o.last = [];
      return o;
    } catch (e) { return { counts: {}, last: [] }; }
  }
  function track(event, meta) {
    if (!EVT_ALLOW[event]) return false;
    meta = meta || {};
    var m = {};
    var fields = ['verdict', 'view', 'role', 'locale', 'cardId', 'textId', 'wd', 'capped'];
    for (var i = 0; i < fields.length; i++) {
      if (meta[fields[i]] !== undefined && meta[fields[i]] !== null) m[fields[i]] = String(meta[fields[i]]).slice(0, 48);
    }
    try {
      var st = readEvents();
      var key = [event, m.verdict || '', m.view || '', m.role || '', m.locale || '', m.textId || '', m.cardId || ''].join('|');
      st.counts[key] = (Number(st.counts[key]) || 0) + 1;
      st.last.push({ e: event, m: m, ts: Date.now() });
      if (st.last.length > 40) st.last = st.last.slice(st.last.length - 40);
      window.localStorage.setItem(EVT_KEY, JSON.stringify(st));
    } catch (e) { }
    if (debugOn() && window.console && console.log) { try { console.log('[fateTrack]', event, m); } catch (e2) { } }
    return true;
  }

  /* ------------------------------------------------------------------
     토스트 · 클립보드 (성공했으면 성공만 말한다 — 가짜 오류 없음)
     ------------------------------------------------------------------ */
  function toast(msg) {
    try {
      var ex = document.getElementById('ksToast'); if (ex && ex.parentNode) ex.parentNode.removeChild(ex);
      var d = document.createElement('div'); d.id = 'ksToast'; d.className = 'ks-toast'; d.textContent = msg;
      var host = document.getElementById('ksBody') || document.getElementById('ksPanel') || document.body;
      if (host) host.appendChild(d);
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { var e = document.getElementById('ksToast'); if (e && e.parentNode) e.parentNode.removeChild(e); }, 2400);
    } catch (e) { }
  }
  function selectShareText() {
    try {
      var box = document.getElementById('ksShareText'); if (!box) return false;
      var r = document.createRange(); r.selectNodeContents(box);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      return true;
    } catch (e) { return false; }
  }
  function copyToClipboard(text, done) {
    function legacy() {
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select(); try { ta.setSelectionRange(0, text.length); } catch (e0) { }
        ok = !!(document.execCommand && document.execCommand('copy'));
        if (ta.parentNode) ta.parentNode.removeChild(ta);
      } catch (e) { ok = false; }
      if (!ok) selectShareText();
      done(ok);
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, legacy);
        return;
      }
    } catch (e) { }
    legacy();
  }
  function copyShare() {
    if (!lastRender) return false;
    var text = lastRender.line1 + '\n' + lastRender.line2 + '\n' + lastRender.url;
    track('share_click', { verdict: lastRender.verdict, view: lastRender.view, role: lastRender.role, locale: lastRender.locale, cardId: 'share' });
    copyToClipboard(text, function (ok) { toast(tv(ok ? 'v2.sh.copied' : 'v2.sh.copiedSel')); });
    return true;
  }

  /* 1탭 회고의 '달랐던 지점'(data-rf="bad:*") 이 켜지면 feedback_bad — 익명 카운트만 */
  function bindDelegate() {
    if (delegateBound) return;
    delegateBound = true;
    document.addEventListener('click', function (ev) {
      try {
        var t = ev.target;
        while (t && t !== document && !(t.classList && t.classList.contains('ksr-rf-chip'))) t = t.parentNode;
        if (!t || t === document) return;
        var rf = t.getAttribute('data-rf') || '';
        if (rf.indexOf('bad:') !== 0) return;
        var now = document.querySelector('.ksr-rf-chip[data-rf="' + rf + '"]');
        if (!now || now.getAttribute('aria-pressed') !== 'true') return;
        var cur = lastRender || {};
        track('feedback_bad', { verdict: cur.verdict, view: cur.view, role: cur.role, locale: langOf(), textId: 'reflect:' + rf.slice(4) });
      } catch (e) { }
    }, false);
  }

  /* 판정 근거 한 줄 — 어느 기둥이 기간 가지와 충/합인지 (근거 ↔ 조언 정합을 눈으로 확인) */
  function basisText(vres) {
    var items = [];
    var groups = [vres.clashes, vres.harmonies];
    for (var g = 0; g < groups.length; g++) {
      var arr = groups[g] || [];
      for (var i = 0; i < arr.length; i++) {
        var s = arr[i];
        var slot = tv('v2.slot.' + s.slot);
        var rel = tv('v2.rel.' + s.rel);
        items.push(slot + ' ' + (BR_HANJA[s.branch] || '') + ' ' + rel);
      }
    }
    if (!items.length) return '';
    return tv('v2.basis', { pb: BR_HANJA[vres.periodBranch] || '', list: items.join(' · ') });
  }

  /* ------------------------------------------------------------------
     enhance(panel) — renderPanel 이 innerHTML 을 갈아끼운 직후 1회 호출
     ------------------------------------------------------------------ */
  function enhance(panel) {
    if (typeof document === 'undefined') return null;
    if (window.FATE_V2_CARDS === false || window.USE_V2_CARDS === false) return null;
    if (!panel || typeof panel.querySelector !== 'function') return null;
    var real = panel.querySelector('#ksReal');
    if (!real) return null;
    var S = (window.KS && window.KS._state) || null;
    var P = S && S.profile;
    if (!P) return null;
    if (real.getAttribute('data-ksv') === '1') return null;   /* 이미 보정한 화면 */

    var view = real.getAttribute('data-ksr-view') || 'month';
    var role = real.getAttribute('data-ksr-role') || 'gen';
    var l = langOf();
    var vres = deriveVerdict(P, view);
    var v = vres.verdict;
    var wd = weekdayOf(P);
    var wcol = weekdayColor(wd);
    var cap = applyRiskCap(v);

    /* ① 판정 배지 + 출생 요일 배지 — 01 국면 요약 헤더 안 */
    var b1 = panel.querySelector('#ksrB1') || real.querySelector('#ksrB1');
    var bh = b1 && b1.querySelector('.ksr-bh');
    if (bh) {
      var badges = document.createElement('div');
      badges.className = 'ksv-badges';
      var vAria = tv('v2.verdict.aria.' + String(v).toLowerCase());
      badges.innerHTML =
        '<span class="ksv-pill ksv-v" data-verdict="' + esc(v) + '" title="' + esc(vAria) + '" aria-label="' + esc(vAria) + '"><i class="ksv-dot" aria-hidden="true"></i>' + esc(vres.verdictLabel || tv('v2.verdict.' + String(v).toLowerCase())) + '</span>' +
        '<span class="ksv-pill ksv-wd" data-wd="' + wd + '" title="' + esc(tv('v2.wd.k') + ' · ' + weekdayName(wd)) + '"><i class="ksv-dot" aria-hidden="true" style="background:' + esc(wcol.hex) + '"></i>' + esc(fill(tv('v2.wd.pill'), { day: weekdayName(wd) })) + '</span>';
      bh.appendChild(badges);

      /* ② 출생 요일 기질 1줄 */
      var trait = document.createElement('p');
      trait.className = 'ksv-trait'; trait.id = 'ksvTrait';
      trait.innerHTML = '<span class="ksv-trait-k">' + esc(tv('v2.wd.k')) + '</span>' + esc(weekdayTrait(wd));
      bh.parentNode.insertBefore(trait, bh.nextSibling);

      /* ③ 판정 한 줄 설명 (MIXED 의 상쇄 문구 포함) */
      var note = document.createElement('p');
      note.className = 'ksv-vnote'; note.id = 'ksvVnote';
      note.setAttribute('data-ksv-verdict', v);
      note.textContent = tv('v2.vnote.' + String(v).toLowerCase(), { c: vres.clashes.length, h: vres.harmonies.length });
      trait.parentNode.insertBefore(note, trait.nextSibling);

      /* ③-b 판정 근거 한 줄 (충·합이 잡힌 기둥과 기간 가지) */
      var bas = basisText(vres);
      var basEl = document.createElement('p');
      basEl.className = 'ksv-basis'; basEl.id = 'ksvBasis';
      if (bas) basEl.textContent = bas;
      note.parentNode.insertBefore(basEl, note.nextSibling);
    }

    /* ④ RISK_CAP — 고위험(riskLevel 2) 카드는 화면에 1장만. 넘친 카드는 1로 낮추고 '관찰 신호' 문구로 */
    for (var i = 0; i < cap.cards.length; i++) {
      var cc = cap.cards[i];
      var el = real.querySelector('#' + cc.id);
      if (!el) continue;
      el.setAttribute('data-ksv-risk', String(cc.risk));
      el.setAttribute('data-ksv-card', cc.card);
      if (cc.capped) {
        el.setAttribute('data-ksv-capped', '1');
        var sub = el.querySelector('.ksr-bsub');
        if (sub) sub.textContent = tv('v2.mitigate.cp');
      }
    }

    /* ⑤ 공유용 1~2줄 카드 — 01 바로 아래 */
    var share = buildShare(P, view, role, vres);
    var sh = document.createElement('section');
    sh.className = 'ksv-share'; sh.id = 'ksShare';
    sh.setAttribute('data-ksv-verdict', v);
    sh.setAttribute('data-ksv-wd', String(wd));
    sh.setAttribute('aria-label', tv('v2.sh.k'));
    sh.innerHTML =
      '<div class="ksv-sh-head"><span class="ksv-sh-k">' + esc(tv('v2.sh.k')) + '</span>' +
      '<button type="button" class="ksv-sh-copy" id="ksShareCopy" onclick="FateVerdictLayer.copyShare()">' + esc(tv('v2.sh.copy')) + '</button></div>' +
      '<div class="ksv-sh-lines" id="ksShareText">' +
      '<p class="ksv-sh-l1" id="ksShareL1">' + esc(share.line1) + '</p>' +
      '<p class="ksv-sh-l2" id="ksShareL2">' + esc(share.line2) + '</p>' +
      '<p class="ksv-sh-url" id="ksShareUrl">' + esc(share.url) + '</p>' +
      '</div>' +
      '<p class="ksv-sh-hint">' + esc(tv('v2.sh.hint')) + '</p>';
    if (b1 && b1.parentNode) b1.parentNode.insertBefore(sh, b1.nextSibling);

    real.setAttribute('data-ksv', '1');
    real.setAttribute('data-ksv-verdict', v);
    real.setAttribute('data-ksv-mitigated', vres.mitigated ? '1' : '0');
    real.setAttribute('data-ksv-wd', String(wd));
    real.setAttribute('data-ksv-risk-capped', String(cap.cappedRiskCards));
    real.setAttribute('data-ksv-lang', l);

    lastRender = {
      line1: share.line1, line2: share.line2, url: share.url,
      verdict: v, view: view, role: role, locale: l, wd: wd,
      mitigated: vres.mitigated, clashes: vres.clashes.length, harmonies: vres.harmonies.length,
      cappedRiskCards: cap.cappedRiskCards, chars: share.chars
    };

    bindDelegate();
    track('card_view', { verdict: v, view: view, role: role, locale: l, textId: 'ksv1:' + view + ':' + v, wd: wd, capped: cap.cappedRiskCards });

    return lastRender;
  }

  /* ------------------------------------------------------------------ */
  window.FATE_VERDICT_TEXT = VT;

  /* 기존 t() 사전(KS_TEXT)에도 같은 키를 합쳐 둔다 — 다른 .text.js 들과 같은 방식(빈 키만) */
  try {
    var K = window.KS_TEXT || (window.KS_TEXT = {});
    ['ko', 'en', 'th'].forEach(function (lg) {
      var s = VT[lg] || {}, d = K[lg] || (K[lg] = {});
      for (var k in s) { if (Object.prototype.hasOwnProperty.call(s, k) && d[k] === undefined) d[k] = s[k]; }
    });
  } catch (e) { }

  if (typeof window.FATE_V2_CARDS === 'undefined') window.FATE_V2_CARDS = true;

  var api = {
    version: VERSION,
    RISK_CAP: RISK_CAP,
    SHARE_CAP: SHARE_CAP,
    deriveVerdict: deriveVerdict,
    basisText: basisText,
    cardRisks: cardRisks,
    applyRiskCap: applyRiskCap,
    branchRel: branchRel,
    weekdayOf: weekdayOf,
    weekdayName: weekdayName,
    weekdayTrait: weekdayTrait,
    buildShare: buildShare,
    shareUrl: shareUrl,
    enhance: enhance,
    copyShare: copyShare,
    track: track,
    readEvents: readEvents,
    clipText: clipText,
    _last: function () { return lastRender; }
  };
  window.FateVerdictLayer = api;
  window.fateTrack = track;
  try { if (window.KS) window.KS._v2 = api; } catch (e) { }
})();
