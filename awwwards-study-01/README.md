# 문턱건축 — 어워즈 레퍼런스 독립 시안 (awwwards-study-01)

Awwwards Site of the Day(2026-12-05) **PDA Architecture** (https://pda.archi/) 의 구조·타입·모션을 직접 실측해,
한국어 업종(서울의 오래된 가게·집을 고쳐 짓는 가상 건축사무소 **문턱건축**)으로 재해석한 독립 시안.
카페 3안·치과 시안과 코드·콘텐츠·이미지를 공유하지 않는다.

- 라이브: https://hansaeroy.github.io/awwwards-study-01/
- 실측 기록: 저장소 밖 `work/awwwards-study-01/MEASUREMENT.md`, `work/awwwards-study-01/ref/`
- 스크린샷: `work/awwwards-study-01/shots/`

## 레퍼런스에서 가져온 핵심 설계 포인트

1. **12열 · 양끝 20px · 1px 헤어라인 그리드** — 1440에서 열 폭 98.33px, 콘텐츠 1400px. 프로젝트 카드는 5~7열 폭을 바꿔가며 좌우로 어긋나게 쌓는다.
2. **100vh 사진 슬라이드 히어로** — 회사명 음절 4개를 화면 양끝 정렬(49.5% 높이)에 두고, 우하단 2줄 태그라인, 좌하단 원형 썸네일 3개 + 카운터, 맨 아래 2px 진행선. 9초마다 다음 프레임이 아래에서 clip-path로 올라오고, 이전 프레임은 살짝 확대·어두워진다.
3. **단일 무대 위 두 목소리** — Pretendard(구조·UI·목록) + Noto Serif KR(히어로 태그라인·인트로 H1·인용문·푸터 CTA). 제목:본문 4배, 11px 자간 라벨.
4. **모션은 커브 하나로 통일** — `cubic-bezier(.16,1,.3,1)` 진입, `cubic-bezier(.76,0,.24,1)` 메뉴. 스크롤 시 내비가 위로 퇴장하고 메뉴 버튼이 오른쪽에서 등장, 메뉴는 페이지를 아래로 밀어낸다(220px). 숫자 카운터는 0.5배로 줄며 교체.

## 구현 메모

- 외부 JS 라이브러리 0 (관성 스크롤·슬라이드·리빌·패럴랙스·메뉴 모두 `assets/js/main.js` 바닐라).
- 이미지 10장 전부 `images` 명령으로 생성, 글자 없음. WebP 합계 약 1.1MB. 히어로만 preload, 나머지 lazy.
- `prefers-reduced-motion: reduce` 에서 자동 슬라이드·관심 스크롤·패럴랙스 정지, 모든 콘텐츠 즉시 표시.
- PC 1440×900 / 모바일 390×844 가로 스크롤 0, 콘솔 에러 0, 깨진 이미지 0.
- `<meta name="robots" content="noindex, nofollow">` — 가상 브랜드 연습 시안이므로 검색 노출을 막아 둠.

## 2026-12-23 GPT 검수 결함 수정

- **접힌 헤더 접근성**: 스크롤 90px 초과로 내비가 접히면 `.hdr__nav`에 `inert` + `aria-hidden="true"` + CSS `visibility:hidden`을 동기 적용하고, 상단 복귀·메뉴 열림/닫힘에 맞춰 해제. 메뉴 닫힘 상태의 `#menu`에도 `inert`.
- **자동 순환 정지·재생**: 히어로 `#heroToggle`(44×44 원형), 의뢰인 말 `#voiceToggle`(`일시정지`/`재생`) 추가. 호버·키보드 포커스 시 자동 순환 정지, `prefers-reduced-motion`에서는 자동 순환 비활성(버튼도 disabled).
- **가상 포트폴리오 표기·실수신 차단**: 첫 화면 상단 `.hero__demo` 라벨(`가상 포트폴리오 예시`), `mailto:`·`tel:` 클릭 시 실제 연결 대신 가상 안내 토스트(`#toast`), 푸터 Instagram·구독은 `js-demo` 데모 토스트로 처리.
- **연도 불일치**: 숭인동 목욕탕(2025 준공) 노트를 `2026.11 · 준공 1년` 회고로 정리하고 모달 본문에 `2025년 11월` 명시.
- **막다른 링크**: 작업 노트 4건을 각각의 `#note-n1~n4` 상세 모달(`<dialog id="noteDialog">`, Esc·배경 클릭·닫기 버튼, 포커스 복귀)로 연결.

## 2026-12-23 재검수 남은 결함 수정

- **메뉴 포커스 트랩**: 메뉴(`#menu`)가 열리면 본문 `<main>`·스킵 링크·헤더 로고에 `inert` + `aria-hidden="true"`를 적용하고(접힌 내비·CTA도 함께), 포커스를 첫 메뉴 링크로 옮긴다. 열려 있는 동안 `Tab`/`Shift+Tab`은 `#menu` 안에서만 돌고, `Escape`로 닫으면 `inert`를 풀고 메뉴 버튼(`#menuBtn`)으로 포커스를 되돌린다.
- **실제 tel:/mailto: 링크 제거**: HTML에서 `href="tel:..."`·`href="mailto:..."`를 모두 없애고 `<button type="button" class="js-demo-contact">` 데모 트리거로 바꿨다(클릭 시 가상 안내 토스트). JS를 끄거나 링크 메뉴로 열어도 OS 앱이 뜨지 않는다.

## 파일

```
index.html
assets/css/main.css
assets/js/main.js
assets/favicon.svg
assets/img/*.webp   (hero-1~3, studio, visit, p-bath, p-sewing, p-house, p-piloti, p-eulji)
```
