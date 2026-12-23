# 마당 로스터리 — 메인 3안 비교 시안 (`cafe-roastery-3way/`)

카페·베이커리·로스터리 업종으로 시험한 **'메인 3안 선택 → 1안 멀티페이지 확정' 기준(v1)** 1단계 산출물.
가상 브랜드 **마당 로스터리 (MADANG ROASTERY)** — 서울 성수동 연무장길 42, 1층 · 02-0000-0000.

- 라이브: https://hansaeroy.github.io/cafe-roastery-3way/index.html
- A: https://hansaeroy.github.io/cafe-roastery-3way/a.html
- B: https://hansaeroy.github.io/cafe-roastery-3way/b.html
- C: https://hansaeroy.github.io/cafe-roastery-3way/c.html

## 파일

| 파일 | 내용 |
| --- | --- |
| `index.html` / `assets/css/hub.css` | 3안 비교 허브 (썸네일·차이 1줄·레퍼런스·CTA·한눈 비교표) |
| `a.html` / `assets/css/a.css` | A · 안심·신뢰형 — 레퍼런스 프릳츠커피컴퍼니(fritz.co.kr) |
| `b.html` / `assets/css/b.css` | B · 정보·비교형 — 레퍼런스 센터커피(centercoffee.co.kr) |
| `c.html` / `assets/css/c.css` | C · 인상·브랜드형 — 레퍼런스 테라로사(terarosa.com) |
| `assets/css/switcher.css` | 하단 3안 전환 바(`A 안심 · B 정보 · C 브랜드 · 비교 홈`) + 토스트 + 가상 시안 표시 띠·배지 + `.rv` 등장(기본 `opacity:1`, `html.io-ready`일 때만 숨김) |
| `assets/js/data.js` | **원두·가격·배전도·로스팅 기록·상호/연락처의 단일 원본.** A·B·C 세 안이 이 파일만 참조 |
| `assets/js/common.js` | 데이터 원본으로 원두 목록·비교표 렌더, 데모 버튼/가상 번호 토스트·aria 표기, B 취향 3문항·원두 행 강조, `.rv` IntersectionObserver(`io-ready`) |
| `assets/img/*.jpg` | `images` CLI로 새로 만든 사진 13장 + 허브 썸네일 3장(`preview-*.jpg`) |

각 안의 페이지·CSS는 서로 공유하지 않습니다(치과 시안 HTML/CSS 재사용 없음, 백지 설계). 공통은 전환 바·토스트·등장 유틸뿐.

## 3안 차이

| | A · 안심·신뢰형 | B · 정보·비교형 | C · 인상·브랜드형 |
| --- | --- | --- | --- |
| 레퍼런스 | 프릳츠 (fritz.co.kr) | 센터커피 (centercoffee.co.kr) | 테라로사 (terarosa.com) |
| 첫 화면 | 풀블리드 로스터리 사진 + 좌측 세로 메뉴 5개 + 하단 H1/CTA | 질문형 H1 + 원두 봉투 사진 + 최상단 로스팅·출고 띠 + 취향 빠른 안내 | 풀블리드 새벽 로스터리 사진 + 103.68px 세리프 H1 + Shrinking Hero |
| 톤 | 크림 `#F7F2E7` · 에스프레소 `#2A1C14` · 우드 / Noto Serif KR | 화이트 · 차콜 `#191919` + 체리 레드 `#C8321E` / Pretendard | 검정 `#0E0C0A` · 본 `#ECE4D5` · 클레이 `#A9502C` / Noto Serif KR |
| 설득 근거 | "오늘 볶은 날짜를 적습니다" · 로스팅 일지 표(온도·시간) · 빵 시간표 · 매장 정보 | 산미·바디감·배전도 비교표(4종) · 취향 3문항 추천 · 로스팅/출고 일정 · 가격표 · 빵 진열표 · 구독 조건 · 도매 4단계 · FAQ(JSON-LD 없음) | 큰 문장("봉투마다 볶은 날짜를 적습니다") · 사진 밴드 2개 · 이번 주 원두 4종(싱글 3 + 블렌드 1) · 공간 · 클레이 마무리 |
| 모션 | 히어로 2.6s 확대, 스크롤 등장, 매장 밴드 ±28px 시차 | 고정 헤더 + 상단 띠, 가벼운 등장 | Shrinking Hero(`--p` 0→1, scale 0.85·radius 34px), 줄 단위 마스크 등장, 밴드 ±36px 시차, 헤더 투명→불투명 |
| CTA | 오늘의 원두 보기 / 방문·매장 안내 | 원두 취향 비교하기 / 납품 샘플 신청 | 원두 스토어 / 성수 매장 보기 |

## 시안 처리

- 모든 외부 이동 버튼(스토어·인스타·샘플 신청·지도·전화)은 이동 대신 `데모 버튼 — 실제 연결 없음` 안내 토스트를 띄우고, 버튼 `aria-label`에도 데모 상태를 적습니다.
- 모든 페이지 첫 화면에 `가상 시안 예시` 얇은 띠(A·B·허브) 또는 히어로 배지(C)로 가상 브랜드임을 표시합니다.
- 상호·주소·가격·전화·로스팅 수치는 `assets/js/data.js` 한 곳의 시안용 가상 정보이며, 실제 업체 정보를 가져오지 않았습니다.
- 네 페이지 모두 `<meta name="robots" content="noindex, nofollow">` — 가상 시안이므로 검색 노출을 막아 둠. B의 가상 FAQPage JSON-LD는 제거함.
- 이미지는 전부 `images` CLI로 새로 생성했습니다(인물 얼굴·로고·글자 없음).
- 카피 규칙: `합니다` 0건, `'결'` 글자 0건, 숫자 라벨(01/02…) 0건, 금지 상투어 0건, 3~4단 균일 카드 없음, 영문 eyebrow 없음.

## 검증

2026-12-23 GPT 교차 검수 결함 수정 후 검증: `work/review-fixes-1223/verify.py` (로컬 기본, `--live` 라이브) — 리포트 `work/review-fixes-1223/verify-report-{local|live}.json`, 스크린샷 `work/review-fixes-1223/`.
이전 제작 검증 스크립트: `work/cafe-roastery-3way/verify.py` (로컬 `--local` 기본, `--live` 라이브)
- PC 1440×900 · 모바일 390×844에서 `index.html` `a.html` `b.html` `c.html` 전부
- HTTP 200, 콘솔 에러 0, 페이지 에러 0, 4xx/5xx 요청 0, 깨진 이미지 0, 가로 스크롤 0, 앵커 누락 0
- `data-toast` 클릭 → `#toast.is-on` 정상(PC·모바일)
- 리포트: `work/cafe-roastery-3way/verify-report-local.json` · `verify-report-live.json`
- 스크린샷: `work/cafe-roastery-3way/shots/` (`hub-pc.png`, `{a,b,c}-pc-viewport.png`, `{a,b,c}-mobile-viewport.png`, 전체 컷 `shots/full/`)

## 레퍼런스 실측

`work/cafe-roastery-3way/ref/REFS.md` — 프릳츠·센터커피·테라로사 실측값(색·폰트·크기·여백·내비 좌표)과 각 안에 옮긴 규칙 정리.
