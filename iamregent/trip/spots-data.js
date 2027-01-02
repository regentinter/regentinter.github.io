/* I am Trip Regent · 네이버 지도 v3 데이터 (자동 생성: build_spots_data.py)
   · 50곳 (핫플 45 + 운명전쟁49 권역 5 · areaOnly) · 좌표는 모두 대한민국 범위(lat 35~38, lng 126~129) 검증
   · bookingUrl / bookingLabel 은 예약·문의가 실제로 있는 곳만 들어 있음 (없으면 예약 버튼 미표시)
   · region: all / seoul / gyeonggi / gangwon / busan / jeju / gyeongju-jeonju — 기본 선택 'seoul'(서울권)
   · 날짜: 2027-01-01 (눈 볼 수 있는 곳 8곳: 눈썰매장 4 + 스키장 4 추가) */
(function (w) {
  w.IAMREGENT_MAP_DATA = {
 "version": "2027-01-02",
 "source": "work/trip-deploy-32-1229 (base 2026-12-29 26곳 + 홍대 클럽 6곳) + region 필드 (work/trip-region-map-1229) + 운명전쟁49 권역 3곳 (areaOnly · 2026-12-30) · Club 라벨 개칭 + LV 더 플레이스 서울(cafe) + 운명전쟁49 천안·대전 권역 2곳 (areaOnly · 2026-12-30 #51721 #51739) + 2026-12-30 #51841 소요시간·성격·식사 배지 메타(durMin/actType/meal) 전 38곳 · LV 카페 두 곳 이름 구분(청담 메종 서울 / 명동 신세계 본점 더 리저브 4층) + 2026-12-31 겨울 핫플 4곳(BT21 LOVE HOUSE · 서울광장 스케이트장 · 서울빛초롱축제 · 올리브영 뷰티 맨션 성수) · YTN서울타워 개명 · 2026-12-31 #54576 지도 링크 전수 복구(네이버=검증된 장소 entry · 카카오=좌표 link/map · 구글=좌표 query) + 2027-01-01 겨울 눈 볼 수 있는 곳 8곳(눈썰매장 4: 뚝섬·여의도 한강공원·서울랜드·에버랜드 스노우 버스터 / 스키장 4: 비발디파크·엘리시안 강촌·곤지암·지산포레스트) + 2027-01-02 #59489 #59500 #59519 가족·키즈 4곳(헬로키티 애플카페 명동 · 챔피언1250X 용산 · 챔피언 더 블랙벨트 잠실·코엑스)",
 "coords": "maps geocode · Kakao Map source · OSM Nominatim · Google Maps · 2026-12-29",
 "cats": [
  {
   "k": "bts",
   "ico": "💜",
   "color": "#7C3AED",
   "label": {
    "ko": "BTS 성지",
    "en": "BTS Spots",
    "th": "ตามรอย BTS"
   }
  },
  {
   "k": "cafe",
   "ico": "☕",
   "color": "#A16207",
   "label": {
    "ko": "럭셔리 카페",
    "en": "Luxury Café",
    "th": "คาเฟ่แบรนด์หรู"
   }
  },
  {
   "k": "beauty",
   "ico": "💄",
   "color": "#DB2777",
   "label": {
    "ko": "K-뷰티 핫플",
    "en": "K-Beauty",
    "th": "K-Beauty"
   }
  },
  {
   "k": "food",
   "ico": "🍽️",
   "color": "#EA580C",
   "label": {
    "ko": "한국 맛집",
    "en": "Korean Food",
    "th": "ร้านอร่อยเกาหลี"
   }
  },
  {
   "k": "experience",
   "ico": "🎭",
   "color": "#0D9488",
   "label": {
    "ko": "체험",
    "en": "Experiences",
    "th": "กิจกรรม"
   }
  },
  {
   "k": "family",
   "ico": "👨‍👩‍👧‍👦",
   "color": "#16A34A",
   "label": {
    "ko": "아이·가족",
    "en": "Family & Kids",
    "th": "เด็กและครอบครัว"
   }
  },
  {
   "k": "kdrama",
   "ico": "🎬",
   "color": "#2563EB",
   "label": {
    "ko": "K-촬영지",
    "en": "K-Film Spots",
    "th": "จุดถ่ายทำ"
   }
  },
  {
   "k": "nightlife",
   "ico": "🎧",
   "color": "#C026D3",
   "label": {
    "ko": "Club",
    "en": "Club",
    "th": "คลับ"
   }
  },
  {
   "k": "fortune",
   "ico": "🔮",
   "color": "#4F46E5",
   "label": {
    "ko": "운명전쟁49",
    "en": "Battle of Fates",
    "th": "ตามรอย Battle of Fates"
   }
  },
  {
   "k": "other",
   "ico": "📍",
   "color": "#64748B",
   "label": {
    "ko": "기타",
    "en": "Other",
    "th": "อื่น ๆ"
   }
  }
 ],
 "zones": [
  {
   "k": "all",
   "label": {
    "ko": "전체",
    "en": "All",
    "th": "ทั้งหมด"
   }
  },
  {
   "k": "best",
   "label": {
    "ko": "대표 핫플",
    "en": "Top picks",
    "th": "ไฮไลต์"
   }
  },
  {
   "k": "bts",
   "label": {
    "ko": "💜 BTS",
    "en": "💜 BTS",
    "th": "💜 BTS"
   }
  },
  {
   "k": "seongsu",
   "label": {
    "ko": "성수",
    "en": "Seongsu",
    "th": "ซองซู"
   }
  },
  {
   "k": "junggu",
   "label": {
    "ko": "명동·중구",
    "en": "Myeongdong·Jung-gu",
    "th": "เมียงดง·ชุงกู"
   }
  },
  {
   "k": "gangnam",
   "label": {
    "ko": "강남·용산",
    "en": "Gangnam·Yongsan",
    "th": "คังนัม·ยงซาน"
   }
  },
  {
   "k": "hongdae",
   "label": {
    "ko": "홍대",
    "en": "Hongdae",
    "th": "ฮงแด"
   }
  },
  {
   "k": "etc",
   "label": {
    "ko": "그 외 지역",
    "en": "Other areas",
    "th": "พื้นที่อื่น ๆ"
   }
  },
  {
   "k": "outskirts",
   "label": {
    "ko": "도봉·양평",
    "en": "Dobong·Yangpyeong",
    "th": "โดบง·ยางพยอง"
   }
  }
 ],
 "regions": [
  {
   "k": "all",
   "label": {
    "ko": "전체",
    "en": "All",
    "th": "ทั้งหมด"
   }
  },
  {
   "k": "seoul",
   "label": {
    "ko": "서울권",
    "en": "Seoul",
    "th": "โซล"
   }
  },
  {
   "k": "gyeonggi",
   "label": {
    "ko": "경기·인천권",
    "en": "Gyeonggi·Incheon",
    "th": "คยองกี·อินชอน"
   }
  },
  {
   "k": "gangwon",
   "label": {
    "ko": "강원권",
    "en": "Gangwon",
    "th": "คังวอน"
   }
  },
  {
   "k": "chungcheong",
   "label": {
    "ko": "충청권",
    "en": "Chungcheong",
    "th": "ชุงชอง"
   }
  },
  {
   "k": "busan",
   "label": {
    "ko": "부산권",
    "en": "Busan",
    "th": "ปูซาน"
   },
   "bounds": [
    [
     35.05,
     128.92
    ],
    [
     35.23,
     129.22
    ]
   ]
  },
  {
   "k": "jeju",
   "label": {
    "ko": "제주권",
    "en": "Jeju",
    "th": "เชจู"
   },
   "bounds": [
    [
     33.24,
     126.24
    ],
    [
     33.53,
     126.95
    ]
   ]
  },
  {
   "k": "gyeongju-jeonju",
   "label": {
    "ko": "경주·전주",
    "en": "Gyeongju·Jeonju",
    "th": "คยองจู·จอนจู"
   },
   "bounds": [
    [
     35.78,
     127.1
    ],
    [
     35.86,
     129.36
    ]
   ]
  }
 ],
 "spots": [
  {
   "id": "yujeong",
   "cat": "bts",
   "catColor": "#7C3AED",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "유정식당",
    "en": "Yujeong Restaurant",
    "th": "ยูจองซิกดัง"
   },
   "area": {
    "ko": "논현·학동",
    "en": "Nonhyeon·Hakdong",
    "th": "นนฮยอน·ฮักดง"
   },
   "addr": "서울 강남구 도산대로28길 14",
   "addrEn": "14 Dosan-daero 28-gil, Gangnam-gu",
   "lat": 37.518366,
   "lng": 127.028067,
   "img": "img/yujeong.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/16037952",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%9C%A0%EC%A0%95%EC%8B%9D%EB%8B%B9,37.518366,127.028067",
   "mapName": "유정식당",
   "naverUrl": "https://map.naver.com/p/entry/place/31744281",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.518366,127.028067",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 강남구 도산대로28길 14",
   "durMin": 60,
   "actType": "food",
   "meal": "lunch"
  },
  {
   "id": "cafehyuga",
   "cat": "bts",
   "catColor": "#7C3AED",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "카페 휴가",
    "en": "Cafe Hyuga",
    "th": "คาเฟ่ ฮยูกา"
   },
   "area": {
    "ko": "학동",
    "en": "Hakdong",
    "th": "ฮักดง"
   },
   "addr": "서울 강남구 논현로119길 16",
   "addrEn": "16 Nonhyeon-ro 119-gil, Gangnam-gu",
   "lat": 37.510723,
   "lng": 127.030842,
   "img": "img/cafehyuga.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/264892996",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%B9%B4%ED%8E%98%20%ED%9C%B4%EA%B0%80,37.510723,127.030842",
   "mapName": "카페 휴가",
   "naverUrl": "https://map.naver.com/p/entry/place/1900462991",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.510723,127.030842",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 강남구 논현로119길 16",
   "durMin": 60,
   "actType": "cafe"
  },
  {
   "id": "hybe",
   "cat": "bts",
   "catColor": "#7C3AED",
   "stars": 5,
   "ai": true,
   "best": true,
   "name": {
    "ko": "하이브 (HYBE) 용산 사옥",
    "en": "HYBE HQ Yongsan",
    "th": "อาคาร HYBE ยงซาน"
   },
   "area": {
    "ko": "용산·신용산",
    "en": "Yongsan",
    "th": "ยงซาน"
   },
   "addr": "서울 용산구 한강대로 42",
   "addrEn": "42 Hangang-daero, Yongsan-gu",
   "lat": 37.524651,
   "lng": 126.964281,
   "img": "img/hybe.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/14825756",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%95%98%EC%9D%B4%EB%B8%8C%20%28HYBE%29%20%EC%9A%A9%EC%82%B0%20%EC%82%AC%EC%98%A5,37.524651,126.964281",
   "mapName": "하이브 용산 사옥",
   "naverUrl": "https://map.naver.com/p/entry/place/1710180573",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.524651,126.964281",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 용산구 한강대로 42",
   "durMin": 20,
   "actType": "photo"
  },
  {
   "id": "bluehouse",
   "cat": "bts",
   "catColor": "#7C3AED",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "Blue House Nonhyeon (논현 파란집)",
    "en": "Blue House Nonhyeon",
    "th": "Blue House Nonhyeon"
   },
   "area": {
    "ko": "논현동",
    "en": "Nonhyeon-dong",
    "th": "นนฮยอนดง"
   },
   "addr": "서울 강남구 논현동 5-19 3층",
   "addrEn": "3F, 5-19 Nonhyeon-dong, Gangnam-gu",
   "lat": 37.517355,
   "lng": 127.024501,
   "img": "img/bluehouse.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://map.kakao.com/link/map/Blue%20House%20Nonhyeon,37.517355,127.024501",
   "kakaoToUrl": "https://map.kakao.com/link/to/Blue%20House%20Nonhyeon%20%28%EB%85%BC%ED%98%84%20%ED%8C%8C%EB%9E%80%EC%A7%91%29,37.517355,127.024501",
   "mapName": "Blue House Nonhyeon",
   "naverUrl": "https://map.naver.com/p/directions/126.4505,37.4497,%EC%9D%B8%EC%B2%9C%EA%B3%B5%ED%95%AD%20T1/127.024501,37.517355,BlueHouse%20Nonhyeon/-/transit",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.517355,127.024501",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 강남구 논현동 5-19 3층",
   "durMin": 60,
   "actType": "activity"
  },
  {
   "id": "dior",
   "cat": "cafe",
   "catColor": "#A16207",
   "stars": 5,
   "best": true,
   "name": {
    "ko": "디올 성수 (Dior Seongsu + Café Dior)",
    "en": "Dior Seongsu + Café Dior",
    "th": "Dior Seongsu + Café Dior"
   },
   "area": {
    "ko": "성수",
    "en": "Seongsu",
    "th": "ซองซู"
   },
   "addr": "서울 성동구 연무장5길 7",
   "addrEn": "7 Yeonmujang 5-gil, Seongdong-gu",
   "lat": 37.544037,
   "lng": 127.05248,
   "img": "img/dior.webp?v=real6",
   "zone": "seongsu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1449283463",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%94%94%EC%98%AC%20%EC%84%B1%EC%88%98%20%28Dior%20Seongsu%20%2B%20Caf%C3%A9%20Dior%29,37.544037,127.05248",
   "mapName": "디올 성수",
   "naverUrl": "https://map.naver.com/p/entry/place/1289759192",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.544037,127.05248",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 성동구 연무장5길 7",
   "durMin": 90,
   "actType": "cafe"
  },
  {
   "id": "lvcafe",
   "cat": "cafe",
   "catColor": "#A16207",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "르 카페 루이 비통 (청담 · 메종 서울 4층)",
    "en": "Le Café Louis Vuitton (Cheongdam · Maison Seoul 4F)",
    "th": "Le Café Louis Vuitton (ชองดัม · Maison Seoul ชั้น 4)"
   },
   "area": {
    "ko": "청담",
    "en": "Cheongdam",
    "th": "ชองดัม"
   },
   "addr": "서울 강남구 압구정로 454 루이비통 메종 서울 4층",
   "addrEn": "4F Louis Vuitton Maison Seoul, 454 Apgujeong-ro, Gangnam-gu",
   "lat": 37.525613,
   "lng": 127.046226,
   "img": "img/lvcafe.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1206830058",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%A5%B4%20%EC%B9%B4%ED%8E%98%20%EB%A3%A8%EC%9D%B4%20%EB%B9%84%ED%86%B5%20%28%EB%A9%94%EC%A2%85%20%EC%84%9C%EC%9A%B8%204%EC%B8%B5%29,37.525613,127.046226",
   "mapName": "르 카페 루이 비통 메종 서울",
   "naverUrl": "https://map.naver.com/p/entry/place/2003744141",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.525613,127.046226",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 강남구 압구정로 454 루이비통 메종 서울 4층",
   "durMin": 90,
   "actType": "cafe"
  },
  {
   "id": "lvtheplace",
   "cat": "cafe",
   "catColor": "#A16207",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "르 카페 루이 비통, LV 더 플레이스 서울 (명동 신세계 본점 더 리저브 4층)",
    "en": "Le Café Louis Vuitton, LV The Place Seoul (Shinsegae Main, Myeongdong 4F)",
    "th": "Le Café Louis Vuitton, LV The Place Seoul (Shinsegae สาขาหลัก เมียงดง ชั้น 4)"
   },
   "area": {
    "ko": "명동·회현",
    "en": "Myeongdong·Hoehyeon",
    "th": "เมียงดง·โฮฮย็อน"
   },
   "addr": "서울 중구 소공로 63 신세계백화점 본점 더 리저브 4층",
   "addrEn": "4F Shinsegae The Reserve, 63 Sogong-ro, Jung-gu",
   "lat": 37.560919,
   "lng": 126.980979,
   "img": "img/lvtheplace.webp",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1133788385",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%A5%B4%20%EC%B9%B4%ED%8E%98%20%EB%A3%A8%EC%9D%B4%20%EB%B9%84%ED%86%B5%2C%20LV%20%EB%8D%94%20%ED%94%8C%EB%A0%88%EC%9D%B4%EC%8A%A4%20%EC%84%9C%EC%9A%B8,37.560919,126.980979",
   "mapName": "르 카페 루이 비통 LV 더 플레이스 서울",
   "naverUrl": "https://map.naver.com/p/entry/place/2059758097",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.560919,126.980979",
   "addrSource": "trip index.html HSP_SPOTS (2026-12-30 #51721)",
   "coordSource": "Kakao Map place 1133788385 (서울 중구 소공로 63) · Google Maps 37.5609223,126.9811389 일치 · 2026-12-30",
   "durMin": 90,
   "actType": "cafe"
  },
  {
   "id": "oyseongsu",
   "cat": "beauty",
   "catColor": "#DB2777",
   "stars": 5,
   "ai": true,
   "best": true,
   "name": {
    "ko": "올리브영N 성수",
    "en": "Olive Young N Seongsu",
    "th": "Olive Young N Seongsu"
   },
   "area": {
    "ko": "성수",
    "en": "Seongsu",
    "th": "ซองซู"
   },
   "addr": "서울 성동구 연무장7길 13 (팩토리얼 성수)",
   "addrEn": "13 Yeonmujang 7-gil, Seongdong-gu (Factorial Seongsu)",
   "lat": 37.544183,
   "lng": 127.054483,
   "img": "img/oyseongsu.webp",
   "zone": "seongsu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1287282217",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%98%AC%EB%A6%AC%EB%B8%8C%EC%98%81N%20%EC%84%B1%EC%88%98,37.544183,127.054483",
   "mapName": "올리브영N 성수",
   "naverUrl": "https://map.naver.com/p/entry/place/1156126668",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.544183,127.054483",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 성동구 연무장7길 13 (팩토리얼 성수)",
   "durMin": 45,
   "actType": "shopping"
  },
  {
   "id": "oymyeongdong",
   "cat": "beauty",
   "catColor": "#DB2777",
   "stars": 5,
   "best": true,
   "name": {
    "ko": "올리브영 명동 타운",
    "en": "Olive Young Myeongdong Town",
    "th": "Olive Young เมียงดง ทาวน์"
   },
   "area": {
    "ko": "명동",
    "en": "Myeongdong",
    "th": "เมียงดง"
   },
   "addr": "서울 중구 명동길 53 1~2층",
   "addrEn": "1–2F, 53 Myeongdong-gil, Jung-gu",
   "lat": 37.564122,
   "lng": 126.985157,
   "img": "img/oymyeongdong.webp?v=real6",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/23445796",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%98%AC%EB%A6%AC%EB%B8%8C%EC%98%81%20%EB%AA%85%EB%8F%99%20%ED%83%80%EC%9A%B4,37.564122,126.985157",
   "mapName": "올리브영 명동 타운",
   "naverUrl": "https://map.naver.com/p/entry/place/31454090",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.564122,126.985157",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 중구 명동길 53 1~2층",
   "durMin": 45,
   "actType": "shopping"
  },
  {
   "id": "kyoja",
   "cat": "food",
   "catColor": "#EA580C",
   "stars": 5,
   "best": true,
   "name": {
    "ko": "명동교자 본점",
    "en": "Myeongdong Kyoja (Main)",
    "th": "มยองดงเกียวจา (สาขาหลัก)"
   },
   "area": {
    "ko": "명동",
    "en": "Myeongdong",
    "th": "เมียงดง"
   },
   "addr": "서울 중구 퇴계로 129",
   "addrEn": "129 Toegye-ro, Jung-gu (Myeongdong Stn Exit 8)",
   "lat": 37.561182,
   "lng": 126.986097,
   "img": "img/kyoja.webp?v=real6",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1479300828",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%AA%85%EB%8F%99%EA%B5%90%EC%9E%90%20%EB%B3%B8%EC%A0%90,37.561182,126.986097",
   "mapName": "명동교자 본점",
   "naverUrl": "https://map.naver.com/p/entry/place/11592650",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.561182,126.986097",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 중구 퇴계로 129",
   "durMin": 45,
   "actType": "food",
   "meal": "lunch"
  },
  {
   "id": "mindari",
   "cat": "food",
   "catColor": "#EA580C",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "능동미나리 성수",
    "en": "Neungdong Minari Seongsu",
    "th": "นึงดงมินารี ซองซู"
   },
   "area": {
    "ko": "성수",
    "en": "Seongsu",
    "th": "ซองซู"
   },
   "addr": "서울 성동구 연무장길 42 1~2층",
   "addrEn": "1–2F, 42 Yeonmujang-gil, Seongdong-gu",
   "lat": 37.542767,
   "lng": 127.05397,
   "img": "img/mindari.webp",
   "zone": "seongsu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/134670855",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%8A%A5%EB%8F%99%EB%AF%B8%EB%82%98%EB%A6%AC%20%EC%84%B1%EC%88%98,37.542767,127.05397",
   "mapName": "능동미나리 성수",
   "naverUrl": "https://map.naver.com/p/entry/place/1594044291",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.542767,127.05397",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 성동구 연무장길 42 1~2층",
   "durMin": 60,
   "actType": "food",
   "meal": "both"
  },
  {
   "id": "hansamo",
   "cat": "experience",
   "catColor": "#0D9488",
   "stars": 4,
   "best": false,
   "name": {
    "ko": "한사모 한국전통춤 배우기",
    "en": "Hansamo — Learn Korean Traditional Dance",
    "th": "เรียนเต้นระบำเกาหลีแบบดั้งเดิม ฮันซาโม"
   },
   "area": {
    "ko": "한사모 댄스컴퍼니",
    "en": "Hansamo Dance Company",
    "th": "ฮันซาโม แดนซ์ คัมปานี"
   },
   "addr": "서울 강남구 논현로157길 14",
   "addrEn": "14 Nonhyeon-ro 157-gil, Gangnam-gu (Sinsa)",
   "lat": 37.522577,
   "lng": 127.026948,
   "img": "../img/hansamo-card.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/547400501",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%95%9C%EC%82%AC%EB%AA%A8%20%ED%95%9C%EA%B5%AD%EC%A0%84%ED%86%B5%EC%B6%A4%20%EB%B0%B0%EC%9A%B0%EA%B8%B0,37.522577,127.026948",
   "mapName": "한사모 댄스컴퍼니",
   "naverUrl": "https://map.naver.com/p/entry/place/31498424",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.522577,127.026948",
   "addrSource": "한사모 댄스컴퍼니 신사점(압구정) 공개 안내 기준 · trip 카드에는 주소 없음",
   "coordSource": "maps geocode (Kakao Map) · 서울 강남구 논현로157길 14",
   "bookingUrl": "https://regentinter.com/iamregent/#hansamo",
   "bookingLabel": {
    "ko": "사전예약 신청하기 →",
    "en": "Pre-book a class →",
    "th": "จองคลาสล่วงหน้า →"
   },
   "bookingNote": {
    "ko": "iamregent 한사모 사전예약",
    "en": "iamregent Hansamo pre-booking",
    "th": "จองล่วงหน้า ฮันซาโม iamregent"
   },
   "durMin": 90,
   "actType": "activity"
  },
  {
   "id": "gyeongbok",
   "cat": "experience",
   "catColor": "#0D9488",
   "stars": 5,
   "best": true,
   "name": {
    "ko": "경복궁 한복 체험",
    "en": "Gyeongbokgung Hanbok Experience",
    "th": "ชุดฮันบกที่พระราชวังคยองบกกุง"
   },
   "area": {
    "ko": "종로·경복궁",
    "en": "Jongno·Gyeongbokgung",
    "th": "จงโน·คยองบกกุง"
   },
   "addr": "서울 종로구 사직로 161",
   "addrEn": "161 Sajik-ro, Jongno-gu",
   "lat": 37.575904,
   "lng": 126.976842,
   "img": "img/gyeongbok.webp?v=real6",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/18619553",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EA%B2%BD%EB%B3%B5%EA%B6%81%20%ED%95%9C%EB%B3%B5%20%EC%B2%B4%ED%97%98,37.575904,126.976842",
   "mapName": "경복궁",
   "naverUrl": "https://map.naver.com/p/entry/place/11571707",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.575904,126.976842",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 종로구 사직로 161",
   "durMin": 120,
   "actType": "activity"
  },
  {
   "id": "strawberry",
   "cat": "experience",
   "catColor": "#0D9488",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "양평 두물머리 딸기 체험",
    "en": "Yangpyeong Dumulmeori Strawberry Picking",
    "th": "เก็บสตรอว์เบอร์รีที่ยางพยอง Dumulmeori"
   },
   "area": {
    "ko": "양평 (서울 근교)",
    "en": "Yangpyeong (near Seoul)",
    "th": "ยางพยอง (ชานโซล)"
   },
   "addr": "경기 양평군 양서면 두물머리길 108-22",
   "addrEn": "108-22 Dumulmeori-gil, Yangseo-myeon, Yangpyeong-gun, Gyeonggi",
   "lat": 37.536189,
   "lng": 127.31428,
   "img": "img/strawberry.webp",
   "zone": "outskirts",
   "region": "gyeonggi",
   "kakaoUrl": "https://place.map.kakao.com/20126081",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%96%91%ED%8F%89%20%EB%91%90%EB%AC%BC%EB%A8%B8%EB%A6%AC%20%EB%94%B8%EA%B8%B0%20%EC%B2%B4%ED%97%98,37.536189,127.31428",
   "mapName": "두물머리 딸기 체험",
   "naverUrl": "https://map.naver.com/p/entry/place/11846969",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.536189,127.31428",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 경기 양평군 양서면 두물머리길 108-22",
   "bookingUrl": "tel:031-771-0551",
   "bookingLabel": {
    "ko": "전화 예약 →",
    "en": "Call to book →",
    "th": "โทรจอง →"
   },
   "bookingNote": {
    "ko": "농장 전화 예약 031-771-0551",
    "en": "Farm phone booking 031-771-0551",
    "th": "จองทางโทรศัพท์กับฟาร์ม 031-771-0551"
   },
   "phone": "031-771-0551",
   "durMin": 120,
   "actType": "activity"
  },
  {
   "id": "hikr",
   "cat": "kdrama",
   "catColor": "#2563EB",
   "stars": 3,
   "best": false,
   "name": {
    "ko": "하이커 그라운드 (HiKR Ground)",
    "en": "HiKR Ground",
    "th": "HiKR Ground"
   },
   "area": {
    "ko": "종각·청계천",
    "en": "Jonggak·Cheonggyecheon",
    "th": "จงกัก·ชองกเยชอน"
   },
   "addr": "서울 중구 청계천로 40 한국관광공사 1~5층",
   "addrEn": "40 Cheonggyecheon-ro, Jung-gu (KTO 1–5F)",
   "lat": 37.568529,
   "lng": 126.981627,
   "img": "img/hikr.webp?v=real6",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/520168372",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%95%98%EC%9D%B4%EC%BB%A4%20%EA%B7%B8%EB%9D%BC%EC%9A%B4%EB%93%9C%20%28HiKR%20Ground%29,37.568529,126.981627",
   "mapName": "하이커 그라운드",
   "naverUrl": "https://map.naver.com/p/entry/place/1884270356",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.568529,126.981627",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 중구 청계천로 40 한국관광공사 1~5층",
   "durMin": 60,
   "actType": "activity"
  },
  {
   "id": "baegun",
   "cat": "kdrama",
   "catColor": "#2563EB",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "백운시장 · 팔도건어물 (오징어게임)",
    "en": "Baegun Market · Paldo Dried Seafood (Squid Game)",
    "th": "ตลาดแพกอุน · ร้านปลาแห้งพัลโด (Squid Game)"
   },
   "area": {
    "ko": "도봉·쌍문동",
    "en": "Dobong·Ssangmun",
    "th": "โดบง·ซังมุนดง"
   },
   "addr": "서울 도봉구 삼양로154길 36",
   "addrEn": "36 Samyang-ro 154-gil, Dobong-gu (Paldo Dried Seafood)",
   "lat": 37.655566,
   "lng": 127.015282,
   "img": "img/baegun.webp",
   "zone": "outskirts",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1092685429",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%B0%B1%EC%9A%B4%EC%8B%9C%EC%9E%A5%20%C2%B7%20%ED%8C%94%EB%8F%84%EA%B1%B4%EC%96%B4%EB%AC%BC%20%28%EC%98%A4%EC%A7%95%EC%96%B4%EA%B2%8C%EC%9E%84%29,37.655566,127.015282",
   "mapName": "백운시장",
   "naverUrl": "https://map.naver.com/p/entry/place/1094100292",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.655566,127.015282",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 도봉구 삼양로154길 36",
   "durMin": 30,
   "actType": "photo"
  },
  {
   "id": "cussw",
   "cat": "kdrama",
   "catColor": "#2563EB",
   "stars": 3,
   "ai": true,
   "best": false,
   "name": {
    "ko": "CU 쌍문우이천점 (오징어게임)",
    "en": "CU Ssangmun Uicheon (Squid Game)",
    "th": "CU ซังมุนอึยชอน (Squid Game)"
   },
   "area": {
    "ko": "도봉·쌍문동",
    "en": "Dobong·Ssangmun",
    "th": "โดบง·ซังมุนดง"
   },
   "addr": "서울 도봉구 우이천로39길 11",
   "addrEn": "11 Uicheon-ro 39-gil, Dobong-gu",
   "lat": 37.649775,
   "lng": 127.020039,
   "img": "img/cussw.webp",
   "zone": "outskirts",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1759016691",
   "kakaoToUrl": "https://map.kakao.com/link/to/CU%20%EC%8C%8D%EB%AC%B8%EC%9A%B0%EC%9D%B4%EC%B2%9C%EC%A0%90%20%28%EC%98%A4%EC%A7%95%EC%96%B4%EA%B2%8C%EC%9E%84%29,37.649775,127.020039",
   "mapName": "CU 쌍문우이천점",
   "naverUrl": "https://map.naver.com/p/entry/place/88142583",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.649775,127.020039",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 도봉구 우이천로39길 11",
   "durMin": 20,
   "actType": "photo"
  },
  {
   "id": "tapgol",
   "cat": "kdrama",
   "catColor": "#2563EB",
   "stars": 3,
   "best": false,
   "name": {
    "ko": "탑골공원 (오징어게임 시즌2)",
    "en": "Tapgol Park (Squid Game S2)",
    "th": "สวนทับโกล (Squid Game ซีซัน 2)"
   },
   "area": {
    "ko": "종로·종각",
    "en": "Jongno·Jonggak",
    "th": "จงโน·จงกัก"
   },
   "addr": "서울 종로구 종로 99",
   "addrEn": "99 Jong-ro, Jongno-gu",
   "lat": 37.570612,
   "lng": 126.988059,
   "img": "img/tapgol.webp?v=real6",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/8625328",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%83%91%EA%B3%A8%EA%B3%B5%EC%9B%90%20%28%EC%98%A4%EC%A7%95%EC%96%B4%EA%B2%8C%EC%9E%84%20%EC%8B%9C%EC%A6%8C2%29,37.570612,126.988059",
   "mapName": "탑골공원",
   "naverUrl": "https://map.naver.com/p/entry/place/1633146093",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.570612,126.988059",
   "addrSource": "trip index.html HSP_SPOTS",
   "coordSource": "maps geocode (Kakao Map) · 서울 종로구 종로 99",
   "durMin": 30,
   "actType": "photo"
  },
  {
   "id": "starfield",
   "cat": "other",
   "catColor": "#64748B",
   "stars": 5,
   "ai": true,
   "best": true,
   "name": {
    "ko": "별마당 도서관",
    "en": "Starfield Library (COEX)",
    "th": "หอสมุดสตาร์ฟิลด์ (Starfield Library)"
   },
   "area": {
    "ko": "삼성동 · 코엑스몰",
    "en": "Samseong-dong · COEX Mall",
    "th": "ซัมซองดง · ห้าง COEX"
   },
   "addr": "서울 강남구 영동대로 513 스타필드 코엑스몰 B1",
   "addrEn": "B1 Starfield COEX Mall, 513 Yeongdong-daero, Gangnam-gu",
   "lat": 37.51006,
   "lng": 127.06016,
   "img": "img/starfield.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/2104663194",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%B3%84%EB%A7%88%EB%8B%B9%20%EB%8F%84%EC%84%9C%EA%B4%80,37.51006,127.06016",
   "mapName": "별마당 도서관",
   "naverUrl": "https://map.naver.com/p/entry/place/214665616",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.51006,127.06016",
   "addrSource": "starfield.co.kr 공식 · visitseoul KOP026558 · 2026-12-29",
   "coordSource": "OSM Nominatim 별마당도서관 way 837196099 (37.51006, 127.06016)",
   "durMin": 30,
   "actType": "photo"
  },
  {
   "id": "daeseong",
   "cat": "food",
   "catColor": "#EA580C",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "대성식당",
    "en": "Daeseong Sikdang (Nakgopsae)",
    "th": "แดซองซิกดัง (นักกบแซ)"
   },
   "area": {
    "ko": "종로3가 · 세운상가",
    "en": "Jongno 3-ga · Sewoon Arcade",
    "th": "จงโนซัมกา · เซอุนอาร์เคด"
   },
   "addr": "서울 종로구 종로26길 14-3",
   "addrEn": "14-3 Jongno 26-gil, Jongno-gu",
   "lat": 37.56966,
   "lng": 126.99471,
   "img": "img/daeseong.webp",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/15992450",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%8C%80%EC%84%B1%EC%8B%9D%EB%8B%B9,37.56966,126.99471",
   "mapName": "대성식당",
   "naverUrl": "https://map.naver.com/p/entry/place/17938667",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.56966,126.99471",
   "addrSource": "daeseong sikdang place listing (exa.ai 2026-12: 영업중 11:30–21:50, 평점 4.2) · 2026-12-29",
   "coordSource": "place listing (37.56966, 126.99471)",
   "durMin": 60,
   "actType": "food",
   "meal": "dinner"
  },
  {
   "id": "hyangho-bts",
   "cat": "bts",
   "catColor": "#7C3AED",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "강릉 향호해변 BTS 버스정류장",
    "en": "BTS Bus Stop at Hyangho Beach",
    "th": "ป้ายรถเมล์ BTS หาดฮยังโฮ"
   },
   "area": {
    "ko": "강릉 · 주문진",
    "en": "Gangneung · Jumunjin",
    "th": "คังนึง · จูมุนจิน"
   },
   "addr": "강원특별자치도 강릉시 주문진읍 주문북로 222-30",
   "addrEn": "222-30 Jumunbuk-ro, Jumunjin-eup, Gangneung-si, Gangwon",
   "lat": 37.91294,
   "lng": 128.81651,
   "img": "img/hyangho-bts.webp",
   "zone": "etc",
   "region": "gangwon",
   "kakaoUrl": "https://place.map.kakao.com/12644363",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EA%B0%95%EB%A6%89%20%ED%96%A5%ED%98%B8%ED%95%B4%EB%B3%80%20BTS%20%EB%B2%84%EC%8A%A4%EC%A0%95%EB%A5%98%EC%9E%A5,37.91294,128.81651",
   "mapName": "향호해변",
   "naverUrl": "https://map.naver.com/p/entry/place/15698326",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.91294,128.81651",
   "addrSource": "강릉시 무장애관광센터 관광지 상세 (주소·문의 033-640-5420) · K-Traveler 3542992 · 2026-12-29",
   "coordSource": "Hyangho Beach (37.91294, 128.81651, Hyangho-ri, Jumunjin-eup)",
   "durMin": 20,
   "actType": "photo"
  },
  {
   "id": "nseoultower",
   "cat": "other",
   "catColor": "#64748B",
   "stars": 5,
   "ai": true,
   "best": true,
   "name": {
    "ko": "YTN서울타워",
    "en": "YTN Seoul Tower",
    "th": "YTN Seoul Tower (หอคอยโซล)"
   },
   "area": {
    "ko": "남산 · 용산",
    "en": "Namsan · Yongsan",
    "th": "นัมซาน · ยงซาน"
   },
   "addr": "서울 용산구 남산공원길 105",
   "addrEn": "105 Namsangongwon-gil, Yongsan-gu",
   "lat": 37.55127,
   "lng": 126.98828,
   "img": "img/nseoultower.webp",
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1913983226",
   "kakaoToUrl": "https://map.kakao.com/link/to/YTN%EC%84%9C%EC%9A%B8%ED%83%80%EC%9B%8C,37.55127,126.98828",
   "mapName": "YTN서울타워",
   "naverUrl": "https://map.naver.com/p/entry/place/38345004",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.55127,126.98828",
   "addrSource": "scheduled-iamregent-hotspot-weekly 2026-12-31 (YTN rename 2027-01-01 · observatory closed Jan–Mar 2027)",
   "coordSource": "Kakao Map YTN서울타워 37.55127,126.98821 · 기존 핀 유지 (2026-12-29)",
   "durMin": 90,
   "actType": "photo"
  },
  {
   "id": "seoulsky",
   "cat": "other",
   "catColor": "#64748B",
   "stars": 5,
   "ai": true,
   "best": true,
   "name": {
    "ko": "서울스카이 (롯데월드타워 117~123층)",
    "en": "Seoul Sky (Lotte World Tower 117–123F)",
    "th": "Seoul Sky (ลอตเต้เวิลด์ทาวเวอร์ ชั้น 117–123)"
   },
   "area": {
    "ko": "잠실 · 송파",
    "en": "Jamsil · Songpa",
    "th": "ชัมซิล · ซงพา"
   },
   "addr": "서울 송파구 올림픽로 300 롯데월드타워 117~123층",
   "addrEn": "117–123F, Lotte World Tower, 300 Olympic-ro, Songpa-gu",
   "lat": 37.51254,
   "lng": 127.10265,
   "img": "img/seoulsky.webp",
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/680691609",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%84%9C%EC%9A%B8%EC%8A%A4%EC%B9%B4%EC%9D%B4%20%28%EB%A1%AF%EB%8D%B0%EC%9B%94%EB%93%9C%ED%83%80%EC%9B%8C%20117~123%EC%B8%B5%29,37.51254,127.10265",
   "mapName": "서울스카이",
   "naverUrl": "https://map.naver.com/p/entry/place/303218356",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.51254,127.10265",
   "addrSource": "visitseoul KON033216 · lwt.co.kr · 2026-12-29",
   "coordSource": "OSM Nominatim 서울스카이 (37.51254, 127.10265)",
   "durMin": 90,
   "actType": "photo"
  },
  {
   "id": "gyeongui-forest",
   "cat": "other",
   "catColor": "#64748B",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "경의선숲길 (연트럴파크)",
    "en": "Gyeongui Line Forest Park (Yeontral Park)",
    "th": "สวนป่ารถไฟคยองอึย (Yeontral Park)"
   },
   "area": {
    "ko": "연남동 · 마포",
    "en": "Yeonnam-dong · Mapo",
    "th": "ยอนนัมดง · มาโพ"
   },
   "addr": "서울 마포구 연남동 경의선숲길",
   "addrEn": "Gyeongui Line Forest Park, Yeonnam-dong, Mapo-gu",
   "lat": 37.56195,
   "lng": 126.92283,
   "img": "img/gyeongui-forest.webp",
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/27388917",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EA%B2%BD%EC%9D%98%EC%84%A0%EC%88%B2%EA%B8%B8%20%28%EC%97%B0%ED%8A%B8%EB%9F%B4%ED%8C%8C%ED%81%AC%29,37.56195,126.92283",
   "mapName": "경의선숲길",
   "naverUrl": "https://map.naver.com/p/entry/place/37992172",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.56195,126.92283",
   "addrSource": "parks.seoul.go.kr/content.do?key=2604300008 (서울시 푸른도시국) · 2026-12-29",
   "coordSource": "Gyeongui Line Forest Park (Yeonnam-dong, 37.56195, 126.92283)",
   "durMin": 40,
   "actType": "photo"
  },
  {
   "id": "tukseom",
   "cat": "other",
   "catColor": "#64748B",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "뚝섬한강공원",
    "en": "Ttukseom Hangang Park",
    "th": "สวนตุกซอม ริมแม่น้ำฮัน"
   },
   "area": {
    "ko": "광진 · 자양동",
    "en": "Gwangjin · Jayang-dong",
    "th": "ควังจิน · จายังดง"
   },
   "addr": "서울 광진구 강변북로 139 (뚝섬한강공원)",
   "addrEn": "139 Gangbyeonbuk-ro, Gwangjin-gu (Ttukseom Hangang Park)",
   "lat": 37.52983,
   "lng": 127.06811,
   "img": "img/tukseom.webp",
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/8136085",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%9A%9D%EC%84%AC%ED%95%9C%EA%B0%95%EA%B3%B5%EC%9B%90,37.52983,127.06811",
   "mapName": "뚝섬한강공원",
   "naverUrl": "https://map.naver.com/p/entry/place/13416890",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.52983,127.06811",
   "addrSource": "한강버스 hgbus.co.kr (뚝섬 선착장) · visitseoul · 2026-12-29",
   "coordSource": "OSM Nominatim 뚝섬한강공원 (37.52983, 127.06811)",
   "durMin": 60,
   "actType": "photo"
  },
  {
   "id": "eunseol",
   "cat": "food",
   "catColor": "#EA580C",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "은설설렁탕",
    "en": "Eunsul Seolleongtang",
    "th": "อึนซอลซอลลองตัง"
   },
   "area": {
    "ko": "북촌 · 삼청동",
    "en": "Bukchon · Samcheong-dong",
    "th": "บุกชอน · ซัมชองดง"
   },
   "addr": "서울 종로구 북촌로5가길 44-6",
   "addrEn": "44-6 Bukchon-ro 5ga-gil, Jongno-gu",
   "lat": 37.58157,
   "lng": 126.98159,
   "img": "img/eunseol.webp",
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1792877961",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%9D%80%EC%84%A4%EC%84%A4%EB%A0%81%ED%83%95,37.58157,126.98159",
   "mapName": "은설설렁탕",
   "naverUrl": "https://map.naver.com/p/entry/place/1788911444",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.58157,126.98159",
   "addrSource": "행안부 LOCALDATA · 네이버 플레이스(11:00–17:00, 라스트오더 16:00) · 2026-12-29",
   "coordSource": "place listing (37.58157, 126.98159)",
   "durMin": 50,
   "actType": "food",
   "meal": "both"
  },
  {
   "id": "suyeonsanbang",
   "cat": "other",
   "catColor": "#64748B",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "수연산방",
    "en": "Suyeonsanbang",
    "th": "ซูยอนซันบัง"
   },
   "area": {
    "ko": "성북동",
    "en": "Seongbuk-dong",
    "th": "ซองบุกดง"
   },
   "addr": "서울 성북구 성북로26길 8",
   "addrEn": "8 Seongbuk-ro 26-gil, Seongbuk-gu",
   "lat": 37.59498,
   "lng": 126.99497,
   "img": "img/suyeonsanbang.webp",
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/7940056",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%88%98%EC%97%B0%EC%82%B0%EB%B0%A9,37.59498,126.99497",
   "mapName": "수연산방",
   "naverUrl": "https://map.naver.com/p/entry/place/11569524",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.59498,126.99497",
   "addrSource": "visitseoul KOP000979 · ktourmap 1664105 (수~금 11:30–17:50 · 토·일 ~19:50 · 월·화 휴무) · 2026-12-29",
   "coordSource": "OSM Nominatim 수연산방 (37.59498, 126.99497)",
   "durMin": 60,
   "actType": "cafe"
  },
  {
   "id": "club-nb2",
   "cat": "nightlife",
   "catColor": "#C026D3",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "클럽nb2",
    "en": "Club NB2",
    "th": "Club NB2"
   },
   "area": {
    "ko": "홍대 · 상수",
    "en": "Hongdae · Sangsu",
    "th": "ฮงแด · ซังซู"
   },
   "addr": "서울 마포구 와우산로 72",
   "addrEn": "72 Wausan-ro, Mapo-gu (B1)",
   "lat": 37.5508807,
   "lng": 126.9233023,
   "img": "img/club-nb2.webp",
   "zone": "hongdae",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1600511760",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%81%B4%EB%9F%BDnb2,37.5508807,126.9233023",
   "mapName": "클럽nb2",
   "naverUrl": "https://map.naver.com/p/entry/place/1997012705",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5508807,126.9233023",
   "addrSource": "네이버 플레이스·Google Maps (클럽nb2) · 2026-12-29",
   "coordSource": "Google Maps 클럽nb2 (37.5508807, 126.9233023)",
   "durMin": 120,
   "actType": "club"
  },
  {
   "id": "club-ocean",
   "cat": "nightlife",
   "catColor": "#C026D3",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "클럽오션",
    "en": "Club Ocean",
    "th": "Club Ocean"
   },
   "area": {
    "ko": "홍대 · 상수",
    "en": "Hongdae · Sangsu",
    "th": "ฮงแด · ซังซู"
   },
   "addr": "서울 마포구 잔다리로 6",
   "addrEn": "6 Jandari-ro, Mapo-gu (B1)",
   "lat": 37.5509205,
   "lng": 126.9225296,
   "img": "img/club-ocean.webp",
   "zone": "hongdae",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/73598499",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%81%B4%EB%9F%BD%EC%98%A4%EC%85%98,37.5509205,126.9225296",
   "mapName": "클럽오션",
   "naverUrl": "https://map.naver.com/p/entry/place/1018322899",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5509205,126.9225296",
   "addrSource": "네이버 플레이스·Google Maps (클럽오션) · 2026-12-29",
   "coordSource": "Google Maps 클럽오션 (37.5509205, 126.9225296)",
   "durMin": 120,
   "actType": "club"
  },
  {
   "id": "club-bermuda",
   "cat": "nightlife",
   "catColor": "#C026D3",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "클럽 버뮤다",
    "en": "Club Bermuda",
    "th": "Club Bermuda"
   },
   "area": {
    "ko": "홍대 · 상수",
    "en": "Hongdae · Sangsu",
    "th": "ฮงแด · ซังซู"
   },
   "addr": "서울 마포구 와우산로 70",
   "addrEn": "70 Wausan-ro, Mapo-gu (B1–2)",
   "lat": 37.5505946,
   "lng": 126.9232083,
   "img": "img/club-bermuda.webp",
   "zone": "hongdae",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/956705122",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%81%B4%EB%9F%BD%20%EB%B2%84%EB%AE%A4%EB%8B%A4,37.5505946,126.9232083",
   "mapName": "클럽 버뮤다",
   "naverUrl": "https://map.naver.com/p/entry/place/1200673639",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5505946,126.9232083",
   "addrSource": "네이버 플레이스·Google Maps (홍대클럽 버뮤다) · 2026-12-29",
   "coordSource": "Google Maps 홍대클럽 버뮤다 (37.5505946, 126.9232083)",
   "durMin": 120,
   "actType": "club"
  },
  {
   "id": "club-sabotage",
   "cat": "nightlife",
   "catColor": "#C026D3",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "클럽 사보타지",
    "en": "Club Sabotage",
    "th": "Club Sabotage"
   },
   "area": {
    "ko": "홍대 · 상수",
    "en": "Hongdae · Sangsu",
    "th": "ฮงแด · ซังซู"
   },
   "addr": "서울 마포구 와우산로17길 22",
   "addrEn": "22 Wausan-ro 17-gil, Mapo-gu (B1)",
   "lat": 37.5502908,
   "lng": 126.9217844,
   "img": "img/club-sabotage.webp",
   "zone": "hongdae",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/27417898",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%81%B4%EB%9F%BD%20%EC%82%AC%EB%B3%B4%ED%83%80%EC%A7%80,37.5502908,126.9217844",
   "mapName": "클럽 사보타지",
   "naverUrl": "https://map.naver.com/p/entry/place/1695201915",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5502908,126.9217844",
   "addrSource": "네이버 플레이스·Google Maps (홍대 힙합 클럽 사보타지) · 2026-12-29",
   "coordSource": "Google Maps 홍대 힙합 클럽 사보타지 (37.5502908, 126.9217844)",
   "durMin": 120,
   "actType": "club"
  },
  {
   "id": "sinkhole",
   "cat": "nightlife",
   "catColor": "#C026D3",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "싱크홀",
    "en": "Sinkhole",
    "th": "Sinkhole"
   },
   "area": {
    "ko": "홍대 · 상수",
    "en": "Hongdae · Sangsu",
    "th": "ฮงแด · ซังซู"
   },
   "addr": "서울 마포구 잔다리로 10",
   "addrEn": "10 Jandari-ro, Mapo-gu (B1)",
   "lat": 37.5508737,
   "lng": 126.9219968,
   "img": "img/sinkhole.webp",
   "zone": "hongdae",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/804788904",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%8B%B1%ED%81%AC%ED%99%80,37.5508737,126.9219968",
   "mapName": "싱크홀",
   "naverUrl": "https://map.naver.com/p/entry/place/1495753373",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5508737,126.9219968",
   "addrSource": "네이버 플레이스·Google Maps (싱크홀) · 2026-12-29",
   "coordSource": "Google Maps 싱크홀 (37.5508737, 126.9219968)",
   "durMin": 120,
   "actType": "club"
  },
  {
   "id": "club-purple",
   "cat": "nightlife",
   "catColor": "#C026D3",
   "stars": 4,
   "ai": true,
   "best": false,
   "name": {
    "ko": "퍼플",
    "en": "Purple",
    "th": "Purple"
   },
   "area": {
    "ko": "홍대 · 상수",
    "en": "Hongdae · Sangsu",
    "th": "ฮงแด · ซังซู"
   },
   "addr": "서울 마포구 와우산로17길 25",
   "addrEn": "25 Wausan-ro 17-gil, Mapo-gu (B1)",
   "lat": 37.5500439,
   "lng": 126.9214171,
   "img": "img/club-purple.webp",
   "zone": "hongdae",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/113393852",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%8D%BC%ED%94%8C,37.5500439,126.9214171",
   "mapName": "퍼플",
   "naverUrl": "https://map.naver.com/p/entry/place/2028151620",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5500439,126.9214171",
   "addrSource": "네이버 플레이스·Google Maps (클럽퍼플) · 2026-12-29",
   "coordSource": "Google Maps 클럽퍼플 (37.5500439, 126.9214171)",
   "durMin": 120,
   "actType": "club"
  },
  {
   "id": "fortune-sangsu",
   "cat": "fortune",
   "catColor": "#4F46E5",
   "areaOnly": true,
   "name": {
    "ko": "운명전쟁49 · 상수역 권역",
    "en": "Battle of Fates · Sangsu Area",
    "th": "ตามรอย Battle of Fates · ย่านซังซู"
   },
   "area": {
    "ko": "서울 마포구 상수동 일대",
    "en": "Sangsu-dong, Mapo-gu, Seoul",
    "th": "ย่านซังซู-ดง มาพอ โซล"
   },
   "desc": {
    "ko": "《운명전쟁49》 최종 2위 설화가 상수역 인근에서 활동해 방송 이후 화제가 된 권역이에요. 개인 신당은 상세 주소를 공개하지 않으며 사전 예약제로 운영돼요.",
    "en": "The area around Sangsu Station that drew attention after Seolhwa, runner-up of Destiny War 49, was featured on the show. Individual shrines do not publish their addresses and take visits by reservation only.",
    "th": "ย่านรอบสถานีซังซูที่ได้รับความสนใจหลังรายการ เพราะซอลฮวา (รองชนะเลิศ Destiny War 49) ประกอบอาชีพอยู่ใกล้สถานีซังซู สำนักส่วนตัวไม่เปิดเผยที่อยู่และให้เข้าชมแบบนัดหมายล่วงหน้าเท่านั้น"
   },
   "notice": {
    "ko": "권역 참고용 · 개인 신당 상세 주소 비공개 · 무단 방문 금지",
    "en": "Area reference only · private shrine addresses are not published · no unannounced visits",
    "th": "ใช้เป็นข้อมูลอ้างอิงย่านเท่านั้น · ไม่เปิดเผยที่อยู่สำนักส่วนตัว · ห้ามเข้าชมโดยไม่นัดหมาย"
   },
   "lat": 37.54785,
   "lng": 126.92153,
   "zone": "hongdae",
   "region": "seoul",
   "searchKo": "상수역",
   "durMin": 60,
   "actType": "fortune",
   "mapName": "상수역",
   "naverUrl": "https://map.naver.com/p/entry/place/13479524",
   "kakaoUrl": "https://place.map.kakao.com/21160855",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.54785,126.92153"
  },
  {
   "id": "fortune-jongno",
   "cat": "fortune",
   "catColor": "#4F46E5",
   "areaOnly": true,
   "name": {
    "ko": "운명전쟁49 · 종로·창신 권역",
    "en": "Battle of Fates · Jongno–Changsin Area",
    "th": "ตามรอย Battle of Fates · ย่านจงโน–ชังชิน"
   },
   "area": {
    "ko": "서울 종로구 창신동 일대",
    "en": "Changsin-dong, Jongno-gu, Seoul",
    "th": "ย่านชังชิน-ดง จงโน-กู โซล"
   },
   "desc": {
    "ko": "오래된 노상 점집과 전통 철학관, 전통 신당의 흔적이 함께 남아 있는 서울 도심 권역이에요. 종로·청계천은 산책길 점술 문화, 창신·동묘(신당동) 일대는 전통 신당·무속의 흔적이 있는 곳이에요.",
    "en": "A central Seoul area where old street fortune stalls, traditional philosophy houses and shaman-shrine traces sit together: Jongno·Cheonggyecheon for street fortune culture, and Changsin·Dongmyo (Sindang-dong) for shaman tradition.",
    "th": "ย่านใจกลางโซลที่มีแผงดูดวงริมทาง บ้านปรัชญาโบราณ และร่องรอยศาลเจ้าหมอผีอยู่ด้วยกัน — จงโน·ชองกเยชอนเป็นวัฒนธรรมดูดวงริมทาง ส่วนชังชิน·ดงมโย (ซินดัง-ดง) มีร่องรอยศาลเจ้าและความเชื่อหมอผี"
   },
   "notice": {
    "ko": "권역 참고용 · 개인 신당 상세 주소 비공개 · 무단 방문 금지",
    "en": "Area reference only · private shrine addresses are not published · no unannounced visits",
    "th": "ใช้เป็นข้อมูลอ้างอิงย่านเท่านั้น · ไม่เปิดเผยที่อยู่สำนักส่วนตัว · ห้ามเข้าชมโดยไม่นัดหมาย"
   },
   "lat": 37.57933,
   "lng": 127.01508,
   "zone": "etc",
   "region": "seoul",
   "searchKo": "창신역",
   "durMin": 60,
   "actType": "fortune",
   "mapName": "창신역",
   "naverUrl": "https://map.naver.com/p/entry/place/13179720",
   "kakaoUrl": "https://place.map.kakao.com/21160671",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.57933,127.01508"
  },
  {
   "id": "fortune-yongsan",
   "cat": "fortune",
   "catColor": "#4F46E5",
   "areaOnly": true,
   "name": {
    "ko": "운명전쟁49 · 삼각지·이태원 권역",
    "en": "Battle of Fates · Samgakji–Itaewon Area",
    "th": "ตามรอย Battle of Fates · ย่านซัมกักจี–อีแทวอน"
   },
   "area": {
    "ko": "서울 용산구 삼각지·이태원 일대",
    "en": "Samgakji·Itaewon, Yongsan-gu, Seoul",
    "th": "ย่านซัมกักจี·อีแทวอน ยงซาน-กู โซล"
   },
   "desc": {
    "ko": "사주·타로 카페가 여럿 모여 있고 외국인 여행자 응대가 많은 용산구 권역이에요. 방문 전 공개된 공식 안내로 운영 여부를 확인하세요.",
    "en": "A Yongsan-gu area with several saju and tarot cafés that welcomes many international visitors — check public official notices before visiting.",
    "th": "ย่านในยงซาน-กูที่มีคาเฟ่ซาจูและไพ่ทาโรต์หลายแห่งและรองรับนักท่องเที่ยวต่างชาติมาก — โปรดตรวจสอบประกาศทางการก่อนไป"
   },
   "notice": {
    "ko": "권역 참고용 · 개인 신당 상세 주소 비공개 · 무단 방문 금지",
    "en": "Area reference only · private shrine addresses are not published · no unannounced visits",
    "th": "ใช้เป็นข้อมูลอ้างอิงย่านเท่านั้น · ไม่เปิดเผยที่อยู่สำนักส่วนตัว · ห้ามเข้าชมโดยไม่นัดหมาย"
   },
   "lat": 37.53551,
   "lng": 126.97411,
   "zone": "etc",
   "region": "seoul",
   "searchKo": "삼각지역",
   "durMin": 60,
   "actType": "fortune",
   "mapName": "삼각지역",
   "naverUrl": "https://map.naver.com/p/entry/place/13479445",
   "kakaoUrl": "https://place.map.kakao.com/25048776",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.53551,126.97411"
  },
  {
   "id": "fortune-cheonan",
   "cat": "fortune",
   "catColor": "#4F46E5",
   "areaOnly": true,
   "name": {
    "ko": "윤대만 · 신록당 — 천안 권역",
    "en": "Yoon Dae-man · Sinrokdang — Cheonan Area",
    "th": "ยุน แดมัน · ซินรกดัง — ย่านช็อนอัน"
   },
   "area": {
    "ko": "충남 천안시 동남구 다가동 인근 · 천안시청 위치 표시",
    "en": "near Daga-dong, Dongnam-gu, Cheonan, Chungnam · pinned at Cheonan City Hall",
    "th": "ใกล้ตากาดง เขตทงนัม ช็อนอัน · ปักหมุดที่ศาลาว่าการเมืองช็อนอัน"
   },
   "desc": {
    "ko": "《운명전쟁49》 최종 우승자 윤대만의 신당 '신록당'이 있는 충남 천안시 동남구 다가동 인근 권역이에요. 국악인 출신 박수무당으로 서울시무형문화재 제41호 송서율창 이수자이자 경기민요 전수자예요.",
    "en": "The area near Daga-dong, Dongnam-gu, Cheonan, Chungnam — home to Sinrokdang, the shrine of Yoon Dae-man, final winner of Destiny War 49. He is a paksu-mudang (male shaman) from a traditional Korean music background, a holder of Seoul Intangible Cultural Heritage No. 41 (Songseo Yulchang) and a transmitter of Gyeonggi folk songs.",
    "th": "ย่านใกล้ตากาดง เขตทงนัม เมืองช็อนอัน จังหวัดชุงนัม ที่ตั้งของสำนักซินรกดังของยุน แดมัน ผู้ชนะเลิศ Destiny War 49 เขาเป็นพักซูมูดัง (หมอผีชาย) อดีตนักดนตรีพื้นเมืองเกาหลี ผู้สืบทอดมรดกวัฒนธรรม Seoul No. 41 (Songseo Yulchang) และผู้สืบทอดเพลงพื้นบ้านคย็องกี"
   },
   "notice": {
    "ko": "신당·개인 주거지 사생활 보호와 무단 방문 방지를 위해 정확한 주소 대신 대표 권역인 천안시청 위치에 표시합니다.",
    "en": "To protect the privacy of the shrine and private residence and to prevent unannounced visits, this is marked at the representative area, Cheonan City Hall, instead of the exact address.",
    "th": "เพื่อคุ้มครองความเป็นส่วนตัวของสำนักและที่พักส่วนบุคคล และป้องกันการเข้าชมโดยไม่นัดหมาย จึงแสดงที่ศาลาว่าการเมืองช็อนอันซึ่งเป็นพื้นที่ตัวแทน แทนที่อยู่ที่แน่นอน"
   },
   "lat": 36.815068,
   "lng": 127.113912,
   "zone": "etc",
   "region": "chungcheong",
   "searchKo": "천안시청",
   "durMin": 60,
   "actType": "fortune",
   "mapName": "천안시청",
   "naverUrl": "https://map.naver.com/p/entry/place/11627797",
   "kakaoUrl": "https://place.map.kakao.com/8090721",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=36.815068,127.113912"
  },
  {
   "id": "fortune-daejeon",
   "cat": "fortune",
   "catColor": "#4F46E5",
   "areaOnly": true,
   "name": {
    "ko": "지선도령 · 화초당 — 대전 권역",
    "en": "Jiseon Doryeong · Hwachodang — Daejeon Area",
    "th": "จีซอนโดยอง · ฮวาโชดัง — ย่านแทจ็อน"
   },
   "area": {
    "ko": "대전 중구 대전역 인근 · 대전시청 위치 표시",
    "en": "near Daejeon Station, Jung-gu, Daejeon · pinned at Daejeon City Hall",
    "th": "ใกล้สถานีแทจ็อน เขตจุง แทจ็อน · ปักหมุดที่ศาลาว่าการเมืองแทจ็อน"
   },
   "desc": {
    "ko": "《운명전쟁49》 TOP12 '지선도령'의 신당 '화초당'이 있는 대전 중구 대전역 인근 권역이에요. 방송 당시 18세 '막내 무당'으로, 어린 나이에 작두를 탄 '신동'으로 소개된 화제의 인물이에요.",
    "en": "The area near Daejeon Station, Jung-gu — home to Hwachodang, the shrine of Jiseon Doryeong, a Top 12 finalist on Destiny War 49. The show's youngest shaman (18 at the time), introduced as a prodigy who took the jakdu blade at an early age.",
    "th": "ย่านใกล้สถานีแทจ็อน เขตจุง ที่ตั้งของสำนักฮวาโชดังของจีซอนโดยอง (TOP12 ใน Destiny War 49) หมอผีที่อายุน้อยที่สุดในรายการ (18 ปีตอนถ่ายทำ) ถูกแนะนำว่าเป็นอัจฉริยะที่เหยียบคมดาบ (จักดู) ตั้งแต่อายุน้อย"
   },
   "notice": {
    "ko": "신당·개인 주거지 사생활 보호와 무단 방문 방지를 위해 정확한 주소 대신 대표 권역인 대전시청 위치에 표시합니다.",
    "en": "To protect the privacy of the shrine and private residence and to prevent unannounced visits, this is marked at the representative area, Daejeon City Hall, instead of the exact address.",
    "th": "เพื่อคุ้มครองความเป็นส่วนตัวของสำนักและที่พักส่วนบุคคล และป้องกันการเข้าชมโดยไม่นัดหมาย จึงแสดงที่ศาลาว่าการเมืองแทจ็อนซึ่งเป็นพื้นที่ตัวแทน แทนที่อยู่ที่แน่นอน"
   },
   "lat": 36.350539,
   "lng": 127.384835,
   "zone": "etc",
   "region": "chungcheong",
   "searchKo": "대전광역시청",
   "durMin": 60,
   "actType": "fortune",
   "mapName": "대전광역시청",
   "naverUrl": "https://map.naver.com/p/entry/place/11627823",
   "kakaoUrl": "https://place.map.kakao.com/11305938",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=36.350539,127.384835"
  },
  {
   "id": "bt21-lovehouse",
   "cat": "bts",
   "catColor": "#7C3AED",
   "stars": 5,
   "ai": false,
   "best": false,
   "name": {
    "ko": "BT21 10주년 팝업 LOVE HOUSE",
    "en": "BT21 10th Anniversary Pop-up 'LOVE HOUSE'",
    "th": "ป๊อปอัป BT21 ครบรอบ 10 ปี LOVE HOUSE"
   },
   "area": {
    "ko": "홍대 · 케이팝스퀘어",
    "en": "Hongdae · K-Pop Square",
    "th": "ฮงแด · เคป็อปสแควร์"
   },
   "addr": "서울 마포구 양화로 141 L7홍대 케이팝스퀘어",
   "addrEn": "141 Yanghwa-ro, Mapo-gu (L7 Hongdae, K-Pop Square)",
   "lat": 37.5556155,
   "lng": 126.9215951,
   "zone": "hongdae",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1794305819",
   "kakaoToUrl": "https://map.kakao.com/link/to/BT21%2010%EC%A3%BC%EB%85%84%20%ED%8C%9D%EC%97%85%20LOVE%20HOUSE,37.5556155,126.9215951",
   "mapName": "BT21 LOVE HOUSE",
   "naverUrl": "https://map.naver.com/p/entry/place/1300831646",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5556155,126.9215951",
   "addrSource": "scheduled-iamregent-hotspot-weekly 2026-12-31 · 케이팝스퀘어 홍대 (L7홍대)",
   "coordSource": "Google Maps geocode 양화로 141 (37.5556155, 126.9215951) · 2026-12-31",
   "durMin": 45,
   "actType": "photo"
  },
  {
   "id": "seoul-skate",
   "cat": "experience",
   "catColor": "#0D9488",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "서울광장 스케이트장",
    "en": "Seoul Plaza Ice Rink (SEOUL ON ICE)",
    "th": "ลานสเก็ตน้ำแข็งจัตุรัสโซล"
   },
   "area": {
    "ko": "시청 · 서울광장",
    "en": "City Hall · Seoul Plaza",
    "th": "ซีติฮอลล์ · จัตุรัสโซล"
   },
   "addr": "서울 중구 세종대로 110 서울광장",
   "addrEn": "Seoul Plaza, 110 Sejong-daero, Jung-gu",
   "lat": 37.5655675,
   "lng": 126.978014,
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/9115864",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%84%9C%EC%9A%B8%EA%B4%91%EC%9E%A5%20%EC%8A%A4%EC%BC%80%EC%9D%B4%ED%8A%B8%EC%9E%A5,37.5655675,126.978014",
   "mapName": "서울광장 스케이트장",
   "naverUrl": "https://map.naver.com/p/entry/place/1031006834",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5655675,126.978014",
   "addrSource": "scheduled-iamregent-hotspot-weekly 2026-12-31 · 서울광장 (시청역 5번 출구)",
   "coordSource": "Google Maps geocode 서울광장 (37.5655675, 126.978014) · 2026-12-31",
   "durMin": 60,
   "actType": "activity"
  },
  {
   "id": "seoul-lantern",
   "cat": "experience",
   "catColor": "#0D9488",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "서울빛초롱축제",
    "en": "Seoul Lantern Festival",
    "th": "เทศกาลโคมไฟโซล"
   },
   "area": {
    "ko": "청계천 · 청계광장~삼일교",
    "en": "Cheonggyecheon · Cheonggye Plaza–Samilgyo",
    "th": "ชองกเยชอน · Cheonggye Plaza–Samilgyo"
   },
   "addr": "서울 종로구 청계천로 1 청계광장",
   "addrEn": "Cheonggye Plaza, 1 Cheonggyecheon-ro, Jongno-gu",
   "lat": 37.5690744,
   "lng": 126.9775921,
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/672786381",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%84%9C%EC%9A%B8%EB%B9%9B%EC%B4%88%EB%A1%B1%EC%B6%95%EC%A0%9C,37.5690744,126.9775921",
   "mapName": "서울빛초롱축제",
   "naverUrl": "https://map.naver.com/p/entry/place/1077577464",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5690744,126.9775921",
   "addrSource": "scheduled-iamregent-hotspot-weekly 2026-12-31 · 청계광장 (청계광장~삼일교 1.2km)",
   "coordSource": "Google Maps geocode 청계광장 (37.5690744, 126.9775921) · 2026-12-31",
   "durMin": 60,
   "actType": "photo"
  },
  {
   "id": "oybeautymansion",
   "cat": "beauty",
   "catColor": "#DB2777",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "올리브영 뷰티 맨션 성수",
    "en": "Olive Young Beauty Mansion Seongsu",
    "th": "Olive Young Beauty Mansion ซองซู"
   },
   "area": {
    "ko": "성수",
    "en": "Seongsu",
    "th": "ซองซู"
   },
   "addr": "서울 성동구 성수이로 108 B1~4F",
   "addrEn": "108 Seongsu-ro, Seongdong-gu (B1–4F)",
   "lat": 37.5445431345067,
   "lng": 127.057380376774,
   "zone": "seongsu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/565151578",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%98%AC%EB%A6%AC%EB%B8%8C%EC%98%81%20%EB%B7%B0%ED%8B%B0%20%EB%A7%A8%EC%85%98%20%EC%84%B1%EC%88%98,37.5445431345067,127.057380376774",
   "mapName": "올리브영 뷰티 맨션 성수",
   "naverUrl": "https://map.naver.com/p/entry/place/2061150232",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.5445431345067,127.057380376774",
   "addrSource": "scheduled-iamregent-hotspot-weekly 2026-12-31 · 성수이로 108 (성수역 2번 출구 앞)",
   "coordSource": "Kakao Map geocode 성수이로 108 (37.54454, 127.05738) · 2026-12-31",
   "durMin": 45,
   "actType": "shopping"
  },
  {
   "id": "tukseom-sled",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 5,
   "ai": false,
   "best": false,
   "name": {
    "ko": "뚝섬한강공원 눈썰매장",
    "en": "Ttukseom Hangang Park Sledding Hill",
    "th": "ลานเลื่อนหิมะ สวนตุกซอม ริมแม่น้ำฮัน"
   },
   "area": {
    "ko": "광진 · 자양동 (뚝섬한강공원)",
    "en": "Gwangjin · Jayang-dong (Ttukseom Hangang Park)",
    "th": "ควังจิน · จายังดง (สวนตุกซอม ริมแม่น้ำฮัน)"
   },
   "addr": "서울 광진구 자양동 112 뚝섬한강공원 (수영장 부지)",
   "addrEn": "Ttukseom Hangang Park (former swimming pool site), 112 Jayang-dong, Gwangjin-gu, Seoul",
   "lat": 37.52999,
   "lng": 127.06694,
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/468812452",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%9A%9D%EC%84%AC%ED%95%9C%EA%B0%95%EA%B3%B5%EC%9B%90%20%EB%88%88%EC%8D%B0%EB%A7%A4%EC%9E%A5,37.52999,127.06694",
   "mapName": "뚝섬한강공원 눈썰매장",
   "naverUrl": "https://map.naver.com/p/entry/place/31357863",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.52999,127.06694",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 468812452 (37.52999, 127.06694) · 2027-01-01",
   "durMin": 120,
   "actType": "activity"
  },
  {
   "id": "yeouido-sled",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "여의도한강공원 눈썰매장",
    "en": "Yeouido Hangang Park Sledding Hill",
    "th": "ลานเลื่อนหิมะ สวนยออีโด ริมแม่น้ำฮัน"
   },
   "area": {
    "ko": "영등포 · 여의도 (여의도한강공원)",
    "en": "Yeongdeungpo · Yeouido (Yeouido Hangang Park)",
    "th": "ยองดึงโป · ยออีโด (สวนยออีโด ริมแม่น้ำฮัน)"
   },
   "addr": "서울 영등포구 여의도동 82-3 여의도한강공원 (수영장 부지)",
   "addrEn": "Yeouido Hangang Park (former swimming pool site), 82-3 Yeouido-dong, Yeongdeungpo-gu, Seoul",
   "lat": 37.53363,
   "lng": 126.91967,
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/27171873",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%97%AC%EC%9D%98%EB%8F%84%ED%95%9C%EA%B0%95%EA%B3%B5%EC%9B%90%20%EB%88%88%EC%8D%B0%EB%A7%A4%EC%9E%A5,37.53363,126.91967",
   "mapName": "여의도한강공원 눈썰매장",
   "naverUrl": "https://map.naver.com/p/entry/place/32762442",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.53363,126.91967",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 27171873 (37.53363, 126.91967) · 2027-01-01",
   "durMin": 120,
   "actType": "activity"
  },
  {
   "id": "seoulland-sled",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "서울랜드 눈썰매장",
    "en": "Seoul Land Sledding Hill (Snow Fun Land)",
    "th": "ลานเลื่อนหิมะ Seoul Land (Snow Fun Land)"
   },
   "area": {
    "ko": "과천 (서울 근교)",
    "en": "Gwacheon (near Seoul)",
    "th": "กวาชอน (ชานโซล)"
   },
   "addr": "경기 과천시 광명로 181 서울랜드 피크닉광장",
   "addrEn": "Seoul Land picnic plaza, 181 Gwangmyeong-ro, Gwacheon-si, Gyeonggi-do",
   "lat": 37.43535,
   "lng": 127.01665,
   "zone": "outskirts",
   "region": "gyeonggi",
   "kakaoUrl": "https://place.map.kakao.com/8360994",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%84%9C%EC%9A%B8%EB%9E%9C%EB%93%9C%20%EB%88%88%EC%8D%B0%EB%A7%A4%EC%9E%A5,37.43535,127.01665",
   "mapName": "서울랜드 눈썰매장",
   "naverUrl": "https://map.naver.com/p/entry/place/13473356",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.43535,127.01665",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 8360994 (37.43535, 127.01665) · 2027-01-01",
   "durMin": 180,
   "actType": "activity"
  },
  {
   "id": "everland-snowbuster",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 5,
   "ai": false,
   "best": false,
   "name": {
    "ko": "에버랜드 스노우 버스터",
    "en": "Everland Snow Buster",
    "th": "Everland Snow Buster"
   },
   "area": {
    "ko": "용인 (에버랜드 알파인 빌리지)",
    "en": "Yongin (Everland Alpine Village)",
    "th": "ยงอิน (Everland Alpine Village)"
   },
   "addr": "경기 용인시 처인구 포곡읍 에버랜드로 199 에버랜드 알파인 빌리지",
   "addrEn": "Everland Alpine Village, 199 Everland-ro, Pogok-eup, Cheoin-gu, Yongin-si, Gyeonggi-do",
   "lat": 37.28983,
   "lng": 127.20523,
   "zone": "outskirts",
   "region": "gyeonggi",
   "kakaoUrl": "https://place.map.kakao.com/27190844",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%97%90%EB%B2%84%EB%9E%9C%EB%93%9C%20%EC%8A%A4%EB%85%B8%EC%9A%B0%20%EB%B2%84%EC%8A%A4%ED%84%B0,37.28983,127.20523",
   "mapName": "에버랜드 스노우 버스터",
   "naverUrl": "https://map.naver.com/p/entry/place/13473364",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.28983,127.20523",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 27190844 (37.28983, 127.20523) · 2027-01-01",
   "durMin": 240,
   "actType": "activity"
  },
  {
   "id": "vivaldi-ski",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 5,
   "ai": false,
   "best": false,
   "name": {
    "ko": "비발디파크 스키장 (스노위랜드)",
    "en": "Vivaldi Park Ski & Snowboard (Snowyland)",
    "th": "Vivaldi Park สกี & สโนว์บอร์ด (Snowyland)"
   },
   "area": {
    "ko": "강원 홍천 (서울에서 셔틀버스)",
    "en": "Hongcheon, Gangwon (shuttle from Seoul)",
    "th": "ฮงชอน คังวอน (รถรับส่งจากโซล)"
   },
   "addr": "강원특별자치도 홍천군 서면 한치골길 262",
   "addrEn": "262 Hanchigol-gil, Seo-myeon, Hongcheon-gun, Gangwon-do",
   "lat": 37.64502,
   "lng": 127.682,
   "zone": "etc",
   "region": "gangwon",
   "kakaoUrl": "https://place.map.kakao.com/7903041",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EB%B9%84%EB%B0%9C%EB%94%94%ED%8C%8C%ED%81%AC%20%EC%8A%A4%ED%82%A4%EC%9E%A5%20%28%EC%8A%A4%EB%85%B8%EC%9C%84%EB%9E%9C%EB%93%9C%29,37.64502,127.682",
   "mapName": "비발디파크 스키장 (스노위랜드)",
   "naverUrl": "https://map.naver.com/p/entry/place/56317478",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.64502,127.682",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 7903041 (37.64502, 127.682) · 2027-01-01",
   "durMin": 480,
   "actType": "activity"
  },
  {
   "id": "elysian-gangchon-ski",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "엘리시안 강촌 스키장",
    "en": "Elysian Gangchon Ski Resort",
    "th": "สกีรีสอร์ต Elysian Gangchon"
   },
   "area": {
    "ko": "강원 춘천 (경춘선 백양리역)",
    "en": "Chuncheon, Gangwon (Baegyang-ri Stn, Gyeongchun Line)",
    "th": "ชุนชอน คังวอน (สถานีแพกยังรี สายคยองชุน)"
   },
   "addr": "강원특별자치도 춘천시 남산면 북한강변길 688",
   "addrEn": "688 Bukhangangbyeon-gil, Namsan-myeon, Chuncheon-si, Gangwon-do",
   "lat": 37.82215,
   "lng": 127.58992,
   "zone": "etc",
   "region": "gangwon",
   "kakaoUrl": "https://place.map.kakao.com/864312023",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%97%98%EB%A6%AC%EC%8B%9C%EC%95%88%20%EA%B0%95%EC%B4%8C%20%EC%8A%A4%ED%82%A4%EC%9E%A5,37.82215,127.58992",
   "mapName": "엘리시안 강촌 스키장",
   "naverUrl": "https://map.naver.com/p/entry/place/15648643",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.82215,127.58992",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 864312023 (37.82215, 127.58992) · 2027-01-01",
   "durMin": 480,
   "actType": "activity"
  },
  {
   "id": "konjiam-ski",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "곤지암리조트 스키장",
    "en": "Konjiam Resort Ski Area",
    "th": "ลานสกี Konjiam Resort"
   },
   "area": {
    "ko": "경기 광주 (잠실에서 셔틀버스)",
    "en": "Gwangju, Gyeonggi (shuttle from Jamsil)",
    "th": "ควังจู คยองกี (รถรับส่งจากชัมซิล)"
   },
   "addr": "경기 광주시 도척면 도척윗로 278",
   "addrEn": "278 Docheogwit-ro, Docheok-myeon, Gwangju-si, Gyeonggi-do",
   "lat": 37.33692,
   "lng": 127.29352,
   "zone": "outskirts",
   "region": "gyeonggi",
   "kakaoUrl": "https://place.map.kakao.com/22355399",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EA%B3%A4%EC%A7%80%EC%95%94%EB%A6%AC%EC%A1%B0%ED%8A%B8%20%EC%8A%A4%ED%82%A4%EC%9E%A5,37.33692,127.29352",
   "mapName": "곤지암리조트 스키장",
   "naverUrl": "https://map.naver.com/p/entry/place/32350358",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.33692,127.29352",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 22355399 (37.33692, 127.29352) · 2027-01-01",
   "durMin": 360,
   "actType": "activity"
  },
  {
   "id": "jisan-ski",
   "cat": "experience",
   "catColor": "#0EA5E9",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "지산포레스트리조트 스키장",
    "en": "Jisan Forest Resort Ski Area",
    "th": "ลานสกี Jisan Forest Resort"
   },
   "area": {
    "ko": "경기 이천 (시청·종합운동장 셔틀)",
    "en": "Icheon, Gyeonggi (shuttle from City Hall·Sports Complex)",
    "th": "อีชอน คยองกี (รถรับส่งจากซีติฮอลล์·สนามกีฬา)"
   },
   "addr": "경기 이천시 마장면 지산로 267",
   "addrEn": "267 Jisan-ro, Majang-myeon, Icheon-si, Gyeonggi-do",
   "lat": 37.21678,
   "lng": 127.34518,
   "zone": "outskirts",
   "region": "gyeonggi",
   "kakaoUrl": "https://place.map.kakao.com/10774645",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%A7%80%EC%82%B0%ED%8F%AC%EB%A0%88%EC%8A%A4%ED%8A%B8%EB%A6%AC%EC%A1%B0%ED%8A%B8%20%EC%8A%A4%ED%82%A4%EC%9E%A5,37.21678,127.34518",
   "mapName": "지산포레스트리조트 스키장",
   "naverUrl": "https://map.naver.com/p/entry/place/51978638",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.21678,127.34518",
   "addrSource": "trip index.html snowGuide 2027-01-01 (겨울 눈썰매장·스키장 공식 안내)",
   "coordSource": "Kakao Map place 10774645 (37.21678, 127.34518) · 2027-01-01",
   "durMin": 420,
   "actType": "activity"
  },
  {
   "id": "hellokitty-myeongdong",
   "cat": "family",
   "catColor": "#16A34A",
   "stars": 5,
   "ai": false,
   "best": false,
   "name": {
    "ko": "헬로키티 애플카페 명동",
    "en": "Hello Kitty Apple Cafe Myeongdong",
    "th": "Hello Kitty Apple Cafe เมียงดง"
   },
   "area": {
    "ko": "명동 · 명동6길",
    "en": "Myeongdong · Myeongdong 6-gil",
    "th": "เมียงดง · เมียงดง 6-gil"
   },
   "addr": "서울 중구 명동6길 15 1, 2층",
   "addrEn": "1–2F, 15 Myeongdong 6-gil, Jung-gu, Seoul",
   "lat": 37.562608,
   "lng": 126.98446,
   "zone": "junggu",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1977189535",
   "kakaoToUrl": "https://map.kakao.com/link/to/%ED%97%AC%EB%A1%9C%ED%82%A4%ED%8B%B0%20%EC%95%A0%ED%94%8C%EC%B9%B4%ED%8E%98%20%EB%AA%85%EB%8F%99,37.562608,126.98446",
   "mapName": "헬로키티 애플카페 명동",
   "naverUrl": "https://map.naver.com/p/entry/place/1295420328",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.562608,126.98446",
   "addrSource": "trip index.html familyKidsGuide 2027-01-02 (#59489 #59500 #59519)",
   "coordSource": "Kakao Map place 1977189535 (37.562608, 126.98446) · 2027-01-02",
   "durMin": 90,
   "actType": "cafe"
  },
  {
   "id": "champion1250x-yongsan",
   "cat": "family",
   "catColor": "#16A34A",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "챔피언1250X 아이파크몰 용산점",
    "en": "Champion 1250X IPark Mall Yongsan",
    "th": "Champion 1250X สาขาไอพาร์ค มอลล์ ยงซาน"
   },
   "area": {
    "ko": "용산 · 한강로 (아이파크몰)",
    "en": "Yongsan · Hangangno (IPark Mall)",
    "th": "ยงซาน · ฮันกังโน (ไอพาร์ค มอลล์)"
   },
   "addr": "서울 용산구 한강대로23길 55 아이파크몰 리빙파크 6층",
   "addrEn": "6F Living Park, IPark Mall, 55 Hangang-daero 23-gil, Yongsan-gu, Seoul",
   "lat": 37.528865,
   "lng": 126.964508,
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1233580600",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%B1%94%ED%94%BC%EC%96%B81250X%20%EC%95%84%EC%9D%B4%ED%8C%8C%ED%81%AC%EB%AA%B0%20%EC%9A%A9%EC%82%B0%EC%A0%90,37.528865,126.964508",
   "mapName": "챔피언1250X 아이파크몰 용산점",
   "naverUrl": "https://map.naver.com/p/entry/place/1482067679",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.528865,126.964508",
   "addrSource": "trip index.html familyKidsGuide 2027-01-02 (#59489 #59500 #59519)",
   "coordSource": "Kakao Map place 1233580600 (37.528865, 126.964508) · 2027-01-02",
   "durMin": 180,
   "actType": "activity"
  },
  {
   "id": "blackbelt-jamsil",
   "cat": "family",
   "catColor": "#16A34A",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "챔피언 더 블랙벨트 롯데월드몰 잠실점",
    "en": "Champion The Black Belt Lotte World Mall Jamsil",
    "th": "Champion The Black Belt สาขาโลต์เวิลด์มอลล์ จัมซิล"
   },
   "area": {
    "ko": "송파 · 잠실 (롯데월드몰)",
    "en": "Songpa · Jamsil (Lotte World Mall)",
    "th": "ซงพา · จัมซิล (โลต์เวิลด์มอลล์)"
   },
   "addr": "서울 송파구 올림픽로 300 롯데월드몰 4층",
   "addrEn": "4F Lotte World Mall, 300 Olympic-ro, Songpa-gu, Seoul",
   "lat": 37.51424,
   "lng": 127.10486,
   "zone": "etc",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/30260730",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%B1%94%ED%94%BC%EC%96%B8%20%EB%8D%94%20%EB%B8%94%EB%9E%99%EB%B2%A8%ED%8A%B8%20%EB%A1%AF%EB%8D%B0%EC%9B%94%EB%93%9C%EB%AA%B0%20%EC%9E%A0%EC%8B%A4%EC%A0%90,37.51424,127.10486",
   "mapName": "챔피언 더 블랙벨트 롯데월드몰 잠실점",
   "naverUrl": "https://map.naver.com/p/entry/place/1024358105",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.51424,127.10486",
   "addrSource": "trip index.html familyKidsGuide 2027-01-02 (#59489 #59500 #59519)",
   "coordSource": "Kakao Map place 30260730 (37.51424, 127.10486) · 2027-01-02",
   "durMin": 180,
   "actType": "activity"
  },
  {
   "id": "blackbelt-coex",
   "cat": "family",
   "catColor": "#16A34A",
   "stars": 4,
   "ai": false,
   "best": false,
   "name": {
    "ko": "챔피언 더 블랙벨트 스타필드 코엑스몰",
    "en": "Champion The Black Belt Starfield COEX Mall",
    "th": "Champion The Black Belt สตาร์ฟิลด์ COEX"
   },
   "area": {
    "ko": "강남 · 삼성동 (스타필드 코엑스몰)",
    "en": "Gangnam · Samseong-dong (Starfield COEX Mall)",
    "th": "คังนัม · ซัมซองดง (สตาร์ฟิลด์ COEX)"
   },
   "addr": "서울 강남구 영동대로 513 스타필드 코엑스몰 B2",
   "addrEn": "B2 Starfield COEX Mall, 513 Yeongdong-daero, Gangnam-gu, Seoul",
   "lat": 37.512774,
   "lng": 127.058788,
   "zone": "gangnam",
   "region": "seoul",
   "kakaoUrl": "https://place.map.kakao.com/1730982059",
   "kakaoToUrl": "https://map.kakao.com/link/to/%EC%B1%94%ED%94%BC%EC%96%B8%20%EB%8D%94%20%EB%B8%94%EB%9E%99%EB%B2%A8%ED%8A%B8%20%EC%8A%A4%ED%83%80%ED%95%84%EB%93%9C%20%EC%BD%94%EC%97%91%EC%8A%A4%EB%AA%B0,37.512774,127.058788",
   "mapName": "챔피언 더 블랙벨트 스타필드 코엑스몰",
   "naverUrl": "https://map.naver.com/p/entry/place/1797385628",
   "googleUrl": "https://www.google.com/maps/search/?api=1&query=37.512774,127.058788",
   "addrSource": "trip index.html familyKidsGuide 2027-01-02 (#59489 #59500 #59519)",
   "coordSource": "Kakao Map place 1730982059 (37.512774, 127.058788) · 2027-01-02",
   "durMin": 180,
   "actType": "activity"
  }
 ],
 "count": 54,
 "metaLegend": {
  "durMin": "추천 체류 시간(분) — 일정 플래너 하루 시간 예산 계산에 사용",
  "actType": "photo(📸 포토스팟) · activity(🎭 체험·액티비티) · shopping(🛍️ 쇼핑) · cafe(☕ 카페) · food(🍽️ 식사) · club(🎧 클럽) · fortune(🔮 방송 권역)",
  "meal": "lunch(점심 추천) · dinner(저녁 추천) · both(점심·저녁 OK) — 식당·시장만"
 }
};
})(window);
