/*!
 * regent-auth.js — Regent Group 공용 회원 모듈 (SAMYANG Lens Thailand · iamregent)
 * Supabase Auth + profiles / orders / order_items / warranty_registrations (RLS: 본인 행만)
 * 2026-12-26 · work/supabase-setup-1226/regent-auth.js
 *
 * 사용: <script>window.REGENT_AUTH={brand:'samyang'}</script>
 *       <script src="regent-auth.js?v=1" defer></script>
 * 노출 API: window.RegentAuth.open() / user() / onChange(fn) / placeOrder(o) / checkoutSamyang(form) ...
 */
(function () {
  'use strict';
  if (window.RegentAuth && window.RegentAuth.__loaded) return;

  var SUPABASE_URL = 'https://wxmvlidpakywksdmodms.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_BI1qxGCQrYJuJ047flZxjQ_meTriY8u'; /* publishable(공개) 키 — service_role 아님 */
  var CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';

  var BRANDS = {
    samyang: { c1: '#1F2B7B', c2: '#C59B27', label: 'SAMYANG Lens Thailand' },
    iamregent: { c1: '#3B6DFC', c2: '#FDC121', label: 'iamregent' }
  };

  /* ---------------- i18n ---------------- */
  var S = {
    title: { ko: '나의 계정', en: 'My Account', th: 'บัญชีของฉัน' },
    tabLogin: { ko: '로그인', en: 'Sign in', th: 'เข้าสู่ระบบ' },
    tabSignup: { ko: '회원가입', en: 'Create account', th: 'สมัครสมาชิก' },
    email: { ko: '이메일', en: 'Email', th: 'อีเมล' },
    pw: { ko: '비밀번호', en: 'Password', th: 'รหัสผ่าน' },
    name: { ko: '이름', en: 'Full name', th: 'ชื่อ' },
    phoneOpt: { ko: '휴대폰 (선택)', en: 'Phone (optional)', th: 'เบอร์โทร (ไม่บังคับ)' },
    brandTag: { ko: '가입 경로', en: 'Joined from', th: 'สมัครจาก' },
    loginBtn: { ko: '로그인', en: 'Sign in', th: 'เข้าสู่ระบบ' },
    signupBtn: { ko: '가입하기', en: 'Create account', th: 'สมัครสมาชิก' },
    forgot: { ko: '비밀번호를 잊으셨나요?', en: 'Forgot your password?', th: 'ลืมรหัสผ่าน?' },
    signupNote: { ko: '가입 즉시 로그인됩니다. 이메일과 비밀번호는 로그인에 사용됩니다.', en: 'You are signed in right away. Your email and password are used to sign in.', th: 'สมัครเสร็จแล้วเข้าสู่ระบบได้ทันที อีเมลและรหัสผ่านใช้สำหรับเข้าสู่ระบบ' },
    signupOkMail: { ko: '확인 메일을 보냈습니다. 메일함의 인증 링크를 눌러 가입을 완료해 주세요.', en: 'Confirmation email sent. Click the link in your inbox to finish signing up.', th: 'ส่งอีเมลยืนยันแล้ว กรุณาคลิกลิงก์ในกล่องจดหมายเพื่อยืนยันการสมัคร' },
    resetSent: { ko: '비밀번호 재설정 메일을 보냈습니다. 메일함을 확인해 주세요.', en: 'Password reset email sent. Please check your inbox.', th: 'ส่งอีเมลรีเซ็ตรหัสผ่านแล้ว กรุณาตรวจสอบอีเมล' },
    resetNeedEmail: { ko: '먼저 이메일을 입력해 주세요.', en: 'Please enter your email first.', th: 'กรุณากรอกอีเมลก่อน' },
    loggedOut: { ko: '로그아웃했습니다.', en: 'You are signed out.', th: 'ออกจากระบบแล้ว' },
    profileSec: { ko: '내 정보', en: 'My profile', th: 'ข้อมูลของฉัน' },
    save: { ko: '저장', en: 'Save', th: 'บันทึก' },
    saved: { ko: '저장했습니다.', en: 'Saved.', th: 'บันทึกแล้ว' },
    localeLbl: { ko: '언어', en: 'Language', th: 'ภาษา' },
    ordersSec: { ko: '내 주문 내역', en: 'My orders', th: 'ประวัติคำสั่งซื้อ' },
    ordersEmpty: { ko: '아직 주문 내역이 없습니다.', en: 'No orders yet.', th: 'ยังไม่มีคำสั่งซื้อ' },
    orderNo: { ko: '주문번호', en: 'Order No.', th: 'เลขที่คำสั่งซื้อ' },
    statusLbl: { ko: '상태', en: 'Status', th: 'สถานะ' },
    totalLbl: { ko: '합계', en: 'Total', th: 'รวม' },
    depositLbl: { ko: '예약금', en: 'Deposit', th: 'เงินมัดจำ' },
    balanceLbl: { ko: '잔금', en: 'Balance', th: 'ยอดคงเหลือ' },
    warrantySec: { ko: '정품 등록 (Samyang)', en: 'Genuine registration (Samyang)', th: 'ลงทะเบียนสินค้าของแท้ (Samyang)' },
    warrantyLead: { ko: '구매한 삼양 정품 렌즈를 등록해 두면 주문 내역에서 함께 확인할 수 있습니다.', en: 'Register your genuine Samyang lens so it appears with your account.', th: 'ลงทะเบียนเลนส์ Samyang ของแท้เพื่อเก็บไว้ในบัญชีของคุณ' },
    wProduct: { ko: '제품명', en: 'Product', th: 'รุ่นสินค้า' },
    wProductPh: { ko: '예: AF 35-150mm F2-2.8 FE', en: 'e.g. AF 35-150mm F2-2.8 FE', th: 'เช่น AF 35-150mm F2-2.8 FE' },
    wSerial: { ko: '일련번호 (시리얼)', en: 'Serial number', th: 'หมายเลขซีเรียล' },
    wDate: { ko: '구매일', en: 'Purchase date', th: 'วันที่ซื้อ' },
    wChannel: { ko: '구매처', en: 'Channel', th: 'ช่องทางที่ซื้อ' },
    wChannelPh: { ko: '예: samyanglensmallth.com', en: 'e.g. samyanglensmallth.com', th: 'เช่น samyanglensmallth.com' },
    wSubmit: { ko: '정품 등록', en: 'Register', th: 'ลงทะเบียน' },
    wRegistered: { ko: '등록된 정품', en: 'Registered products', th: 'สินค้าที่ลงทะเบียนแล้ว' },
    wNone: { ko: '등록된 정품이 없습니다.', en: 'No registrations yet.', th: 'ยังไม่มีการลงทะเบียน' },
    wNeed: { ko: '제품명과 일련번호를 입력해 주세요.', en: 'Please enter the product and serial number.', th: 'กรุณากรอกรุ่นสินค้าและหมายเลขซีเรียล' },
    wDup: { ko: '이미 등록된 일련번호입니다.', en: 'This serial number is already registered.', th: 'หมายเลขซีเรียลนี้ลงทะเบียนแล้ว' },
    wOk: { ko: '정품 등록이 완료되었습니다.', en: 'Registration complete.', th: 'ลงทะเบียนสำเร็จ' },
    logout: { ko: '로그아웃', en: 'Sign out', th: 'ออกจากระบบ' },
    resetPw: { ko: '비밀번호 재설정 메일 보내기', en: 'Send a password reset email', th: 'ส่งอีเมลรีเซ็ตรหัสผ่าน' },
    close: { ko: '닫기', en: 'Close', th: 'ปิด' },
    errLogin: { ko: '이메일 또는 비밀번호가 올바르지 않습니다.', en: 'Email or password is incorrect.', th: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' },
    errNotConfirmed: { ko: '이메일 확인이 필요합니다. 메일함의 인증 링크를 눌러 주세요.', en: 'Please confirm your email — click the link in your inbox.', th: 'กรุณายืนยันอีเมลโดยคลิกลิงก์ในกล่องจดหมาย' },
    errExists: { ko: '이미 가입된 이메일입니다. 로그인해 주세요.', en: 'This email is already registered. Please sign in.', th: 'อีเมลนี้สมัครแล้ว กรุณาเข้าสู่ระบบ' },
    errPwShort: { ko: '비밀번호는 6자 이상이어야 합니다.', en: 'Password must be at least 6 characters.', th: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' },
    errEmail: { ko: '이메일 형식을 확인해 주세요.', en: 'Please check your email address.', th: 'กรุณาตรวจสอบรูปแบบอีเมล' },
    errNeed: { ko: '이메일과 비밀번호를 입력해 주세요.', en: 'Please enter your email and password.', th: 'กรุณากรอกอีเมลและรหัสผ่าน' },
    errName: { ko: '이름을 입력해 주세요.', en: 'Please enter your name.', th: 'กรุณากรอกชื่อ' },
    errGeneric: { ko: '잠시 후 다시 시도해 주세요.', en: 'Please try again in a moment.', th: 'กรุณาลองใหม่อีกครั้ง' },
    loginNeeded: { ko: '로그인 후 이용해 주세요.', en: 'Please sign in to continue.', th: 'กรุณาเข้าสู่ระบบก่อน' },
    loginCta: { ko: '로그인 / 회원가입', en: 'Sign in / Join', th: 'เข้าสู่ระบบ / สมัครสมาชิก' },
    working: { ko: '처리 중…', en: 'Working…', th: 'กำลังดำเนินการ…' },
    /* samyang checkout */
    coNeedLogin: { ko: '주문 접수를 위해 로그인이 필요합니다.', en: 'Please sign in to place your order.', th: 'กรุณาเข้าสู่ระบบเพื่อสั่งซื้อ' },
    coMissing: { ko: '받는 분, 연락처, 주소를 모두 입력해 주세요.', en: 'Please enter name, phone and address.', th: 'กรุณากรอกชื่อ เบอร์โทร และที่อยู่' },
    coEmpty: { ko: '장바구니가 비어 있습니다.', en: 'Your cart is empty.', th: 'ตะกร้าสินค้าว่างเปล่า' },
    coWorking: { ko: '주문 접수 중…', en: 'Placing your order…', th: 'กำลังบันทึกคำสั่งซื้อ…' },
    coFail: { ko: '주문 접수에 실패했습니다. 잠시 후 다시 시도해 주세요.', en: 'Could not place the order. Please try again.', th: 'ไม่สามารถบันทึกคำสั่งซื้อได้ กรุณาลองใหม่' },
    coDone: { ko: '주문이 접수되었습니다', en: 'Your order has been received', th: 'ได้รับคำสั่งซื้อแล้ว' },
    coDoneLead: { ko: '주문 접수 후 법인 계좌 / PromptPay QR 안내를 드립니다.', en: 'After we receive your order, we will send you our corporate bank account / PromptPay QR details.', th: 'หลังรับคำสั่งซื้อแล้ว เราจะส่งรายละเอียดบัญชีนิติบุคคล / PromptPay QR ให้คุณ' },
    coPayNote: { ko: '결제 방법: PromptPay QR · 법인 계좌이체 (수수료 0원)', en: 'Payment: PromptPay QR · corporate bank transfer (0% fee)', th: 'ชำระผ่าน: PromptPay QR · โอนเข้าบัญชีนิติบุคคล (ค่าธรรมเนียม 0%)' },
    coPayNote2: { ko: '계좌·QR 정보는 주문 접수 후 별도 안내드립니다.', en: 'Account and QR details are sent after your order is received.', th: 'รายละเอียดบัญชีและ QR จะส่งให้หลังรับคำสั่งซื้อ' },
    coOrderNo: { ko: '주문번호', en: 'Order No.', th: 'เลขที่คำสั่งซื้อ' },
    coClose: { ko: '닫기', en: 'Close', th: 'ปิด' },
    back: { ko: '뒤로', en: 'Back', th: 'ย้อนกลับ' }
  };
  var STATUS = {
    pending_payment: { ko: '입금 대기', en: 'Awaiting payment', th: 'รอชำระเงิน' },
    deposit_pending: { ko: '사전예약 접수 · 예약금 안내 대기', en: 'Preorder received · deposit to be advised', th: 'รับจองแล้ว · รอแจ้งเงินมัดจำ' },
    paid: { ko: '결제 완료', en: 'Paid', th: 'ชำระแล้ว' },
    confirmed: { ko: '주문 확정', en: 'Confirmed', th: 'ยืนยันแล้ว' },
    shipped: { ko: '발송 완료', en: 'Shipped', th: 'จัดส่งแล้ว' },
    completed: { ko: '완료', en: 'Completed', th: 'เสร็จสิ้น' },
    cancelled: { ko: '취소', en: 'Cancelled', th: 'ยกเลิก' }
  };

  var cfg = { brand: 'samyang', cartKey: 'st_cart_v05', products: null, warrantyProducts: null };
  var sb = null;
  var currentUser = null;
  var currentProfile = null;
  var listeners = [];
  var inited = false;
  var overlay = null;
  var modalView = 'login'; /* login | signup | account */
  var busy = false;
  var lastNotice = '';
  var autoCloseTimer = null;   /* [2027-01-02 #61049] 저장 성공 → 0.75초 뒤 자동 닫힘 타이머 */
  var savedFlash = false;      /* 프로필 저장 완료(초록 배너) 표시 중 */
  var openerFocus = null;      /* 모달을 연 요소 — 닫을 때 포커스 복귀 */

  function getLang() {
    var l = '';
    try {
      l = document.documentElement.getAttribute('data-ui-lang') || document.documentElement.getAttribute('data-lang-active') || document.documentElement.getAttribute('lang') || '';
    } catch (e) {}
    l = String(l || '').toLowerCase();
    if (l.indexOf('ko') === 0) return 'ko';
    if (l.indexOf('en') === 0) return 'en';
    return 'th';
  }
  function L(k) { var x = S[k]; if (!x) return k; return x[getLang()] || x.en; }
  function statusLabel(s) { var x = STATUS[s] || STATUS.pending_payment; return x[getLang()] || x.en; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function brandCfg() { return BRANDS[cfg.brand] || BRANDS.samyang; }
  function fmtDate(iso) {
    if (!iso) return '';
    try { var d = new Date(iso); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); } catch (e) { return String(iso).slice(0, 10); }
  }
  function fmtMoney(n) { return '฿' + Number(n || 0).toLocaleString('en-US'); }
  function genOrderNo(prefix) {
    var d = new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 4; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
    return prefix + '-' + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + '-' + s;
  }

  /* ---------------- Supabase load ---------------- */
  var sbReadyResolve; var sbReady = new Promise(function (res) { sbReadyResolve = res; });
  function loadSupabase() {
    if (window.supabase && window.supabase.createClient) { sbReadyResolve(window.supabase); return; }
    var s = document.createElement('script');
    s.src = CDN; s.async = true;
    s.onload = function () { sbReadyResolve(window.supabase); };
    s.onerror = function () { sbReadyResolve(null); };
    document.head.appendChild(s);
  }

  /* ---------------- CSS ---------------- */
  function injectCss() {
    if (document.getElementById('rgaCss')) return;
    var B = brandCfg();
    var st = document.createElement('style');
    st.id = 'rgaCss';
    st.textContent = [
      '#rgaOv{--rga-c1:' + B.c1 + ';--rga-c2:' + B.c2 + ';position:fixed;inset:0;z-index:99990;display:none;align-items:flex-start;justify-content:center;padding:24px 12px;overflow-y:auto;font-family:"Pretendard","Inter","Prompt","Noto Sans Thai",system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}',
      '#rgaOv.open{display:flex}',
      '#rgaOv *{box-sizing:border-box}',
      '#rgaOv .rga-bd{position:fixed;inset:0;background:rgba(15,23,42,.55)}',
      '#rgaOv .rga-dlg{position:relative;width:100%;max-width:460px;max-height:calc(100dvh - 32px);display:flex;flex-direction:column;background:#fff;border-radius:18px;box-shadow:0 24px 80px rgba(15,23,42,.35);padding:22px 20px 18px;margin:auto}',
      '#rgaOv #rgaContent{overflow-y:auto;min-height:0;flex:1 1 auto;padding-right:2px}',
      '#rgaOv .rga-x{position:absolute;top:10px;right:12px;width:34px;height:34px;border:0;background:transparent;font-size:22px;line-height:1;color:#64748b;cursor:pointer;border-radius:50%;z-index:5}',
      '#rgaOv .rga-x:hover{background:#f1f5f9;color:#0f172a}',
      '#rgaOv .rga-eyebrow{font-size:10.5px;font-weight:700;letter-spacing:.14em;color:var(--rga-c1);opacity:.85;margin-bottom:4px;padding-right:40px}',
      '#rgaOv h2.rga-h{font-size:21px;font-weight:800;color:#0f172a;margin:0 0 4px;letter-spacing:-.01em}',
      '#rgaOv .rga-sub{font-size:12.5px;color:#64748b;margin:0 0 14px;line-height:1.55}',
      '#rgaOv .rga-tabs{display:flex;gap:6px;background:#f1f5f9;border-radius:12px;padding:4px;margin-bottom:14px}',
      '#rgaOv .rga-tab{flex:1 1 0;border:0;background:transparent;padding:9px 8px;border-radius:9px;font-size:13px;font-weight:700;color:#64748b;cursor:pointer}',
      '#rgaOv .rga-tab.on{background:#fff;color:var(--rga-c1);box-shadow:0 1px 3px rgba(15,23,42,.12)}',
      '#rgaOv label.rga-lb{display:block;font-size:11.5px;font-weight:700;color:#475569;margin:10px 0 4px}',
      '#rgaOv input.rga-in,#rgaOv select.rga-in,#rgaOv textarea.rga-in{width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;font-size:14px;color:#0f172a;background:#fff;font-family:inherit;outline:none}',
      '#rgaOv input.rga-in:focus,#rgaOv select.rga-in:focus,#rgaOv textarea.rga-in:focus{border-color:var(--rga-c1);box-shadow:0 0 0 3px rgba(31,43,123,.12)}',
      '#rgaOv .rga-btn{display:block;width:100%;margin-top:14px;border:0;border-radius:11px;padding:12px 14px;font-size:14px;font-weight:800;letter-spacing:.02em;color:#fff;background:var(--rga-c1);cursor:pointer;font-family:inherit}',
      '#rgaOv .rga-btn[disabled]{opacity:.55;cursor:default}',
      '#rgaOv .rga-btn.alt{background:#fff;color:var(--rga-c1);border:1px solid #cbd5e1;font-weight:700;margin-top:8px}',
      '#rgaOv .rga-links{display:flex;justify-content:space-between;gap:10px;margin-top:10px}',
      '#rgaOv .rga-link{border:0;background:none;padding:0;font-size:12.5px;color:var(--rga-c1);font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:2px;font-family:inherit}',
      '#rgaOv .rga-msg{margin-top:10px;padding:9px 11px;border-radius:9px;font-size:12.5px;line-height:1.5}',
      '#rgaOv .rga-msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}',
      '#rgaOv .rga-msg.ok{background:#f0fdf4;color:#166534;border:1px solid #bbf7d0}',
      '#rgaOv .rga-msg.info{background:rgba(31,43,123,.06);color:var(--rga-c1);border:1px solid rgba(31,43,123,.16)}',
      '#rgaOv .rga-chip{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(31,43,123,.07);color:var(--rga-c1);border:1px solid var(--rga-c2)}',
      '#rgaOv .rga-who{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:rgba(31,43,123,.05);border:1px solid rgba(31,43,123,.12);margin-bottom:12px}',
      '#rgaOv .rga-ava{width:42px;height:42px;border-radius:50%;background:var(--rga-c1);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:16px;flex:0 0 auto}',
      '#rgaOv .rga-who b{font-size:15px;color:#0f172a;display:block}',
      '#rgaOv .rga-who span.mail{font-size:12px;color:#64748b}',
      '#rgaOv .rga-sec{border-top:1px solid #e2e8f0;padding-top:12px;margin-top:12px}',
      '#rgaOv .rga-sec h3{font-size:13.5px;font-weight:800;color:#0f172a;margin:0 0 6px;display:flex;align-items:center;gap:6px}',
      '#rgaOv .rga-sec h3:before{content:"";width:4px;height:14px;border-radius:2px;background:var(--rga-c2);display:inline-block}',
      '#rgaOv .rga-lead{font-size:12px;color:#64748b;margin:0 0 8px;line-height:1.5}',
      '#rgaOv .rga-row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
      '#rgaOv .rga-ord{border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px;background:#fff}',
      '#rgaOv .rga-ord .top{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}',
      '#rgaOv .rga-ord .no{font-size:12.5px;font-weight:800;color:#0f172a;letter-spacing:.01em}',
      '#rgaOv .rga-ord .dt{font-size:11px;color:#94a3b8}',
      '#rgaOv .rga-ord .st{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(31,43,123,.08);color:var(--rga-c1)}',
      '#rgaOv .rga-ord ul{list-style:none;margin:6px 0 0;padding:0}',
      '#rgaOv .rga-ord li{font-size:12px;color:#334155;display:flex;justify-content:space-between;gap:8px;padding:2px 0}',
      '#rgaOv .rga-ord .sum{font-size:12px;font-weight:700;color:#0f172a;border-top:1px dashed #e2e8f0;margin-top:6px;padding-top:6px;display:flex;justify-content:space-between}',
      '#rgaOv .rga-empty{font-size:12.5px;color:#94a3b8;padding:8px 0}',
      '#rgaOv .rga-wl{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
      '#rgaOv .rga-wtag{font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:999px;background:#f1f5f9;color:#334155}',
      '#rgaOv .rga-note{font-size:11px;color:#94a3b8;margin-top:10px;line-height:1.5}',
      '#rgaOv .rga-acts{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}',
      '#rgaOv .rga-acts .rga-link{flex:1 1 auto;text-align:left}',
      '.rga-dot{position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 2px #fff}',
      '@media (max-width:520px){#rgaOv{padding:10px 8px}#rgaOv .rga-dlg{padding:18px 14px 14px;border-radius:16px}#rgaOv .rga-row2{grid-template-columns:1fr}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ---------------- DOM ---------------- */
  function ensureDom() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'rgaOv';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = '<div class="rga-bd" data-rga-close></div>' +
      '<div class="rga-dlg" role="dialog" aria-modal="true" aria-labelledby="rgaH">' +
      '<button type="button" class="rga-x" data-rga-close aria-label="Close">✕</button>' +
      '<div class="rga-eyebrow">MY ACCOUNT · REGENT INTERNATIONAL</div>' +
      '<h2 class="rga-h" id="rgaH"></h2>' +
      '<div id="rgaContent"></div>' +
      '</div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('[data-rga-close]')) close();
      var tab = ev.target && ev.target.closest && ev.target.closest('[data-rga-tab]');
      if (tab) { modalView = tab.getAttribute('data-rga-tab'); lastNotice = ''; savedFlash = false; clearAutoClose(); render(); }
      if (ev.target && ev.target.closest && ev.target.closest('[data-rga-login-open]')) { modalView = 'login'; render(); }
    });
    return overlay;
  }

  function open(view) {
    ensureDom();
    if (view === 'account' && !currentUser) view = 'login';
    modalView = view || (currentUser ? 'account' : 'login');
    clearAutoClose();
    savedFlash = false;
    try { openerFocus = (document.activeElement && !overlay.contains(document.activeElement)) ? document.activeElement : null; } catch (e) { openerFocus = null; }
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    render();
    setTimeout(function () { var f = overlay.querySelector('input,select,button'); if (f) { try { f.focus(); } catch (e) {} } }, 60);
  }
  function close() {
    if (!overlay) return;
    clearAutoClose();
    savedFlash = false;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    try { if (openerFocus && document.contains(openerFocus) && openerFocus.focus) openerFocus.focus({ preventScroll: true }); } catch (e) {}
    openerFocus = null;
  }
  function isOpen() { return !!(overlay && overlay.classList.contains('open')); }
  function clearAutoClose() { if (autoCloseTimer) { clearTimeout(autoCloseTimer); autoCloseTimer = null; } }
  /* [2027-01-02 #61049] 저장 성공 → 초록 배너를 0.75초 보여 준 뒤 자동 닫힘 → 원래 화면(다녀온 곳 올리기 등)으로 복귀
     · 그 사이 사용자가 X/배경/Esc 로 닫았으면 close() 가 타이머를 지워 중복 동작 없음
     · 에러일 때는 이 함수를 부르지 않음 → 절대 닫지 않음 */
  function scheduleAutoClose() {
    clearAutoClose();
    autoCloseTimer = setTimeout(function () {
      autoCloseTimer = null;
      if (isOpen() && modalView === 'account' && savedFlash && !busy) close();
    }, 750);
  }
  /* [2027-01-02 #61049] 계정 언어가 바뀌었으면 닫힌 뒤 화면 언어에도 반영 — 사이트 자체 setLang() 우선 */
  function applySavedLocale(loc, prevLoc) {
    var applied = false;
    try { if (typeof window.setLang === 'function') { window.setLang(loc, true); applied = true; } } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('regentauth:locale', { detail: { locale: loc, prev: prevLoc, applied: applied } })); } catch (e) {}
  }

  /* ---------------- render ---------------- */
  function render() {
    if (!overlay) return;
    var h = document.getElementById('rgaH');
    if (h) h.textContent = L('title');
    var box = document.getElementById('rgaContent');
    if (!box) return;
    if (currentUser && modalView === 'account') { box.innerHTML = accountHtml(); bindAccount(); loadAccountData(); return; }
    box.innerHTML = (currentUser ? '' : tabsHtml()) + (modalView === 'signup' ? signupHtml() : loginHtml());
    bindAuthForms();
  }
  function tabsHtml() {
    return '<div class="rga-tabs" role="tablist">' +
      '<button type="button" class="rga-tab' + (modalView !== 'signup' ? ' on' : '') + '" data-rga-tab="login" role="tab" aria-selected="' + (modalView !== 'signup') + '">' + esc(L('tabLogin')) + '</button>' +
      '<button type="button" class="rga-tab' + (modalView === 'signup' ? ' on' : '') + '" data-rga-tab="signup" role="tab" aria-selected="' + (modalView === 'signup') + '">' + esc(L('tabSignup')) + '</button>' +
      '</div>';
  }
  function noticeHtml() {
    if (!lastNotice) return '<div id="rgaMsg"></div>';
    var cls = lastNotice.type || 'info';
    return '<div id="rgaMsg"><div class="rga-msg ' + cls + '">' + esc(lastNotice.text) + '</div></div>';
  }
  function loginHtml() {
    return '<p class="rga-sub">' + esc(brandCfg().label) + '</p>' +
      '<form id="rgaLoginForm" novalidate autocomplete="on">' +
      '<label class="rga-lb" for="rgaEmail">' + esc(L('email')) + '</label>' +
      '<input class="rga-in" id="rgaEmail" type="email" autocomplete="email" inputmode="email" required>' +
      '<label class="rga-lb" for="rgaPw">' + esc(L('pw')) + '</label>' +
      '<input class="rga-in" id="rgaPw" type="password" autocomplete="current-password" required>' +
      noticeHtml() +
      '<button class="rga-btn" type="submit" id="rgaLoginBtn">' + esc(L('loginBtn')) + '</button>' +
      '<div class="rga-links"><button type="button" class="rga-link" id="rgaForgot">' + esc(L('forgot')) + '</button></div>' +
      '</form>';
  }
  function signupHtml() {
    return '<label class="rga-lb" for="rgaSuName">' + esc(L('name')) + ' <span style="color:#dc2626">*</span></label>' +
      '<input class="rga-in" id="rgaSuName" type="text" autocomplete="name" maxlength="60" required>' +
      '<label class="rga-lb" for="rgaSuEmail">' + esc(L('email')) + ' <span style="color:#dc2626">*</span></label>' +
      '<input class="rga-in" id="rgaSuEmail" type="email" autocomplete="email" inputmode="email" required>' +
      '<label class="rga-lb" for="rgaSuPw">' + esc(L('pw')) + ' <span style="color:#dc2626">*</span></label>' +
      '<input class="rga-in" id="rgaSuPw" type="password" autocomplete="new-password" minlength="6" required>' +
      '<label class="rga-lb" for="rgaSuPhone">' + esc(L('phoneOpt')) + '</label>' +
      '<input class="rga-in" id="rgaSuPhone" type="tel" autocomplete="tel" maxlength="30">' +
      '<div style="margin-top:10px"><span class="rga-chip">' + esc(L('brandTag')) + ': ' + esc(brandCfg().label) + '</span></div>' +
      noticeHtml() +
      '<button class="rga-btn" type="submit" id="rgaSignupBtn">' + esc(L('signupBtn')) + '</button>' +
      '<p class="rga-note">' + esc(L('signupNote')) + '</p>';
  }
  function accountHtml() {
    var md = (currentUser && currentUser.user_metadata) || {};
    var p = currentProfile || {};
    var nm = p.full_name || md.full_name || (currentUser.email || '').split('@')[0];
    var initial = (nm || '?').trim().charAt(0).toUpperCase();
    var loc = p.locale || md.locale || getLang();
    var isSam = cfg.brand === 'samyang';
    return '<div class="rga-who"><div class="rga-ava">' + esc(initial) + '</div>' +
        '<div style="min-width:0"><b>' + esc(nm) + '</b><span class="mail">' + esc(currentUser.email || '') + '</span></div></div>' +
      '<div class="rga-sec"><h3>' + esc(L('profileSec')) + '</h3>' +
        '<form id="rgaProfileForm" novalidate>' +
        '<div class="rga-row2">' +
          '<div><label class="rga-lb" for="rgaPfName">' + esc(L('name')) + '</label><input class="rga-in" id="rgaPfName" type="text" maxlength="60" value="' + esc(nm) + '"></div>' +
          '<div><label class="rga-lb" for="rgaPfPhone">' + esc(L('phoneOpt')) + '</label><input class="rga-in" id="rgaPfPhone" type="tel" maxlength="30" value="' + esc(p.phone || md.phone || '') + '"></div>' +
        '</div>' +
        '<label class="rga-lb" for="rgaPfLocale">' + esc(L('localeLbl')) + '</label>' +
        '<select class="rga-in" id="rgaPfLocale"><option value="th"' + (loc === 'th' ? ' selected' : '') + '>ไทย (TH)</option><option value="en"' + (loc === 'en' ? ' selected' : '') + '>English (EN)</option><option value="ko"' + (loc === 'ko' ? ' selected' : '') + '>한국어 (KR)</option></select>' +
        '<div id="rgaPfMsg" aria-live="polite">' + (savedFlash ? '<div class="rga-msg ok" role="status">' + esc(L('saved')) + '</div>' : noticeHtml()) + '</div>' +
        '<button class="rga-btn" type="submit" id="rgaPfSave">' + esc(L('save')) + '</button>' +
        '</form></div>' +
      (isSam ? '<div class="rga-sec"><h3>' + esc(L('warrantySec')) + '</h3><p class="rga-lead">' + esc(L('warrantyLead')) + '</p>' +
        '<form id="rgaWarrantyForm" novalidate>' +
        (cfg.warrantyProducts && cfg.warrantyProducts.length ? '<label class="rga-lb" for="rgaWpSel">' + esc(L('wProduct')) + '</label><select class="rga-in" id="rgaWpSel"><option value="">— ' + esc(L('wProduct')) + ' —</option>' + cfg.warrantyProducts.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }).join('') + '<option value="__other">Other</option></select>' : '') +
        '<label class="rga-lb" for="rgaWpName">' + esc(L('wProduct')) + '</label>' +
        '<input class="rga-in" id="rgaWpName" type="text" maxlength="80" placeholder="' + esc(L('wProductPh')) + '">' +
        '<div class="rga-row2"><div><label class="rga-lb" for="rgaWpSerial">' + esc(L('wSerial')) + '</label><input class="rga-in" id="rgaWpSerial" type="text" maxlength="60" autocomplete="off"></div>' +
        '<div><label class="rga-lb" for="rgaWpDate">' + esc(L('wDate')) + '</label><input class="rga-in" id="rgaWpDate" type="date"></div></div>' +
        '<label class="rga-lb" for="rgaWpChannel">' + esc(L('wChannel')) + '</label>' +
        '<input class="rga-in" id="rgaWpChannel" type="text" maxlength="60" placeholder="' + esc(L('wChannelPh')) + '">' +
        '<div id="rgaWMsg">' + noticeHtml() + '</div>' +
        '<button class="rga-btn" type="submit" id="rgaWSubmit">' + esc(L('wSubmit')) + '</button>' +
        '</form>' +
        '<div style="margin-top:10px"><div class="rga-lead" style="margin-bottom:4px"><b>' + esc(L('wRegistered')) + '</b></div><div id="rgaWarrantyList" class="rga-empty">…</div></div></div>' : '') +
      '<div class="rga-sec"><h3>' + esc(L('ordersSec')) + '</h3><div id="rgaOrderList" class="rga-empty">…</div></div>' +
      '<div class="rga-acts"><button type="button" class="rga-link" id="rgaResetPw2">' + esc(L('resetPw')) + '</button><button type="button" class="rga-link" id="rgaLogout" style="text-align:right">' + esc(L('logout')) + '</button></div>' +
      '<div id="rgaAccMsg">' + noticeHtml() + '</div>';
  }

  function setMsg(id, type, text) {
    var box = document.getElementById(id);
    if (!box) return;
    box.innerHTML = '<div class="rga-msg ' + type + '">' + esc(text) + '</div>';
  }
  function clearMsg(id) { var box = document.getElementById(id); if (box) box.innerHTML = ''; }

  /* ---------------- auth actions ---------------- */
  function errText(error) {
    var m = String((error && (error.message || error.msg)) || '');
    var c = (error && (error.code || error.error_code)) || '';
    if (/invalid login credentials/i.test(m)) return L('errLogin');
    if (/email not confirmed/i.test(m)) return L('errNotConfirmed');
    if (/already registered|already been registered/i.test(m) || c === 'user_already_exists') return L('errExists');
    if (/password should be at least/i.test(m) || c === 'weak_password') return L('errPwShort');
    if (/invalid email|email address.*invalid/i.test(m) || c === 'email_address_invalid') return L('errEmail');
    if (/rate limit|over_email_send_rate_limit/i.test(m) || c === 'over_email_send_rate_limit') return L('errGeneric');
    return m ? (L('errGeneric') + ' (' + m + ')') : L('errGeneric');
  }
  function cancelableWait() { return sbReady.then(function (lib) { if (!lib) throw new Error('supabase load failed'); return lib; }); }

  function bindAuthForms() {
    var lf = document.getElementById('rgaLoginForm');
    if (lf) lf.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (busy) return;
      var em = (document.getElementById('rgaEmail') || {}).value || '';
      var pw = (document.getElementById('rgaPw') || {}).value || '';
      em = em.trim();
      if (!em || !pw) { setMsg('rgaMsg', 'err', L('errNeed')); return; }
      busy = true; var btn = document.getElementById('rgaLoginBtn'); if (btn) { btn.disabled = true; btn.textContent = L('working'); }
      client().then(function (c) {
        return c.auth.signInWithPassword({ email: em, password: pw });
      }).then(function (res) {
        if (res.error) throw res.error;
        setUser(res.data && res.data.user ? res.data.user : null);
        busy = false;
        savedFlash = false; clearAutoClose();
        if (res.data && res.data.session) { modalView = 'account'; lastNotice = null; render(); } else { render(); }
      }).catch(function (e) {
        busy = false;
        if (btn) { btn.disabled = false; btn.textContent = L('loginBtn'); }
        setMsg('rgaMsg', 'err', errText(e));
      });
    });
    var sf = document.getElementById('rgaSuName');
    if (sf) {
      var form = sf.closest('form') || document.getElementById('rgaContent');
      var wrap = document.createElement('form'); /* signup fields sit directly in content: wrap */
      wrap.id = 'rgaSignupForm'; wrap.noValidate = true;
      var kids = Array.prototype.slice.call(document.getElementById('rgaContent').childNodes);
      kids.forEach(function (n) { if (n.nodeType === 1 && n.classList && n.classList.contains('rga-tabs')) return; wrap.appendChild(n); });
      document.getElementById('rgaContent').appendChild(wrap);
      wrap.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (busy) return;
        var name = ((document.getElementById('rgaSuName') || {}).value || '').trim();
        var em = ((document.getElementById('rgaSuEmail') || {}).value || '').trim();
        var pw = (document.getElementById('rgaSuPw') || {}).value || '';
        var ph = ((document.getElementById('rgaSuPhone') || {}).value || '').trim();
        if (!name) { setMsg('rgaMsg', 'err', L('errName')); return; }
        if (!em || pw.length < 6) { setMsg('rgaMsg', 'err', pw.length < 6 ? L('errPwShort') : L('errEmail')); return; }
        busy = true; var btn = document.getElementById('rgaSignupBtn'); if (btn) { btn.disabled = true; btn.textContent = L('working'); }
        client().then(function (c) {
          return c.auth.signUp({
            email: em, password: pw,
            options: {
              data: { brand_origin: cfg.brand, full_name: name, phone: ph, locale: getLang() },
              emailRedirectTo: location.origin + location.pathname
            }
          });
        }).then(function (res) {
          busy = false;
          if (res.error) throw res.error;
          if (res.data && res.data.session) {
            savedFlash = false; clearAutoClose();
            setUser(res.data.user); modalView = 'account'; lastNotice = null; render();
          } else {
            lastNotice = { type: 'ok', text: L('signupOkMail') };
            modalView = 'login'; render();
            var m = document.getElementById('rgaMsg');
            if (m) m.innerHTML = '<div class="rga-msg ok">' + esc(L('signupOkMail')) + '</div>';
            var emEl = document.getElementById('rgaEmail'); if (emEl) emEl.value = em;
          }
        }).catch(function (e) {
          busy = false;
          if (btn) { btn.disabled = false; btn.textContent = L('signupBtn'); }
          setMsg('rgaMsg', 'err', errText(e));
        });
      });
    }
    var fg = document.getElementById('rgaForgot');
    if (fg) fg.addEventListener('click', function () {
      var em = String((document.getElementById('rgaEmail') || {}).value || '').trim();
      if (!em) { setMsg('rgaMsg', 'err', L('resetNeedEmail')); return; }
      client().then(function (c) {
        return c.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname });
      }).then(function (res) {
        if (res.error) throw res.error;
        setMsg('rgaMsg', 'ok', L('resetSent'));
      }).catch(function (e) { setMsg('rgaMsg', 'err', errText(e)); });
    });
  }

  function bindAccount() {
    var pf = document.getElementById('rgaProfileForm');
    if (pf) pf.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (busy || !currentUser) return;
      var nm = ((document.getElementById('rgaPfName') || {}).value || '').trim();
      var ph = ((document.getElementById('rgaPfPhone') || {}).value || '').trim();
      var loc = (document.getElementById('rgaPfLocale') || {}).value || 'th';
      var md0 = currentUser.user_metadata || {};
      var prevLoc = (currentProfile && currentProfile.locale) || md0.locale || getLang();
      clearAutoClose(); savedFlash = false; clearMsg('rgaPfMsg');
      busy = true;
      var saveBtn = document.getElementById('rgaPfSave'); if (saveBtn) saveBtn.disabled = true;
      client().then(function (c) {
        return c.from('profiles').update({ full_name: nm, phone: ph, locale: loc }).eq('id', currentUser.id);
      }).then(function (res) {
        busy = false;
        if (saveBtn) saveBtn.disabled = false;
        if (res.error) throw res.error;
        if (currentProfile) { currentProfile.full_name = nm; currentProfile.phone = ph; currentProfile.locale = loc; }
        else { currentProfile = { full_name: nm, phone: ph, locale: loc }; }
        savedFlash = true;
        setMsg('rgaPfMsg', 'ok', L('saved'));
        if (loc && loc !== prevLoc) applySavedLocale(loc, prevLoc);
        scheduleAutoClose();
      }).catch(function (e) {
        busy = false; savedFlash = false; clearAutoClose();
        if (saveBtn) saveBtn.disabled = false;
        setMsg('rgaPfMsg', 'err', errText(e));
      });
    });
    var lo = document.getElementById('rgaLogout');
    if (lo) lo.addEventListener('click', function () {
      client().then(function (c) { return c.auth.signOut(); }).then(function () {
        savedFlash = false; clearAutoClose();
        setUser(null); currentProfile = null; modalView = 'login'; lastNotice = { type: 'info', text: L('loggedOut') }; render();
      }).catch(function () { savedFlash = false; clearAutoClose(); setUser(null); modalView = 'login'; render(); });
    });
    var rp = document.getElementById('rgaResetPw2');
    if (rp) rp.addEventListener('click', function () {
      if (!currentUser || !currentUser.email) return;
      client().then(function (c) {
        return c.auth.resetPasswordForEmail(currentUser.email, { redirectTo: location.origin + location.pathname });
      }).then(function (res) { if (res.error) throw res.error; setMsg('rgaAccMsg', 'ok', L('resetSent')); }).catch(function (e) { setMsg('rgaAccMsg', 'err', errText(e)); });
    });
    var sel = document.getElementById('rgaWpSel');
    if (sel) sel.addEventListener('change', function () {
      var nm2 = document.getElementById('rgaWpName');
      if (!nm2) return;
      if (sel.value && sel.value !== '__other') nm2.value = sel.value;
      else if (sel.value === '__other') { nm2.value = ''; nm2.focus(); }
    });
    var wf = document.getElementById('rgaWarrantyForm');
    if (wf) wf.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (busy || !currentUser) return;
      var pname = ((document.getElementById('rgaWpName') || {}).value || '').trim();
      var serial = ((document.getElementById('rgaWpSerial') || {}).value || '').trim();
      var pdate = (document.getElementById('rgaWpDate') || {}).value || null;
      var chan = ((document.getElementById('rgaWpChannel') || {}).value || '').trim();
      if (!pname || !serial) { setMsg('rgaWMsg', 'err', L('wNeed')); return; }
      busy = true;
      addWarranty({ product_name: pname, serial_no: serial, purchase_date: pdate || null, channel: chan || null }).then(function () {
        busy = false;
        setMsg('rgaWMsg', 'ok', L('wOk'));
        document.getElementById('rgaWpSerial').value = '';
        loadAccountData();
      }).catch(function (e) {
        busy = false;
        var code = (e && (e.code || e.error_code)) || '';
        setMsg('rgaWMsg', 'err', code === '23505' ? L('wDup') : errText(e));
      });
    });
  }

  /* ---------------- data ---------------- */
  function sbClient() { return cancelableWait().then(function (lib) { return lib.createClient(SUPABASE_URL, SUPABASE_KEY); }); }
  var clientPromise = null;
  function client() {
    if (!clientPromise || !sb) clientPromise = sbClient().then(function (c) { sb = c; return c; });
    return clientPromise;
  }
  function setUser(u) {
    currentUser = u || null;
    try {
      document.querySelectorAll('#acctBtn,[data-rcrm-open]').forEach(function (b) { b.classList.toggle('rga-on', !!currentUser); });
    } catch (e) {}
    listeners.forEach(function (fn) { try { fn(currentUser); } catch (e) {} });
    try { window.dispatchEvent(new CustomEvent('regentauth:change', { detail: { user: currentUser } })); } catch (e) {}
  }
  function loadAccountData() {
    if (!currentUser) return;
    client().then(function (c) {
      return Promise.all([
        c.from('profiles').select('*').eq('id', currentUser.id).maybeSingle(),
        c.from('orders').select('id,order_no,brand,order_type,status,payment_method,currency,subtotal,shipping,total,deposit_amount,balance_amount,created_at,order_items(sku,name,option_text,qty,unit_price)').order('created_at', { ascending: false }).limit(30),
        cfg.brand === 'samyang' ? c.from('warranty_registrations').select('*').order('created_at', { ascending: false }).limit(30) : Promise.resolve({ data: [], error: null })
      ]);
    }).then(function (r) {
      if (r[0] && r[0].data) { currentProfile = r[0].data; }
      /* profile name may differ from header when loaded */
      var nmEl = document.querySelector('#rgaContent #rgaPfName'); if (nmEl && currentProfile && currentProfile.full_name) nmEl.value = currentProfile.full_name;
      var phEl = document.querySelector('#rgaContent #rgaPfPhone'); if (phEl && currentProfile && currentProfile.phone) phEl.value = currentProfile.phone;
      renderOrders((r[1] && r[1].data) || []);
      if (cfg.brand === 'samyang') renderWarranties((r[2] && r[2].data) || []);
    }).catch(function () { });
  }
  function renderOrders(list) {
    var box = document.getElementById('rgaOrderList');
    if (!box) return;
    if (!list || !list.length) { box.className = 'rga-empty'; box.textContent = L('ordersEmpty'); return; }
    box.className = '';
    box.innerHTML = list.map(function (o) {
      var items = (o.order_items || []).map(function (it) {
        return '<li><span>' + esc(it.name || it.sku || '') + (it.option_text ? ' · ' + esc(it.option_text) : '') + ' × ' + esc(it.qty) + '</span>' + (Number(it.unit_price) ? '<b>' + esc(fmtMoney(Number(it.unit_price) * Number(it.qty))) + '</b>' : '') + '</li>';
      }).join('');
      var extra = (o.order_type === 'preorder')
        ? '<div class="sum"><span>' + esc(L('depositLbl')) + '</span><span>' + (Number(o.deposit_amount) ? esc(fmtMoney(o.deposit_amount)) : '—') + '</span></div>'
        : '';
      return '<div class="rga-ord"><div class="top"><span class="no">' + esc(o.order_no) + '</span><span class="st">' + esc(statusLabel(o.status)) + '</span></div>' +
        '<div class="dt">' + esc(fmtDate(o.created_at)) + ' · ' + esc(o.brand || '') + (o.order_type === 'preorder' ? ' · PREORDER' : '') + '</div>' +
        '<ul>' + items + '</ul>' + extra +
        '<div class="sum"><span>' + esc(L('totalLbl')) + '</span><span>' + (Number(o.total) ? esc(fmtMoney(o.total)) : '—') + '</span></div></div>';
    }).join('');
  }
  function renderWarranties(list) {
    var box = document.getElementById('rgaWarrantyList');
    if (!box) return;
    if (!list || !list.length) { box.className = 'rga-empty'; box.textContent = L('wNone'); return; }
    box.className = '';
    box.innerHTML = list.map(function (w) {
      return '<div class="rga-ord"><div class="top"><span class="no">' + esc(w.product_name || '') + '</span><span class="st">' + esc(w.brand || 'samyang') + '</span></div>' +
        '<div class="dt">SN ' + esc(w.serial_no || '') + (w.purchase_date ? ' · ' + esc(String(w.purchase_date).slice(0, 10)) : '') + (w.channel ? ' · ' + esc(w.channel) : '') + '</div></div>';
    }).join('');
  }

  /* ---------------- public data API ---------------- */
  function placeOrder(o) {
    if (!currentUser) return Promise.reject(new Error('AUTH_REQUIRED'));
    var uid = currentUser.id;
    var orderNo = o.orderNo || genOrderNo(o.prefix || 'SY');
    var row = {
      order_no: orderNo, user_id: uid, brand: o.brand || cfg.brand,
      order_type: o.orderType || 'retail', status: o.status || (o.orderType === 'preorder' ? 'deposit_pending' : 'pending_payment'),
      payment_method: o.paymentMethod || null, currency: o.currency || 'THB',
      subtotal: Number(o.subtotal) || 0, shipping: Number(o.shipping) || 0, total: Number(o.total) || 0,
      deposit_amount: Number(o.depositAmount) || 0, balance_amount: Number(o.balanceAmount) || 0,
      shipping_info: o.shippingInfo || null
    };
    var c;
    return client().then(function (cc) { c = cc; return c.from('orders').insert(row).select('id,order_no').single(); }).then(function (res) {
      if (res.error) throw res.error;
      var ord = res.data;
      var items = (o.items || []).map(function (it) {
        return { order_id: ord.id, sku: it.sku || null, name: it.name || null, option_text: it.option_text || null, qty: Math.max(1, parseInt(it.qty, 10) || 1), unit_price: Number(it.unit_price) || 0 };
      });
      if (!items.length) return ord;
      return c.from('order_items').insert(items).then(function (r2) {
        if (r2.error) { /* rollback the parent order so no order without items remains */
          return c.from('orders').delete().eq('id', ord.id).then(function () { throw r2.error; });
        }
        return ord;
      });
    });
  }
  function addWarranty(w) {
    if (!currentUser) return Promise.reject(new Error('AUTH_REQUIRED'));
    var row = { user_id: currentUser.id, brand: 'samyang', product_name: w.product_name || null, serial_no: (w.serial_no || '').trim() || null, purchase_date: w.purchase_date || null, channel: w.channel || null };
    return client().then(function (c) { return c.from('warranty_registrations').insert(row); }).then(function (res) { if (res.error) throw res.error; return true; });
  }
  function listOrders() { return client().then(function (c) { return c.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }); }).then(function (r) { if (r.error) throw r.error; return r.data; }); }
  function listWarranties() { return client().then(function (c) { return c.from('warranty_registrations').select('*').order('created_at', { ascending: false }); }).then(function (r) { if (r.error) throw r.error; return r.data; }); }

  /* ---------------- SAMYANG cart → orders (called from capture-phase submit hook) ---------------- */
  function readCart() {
    try { var a = JSON.parse(localStorage.getItem(cfg.cartKey || 'st_cart_v05') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function checkoutSamyang(form) {
    var errBox = document.getElementById('coErr');
    var t = getLang();
    function err(msg, withLogin) {
      if (!errBox) { alert(msg); return; }
      errBox.innerHTML = '<span class="r-h">' + esc(msg) + '</span>' + (withLogin ? ' <button type="button" class="btn btn-ghost btn-sm" id="coLoginBtn">' + esc(L('loginCta')) + '</button>' : '');
      errBox.classList.add('show');
      var lb = document.getElementById('coLoginBtn');
      if (lb) lb.addEventListener('click', function () { open('login'); });
    }
    if (errBox) { errBox.classList.remove('show'); errBox.innerHTML = ''; }
    var name = ((document.getElementById('coName') || {}).value || '').trim();
    var phone = ((document.getElementById('coPhone') || {}).value || '').trim();
    var addr = ((document.getElementById('coAddress') || {}).value || '').trim();
    if (!name || !phone || !addr) { err(L('coMissing')); return; }
    var cart = readCart();
    if (!cart.length) { err(L('coEmpty')); return; }
    if (!currentUser) { err(L('coNeedLogin'), true); return; }
    var map = cfg.products || {};
    var items = [], sub = 0;
    cart.forEach(function (it) {
      var pr = map[it.id] || {};
      var unit = Number(pr.price != null ? pr.price : (pr.ref != null ? pr.ref : 0)) || 0;
      var qty = Math.max(1, parseInt(it.qty, 10) || 1);
      sub += unit * qty;
      items.push({ sku: it.id, name: pr.name || it.id, option_text: it.mount || null, qty: qty, unit_price: unit });
    });
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = L('coWorking'); }
    placeOrder({
      prefix: 'SY', brand: 'samyang', orderType: 'retail', status: 'pending_payment', paymentMethod: null,
      currency: 'THB', subtotal: sub, shipping: 0, total: sub,
      shippingInfo: { name: name, phone: phone, address: addr, lang: t, surface: 'samyanglensmallth.com' },
      items: items
    }).then(function (ord) {
      try { localStorage.setItem(cfg.cartKey || 'st_cart_v05', '[]'); } catch (e) {}
      var body = document.getElementById('cartBody');
      if (body) {
        var rows = items.map(function (it) { return '<li><span>' + esc(it.name) + (it.option_text ? ' · ' + esc(it.option_text) : '') + ' × ' + it.qty + '</span><b>' + (it.unit_price ? esc(fmtMoney(it.unit_price * it.qty)) : '—') + '</b></li>'; }).join('');
        body.innerHTML = '<div class="co-done"><h3>' + esc(L('coDone')) + '</h3>' +
          '<div class="co-refbox"><span>' + esc(L('coOrderNo')) + '</span><b>' + esc(ord.order_no) + '</b></div>' +
          '<ul class="ord-sum">' + rows + '<li class="tot"><span>' + esc(L('totalLbl')) + '</span><b>' + esc(fmtMoney(sub)) + '</b></li></ul>' +
          '<div class="ship-box"><b>' + esc(name) + ' · ' + esc(phone) + '</b><br>' + esc(addr) + '</div>' +
          '<p class="co-note">' + esc(L('coDoneLead')) + '<br>' + esc(L('coPayNote')) + '<br>' + esc(L('coPayNote2')) + '</p>' +
          '<div class="cd-actions"><button type="button" class="btn btn-primary btn-block" data-cart-close onclick="setTimeout(function(){location.reload();},30)">' + esc(L('coClose')) + '</button></div></div>';
      }
    }).catch(function (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'PromptPay QR'; }
      err((e && e.message === 'AUTH_REQUIRED') ? L('coNeedLogin') : L('coFail'), (e && e.message === 'AUTH_REQUIRED'));
    });
  }

  /* ---------------- boot ---------------- */
  function bindGlobalTriggers() {
    document.addEventListener('click', function (ev) {
      var tg = ev.target && ev.target.closest ? ev.target.closest('#acctBtn,[data-rcrm-open]') : null;
      if (!tg) return;
      if (tg.closest && tg.closest('#rgaOv')) return;
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      open();
    }, true);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && isOpen()) close(); });
    /* re-render open modal + labels when the page language changes */
    try {
      var mo = new MutationObserver(function () { if (isOpen()) { var box = document.getElementById('rgaContent'); if (box) render(); } });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-ui-lang', 'data-lang-active'] });
    } catch (e) {}
  }

  function init(opts) {
    if (inited) return;
    inited = true;
    opts = opts || window.REGENT_AUTH || {};
    if (opts.brand) cfg.brand = opts.brand;
    if (opts.cartKey) cfg.cartKey = opts.cartKey;
    if (opts.products) cfg.products = opts.products;
    if (opts.warrantyProducts) cfg.warrantyProducts = opts.warrantyProducts;
    loadSupabase();
    injectCss();
    ensureDom();
    bindGlobalTriggers();
    /* inject the account-status dot css */
    var st2 = document.createElement('style'); st2.textContent = '.hd-ico{position:relative}.hd-ico.rga-on:after{content:"";position:absolute;top:5px;right:5px;width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 2px #fff}';
    document.head.appendChild(st2);
    client().then(function (c) {
      c.auth.getSession().then(function (r) {
        var s = r && r.data && r.data.session;
        setUser(s && s.user ? s.user : null);
        if (s && s.user) { /* load profile once for the header name */ }
      });
      c.auth.onAuthStateChange(function (evt, session) {
        if (evt === 'SIGNED_OUT') setUser(null);
        else if (session && session.user) setUser(session.user);
      });
    }).catch(function () { });
  }

  window.RegentAuth = {
    __loaded: true,
    init: init,
    open: open,
    close: close,
    user: function () { return currentUser; },
    onChange: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
    lang: getLang,
    L: L,
    placeOrder: placeOrder,
    addWarranty: addWarranty,
    listOrders: listOrders,
    listWarranties: listWarranties,
    checkoutSamyang: checkoutSamyang,
    genOrderNo: genOrderNo
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else init();
})();
