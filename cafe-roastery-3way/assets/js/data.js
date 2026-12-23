/* =========================================================
   마당 로스터리 — 시안 공통 데이터 원본 (single source)
   A(안심·신뢰형) · B(정보·비교형) · C(인상·브랜드형) 세 안이
   원두·가격·배전도·로스팅 기록·운영 정보를 여기 한 곳에서만 쓴다.
   각 HTML의 정적 목록은 no-JS 폴백이며, 로드되면 common.js가
   이 데이터로 같은 내용을 다시 그린다.
   ========================================================= */
(function () {
  var beans = [
    {
      id: 'guji', rowId: 'bean-1',
      name: '에티오피아 구지 함벨라', short: '구지 함벨라',
      kind: '싱글 오리진',
      origin: '구지 · 워시드 · 1,980m',
      metaA: '워시드 · 라이트 로스팅 · 고도 1,980m',
      metaC: '에티오피아 · 워시드 · 라이트',
      acidity: 4, body: 2,
      roast: '라이트', roastTemp: '198℃', roastLevel: 1,
      notes: '복숭아 · 자스민 · 얼그레이',
      note: '복숭아, 자스민, 얼그레이. 식어도 산미가 깔끔하게 남습니다.',
      price200: 14000, price1000: 58000,
      roastLog: { name: '구지 함벨라', charge: '6.0kg · 07:58', first: '08:07 · 201.2℃', drop: '08:10 · 205.4℃', time: '11분 52초' }
    },
    {
      id: 'huila', rowId: 'bean-2',
      name: '콜롬비아 우일라 핑크버번', short: '우일라 핑크버번',
      kind: '싱글 오리진',
      origin: '우일라 · 내추럴 · 1,750m',
      metaA: '내추럴 · 미디엄 로스팅 · 고도 1,750m',
      metaC: '콜롬비아 · 내추럴 · 미디엄',
      acidity: 3, body: 3,
      roast: '미디엄', roastTemp: '204℃', roastLevel: 2,
      notes: '딸기 · 카라멜 · 카카오',
      note: '딸기, 카라멜, 카카오. 단맛이 앞에 오고 산미는 뒤에서 받칩니다.',
      price200: 15000, price1000: 62000,
      roastLog: { name: '우일라 핑크버번', charge: '4.5kg · 08:14', first: '08:24 · 200.6℃', drop: '08:26 · 206.1℃', time: '12분 20초' }
    },
    {
      id: 'seha', rowId: 'bean-3',
      name: '브라질 세하도 옐로우버번', short: '브라질 세하도',
      kind: '싱글 오리진',
      origin: '세하도 · 펄프드 내추럴 · 1,100m',
      metaA: '펄프드 내추럴 · 미디엄다크 로스팅 · 고도 1,100m',
      metaC: '브라질 · 펄프드 내추럴 · 미디엄다크',
      acidity: 1, body: 4,
      roast: '미디엄다크', roastTemp: '211℃', roastLevel: 3,
      notes: '헤이즐넛 · 밀크초콜릿 · 통곡물',
      note: '헤이즐넛, 밀크초콜릿, 통곡물. 산미가 적고 묵직해서 우유와 잘 어울립니다.',
      price200: 11000, price1000: 44000,
      roastLog: { name: '세하도 옐로우버번', charge: '4.5kg · 08:48', first: '08:58 · 202.4℃', drop: '09:00 · 211.0℃', time: '12분 44초' }
    },
    {
      id: 'blend', rowId: 'bean-4',
      name: '마당 블렌드', short: '마당 블렌드',
      kind: '시그니처 블렌드',
      origin: '브라질 60 · 콜롬비아 30 · 에티오피아 10',
      metaA: '브라질 60 · 콜롬비아 30 · 에티오피아 10 · 미디엄다크',
      metaC: '브라질 60 · 콜롬비아 30 · 에티오피아 10 · 미디엄다크',
      acidity: 2, body: 4,
      roast: '미디엄다크', roastTemp: '209℃', roastLevel: 3,
      notes: '구운 아몬드 · 흑설탕 · 오렌지 껍질',
      note: '구운 아몬드, 흑설탕, 오렌지 껍질. 우유를 넣어도 맛이 묻히지 않습니다.',
      price200: 12000, price1000: 48000,
      roastLog: { name: '마당 블렌드', charge: '4.5kg · 08:31', first: '08:41 · 201.9℃', drop: '08:44 · 209.2℃', time: '13분 06초' }
    }
  ];

  window.MADANG = {
    brand: {
      name: '마당 로스터리',
      nameEn: 'MADANG ROASTERY',
      address: '서울 성수동 연무장길 42, 1층',
      tel: '02-0000-0000',
      hours: '매일 09:00–20:00 · 라스트오더 19:30 · 매주 월요일 휴무',
      subway: '성수역 4번 출구 도보 6분'
    },
    today: {
      iso: '2026-12-23',
      dateDot: '2026.12.23',
      label: '12월 23일(수)',
      roast: '12월 23일(수) 오전 8시'
    },
    demoNote: '가상 시안 예시 — 12월 23일 날짜, 02-0000-0000 전화번호, 연무장길 42 주소, 가격은 모두 실제 영업 정보가 아닙니다.',
    // B 비교표·행 번호 순서와 같은 기본 순서
    beans: beans,
    // B 취향 빠른 안내 (각 링크는 서로 다른 원두 행 #bean-1~4로 이동)
    guide: [
      { id: 'guji', when: '산미가 당길 때', label: '에티오피아 구지 함벨라' },
      { id: 'seha', when: '고소하고 묵직할 때', label: '브라질 세하도' },
      { id: 'blend', when: '우유를 넣거나 처음일 때', label: '마당 블렌드' },
      { id: 'huila', when: '산미와 단맛 둘 다 원할 때', label: '우일라 핑크버번' }
    ],
    // A 로스팅 일지의 시간 순서 (07:58 → 08:14 → 08:31 → 08:48)
    logOrder: ['guji', 'huila', 'blend', 'seha'],
    // 공통 운영 정보의 단일 원본 — A·B·C 문구와 표가 모두 이 값을 쓴다
    ops: {
      roastStart: '08:00',                    // 매일 로스팅 시작 시각
      roastStartFrom: '오전 8시부터',          // 시작 시각을 나타내는 표현
      roastPhrase: '오전 8시부터 볶기 시작',    // "오전 8시에 다 볶았다"는 절대 표현 대신 쓰는 문구
      roastStartKo: '여덟 시부터',             // C안 문체로 쓴 같은 시작 시각 (08:00)
      roastPhraseKo: '여덟 시부터 볶기 시작',   // C안 문체의 시작 문구
      roastWindow: '07:58~09:00',             // 로스팅 기록의 첫 투입 ~ 마지막 배출
      saltBreadTimes: ['10:30', '13:00', '15:30', '17:00'],
      saltBreadTimesText: '10:30 · 13:00 · 15:30 · 17:00',
      saltBreadLast: '17:00',                 // 소금빵 마지막 판 (하루 네 번)
      saltBreadCount: '하루 네 번',
      bestWindow: '3일~보름'                  // 볶은 뒤 향이 가장 좋은 기간 (= 3~15일)
    }
  };

  window.MADANG.getBean = function (id) {
    for (var i = 0; i < beans.length; i++) if (beans[i].id === id) return beans[i];
    return null;
  };
})();
