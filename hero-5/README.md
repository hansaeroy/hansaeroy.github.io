# AI 티 안 나는 첫 화면 5종 — 마메든LAB

`@bitstudio.lab`이 정리한 순서(❶ 로고 리빌 → ❺ 익스펜딩 히어로) 그대로 만든 첫 화면 시안 5종입니다.
한 사이트의 다섯 가지 첫 화면을 같은 톤(에디토리얼·하이엔드)으로 비교할 수 있게 묶었습니다.

## 보는 법

- `index.html` — 상단 바에서 1~5번을 바로 전환(키보드 `1`–`5`), `다시 보기`(`R`)
- 각 시안 단독 주소 — `01-logo-reveal.html` … `05-expanding-hero.html`
- 라이브 — https://hansaeroy.github.io/hero-5/

## 다섯 가지 연출

| # | 파일 | 연출 | 구현 포인트 |
|---|------|------|-------------|
| ❶ | `01-logo-reveal.html` | 로고 리빌 | 화면 폭을 채우는 워드마크가 한 글자씩 마스크에서 올라오고, 퍼센트 카운터·진행선이 끝나면 로더가 위로 걷히며 히어로가 드러남 |
| ❷ | `02-minimal-reveal.html` | 미니멀 리빌 | 장식 없이 헤어라인이 왼쪽에서 그어지고, 타이포가 줄 단위로 올라오고, 이미지가 아래에서 드러남 |
| ❸ | `03-bold-typography.html` | 볼드 타이포 | 화면 폭을 거의 채우는 두 줄(작은 줄 + 큰 줄) 타이포. 스크롤하면 줄마다 다른 속도로 살짝 밀림 |
| ❹ | `04-shrinking-hero.html` | 슈링킹 히어로 | 히어로가 220vh 구간에 고정된 채, 스크롤에 따라 사진이 작은 카드로 줄어들고 캡션이 따라붙음 |
| ❺ | `05-expanding-hero.html` | 익스펜딩 히어로 | 작은 창으로 시작한 사진이 스크롤에 따라 화면 전체를 덮고, 그 위에서 헤더 색이 종이색으로 바뀜 |

## 디자인 규칙

- 팔레트: 뼈색 `#f2eee7` / 잉크 `#17140f` / 포인트 1색(테라코타 계열). 그라데이션·네온·중앙정렬 카드 없음
- 타이포: Pretendard 가변 폰트(로컬 서브셋 `assets/fonts/`, 132KB) — 외부 폰트 CDN 없음
- 여백: `--gut` 하나로 통일, 모든 섹션은 `--gut` 기준 정렬
- 모션: `prefers-reduced-motion` 이면 모든 연출을 끄고 최종 상태로 표시
- 사진: Pexels 무료 라이선스 (19669664 / 38344729 / 41581033 / 19265070), 크롭·리사이즈만 함

## 구조

```
index.html                5종 비교 뷰어 (iframe + 상단 스위처)
01~05 .html               시안 각각
assets/css/core.css       공통 토큰·타이포·섹션·리빌 유틸
assets/css/v1~v5.css      시안별 스타일
assets/js/util.js         리빌 옵저버, 스크롤 진행률 트래커
assets/img/               히어로 사진
assets/fonts/             Pretendard 서브셋
verify.py                 Playwright 검증 + 스크린샷 (PC 1440×900 / 모바일 390×844)
shots/<시각>/             실행마다 새 폴더에 스크린샷 저장
```

## 검증

```
LD_LIBRARY_PATH=/workspace/libs/root/usr/lib/x86_64-linux-gnu python3 verify.py
```

- 5개 시안 × PC/모바일: 콘솔 에러 0건, 가로 넘침 0px
- 뷰어: 1→5 전환·`다시 보기` 동작 확인
- 스크린샷: 시안별 연출 전/중/후 (4·5번은 스크롤 전·중·끝·이후)

## 문구를 고칠 때

`assets/fonts/`의 폰트는 이 페이지들이 쓰는 글자만 담은 서브셋입니다.
없는 글자를 쓰면 시스템 폰트로 떨어지므로, 문구를 크게 바꿨다면 서브셋을 다시 만들어 주세요.

```
pyftsubset PretendardVariable.woff2 --text-file=<글자목록.txt> --flavor=woff2 \
  --layout-features='*' --drop-tables+=DSIG --output-file=assets/fonts/pretendard-var-subset.woff2
```
