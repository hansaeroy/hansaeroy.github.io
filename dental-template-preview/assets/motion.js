/* ==========================================================================
   정원치과 템플릿 — 모션 (assets/motion.js)
   수정은 아래 MOTION_CONFIG 숫자만 바꾸면 됩니다.
   · enabled:false      → 모든 모션 끔 (콘텐츠는 그대로 보임)
   · hero.delay         → 첫 화면 진입을 몇 ms 뒤에 시작할지
   · reveal.distance    → 섹션이 나타날 때 올라오는 거리(px)
   · reveal.startAt     → 화면 아래에서 몇 % 지점에서 나타날지 (0.9 = 90%)
   · showcase.panelDuration → 장비 쇼케이스 한 장면에 머무는 스크롤 길이(화면 높이 배수)
   · band.distance      → 사진 밴드 패럴랙스 이동 거리(px)
   ========================================================================== */
const MOTION_CONFIG = {
  enabled: true,
  respectReducedMotion: true,
  hero: { enabled: true, delay: 80 },
  reveal: { enabled: true, distance: 26, startAt: 0.9 },
  showcase: { enabled: true, panelDuration: 0.8, hold: 0.8 },
  band: { enabled: true, distance: 36 }
};

(function () {
  'use strict';
  window.MOTION_CONFIG = MOTION_CONFIG;
  var C = MOTION_CONFIG;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!C.enabled || (C.respectReducedMotion && reduce)) {
    document.documentElement.classList.add('motion-off');
    return;
  }
  document.documentElement.classList.add('motion-on');

  /* ---------- ① 첫 화면 진입 ---------- */
  var hero = document.querySelector('.hero');
  if (hero && C.hero.enabled) {
    requestAnimationFrame(function () {
      setTimeout(function () { hero.classList.add('is-ready'); }, C.hero.delay);
    });
  }

  /* ---------- ③ 스크롤 리빌 (섹션 · 목록 · 아코디언) ---------- */
  var rvs = [].slice.call(document.querySelectorAll('.rv'));
  rvs.forEach(function (el) { el.style.setProperty('--rv-y', C.reveal.distance + 'px'); });
  if (C.reveal.enabled && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -' + Math.round((1 - C.reveal.startAt) * 100) + '% 0px', threshold: 0.05 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- ② 장비 · 공간 쇼케이스 (스크롤 연동 전환) ---------- */
  var show = document.querySelector('[data-showcase]');
  var panels = show ? [].slice.call(show.querySelectorAll('.showcase__frame')) : [];
  var items = show ? [].slice.call(show.querySelectorAll('.showcase__list li')) : [];
  var meter = show ? [].slice.call(show.querySelectorAll('.showcase__meter i')) : [];
  var desk = window.matchMedia('(min-width: 901px)');
  var total = panels.length;
  var current = -1;

  function setPanel(i) {
    if (i === current) return;
    current = i;
    panels.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    items.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    meter.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
  }

  function drawShowcase() {
    if (!show || !total || !desk.matches) return;
    var r = show.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    if (span <= 0) { setPanel(0); return; }
    var p = Math.min(1, Math.max(0, -r.top / span));
    var i = Math.min(total - 1, Math.floor(p * total));
    setPanel(i);
    // 현재 장면 이미지에만 아주 약한 패럴랙스 (0.06 = 6%)
    var local = p * total - i;
    panels.forEach(function (frame, k) {
      var img = frame.querySelector('img');
      if (!img) return;
      if (k === i) img.style.transform = 'translate3d(0,' + ((local - 0.5) * -6).toFixed(2) + 'px,0) scale(1.06)';
      else img.style.transform = 'scale(1.06)';
    });
  }

  if (show && C.showcase.enabled) {
    show.style.setProperty('--showcase-h', 'calc(100svh * ' + (total * C.showcase.panelDuration + C.showcase.hold) + ')');
    setPanel(0);
  } else if (show) {
    setPanel(0);
  }

  /* ---------- 사진 밴드 패럴랙스 ---------- */
  var bands = [].slice.call(document.querySelectorAll('.band'));

  function drawBands() {
    bands.forEach(function (band) {
      var r = band.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      var img = band.querySelector('img');
      if (!img) return;
      var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      img.style.transform = 'translate3d(0,' + (p * -C.band.distance).toFixed(1) + 'px,0)';
    });
  }

  /* ---------- rAF 스크롤 루프 ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      if (C.showcase.enabled) drawShowcase();
      if (C.band.enabled) drawBands();
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  desk.addEventListener('change', function () { current = -1; onScroll(); });
  onScroll();
})();
