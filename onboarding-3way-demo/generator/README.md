# 온보딩 1건 → 시안 3안 생성기 (A/B/C)

`[테스트] 연세맑은치과의원` 의 온보딩 제출(`8f9d8824-209c-4c58-acb4-094a283d23f1`) 하나로
**5페이지짜리 디자인 시안 3안**을 한 번에 뽑는 생성기와 그 결과물입니다.

- 라이브 비교 허브: https://hansaeroy.github.io/onboarding-3way-demo/
- A안(에디토리얼 풀블리드): https://hansaeroy.github.io/onboarding-3way-demo/a/
- B안(모던 클리닉 스플릿): https://hansaeroy.github.io/onboarding-3way-demo/b/
- C안(웜 내추럴 매거진): https://hansaeroy.github.io/onboarding-3way-demo/c/
- 저장소 폴더: https://github.com/hansaeroy/hansaeroy.github.io/tree/master/onboarding-3way-demo

> 이 문서는 사람과 GPT가 같이 읽고 **"어느 안으로 갈지"를 정하기 위한 문서**입니다.
> 1~2장은 결정용, 3~5장은 코드 리뷰용, 6~7장은 남은 확인거리입니다.

---

## 1. 지금 정할 것 — A · B · C 중 하나

| 안 | 한 줄 | 어울리는 병원 | 주의할 점 |
| --- | --- | --- | --- |
| **A** 에디토리얼 풀블리드 | 전면 사진 위에 문구를 얹고 여백으로 눌러내는 잡지 표지형 | 과장 없이 조용한 인상을 원하는 병원. 사진보다 여백이 살아야 하는 로고·텍스트 자산이 적은 경우. | 화이트·무채색 계열이라 색으로 기억되는 힘은 약합니다. 경쟁 병원과 비슷해 보일 위험이 가장 큽니다. |
| **B** 스플릿 신뢰형 | 좌우로 나눈 상담 카드 — 신뢰를 먼저 세우는 구조 | 전문성·신뢰를 먼저 보여야 하는 병원. 임플란트·교정처럼 결정에 시간이 걸리는 고가 진료가 주력인 경우. | 색이 무거워 밝고 가벼운 인상을 원하는 병원에는 부담이 될 수 있습니다. 여성·아동 비중이 높으면 A·C가 낫습니다. |
| **C** 웜 매거진 | 크림 바탕 위 아치 사진과 이야기 카드가 이어지는 동네 치과 | 상담·예방·가족 진료처럼 편안한 인상이 중요한 병원. 사진과 글이 많은 사이트에서 강합니다. | 세리프 제목은 작은 화면에서 획이 가늘어 보일 수 있고, 급성 통증·수술 중심 병원에는 인상이 무를 수 있습니다. |

**섞기도 됩니다.** 예: "B의 제목 굵기 + C의 아이보리 바탕"처럼 말하면 `CONCEPTS[i]['tokens']` 와 `CONCEPTS[i]['css']` 값만, "B의 스플릿 히어로에 C의 아치 사진"처럼 구조를 섞으면 `restructure()` 를 고쳐 다시 뽑습니다.

**결정 뒤에 하는 일:** 고른 안을 기준으로 ① 실사 사진·로고 교체 ② 예약 링크 연결 ③ 원장님 확인이 필요한 문구(진료 과목·장비·비급여) 채우기 ④ 도메인 연결.

---

## 2. 3안 설계

### 2-1. 색 토큰 (`a|b|c/assets/css/concept.css` 의 `:root`)

| 토큰 | A | B | C |
| --- | --- | --- | --- |
| `--accent` | `#2C3E50` | `#1B3A5C` | `#8A5638` |
| `--accent-2` | `#93A3B1` | `#8FA9C4` | `#C9A17F` |
| `--accent-deep` | `#1B2833` | `#12283F` | `#6B3F28` |
| `--accent-soft` | `#EFF2F5` | `#E7EDF4` | `#F4E9DE` |
| `--paper` | `#FFFFFF` | `#FFFFFF` | `#FAF7F2` |
| `--paper-2` | `#F8F9FA` | `#F4F7FA` | `#F3ECE2` |
| `--paper-3` | `#EDF0F3` | `#E8EDF3` | `#EFE5D8` |
| `--ink` | `#171C21` | `#12283F` | `#2B211B` |
| `--body` | `#5A646C` | `#55606C` | `#5C4F45` |
| `--line` | `#E5E9EC` | `#E2E9F0` | `#E8DECD` |

색은 **`concept.css` 한 장으로만** 바뀝니다. 템플릿 원본 `style.css` · `tu.css` 는 손대지 않았고, 그 위에 이 파일을 한 장 더 링크했습니다.

**A는 티유치과 원본 뼈대를 그대로 쓰고, B·C는 `restructure()` 가 마크업 자체를 다시 세웁니다** (첫 화면·섹션 카드·진료 카드 배치). 세 안 모두 PC(1440×900)·모바일(390×844) 첫 화면에 H1과 CTA가 함께 보입니다.

### 2-2. 레이아웃 뼈대 · 타이포

- **A 에디토리얼 풀블리드형** — 티유치과 원본 뼈대. 첫 화면은 **화면을 꽉 채운 사진 + 가운데 상담 문구·CTA**, 진료 안내는 **가로 카드 레일**, 진단 기록도 가로 레일. 제목 굵기 400, 자간 -.055em. 사진 밴드는 사진을 40%까지 올려 공간이 읽히게 하고 회색조 + 검은 글자로 눕힘. 데스크톱 히어로는 고정·사진 패럴렉스 없이 그대로 흘러가고(`hero.enabled:false`), 움직임 줄이기에서도 카피와 CTA가 바로 보입니다.
- **B 모던 클리닉 · 스플릿 신뢰형** — 첫 화면부터 다릅니다. **좌우 2단(PC) / 상하 2단(모바일) 스플릿 히어로** — 좌측에 배지·핵심 진료 철학 H1·진료 3키워드·진료시간·CTA, 우측에 모서리를 정돈한 사진 프레임(인물 풀블리드 오버레이 없음). 사진 밴드 대신 **수치·진료시간 신뢰 스트립**, 진료 안내는 **2×2 카드 그리드**, 진단 기록은 **3열 번호 카드**, FAQ는 **제목(좌)+질문(우) 2열**. 하위 페이지 머리도 좌 문구·우 사진으로 나뉩니다. 제목 굵기 700, 포인트 #1B3A5C.
- **C 웜 내추럴 · 매거진/카드형** — 첫 화면부터 다릅니다. **가운데 정렬 에디토리얼 헤드라인 + CTA → 아치형 사진 프레임**. 진료 안내는 **엇갈려 쌓인 매거진 카드**, 진단 기록은 **둥근 카드로 쌓기**, 하위 페이지 머리는 가운데 정렬 + 아치 사진. 제목은 세리프(`"Noto Serif KR", "Nanum Myeongjo", Batang, Georgia`), 바탕 #FAF7F2, 포인트 #8A5638.

### 2-3. 모션 수치 (`assets/motion.js` 의 `MOTION_CONFIG`)

| 값 | A | B | C | 의미 |
| --- | --- | --- | --- | --- |
| `staggerMs` | 60 | 80 | 110 | 한 장면 안 항목이 열리는 간격 |
| `revealDistance` | 12 | 30 | 22 | 항목이 올라오는 거리 |
| `revealDuration` | 1100 | 880 | 1200 | 한 항목이 나타나는 시간 |
| `lerp` | 0.07 | 0.085 | 0.072 | 스크롤이 따라붙는 정도(작을수록 묵직) |
| `pinSpan` | 1.0 | 1.0 | 1.1 | 히어로를 붙잡아 두는 길이 |
| `scrub` | 0.9 | 0.6 | 0.92 | 스크롤과 재생이 따라붙는 정도 |
| `photoRise` | 0 | 5 | 4 | 스크롤 끝에서 사진이 물러나는 정도 |
| `bandBg` | 4 | 10 | 12 | 사진 밴드 배경 이동 |
| `bandText` | 5 | 12 | 14 | 사진 밴드 글자 이동 |
| `figure` | 4 | 8 | 11 | 본문 사진 패럴렉스 |

A는 정적(짧게, 적게), B는 대비가 큰 이동, C는 길고 부드럽게. **숫자만 다르고 모션 코드는 동일**합니다.

A안만 `hero.enabled: false` 입니다 — 데스크톱에서도 히어로를 붙잡지 않고 사진을 밀지 않으며(`pinSpan 1.0` · `photoRise 0`), 움직임 줄이기 설정에서는 카피와 예약 CTA가 처음부터 제자리에 보입니다. B·C는 기존처럼 핀·스크럽을 씁니다.

### 2-4. 첫 화면 연출 (`assets/js/hero-stage.js` + `concept.css`)

`work/hero-5-variants` 에서 검증한 'AI 티 안 나는 첫 화면 5종' 가운데, 세 안의 뼈대에 맞는 하나씩만 옮겼습니다.
`<body data-hero-stage="...">` 하나로 갈리고, 스크립트는 세 안이 같은 파일을 씁니다.

| 안 | 연출 | 화면에서 일어나는 일 | 모바일 |
| --- | --- | --- | --- |
| **A** | 미니멀 리빌 (`minimal`) | 헤어라인 한 줄이 그어지고 → 상담 문구가 줄 단위 마스크에서 올라오고 → 사진이 1.055에서 1로 정착 | 같음 (등장만) |
| **B** | 슈링킹 히어로 (`shrink`) | PC에서 첫 화면을 160vh 붙잡고, 스크롤에 따라 우측 사진 프레임이 카드로 줄어들며 본문으로 넘김 | 붙잡지 않고 등장만 |
| **C** | 볼드 타이포 (`typography`) | 헤드라인이 PC에서 화면 폭까지 커지고(3줄), 스크롤하면 줄마다 10·22·34px씩 다른 속도로 밀림 | 등장만 (글자 크기는 모바일 기준 유지) |

지키는 선:

- 로더 없음 — 등장은 **1.7초 안에** 끝납니다(가장 늦은 항목 530ms 시작 + 900ms)
- `prefers-reduced-motion: reduce` 이면 스크립트가 아무것도 하지 않고 CSS가 최종 상태를 보여 줍니다(B는 붙잡지 않고 일반 섹션)
- 스크롤 가로채기 없음 — `scroll` 이벤트에서 위치만 읽어 `--p`(0~1)를 CSS 변수로 넘깁니다
- 등장은 Web Animations API 로 덧입히는 방식이라, JS가 없거나 실패해도 콘텐츠는 처음부터 보입니다
- 그라데이션·네온·카드 추가 없음 — A는 선 하나, B는 사진 축소, C는 글자 크기와 줄 시차뿐

---

## 3. 온보딩 필드 → 화면 반영 (매핑표)

| 온보딩 필드 | 화면에서 쓰이는 곳 |
| --- | --- |
| `client.brand` | 병원명·브랜드·헤더·푸터·타이틀·OG |
| `content.final_note` (파싱) | 영문 상호(`Yeonse Malgeun Dental`), 대표자(`김서준`) |
| `business_info.road_address` | 주소(5페이지 전부) |
| `business_info.phone` | 전화 표기 + `tel:` 링크 |
| `business_info.opening_hours` | 진료시간·점심·휴진 (`clinic-config.js` + 시간표 + 안내문 + 오늘 진료칩) |
| `business_info.parking` | 주차 안내·FAQ·오시는 길 |
| `business.service` / `materials.partial.services` | 히어로·사진 밴드·진료 안내 리드 |
| `business.target` | 병원 소개 리드 |
| `business.customer_problem` / `desired_change` | 소개 본문 · 진료 철학 |
| `business.differentiator` | 진료 철학 제목 · 기록 카드 · FAQ |
| `business.memorable_message` | 히어로 한 줄 |
| `project.primary_action` | 헤더 `.hd__btn` · 모바일 메뉴 · 히어로 · 카드 CTA 라벨(`예약하기` / `예약 신청서 작성`)과 동작(예약→`contact.html#booking`, 전화→`tel:`, 카카오톡→`links.kakao`, 방문→`contact.html#way`) |
| `trust.customer_concerns` | FAQ 질문 순서 |
| `materials.partial.pricing·policies·process` | 소개 · 오시는 길 · FAQ |
| `content.must_know` | FAQ 비용 답변 |
| `design.tone` / `style_diagnosis` | 3안 모드: 컨셉이 우선. 단일 모드: `choose_layout_for_brief()` 가 레이아웃(A·B·C)·히어로 연출·타이포·모션을 고르고, `choose_palette()` 가 포인트 컬러 후보를 고릅니다. `spaceDense` 는 섹션 여백(`--density`), `staticDynamic` 1~2 는 모션 강도를 줄입니다 |
| `design.avoid` | 단일 모드: '어둡·무거' 류 기피 문구가 있으면 어두운 B 레이아웃을 감점. 그 외에는 리포트에만 남김 |

생성된 FAQ:

1. **진료비는 얼마인가요?** → 비급여 진료비는 홈페이지에 항목별로 공개하고, 상담 때 총액을 적어 드립니다. <a href="treatments.html#fee">진료비 표 보기</a>
2. **토요일에도 진료하나요? 진료 시간은 어떻게 되나요?** → 평일 09:30–19:00, 토 09:30–13:00. 점심시간은 13:00–14:00이고 일·공휴일은 휴진입니다.
3. **주차는 되나요?** → 건물 뒤편 5대, 진료 받으시면 1시간 무료.
4. **상담할 때 어떤 설명을 받을 수 있나요?** → 상담할 때 촬영 사진을 함께 보면서 어느 치아가 문제인지 짚어 드립니다. 설명이 자세하다는 말을 자주 듣습니다.
5. **치료를 어디까지 하고, 무엇을 지켜보나요?** → 치료 계획과 비용을 먼저 알고, 지금 꼭 해야 하는 치료와 지켜볼 치료를 나눠서 결정하실 수 있게 합니다.

---

## 4. 코드 구조 (리뷰 순서)

```
onboarding-3way-demo/
  index.html                 비교 허브 (세 안 카드 + 차이 비교표)
  a/  b/  c/                 시안 — 각각 5페이지(index·about·treatments·doctors·contact) + assets
  a|b|c/assets/js/hero-stage.js  첫 화면 연출(A 미니멀 리빌 · B 슈링킹 · C 볼드 타이포)
  shots/hero-a|b|c.png       허브 카드 썸네일 (PC 1440×900 첫 화면)
  generator/                 생성기 + 입력 + 이 문서
    generate_from_onboarding.py
    last-brief.json
    README.md
```

```bash
python3 generate_from_onboarding.py \
  --brief last-brief.json \
  --template ../dental-template-preview \
  --out ../site-3way
```

`--mode single` 로 부르면 한 벌만(`site-out/`) 만듭니다. 이때도 온보딩의 스타일 진단 6축(`staticDynamic`·`monochromeColorful`·`simpleElaborate`·`spaceDense`·`textImage`·`fontModernEmotional`)과 분위기(`design.tone`)·기피(`design.avoid`)를 읽어 `choose_layout_for_brief()` 가 **A·B·C 중 레이아웃 하나를 골라**(동점이면 B → C → A, A는 TU치과 원본 뼈대라 기본값으로 밀지 않음) 그 뼈대·히어로 연출·타이포·모션으로 생성합니다. 포인트 컬러 계열 토큰은 고른 레이아웃의 중성 토큰 위에 브랜드 컬러(`brand_element_other` 의 `#RRGGBB` → 없으면 `choose_palette()`)로 갈아 끼우고, `spaceDense`(여백 중심 1~2 / 밀도 높음 4~5)면 `:root{--density}` 로 섹션 세로 여백을 조절합니다.

`--demo on|off` 는 공개 데모 표시를 켜고 끕니다(기본 `auto` = three:on / single:off).
켜면 모든 페이지에 `noindex`·`og:image`(`assets/img/og-preview.jpg`)가 들어가고,
첫 화면·예약 폼·진료비 표에 `템플릿 데모 · 실제 예약 접수 없음` 안내,
예약 CTA `예약 화면 미리보기`, 예약 폼 입력 **비활성**(전송·저장 없음)이 붙습니다.
네이버 예약·카카오톡 플로팅 버튼은 데모 모드와 무관하게 주소가 없을 때 `준비 중` 안내와 `is-coming` 표시로 바뀝니다.
`--demo off` 로 부르면 원래 CTA(`primary_action` 에 맞춘 라벨·동작)와 입력 폼을 씁니다.

**인라인 수정 대신 생성기를 고치는 자리**

| 바꾸고 싶은 것 | 고칠 곳 |
| --- | --- |
| 데모 안내 문구·CTA·폼 비활성 | `apply_demo()` · `write_demo()` · `DEMO_*` 상수 |
| CTA 라벨·동작(`primary_action`) | `CTA_MAP` · `CTA_TARGET` · `cta_href_attrs()` · `apply_cta()` |
| 플로팅 예약·카카오 버튼 `준비 중` 안내 | `apply_link_buttons()` · `append_coming_css()` |
| 홈 '진료 과정 보기' 목적지 | `page_index()` 의 `story__more` 치환 + `page_treatments()` 의 `id="process"` |
| B안 첫 화면 구성(배지·키워드·CTA) | `_b_hero()` · `CONCEPT_CSS_B` 의 `b-hero` 블록 |
| C안 첫 화면 구성(아치 사진·헤드라인) | `_c_hero()` · `CONCEPT_CSS_C` 의 `c-hero` 블록 |
| B·C 섹션 배치(카드 그리드·정보 카드) | `_layout_b()` · `_layout_c()` + `b-svc`·`b-info`·`c-svc`·`c-story-list` CSS |
| 하위 페이지 머리 사진 | `PHEAD_PHOTOS` |
| 모바일 첫 화면(H1·CTA) 위치 | `CONCEPT_CSS_A` 의 `@media (max-width:900px)` 블록 |
| 단일 모드 레이아웃 자동 선택 | `choose_layout_for_brief()` · `layout_scores_for_brief()` · `concept_with_brief_palette()` · `single_density_css()` |
| 움직임 줄이기 밴드 톤 | `CONCEPT_CSS_A` 의 `@media (prefers-reduced-motion: reduce)` |
| 공유 이미지 | `write_og_image()` |

**실행 흐름**

1. `build_model(brief, enrich, concept)` — 온보딩 JSON을 화면 문구 모델로 변환 (영업시간 파싱, FAQ 생성, 팔레트 선택)
2. `copy_template()` — 템플릿을 `out/{a,b,c}` 로 복사 (원본은 읽기 전용, `.py`·스크린샷은 제외)
3. `write_clinic_config()` — `assets/js/clinic-config.js` 의 `CLINIC_CONFIG` 교체 + 요일별 시간 계산 함수 교체
4. `patch_colors()` — 포인트 컬러 계열 hex/`rgba()` 일괄 치환 (원본 파일은 복사본 안에서만)
5. `append_contrast_fix()` · `patch_motion()` — 다크 섹션 대비 보정, `MOTION_CONFIG` 숫자 교체
6. `rebuild_popup()` — 공지 슬라이드 팝업 문구를 병원 값으로 재구성
7. `page_*(doc, m)` → `common_tokens(doc, m)` — 5페이지 문구 치환 (페이지 고유 문구 먼저, 공통 토큰 나중)
7-1. `restructure(doc, m)` — B·C만 마크업 뼈대 재구성(`_layout_b`·`_layout_c`: 히어로·밴드·카드 배치·하위 머리). A는 통과
7-2. `apply_cta(doc, m)` · `apply_link_buttons(doc, m)` — primary_action 에 맞춘 CTA 라벨·링크 통일, 플로팅 예약·카카오 버튼의 내부 안내문 → 고객용 `준비 중` 안내
8. `write_concept_css()` — `concept.css` 생성 + 5페이지에 링크 추가 (색·타이포·레이아웃 CSS가 여기서 갈립니다)
9. `write_demo()` — 데모 모드에서 `demo.css`·`og-preview.jpg` 생성 + 5페이지에 noindex·OG· 데모 안내·CTA·폼 비활성 (`apply_demo()`)
10. `build_hub()` · `generator_readme()` — 비교 허브와 이 문서

**설계 원칙 4개**

1. 템플릿 원본(`work/dental-template-preview/`)은 **절대 수정하지 않는다.** 항상 복사본 위에서 고친다.
2. 온보딩이 실제로 받은 값만 화면 문구로 쓴다. 받지 않은 값(의료진 약력·연혁·장비·비급여 금액)은 템플릿 예시를 두고 푸터 고지에 밝힌다.
3. 치환은 `Doc.sub(required=True)` — 문자열이 없으면 **조용히 건너뛰지 않고 실패**한다. 템플릿이 바뀌면 바로 드러난다.
4. 3안의 차이는 `CONCEPTS` 딕셔너리와 `restructure()` 두 곳에 모은다 — 색은 `tokens`, 글자·레이아웃 CSS는 `css`, 움직임은 `motion`, B·C의 마크업은 `restructure()`.

**어디부터 볼까**

| 보고 싶은 것 | 위치 |
| --- | --- |
| 3안 정의(색·모션·카피 요약) | `CONCEPTS` (파일 위쪽) |
| 단일 모드 레이아웃 자동 선택(점수 매핑) | `read_style_scores()` · `layout_scores_for_brief()` · `choose_layout_for_brief()` · `concept_with_brief_palette()` |
| 컨셉별 CSS | `CONCEPT_CSS_TOKENS` · `CONCEPT_CSS_A/B/C` · `concept_css()` |
| B·C 레이아웃 뼈대 | `restructure()` · `_layout_b()` · `_layout_c()` · `_b_hero()` · `_c_hero()` |
| 색 치환 | `palette_from()` · `patch_colors()` |
| 모션 수치 | `patch_motion()` |
| 첫 화면 연출(어느 안이 어떤 연출) | `CONCEPTS[].hero_stage` · `HERO_STAGE_CSS_A/B/C` · `HERO_STAGE_JS` |
| A안 헤어라인·줄 마스크 | `_layout_a()` · `_mask_lines()` |
| C안 헤드라인 줄 나누기 | `split_lines()` · `_c_hero()` |
| 문구 생성 | `build_model()` · `page_index/about/treatments/doctors/contact()` |
| FAQ 생성 규칙 | `build_model()` 안 `faq` 블록 |
| 허브 페이지 | `build_hub()` |

---

## 5. 자동 검증 (`verify_3way.py`)

허브 + 3안 × 5페이지를 PC 1440px · 모바일 390px 로 열어 확인합니다.

| 항목 | 기준 |
| --- | --- |
| HTTP 상태 | 전부 200 |
| 콘솔·페이지 에러 | 0 |
| 깨진 이미지 | 0 |
| 가로 스크롤 | 0px (모바일 포함) |
| 포인트 컬러 | 페이지의 `--accent` 가 그 안의 값과 일치 (A≠B≠C) |
| 바탕 톤 | `body` 배경색이 그 안의 값과 일치 |
| 사진 밴드 톤 | `.tu-band` 배경색이 세 안 모두 다름 |
| 모션 수치 | `window.MOTION_CONFIG` 가 그 안의 값과 일치 |
| 첫 화면 | A는 모바일 390×844에서 H1·CTA가 스크롤 없이 함께 보임 (B·C는 첫 화면 실측표로 확인) |
| 템플릿 잔여 문구 | "정원치과" · "김도현" · "하남풍산역" 0건 |
| 잔여 내부 문구 | "가이드 4-8" · "주소를 연결하는 자리" 0건 (플로팅 버튼은 고객용 `준비 중` 안내) |
| 상단 CTA 일치 | `.hd__btn` · 모바일 메뉴 `.btn` 라벨이 `primary_action`(데모 모드에서는 `예약 화면 미리보기`)과 일치 |

<!-- VERIFY:START -->
**결과: 32/32 통과 · 실패 0건** (허브 + 3안 × 5페이지 × PC 1440 · 모바일 390)

| 안 | 포인트 컬러 | 사진 밴드 | 제목 굵기 | 리빌 간격 |
| --- | --- | --- | --- | --- |
| A | `#2C3E50` | `rgb(248, 249, 250)` | 400 | 60ms |
| B | `#1B3A5C` | `rgb(14, 32, 54)` | 700 | 80ms |
| C | `#8A5638` | `rgb(42, 30, 23)` | 500 | 110ms |

- HTTP 200 · 콘솔/페이지 에러 0 · 깨진 이미지 0 · 가로 스크롤 0px 를 32개 화면 모두에서 확인
- 세 안의 포인트 컬러·사진 밴드 색·제목 굵기·모션 수치가 실제로 다르게 적용된 것을 확인
- 온보딩 값(병원명·대표자·전화·진료시간·주소·CTA)이 화면에 있는지, 템플릿 원본 문구가 남지 않았는지 확인
- 원본 리포트: `verify-3way-report.json` (작업 폴더)

**첫 화면 H1·CTA 동시 노출 (A·B·C × PC 1440×900 · 모바일 390×844)**

| 화면 | H1 하단 | CTA 하단 | 뷰포트 |
| --- | --- | --- | --- |
| A · pc | 722px | 852px | 900px |
| B · pc | 312px | 649px | 900px |
| C · pc | 481px | 627px | 900px |
| A · mo | 598px | 702px | 844px |
| B · mo | 214px | 508px | 844px |
| C · mo | 274px | 403px | 844px |

- 세 안 모두 스크롤 없이 H1과 첫 CTA가 첫 화면에 들어오는 것을 확인

**공개 데모 표시(GPT 검토 3-1)**

- 3안 × 5페이지 모두 `noindex`·`og:image`(1200×630) 있음
- 예약 폼 입력 14개 중 활성 0개 (시연용·전송 없음)
- 움직임 줄이기에서 사진 밴드 불투명도 0.4 (그레이스케일 유지)

**첫 화면 연출 (A 미니멀 리빌 · B 슈링킹 히어로 · C 볼드 타이포)**

- 홈 3안 × PC·모바일 6개 화면: 콘솔 에러 0 · 가로 넘침 0 · 로드 2.08초 뒤 줄 변환 0/불투명도 1 (등장이 2초 안에 끝남)
- B PC: 사진 프레임 545px → 414px (높이 307px, --p 1.0000) 로 줄고 캡션이 프레임 아래로 나옴 · 모바일은 붙잡지 않음
- C PC: 헤드라인 3줄, 스크롤 시 줄마다 다른 이동량(10·22·34px) · A는 헤어라인 → 줄 마스크 → 사진 정착
- 움직임 줄이기: 3안 모두 등장·축소 없이 최종 상태, B는 붙잡지 않음(height:auto)
- 실패 0건
<!-- VERIFY:END -->

---

## 6. 확인되지 않아 예시로 남은 것

- 의료진 약력·경력·전문의 자격, 개원 연도·연혁 — 온보딩에서 받지 않음
- 검사 장비 목록, 임플란트 방문 횟수 같은 일반 진료 설명 — 템플릿 예시
- 비급여 진료비 금액표 — 템플릿 예시 금액
- 사진 전부 — AI 생성 예시 이미지
- 후기·수치·자격 — 공개 전 증빙 확인 항목(`launch_blockers`)

생성 중 경고:

- 없음

---

## 7. 다음 단계 후보

1. **안 고르기** — A/B/C 중 하나 또는 픽셀 단위 섞기
2. **다음 온보딩으로 확장** — 같은 명령에 `--brief` 만 받겨 쓰면 다른 병원 3안도 나옵니다(치과 외 업종은 템플릿 문구가 남습니다)
3. **고객 전달용으로 다듬기** — 환자에게 보여줄 때는 3안 허브를 그대로 써도 되고, 2안으로 좁혀도 됩니다

---

## 8. GPT와 같이 볼 때

이 문서 하나로 판단이 안 되는 부분은 아래 두 파일을 같이 붙여 넣으면 됩니다.

- `generator/generate_from_onboarding.py` — 3안이 어디서 갈리는지(색=`CONCEPTS[].tokens`, 글자=`CONCEPTS[].css`, 움직임=`CONCEPTS[].motion`)
- `a/index.html` / `b/index.html` / `c/index.html` — 실제 렌더링 결과 (미리보기: 위 라이브 링크)

묻기 좋은 질문 예시: "세 안 중 임플란트 중심 병원에 맞는 건?", "B의 제목 무게 + C의 바탕색 조합이면 어떤 값이 바뀌어야 하나?", "이 생성기 구조에서 업종이 바뀔 때 깨질 부분은?"
