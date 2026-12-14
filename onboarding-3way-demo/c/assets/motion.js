/* ==========================================================================
   정원치과 템플릿 — 모션 (assets/motion.js)
   스크롤 손맛은 Lenis, 움직임은 GSAP + ScrollTrigger 로 그립니다.
   수정은 아래 MOTION_CONFIG 숫자만 바꾸면 됩니다.

   · enabled:false            → 모든 모션 끔 (콘텐츠는 그대로 보임)
   · respectReducedMotion     → 기기에서 '동작 줄이기'를 켜면 모션을 끕니다

   ── 라이브러리 (CDN) ──
   · libs.*                   → GSAP · ScrollTrigger · Lenis 주소
                                (한 곳에서 판만 올리면 됩니다)

   ── 스크롤 손맛 (Lenis) ──
   · smooth.lerp              → 목표 지점을 따라붙는 부드러움
                                (0.06 = 아주 묵직하게, 0.09 = 기본, 0.2 = 즉각)
   · smooth.wheelMultiplier   → 휠 한 칸에 움직이는 양
   · smooth.touchMultiplier   → 모바일 드래그 감도

   ── 순차 장면 리빌 ──
   · staggerMs                → 한 장면 안에서 다음 항목이 열리는 간격(ms)
                                (사진 → 제목 → 설명 → 항목 1·2·3 순서)
   · revealDistance           → 항목이 나타날 때 아래에서 올라오는 거리(px)
   · revealDuration           → 한 항목이 나타나는 데 걸리는 시간(ms)
   · sceneStartAt             → 화면 아래 몇 % 지점에서 장면이 시작될지 (0.88 = 88%)
   · 장면 표시 방법           → 감싸는 요소에 data-scene, 순서대로 열릴 요소에 data-rv
                                장면마다 간격을 다르게 하려면 data-stagger="60"

   ── 히어로 (화면 꽉 찬 사진 + 초대형 영문 → 스크롤하면 작은 중앙 컷) ──
   · hero.enabled             → PC(901px~)에서 사진을 붙잡아 두고 스크럽
   · hero.pinSpan             → 화면 높이 몇 배만큼 붙잡아 둘지 (1.0 = 한 화면)
   · hero.scrub               → 스크롤과 재생이 따라붙는 정도 (0 = 즉각, 1 = 묵직)
   · hero.photoScale/photoRise→ 스크롤 끝에서 사진 축소율 / 위로 물러나는 정도(%)
   · hero.photoSpan           → 사진이 다 물러나는 진행률
   · hero.typeStart/typeSpan  → 초대형 영문이 빠지기 시작/마치는 진행률
   · hero.panelStart/panelEnd → 진료 철학 시트가 올라오는 구간
   · (진행률 0 = 첫 화면, 1 = 진료 철학 중앙 컷)

   ── 패럴렉스 ──
   · band.bgTravel            → 사진 밴드 배경이 스크롤을 따라가는 정도(자기 높이 %)
   · band.textTravel          → 사진 밴드 글자가 배경과 엇갈리는 정도
   · figure.travel            → 본문 사진 프레임 안에서 그림이 움직이는 정도

   ── 첫 화면 정리 (assets/js/main.js 가 읽습니다) ──
   · ui.floatAt               → 우측 플로팅 버튼이 나타나는 스크롤 지점(화면 높이 배수)
   · ui.askAt                 → 하단 빠른 상담 바가 올라오는 지점

   ── 공지 슬라이드 팝업 (assets/popup.js 가 읽습니다) ──
   · popupEnabled             → false면 저절로 열리지 않음 (헤더 '공지' 버튼으로 열림)
   · popupDelayMs             → 저절로 열 때 페이지를 연 뒤 기다리는 시간(ms)
   · popupHideHours           → '다시 보지 않기'로 닫은 뒤 다시 뜨지 않을 시간
   ========================================================================== */
const MOTION_CONFIG = {
  enabled: true,
  respectReducedMotion: true,

  libs: {
    gsap: 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js',
    scrollTrigger: 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js',
    lenis: 'https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js'
  },

  /* 스크롤 손맛 — Lenis */
  smooth: {
    enabled: true,
    lerp: 0.072,
    wheelMultiplier: 1,
    touchMultiplier: 1.5
  },

  /* 순차 장면 리빌 — 한 장면씩 사진 → 제목 → 설명 → 항목 순서로 열립니다 */
  staggerMs: 110,
  revealDistance: 22,
  revealDuration: 1200,
  sceneStartAt: 0.88,

  /* 히어로 핀/스크럽 — 사진 → 진료 철학 시트 */
  hero: {
    enabled: true,
    pinSpan: 1.1,
    scrub: 0.92,
    photoScale: 0.86,
    photoRise: 4,
    photoSpan: 0.80,
    typeStart: 0.06,
    typeSpan: 0.44,
    typeFade: 40,
    panelStart: 0.15,
    panelEnd: 0.95
  },

  band: { enabled: true, bgTravel: 12, textTravel: 14 },
  figure: { enabled: true, travel: 11 },

  /* 첫 화면 정리 — 스크롤 전에는 사진·메시지·예약 CTA만 보입니다 */
  ui: { floatAt: 0.45, askAt: 1.0 },

  /* 공지 슬라이드 팝업 — 문구는 assets/popup.js 의 POPUP_SLIDES 에서 */
  popupEnabled: false,
  popupDelayMs: 1400,
  popupHideHours: 24
};

(function () {
  'use strict';
  window.MOTION_CONFIG = MOTION_CONFIG;

  var C = MOTION_CONFIG;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 모션을 켜지 않으면 감춰 둔 콘텐츠를 그대로 보여 줍니다 */
  function showAll() {
    root.classList.remove('motion-on', 'hero-pin');
    root.classList.add('motion-off');
    [].slice.call(document.querySelectorAll('[data-scene], .rv, .scene-mo')).forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  if (!C.enabled || (C.respectReducedMotion && reduce)) {
    showAll();
    return;
  }
  root.classList.add('motion-on');

  function hdHeight() {
    return parseFloat(getComputedStyle(root).getPropertyValue('--hd')) || 68;
  }

  function load(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(src); };
      s.onerror = function () { reject(new Error('load failed: ' + src)); };
      document.head.appendChild(s);
    });
  }

  /* ---------- ① 스크롤 손맛 — Lenis + GSAP ticker ---------- */
  function initSmooth(gsap, ST) {
    if (!C.smooth.enabled || !window.Lenis) return;
    var lenis = new window.Lenis({
      lerp: C.smooth.lerp,
      wheelMultiplier: C.smooth.wheelMultiplier,
      touchMultiplier: C.smooth.touchMultiplier,
      smoothWheel: true
    });
    window.jwLenis = lenis;
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    /* 다른 스크립트(main.js · popup.js)가 같은 손맛을 쓰도록 열어 둡니다 */
    window.jwScrollTo = function (y, opts) {
      var o = opts || {};
      lenis.scrollTo(y, { immediate: o.immediate !== false, force: true });
    };
    window.jwScrollLock = function (on) {
      if (on) lenis.stop(); else lenis.start();
    };

    /* 페이지 안 앵커(#booking 등) — 헤더 높이만큼 띄우고 부드럽게 */
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = (a.getAttribute('href') || '').slice(1);
      if (!id) return;
      var el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -(hdHeight() + 8), duration: 1.1 });
    });
  }

  /* ---------- ② 히어로 핀/스크럽 ----------
     진행률 0 = 첫 화면(사진 + 초대형 영문 + 예약 CTA)
     진행률 1 = 진료 철학 중앙 컷
     PC + 모션 켜짐에서만 붙잡습니다 (모바일은 일반 섹션 흐름). */
  function initHero(gsap, ST) {
    var hero = document.querySelector('[data-hero]');
    if (!hero || !C.hero.enabled) return;
    var pinEl = hero.querySelector('.tu-hero__pin');
    if (!pinEl) return;

    var H = C.hero;
    var mm = gsap.matchMedia();

    mm.add('(min-width: 901px)', function () {
      var q = gsap.utils.selector(hero);
      root.classList.add('hero-pin');

      /* 시트가 올라오기 전에는 안의 링크를 탭으로 잡지 않게 합니다 */
      var phil = hero.querySelector('.tu-hero__phil');
      if (phil) phil.inert = true;

      var tl = gsap.timeline({ defaults: { ease: 'none' } });
      tl.to(q('.tu-hero__media img'), {
        yPercent: -H.photoRise,
        scale: H.photoScale,
        duration: H.photoSpan,
        ease: 'power2.out'
      }, 0);
      tl.to(q('.tu-hero__type'), {
        autoAlpha: 0,
        y: -H.typeFade,
        duration: Math.max(0.05, H.typeSpan - H.typeStart),
        ease: 'power2.in'
      }, H.typeStart);
      tl.fromTo(q('.tu-hero__phil'), { yPercent: 100 }, {
        yPercent: 0,
        duration: Math.max(0.05, H.panelEnd - H.panelStart)
      }, H.panelStart);

      var st = ST.create({
        trigger: hero,
        start: function () { return 'top ' + hdHeight(); },
        end: function () { return '+=' + Math.round((window.innerHeight - hdHeight()) * H.pinSpan); },
        pin: pinEl,
        pinSpacing: true,
        scrub: H.scrub,
        animation: tl,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          if (phil) phil.inert = self.progress < 0.5;
        }
      });

      return function () {
        root.classList.remove('hero-pin');
        if (phil) phil.inert = false;
        tl.kill();
        st.kill();
        gsap.set([q('.tu-hero__media img'), q('.tu-hero__type'), q('.tu-hero__phil')], { clearProps: 'all' });
      };
    });
  }

  /* ---------- ③ 패럴렉스 — 겹마다 다른 속도로 엇갈립니다 ----------
     배경·사진은 화면보다 느리게(dir +1), 글자는 앞서게(dir -1) 움직입니다. */
  function initParallax(gsap, ST) {
    var P = {
      band: { travel: C.band.bgTravel, dir: 1 },
      bandText: { travel: C.band.textTravel, dir: -1 }
    };

    if (C.band.enabled) {
      [].slice.call(document.querySelectorAll('[data-parallax]')).forEach(function (el) {
        var key = el.getAttribute('data-parallax');
        var p = P[key];
        if (!p) {
          var num = parseFloat(key);
          if (!num) return;
          p = { travel: num, dir: 1 };
        }
        var host = el.closest('section, .band, .tu-band') || el.parentElement;
        var shift = (p.travel / 2) * p.dir;
        gsap.fromTo(el, { yPercent: -shift }, {
          yPercent: shift,
          ease: 'none',
          scrollTrigger: {
            trigger: host,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.5,
            invalidateOnRefresh: true
          }
        });
      });
    }

    if (C.figure.enabled) {
      var half = C.figure.travel / 2;
      [].slice.call(document.querySelectorAll('.figure img')).forEach(function (img) {
        var host = img.closest('.figure');
        gsap.fromTo(img,
          { yPercent: -half, scale: 1 + C.figure.travel / 100 },
          {
            yPercent: half,
            scale: 1 + C.figure.travel / 100,
            ease: 'none',
            scrollTrigger: {
              trigger: host,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5,
              invalidateOnRefresh: true
            }
          });
      });
    }
  }

  /* ---------- ④ 순차 장면 리빌 ----------
     .rv                 → 블록째 한 번에
     [data-scene] 안의 [data-rv] → 사진 → 제목 → 설명 → 항목 순서로 staggerMs 간격
     .rv 안의 목록 행     → 같은 간격으로 순차 (행 2·3·4…) */
  var LIST_ROWS = '.rows__row,.rail__item,.step,.faq details,.mile li,.doc__list li';

  function initReveal(gsap, ST) {
    var rvBoxes = gsap.utils.toArray('.rv');
    var scenes = gsap.utils.toArray('[data-scene], .scene-mo');

    function sceneStep(sc) {
      var v = parseFloat(sc.getAttribute('data-stagger'));
      return isNaN(v) ? C.staggerMs : v;
    }

    scenes.forEach(function (sc) {
      var items = [].slice.call(sc.querySelectorAll('[data-rv]'));
      if (!items.length) {
        items = [].slice.call(sc.children);
        items.forEach(function (el) { el.setAttribute('data-rv', ''); });
      }
      var step = sceneStep(sc);
      items.forEach(function (el, i) {
        el.style.setProperty('--rv-y', C.revealDistance + 'px');
        el.style.setProperty('--rv-t', C.revealDuration + 'ms');
        el.style.setProperty('--rv-d', Math.round(i * step) + 'ms');
      });
    });

    rvBoxes.forEach(function (box) {
      [].slice.call(box.querySelectorAll(LIST_ROWS)).forEach(function (el, i) {
        if (el.closest('[data-scene]')) return;
        el.style.setProperty('--rv-d', Math.round(i * C.staggerMs) + 'ms');
      });
    });

    var start = 'top ' + Math.round(C.sceneStartAt * 100) + '%';
    var targets = scenes.slice();
    rvBoxes.forEach(function (b) { if (targets.indexOf(b) === -1) targets.push(b); });

    targets.forEach(function (el) {
      ST.create({
        trigger: el,
        start: start,
        once: true,
        onEnter: function () { el.classList.add('is-in'); },
        onRefresh: function (self) { if (self.progress > 0) el.classList.add('is-in'); }
      });
    });

    /* 탭으로 새로 드러나는 내용(진료 분야 등)은 스크롤을 기다리지 않고 바로 열어 줍니다.
       assets/js/main.js 가 탭을 바꿀 때 호출합니다. */
    window.jwReveal = function (scope) {
      if (!scope) return;
      var list = [].slice.call(scope.querySelectorAll('[data-scene],.rv'));
      if (scope.matches && scope.matches('[data-scene],.rv')) list.push(scope);
      requestAnimationFrame(function () {
        list.forEach(function (el) { el.classList.add('is-in'); });
      });
    };
  }

  /* ---------- ⑤ 시작 ---------- */
  function init() {
    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (!gsap || !ST) throw new Error('gsap 자산을 찾지 못했습니다');
    gsap.registerPlugin(ST);

    initSmooth(gsap, ST);
    initHero(gsap, ST);
    initParallax(gsap, ST);
    initReveal(gsap, ST);

    /* 이미지·폰트가 늦게 도착하면 붙잡는 위치가 어긋나므로 한 번 더 계산합니다 */
    window.addEventListener('load', function () { ST.refresh(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ST.refresh(); });
    }
    ST.refresh();
  }

  load(C.libs.gsap)
    .then(function () {
      return Promise.all([load(C.libs.scrollTrigger), load(C.libs.lenis)]);
    })
    .then(init)
    .catch(function (err) {
      if (window.console && console.warn) console.warn('[motion]', err.message);
      showAll();   /* 자산을 못 받아도 콘텐츠는 그대로 보입니다 */
    });
})();
