/* ==========================================================================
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
