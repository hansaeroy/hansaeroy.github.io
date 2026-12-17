/* 마메든LAB 첫 화면 5종 — 공통 스크립트 */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 등장 리빌 ---------- */
  function initReveal() {
    var targets = document.querySelectorAll("[data-in]");
    if (!targets.length) return;

    if (!("IntersectionObserver" in window) || reduce) {
      targets.forEach(function (el) {
        el.classList.add("is-in");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
    );

    targets.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------- 헤더 헤어라인 ---------- */
  function initScrollState() {
    var body = document.body;
    var last = 0;
    function check() {
      var y = window.scrollY || window.pageYOffset;
      if (y > 40 !== last > 40) {
        body.classList.toggle("is-scrolled", y > 40);
        last = y;
      }
    }
    window.addEventListener("scroll", check, { passive: true });
    check();
  }

  /* ---------- 스크롤 진행률 트래커 ---------- */
  /* stage 안에서 진행률 0~1을 콜백으로 넘긴다. */
  function trackStage(stage, onUpdate) {
    var ticking = false;

    function compute() {
      ticking = false;
      var rect = stage.getBoundingClientRect();
      var vh = window.innerHeight;
      var span = rect.height - vh;
      var p = span > 0 ? -rect.top / span : rect.top <= 0 ? 1 : 0;
      p = Math.max(0, Math.min(1, p));
      onUpdate(p);
    }

    function request() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(compute);
      }
    }

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    compute();
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  /* 구간 사이 진행률을 0~1로 정규화 */
  function range(p, from, to) {
    return clamp01((p - from) / (to - from));
  }

  function outCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function mixColor(c1, c2, t) {
    var a = c1.map(function (v, i) {
      return Math.round(lerp(v, c2[i], t));
    });
    return "rgb(" + a.join(", ") + ")";
  }

  window.HERO = {
    reduce: reduce,
    initReveal: initReveal,
    initScrollState: initScrollState,
    trackStage: trackStage,
    lerp: lerp,
    clamp01: clamp01,
    range: range,
    outCubic: outCubic,
    mixColor: mixColor
  };

  document.addEventListener("DOMContentLoaded", function () {
    initReveal();
    initScrollState();
  });
})();
