/* ==========================================================================
   space-editorial-kit · motion.js
   - D1 히어로 인트로 (미디어 scale 1.08→1 페이드인 + 대각선 워드마크 좌우 슬라이드 인 + 캡션)
   - D2/D5/D7 줄별 스태거 등장, 카드 reveal (IntersectionObserver)
   - D3/D5/D10 이미지 패럴랙스 (rAF)
   - D6 스크롤 연동 터널 패럴랙스 (sticky + 오브제 원근 이동/확대 + 슬로건 고정)
   - 헤더 톤 전환 / 모바일 드로어
   - prefers-reduced-motion: reduce 존중
   ========================================================================== */
(function () {
  'use strict';

  var docEl = document.documentElement;
  var reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobileMQ = window.matchMedia('(max-width: 720px)');
  var reduce = reduceMQ.matches;

  var S = {
    header: null,
    drawer: null,
    introBtn: null,
    parallax: [],
    tunnel: null,
    ticking: false
  };

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function smooth(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /* ------------------------------------------------------------------
     D1 · 히어로 인트로
     ------------------------------------------------------------------ */
  function heroIntro() {
    var hero = document.querySelector('.b-hero');
    var probe = (window.__KIT_INTRO__ = {
      state: 'pending', reduced: false, startedAt: 0, endedAt: 0,
      initial: null, settled: null
    });
    if (!hero) { probe.state = 'none'; return; }

    if (reduce) {
      hero.classList.add('is-ready');
      docEl.dataset.intro = 'static';
      probe.state = 'static';
      probe.reduced = true;
      return;
    }

    var media = hero.querySelector('.b-hero__media');
    var markTop = hero.querySelector('.b-hero__mark--top');
    var markBottom = hero.querySelector('.b-hero__mark--bottom');
    var caption = hero.querySelector('.b-hero__caption');

    function sample() {
      var out = {};
      [['media', media], ['markTop', markTop], ['markBottom', markBottom], ['caption', caption]].forEach(function (pair) {
        if (!pair[1]) return;
        var cs = getComputedStyle(pair[1]);
        out[pair[0]] = { opacity: Math.round(parseFloat(cs.opacity) * 1000) / 1000, transform: cs.transform };
      });
      return out;
    }

    docEl.dataset.intro = 'pending';

    var started = false;
    function start() {
      if (started) return;
      started = true;
      // 안착 전 초기 프레임 기록 (media: scale(1.08)/opacity 0, mark: ±30px/opacity 0 등)
      probe.initial = sample();
      probe.startedAt = Math.round(performance.now());
      hero.classList.add('is-ready');
      probe.state = 'playing';
      docEl.dataset.intro = 'playing';
      window.setTimeout(function () {
        probe.settled = sample();
        probe.endedAt = Math.round(performance.now());
        probe.state = 'done';
        docEl.dataset.intro = 'done';
      }, 2500);
    }

    function go() {
      requestAnimationFrame(function () { requestAnimationFrame(start); });
    }

    var img = media ? media.querySelector('img') : null;
    if (img && typeof img.decode === 'function') {
      img.decode().then(go).catch(go);
    } else {
      go();
    }
    // 이미지 디코드가 늦어져도 0.7초 안에는 인트로가 시작됩니다.
    window.setTimeout(go, 700);
  }

  /* ------------------------------------------------------------------
     Reveal (D2·D4·D5·D7·D8·D9·D10)
     ------------------------------------------------------------------ */
  function setupReveals() {
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal, .reveal-lines'));
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     Parallax (D3·D5·D10)
     ------------------------------------------------------------------ */
  function setupParallax() {
    S.parallax = Array.prototype.map.call(document.querySelectorAll('.js-parallax'), function (el) {
      return { el: el, img: el.querySelector('img') };
    });
  }

  function updateParallax() {
    if (!S.parallax.length) return;
    var vh = window.innerHeight;
    S.parallax.forEach(function (p) {
      var r = p.el.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      var center = r.top + r.height / 2;
      var prog = clamp((vh / 2 - center) / (vh / 2 + r.height / 2), -1, 1);
      p.el.style.setProperty('--par', (reduce ? 0 : -prog * 6).toFixed(2));
    });
  }

  /* ------------------------------------------------------------------
     D6 · 터널 패럴랙스
     ------------------------------------------------------------------ */
  function tunnelConfig() {
    var content = (window.KitApp && window.KitApp.content) || window.KIT_CONTENT || {};
    var cfg = null;
    (content.sections || []).forEach(function (s) { if (s && s.type === 'D6') cfg = s; });
    return cfg;
  }

  function setupTunnel() {
    var sec = document.querySelector('.b-tunnel');
    if (!sec) { S.tunnel = null; return; }
    var cfg = tunnelConfig();
    var src = (cfg && cfg.objects) || [];
    var objects = Array.prototype.map.call(sec.querySelectorAll('.t-obj'), function (el, i) {
      var o = src[i] || {};
      return {
        el: el,
        start: typeof o.start === 'number' ? o.start : i * 0.1,
        angle: ((typeof o.angle === 'number' ? o.angle : i * 45) * Math.PI) / 180,
        spread: typeof o.spread === 'number' ? o.spread : 0.85,
        scale: typeof o.scale === 'number' ? o.scale : 1,
        desktopOnly: el.hasAttribute('data-desktop-only')
      };
    });
    S.tunnel = {
      sec: sec,
      objects: objects,
      lines: sec.querySelector('.tunnel-lines'),
      words: Array.prototype.slice.call(sec.querySelectorAll('.tunnel-slogan span')),
      sticky: sec.querySelector('.tunnel-sticky'),
      p: -1
    };
    if (reduce) renderTunnel(0.62);
  }

  function renderTunnel(p) {
    var T = S.tunnel;
    if (!T) return;
    if (T.p >= 0 && Math.abs(p - T.p) < 0.0004) return;
    T.p = p;

    var mobile = mobileMQ.matches;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var R = Math.min(vw, vh) * (mobile ? 0.64 : 0.62);

    T.sec.style.setProperty('--spread', smooth(0, 0.8, p).toFixed(3));
    T.sec.dataset.progress = p.toFixed(4);

    T.objects.forEach(function (o) {
      if (mobile && o.desktopOnly) return;
      var t = clamp((p - o.start) / (1 - o.start), 0, 1);
      var approach = Math.pow(t, 1.05);
      var dist = (0.04 + 0.96 * approach) * o.spread * R;
      var x = Math.cos(o.angle) * dist;
      var y = Math.sin(o.angle) * dist;
      var sc = o.scale * (0.1 + 2.0 * Math.pow(t, 2.0));
      var op = Math.min(smooth(0.1, 0.5, t), 1 - smooth(0.74, 0.96, t));
      o.el.style.transform =
        'translate(-50%,-50%) translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')';
      o.el.style.opacity = op.toFixed(3);
      o.el.dataset.t = t.toFixed(3);
    });

    if (T.lines) {
      var ls = 0.86 + 0.46 * smooth(0, 1, p);
      T.lines.style.transform = 'translate(-50%,-50%) scale(' + ls.toFixed(4) + ')';
      T.lines.style.opacity = (0.26 + 0.32 * smooth(0, 0.55, p)).toFixed(3);
    }

    var n = T.words.length;
    T.words.forEach(function (w, i) {
      var startW = i * (0.55 / Math.max(1, n));
      var op = clamp((p * 1.35 - startW) / 0.22, 0.12, 1);
      w.style.opacity = op.toFixed(3);
    });
  }

  function updateTunnel() {
    var T = S.tunnel;
    if (!T || reduce) return;
    var r = T.sec.getBoundingClientRect();
    var vh = window.innerHeight;
    var runway = T.sec.offsetHeight - vh;
    if (runway <= 0) { renderTunnel(0); return; }
    var p = clamp(-r.top / runway, 0, 1);
    renderTunnel(p);
  }

  /* ------------------------------------------------------------------
     Header 톤 전환 + stuck
     ------------------------------------------------------------------ */
  function updateHeader() {
    var h = S.header;
    if (!h) return;
    var y = window.scrollY || window.pageYOffset || 0;
    h.classList.toggle('is-stuck', y > 24);

    var tone = 'dark';
    var blocks = document.querySelectorAll('#app [data-tone]');
    for (var i = 0; i < blocks.length; i++) {
      var r = blocks[i].getBoundingClientRect();
      if (r.top <= 40 && r.bottom > 40) {
        tone = blocks[i].getAttribute('data-tone') === 'light' ? 'light' : 'dark';
        break;
      }
    }
    if (h.getAttribute('data-tone') !== tone) h.setAttribute('data-tone', tone);
  }

  /* ------------------------------------------------------------------
     모바일 드로어
     ------------------------------------------------------------------ */
  function setupMenu() {
    var drawer = S.drawer;
    var btn = document.querySelector('.site-header__menu-btn');
    if (!drawer || !btn) return;
    var closeBtn = drawer.querySelector('.drawer__close');

    function open() {
      drawer.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      docEl.classList.add('menu-open');
      if (closeBtn) closeBtn.focus();
    }
    function close() {
      drawer.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      docEl.classList.remove('menu-open');
      btn.focus();
    }
    S.openMenu = open;
    S.closeMenu = close;

    btn.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    drawer.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a')) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hidden) close();
    });
  }

  /* ------------------------------------------------------------------
     Scroll loop
     ------------------------------------------------------------------ */
  function update() {
    updateHeader();
    updateParallax();
    updateTunnel();
  }

  function requestUpdate() {
    if (S.ticking) return;
    S.ticking = true;
    requestAnimationFrame(function () {
      S.ticking = false;
      update();
    });
  }

  function init() {
    docEl.classList.toggle('reduced', reduce);
    S.header = document.getElementById('siteHeader');
    S.drawer = document.getElementById('menuDrawer');

    setupMenu();
    setupReveals();
    setupParallax();
    setupTunnel();
    heroIntro();
    update();

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('load', requestUpdate);
    window.setTimeout(requestUpdate, 400);
  }

  window.KitMotion = {
    init: init,
    update: update,
    state: S,
    get reduced() { return reduce; }
  };
})();
