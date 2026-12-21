/* 하남미소치과의원 — 재제작 시안 v2 스크립트 (의존성 없음) */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }

  /* ---------- 카톡 상담 토스트 ---------- */
  var TOAST_TEXT = '카카오톡 상담은 준비 중입니다. 전화 031-791-0000로 문의하시면 안내드립니다.';
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('is-on');
    void toastEl.offsetWidth;
    toastEl.classList.add('is-on');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('is-on'); }, 4200);
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest ? event.target.closest('.js-kakao') : null;
    if (!trigger) return;
    event.preventDefault();
    showToast(TOAST_TEXT);
  });

  /* ---------- 모바일 메뉴 ---------- */
  var header = document.getElementById('siteHeader');
  var menuToggle = document.getElementById('menuToggle');
  var mobileMenu = document.getElementById('mobileMenu');
  var menuOpen = false;

  function syncHeader() {
    if (!header) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    header.classList.toggle('is-solid', y > 40 || menuOpen);
  }

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuOpen = !!open;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mobileMenu.hidden = !open;
    syncHeader();
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileMenu.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuOpen) { setMenu(false); menuToggle.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 1080 && menuOpen) setMenu(false); });
  }

  /* ---------- 스크롤 진행선 · 히어로 축소 · 치료 후 스크럽 · 패럴랙스 ---------- */
  var progressBar = document.getElementById('scrollProgressBar');
  var hero = document.getElementById('top');
  var heroCard = document.getElementById('heroCard');
  var after = document.getElementById('aftercare');
  var parallaxFrames = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;

  function updateHero() {
    if (!hero || !heroCard) return;
    if (window.innerWidth <= 760 || reduceMotion) {
      heroCard.style.setProperty('--hp', '0');
      heroCard.style.setProperty('--hf', '1');
      return;
    }
    var rect = hero.getBoundingClientRect();
    var total = hero.offsetHeight - window.innerHeight;
    var p = total > 0 ? clamp(-rect.top / total, 0, 1) : 0;
    heroCard.style.setProperty('--hp', p.toFixed(4));
    heroCard.style.setProperty('--hf', clamp(1 - p / 0.52, 0, 1).toFixed(4));
  }

  function updateAfter() {
    if (!after) return;
    var total = after.offsetHeight - window.innerHeight;
    var rect = after.getBoundingClientRect();
    var p = total > 0 ? clamp(-rect.top / total, 0, 1) : 0;
    after.style.setProperty('--ap', p.toFixed(4));
  }

  function updateParallax() {
    if (reduceMotion) return;
    var vh = window.innerHeight;
    parallaxFrames.forEach(function (frame) {
      var img = frame.querySelector('img');
      if (!img) return;
      var r = frame.getBoundingClientRect();
      if (r.bottom < -240 || r.top > vh + 240) return;
      var progress = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      var offset = clamp(progress, -1, 1) * -30;
      img.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0) scale(1.09)';
    });
  }

  function onScrollFrame() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    syncHeader();
    if (progressBar) {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      progressBar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0).toFixed(4) + ')';
    }
    updateHero();
    updateAfter();
    updateParallax();
  }

  function requestScrollFrame() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScrollFrame); }
  }

  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame);
  onScrollFrame();

  /* ---------- 첫 화면 줄 등장 ---------- */
  function markHeroReady() { if (hero) hero.classList.add('is-ready'); }
  if (reduceMotion) {
    markHeroReady();
  } else {
    window.setTimeout(markHeroReady, 220);
    window.addEventListener('load', markHeroReady);
  }

  /* ---------- 스크롤 등장 모션 ---------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  Array.prototype.forEach.call(document.querySelectorAll('[data-stagger]'), function (group) {
    var children = group.querySelectorAll('[data-reveal]');
    Array.prototype.forEach.call(children, function (child, index) {
      child.style.setProperty('--d', (index * 0.085).toFixed(2) + 's');
    });
  });

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealItems.forEach(function (el) { observer.observe(el); });
  }

  /* ---------- FAQ: 하나씩 열기 ---------- */
  var qaItems = Array.prototype.slice.call(document.querySelectorAll('.qa'));
  qaItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      qaItems.forEach(function (other) { if (other !== item && other.open) other.open = false; });
    });
  });

  /* ---------- 마그네틱 호버 (포인터 기기에서만, 아주 약하게) ---------- */
  if (finePointer && !reduceMotion) {
    Array.prototype.forEach.call(document.querySelectorAll('.btn'), function (btn) {
      btn.addEventListener('pointermove', function (event) {
        var r = btn.getBoundingClientRect();
        var dx = (event.clientX - r.left - r.width / 2) * 0.14;
        var dy = (event.clientY - r.top - r.height / 2) * 0.24;
        btn.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0)';
      });
      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
  }
})();
