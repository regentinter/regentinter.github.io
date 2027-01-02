/* ==========================================================================
   I am Trip Regent · Phase 3 — 5종 자동 일정 플래너 (phase3-planner.js) · 2026-12-28
   --------------------------------------------------------------------------
   입력 5종 : ① 호텔  ② 꼭 가야 할 곳(Must-go)  ③ 가고 싶은 방문지(Want-to-go)
              ④ 꼭 먹어야 할 곳(Must-eat)       ⑤ 꼭 사야 할 것(Must-buy)
   계산     : 브라우저 내부 하버사인(직선거리) → 권역 클러스터링 → Day 1 ~ 귀국 일정
              · Day 1 첫 줄  인천공항 → 호텔 (가장 가까운 공항버스 정류장 + 공항버스 vs k.ride 비교)
              · 마지막 날 끝 호텔 → 인천공항 (탑승 정류장 + 여유 시간 안내)
              · 빈 점심·저녁 슬롯에는 동선 근처 검증 맛집 자동 추천
              · 올리브영·명동·성수 방문일과 Must-buy 체크리스트 연동
   저장     : 서버비 0원 — localStorage('trip_planner_v3') + #plan= 공유 링크(base64url)
   원칙     : 직통 전화번호 노출 없음 · 실시간 교통·정확한 요금은 네이버 지도 / 카카오맵 / k.ride 로 연결
   ========================================================================== */
(function (w, d) {
  'use strict';

  var STORE_KEY = 'trip_planner_v3';
  var ICN = { lat: 37.4602, lng: 126.4407 };

  function L() { var l = w.lang; return (l === 'en' || l === 'th') ? l : 'ko'; }
  function T(k) { var dic = S[L()] || S.ko; return (dic && dic[k] !== undefined) ? dic[k] : (S.ko[k] !== undefined ? S.ko[k] : k); }
  function tf(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] !== undefined ? o[k] : m; }); }
  function hl(o) { if (!o) return ''; return o[L()] !== undefined ? o[L()] : (o.en !== undefined ? o.en : (o.ko || '')); }
  function h(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function toast(m) { try { if (typeof w.toast === 'function') w.toast(m); } catch (e) {} }

  // ---------------- i18n ----------------
  var S = {
    ko: {
      title: '5종 자동 일정 플래너',
      sub: '호텔 · 꼭 가야 할 곳 · 꼭 먹어야 할 곳 · 꼭 사야 할 것까지 고르면 권역별 최소 동선으로 Day 1 ~ 귀국 일정을 자동으로 만들어요. 서버 저장 없이 이 브라우저에서만 계산해요.',
      back: '← 홈으로',
      s1t: '① 호텔 (출발·귀국 거점)', s1s: '호텔을 고르면 가장 가까운 공항버스 정류장과 공항버스 vs 택시 비교가 자동으로 계산돼요.',
      hotelPh: '호텔을 선택하세요', hotelLbl: '호텔 선택',
      pinHotel: '📌 지도에 찍은 핀을 호텔로 사용', pinHint: '지도 탭에서 빈 곳을 누르면 내 핀이 찍히고, 그 핀을 호텔 위치로 쓸 수 있어요.',
      party: '인원', party12: '1–2명', party34: '3–4명+',
      time: '공항 도착 시간대', timeDay: '주간 (06–22시)', timeNight: '심야 (22–06시)',
      days: '여행 일수', d3: '2박 3일', d4: '3박 4일', d5: '4박 5일',
      daysCustom: '직접 입력', nightsLbl: '박 수', nightsUnit: '박', daysPreview: '{n}박 {d}일',
      customHotelOpt: '✏️ 직접 입력 (호텔·Airbnb·숙소 이름/주소)', customHotelTitle: '숙소 직접 입력',
      customHotelNameLbl: '숙소 이름 (호텔 · 아파트 · Airbnb)', customHotelNamePh: '예: 강남 OO아파트 101동 · Hongdae Airbnb',
      customHotelAddrLbl: '도로명 주소 (선택)', customHotelAddrPh: '예: 서울 마포구 와우산로 123',
      customHotelApply: '적용',
      customHotelHint: '주소를 넣고 [적용]을 누르면 공항버스·동선을 실제 위치로 계산해요. 이름만 있으면 지도 탭에서 빈 곳을 눌러 핀을 찍고 「📌 지도에 찍은 핀을 호텔로 사용」을 고르세요.',
      customHotelFound: '위치를 찾았어요 — 공항버스·동선에 반영했어요.', customHotelNotFound: '주소를 찾지 못했어요. 주소를 더 자세히 넣거나 지도에 핀을 찍어 주세요.',
      customHotelSearching: '주소로 위치를 찾는 중…',
      customHotelApprox: '※ 숙소 위치를 찾지 못해 서울 중심(명동) 기준으로 계산했어요. 주소를 정확히 넣거나 지도 핀을 쓰면 더 정확해져요.',
      needCustomHotel: '숙소 이름이나 주소를 입력해 주세요.',
      catOther: '서울 명소',
      approxNote: '※ 호텔 좌표는 대략값이며 직선거리 기준이라 실제 도보·도로 거리와 조금 다를 수 있어요.',
      s2t: '② 꼭 가야 할 곳 (Must-go)', s2s: '무조건 일정에 들어가는 고정 앵커예요. 고른 곳을 중심으로 가까운 곳이 같은 날로 묶여요.',
      s3t: '③ 가고 싶은 방문지 (Want-to-go)', s3s: '꼭 가야 할 곳과 가까운 순서로 Day 1 · Day 2 … 권역별로 자동으로 묶어요.',
      s4t: '④ 꼭 먹어야 할 곳 (Must-eat)', s4s: '같은 권역의 점심·저녁 슬롯에 자동 배치되고, 빈 슬롯에는 동선 근처 맛집을 추천해요.',
      s5t: '⑤ 꼭 사야 할 것 (Must-buy)', s5s: '쇼핑 체크리스트로 저장되고, 올리브영·명동·성수 방문일과 연결돼요.',
      addPh: '직접 입력 (예: 호텔 근처 카페)', add: '+ 추가', remove: '삭제',
      customNote: '직접 입력한 곳은 좌표가 없어 일정 계산에서 빼고, 결과 아래에 검색 링크로 따로 모아요.',
      build: '✨ 일정 만들기', reset: '초기화', share: '공유 링크 복사',
      shared: '공유 링크를 복사했어요!', shareFail: '링크를 복사하지 못했어요.',
      needHotel: '호텔을 먼저 골라 주세요.', resetDone: '초기화했어요.', restored: '공유 링크에서 일정을 불러왔어요.',
      previewTitle: '이렇게 만들어 드려요',
      previewBody: '호텔 · 꼭 가야 할 곳 · 가고 싶은 곳 · 먹고 싶은 곳 · 사고 싶은 것을 고르고 「일정 만들기」를 눌러 주세요.',
      summary: '총 {d}일 · 방문지 {s}곳 · 먹거리 {e}곳',
      dayN: 'Day {n}',
      airIn: '인천공항 → {hotel}', airOut: '{hotel} → 인천공항',
      limoNearest: '가장 가까운 공항버스', walk: '도보 약 {m}분', fare: '편도 ₩{f}', total: '{n}명 합계 ₩{t}',
      vsBus: '공항버스', vsTaxi: 'k.ride 택시', vsTitle: '공항버스 vs k.ride 택시',
      taxiEst: '약 ₩{lo}–{hi} · 문 앞까지', taxiKm: '약 {km}km · 편도 예상',
      verdictBus: '공항버스가 유리해요', verdictTaxi: 'k.ride 택시가 유리해요', verdictArex: 'AREX 직통열차가 유리해요',
      arexLine: 'AREX 직통열차 · 서울역 도보 {m}분 · 편도 ₩13,000 · 43분(무정차)',
      vsNote: '※ 직선거리 기준 예상치예요. 실시간 교통·정확한 요금·배차는 네이버 지도 / 카카오맵 / k.ride에서 확인하세요.',
      kioskTip: '티켓은 도착층(1F) 무인발권기(키오스크)나 매표소에서 해외카드·현금으로 바로 사세요.',
      openMap: '네이버 지도 →',
      straight: '직선 {km}', fromPrev: '이전 곳에서 직선 {km}',
      lunch: '점심', dinner: '저녁', mustEat: '꼭 먹어야 할 곳', autoEat: '동선 근처 추천',
      dayStops: '{n}곳 · 직선 이동 약 {km}', anchor: '앵커',
      dayTime: '총 약 {t} · {n}곳 (이동 포함)',
      optionalTitle: '시간 남으면 가볼 곳 (선택 · 추가 후보)',
      optionalSub: '하루 시간 예산(체류 + 이동)을 넘어서 접어 둔 곳이에요. 하루 일정을 줄이거나 여행 일수를 늘리면 정식 일정에 넣을 수 있어요.',
      extraMust: '꼭 가야 할 곳', extraEat: '꼭 먹어야 할 곳',
      freeDay: '자유 일정 · 호텔 주변', freeDayD: '남은 방문지가 없어 호텔 주변에서 가볍게 보내는 날로 제안해요. 쇼핑·카페를 자유롭게 넣어 보세요.',
      day1Note: '도착일 — 오후 일정만 가볍게 배치했어요.', lastNote: '귀국일 — 국제선 출발 3시간 전 공항 도착을 권장해요.',
      outTip: '호텔에서 짐을 챙겨 추천 정류장(또는 서울역 AREX)으로 이동해요.',
      shopDay: '이 날 쇼핑 추천', shopLink: '올리브영·명동·성수 일정과 연결된 체크리스트예요.',
      preorder: '구경만 하고 온라인 사전 주문 → 호텔 배송!', preorderBtn: 'iamregent 사전 주문 →',
      customTitle: '직접 입력한 곳 (좌표 없음)', customSearch: '네이버 지도에서 찾기 →',
      noStops: '고른 방문지가 없어 호텔 주변 코스로 제안했어요.',
      mustGo: '꼭 가야 할 곳', wantGo: '방문지', eatLbl: '먹거리',
      airportDay1: '도착', depDay: '귀국',
      placeSearch: '네이버 지도에서 찾기 →'
,
      tlStay: '체류 {t}', tlEst: '(예상)', tlT: '약 {n}분', tlWalkT: '도보 약 {n}분',
      tlOrTaxi: '또는 🚕 약 {n}분 · {km}km', tlFromHotel: '숙소에서', tlFromPrev: '이전 곳에서',
      tlStartHint: '{hm} 출발 기준', tlSubway: '지하철·버스', tlTaxi: '택시',
      tlNote: '※ 이동 시간은 직선거리에 서울 도심 평균 이동 속도와 환승·대기 여유를 더해 계산한 예상치예요. 실시간 교통·배차·운행 시간표가 아니에요.'
    },
    en: {
      title: 'Auto Trip Planner',
      sub: 'Choose your hotel, must-visit places, must-eat spots and must-buy items — we build a Day 1 to departure plan with the shortest routes by area. Everything is calculated in this browser, with no server saving.',
      back: '← Back to home',
      s1t: '① Hotel (start & return base)', s1s: 'Pick your hotel and we calculate the nearest airport bus stop and compare the airport bus with a k.ride taxi.',
      hotelPh: 'Select your hotel', hotelLbl: 'Hotel',
      pinHotel: '📌 Use the pin I dropped on the map', pinHint: 'Tap an empty spot on the Map tab to drop a pin — you can use that pin as your hotel.',
      party: 'Travelers', party12: '1–2', party34: '3–4+',
      time: 'Airport arrival time', timeDay: 'Daytime (06–22)', timeNight: 'Late night (22–06)',
      days: 'Trip length', d3: '2 nights · 3 days', d4: '3 nights · 4 days', d5: '4 nights · 5 days',
      daysCustom: 'Custom', nightsLbl: 'Nights', nightsUnit: 'nights', daysPreview: '{n} nights · {d} days',
      customHotelOpt: '✏️ Enter your own (hotel · Airbnb · stay name / address)', customHotelTitle: 'Enter your stay',
      customHotelNameLbl: 'Stay name (hotel · apartment · Airbnb)', customHotelNamePh: 'e.g. Gangnam OO Apartment 101 · Hongdae Airbnb',
      customHotelAddrLbl: 'Street address (optional)', customHotelAddrPh: 'e.g. 123 Wausan-ro, Mapo-gu, Seoul',
      customHotelApply: 'Apply',
      customHotelHint: 'Add an address and tap Apply — the airport bus and route are calculated from the real location. With a name only, tap an empty spot on the Map tab to drop a pin, then pick “📌 Use the pin I dropped on the map”.',
      customHotelFound: 'Location found — applied to the airport bus and route.', customHotelNotFound: 'Could not find that address. Add a more detailed address or drop a pin on the map.',
      customHotelSearching: 'Looking up the location…',
      customHotelApprox: '※ We could not find your stay on the map, so distances use central Seoul (Myeongdong). Add an exact address or use a map pin for better accuracy.',
      needCustomHotel: 'Please enter your stay name or address.',
      catOther: 'Seoul Highlights',
      approxNote: '※ Hotel coordinates are approximate and distances are straight-line — actual walking and road distance may differ slightly.',
      s2t: '② Must-go places', s2s: 'Fixed anchors that always make the plan. Nearby places are grouped on the same day around them.',
      s3t: '③ Want-to-go places', s3s: 'Grouped by closeness to your must-go anchors — Day 1, Day 2 and so on, minimising travel.',
      s4t: '④ Must-eat places', s4s: 'Placed in the lunch or dinner slot of the matching area day. Empty slots get a nearby, verified recommendation.',
      s5t: '⑤ Must-buy items', s5s: 'Saved as a shopping checklist and linked to the days you visit Olive Young, Myeongdong or Seongsu.',
      addPh: 'Add your own (e.g. café near hotel)', add: '+ Add', remove: 'Remove',
      customNote: 'Items you type have no coordinates, so they are left out of the route calculation and listed below with search links.',
      build: '✨ Build my plan', reset: 'Reset', share: 'Copy share link',
      shared: 'Share link copied!', shareFail: 'Could not copy the link.',
      needHotel: 'Please pick a hotel first.', resetDone: 'Reset done.', restored: 'Loaded the plan from a share link.',
      previewTitle: 'Your plan will appear here',
      previewBody: 'Choose your hotel, must-visit places, places to visit, food and shopping, then tap “Build my plan”.',
      summary: '{d} days · {s} places · {e} food spots',
      dayN: 'Day {n}',
      airIn: 'Incheon Airport → {hotel}', airOut: '{hotel} → Incheon Airport',
      limoNearest: 'Nearest airport bus', walk: 'about {m} min walk', fare: '₩{f} one way', total: 'total for {n}: ₩{t}',
      vsBus: 'Airport bus', vsTaxi: 'k.ride taxi', vsTitle: 'Airport bus vs k.ride taxi',
      taxiEst: 'approx. ₩{lo}–{hi} · door to door', taxiKm: 'approx. {km}km · one-way estimate',
      verdictBus: 'Airport bus is better', verdictTaxi: 'k.ride taxi is better', verdictArex: 'AREX Express is better',
      arexLine: 'AREX Express · Seoul Stn {m} min walk · ₩13,000 one way · 43 min non-stop',
      vsNote: '※ Estimates based on straight-line distance. Check live traffic, exact fares and dispatch in Naver Map / KakaoMap / k.ride.',
      kioskTip: 'Buy your ticket at the arrivals hall (1F) kiosk or ticket booth with an overseas card or cash.',
      openMap: 'Naver Map →',
      straight: 'straight {km}', fromPrev: 'straight {km} from previous stop',
      lunch: 'Lunch', dinner: 'Dinner', mustEat: 'Must-eat', autoEat: 'Nearby recommendation',
      dayStops: '{n} places · about {km} straight-line', anchor: 'Anchor',
      dayTime: 'Total ~{t} · {n} stops (incl. transit)',
      optionalTitle: 'Optional extra stops if time permits',
      optionalSub: 'These were set aside because they exceed a day\'s time budget (visit + transit). Shorten a day\'s picks or add a day to fit them in.',
      extraMust: 'Must-go', extraEat: 'Must-eat',
      freeDay: 'Free day · around the hotel', freeDayD: 'No places left to assign — a light day around your hotel. Add shopping or a café freely.',
      day1Note: 'Arrival day — only a light afternoon route.', lastNote: 'Departure day — arrive at the airport 3 hours before your international flight.',
      outTip: 'Take your luggage from the hotel to the recommended stop (or AREX at Seoul Station).',
      shopDay: 'Shopping today', shopLink: 'Checklist linked to your Olive Young · Myeongdong · Seongsu day.',
      preorder: 'Browse here, pre-order online → delivered to your hotel!', preorderBtn: 'Pre-order on iamregent →',
      customTitle: 'Your own places (no coordinates)', customSearch: 'Find on Naver Map →',
      noStops: 'No places selected — suggesting a route around your hotel.',
      mustGo: 'Must-go', wantGo: 'Visit', eatLbl: 'Food',
      airportDay1: 'Arrival', depDay: 'Departure',
      placeSearch: 'Find on Naver Map →'
,
      tlStay: 'stay {t}', tlEst: '(est.)', tlT: '~{n} min', tlWalkT: '~{n} min walk',
      tlOrTaxi: 'or 🚕 ~{n} min · {km}km', tlFromHotel: 'From your hotel', tlFromPrev: 'From previous stop',
      tlStartHint: 'from {hm}', tlSubway: 'Subway · bus', tlTaxi: 'Taxi',
      tlNote: '※ Travel times are estimates from straight-line distance using average Seoul urban speeds plus transfer and wait buffer — not live traffic, dispatch or timetables.'
    },
    th: {
      title: 'วางแผนเที่ยวอัตโนมัติ 5 อย่าง',
      sub: 'เลือกโรงแรม · ที่ต้องไป · ที่อยากไป · ที่ต้องกิน · ที่ต้องซื้อ แล้วระบบจะจัดเส้นทางสั้นที่สุดตามย่านให้ ตั้งแต่ Day 1 จนถึงวันกลับ คำนวณในเบราว์เซอร์นี้เท่านั้น ไม่มีเซิร์ฟเวอร์',
      back: '← กลับหน้าแรก',
      s1t: '① โรงแรม (ฐานออกเดินทางและวันกลับ)', s1s: 'เลือกโรงแรมแล้วระบบจะหาป้ายรถบัสสนามบินที่ใกล้ที่สุด และเปรียบเทียบรถบัสกับแท็กซี่ k.ride ให้',
      hotelPh: 'เลือกโรงแรม', hotelLbl: 'โรงแรม',
      pinHotel: '📌 ใช้หมุดที่ปักบนแผนที่เป็นโรงแรม', pinHint: 'แตะพื้นที่ว่างในแท็บแผนที่เพื่อปักหมุด แล้วใช้หมุดนั้นเป็นตำแหน่งโรงแรมได้',
      party: 'จำนวนคน', party12: '1–2 คน', party34: '3–4 คนขึ้นไป',
      time: 'เวลาถึงสนามบิน', timeDay: 'กลางวัน (06–22 น.)', timeNight: 'ดึก (22–06 น.)',
      days: 'จำนวนวัน', d3: '2 คืน 3 วัน', d4: '3 คืน 4 วัน', d5: '4 คืน 5 วัน',
      daysCustom: 'กำหนดเอง', nightsLbl: 'จำนวนคืน', nightsUnit: 'คืน', daysPreview: '{n} คืน · {d} วัน',
      customHotelOpt: '✏️ พิมพ์เอง (โรงแรม · Airbnb · ชื่อที่พัก / ที่อยู่)', customHotelTitle: 'พิมพ์ที่พักเอง',
      customHotelNameLbl: 'ชื่อที่พัก (โรงแรม · อพาร์ตเมนต์ · Airbnb)', customHotelNamePh: 'เช่น อพาร์ตเมนต์คังนัม ห้อง 101 · Airbnb ฮงแด',
      customHotelAddrLbl: 'ที่อยู่ถนน (ไม่บังคับ)', customHotelAddrPh: 'เช่น 123 วาอูซันโร มาโพ-กู โซล',
      customHotelApply: 'ใช้',
      customHotelHint: 'ใส่ที่อยู่แล้วกดใช้ ระบบจะคำนวณรถบัสสนามบินและเส้นทางจากตำแหน่งจริง ถ้ามีแค่ชื่อ ให้แตะพื้นที่ว่างในแท็บแผนที่เพื่อปักหมุด แล้วเลือก “📌 ใช้หมุดที่ปักบนแผนที่เป็นโรงแรม”',
      customHotelFound: 'พบตำแหน่งแล้ว — นำไปใช้กับรถบัสสนามบินและเส้นทางแล้ว', customHotelNotFound: 'ไม่พบที่อยู่นี้ ลองใส่ที่อยู่ให้ละเอียดขึ้นหรือปักหมุดบนแผนที่',
      customHotelSearching: 'กำลังค้นหาตำแหน่ง…',
      customHotelApprox: '※ ไม่พบตำแหน่งที่พัก จึงคำนวณจากใจกลางโซล (เมียงดง) ใส่ที่อยู่ให้ชัดหรือใช้หมุดแผนที่จะแม่นขึ้น',
      needCustomHotel: 'กรุณาพิมพ์ชื่อที่พักหรือที่อยู่',
      catOther: 'ไฮไลต์โซล',
      approxNote: '※ พิกัดโรงแรมเป็นค่าประมาณและคิดจากระยะเส้นตรงจริง ระยะเดินและถนนจริงอาจต่างเล็กน้อย',
      s2t: '② ที่ต้องไป (Must-go)', s2s: 'สถานที่ที่ต้องอยู่ในแผนแน่นอน เป็นจุดหลักที่ดึงสถานที่ใกล้ๆ มาอยู่วันเดียวกัน',
      s3t: '③ ที่อยากไป (Want-to-go)', s3s: 'จัดกลุ่มตามความใกล้กับจุดหลักเป็น Day 1 · Day 2 … อัตโนมัติ',
      s4t: '④ ที่ต้องกิน (Must-eat)', s4s: 'จัดลงช่องมื้อกลางวัน·เย็นของวันในย่านเดียวกัน ช่องที่ว่างจะแนะนำร้านอร่อยใกล้เส้นทางให้',
      s5t: '⑤ ที่ต้องซื้อ (Must-buy)', s5s: 'บันทึกเป็นเช็กลิสต์ช้อปปิ้ง และเชื่อมกับวันที่ไป Olive Young · เมียงดง · ซองซู',
      addPh: 'พิมพ์เอง (เช่น คาเฟ่ใกล้โรงแรม)', add: '+ เพิ่ม', remove: 'ลบ',
      customNote: 'สถานที่ที่พิมพ์เองไม่มีพิกัด จึงไม่นำไปคำนวณเส้นทาง และจะรวมไว้ด้านล่างพร้อมลิงก์ค้นหา',
      build: '✨ สร้างแผนเที่ยว', reset: 'ล้างค่า', share: 'คัดลอกลิงก์แชร์',
      shared: 'คัดลอกลิงก์แชร์แล้ว!', shareFail: 'คัดลอกลิงก์ไม่สำเร็จ',
      needHotel: 'กรุณาเลือกโรงแรมก่อน', resetDone: 'ล้างค่าแล้ว', restored: 'โหลดแผนจากลิงก์แชร์แล้ว',
      previewTitle: 'แผนเที่ยวของคุณจะแสดงที่นี่',
      previewBody: 'เลือกโรงแรม · ที่ต้องไป · ที่อยากไป · ที่อยากกิน · ที่อยากซื้อ แล้วกด “สร้างแผนเที่ยว”',
      summary: 'รวม {d} วัน · สถานที่ {s} แห่ง · ที่กิน {e} แห่ง',
      dayN: 'Day {n}',
      airIn: 'สนามบินอินชอน → {hotel}', airOut: '{hotel} → สนามบินอินชอน',
      limoNearest: 'ป้ายรถบัสสนามบินที่ใกล้ที่สุด', walk: 'เดินประมาณ {m} นาที', fare: 'เที่ยวละ ₩{f}', total: 'รวม {n} คน ₩{t}',
      vsBus: 'รถบัสสนามบิน', vsTaxi: 'แท็กซี่ k.ride', vsTitle: 'รถบัสสนามบิน vs แท็กซี่ k.ride',
      taxiEst: 'ประมาณ ₩{lo}–{hi} · ถึงหน้าประตู', taxiKm: 'ประมาณ {km} กม. · ประมาณเที่ยวเดียว',
      verdictBus: 'รถบัสสนามบินคุ้มกว่า', verdictTaxi: 'แท็กซี่ k.ride คุ้มกว่า', verdictArex: 'รถไฟด่วน AREX คุ้มกว่า',
      arexLine: 'AREX รถไฟด่วน · เดินจากสถานีโซล {m} นาที · เที่ยวละ ₩13,000 · 43 นาทีไม่จอด',
      vsNote: '※ เป็นค่าประมาณจากระยะเส้นตรง การจราจรจริง ค่าโดยสารที่แน่นอน และการเรียกรถ ดูใน KakaoMap / k.ride',
      kioskTip: 'ซื้อตั๋วที่ตู้ขายตั๋วหรือเคาน์เตอร์ชั้น 1 (1F) ด้วยบัตรต่างประเทศหรือเงินสดได้เลย',
      openMap: 'Naver Map →',
      straight: 'เส้นตรง {km}', fromPrev: 'จากจุดก่อนหน้า เส้นตรง {km}',
      lunch: 'มื้อกลางวัน', dinner: 'มื้อเย็น', mustEat: 'ร้านที่ต้องกิน', autoEat: 'แนะนำใกล้เส้นทาง',
      dayStops: '{n} แห่ง · ระยะเส้นตรงรวมประมาณ {km}', anchor: 'จุดหลัก',
      dayTime: 'รวมประมาณ {t} · {n} แห่ง (รวมเดินทาง)',
      optionalTitle: 'สถานที่สำรองหากมีเวลา (ตัวเลือก · เพิ่มเติม)',
      optionalSub: 'สถานที่ที่เกินงบเวลาของแต่ละวัน (เวลาเที่ยว + เดินทาง) จึงพับเก็บไว้ ไว้ — ถ้าจะใส่ในแผนจริง ลดจำนวนสถานที่ต่อวันหรือเพิ่มจำนวนวันได้',
      extraMust: 'ที่ต้องไป', extraEat: 'ที่ต้องกิน',
      freeDay: 'วันว่าง · รอบโรงแรม', freeDayD: 'ไม่มีสถานที่เหลือให้จัดแล้ว — แนะนำเป็นวันสบายๆ รอบโรงแรม ช้อปปิ้งหรือคาเฟ่ได้ตามใจ',
      day1Note: 'วันถึงเกาหลี — จัดเฉพาะช่วงบ่ายแบบเบาๆ', lastNote: 'วันกลับ — ควรถึงสนามบินก่อนเที่ยวบินระหว่างประเทศออก 3 ชั่วโมง',
      outTip: 'เก็บกระเป๋าที่โรงแรมแล้วไปป้ายที่แนะนำ (หรือ AREX ที่สถานีโซล)',
      shopDay: 'ช้อปวันนี้', shopLink: 'เช็กลิสต์ที่เชื่อมกับวัน Olive Young · เมียงดง · ซองซู',
      preorder: 'เดินดูอย่างเดียว แล้วพรีออเดอร์ออนไลน์ → ส่งถึงโรงแรม!', preorderBtn: 'พรีออเดอร์ที่ iamregent →',
      customTitle: 'สถานที่ที่พิมพ์เอง (ไม่มีพิกัด)', customSearch: 'ค้นหาใน Naver Map →',
      noStops: 'ยังไม่ได้เลือกสถานที่ — จึงเสนอเส้นทางรอบโรงแรมให้ก่อน',
      mustGo: 'ที่ต้องไป', wantGo: 'ที่อยากไป', eatLbl: 'ที่กิน',
      airportDay1: 'ถึงเกาหลี', depDay: 'วันกลับ',
      placeSearch: 'ค้นหาใน Naver Map →',
      tlStay: 'อยู่ {t}', tlEst: '(โดยประมาณ)', tlT: 'ประมาณ {n} นาที', tlWalkT: 'เดินประมาณ {n} นาที',
      tlOrTaxi: 'หรือ 🚕 ประมาณ {n} นาที · {km} กม.', tlFromHotel: 'จากโรงแรม', tlFromPrev: 'จากจุดก่อนหน้า',
      tlStartHint: 'เริ่ม {hm}', tlSubway: 'รถไฟ · รถบัส', tlTaxi: 'แท็กซี่',
      tlNote: '※ เวลาเดินทางเป็นค่าประมาณจากระยะเส้นตรง คิดด้วยความเร็วเฉลี่ยในเมืองโซลและเวลาเดิน·รอเพิ่ม — ไม่ใช่การจราจรหรือตารางเดินรถจริง'
    }
  };

  // ---------------- static data ----------------
  var HOTELS = [
    { id: 'ibis', name: { ko: '이비스 앰배서더 서울 명동', en: 'ibis Ambassador Seoul Myeongdong', th: 'อิบิส แอมบาสเดอร์ โซล เมียงดง' }, area: { ko: '명동', en: 'Myeongdong', th: 'เมียงดง' }, addr: '서울 중구 명동길 78', lat: 37.5635, lng: 126.9850 },
    { id: 'lotte', name: { ko: '롯데호텔 서울', en: 'Lotte Hotel Seoul', th: 'โรงแรมลอตเต้ โซล' }, area: { ko: '소공동', en: 'Sogong-dong', th: 'โซกงดง' }, addr: '서울 중구 소공로 30', lat: 37.5652, lng: 126.9810 },
    { id: 'solaria', name: { ko: '솔라리아 니시테츠 호텔 서울 명동', en: 'Solaria Nishitetsu Hotel Seoul Myeongdong', th: 'โรงแรมโซลาเรีย นิชิเท็ตสึ โซล เมียงดง' }, area: { ko: '명동', en: 'Myeongdong', th: 'เมียงดง' }, addr: '서울 중구 명동8길 27', lat: 37.5648, lng: 126.9865 },
    { id: 'nine2', name: { ko: '나인트리 프리미어 호텔 명동 II', en: 'Nine Tree Premier Hotel Myeongdong II', th: 'โรงแรมไนน์ทรี พรีเมียร์ เมียงดง II' }, area: { ko: '명동', en: 'Myeongdong', th: 'เมียงดง' }, addr: '서울 중구 마른내로 28', lat: 37.5620, lng: 126.9865 },
    { id: 'skypark', name: { ko: '호텔 스카이파크 명동 I', en: 'Hotel Skypark Myeongdong I', th: 'โรงแรมสกายพาร์ค เมียงดง I' }, area: { ko: '명동', en: 'Myeongdong', th: 'เมียงดง' }, addr: '서울 중구 명동8길 15', lat: 37.5628, lng: 126.9852 },
    { id: 'royal', name: { ko: '로얄호텔 서울', en: 'Royal Hotel Seoul', th: 'โรงแรมรอยัล โซล' }, area: { ko: '명동', en: 'Myeongdong', th: 'เมียงดง' }, addr: '서울 중구 명동길 61', lat: 37.5632, lng: 126.9808 },
    { id: 'skypark_ddm', name: { ko: '호텔 스카이파크 동대문 I', en: 'Hotel Skypark Dongdaemun I', th: 'โรงแรมสกายพาร์ค ทงแดมุน I' }, area: { ko: '동대문', en: 'Dongdaemun', th: 'ทงแดมุน' }, addr: '서울 중구 퇴계로 335', lat: 37.5682, lng: 127.0092 },
    { id: 'shilla', name: { ko: '호텔 신라 서울', en: 'Hotel Shilla Seoul', th: 'โรงแรมชิลลา โซล' }, area: { ko: '장충동', en: 'Jangchung-dong', th: 'ชังชุงดง' }, addr: '서울 중구 동호로 249', lat: 37.5556, lng: 127.0056 },
    { id: 'hyatt', name: { ko: '그랜드 하얏트 서울', en: 'Grand Hyatt Seoul', th: 'แกรนด์ ไฮแอท โซล' }, area: { ko: '남산', en: 'Namsan', th: 'นัมซาน' }, addr: '서울 용산구 소월로 322', lat: 37.5404, lng: 126.9972 },
    { id: 'conrad', name: { ko: '콘래드 서울', en: 'Conrad Seoul', th: 'คอนราด โซล' }, area: { ko: '여의도', en: 'Yeouido', th: 'ยออีโด' }, addr: '서울 영등포구 국제금융로 10', lat: 37.5256, lng: 126.9268 },
    { id: 'novotel', name: { ko: '노보텔 앰배서더 서울 강남', en: 'Novotel Ambassador Seoul Gangnam', th: 'โนโวเทล แอมบาสเดอร์ โซล คังนัม' }, area: { ko: '강남', en: 'Gangnam', th: 'คังนัม' }, addr: '서울 강남구 봉은사로 130', lat: 37.4982, lng: 127.0276 }
  ];

  /* 공항리무진 주요 정류장 좌표 (2026-12 기준 노선 안내의 대표 정류장 · 직선거리 비교용) */
  var LIMO_STOPS = [
    { no: '6015', fare: 17000, name: { ko: '명동역', en: 'Myeongdong Stn', th: 'สถานีเมียงดง' }, lat: 37.5605, lng: 126.9862 },
    { no: '6015', fare: 17000, name: { ko: '롯데호텔·이비스 명동', en: 'Lotte / ibis Myeongdong', th: 'ล็อตเต้·อิบิส เมียงดง' }, lat: 37.5646, lng: 126.9820 },
    { no: '6015', fare: 17000, name: { ko: '을지로입구', en: 'Euljiro 1-ga', th: 'อึลจีโรอิบกู' }, lat: 37.5660, lng: 126.9827 },
    { no: '6015', fare: 17000, name: { ko: '남대문시장', en: 'Namdaemun Market', th: 'ตลาดนัมแดมุน' }, lat: 37.5590, lng: 126.9775 },
    { no: '6015', fare: 17000, name: { ko: '공덕역', en: 'Gongdeok Stn', th: 'สถานีคงดอก' }, lat: 37.5442, lng: 126.9515 },
    { no: '6015', fare: 17000, name: { ko: '마포역', en: 'Mapo Stn', th: 'สถานีมาโพ' }, lat: 37.5395, lng: 126.9460 },
    { no: '6002', fare: 17000, name: { ko: '홍대입구역', en: 'Hongik Univ. Stn', th: 'สถานีฮงอิก ยูนิเวอร์ซิตี' }, lat: 37.5573, lng: 126.9237 },
    { no: '6002', fare: 17000, name: { ko: '신촌역', en: 'Sinchon Stn', th: 'สถานีชินชอน' }, lat: 37.5551, lng: 126.9367 },
    { no: '6002', fare: 17000, name: { ko: '광화문', en: 'Gwanghwamun', th: 'ควังฮามุน' }, lat: 37.5716, lng: 126.9760 },
    { no: '6002', fare: 17000, name: { ko: '종로3가', en: 'Jongno 3-ga', th: 'จงโนซัมกา' }, lat: 37.5713, lng: 126.9920 },
    { no: '6002', fare: 17000, name: { ko: '동대문역', en: 'Dongdaemun Stn', th: 'สถานีทงแดมุน' }, lat: 37.5713, lng: 127.0098 },
    { no: '6002', fare: 17000, name: { ko: '충정로역', en: 'Chungjeongno Stn', th: 'สถานีชุงจองโน' }, lat: 37.5595, lng: 126.9635 },
    { no: '6002', fare: 17000, name: { ko: '합정역', en: 'Hapjeong Stn', th: 'สถานีฮับจอง' }, lat: 37.5496, lng: 126.9137 },
    { no: '6002', fare: 17000, name: { ko: '청량리역', en: 'Cheongnyangni Stn', th: 'สถานีชองยังนี' }, lat: 37.5802, lng: 127.0469 },
    { no: '6009', fare: 17000, name: { ko: '강남역', en: 'Gangnam Stn', th: 'สถานีคังนัม' }, lat: 37.4979, lng: 127.0276 },
    { no: '6009', fare: 17000, name: { ko: '신논현역', en: 'Sinnonhyeon Stn', th: 'สถานีชินนนฮยอน' }, lat: 37.5045, lng: 127.0240 },
    { no: '6009', fare: 17000, name: { ko: '논현역', en: 'Nonhyeon Stn', th: 'สถานีนนฮยอน' }, lat: 37.5113, lng: 127.0219 },
    { no: '6009', fare: 17000, name: { ko: '신사역', en: 'Sinsa Stn', th: 'สถานีชินซา' }, lat: 37.5164, lng: 127.0203 },
    { no: '6009', fare: 17000, name: { ko: '양재역', en: 'Yangjae Stn', th: 'สถานียังแจ' }, lat: 37.4844, lng: 127.0343 },
    { no: '6009', fare: 17000, name: { ko: '도곡역', en: 'Dogok Stn', th: 'สถานีโดกก' }, lat: 37.4908, lng: 127.0552 },
    { no: '6009', fare: 17000, name: { ko: '학여울역', en: 'Hangnyeoul Stn', th: 'สถานีฮังนยออุล' }, lat: 37.4966, lng: 127.0696 },
    { no: '6701', fare: 18000, name: { ko: '광화문(코리아나호텔)', en: 'Gwanghwamun (Koreana Hotel)', th: 'ควังฮามุน (โรงแรมโคเรียนา)' }, lat: 37.5713, lng: 126.9762 },
    { no: '6701', fare: 18000, name: { ko: '시청(더플라자)', en: 'City Hall (The Plaza)', th: 'ซิตี้ฮอลล์ (เดอะพลาซ่า)' }, lat: 37.5653, lng: 126.9778 },
    { no: '6701', fare: 18000, name: { ko: '을지로입구', en: 'Euljiro 1-ga', th: 'อึลจีโรอิบกู' }, lat: 37.5660, lng: 126.9827 },
    { no: '6701', fare: 18000, name: { ko: '명동(해운센터)', en: 'Myeongdong (Haeun Center)', th: 'เมียงดง (แฮอุนเซ็นเตอร์)' }, lat: 37.5636, lng: 126.9838 },
    { no: '6701', fare: 18000, name: { ko: '공덕역', en: 'Gongdeok Stn', th: 'สถานีคงดอก' }, lat: 37.5442, lng: 126.9515 },
    { no: '6701', fare: 18000, name: { ko: '마포역', en: 'Mapo Stn', th: 'สถานีมาโพ' }, lat: 37.5395, lng: 126.9460 }
  ];
  var AREX_STOP = { no: 'AREX', fare: 13000, name: { ko: '서울역 (AREX 직통열차)', en: 'Seoul Station (AREX Express)', th: 'สถานีโซล (AREX ด่วน)' }, lat: 37.5547, lng: 126.9707 };

  var EATS = [
    { id: 'kyoja', slot: 'lunch', name: { ko: '명동교자 본점', en: 'Myeongdong Kyoja (Main)', th: 'มยองดงเกียวจา (สาขาหลัก)' }, area: { ko: '명동', en: 'Myeongdong', th: 'เมียงดง' }, lat: 37.561182, lng: 126.986097 },
    { id: 'yujeong', slot: 'both', name: { ko: '유정식당', en: 'Yujeong Restaurant', th: 'ยูจองซิกดัง' }, area: { ko: '논현·학동', en: 'Nonhyeon·Hakdong', th: 'นนฮยอน·ฮักดง' }, lat: 37.518366, lng: 127.028067 },
    { id: 'mindari', slot: 'both', name: { ko: '능동미나리 성수', en: 'Neungdong Minari Seongsu', th: 'นึงดงมินารี ซองซู' }, area: { ko: '성수', en: 'Seongsu', th: 'ซองซู' }, lat: 37.542767, lng: 127.05397 },
    { id: 'gwangjang', slot: 'both', name: { ko: '광장시장 먹자골목', en: 'Gwangjang Market Food Alley', th: 'ซอยอาหาร ควังจัง มาร์เก็ต' }, area: { ko: '종로·광장시장', en: 'Jongno·Gwangjang', th: 'จงโน·ควังจัง' }, lat: 37.5700, lng: 126.9996 },
    { id: 'euljiro', slot: 'dinner', name: { ko: '을지로 노가리골목', en: 'Euljiro Nogari Alley', th: 'ซอยโนการี อึลจีโร' }, area: { ko: '을지로', en: 'Euljiro', th: 'อึลจีโร' }, lat: 37.5662, lng: 126.9908 },
    { id: 'namdaemun', slot: 'lunch', name: { ko: '남대문시장 칼국수 골목', en: 'Namdaemun Market Kalguksu Alley', th: 'ซอยบะหมี่น้ำนัมแดมุน มาร์เก็ต' }, area: { ko: '남대문', en: 'Namdaemun', th: 'นัมแดมุน' }, lat: 37.5590, lng: 126.9775 },
    { id: 'seongsu_cafe', slot: 'lunch', name: { ko: '성수 연무장길 카페·베이커리', en: 'Seongsu Yeonmujang-gil Café & Bakery', th: 'คาเฟ่·เบเกอรี ยอนมูจังกิล ซองซู' }, area: { ko: '성수', en: 'Seongsu', th: 'ซองซู' }, lat: 37.5430, lng: 127.0545 },
    { id: 'hongdae', slot: 'dinner', name: { ko: '홍대 걷고싶은거리 먹자골목', en: 'Hongdae Food Street', th: 'ซอยอาหารฮงแด' }, area: { ko: '홍대', en: 'Hongdae', th: 'ฮงแด' }, lat: 37.5558, lng: 126.9235 }
  ];

  var MUST_BUY = [
    { id: 'b1', tag: 'beauty', t: { ko: 'K-뷰티 스킨케어·선크림 (올리브영)', en: 'K-beauty skincare & sun cream (Olive Young)', th: 'สกินแคร์·กันแดด K-beauty (Olive Young)' } },
    { id: 'b2', tag: 'mart', t: { ko: '라면·과자·간식 (이마트·롯데마트)', en: 'Ramen, snacks & treats (E-mart · Lotte Mart)', th: 'บะหมี่กึ่งสำเร็จรูป·ขนม (อีมาร์ท · ลอตเต้ มาร์ท)' } },
    { id: 'b3', tag: 'street', t: { ko: '명동·성수 편집숍 소품', en: 'Myeongdong & Seongsu select-shop finds', th: 'ของกระจุกกระจิกจากร้านในเมียงดง·ซองซู' } },
    { id: 'b4', tag: 'mart', t: { ko: '홍삼·건강식품 (약국·마트)', en: 'Red ginseng & health foods (pharmacy · mart)', th: 'โสมแดง·อาหารเสริม (ร้านขายยา · มาร์ท)' } },
    { id: 'b5', tag: 'street', t: { ko: '한국 한정 굿즈·캐릭터', en: 'Korea-limited goods & characters', th: 'สินค้าลิมิเต็ดเกาหลี·ตัวการ์ตูน' } }
  ];
  var BUY_BY_ID = {}; MUST_BUY.forEach(function (b) { BUY_BY_ID[b.id] = b; });
  var EAT_BY_ID = {}; EATS.forEach(function (e) { EAT_BY_ID[e.id] = e; });
  var HOTEL_BY_ID = {}; HOTELS.forEach(function (x) { HOTEL_BY_ID[x.id] = x; });

  // ---------------- state ----------------
  var state = { hotel: '', party: '2', time: 'day', days: 4, daysCustom: false, hotelCustom: { name: '', addr: '', lat: null, lng: null, geo: '' }, must: [], want: [], eat: [], buy: [], cm: [], cw: [], ce: [] };
  var plan = null;

  function normHC(hc) {
    hc = (hc && typeof hc === 'object') ? hc : {};
    var lat = (typeof hc.lat === 'number' && isFinite(hc.lat)) ? hc.lat : ((hc.lat !== null && hc.lat !== undefined && hc.lat !== '' && isFinite(+hc.lat)) ? +hc.lat : null);
    var lng = (typeof hc.lng === 'number' && isFinite(hc.lng)) ? hc.lng : ((hc.lng !== null && hc.lng !== undefined && hc.lng !== '' && isFinite(+hc.lng)) ? +hc.lng : null);
    return { name: String(hc.name || '').slice(0, 60), addr: String(hc.addr || '').slice(0, 90), lat: lat, lng: lng, geo: String(hc.geo || '') };
  }
  function normState() {
    ['must', 'want', 'eat', 'buy', 'cm', 'cw', 'ce'].forEach(function (k) { if (!Array.isArray(state[k])) state[k] = []; });
    state.days = Math.max(2, Math.min(15, +state.days || 4));
    state.daysCustom = !!state.daysCustom;
    state.hotelCustom = normHC(state.hotelCustom);
  }

  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify({ s: state, has: !!plan })); } catch (e) {} }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY); if (!raw) return;
      var o = JSON.parse(raw); if (o && o.s) { ['must', 'want', 'eat', 'buy', 'cm', 'cw', 'ce'].forEach(function (k) { if (!Array.isArray(o.s[k])) o.s[k] = []; }); state = Object.assign(state, o.s); normState(); }
    } catch (e) {}
  }

  // ---------------- geo ----------------
  function distM(a, b) {
    var R = 6371000, r = Math.PI / 180;
    var dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function centroid(list) {
    if (!list || !list.length) return { lat: 0, lng: 0 };
    var s = { lat: 0, lng: 0 }; list.forEach(function (p) { s.lat += p.lat; s.lng += p.lng; });
    return { lat: s.lat / list.length, lng: s.lng / list.length };
  }
  function fmtKm(m) {
    if (!isFinite(m)) return '0m';
    if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + 'm';
    return (m / 1000).toFixed(1) + 'km';
  }
  /* [2026-12-29] 네이버 지도 1순위 — 검색은 map.naver.com, 길찾기는 대중교통(/p/directions/.../-/transit) */
  function kakaoSearch(name) { return 'https://map.naver.com/p/search/' + encodeURIComponent(name); }
  function kakaoTo(name, lat, lng) { return 'https://map.naver.com/p/directions/126.4505,37.4497,' + encodeURIComponent('인천공항 T1') + '/' + lng + ',' + lat + ',' + encodeURIComponent(name) + '/-/transit'; }
  function kakaoFromTo(fn, flat, flng, tn, tlat, tlng) { return 'https://map.naver.com/p/directions/' + flng + ',' + flat + ',' + encodeURIComponent(fn) + '/' + tlng + ',' + tlat + ',' + encodeURIComponent(tn) + '/-/transit'; }

  function customHotelName() {
    var hc = state.hotelCustom || {};
    return { name: String(hc.name || '').replace(/\s+/g, ' ').trim(), addr: String(hc.addr || '').replace(/\s+/g, ' ').trim() };
  }
  var CUSTOM_HOTEL_FALLBACK = { lat: 37.5635, lng: 126.9850 }; /* 서울 중심(명동) — 주소를 찾지 못했을 때만 */
  function resolveHotel() {
    if (state.hotel === '__custom') {
      var ch = customHotelName();
      if (!ch.name && !ch.addr) return null;
      var disp = ch.name || ch.addr;
      var hc = normHC(state.hotelCustom);
      var lat = hc.lat, lng = hc.lng, approx = false, src = 'geo';
      if (lat === null || lng === null) {
        var ikm0 = w.IamregentKakaoMap && w.IamregentKakaoMap.getInstance && w.IamregentKakaoMap.getInstance();
        if (ikm0 && ikm0.selPin) { lat = ikm0.selPin.lat; lng = ikm0.selPin.lng; src = 'pin'; }
        else { lat = CUSTOM_HOTEL_FALLBACK.lat; lng = CUSTOM_HOTEL_FALLBACK.lng; approx = true; src = 'center'; }
      }
      var areaTxt = ch.addr || T('customHotelTitle');
      return { id: '__custom', custom: true, approx: approx, geoFrom: src, name: { ko: disp, en: disp, th: disp }, area: { ko: areaTxt, en: areaTxt, th: areaTxt }, addr: ch.addr || (Number(lat).toFixed(5) + ', ' + Number(lng).toFixed(5)), lat: lat, lng: lng };
    }
    if (state.hotel === '__pin') {
      var ikm = w.IamregentKakaoMap && w.IamregentKakaoMap.getInstance && w.IamregentKakaoMap.getInstance();
      if (ikm && ikm.selPin) {
        var p = ikm.selPin;
        return { id: '__pin', name: { ko: '지도에 찍은 핀', en: 'Map pin', th: 'หมุดบนแผนที่' }, area: { ko: '선택 위치', en: 'Selected spot', th: 'ตำแหน่งที่เลือก' }, addr: (p.addr || (Number(p.lat).toFixed(5) + ', ' + Number(p.lng).toFixed(5))), lat: p.lat, lng: p.lng };
      }
      return null;
    }
    return HOTEL_BY_ID[state.hotel] || null;
  }

  // ---------------- custom hotel geocode (Kakao services 지연 로드 — 실패해도 조용히 폴백) ----------------
  function geocodeCustom(qAddr, qName, cb) {
    if (!qAddr && !qName) { cb(null); return; }
    var done = false;
    function fin(lat, lng) {
      if (done) return; done = true;
      if (lat !== null && lat !== undefined && lng !== null && lng !== undefined && isFinite(+lat) && isFinite(+lng)) cb({ lat: +lat, lng: +lng });
      else cb(null);
    }
    setTimeout(function () { fin(null); }, 9000);
    function run(Svc) {
      if (done) return;
      if (!Svc) { fin(null); return; }
      var placed = false;
      function keyword(q) {
        if (!Svc.Places) { fin(null); return; }
        try {
          var ps = new Svc.Places();
          ps.keywordSearch(q, function (r, st) {
            if (placed) return; placed = true;
            if (st === Svc.Status.OK && r && r.length) fin(r[0].y, r[0].x); else fin(null);
          });
        } catch (e) { if (!placed) { placed = true; fin(null); } }
      }
      try {
        if (Svc.Geocoder && qAddr) {
          var gc = new Svc.Geocoder();
          gc.addressSearch(qAddr, function (res, status) {
            if (placed) return; placed = true;
            if (status === Svc.Status.OK && res && res.length) fin(res[0].y, res[0].x); else keyword(qAddr);
          });
        } else keyword(qName || qAddr);
      } catch (e2) { if (!placed) { placed = true; fin(null); } }
    }
    var K = w.kakao, Svc0 = K && K.maps && K.maps.services && K.maps.services.Geocoder ? K.maps.services : null;
    if (Svc0) { run(Svc0); return; }
    if (w.IamregentTripGeo && w.IamregentTripGeo.load) {
      w.IamregentTripGeo.load().then(function (Svc) { run(Svc); }).catch(function () { fin(null); });
    } else { fin(null); }
  }

  // ---------------- clustering ----------------
  /* [2026-12-31] 선택한 장소의 휴장·마감·주의 경고 — 핫플 카드 배지(IA_SPOT_META)를 플래너에도 그대로 표시 */
  function spotWarnText(id) {
    var Lg = L(), out = [];
    try {
      var M = w.IA_SPOT_META && w.IA_SPOT_META[id];
      if (M && M.badges) M.badges.forEach(function (b) { if (b && b.tone === 'warn' && b.t) out.push(hl(b.t)); });
    } catch (e) {}
    if (id === 'gyeongbok') out.push(Lg === 'en' ? 'Last entry 16:00 (winter)' : (Lg === 'th' ? 'เข้าสุดท้าย 16:00 (ฤดูหนาว)' : '최종입장 16:00 (겨울)'));
    return out.join(' · ');
  }
  function nodeFromSpot(s, must) {
    return { id: s.id, cat: s.cat, must: !!must, name: s.name, area: s.area, addr: s.addr, lat: s.lat, lng: s.lng, durMin: +s.durMin || 0, actType: s.actType || '', meal: s.meal || '', kakaoToUrl: s.kakaoToUrl || kakaoTo(s.name.ko, s.lat, s.lng), kakaoUrl: s.kakaoUrl || kakaoSearch(s.name.ko), naverUrl: s.naverUrl || '', googleUrl: s.googleUrl || '', warn: spotWarnText(s.id) };
  }

  function clusterNodes(nodes, hotel, maxClusters) {
    if (!nodes.length) return [];
    var clusters = [];
    nodes.filter(function (n) { return n.must; }).forEach(function (n) { clusters.push([n]); });
    var seed = null;
    if (!clusters.length) {
      seed = nodes.slice().sort(function (a, b) { return distM(hotel, a) - distM(hotel, b); })[0];
      clusters.push([seed]);
    }
    /* [2026-12-31] seed 로 뽑힌 가장 가까운 곳이 rest 에도 들어가 같은 장소가 두 번 배치되던 중복 수정 */
    var rest = nodes.filter(function (n) { return !n.must && n !== seed; });
    rest.forEach(function (n) {
      var best = -1, bd = Infinity;
      clusters.forEach(function (c, i) {
        var dm = Infinity; c.forEach(function (m) { var v = distM(m, n); if (v < dm) dm = v; });
        if (dm < bd) { bd = dm; best = i; }
      });
      if (bd <= 4200 || clusters.length >= maxClusters) clusters[best].push(n);
      else clusters.push([n]);
    });
    while (clusters.length > maxClusters) {
      var bi = 0, bj = 1, bd2 = Infinity;
      for (var i = 0; i < clusters.length; i++) for (var j = i + 1; j < clusters.length; j++) {
        var dd = distM(centroid(clusters[i]), centroid(clusters[j]));
        if (dd < bd2) { bd2 = dd; bi = i; bj = j; }
      }
      clusters[bi] = clusters[bi].concat(clusters[bj]);
      clusters.splice(bj, 1);
    }
    /* [2026-12-31] 날짜 균등 분배 — 4박3일·6곳에서 Day 3 이 통째로 비던 버그 수정.
       기존: 큰 덩어리(4곳 이상)만 쪼갬 → 6곳이 2덩어리로 남아 3일째가 0곳.
       수정: 클러스터가 목표 일수(maxClusters)에 닿을 때까지 가장 큰 덩어리를 절반으로 계속 나눈다 (2곳 이상이면 분할). */
    while (clusters.length < maxClusters) {
      var bigI = -1, bigN = 1;
      clusters.forEach(function (c, k) { if (c.length > bigN) { bigN = c.length; bigI = k; } });
      if (bigI < 0) break;
      var c0 = clusters[bigI], cen = centroid(c0);
      var srt = c0.slice().sort(function (a, b) { return distM(cen, b) - distM(cen, a); });
      var half = Math.ceil(srt.length / 2);
      clusters[bigI] = srt.slice(0, half);
      clusters.push(srt.slice(half));
    }
    /* [2026-12-31] 크기 균형 — 가장 큰 덩어리와 가장 작은 덩어리의 차이가 2 이상이면, 큰 쪽에서 작은 쪽 중심에 가장 가까운 곳 하나를 옮긴다 (6곳·3일 → 2/2/2) */
    var guard = 0;
    while (clusters.length > 1 && guard++ < 20) {
      var maxI = 0, minI = 0;
      clusters.forEach(function (c, k) { if (c.length > clusters[maxI].length) maxI = k; if (c.length < clusters[minI].length) minI = k; });
      if (clusters[maxI].length - clusters[minI].length < 2) break;
      var tgt = centroid(clusters[minI]);
      var pick = 0, pd = Infinity;
      clusters[maxI].forEach(function (n, k) { var dd = distM(tgt, n); if (dd < pd) { pd = dd; pick = k; } });
      clusters[minI].push(clusters[maxI].splice(pick, 1)[0]);
    }
    return clusters;
  }

  function orderStops(cl, start) {
    var left = cl.slice(), cur = { lat: start.lat, lng: start.lng }, out = [];
    while (left.length) {
      var bi = 0, bd = Infinity;
      left.forEach(function (n, i) { var dd = distM(cur, n); if (dd < bd) { bd = dd; bi = i; } });
      var n = left.splice(bi, 1)[0];
      var copy = {}; for (var k in n) if (Object.prototype.hasOwnProperty.call(n, k)) copy[k] = n[k];
      copy.fromPrevM = bd;
      out.push(copy);
      cur = n;
    }
    return out;
  }

  function dayCenter(day, hotel) {
    if (!day.stops || !day.stops.length) return { lat: hotel.lat, lng: hotel.lng };
    return centroid(day.stops);
  }

  /* [2026-12-30 #51841 #51860] 현실 시간 예산 helper — 추천 체류시간(durMin) + 이동 추정 */
  function estTransitMin(m) {
    if (!isFinite(m)) return 0;
    var km = m / 1000;
    if (km <= 1.2) return Math.max(4, Math.round(km * 12));
    return Math.min(95, Math.round(5 + km * 3.1));
  }
  function durOfNode(n) {
    var d = +n.durMin; if (d > 0) return d;
    var fb = { bts: 45, cafe: 60, beauty: 45, food: 60, experience: 90, family: 120, kdrama: 30, nightlife: 120, fortune: 60, other: 45 };
    return fb[n.cat] || 45;
  }
  /* Day 1(도착일): 주간 06–22 → 최대 3~4곳 · 5시간 이내 / 심야 22–06 → 최대 1~2곳 · 2.5시간 이내
     일반일(Day 2+): 체류+이동 합쳐 하루 7.5시간 이내 · 최대 6곳 */
  function dayBudget(day, night) {
    if (day.isFirst) return night ? { budget: 150, maxStops: 2 } : { budget: 300, maxStops: 4 };
    return { budget: 450, maxStops: 6 };
  }
  function fmtDurTotal(m) {
    m = Math.max(0, Math.round(m || 0));
    var hh = Math.floor(m / 60), mm = m % 60, Lg = L();
    if (Lg === 'en') { if (hh <= 0) return mm + ' min'; return hh + ' hr' + (mm ? ' ' + mm + ' min' : ''); }
    if (Lg === 'th') { if (hh <= 0) return mm + ' นาที'; return hh + ' ชม.' + (mm ? ' ' + mm + ' นาที' : ''); }
    if (hh <= 0) return mm + '분';
    return hh + '시간' + (mm ? ' ' + mm + '분' : '');
  }
  /* ============================================================
     [2027-01-01 #56086 #56091] 일정 타임라인 + 이동 시간(분) — 서울 도심 휴리스틱
     · 좌표 기반 직선거리(haversine, distM) → 도로 우회 계수 1.28배
     · 대중교통: 도보+대기 15분 + 도로거리/26km/h · 택시: 도로거리/17km/h + 호출 3분 · 도보(≤800m): 도로거리/4.5km/h
     · 전부 "예상" 라벨 — 실시간 교통·배차·시간표 아님 (기존 일자 배분·예산 계산은 그대로 유지)
     ============================================================ */
  function tlPad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtHM(min) { min = ((Math.round(min) % 1440) + 1440) % 1440; return tlPad2(Math.floor(min / 60)) + ':' + tlPad2(min % 60); }
  function tlRoadKm(m) { return Math.max(0, +m || 0) / 1000 * 1.28; }
  function tlWalkMin(m) { return Math.max(2, Math.round(tlRoadKm(m) * 1000 / 75)); }
  function tlTaxiMin(m) { return Math.max(4, Math.round(tlRoadKm(m) / 17 * 60 + 3)); }
  function tlTransitMin(m) { return Math.max(8, Math.round(15 + tlRoadKm(m) / 26 * 60)); }
  function tlHeuristics(m) {
    m = Math.max(0, +m || 0);
    return { m: m, km: (Math.round(m / 100) / 10).toFixed(1), walk: tlWalkMin(m), taxi: tlTaxiMin(m), transit: tlTransitMin(m) };
  }
  /* Day 1(도착일) 14:00 시작 · 심야 도착 20:30 시작 · 나머지 날 10:00 시작 (예상) */
  function dayStartMin(day, night) { if (day && day.isFirst) return night ? 1230 : 840; return 600; }
  function tlTimes(day, night) {
    var t = dayStartMin(day, night), start = t, rows = [];
    (day.stops || []).forEach(function (s) {
      var tr = (s.fromPrevM <= 800) ? tlWalkMin(s.fromPrevM) : tlTransitMin(s.fromPrevM), a = t + tr, d = (+s.durMin > 0 ? +s.durMin : durOfNode(s)), e = a + d;
      rows.push({ a: a, e: e, tr: tr, d: d }); t = e;
    });
    return { start: start, end: t, total: t - start, rows: rows };
  }
  function tlMoveHTML(m, isFirstStop) {
    var hv = tlHeuristics(m), walk = hv.m <= 800;
    var main = walk ? ('🚶 ' + tf(T('tlWalkT'), { n: hv.walk })) : ('🚇 ' + tf(T('tlT'), { n: hv.transit }));
    var alt = hv.m > 500 ? tf(T('tlOrTaxi'), { n: hv.taxi, km: hv.km }) : '';
    return '<div class="pl-tmove" data-pl-move="1" data-pl-m="' + Math.round(hv.m) + '" data-pl-transit="' + hv.transit + '" data-pl-taxi="' + hv.taxi + '" data-pl-walk="' + hv.walk + '">' +
      '<span class="pl-tmove-lbl">' + h(isFirstStop ? T('tlFromHotel') : T('tlFromPrev')) + '</span>' +
      '<span class="pl-tmove-pill"><b>' + h(main) + '</b><small>' + h(T('tlEst')) + '</small></span>' +
      (alt ? '<span class="pl-tmove-alt">' + h(alt) + '</span>' : '') + '</div>';
  }
  function fmtSpotDur(m) {
    m = +m || 0; if (!m) return '';
    var Lg = L();
    if (Lg === 'en') { if (m < 60) return '~' + m + ' min'; return '~' + String(Math.round((m / 60) * 10) / 10).replace(/\.0$/, '') + ' hr'; }
    if (Lg === 'th') { if (m < 60) return '~' + m + ' นาที'; return '~' + String(Math.round((m / 60) * 10) / 10).replace(/\.0$/, '') + ' ชม.'; }
    if (m < 60) return '약 ' + m + '분';
    return '약 ' + String(Math.round((m / 60) * 10) / 10).replace(/\.0$/, '') + '시간';
  }
  var P_ACT = {
    photo: { ico: '📸', label: { ko: '포토스팟', en: 'Photo spot', th: 'จุดถ่ายรูป' } },
    activity: { ico: '🎭', label: { ko: '체험·액티비티', en: 'Activity', th: 'กิจกรรม' } },
    shopping: { ico: '🛍️', label: { ko: '쇼핑', en: 'Shopping', th: 'ช้อปปิ้ง' } },
    cafe: { ico: '☕', label: { ko: '카페', en: 'Café', th: 'คาเฟ่' } },
    food: { ico: '🍽️', label: { ko: '식사', en: 'Meal', th: 'มื้ออาหาร' } },
    club: { ico: '🎧', label: { ko: '클럽', en: 'Club', th: 'คลับ' } },
    fortune: { ico: '🔮', label: { ko: '방송 권역', en: 'Broadcast area', th: 'พื้นที่รายการ' } }
  };
  var P_MEAL = {
    lunch: { ico: '🍽️', label: { ko: '점심 추천', en: 'Lunch', th: 'มื้อกลางวัน' } },
    dinner: { ico: '🌙', label: { ko: '저녁 추천', en: 'Dinner', th: 'มื้อเย็น' } },
    both: { ico: '🍽️', label: { ko: '점심·저녁 OK', en: 'Lunch · Dinner', th: 'กลางวัน·เย็น' } }
  };
  function plMetaHTML(s) {
    if (!s) return '';
    var Lg = L(), out = [];
    if (s.durMin) out.push('<span class="pl-mbadge pl-mbadge-dur" data-pl-dur="' + s.durMin + '">⏱ ' + h(fmtSpotDur(s.durMin)) + '</span>');
    var a = P_ACT[s.actType];
    if (a) out.push('<span class="pl-mbadge pl-mbadge-act" data-pl-act="' + h(s.actType) + '">' + a.ico + ' ' + h(a.label[Lg] || a.label.ko) + '</span>');
    var m = P_MEAL[s.meal];
    if (m) out.push('<span class="pl-mbadge pl-mbadge-meal" data-pl-mealtype="' + h(s.meal) + '">' + m.ico + ' ' + h(m.label[Lg] || m.label.ko) + '</span>');
    if (s.warn) out.push('<span class="pl-mbadge pl-mbadge-warn" data-pl-warn="1">⚠️ ' + h(s.warn) + '</span>');
    return out.length ? '<div class="pl-badges">' + out.join('') + '</div>' : '';
  }

  // ---------------- airport bus vs k.ride taxi ----------------
  function airportCompare(hotel, party, night) {
    var bus = null, busD = Infinity;
    LIMO_STOPS.forEach(function (st) { var dd = distM(hotel, st); if (dd < busD) { busD = dd; bus = st; } });
    var arexD = distM(hotel, AREX_STOP);
    var walkMin = Math.max(1, Math.round((busD * 1.25) / 75));
    var arexWalk = Math.max(1, Math.round((arexD * 1.25) / 75));
    var airKm = (distM(hotel, ICN) / 1000) * 1.28;
    var taxiLo = Math.min(95000, Math.max(52000, Math.round((airKm * 1050 + 4800) / 1000) * 1000));
    var taxiHi = taxiLo + 14000;
    var verdict = 'bus';
    if (night) verdict = 'taxi';
    else if (party >= 3) verdict = 'taxi';
    else if (busD <= 550) verdict = 'bus';
    else if (arexD <= 1200) verdict = 'arex';
    else verdict = 'bus';
    return {
      bus: { st: bus, d: busD, walkMin: walkMin, fare: bus.fare, total: bus.fare * party },
      arex: { st: AREX_STOP, d: arexD, walkMin: arexWalk, fare: AREX_STOP.fare, total: AREX_STOP.fare * party },
      taxi: { lo: taxiLo, hi: taxiHi, km: airKm },
      verdict: verdict, night: night, party: party
    };
  }

  // ---------------- plan builder ----------------
  function buildPlan() {
    var D = w.IAMREGENT_MAP_DATA || { spots: [] };
    var spots = D.spots || [];
    var hotel = resolveHotel();
    if (!hotel) return null;
    var party = state.party === '4' ? 4 : 2;
    var days = +state.days || 4;
    var night = state.time === 'night';
    var nodes = [];
    spots.forEach(function (s) {
      if (state.must.indexOf(s.id) !== -1) nodes.push(nodeFromSpot(s, true));
      else if (state.want.indexOf(s.id) !== -1) nodes.push(nodeFromSpot(s, false));
    });
    var targetClusters = Math.max(1, days - 1);
    var clusters = clusterNodes(nodes, hotel, targetClusters);
    clusters.forEach(function (c) { c.__cen = centroid(c); c.__hotelD = distM(hotel, c.__cen); });
    // Day 1 = cluster nearest hotel, remaining = nearest-neighbour chain
    var ordered = [];
    if (clusters.length) {
      var firstIdx = 0, bestD = Infinity;
      clusters.forEach(function (c, i) { if (c.__hotelD < bestD) { bestD = c.__hotelD; firstIdx = i; } });
      ordered.push(clusters[firstIdx]);
      var used = [firstIdx];
      while (used.length < clusters.length) {
        var lastEnd = centroid(ordered[ordered.length - 1]);
        var pick = -1, pd = Infinity;
        clusters.forEach(function (c, i) { if (used.indexOf(i) !== -1) return; var dd = distM(lastEnd, c.__cen); if (dd < pd) { pd = dd; pick = i; } });
        if (pick === -1) break;
        ordered.push(clusters[pick]); used.push(pick);
      }
    }
    var planDays = [];
    for (var dn = 1; dn <= days; dn++) {
      planDays.push({ n: dn, stops: [], lunch: null, dinner: null, lunchCovered: false, dinnerCovered: false, timeMin: 0, buys: [], isLast: dn === days, isFirst: dn === 1, emptyDay: true });
    }
    function copyNode(n, prev) {
      var copy = {}; for (var k in n) if (Object.prototype.hasOwnProperty.call(n, k)) copy[k] = n[k];
      copy.fromPrevM = distM(prev, n);
      copy.transitMin = estTransitMin(copy.fromPrevM);
      copy.durMin = durOfNode(n);
      return copy;
    }
    function mealCap(n) { return n.meal || ''; }
    function canMealFit(day, mk) {
      if (!mk) return true;
      if (mk === 'lunch') return !day.lunchCovered;
      if (mk === 'dinner') return !day.dinnerCovered;
      if (mk === 'both') return !(day.lunchCovered && day.dinnerCovered);
      return true;
    }
    function markMeal(day, mk) {
      if (mk === 'lunch') day.lunchCovered = true;
      else if (mk === 'dinner') day.dinnerCovered = true;
      else if (mk === 'both') { if (!day.lunchCovered) day.lunchCovered = true; else day.dinnerCovered = true; }
    }
    /* 하루 시간 예산(체류+이동) 안에서만 담는다 — 넘치면 overflow 로 (버리지 않음) */
    function packDay(day, list) {
      var cap = dayBudget(day, night);
      var kept = [], over = [], t = 0, prev = hotel;
      list.forEach(function (n) {
        var mk = mealCap(n);
        if (!canMealFit(day, mk)) { over.push(n); return; }
        var c = copyNode(n, prev);
        /* [2027-01-02 #59031] Must-go 전일형 스팟(스키장 등 — 체류 300분+)은 빈 Day의 첫 방문지로는 하루 예산(450분)을 넘어도 담는다 */
        var fullDayMust = !kept.length && n.must && c.durMin >= 300 && (c.transitMin + c.durMin <= 720);
        if (kept.length >= cap.maxStops || (t + c.transitMin + c.durMin > cap.budget && !fullDayMust)) { over.push(n); return; }
        kept.push(c); t += c.transitMin + c.durMin; prev = n; markMeal(day, mk);
      });
      day.stops = kept; day.timeMin = t; day.emptyDay = !kept.length;
      return over;
    }
    var overflow = [];
    for (var di = 0; di < days - 1; di++) {
      var day = planDays[di];
      var cl = ordered[di] || [];
      var orderedNodes = cl.length ? orderStops(cl, hotel) : [];
      overflow = overflow.concat(packDay(day, orderedNodes));
    }
    /* 남은 후보를 다른 날의 남는 시간·빈 식사 슬롯에 배정 (가까운 순) */
    for (var fi = 0; fi < days - 1 && overflow.length; fi++) {
      var fday = planDays[fi];
      var capF = dayBudget(fday, night);
      var added = true;
      while (added && overflow.length && fday.stops.length < capF.maxStops) {
        added = false;
        var prevF = fday.stops.length ? fday.stops[fday.stops.length - 1] : hotel;
        var idxs = overflow.map(function (x, i) { return i; }).sort(function (a, b) { return distM(prevF, overflow[a]) - distM(prevF, overflow[b]); });
        for (var q = 0; q < idxs.length; q++) {
          var cand = overflow[idxs[q]];
          var mkF = mealCap(cand);
          if (!canMealFit(fday, mkF)) continue;
          var cc = copyNode(cand, prevF);
          if (fday.timeMin + cc.transitMin + cc.durMin > capF.budget) continue;
          fday.stops.push(cc); fday.timeMin += cc.transitMin + cc.durMin; markMeal(fday, mkF);
          overflow.splice(idxs[q], 1); fday.emptyDay = false; added = true; break;
        }
      }
    }
    /* [2027-01-02 #59031] Must-go 장거리 스팟(스키장 등)이 예비(สำรอง)로 밀리며 빈 Day가 생기던 문제 —
       Must-go가 overflow에 남아 있으면 ① 빈 Day ② 가장 한가한 날 순으로 우선 배치한다 (예비로 보내지 않음) */
    if (overflow.length) {
      for (var mi = 0; mi < overflow.length; ) {
        var mn = overflow[mi];
        if (!mn.must) { mi++; continue; }
        var tgtDay = null;
        for (var ei = 0; ei < days - 1; ei++) { if (!planDays[ei].stops.length) { tgtDay = planDays[ei]; break; } }
        if (!tgtDay) {
          var lowI = 0, lowT = Infinity;
          for (var li = 0; li < days - 1; li++) { if (planDays[li].timeMin < lowT) { lowT = planDays[li].timeMin; lowI = li; } }
          tgtDay = planDays[lowI];
        }
        var prevM = tgtDay.stops.length ? tgtDay.stops[tgtDay.stops.length - 1] : hotel;
        var cm = copyNode(mn, prevM);
        tgtDay.stops.push(cm); tgtDay.timeMin += cm.transitMin + cm.durMin; tgtDay.emptyDay = false;
        markMeal(tgtDay, mealCap(mn));
        overflow.splice(mi, 1);
      }
    }
    /* 식사 슬롯 — 하루 점심 1 · 저녁 1 최대. 이미 그 날 방문지(식당)가 점심/저녁을 맡으면 그 슬롯은 비운다 */
    var usedEat = {}, extraEats = [];
    function stopIdsInDay(d) { var m = {}; d.stops.forEach(function (s) { m[s.id] = 1; }); return m; }
    function eatSlotPrefs(e) {
      if (e.slot === 'dinner') return ['dinner', 'lunch'];
      if (e.slot === 'lunch') return ['lunch', 'dinner'];
      return ['lunch', 'dinner'];
    }
    var eatMust = EATS.filter(function (e) { return state.eat.indexOf(e.id) !== -1; });
    eatMust.forEach(function (e) {
      var isStop = planDays.some(function (d) { return d.stops.some(function (s) { return s.id === e.id; }); });
      if (isStop) { usedEat[e.id] = 1; return; }
      var slotDays = planDays.filter(function (x) { return !(x.isLast && !x.stops.length); });
      slotDays.sort(function (a, b) { return distM(dayCenter(a, hotel), e) - distM(dayCenter(b, hotel), e); });
      var placed = false;
      for (var k = 0; k < slotDays.length && !placed; k++) {
        var dd = slotDays[k];
        if (dd.isFirst && night) continue;
        var prefs = eatSlotPrefs(e);
        for (var pi = 0; pi < prefs.length && !placed; pi++) {
          var slot = prefs[pi];
          if (slot === 'lunch' && (dd.lunch || dd.lunchCovered)) continue;
          if (slot === 'dinner' && (dd.dinner || dd.dinnerCovered)) continue;
          var ids = stopIdsInDay(dd); if (ids[e.id]) continue;
          dd[slot] = { item: e, kind: 'must' }; usedEat[e.id] = 1; placed = true;
        }
      }
      if (!placed) extraEats.push({ item: e, kind: 'must' });
    });
    planDays.forEach(function (day) {
      if (day.isLast && !day.stops.length) return;
      if (day.isFirst && night) return;   /* 심야 도착일은 자동 식사 슬롯 없음 */
      if (day.isLast) return;
      var c = dayCenter(day, hotel);
      ['lunch', 'dinner'].forEach(function (slot) {
        if (day[slot]) return;
        if (slot === 'lunch' && day.lunchCovered) return;
        if (slot === 'dinner' && day.dinnerCovered) return;
        var ids = stopIdsInDay(day);
        var pick = null, pd = Infinity;
        EATS.forEach(function (e) {
          if (usedEat[e.id] || ids[e.id]) return;
          if (e.slot && e.slot !== 'both' && e.slot !== slot) return;
          var dm = distM(c, e); if (dm < pd) { pd = dm; pick = e; }
        });
        if (!pick) return;
        usedEat[pick.id] = 1;
        day[slot] = { item: pick, kind: 'auto' };
      });
    });
    // shopping linkage
    planDays.forEach(function (day) {
      var tags = {};
      day.stops.forEach(function (s) {
        if (s.cat === 'beauty' || s.id === 'dior' || s.id === 'oyseongsu' || s.id === 'oymyeongdong') { tags.beauty = 1; tags.street = 1; }
      });
      var buys = [];
      state.buy.forEach(function (bid) {
        var b = BUY_BY_ID[bid]; if (!b) return;
        if (tags.beauty && (b.tag === 'beauty' || b.tag === 'street')) buys.push(b);
        else if (day.isLast && b.tag === 'mart') buys.push(b);
      });
      day.buys = buys;
    });
    var eatCount = 0, placedStops = 0;
    planDays.forEach(function (x) { if (x.lunch) eatCount++; if (x.dinner) eatCount++; placedStops += x.stops.length; });
    return {
      hotel: hotel, party: party, night: night, days: days,
      planDays: planDays, clusters: clusters.map(function (c) { return c.map(function (n) { return n.id; }); }),
      airport: airportCompare(hotel, party, night),
      optional: overflow.slice(), extraEats: extraEats.slice(),
      counts: { stops: placedStops, eats: eatCount, selected: nodes.length, optional: overflow.length + extraEats.length },
      custom: { must: state.cm.slice(), want: state.cw.slice(), eat: state.ce.slice() }
    };
  }

  // ---------------- render : form ----------------
  function pinExists() {
    var ikm = w.IamregentKakaoMap && w.IamregentKakaoMap.getInstance && w.IamregentKakaoMap.getInstance();
    return !!(ikm && ikm.selPin);
  }
  function seg(key, opts) {
    return '<div class="pl-seg" role="group">' + opts.map(function (o) {
      return '<button type="button" class="pl-seg-b' + (String(state[key]) === String(o[0]) ? ' on' : '') + '" onclick="TripPlanner.set(\'' + key + '\',\'' + o[0] + '\')">' + h(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function spotChips(kind) {
    var D = w.IAMREGENT_MAP_DATA || { spots: [] };
    var other = kind === 'must' ? state.want : state.must;
    var catList = (D.cats || []).slice(), catByK = {}, order = [];
    catList.forEach(function (c) { catByK[c.k] = c; order.push(c.k); });
    var groups = {};
    ((D.spots) || []).forEach(function (s) {
      var k = s.cat || 'other';
      if (!groups[k]) { groups[k] = []; if (!catByK[k]) { catByK[k] = { k: k, ico: '📍', label: { ko: k, en: k, th: k } }; order.push(k); } }
      groups[k].push(s);
    });
    return order.filter(function (k) { return groups[k] && groups[k].length; }).map(function (k) {
      var c = catByK[k];
      var label = k === 'other' ? T('catOther') : hl(c.label);
      return '<div class="pl-cat-group" data-pl-cat="' + h(k) + '">' +
        '<div class="pl-cat-h"><span class="pl-cat-ico" aria-hidden="true">' + (c.ico || '📍') + '</span><span class="pl-cat-t">' + h(label) + '</span><span class="pl-cat-n">' + groups[k].length + '</span></div>' +
        '<div class="pl-chips">' + groups[k].map(function (s) {
          var on = state[kind].indexOf(s.id) !== -1, dis = other.indexOf(s.id) !== -1;
          var cls = 'pl-chip' + (on ? ' on' : '') + (dis ? ' dis' : '');
          return '<button type="button" class="' + cls + '"' + (dis ? ' aria-disabled="true"' : ' onclick="TripPlanner.toggle(\'' + kind + '\',\'' + s.id + '\')"') + '>' + h(hl(s.name)) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
  }
  function eatChips() {
    return EATS.map(function (e) {
      var on = state.eat.indexOf(e.id) !== -1;
      return '<button type="button" class="pl-chip' + (on ? ' on' : '') + '" onclick="TripPlanner.toggle(\'eat\',\'' + e.id + '\')">🍽️ ' + h(hl(e.name)) + '</button>';
    }).join('');
  }
  function buyChips() {
    return MUST_BUY.map(function (b) {
      var on = state.buy.indexOf(b.id) !== -1;
      return '<button type="button" class="pl-chip' + (on ? ' on' : '') + '" onclick="TripPlanner.toggle(\'buy\',\'' + b.id + '\')">🛍️ ' + h(hl(b.t)) + '</button>';
    }).join('');
  }
  function customRow(kind, arr) {
    if (!arr.length) return '';
    return '<div class="pl-customs">' + arr.map(function (v, i) {
      return '<span class="pl-cust">' + h(v) + '<button type="button" aria-label="' + h(T('remove')) + '" onclick="TripPlanner.removeCustom(\'' + kind + '\',' + i + ')">✕</button></span>';
    }).join('') + '</div>';
  }
  function addRow(kind) {
    return '<div class="pl-add"><input type="text" id="plAdd_' + kind + '" maxlength="50" data-i18n-ph="addPh" placeholder="' + h(T('addPh')) + '" onkeydown="if(event.key===\'Enter\'){event.preventDefault();TripPlanner.addCustom(\'' + kind + '\');}"><button type="button" onclick="TripPlanner.addCustom(\'' + kind + '\')">' + h(T('add')) + '</button></div>';
  }

  function daysPreviewText(days) {
    var dd = Math.max(2, Math.min(15, Math.round(+days || 4)));
    return tf(T('daysPreview'), { n: dd - 1, d: dd });
  }
  function segDays() {
    var isCustom = !!state.daysCustom;
    var opts = [['3', T('d3')], ['4', T('d4')], ['5', T('d5')]];
    var htm = '<div class="pl-seg" role="group">' + opts.map(function (o) {
      return '<button type="button" class="pl-seg-b' + (!isCustom && String(state.days) === String(o[0]) ? ' on' : '') + '" onclick="TripPlanner.set(\'days\',\'' + o[0] + '\')">' + h(o[1]) + '</button>';
    }).join('') +
      '<button type="button" class="pl-seg-b pl-seg-custom' + (isCustom ? ' on' : '') + '" id="plDaysCustomBtn" onclick="TripPlanner.setDaysCustom()">' + h(T('daysCustom')) + '</button></div>';
    if (isCustom) {
      var n = Math.max(1, Math.min(14, Math.round(+state.days || 4) - 1));
      htm += '<div class="pl-days-custom" id="plDaysCustom">' +
        '<label class="pl-days-lbl" for="plNights">' + h(T('nightsLbl')) + '</label>' +
        '<input type="number" id="plNights" min="1" max="14" step="1" inputmode="numeric" value="' + n + '" aria-label="' + h(T('nightsLbl')) + '" oninput="TripPlanner.previewNights(this.value)" onchange="TripPlanner.setNights(this.value)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();TripPlanner.setNights(this.value);}">' +
        '<span class="pl-days-lbl">' + h(T('nightsUnit')) + '</span>' +
        '<span class="pl-days-preview" id="plDaysPreview">' + h(daysPreviewText(n + 1)) + '</span></div>';
    }
    return htm;
  }
  function customHotelHTML() {
    if (state.hotel !== '__custom') return '';
    var hc = normHC(state.hotelCustom);
    var st = '';
    if (hc.geo === 'ok') st = '<span class="pl-ch-status ok">✅ ' + h(T('customHotelFound')) + '</span>';
    else if (hc.geo === 'fail') st = '<span class="pl-ch-status warn">⚠️ ' + h(T('customHotelNotFound')) + '</span>';
    else if (hc.geo === 'pending') st = '<span class="pl-ch-status">⏳ ' + h(T('customHotelSearching')) + '</span>';
    return '<div class="pl-custom-hotel" id="plCustomHotel">' +
      '<span class="pl-ch-title">✏️ ' + h(T('customHotelTitle')) + '</span>' +
      '<label>' + h(T('customHotelNameLbl')) + '<input type="text" id="plHotelName" maxlength="60" autocomplete="off" placeholder="' + h(T('customHotelNamePh')) + '" value="' + h(hc.name) + '" onkeydown="if(event.key===\'Enter\'){event.preventDefault();TripPlanner.applyCustomHotel();}"></label>' +
      '<label>' + h(T('customHotelAddrLbl')) + '<input type="text" id="plHotelAddr" maxlength="90" autocomplete="off" placeholder="' + h(T('customHotelAddrPh')) + '" value="' + h(hc.addr) + '" onkeydown="if(event.key===\'Enter\'){event.preventDefault();TripPlanner.applyCustomHotel();}"></label>' +
      '<div class="pl-ch-row"><button type="button" class="pl-ch-apply" onclick="TripPlanner.applyCustomHotel()">' + h(T('customHotelApply')) + '</button>' + st + '</div>' +
      '<span class="pl-ch-hint">' + h(T('customHotelHint')) + '</span>' +
    '</div>';
  }
  function renderForm() {
    var opts = HOTELS.map(function (x) {
      return '<option value="' + x.id + '"' + (state.hotel === x.id ? ' selected' : '') + '>' + h(hl(x.name)) + ' · ' + h(hl(x.area)) + '</option>';
    }).join('');
    var pinOpt = '';
    if (pinExists()) {
      var ikm = w.IamregentKakaoMap.getInstance(), p = ikm.selPin;
      pinOpt = '<option value="__pin"' + (state.hotel === '__pin' ? ' selected' : '') + '>' + h(T('pinHotel')) + ' — ' + h((p.addr || ('pin ' + Number(p.lat).toFixed(4) + ', ' + Number(p.lng).toFixed(4))).slice(0, 46)) + '</option>';
    }
    var customOpt = '<option value="__custom"' + (state.hotel === '__custom' ? ' selected' : '') + '>' + h(T('customHotelOpt')) + '</option>';
    return '<div class="pl-grid">' +
      '<div class="pl-form">' +
        '<section class="pl-card" id="plStepHotel"><h3>' + h(T('s1t')) + '</h3><p class="pl-s">' + h(T('s1s')) + '</p>' +
          '<select id="plHotel" class="pl-sel" aria-label="' + h(T('hotelLbl')) + '" onchange="TripPlanner.set(\'hotel\', this.value)">' +
            '<option value="">' + h(T('hotelPh')) + '</option>' + opts + pinOpt + customOpt +
          '</select>' +
          customHotelHTML() +
          '<div class="pl-row"><span class="pl-lbl">' + h(T('party')) + '</span>' + seg('party', [['2', T('party12')], ['4', T('party34')]]) + '</div>' +
          '<div class="pl-row"><span class="pl-lbl">' + h(T('time')) + '</span>' + seg('time', [['day', T('timeDay')], ['night', T('timeNight')]]) + '</div>' +
          '<div class="pl-row"><span class="pl-lbl">' + h(T('days')) + '</span>' + segDays() + '</div>' +
          '<p class="pl-note">' + h(T('pinHint')) + '<br>' + h(T('approxNote')) + '</p>' +
        '</section>' +
        '<section class="pl-card" id="plStepMust"><h3>' + h(T('s2t')) + '</h3><p class="pl-s">' + h(T('s2s')) + '</p>' +
          '<div class="pl-cat-groups">' + spotChips('must') + '</div>' + addRow('must') + customRow('cm', state.cm) + '</section>' +
        '<section class="pl-card" id="plStepWant"><h3>' + h(T('s3t')) + '</h3><p class="pl-s">' + h(T('s3s')) + '</p>' +
          '<div class="pl-cat-groups">' + spotChips('want') + '</div>' + addRow('want') + customRow('cw', state.cw) + '</section>' +
        '<section class="pl-card" id="plStepEat"><h3>' + h(T('s4t')) + '</h3><p class="pl-s">' + h(T('s4s')) + '</p>' +
          '<div class="pl-chips">' + eatChips() + '</div>' + addRow('eat') + customRow('ce', state.ce) + '</section>' +
        '<section class="pl-card" id="plStepBuy"><h3>' + h(T('s5t')) + '</h3><p class="pl-s">' + h(T('s5s')) + '</p>' +
          '<div class="pl-chips">' + buyChips() + '</div>' +
          '<p class="pl-note">' + h(T('customNote')) + '</p></section>' +
        '<div class="pl-actions">' +
          '<button type="button" class="pl-build" id="plBuildBtn" onclick="TripPlanner.compute()">' + h(T('build')) + '</button>' +
          '<button type="button" class="pl-ghost" onclick="TripPlanner.reset()">' + h(T('reset')) + '</button>' +
          '<button type="button" class="pl-ghost" onclick="TripPlanner.share()">' + h(T('share')) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="pl-res" id="plResult">' + renderResultHTML() + '</div>' +
    '</div>';
  }

  // ---------------- render : result ----------------
  function areaSummary(day) {
    var seen = {}, out = [];
    day.stops.forEach(function (s) { var a = hl(s.area); if (a && !seen[a]) { seen[a] = 1; out.push(a); } });
    return out.slice(0, 2).join(' · ');
  }
  function dayTitle(day, p) {
    if (day.isFirst) return tf(T('airIn'), { hotel: hl(p.hotel.name) });
    if (day.isLast) return tf(T('airOut'), { hotel: hl(p.hotel.name) });
    if (!day.stops.length) return T('freeDay');
    return areaSummary(day);
  }
  function mealRow(day, slot, p) {
    var m = day[slot]; if (!m) return '';
    var e = m.item;
    var label = slot === 'lunch' ? T('lunch') : T('dinner');
    var tag = m.kind === 'must' ? T('mustEat') : T('autoEat');
    return '<div class="pl-row2 pl-meal" data-pl-meal="' + slot + '" data-pl-eat="' + h(e.id) + '" data-pl-kind="' + m.kind + '">' +
      '<span class="pl-ic" aria-hidden="true">🍽️</span>' +
      '<div class="pl-tx"><b>' + h(label) + ' · ' + h(hl(e.name)) + '</b><small>' + h(hl(e.area)) + '</small>' +
      '<span class="pl-tag ' + (m.kind === 'must' ? 'must' : 'auto') + '">' + h(tag) + '</span></div>' +
      '<a class="pl-mlink" href="' + h(e.naverUrl || kakaoSearch(e.name.ko)) + '" target="_blank" rel="noopener">' + h(T('openMap')) + '</a></div>';
  }
  function vsHTML(a, p) {
    var v = a.verdict;
    var badge = v === 'taxi' ? T('verdictTaxi') : (v === 'arex' ? T('verdictArex') : T('verdictBus'));
    var busWin = v === 'bus' || v === 'arex', taxiWin = v === 'taxi';
    return '<div class="pl-vs" data-pl-vs="' + v + '">' +
      '<div class="pl-vs-h"><span>🚌 vs 🚕 ' + h(T('vsTitle')) + '</span><span class="pl-vs-badge' + (taxiWin ? ' taxi' : '') + '">' + h(badge) + '</span></div>' +
      '<div class="pl-vs-opts">' +
        '<div class="pl-vs-opt' + (busWin ? ' win' : '') + '" data-pl-opt="bus">' +
          '<b>' + a.bus.st.no + ' · ' + h(hl(a.bus.st.name)) + '</b>' +
          '<span>' + h(T('limoNearest')) + ' · ' + h(tf(T('walk'), { m: a.bus.walkMin })) + '</span>' +
          '<span>' + h(tf(T('fare'), { f: a.bus.fare.toLocaleString('en-US') })) + ' · ' + h(tf(T('total'), { n: a.party, t: a.bus.total.toLocaleString('en-US') })) + '</span>' +
        '</div>' +
        '<div class="pl-vs-opt' + (taxiWin ? ' win' : '') + '" data-pl-opt="taxi">' +
          '<b>' + h(T('vsTaxi')) + '</b>' +
          '<span>' + h(tf(T('taxiEst'), { lo: a.taxi.lo.toLocaleString('en-US'), hi: a.taxi.hi.toLocaleString('en-US') })) + '</span>' +
          '<span>' + h(tf(T('taxiKm'), { km: a.taxi.km.toFixed(0) })) + '</span>' +
        '</div>' +
      '</div>' +
      (a.arex.d <= 1500 ? '<p class="pl-vs-note">' + h(tf(T('arexLine'), { m: a.arex.walkMin })) + '</p>' : '') +
      '<p class="pl-vs-note">' + h(T('vsNote')) + '</p>' +
    '</div>';
  }
  function renderDayHTML(day, p) {
    var a = p.airport, hotel = p.hotel;
    var totalM = 0;
    day.stops.forEach(function (s) { totalM += (s.fromPrevM || 0); });
    var tl = tlTimes(day, p.night);
    var sub = day.stops.length
      ? tf(T('dayTime'), { t: fmtDurTotal(tl.total), n: day.stops.length }) + ' · ' + tf(T('tlStartHint'), { hm: fmtHM(tl.start) })
      : (day.isLast ? T('lastNote') : tf(T('dayStops'), { n: 0, km: '0m' }));
    var html = '<article class="pl-day' + (day.isFirst ? ' pl-day-1' : '') + '" data-pl-day="' + day.n + '">' +
      '<div class="pl-day-h"><span class="pl-day-n">' + h(tf(T('dayN'), { n: day.n })) + '</span>' +
      '<div><h4>' + h(dayTitle(day, p)) + '</h4><p>' + h(sub) + '</p></div></div>' +
      '<div class="pl-tl">';
    if (day.isFirst) {
      var limoName = hl(a.bus.st.name);
      var inSmall = a.bus.st.no + ' ' + limoName + ' · ' + tf(T('walk'), { m: a.bus.walkMin }) + ' · ' + tf(T('fare'), { f: a.bus.fare.toLocaleString('en-US') });
      html += '<div class="pl-row2 pl-air" data-pl-air="in"><span class="pl-ic" aria-hidden="true">✈️</span>' +
        '<div class="pl-tx"><b>' + h(tf(T('airIn'), { hotel: hl(hotel.name) })) + '</b>' +
        (hotel.custom && hotel.addr ? '<small>📍 ' + h(hotel.addr) + '</small>' : '') +
        '<small>' + h(inSmall) + '</small>' +
        '<small class="pl-sub2">' + h(T('kioskTip')) + '</small></div>' +
        '<a class="pl-mlink" href="' + h(kakaoFromTo('인천국제공항', ICN.lat, ICN.lng, hotel.name.ko, hotel.lat, hotel.lng)) + '" target="_blank" rel="noopener">' + h(T('openMap')) + '</a></div>' +
        vsHTML(a, p);
    }
    if (!day.isLast && !day.isFirst && !day.stops.length) {
      html += '<div class="pl-row2"><span class="pl-ic" aria-hidden="true">🌿</span><div class="pl-tx"><b>' + h(T('freeDay')) + '</b><small>' + h(T('freeDayD')) + '</small></div></div>';
    }
    var lunchDone = false, dinnerDone = false;
    day.stops.forEach(function (s, i) {
      var distTxt = (i === 0 && day.isFirst) ? tf(T('straight'), { km: fmtKm(s.fromPrevM) }) : tf(T('fromPrev'), { km: fmtKm(s.fromPrevM) });
      var trow = tl.rows[i] || { a: tl.start, e: tl.start, d: s.durMin || 0 };
      /* [2027-01-01 #56086 #56091] 이전 장소 → 이곳 이동 추정 연결선 (🚇 약 N분 (예상) / 또는 🚕 약 N분 · N.Nkm) */
      html += tlMoveHTML(s.fromPrevM, i === 0);
      html += '<div class="pl-row2 pl-stop" data-pl-stop="' + h(s.id) + '" data-pl-must="' + (s.must ? '1' : '0') + '" data-pl-t0="' + trow.a + '" data-pl-t1="' + trow.e + '" data-pl-dur="' + trow.d + '">' +
        '<span class="pl-ic" aria-hidden="true">' + (s.cat === 'bts' ? '💜' : (s.cat === 'food' ? '🍽️' : (s.cat === 'beauty' ? '💄' : (s.cat === 'cafe' ? '☕' : (s.cat === 'experience' ? '🎭' : (s.cat === 'family' ? '👨‍👩‍👧‍👦' : '📍')))))) + '</span>' +
        '<div class="pl-tx"><span class="pl-time" data-pl-time="1"><b>' + fmtHM(trow.a) + ' – ' + fmtHM(trow.e) + '</b><small>' + h(tf(T('tlStay'), { t: fmtDurTotal(trow.d) })) + '</small></span>' +
        '<b>' + h(hl(s.name)) + '</b><small>' + h(hl(s.area)) + ' · ' + h(distTxt) + '</small>' +
        plMetaHTML(s) +
        (s.must ? '<span class="pl-tag must">' + h(T('anchor')) + '</span>' : '') + '</div>' +
        '<a class="pl-mlink" href="' + h(s.kakaoToUrl) + '" target="_blank" rel="noopener">' + h(T('openMap')) + '</a></div>';
      if (i === 0 && day.lunch) { html += mealRow(day, 'lunch', p); lunchDone = true; }
      if (i === day.stops.length - 1 && day.dinner) { html += mealRow(day, 'dinner', p); dinnerDone = true; }
    });
    if (day.lunch && !lunchDone) html += mealRow(day, 'lunch', p);
    if (day.dinner && !dinnerDone) html += mealRow(day, 'dinner', p);
    if (day.isLast) {
      var goTxt = a.verdict === 'taxi' ? tf(T('taxiEst'), { lo: a.taxi.lo.toLocaleString('en-US'), hi: a.taxi.hi.toLocaleString('en-US') })
        : (a.verdict === 'arex' ? tf(T('arexLine'), { m: a.arex.walkMin }) : a.bus.st.no + ' ' + hl(a.bus.st.name) + ' · ' + tf(T('walk'), { m: a.bus.walkMin }) + ' · ' + tf(T('fare'), { f: a.bus.fare.toLocaleString('en-US') }));
      html += '<div class="pl-row2 pl-air" data-pl-air="out"><span class="pl-ic" aria-hidden="true">🛫</span>' +
        '<div class="pl-tx"><b>' + h(tf(T('airOut'), { hotel: hl(hotel.name) })) + '</b>' +
        (hotel.custom && hotel.addr ? '<small>📍 ' + h(hotel.addr) + '</small>' : '') +
        '<small>' + h(goTxt) + '</small>' +
        '<small class="pl-sub2">' + h(T('outTip')) + ' ' + h(T('lastNote')) + '</small></div>' +
        '<a class="pl-mlink" href="' + h(kakaoFromTo(hotel.name.ko, hotel.lat, hotel.lng, '인천국제공항', ICN.lat, ICN.lng)) + '" target="_blank" rel="noopener">' + h(T('openMap')) + '</a></div>';
    }
    html += '</div>';
    if (day.buys && day.buys.length) {
      html += '<div class="pl-buy" data-pl-buys="1"><b>🛍️ ' + h(T('shopDay')) + '</b> · ' + h(T('shopLink')) +
        '<div class="pl-buychips">' + day.buys.map(function (b) { return '<span class="pl-buychip">' + h(hl(b.t)) + '</span>'; }).join('') + '</div>' +
        '<div class="pl-buychips"><a class="pl-mlink" href="../?lang=' + encodeURIComponent(L()) + '" target="_blank" rel="noopener">' + h(T('preorderBtn')) + '</a></div></div>';
    }
    html += '</article>';
    return html;
  }

  function plOptionalHTML(p) {
    var opts = p.optional || [], eats = p.extraEats || [];
    if (!opts.length && !eats.length) return '';
    var icoOf = function (c) { return c === 'bts' ? '💜' : (c === 'food' ? '🍽️' : (c === 'beauty' ? '💄' : (c === 'cafe' ? '☕' : (c === 'experience' ? '🎭' : (c === 'nightlife' ? '🎧' : (c === 'fortune' ? '🔮' : (c === 'family' ? '👨‍👩‍👧‍👦' : '📍'))))))); };
    var rows = opts.map(function (s) {
      return '<div class="pl-row2 pl-stop pl-opt" data-pl-opt="' + h(s.id) + '" data-pl-must="' + (s.must ? '1' : '0') + '">' +
        '<span class="pl-ic" aria-hidden="true">' + icoOf(s.cat) + '</span>' +
        '<div class="pl-tx"><b>' + h(hl(s.name)) + '</b><small>' + h(hl(s.area)) + '</small>' + plMetaHTML(s) +
        (s.must ? '<span class="pl-tag must">' + h(T('extraMust')) + '</span>' : '') + '</div>' +
        '<a class="pl-mlink" href="' + h(s.kakaoToUrl || kakaoSearch(s.name.ko)) + '" target="_blank" rel="noopener">' + h(T('openMap')) + '</a></div>';
    }).join('');
    var erows = eats.map(function (x) {
      return '<div class="pl-row2 pl-meal pl-opt" data-pl-opt-eat="' + h(x.item.id) + '">' +
        '<span class="pl-ic" aria-hidden="true">🍽️</span>' +
        '<div class="pl-tx"><b>' + h(hl(x.item.name)) + '</b><small>' + h(hl(x.item.area)) + '</small>' +
        '<span class="pl-tag must">' + h(T('extraEat')) + '</span></div>' +
        '<a class="pl-mlink" href="' + h(x.item.naverUrl || kakaoSearch(x.item.name.ko)) + '" target="_blank" rel="noopener">' + h(T('openMap')) + '</a></div>';
    }).join('');
    var n = opts.length + eats.length;
    return '<details class="pl-extra" id="plExtra" data-pl-extra="' + n + '">' +
      '<summary>⏳ <span>' + h(T('optionalTitle')) + '</span> <b class="pl-extra-n">' + n + '</b></summary>' +
      '<p class="pl-extra-sub">' + h(T('optionalSub')) + '</p>' +
      '<div class="pl-extra-list">' + rows + erows + '</div></details>';
  }

  function renderResultHTML() {
    if (!plan) {
      return '<div class="pl-empty"><b>' + h(T('previewTitle')) + '</b>' + h(T('previewBody')) + '</div>';
    }
    var p = plan;
    var html = '<div class="pl-sum" id="plSummary"><b>🏨 ' + h(hl(p.hotel.name)) + ' · ' + (p.party === 4 ? T('party34') : T('party12')) + ' · ' + (p.night ? T('timeNight') : T('timeDay')) + '</b>' +
      '<span>' + h(tf(T('summary'), { d: p.days, s: p.counts.stops, e: p.counts.eats })) + '</span>' +
      (p.hotel && p.hotel.custom && p.hotel.addr ? '<span>📍 ' + h(p.hotel.addr) + '</span>' : '') +
      (p.hotel && p.hotel.approx ? '<span class="pl-approx">' + h(T('customHotelApprox')) + '</span>' : '') +
      (p.counts.stops === 0 ? '<span>' + h(T('noStops')) + '</span>' : '') +
      ((p.counts && p.counts.optional) ? '<span class="pl-opt-count" data-pl-opt-count="' + p.counts.optional + '">⏳ ' + h(T('optionalTitle')) + ' +' + p.counts.optional + '</span>' : '') + '</div>';
    p.planDays.forEach(function (day) { html += renderDayHTML(day, p); });
    html += plOptionalHTML(p);
    var cust = [];
    p.custom.must.forEach(function (v) { cust.push({ v: v, k: T('mustGo') }); });
    p.custom.want.forEach(function (v) { cust.push({ v: v, k: T('wantGo') }); });
    p.custom.eat.forEach(function (v) { cust.push({ v: v, k: T('eatLbl') }); });
    if (cust.length) {
      html += '<div class="pl-buy" id="plCustomList"><b>' + h(T('customTitle')) + '</b>' +
        cust.map(function (c) { return '<div class="pl-buychips"><span class="pl-buychip">' + h(c.k) + ' · ' + h(c.v) + '</span><a class="pl-mlink" href="' + h(kakaoSearch(c.v)) + '" target="_blank" rel="noopener">' + h(T('placeSearch')) + '</a></div>'; }).join('') + '</div>';
    }
    html += '<p class="pl-note">' + h(T('approxNote')) + '</p>';
    html += '<p class="pl-note pl-note-tl" data-pl-tlnote="1">' + h(T('tlNote')) + '</p>';
    return html;
  }

  // ---------------- render : tips page checklist ----------------
  function renderTips() {
    var box = d.getElementById('tipMustBuy'); if (!box) return;
    box.innerHTML = MUST_BUY.map(function (b) {
      var on = state.buy.indexOf(b.id) !== -1;
      return '<button type="button" class="sh-chip' + (on ? ' on' : '') + '" data-buy="' + b.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" onclick="TripPlanner.toggle(\'buy\',\'' + b.id + '\')">' + (on ? '✓ ' : '＋ ') + h(hl(b.t)) + '</button>';
    }).join('');
  }

  var RENDERING = false;
  function render() {
    var root = d.getElementById('tripPlanner'); if (!root) return;
    if (RENDERING) return;
    RENDERING = true;
    try {
      /* 입력 칸에 포커스가 남은 채 innerHTML 을 갈아끼우면 blur→change 가 중간에 끼어들어 DOM 오류가 나므로 먼저 blur */
      var ae = d.activeElement;
      if (ae && ae !== d.body && root.contains(ae) && ae.blur) { try { ae.blur(); } catch (e) {} }
      root.innerHTML = renderForm();
      renderTips();
    } finally { RENDERING = false; }
  }

  // ---------------- actions ----------------
  function compute(opts) {
    var hotel = resolveHotel();
    if (!hotel) {
      toast(T(state.hotel === '__pin' ? 'pinHint' : (state.hotel === '__custom' ? 'needCustomHotel' : 'needHotel')));
      var focusEl = state.hotel === '__custom' ? (d.getElementById('plHotelName') || d.getElementById('plHotelAddr')) : d.getElementById('plHotel');
      if (focusEl) { try { focusEl.focus(); } catch (e) {} }
      return null;
    }
    plan = buildPlan();
    save();
    render();
    if (!opts || opts.scroll !== false) {
      setTimeout(function () { var r = d.getElementById('plResult'); if (r && r.scrollIntoView) { try { r.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }, 80);
    }
    return plan;
  }
  function setState(key, val) {
    if (key === 'hotel') state.hotel = val;
    else if (key === 'party') state.party = (val === '4') ? '4' : '2';
    else if (key === 'time') state.time = (val === 'night') ? 'night' : 'day';
    else if (key === 'days') { state.days = (+val === 3 || +val === 5) ? +val : 4; state.daysCustom = false; }
    save();
    if (plan) { plan = buildPlan(); render(); } else render();
    if (key === 'hotel' && val === '__custom') { setTimeout(function () { var f = d.getElementById('plHotelName'); if (f) { try { f.focus(); } catch (e) {} } }, 40); }
  }
  function setDaysCustom() {
    state.daysCustom = true;
    if (!(+state.days >= 2)) state.days = 4;
    save();
    if (plan) { plan = buildPlan(); render(); } else render();
    setTimeout(function () { var f = d.getElementById('plNights'); if (f) { try { f.focus(); f.select(); } catch (e) {} } }, 40);
  }
  function refreshResultOnly() {
    var res = d.getElementById('plResult');
    if (res) res.innerHTML = renderResultHTML();
  }
  function previewNights(v) {
    /* 타이핑하는 동안 실시간 반영 — 폼은 다시 그리지 않아 포커스가 유지된다 */
    var n = Math.max(1, Math.min(14, Math.round(+v || 1)));
    var el = d.getElementById('plDaysPreview'); if (el) el.textContent = daysPreviewText(n + 1);
    state.days = n + 1; state.daysCustom = true;
    save();
    if (plan) { plan = buildPlan(); refreshResultOnly(); }
  }
  function setNights(v) {
    var n = Math.round(+v);
    if (!(n >= 1)) n = 1; if (n > 14) n = 14;
    state.days = n + 1; state.daysCustom = true;
    save();
    var inp = d.getElementById('plNights'); if (inp && String(inp.value) !== String(n)) { try { inp.value = n; } catch (e) {} }
    var el = d.getElementById('plDaysPreview'); if (el) el.textContent = daysPreviewText(n + 1);
    if (plan) { plan = buildPlan(); refreshResultOnly(); }
  }
  function applyCustomHotel() {
    var nmEl = d.getElementById('plHotelName'), adEl = d.getElementById('plHotelAddr');
    var nm = nmEl ? String(nmEl.value || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
    var ad = adEl ? String(adEl.value || '').replace(/\s+/g, ' ').trim().slice(0, 90) : '';
    if (!nm && !ad) { toast(T('needCustomHotel')); try { (nmEl || adEl).focus(); } catch (e) {} return; }
    state.hotel = '__custom';
    state.hotelCustom = { name: nm, addr: ad, lat: null, lng: null, geo: 'pending' };
    save(); render();
    geocodeCustom(ad, nm, function (res) {
      if (state.hotel !== '__custom') return;
      var cur = customHotelName();
      if (cur.name !== nm || cur.addr !== ad) return; /* 그 사이 다른 입력으로 바뀜 */
      state.hotelCustom = { name: nm, addr: ad, lat: res ? res.lat : null, lng: res ? res.lng : null, geo: res ? 'ok' : 'fail' };
      save();
      if (plan) plan = buildPlan();
      render();
    });
  }
  function toggle(kind, id) {
    if (kind === 'must') {
      if (state.must.indexOf(id) !== -1) state.must = state.must.filter(function (x) { return x !== id; });
      else { state.must.push(id); state.want = state.want.filter(function (x) { return x !== id; }); }
    } else if (kind === 'want') {
      if (state.want.indexOf(id) !== -1) state.want = state.want.filter(function (x) { return x !== id; });
      else { state.want.push(id); state.must = state.must.filter(function (x) { return x !== id; }); }
    } else if (kind === 'eat') {
      if (state.eat.indexOf(id) !== -1) state.eat = state.eat.filter(function (x) { return x !== id; }); else state.eat.push(id);
    } else if (kind === 'buy') {
      if (state.buy.indexOf(id) !== -1) state.buy = state.buy.filter(function (x) { return x !== id; }); else state.buy.push(id);
    }
    save();
    if (plan) { plan = buildPlan(); render(); } else render();
  }
  function addCustom(kind) {
    var key = kind === 'must' ? 'cm' : (kind === 'want' ? 'cw' : 'ce');
    var inp = d.getElementById('plAdd_' + kind); if (!inp) return;
    var v = String(inp.value || '').replace(/\s+/g, ' ').trim();
    if (!v) return;
    state[key].push(v.slice(0, 50));
    save();
    render();
    var inp2 = d.getElementById('plAdd_' + kind); if (inp2) { try { inp2.focus(); } catch (e) {} }
  }
  function removeCustom(kind, idx) {
    var key = kind === 'cm' ? 'cm' : (kind === 'cw' ? 'cw' : 'ce');
    if (!state[key]) return;
    state[key].splice(idx, 1);
    save();
    if (plan) { plan = buildPlan(); render(); } else render();
  }
  function reset() {
    state = { hotel: '', party: '2', time: 'day', days: 4, daysCustom: false, hotelCustom: { name: '', addr: '', lat: null, lng: null, geo: '' }, must: [], want: [], eat: [], buy: [], cm: [], cw: [], ce: [] };
    plan = null;
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    try { if (history.replaceState) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    render();
    toast(T('resetDone'));
  }
  function share() {
    var payload = { h: state.hotel, p: state.party, t: state.time, d: state.days, dc: !!state.daysCustom, hc: state.hotelCustom, m: state.must, w: state.want, e: state.eat, b: state.buy, cm: state.cm, cw: state.cw, ce: state.ce };
    var b64 = '';
    try { b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) {}
    var url = location.href.split('#')[0] + '#plan=' + b64;
    var done = function () { toast(T('shared')); };
    var fail = function () { toast(T('shareFail')); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(done, function () { legacyCopy(url) ? done() : fail(); }); return; }
    } catch (e) {}
    legacyCopy(url) ? done() : fail();
  }
  function legacyCopy(txt) {
    try { var ta = d.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px'; d.body.appendChild(ta); ta.select(); var ok = d.execCommand('copy'); d.body.removeChild(ta); return ok; } catch (e) { return false; }
  }
  function readHash() {
    var hsh = String(location.hash || '');
    if (hsh.indexOf('#plan=') !== 0) return false;
    try {
      var b64 = hsh.slice(6).replace(/-/g, '+').replace(/_/g, '/');
      var o = JSON.parse(decodeURIComponent(escape(atob(b64))));
      state = Object.assign({ hotel: '', party: '2', time: 'day', days: 4, daysCustom: false, hotelCustom: { name: '', addr: '', lat: null, lng: null, geo: '' }, must: [], want: [], eat: [], buy: [], cm: [], cw: [], ce: [] }, {
        hotel: o.h || '', party: o.p || '2', time: o.t || 'day', days: +o.d || 4, daysCustom: !!o.dc, hotelCustom: o.hc || {},
        must: o.m || [], want: o.w || [], eat: o.e || [], buy: o.b || [], cm: o.cm || [], cw: o.cw || [], ce: o.ce || []
      });
      normState();
      plan = buildPlan();
      render();
      toast(T('restored'));
      return true;
    } catch (e) { return false; }
  }
  function init() {
    load();
    if (readHash()) { try { if (typeof w.tripSetView === 'function') w.tripSetView('planner'); } catch (e) {} }
    w.addEventListener('hashchange', function () { if (String(location.hash || '').indexOf('#plan=') === 0) readHash(); });
    render();
  }

  w.TripPlanner = {
    init: init, render: render, renderTips: renderTips, onLang: function () { render(); },
    set: setState, toggle: toggle, addCustom: addCustom, removeCustom: removeCustom,
    setDaysCustom: setDaysCustom, previewNights: previewNights, setNights: setNights, applyCustomHotel: applyCustomHotel,
    compute: compute, reset: reset, share: share,
    getPlan: function () { return plan; },
    getState: function () { return state; }
  };

  // state 복원(가벼운 초기화) — DOM 준비 전이어도 데이터는 바로 사용할 수 있게
  load();
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function () { if (!d.getElementById('tripPlanner')) return; if (String(location.hash || '').indexOf('#plan=') === 0) readHash(); else render(); });
})(window, document);
