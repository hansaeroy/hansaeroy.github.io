/* ==========================================================================
   정원치과 템플릿 — 모션 (assets/motion.js)
   수정은 아래 MOTION_CONFIG 숫자만 바꾸면 됩니다.

   · enabled:false            → 모든 모션 끔 (콘텐츠는 그대로 보임)
   · lerp                     → 패럴렉스가 목표 지점을 따라붙는 부드러움
                                (0.04 = 아주 느긋하게, 0.09 = 기본, 0.2 = 즉각)
   · mobileScale              → 900px 이하에서 패럴렉스 강도 배율
   · hero.delay               → 첫 화면 진입을 몇 ms 뒤에 시작할지
   · hero.bgSpeed             → 히어로 배경(옅은 실내 사진)이 스크롤을 따라가는 정도
   · hero.imgSpeed            → 히어로 앞쪽 인물 사진이 배경과 엇갈리는 정도
   · hero.textSpeed           → 영문 타이포(JEONGWON)가 사진과 엇갈리는 정도
   · hero.capSpeed            → 사진 위 카드가 움직이는 정도
   · reveal.distance          → 섹션이 나타날 때 올라오는 거리(px)
   · reveal.startAt           → 화면 아래에서 몇 % 지점에서 나타날지 (0.9 = 90%)
   · showcase.panelDuration   → 장비 쇼케이스 한 장면에 머무는 스크롤 길이(화면 높이 배수)
   · showcase.imgSpeed        → 장면 사진이 프레임 안에서 움직이는 거리(px)
   · showcase.copySpeed       → 글 컬럼이 사진과 엇갈리는 거리(px)
   · showcase.plateSpeed      → 먹색 카드가 사진 뒤로 비켜나는 거리(px)
   · band.bgSpeed             → 사진 밴드 배경이 스크롤을 따라가는 정도
   · band.textSpeed           → 사진 밴드 글자가 배경과 엇갈리는 정도
   · band.maxTravel           → 사진 밴드 배경이 움직일 수 있는 최대 거리(px)
   · figure.imgSpeed          → 본문 사진 프레임 안에서 그림이 움직이는 정도
   ========================================================================== */
const MOTION_CONFIG = {
  enabled: true,
  respectReducedMotion: true,
  lerp: 0.085,
  mobileScale: 0.5,

  hero: {
    enabled: true,
    delay: 80,
    bgSpeed: 0.08,      /* ① 배경 겹 — 가장 느리게 */
    imgSpeed: 0.24,     /* ② 사진 겹 — 배경보다 빨리, 화면보다는 느리게 */
    textSpeed: 0.12,    /* ③ 영문 타이포 겹 — 사진과 반대 결 */
    capSpeed: 0.36      /* ④ 카드 겹 — 가장 앞 */
  },

  reveal: { enabled: true, distance: 26, startAt: 0.9 },

  showcase: {
    enabled: true,
    panelDuration: 0.8,
    hold: 0.8,
    imgSpeed: 34,
    copySpeed: 12,
    plateSpeed: 30
  },

  band: { enabled: true, bgSpeed: 0.26, textSpeed: 0.14, maxTravel: 54 },

  figure: { enabled: true, imgSpeed: 0.13 }
};

(function () {
  'use strict';
  window.MOTION_CONFIG = MOTION_CONFIG;
  var C = MOTION_CONFIG;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!C.enabled || (C.respectReducedMotion && reduce)) {
    root.classList.remove('motion-on');
    root.classList.add('motion-off');
    return;
  }
  root.classList.add('motion-on');

  var desk = window.matchMedia('(min-width: 901px)');

  /* ---------- ① 첫 화면 진입 (이미지 로딩과 무관하게 바로) ---------- */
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

  /* ---------- ② 패럴렉스 엔진 ----------
     겹마다 속도(speed)와 방향(dir)이 다릅니다.
     dir:+1 = 화면보다 느리게 따라감(배경·사진) / dir:-1 = 화면보다 빠르게 앞서감(글자·카드)
     이동량 y = -p * speed * 화면높이 * dir  (p = 요소 중심이 화면 중심에서 얼마나 떨어졌는지) */
  function presets() {
    var h = C.hero, b = C.band, f = C.figure;
    return {
      heroBg:   { speed: h.bgSpeed,   dir:  1, max: 54, scale: 1.10, anchor: 'top' },
      heroImg:  { speed: h.imgSpeed,  dir:  1, max: 64, scale: 1.18, anchor: 'top' },
      heroText: { speed: h.textSpeed, dir: -1, max: 30, scale: 1,    anchor: 'top' },
      heroCap:  { speed: h.capSpeed,  dir: -1, max: 84, scale: 1,    anchor: 'top' },
      band:     { speed: b.bgSpeed,   dir:  1, max: b.maxTravel, scale: 1.12 },
      bandText: { speed: b.textSpeed, dir: -1, max: 44, scale: 1 },
      figure:   { speed: f.imgSpeed,  dir:  1, max: 14, scale: 1.08 }
    };
  }

  var layers = [];
  var PS = presets();

  function addLayer(el, key) {
    if (!el || el.__parallax) return;
    var t = PS[key];
    if (!t) {
      var num = parseFloat(key);
      if (!num) return;
      t = { speed: num, dir: 1, max: 80, scale: 1 };
    }
    el.__parallax = true;
    layers.push({ el: el, speed: t.speed, dir: t.dir, max: t.max, scale: t.scale, anchor: t.anchor, y: null, ly: null, target: null });
  }

  function collect() {
    layers = [];
    [].slice.call(document.querySelectorAll('[data-parallax]')).forEach(function (el) {
      addLayer(el, el.getAttribute('data-parallax'));
    });
    /* 본문 사진 프레임은 클래스만으로도 자동 등록 */
    if (C.figure.enabled) {
      [].slice.call(document.querySelectorAll('.figure img')).forEach(function (el) { addLayer(el, 'figure'); });
    }
    /* 모바일에서는 쇼케이스 사진도 세로로 쌓이므로 같은 결로 등록 */
    if (!desk.matches) {
      [].slice.call(document.querySelectorAll('.showcase__frame img')).forEach(function (el) { addLayer(el, 'figure'); });
    }
  }

  var raf = null;

  function measure() {
    var vh = window.innerHeight || 800;
    var k = desk.matches ? 1 : C.mobileScale;
    var topP = (window.pageYOffset || 0) / vh;   /* 페이지 맨 위에서 0, 내려간 만큼 커짐 */
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      var r = L.el.getBoundingClientRect();
      if (!r.height && !r.width) { L.target = null; continue; }
      var p;
      if (L.anchor === 'top') {
        p = topP;                                 /* 히어로 겹은 첫 화면에서 0 → 스크롤할수록 갈라짐 */
      } else {
        if (r.bottom < -vh * 0.7 || r.top > vh * 1.7) { L.target = null; continue; }
        p = ((r.top - L.ly) + r.height / 2 - vh / 2) / vh;   /* 자기 transform은 빼고 계산 */
        if (p > 1.8) p = 1.8;
        if (p < -1.8) p = -1.8;
      }
      var t = p * L.speed * vh * L.dir * k;   /* dir:+1 → 화면보다 늦게(아래로), dir:-1 → 앞서게(위로) */
      var lim = L.max * k;
      if (t > lim) t = lim;
      if (t < -lim) t = -lim;
      L.target = t;
    }
  }

  function tick() {
    raf = null;
    measure();
    var busy = false;
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      if (L.target === null) continue;
      if (L.y === null) L.y = L.target;
      var next = L.y + (L.target - L.y) * C.lerp;
      if (Math.abs(L.target - next) < 0.05) next = L.target;
      L.y = next;
      if (Math.abs(next - (L.ly === null ? 1e9 : L.ly)) > 0.01) {
        L.ly = next;
        L.el.style.transform = 'translate3d(0,' + next.toFixed(2) + 'px,0)' +
          (L.scale === 1 ? '' : ' scale(' + L.scale + ')');
      }
      if (next !== L.target) busy = true;
    }
    if (busy) raf = requestAnimationFrame(tick);
  }

  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  /* ---------- ④ 장비 · 공간 쇼케이스 (스크롤 연동 전환) ---------- */
  var show = document.querySelector('[data-showcase]');
  var panels = show ? [].slice.call(show.querySelectorAll('.showcase__frame')) : [];
  var items = show ? [].slice.call(show.querySelectorAll('.showcase__list li')) : [];
  var meter = show ? [].slice.call(show.querySelectorAll('.showcase__meter i')) : [];
  var stageCopy = show ? show.querySelector('.showcase__copy') : null;
  var plate = show ? show.querySelector('.showcase__plate') : null;
  var plateName = show ? show.querySelector('[data-showcase-name]') : null;
  var plateNote = show ? show.querySelector('[data-showcase-note]') : null;
  var total = panels.length;
  var current = -1;
  var PANEL_INFO = [
    { name: '파노라마 촬영', note: '한 장에 전체' },
    { name: '구강 스캐너', note: '화면에서 확인' },
    { name: '진료실', note: '3실 · 원장 3인' }
  ];

  function setPanel(i) {
    if (i === current) return;
    current = i;
    panels.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    items.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    meter.forEach(function (p, k) { p.classList.toggle('is-on', k === i); });
    var info = PANEL_INFO[i];
    if (info) {
      if (plateName) plateName.textContent = info.name;
      if (plateNote) plateNote.textContent = info.note;
    }
  }

  function drawShowcase() {
    if (!show || !total || !desk.matches) return;
    var r = show.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    if (span <= 0) { setPanel(0); return; }
    var p = Math.min(1, Math.max(0, -r.top / span));
    var i = Math.min(total - 1, Math.floor(p * total));
    setPanel(i);

    /* 사진은 프레임 안에서, 카드와 글은 반대 결로 — 서로 엇갈려 지나갑니다 */
    var rel = p * 2 - 1;
    if (stageCopy) stageCopy.style.transform = 'translate3d(0,' + (rel * C.showcase.copySpeed).toFixed(2) + 'px,0)';
    if (plate) plate.style.transform = 'translate3d(0,' + (rel * -C.showcase.plateSpeed).toFixed(2) + 'px,0)';

    var local = p * total - i;
    panels.forEach(function (frame, k) {
      var img = frame.querySelector('img');
      if (!img) return;
      if (k === i) {
        img.style.transform = 'translate3d(0,' + ((local - 0.5) * -C.showcase.imgSpeed).toFixed(2) + 'px,0) scale(1.12)';
      } else {
        img.style.transform = 'scale(1.12)';
      }
    });
  }

  if (show && C.showcase.enabled) {
    show.style.setProperty('--showcase-h', 'calc(100svh * ' + (total * C.showcase.panelDuration + C.showcase.hold) + ')');
    setPanel(0);
  } else if (show) {
    setPanel(0);
  }

  /* ---------- ⑤ 스크롤 시작 ---------- */
  function onScroll() {
    if (C.showcase.enabled) drawShowcase();
    kick();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { collect(); kick(); });
  if (desk.addEventListener) desk.addEventListener('change', function () { current = -1; collect(); kick(); });
  else if (desk.addListener) desk.addListener(function () { current = -1; collect(); kick(); });

  collect();
  onScroll();
})();
