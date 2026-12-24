# 📡 속시원통신 (가상 시안) — 상세페이지형 전환 랜딩

`요거알지?` 스타일의 **장문 상세페이지형 코딩 랜딩(광고 전환형 가상 샘플)** 별도 트랙 첫 판입니다.
기존 `cafe-roastery-3way` · `awwwards-study-01` 과 섞지 않은 독립 폴더이며, **무라이브러리 순수 HTML/CSS/JS** 로만 만들었습니다.

- 라이브: https://hansaeroy.github.io/landing-detail-telecom-01/
- 가상 브랜드: **속시원통신** (실존하지 않음) · `noindex, nofollow` · JSON-LD 없음 · `tel:`/`mailto:` 없음 · 모든 문의 버튼은 데모 토스트
- 폰트: `Paperlogy`(디스플레이) + `Pretendard Variable`(본문) — jsDelivr CDN, 시스템 폰트 fallback

## 파일 구조

```
landing-detail-telecom-01/
├── index.html                  # 전체 섹션 마크업(정적 제목·카피 + 데이터 렌더 컨테이너)
├── assets/
│   ├── css/main.css            # 디자인 시스템·반응형·모션(reduced-motion 대응)
│   └── js/
│       ├── data.js             # ★ 단일 데이터 원본 (window.SUXI_DATA = {...}; 본문은 엄격한 JSON)
│       └── main.js             # 렌더러: 계산기·달력·탭·마퀴·폼·FAQ·고정 CTA·등장 모션
├── site-data.json              # data.js 에서 생성한 site-qa-gate --data 용 스키마 투영본
├── tools/build_site_data.py    # data.js → site-data.json 생성 + 스키마 자체 검증
└── README.md
```

## 단일 데이터 원본 원칙

- 혜택 수치·패키지 3종·비교표·가전렌탈 탭·후기·FAQ·운영 정보·설치 달력 규칙·폼 문구는 **`assets/js/data.js` 한 곳**에만 있습니다.
- 패키지 가격/혜택과 히어로 "최대 지원 혜택" 카운터는 모두 `calculator`(통신사·속도·결합) 값을 조합해 **계산**합니다. (HTML에 숫자 하드코딩 없음)
  - 최대 조합 = 1G 인터넷 + TV + 가전렌탈(정수기) → 현금 660,000 + 36개월 요금 할인 540,000 + 렌탈 결합 지원 168,000 = **1,368,000원**
  - 패키지 3종: 인터넷 단독 28,000원(혜택 248,000) · 인터넷+TV 52,000원(816,000) · 올인원 84,000원(1,368,000)
- 데이터를 고친 뒤에는 반드시:

```bash
cd work/hansaeroy.github.io/landing-detail-telecom-01
python3 tools/build_site_data.py      # site-data.json 재생성 + site-data.schema.json 검증
```

## 섹션 흐름

1. 가상 시안 상단 띠 + 히어로(고대비 네이비, 카운터 1,368,000원, 영수증 비주얼, SVG/CSS만 사용)
2. 공감 파스텔 카드 4장 (약정 만료·사은품 조건·렌탈 결합·설치 일정)
3. 비교표 (7행, `th id` + `td headers` 연결, 모바일 가로 스크롤 + 스와이프 안내)
4. 추천 패키지 3종 (`#pkg-internet` · `#pkg-internet-tv` · `#pkg-all-in-one`)
5. POINT 01 요금 계산기 — 통신사/속도/결합 선택 → 월 예상 요금·지원 혜택 즉시 계산 + 신청 폼 연동
6. POINT 02 설치 날짜 선택기 — 실제 달력(2026-12 ~ 2027-01, 일요일·공휴일 비활성) → 시간대 선택 → 신청 폼 연동
7. POINT 03 가전렌탈 결합 탭 — 정수기 / 공기청정기 / 비데·안마의자 (←→·Home·End·Enter/Space)
8. POINT 04 진행 타임라인 — 접수 → 해피콜 → 기사 설치 → 혜택 지급
9. 운영 안내 7종 (설치비·사은품 지급·약정·중도 해지·상담/설치 가능 시간·렌탈 계약)
10. 가상 후기 무한 마퀴 (2세트, 두 번째 `aria-hidden`+`inert`) + 일시정지/재생 버튼(`aria-pressed`)
11. 1분 간편 상담 신청 폼(데모) — 검증 4종 → 완료 패널 + 토스트, **실제 전송 0건**
12. FAQ 아코디언 7문항 (`aria-expanded`, 키보드 Enter/Space, 단일 열림)
13. 푸터(법적 고지 4항) + 하단 고정 CTA 바

## 하단 고정 CTA 동작 (요거알지? 반면교사 해결)

- 히어로 CTA(`#hero-cta`)가 화면에 남아 있으면 **숨김** (`translateY(115%)`, `visibility:hidden`, `aria-hidden`, `inert`)
- 스크롤로 히어로 CTA가 화면 위로 사라지면 **부드럽게 표시**
- `#apply` 신청 폼 구간 또는 `#footer`가 뷰포트에 들어오면 **다시 숨김**
- 푸터 `padding-bottom: 120px` + `scroll-margin-top` 으로 어떠한 카드/버튼도 가려지지 않음

## 검증

```bash
# 1) 배포 전 자동 검수 게이트 (FAIL 0 → exit 0)
python3 work/site-qa-gate/qa_gate.py work/hansaeroy.github.io/landing-detail-telecom-01/index.html \
  --mode demo --data work/hansaeroy.github.io/landing-detail-telecom-01/site-data.json \
  --out-dir work/landing-detail-telecom-01/qa-local

# 2) 상호작용 + 3개 뷰포트 Playwright 검증 (로컬)
python3 work/landing-detail-telecom-01/verify.py --local

# 3) 라이브 검증 + 최종 스크린샷 6장 저장
python3 work/landing-detail-telecom-01/verify.py --live --shots
```

- `verify.py` 는 `site-data.json`(data.js 투영본)을 파이썬에서 독립 계산해 화면 숫자와 대조합니다.
- 최종 스크린샷은 `work/landing-detail-telecom-01/` 에 저장:
  `hero_pc.png` · `mid_compare_pc.png` · `interactive_pc.png` · `hero_mobile.png` · `sticky_cta_mobile.png` · `form_mobile.png`
- 접근성: skip link, 랜드마크, `aria-live` 결과 요약, 폼 `aria-describedby`+`role=alert`, 탭/아코디언 ARIA, 모바일 터치 타깃 44×44px 이상, `prefers-reduced-motion` 에서 등장 모션·마퀴·카운터 정지.
