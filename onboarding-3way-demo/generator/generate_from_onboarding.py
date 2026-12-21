#!/usr/bin/env python3
"""온보딩 v2 제출 JSON → 정원치과 5페이지 시안 생성기.

    python3 generate_from_onboarding.py \
        [--brief last-brief.json] [--template ../dental-template-preview] \
        [--out site-out] [--enrich enrich.json] [--report generation-report.json]

설계 원칙
1) 템플릿 원본(work/dental-template-preview)은 읽기만 한다. 복사본을 out/ 에 만들어 고친다.
2) 온보딩이 실제로 받은 값만 화면 문구로 쓴다. 받지 않은 항목(의료진 개별 약력·연혁·장비·
   비급여 금액)은 템플릿 예시를 그대로 두고 푸터 고지에 "확인 전 예시"로 밝힌다.
3) 폼에 없는 항목(영문 상호·대표자)은 6단계 자유서술(final_note)에서 파싱하고,
   없으면 enrich.json 으로 보완한다. 둘 다 없으면 빈 값으로 두고 리포트에 남긴다.
4) 치환은 "이 문자열이 없으면 실패"로 처리해, 템플릿이 바뀌면 조용히 건너뛰지 않게 한다.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

PAGES = ["index.html", "about.html", "treatments.html", "doctors.html", "contact.html"]
SKIP_DIRS = {"screenshots", "__pycache__", ".git"}
SKIP_SUFFIX = {".py"}
SKIP_FILES = {"report-live.json", "report-local6.json", "report-v5-live.json",
              "report-v6-live.json", "report-v7-live.json", "report-v7-local.json"}

DAY_KO = {0: "일", 1: "월", 2: "화", 3: "수", 4: "목", 5: "금", 6: "토"}
DAY_LABEL = {0: "일요일", 1: "월요일", 2: "화요일", 3: "수요일", 4: "목요일", 5: "금요일", 6: "토요일"}
DAY_CHARS = "일월화수목금토"

TEMPLATE_ACCENT = "#0F6B56"
TEMPLATE_ACCENT_2 = "#8FBFAF"
TEMPLATE_ACCENT_DEEP = "#0A4C3D"
TEMPLATE_ACCENT_SOFT = "#EAF3EF"

# ────────────────────────── 3안(컨셉) 정의 ──────────────────────────
# 같은 온보딩 답변으로 서로 다른 결정을 하는 세 가지 디자인.
#   · 색   → tokens (concept.css 의 :root 토큰으로 덮어씀)
#   · 글자 → css 안의 타이포 규칙
#   · 움직임 → motion (assets/motion.js 의 MOTION_CONFIG 숫자)
# 템플릿 원본 파일은 건드리지 않고, 복사본 위에 concept.css 한 장만 더 얹는다.

CONCEPT_CSS_TOKENS = """/* ============================================================
   concept.css — @NAME@
   템플릿 원본(style.css · tu.css)은 그대로 두고 이 파일만 덧씌웁니다.
   1) 색 토큰  2) 공통 보정  3) @LABEL@ 컨셉의 타이포·밴드 손질
   ============================================================ */

/* 1. 색 토큰 ------------------------------------------------- */
:root{
  --paper:@PAPER@;          /* 바탕 */
  --paper-2:@PAPER2@;       /* 섹션 바탕 */
  --paper-3:@PAPER3@;       /* 카드·표 머리 */
  --ink:@INK@;              /* 제목 */
  --ink-2:@INK2@;
  --body:@BODY@;            /* 본문 */
  --muted:@MUTED@;
  --faint:@FAINT@;
  --line:@LINE@;
  --line-2:@LINE2@;
  --accent:@ACCENT@;        /* 포인트 1색 */
  --accent-2:@ACCENT2@;     /* 다크 섹션 라벨 */
  --accent-deep:@DEEP@;
  --accent-soft:@SOFT@;
}

/* 2. 공통 보정 — 바탕색이 바뀌면 흰색을 전제한 곳을 같이 맞춥니다 */
body{background:var(--paper)}
.hd{background:@HEADBG@}
.hd.is-scrolled{background:@HEADBG2@}
.tu-hero__media,.svc__fig,.story__fig{background:@MEDIABG@}
.tu-hero__veil{background:@VEIL@}
.tu-band{background:@BANDBG@}
.tu-band__img{opacity:@BANDIMGOP@;@BANDIMGFILTER@}
.tu-band::after{background:@BANDOVERLAY@}
.ft{background:var(--paper)}
::selection{background:var(--accent)}
"""

CONCEPT_CSS_A = """
/* 3. A안 — 에디토리얼 풀블리드: 여백을 늘리고, 굵기를 낮추고, 선을 얇게 ---- */
h1,h2,h3{font-weight:400;letter-spacing:-.055em}
h1{font-size:clamp(32px,4.4vw,62px);line-height:1.28}
h2{font-size:clamp(25px,2.9vw,38px)}
h3{font-weight:600}
/* 첫 화면 — 상담 문구가 제목 역할을 하고, 영문 상호는 작고 옅게 (feedback.md 1번 항목) */
.tu-hero__line{font-size:clamp(20px,2.6vw,42px);font-weight:400;line-height:1.38;letter-spacing:-.014em;color:var(--ink)}
.tu-hero__word{font-weight:300;color:var(--muted);letter-spacing:.04em;text-transform:none}
.tu-kicker{font-weight:500;letter-spacing:.34em;text-indent:.34em}
.tu-sec,.tu-serv,.tu-stories,.tu-faq,.tu-visit{padding-top:calc(clamp(72px,9vw,132px) * 1.18 * var(--density,1))}
.tu-sec,.tu-stories{padding-bottom:calc(clamp(72px,9vw,132px) * var(--density,1))}
.tu-faq{padding-bottom:calc(clamp(64px,8vw,112px) * var(--density,1))}
.tu-visit{padding-bottom:calc(clamp(72px,9vw,120px) * var(--density,1))}
.tu-serv{padding-bottom:calc(clamp(48px,6vw,80px) * 1.2 * var(--density,1))}
.tu-phil__in{max-width:540px}
.tu-sec__lead{max-width:34em}
.tu-hero__meta{letter-spacing:.32em;color:var(--muted)}
.tu-hero__veil{height:68%}
.tu-phil__h{font-weight:400}
.tu-big{font-weight:200;font-size:clamp(26px,4.6vw,92px);letter-spacing:.10em}
.tu-band{height:auto;min-height:clamp(360px,58svh,540px);display:grid;place-items:center;
  border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:clamp(64px,8vw,110px) 0}
.tu-band__in{color:var(--ink)}
.tu-band__kicker{color:var(--accent);font-weight:500}
.tu-band__word{color:var(--ink);font-weight:200;letter-spacing:.03em;font-size:clamp(32px,6.6vw,120px)}
.tu-band__sub{color:var(--body)}
.tu-band__meta{color:var(--muted)}
.tu-serv__head,.tu-stories__head{text-align:left}
.tu-sec__lead{text-align:left;margin-left:0;margin-right:0}
.pill,.hd__btn,.ask__send,.ask__form input,.ask__form select{border-radius:0}
.hd__btn{height:36px;padding:0 18px;border-color:var(--line-2);color:var(--ink)}
.hd__btn:hover{background:var(--ink);border-color:var(--ink);color:#fff}
.pill{height:46px;padding:0 24px;border-color:var(--line-2);color:var(--ink)}
.pill:hover{background:var(--ink);border-color:var(--ink);color:#fff}
.tu-hero__cta .pill{background:var(--ink);border-color:var(--ink);color:#fff}
.tu-hero__cta .pill:hover{background:var(--accent);border-color:var(--accent)}
.float__b{background:var(--paper);color:var(--accent);border:1px solid var(--line-2);box-shadow:none}
.float__b:hover{background:var(--accent-soft);color:var(--accent-deep)}
.tu-today{background:transparent;border:1px solid var(--line-2);color:var(--accent)}
.story{border-top:1px solid var(--line)}
.tu-serv__bar i{width:20%}
/* 움직임 줄이기 — 히어로 사진·문구·CTA는 처음부터 제자리에 보이고,
   사진 밴드는 밝기(40%)·색(그레이스케일)을 그대로 둔 채 이동만 멈춥니다.
   (예전에는 opacity:1!important 가 밴드 사진까지 밝혀 버렸습니다) */
@media (prefers-reduced-motion: reduce){
  .tu-hero__media img,.tu-hero__type,.tu-hero__phil,.tu-band__word{transform:none!important;opacity:1!important}
  .tu-band__img{transform:none!important;opacity:.4!important;filter:grayscale(.86) contrast(.96)!important}
}
/* 모바일 첫 화면 — 390×844에서 H1(상담 문구)과 첫 CTA가 스크롤 없이 함께 보이도록
   문구 블록을 위로 올립니다. 사진 높이는 그대로 두고 아래 여백만 씨서 올립니다. */
@media (max-width:900px){
  .tu-hero__type{padding-bottom:clamp(92px,17svh,150px)}
  .tu-hero__line{font-size:clamp(20px,5.4vw,25px);line-height:1.36}
  .tu-hero__cta .pill{height:48px;padding:0 26px;font-size:13px}
}
"""

CONCEPT_CSS_B = """
/* 3. B안 — 모던 클리닉 스플릿: 굵은 제목, 네이비 포인트, 각진 카드 ------------- */
h1,h2,h3{font-weight:700;letter-spacing:-.05em}
h1{font-size:clamp(36px,5vw,76px);line-height:1.2}
h2{font-size:clamp(27px,3.2vw,46px)}
.brand__word{font-weight:700;letter-spacing:-.05em}
.tu-kicker,.tu-band__kicker{font-weight:700;letter-spacing:.3em;text-indent:.3em}
.tu-hero__line{font-weight:700;font-size:clamp(14px,1.16vw,17px);letter-spacing:-.01em}
.tu-hero__meta{color:var(--muted);font-weight:600;letter-spacing:.3em}
.tu-hero__veil{height:72%}
.tu-phil__h{font-weight:700}
.tu-big{font-weight:700;letter-spacing:-.025em;font-size:clamp(38px,8vw,152px)}
.tu-band{height:clamp(500px,90svh,860px)}
.tu-band__word{font-weight:700;letter-spacing:-.03em}
.tu-band__sub{color:rgba(255,255,255,.9)}
.topstrip{background:@TOPSTRIPBG@;border-bottom:0;color:rgba(255,255,255,.66)}
.topstrip b,.topstrip__right a{color:#fff}
.topstrip .dot{background:@TOPDOT@;box-shadow:0 0 0 3px @TOPDOTRING@}
.hd{border-bottom:1px solid @HDBORDER@}
.tu-serv,.tu-stories,.tu-faq,.tu-visit{border-top:1px solid var(--line-2)}
.pill,.hd__btn,.ask__send,.ask__form input,.ask__form select,.float__b{border-radius:2px}
.hd__btn{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}
.hd__btn:hover{background:var(--accent-deep);border-color:var(--accent-deep)}
.tu-hero__cta .pill{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600}
.ask{background:linear-gradient(90deg,@ASK1@ 0%,@ASK2@ 44%,@ASK3@ 100%);
  border-top:1px solid @ASKBORDER@}
.tu-today{background:@TODAYBG@;color:@TODAYFG@;font-weight:600}
.svc__name{font-weight:700;color:var(--ink)}
.story__h{font-weight:700}
.story__kicker,.story__more{font-weight:600}

/* ============================================================
   B안 전용 뼈대 — '모던 클리닉 · 스플릿 신뢰형'
   티유치과의 전면 사진 히어로를 쓰지 않습니다.
   첫 화면: 좌(배지·H1·핵심 진료 3키워드·진료시간·CTA) / 우(모서리를 정돈한 사진 프레임)
   ============================================================ */

/* 1) 스플릿 히어로 ------------------------------------------- */
.b-hero{background:var(--paper);border-bottom:1px solid var(--line);
  padding:calc(clamp(24px,3.2vw,54px) * var(--density,1)) 0 calc(clamp(32px,4.2vw,64px) * var(--density,1))}
.b-hero__in{display:grid;grid-template-columns:minmax(0,1.04fr) minmax(0,.96fr);
  gap:clamp(24px,4vw,64px);align-items:center;width:100%;max-width:var(--shell);
  margin:0 auto;padding:0 var(--gutter)}
.b-hero__copy{display:block;padding:clamp(2px,1.4vw,16px) 0}
.b-badge{display:inline-flex;align-items:center;gap:8px;padding:7px 13px;border-radius:999px;
  border:1px solid var(--accent-soft);background:var(--accent-soft);
  color:var(--accent-deep);font-size:11px;font-weight:700;letter-spacing:.05em}
.b-badge::before{content:"";width:5px;height:5px;background:var(--accent);flex:none}
.b-hero__h1{margin:clamp(13px,1.7vw,21px) 0 0;color:var(--ink);
  font-size:clamp(29px,3.3vw,50px);line-height:1.24;letter-spacing:-.045em}
.b-hero__lead{margin:clamp(11px,1.4vw,17px) 0 0;max-width:34em;
  font-size:clamp(13.5px,1.02vw,15px);line-height:1.85;color:var(--body)}
.b-keys{margin:clamp(15px,1.9vw,23px) 0 0;padding:0;list-style:none;display:grid;gap:8px}
.b-keys li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:baseline;
  border-left:3px solid var(--accent);background:var(--paper-2);padding:9px 14px;
  font-size:13px;line-height:1.5;color:var(--ink);letter-spacing:-.01em}
.b-keys b{font-size:10px;font-weight:700;letter-spacing:.14em;color:var(--accent)}
.b-hero__hours{margin:clamp(13px,1.7vw,19px) 0 0;display:flex;flex-wrap:wrap;gap:6px 14px;
  font-size:12.5px;letter-spacing:.01em;color:var(--muted)}
.b-hero__hours b{color:var(--ink);font-weight:600}
.b-hero__cta{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-top:clamp(17px,2.1vw,25px)}
.b-hero__cta .pill{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:600;
  height:52px;padding:0 26px;font-size:13px}
.b-hero__cta .pill:hover{background:var(--accent-deep);border-color:var(--accent-deep);color:#fff}
.b-hero__ghost{font-size:12.5px;color:var(--accent);border-bottom:1px solid var(--line-2);padding-bottom:2px}
.b-hero__ghost:hover{color:var(--accent-deep);border-bottom-color:var(--accent)}
.b-hero__fig{position:relative;margin:0;border:1px solid var(--line-2);border-radius:6px;
  overflow:hidden;background:var(--paper-3);box-shadow:0 28px 64px -38px rgba(@SHADOWRGB@,.55)}
.b-hero__fig img{display:block;width:100%;height:clamp(300px,42vw,530px);object-fit:cover;
  object-position:52% 38%}

/* 2) 수치·시간 신뢰 스트립 (사진 밴드 대신) ------------------- */
.b-band{height:auto;min-height:0;display:block;padding:calc(clamp(38px,4.8vw,66px) * var(--density,1)) 0}
.b-band::after{display:none}
.b-band__in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);
  gap:clamp(20px,3.4vw,52px);align-items:center;width:100%;max-width:var(--shell);
  margin:0 auto;padding:0 var(--gutter);text-align:left}
.b-band__kicker{margin:0;font-size:10.5px;font-weight:700;letter-spacing:.28em;color:rgba(255,255,255,.6)}
.b-band__h{margin:12px 0 0;color:#fff;font-size:clamp(19px,1.95vw,27px);line-height:1.5;letter-spacing:-.02em}
.b-band__p{margin:10px 0 0;max-width:30em;font-size:13px;line-height:1.85;color:rgba(255,255,255,.78)}
.b-nums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;margin:0;
  background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.18)}
.b-nums>div{background:var(--accent-deep);padding:clamp(12px,1.4vw,18px) clamp(14px,1.6vw,20px)}
.b-nums dt{margin:0;font-size:10px;font-weight:600;letter-spacing:.16em;color:rgba(255,255,255,.62)}
.b-nums dd{margin:6px 0 0;font-size:clamp(12.5px,1.05vw,14.5px);font-weight:600;color:#fff;line-height:1.45}

/* 3) 진료 안내 — 가로 슬라이드 대신 2×2 카드 그리드 ---------- */
.b-svc{padding:calc(clamp(54px,6.6vw,104px) * var(--density,1)) 0 calc(clamp(44px,5vw,78px) * var(--density,1));border-top:1px solid var(--line);overflow:visible}
.b-svc__head{text-align:left;width:100%;max-width:var(--shell);margin:0 auto;padding:0 var(--gutter)}
.b-svc__head .tu-big{font-size:clamp(28px,4vw,60px);color:var(--ink);letter-spacing:-.045em;white-space:normal}
.b-sec__kicker{margin:0;font-size:10.5px;font-weight:700;letter-spacing:.28em;color:var(--accent);text-transform:uppercase}
.b-h2{margin:10px 0 0;color:var(--ink);font-size:clamp(24px,2.5vw,36px);line-height:1.35;letter-spacing:-.04em}
.b-svc__head .tu-sec__lead{margin-left:0;margin-right:0;text-align:left;max-width:42em}
.b-svc__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
  gap:clamp(13px,1.7vw,24px);width:100%;max-width:var(--shell);
  margin:clamp(24px,3vw,40px) auto 0;padding:0 var(--gutter)}
.b-svc__grid .svc{flex:none;display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);
  grid-template-areas:"fig body" "fig cta";grid-template-rows:minmax(0,1fr) auto;
  border:1px solid var(--line);border-radius:4px;overflow:hidden;background:var(--paper)}
.b-svc__grid .svc__fig{grid-area:fig;aspect-ratio:auto;height:100%;min-height:200px;background:var(--paper-3)}
.b-svc__grid .svc__body{grid-area:body;display:block;margin:0;text-align:left;
  padding:clamp(15px,1.7vw,23px) clamp(15px,1.7vw,23px) 0}
.b-svc__grid .svc__name{font-size:clamp(17px,1.6vw,21px)}
.b-svc__grid .svc__desc{margin-top:9px;font-size:13px;line-height:1.8}
.b-svc__grid .svc__cta{grid-area:cta;margin:0;text-align:left;
  padding:clamp(11px,1.3vw,17px) clamp(15px,1.7vw,23px) clamp(15px,1.7vw,22px)}
.b-svc__grid .svc__cta .pill{height:38px;padding:0 16px;font-size:12px}

/* 4) 진단 기록 — 카드 레일 대신 3열 정보 카드 ------------------ */
.b-stories{padding:calc(clamp(54px,6.6vw,104px) * var(--density,1)) 0;border-top:1px solid var(--line-2);
  background:var(--paper-2);overflow:visible}
.b-info__head{width:100%;max-width:var(--shell);margin:0 auto;padding:0 var(--gutter);text-align:left}
.b-info__head .tu-sec__lead{margin-left:0;margin-right:0;text-align:left;max-width:42em}
.b-info{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(13px,1.7vw,24px);
  width:100%;max-width:var(--shell);margin:clamp(22px,2.8vw,38px) auto 0;padding:0 var(--gutter);
  counter-reset:bnum}
.b-info .story{flex:none;display:flex;flex-direction:column;border:1px solid var(--line);
  background:var(--paper);padding:clamp(14px,1.6vw,20px);text-align:left}
.b-info .story::before{counter-increment:bnum;content:"0" counter(bnum);display:block;
  margin-bottom:12px;font-size:11px;font-weight:700;letter-spacing:.16em;color:var(--accent)}
.b-info .story__fig{aspect-ratio:16/10;border-radius:2px}
.b-info .story__kicker{margin-top:12px}
.b-info .story__h{font-size:clamp(16px,1.35vw,19px)}
.b-info .story__more{margin-top:auto;padding-top:12px}

/* 5) 오시는 길 — 표를 신뢰형 카드로 --------------------------- */
.b-visit{border-top:1px solid var(--line-2);background:var(--paper)}
.b-visit .tu-visit__h{color:var(--ink);font-weight:700}
.b-visit .tu-hours{border-top:2px solid var(--accent);border-bottom:1px solid var(--line)}
.b-visit .tu-hours caption{font-weight:600;color:var(--ink);letter-spacing:.03em}
.b-visit .tu-visit__acts .pill{background:var(--accent);border-color:var(--accent);color:#fff}

/* 5-2) FAQ — 제목(좌) + 질문(우) 2열 정보 배치 ---------------- */
.concept-b .tu-faq__in{display:grid;grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr);
  grid-template-rows:auto auto 1fr;gap:0 clamp(24px,4vw,64px);max-width:var(--shell);
  margin:0 auto;padding:0 var(--gutter);text-align:left}
.concept-b .tu-faq__in>.tu-kicker{grid-column:1;grid-row:1}
.concept-b .tu-faq__in>.tu-faq__h{grid-column:1;grid-row:2;margin-top:10px}
.concept-b .tu-faq__in>.tu-sec__lead{grid-column:1;grid-row:3;margin-left:0;margin-right:0;
  text-align:left;max-width:28em}
.concept-b .tu-faq__in>.faq{grid-column:2;grid-row:1 / span 3;margin-top:0;text-align:left}
@media (max-width:900px){
  .concept-b .tu-faq__in{grid-template-columns:1fr;grid-template-rows:auto}
  .concept-b .tu-faq__in>.tu-kicker,.concept-b .tu-faq__in>.tu-faq__h,
  .concept-b .tu-faq__in>.tu-sec__lead,.concept-b .tu-faq__in>.faq{grid-column:1;grid-row:auto}
  .concept-b .tu-faq__in>.faq{margin-top:24px}
}

/* 6) 하위 페이지 머리 — 좌 문구 / 우 사진 프레임 --------------- */
.b-phead{background:var(--paper);border-bottom:1px solid var(--line);
  padding:calc(clamp(22px,2.8vw,42px) * var(--density,1)) 0 calc(clamp(26px,3.2vw,46px) * var(--density,1))}
.b-phead__in{display:grid;grid-template-columns:minmax(0,1.06fr) minmax(0,.94fr);
  gap:clamp(22px,3.4vw,56px);align-items:center;width:100%;max-width:var(--shell);
  margin:0 auto;padding:0 var(--gutter)}
.b-phead .crumb{margin-bottom:clamp(13px,1.7vw,19px)}
.b-phead__h1{margin:clamp(11px,1.5vw,17px) 0 0;color:var(--ink);
  font-size:clamp(27px,3vw,45px);line-height:1.26;letter-spacing:-.045em}
.b-phead__lead{margin:clamp(11px,1.4vw,17px) 0 0;max-width:40em;
  font-size:clamp(13.5px,1.02vw,15px);line-height:1.85;color:var(--body)}
.b-phead__fig{margin:0;border:1px solid var(--line-2);border-radius:5px;overflow:hidden;
  background:var(--paper-3);box-shadow:0 22px 52px -40px rgba(@SHADOWRGB@,.5)}
.b-phead__fig img{display:block;width:100%;height:clamp(200px,24vw,320px);object-fit:cover}

/* 7) 하위 페이지 공통 — 각진 카드 · 진한 띠 -------------------- */
.concept-b .band{background:var(--accent-deep)}
.concept-b .band img{filter:saturate(.7) contrast(1.02)}
.concept-b .sec--ink{background:var(--accent-deep)}
.concept-b .tabs button{border-radius:2px}
.concept-b .steps{grid-template-columns:repeat(4,minmax(0,1fr))}
.concept-b .figure,.concept-b .figure--45 img,.concept-b .figure--43 img{border-radius:2px}

/* 8) 반응형 — 390px에서는 히어로가 상하 2단으로 쌓인다 --------- */
@media (max-width:900px){
  .b-hero{padding-top:16px}
  .b-hero__in{grid-template-columns:1fr;gap:clamp(18px,4vw,26px)}
  .b-badge{font-size:10.5px;padding:6px 11px}
  .b-hero__h1{font-size:clamp(25px,7vw,33px);line-height:1.26}
  .b-keys{gap:6px}
  .b-keys li{padding:8px 12px;font-size:12.5px}
  .b-hero__fig img{height:clamp(210px,38svh,290px)}
  .b-band__in{grid-template-columns:1fr;gap:18px}
  .b-nums>div{padding:11px 13px}
  .b-svc__grid{grid-template-columns:1fr;gap:12px}
  .b-svc__grid .svc{grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);min-height:150px}
  .b-svc__grid .svc__fig{min-height:150px}
  .b-info{grid-template-columns:1fr}
  .b-info .story{display:grid;grid-template-columns:minmax(0,.62fr) minmax(0,1.38fr);
    grid-template-areas:"fig kicker" "fig h" "fig p" "fig more";align-items:start;gap:0 14px}
  .b-info .story::before{display:none}
  .b-info .story__fig{grid-area:fig;aspect-ratio:1/1}
  .b-info .story__kicker{grid-area:kicker;margin-top:0}
  .b-info .story__h{grid-area:h}
  .b-info .story__p{grid-area:p}
  .b-info .story__more{grid-area:more}
  .b-phead__in{grid-template-columns:1fr;gap:18px}
  .b-phead__fig img{height:clamp(170px,30svh,240px)}
  .concept-b .steps{grid-template-columns:repeat(2,minmax(0,1fr))}
}
"""

CONCEPT_CSS_C = """
/* 3. C안 — 웜 내추럴 매거진: 세리프 제목, 크림 바탕, 아치 사진 톤 ---------- */
:root{--f-display:"Noto Serif KR","Nanum Myeongjo",Batang,"바탕",Georgia,serif}
h1,h2,h3,.tu-big,.tu-band__word,.tu-hero__word,.brand__word{font-family:var(--f-display)}
h1,h2{font-weight:500;letter-spacing:-.03em}
h1{font-size:clamp(33px,4.6vw,66px);line-height:1.26}
h2{font-size:clamp(26px,3.05vw,42px)}
h3{font-weight:500;letter-spacing:-.02em}
.tu-kicker,.tu-band__kicker{font-weight:500;letter-spacing:.28em;text-indent:.28em}
.tu-hero__line{font-weight:500;letter-spacing:0}
.tu-phil__h{font-weight:500}
.tu-big{text-transform:none;font-weight:400;letter-spacing:.005em;font-size:clamp(34px,7vw,132px)}
.tu-band__word{text-transform:none;font-weight:400;letter-spacing:.005em;font-size:clamp(42px,9.4vw,168px)}
.tu-hero__word{text-transform:none;font-weight:400;letter-spacing:.02em}
.tu-phil__fig img,.svc__fig,.story__fig{border-radius:2px}
.svc__name{font-family:var(--f-display);font-weight:500;color:var(--ink)}
.story__h{font-family:var(--f-display);font-weight:500}
.story__fig img{filter:sepia(.06) saturate(1.02)}
.ask{background:linear-gradient(90deg,@ASK1@ 0%,@ASK2@ 44%,@ASK3@ 100%);
  border-top:1px solid @ASKBORDER@}
.tu-today{background:@TODAYBG@;color:@TODAYFG@}
.tu-hero__meta{color:var(--muted);letter-spacing:.3em}
.pill{letter-spacing:.02em}
.hd__btn{font-weight:500}

/* ============================================================
   C안 전용 뼈대 — '웜 내추럴 · 매거진/카드형'
   전면 사진 히어로 대신 크림 바탕 위 가운데 정렬 헤드라인 → 아치 사진 → 이야기 카드.
   ============================================================ */

/* 1) 중앙 정렬 에디토리얼 히어로 ----------------------------- */
.c-hero{background:var(--paper);padding:calc(clamp(34px,4.4vw,72px) * var(--density,1)) 0 calc(clamp(28px,3.4vw,52px) * var(--density,1));text-align:center}
.c-hero__in{width:100%;max-width:var(--shell);margin:0 auto;padding:0 var(--gutter)}
.c-hero__eyebrow{margin:0;font-size:11px;font-weight:500;letter-spacing:.26em;color:var(--muted)}
.c-hero__h1{margin:clamp(15px,1.9vw,25px) auto 0;max-width:20em;color:var(--ink);
  font-size:clamp(29px,3.5vw,54px);line-height:1.32;letter-spacing:-.02em}
.c-hero__lead{margin:clamp(13px,1.7vw,21px) auto 0;max-width:38em;
  font-size:clamp(13.5px,1.02vw,15px);line-height:1.9;color:var(--body)}
.c-hero__cta{display:flex;justify-content:center;margin-top:clamp(17px,2.1vw,25px)}
.c-hero__cta .pill{background:transparent;border-color:var(--accent);color:var(--accent);
  height:50px;padding:0 28px;border-radius:999px;font-weight:500;letter-spacing:.04em}
.c-hero__cta .pill:hover{background:var(--accent);border-color:var(--accent);color:#FAF7F2}
.c-hero__fig{position:relative;margin:clamp(24px,3vw,42px) auto 0;width:min(100%,860px);
  border-radius:280px 280px 14px 14px;overflow:hidden;background:var(--paper-3);border:1px solid var(--line);
  box-shadow:0 30px 70px -46px rgba(@SHADOWRGB@,.5)}
.c-hero__fig img{display:block;width:100%;height:clamp(250px,31vw,410px);object-fit:cover;object-position:54% 42%}
.c-hero__cap{position:absolute;left:0;right:0;bottom:0;margin:0;padding:14px 16px;
  background:linear-gradient(to top,rgba(@CAPRGB@,.66),rgba(@CAPRGB@,0));
  color:rgba(250,247,242,.94);font-size:11.5px;line-height:1.6;letter-spacing:.02em}

/* 2) 사진 밴드 대신 — 둥근 사진 + 이야기 글 ------------------- */
.c-band{height:auto;min-height:0;display:block;padding:calc(clamp(40px,5vw,74px) * var(--density,1)) 0}
.c-band::after{display:none}
.c-band__in{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);
  gap:clamp(20px,3.2vw,52px);align-items:center;width:100%;max-width:var(--shell);
  margin:0 auto;padding:0 var(--gutter);text-align:left}
.c-band__fig{margin:0;border-radius:170px 170px 10px 10px;overflow:hidden;
  border:1px solid rgba(250,247,242,.16);background:@FIGBG@}
.c-band__fig img{display:block;width:100%;height:clamp(230px,25vw,340px);object-fit:cover}
.c-band__kicker{margin:0;font-size:10.5px;font-weight:500;letter-spacing:.28em;color:rgba(250,247,242,.62)}
.c-band__h{margin:13px 0 0;color:@PAPER@;font-family:var(--f-display);font-weight:400;
  font-size:clamp(20px,2.1vw,31px);line-height:1.52;letter-spacing:.004em}
.c-band__p{margin:11px 0 0;max-width:32em;font-size:13px;line-height:1.9;color:rgba(250,247,242,.76)}
.c-band__meta{margin:13px 0 0;font-size:10.5px;letter-spacing:.18em;color:rgba(250,247,242,.5)}

/* 3) 진료 안내 — 매거진 카드(아치 사진 · 엇갈린 배치) --------- */
.c-svc{padding:calc(clamp(52px,6.4vw,100px) * var(--density,1)) 0;border-top:1px solid var(--line);text-align:center;overflow:visible}
.c-svc__head{width:100%;max-width:var(--shell);margin:0 auto;padding:0 var(--gutter)}
.c-svc__head .tu-big{font-size:clamp(28px,3.8vw,58px);color:var(--accent);font-weight:400;white-space:normal}
.c-svc__head .tu-sec__lead{max-width:36em}
.c-svc__grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));
  gap:clamp(22px,3vw,46px) clamp(16px,2.4vw,38px);width:100%;max-width:1000px;
  margin:clamp(26px,3.2vw,46px) auto 0;padding:0 var(--gutter);text-align:left}
.c-svc__grid .svc{flex:none;display:flex;flex-direction:column}
.c-svc__grid .svc:nth-child(2),.c-svc__grid .svc:nth-child(4){margin-top:clamp(0px,3.2vw,52px)}
.c-svc__grid .svc__fig{aspect-ratio:4/5;border-radius:150px 150px 8px 8px;overflow:hidden;background:var(--paper-3)}
.c-svc__grid .svc__body{display:block;margin-top:15px}
.c-svc__grid .svc__name{font-family:var(--f-display);font-size:clamp(19px,1.8vw,24px);color:var(--ink);font-weight:500}
.c-svc__grid .svc__desc{margin-top:8px;font-size:13px;line-height:1.85}
.c-svc__grid .svc__cta{margin-top:12px;text-align:left}
.c-svc__grid .svc__cta .pill{height:38px;padding:0 16px;font-size:12px;border-radius:999px}

/* 4) 진단 기록 — 레일 대신 쌓인 매거진 카드 ------------------- */
.c-stories{padding:calc(clamp(52px,6.4vw,100px) * var(--density,1)) 0;border-top:1px solid var(--line);
  background:var(--paper-2);text-align:center;overflow:visible}
.c-stories__head{width:100%;max-width:var(--shell);margin:0 auto;padding:0 var(--gutter)}
.c-story-list{display:grid;gap:clamp(14px,1.9vw,26px);width:100%;max-width:960px;
  margin:clamp(24px,3vw,42px) auto 0;padding:0 var(--gutter);text-align:left}
.c-story-list .story{flex:none;display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);
  grid-template-areas:"fig kicker" "fig h" "fig p" "fig more";grid-template-rows:auto auto 1fr auto;
  gap:0 14px;align-items:start;border:0;border-radius:16px;background:var(--paper);
  padding:clamp(11px,1.3vw,17px);box-shadow:0 18px 40px -34px rgba(@SHADOWRGB@,.4)}
.c-story-list .story__fig{grid-area:fig;aspect-ratio:5/4;border-radius:12px;align-self:stretch;height:100%}
.c-story-list .story__kicker{grid-area:kicker;margin-top:clamp(4px,1vw,10px)}
.c-story-list .story__h{grid-area:h;font-family:var(--f-display);font-weight:500}
.c-story-list .story__p{grid-area:p}
.c-story-list .story__more{grid-area:more;align-self:end}

/* 5) 오시는 길 — 크림 표 카드 -------------------------------- */
.c-visit{border-top:1px solid var(--line);background:var(--paper)}
.c-visit .tu-visit__h{color:var(--ink);font-family:var(--f-display);font-weight:500}
.c-visit .tu-hours{border:1px solid var(--line);border-radius:12px;background:var(--paper-2);
  padding:6px 16px 4px}
.c-visit .tu-hours caption{padding:10px 0 8px;color:var(--muted)}

/* 6) 하위 페이지 머리 — 가운데 정렬 + 아치 사진 -------------- */
.c-phead{background:var(--paper);border-bottom:1px solid var(--line);text-align:center;
  padding:calc(clamp(26px,3.4vw,52px) * var(--density,1)) 0 calc(clamp(24px,3vw,44px) * var(--density,1))}
.c-phead__in{width:100%;max-width:var(--shell);margin:0 auto;padding:0 var(--gutter)}
.c-phead .crumb{justify-content:center;margin-bottom:clamp(14px,1.9vw,22px)}
.c-phead__eyebrow{margin:0;font-size:11px;font-weight:500;letter-spacing:.26em;color:var(--muted)}
.c-phead__h1{margin:clamp(11px,1.5vw,19px) auto 0;max-width:22em;color:var(--ink);
  font-size:clamp(26px,3vw,43px);line-height:1.34}
.c-phead__lead{margin:clamp(11px,1.5vw,17px) auto 0;max-width:42em;
  font-size:clamp(13.5px,1.02vw,15px);line-height:1.9;color:var(--body)}
.c-phead__fig{margin:clamp(18px,2.4vw,30px) auto 0;width:min(100%,760px);
  border-radius:200px 200px 10px 10px;overflow:hidden;border:1px solid var(--line);background:var(--paper-3)}
.c-phead__fig img{display:block;width:100%;height:clamp(190px,21vw,290px);object-fit:cover}

/* 7) 하위 페이지 공통 — 둥근 사진 · 웜 톤 -------------------- */
.concept-c .band{background:var(--accent-deep);margin:0 clamp(14px,3.4vw,56px);border-radius:20px}
.concept-c .band img{filter:sepia(.14) saturate(.9);border-radius:20px}
.concept-c .band .band__in{padding-left:clamp(20px,3.4vw,56px);padding-right:clamp(20px,3.4vw,56px)}
.concept-c .figure,.concept-c .figure img{border-radius:14px}
.concept-c .tabs button{border-radius:999px}
.concept-c .sec--ink{background:var(--ink)}

/* 8) 반응형 -------------------------------------------------- */
@media (max-width:900px){
  .c-hero{padding-top:clamp(22px,4.4vw,32px)}
  .c-hero__h1{font-size:clamp(25px,6.8vw,32px);line-height:1.34}
  .c-hero__fig{border-radius:170px 170px 10px 10px}
  .c-hero__fig img{height:clamp(210px,34svh,280px)}
  .c-band__in{grid-template-columns:1fr;gap:16px}
  .c-band__fig{border-radius:120px 120px 8px 8px}
  .c-band__fig img{height:clamp(190px,30svh,250px)}
  .c-svc__grid{grid-template-columns:1fr;gap:22px}
  .c-svc__grid .svc:nth-child(2),.c-svc__grid .svc:nth-child(4){margin-top:0}
  .c-svc__grid .svc__fig{aspect-ratio:4/3;border-radius:110px 110px 8px 8px}
  .c-story-list .story{grid-template-columns:minmax(0,1fr);
    grid-template-areas:"fig" "kicker" "h" "p" "more";gap:0}
  .c-story-list .story__fig{aspect-ratio:16/10;margin-bottom:12px}
  .c-story-list .story__kicker{margin-top:0}
  .c-phead__fig img{height:clamp(150px,26svh,220px)}
}
"""

# ────────────────────────── 첫 화면 연출 (A·B·C 각 1종) ──────────────────────────
# work/hero-5-variants 의 'AI 티 안 나는 첫 화면 5종'에서 검증한 연출 문법을
# 세 안의 뼈대에 맞게 하나씩만 옮겼습니다. 색·글자와 마찬가지로 concept.css 한 장에 들어갑니다.
#   A 미니멀 리빌  — 헤어라인 → 줄 단위 상승 → 사진 정착 (등장만, 스크롤 없음)
#   B 슈링킹 히어로 — PC에서 첫 화면을 붙잡고 사진 프레임이 카드로 줄어듦
#   C 볼드 타이포  — 큰 헤드라인 줄마다 다른 속도로 스크롤에 밀림
# 공통: 로더 없음 · 2초 안에 끝남 · prefers-reduced-motion 이면 처음부터 최종 상태 ·
#       스크롤 가로채기 없음(위치만 읽음) · 그라데이션/네온/카드 추가 없음.

HERO_STAGE_CSS_A = """
/* 4. 첫 화면 연출 — 미니멀 리빌 -------------------------------------------
   헤어라인 한 줄 → 상담 문구가 줄 단위 마스크에서 올라옴 → 사진이 1.055에서 1로 정착.
   로더 없이 1.6초 안에 끝나고, 움직임 줄이기에서는 선·문구·사진이 처음부터 제자리입니다. */
.a-rule{display:block;width:clamp(120px,26vw,360px);height:1px;margin:2px auto clamp(14px,1.6vw,20px);
  background:var(--accent);opacity:.45;transform-origin:50% 50%}
.a-line{display:block;overflow:hidden;padding-bottom:.1em;margin-bottom:-.1em}
.a-line__in{display:block;will-change:transform}
@media (prefers-reduced-motion: reduce){
  .a-rule{transform:none!important;opacity:1!important}
  .a-line__in{transform:none!important}
}
"""

HERO_STAGE_CSS_B = """
/* 4. 첫 화면 연출 — 슈링킹 히어로 -----------------------------------------
   PC(901px~)에서 첫 화면을 160vh 동안 붙잡고, 스크롤에 따라 사진 프레임이
   작은 카드로 줄어들며 아래 캡션에 자리를 넘깁니다. 스크롤을 가로채지 않고 위치만 읽습니다.
   모바일·움직임 줄이기에서는 붙잡지 않고 일반 섹션으로 흐릅니다. */
.b-line{display:block;overflow:hidden;padding-bottom:.09em;margin-bottom:-.09em}
.b-line__in{display:block;will-change:transform}
.b-hero__pin{position:relative}
.b-hero__figwrap{display:flex;flex-direction:column;gap:clamp(9px,1vw,14px);min-width:0}
.b-hero__note{margin:0;font-size:12px;line-height:1.6;letter-spacing:.01em;color:var(--muted)}
@media (min-width:901px){
  .b-hero{padding:0;height:160vh}
  .b-hero__pin{position:sticky;top:var(--hd);height:calc(100svh - var(--hd));
    display:flex;align-items:flex-start;padding:clamp(18px,2.4vw,40px) 0}
  .b-hero__in{width:100%}
  .b-hero__figwrap{align-self:end;width:100%}
  .b-hero__fig{width:calc(100% - var(--p,0) * 24%);margin-left:auto}
  .b-hero__fig img{height:calc(clamp(300px,42vw,530px) - var(--p,0) * 25vh)}
}
@media (prefers-reduced-motion: reduce){
  .b-hero{padding:clamp(24px,3.2vw,54px) 0 clamp(32px,4.2vw,64px)!important;height:auto!important}
  .b-hero__pin{position:static;height:auto;display:block;padding:0}
  .b-hero__fig{width:auto!important;margin-left:0!important}
  .b-hero__fig img{height:clamp(300px,42vw,530px)!important}
}
"""

HERO_STAGE_CSS_C = """
/* 4. 첫 화면 연출 — 볼드 타이포 -------------------------------------------
   헤드라인을 줄 단위 마스크로 나눠 한 줄씩 올리고, 스크롤하면 줄마다 다른 속도로
   살짝 밀립니다(1줄 10px · 2줄 22px · 3줄 34px). 큰 글자는 PC에서만 키웁니다. */
.c-line{display:block;overflow:hidden;padding-bottom:.08em;margin-bottom:-.08em}
.c-line__in{display:block;will-change:transform}
.c-hero__fig{transform-origin:50% 100%}
@media (min-width:901px){
  .c-hero__h1{font-size:clamp(34px,4.9vw,74px);line-height:1.2;letter-spacing:-.035em;max-width:24em}
  .c-line{transform:translate3d(0,calc(var(--p,0) * var(--drift,0) * -1px),0)}
  .c-line:nth-of-type(1){--drift:10}
  .c-line:nth-of-type(2){--drift:22}
  .c-line:nth-of-type(3){--drift:34}
}
@media (prefers-reduced-motion: reduce){
  .c-line{transform:none!important}
}
"""

# 첫 화면 연출 스크립트 — 세 안이 같은 파일을 쓰고 <body data-hero-stage> 로 갈립니다.
# 등장은 Web Animations API 로 '덧입히는' 방식이라, JS가 없거나 실패해도 콘텐츠는 처음부터 보입니다.
HERO_STAGE_JS = r"""/* ==========================================================================
   첫 화면 연출 — assets/js/hero-stage.js
   <body data-hero-stage="minimal|shrink|typography"> 로 세 가지 중 하나를 고릅니다.
     minimal    A안 — 헤어라인 → 줄 단위 상승 → 사진 정착 (등장만)
     shrink     B안 — PC에서 사진 프레임이 스크롤에 따라 카드로 줄어듦
     typography C안 — 헤드라인 줄마다 다른 속도로 스크롤에 밀림

   · 스크롤을 가로채지 않습니다. 위치를 읽어 CSS 변수(--p)만 바꿉니다.
   · prefers-reduced-motion 이면 아무것도 하지 않고 최종 상태로 둡니다.
   · 등장은 Web Animations API 로 덧입히므로, JS가 없어도 콘텐츠는 처음부터 보입니다.
   · 모든 등장은 1.7초 안에 끝납니다(로더 없음).
   ========================================================================== */
(function () {
  'use strict';

  var body = document.body;
  var mode = body && body.getAttribute('data-hero-stage');
  if (!mode) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(.22,.61,.36,1)';

  function anim(el, frames, opts) {
    if (!el || typeof el.animate !== 'function') return;
    try { el.animate(frames, opts); } catch (e) { /* 구형 브라우저 — 최종 상태로 둡니다 */ }
  }

  /* 아래에서 올라오는 등장(마스크 없는 요소) */
  function up(el, delay, dist, dur) {
    anim(el,
      [{ opacity: 0, transform: 'translateY(' + dist + 'px)' },
       { opacity: 1, transform: 'translateY(0)' }],
      { duration: dur || 800, delay: delay || 0, easing: EASE, fill: 'backwards' });
  }

  /* 마스크 안에서 줄이 올라오는 등장 */
  function lines(sel, delay, step, dur) {
    [].slice.call(document.querySelectorAll(sel)).forEach(function (el, i) {
      anim(el,
        [{ transform: 'translateY(106%)' }, { transform: 'translateY(0)' }],
        { duration: dur || 900, delay: (delay || 0) + i * (step || 110), easing: EASE, fill: 'backwards' });
    });
  }

  /* ---------- A안 — 미니멀 리빌 ---------- */
  function revealMinimal() {
    var hero = document.querySelector('.tu-hero');
    if (!hero) return;
    anim(hero.querySelector('.tu-hero__media img'),
      [{ transform: 'scale(1.055)' }, { transform: 'scale(1)' }],
      { duration: 1500, easing: EASE, fill: 'backwards' });
    anim(hero.querySelector('.a-rule'),
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration: 720, delay: 80, easing: EASE, fill: 'backwards' });
    lines('.tu-hero .a-line__in', 150, 100, 820);
    up(hero.querySelector('.tu-hero__word'), 380, 18, 900);
    up(hero.querySelector('.tu-hero__meta'), 470, 10, 680);
    up(hero.querySelector('.tu-hero__cta'), 550, 12, 680);
    up(hero.querySelector('.tu-hero .demo-badge'), 40, 6, 500);
  }

  /* ---------- B안 — 슈링킹 히어로 ---------- */
  function revealShrink() {
    var hero = document.querySelector('.b-hero');
    if (!hero) return;
    up(hero.querySelector('.demo-badge'), 30, 6, 500);
    up(hero.querySelector('.b-badge'), 90, 8, 600);
    lines('.b-hero .b-line__in', 170, 120, 820);
    up(hero.querySelector('.b-hero__lead'), 380, 14, 760);
    [].slice.call(hero.querySelectorAll('.b-keys li')).forEach(function (el, i) {
      up(el, 470 + i * 90, 14, 700);
    });
    up(hero.querySelector('.b-hero__hours'), 720, 10, 640);
    up(hero.querySelector('.b-hero__cta'), 790, 12, 700);
    var fig = hero.querySelector('.b-hero__fig');
    anim(fig,
      [{ opacity: 0, clipPath: 'inset(0 0 14% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }],
      { duration: 1200, delay: 150, easing: EASE, fill: 'backwards' });
    anim(hero.querySelector('.b-hero__fig img'),
      [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }],
      { duration: 1500, delay: 150, easing: EASE, fill: 'backwards' });
    up(hero.querySelector('.b-hero__note'), 880, 8, 620);
  }

  /* ---------- C안 — 볼드 타이포 ---------- */
  function revealType() {
    var hero = document.querySelector('.c-hero');
    if (!hero) return;
    up(hero.querySelector('.demo-badge'), 30, 6, 500);
    up(hero.querySelector('.c-hero__eyebrow'), 70, 8, 560);
    lines('.c-hero .c-line__in', 120, 130, 860);
    up(hero.querySelector('.c-hero__lead'), 330, 14, 720);
    up(hero.querySelector('.c-hero__cta'), 430, 12, 700);
    anim(hero.querySelector('.c-hero__fig'),
      [{ opacity: 0, transform: 'translateY(14px) scaleY(.96)' },
       { opacity: 1, transform: 'translateY(0) scaleY(1)' }],
      { duration: 1200, delay: 180, easing: EASE, fill: 'backwards' });
  }

  /* ---------- 스크롤 진행률 → CSS 변수(--p) ---------- */
  function watchScroll(stage, span, onP) {
    var raf = 0;
    function compute() {
      raf = 0;
      var r = stage.getBoundingClientRect();
      var total = span(r);
      var p = total > 1 ? -r.top / total : 0;
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      if (onP) { onP(p); return; }
      stage.style.setProperty('--p', p.toFixed(4));
    }
    function request() { if (!raf) raf = window.requestAnimationFrame(compute); }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    compute();
    return compute;
  }

  function run() {
    if (mode === 'minimal') {
      revealMinimal();
      return;
    }
    if (mode === 'shrink') {
      revealShrink();
      var hero = document.querySelector('.b-hero');
      var pin = hero && hero.querySelector('.b-hero__pin');
      if (!hero || !pin) return;
      var desk = window.matchMedia('(min-width: 901px)');
      function reset() { hero.style.setProperty('--p', '0'); }
      if (!desk.matches) { reset(); return; }
      watchScroll(hero, function () { return hero.offsetHeight - pin.offsetHeight; });
      if (desk.addEventListener) {
        desk.addEventListener('change', function (e) { if (!e.matches) reset(); });
      }
      return;
    }
    if (mode === 'typography') {
      revealType();
      var chero = document.querySelector('.c-hero');
      if (!chero) return;
      watchScroll(chero, function (r) { return Math.min(r.height, window.innerHeight * 0.8); });
    }
  }

  function boot() {
    if (reduce.matches) return;   /* 움직임 줄이기 — CSS가 최종 상태입니다 */
    var started = false;
    function go() {
      if (started) return;
      started = true;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(run);
      });
    }
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(go);   /* 웹폰트가 바뀌는 도중에 등장하지 않게 */
      window.setTimeout(go, 450);
    } else {
      go();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
"""


CONCEPTS: list[dict] = [
    {
        "key": "a",
        "label": "에디토리얼 풀블리드",
        "name": "A안 · 에디토리얼 풀블리드형",
        "tagline": "전면 사진 위에 문구를 얹고 여백으로 눌러내는 잡지 표지형",
        "summary": [
            "첫 화면: 화면을 꽉 채운 사진 + 바닥을 가로지르는 큰 영문 + 가운데 문구·CTA",
            "첫 화면 연출: 미니멀 리빌 — 헤어라인 → 문구 줄 단위 상승 → 사진 정착",
            "화이트 바탕 · 슬레이트 포인트 #2C3E50 한 색, 얇은 제목",
            "진료 안내는 옆으로 넘기는 가로 카드, 구획선·버튼은 각지게",
            "모션은 짧게 — 사진이 축소되며 물러나는 스크롤 연출",
        ],
        "fit": "과장 없이 조용한 인상을 원하는 병원. 사진보다 여백이 살아야 하는 로고·텍스트 자산이 적은 경우.",
        "tradeoff": "화이트·무채색 계열이라 색으로 기억되는 힘은 약합니다. 경쟁 병원과 비슷해 보일 위험이 가장 큽니다.",
        "tokens": {
            "accent": "#2C3E50", "accent2": "#93A3B1", "deep": "#1B2833", "soft": "#EFF2F5",
            "paper": "#FFFFFF", "paper2": "#F8F9FA", "paper3": "#EDF0F3",
            "ink": "#171C21", "ink2": "#232A31", "body": "#5A646C",
            "muted": "#6C767E", "faint": "#99A2AA", "line": "#E5E9EC", "line2": "#D4DADF",
            "headbg": "rgba(255,255,255,.94)", "headbg2": "rgba(255,255,255,.97)",
            "mediabg": "#EEF1F3",
            "veil": ("linear-gradient(to top,#FFFFFF 0%,#FFFFFF 32%,rgba(255,255,255,.94) 58%,"
                     "rgba(255,255,255,.62) 80%,rgba(255,255,255,0) 100%)"),
            "bandbg": "#F8F9FA", "bandimgop": ".40", "bandimgfilter": "filter:grayscale(.86) contrast(.96);",
            "bandoverlay": ("linear-gradient(to top,rgba(248,249,250,.92) 0%,rgba(248,249,250,.78) 46%,"
                            "rgba(255,255,255,.62) 100%)"),
        },
        "hero_word": {"vw": 2.0, "max": 36, "min": 15},
        "motion": {"staggerMs": 60, "revealDistance": 12, "revealDuration": 1100, "lerp": 0.07,
                   "pinSpan": 1.0, "scrub": 0.9, "photoRise": 0, "bandBg": 4, "bandText": 5, "figure": 4},
        "hero_enabled": False,
        "hero_from_consult": True,
        "hero_stage": "minimal",
        "hero_stage_name": "미니멀 리빌",
        "hero_stage_note": "헤어라인 한 줄 → 상담 문구가 줄 단위로 올라옴 → 사진이 1.055에서 1로 정착 (등장만, 스크롤 없음)",
        "css": CONCEPT_CSS_A,
        "hero_css": HERO_STAGE_CSS_A,
    },
    {
        "key": "b",
        "label": "스플릿 신뢰형",
        "name": "B안 · 모던 클리닉 스플릿",
        "tagline": "좌우로 나눈 상담 카드 — 신뢰를 먼저 세우는 구조",
        "summary": [
            "첫 화면: 좌측 배지·핵심 문구·진료 3키워드·진료시간·CTA / 우측 모서리 정돈 사진 프레임",
            "첫 화면 연출: 슈링킹 히어로 — 스크롤하면 사진 프레임이 카드로 줄며 본문으로 이어짐",
            "딥 네이비 포인트 #1B3A5C · 굵은 제목 · 각진 버튼",
            "진료 안내는 2×2 카드 그리드, 사진 밴드 대신 수치·진료시간 스트립",
            "하위 페이지도 좌 문구·우 사진의 나뉜 머리",
        ],
        "fit": "전문성·신뢰를 먼저 보여야 하는 병원. 임플란트·교정처럼 결정에 시간이 걸리는 고가 진료가 주력인 경우.",
        "tradeoff": "색이 무거워 밝고 가벼운 인상을 원하는 병원에는 부담이 될 수 있습니다. 여성·아동 비중이 높으면 A·C가 낫습니다.",
        "tokens": {
            "accent": "#1B3A5C", "accent2": "#8FA9C4", "deep": "#12283F", "soft": "#E7EDF4",
            "paper": "#FFFFFF", "paper2": "#F4F7FA", "paper3": "#E8EDF3",
            "ink": "#12283F", "ink2": "#1B3A5C", "body": "#55606C",
            "muted": "#66727E", "faint": "#93A0AC", "line": "#E2E9F0", "line2": "#CFD9E3",
            "headbg": "rgba(255,255,255,.95)", "headbg2": "rgba(255,255,255,.98)",
            "mediabg": "#E8EDF3",
            "veil": ("linear-gradient(to top,#FFFFFF 0%,#FFFFFF 28%,rgba(255,255,255,.92) 54%,"
                     "rgba(255,255,255,.55) 78%,rgba(255,255,255,0) 100%)"),
            "bandbg": "#0E2036", "bandimgop": ".62", "bandimgfilter": "filter:saturate(.72) contrast(1.02);",
            "bandoverlay": ("linear-gradient(to top,rgba(14,32,54,.94) 0%,rgba(18,40,63,.6) 46%,"
                            "rgba(27,58,92,.52) 100%)"),
            # B안 CSS 안에 박혀 있던 파생 색 — 단일 모드에서는 브랜드 컬러에서 다시 계산한다
            "topstripbg": "#12283F", "topdot": "#9EC3E8", "topdotring": "rgba(158,195,232,.18)",
            "hdborder": "rgba(27,58,92,.18)",
            "ask1": "#E7EEF5", "ask2": "#F5F8FB", "ask3": "#E3EBF3", "askborder": "rgba(27,58,92,.18)",
            "todaybg": "#E7EDF4", "todayfg": "#12283F", "shadowrgb": "18,40,63",
        },
        "hero_word": {"vw": 7.2, "max": 150},
        "motion": {"staggerMs": 80, "revealDistance": 30, "revealDuration": 880, "lerp": 0.085,
                   "pinSpan": 1.0, "scrub": 0.6, "photoRise": 5, "bandBg": 10, "bandText": 12, "figure": 8},
        "hero_stage": "shrink",
        "hero_stage_name": "슈링킹 히어로",
        "hero_stage_note": "PC에서 첫 화면을 160vh 붙잡고, 스크롤에 따라 사진 프레임이 카드로 줄어듦 (모바일은 등장만)",
        "css": CONCEPT_CSS_B,
        "hero_css": HERO_STAGE_CSS_B,
    },
    {
        "key": "c",
        "label": "웜 매거진",
        "name": "C안 · 웜 내추럴 매거진",
        "tagline": "크림 바탕 위 아치 사진과 이야기 카드가 이어지는 동네 치과",
        "summary": [
            "첫 화면: 가운데 정렬 헤드라인·CTA → 아치형 사진 프레임",
            "첫 화면 연출: 볼드 타이포 — 큰 헤드라인이 줄마다 다른 속도로 스크롤에 밀림",
            "아이보리 바탕 #FAF7F2 · 테라코타 포인트 #8A5638 · 세리프 제목",
            "진료 안내는 엇갈린 매거진 카드, 진단 기록은 둥근 카드로 쌓기",
            "하위 페이지도 가운데 머리 + 아치 사진",
        ],
        "fit": "상담·예방·가족 진료처럼 편안한 인상이 중요한 병원. 사진과 글이 많은 사이트에서 강합니다.",
        "tradeoff": "세리프 제목은 작은 화면에서 획이 가늘어 보일 수 있고, 급성 통증·수술 중심 병원에는 인상이 무를 수 있습니다.",
        "tokens": {
            "accent": "#8A5638", "accent2": "#C9A17F", "deep": "#6B3F28", "soft": "#F4E9DE",
            "paper": "#FAF7F2", "paper2": "#F3ECE2", "paper3": "#EFE5D8",
            "ink": "#2B211B", "ink2": "#3A2D25", "body": "#5C4F45",
            "muted": "#77695C", "faint": "#A2968A", "line": "#E8DECD", "line2": "#D9C9B5",
            "headbg": "rgba(250,247,242,.94)", "headbg2": "rgba(250,247,242,.97)",
            "mediabg": "#F1E7DC",
            "veil": ("linear-gradient(to top,#FAF7F2 0%,#FAF7F2 30%,rgba(250,247,242,.93) 56%,"
                     "rgba(250,247,242,.6) 79%,rgba(250,247,242,0) 100%)"),
            "bandbg": "#2A1E17", "bandimgop": ".58", "bandimgfilter": "filter:sepia(.2) saturate(.85);",
            "bandoverlay": ("linear-gradient(to top,rgba(42,30,23,.9) 0%,rgba(42,30,23,.44) 46%,"
                            "rgba(58,42,30,.5) 100%)"),
            # C안 CSS 안에 박혀 있던 파생 색 — 단일 모드에서는 브랜드 컬러에서 다시 계산한다
            "ask1": "#F3EAE0", "ask2": "#FAF6F0", "ask3": "#F0E6DA", "askborder": "rgba(138,86,56,.16)",
            "todaybg": "#F4E9DE", "todayfg": "#6B3F28", "shadowrgb": "107,63,40",
            "caprgb": "43,33,27", "figbg": "#2A1E17",
        },
        "hero_word": {"vw": 5.6, "max": 104},
        "webfont": ("https://fonts.googleapis.com/css2?"
                    "family=Noto+Serif+KR:wght@400;500;600;700&display=swap"),
        "motion": {"staggerMs": 110, "revealDistance": 22, "revealDuration": 1200, "lerp": 0.072,
                   "pinSpan": 1.1, "scrub": 0.92, "photoRise": 4, "bandBg": 12, "bandText": 14, "figure": 11},
        "hero_stage": "typography",
        "hero_stage_name": "볼드 타이포",
        "hero_stage_note": "PC에서 헤드라인이 화면 폭까지 커지고, 스크롤하면 줄마다 다른 속도로 밀림 (모바일은 등장만)",
        "css": CONCEPT_CSS_C,
        "hero_css": HERO_STAGE_CSS_C,
    },
]


def concept_css(concept: dict) -> str:
    """concept.css 한 장 = 색 토큰 + 공통 보정 + 컨셉별 손질(+ 단일 모드 밀도 보정)."""
    t = concept["tokens"]
    body = CONCEPT_CSS_TOKENS + concept["css"] + concept.get("hero_css", "")
    for token, key in (
        ("@NAME@", "name"), ("@LABEL@", "label"),
        ("@PAPER@", "paper"), ("@PAPER2@", "paper2"), ("@PAPER3@", "paper3"),
        ("@INK2@", "ink2"), ("@INK@", "ink"), ("@BODY@", "body"),
        ("@MUTED@", "muted"), ("@FAINT@", "faint"),
        ("@LINE2@", "line2"), ("@LINE@", "line"),
        ("@ACCENT2@", "accent2"), ("@ACCENT@", "accent"), ("@DEEP@", "deep"), ("@SOFT@", "soft"),
        ("@HEADBG2@", "headbg2"), ("@HEADBG@", "headbg"), ("@MEDIABG@", "mediabg"),
        ("@VEIL@", "veil"), ("@BANDBG@", "bandbg"),
        ("@BANDIMGOP@", "bandimgop"), ("@BANDIMGFILTER@", "bandimgfilter"),
        ("@BANDOVERLAY@", "bandoverlay"),
        ("@TOPSTRIPBG@", "topstripbg"), ("@TOPDOTRING@", "topdotring"), ("@TOPDOT@", "topdot"),
        ("@HDBORDER@", "hdborder"),
        ("@ASK1@", "ask1"), ("@ASK2@", "ask2"), ("@ASK3@", "ask3"), ("@ASKBORDER@", "askborder"),
        ("@TODAYBG@", "todaybg"), ("@TODAYFG@", "todayfg"),
        ("@SHADOWRGB@", "shadowrgb"), ("@CAPRGB@", "caprgb"), ("@FIGBG@", "figbg"),
    ):
        if key in concept:
            body = body.replace(token, str(concept[key]))
        elif key in t:
            body = body.replace(token, str(t[key]))
    return body + concept.get("extra_css", "")

# ────────────────────────── 공개 데모 표시 (--demo) ──────────────────────────
# 데모 생성물은 '실제 병원 사이트'로 오해되지 않아야 한다(ChatGPT 검토 3-1).
#   · 모든 페이지 noindex + og:image
#   · 첫 화면·예약 폼·진료비 표에 데모 안내
#   · 예약 CTA는 '예약 화면 미리보기', 시연 폼은 비활성
# 실제 예약 채널이 연결된 사이트에서는 --demo off 로 원래 CTA 문구를 되돌린다.
DEMO_CTA = "예약 화면 미리보기"
DEMO_BADGE = "템플릿 데모 · 실제 예약 접수 없음"
DEMO_BOX = (
    f'<div class="demo-box"><b>{DEMO_BADGE}</b>'
    "<p>이 화면은 시연용입니다. 입력한 내용은 전송·저장되지 않습니다. "
    "실제 예약은 병원의 예약 채널(전화·네이버 예약·카카오톡)이 연결된 뒤에 접수됩니다.</p></div>"
)
DEMO_FEE_NOTE = '<p class="demo-note demo-note--fee">샘플 금액 (병원 확인 후 확정)</p>'

DEMO_CSS = """/* ============================================================
   demo.css — 공개 데모 표시 (생성기 --demo)
   1) 첫 화면·예약 폼·진료비 표의 데모 안내  2) 시연용 입력 비활성 표시
   ============================================================ */
.demo-badge{display:inline-flex;align-items:center;gap:7px;margin:0 0 12px;
  padding:5px 11px;border:1px solid var(--line-2);background:rgba(255,255,255,.92);
  color:var(--ink);font-size:10.5px;font-weight:600;letter-spacing:.04em}
.demo-badge::before{content:"";width:5px;height:5px;background:var(--accent);flex:none}
.demo-box{margin:0 0 clamp(18px,2vw,26px);padding:16px 18px;
  border-left:2px solid var(--accent);background:var(--accent-soft);color:var(--ink)}
.demo-box b{display:block;font-size:12.5px;font-weight:600;letter-spacing:.02em}
.demo-box p{margin:6px 0 0;font-size:12.5px;line-height:1.75;color:var(--body)}
.demo-note{display:inline-flex;align-items:center;gap:7px;
  margin:clamp(22px,2.6vw,32px) 0 0;padding:4px 10px;border:1px solid var(--line-2);
  background:var(--paper-2);font-size:11px;font-weight:600;letter-spacing:.02em;color:var(--ink)}
.demo-note::before{content:"";width:5px;height:5px;background:var(--accent);flex:none}
.form.is-demo .field input,.form.is-demo .field select,.form.is-demo .field textarea{
  color:var(--muted);border-bottom-color:var(--line);cursor:not-allowed}
.form.is-demo .chips label{cursor:not-allowed;opacity:.72}
.form.is-demo .form__foot .btn{background:var(--paper-3);border-color:var(--line-2);
  color:var(--muted);cursor:not-allowed}
.form.is-demo .form__foot .btn:hover{background:var(--paper-3);border-color:var(--line-2);color:var(--muted)}
.float__b.is-coming{opacity:.42}
.float__b.is-coming:hover{opacity:.42;background:var(--paper);color:var(--faint)}
@media (max-width:480px){.demo-box{padding:14px 15px}.demo-badge{font-size:10px}}
"""

CTA_MAP = {
    "예약": ("예약하기", "예약 신청서 작성"),
    "전화 문의": ("전화하기", "전화로 예약"),
    "상담 신청": ("상담 신청", "상담 신청서 작성"),
    "카카오톡·채팅 문의": ("카톡 상담", "카카오톡으로 문의"),
    "견적 요청": ("상담 신청", "상담 신청서 작성"),
    "방문": ("오시는 길", "오시는 길 보기"),
}

# primary_action → CTA 버튼이 가리키는 곳.
#   booking: 예약·상담 신청서(contact.html#booking) · tel: 전화 걸기
#   kakao: 카카오톡 채널(links.kakao, 아직 비어 있으면 준비 중 안내) · way: 오시는 길(contact.html#way)
CTA_TARGET = {
    "예약": "booking",
    "상담 신청": "booking",
    "견적 요청": "booking",
    "전화 문의": "tel",
    "카카오톡·채팅 문의": "kakao",
    "방문": "way",
}

# 화살표가 붙은 CTA 버튼(pill · pill--sm · btn--wide) 한 개 — apply_cta() 와 apply_demo() 가 같이 쓴다.
CTA_ANCHOR_RE = (
    r'<a class="(?P<cls>pill|pill pill--sm|btn btn--wide)" href="[^"]*"[^>]*>'
    r'(?P<label>[^<]+?)\s*(?P<span><span(?: class="btn__a")? aria-hidden="true">→</span>)</a>'
)

warnings: list[str] = []


def warn(msg: str) -> None:
    warnings.append(msg)
    print("  ! " + msg, file=sys.stderr)


# ────────────────────────── JSON helpers ──────────────────────────
def dig(data, *path, default=""):
    cur = data
    for key in path:
        if isinstance(cur, dict) and key in cur:
            cur = cur[key]
        else:
            return default
    return cur if cur is not None else default


def clean(text) -> str:
    return re.sub(r"\s+", " ", str(text or "")).strip()


# ────────────────────────── 모델 만들기 ──────────────────────────
def parse_owner_name(note: str) -> str:
    m = re.search(r"대표원장(?:은|는)?\s*([가-힣]{2,4})\s*(?:원장|입니다|$)", note or "")
    return m.group(1) if m else ""


def parse_name_en(note: str) -> str:
    m = re.search(r"영문\s*(?:표기|상호|명칭)(?:는|은)?\s*([A-Za-z][A-Za-z0-9 .&'\-]{2,40}?)\s*(?:로|으로|입니다|\.|,|$)", note or "")
    return clean(m.group(1)) if m else ""


def short_brand(name: str) -> str:
    for tail in ("의원", "병원", "치과"):
        if name.endswith(tail) and len(name) > len(tail) + 1:
            return name[: -len(tail)]
    return name


def dept_of(industry: str, name: str) -> str:
    first = re.split(r"[—–\-,/·(]", industry)[0].strip()
    if first and len(first) <= 10:
        return first
    if name.endswith("의원"):
        return "의원"
    return "치과의원"


def parse_hours(text: str) -> dict:
    """'평일 09:30–19:00 / 토 09:30–13:00 / 점심 13:00–14:00 / 일·공휴일 휴진' → 구조화."""
    week = {d: {"open": None, "close": None} for d in range(7)}
    lunch = ""
    closed_tokens: list[str] = []
    closed_days: set[int] = set()
    rng = r"(\d{1,2}:\d{2})\s*[–—\-~]\s*(\d{1,2}:\d{2})"
    for raw in re.split(r"[/|\n]+", text or ""):
        seg = clean(raw)
        if not seg:
            continue
        if "점심" in seg:
            m = re.search(rng, seg)
            if m:
                lunch = f"{m.group(1)}–{m.group(2)}"
            continue
        if re.search(r"휴진|휴무|쉼", seg):
            label = re.sub(r"(휴진|휴무|쉼|입니다|\.|$)", "", seg).strip(" ·,")
            if label:
                closed_tokens.append(label)
            for ch in seg:
                if ch in DAY_CHARS:
                    closed_days.add(DAY_CHARS.index(ch))
            continue
        m = re.search(rng, seg)
        if not m:
            continue
        span = (m.group(1), m.group(2))
        prefix = seg[: m.start()].strip(" ·,")
        days: list[int] = []
        if re.search(r"평일|주중|월\s*[~\-–]\s*금|월-금", prefix):
            days = [1, 2, 3, 4, 5]
        else:
            days = [DAY_CHARS.index(ch) for ch in prefix if ch in DAY_CHARS]
            if not days:
                days = [1, 2, 3, 4, 5]
        for d in days:
            week[d] = {"open": span[0], "close": span[1]}
    for d in closed_days:
        week[d] = {"open": None, "close": None}
    closed_label = "·".join(dict.fromkeys(closed_tokens)) or ""
    if closed_days and not closed_label:
        closed_label = "·".join(DAY_KO[d] for d in sorted(closed_days))
    missing = [d for d in range(7) if week[d]["open"] is None and d not in closed_days]
    return {
        "week": week,
        "lunch": lunch,
        "closed": closed_label,
        "closed_days": sorted(closed_days),
        "missing_days": missing,
    }


def _range_of(week: dict, days: list[int]) -> str:
    """같은 시간끼리 묶어 '평일 09:30–19:00' / '화·목 09:30–21:00' 문자열을 만든다.
    clinic-config.js 의 rangeOf() 와 같은 규칙이다."""
    first = None
    keep: list[str] = []
    for d in days:
        w = week[d]
        if not w["open"]:
            continue
        if first is None:
            first = w
        if w["open"] != first["open"] or w["close"] != first["close"]:
            continue
        keep.append(DAY_KO[d])
    if not keep or first is None:
        return ""
    label = "평일" if len(keep) == 5 else "·".join(keep)
    return f"{label} {first['open']}–{first['close']}"


def hours_strings(hours: dict) -> dict:
    week = hours["week"]
    wd = [1, 2, 3, 4, 5]
    night_days = [d for d in wd if week[d]["open"] and int(week[d]["close"].split(":")[0]) >= 20]
    day_days = [d for d in wd if week[d]["open"] and int(week[d]["close"].split(":")[0]) < 20]
    # 낮과 야간이 실제로 갈릴 때만 '야간' 줄을 따로 쓴다. 모든 평일이 20시 마감이면
    # day_days 가 비어 weekday 폴백과 같은 시간이 두 번 찍히던 문제를 막는다.
    split = bool(night_days and day_days)
    night = _range_of(week, night_days) if split else ""
    weekday = _range_of(week, day_days) or _range_of(week, wd)
    sat = _range_of(week, [6])
    weekday_short = "·".join(DAY_KO[d] for d in (day_days or wd))
    night_short = "·".join(DAY_KO[d] for d in night_days) if split else ""
    weekday_night = " · ".join(x for x in (weekday, night) if x)
    cta = (weekday_night + "<br>" + " · ".join(x for x in (sat, (hours["closed"] + " 휴진") if hours["closed"] else "") if x)) if weekday_night else ""
    today = "|".join(
        f"{DAY_KO[d]}:{(week[d]['open'] + '–' + week[d]['close']) if week[d]['open'] else '휴진'}"
        for d in [0, 1, 2, 3, 4, 5, 6]
    )
    return {
        "weekday": weekday,
        "night": night,
        "sat": sat,
        "weekday_short": weekday_short,
        "night_short": night_short,
        "sat_short": "토" if sat else "",
        "ctaHtml": cta,
        "shortHtml": "<br>".join(x for x in (weekday, night, sat) if x),
        "todayAttr": today,
    }


# ────────────────────────── 색 ──────────────────────────
def hex_to_rgb(value: str) -> tuple[int, int, int]:
    value = value.lstrip("#")
    return tuple(int(value[i: i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def rgb_to_hex(rgb) -> str:
    return "#" + "".join(f"{max(0, min(255, round(c))):02X}" for c in rgb)


def mix(rgb, target, amount: float):
    return tuple(c + (t - c) * amount for c, t in zip(rgb, target))


def palette_from(base_hex: str) -> dict:
    rgb = hex_to_rgb(base_hex)
    return {
        "accent": rgb_to_hex(rgb),
        "accent2": rgb_to_hex(mix(rgb, (255, 255, 255), 0.52)),
        "deep": rgb_to_hex(mix(rgb, (0, 0, 0), 0.28)),
        "soft": rgb_to_hex(mix(rgb, (255, 255, 255), 0.90)),
    }


def choose_palette(model_brief: dict, enrich: dict) -> tuple[dict, str]:
    """5단계 시각 스타일 진단 + 분위기 → 포인트 컬러. 기본은 템플릿 #0F6B56."""
    scores = {}
    for answer in dig(model_brief, "design", "style_diagnosis", "answers", default=[]) or []:
        if isinstance(answer, dict) and answer.get("score"):
            scores[answer.get("key")] = answer["score"]
    tones = [t for t in (dig(model_brief, "design", "tone", default=[]) or []) if isinstance(t, str)]
    explicit = enrich.get("accent") or ""
    for text in (dig(model_brief, "design", "brand_element_other", default=""),):
        m = re.search(r"#[0-9A-Fa-f]{6}", text or "")
        if m and not explicit:
            explicit = m.group(0)

    if explicit:
        return palette_from(explicit), f"명시된 브랜드 컬러 {explicit}"
    calm = scores.get("staticDynamic", 3) <= 2
    minimal = scores.get("simpleElaborate", 3) <= 2
    colorful = scores.get("monochromeColorful", 3) >= 4
    serif = scores.get("fontModernEmotional", 3) >= 4
    trust = any(t in tones for t in ("신뢰감 있는", "전문적인", "차분한"))
    if serif or colorful:
        return palette_from("#8A5638"), "감성·세리프/컬러 지향 → 웜 브라운"
    if trust or calm or minimal:
        return palette_from("#1B3A5C"), "신뢰감·정적·미니멀 조합 → 딥 네이비"
    return palette_from(TEMPLATE_ACCENT), "기본 슬레이트 그린"


# ────────────────────────── 단일 모드: 온보딩 스타일 → 레이아웃 자동 선택 ──────────────────────────
# --mode single 도 고객의 스타일 진단 6축·분위기·기피 문구를 읽어 세 레이아웃(A·B·C) 중
# 하나를 고른 뒤, 그 레이아웃의 뼈대·히어로 연출·타이포·모션으로 생성한다.
# 포인트 컬러 계열 토큰은 고른 레이아웃의 중성 토큰 위에 브랜드 컬러로 갈아 끼운다.

# 폼의 실제 키(camelCase)와 예전/다른 이름(snake_case)을 모두 받는다.
STYLE_AXES = {
    "simpleElaborate": ("simpleElaborate", "simple_elaborate"),
    "monochromeColorful": ("monochromeColorful", "monochrome_colorful"),
    "spaceDense": ("spaceDense", "space_dense", "density"),
    "textImage": ("textImage", "text_image", "text_image_ratio"),
    "fontModernEmotional": ("fontModernEmotional", "font_modern_emotional", "title_font"),
    "staticDynamic": ("staticDynamic", "static_dynamic", "motion_amount"),
}
WARM_TONES = ("따뜻", "편안", "포근", "친근", "다정", "부드러", "감성", "자연", "온화", "아늑")
TRUST_TONES = ("신뢰", "전문", "차분", "단정", "깔끔", "세련", "정돈")
DARK_AVOID = ("어둡", "무거", "다크")


def read_style_scores(brief: dict) -> dict[str, float]:
    """design.style_diagnosis.answers → {축이름: 1~5점} (없는 축은 생략)."""
    out: dict[str, float] = {}
    answers = dig(brief, "design", "style_diagnosis", "answers", default=[]) or []
    for answer in answers:
        if not isinstance(answer, dict):
            continue
        key = str(answer.get("key") or "")
        val = answer.get("score", answer.get("value"))
        try:
            num = float(val)
        except (TypeError, ValueError):
            continue
        for canon, names in STYLE_AXES.items():
            if key in names:
                out[canon] = num
                break
    return out


def style_signals(brief: dict) -> dict:
    """스타일 진단 점수 + 분위기 키워드 + 기피 문구를 해석한 신호."""
    scores = read_style_scores(brief)
    tones = [t for t in (dig(brief, "design", "tone", default=[]) or []) if isinstance(t, str)]
    avoid = clean(dig(brief, "design", "avoid"))
    return {
        "answered": bool(scores),
        "scores": scores,
        "tones": tones,
        "warm": [w for w in WARM_TONES if any(w in t for t in tones)],
        "trust": [w for w in TRUST_TONES if any(w in t for t in tones)],
        "dark_avoid": [w for w in DARK_AVOID if w in avoid],
    }


def layout_scores_for_brief(brief: dict) -> tuple[dict, dict, dict]:
    """온보딩 스타일 진단 6축 + 분위기/기피 → A·B·C 레이아웃 점수와 근거.

    각 레이아웃이 잘 맞는 입력에 점수를 주고, 반대되는 입력에는 감점한다.
      A 에디토리얼   — 심플·여백·정적·무채색·텍스트 중심
      B 모던 스플릿 — 모던·고딕 제목·높은 밀도·화려·신뢰·동적
      C 웜 매거진   — 감성·세리프 제목·여백·동적·따뜻한 분위기·이미지 중심
    """
    sig = style_signals(brief)
    s = sig["scores"]

    def v(key: str) -> float:
        return float(s.get(key, 3))

    serif = v("fontModernEmotional") >= 4
    modern = v("fontModernEmotional") <= 2
    airy = v("spaceDense") <= 2
    dense = v("spaceDense") >= 4
    minimal = v("simpleElaborate") <= 2
    bold = v("simpleElaborate") >= 4
    muted = v("monochromeColorful") <= 2
    colorful = v("monochromeColorful") >= 4
    texty = v("textImage") <= 2
    photoy = v("textImage") >= 4
    calm = v("staticDynamic") <= 2
    dynamic = v("staticDynamic") >= 4
    warm, trust, dark_avoid = bool(sig["warm"]), bool(sig["trust"]), bool(sig["dark_avoid"])

    sc = {"a": 0.0, "b": 0.0, "c": 0.0}
    why: dict[str, list[str]] = {"a": [], "b": [], "c": []}

    def add(key: str, pts: float, label: str) -> None:
        sc[key] += pts
        why[key].append(f"{label} {pts:+g}")

    # A — 에디토리얼 풀블리드
    if minimal:
        add("a", 2.0, "심플·미니멀")
    if airy:
        add("a", 1.5, "여백 중심")
    if calm:
        add("a", 1.5, "정적·차분")
    if muted:
        add("a", 1.0, "무채색")
    if texty:
        add("a", 1.0, "텍스트 중심")
    if modern:
        add("a", 0.5, "모던·고딕 제목")
    if dynamic:
        add("a", -1.0, "동적·생동감")
    # B — 모던 클리닉 스플릿
    if modern:
        add("b", 2.5, "모던·고딕 제목")
    if dense:
        add("b", 1.5, "정보 밀도 높음")
    if bold:
        add("b", 1.5, "화려·임팩트")
    if texty:
        add("b", 1.0, "텍스트 중심")
    if trust:
        add("b", 1.5, "분위기 " + "·".join(sig["trust"]))
    if dynamic:
        add("b", 1.0, "동적·생동감")
    if colorful:
        add("b", 0.5, "컬러풀")
    if warm:
        add("b", -1.0, "따뜻한 분위기")
    if dark_avoid:
        add("b", -2.5, "기피(어둡·무거움)")
    # C — 웜 내추럴 매거진
    if serif:
        add("c", 2.5, "감성·세리프 제목")
    if dynamic:
        add("c", 1.0, "동적·생동감")
    if airy:
        add("c", 1.0, "여백 중심")
    if warm:
        add("c", 2.0, "분위기 " + "·".join(sig["warm"]))
    if photoy:
        add("c", 1.5, "이미지 중심")
    if colorful:
        add("c", 0.5, "컬러풀")
    if bold:
        add("c", 0.5, "화려·임팩트")
    if trust:
        add("c", 0.5, "분위기 " + "·".join(sig["trust"]))
    return sc, why, sig


def choose_layout_for_brief(brief: dict) -> tuple[dict, dict]:
    """온보딩 스타일 → 레이아웃(concept) 하나 선택. 반환: (concept, info).

    동점이면 B → C → A 순. A는 TU치과 원본 뼈대라 기본값으로 밀지 않는다.
    화면에 쓰는 포인트 컬러 계열 토큰은 이어서 concept_with_brief_palette()가 브랜드 컬러로 바꾼다.
    """
    sc, why, sig = layout_scores_for_brief(brief)
    order = ["b", "c", "a"]
    best = max(order, key=lambda k: sc[k])
    base = next(c for c in CONCEPTS if c["key"] == best)
    if not sig["answered"]:
        reason = "스타일 진단 응답 없음 → 기본값 B(모던 클리닉 스플릿)"
    else:
        parts = " · ".join(why[best]) or "뚜렷한 방향 없음(중간값)"
        reason = (f"{parts} → {best.upper()} {base['label']} "
                  f"(점수 A {sc['a']:g} · B {sc['b']:g} · C {sc['c']:g})")
    concept = dict(base)
    concept["tokens"] = dict(base["tokens"])
    concept["layout_reason"] = reason
    concept["layout_scores"] = {k: round(sc[k], 2) for k in ("a", "b", "c")}
    info = {
        "key": best, "label": base["label"], "name": base["name"],
        "hero_stage": base.get("hero_stage"), "hero_stage_name": base.get("hero_stage_name"),
        "hero_stage_note": base.get("hero_stage_note"),
        "reason": reason,
        "scores": concept["layout_scores"],
        "signals": {k: sig[k] for k in ("scores", "tones", "warm", "trust", "dark_avoid")},
    }
    return concept, info


def _rgb_csv(hexcolor: str) -> str:
    r, g, b = hex_to_rgb(hexcolor)
    return f"{r},{g},{b}"


def _is_dark(hexcolor: str) -> bool:
    r, g, b = hex_to_rgb(hexcolor)
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) < 128


def single_density_css(key: str, style_scores: dict) -> str:
    """단일 모드 — 온보딩 '화면 밀도(spaceDense)'에 맞춰 섹션 세로 여백을 조절한다.
    밀도 값은 concept.css 끝에 :root{--density} 로 붙고, 컨셉 CSS의 세로 여백이 이를 곱한다."""
    sd = (style_scores or {}).get("spaceDense")
    if sd is None:
        return ""
    if sd <= 2:
        factor, label = 1.15, "여백 중심"
    elif sd >= 4:
        factor, label = 0.86, "정보 밀도 높음"
    else:
        return ""
    css = (f"\n/* 4. 밀도 — 온보딩 스타일 진단 '화면 밀도' {label}({sd:g}/5) → 섹션 세로 여백 ×{factor} */\n"
           f":root{{--density:{factor}}}\n")
    if key in ("b", "c"):
        # B·C는 FAQ·오시는 길 구획을 tu.css 원문 여백 그대로 쓰므로 함께 보정한다
        css += (".tu-faq{padding-top:calc(clamp(64px,8vw,112px) * var(--density,1))}\n"
                ".tu-visit{padding-top:calc(clamp(64px,8vw,112px) * var(--density,1));"
                "padding-bottom:calc(clamp(72px,9vw,120px) * var(--density,1))}\n")
    return css


def concept_with_brief_palette(concept: dict, palette: dict, palette_reason: str,
                               style_scores: dict) -> dict:
    """고른 레이아웃의 중성 토큰(바탕·먹·선)은 그대로 두고, 포인트 컬러 계열만
    온보딩의 브랜드 컬러(또는 스타일 진단에서 고른 팔레트)로 갈아 끼운다.
    컨셉 CSS 안의 하드코드 색(밴드·질문 띠·오늘 진료칩·그림자)도 같은 색에서 파생시킨다."""
    c = dict(concept)
    t = dict(concept["tokens"])
    accent, accent2 = palette["accent"], palette["accent2"]
    deep, soft = palette["deep"], palette["soft"]
    prgb, argb, drgb = hex_to_rgb(t["paper"]), hex_to_rgb(accent), hex_to_rgb(deep)
    t.update({"accent": accent, "accent2": accent2, "deep": deep, "soft": soft})
    # 사진 밴드 — 원래 어두운 밴드(B·C)만 깊은 포인트 컬러로. A의 밝은 밴드는 그대로 둔다.
    if _is_dark(t["bandbg"]):
        t["bandbg"] = deep
        t["bandoverlay"] = (
            f"linear-gradient(to top,rgba({drgb[0]},{drgb[1]},{drgb[2]},.94) 0%,"
            f"rgba({drgb[0]},{drgb[1]},{drgb[2]},.62) 46%,"
            f"rgba({argb[0]},{argb[1]},{argb[2]},.52) 100%)")
    if "topstripbg" in t:          # B — 상단 띠·헤더 선
        t["topstripbg"] = deep
        t["topdot"] = accent2
        t["topdotring"] = f"rgba({_rgb_csv(accent2)},.18)"
        t["hdborder"] = f"rgba({argb[0]},{argb[1]},{argb[2]},.18)"
    if "ask1" in t:                # B·C — 질문 띠·오늘 진료칩·그림자
        t["ask1"] = rgb_to_hex(mix(prgb, argb, .08))
        t["ask2"] = rgb_to_hex(mix(prgb, argb, .02))
        t["ask3"] = rgb_to_hex(mix(prgb, argb, .13))
        t["askborder"] = f"rgba({drgb[0]},{drgb[1]},{drgb[2]},.16)"
        t["todaybg"] = soft
        t["todayfg"] = deep
        t["shadowrgb"] = f"{drgb[0]},{drgb[1]},{drgb[2]}"
    if "figbg" in t:               # C — 밴드 사진 뒤 흰 테
        t["figbg"] = deep
    c["tokens"] = t
    c["palette_reason"] = palette_reason
    c["from_brief"] = True
    extra = single_density_css(c.get("key", ""), style_scores or {})
    if extra:
        c["extra_css"] = extra
    return c


def split_two_lines(text: str, limit: int = 22) -> str:
    """긴 문장을 뜻이 끊기는 지점에서 두 줄로 나눈다(<br>)."""
    text = clean(text)
    if len(text) <= limit:
        return text
    cuts = [i for i, ch in enumerate(text) if ch == " " and 6 <= i <= len(text) - 6]
    if not cuts:
        return text
    best = min(cuts, key=lambda i: abs(i - len(text) * 0.62))
    left, right = text[:best].rstrip(" ,·"), text[best:].lstrip(" ,·")
    return f"{left}<br>{right}"


def split_lines(text: str, max_lines: int = 3, hard_max: int = 20) -> list[str]:
    """긴 문장을 여러 줄로 나눈다 (C안 볼드 타이포처럼 큰 글자용).
    단어 경계를 지키면서 '가장 긴 줄'이 가장 짧아지는 나눔을 고르고,
    같은 조건이면 줄 수가 적은 쪽을 쓴다. 한 줄이 hard_max 를 넘으면 그 나눔은 버린다."""
    from itertools import combinations

    text = clean(text)
    words = text.split(" ")
    n = len(words)
    if n <= 1 or len(text) <= hard_max:
        return [text or ""]
    best: tuple | None = None
    for k in range(2, min(max_lines, n) + 1):
        for cuts in combinations(range(1, n), k - 1):
            chunks, prev = [], 0
            for c in cuts + (n,):
                chunks.append(" ".join(words[prev:c]))
                prev = c
            longest = max(len(c) for c in chunks)
            if longest > hard_max:
                continue
            score = (longest, k)
            if best is None or score < best[0]:
                best = (score, chunks)
    if best:
        return best[1]
    # 어떤 나눔도 hard_max 를 넘기면 균등 나눔으로 물러난다
    return [" ".join(words[i:i + -(-n // max_lines)]) for i in range(0, n, -(-n // max_lines))]


def _mask_lines(text: str, cls: str) -> str:
    """'<br>' 로 나뉜 줄을 마스크(overflow:hidden) 안 span 으로 감싼다.
    첫 화면 연출이 줄 단위로 올라오려면 줄마다 독립된 블록이어야 한다."""
    parts = [p.strip() for p in re.split(r"<br\s*/?>", text or "") if p.strip()]
    if not parts:
        parts = [""]
    return "".join(f'<span class="{cls}"><span class="{cls}__in">{p}</span></span>' for p in parts)


def set_meta(doc: "Doc", title: str, desc: str) -> None:
    doc.resub(r"<title>.*?</title>", lambda _m: f"<title>{title}</title>")
    doc.resub(r'<meta name="description" content=".*?">', lambda _m: f'<meta name="description" content="{desc}">')
    doc.resub(r'<meta property="og:title" content=".*?">', lambda _m: f'<meta property="og:title" content="{title}">')
    doc.resub(r'<meta property="og:description" content=".*?">', lambda _m: f'<meta property="og:description" content="{desc}">')


def first_sentence(text: str) -> str:
    text = clean(text)
    m = re.match(r"(.+?[.!?。])\s", text + " ")
    return m.group(1) if m else text


def nearly_same(a: str, b: str, prefix: int = 15) -> bool:
    na = re.sub(r"[\s,.:·\-–—]", "", a or "")
    nb = re.sub(r"[\s,.:·\-–—]", "", b or "")
    if not na or not nb:
        return False
    if na in nb or nb in na:
        return True
    n = 0
    for x, y in zip(na, nb):
        if x != y:
            break
        n += 1
    return n >= prefix


# ────────────────────────── 치환 도구 ──────────────────────────
class Doc:
    def __init__(self, path: Path, text: str):
        self.path = path
        self.text = text
        self.count = 0

    def sub(self, old: str, new: str, required: bool = True, count: int | None = None) -> "Doc":
        if old not in self.text:
            if required:
                raise SystemExit(f"[치환 실패] {self.path.name}: 찾지 못한 문자열 → {old[:70]!r}")
            return self
        hits = self.text.count(old)
        if count is not None and hits != count:
            warn(f"{self.path.name}: '{old[:30]}…' {hits}회 (예상 {count}회)")
        self.text = self.text.replace(old, new)
        self.count += hits
        return self

    def resub(self, pattern: str, repl, required: bool = True) -> "Doc":
        new, n = re.subn(pattern, repl, self.text, flags=re.S)
        if not n:
            if required:
                raise SystemExit(f"[정규식 실패] {self.path.name}: {pattern[:60]}")
            return self
        self.text = new
        self.count += n
        return self

    def save(self) -> None:
        self.path.write_text(self.text, encoding="utf-8")


def first_sentence(text: str) -> str:
    """긴 답변에서 첫 문장만 꺼낸다 (첫 화면 문구용)."""
    text = clean(text)
    if not text:
        return ""
    return re.split(r"(?<=[.!?])\s+", text)[0].strip()


CLINIC_HINTS = ("치과", "병원", "의원", "한의원", "피부", "성형", "안과", "정형", "요양", "메디컬")


def consult_hero_line(industry: str, name: str, diff: str, change: str, memorable: str, service: str) -> str:
    """A안 첫 화면 — 후기 인용(memorable) 대신 '상담에서 무엇을 함께 보는지'를 먼저 말한다.

    온보딩의 differentiator/desired_change 에 사진·비용 이야기가 있으면 그 둘을 묶어
    한 문장으로 세우고, 없으면 그 답의 첫 문장을 쓴다 (feedback.md 1번 항목).
    """
    blob = f"{diff} {change}"
    clinic = any(k in f"{industry} {name}" for k in CLINIC_HINTS)
    sees_photo = clinic and any(k in blob for k in ("사진", "촬영", "영상", "스캔"))
    sees_cost = any(k in blob for k in ("비용", "가격", "금액", "견적", "진료비", "치료비"))
    if sees_photo and sees_cost:
        return "촬영 사진을 함께 보며 치료 계획과 비용을 설명합니다"
    if sees_photo:
        return "촬영 사진을 함께 보며 어디를 어떻게 치료할지 설명합니다"
    if sees_cost:
        return "상담에서 치료 계획과 비용을 먼저 설명합니다"
    return first_sentence(diff) or first_sentence(change) or memorable or service


def faq_html(items: list[tuple[str, str]], cls: str = "faq faq--center", first_open: bool = True) -> str:
    rows = []
    for i, (q, a) in enumerate(items):
        open_attr = " open" if (first_open and i == 0) else ""
        rows.append(
            f'        <details{open_attr}>\n'
            f"          <summary>{q}</summary>\n"
            f'          <div class="ans"><p>{a}</p></div>\n'
            f"        </details>"
        )
    return "\n".join(rows)


def hours_rows(hours: dict) -> str:
    out = []
    for d in [1, 2, 3, 4, 5, 6, 0]:
        w = hours["week"][d]
        off = not w["open"]
        if off:
            out.append(f'            <tr data-day="{d}" class="is-off"><th scope="row">{DAY_LABEL[d]}</th><td>휴진</td><td>—</td></tr>')
            continue
        night = " <small>야간진료</small>" if int(w["close"].split(":")[0]) >= 20 else ""
        hh, mm = map(int, w["close"].split(":"))
        recv = f"{(hh * 60 + mm - 30) // 60:02d}:{(hh * 60 + mm - 30) % 60:02d}까지"
        out.append(
            f'            <tr data-day="{d}"><th scope="row">{DAY_LABEL[d]}</th>'
            f"<td>{w['open']}–{w['close']}{night}</td><td>{recv}</td></tr>"
        )
    return "\n".join(out)


def build_model(brief: dict, enrich: dict, concept: dict | None = None, demo: bool = False) -> dict:
    brand_raw = clean(dig(brief, "client", "brand")) or clean(enrich.get("brand")) or "치과의원"
    industry = clean(dig(brief, "client", "industry"))
    final_note = clean(dig(brief, "content", "final_note"))
    owner = clean(enrich.get("owner")) or parse_owner_name(final_note)
    name_en = clean(enrich.get("name_en")) or parse_name_en(final_note)
    if not owner:
        warn("대표자 이름을 찾지 못했습니다(6단계 전달내용/enrich.json). 푸터는 '대표자 확인 필요'로 표기합니다.")
    if not name_en:
        warn("영문 상호를 찾지 못했습니다. 히어로 영문은 브랜드명 그대로 사용합니다.")
    address = clean(dig(brief, "business_info", "road_address")) or clean(enrich.get("address"))
    phone = clean(dig(brief, "business_info", "phone")) or clean(enrich.get("phone"))
    if not address or not phone:
        warn("주소 또는 대표 전화번호가 비어 있습니다(네이버 플레이스 등록 분기는 이 폼에서 값을 받지 않습니다).")

    parts = [p.strip() for p in address.split(",")]
    head = parts[0] if parts else address
    tail = parts[1] if len(parts) > 1 else ""
    tokens = head.split()
    city = tokens[1] if len(tokens) > 1 else (tokens[0] if tokens else "")
    city_short = city[:-1] if city.endswith("시") else city
    road = tokens[2] if len(tokens) > 2 else ""
    area = clean(f"{city_short} {road}") or clean(address)
    building = clean(tail) or (tokens[3] if len(tokens) > 3 else "")

    hours = parse_hours(clean(dig(brief, "business_info", "opening_hours")))
    if not any(hours["week"][d]["open"] for d in range(7)):
        raise SystemExit("영업시간에서 진료시간을 읽지 못했습니다. opening_hours 값을 확인하세요.")
    hstrings = hours_strings(hours)

    parking = dig(brief, "business_info", "parking", default={}) or {}
    parking_note = clean(parking.get("note")) if isinstance(parking, dict) else ""
    parking_label = {"available": "가능", "unavailable": "불가", "unknown": "확인 필요"}.get(
        (parking or {}).get("status", ""), ""
    )

    service = clean(dig(brief, "business", "service"))
    target = clean(dig(brief, "business", "target"))
    problem = clean(dig(brief, "business", "customer_problem"))
    change = clean(dig(brief, "business", "desired_change"))
    diff = clean(dig(brief, "business", "differentiator"))
    memorable = clean(dig(brief, "business", "memorable_message"))
    concerns = [clean(x) for x in (dig(brief, "trust", "customer_concerns", default=[]) or []) if clean(x)]
    pricing = clean(dig(brief, "materials", "partial", "pricing"))
    policies = clean(dig(brief, "materials", "partial", "policies"))
    process = clean(dig(brief, "materials", "partial", "process"))
    scope = clean(dig(brief, "materials", "partial", "scope"))
    partial_services = clean(dig(brief, "materials", "partial", "services"))
    must_know = clean(dig(brief, "content", "must_know"))
    action = clean(dig(brief, "project", "primary_action"))
    cta_short, cta_long = CTA_MAP.get(action, ("예약하기", "예약 신청서 작성"))

    if concept:
        t = concept["tokens"]
        palette = {"accent": t["accent"], "accent2": t["accent2"], "deep": t["deep"], "soft": t["soft"]}
        palette_reason = concept.get("palette_reason") or f"{concept['name']} — 컨셉 고정 팔레트"
    else:
        palette, palette_reason = choose_palette(brief, enrich)

    # FAQ: 온보딩에서 확인된 사실만으로 답한다.
    faq: list[tuple[str, str]] = []
    worry_cost = any("비용" in c or "가격" in c or "얼마" in c for c in concerns)
    worry_sat = any("토요일" in c or "시간" in c for c in concerns)
    if pricing or must_know:
        extra = must_know.split(". ")[0] if must_know else ""
        # 두 문장이 같은 취지를 담고 있을 때가 많아(고객이 다르게 적은 같은 내용) 한쪽만 쓴다.
        cost_answer = (pricing or extra).strip()
        if cost_answer and not cost_answer.endswith((".", "!", "?")):
            cost_answer += "."
        # 홈 FAQ 에서 비급여 진료비 표로 바로 가게 한다 (feedback.md 3번 항목)
        if cost_answer:
            cost_answer += f' <a href="treatments.html#fee">진료비 표 보기</a>'
        faq.append(("진료비는 얼마인가요?", cost_answer or extra))
    time_answer = (
        f"{hstrings['weekday']}" + (f", {hstrings['night']}" if hstrings["night"] else "")
        + (f", {hstrings['sat']}" if hstrings["sat"] else "")
        + (f". 점심시간은 {hours['lunch']}이고" if hours["lunch"] else "")
        + (f" {hours['closed']}은 휴진입니다." if hours["closed"] else ".")
    )
    faq.append(("토요일에도 진료하나요? 진료 시간은 어떻게 되나요?", time_answer))
    if parking_note:
        faq.append(("주차는 되나요?", parking_note + "."))
    if diff:
        faq.append(("상담할 때 어떤 설명을 받을 수 있나요?", diff))
    if change:
        faq.append(("치료를 어디까지 하고, 무엇을 지켜보나요?", change))
    if worry_cost and len(faq) > 1:  # 고객이 가장 많이 망설인 지점을 첫 질문으로
        faq.insert(0, faq.pop(0))
    if worry_sat:
        idx = next((i for i, (q, _) in enumerate(faq) if "토요일" in q), None)
        if idx and idx > 1:
            faq.insert(1, faq.pop(idx))

    hero_line = memorable or diff or change or service
    if (concept or {}).get("hero_from_consult"):
        hero_line = consult_hero_line(industry, brand_raw, diff, change, memorable, service) or hero_line
    area_meta = clean(f"{area} · {dept_of(industry, brand_raw)}")
    visit_parts = []
    if hstrings["night"]:
        nd = next(d for d in [1, 2, 3, 4, 5]
                  if hours["week"][d]["open"] and int(hours["week"][d]["close"].split(":")[0]) >= 20)
        visit_parts.append(f"{hstrings['night_short']} 저녁 {int(hours['week'][nd]['close'].split(':')[0]) - 12}시까지")
    elif hstrings["weekday"]:
        visit_parts.append(hstrings["weekday"])
    if hstrings["sat"]:
        visit_parts.append(f"토요일은 {hstrings['sat'].split(' ')[-1].split('–')[-1]}까지")
    elif hours["closed"]:
        visit_parts.append(f"{hours['closed']} 휴진")
    visit_h1 = ",<br>".join(visit_parts)

    return {
        "raw": brief,
        "name": brand_raw,
        "brand": short_brand(brand_raw),
        "dept": dept_of(industry, brand_raw),
        "industry": industry,
        "name_en": name_en or brand_raw,
        "owner": owner,
        "address": address,
        "area": area,
        "building": building,
        "phone": phone,
        "tel": "tel:" + re.sub(r"[^0-9]", "", phone),
        "hours": hours,
        "hs": hstrings,
        "parking_note": parking_note,
        "parking_label": parking_label,
        "service": service,
        "target": target,
        "problem": problem,
        "change": change,
        "diff": diff,
        "memorable": memorable,
        "concerns": concerns,
        "pricing": pricing,
        "policies": policies,
        "process": process,
        "scope": scope,
        "partial_services": partial_services,
        "must_know": must_know,
        "action": action,
        "cta_short": cta_short,
        "cta_long": cta_long,
        "palette": palette,
        "palette_reason": palette_reason,
        "concept": concept,
        "demo": bool(demo),
        "hero_word": (concept or {}).get("hero_word") or {"vw": 7.8, "max": 150},
        "faq": faq,
        "hero_line": hero_line,
        "area_meta": area_meta,
        "visit_h1": visit_h1,
        "style_scores": {a.get("key"): a.get("score") for a in (dig(brief, "design", "style_diagnosis", "answers", default=[]) or [])},
        "tones": [t for t in (dig(brief, "design", "tone", default=[]) or []) if isinstance(t, str)],
        "avoid": clean(dig(brief, "design", "avoid")),
    }


# ────────────────────────── 생성 ──────────────────────────
def copy_template(template: Path, out: Path) -> None:
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)

    def ignore(_dir, names):
        drop = set()
        for n in names:
            if n in SKIP_DIRS or n in SKIP_FILES:
                drop.add(n)
            elif Path(n).suffix in SKIP_SUFFIX:
                drop.add(n)
        return drop

    for item in template.iterdir():
        if item.name in SKIP_DIRS or item.name in SKIP_FILES or item.suffix in SKIP_SUFFIX:
            continue
        target = out / item.name
        if item.is_dir():
            shutil.copytree(item, target, ignore=ignore)
        else:
            shutil.copy2(item, target)


def write_clinic_config(out: Path, m: dict) -> None:
    path = out / "assets" / "js" / "clinic-config.js"
    text = path.read_text(encoding="utf-8")
    start = text.index("const CLINIC_CONFIG = {")
    end = text.index("\n};", start)
    config = {
        "name": m["name"],
        "brand": m["brand"],
        "dept": m["dept"],
        "nameEn": m["name_en"],
        "owner": m["owner"] or "확인 필요",
        "since": "",
        "phone": m["phone"],
        "tel": m["tel"],
        "address": m["address"],
        "bizNo": "000-00-00000",
        "licenseNo": "00000000",
        "hours": {
            "note": "접수는 진료 종료 30분 전까지",
            "lunch": m["hours"]["lunch"],
            "closed": m["hours"]["closed"],
            "week": [
                {
                    "day": d,
                    "label": DAY_LABEL[d],
                    "short": DAY_KO[d],
                    "open": m["hours"]["week"][d]["open"],
                    "close": m["hours"]["week"][d]["close"],
                }
                for d in [1, 2, 3, 4, 5, 6, 0]
            ],
        },
        "links": {"booking": "contact.html#booking", "naver": "", "kakao": ""},
    }
    body = json.dumps(config, ensure_ascii=False, indent=2)
    text = text[:start] + "const CLINIC_CONFIG = " + body + ";" + text[end + 3:]

    # 템플릿 원문 안내(내부 문서 참조)가 생성물에 남지 않게 고객용 문구로 바꾼다
    text = text.replace("   정원치과 템플릿 — 병원 공통 설정 (assets/js/clinic-config.js)",
                        f"   {m['name']} — 병원 공통 설정 (assets/js/clinic-config.js)")
    text = text.replace("(빈 값이면 '주소를 연결하는 자리' 안내만 뜹니다)",
                        "(빈 값이면 버튼을 누를 때 '준비 중' 안내가 뜹니다)")

    # 템플릿의 '묶음 순서' 방식(첫 묶음=평일, 둘째=야간, 셋째=토요일)을
    # '의미' 기준(평일/야간/토요일)으로 바꿔 단다. 야간진료가 없으면 night 가 비고,
    # 평일만 있는 경우 weekday 가 '평일 09:30–19:00' 처럼 묶인다.
    old_block = """  C.hours.weekday = line(groups[0]);
  C.hours.night = line(groups[1]);
  C.hours.sat = line(groups[2]);
  C.hours.weekdayShort = groups[0] ? groups[0].days.join('\u00B7') : '';
  C.hours.nightShort = groups[1] ? groups[1].days.join('\u00B7') : '';
  C.hours.satShort = groups[2] ? groups[2].days.join('\u00B7') : '';"""
    new_block = """  function rangeOf(days) {
    var first = null, keep = [];
    days.forEach(function (d) {
      var w = byDay(d);
      if (!w || !w.open) return;
      if (!first) first = w;
      if (w.open !== first.open || w.close !== first.close) return;
      keep.push(w.short);
    });
    if (!keep.length) return '';
    var label = keep.length === 5 ? '\uD3C9\uC77C' : keep.join('\u00B7');
    return label + ' ' + first.open + '\u2013' + first.close;
  }
  function shortOf(days) {
    return days.map(function (d) { var w = byDay(d); return w && w.open ? w.short : ''; })
      .filter(Boolean).join('\u00B7');
  }
  var WD = [1, 2, 3, 4, 5];
  var isNight = function (d) { var w = byDay(d); return !!(w && w.open && parseInt(w.close, 10) >= 20); };
  var dayRange = rangeOf(WD.filter(function (d) { var w = byDay(d); return w && w.open && !isNight(d); }));
  var nightRange = rangeOf(WD.filter(isNight));
  /* 낮과 야간이 실제로 갈릴 때만 night 를 따로 쓴다(모두 20시 마감이면 weekday 한 줄). */
  C.hours.night = (dayRange && nightRange) ? nightRange : '';
  C.hours.weekday = dayRange || rangeOf(WD);
  C.hours.sat = rangeOf([6]);
  C.hours.weekdayShort = shortOf(WD.filter(function (d) { var w = byDay(d); return w && w.open && !(C.hours.night && isNight(d)); }));
  C.hours.nightShort = C.hours.night ? shortOf(WD.filter(isNight)) : '';
  C.hours.satShort = shortOf([6]);"""
    if old_block not in text:
        raise SystemExit("[clinic-config] 요일 문구 계산 블록을 찾지 못했습니다(템플릿 변경?).")
    text = text.replace(old_block, new_block)

    # 값이 비었을 때(예: 야간진료 없음) 빈 링크가 푸터에 남지 않게 감춘다.
    old_bind = ("      var v = val(el.getAttribute('data-clinic'));\n"
                "      if (v != null) el.textContent = v;\n")
    new_bind = (old_bind +
                "      if (!v && el.tagName === 'A') el.style.display = 'none';\n")
    if text.count(old_bind) != 1:
        raise SystemExit("[clinic-config] data-clinic 바인딩 블록을 찾지 못했습니다(템플릿 변경?).")
    text = text.replace(old_bind, new_bind)

    path.write_text(text, encoding="utf-8")


def patch_colors(out: Path, m: dict) -> list[str]:
    pal = m["palette"]
    r, g, b = hex_to_rgb(pal["accent"])
    rgba = f"rgba({r},{g},{b},.14)"
    touched = []
    for path in out.rglob("*"):
        if not path.is_file() or path.suffix not in {".css", ".html", ".js", ".svg"}:
            continue
        text = path.read_text(encoding="utf-8")
        before = text
        text = text.replace(TEMPLATE_ACCENT, pal["accent"])
        text = text.replace(TEMPLATE_ACCENT_2, pal["accent2"])
        text = text.replace(TEMPLATE_ACCENT_DEEP, pal["deep"])
        text = text.replace(TEMPLATE_ACCENT_SOFT, pal["soft"])
        text = text.replace("rgba(15,107,86,.14)", rgba)
        text = text.replace("#083A2F", pal["deep"])
        text = text.replace("%230F6B56", "%23" + pal["accent"].lstrip("#").upper())
        if text != before:
            path.write_text(text, encoding="utf-8")
            touched.append(str(path.relative_to(out)))
    return touched


def append_contrast_fix(out: Path, m: dict) -> None:
    """포인트 컬러를 바꾸면 다크 섹션(.sec--ink) 위의 --accent-deep 글자가 사라진다.
    다크 섹션 안의 작은 라벨만 밝은 변수로 바꿔 준다."""
    css = out / "assets" / "css" / "style.css"
    text = css.read_text(encoding="utf-8")
    if "생성기 대비 보정" in text:
        return
    text += (
        "\n/* ── 생성기 대비 보정 — 포인트 컬러를 바꾼 뒤 다크 섹션 라벨이 묻히지 않게 ── */\n"
        ".sec--ink .step__k,.sec--ink .doc__role,.sec--ink .more:hover,\n"
        ".sec--ink .faq summary:hover,.sec--ink .rail__item:hover h3{color:var(--accent-2)}\n"
        ".sec--ink .tabs [role=\"tab\"][aria-selected=\"true\"]::after{background:var(--accent-2)}\n"
    )
    css.write_text(text, encoding="utf-8")


def append_coming_css(out: Path) -> None:
    """예약 채널이 아직 연결되지 않은 플로팅 버튼(.is-coming)을 데모 모드가 아니어도 흐리게 표시한다."""
    css = out / "assets" / "css" / "tu.css"
    text = css.read_text(encoding="utf-8")
    if "생성기 보정 — 플로팅 버튼 준비 중" in text:
        return
    text += (
        "\n/* ── 생성기 보정 — 플로팅 버튼 준비 중 ── */\n"
        ".float__b.is-coming{opacity:.42}\n"
        ".float__b.is-coming:hover{opacity:.42;background:var(--accent);color:#fff;transform:none}\n"
        ".float__b.is-coming:focus-visible{outline:2px solid var(--accent-deep);outline-offset:2px}\n"
    )
    css.write_text(text, encoding="utf-8")


MOTION_REPS = [
    ("staggerMs", r"(?m)^  staggerMs: [0-9.]+,$", "  staggerMs: {v},"),
    ("revealDistance", r"(?m)^  revealDistance: [0-9.]+,$", "  revealDistance: {v},"),
    ("revealDuration", r"(?m)^  revealDuration: [0-9.]+,$", "  revealDuration: {v},"),
    ("lerp", r"(?m)^    lerp: [0-9.]+,$", "    lerp: {v},"),
    ("pinSpan", r"(?m)^    pinSpan: [0-9.]+,$", "    pinSpan: {v},"),
    ("scrub", r"(?m)^    scrub: [0-9.]+,$", "    scrub: {v},"),
    ("photoRise", r"(?m)^    photoRise: [0-9.]+,$", "    photoRise: {v},"),
]

MOTION_BAND = (r"(?m)^  band: \{ enabled: true, bgTravel: [0-9.]+, textTravel: [0-9.]+ \},$",
               "  band: {{ enabled: true, bgTravel: {v}, textTravel: {t} }},")
MOTION_FIGURE = (r"(?m)^  figure: \{ enabled: true, travel: [0-9.]+ \},$",
                 "  figure: {{ enabled: true, travel: {v} }},")
# 히어로 핀 끄기 — A안은 화면을 붙잡지 않고 그대로 흘려보낸다 (feedback.md 4번 항목)
MOTION_HERO_ENABLED = (r"(?m)^  hero: \{\n    enabled: (?:true|false),$",
                       "  hero: {{\n    enabled: {v},")


def patch_motion(out: Path, m: dict) -> list[str]:
    """assets/motion.js 의 MOTION_CONFIG 숫자를 덮어쓴다.

    컨셉 시안: concept['motion'] 값 그대로(세 안의 움직임이 실제로 달라진다).
    단일 모드(concept['from_brief']): 고른 레이아웃의 motion 을 쓰되,
      온보딩 '움직임' 이 정적·차분(1~2)이면 등장 거리·간격을 줄여 조용하게 만든다.
    """
    target = dict(((m.get("concept") or {}).get("motion") or {}))
    if target and (m.get("concept") or {}).get("from_brief"):
        sd = (m.get("style_scores") or {}).get("staticDynamic")
        if sd is not None and float(sd) <= 2:
            target = dict(
                target,
                staggerMs=max(40, round(target["staggerMs"] * 0.7)),
                revealDistance=max(6, round(target["revealDistance"] * 0.5)),
                revealDuration=round(target["revealDuration"] * 0.9),
                bandBg=max(2, round(target["bandBg"] * 0.5)),
                bandText=max(2, round(target["bandText"] * 0.5)),
                figure=max(2, round(target["figure"] * 0.5)),
            )
    if not target:
        score = (m["style_scores"] or {}).get("staticDynamic") or 3
        if score <= 2:
            target = {"staggerMs": 70, "revealDistance": 14, "revealDuration": 1050, "lerp": 0.075,
                      "pinSpan": 1.2, "scrub": 0.85, "photoRise": 3, "bandBg": 5, "bandText": 6, "figure": 5}
    if not target:
        return []
    path = out / "assets" / "motion.js"
    text = path.read_text(encoding="utf-8")
    applied: list[str] = []
    for key, pattern, repl in MOTION_REPS:
        new = repl.format(v=target[key])
        text, n = re.subn(pattern, lambda _m, s=new: s, text)
        if not n:
            warn(f"motion.js 에서 찾지 못한 설정: {key}")
            continue
        applied.append(f"{key} → {target[key]}")
    new_band = MOTION_BAND[1].format(v=target["bandBg"], t=target["bandText"])
    text, n = re.subn(MOTION_BAND[0], lambda _m: new_band, text)
    if n:
        applied.append(f"band → {target['bandBg']}/{target['bandText']}")
    else:
        warn("motion.js 에서 찾지 못한 설정: band")
    new_fig = MOTION_FIGURE[1].format(v=target["figure"])
    text, n = re.subn(MOTION_FIGURE[0], lambda _m: new_fig, text)
    if n:
        applied.append(f"figure → {target['figure']}")
    else:
        warn("motion.js 에서 찾지 못한 설정: figure")
    hero_enabled = (m.get("concept") or {}).get("hero_enabled")
    if hero_enabled is not None:
        new_hero = MOTION_HERO_ENABLED[1].format(v="true" if hero_enabled else "false")
        text, n = re.subn(MOTION_HERO_ENABLED[0], lambda _m: new_hero, text)
        if n:
            applied.append(f"hero.enabled → {str(bool(hero_enabled)).lower()}")
        else:
            warn("motion.js 에서 찾지 못한 설정: hero.enabled")
    path.write_text(text, encoding="utf-8")
    return applied


def write_concept_css(out: Path, m: dict) -> str:
    """컨셉 색·타이포를 덧씌우는 concept.css 한 장 + 5페이지 링크 추가."""
    concept = m.get("concept")
    if not concept:
        return ""
    css = out / "assets" / "css" / "concept.css"
    css.write_text(concept_css(concept), encoding="utf-8")
    link = ('<link rel="stylesheet" href="assets/css/tu.css?v=11">')
    added = 0
    for page in PAGES:
        p = out / page
        text = p.read_text(encoding="utf-8")
        if f'data-concept="{concept["key"]}"' in text:
            added += 1
            continue
        if link not in text:
            warn(f"{page}: tu.css 링크 줄을 찾지 못해 concept.css 를 넣지 못했습니다")
            continue
        extra = ""
        if concept.get("webfont"):
            extra = (f'\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
                     f'\n<link rel="stylesheet" href="{concept["webfont"]}">')
        text = text.replace(
            link,
            link + extra + f'\n<link rel="stylesheet" href="assets/css/concept.css?v=1" data-concept="{concept["key"]}">',
            1,
        )
        p.write_text(text, encoding="utf-8")
        added += 1
    return str(css.relative_to(out)) + f" ({added}페이지에 링크)"


def write_hero_stage(out: Path, m: dict) -> str:
    """첫 화면 연출 스크립트 — 세 안이 같은 파일을 쓰고 <body data-hero-stage> 로 갈립니다."""
    concept = m.get("concept")
    if not concept:
        return ""
    js = out / "assets" / "js" / "hero-stage.js"
    js.write_text(HERO_STAGE_JS, encoding="utf-8")
    page = out / "index.html"
    text = page.read_text(encoding="utf-8")
    tag = '<script src="assets/js/hero-stage.js?v=1"></script>'
    if tag not in text:
        if "</body>" not in text:
            warn("index.html: </body> 를 찾지 못해 hero-stage.js 를 넣지 못했습니다")
            return str(js.relative_to(out))
        text = text.replace("</body>", tag + "\n</body>", 1)
        page.write_text(text, encoding="utf-8")
    return str(js.relative_to(out))


def _demo_disable_form(html: str) -> str:
    """시연용 예약 폼 — 입력·전송 컨트롤을 실제로 비활성화한다(개인정보를 받지 않는다)."""
    start = html.find('<form class="form" id="booking-form"')
    if start < 0:
        return html
    end = html.find("</form>", start)
    if end < 0:
        return html
    end += len("</form>")
    block = html[start:end]
    block = block.replace('<form class="form" id="booking-form" novalidate>',
                          '<form class="form is-demo" id="booking-form" novalidate data-demo="true">', 1)

    def add_disabled(mo):
        if " disabled" in mo.group(2):
            return mo.group(0)
        return f"<{mo.group(1)}{mo.group(2)} disabled>"

    block = re.sub(r"<(input|select|textarea|button)([^>]*[^/>])>", add_disabled, block)
    return html[:start] + block + html[end:]


def cta_href_attrs(m: dict) -> str:
    """primary_action 에 맞는 CTA 링크 속성."""
    kind = CTA_TARGET.get(m.get("action") or "", "booking")
    if kind == "tel":
        return f'href="{m["tel"]}" data-clinic-href="tel"'
    if kind == "kakao":
        msg = f'카카오톡 상담은 준비 중입니다. 전화 {m["phone"]}로 문의하시면 안내드립니다.'
        return (f'href="#" data-clinic-href="links.kakao" data-link-slot="" '
                f'data-link-msg="{msg}"')
    if kind == "way":
        return 'href="contact.html#way"'
    return 'href="contact.html#booking"'


def apply_cta(doc: Doc, m: dict) -> None:
    """primary_action 에 맞춰 모든 CTA 버튼의 라벨과 동작(링크)을 통일한다.

    템플릿 원문 '예약하기'(헤더 .hd__btn · 모바일 메뉴 .btn)와 '예약 신청서 작성'(카드 CTA)이
    CTA 설정과 상관없이 남지 않도록, 페이지 생성이 끝난 뒤 한 번에 다시 쓴다.
      · 헤더·모바일 메뉴·히어로 pill → cta_short
      · 오시는 길 카드 pill--sm · 하단 카드 btn--wide → cta_long
    """
    attrs = cta_href_attrs(m)
    short_raw, long_raw = m["cta_short"], m["cta_long"]
    short, long_ = esc(short_raw), esc(long_raw)

    for old, cls, label in (
        ('<a class="hd__btn" href="contact.html">예약하기</a>', "hd__btn", short),
        ('<a class="btn" href="contact.html">예약하기</a>', "btn", short),
    ):
        if old in doc.text:
            doc.count += doc.text.count(old)
            doc.text = doc.text.replace(old, f'<a class="{cls}" {attrs}>{label}</a>')

    labels = {short_raw, long_raw, short, long_, "예약하기", "예약 신청서 작성"}
    changed = 0

    def repl(mo):
        nonlocal changed
        cls = mo.group("cls")
        label = mo.group("label").strip()
        if label not in labels:
            return mo.group(0)
        changed += 1
        out_label = short if cls == "pill" else long_
        return f'<a class="{cls}" {attrs}>{out_label} {mo.group("span")}</a>'

    doc.text = re.sub(CTA_ANCHOR_RE, repl, doc.text)
    doc.count += changed


def apply_link_buttons(doc: Doc, m: dict) -> None:
    """플로팅 네이버 예약·카카오톡 버튼 — 주소가 아직 없을 때 내부 안내문('가이드 4-8') 대신
    고객이 읽을 수 있는 '준비 중' 안내로 바꾸고, 준비 중 상태(is-coming)로 표시한다."""
    phone = m["phone"]
    demo = bool(m.get("demo"))
    naver_msg = ("네이버 예약은 준비 중입니다. 병원 예약 채널이 연결되면 바로 이동합니다." if demo
                 else f"네이버 예약은 준비 중입니다. 전화 {phone}로 문의하시면 안내드립니다.")
    kakao_msg = ("카카오톡 상담은 준비 중입니다. 병원 채널이 연결되면 바로 이동합니다." if demo
                 else f"카카오톡 상담은 준비 중입니다. 전화 {phone}로 문의하시면 안내드립니다.")
    doc.sub(
        '<a class="float__b" href="#" data-clinic-href="links.naver" data-link-slot="" '
        'data-link-msg="네이버 예약 주소를 연결하는 자리입니다. 가이드 4-8을 참고하세요." aria-label="네이버 예약">',
        '<a class="float__b is-coming" href="#" aria-disabled="true" title="준비 중 — 예약 채널 연결 전" '
        f'data-clinic-href="links.naver" data-link-slot="" data-link-msg="{naver_msg}" '
        'aria-label="네이버 예약 (준비 중)">',
    )
    doc.sub(
        '<a class="float__b float__b--kakao" href="#" data-clinic-href="links.kakao" data-link-slot="" '
        'data-link-msg="카카오톡 채널 주소를 연결하는 자리입니다. 가이드 4-8을 참고하세요." aria-label="카카오톡 상담">',
        '<a class="float__b float__b--kakao is-coming" href="#" aria-disabled="true" title="준비 중 — 예약 채널 연결 전" '
        f'data-clinic-href="links.kakao" data-link-slot="" data-link-msg="{kakao_msg}" '
        'aria-label="카카오톡 상담 (준비 중)">',
    )


def apply_demo(text: str, m: dict, page: str, concept_key: str = "") -> str:
    """페이지 하나에 공개 데모 표시를 넣는다(문자열만 다룸 — 생성기 재실행으로 유지)."""
    # ① 검색 색인 제외 + 공유 이미지 + 데모 스타일
    robots = '<meta name="robots" content="noindex, nofollow">\n<meta name="googlebot" content="noindex, nofollow">'
    if 'name="robots"' not in text:
        text = text.replace('<meta name="viewport" content="width=device-width, initial-scale=1">',
                            '<meta name="viewport" content="width=device-width, initial-scale=1">\n' + robots, 1)
    if "og:image" not in text:
        base = f"{LIVE_BASE}{concept_key}/assets/img/og-preview.jpg" if concept_key else "assets/img/og-preview.jpg"
        og = (f'<meta property="og:image" content="{base}">\n'
              '<meta property="og:image:width" content="1200">\n'
              '<meta property="og:image:height" content="630">\n'
              f'<meta property="og:image:alt" content="치과 홈페이지 템플릿 미리보기 — {esc(m["name"])}">\n'
              '<meta name="twitter:card" content="summary_large_image">')
        anchor = '<meta property="og:type" content="website">'
        if anchor in text:
            text = text.replace(anchor, anchor + "\n" + og, 1)
        else:
            text = text.replace("</head>", og + "\n</head>", 1)
    if "assets/css/demo.css" not in text:
        text = re.sub(r'(<link rel="stylesheet" href="assets/css/concept\.css[^>]*>)',
                      lambda mo: mo.group(1) + '\n<link rel="stylesheet" href="assets/css/demo.css?v=1">',
                      text, count=1)

    # ② 예약 CTA 문구 — 실제 예약이 연결되기 전에는 어느 안이든 '예약 화면 미리보기'(contact.html#booking)로 통일
    #    (헤더 .hd__btn · 모바일 메뉴 .btn · 히어로 pill · 카드 btn--wide 전부 — apply_cta() 가 붙인
    #     primary_action 별 링크·데이터 속성까지 데모용으로 다시 쓴다)
    text = re.sub(r'<a class="hd__btn"[^>]*>[^<]*</a>',
                  lambda _m: f'<a class="hd__btn" href="contact.html#booking">{DEMO_CTA}</a>', text)
    short = esc(m["cta_short"])
    text = re.sub(r'<a class="btn" href="[^"]*"[^>]*>' + re.escape(short) + r'</a>',
                  lambda _m: f'<a class="btn" href="contact.html#booking">{DEMO_CTA}</a>', text)
    cta_labels = {short, esc(m["cta_long"]), "예약하기", "예약 신청서 작성", DEMO_CTA}

    def demo_cta(mo):
        if mo.group("label").strip() not in cta_labels:
            return mo.group(0)
        return (f'<a class="{mo.group("cls")}" href="contact.html#booking">'
                f'{DEMO_CTA} {mo.group("span")}</a>')

    text = re.sub(CTA_ANCHOR_RE, demo_cta, text)
    # 제목 안의 CTA 낱말도 데모에 맞춘다 ('예약하기 전에 알려주실 것' → '예약 전에 알려주실 것')
    for cta in {m["cta_short"], "예약하기"}:
        text = text.replace(f'>{cta} 전에', '>예약 전에')

    # ③ 네이버 예약·카카오톡 플로팅 버튼의 '준비 중' 표시는 apply_link_buttons() 가 모든 모드에서 붙인다.

    # ④ 페이지별 안내
    if page == "index.html":
        # 첫 화면 데모 배지 — A는 티유치과 히어로, B·C는 각자 다른 히어로에 붙인다
        # A안은 헤어라인(.a-rule)이 문구 블록의 첫 줄이 되도록 그 아래에 붙인다
        for anchor in ('<span class="a-rule" aria-hidden="true"></span>',
                       '<div class="tu-hero__type">', '<div class="b-hero__copy">', '<div class="c-hero__in">'):
            if anchor in text:
                text = text.replace(anchor,
                                    f'{anchor}\n          <p class="demo-badge">{DEMO_BADGE}</p>', 1)
                break
    if page == "contact.html":
        text = text.replace('<form class="form" id="booking-form" novalidate>',
                            DEMO_BOX + '\n        <form class="form" id="booking-form" novalidate>', 1)
        text = _demo_disable_form(text)
    if page == "treatments.html":
        text = text.replace('<div class="tablewrap" style="margin-top:clamp(26px,3.2vw,42px)" data-rv>',
                            DEMO_FEE_NOTE + '\n      <div class="tablewrap" style="margin-top:clamp(18px,2.2vw,26px)" data-rv>', 1)
    return text


def write_og_image(out: Path) -> str:
    """공유 이미지(1200×630) — 첫 화면 사진을 왼쪽으로 눕히고 템플릿 미리보기 문구를 얹는다."""
    dst = out / "assets" / "img" / "og-preview.jpg"
    src = out / "assets" / "img" / "tu-hero.jpg"
    if not src.exists():
        warn("공유 이미지를 만들 원본 사진(tu-hero.jpg)이 없습니다.")
        return ""
    try:
        from PIL import Image, ImageDraw, ImageFont
    except Exception:  # Pillow 가 없으면 사진만 쓴다
        shutil.copy2(src, dst)
        return str(dst.relative_to(out))
    W, H = 1200, 630
    im = Image.open(src).convert("RGB")
    w, h = im.size
    if w / h > W / H:
        nw = int(h * W / H)
        im = im.crop(((w - nw) // 2, 0, (w + nw) // 2, h))
    else:
        nh = int(w * H / W)
        top = max(0, (h - nh) // 3)
        im = im.crop((0, top, w, top + nh))
    im = im.resize((W, H), Image.LANCZOS)
    # 왼쪽을 흰색으로 눕히는 가로 그라데이션(사이트 히어로 vecil 과 같은 결)
    veil = Image.new("L", (W, 1))
    for x in range(W):
        t = x / (W - 1)
        if t < 0.42:
            a = 244
        elif t < 0.78:
            a = int(244 - (t - 0.42) / 0.36 * 214)
        else:
            a = max(0, int(30 - (t - 0.78) / 0.22 * 30))
        veil.putpixel((x, 0), a)
    white = Image.new("RGB", (W, H), (255, 255, 255))
    im = Image.composite(white, im, veil.resize((W, H)))
    d = ImageDraw.Draw(im)

    def font(size: int):
        for cand in (Path("/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"),
                     Path("/usr/share/fonts/truetype/nanum/NanumGothic.ttf")):
            try:
                return ImageFont.truetype(str(cand), size)
            except Exception:
                continue
        return ImageFont.load_default()

    ink = (23, 28, 33)
    muted = (108, 118, 126)
    d.text((84, 152), "D E N T A L   T E M P L A T E", font=font(19), fill=muted)
    d.text((84, 196), "치과 홈페이지", font=font(64), fill=ink)
    d.text((84, 280), "템플릿 미리보기", font=font(64), fill=ink)
    d.text((84, 392), "상담·예약 흈름까지 담은 5페이지 시안", font=font(25), fill=muted)
    d.line([(84, 462), (408, 462)], fill=(214, 220, 225), width=1)
    d.text((84, 484), "실제 예약·진로비·의료진 정보는 병원 확인 후 반영됩니다",
           font=font(19), fill=muted)
    dst.parent.mkdir(parents=True, exist_ok=True)
    im.save(dst, quality=88, optimize=True)
    return str(dst.relative_to(out))


def write_demo(out: Path, m: dict) -> str:
    """데모 표시 일괄 적용 — 스타일 파일·공유 이미지·5페이지 문자열."""
    (out / "assets" / "css" / "demo.css").write_text(DEMO_CSS, encoding="utf-8")
    og = write_og_image(out)
    concept = m.get("concept") or {}
    key = concept.get("key") or ""
    touched = 0
    for page in PAGES:
        p = out / page
        text = p.read_text(encoding="utf-8")
        new = apply_demo(text, m, page, key)
        if new != text:
            p.write_text(new, encoding="utf-8")
            touched += 1
    return f"demo.css + {og} ({touched}페이지에 데모 표시)"


def footer_line(m: dict) -> str:
    owner = m["owner"] or "확인 필요"
    return (f"{m['name']} · {m['address']} · 대표자 {owner} · 사업자등록번호 000-00-00000 · "
            f"요양기관번호 00000000 · 전화 {m['phone']}")


def disclaimer(m: dict) -> str:
    return (f"<b>식스샵 템플릿 시안.</b> {m['name']} 온보딩 답변으로 생성한 초안이며, "
            "의료진 구성·연혁·검사 장비·비급여 금액은 온보딩에서 확인되지 않아 템플릿 예시로 남아 있습니다. "
            "사진은 AI로 생성한 예시 이미지입니다.")


def common_tokens(doc: Doc, m: dict) -> None:
    # 페이지별 치환이 먼저 돌기 때문에 이 문자열들이 이미 사라진 페이지도 있다.
    #  required=False 로 두고, 대신 생성 뒤에 템플릿 잔여 문자열을 검사한다(verify_render.py).
    doc.sub("정원치과의원", m["name"])
    doc.sub("정원치과", m["brand"])
    doc.sub("Jeongwon Dental", m["name_en"])
    doc.sub("김도현", m["owner"] or "확인 필요")
    doc.sub("031-000-0000", m["phone"])
    doc.sub("tel:0310000000", m["tel"])
    doc.sub("경기 하남시 풍산중앙로 00, 2층", m["address"], required=False)
    doc.sub("하남 풍산동", m["area"], required=False)
    doc.resub(r'<p><b>식스샵 템플릿 시안\.</b>.*?</p>', lambda _m: f"<p>{disclaimer(m)}</p>")
    hs = m["hs"]
    if hs["weekday"]:
        doc.sub("월·수·금 09:30–18:30", hs["weekday"], required=False)
    if hs["night"]:
        doc.sub("화·목 09:30–21:00", hs["night"], required=False)
    if hs["sat"]:
        doc.sub("토 09:30–13:00", hs["sat"], required=False)
    # 내비게이션 작은 글씨·푸터 소개문 — 확인되지 않은 개원 연도·의료진 수를 지운다
    doc.sub("<small>2013년 개원</small>", f"<small>{m['dept']}</small>", required=False)
    doc.sub("<small>3인 전문의</small>", "<small>의료진 안내</small>", required=False)
    doc.sub("하남 풍산동에서 2013년부터 진료하고 있습니다. 구강악안면외과·교정과·보존과 전문의 세 명이 진료합니다.",
            f"{m['area']}에서 {m['owner'] or '대표원장'} 대표원장이 진료합니다. {first_sentence(m['service'])}", required=False)
    doc.sub("하남 미사강변대로에서 2013년부터 진료하고 있습니다. 구강악안면외과·교정과·보존과 전문의 세 명이 진료합니다.",
            f"{m['area']}에서 {m['owner'] or '대표원장'} 대표원장이 진료합니다. {first_sentence(m['service'])}", required=False)


def page_index(doc: Doc, m: dict) -> None:
    hs = m["hs"]; h = m["hours"]
    title = f"{m['name']} | {m['area']} 치과 — " + (clean(m["service"]).split(",")[0] or m["dept"])
    desc = " ".join(x for x in (
        f"{m['area']} {m['name']}.",
        m["service"],
        (f"{hs['weekday']}" + (f", {hs['night']}" if hs["night"] else "") + (f", {hs['sat']}" if hs["sat"] else "") + f". 점심 {h['lunch']}." if h["lunch"] else ""),
        f"주소 {m['address']}.",
        m["phone"] + ".",
    ) if x)
    doc.resub(r"<title>.*?</title>", lambda _m: f"<title>{title}</title>")
    doc.resub(r'<meta name="description" content=".*?">', lambda _m: f'<meta name="description" content="{desc}">')
    doc.resub(r'<meta property="og:title" content=".*?">', lambda _m: f'<meta property="og:title" content="{m["name"]} — {m["area"]} 치과">')
    doc.resub(r'<meta property="og:description" content=".*?">', lambda _m: f'<meta property="og:description" content="{desc}">')

    # 히어로
    doc.sub("정밀 진단 후, 필요한 치료만 권합니다", split_two_lines(m["hero_line"], 30))
    doc.sub('<p class="tu-hero__meta">하남 풍산동 · 2013년부터</p>', f'<p class="tu-hero__meta">{m["area_meta"]}</p>', required=False)
    doc.resub(r'<p class="tu-hero__meta">.*?</p>', lambda _m: f'<p class="tu-hero__meta">{m["area_meta"]}</p>')
    doc.sub('href="contact.html#booking">예약하기 <span aria-hidden="true">→</span></a>',
            f'href="contact.html#booking">{m["cta_short"]} <span aria-hidden="true">→</span></a>')
    # 초대형 영문 — 상호가 길면 화면 폭에 맞춰 줄인다(넘치면 글자가 잘림).
    # 컨셉마다 기준 크기가 달라서 concept 의 hero_word 를 쓴다.
    hw = m.get("hero_word") or {"vw": 7.8, "max": 150}
    word_vw = min(hw["vw"], 138.0 / max(len(m["name_en"]), 8))
    doc.sub('<p class="tu-hero__word" aria-hidden="true">',
            f'<p class="tu-hero__word" aria-hidden="true" style="font-size:clamp({hw.get("min", 20)}px,{word_vw:.2f}vw,{hw["max"]}px)">')

    # 진료 철학
    if m["diff"]:
        doc.sub("이건 지금<br>안 하셔도 됩니다", split_two_lines(first_sentence(m["diff"]), 18))
    if m["change"]:
        doc.sub("진료실에서 자주 드리는 말씀입니다. 아픈 치아부터 보고, 오늘 할 치료와 6개월 뒤에 볼 치아를 나눠 적어 드립니다. 결정은 집에서 하셔도 됩니다.",
                m["change"])

    # 밴드 = 핵심 강점
    if m["partial_services"] or m["service"]:
        doc.sub("촬영한 화면을 함께 보며, 어느 치아의 어느 부분인지 짚어 드립니다. 진단이 서면 오늘 할 치료와 지켜볼 치아를 나눠 적어 드립니다.",
                first_sentence(m["partial_services"] or m["service"]))
    band_meta = " · ".join(x for x in (
        (f"주차 {m['parking_label']}" if m["parking_label"] else ""),
        (f"토 {m['hs']['sat'].split(' ')[-1] if m['hs']['sat'] else ''}" if m["hs"]["sat"] else ""),
        m["scope"].split(",")[0] if m["scope"] else "",
    ) if x)
    doc.sub("파노라마 촬영 · 구강 스캐너 · 진료실 3", band_meta or m["area_meta"])

    # 진료 안내 리드
    doc.sub("네 가지 진료를 한 화면에 담았습니다. 옆으로 넘기며 진료 범위와 방문 횟수, 진료비를 확인하세요.",
            f"{m['service']} 옆으로 넘기며 진료 범위와 방문 횟수, 진료비를 확인하세요.")
    # 기록 카드의 '진료 과정 보기' — 진료비 표(#fee)가 아니라 진료 페이지의 진료 과정 섹션으로 보낸다
    doc.sub('<a class="story__more" href="treatments.html#fee">진료 과정 보기</a>',
            '<a class="story__more" href="treatments.html#process">진료 과정 보기</a>')

    # 기록 섹션 3번째 카드 = 의료진
    doc.sub("3인 전문의가 분과를 나눕니다", f"{m['owner'] or '대표원장'} 대표원장이 봅니다")
    doc.sub("구강악안면외과·교정과·보존과 전문의 세 명이 진료합니다. 상담한 원장이 치료와 경과 확인까지 맡습니다.",
            m["diff"] or m["service"])

    # FAQ
    lead_faq = f"접수할 때 가장 많이 받는 질문입니다. 여기에 없는 질문은 <span style=\"white-space:nowrap\">{m['phone']}</span>로 물어보세요."
    doc.sub("접수할 때 가장 많이 받는 질문 네 가지입니다. 여기에 없는 질문은 전화로 물어보세요.", lead_faq)
    doc.resub(r'(<div class="faq faq--center" data-rv>)(.*?)(\n      </div>\n    </div>\n  </section>)',
              lambda mm: mm.group(1) + "\n" + faq_html(m["faq"][:4]) + mm.group(3))

    # 오시는 길 · 진료 시간
    doc.sub('<h2 class="tu-visit__h" data-rv>화·목 저녁 9시까지,<br>토요일은 오후 1시까지</h2>',
            f'<h2 class="tu-visit__h" data-rv>{m["visit_h1"]}</h2>')
    doc.resub(r'data-hours="[^"]*"', lambda _m: f'data-hours="{m["hs"]["todayAttr"]}"')
    visit_p = f"{m['address']}."
    if m["parking_note"]:
        visit_p += f" {m['parking_note']}."
    doc.sub("경기 하남시 풍산중앙로 00, 2층. 하남풍산역 2번 출구에서 도보 6분이고, 건물 뒤편에 4대까지 주차할 수 있습니다. 진료 종료 30분 전까지 접수합니다.",
            visit_p + " 접수는 진료 종료 30분 전까지입니다.")
    note = " · ".join(x for x in (f"점심시간 {h['lunch']}" if h["lunch"] else "", f"{h['closed']}은 휴진입니다" if h["closed"] else "") if x)
    doc.sub('<p class="tu-visit__note">점심시간 13:00–14:00 · 일요일과 공휴일은 휴진입니다.</p>',
            f'<p class="tu-visit__note">{note}.</p>')
    doc.resub(r'(<tbody data-hours-table>)(.*?)(\n          </tbody>)',
              lambda mm: mm.group(1) + "\n" + hours_rows(h) + mm.group(3))
    doc.sub("하남 풍산동에서 2013년부터 진료하고 있습니다. 구강악안면외과·교정과·보존과 전문의 세 명이 진료합니다.",
            f"{m['area']}에서 {m['owner'] or '대표원장'} 대표원장이 진료합니다. {first_sentence(m['service'])}")


def page_about(doc: Doc, m: dict) -> None:
    set_meta(doc, f"{m['area']} 치과 | {m['name']} — 병원 소개",
             f"{m['name']} 소개. {m['target']} {first_sentence(m['service'])} 주소 {m['address']}, 전화 {m['phone']}.")
    doc.sub("2013년 개원,<br>원장 3인이 진료합니다", f"{m['owner'] or '대표원장'} 대표원장이<br>{m['area']}에서 진료합니다")
    doc.sub("하남 풍산동에서 2013년에 문을 열었습니다. 구강악안면외과·교정과·보존과 전문의 세 명이 진료하고, 하루 예약은 20명 안쪽으로 받습니다.",
            f"{m['target']} {m['scope']}".strip())
    doc.sub("“오늘 안 하셔도 됩니다.”<br>진료실에서 자주 하는 말입니다.", f"“{m['memorable'] or m['diff']}”")
    doc.sub("<p>치과에 오시는 분들이 가장 많이 물으시는 것은 얼마인지, 몇 번 와야 하는지입니다. 그 이야기를 먼저 하는 편이 낫다고 생각해 개원 때부터 촬영과 설명을 먼저 해 왔습니다.</p>",
            f"<p>{m['problem']}</p>")
    doc.sub('<p style="margin-top:16px">촬영한 화면을 함께 보면서 지금 상태를 설명하고, 오늘 할 치료와 지켜볼 치아를 종이에 적어 드립니다. 치료를 미루고 돌아가셔도 그 기록은 남습니다.</p>',
            f'<p style="margin-top:16px">{m["change"]}</p>')
    doc.sub('<p style="margin-top:16px">다음에 오셨을 때는 그 기록을 보면서 이어서 이야기합니다. 6개월 전에 무엇을 봤고 무엇을 미뤘는지 그 자리에서 확인하실 수 있습니다.</p>',
            f'<p style="margin-top:16px">{m["process"]}</p>')

    # 하는 일 — 온보딩에서 확인된 운영 방식만
    doc.sub("<b>촬영 먼저</b>구강 검사와 파노라마 촬영을 먼저 하고, 화면을 띄워 놓고 설명드립니다.",
            f"<b>설명 먼저</b>{m['diff']}")
    doc.sub("<b>급한 것과 미룰 것 구분</b>오늘 할 치료와 6개월 뒤에 볼 치아를 나눠 적어 드립니다. 통증만 줄이고 돌아가시는 날도 있습니다.",
            f"<b>치료 범위 구분</b>{m['change']}")
    doc.sub("<b>진료비 먼저 안내</b>치료를 시작하기 전에 횟수와 금액을 적어 드립니다. 중간에 늘어나면 그 자리에서 말씀드립니다.",
            f"<b>진료비 먼저 안내</b>{m['pricing']}")
    doc.sub("<b>경과 확인</b>발치·임플란트처럼 손이 들어가는 치료는 다음 날 전화로 붓기와 통증을 확인합니다.",
            f"<b>진료 순서</b>{m['process']}")
    doc.sub("<b>“이번 달만” 할인</b>기간을 정해 압박하는 할인은 하지 않습니다. 진료비는 홈페이지와 접수대에 같은 금액으로 적습니다.",
            f"<b>안내하는 범위</b>{m['policies']}")
    doc.sub("예약제로<br>진료합니다", "예약한 시간에<br>진료합니다")
    doc.sub("예약을 시간 단위로 받고, 하루 예약은 20명 안쪽으로 잡습니다. 기다리다 지쳐 돌아가는 일을 줄이려고 진료실 세 개를 원장 셋이 나눠 씁니다.",
            f"{m['policies']} 예약 없이 오시면 대기 시간이 길어질 수 있습니다.")
    doc.sub('<h2 style="margin-top:18px" data-rv>검진은 30분,<br>치료 없이 끝나도 됩니다</h2>',
            f'<h2 style="margin-top:18px" data-rv>{split_two_lines(m["cta_short"] + " 전에 확인하실 것", 16)}</h2>')
    doc.sub("촬영과 설명, 다음 계획을 적어 드리는 것까지가 첫 방문입니다. 그 자리에서 치료를 시작하지 않으셔도 됩니다.",
            f"{m['process']}")
    doc.sub("전화가 가장 빠릅니다. 온라인 신청은 다음 진료일 안내까지 문자로 회신드립니다.",
            f'<span style="white-space:nowrap">전화 {m["phone"]}</span>로 문의하시면 가장 빠릅니다. '
            "신청서를 남겨 주시면 다음 진료일 안내까지 문자로 회신드립니다.")
    doc.resub(r'<a class="btn btn--wide" href="contact.html#booking">.*?</a>',
              lambda _m: f'<a class="btn btn--wide" href="contact.html#booking">{m["cta_long"]} <span class="btn__a" aria-hidden="true">→</span></a>')
    # 연혁 — 확인되지 않은 개원 연도를 쓰지 않는다
    doc.sub("2013년부터<br>지금까지", f"{m['area']}<br>진료 안내")
    doc.sub("같은 자리에서 13년입니다. 대표원장은 개원 때부터 같은 자리에서 진료하고 있습니다.",
            f"{m['owner'] or '대표원장'} 대표원장이 {m['area']}에서 진료합니다. 개원 연도와 의료진 합류 시점은 확인 후 반영합니다.")
    doc.resub(r'(<ul class="mile">)(.*?)(\n        </ul>)',
              lambda mm: mm.group(1) + "\n" + "\n".join(
                  f'          <li data-rv><time>{k}</time><p>{v}</p></li>'
                  for k, v in [
                      ("진료 시간", f"{m['hs']['weekday']}" + (f", {m['hs']['night']}" if m["hs"]["night"] else "") + (f", {m['hs']['sat']}" if m["hs"]["sat"] else "")),
                      ("점심", m["hours"]["lunch"] or "확인 필요"),
                      ("휴진", f"{m['hours']['closed']} 휴진" if m["hours"]["closed"] else "확인 필요"),
                      ("주차", m["parking_note"] or "확인 필요"),
                      ("진료 지역", m["scope"] or m["area"]),
                  ]) + mm.group(3))
    doc.sub("<h3>예약 문의</h3>", "<h3>진료 문의</h3>")


def page_treatments(doc: Doc, m: dict) -> None:
    set_meta(doc, f"진료 안내 | {m['name']} — {m['area']} 치과",
             f"{m['name']} 진료 안내. {m['service']} 진료 순서와 비급여 진료비를 미리 확인하실 수 있습니다.")
    # '진료 과정 보기'가 걸리는 자리 — 섹션에 id 를 붙인다(예전에는 진료비 표와 묶여 있었다)
    doc.sub('<section class="sec sec--ink sec--line">\n    <div class="shell" data-scene data-stagger="70">',
            '<section class="sec sec--ink sec--line" id="process">\n    <div class="shell" data-scene data-stagger="70">')
    doc.sub("검진·예방, 충치·신경, 임플란트·보철, 교정 네 분야로 나눠 안내합니다. 촬영과 검사로 지금 상태를 확인한 뒤 치료 방법을 정합니다. 가까운 분야부터 보시면 됩니다.",
            f"{m['service']} 촬영과 검사로 지금 상태를 확인한 뒤 치료 방법을 정합니다. 가까운 분야부터 보시면 됩니다.")
    doc.sub("첫 방문은 대개 30분입니다. 촬영과 설명에 20분, 결정에 10분을 씁니다.",
            f"진료는 {m['process']} 순서로 진행됩니다.")
    doc.sub("건강보험이 적용되지 않는 항목입니다. 재료와 범위에 따라 달라지므로 범위로 적었습니다.",
            m["pricing"] or "건강보험이 적용되지 않는 항목입니다. 재료와 범위에 따라 달라지므로 범위로 적었습니다.")
    doc.sub("<h2 style=\"margin-top:18px\" data-rv>어디가 아픈지만<br>알려주셔도 됩니다</h2>",
            f'<h2 style="margin-top:18px" data-rv>{split_two_lines(m["cta_short"] + " 전에 알려주실 것", 14)}</h2>')
    doc.sub("접수할 때 증상을 듣고 필요한 검사부터 안내합니다. 진료과를 미리 고르지 않으셔도 됩니다.",
            f"{m['process']} 순서로 진행되며, 접수할 때 증상을 듣고 필요한 검사부터 안내합니다.")
    doc.sub("2013년 정원치과의원 개원 · 2026년 현재 대표원장<br>임플란트 식립 및 발치 담당",
            f"{m['name']} 대표원장", required=False)


def page_doctors(doc: Doc, m: dict) -> None:
    set_meta(doc, f"의료진 | {m['name']} — {m['area']} 치과",
             f"{m['name']} 의료진. {m['owner'] or '대표원장'} 대표원장이 진료합니다. {m['diff']}")
    doc.sub("원장 3인의<br>약력과 진료 분야", f"{m['owner'] or '대표원장'} 대표원장의<br>진료 분야")
    doc.sub("구강악안면외과·교정과·보존과 전문의 세 명이 진료합니다. 임플란트와 교정처럼 오래 걸리는 치료는 담당 원장이 바뀌지 않습니다. 바뀌어야 하는 경우에는 미리 말씀드립니다.",
            f"{m['owner'] or '대표원장'} 대표원장이 진료합니다. {m['diff']}")
    doc.sub("구강악안면외과 전문의 · 임플란트·발치", f"{m['dept']} · {m['service'].split(',')[0]}")
    doc.sub("“수술 전에 뼈 상태와 잇몸부터 확인합니다. 임플란트가 필요 없는 경우에는 브릿지나 틀니를 먼저 안내드립니다.”",
            f"“{first_sentence(m['diff'])}”" if m["diff"] else "")
    doc.sub('          <li><span>전문의</span><div>구강악안면외과 전문의 (보건복지부)</div></li>\n', "")
    doc.sub('          <li><span>학력</span><div>서울대학교 치과대학 졸업 · 동 대학원 구강악안면외과 석사</div></li>\n', "")
    doc.sub("<li><span>경력</span><div>2013년 정원치과의원 개원 · 2026년 현재 대표원장<br>임플란트 식립 및 발치 담당</div></li>",
            f"<li><span>경력</span><div>{m['name']} 대표원장 · {m['area']}</div></li>")
    doc.sub("<li><span>담당</span><div>임플란트, 매복 사랑니 발치, 뼈이식, 잇몸 수술</div></li>",
            f"<li><span>담당</span><div>{m['service']}</div></li>")
    # 두 번째·세 번째 원장 카드는 온보딩에 없으므로 삭제
    doc.resub(r"\n  <!-- 이서현 -->.*?(?=\n  <!-- 역할 분담 -->)", lambda _m: "")
    doc.sub("검진은 세 명이 돌아가며 보고, 전문 치료는 해당 원장이 맡습니다. 담당이 바뀌는 경우에는 다음 예약 때 미리 말씀드립니다.",
            f"{m['owner'] or '대표원장'} 대표원장이 진료 항목을 나눠서 봅니다. {m['process']} 순서로 진행합니다.")
    doc.resub(r'(<caption>).*?(</caption>\s*<thead>.*?</thead>\s*<tbody>)(.*?)(\s*</tbody>)',
              lambda mm: (
                  mm.group(1) + "진료 전에 확인한 뒤 대표원장이 진료합니다." + mm.group(2)
                  + "\n" + "\n".join(
                      f'            <tr><th scope="row">{k}</th><td>{m["owner"] or "대표원장"}</td><td>{note}</td></tr>'
                      for k, note in [
                          ("검진·스케일링", "정기검진에서 상태를 확인합니다."),
                          ("충치·신경치료", "크라운까지 같은 원장이 봅니다."),
                          ("임플란트·발치", "수술과 경과 확인을 함께 맡습니다."),
                          ("교정", "검사·장치·유지까지 맡습니다."),
                      ])
                  + mm.group(4)
              ))
    doc.sub("<h3>예약 문의</h3>", "<h3>진료 문의</h3>")


def page_contact(doc: Doc, m: dict) -> None:
    set_meta(doc, f"오시는 길·예약 | {m['name']} — {m['address']}",
             f"{m['name']} 오시는 길과 예약. {m['address']}. "
             + (f"{m['parking_note']}. " if m['parking_note'] else "")
             + f"{m['hs']['weekday']}" + (f", {m['hs']['sat']}" if m['hs']['sat'] else "") + ".")
    lead = f"주소는 {m['address']}입니다."
    if m["parking_note"]:
        lead += f" {m['parking_note']}."
    lead += (f' 급한 통증은 <span style="white-space:nowrap">전화({m["phone"]})</span>가 더 빠르고, '
             f'그 외에는 아래 신청서를 남겨 주시면 다음 진료일 안내까지 문자로 회신드립니다.')
    doc.sub("하남풍산역 2번 출구에서 도보 6분, 건물 2층입니다. 급한 통증은 전화가 더 빠르고, 그 외에는 아래 신청서를 남겨 주시면 다음 진료일 안내까지 문자로 회신드립니다.",
            lead)
    doc.sub('<div class="rows__a"><b>방문</b>경기 하남시 풍산중앙로 00, 2층 · 하남풍산역 2번 출구 도보 6분</div>',
            f'<div class="rows__a"><b>방문</b>{m["address"]}' + (f" · {m['parking_note']}" if m["parking_note"] else "") + "</div>")
    # 전화 줄 — 야간진료가 없으면 쉼표만 남지 않게 시간 묶음을 통째로 다시 쓴다
    phone_hours = m["hs"]["weekday"]
    if m["hs"]["night"]:
        phone_hours += f", {m['hs']['night']}"
    if m["hs"]["sat"]:
        phone_hours += f", {m['hs']['sat']}"
    doc.sub('<span data-clinic="hours.weekday">월·수·금 09:30–18:30</span>, <span data-clinic="hours.night">화·목 09:30–21:00</span>',
            f'<span>{phone_hours}</span>', required=False)
    doc.resub(r'(<div class="faq" data-rv>)(.*?)(\n      </div>\n    </div>\n  </section>)',
              lambda mm: mm.group(1) + "\n" + faq_html(m["faq"][:5]) + mm.group(3))
    doc.sub("하남풍산역 2번 출구에서<br>도보 6분", f"{m['address'].split(',')[0]}<br>{m['building'] or '오시는 길'}")
    doc.sub("건물 2층입니다. 1층 약국 옆 계단과 엘리베이터를 이용하세요. 주소는 경기 하남시 풍산중앙로 00, 2층입니다.",
            f"주소는 {m['address']}입니다." + (f" {m['parking_note']}." if m["parking_note"] else ""))
    # 약도: 다른 동네 지도를 그려 두지 않는다 → 주소 안내 카드로 교체
    doc.resub(r'          <div class="map">.*?\n          </div>\n          <div class="map__legend">.*?\n          </div>',
              lambda _m: (
                  '          <div class="map" style="display:flex;align-items:center;justify-content:center;'
                  'background:var(--paper);border:1px solid var(--line-2);min-height:320px;padding:28px;text-align:center">\n'
                  f'            <p style="margin:0;font-size:15px;line-height:1.8;color:var(--ink)"><b style="font-weight:600">{m["address"]}</b><br>'
                  f'<span style="color:var(--muted);font-size:13px">약도·지도는 제작 단계에서 주소로 다시 그립니다.</span></p>\n'
                  '          </div>\n'
                  '          <div class="map__legend">\n'
                  f'            <span><i></i>{m["name"]}</span>\n'
                  '          </div>'
              ))
    doc.sub("약도는 위치를 설명하기 위한 그림입니다. 실제 도로와 다를 수 있습니다. 정확한 길은 지도 앱에서 “정원치과의원”으로 검색해 주세요.",
            f"정확한 길은 지도 앱에서 “{m['name']}”으로 검색해 주세요.")
    doc.resub(r'<dd><b>경기 하남시 풍산중앙로 00, 2층</b><br>.*?</dd>',
              lambda _m: f"<dd><b>{m['address']}</b></dd>")
    doc.sub("<dd>점심 13:00–14:00<br>일·공휴일 휴진</dd>",
            f"<dd>점심 {m['hours']['lunch'] or '확인 필요'}<br>{m['hours']['closed']} 휴진</dd>")
    doc.sub("<dd>건물 뒤편 4대<br>진료 시 1시간 무료</dd>", f"<dd>{m['parking_note'] or '확인 필요'}</dd>")
    doc.resub(r'            <div>\n              <dt>대중교통</dt>\n              <dd>.*?</dd>\n            </div>\n',
              lambda _m: "")
    doc.sub("건물 1층 입구. 약국 옆 엘리베이터로 2층에 오시면 됩니다.",
            f"{m['address']}로 오시면 됩니다.")
    doc.sub("<h2 style=\"margin-top:18px\" data-rv>어떤 진료로<br>오시나요?</h2>",
            f'<h2 style="margin-top:18px" data-rv>{split_two_lines(m["cta_short"] + " 전에 알려주실 것", 14)}</h2>')
    doc.sub("네 가지 중 하나만 고르시면 됩니다. 정확하지 않아도 괜찮습니다. 접수할 때 다시 확인합니다.",
            f"진료 과목 중 하나만 고르시면 됩니다. 정확하지 않아도 괜찮습니다. 접수할 때 다시 확인합니다.")
    doc.sub("응급 상황(얼굴이 붓고 열이 나는 경우, 출혈이 멈추지 않는 경우)은 119 또는 가까운 응급실을 먼저 이용해 주세요.",
            f"응급 상황(얼굴이 붓고 열이 나는 경우, 출혈이 멈추지 않는 경우)은 119 또는 가까운 응급실을 먼저 이용해 주세요. 예약 문의는 {m['phone']}로 받습니다.")


def rebuild_popup(out: Path, m: dict) -> None:
    path = out / "assets" / "popup.js"
    text = path.read_text(encoding="utf-8")
    hs = m["hs"]
    slides = [
        {
            "tab": "진료 시간", "chip": "진료 시간 안내", "img": "assets/img/room.jpg",
            "alt": "진료실 내부",
            "title": (f"{hs['weekday'].split(' ')[0]} {hs['weekday'].split(' ')[1]}," if hs["weekday"] else "") + (f"<br>토요일 {hs['sat'].split(' ')[-1]}까지" if hs["sat"] else ""),
            "desc": (f"점심시간은 {m['hours']['lunch']}입니다. " if m["hours"]["lunch"] else "") + (f"{m['hours']['closed']}은 휴진입니다." if m["hours"]["closed"] else ""),
        },
        {
            "tab": "주차", "chip": "주차 안내", "img": "assets/img/exterior.jpg",
            "alt": "건물 입구",
            "title": f"주차 {m['parking_label'] or '확인 필요'}",
            "desc": m["parking_note"] or "주차 안내는 확인 후 반영합니다.",
        },
        {
            "tab": "오시는 길", "chip": m["area"], "img": "assets/img/scene-consult.jpg",
            "alt": "상담실에서 설명하는 모습",
            "title": f"{m['area']}<br>{m['building'] or ''}".strip("<br>"),
            "desc": f"주소는 {m['address']}입니다.",
        },
        {
            "tab": "진료 순서", "chip": "진료 안내", "img": "assets/img/scene-diagnose.jpg",
            "alt": "검사 화면을 확인하는 모습",
            "title": "접수부터 정기검진까지<br>순서대로 안내합니다",
            "desc": m["process"] or m["service"],
        },
    ]
    body = "const POPUP_SLIDES = " + json.dumps(slides, ensure_ascii=False, indent=2) + ";"
    text, n = re.subn(r"const POPUP_SLIDES = \[.*?\n\];", lambda _m: body, text, flags=re.S)
    assert n == 1, "POPUP_SLIDES 를 찾지 못했습니다"
    text = text.replace("'정원치과의원 공지'", f"'{m['name']} 공지'").replace("정원치과 템플릿", f"{m['brand']} 템플릿")
    path.write_text(text, encoding="utf-8")


# ─────────────────── 안별 레이아웃 뼈대 (B·C 전용 마크업) ───────────────────
# A안은 티유치과 원본 뼈대(전면 사진 히어로 + 가로 카드 레일)를 그대로 씁니다.
# B·C는 같은 온보딩 값으로 **첫 화면 구조부터 다른 마크업**을 씁니다.
#   B — 스플릿 히어로(좌 문구·우 사진 프레임) · 2×2 진료 카드 · 수치 스트립 · 3열 정보 카드
#   C — 가운데 정렬 에디토리얼 히어로 · 아치 사진 · 매거진 카드 · 쌓인 이야기 카드

PHEAD_PHOTOS = {
    "about.html": ("assets/img/scene-consult.jpg", "밝은 상담실에서 환자와 마주 않은 원장", 1400, 933),
    "treatments.html": ("assets/img/ct.jpg", "파노라마 촬영 화면을 가리키며 설명하는 모습", 1000, 1250),
    "doctors.html": ("assets/img/consult.jpg", "모니터의 촬영 사진을 함께 보는 원장과 환자", 1400, 1050),
    "contact.html": ("assets/img/room.jpg", "큰 창과 나무 수납장이 있는 진료실", 1400, 1050),
    "index.html": ("assets/img/consult.jpg", "상담실에서 촬영 사진을 함께 보는 모습", 1400, 1050),
}


def _service_keywords(m: dict, n: int = 3) -> list[str]:
    """첫 화면에 세울 진료 키워드 — 온보딩 service 답변에서 앞의 3개만."""
    raw = re.sub(r"(을|를)\s*진료합니다\.?$", "", clean(m.get("service"))).strip(" .。")
    parts = [p.strip(" .。") for p in re.split(r"[,/]", raw) if p.strip(" .。")]
    if len(parts) < n:
        parts = [p.strip(" .。") for p in re.split(r",|·|/", raw) if p.strip(" .。")]
    out = []
    for p in parts:
        p = re.sub(r"\s*\([^)]*\)", "", p).strip()
        if not p or len(p) > 18:
            continue
        out.append(p)
        if len(out) == n:
            break
    return out or ["정밀 진단", "1:1 상담", "예약제 진료"]


def _hours_line(m: dict) -> str:
    hs = m["hs"]
    return " · ".join(x for x in (hs["weekday"], hs["night"], hs["sat"]) if x)


def _phead_parts(text: str) -> tuple[str, str, str, str] | None:
    """템플릿 .phead 블록에서 (전체 블록, crumb, h1 안쪽, lead 안쪽)을 꺼닅다."""
    found = re.search(r'  <div class="phead">.*?\n  </div>\n', text, flags=re.S)
    if not found:
        return None
    block = found.group(0)
    crumb = re.search(r'<nav class="crumb".*?</nav>', block, flags=re.S)
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", block, flags=re.S)
    lead = re.search(r'<p class="lead"[^>]*>(.*?)</p>', block, flags=re.S)
    if not (crumb and h1):
        return None
    return block, crumb.group(0), h1.group(1), (lead.group(1) if lead else "")


def _b_hero(m: dict) -> str:
    keys = "\n".join(
        f'          <li><b>0{i + 1}</b><span>{esc(k)}</span></li>' for i, k in enumerate(_service_keywords(m))
    )
    lead = first_sentence(m["change"] or m["diff"] or m["service"])
    # B안 H1 = 진료 철학 한 줄(후기 인용이 아니라 '무엇을 어떻게 보는지') — 짧게 세워 2줄 안에 들어가게
    head = (consult_hero_line(m["industry"], m["name"], m["diff"], m["change"],
                             m["memorable"], m["service"])
            or first_sentence(m["diff"] or m["change"] or m["service"]))
    src, alt, w, h = PHEAD_PHOTOS["index.html"]
    return f'''  <section class="b-hero">
    <div class="b-hero__pin">
      <div class="b-hero__in">
        <div class="b-hero__copy">
          <p class="b-badge">{esc(m["area_meta"])}</p>
          <h1 class="b-hero__h1">{_mask_lines(split_two_lines(head, 22), "b-line")}</h1>
          <p class="b-hero__lead">{esc(lead)}</p>
          <ul class="b-keys">
{keys}
          </ul>
          <p class="b-hero__hours"><b>진료 시간</b> <span>{esc(_hours_line(m))}</span></p>
          <div class="b-hero__cta">
            <a class="pill" href="contact.html#booking">{esc(m["cta_short"])} <span aria-hidden="true">→</span></a>
            <a class="b-hero__ghost" href="treatments.html">진료 안내 보기</a>
          </div>
        </div>
        <div class="b-hero__figwrap">
          <figure class="b-hero__fig">
            <img src="{src}" alt="{alt}" width="{w}" height="{h}" fetchpriority="high" decoding="async">
          </figure>
          <p class="b-hero__note">상담 자리에서 치료 계획과 비용을 함께 확인합니다.</p>
        </div>
      </div>
    </div>
  </section>'''


def _b_band(m: dict) -> str:
    hs, hh = m["hs"], m["hours"]
    nums = [("진료 시간", hs["weekday"] or "확인 필요")]
    if hs["night"]:
        nums.append(("야간진료", hs["night"]))
    else:
        nums.append(("휴진일", f"{hh['closed']} 휴진" if hh["closed"] else "확인 필요"))
    nums.append(("토요일", hs["sat"] or "확인 필요"))
    nums.append(("주차", m["parking_label"] or "확인 필요"))
    cells = "\n".join(f"        <div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in nums)
    head = first_sentence(m["partial_services"] or m["service"])
    body = m["diff"] or m["change"] or m["service"]
    return f'''  <section class="tu-band b-band" aria-labelledby="tu-band-title">
    <div class="b-band__in">
      <div>
        <p class="b-band__kicker">진료 안내</p>
        <h2 class="b-band__h" id="tu-band-title">{esc(head)}</h2>
        <p class="b-band__p">{esc(body)}</p>
      </div>
      <dl class="b-nums">
{cells}
      </dl>
    </div>
  </section>'''


def _c_hero(m: dict) -> str:
    lead = first_sentence(m["change"] or m["diff"] or m["service"])
    # C안 H1 = 환자 목소리(후기)를 매거진 헤드라인처럼 세운다 — 따옴표로 인용임을 밝힌다
    head = m["memorable"] or m["hero_line"]
    head = f"“{head}”" if not head.startswith(("“", '"')) else head
    src, alt, w, h = "assets/img/scene-consult.jpg", "밝은 상담실에서 환자와 마주 않은 원장", 1400, 933
    return f'''  <section class="c-hero">
    <div class="c-hero__in">
      <p class="c-hero__eyebrow">{esc(m["area_meta"])}</p>
      <h1 class="c-hero__h1">{_mask_lines("<br>".join(split_lines(head, 3)), "c-line")}</h1>
      <p class="c-hero__lead">{esc(lead)}</p>
      <div class="c-hero__cta">
        <a class="pill" href="contact.html#booking">{esc(m["cta_short"])} <span aria-hidden="true">→</span></a>
      </div>
      <figure class="c-hero__fig">
        <img src="{src}" alt="{alt}" width="{w}" height="{h}" fetchpriority="high" decoding="async">
        <figcaption class="c-hero__cap">상담 자리에서 촬영 사진과 치료 계획을 함께 봅니다.</figcaption>
      </figure>
    </div>
  </section>'''


def _c_band(m: dict) -> str:
    head = first_sentence(m["partial_services"] or m["service"])
    body = m["diff"] or m["change"] or m["service"]
    meta = " · ".join(x for x in (
        (f"주차 {m['parking_label']}" if m["parking_label"] else ""),
        (m["scope"].split(",")[0] if m["scope"] else ""),
        m["area"],
    ) if x)
    return f'''  <section class="tu-band c-band" aria-labelledby="tu-band-title">
    <div class="c-band__in">
      <figure class="c-band__fig">
        <img src="assets/img/room.jpg" alt="큰 창과 나무 수납장이 있는 진료실" width="1400" height="1050" loading="lazy" decoding="async">
      </figure>
      <div>
        <p class="c-band__kicker">진료 이야기</p>
        <h2 class="c-band__h" id="tu-band-title">{esc(head)}</h2>
        <p class="c-band__p">{esc(body)}</p>
        <p class="c-band__meta">{esc(meta)}</p>
      </div>
    </div>
  </section>'''


def _b_phead(parts: tuple[str, str, str, str], m: dict, page: str) -> str:
    _, crumb, h1, lead = parts
    src, alt, w, h = PHEAD_PHOTOS.get(page, PHEAD_PHOTOS["about.html"])
    return f'''  <div class="b-phead">
    <div class="shell b-phead__in">
      <div class="b-phead__copy">
        {crumb}
        <h1 class="b-phead__h1">{h1}</h1>
        <p class="b-phead__lead">{lead}</p>
      </div>
      <figure class="b-phead__fig">
        <img src="{src}" alt="{alt}" width="{w}" height="{h}" loading="lazy" decoding="async">
      </figure>
    </div>
  </div>
'''


def _c_phead(parts: tuple[str, str, str, str], m: dict, page: str) -> str:
    _, crumb, h1, lead = parts
    src, alt, w, h = PHEAD_PHOTOS.get(page, PHEAD_PHOTOS["about.html"])
    return f'''  <div class="c-phead">
    <div class="shell c-phead__in">
      {crumb}
      <h1 class="c-phead__h1">{h1}</h1>
      <p class="c-phead__lead">{lead}</p>
      <figure class="c-phead__fig">
        <img src="{src}" alt="{alt}" width="{w}" height="{h}" loading="lazy" decoding="async">
      </figure>
    </div>
  </div>
'''


def _layout_a(doc: Doc, m: dict, page: str) -> None:
    """A안 — 뼈대는 템플릿 그대로 두고 첫 화면만 '미니멀 리빌'로 손질한다.
    헤어라인 한 줄을 문구 위에 두고, 상담 문구를 줄 단위 마스크로 나눈다.
    (등장은 assets/js/hero-stage.js 가 맡고, 여기서는 마크업만 준비한다.)"""
    text = doc.text
    if page == "index.html":
        text = text.replace(
            '<h1 class="tu-hero__line">',
            '<span class="a-rule" aria-hidden="true"></span>\n          <h1 class="tu-hero__line">',
            1,
        )
        text = re.sub(
            r'<h1 class="tu-hero__line">(.*?)</h1>',
            lambda mo: f'<h1 class="tu-hero__line">{_mask_lines(mo.group(1), "a-line")}</h1>',
            text, count=1, flags=re.S,
        )
    text = text.replace("<body>", '<body data-hero-stage="minimal">', 1)
    doc.text = text


def _layout_b(doc: Doc, m: dict, page: str) -> None:
    text = doc.text
    if page == "index.html":
        text = re.sub(r'  <section class="tu-hero" data-hero>.*?</section>',
                      lambda _m: _b_hero(m), text, count=1, flags=re.S)
        text = re.sub(r'  <section class="tu-band" aria-labelledby="tu-band-title">.*?</section>',
                      lambda _m: _b_band(m), text, count=1, flags=re.S)
        text = text.replace('<section class="tu-serv" id="services" data-scene>',
                            '<section class="tu-serv b-svc" id="services">', 1)
        text = text.replace('<div class="shell tu-serv__head">',
                            '<div class="shell b-svc__head">', 1)
        text = text.replace('<p class="tu-kicker" data-rv>진료 안내</p>',
                            '<p class="b-sec__kicker" data-rv>TREATMENTS</p>', 1)
        text = text.replace('<h2 class="tu-big" data-rv>Dental Services</h2>',
                            '<h2 class="b-h2" data-rv>진료는 이렇게 진행됩니다</h2>', 1)
        text = text.replace('<div class="tu-serv__rail" id="servrail" tabindex="0"'
                            ' aria-label="진료 안내 카드 — 좌우로 넘겨 보세요">',
                            '<div class="b-svc__grid">', 1)
        text = re.sub(r'    <div class="tu-serv__ctrl">.*?\n    </div>\n', "", text, count=1, flags=re.S)
        text = text.replace('<section class="tu-stories" data-scene>',
                            '<section class="tu-stories b-stories">', 1)
        text = text.replace('<p class="tu-kicker" data-rv>진단 기록</p>',
                            '<p class="b-sec__kicker" data-rv>RECORDS</p>', 1)
        text = text.replace('<h2 class="tu-big" data-rv>Clinic Stories</h2>',
                            '<h2 class="b-h2" data-rv>진단 기록과 진료진</h2>', 1)
        text = text.replace('<div class="shell tu-stories__head">',
                            '<div class="shell b-info__head">', 1)
        text = text.replace('<div class="tu-stories__rail">', '<div class="b-info">', 1)
        text = text.replace('<section class="tu-visit" id="book" data-scene>',
                            '<section class="tu-visit b-visit" id="book">', 1)
    else:
        parts = _phead_parts(text)
        if parts:
            text = text.replace(parts[0], _b_phead(parts, m, page), 1)
        else:
            warn(f"B안 {page}: .phead 블록을 찾지 못해 새 머리로 바꾸지 못했습니다")
    text = text.replace("<body>", '<body class="concept-b" data-hero-stage="shrink">', 1)
    doc.text = text


def _layout_c(doc: Doc, m: dict, page: str) -> None:
    text = doc.text
    if page == "index.html":
        text = re.sub(r'  <section class="tu-hero" data-hero>.*?</section>',
                      lambda _m: _c_hero(m), text, count=1, flags=re.S)
        text = re.sub(r'  <section class="tu-band" aria-labelledby="tu-band-title">.*?</section>',
                      lambda _m: _c_band(m), text, count=1, flags=re.S)
        text = text.replace('<section class="tu-serv" id="services" data-scene>',
                            '<section class="tu-serv c-svc" id="services">', 1)
        text = text.replace('<div class="shell tu-serv__head">',
                            '<div class="shell c-svc__head">', 1)
        text = text.replace('<div class="tu-serv__rail" id="servrail" tabindex="0"'
                            ' aria-label="진료 안내 카드 — 좌우로 넘겨 보세요">',
                            '<div class="c-svc__grid">', 1)
        text = re.sub(r'    <div class="tu-serv__ctrl">.*?\n    </div>\n', "", text, count=1, flags=re.S)
        text = text.replace('<section class="tu-stories" data-scene>',
                            '<section class="tu-stories c-stories">', 1)
        text = text.replace('<div class="shell tu-stories__head">',
                            '<div class="shell c-stories__head">', 1)
        text = text.replace('<div class="tu-stories__rail">', '<div class="c-story-list">', 1)
        text = text.replace('<section class="tu-visit" id="book" data-scene>',
                            '<section class="tu-visit c-visit" id="book">', 1)
    else:
        parts = _phead_parts(text)
        if parts:
            text = text.replace(parts[0], _c_phead(parts, m, page), 1)
        else:
            warn(f"C안 {page}: .phead 블록을 찾지 못해 새 머리로 바꾸지 못했습니다")
    text = text.replace("<body>", '<body class="concept-c" data-hero-stage="typography">', 1)
    doc.text = text


def restructure(doc: Doc, m: dict) -> None:
    """A안은 뼈대를 그대로 두고 첫 화면 연출용 마크업만 준비하며, B·C는 페이지별 다른 뼈대로 다시 썼다."""
    key = (m.get("concept") or {}).get("key")
    page = doc.path.name
    if key == "a":
        _layout_a(doc, m, page)
    elif key == "b":
        _layout_b(doc, m, page)
    elif key == "c":
        _layout_c(doc, m, page)


def generate_site(template: Path, out: Path, m: dict) -> dict:
    """템플릿 복사 → 설정·색·모션·문구 적용 → 한 벌(5페이지) 완성."""
    start = len(warnings)
    concept = m.get("concept") or {}
    tag = f"[{concept.get('key', '').upper()}안 {concept.get('label', '')}] " if concept else ""
    print(f"\n{tag}모델: {m['name']} / 대표 {m['owner'] or '-'} / {m['name_en']}")
    print(f"{tag}시간: {m['hs']['weekday']} | night={m['hs']['night'] or '-'} | {m['hs']['sat'] or '-'} | 점심 {m['hours']['lunch'] or '-'}")
    print(f"{tag}색  : {m['palette']['accent']} ({m['palette_reason']})")

    copy_template(template, out)
    write_clinic_config(out, m)
    colored = patch_colors(out, m)
    append_contrast_fix(out, m)
    append_coming_css(out)
    motion = patch_motion(out, m)
    rebuild_popup(out, m)

    builders = {
        "index.html": page_index,
        "about.html": page_about,
        "treatments.html": page_treatments,
        "doctors.html": page_doctors,
        "contact.html": page_contact,
    }
    pages = {}
    for page in PAGES:
        path = out / page
        doc = Doc(path, path.read_text(encoding="utf-8"))
        builders[page](doc, m)   # 페이지 고유 문구를 먼저(원문 그대로 있을 때) 바꾼다
        common_tokens(doc, m)    # 그다음 병원명·전화번호 같은 공통 토큰
        restructure(doc, m)      # B·C는 마크업 뼈대까지 다시 세운다(A는 그대로)
        apply_cta(doc, m)        # primary_action 에 맞춰 모든 CTA 라벨·동작 통일
        apply_link_buttons(doc, m)  # 플로팅 예약·카카오 버튼의 내부 안내문 → 고객용 '준비 중' 안내
        doc.save()
        pages[page] = doc.count
        print(f"{tag}{page}: 치환 {doc.count}회")

    concept_css_path = write_concept_css(out, m)
    if concept_css_path:
        print(f"{tag}concept.css: {concept_css_path}")
    stage = write_hero_stage(out, m)
    if stage:
        print(f"{tag}hero-stage: {stage} ({concept.get('hero_stage')})")
    if m.get("demo"):
        print(f"{tag}데모 표시: {write_demo(out, m)}")
    print(f"{tag}모션: {motion}")

    return {
        "concept": {"key": concept.get("key"), "label": concept.get("label")} if concept else None,
        "hero_stage": concept.get("hero_stage"),
        "demo": bool(m.get("demo")),
        "out": str(out),
        "submission_id": dig(m["raw"], "meta", "submission_id"),
        "model": {k: m.get(k) for k in (
            "name", "brand", "dept", "name_en", "owner", "address", "area", "building", "phone",
            "action", "cta_short", "cta_long", "palette", "palette_reason", "hero_line", "area_meta",
            "visit_h1", "style_scores", "tones", "faq", "hero_word",
        )},
        "hours": {"week": m["hours"]["week"], "lunch": m["hours"]["lunch"],
                  "closed": m["hours"]["closed"],
                  "strings": {k: v for k, v in m["hs"].items()}},
        "concept_css": concept_css_path,
        "color_files": colored,
        "motion_patch": motion,
        "pages": pages,
        "warnings": warnings[start:],
    }


# ────────────────────────── 선택 허브 + 생성기 문서 ──────────────────────────
REPO_URL = "https://github.com/hansaeroy/hansaeroy.github.io"
LIVE_BASE = "https://hansaeroy.github.io/onboarding-3way-demo/"

HUB_CSS = """
:root{--ink:#1B2126;--body:#5C666E;--muted:#7A848B;--line:#E6EAED;--line2:#D5DBE0;
  --bg:#FFFFFF;--wash:#F7F8F9}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--body);
  font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;
  font-size:15px;line-height:1.75;letter-spacing:-.012em;word-break:keep-all;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
a{color:inherit;text-decoration:none}
img{display:block;max-width:100%}
.wrap{max-width:1180px;margin:0 auto;padding:clamp(32px,5vw,64px) clamp(20px,4vw,40px) 72px}
.top{border-bottom:1px solid var(--line);padding-bottom:clamp(22px,3vw,36px)}
.eyebrow{margin:0;font-size:11px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--muted)}
h1{margin:10px 0 0;font-size:clamp(24px,3.2vw,34px);font-weight:600;letter-spacing:-.04em;line-height:1.3;color:var(--ink)}
.sub{margin:14px 0 0;max-width:52em;font-size:15px;color:var(--body)}
.sub b{font-weight:600;color:var(--ink)}
.demo-line{margin:14px 0 0;padding:8px 12px;border-left:2px solid #2C3E50;background:var(--wash);font-size:12.5px;color:var(--body)}
.demo-line b{font-weight:600;color:var(--ink)}
.spec{display:flex;flex-wrap:wrap;margin:22px 0 0;padding:0;list-style:none;border-top:1px solid var(--line)}
.spec li{flex:1 1 160px;padding:14px 20px 0 0;font-size:13px;color:var(--ink)}
.spec b{display:block;margin-bottom:3px;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(20px,2.6vw,34px);margin:clamp(26px,3.6vw,44px) 0 0}
.card{display:flex;flex-direction:column;border-top:2px solid var(--sw,#1B2126);padding-top:14px;min-width:0}
.shot{display:block;overflow:hidden;border:1px solid var(--line);background:var(--wash);aspect-ratio:16/11}
.shot img{width:100%;height:100%;object-fit:cover;object-position:top center;transition:transform .5s ease}
.shot:hover img{transform:scale(1.015)}
.tag{margin:15px 0 0;font-size:11px;font-weight:600;letter-spacing:.2em;color:var(--sw,#2C3E50)}
.card h2{margin:5px 0 0;font-size:19px;font-weight:600;letter-spacing:-.03em;color:var(--ink)}
.one{margin:5px 0 0;font-size:13.5px;color:var(--muted)}
.pts{margin:15px 0 0;padding:0;list-style:none;border-top:1px solid var(--line)}
.pts li{position:relative;padding:8px 0 8px 13px;font-size:13px;line-height:1.7;border-bottom:1px solid var(--line)}
.pts li::before{content:"";position:absolute;left:0;top:16px;width:4px;height:4px;background:var(--sw,#2C3E50)}
.sw{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:6px 10px;margin:13px 0 0;
  font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}
.sw span{display:flex;align-items:center;gap:6px}
.sw i{width:14px;height:14px;flex:none;border:1px solid rgba(0,0,0,.07)}
.go{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:auto;padding-top:16px;font-size:13px}
.go b{font-weight:600;color:var(--ink)}
.go .pages{font-size:11px;color:var(--muted);text-align:right}
section{margin-top:clamp(40px,5.4vw,64px)}
h2.sec{margin:0;font-size:clamp(18px,2vw,22px);font-weight:600;letter-spacing:-.03em;color:var(--ink)}
.sec-lead{margin:10px 0 0;max-width:48em;font-size:13.5px;color:var(--muted)}
.tbl{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}
.tbl th,.tbl td{text-align:left;vertical-align:top;padding:12px 14px 12px 0;border-top:1px solid var(--line)}
.tbl thead th{padding-top:11px;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);border-top:1px solid var(--ink)}
.tbl tbody th{width:112px;font-weight:600;color:var(--ink)}
.tbl td{color:var(--body)}
.tbl td b{font-weight:600;color:var(--ink)}
.notes{margin-top:clamp(40px,5.4vw,64px);border-top:1px solid var(--ink);padding-top:22px}
.notes ol{margin:14px 0 0;padding-left:18px;font-size:13.5px}
.notes li{margin-top:7px}
.hint{margin:16px 0 0;font-size:12.5px;color:var(--muted)}
.hint code{font-size:12px;color:var(--ink)}
.ft{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 24px;margin-top:clamp(36px,4.6vw,56px);
  border-top:1px solid var(--line);padding-top:18px;font-size:11.5px;color:var(--muted)}
.ft a{color:var(--ink)}
@media (max-width:860px){
  .cards{grid-template-columns:1fr;gap:30px}
  .spec li{flex-basis:50%}
  .tbl tbody th{width:84px}
  .tbl{font-size:12.5px}
  .tbl th,.tbl td{padding-right:8px}
}
"""


def esc(text: str) -> str:
    return (str(text or "").replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def build_hub(out: Path, m: dict, concepts: list[dict], brief: dict) -> Path:
    """세 안을 한눈에 비교하고 클릭해 들어가는 허브 페이지."""
    cards = []
    for c in concepts:
        t = c["tokens"]
        pts = "".join(f"          <li>{esc(x)}</li>\n" for x in c["summary"])
        cards.append(
            f'      <article class="card" style="--sw:{t["accent"]}">\n'
            f'        <a class="shot" href="{c["key"]}/index.html" aria-label="{esc(c["name"])} 첫 화면 열기">'
            f'<img src="shots/hero-{c["key"]}.png" alt="{esc(c["name"])} 첫 화면" '
            f'width="1440" height="900" loading="lazy" decoding="async"></a>\n'
            f'        <p class="tag">{c["key"].upper()}안</p>\n'
            f'        <h2>{esc(c["label"])}</h2>\n'
            f'        <p class="one">{esc(c["tagline"])}</p>\n'
            f'        <ul class="pts">\n{pts}        </ul>\n'
            f'        <p class="sw"><span><i style="background:{t["accent"]}"></i>{t["accent"]}</span>'
            f'<span><i style="background:{t["paper"]}"></i>{t["paper"]}</span>'
            f'<span><i style="background:{t["bandbg"]}"></i>{t["bandbg"]}</span>'
            f'<span><i style="background:{t["ink"]}"></i>{t["ink"]}</span></p>\n'
            f'        <p class="go"><a href="{c["key"]}/index.html"><b>사이트 열기 →</b></a>'
            f'<span class="pages">홈 · 소개 · 진료 · 의료진 · 예약</span></p>\n'
            f'      </article>'
        )

    def mot(c):
        v = c["motion"]
        return f'리빌 {v["staggerMs"]}ms · 이동 {v["revealDistance"]}px · 스크롤 lerp {v["lerp"]}'

    rows = [
        ("첫 화면 구조",
         '전면 사진 한 장 + 가운데 문구·CTA (풀블리드)',
         '좌 문구 칼럼 / 우 사진 프레임 (스플릿)',
         '가운데 헤드라인 → 아치 사진 (매거진)'),
        ("첫 화면 연출", *[f'<b>{c["hero_stage_name"]}</b> — {c["hero_stage_note"]}' for c in concepts]),
        ("진료 섹션",
         '옆으로 넘기는 가로 카드 레일',
         '2×2 카드 그리드 + 수치·진료시간 스트립',
         '엇갈려 쌓인 둥근 매거진 카드'),
        ("하위 페이지 머리",
         '왼쪽 정렬 텍스트 머리',
         '좌 문구 · 우 사진의 나뉜 머리',
         '가운데 정렬 머리 + 아치 사진'),
        ("바탕 · 포인트", *[f'{c["tokens"]["paper"]} · <b>{c["tokens"]["accent"]}</b>' for c in concepts]),
        ("제목 글자",
         '고딕 400 · 자간 넓게, 큰 영문은 작고 성기게',
         '고딕 700 · 자간 좁게 · 대비 크게',
         '세리프 500 · 잡지 지면처럼'),
        ("움직임", *[mot(c) for c in concepts]),
        ("어울리는 병원", *[c["fit"] for c in concepts]),
        ("주의할 점", *[c["tradeoff"] for c in concepts]),
    ]
    body_rows = "".join(
        "          <tr><th scope=\"row\">" + esc(r[0]) + "</th>" + "".join(f"<td>{r[i + 1]}</td>" for i in range(3)) + "</tr>\n"
        for r in rows
    )

    hours = m["hs"]
    closed = m["hours"]["closed"]
    hours_txt = " / ".join(x for x in (hours["weekday"], hours["sat"], (closed + " 휴진") if closed else "") if x)
    spec = [
        ("업종", m["industry"].split("—")[0].strip() or m["dept"]),
        ("지역", m["area"]),
        ("진료시간", (hours["weekday"] or "확인 필요").replace("평일 ", "")),
        ("토요일", (hours["sat"] or "확인 필요").replace("토 ", "")),
        ("휴진", closed or "확인 필요"),
        ("주요 행동", m["action"]),
    ]
    spec_html = "".join(f"        <li><b>{esc(k)}</b>{esc(v)}</li>\n" for k, v in spec)

    page = f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(m['name'])} — 디자인 시안 3안 비교</title>
<meta name="description" content="{esc(m['name'])} 온보딩 답변으로 만든 디자인 시안 3안(A·B·C) 비교. 담긴 내용은 같고 첫 화면 구조·섹션 배치·색·글자·움직임이 다릅니다.">
<meta property="og:title" content="{esc(m['name'])} — 디자인 시안 3안 비교">
<meta property="og:description" content="A 에디토리얼 풀블리드 · B 스플릿 신뢰형 · C 웜 매거진">
<meta property="og:type" content="website">
{"""<meta name=\"robots\" content=\"noindex, nofollow\">""" if m.get("demo") else ""}
<link rel="icon" href="data:,">
<style>{HUB_CSS}</style>
</head>
<body>
<div class="wrap">

  <header class="top">
    <p class="eyebrow">온보딩 1건 → 시안 3안</p>
    {f'<p class="demo-line"><b>템플릿 데모 · 실제 예약 접수 없음</b> · 세 안의 예약 폼은 시연용이며 실제로 전송되지 않습니다.</p>' if m.get('demo') else ''}
    <h1>{esc(m['name'])}</h1>
    <p class="sub">온보딩 답변 하나로 만든 세 가지 디자인입니다.<br>
    <b>담긴 내용은 같고, 첫 화면 구조·섬션 배치부터 다릅니다.</b><br>
    마음에 드는 안을 고르시면 그 안으로 완성합니다.</p>
    <ul class="spec">
{spec_html}    </ul>
  </header>

  <main>
    <div class="cards">
{chr(10).join(cards)}
    </div>

    <section>
      <h2 class="sec">같은 입력, 다른 결정</h2>
      <p class="sec-lead">세 안 모두 5페이지(홈 · 병원 소개 · 진료 안내 · 의료진 · 오시는 길·예약)와 온보딩 답변이 같습니다. 다른 것은 레이아웃 뼈대입니다. 아래는 세 안이 갈리는 지점입니다.</p>
      <table class="tbl">
        <thead>
          <tr><th scope="col">구분</th>{"".join(f'<th scope="col">{esc(c["name"])}</th>' for c in concepts)}</tr>
        </thead>
        <tbody>
{body_rows}        </tbody>
      </table>
    </section>

    <section class="notes">
      <h2 class="sec">고르시기 전에</h2>
      <ol>
        <li>세 안 중 하나를 고르면 나머지 둘은 버리셔도 됩니다. <b>섞고 싶은 부분</b>(예: B의 제목 굵기 + C의 색)은 말씀해 주세요. 같은 생성기에서 값만 바꿔 다시 뽑습니다.</li>
        <li>사진은 모두 AI 생성 예시입니다. 로고와 실사 사진이 오면 그 자리만 교체합니다.</li>
        <li>확인되지 않은 값은 지어내지 않았습니다. 의료진 약력·연혁·검사 장비·비급여 금액은 템플릿 예시로 남아 있고, 푸터 고지에 표시했습니다.</li>
        <li>진료시간·주소·전화·FAQ는 온보딩에 적어 주신 값으로만 만들었습니다. 토요일 진료, 점심시간, 휴진일이 다르면 그 값부터 알려 주세요.</li>
      </ol>
      <p class="hint">GPT와 상의하실 때는 <a href="{REPO_URL}/blob/master/onboarding-3way-demo/generator/README.md"><code>onboarding-3way-demo/generator/README.md</code></a> 를 함께 보세요 — 필드 매핑표, 3안 설계, 코드 구조, 검증 결과가 들어 있습니다.</p>
    </section>
  </main>

  <footer class="ft">
    <span>온보딩 v2 → 5페이지 × 3안 · <code>generate_from_onboarding.py</code></span>
    <span><a href="{REPO_URL}/tree/master/onboarding-3way-demo">GitHub 저장소</a> · <a href="{REPO_URL}/blob/master/onboarding-3way-demo/generator/README.md">README</a></span>
  </footer>
</div>
</body>
</html>
"""
    path = out / "index.html"
    path.write_text(page, encoding="utf-8")
    (out / "shots").mkdir(exist_ok=True)
    return path


def generator_readme(m: dict, concepts: list[dict], brief: dict) -> str:
    """generator/README.md — GPT와 코드·결정을 같이 보기 위한 문서."""
    token_names = [
        ("accent", "accent"), ("accent2", "accent-2"), ("deep", "accent-deep"), ("soft", "accent-soft"),
        ("paper", "paper"), ("paper2", "paper-2"), ("paper3", "paper-3"),
        ("ink", "ink"), ("body", "body"), ("line", "line"),
    ]
    t_rows = [
        f"| `--{css_name}` | " + " | ".join(f"`{c['tokens'][key]}`" for c in concepts) + " |"
        for key, css_name in token_names
    ]
    token_table = "\n".join(t_rows)

    m_rows = []
    for key, label in (
        ("staggerMs", "한 장면 안 항목이 열리는 간격"),
        ("revealDistance", "항목이 올라오는 거리"),
        ("revealDuration", "한 항목이 나타나는 시간"),
        ("lerp", "스크롤이 따라붙는 정도(작을수록 묵직)"),
        ("pinSpan", "히어로를 붙잡아 두는 길이"),
        ("scrub", "스크롤과 재생이 따라붙는 정도"),
        ("photoRise", "스크롤 끝에서 사진이 물러나는 정도"),
        ("bandBg", "사진 밴드 배경 이동"),
        ("bandText", "사진 밴드 글자 이동"),
        ("figure", "본문 사진 패럴렉스"),
    ):
        vals = " | ".join(str(c["motion"][key]) for c in concepts)
        m_rows.append(f"| `{key}` | {vals} | {label} |")
    motion_table = "\n".join(m_rows)

    faq_lines = "\n".join(f"{i + 1}. **{q}** → {a}" for i, (q, a) in enumerate(m["faq"][:5]))
    warnings_md = "\n".join(f"- {w}" for w in dict.fromkeys(warnings)) or "- 없음"

    return f"""# 온보딩 1건 → 시안 3안 생성기 (A/B/C)

`{m['name']}` 의 온보딩 제출(`{dig(brief, 'meta', 'submission_id')}`) 하나로
**5페이지짜리 디자인 시안 3안**을 한 번에 뽑는 생성기와 그 결과물입니다.

- 라이브 비교 허브: {LIVE_BASE}
- A안(에디토리얼 풀블리드): {LIVE_BASE}a/
- B안(모던 클리닉 스플릿): {LIVE_BASE}b/
- C안(웜 내추럴 매거진): {LIVE_BASE}c/
- 저장소 폴더: {REPO_URL}/tree/master/onboarding-3way-demo

> 이 문서는 사람과 GPT가 같이 읽고 **"어느 안으로 갈지"를 정하기 위한 문서**입니다.
> 1~2장은 결정용, 3~5장은 코드 리뷰용, 6~7장은 남은 확인거리입니다.

---

## 1. 지금 정할 것 — A · B · C 중 하나

| 안 | 한 줄 | 어울리는 병원 | 주의할 점 |
| --- | --- | --- | --- |
""" + "\n".join(
        f"| **{c['key'].upper()}** {c['label']} | {c['tagline']} | {c['fit']} | {c['tradeoff']} |" for c in concepts
    ) + f"""

**섞기도 됩니다.** 예: "B의 제목 굵기 + C의 아이보리 바탕"처럼 말하면 `CONCEPTS[i]['tokens']` 와 `CONCEPTS[i]['css']` 값만, "B의 스플릿 히어로에 C의 아치 사진"처럼 구조를 섞으면 `restructure()` 를 고쳐 다시 뽑습니다.

**결정 뒤에 하는 일:** 고른 안을 기준으로 ① 실사 사진·로고 교체 ② 예약 링크 연결 ③ 원장님 확인이 필요한 문구(진료 과목·장비·비급여) 채우기 ④ 도메인 연결.

---

## 2. 3안 설계

### 2-1. 색 토큰 (`a|b|c/assets/css/concept.css` 의 `:root`)

| 토큰 | A | B | C |
| --- | --- | --- | --- |
{token_table}

색은 **`concept.css` 한 장으로만** 바뀝니다. 템플릿 원본 `style.css` · `tu.css` 는 손대지 않았고, 그 위에 이 파일을 한 장 더 링크했습니다.

**A는 티유치과 원본 뼈대를 그대로 쓰고, B·C는 `restructure()` 가 마크업 자체를 다시 세웁니다** (첫 화면·섹션 카드·진료 카드 배치). 세 안 모두 PC(1440×900)·모바일(390×844) 첫 화면에 H1과 CTA가 함께 보입니다.

### 2-2. 레이아웃 뼈대 · 타이포

- **A 에디토리얼 풀블리드형** — 티유치과 원본 뼈대. 첫 화면은 **화면을 꽉 채운 사진 + 가운데 상담 문구·CTA**, 진료 안내는 **가로 카드 레일**, 진단 기록도 가로 레일. 제목 굵기 400, 자간 -.055em. 사진 밴드는 사진을 40%까지 올려 공간이 읽히게 하고 회색조 + 검은 글자로 눕힘. 데스크톱 히어로는 고정·사진 패럴렉스 없이 그대로 흘러가고(`hero.enabled:false`), 움직임 줄이기에서도 카피와 CTA가 바로 보입니다.
- **B 모던 클리닉 · 스플릿 신뢰형** — 첫 화면부터 다릅니다. **좌우 2단(PC) / 상하 2단(모바일) 스플릿 히어로** — 좌측에 배지·핵심 진료 철학 H1·진료 3키워드·진료시간·CTA, 우측에 모서리를 정돈한 사진 프레임(인물 풀블리드 오버레이 없음). 사진 밴드 대신 **수치·진료시간 신뢰 스트립**, 진료 안내는 **2×2 카드 그리드**, 진단 기록은 **3열 번호 카드**, FAQ는 **제목(좌)+질문(우) 2열**. 하위 페이지 머리도 좌 문구·우 사진으로 나뉩니다. 제목 굵기 700, 포인트 {concepts[1]['tokens']['accent']}.
- **C 웜 내추럴 · 매거진/카드형** — 첫 화면부터 다릅니다. **가운데 정렬 에디토리얼 헤드라인 + CTA → 아치형 사진 프레임**. 진료 안내는 **엇갈려 쌓인 매거진 카드**, 진단 기록은 **둥근 카드로 쌓기**, 하위 페이지 머리는 가운데 정렬 + 아치 사진. 제목은 세리프(`"Noto Serif KR", "Nanum Myeongjo", Batang, Georgia`), 바탕 {concepts[2]['tokens']['paper']}, 포인트 {concepts[2]['tokens']['accent']}.

### 2-3. 모션 수치 (`assets/motion.js` 의 `MOTION_CONFIG`)

| 값 | A | B | C | 의미 |
| --- | --- | --- | --- | --- |
{motion_table}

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
| `content.final_note` (파싱) | 영문 상호(`{m['name_en']}`), 대표자(`{m['owner'] or '확인 필요'}`) |
| `business_info.road_address` | 주소(5페이지 전부) |
| `business_info.phone` | 전화 표기 + `tel:` 링크 |
| `business_info.opening_hours` | 진료시간·점심·휴진 (`clinic-config.js` + 시간표 + 안내문 + 오늘 진료칩) |
| `business_info.parking` | 주차 안내·FAQ·오시는 길 |
| `business.service` / `materials.partial.services` | 히어로·사진 밴드·진료 안내 리드 |
| `business.target` | 병원 소개 리드 |
| `business.customer_problem` / `desired_change` | 소개 본문 · 진료 철학 |
| `business.differentiator` | 진료 철학 제목 · 기록 카드 · FAQ |
| `business.memorable_message` | 히어로 한 줄 |
| `project.primary_action` | 헤더 `.hd__btn` · 모바일 메뉴 · 히어로 · 카드 CTA 라벨(`{m['cta_short']}` / `{m['cta_long']}`)과 동작(예약→`contact.html#booking`, 전화→`tel:`, 카카오톡→`links.kakao`, 방문→`contact.html#way`) |
| `trust.customer_concerns` | FAQ 질문 순서 |
| `materials.partial.pricing·policies·process` | 소개 · 오시는 길 · FAQ |
| `content.must_know` | FAQ 비용 답변 |
| `design.tone` / `style_diagnosis` | 3안 모드: 컨셉이 우선. 단일 모드: `choose_layout_for_brief()` 가 레이아웃(A·B·C)·히어로 연출·타이포·모션을 고르고, `choose_palette()` 가 포인트 컬러 후보를 고릅니다. `spaceDense` 는 섹션 여백(`--density`), `staticDynamic` 1~2 는 모션 강도를 줄입니다 |
| `design.avoid` | 단일 모드: '어둡·무거' 류 기피 문구가 있으면 어두운 B 레이아웃을 감점. 그 외에는 리포트에만 남김 |

생성된 FAQ:

{faq_lines}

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
python3 generate_from_onboarding.py \\
  --brief last-brief.json \\
  --template ../dental-template-preview \\
  --out ../site-3way
```

`--mode single` 로 부르면 한 벌만(`site-out/`) 만듭니다. 이때도 온보딩의 스타일 진단 6축(`staticDynamic`·`monochromeColorful`·`simpleElaborate`·`spaceDense`·`textImage`·`fontModernEmotional`)과 분위기(`design.tone`)·기피(`design.avoid`)를 읽어 `choose_layout_for_brief()` 가 **A·B·C 중 레이아웃 하나를 골라**(동점이면 B → C → A, A는 TU치과 원본 뼈대라 기본값으로 밀지 않음) 그 뼈대·히어로 연출·타이포·모션으로 생성합니다. 포인트 컬러 계열 토큰은 고른 레이아웃의 중성 토큰 위에 브랜드 컬러(`brand_element_other` 의 `#RRGGBB` → 없으면 `choose_palette()`)로 갈아 끼우고, `spaceDense`(여백 중심 1~2 / 밀도 높음 4~5)면 `:root{{--density}}` 로 섹션 세로 여백을 조절합니다.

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
2. `copy_template()` — 템플릿을 `out/{{a,b,c}}` 로 복사 (원본은 읽기 전용, `.py`·스크린샷은 제외)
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
(아직 실행 전 — `run_verify.sh` 를 돌리면 이 자리에 결과가 적힙니다.)
<!-- VERIFY:END -->

---

## 6. 확인되지 않아 예시로 남은 것

- 의료진 약력·경력·전문의 자격, 개원 연도·연혁 — 온보딩에서 받지 않음
- 검사 장비 목록, 임플란트 방문 횟수 같은 일반 진료 설명 — 템플릿 예시
- 비급여 진료비 금액표 — 템플릿 예시 금액
- 사진 전부 — AI 생성 예시 이미지
- 후기·수치·자격 — 공개 전 증빙 확인 항목(`launch_blockers`)

생성 중 경고:

{warnings_md}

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
"""


def write_generator_bundle(out: Path, m: dict, concepts: list[dict], brief_path: Path, brief: dict) -> None:
    """generator/ 폴더 — 생성기 코드 + 입력 + 설명(README)."""
    import shutil as _shutil
    gdir = out / "generator"
    gdir.mkdir(parents=True, exist_ok=True)
    # 결과물 폴더 안에서 바로 돌리는 경우(원본 = 목적지)에는 복사하지 않는다.
    if Path(__file__).resolve() != (gdir / "generate_from_onboarding.py").resolve():
        _shutil.copy2(Path(__file__).resolve(), gdir / "generate_from_onboarding.py")
    if brief_path.resolve() != (gdir / "last-brief.json").resolve():
        _shutil.copy2(brief_path, gdir / "last-brief.json")
    (gdir / "README.md").write_text(generator_readme(m, concepts, brief), encoding="utf-8")


# ────────────────────────── 실행 ──────────────────────────
def main() -> int:
    ap = argparse.ArgumentParser()
    here = Path(__file__).resolve().parent
    ap.add_argument("--brief", default=str(here / "last-brief.json"))
    ap.add_argument("--template", default=str(here.parent / "dental-template-preview"))
    ap.add_argument("--out", default="")
    ap.add_argument("--enrich", default=str(here / "enrich.json"))
    ap.add_argument("--report", default="")
    ap.add_argument("--mode", choices=["three", "single"], default="three")
    ap.add_argument("--demo", choices=["auto", "on", "off"], default="auto",
                    help="공개 데모 표시(noindex·데모 안내·예약 CTA 문구). auto = three:on / single:off")
    args = ap.parse_args()
    demo = {"auto": args.mode == "three", "on": True, "off": False}[args.demo]

    template = Path(args.template)
    brief_path = Path(args.brief)
    brief = json.loads(brief_path.read_text(encoding="utf-8"))
    enrich_path = Path(args.enrich)
    enrich = json.loads(enrich_path.read_text(encoding="utf-8")) if enrich_path.exists() else {}
    print(f"· brief   : {brief_path}")
    print(f"· template: {template}")
    print(f"· demo    : {'on' if demo else 'off'}")
    if not template.is_dir():
        raise SystemExit(f"템플릿 폴더가 없습니다: {template}")

    if args.mode == "single":
        out = Path(args.out) if args.out else here / "site-out"
        report_path = Path(args.report) if args.report else here / "generation-report.json"
        # 단일 모드도 온보딩 스타일(6축·분위기·기피)으로 레이아웃·히어로 연출·타이포·모션을 고른다.
        # 고른 레이아웃의 중성 토큰 위에 온보딩의 브랜드 컬러를 포인트 컬러로 갈아 끼운다.
        concept, layout = choose_layout_for_brief(brief)
        palette, palette_reason = choose_palette(brief, enrich)
        concept = concept_with_brief_palette(concept, palette, palette_reason, read_style_scores(brief))
        m = build_model(brief, enrich, concept, demo=demo)
        print(f"· 레이아웃: {layout['name']} — {layout['reason']}")
        print(f"· 연출    : {layout.get('hero_stage_name')} ({layout.get('hero_stage')})")
        print(f"· 색      : {m['palette']['accent']} ({m['palette_reason']})")
        print(f"· FAQ     : {len(m['faq'])}건")
        report = generate_site(template, out, m)
        report["layout"] = layout
        report["brief"] = str(brief_path)
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"· 리포트 : {report_path}")
        print(f"· 완료   : {out}")
        return 0

    out = Path(args.out) if args.out else here / "site-3way"
    report_path = Path(args.report) if args.report else (out.parent / "generation-3way-report.json")
    out.mkdir(parents=True, exist_ok=True)

    reports = []
    models = []
    for concept in CONCEPTS:
        m = build_model(brief, enrich, concept, demo=demo)
        models.append(m)
        reports.append(generate_site(template, out / concept["key"], m))

    # 허브·생성기 문서는 A안 모델을 대표로 쓴다(세 안의 입력은 같다).
    hub = build_hub(out, models[0], CONCEPTS, brief)
    write_generator_bundle(out, models[0], CONCEPTS, brief_path, brief)
    print(f"\n· 허브    : {hub}")
    print(f"· generator: {out / 'generator'}")

    combined = {
        "brief": str(brief_path),
        "submission_id": dig(brief, "meta", "submission_id"),
        "submitted_at": dig(brief, "meta", "submitted_at"),
        "out": str(out),
        "concepts": [
            {"key": c["key"], "label": c["label"], "tokens": c["tokens"], "motion": c["motion"],
             "hero_enabled": c.get("hero_enabled", True),
             "hero_stage": c.get("hero_stage"), "hero_stage_name": c.get("hero_stage_name")}
            for c in CONCEPTS
        ],
        "sites": reports,
        "hub": str(hub),
    }
    report_path.write_text(json.dumps(combined, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"· 리포트 : {report_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

