// 마메든LAB 본진 B안 — SUMMIT 뼈대
// 1) 스크롤 등장 (.rv)  2) 상단 메뉴 등장  3) 3겹 패럴랙스 (포인터 + 스크롤)
// 움직임은 transform / opacity 만 다룹니다. prefers-reduced-motion 이면 전부 정지.

(function () {
  var root = document.documentElement;
  root.classList.add('js');

  var header = document.getElementById('header');
  var hero = document.getElementById('top');
  var contact = document.getElementById('contact');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var small = window.matchMedia('(max-width: 1279px)');

  // ---------- 1) 스크롤 등장
  var rvs = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  function revealAll() {
    rvs.forEach(function (el) { el.classList.add('is-in'); });
  }
  if (reduce.matches || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    rvs.forEach(function (el) { io.observe(el); });
  }

  // ---------- 2) 상단 메뉴 — 히어로를 지나면 내려온다
  function updateHeader() {
    if (!header || !hero) return;
    var limit = hero.offsetHeight * 0.72;
    if (window.scrollY > limit) header.classList.add('is-on');
    else header.classList.remove('is-on');
  }
  updateHeader();

  if (reduce.matches) return;

  // ---------- 3) 3겹 패럴랙스
  var px = 0, py = 0;            // 포인터 -1 .. 1
  var ticking = false;

  var heroBg = document.querySelector('.hero__bg');
  var heroCopy = document.querySelector('.hero__copy');
  var heroDeck = document.querySelector('.hero__deck');
  var shots = Array.prototype.slice.call(document.querySelectorAll('.shot'));
  var shows = Array.prototype.slice.call(document.querySelectorAll('.show'));
  var contactBg = document.querySelector('.contact__bg');

  function clearTransforms() {
    [heroBg, heroCopy, heroDeck, contactBg].forEach(function (el) {
      if (el) el.style.transform = '';
    });
    shots.forEach(function (el) { el.style.transform = ''; });
    shows.forEach(function (sec) {
      var media = sec.querySelector('.show__media');
      var clump = sec.querySelector('.show__clump');
      if (media) media.style.transform = '';
      if (clump) clump.style.transform = '';
    });
  }

  function requestTick() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(tick);
  }

  function tick() {
    ticking = false;
    updateHeader();
    if (small.matches) return;

    var sy = window.scrollY;
    var vh = window.innerHeight;

    // 히어로 — 배경(0.2) < 글자(0.09) < 스크린샷(-0.045) 이 서로 다른 속도로
    if (hero && sy < vh * 1.25) {
      if (heroBg) heroBg.style.transform = 'translate3d(' + (px * -9).toFixed(2) + 'px,' + (sy * 0.2).toFixed(2) + 'px,0)';
      if (heroCopy) heroCopy.style.transform = 'translate3d(' + (px * -13).toFixed(2) + 'px,' + (sy * 0.09).toFixed(2) + 'px,0)';
      if (heroDeck) heroDeck.style.transform = 'translate3d(' + (px * 14).toFixed(2) + 'px,' + (sy * -0.045).toFixed(2) + 'px,0)';
      shots.forEach(function (s) {
        var d = parseFloat(s.getAttribute('data-depth')) || 1;
        s.style.transform = 'translate3d(' + (px * d * 8).toFixed(2) + 'px,' + (py * d * 5).toFixed(2) + 'px,0)';
      });
    }

    // 쇼케이스 — 그림과 글 덩어리가 서로 다른 깊이로
    shows.forEach(function (sec) {
      var r = sec.getBoundingClientRect();
      if (r.bottom < -vh * 0.25 || r.top > vh * 1.25) return;
      var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1 .. 1
      var media = sec.querySelector('.show__media');
      var clump = sec.querySelector('.show__clump');
      if (media) media.style.transform = 'translate3d(0,' + (-p * 42).toFixed(2) + 'px,0)';
      if (clump) clump.style.transform = 'translate3d(' + (px * 5).toFixed(2) + 'px,' + (p * 18 + py * 4).toFixed(2) + 'px,0)';
    });

    // 마지막 장면 배경
    if (contact && contactBg) {
      var cr = contact.getBoundingClientRect();
      if (cr.top < vh && cr.bottom > 0) {
        var cp = (cr.top + cr.height / 2 - vh / 2) / (vh / 2 + cr.height / 2);
        contactBg.style.transform = 'translate3d(' + (px * -8).toFixed(2) + 'px,' + (-cp * 26).toFixed(2) + 'px,0)';
      }
    }
  }

  function onPointer(e) {
    px = (e.clientX / window.innerWidth - 0.5) * 2;
    py = (e.clientY / window.innerHeight - 0.5) * 2;
    requestTick();
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', function () {
    if (small.matches) clearTransforms();
    requestTick();
  }, { passive: true });
  window.addEventListener('pointermove', onPointer, { passive: true });

  requestTick();
})();
