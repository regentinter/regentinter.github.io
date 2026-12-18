/*!
 * regent-crm.js — iamregent · Goeunshop 공용 회원가입 · 로그인 · 포인트/쿠폰 · 알림설정 · 행동수집 경량 모듈
 * v1.0.0  (work/crm-auth/regent-crm.js)
 *
 * 사용법 (정적 사이트):
 *   <script>
 *     window.REGENT_CRM = {
 *       brand: 'goeunshop',                 // 'goeunshop' | 'iamregent' | 'auto'
 *       supabaseUrl: '',                    // 미설정 시: 브라우저 localStorage 데모(폴백) 모드
 *       supabaseAnonKey: '',
 *       line:   { channelId: '', redirectUri: '' },
 *       kakao:  { javascriptKey: '', redirectUri: '' }
 *     };
 *   </script>
 *   <script src="regent-crm.js" defer></script>
 *
 *   - [data-rcrm-open] 요소를 누르면 로그인/가입 모달(로그인 상태면 마이페이지)이 열린다.
 *   - [data-rcrm-trigger-label] 요소의 글자는 로그인 상태/언어에 맞춰 자동으로 바뀐다.
 *   - 상품 카드(.pcard, [data-crm-product])에는 찜(하트) 버튼이 자동 주입되고 클릭이 product_view 로 기록된다.
 *   - 공개 API: window.RegentCRM.track('add_to_cart', {...}) 등 (아래 파일 끝부분 참고)
 */
(function () {
  'use strict';

  if (window.RegentCRM && window.RegentCRM.__loaded) return;

  /* ------------------------------------------------------------------ *
   *  0. 스크립트 / 설정 읽기
   * ------------------------------------------------------------------ */
  var SCRIPT = document.currentScript || (function () {
    var all = document.querySelectorAll('script[src*="regent-crm.js"]');
    return all.length ? all[all.length - 1] : null;
  })();
  function sAttr(name) { return SCRIPT && SCRIPT.getAttribute ? SCRIPT.getAttribute(name) : null; }

  var CFG = window.REGENT_CRM || {};

  // 브랜드 자동 판별
  var BRAND = (function () {
    var b = CFG.brand || sAttr('data-brand') || 'auto';
    if (b === 'iamregent' || b === 'goeunshop') return b;
    var host = location.hostname || '';
    var path = location.pathname || '';
    if (/goeunshop/i.test(host) || /goeunshop/i.test(path)) return 'goeunshop';
    if (/iamregent/i.test(path) || /iamregent/i.test(host)) return 'iamregent';
    if (/regentinter/i.test(host)) return 'iamregent';
    return 'goeunshop';
  })();

  var SUPABASE_URL = String(CFG.supabaseUrl || sAttr('data-supabase-url') || '').replace(/\/+$/, '');
  var SUPABASE_ANON_KEY = String(CFG.supabaseAnonKey || sAttr('data-supabase-anon-key') || '');
  var CONNECTED = !!(SUPABASE_URL && SUPABASE_ANON_KEY);

  var BRANDS = {
    goeunshop: { key: 'goeunshop', name: { TH: 'โกอึนช้อป', EN: 'Goeunshop', KR: '고은이네' }, welcomePoints: 50, currency: 'THB' },
    iamregent: { key: 'iamregent', name: { TH: 'iamregent', EN: 'iamregent', KR: 'iamregent' }, welcomePoints: 50, currency: 'THB' }
  };
  var BRAND_CFG = BRANDS[BRAND];
  if (typeof CFG.welcomePoints === 'number') BRAND_CFG.welcomePoints = CFG.welcomePoints;
  if (CFG.currency === 'KRW' || CFG.currency === 'THB') BRAND_CFG.currency = CFG.currency;

  var LANG = 'EN';
  var lastFocus = null;
  var customer = null;
  var session = null;
  var queue = [];
  var flushing = false;
  var flushTimer = null;
  var lastProductView = {};
  var ROOT = null;

  var KEY = {
    session: 'rcrm_auth_session_v1',
    customer: 'rcrm_customer_v1_' + BRAND,
    demoDb: 'rcrm_demo_db_v1_' + BRAND,
    demoMe: 'rcrm_demo_me_v1_' + BRAND,
    queue: 'rcrm_events_q_v1_' + BRAND,
    recent: 'rcrm_recent_v1_' + BRAND,
    likes: 'rcrm_likes_v1_' + BRAND,
    sid: 'rcrm_sid_v1',
    device: 'rcrm_device_v1'
  };

  /* ------------------------------------------------------------------ *
   *  1. 다국어 (TH · EN · KR)
   * ------------------------------------------------------------------ */
  var I18N = {
    KR: {
      trigger_login: '로그인 / 가입',
      trigger_member: '마이페이지',
      aria_open: '로그인 또는 회원가입',
      brand_membership: '{brand} 멤버십',
      hero_headline: '가입 즉시 웰컴 포인트 + 첫 구매 할인 + 신상품·이벤트 알림',
      benefit_points: '웰컴 포인트 {pts}',
      benefit_coupon: '첫 구매 10% 할인',
      benefit_notify: '신상품·이벤트 알림',
      btn_line: 'LINE으로 바로 가입·로그인',
      btn_kakao: '카카오로 바로 가입·로그인',
      btn_kakao_alt: '카카오로 계속하기',
      social_consent_note: 'LINE·카카오로 계속하면 개인정보 수집·이용에 동의하는 것으로 봅니다.',
      or_continue: '또는 이메일·전화번호로 계속하기',
      tab_signup: '회원가입',
      tab_login: '로그인',
      method_password: '비밀번호',
      method_otp: '간편 인증',
      label_nickname: '닉네임',
      ph_nickname: '불러드릴 이름',
      label_identifier: '이메일 또는 전화번호',
      ph_identifier: 'name@email.com 또는 010-1234-5678',
      label_password: '비밀번호',
      ph_password_signup: '6자 이상',
      ph_password_login: '비밀번호 입력',
      label_code: '인증번호 6자리',
      ph_code: '000000',
      btn_send_code: '인증번호 받기',
      btn_resend: '다시 보내기',
      btn_verify: '인증하고 계속하기',
      otp_sent_email: '로그인 링크를 이메일로 보냈어요. 메일함에서 링크를 눌러 주세요.',
      otp_sent_phone: '인증번호를 문자로 보냈어요. 문자를 확인해 주세요.',
      otp_demo_hint: '테스트 인증번호: {code}',
      consent_privacy: '[필수] 개인정보 수집·이용에 동의합니다',
      consent_privacy_detail: '수집 항목: 닉네임·이메일 또는 전화번호·가입 경로·서비스 이용 기록. 목적: 회원 관리, 포인트·쿠폰 제공, 문의 응대. 보유 기간: 탈퇴 후 지체 없이 파기. 동의를 거부할 수 있으나 가입이 제한됩니다.',
      privacy_detail_toggle: '자세히 보기',
      consent_marketing: '[선택] 신상품 입고·특가·이벤트 소식을 LINE·카카오·이메일로 받습니다',
      btn_signup_submit: '가입하고 {pts} 받기',
      btn_login_submit: '로그인',
      switch_to_login: '이미 회원이신가요? 로그인',
      switch_to_signup: '처음이신가요? 회원가입하고 혜택 받기',
      busy: '처리 중...',
      err_nickname: '닉네임을 입력해 주세요.',
      err_identifier: '이메일 또는 전화번호를 입력해 주세요.',
      err_email: '이메일 주소를 확인해 주세요.',
      err_phone: '전화번호를 확인해 주세요.',
      err_password: '비밀번호는 6자 이상이어야 합니다.',
      err_privacy: '개인정보 수집·이용에 동의해 주세요.',
      err_login: '이메일·전화번호 또는 비밀번호가 맞지 않습니다.',
      err_exists: '이미 가입된 이메일 또는 전화번호입니다. 로그인해 주세요.',
      err_not_found: '가입 정보를 찾을 수 없어요. 먼저 회원가입해 주세요.',
      err_code: '인증번호가 맞지 않습니다.',
      err_network: '연결에 문제가 있어요. 잠시 후 다시 시도해 주세요.',
      err_generic: '잠시 후 다시 시도해 주세요.',
      msg_confirm_email: '가입 확인 메일을 보냈어요. 메일함에서 인증 링크를 누르면 가입이 완료됩니다.',
      msg_confirm_phone: '문자로 받은 인증번호를 입력해 주세요.',
      success_title: '환영합니다, {name}님!',
      success_sub: '가입 축하 웰컴 포인트와 첫 구매 할인 쿠폰이 지급됐어요.',
      success_points_label: '웰컴 포인트',
      success_coupon_label: '가입 축하 쿠폰',
      coupon_desc: '첫 구매 시 사용 가능 · 발급일로부터 90일 유효',
      btn_continue: '쇼핑 계속하기',
      btn_mypage: '내 혜택 보기',
      mypage_title: '마이페이지',
      mypage_member_since: '가입일 {date}',
      stat_points: '보유 포인트',
      stat_coupons: '사용 가능 쿠폰',
      stat_coupons_value: '{n}장',
      sec_coupons: '내 쿠폰',
      sec_points: '포인트 내역',
      sec_notify: '알림 수신 설정',
      notify_hint: '받고 싶은 알림만 골라서 받을 수 있어요.',
      toggle_new_arrival: '신상품 입고 알림',
      toggle_promo: '특가·이벤트 알림',
      toggle_line: 'LINE 메시지',
      toggle_kakao: '카카오톡 메시지',
      toggle_email: '이메일',
      sec_activity: '최근 본 상품 · 찜한 상품',
      tab_recent: '최근 본',
      tab_liked: '찜한 상품',
      empty_recent: '아직 본 상품이 없어요.',
      empty_liked: '아직 찜한 상품이 없어요. 상품 카드의 하트를 눌러 모아 보세요.',
      empty_coupons: '아직 쿠폰이 없어요.',
      empty_points: '아직 포인트 내역이 없어요.',
      coupon_available: '사용 가능',
      coupon_used: '사용 완료',
      coupon_expired: '기한 만료',
      coupon_valid_until: '{date}까지',
      coupon_signup_title: '가입 축하 {v}% 할인 쿠폰',
      coupon_copy: '코드 복사',
      copied: '복사했어요',
      reason_welcome: '신규 가입 축하 포인트',
      btn_logout: '로그아웃',
      liked_added: '찜한 상품에 담았어요',
      liked_removed: '찜을 해제했어요',
      login_to_like: '로그인하고 찜한 상품을 모아 보세요',
      link_copied: '링크를 복사했어요',
      welcome_back: '어서 오세요, {name}님!',
      logged_out: '로그아웃했어요',
      notify_saved: '알림 설정을 저장했어요',
      badge_line: 'LINE 가입',
      badge_kakao: '카카오 가입',
      badge_email: '이메일 가입',
      badge_phone: '전화번호 가입',
      close: '닫기',
      btn_like: '찜하기',
      fallback_line_nick: 'LINE 회원',
      fallback_kakao_nick: '카카오 회원',
      default_nick_prefix: '회원'
    },
    EN: {
      trigger_login: 'Log in / Join',
      trigger_member: 'My page',
      aria_open: 'Log in or sign up',
      brand_membership: '{brand} Membership',
      hero_headline: 'Instant welcome points + a first-purchase discount + new arrival & event alerts',
      benefit_points: '{pts} welcome points',
      benefit_coupon: '10% off first purchase',
      benefit_notify: 'New arrival & event alerts',
      btn_line: 'Continue with LINE',
      btn_kakao: 'Continue with Kakao',
      btn_kakao_alt: 'Continue with Kakao',
      social_consent_note: 'By continuing with LINE or Kakao, you agree to the collection and use of your personal information.',
      or_continue: 'or continue with email / phone',
      tab_signup: 'Sign up',
      tab_login: 'Log in',
      method_password: 'Password',
      method_otp: 'One-time code',
      label_nickname: 'Nickname',
      ph_nickname: 'What should we call you?',
      label_identifier: 'Email or phone number',
      ph_identifier: 'name@email.com or +66 / +82 phone',
      label_password: 'Password',
      ph_password_signup: 'At least 6 characters',
      ph_password_login: 'Enter your password',
      label_code: '6-digit code',
      ph_code: '000000',
      btn_send_code: 'Send code',
      btn_resend: 'Resend code',
      btn_verify: 'Verify & continue',
      otp_sent_email: 'We sent a sign-in link to your email. Open the link from your inbox.',
      otp_sent_phone: 'We sent a code by SMS. Check your messages.',
      otp_demo_hint: 'Test verification code: {code}',
      consent_privacy: '[Required] I agree to the collection and use of my personal information',
      consent_privacy_detail: 'Collected: nickname, email or phone number, sign-up channel and usage records. Purpose: membership, points and coupons, customer support. Retained until withdrawal, then deleted promptly. You may decline, but sign-up will be limited.',
      privacy_detail_toggle: 'Details',
      consent_marketing: '[Optional] Send me new arrival, deal and event news by LINE, Kakao or email',
      btn_signup_submit: 'Sign up & get {pts}',
      btn_login_submit: 'Log in',
      switch_to_login: 'Already a member? Log in',
      switch_to_signup: 'New here? Sign up and get your benefits',
      busy: 'Please wait...',
      err_nickname: 'Please enter a nickname.',
      err_identifier: 'Please enter your email or phone number.',
      err_email: 'Please check your email address.',
      err_phone: 'Please check your phone number.',
      err_password: 'Password must be at least 6 characters.',
      err_privacy: 'Please agree to the collection and use of personal information.',
      err_login: 'The email/phone number or password is incorrect.',
      err_exists: 'This email or phone number is already registered. Please log in.',
      err_not_found: 'No account found. Please sign up first.',
      err_code: 'The verification code is incorrect.',
      err_network: 'Connection problem. Please try again.',
      err_generic: 'Something went wrong. Please try again.',
      msg_confirm_email: 'We sent a confirmation email. Click the link in your inbox to complete sign-up.',
      msg_confirm_phone: 'Enter the verification code we sent by SMS.',
      success_title: 'Welcome, {name}!',
      success_sub: 'Your welcome points and first-purchase coupon are ready.',
      success_points_label: 'Welcome points',
      success_coupon_label: 'Welcome coupon',
      coupon_desc: 'Use on your first purchase · valid for 90 days',
      btn_continue: 'Continue shopping',
      btn_mypage: 'View my benefits',
      mypage_title: 'My page',
      mypage_member_since: 'Member since {date}',
      stat_points: 'Points',
      stat_coupons: 'Coupons available',
      stat_coupons_value: '{n}',
      sec_coupons: 'My coupons',
      sec_points: 'Point history',
      sec_notify: 'Notification settings',
      notify_hint: 'Choose only the notifications you want.',
      toggle_new_arrival: 'New arrival alerts',
      toggle_promo: 'Deals & event alerts',
      toggle_line: 'LINE message',
      toggle_kakao: 'KakaoTalk message',
      toggle_email: 'Email',
      sec_activity: 'Recently viewed · Saved',
      tab_recent: 'Recently viewed',
      tab_liked: 'Saved',
      empty_recent: 'Nothing viewed yet.',
      empty_liked: 'No saved items yet. Tap the heart on a product card.',
      empty_coupons: 'No coupons yet.',
      empty_points: 'No point history yet.',
      coupon_available: 'Available',
      coupon_used: 'Used',
      coupon_expired: 'Expired',
      coupon_valid_until: 'Valid until {date}',
      coupon_signup_title: 'Welcome {v}% off coupon',
      coupon_copy: 'Copy code',
      copied: 'Copied!',
      reason_welcome: 'Sign-up welcome points',
      btn_logout: 'Log out',
      liked_added: 'Saved to your wishlist',
      liked_removed: 'Removed from your wishlist',
      login_to_like: 'Log in to save items you love',
      link_copied: 'Link copied',
      welcome_back: 'Welcome back, {name}!',
      logged_out: 'Logged out',
      notify_saved: 'Notification settings saved',
      badge_line: 'LINE',
      badge_kakao: 'Kakao',
      badge_email: 'Email',
      badge_phone: 'Phone',
      close: 'Close',
      btn_like: 'Save to wishlist',
      fallback_line_nick: 'LINE member',
      fallback_kakao_nick: 'Kakao member',
      default_nick_prefix: 'Member'
    },
    TH: {
      trigger_login: 'เข้าสู่ระบบ / สมัคร',
      trigger_member: 'หน้าของฉัน',
      aria_open: 'เข้าสู่ระบบหรือสมัครสมาชิก',
      brand_membership: 'สมาชิก {brand}',
      hero_headline: 'รับแต้มต้อนรับทันทีที่สมัคร + ส่วนลดการซื้อครั้งแรก + แจ้งเตือนสินค้าใหม่และอีเวนต์',
      benefit_points: 'แต้มต้อนรับ {pts}',
      benefit_coupon: 'ลด 10% การซื้อครั้งแรก',
      benefit_notify: 'แจ้งเตือนสินค้าใหม่·อีเวนต์',
      btn_line: 'ดำเนินการต่อด้วย LINE',
      btn_kakao: 'ดำเนินการต่อด้วย Kakao',
      btn_kakao_alt: 'หรือดำเนินการต่อด้วย Kakao',
      social_consent_note: 'การดำเนินการต่อด้วย LINE หรือ Kakao ถือว่ายินยอมให้เก็บและใช้ข้อมูลส่วนบุคคล',
      or_continue: 'หรือดำเนินการต่อด้วยอีเมล / เบอร์โทร',
      tab_signup: 'สมัครสมาชิก',
      tab_login: 'เข้าสู่ระบบ',
      method_password: 'รหัสผ่าน',
      method_otp: 'ยืนยันด้วยรหัส',
      label_nickname: 'ชื่อเล่น',
      ph_nickname: 'ชื่อที่ให้เราเรียกคุณ',
      label_identifier: 'อีเมลหรือเบอร์โทรศัพท์',
      ph_identifier: 'name@email.com หรือ 08x-xxx-xxxx',
      label_password: 'รหัสผ่าน',
      ph_password_signup: 'อย่างน้อย 6 ตัวอักษร',
      ph_password_login: 'กรอกรหัสผ่าน',
      label_code: 'รหัส 6 หลัก',
      ph_code: '000000',
      btn_send_code: 'ขอรหัสยืนยัน',
      btn_resend: 'ส่งรหัสอีกครั้ง',
      btn_verify: 'ยืนยันและดำเนินการต่อ',
      otp_sent_email: 'ส่งลิงก์เข้าสู่ระบบไปที่อีเมลแล้ว กรุณาคลิกลิงก์ในอีเมล',
      otp_sent_phone: 'ส่งรหัสยืนยันทาง SMS แล้ว กรุณาตรวจสอบข้อความ',
      otp_demo_hint: 'รหัสทดสอบ: {code}',
      consent_privacy: '[จำเป็น] ยินยอมให้เก็บและใช้ข้อมูลส่วนบุคคล',
      consent_privacy_detail: 'ข้อมูลที่เก็บ: ชื่อเล่น อีเมลหรือเบอร์โทรศัพท์ ช่องทางสมัคร และบันทึกการใช้งาน วัตถุประสงค์: ดูแลสมาชิก แต้มและคูปอง ตอบข้อซักถาม ระยะเวลาเก็บ: ลบเมื่อถอนสมาชิก คุณปฏิเสธได้ แต่จะไม่สามารถสมัครสมาชิกได้',
      privacy_detail_toggle: 'รายละเอียด',
      consent_marketing: '[ไม่บังคับ] รับข่าวสินค้าใหม่ โปรโมชัน และอีเวนต์ทาง LINE, Kakao หรืออีเมล',
      btn_signup_submit: 'สมัครและรับ {pts}',
      btn_login_submit: 'เข้าสู่ระบบ',
      switch_to_login: 'เป็นสมาชิกอยู่แล้ว? เข้าสู่ระบบ',
      switch_to_signup: 'ยังไม่เป็นสมาชิก? สมัครเพื่อรับสิทธิประโยชน์',
      busy: 'กำลังดำเนินการ...',
      err_nickname: 'กรุณากรอกชื่อเล่น',
      err_identifier: 'กรุณากรอกอีเมลหรือเบอร์โทรศัพท์',
      err_email: 'กรุณาตรวจสอบอีเมล',
      err_phone: 'กรุณาตรวจสอบเบอร์โทรศัพท์',
      err_password: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
      err_privacy: 'กรุณายินยอมให้เก็บและใช้ข้อมูลส่วนบุคคล',
      err_login: 'อีเมล/เบอร์โทรศัพท์หรือรหัสผ่านไม่ถูกต้อง',
      err_exists: 'อีเมลหรือเบอร์โทรนี้สมัครแล้ว กรุณาเข้าสู่ระบบ',
      err_not_found: 'ไม่พบบัญชีนี้ กรุณาสมัครสมาชิกก่อน',
      err_code: 'รหัสยืนยันไม่ถูกต้อง',
      err_network: 'การเชื่อมต่อมีปัญหา กรุณาลองใหม่อีกครั้ง',
      err_generic: 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
      msg_confirm_email: 'ส่งอีเมลยืนยันแล้ว กรุณาคลิกลิงก์ในอีเมลเพื่อสมัครให้เสร็จสิ้น',
      msg_confirm_phone: 'กรุณากรอกรหัสยืนยันที่ส่งทาง SMS',
      success_title: 'ยินดีต้อนรับ {name}!',
      success_sub: 'ได้รับแต้มต้อนรับและคูปองส่วนลดการซื้อครั้งแรกแล้ว',
      success_points_label: 'แต้มต้อนรับ',
      success_coupon_label: 'คูปองต้อนรับ',
      coupon_desc: 'ใช้ได้กับการซื้อครั้งแรก · ใช้ได้ 90 วันนับจากวันที่ได้รับ',
      btn_continue: 'เลือกซื้อต่อ',
      btn_mypage: 'ดูสิทธิประโยชน์ของฉัน',
      mypage_title: 'หน้าของฉัน',
      mypage_member_since: 'สมาชิกตั้งแต่ {date}',
      stat_points: 'แต้มคงเหลือ',
      stat_coupons: 'คูปองที่ใช้ได้',
      stat_coupons_value: '{n} ใบ',
      sec_coupons: 'คูปองของฉัน',
      sec_points: 'ประวัติแต้ม',
      sec_notify: 'การตั้งค่าการแจ้งเตือน',
      notify_hint: 'เลือกเฉพาะการแจ้งเตือนที่คุณต้องการได้',
      toggle_new_arrival: 'แจ้งเตือนสินค้าเข้าใหม่',
      toggle_promo: 'แจ้งเตือนโปรโมชันและอีเวนต์',
      toggle_line: 'ข้อความ LINE',
      toggle_kakao: 'ข้อความ KakaoTalk',
      toggle_email: 'อีเมล',
      sec_activity: 'ดูล่าสุด · ถูกใจ',
      tab_recent: 'ดูล่าสุด',
      tab_liked: 'ถูกใจ',
      empty_recent: 'ยังไม่มีสินค้าที่ดู',
      empty_liked: 'ยังไม่มีสินค้าที่ถูกใจ แตะหัวใจบนการ์ดสินค้าเพื่อบันทึก',
      empty_coupons: 'ยังไม่มีคูปอง',
      empty_points: 'ยังไม่มีประวัติแต้ม',
      coupon_available: 'ใช้ได้',
      coupon_used: 'ใช้แล้ว',
      coupon_expired: 'หมดอายุ',
      coupon_valid_until: 'ใช้ได้ถึง {date}',
      coupon_signup_title: 'คูปองต้อนรับลด {v}%',
      coupon_copy: 'คัดลอกรหัส',
      copied: 'คัดลอกแล้ว',
      reason_welcome: 'แต้มต้อนรับการสมัครสมาชิก',
      btn_logout: 'ออกจากระบบ',
      liked_added: 'บันทึกไว้ในรายการที่ถูกใจแล้ว',
      liked_removed: 'นำออกจากรายการที่ถูกใจแล้ว',
      login_to_like: 'เข้าสู่ระบบเพื่อบันทึกสินค้าที่คุณชอบ',
      link_copied: 'คัดลอกลิงก์แล้ว',
      welcome_back: 'ยินดีต้อนรับกลับมา {name}!',
      logged_out: 'ออกจากระบบแล้ว',
      notify_saved: 'บันทึกการตั้งค่าการแจ้งเตือนแล้ว',
      badge_line: 'สมัครด้วย LINE',
      badge_kakao: 'สมัครด้วย Kakao',
      badge_email: 'สมัครด้วยอีเมล',
      badge_phone: 'สมัครด้วยเบอร์โทร',
      close: 'ปิด',
      btn_like: 'บันทึกไว้ในรายการที่ถูกใจ',
      fallback_line_nick: 'สมาชิก LINE',
      fallback_kakao_nick: 'สมาชิก Kakao',
      default_nick_prefix: 'สมาชิก'
    }
  };

  function t(key, vars) {
    var table = I18N[LANG] || I18N.EN;
    var s = table[key];
    if (s === undefined) s = I18N.EN[key];
    if (s === undefined) s = I18N.KR[key];
    if (s === undefined) s = key;
    if (vars) {
      for (var k in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, k)) {
          s = s.split('{' + k + '}').join(String(vars[k]));
        }
      }
    }
    return s;
  }

  /* ------------------------------------------------------------------ *
   *  2. 유틸리티
   * ------------------------------------------------------------------ */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function lsGet(key) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function lsSet(key, val) {
    try { if (val === null || val === undefined) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function fmtPts(n) {
    var v = Number(n) || 0;
    var s = Math.abs(v).toLocaleString('en-US');
    if (BRAND_CFG.currency === 'KRW') return s + '원';
    return '฿' + s;
  }
  function fmtDelta(n) {
    var v = Number(n) || 0;
    return (v > 0 ? '+' : '-') + fmtPts(Math.abs(v));
  }
  function fmtDate(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso).slice(0, 10);
      var loc = LANG === 'KR' ? 'ko-KR' : (LANG === 'TH' ? 'th-TH' : 'en-GB');
      return new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
    } catch (e) { return String(iso).slice(0, 10); }
  }
  function fmtShort(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      var now = new Date();
      var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
      if (d.toDateString() === now.toDateString()) {
        return (LANG === 'KR' ? '오늘 ' : (LANG === 'TH' ? 'วันนี้ ' : 'Today ')) + hh + ':' + mm;
      }
      return (d.getMonth() + 1) + '.' + d.getDate() + ' ' + hh + ':' + mm;
    } catch (e) { return ''; }
  }
  function slugify(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9가-힣]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  }
  function normalizeTag(lang) {
    var l = String(lang || '').toLowerCase();
    if (l === 'ko' || l === 'kr') return 'KR';
    if (l === 'th') return 'TH';
    if (l === 'en') return 'EN';
    return null;
  }
  function detectLang() {
    var q = '';
    try { q = (new URLSearchParams(location.search).get('lang') || '').toLowerCase(); } catch (e) {}
    var m = normalizeTag(q);
    if (m) return m;
    m = normalizeTag(document.documentElement.getAttribute('data-lang-active'));
    if (m) return m;
    try { m = normalizeTag(localStorage.getItem('gs_lang')); if (m) return m; } catch (e) {}
    var nav = String(navigator.language || 'en').toLowerCase();
    if (nav.indexOf('th') === 0) return 'TH';
    if (nav.indexOf('ko') === 0) return 'KR';
    return 'EN';
  }
  function langShort() {
    return LANG === 'KR' ? 'ko' : (LANG === 'TH' ? 'th' : 'en');
  }
  function getSessionId() {
    var sid = lsGet(KEY.sid);
    if (!sid) {
      sid = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
      lsSet(KEY.sid, sid);
    }
    return sid;
  }
  function randCode(n) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < n; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  }
  function simpleHash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
    return 'h' + (h >>> 0).toString(16);
  }
  function hashPassword(pw) {
    var input = 'rcrm|' + pw;
    try {
      if (window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder) {
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        }).catch(function () { return simpleHash(input); });
      }
    } catch (e) {}
    return Promise.resolve(simpleHash(input));
  }
  function jwtPayload(token) {
    try {
      var p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      var bin = atob(p);
      var pct = '';
      for (var i = 0; i < bin.length; i++) pct += '%' + ('00' + bin.charCodeAt(i).toString(16)).slice(-2);
      return JSON.parse(decodeURIComponent(pct));
    } catch (e) { return {}; }
  }
  function copyText(text) {
    var fb = function () {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) {}
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(fb);
    } else fb();
  }
  function emit(name, detail) {
    try { document.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {}
  }

  /* ------------------------------------------------------------------ *
   *  3. 상태
   * ------------------------------------------------------------------ */
  var state = {
    view: 'auth',       // 'auth' | 'success' | 'mypage'
    mode: 'signup',     // 'signup' | 'login'
    method: 'password', // 'password' | 'otp'
    form: { nickname: '', identifier: '', password: '', code: '', privacy: false, marketing: false },
    busy: false,
    error: '',
    info: '',
    otpSent: false,
    otpKind: null,
    otpDemoCode: null,
    pendingOtp: null,
    success: null,
    points: null,
    ledger: null,
    coupons: null,
    mpTab: 'recent',
    copiedCode: null,
    open: false
  };

  /* ------------------------------------------------------------------ *
   *  4. SVG 아이콘
   * ------------------------------------------------------------------ */
  var SVG = {
    x: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4s-7.5-4.6-7.5-9.9a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.3-7.5 9.9-7.5 9.9z"/></svg>',
    line: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6C6.6 2.6 2.2 6 2.2 10.2c0 3.8 3.5 6.9 8.2 7.5.3.1.8.2.9.5.1.3.1.7 0 1l-.1.9c-.1.4-.3 1.3 1.1.7 1.4-.6 7.6-4.5 10.4-7.7 1.4-1.6 2.1-3.2 2.1-4.9 0-4.2-4.4-7.6-9.8-7.6z"/><text x="12" y="12.1" text-anchor="middle" font-size="5.6" font-weight="800" fill="#06C755" font-family="Arial, Helvetica, sans-serif">LINE</text></svg>',
    kakao: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.9 3 2.8 6.1 2.8 10c0 2.5 1.6 4.7 4 6.1-.1.9-.5 2.3-.9 2.9-.1.3.1.5.4.4.7-.3 2.9-1.9 3.6-2.4.7.1 1.4.2 2.1.2 5.1 0 9.2-3.1 9.2-7S17.1 3 12 3z"/></svg>'
  };

  /* ------------------------------------------------------------------ *
   *  5. CSS 주입
   * ------------------------------------------------------------------ */
  var CSS_TEXT = [
    'html.rcrm-root-html{scroll-behavior:smooth}',
    '.rcrm-root{--rcrm-primary:#E11D74;--rcrm-primary-soft:rgba(225,29,116,.10);--rcrm-accent:#F7DF67;--rcrm-chip-bg:#FFF6DA;--rcrm-ink:#2E2A2A;--rcrm-soft:#6B605E;--rcrm-bg:#FFF9F4;--rcrm-card:#ffffff;--rcrm-line:rgba(46,42,42,.14);--rcrm-radius:22px;--rcrm-font:Pretendard,"Noto Sans Thai",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--rcrm-display:"Baloo 2",Pretendard,"Noto Sans Thai",system-ui,sans-serif;color:var(--rcrm-ink);font-family:var(--rcrm-font);line-height:1.5;text-align:left}',
    '.rcrm-root[data-rcrm-brand="iamregent"]{--rcrm-primary:#3b6dfc;--rcrm-primary-soft:#EEF3FF;--rcrm-accent:#fdc121;--rcrm-chip-bg:#EEF3FF;--rcrm-ink:#1f2328;--rcrm-soft:#5a6069;--rcrm-bg:#ffffff;--rcrm-line:rgba(31,35,40,.14);--rcrm-radius:18px}',
    '.rcrm-root *,.rcrm-root *::before,.rcrm-root *::after{box-sizing:border-box}',
    '.rcrm-root button{font-family:inherit;cursor:pointer}',
    'body.rcrm-locked{overflow:hidden}',
    '.rcrm-overlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(28,22,22,.56);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);opacity:0;transition:opacity .2s ease}',
    '.rcrm-overlay[hidden]{display:none}',
    '.rcrm-overlay.rcrm-open{opacity:1}',
    '.rcrm-sheet{position:relative;display:flex;flex-direction:column;width:min(470px,100%);max-height:min(90vh,820px);background:var(--rcrm-bg);border-radius:var(--rcrm-radius);box-shadow:0 30px 80px rgba(0,0,0,.3);overflow:hidden;transform:translateY(14px) scale(.98);transition:transform .24s cubic-bezier(.2,.9,.3,1.1)}',
    '.rcrm-overlay.rcrm-open .rcrm-sheet{transform:none}',
    '.rcrm-rainbow{display:none;flex:0 0 auto;height:6px;background:linear-gradient(90deg,#F27D7D 0 20%,#F7DF67 20% 40%,#7FC6EE 40% 60%,#A382BD 60% 80%,#E11D74 80% 100%)}',
    '.rcrm-root[data-rcrm-brand="goeunshop"] .rcrm-rainbow{display:block}',
    '.rcrm-root[data-rcrm-brand="iamregent"] .rcrm-rainbow{display:block;height:5px;background:linear-gradient(90deg,#3b6dfc 0 72%,#fdc121 72% 100%)}',
    '.rcrm-x{position:absolute;top:15px;right:15px;z-index:5;width:36px;height:36px;border-radius:50%;border:1.5px solid var(--rcrm-line);background:var(--rcrm-card);color:var(--rcrm-ink);display:grid;place-items:center;padding:0;transition:background .15s,color .15s}',
    '.rcrm-x:hover{background:var(--rcrm-ink);color:#fff}',
    '.rcrm-scroll{overflow:auto;-webkit-overflow-scrolling:touch}',
    '.rcrm-body{--rcrm-pad-x:28px;--rcrm-pad-b:24px;padding:26px var(--rcrm-pad-x) var(--rcrm-pad-b)}',
    '.rcrm-sticky{position:sticky;bottom:calc(-1 * var(--rcrm-pad-b));z-index:4;background:var(--rcrm-bg);margin:4px calc(-1 * var(--rcrm-pad-x)) calc(-1 * var(--rcrm-pad-b));padding:10px var(--rcrm-pad-x) var(--rcrm-pad-b)}',
    '.rcrm-details{margin:-3px 0 3px 25px}',
    '.rcrm-details summary{font-size:11.5px;font-weight:800;color:var(--rcrm-primary);cursor:pointer;list-style:none;display:inline-block;padding:2px 0}',
    '.rcrm-details summary::-webkit-details-marker{display:none}',
    '.rcrm-details summary::after{content:" \\25BE";font-size:9px}',
    '.rcrm-details[open] summary::after{content:" \\25B4"}',
    '.rcrm-details .rcrm-fine{margin:2px 0 4px}',
    '.rcrm-langs{display:flex;justify-content:flex-end;gap:4px;margin:-8px 44px 4px 0}',
    '.rcrm-langs button{border:1px solid var(--rcrm-line);background:var(--rcrm-card);border-radius:999px;font-family:var(--rcrm-display);font-weight:800;font-size:11.5px;padding:4px 10px;color:var(--rcrm-soft);line-height:1.2;transition:background .15s ease,color .15s ease,border-color .15s ease}',
    '.rcrm-langs button:hover{background:var(--rcrm-primary-soft);border-color:var(--rcrm-primary);color:var(--rcrm-primary)}',
    '.rcrm-langs button.active,.rcrm-langs button.active:hover{background:var(--rcrm-primary);border-color:var(--rcrm-primary);color:#fff}',
    '.rcrm-eyebrow{display:inline-block;font-family:var(--rcrm-display);font-size:11.5px;font-weight:800;letter-spacing:.12em;color:var(--rcrm-primary);background:var(--rcrm-chip-bg);border-radius:999px;padding:5px 11px;line-height:1.2}',
    '.rcrm-root h2{font-family:var(--rcrm-display);font-size:clamp(21px,4.6vw,25px);font-weight:800;line-height:1.32;letter-spacing:-.01em;margin:10px 40px 14px 0;text-wrap:balance;color:var(--rcrm-ink)}',
    '.rcrm-root[data-rcrm-lang="TH"] h2{line-height:1.5;letter-spacing:0}',
    '.rcrm-benefits{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:7px}',
    '.rcrm-benefits li{display:inline-flex;align-items:center;gap:5px;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:999px;padding:6px 11px;font-size:12.5px;font-weight:700;line-height:1.35}',
    '.rcrm-benefits .rcrm-dot{color:var(--rcrm-primary);font-size:11px;line-height:1}',
    '.rcrm-social{display:flex;flex-direction:column;gap:9px;margin-top:18px}',
    '.rcrm-social-row{display:flex;gap:8px}',
    '.rcrm-social-row .rcrm-btn-line,.rcrm-social-row .rcrm-btn-kakao{flex:1 1 0;min-width:0;font-size:14px;padding:0 8px}',
    '.rcrm-btn-line.rcrm-primary{height:56px;font-size:16.5px;box-shadow:0 12px 26px -16px rgba(6,199,85,.95)}',
    '.rcrm-alt{display:flex;align-items:center;justify-content:center;gap:7px;width:100%;height:46px;border:1px solid var(--rcrm-line);border-radius:13px;background:var(--rcrm-card);color:var(--rcrm-ink);font-size:13.5px;font-weight:800;padding:0 12px;cursor:pointer}',
    '.rcrm-alt:hover{background:var(--rcrm-chip-bg)}',
    '.rcrm-alt svg{width:17px;height:17px;flex:0 0 auto}',
    '.rcrm-btn-line,.rcrm-btn-kakao{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;border:0;border-radius:14px;font-size:15.5px;font-weight:800;padding:0 14px;transition:transform .15s,filter .15s}',
    '.rcrm-btn-line{background:#06C755;color:#fff}',
    '.rcrm-btn-kakao{background:#FEE500;color:#191600}',
    '.rcrm-btn-line:hover,.rcrm-btn-kakao:hover{transform:translateY(-1px);filter:brightness(.97)}',
    '.rcrm-btn-line:disabled,.rcrm-btn-kakao:disabled{opacity:.6;cursor:default;transform:none}',
    '.rcrm-btn-line svg,.rcrm-btn-kakao svg{width:21px;height:21px;flex:0 0 auto}',
    '.rcrm-social-note{margin:9px 2px 0;font-size:11.5px;line-height:1.5;color:var(--rcrm-soft)}',
    '.rcrm-or{display:flex;align-items:center;gap:10px;margin:16px 0 12px;color:var(--rcrm-soft);font-size:12px}',
    '.rcrm-or::before,.rcrm-or::after{content:"";height:1px;flex:1;background:var(--rcrm-line)}',
    '.rcrm-tabs{display:flex;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:999px;padding:4px;gap:4px}',
    '.rcrm-tab{flex:1;border:0;background:transparent;border-radius:999px;height:40px;font-size:14px;font-weight:800;color:var(--rcrm-soft)}',
    '.rcrm-tab.active{background:var(--rcrm-ink);color:#fff}',
    '.rcrm-methods{display:flex;gap:6px;margin:10px 0 2px;justify-content:flex-end}',
    '.rcrm-method{border:0;background:transparent;font-size:12.5px;font-weight:800;color:var(--rcrm-soft);padding:6px 11px;border-radius:999px}',
    '.rcrm-method.active{background:var(--rcrm-chip-bg);color:var(--rcrm-primary)}',
    '.rcrm-form{display:flex;flex-direction:column;gap:10px;margin-top:8px}',
    '.rcrm-field{display:flex;flex-direction:column;gap:5px}',
    '.rcrm-field label{font-size:12.5px;font-weight:800;padding-left:2px}',
    '.rcrm-field input{width:100%;height:50px;border:1.5px solid var(--rcrm-line);border-radius:14px;background:var(--rcrm-card);padding:0 15px;font-size:15.5px;color:var(--rcrm-ink);outline:none;transition:border-color .15s,box-shadow .15s;font-family:inherit;line-height:1.2}',
    '.rcrm-field input::placeholder{color:#A39A97}',
    '.rcrm-field input:focus{border-color:var(--rcrm-primary);box-shadow:0 0 0 3px rgba(225,29,116,.14)}',
    '.rcrm-root[data-rcrm-brand="iamregent"] .rcrm-field input:focus{box-shadow:0 0 0 3px rgba(59,109,252,.16)}',
    '.rcrm-submit{width:100%;height:54px;border:0;border-radius:999px;background:var(--rcrm-primary);color:#fff;font-size:16px;font-weight:800;box-shadow:0 8px 20px rgba(225,29,116,.28);margin-top:2px;transition:transform .15s,opacity .15s}',
    '.rcrm-root[data-rcrm-brand="iamregent"] .rcrm-submit{box-shadow:0 8px 20px rgba(59,109,252,.26)}',
    '.rcrm-submit:hover{transform:translateY(-1px)}',
    '.rcrm-submit:disabled{opacity:.6;cursor:default;transform:none}',
    '.rcrm-submit.rcrm-secondary{background:var(--rcrm-ink);box-shadow:none}',
    '.rcrm-link{display:block;width:100%;border:0;background:transparent;color:var(--rcrm-primary);font-size:13.5px;font-weight:800;padding:10px 4px 2px;text-align:center;text-decoration:underline;text-underline-offset:3px}',
    '.rcrm-link.rcrm-center{text-align:center}',
    '.rcrm-err,.rcrm-info{border-radius:12px;padding:10px 13px;font-size:13px;line-height:1.5;font-weight:600}',
    '.rcrm-err{background:#FFF1F0;color:#B42318}',
    '.rcrm-info{background:var(--rcrm-chip-bg);color:var(--rcrm-ink)}',
    '.rcrm-err[hidden],.rcrm-info[hidden]{display:none}',
    '.rcrm-consents{display:flex;flex-direction:column;gap:6px;margin-top:2px;padding:12px 13px;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:14px}',
    '.rcrm-check{display:flex;align-items:flex-start;gap:8px;font-size:12.5px;font-weight:700;line-height:1.5;cursor:pointer}',
    '.rcrm-check input{width:17px;height:17px;margin:2px 0 0;accent-color:var(--rcrm-primary);flex:0 0 auto}',
    '.rcrm-fine{font-size:11.5px;line-height:1.55;color:var(--rcrm-soft);margin:0 0 2px 25px}',
    '.rcrm-success{text-align:center;padding-top:6px}',
    '.rcrm-checkmark{width:64px;height:64px;border-radius:50%;background:var(--rcrm-primary);color:#fff;display:grid;place-items:center;margin:6px auto 12px;box-shadow:0 12px 26px rgba(225,29,116,.3)}',
    '.rcrm-success h2{margin:0 0 6px;text-align:center}',
    '.rcrm-sub{font-size:14px;color:var(--rcrm-soft);line-height:1.65;margin:0 8px}',
    '.rcrm-perks{display:flex;flex-direction:column;gap:10px;margin:18px 0 16px;text-align:left}',
    '.rcrm-perk{display:flex;justify-content:space-between;align-items:center;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:16px;padding:14px 16px;font-size:13.5px;font-weight:700}',
    '.rcrm-perk b{font-family:var(--rcrm-display);font-size:22px;color:var(--rcrm-primary)}',
    '.rcrm-coupon{background:var(--rcrm-card);border:2px dashed var(--rcrm-primary);border-radius:16px;padding:14px 16px}',
    '.rcrm-coupon-top{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;font-weight:700}',
    '.rcrm-coupon-top b{font-size:13.5px}',
    '.rcrm-coupon-code{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 8px;background:var(--rcrm-chip-bg);border-radius:12px;padding:10px 12px}',
    '.rcrm-coupon-code code{font-family:var(--rcrm-display);font-weight:800;font-size:17px;letter-spacing:.06em}',
    '.rcrm-copy{border:0;border-radius:999px;background:var(--rcrm-ink);color:#fff;font-size:12px;font-weight:800;padding:8px 12px;white-space:nowrap}',
    '.rcrm-coupon small{font-size:11.5px;color:var(--rcrm-soft)}',
    '.rcrm-mp-head{display:flex;align-items:center;gap:13px;padding-right:36px}',
    '.rcrm-avatar{width:54px;height:54px;border-radius:50%;background:linear-gradient(135deg,var(--rcrm-primary),var(--rcrm-accent));color:#fff;display:grid;place-items:center;font-family:var(--rcrm-display);font-weight:800;font-size:22px;flex:0 0 auto}',
    '.rcrm-mp-id h2{font-family:var(--rcrm-display);font-size:21px;font-weight:800;margin:0 0 3px;line-height:1.2}',
    '.rcrm-chip{display:inline-block;background:var(--rcrm-chip-bg);color:var(--rcrm-primary);font-size:11px;font-weight:800;border-radius:999px;padding:3px 9px;margin-right:6px}',
    '.rcrm-mp-id small{font-size:12px;color:var(--rcrm-soft)}',
    '.rcrm-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0 4px}',
    '.rcrm-stat{background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:16px;padding:13px 15px}',
    '.rcrm-stat small{display:block;font-size:12px;color:var(--rcrm-soft);font-weight:700}',
    '.rcrm-stat b{font-family:var(--rcrm-display);font-size:23px;font-weight:800;color:var(--rcrm-primary);line-height:1.25}',
    '.rcrm-sec{margin-top:18px;padding-top:16px;border-top:1px dashed var(--rcrm-line)}',
    '.rcrm-sec h3{font-size:14px;font-weight:800;margin:0 0 8px;font-family:var(--rcrm-font);color:var(--rcrm-ink)}',
    '.rcrm-sec-sub{font-size:12px;color:var(--rcrm-soft);margin:-4px 0 8px}',
    '.rcrm-empty{font-size:12.5px;color:var(--rcrm-soft);background:var(--rcrm-card);border:1px dashed var(--rcrm-line);border-radius:12px;padding:12px;margin:0;text-align:center;line-height:1.55}',
    '.rcrm-coupon-list{display:flex;flex-direction:column;gap:8px}',
    '.rcrm-coupon-item{display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:14px;padding:11px 13px}',
    '.rcrm-coupon-item.is-off{opacity:.55}',
    '.rcrm-coupon-info b{display:block;font-size:13px;line-height:1.4}',
    '.rcrm-coupon-info small{font-size:11.5px;color:var(--rcrm-soft)}',
    '.rcrm-coupon-right{display:flex;flex-direction:column;align-items:flex-end;gap:4px}',
    '.rcrm-code{border:1px dashed var(--rcrm-primary);background:var(--rcrm-chip-bg);color:var(--rcrm-ink);border-radius:9px;padding:5px 8px;font-family:var(--rcrm-display);font-weight:800;font-size:12px;letter-spacing:.04em;white-space:nowrap}',
    '.rcrm-status{font-size:10.5px;font-weight:800;border-radius:999px;padding:2px 7px;background:#E9F7EE;color:#1F7A3D}',
    '.rcrm-status.used,.rcrm-status.expired{background:#F1EFEE;color:var(--rcrm-soft)}',
    '.rcrm-toggles{display:flex;flex-direction:column;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:14px;overflow:hidden}',
    '.rcrm-toggle{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;font-size:13px;font-weight:700;cursor:pointer;border-bottom:1px solid var(--rcrm-line);position:relative}',
    '.rcrm-toggle:last-child{border-bottom:0}',
    '.rcrm-toggle input{position:absolute;opacity:0;width:0;height:0}',
    '.rcrm-toggle i{position:relative;width:40px;height:24px;border-radius:999px;background:#D8D2CF;flex:0 0 auto;transition:background .18s;display:block}',
    '.rcrm-toggle i::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 2px 5px rgba(0,0,0,.2);transition:transform .18s}',
    '.rcrm-toggle input:checked + i{background:var(--rcrm-primary)}',
    '.rcrm-toggle input:checked + i::after{transform:translateX(16px)}',
    '.rcrm-mini-tabs{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}',
    '.rcrm-mini-tabs button{border:1px solid var(--rcrm-line);background:var(--rcrm-card);border-radius:999px;padding:6px 12px;font-size:12px;font-weight:800;color:var(--rcrm-soft)}',
    '.rcrm-mini-tabs button.active{background:var(--rcrm-ink);border-color:var(--rcrm-ink);color:#fff}',
    '.rcrm-items,.rcrm-ledger{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}',
    '.rcrm-items li{display:flex;align-items:center;gap:6px}',
    '.rcrm-item{flex:1;display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:12px;padding:10px 12px;font-size:13px;font-weight:700;text-align:left;color:var(--rcrm-ink)}',
    '.rcrm-item small{font-size:11px;color:var(--rcrm-soft);font-weight:600;white-space:nowrap}',
    '.rcrm-item-x{width:30px;height:30px;border-radius:50%;border:1px solid var(--rcrm-line);background:var(--rcrm-card);color:var(--rcrm-soft);flex:0 0 auto;padding:0;font-size:15px;line-height:1}',
    '.rcrm-ledger li{display:flex;justify-content:space-between;align-items:center;background:var(--rcrm-card);border:1px solid var(--rcrm-line);border-radius:12px;padding:10px 13px}',
    '.rcrm-ledger b{display:block;font-size:12.5px;font-weight:700}',
    '.rcrm-ledger small{font-size:11px;color:var(--rcrm-soft)}',
    '.rcrm-ledger .plus{font-family:var(--rcrm-display);font-weight:800;font-size:15px;color:var(--rcrm-primary)}',
    '.rcrm-ledger .minus{font-family:var(--rcrm-display);font-weight:800;font-size:15px;color:var(--rcrm-soft)}',
    '.rcrm-mp-foot{margin-top:18px;padding-top:14px;border-top:1px solid var(--rcrm-line);text-align:center}',
    '.rcrm-logout{border:1.5px solid var(--rcrm-line);background:transparent;border-radius:999px;padding:10px 22px;font-size:13px;font-weight:800;color:var(--rcrm-soft)}',
    '.rcrm-logout:hover{border-color:var(--rcrm-ink);color:var(--rcrm-ink)}',
    '.rcrm-toasts{position:fixed;left:0;right:0;bottom:26px;z-index:10050;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;padding:0 16px}',
    '.rcrm-toast{background:rgba(46,42,42,.94);color:#fff;font-size:13.5px;font-weight:700;padding:11px 18px;border-radius:999px;box-shadow:0 10px 26px rgba(0,0,0,.25);opacity:0;transform:translateY(8px);transition:opacity .22s,transform .22s;max-width:92vw;text-align:center;font-family:var(--rcrm-font)}',
    '.rcrm-toast.show{opacity:1;transform:none}',
    '.rcrm-like-btn{position:absolute;top:10px;right:10px;z-index:4;width:36px;height:36px;border-radius:50%;border:0;background:rgba(255,255,255,.94);color:#E11D74;display:grid;place-items:center;padding:0;box-shadow:0 4px 12px rgba(46,42,42,.18);transition:transform .15s,background .15s}',
    '.rcrm-like-btn:hover{transform:scale(1.08)}',
    '.rcrm-like-btn svg{width:19px;height:19px}',
    '.rcrm-like-btn svg path{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.rcrm-like-btn.is-on{background:#E11D74;color:#fff}',
    '.rcrm-like-btn.is-on svg path{fill:currentColor}',
    '.rcrm-brand-iamregent .rcrm-like-btn{color:#3b6dfc}',
    '.rcrm-brand-iamregent .rcrm-like-btn.is-on{background:#3b6dfc}',
    '@media (max-width:560px){.rcrm-overlay{align-items:flex-end;padding:0}.rcrm-sheet{width:100%;max-height:92vh;border-radius:22px 22px 0 0}.rcrm-body{--rcrm-pad-x:20px;--rcrm-pad-b:calc(20px + env(safe-area-inset-bottom));padding:24px var(--rcrm-pad-x) var(--rcrm-pad-b)}.rcrm-btn-line,.rcrm-btn-kakao{height:50px}.rcrm-toasts{bottom:84px}}',
    '@media (prefers-reduced-motion:reduce){.rcrm-overlay,.rcrm-sheet,.rcrm-toast,.rcrm-submit,.rcrm-btn-line,.rcrm-btn-kakao,.rcrm-like-btn{transition:none !important}}'
  ].join('\n');

  function injectCSS() {
    if (document.getElementById('rcrm-style')) return;
    var st = document.createElement('style');
    st.id = 'rcrm-style';
    st.textContent = CSS_TEXT;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ------------------------------------------------------------------ *
   *  6. 루트 DOM
   * ------------------------------------------------------------------ */
  function buildRoot() {
    ROOT = document.createElement('div');
    ROOT.className = 'rcrm-root';
    ROOT.setAttribute('data-rcrm-brand', BRAND);
    ROOT.setAttribute('data-rcrm-lang', LANG);
    ROOT.innerHTML =
      '<div class="rcrm-overlay" data-rcrm-overlay hidden>' +
        '<div class="rcrm-sheet" role="dialog" aria-modal="true" aria-labelledby="rcrm-title">' +
          '<div class="rcrm-rainbow" aria-hidden="true"></div>' +
          '<button class="rcrm-x" type="button" data-rcrm-action="close" aria-label="' + esc(t('close')) + '">' + SVG.x + '</button>' +
          '<div class="rcrm-scroll" data-rcrm-scroll><div class="rcrm-body" data-rcrm-body></div></div>' +
        '</div>' +
      '</div>' +
      '<div class="rcrm-toasts" data-rcrm-toasts aria-live="polite"></div>';
    document.body.appendChild(ROOT);
    document.documentElement.classList.add('rcrm-brand-' + BRAND);
  }
  function qBody() { return ROOT.querySelector('[data-rcrm-body]'); }
  function qOverlay() { return ROOT.querySelector('[data-rcrm-overlay]'); }

  /* ------------------------------------------------------------------ *
   *  7. 렌더링
   * ------------------------------------------------------------------ */
  function fieldHtml(name, label, type, value, ph, autocomplete) {
    return '<div class="rcrm-field">' +
      '<label for="rcrm-f-' + name + '">' + esc(label) + '</label>' +
      '<input id="rcrm-f-' + name + '" data-rcrm-field="' + name + '" type="' + type + '" value="' + esc(value || '') + '"' +
      ' placeholder="' + esc(ph || '') + '" autocomplete="' + (autocomplete || 'off') + '" spellcheck="false" autocapitalize="off">' +
      '</div>';
  }

  function renderAuth() {
    var isSignup = state.mode === 'signup';
    var isOtp = state.method === 'otp';
    var brandName = BRAND_CFG.name[LANG] || BRAND_CFG.name.EN;
    var ptsTxt = fmtPts(BRAND_CFG.welcomePoints);
    var dis = state.busy ? ' disabled' : '';
    var h = '';

    h += '<div class="rcrm-langs" role="group" aria-label="Language">';
    ['TH', 'EN', 'KR'].forEach(function (code) {
      h += '<button type="button" class="' + (LANG === code ? 'active' : '') + '" data-rcrm-action="lang" data-rcrm-langcode="' + code + '" aria-pressed="' + (LANG === code ? 'true' : 'false') + '">' + code + '</button>';
    });
    h += '</div>';

    h += '<div class="rcrm-hero">';
    h += '<span class="rcrm-eyebrow">' + esc(t('brand_membership', { brand: brandName })) + '</span>';
    h += '<h2 id="rcrm-title">' + esc(t('hero_headline')) + '</h2>';
    h += '<ul class="rcrm-benefits">';
    h += '<li><span class="rcrm-dot" aria-hidden="true">✦</span>' + esc(t('benefit_points', { pts: ptsTxt })) + '</li>';
    h += '<li><span class="rcrm-dot" aria-hidden="true">✦</span>' + esc(t('benefit_coupon')) + '</li>';
    h += '<li><span class="rcrm-dot" aria-hidden="true">✦</span>' + esc(t('benefit_notify')) + '</li>';
    h += '</ul>';
    h += '</div>';

    h += '<div class="rcrm-social">';
    var lineBtn = '<button type="button" class="rcrm-btn-line' + (LANG === 'KR' ? '' : ' rcrm-primary') + '" data-rcrm-action="oauth" data-provider="line"' + dis + '>' + SVG.line + '<span>' + esc(t('btn_line')) + '</span></button>';
    var kakaoBtn = '<button type="button" class="rcrm-btn-kakao" data-rcrm-action="oauth" data-provider="kakao"' + dis + '>' + SVG.kakao + '<span>' + esc(t('btn_kakao')) + '</span></button>';
    if (LANG === 'KR') {
      /* 한국: 카카오·LINE 나란히 1순위 */
      h += '<div class="rcrm-social-row">' + kakaoBtn + lineBtn + '</div>';
    } else {
      /* 태국·영어: LINE 이 1순위, 카카오는 보조 */
      h += lineBtn;
      h += '<button type="button" class="rcrm-alt" data-rcrm-action="oauth" data-provider="kakao"' + dis + '>' + SVG.kakao + '<span>' + esc(t('btn_kakao_alt')) + '</span></button>';
    }
    h += '<p class="rcrm-social-note">' + esc(t('social_consent_note')) + '</p>';
    h += '</div>';

    h += '<div class="rcrm-or"><span>' + esc(t('or_continue')) + '</span></div>';

    h += '<div class="rcrm-tabs" role="tablist">';
    h += '<button type="button" role="tab" aria-selected="' + (isSignup ? 'true' : 'false') + '" class="rcrm-tab' + (isSignup ? ' active' : '') + '" data-rcrm-action="mode" data-mode="signup">' + esc(t('tab_signup')) + '</button>';
    h += '<button type="button" role="tab" aria-selected="' + (!isSignup ? 'true' : 'false') + '" class="rcrm-tab' + (!isSignup ? ' active' : '') + '" data-rcrm-action="mode" data-mode="login">' + esc(t('tab_login')) + '</button>';
    h += '</div>';

    h += '<div class="rcrm-methods">';
    h += '<button type="button" class="rcrm-method' + (!isOtp ? ' active' : '') + '" data-rcrm-action="method" data-method="password">' + esc(t('method_password')) + '</button>';
    h += '<button type="button" class="rcrm-method' + (isOtp ? ' active' : '') + '" data-rcrm-action="method" data-method="otp">' + esc(t('method_otp')) + '</button>';
    h += '</div>';

    var f = '';
    if (isSignup) {
      f += fieldHtml('nickname', t('label_nickname'), 'text', state.form.nickname, t('ph_nickname'), 'nickname');
    }
    f += fieldHtml('identifier', t('label_identifier'), 'text', state.form.identifier, t('ph_identifier'), 'username');
    if (isOtp) {
      if (state.otpSent) {
        f += fieldHtml('code', t('label_code'), 'text', state.form.code, t('ph_code'), 'one-time-code');
      }
    } else {
      f += fieldHtml('password', t('label_password'), 'password', state.form.password, isSignup ? t('ph_password_signup') : t('ph_password_login'), isSignup ? 'new-password' : 'current-password');
    }

    if (isSignup) {
      f += '<div class="rcrm-consents">';
      f += '<label class="rcrm-check"><input type="checkbox" data-rcrm-field="privacy"' + (state.form.privacy ? ' checked' : '') + '><span>' + esc(t('consent_privacy')) + '</span></label>';
      f += '<details class="rcrm-details"><summary>' + esc(t('privacy_detail_toggle')) + '</summary><p class="rcrm-fine">' + esc(t('consent_privacy_detail')) + '</p></details>';
      f += '<label class="rcrm-check"><input type="checkbox" data-rcrm-field="marketing"' + (state.form.marketing ? ' checked' : '') + '><span>' + esc(t('consent_marketing')) + '</span></label>';
      f += '</div>';
    }

    f += '<div class="rcrm-err" role="alert"' + (state.error ? '' : ' hidden') + '>' + esc(state.error) + '</div>';
    f += '<div class="rcrm-info"' + (state.info ? '' : ' hidden') + '>' + esc(state.info) + '</div>';

    var actions = '';
    if (isOtp) {
      if (!state.otpSent) {
        actions += '<button type="button" class="rcrm-submit"' + dis + ' data-rcrm-action="otp-send">' + esc(state.busy ? t('busy') : t('btn_send_code')) + '</button>';
      } else {
        actions += '<button type="submit" class="rcrm-submit"' + dis + '>' + esc(state.busy ? t('busy') : t('btn_verify')) + '</button>';
        actions += '<button type="button" class="rcrm-link" data-rcrm-action="otp-send"' + dis + '>' + esc(t('btn_resend')) + '</button>';
      }
    } else {
      var submitTxt = isSignup ? t('btn_signup_submit', { pts: ptsTxt }) : t('btn_login_submit');
      actions += '<button type="submit" class="rcrm-submit"' + dis + '>' + esc(state.busy ? t('busy') : submitTxt) + '</button>';
    }
    f += '<div class="rcrm-sticky">' + actions + '</div>';

    h += '<form class="rcrm-form" data-rcrm-form="auth" novalidate>' + f + '</form>';
    h += '<button type="button" class="rcrm-link" data-rcrm-action="switch-mode">' + esc(isSignup ? t('switch_to_login') : t('switch_to_signup')) + '</button>';
    return h;
  }

  function couponTitle(cp) {
    if (!cp) return '';
    if (cp.source === 'signup_welcome' || /가입 축하/.test(String(cp.title || ''))) {
      var v = Number(cp.discount_value || 10);
      return t('coupon_signup_title', { v: (Math.round(v * 10) / 10) });
    }
    return cp.title || '';
  }
  function couponState(cp) {
    if (!cp) return 'expired';
    if (cp.status === 'used') return 'used';
    if (cp.status === 'revoked') return 'expired';
    if (cp.expires_at && new Date(cp.expires_at).getTime() < Date.now()) return 'expired';
    return 'issued';
  }
  function reasonText(l) {
    if (!l) return '';
    if (l.reason_code === 'welcome') return t('reason_welcome');
    return l.reason || l.reason_code || '';
  }
  function channelBadge(ch) {
    var key = 'badge_' + (ch || 'email');
    return t(key);
  }

  function renderSuccess() {
    var s = state.success || {};
    var c = s.customer || customer || {};
    var name = c.nickname || c.name || '';
    var pts = (s.points !== null && s.points !== undefined) ? s.points : BRAND_CFG.welcomePoints;
    var cp = s.coupon;
    var h = '<div class="rcrm-success">';
    h += '<div class="rcrm-checkmark">' + SVG.check + '</div>';
    h += '<h2 id="rcrm-title">' + esc(t('success_title', { name: name })) + '</h2>';
    h += '<p class="rcrm-sub">' + esc(t('success_sub')) + '</p>';
    h += '<div class="rcrm-perks">';
    h += '<div class="rcrm-perk"><span>' + esc(t('success_points_label')) + '</span><b>' + esc(fmtDelta(pts)) + '</b></div>';
    if (cp) {
      h += '<div class="rcrm-coupon">';
      h += '<div class="rcrm-coupon-top"><span>' + esc(t('success_coupon_label')) + '</span><b>' + esc(couponTitle(cp)) + '</b></div>';
      h += '<div class="rcrm-coupon-code"><code>' + esc(cp.code) + '</code>' +
        '<button type="button" class="rcrm-copy" data-rcrm-action="copy" data-code="' + esc(cp.code) + '">' +
        esc(state.copiedCode === cp.code ? t('copied') : t('coupon_copy')) + '</button></div>';
      h += '<small>' + esc(t('coupon_desc')) + '</small>';
      h += '</div>';
    }
    h += '</div>';
    h += '<button type="button" class="rcrm-submit" data-rcrm-action="continue">' + esc(t('btn_continue')) + '</button>';
    h += '<button type="button" class="rcrm-link rcrm-center" data-rcrm-action="mypage">' + esc(t('btn_mypage')) + '</button>';
    h += '</div>';
    return h;
  }

  function renderMypage() {
    var c = customer || {};
    var name = c.nickname || c.name || '—';
    var initial = String(name).trim().charAt(0).toUpperCase() || '?';
    var pts = state.points || 0;
    var allCoupons = state.coupons || [];
    var coupons = allCoupons.filter(function (x) { return couponState(x) !== 'expired' || x.status === 'used'; });
    var ledger = state.ledger || [];
    var usable = allCoupons.filter(function (x) { return couponState(x) === 'issued'; });
    var h = '<div class="rcrm-mp">';

    h += '<div class="rcrm-mp-head">';
    h += '<div class="rcrm-avatar" aria-hidden="true">' + esc(initial) + '</div>';
    h += '<div class="rcrm-mp-id"><h2 id="rcrm-title">' + esc(name) + '</h2>';
    h += '<span class="rcrm-chip">' + esc(channelBadge(c.signup_channel)) + '</span>';
    h += '<small>' + esc(t('mypage_member_since', { date: fmtDate(c.created_at) })) + '</small>';
    h += '</div></div>';

    h += '<div class="rcrm-stats">';
    h += '<div class="rcrm-stat"><small>' + esc(t('stat_points')) + '</small><b>' + esc(fmtPts(pts)) + '</b></div>';
    h += '<div class="rcrm-stat"><small>' + esc(t('stat_coupons')) + '</small><b>' + esc(t('stat_coupons_value', { n: usable.length })) + '</b></div>';
    h += '</div>';

    // 쿠폰
    h += '<section class="rcrm-sec"><h3>' + esc(t('sec_coupons')) + '</h3>';
    if (!coupons.length) {
      h += '<p class="rcrm-empty">' + esc(t('empty_coupons')) + '</p>';
    } else {
      h += '<div class="rcrm-coupon-list">';
      coupons.forEach(function (cp) {
        var st = couponState(cp);
        h += '<div class="rcrm-coupon-item' + (st !== 'issued' ? ' is-off' : '') + '">';
        h += '<div class="rcrm-coupon-info"><b>' + esc(couponTitle(cp)) + '</b><small>' + esc(t('coupon_valid_until', { date: fmtDate(cp.expires_at) })) + '</small></div>';
        h += '<div class="rcrm-coupon-right">';
        h += '<button type="button" class="rcrm-code" data-rcrm-action="copy" data-code="' + esc(cp.code) + '" title="' + esc(t('coupon_copy')) + '">' + esc(state.copiedCode === cp.code ? t('copied') : cp.code) + '</button>';
        h += '<span class="rcrm-status ' + st + '">' + esc(t(st === 'issued' ? 'coupon_available' : (st === 'used' ? 'coupon_used' : 'coupon_expired'))) + '</span>';
        h += '</div></div>';
      });
      h += '</div>';
    }
    h += '</section>';

    // 알림 설정
    h += '<section class="rcrm-sec"><h3>' + esc(t('sec_notify')) + '</h3>';
    h += '<p class="rcrm-sec-sub">' + esc(t('notify_hint')) + '</p>';
    h += '<div class="rcrm-toggles">';
    var toggles = [
      ['notify_new_arrival', 'toggle_new_arrival'],
      ['notify_promo', 'toggle_promo'],
      ['notify_line', 'toggle_line'],
      ['notify_kakao', 'toggle_kakao'],
      ['notify_email', 'toggle_email']
    ];
    toggles.forEach(function (tg) {
      h += '<label class="rcrm-toggle"><span>' + esc(t(tg[1])) + '</span>' +
        '<input type="checkbox" data-rcrm-toggle="' + tg[0] + '"' + (c[tg[0]] ? ' checked' : '') + '><i aria-hidden="true"></i></label>';
    });
    h += '</div></section>';

    // 최근 본 · 찜한 상품
    var recent = getRecent();
    var likes = getLikes();
    h += '<section class="rcrm-sec"><h3>' + esc(t('sec_activity')) + '</h3>';
    h += '<div class="rcrm-mini-tabs">';
    h += '<button type="button" class="' + (state.mpTab === 'recent' ? 'active' : '') + '" data-rcrm-action="mp-tab" data-tab="recent">' + esc(t('tab_recent')) + '</button>';
    h += '<button type="button" class="' + (state.mpTab === 'liked' ? 'active' : '') + '" data-rcrm-action="mp-tab" data-tab="liked">' + esc(t('tab_liked')) + ' (' + likes.length + ')</button>';
    h += '</div>';
    var list = state.mpTab === 'recent' ? recent : likes;
    if (!list.length) {
      h += '<p class="rcrm-empty">' + esc(state.mpTab === 'recent' ? t('empty_recent') : t('empty_liked')) + '</p>';
    } else {
      h += '<ul class="rcrm-items">';
      list.forEach(function (it) {
        h += '<li><button type="button" class="rcrm-item" data-rcrm-action="goto-product" data-pid="' + esc(it.id) + '">' +
          '<span class="rcrm-item-name">' + esc(it.name || it.id) + '</span>' +
          '<small>' + esc((it.category ? it.category + ' · ' : '') + fmtShort(it.at)) + '</small></button>';
        if (state.mpTab === 'liked') {
          h += '<button type="button" class="rcrm-item-x" data-rcrm-action="unlike" data-pid="' + esc(it.id) + '" aria-label="' + esc(t('liked_removed')) + '">×</button>';
        }
        h += '</li>';
      });
      h += '</ul>';
    }
    h += '</section>';

    // 포인트 내역
    h += '<section class="rcrm-sec"><h3>' + esc(t('sec_points')) + '</h3>';
    if (!ledger.length) {
      h += '<p class="rcrm-empty">' + esc(t('empty_points')) + '</p>';
    } else {
      h += '<ul class="rcrm-ledger">';
      ledger.slice(0, 10).forEach(function (l) {
        h += '<li><div><b>' + esc(reasonText(l)) + '</b><small>' + esc(fmtDate(l.created_at)) + '</small></div>' +
          '<span class="' + (l.points > 0 ? 'plus' : 'minus') + '">' + esc(fmtDelta(l.points)) + '</span></li>';
      });
      h += '</ul>';
    }
    h += '</section>';

    h += '<div class="rcrm-mp-foot"><button type="button" class="rcrm-logout" data-rcrm-action="logout">' + esc(t('btn_logout')) + '</button></div>';
    h += '</div>';
    return h;
  }

  function render(resetScroll) {
    if (!ROOT) return;
    var body = qBody();
    if (!body) return;
    if (state.view === 'success') body.innerHTML = renderSuccess();
    else if (state.view === 'mypage' && customer) body.innerHTML = renderMypage();
    else { state.view = 'auth'; body.innerHTML = renderAuth(); }
    ROOT.setAttribute('data-rcrm-lang', LANG);
    var x = ROOT.querySelector('.rcrm-x');
    if (x) x.setAttribute('aria-label', t('close'));
    if (resetScroll) {
      var sc = ROOT.querySelector('[data-rcrm-scroll]');
      if (sc) sc.scrollTop = 0;
    }
  }

  /* ------------------------------------------------------------------ *
   *  8. 토스트 / 모달 열기·닫기
   * ------------------------------------------------------------------ */
  function toast(msg) {
    if (!ROOT) return;
    var box = ROOT.querySelector('[data-rcrm-toasts]');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'rcrm-toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { el.classList.add('show'); }, 12);
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
    }, 2600);
  }

  function openOverlay() {
    var ov = qOverlay();
    if (!ov) return;
    if (state.open) return;
    lastFocus = document.activeElement;
    state.open = true;
    ov.hidden = false;
    void ov.offsetWidth;
    ov.classList.add('rcrm-open');
    document.body.classList.add('rcrm-locked');
    var xb = ROOT.querySelector('.rcrm-x');
    if (xb && xb.focus) { try { xb.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closeModal() {
    var ov = qOverlay();
    if (!ov) return;
    state.open = false;
    ov.classList.remove('rcrm-open');
    setTimeout(function () { if (!state.open && ov) ov.hidden = true; }, 220);
    document.body.classList.remove('rcrm-locked');
    // 닫을 때 민감한 입력값(비밀번호·인증번호·동의 체크)은 비운다
    state.form.password = '';
    state.form.code = '';
    state.form.privacy = false;
    state.form.marketing = false;
    state.otpSent = false;
    state.otpDemoCode = null;
    state.pendingOtp = null;
    state.error = '';
    state.info = '';
    state.copiedCode = null;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    lastFocus = null;
  }

  function openModal(view, opts) {
    opts = opts || {};
    state.error = '';
    state.info = '';
    state.busy = false;
    if (view === 'mypage') {
      if (!customer) { state.view = 'auth'; }
      else { state.view = 'mypage'; }
    } else if (view === 'success' && state.success) {
      state.view = 'success';
    } else {
      state.view = 'auth';
      if (opts.mode === 'login' || opts.mode === 'signup') state.mode = opts.mode;
    }
    if (state.method !== 'password') { state.method = 'password'; state.otpSent = false; state.otpDemoCode = null; state.pendingOtp = null; }
    openOverlay();
    render(true);
    if (state.view === 'mypage') refreshCustomerAndBenefits();
  }

  /* ------------------------------------------------------------------ *
   *  9. 행동 데이터 수집 (behavior_events) & 최근 본/찜
   * ------------------------------------------------------------------ */
  var PRODUCT_SEL = CFG.productCardSelector || '[data-crm-product], .pcard';

  function getRecent() { var r = lsGet(KEY.recent); return Array.isArray(r) ? r : []; }
  function getLikes() { var r = lsGet(KEY.likes); return Array.isArray(r) ? r : []; }
  function isLiked(id) {
    var l = getLikes();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return true;
    return false;
  }
  function pushRecent(info) {
    if (!info || !info.target_id) return;
    var list = getRecent();
    list = list.filter(function (x) { return x.id !== info.target_id; });
    list.unshift({ id: info.target_id, name: info.target_name || info.target_id, category: info.category || null, at: info.occurred_at || new Date().toISOString() });
    lsSet(KEY.recent, list.slice(0, 30));
  }
  function saveQueue() { lsSet(KEY.queue, queue.slice(-400)); }

  function track(eventType, data) {
    data = data || {};
    var ev = {
      session_id: getSessionId(),
      customer_id: customer ? customer.id : null,
      brand: BRAND,
      event_type: eventType,
      target_id: data.target_id !== undefined && data.target_id !== null ? String(data.target_id) : (data.id !== undefined && data.id !== null ? String(data.id) : null),
      target_name: data.target_name !== undefined && data.target_name !== null ? String(data.target_name) : (data.name !== undefined && data.name !== null ? String(data.name) : null),
      category: data.category !== undefined && data.category !== null ? String(data.category) : null,
      amount: (data.amount !== undefined && data.amount !== null && data.amount !== '' && !isNaN(Number(data.amount))) ? Number(data.amount) : null,
      currency: data.currency || BRAND_CFG.currency,
      lang: LANG,
      page_url: location.href,
      referrer: document.referrer || null,
      metadata: data.metadata || {},
      occurred_at: data.occurred_at || new Date().toISOString()
    };
    if (eventType === 'product_view' && ev.target_id) pushRecent(ev);
    queue.push(ev);
    if (queue.length > 400) queue = queue.slice(queue.length - 400);
    saveQueue();
    if (CONNECTED) scheduleFlush();
    emit('rcrm:event', ev);
    return ev;
  }

  function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(function () { flushTimer = null; flush(); }, 1200);
  }

  function flush() {
    if (!CONNECTED || flushing || !queue.length) return Promise.resolve();
    flushing = true;
    var batch = queue.slice(0, 50);
    var headers = { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' };
    if (session && session.access_token) headers['Authorization'] = 'Bearer ' + session.access_token;
    return fetch(SUPABASE_URL + '/rest/v1/behavior_events', {
      method: 'POST',
      headers: (function () {
        var h = { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY };
        for (var k in headers) h[k] = headers[k];
        return h;
      })(),
      body: JSON.stringify(batch),
      keepalive: true
    }).then(function (res) {
      flushing = false;
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          // 세션 토큰 만료 등 → 익명(anon)으로 customer_id 없이 재전송
          var anonBatch = batch.map(function (x) {
            var c = {}; for (var k in x) c[k] = x[k]; c.customer_id = null; return c;
          });
          return fetch(SUPABASE_URL + '/rest/v1/behavior_events', {
            method: 'POST',
            headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
            body: JSON.stringify(anonBatch), keepalive: true
          }).then(function (r2) {
            if (r2.ok) { queue = queue.slice(batch.length); saveQueue(); }
          }).catch(function () {});
        }
        throw new Error('HTTP ' + res.status);
      }
      queue = queue.slice(batch.length);
      saveQueue();
      if (queue.length) scheduleFlush();
    }).catch(function () {
      flushing = false;
    });
  }

  function activeText(el) {
    if (!el) return '';
    var lc = langShort();
    var kids = el.querySelectorAll ? el.querySelectorAll('[data-lang]') : [];
    if (kids.length) {
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].getAttribute('data-lang') === lc) return (kids[i].textContent || '').trim();
      }
      return (kids[0].textContent || '').trim();
    }
    return (el.textContent || '').trim();
  }
  function cardInfo(card) {
    if (!card) return { id: null, name: null, category: null, amount: null };
    var id = card.getAttribute('data-crm-id') || card.getAttribute('data-product-id') || card.getAttribute('data-id') || card.getAttribute('data-rcrm-pid');
    var name = card.getAttribute('data-crm-name') ||
      activeText(card.querySelector('.pcard-body b')) ||
      activeText(card.querySelector('h3, h4, .pname, .product-name, .prod-name, b'));
    var cat = card.getAttribute('data-crm-category') || activeText(card.querySelector('.pcard-cat, .pcat, .product-cat'));
    var amount = null;
    var priceEl = card.querySelector('[data-crm-price], [data-price]');
    if (priceEl) {
      var raw = priceEl.getAttribute('data-crm-price') || priceEl.getAttribute('data-price') || priceEl.textContent || '';
      raw = String(raw).replace(/[^0-9.]/g, '');
      if (raw) amount = Number(raw);
    }
    if (!id) id = 'item-' + (slugify(name) || 'product');
    return { id: id, name: name || id, category: cat || null, amount: amount };
  }

  function enhanceProducts() {
    if (CFG.enhanceCards === false) return;
    var cards = document.querySelectorAll(PRODUCT_SEL);
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (card.getAttribute('data-rcrm-enhanced')) continue;
      var info = cardInfo(card);
      card.setAttribute('data-rcrm-enhanced', '1');
      card.setAttribute('data-crm-id', info.id);
      if (info.name) card.setAttribute('data-rcrm-pname', info.name);
      if (info.category) card.setAttribute('data-rcrm-pcat', info.category);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rcrm-like-btn';
      btn.setAttribute('data-crm-like', '');
      btn.setAttribute('data-rcrm-pid', info.id);
      btn.setAttribute('aria-pressed', isLiked(info.id) ? 'true' : 'false');
      if (isLiked(info.id)) btn.classList.add('is-on');
      btn.setAttribute('aria-label', t('btn_like') + (info.name ? ': ' + info.name : ''));
      btn.innerHTML = SVG.heart;
      var host = card.querySelector('.pcard-img') || card;
      host.appendChild(btn);
    }
  }
  function syncLikeButtons() {
    var btns = document.querySelectorAll('.rcrm-like-btn');
    for (var i = 0; i < btns.length; i++) {
      var id = btns[i].getAttribute('data-rcrm-pid');
      var on = isLiked(id);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      btns[i].classList.toggle('is-on', on);
    }
  }

  function handleLike(btn) {
    var card = btn.closest ? btn.closest(PRODUCT_SEL) : null;
    var info = card ? cardInfo(card) : { id: btn.getAttribute('data-rcrm-pid') || 'item', name: '', category: null };
    if (!customer) {
      toast(t('login_to_like'));
      state.mode = 'signup';
      openModal('auth', { mode: 'signup' });
      return;
    }
    var likes = getLikes();
    var idx = -1;
    for (var i = 0; i < likes.length; i++) if (likes[i].id === info.id) idx = i;
    if (idx > -1) {
      likes.splice(idx, 1);
      lsSet(KEY.likes, likes);
      toast(t('liked_removed'));
      track('like', { target_id: info.id, target_name: info.name, category: info.category, metadata: { action: 'remove' } });
    } else {
      likes.unshift({ id: info.id, name: info.name, category: info.category || null, at: new Date().toISOString() });
      lsSet(KEY.likes, likes.slice(0, 100));
      toast(t('liked_added'));
      track('like', { target_id: info.id, target_name: info.name, category: info.category, metadata: { action: 'add' } });
    }
    syncLikeButtons();
    if (state.open && state.view === 'mypage') render();
  }

  function handleShare(el) {
    var card = el.closest ? el.closest(PRODUCT_SEL) : null;
    var info = card ? cardInfo(card) : { id: el.getAttribute('data-crm-share') || 'page', name: document.title, category: null };
    var url = el.getAttribute('data-url') || location.href.split('#')[0];
    var method = 'copy';
    if (navigator.share) {
      method = 'native';
      try { navigator.share({ title: info.name || document.title, text: info.name || document.title, url: url }).catch(function () {}); } catch (e) {}
    } else {
      copyText(url);
      toast(t('link_copied'));
    }
    track('share', { target_id: info.id, target_name: info.name, category: info.category, metadata: { method: method } });
  }

  /* ------------------------------------------------------------------ *
   *  10. 인증 — 공통 유틸 & 데모(폴백) 저장소
   * ------------------------------------------------------------------ */
  function normalizeIdentifier(raw) {
    var s = String(raw || '').trim();
    if (!s) return { raw: '', ok: false, type: 'email', value: '' };
    if (s.indexOf('@') > -1) {
      var e = s.toLowerCase();
      return { raw: s, ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), type: 'email', value: e };
    }
    var digits = s.replace(/[^\d+]/g, '');
    if (digits.charAt(0) === '0') digits = (LANG === 'KR' ? '+82' : '+66') + digits.slice(1);
    else if (digits.charAt(0) !== '+' && digits.length >= 9) digits = '+' + digits;
    return { raw: s, ok: /^\+?\d{8,15}$/.test(digits), type: 'phone', value: digits };
  }
  function defaultNick(id) {
    var base = t('default_nick_prefix');
    if (id.type === 'email') {
      var lp = String(id.value).split('@')[0];
      return (lp || base).slice(0, 18);
    }
    var tail = String(id.value).replace(/\D/g, '').slice(-4);
    return base + ' ' + tail;
  }

  function demoLoad() {
    var db = lsGet(KEY.demoDb);
    if (!db || typeof db !== 'object') db = {};
    if (!db.customers) db.customers = [];
    if (!db.ledger) db.ledger = [];
    if (!db.coupons) db.coupons = [];
    if (!db.passwords) db.passwords = {};
    if (!db.seq) db.seq = 0;
    return db;
  }
  function demoSave(db) { lsSet(KEY.demoDb, db); }
  function demoNewId(db) { db.seq += 1; return 'c_' + db.seq + '_' + Math.random().toString(36).slice(2, 6); }

  function demoGrantWelcome(db, c) {
    var has = false;
    for (var i = 0; i < db.ledger.length; i++) {
      if (db.ledger[i].customer_id === c.id && db.ledger[i].reason_code === 'welcome') { has = true; break; }
    }
    if (has) return;
    var pts = BRAND_CFG.welcomePoints;
    var nowIso = new Date().toISOString();
    db.seq += 1;
    db.ledger.unshift({
      id: db.seq, customer_id: c.id, brand: BRAND, points: pts, balance_after: pts,
      currency: BRAND_CFG.currency, reason_code: 'welcome', reason: '신규 가입 축하 포인트', created_at: nowIso
    });
    db.seq += 1;
    db.coupons.unshift({
      id: 'cp_' + db.seq, code: 'WELCOME10-' + randCode(6), customer_id: c.id, brand: BRAND,
      title: '가입 축하 10% 할인 쿠폰', description: '첫 구매 시 사용 가능',
      discount_type: 'percent', discount_value: 10, min_order_amount: 0, currency: BRAND_CFG.currency,
      status: 'issued', source: 'signup_welcome', issued_at: nowIso,
      expires_at: new Date(Date.now() + 90 * 86400000).toISOString()
    });
  }
  function demoNewCustomer(db, opts) {
    var id = demoNewId(db);
    var nowIso = new Date().toISOString();
    var c = {
      id: id, auth_user_id: null, brand: BRAND, signup_channel: opts.channel || 'email',
      name: opts.name || opts.nickname || null, nickname: opts.nickname || opts.name || null,
      email: opts.email || null, phone: opts.phone || null,
      line_user_id: opts.line_user_id || null, kakao_id: opts.kakao_id || null,
      locale: LANG,
      notify_line: !!(opts.marketing && opts.channel === 'line'),
      notify_kakao: !!(opts.marketing && opts.channel === 'kakao'),
      notify_email: !!(opts.marketing && opts.email),
      notify_new_arrival: !!opts.marketing, notify_promo: !!opts.marketing,
      privacy_consent_at: nowIso, marketing_consent_at: opts.marketing ? nowIso : null,
      status: 'active', created_at: nowIso, last_seen_at: nowIso
    };
    db.customers.push(c);
    demoGrantWelcome(db, c);
    return c;
  }
  function demoFindByIdentifier(db, info) {
    for (var i = 0; i < db.customers.length; i++) {
      var x = db.customers[i];
      if (info.email && x.email && x.email === info.email) return x;
      if (info.phone && x.phone && x.phone === info.phone) return x;
    }
    return null;
  }
  function findWelcomeCoupon(db, customerId) {
    for (var i = 0; i < db.coupons.length; i++) {
      var cp = db.coupons[i];
      if (cp.customer_id === customerId && cp.source === 'signup_welcome') return cp;
    }
    return null;
  }
  function setCustomer(c) {
    customer = c || null;
    if (customer) lsSet(KEY.customer, customer); else lsSet(KEY.customer, null);
    if (!CONNECTED || !session) lsSet(KEY.demoMe, customer ? customer.id : null);
  }
  function restoreDemo() {
    var meId = lsGet(KEY.demoMe);
    if (!meId) return null;
    var db = demoLoad();
    for (var i = 0; i < db.customers.length; i++) {
      if (db.customers[i].id === meId) {
        customer = db.customers[i];
        lsSet(KEY.customer, customer);
        return customer;
      }
    }
    return null;
  }

  /* demo(폴백) 인증 흐름 ------------------------------------------------ */
  function demoSignup(info) {
    var db = demoLoad();
    if (demoFindByIdentifier(db, info)) return Promise.reject({ code: 'exists' });
    return hashPassword(info.password).then(function (h) {
      var c = demoNewCustomer(db, {
        channel: info.email ? 'email' : 'phone', nickname: info.nickname, name: info.nickname,
        email: info.email, phone: info.phone, marketing: info.marketing
      });
      db.passwords[c.id] = h;
      demoSave(db);
      lsSet(KEY.demoMe, c.id);
      setCustomer(c);
      return { customer: c, isNew: true, coupon: findWelcomeCoupon(db, c.id), points: BRAND_CFG.welcomePoints };
    });
  }
  function demoLogin(info) {
    var db = demoLoad();
    var c = demoFindByIdentifier(db, info);
    if (!c) return Promise.reject({ code: 'not_found' });
    var stored = db.passwords[c.id];
    return hashPassword(info.password).then(function (h) {
      if (stored !== h) throw { code: 'login' };
      c.last_seen_at = new Date().toISOString();
      demoSave(db);
      lsSet(KEY.demoMe, c.id);
      setCustomer(c);
      return { customer: c, isNew: false };
    });
  }
  function socialFallback(provider) {
    var device = lsGet(KEY.device);
    if (!device) { device = 'dev_' + Math.random().toString(36).slice(2, 12); lsSet(KEY.device, device); }
    var db = demoLoad();
    var field = provider === 'line' ? 'line_user_id' : 'kakao_id';
    var c = null;
    for (var i = 0; i < db.customers.length; i++) {
      if (db.customers[i][field] === device) { c = db.customers[i]; break; }
    }
    var isNew = false;
    if (!c) {
      isNew = true;
      var nick = provider === 'line' ? t('fallback_line_nick') : t('fallback_kakao_nick');
      var o = { channel: provider, nickname: nick, name: nick, marketing: false };
      o[field] = device;
      c = demoNewCustomer(db, o);
      demoSave(db);
    } else {
      c.last_seen_at = new Date().toISOString();
      demoSave(db);
    }
    lsSet(KEY.demoMe, c.id);
    setCustomer(c);
    return Promise.resolve({ customer: c, isNew: isNew, coupon: isNew ? findWelcomeCoupon(db, c.id) : null, points: BRAND_CFG.welcomePoints });
  }

  /* ------------------------------------------------------------------ *
   *  11. 인증 — Supabase 연결 모드
   * ------------------------------------------------------------------ */
  function authHeaders(extra) {
    var h = { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json', 'Accept': 'application/json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function authPost(path, body) {
    return fetch(SUPABASE_URL + path, { method: 'POST', headers: authHeaders(), body: JSON.stringify(body || {}) })
      .then(function (res) {
        return res.text().then(function (txt) {
          var data = null;
          try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
          if (!res.ok) {
            var msg = (data && (data.msg || data.message || data.error_description || data.error || data.hint)) || ('HTTP ' + res.status);
            var err = new Error(String(msg));
            err.status = res.status; err.data = data;
            throw err;
          }
          return data;
        });
      });
  }
  function saveSession(data) {
    if (!data || !data.access_token) return Promise.reject(new Error('no_token'));
    var pl = jwtPayload(data.access_token);
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || (session && session.refresh_token) || null,
      expires_at: Date.now() + ((Number(data.expires_in) || 3600) * 1000) - 60000,
      user_id: (data.user && data.user.id) || pl.sub || null,
      email: (data.user && data.user.email) || pl.email || null
    };
    lsSet(KEY.session, session);
    return Promise.resolve(session);
  }
  function refreshSessionNoLogin() {
    if (!session || !session.refresh_token) return Promise.reject(new Error('no_refresh_token'));
    var rt = session.refresh_token;
    return authPost('/auth/v1/token?grant_type=refresh_token', { refresh_token: rt }).then(function (data) {
      return saveSession(data);
    });
  }
  function sbJson(path, opts, retried) {
    opts = opts || {};
    var headers = { 'apikey': SUPABASE_ANON_KEY, 'Accept': 'application/json', 'Authorization': 'Bearer ' + ((session && session.access_token) || SUPABASE_ANON_KEY) };
    if (opts.headers) for (var k in opts.headers) headers[k] = opts.headers[k];
    var init = { method: opts.method || 'GET', headers: headers };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body);
    }
    return fetch(SUPABASE_URL + path, init).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
        if (!res.ok) {
          if (res.status === 401 && session && session.refresh_token && !retried) {
            return refreshSessionNoLogin().then(function () { return sbJson(path, opts, true); });
          }
          var msg = (data && (data.msg || data.message || data.hint || data.error_description || data.error)) || ('HTTP ' + res.status);
          var err = new Error(String(msg));
          err.status = res.status; err.data = data;
          throw err;
        }
        return data;
      });
    });
  }
  function rpc(name, args) {
    return sbJson('/rest/v1/rpc/' + name, { method: 'POST', body: args || {} });
  }

  function fetchCustomer() {
    if (!session || !session.user_id) return Promise.resolve(null);
    return sbJson('/rest/v1/customers?auth_user_id=eq.' + encodeURIComponent(session.user_id) + '&select=*&limit=1')
      .then(function (rows) {
        if (rows && rows.length) return rows[0];
        // 트리거가 아직 없거나 누락된 경우를 위한 폴백 생성 (RLS: customers_insert_own)
        return sbJson('/rest/v1/customers', {
          method: 'POST', headers: { 'Prefer': 'return=representation' },
          body: { auth_user_id: session.user_id, brand: BRAND, signup_channel: 'email', email: session.email || null, locale: LANG, privacy_consent_at: new Date().toISOString() }
        }).then(function (r) { return Array.isArray(r) ? r[0] : r; });
      })
      .then(function (row) {
        if (!row) return null;
        customer = row;
        lsSet(KEY.customer, customer);
        return rpc('touch_customer', { p_locale: LANG, p_brand: BRAND }).then(function (c) {
          if (c && c.id) { customer = c; lsSet(KEY.customer, customer); }
          return customer;
        }).catch(function () { return customer; });
      });
  }
  function fetchCustomerLite() {
    if (!session || !session.user_id) return Promise.resolve(null);
    return sbJson('/rest/v1/customers?auth_user_id=eq.' + encodeURIComponent(session.user_id) + '&select=*&limit=1')
      .then(function (rows) { return (rows && rows[0]) || null; }).catch(function () { return null; });
  }
  function refreshPoints() {
    if (!customer) return Promise.resolve(0);
    if (CONNECTED && session) {
      return sbJson('/rest/v1/point_ledger?customer_id=eq.' + encodeURIComponent(customer.id) + '&select=points')
        .then(function (rows) {
          var sum = 0;
          (rows || []).forEach(function (r) { sum += Number(r.points) || 0; });
          state.points = sum;
          updateTriggers();
          return sum;
        }).catch(function () { return state.points || 0; });
    }
    var db = demoLoad();
    var sum2 = 0;
    db.ledger.forEach(function (l) { if (l.customer_id === customer.id) sum2 += Number(l.points) || 0; });
    state.points = sum2;
    updateTriggers();
    return Promise.resolve(sum2);
  }
  function loadBenefits() {
    if (!customer) return Promise.resolve(null);
    if (CONNECTED && session) {
      return Promise.all([
        sbJson('/rest/v1/point_ledger?customer_id=eq.' + encodeURIComponent(customer.id) + '&select=*&order=created_at.desc&limit=30'),
        sbJson('/rest/v1/coupons?customer_id=eq.' + encodeURIComponent(customer.id) + '&select=*&order=issued_at.desc&limit=30')
      ]).then(function (r) {
        state.ledger = r[0] || [];
        state.coupons = r[1] || [];
        return { ledger: state.ledger, coupons: state.coupons, points: state.points };
      }).catch(function () { return null; });
    }
    var db = demoLoad();
    var ledger = db.ledger.filter(function (l) { return l.customer_id === customer.id; });
    var coupons = db.coupons.filter(function (cp) { return cp.customer_id === customer.id; });
    state.ledger = ledger;
    state.coupons = coupons;
    return Promise.resolve({ ledger: ledger, coupons: coupons, points: state.points });
  }

  function connectedSignup(info) {
    var payload = {
      password: info.password,
      data: {
        brand: BRAND,
        signup_channel: info.email ? 'email' : 'phone',
        name: info.nickname, nickname: info.nickname,
        phone: info.phone || null, locale: LANG,
        marketing_consent: !!info.marketing,
        notify_new_arrival: !!info.marketing,
        notify_promo: !!info.marketing,
        notify_email: !!(info.marketing && info.email)
      }
    };
    if (info.email) payload.email = info.email; else payload.phone = info.phone;
    var qs = '?redirect_to=' + encodeURIComponent(location.origin + location.pathname);
    return authPost('/auth/v1/signup' + qs, payload).then(function (data) {
      if (data && data.access_token) {
        return saveSession(data).then(fetchCustomer).then(function (c) {
          if (!c) throw new Error('no_customer');
          return loadBenefits().then(function (b) {
            var cp = b && b.coupons && b.coupons.length ? b.coupons[0] : null;
            return { customer: c, isNew: true, coupon: cp, points: (b && b.points !== null && b.points !== undefined) ? b.points : BRAND_CFG.welcomePoints };
          });
        });
      }
      throw { code: info.email ? 'confirm_email' : 'confirm_phone' };
    });
  }
  function connectedLogin(info) {
    var payload = { password: info.password };
    if (info.email) payload.email = info.email; else payload.phone = info.phone;
    return authPost('/auth/v1/token?grant_type=password', payload).then(function (data) {
      return saveSession(data).then(fetchCustomer).then(function (c) {
        if (!c) throw new Error('no_customer');
        return loadBenefits().then(function () { return { customer: c, isNew: false }; });
      });
    });
  }
  function connectedSendOtp(info) {
    var payload = {
      create_user: true,
      data: {
        brand: BRAND, signup_channel: info.email ? 'email' : 'phone',
        name: info.nickname || null, nickname: info.nickname || null, locale: LANG,
        marketing_consent: !!info.marketing,
        notify_new_arrival: !!info.marketing, notify_promo: !!info.marketing,
        notify_email: !!(info.marketing && info.email)
      }
    };
    if (info.email) payload.email = info.email; else payload.phone = info.phone;
    return authPost('/auth/v1/otp', payload);
  }

  /* OAuth (LINE / Kakao) ------------------------------------------------ */
  function oauthConf(provider) {
    var src = CFG[provider] || {};
    if (provider === 'line') {
      return { id: src.channelId || sAttr('data-line-channel-id') || '', redirect: src.redirectUri || (location.origin + location.pathname) };
    }
    return { id: src.javascriptKey || src.clientId || sAttr('data-kakao-key') || '', redirect: src.redirectUri || (location.origin + location.pathname) };
  }
  function oauthConfigured(provider) { return !!(CONNECTED && oauthConf(provider).id); }
  function startOAuth(provider) {
    var o = oauthConf(provider);
    var st = 'st_' + Math.random().toString(36).slice(2, 12);
    lsSet('rcrm_oauth_' + provider, { state: st, redirect: o.redirect, at: Date.now() });
    var url;
    if (provider === 'line') {
      url = 'https://access.line.me/oauth2/v2.1/authorize?response_type=code' +
        '&client_id=' + encodeURIComponent(o.id) +
        '&redirect_uri=' + encodeURIComponent(o.redirect) +
        '&state=' + encodeURIComponent(st) +
        '&scope=' + encodeURIComponent('profile openid email');
    } else {
      url = 'https://kauth.kakao.com/oauth/authorize?response_type=code' +
        '&client_id=' + encodeURIComponent(o.id) +
        '&redirect_uri=' + encodeURIComponent(o.redirect) +
        '&state=' + encodeURIComponent(st);
    }
    location.href = url;
  }
  function cleanOAuthUrl() {
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  }
  function checkOAuthCallback() {
    if (!CONNECTED) return Promise.resolve(false);
    var params;
    try { params = new URLSearchParams(location.search); } catch (e) { return Promise.resolve(false); }
    var code = params.get('code'), st = params.get('state');
    if (!code || !st) return Promise.resolve(false);
    var provider = null, saved = null;
    ['line', 'kakao'].forEach(function (p) {
      var s = lsGet('rcrm_oauth_' + p);
      if (s && s.state === st) { provider = p; saved = s; }
    });
    if (!provider) return Promise.resolve(false);
    var endpoint = CFG.oauthEndpoint || (SUPABASE_URL + '/functions/v1/oauth-login');
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY },
      body: JSON.stringify({ provider: provider, code: code, state: st, redirect_uri: saved.redirect })
    }).then(function (res) {
      return res.text().then(function (txt) {
        var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!res.ok) throw new Error('oauth_' + res.status);
        return j;
      });
    }).then(function (j) {
      var s = j && (j.session || j);
      if (!s || !s.access_token) throw new Error('oauth_failed');
      lsSet('rcrm_oauth_' + provider, null);
      cleanOAuthUrl();
      return saveSession(s).then(fetchCustomer).then(function (c) {
        if (c) afterLoginOk({ customer: c, isNew: false });
        return true;
      });
    }).catch(function () {
      lsSet('rcrm_oauth_' + provider, null);
      cleanOAuthUrl();
      return false;
    });
  }
  function handleHashTokens() {
    if (!CONNECTED) return Promise.resolve(false);
    var h = location.hash || '';
    if (h.indexOf('access_token=') === -1) return Promise.resolve(false);
    var p = {};
    h.replace(/^#/, '').split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1) || '');
    });
    if (!p.access_token) return Promise.resolve(false);
    var data = { access_token: p.access_token, refresh_token: p.refresh_token, expires_in: Number(p.expires_in) || 3600, token_type: p.token_type };
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    return saveSession(data).then(fetchCustomer).then(function (c) {
      if (!c) return false;
      return loadBenefits().then(function (b) {
        var isNew = false;
        if (b && b.ledger && b.ledger.length) {
          var w = null;
          for (var i = 0; i < b.ledger.length; i++) if (b.ledger[i].reason_code === 'welcome') { w = b.ledger[i]; break; }
          if (w && (Date.now() - new Date(w.created_at).getTime()) < 10 * 60 * 1000) isNew = true;
        }
        afterLoginOk({ customer: c, isNew: isNew, coupon: isNew && b && b.coupons ? b.coupons[0] : null, points: state.points });
        return true;
      });
    }).catch(function () { return false; });
  }
  function restoreConnected() {
    session = lsGet(KEY.session);
    if (!session || !session.access_token) return Promise.resolve(false);
    var p;
    if (session.expires_at && session.expires_at < Date.now()) {
      if (!session.refresh_token) { session = null; lsSet(KEY.session, null); return Promise.resolve(false); }
      p = refreshSessionNoLogin().then(fetchCustomer);
    } else {
      p = fetchCustomer();
    }
    return p.then(function (c) {
      if (c) { updateTriggers(); refreshPoints(); return true; }
      return false;
    }).catch(function () {
      var cached = lsGet(KEY.customer);
      if (cached) { customer = cached; updateTriggers(); return true; }
      return false;
    });
  }

  /* ------------------------------------------------------------------ *
   *  12. 로그인 후처리 / 로그아웃 / 알림 설정 / 제출
   * ------------------------------------------------------------------ */
  function afterLoginOk(res) {
    res = res || {};
    if (res.customer) setCustomer(res.customer);
    if (res.points !== undefined && res.points !== null) state.points = res.points;
    updateTriggers();
    refreshPoints();
    emit('rcrm:login', { customer: customer, isNew: !!res.isNew });
    if (res.isNew) {
      state.view = 'success';
      state.error = '';
      state.info = '';
      state.success = {
        customer: customer,
        coupon: res.coupon || null,
        points: (res.points !== undefined && res.points !== null) ? res.points : BRAND_CFG.welcomePoints
      };
      if (!state.open) openOverlay();
      render(true);
      if (CONNECTED && session && !state.success.coupon) {
        loadBenefits().then(function (b) {
          if (b && b.coupons && b.coupons.length) {
            state.success.coupon = b.coupons[0];
            if (state.open && state.view === 'success') render();
          }
        });
      }
    } else {
      closeModal();
      toast(t('welcome_back', { name: (customer && (customer.nickname || customer.name)) || '' }));
    }
  }

  function doLogout() {
    if (CONNECTED && session && session.access_token) {
      try {
        fetch(SUPABASE_URL + '/auth/v1/logout', { method: 'POST', headers: authHeaders({ 'Authorization': 'Bearer ' + session.access_token }) }).catch(function () {});
      } catch (e) {}
    }
    lsSet(KEY.session, null);
    lsSet(KEY.demoMe, null);
    lsSet(KEY.customer, null);
    session = null;
    customer = null;
    state.points = null;
    state.ledger = null;
    state.coupons = null;
    state.view = 'auth';
    state.mode = 'signup';
    state.otpSent = false;
    state.otpDemoCode = null;
    state.info = '';
    state.error = '';
    state.form = { nickname: '', identifier: '', password: '', code: '', privacy: false, marketing: false };
    updateTriggers();
    emit('rcrm:logout', {});
    closeModal();
    toast(t('logged_out'));
  }

  function updatePrefs(field, val) {
    if (!customer) return;
    customer[field] = !!val;
    lsSet(KEY.customer, customer);
    if (CONNECTED && session) {
      rpc('update_notification_prefs', {
        p_notify_line: !!customer.notify_line,
        p_notify_kakao: !!customer.notify_kakao,
        p_notify_email: !!customer.notify_email,
        p_notify_new_arrival: !!customer.notify_new_arrival,
        p_notify_promo: !!customer.notify_promo
      }).then(function (c) {
        if (c && c.id) { customer = c; lsSet(KEY.customer, c); toast(t('notify_saved')); }
      }).catch(function () { toast(t('err_network')); });
    } else {
      var db = demoLoad();
      for (var i = 0; i < db.customers.length; i++) {
        if (db.customers[i].id === customer.id) {
          db.customers[i][field] = !!val;
          if (val) db.customers[i].marketing_consent_at = new Date().toISOString();
          customer = db.customers[i];
        }
      }
      demoSave(db);
      toast(t('notify_saved'));
    }
  }

  function refreshCustomerAndBenefits() {
    refreshPoints();
    loadBenefits().then(function () {
      if (state.open && state.view === 'mypage') render();
    });
    if (CONNECTED && session) {
      fetchCustomerLite().then(function (c) {
        if (c) {
          customer = c; lsSet(KEY.customer, c);
          if (state.open && state.view === 'mypage') render();
        }
      });
    }
  }

  function openMyPage() {
    if (!customer) { openModal('auth'); return; }
    state.view = 'mypage';
    state.error = '';
    state.info = '';
    openOverlay();
    render(true);
    refreshCustomerAndBenefits();
  }

  function fail(key) {
    state.busy = false;
    state.error = t(key);
    render();
  }

  function mapError(err) {
    if (err && err.code) {
      if (err.code === 'exists') return 'err_exists';
      if (err.code === 'not_found') return 'err_not_found';
      if (err.code === 'login') return 'err_login';
      if (err.code === 'code') return 'err_code';
    }
    var msg = String((err && err.message) || '');
    if (/invalid_credentials|invalid login|invalid_grant/i.test(msg)) return 'err_login';
    if (/already registered|already been registered|user_already_exists|duplicate/i.test(msg)) return 'err_exists';
    if (/password/i.test(msg)) return 'err_password';
    if (/failed to fetch|network|load failed/i.test(msg)) return 'err_network';
    return 'err_generic';
  }

  function doSubmit() {
    if (state.busy) return;
    state.error = '';
    state.info = '';
    var isSignup = state.mode === 'signup';
    var isOtp = state.method === 'otp';
    var f = state.form;
    var nick = String(f.nickname || '').trim();
    var id = normalizeIdentifier(f.identifier);

    if (isSignup && !isOtp && !nick) { fail('err_nickname'); return; }
    if (!id.raw) { fail('err_identifier'); return; }
    if (!id.ok) { fail(id.type === 'email' ? 'err_email' : 'err_phone'); return; }
    if (!isOtp && (!f.password || String(f.password).length < 6)) { fail('err_password'); return; }
    if (isOtp && state.otpSent && !String(f.code || '').trim()) { fail('err_code'); return; }
    if (isSignup && !f.privacy) { fail('err_privacy'); return; }

    var info = {
      email: id.type === 'email' ? id.value : null,
      phone: id.type === 'phone' ? id.value : null,
      nickname: nick || defaultNick(id),
      password: f.password,
      marketing: !!f.marketing,
      privacy: !!f.privacy,
      identifier: id.value
    };

    state.busy = true;
    render();

    var p;
    if (isOtp) {
      p = verifyOtpFlow(info);
    } else if (isSignup) {
      p = CONNECTED ? connectedSignup(info) : demoSignup(info);
    } else {
      p = CONNECTED ? connectedLogin(info) : demoLogin(info);
    }

    p.then(function (res) {
      state.busy = false;
      if (res && res.needsInfo) {
        state.info = res.message || '';
        state.error = '';
        render();
        return;
      }
      afterLoginOk(res);
    }).catch(function (err) {
      state.busy = false;
      var code = err && err.code;
      if (code === 'confirm_email') {
        state.error = '';
        state.info = t('msg_confirm_email');
        state.mode = 'login';
        state.method = 'password';
        render();
        return;
      }
      if (code === 'confirm_phone') {
        state.error = '';
        state.info = t('msg_confirm_phone');
        render();
        return;
      }
      fail(mapError(err));
    });
  }

  function verifyOtpFlow(info) {
    var code = String(state.form.code || '').trim();
    if (CONNECTED) {
      if (state.otpKind === 'email') {
        return Promise.resolve({ needsInfo: true, message: t('otp_sent_email') });
      }
      var pend = state.pendingOtp || info;
      return authPost('/auth/v1/verify', { type: 'sms', phone: pend.phone, token: code }).then(function (data) {
        return saveSession(data).then(fetchCustomer).then(function (c) {
          if (!c) throw new Error('no_customer');
          return loadBenefits().then(function (b) {
            var isNew = false;
            if (c.created_at && (Date.now() - new Date(c.created_at).getTime()) < 120000) isNew = true;
            return { customer: c, isNew: isNew, coupon: isNew && b && b.coupons ? b.coupons[0] : null, points: state.points };
          });
        });
      });
    }
    // 데모(폴백)
    if (String(code) !== String(state.otpDemoCode)) return Promise.reject({ code: 'code' });
    var db = demoLoad();
    var c = demoFindByIdentifier(db, info);
    var isNew = false;
    if (!c) {
      isNew = true;
      c = demoNewCustomer(db, {
        channel: info.email ? 'email' : 'phone', nickname: info.nickname, name: info.nickname,
        email: info.email, phone: info.phone, marketing: info.marketing
      });
      demoSave(db);
    }
    lsSet(KEY.demoMe, c.id);
    return Promise.resolve({ customer: c, isNew: isNew, coupon: isNew ? findWelcomeCoupon(db, c.id) : null, points: BRAND_CFG.welcomePoints });
  }

  function handleOtpSend() {
    if (state.busy) return;
    state.error = '';
    state.info = '';
    var isSignup = state.mode === 'signup';
    var f = state.form;
    var id = normalizeIdentifier(f.identifier);
    if (!id.raw) { fail('err_identifier'); return; }
    if (!id.ok) { fail(id.type === 'email' ? 'err_email' : 'err_phone'); return; }
    if (isSignup && !f.privacy) { fail('err_privacy'); return; }
    var nick = String(f.nickname || '').trim() || defaultNick(id);
    var info = {
      email: id.type === 'email' ? id.value : null,
      phone: id.type === 'phone' ? id.value : null,
      nickname: nick, identifier: id.value,
      marketing: !!f.marketing, privacy: !!f.privacy
    };
    state.busy = true;
    render();
    if (CONNECTED) {
      connectedSendOtp(info).then(function () {
        state.busy = false;
        state.otpSent = true;
        state.otpKind = id.type;
        state.pendingOtp = info;
        state.info = id.type === 'email' ? t('otp_sent_email') : t('otp_sent_phone');
        render();
      }).catch(function (err) {
        state.busy = false;
        fail(mapError(err));
      });
    } else {
      var code = String(Math.floor(100000 + Math.random() * 900000));
      state.busy = false;
      state.otpDemoCode = code;
      state.otpSent = true;
      state.otpKind = id.type;
      state.pendingOtp = info;
      state.info = t('otp_demo_hint', { code: code });
      render();
    }
  }

  function handleOAuthClick(provider) {
    if (state.busy) return;
    state.error = '';
    if (oauthConfigured(provider)) {
      state.busy = true;
      render();
      startOAuth(provider);
      return;
    }
    // OAuth 키 미연동 → 즉시 작동하는 간편 등록/로그인 폴백 (이 브라우저에 저장)
    state.busy = true;
    render();
    socialFallback(provider).then(function (res) {
      state.busy = false;
      afterLoginOk(res);
    }).catch(function () {
      state.busy = false;
      fail('err_generic');
    });
  }

  /* ------------------------------------------------------------------ *
   *  13. 트리거 라벨 / 언어 반영
   * ------------------------------------------------------------------ */
  function updateTriggers() {
    var labels = document.querySelectorAll('[data-rcrm-trigger-label]');
    var txt = t('trigger_login');
    if (customer) {
      var nm = customer.nickname || customer.name || t('trigger_member');
      if (nm.length > 12) nm = nm.slice(0, 12) + '…';
      txt = nm;
      if (state.points !== null && state.points !== undefined) txt += ' · ' + fmtPts(state.points);
    }
    for (var i = 0; i < labels.length; i++) labels[i].textContent = txt;
    var opens = document.querySelectorAll('[data-rcrm-open]');
    var aria = customer ? t('trigger_member') : t('aria_open');
    for (var j = 0; j < opens.length; j++) opens[j].setAttribute('aria-label', aria);
  }

  function applyLang() {
    if (!ROOT) return;
    ROOT.setAttribute('data-rcrm-lang', LANG);
    updateTriggers();
    var btns = document.querySelectorAll('.rcrm-like-btn');
    for (var i = 0; i < btns.length; i++) {
      var card = btns[i].closest ? btns[i].closest(PRODUCT_SEL) : null;
      var info = card ? cardInfo(card) : null;
      btns[i].setAttribute('aria-label', t('btn_like') + (info && info.name ? ': ' + info.name : ''));
    }
    if (state.open) render();
  }

  function observeLangAndDom() {
    var map = { th: 'TH', en: 'EN', ko: 'KR', kr: 'KR' };
    try {
      var mo = new MutationObserver(function () {
        var lc = document.documentElement.getAttribute('data-lang-active');
        var m = map[String(lc || '').toLowerCase()];
        if (m && m !== LANG) {
          LANG = m;
          applyLang();
        }
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang-active'] });
    } catch (e) {}

    try {
      var timer = null;
      var mo2 = new MutationObserver(function (muts) {
        var relevant = false;
        for (var i = 0; i < muts.length; i++) {
          var n = muts[i].addedNodes;
          if (n && n.length) { relevant = true; break; }
        }
        if (!relevant) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () { timer = null; enhanceProducts(); }, 250);
      });
      if (document.body) mo2.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ *
   *  14. 이벤트 바인딩
   * ------------------------------------------------------------------ */
  function bindRootEvents() {
    ROOT.addEventListener('click', function (e) {
      var tgt = e.target;
      if (!tgt || !tgt.closest) return;
      if (tgt.closest('[data-rcrm-overlay]') === tgt) { closeModal(); return; }

      var el = tgt.closest('[data-rcrm-action]');
      if (!el) return;
      var act = el.getAttribute('data-rcrm-action');

      if (act === 'close') { closeModal(); return; }
      if (act === 'lang') {
        var codeMap = { TH: 'th', EN: 'en', KR: 'ko' };
        var want = el.getAttribute('data-rcrm-langcode');
        if (codeMap[want]) {
          if (typeof window.setLang === 'function') {
            try { window.setLang(codeMap[want], true); } catch (e1) {}
          }
          LANG = want;
          applyLang();
        }
        return;
      }
      if (act === 'mode') {
        state.mode = el.getAttribute('data-mode') === 'login' ? 'login' : 'signup';
        state.error = ''; state.info = '';
        state.otpSent = false; state.otpDemoCode = null; state.pendingOtp = null;
        render();
        return;
      }
      if (act === 'method') {
        state.method = el.getAttribute('data-method') === 'otp' ? 'otp' : 'password';
        state.error = ''; state.info = '';
        state.otpSent = false; state.otpDemoCode = null; state.pendingOtp = null;
        render();
        return;
      }
      if (act === 'switch-mode') {
        state.mode = state.mode === 'signup' ? 'login' : 'signup';
        state.error = ''; state.info = '';
        state.otpSent = false; state.otpDemoCode = null; state.pendingOtp = null;
        render();
        return;
      }
      if (act === 'oauth') { handleOAuthClick(el.getAttribute('data-provider')); return; }
      if (act === 'otp-send') { handleOtpSend(); return; }
      if (act === 'continue') { closeModal(); return; }
      if (act === 'mypage') { openMyPage(); return; }
      if (act === 'logout') { doLogout(); return; }
      if (act === 'mp-tab') { state.mpTab = el.getAttribute('data-tab') === 'liked' ? 'liked' : 'recent'; render(); return; }
      if (act === 'copy') {
        var code = el.getAttribute('data-code') || '';
        if (code) {
          copyText(code);
          state.copiedCode = code;
          toast(t('copied'));
          render();
        }
        return;
      }
      if (act === 'unlike') {
        var pid = el.getAttribute('data-pid');
        var likes = getLikes();
        var next = likes.filter(function (x) { return x.id !== pid; });
        lsSet(KEY.likes, next);
        var removed = null;
        for (var i = 0; i < likes.length; i++) if (likes[i].id === pid) removed = likes[i];
        track('like', { target_id: pid, target_name: removed ? removed.name : pid, category: removed ? removed.category : null, metadata: { action: 'remove' } });
        syncLikeButtons();
        render();
        return;
      }
      if (act === 'goto-product') {
        var gpid = el.getAttribute('data-pid');
        var card = document.querySelector('[data-crm-id="' + (window.CSS && CSS.escape ? CSS.escape(gpid) : String(gpid).replace(/"/g, '')) + '"]');
        closeModal();
        if (card && card.scrollIntoView) {
          setTimeout(function () {
            try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e2) { card.scrollIntoView(); }
          }, 240);
        }
        return;
      }
    });

    ROOT.addEventListener('submit', function (e) {
      var f = e.target;
      if (!f || !f.getAttribute || f.getAttribute('data-rcrm-form') !== 'auth') return;
      e.preventDefault();
      doSubmit();
    });

    var onField = function (e) {
      var el = e.target;
      if (!el || !el.getAttribute) return;
      var field = el.getAttribute('data-rcrm-field');
      if (!field) return;
      state.form[field] = (el.type === 'checkbox') ? !!el.checked : el.value;
      if (state.error) {
        state.error = '';
        var errEl = ROOT.querySelector('.rcrm-err');
        if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
      }
    };
    ROOT.addEventListener('input', onField);
    ROOT.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || !el.getAttribute) return;
      var tg = el.getAttribute('data-rcrm-toggle');
      if (tg) { updatePrefs(tg, el.checked); return; }
      onField(e);
    });
  }

  function bindDocumentEvents() {
    // 트리거 버튼 ([data-rcrm-open])
    document.addEventListener('click', function (e) {
      var tgt = e.target;
      if (!tgt || !tgt.closest) return;
      if (tgt.closest('.rcrm-root')) return;
      var openEl = tgt.closest('[data-rcrm-open]');
      if (openEl) {
        e.preventDefault();
        state.error = ''; state.info = '';
        if (customer) openMyPage();
        else openModal('auth', { mode: 'signup' });
        return;
      }
      // 찜 버튼
      var like = tgt.closest('[data-crm-like]');
      if (like) { e.preventDefault(); e.stopPropagation(); handleLike(like); return; }
      // 공유 버튼
      var share = tgt.closest('[data-crm-share]');
      if (share) { handleShare(share); return; }
      // 장바구니/결제/주문 완료 훅
      var cart = tgt.closest('[data-crm-cart]');
      if (cart) {
        var ccard = cart.closest(PRODUCT_SEL);
        var ci = cardInfo(ccard || cart);
        track('add_to_cart', {
          target_id: cart.getAttribute('data-crm-cart') || ci.id,
          target_name: ci.name, category: ci.category,
          amount: cart.getAttribute('data-amount') || ci.amount
        });
        return;
      }
      var ck = tgt.closest('[data-crm-checkout]');
      if (ck) { track('checkout_start', { amount: ck.getAttribute('data-amount'), currency: ck.getAttribute('data-currency') }); return; }
      var oc = tgt.closest('[data-crm-order-complete]');
      if (oc) { track('order_complete', { target_id: oc.getAttribute('data-order-id'), amount: oc.getAttribute('data-amount'), currency: oc.getAttribute('data-currency') }); return; }
      // 상품 카드 클릭 → product_view
      var card = tgt.closest(PRODUCT_SEL);
      if (card) {
        var info = cardInfo(card);
        var now = Date.now();
        if (lastProductView[info.id] && (now - lastProductView[info.id]) < 3000) return;
        lastProductView[info.id] = now;
        track('product_view', { target_id: info.id, target_name: info.name, category: info.category });
      }
    }, false);

    // 검색
    document.addEventListener('submit', function (e) {
      var form = e.target;
      if (!form || !form.matches || !form.matches('[data-crm-search-form]')) return;
      var q = form.querySelector('input[type="search"], input[name="q"], input');
      var val = q ? String(q.value || '').trim() : '';
      if (val) track('search', { target_id: val, target_name: val });
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var el = e.target;
      if (el && el.matches && el.matches('[data-crm-search]')) {
        var val = String(el.value || '').trim();
        if (val) track('search', { target_id: val, target_name: val });
      }
    }, true);

    // ESC 닫기
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.key === 'Esc') && state.open) closeModal();
    });

    // 페이지 이탈 시 대기 큐 전송
    window.addEventListener('pagehide', function () { if (CONNECTED && queue.length) flush(); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && CONNECTED && queue.length) flush();
    });
    window.addEventListener('online', function () { if (CONNECTED && queue.length) flush(); });
  }

  /* ------------------------------------------------------------------ *
   *  15. 초기화 & 공개 API
   * ------------------------------------------------------------------ */
  function afterReady() {
    updateTriggers();
    applyLang();
    enhanceProducts();
    if (customer) refreshPoints();
    track('page_view', {});
    if (CONNECTED && queue.length) flush();
    window.RegentCRM.__ready = true;
    emit('rcrm:ready', { brand: BRAND, connected: CONNECTED });
  }

  function init() {
    LANG = (function () {
      var c = normalizeTag(CFG.lang);
      if (c) return c;
      var a = normalizeTag(sAttr('data-lang'));
      if (a) return a;
      return detectLang();
    })();

    queue = lsGet(KEY.queue);
    if (!Array.isArray(queue)) queue = [];

    injectCSS();
    buildRoot();
    bindRootEvents();
    bindDocumentEvents();
    observeLangAndDom();

    render();

    var boot;
    if (CONNECTED) {
      boot = handleHashTokens().then(function (handled) {
        if (handled) return true;
        return checkOAuthCallback();
      }).then(function () {
        return restoreConnected();
      }).then(function (has) {
        if (!has && !customer) { restoreDemo(); return !!customer; }
        return has;
      });
    } else {
      restoreDemo();
      boot = Promise.resolve(!!customer);
    }

    boot.catch(function () { return false; }).then(function () {
      afterReady();
    });
  }

  window.RegentCRM = {
    __loaded: true,
    version: '1.0.0',
    brand: BRAND,
    connected: CONNECTED,
    open: function (opts) {
      opts = opts || {};
      if (customer && !opts.signup) openMyPage();
      else openModal('auth', { mode: opts.signup ? 'signup' : 'login' });
    },
    openSignup: function () { state.mode = 'signup'; openModal('auth'); },
    openLogin: function () { state.mode = 'login'; openModal('auth'); },
    openMyPage: openMyPage,
    close: closeModal,
    setLang: function (l) {
      var n = normalizeTag(l);
      if (n) { LANG = n; applyLang(); }
    },
    getLang: function () { return LANG; },
    getCustomer: function () { return customer; },
    getPoints: function () { return state.points || 0; },
    getCoupons: function () { return state.coupons || []; },
    getRecent: getRecent,
    getLikes: getLikes,
    track: track,
    trackProduct: function (eventType, info) { return track(eventType, info || {}); },
    flush: flush,
    refresh: refreshPoints,
    logout: doLogout,
    toast: toast
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
