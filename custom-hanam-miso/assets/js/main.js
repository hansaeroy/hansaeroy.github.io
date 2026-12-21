/* 하남미소치과의원 — 백지 맞춤 시안 스크립트 (의존성 없음) */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 카톡 상담 토스트 ---------- */
  var TOAST_TEXT = '카카오톡 상담은 준비 중입니다. 전화 031-791-0000로 문의하시면 안내드립니다.';
  var toastEl = document.getElementById('toast');
  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.remove('is-on');
    // 연속 클릭 시에도 처음부터 다시 나타나도록 강제 리플로
    void toastEl.offsetWidth;
    toastEl.classList.add('is-on');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-on');
    }, 4200);
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest ? event.target.closest('.js-kakao') : null;
    if (!trigger) return;
    event.preventDefault();
    showToast(TOAST_TEXT);
  });

  /* ---------- 모바일 메뉴 ---------- */
  var menuToggle = document.getElementById('menuToggle');
  var mobileMenu = document.getElementById('mobileMenu');

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    if (open) {
      mobileMenu.hidden = false;
    } else {
      mobileMenu.hidden = true;
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    mobileMenu.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) setMenu(false);
    });
  }

  /* ---------- 헤더 상태 · 스크롤 진행선 · 패럴랙스 ---------- */
  var header = document.getElementById('siteHeader');
  var progressBar = document.getElementById('scrollProgressBar');
  var parallaxItems = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function onScrollFrame() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;

    if (header) {
      header.classList.toggle('is-scrolled', y > 12);
    }

    if (progressBar) {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? clamp(y / max, 0, 1) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }

    if (!reduceMotion && parallaxItems.length) {
      var vh = window.innerHeight;
      var strength = vh > 900 ? 30 : 16;
      parallaxItems.forEach(function (item) {
        var img = item.querySelector('img');
        if (!img) return;
        var rect = item.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        var progress = (rect.top + rect.height / 2 - vh / 2) / (vh / 2 + rect.height / 2);
        var offset = clamp(progress, -1, 1) * -strength;
        img.style.transform = 'translate3d(0,' + offset.toFixed(2) + 'px,0) scale(1.08)';
      });
    }
  }

  function requestScrollFrame() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScrollFrame);
    }
  }

  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame);
  onScrollFrame();

  /* ---------- 스크롤 등장 모션 ---------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    var children = group.querySelectorAll('[data-reveal]');
    Array.prototype.forEach.call(children, function (child, index) {
      child.style.setProperty('--d', (index * 0.09).toFixed(2) + 's');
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
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

    revealItems.forEach(function (el) { observer.observe(el); });
  }
})();
