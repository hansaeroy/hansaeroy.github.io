/* ==========================================================================
   space-editorial-kit · kit.js
   content.json 데이터를 받아 D1–D11 블록을 DOM으로 렌더링합니다.
   (모션은 motion.js, 스타일은 blocks.css)
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- 인라인 SVG 에셋 (외부 핫링크 없음) ---------- */
  var ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8h11M9.5 4l4 4-4 4"/></svg>';

  var TUNNEL_LINES =
    '<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">' +
    '<circle cx="720" cy="450" r="318"/>' +
    '<circle cx="720" cy="450" r="284" opacity=".5"/>' +
    '<g opacity=".55">' +
    '<path d="M720 132V768M434 450H1006"/>' +
    '<path d="M520 224C600 314 600 586 520 676"/>' +
    '<path d="M920 224C840 314 840 586 920 676"/>' +
    '<path d="M446 368C548 414 892 414 994 368"/>' +
    '<path d="M446 532C548 486 892 486 994 532"/>' +
    '</g>' +
    '<path d="M-30 176C220 66 480 92 720 150C960 208 1220 104 1470 62"/>' +
    '<path d="M-30 218C220 108 480 134 720 192C960 250 1220 146 1470 104" opacity=".65"/>' +
    '<path d="M-30 260C220 150 480 176 720 234C960 292 1220 188 1470 146" opacity=".4"/>' +
    '<path d="M72 -20V920M100 -20V920" opacity=".5"/>' +
    '<path d="M1340 -20V920M1368 -20V920" opacity=".5"/>' +
    '<path d="M0 792H1440" opacity=".45"/>' +
    '</g></svg>';

  var GLYPHS = {
    giwa:
      '<svg viewBox="0 0 240 152" aria-hidden="true"><path d="M6 112Q120 14 234 112L234 130Q120 36 6 130Z" fill="currentColor"/>' +
      '<circle cx="48" cy="116" r="12" fill="currentColor"/><circle cx="86" cy="98" r="12" fill="currentColor"/>' +
      '<circle cx="120" cy="91" r="12" fill="currentColor"/><circle cx="154" cy="98" r="12" fill="currentColor"/>' +
      '<circle cx="192" cy="116" r="12" fill="currentColor"/></svg>',
    moonjar:
      '<svg viewBox="0 0 200 220" aria-hidden="true"><path d="M100 12c7 0 13 6 13 14 0 6-3 11-6 14 32 12 54 44 54 86 0 48-27 82-61 82s-61-34-61-82c0-42 22-74 54-86-3-3-6-8-6-14 0-8 6-14 13-14z" fill="currentColor"/>' +
      '<path d="M66 130c2-24 14-42 32-52" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="7" stroke-linecap="round"/></svg>',
    lantern:
      '<svg viewBox="0 0 140 232" aria-hidden="true"><rect x="50" y="6" width="40" height="13" rx="4" fill="currentColor"/>' +
      '<path d="M44 28h52l16 26v74l-16 26H44L28 128V54z" fill="currentColor"/>' +
      '<rect x="60" y="182" width="20" height="10" fill="currentColor"/>' +
      '<path d="M60 192h20l-5 34h-10z" fill="currentColor" opacity=".6"/>' +
      '<g stroke="rgba(0,0,0,.32)" stroke-width="4"><path d="M46 86h48M46 108h48M70 28v154"/></g></svg>',
    window:
      '<svg viewBox="0 0 220 220" aria-hidden="true"><path fill-rule="evenodd" d="M110 8a102 102 0 1 0 0 204 102 102 0 0 0 0-204zM110 24a86 86 0 1 1 0 172 86 86 0 0 1 0-172z" fill="currentColor"/>' +
      '<rect x="103" y="8" width="14" height="204" fill="currentColor"/><rect x="8" y="103" width="204" height="14" fill="currentColor"/>' +
      '<circle cx="110" cy="110" r="42" fill="none" stroke="currentColor" stroke-width="10"/></svg>',
    pine:
      '<svg viewBox="0 0 260 232" aria-hidden="true"><path d="M18 218C82 190 130 140 158 64" fill="none" stroke="currentColor" stroke-width="13" stroke-linecap="round"/>' +
      '<path d="M132 136c30-8 46-24 52-42" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>' +
      '<ellipse cx="92" cy="132" rx="56" ry="24" transform="rotate(-26 92 132)" fill="currentColor"/>' +
      '<ellipse cx="152" cy="68" rx="62" ry="27" transform="rotate(-20 152 68)" fill="currentColor"/>' +
      '<ellipse cx="202" cy="126" rx="42" ry="20" transform="rotate(-12 202 126)" fill="currentColor"/></svg>',
    teapot:
      '<svg viewBox="0 0 250 190" aria-hidden="true"><path d="M62 74h116c12 0 18 10 18 22 0 42-26 70-76 70s-76-28-76-70c0-12 6-22 18-22z" fill="currentColor"/>' +
      '<path d="M194 86c26 2 42 20 46 46l-16 4c-4-20-14-30-34-34z" fill="currentColor"/>' +
      '<path d="M64 92c-28-4-42 10-42 26 0 16 12 28 32 26l4-14c-12 2-20-4-22-12-2-10 6-14 28-12z" fill="currentColor"/>' +
      '<rect x="106" y="52" width="40" height="14" rx="7" fill="currentColor"/><circle cx="126" cy="44" r="9" fill="currentColor"/></svg>',
    cushion:
      '<svg viewBox="0 0 220 220" aria-hidden="true"><path d="M58 20h104c21 0 38 17 38 38v104c0 21-17 38-38 38H58c-21 0-38-17-38-38V58c0-21 17-38 38-38z" fill="currentColor"/>' +
      '<rect x="46" y="46" width="128" height="128" rx="22" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="6"/>' +
      '<circle cx="110" cy="110" r="13" fill="rgba(0,0,0,.32)"/></svg>',
    books:
      '<svg viewBox="0 0 230 210" aria-hidden="true"><rect x="14" y="150" width="200" height="28" rx="5" fill="currentColor"/>' +
      '<rect x="34" y="116" width="172" height="26" rx="5" fill="currentColor" opacity=".8"/>' +
      '<rect x="22" y="84" width="190" height="26" rx="5" fill="currentColor" opacity=".62"/>' +
      '<rect x="140" y="18" width="24" height="62" rx="5" fill="currentColor"/>' +
      '<rect x="170" y="34" width="24" height="46" rx="5" fill="currentColor" opacity=".7"/></svg>',
    fallback:
      '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="currentColor"/></svg>'
  };

  var ICONS = {
    material:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="24" cy="24" r="19"/><circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="1.6" fill="currentColor" stroke="none"/></svg>',
    light:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="20" r="8"/><path d="M24 4v5M24 31v5M8 20h5M35 20h5M12.7 8.7l3.5 3.5M31.8 27.8l3.5 3.5M35.3 8.7l-3.5 3.5M16.2 27.8l-3.5 3.5"/><path d="M10 42h28"/></svg>',
    time:
      '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M29 6a17 17 0 1 0 12 29 14 14 0 1 1-12-29z"/><path d="M37 12v6M34 15h6"/></svg>'
  };

  /* ---------- 유틸 ---------- */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pill(cta, variant, withArrow) {
    if (!cta || !cta.label) return '';
    var href = cta.href || '#';
    var ext = /^https?:/i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
    return (
      '<a class="pill ' + (variant || 'pill--cream') + '" href="' + esc(href) + '"' + ext + '>' +
      '<span>' + esc(cta.label) + '</span>' +
      (withArrow === false ? '' : ARROW) +
      '</a>'
    );
  }

  function applyTheme(theme) {
    if (!theme) return;
    var root = document.documentElement;
    Object.keys(theme).forEach(function (k) {
      root.style.setProperty('--' + k, String(theme[k]));
    });
  }

  /* ---------- 블록 렌더러 D1–D11 ---------- */
  var BLOCKS = {
    /* D1 · 대각선 분할 워드마크 + 풀블리드 히어로 */
    D1: function (s, c) {
      var b = c.brand || {};
      var cap = s.caption || [];
      var capHtml = cap
        .map(function (line, i) {
          if (i === 0 && cap.length > 1) {
            return '<p class="b-hero__line b-hero__line--sub">' + esc(line) + '</p>';
          }
          return '<h1 class="b-hero__line b-hero__line--main">' + esc(line) + '</h1>';
        })
        .join('');
      return (
        '<section class="block b-hero" id="' + esc(s.id) + '" data-block="D1" data-tone="dark">' +
        '<div class="b-hero__media"><img src="' + esc(s.image) + '" alt="' + esc(s.imageAlt || '') + '" fetchpriority="high" decoding="async"></div>' +
        '<div class="b-hero__curtain" aria-hidden="true">' +
        '<span class="b-hero__curtain-panel b-hero__curtain-panel--left"></span>' +
        '<span class="b-hero__curtain-panel b-hero__curtain-panel--right"></span>' +
        '</div>' +
        '<p class="b-hero__mark b-hero__mark--top" aria-hidden="true">' + esc(s.markTop || b.markTop || '') + '</p>' +
        '<p class="b-hero__mark b-hero__mark--bottom" aria-hidden="true">' + esc(s.markBottom || b.markBottom || '') + '</p>' +
        '<div class="b-hero__caption">' +
        (s.eyebrow ? '<p class="eyebrow b-hero__eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
        capHtml +
        pill(s.cta, 'pill--cream') +
        '</div>' +
        '</section>'
      );
    },

    /* D2 · 계단식 빅텍스트 (줄별 스태거 등장) */
    D2: function (s) {
      var lines = (s.lines || [])
        .map(function (ln, i) {
          return (
            '<span class="b-bigtext__line rv-line" style="--i:' + i + ';--ind:' + (Number(ln.indent) || 0) + '">' +
            esc(ln.text) +
            '</span>'
          );
        })
        .join('');
      return (
        '<section class="block b-bigtext" id="' + esc(s.id) + '" data-block="D2" data-tone="dark">' +
        '<div class="wrap">' +
        (s.label ? '<p class="eyebrow b-bigtext__label">' + esc(s.label) + '</p>' : '') +
        '<p class="b-bigtext__lines reveal-lines">' + lines + '</p>' +
        '</div>' +
        '</section>'
      );
    },

    /* D3 · 중앙 화보 브레이크 (스크롤 패럴랙스) */
    D3: function (s) {
      return (
        '<section class="block b-break" id="' + esc(s.id) + '" data-block="D3" data-tone="dark">' +
        '<div class="wrap">' +
        '<figure class="b-break__frame js-parallax reveal">' +
        '<img src="' + esc(s.image) + '" alt="' + esc(s.imageAlt || '') + '" loading="lazy" decoding="async">' +
        '<figcaption class="b-break__caption">' +
        (s.captionTop ? '<span>' + esc(s.captionTop) + '</span>' : '') +
        (s.captionBottom ? '<span>' + esc(s.captionBottom) + '</span>' : '') +
        '</figcaption>' +
        '</figure>' +
        '</div>' +
        '</section>'
      );
    },

    /* D4 · 2열 스태거 공간 그리드 */
    D4: function (s) {
      var cards = (s.spaces || []).map(function (sp, i) {
        var aspect = sp.aspect === 'portrait' ? 'portrait' : 'landscape';
        var meta = (sp.meta || [])
          .map(function (m) {
            return '<span>' + esc(m) + '</span>';
          })
          .join('');
        return (
          '<article class="card reveal" style="--ord:' + i + ';--rd:' + (i % 2) * 90 + 'ms">' +
          '<div class="card__media card__media--' + aspect + '">' +
          '<img src="' + esc(sp.image) + '" alt="' + esc(sp.alt || sp.name || '') + '" loading="lazy" decoding="async">' +
          '</div>' +
          '<div class="card__foot">' +
          '<div class="card__row">' +
          '<h3 class="card__name">' + esc(sp.name) + (sp.en ? '<span class="card__en">' + esc(sp.en) + '</span>' : '') + '</h3>' +
          (meta ? '<p class="card__meta">' + meta + '</p>' : '') +
          '</div>' +
          (sp.blurb ? '<p class="card__blurb">' + esc(sp.blurb) + '</p>' : '') +
          '</div>' +
          '</article>'
        );
      });
      var colA = cards.filter(function (_, i) { return i % 2 === 0; }).join('');
      var colB = cards.filter(function (_, i) { return i % 2 === 1; }).join('');
      return (
        '<section class="block b-spaces" id="' + esc(s.id) + '" data-block="D4" data-tone="dark">' +
        '<div class="wrap">' +
        '<div class="b-spaces__head">' +
        (s.label ? '<p class="b-spaces__label">' + esc(s.label) + '</p>' : '<span></span>') +
        (s.title ? '<h2 class="b-spaces__title">' + esc(s.title) + '</h2>' : '') +
        '</div>' +
        '<div class="spaces-grid">' +
        '<div class="spaces-col">' + colA + '</div>' +
        (colB ? '<div class="spaces-col">' + colB + '</div>' : '') +
        '</div>' +
        '</div>' +
        '</section>'
      );
    },

    /* D5 · 호스트 1인칭 블록 */
    D5: function (s) {
      var heading = (s.heading || [])
        .map(function (line, i) {
          return '<span class="rv-line" style="--i:' + i + '">' + esc(line) + '</span>';
        })
        .join('');
      var cap = s.caption || [];
      return (
        '<section class="block b-host" id="' + esc(s.id) + '" data-block="D5" data-tone="dark">' +
        '<div class="wrap b-host__grid">' +
        '<div class="b-host__head">' +
        (s.eyebrow ? '<p class="eyebrow b-host__eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
        '<h2 class="b-host__heading reveal-lines">' + heading + '</h2>' +
        '</div>' +
        '<figure class="b-host__fig reveal" style="--rd:120ms">' +
        '<div class="js-parallax"><img src="' + esc(s.image) + '" alt="' + esc(s.imageAlt || '') + '" loading="lazy" decoding="async"></div>' +
        (cap.length
          ? '<figcaption><strong>' + esc(cap[0]) + '</strong>' + (cap[1] ? '<span>' + esc(cap[1]) + '</span>' : '') + '</figcaption>'
          : '') +
        '</figure>' +
        '<p class="b-host__body reveal" style="--rd:120ms">' + esc(s.body) + '</p>' +
        (s.cta ? '<div class="b-host__cta reveal" style="--rd:220ms">' + pill(s.cta, 'pill--cream') + '</div>' : '') +
        '</div>' +
        '</section>'
      );
    },

    /* D6 · 스크롤 연동 터널 패럴랙스 */
    D6: function (s) {
      var objs = (s.objects || [])
        .map(function (o, i) {
          var glyph = GLYPHS[o.glyph] || GLYPHS.fallback;
          var hasImg = !!(o.image && String(o.image).trim());
          var inner = hasImg
            ? '<img class="t-obj__img" src="' + esc(o.image) + '" alt="' + esc(o.alt || '') + '" loading="eager" decoding="async" draggable="false">'
            : glyph;
          return (
            '<div class="t-obj t-obj--' + esc(o.glyph) + (hasImg ? ' t-obj--img' : '') + '" data-obj="' + i + '"' +
            (o.mobile === false ? ' data-desktop-only="1"' : '') +
            '>' + inner + '</div>'
          );
        })
        .join('');
      var words = (s.slogan || [])
        .map(function (w, i) {
          return '<span data-word="' + i + '">' + esc(w) + '</span>';
        })
        .join('');
      return (
        '<section class="block b-tunnel" id="' + esc(s.id) + '" data-block="D6" data-tone="dark" ' +
        'style="--tunnel-h:' + esc(s.height || '500vh') + ';--tunnel-h-mobile:' + esc(s.heightMobile || '380vh') + '">' +
        '<div class="tunnel-sticky">' +
        '<div class="tunnel-stage" aria-hidden="true">' +
        '<div class="tunnel-lines">' + TUNNEL_LINES + '</div>' +
        '<div class="tunnel-objs">' + objs + '</div>' +
        '<div class="tunnel-vignette"></div>' +
        '</div>' +
        (s.eyebrow ? '<p class="tunnel-eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
        '<h2 class="tunnel-slogan" aria-label="' + esc((s.slogan || []).join(' ')) + '">' + words + '</h2>' +
        '</div>' +
        '</section>'
      );
    },

    /* D7 · 라이트 반전 인용 */
    D7: function (s) {
      var lines = (s.lines || []).map(function (ln, i, arr) {
        var soft = i === arr.length - 1 ? ' is-soft' : '';
        return (
          '<span class="b-quote__line rv-line' + soft + '" style="--i:' + i + ';--ind:' + (Number(ln.indent) || 0) + '">' +
          esc(ln.text) +
          '</span>'
        );
      }).join('');
      return (
        '<section class="block b-quote" id="' + esc(s.id) + '" data-block="D7" data-tone="light">' +
        '<div class="wrap">' +
        (s.label ? '<p class="eyebrow b-quote__label">' + esc(s.label) + '</p>' : '') +
        '<p class="b-quote__lines reveal-lines">' + lines + '</p>' +
        (s.signature ? '<p class="b-quote__signature reveal">— ' + esc(s.signature) + '</p>' : '') +
        '</div>' +
        '</section>'
      );
    },

    /* D8 · 철학 3카드 */
    D8: function (s) {
      var cards = (s.cards || []).map(function (card, i) {
        var variant = ['dark', 'accent', 'outline'].indexOf(card.variant) >= 0 ? card.variant : 'dark';
        var icon = ICONS[card.icon] || ICONS.material;
        return (
          '<article class="phil-card phil-card--' + variant + ' reveal" style="--rd:' + i * 110 + 'ms">' +
          '<div class="phil-card__top"><span class="phil-card__no">' + esc(card.no || ('0' + (i + 1))) + '</span>' +
          '<span class="phil-card__icon">' + icon + '</span></div>' +
          '<h3 class="phil-card__title">' + esc(card.title) + '</h3>' +
          '<p class="phil-card__body">' + esc(card.body) + '</p>' +
          '</article>'
        );
      }).join('');
      return (
        '<section class="block b-philosophy" id="' + esc(s.id) + '" data-block="D8" data-tone="light">' +
        '<div class="wrap">' +
        '<div class="b-philosophy__head">' +
        (s.title ? '<h2 class="b-philosophy__title">' + esc(s.title) + '</h2>' : '') +
        (s.eyebrow ? '<p class="eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
        '</div>' +
        '<div class="phil-grid">' + cards + '</div>' +
        '</div>' +
        '</section>'
      );
    },

    /* D9 · 리뷰 마퀴 + 가로 카드 + 평점 */
    D9: function (s) {
      var phrase = '<span>' + esc(s.marquee || '') + '</span><span class="marquee__sep" aria-hidden="true">' + esc(s.marqueeSeparator || '✳︎') + '</span>';
      var group = '<div class="marquee__group">' + new Array(5).join(phrase) + '</div>';
      var cards = (s.cards || []).map(function (r, i) {
        return (
          '<article class="review-card reveal" style="--rd:' + i * 70 + 'ms">' +
          '<div class="review-card__score"><span class="review-card__num">' + esc(r.score || '5.0') + '</span>' +
          '<span class="review-card__of">/ 5</span><span class="review-card__stars" aria-hidden="true">★★★★★</span></div>' +
          '<blockquote class="review-card__text">' + esc(r.text) + '</blockquote>' +
          '<footer class="review-card__by"><span class="review-card__author">' + esc(r.author) + '</span>' +
          (r.meta ? '<span class="review-card__meta">' + esc(r.meta) + '</span>' : '') + '</footer>' +
          '</article>'
        );
      }).join('');
      var stats = (s.stats || []).map(function (st, i) {
        return (
          '<div class="stat reveal" style="--rd:' + i * 90 + 'ms">' +
          '<p class="stat__value">' + esc(st.value) + '</p>' +
          '<p class="stat__label">' + esc(st.label) + '</p>' +
          '</div>'
        );
      }).join('');
      return (
        '<section class="block b-reviews" id="' + esc(s.id) + '" data-block="D9" data-tone="light">' +
        '<div class="marquee" role="marquee" aria-label="' + esc(s.marquee || '') + '">' +
        '<div class="marquee__track" aria-hidden="true">' + group + group + '</div>' +
        '</div>' +
        '<div class="reviews-rail">' + cards + '</div>' +
        '<div class="wrap"><div class="reviews-stats">' + stats + '</div></div>' +
        '</section>'
      );
    },

    /* D10 · 위치 블록 */
    D10: function (s) {
      var meta = (s.meta || [])
        .map(function (m) {
          return '<li>' + esc(m) + '</li>';
        })
        .join('');
      var cap = s.caption || [];
      return (
        '<section class="block b-location" id="' + esc(s.id) + '" data-block="D10" data-tone="light">' +
        '<div class="wrap b-location__grid">' +
        '<div class="b-location__text">' +
        (s.eyebrow ? '<p class="eyebrow b-location__eyebrow">' + esc(s.eyebrow) + '</p>' : '') +
        '<h2 class="b-location__title reveal">' + esc(s.title) + '</h2>' +
        '<p class="b-location__body reveal">' + esc(s.body) + '</p>' +
        (meta ? '<ul class="b-location__meta reveal">' + meta + '</ul>' : '') +
        (s.cta ? '<div class="b-location__cta reveal">' + pill(s.cta, 'pill--ink') + '</div>' : '') +
        '</div>' +
        '<figure class="b-location__fig reveal" style="--rd:100ms">' +
        '<div class="js-parallax"><img src="' + esc(s.image) + '" alt="' + esc(s.imageAlt || '') + '" loading="lazy" decoding="async"></div>' +
        (cap.length
          ? '<figcaption><span>' + esc(cap[0]) + '</span>' + (cap[1] ? '<span>' + esc(cap[1]) + '</span>' : '') + '</figcaption>'
          : '') +
        '</figure>' +
        '</div>' +
        '</section>'
      );
    },

    /* D11 · 컬러 푸터 + 대형 워드마크 */
    D11: function (s, c) {
      var cols = (s.columns || []).map(function (col, i) {
        var links = (col.links || []).map(function (l) {
          var ext = /^https?:/i.test(l.href || '') ? ' target="_blank" rel="noopener noreferrer"' : '';
          return '<li><a href="' + esc(l.href || '#') + '"' + ext + '>' + esc(l.label) + '</a></li>';
        }).join('');
        return (
          '<div class="b-footer__col"><h3><span class="no">' + esc(col.no || (i + 1)) + '</span>' + esc(col.title) + '</h3>' +
          '<ul>' + links + '</ul></div>'
        );
      }).join('');
      var legal = (s.legal || []).map(function (l) {
        return '<a href="' + esc(l.href || '#') + '">' + esc(l.label) + '</a>';
      }).join('');
      return (
        '<footer class="block b-footer" id="' + esc(s.id) + '" data-block="D11" data-tone="footer">' +
        '<div class="wrap">' +
        (s.intro ? '<p class="b-footer__intro">' + esc(s.intro) + '</p>' : '') +
        '<div class="b-footer__cols">' + cols + '</div>' +
        '</div>' +
        '<div class="b-footer__mark" aria-hidden="true"><span>' + esc(s.wordmark || (c.brand && c.brand.wordmark) || '') + '</span></div>' +
        '<div class="wrap b-footer__bottom">' +
        '<span>' + esc(s.bottomNote || '') + '</span>' +
        (legal ? '<span class="b-footer__legal">' + legal + '</span>' : '') +
        '<span>' + esc(s.credit || '') + '</span>' +
        '</div>' +
        '</footer>'
      );
    }
  };

  /* ---------- 헤더 + 모바일 드로어 ---------- */
  function renderHeader(c) {
    var b = c.brand || {};
    var nav = (c.nav || [])
      .map(function (n) {
        return '<a href="' + esc(n.href) + '">' + esc(n.label) + '</a>';
      })
      .join('');
    return (
      '<a class="site-header__brand" href="#top" aria-label="' + esc(b.nameKo || b.wordmark || '홈') + ' 처음으로">' +
      '<span class="site-header__brand-ko">' + esc(b.nameKo || '') + '</span>' +
      '<span class="site-header__brand-en">' + esc(b.wordmark || '') + '</span>' +
      '</a>' +
      '<nav class="site-header__nav" aria-label="주요 메뉴">' + nav + '</nav>' +
      '<div class="site-header__actions">' +
      (b.ctaLabel ? '<a class="pill pill--header" href="' + esc(b.ctaHref || '#') + '">' + esc(b.ctaLabel) + '</a>' : '') +
      '<button class="site-header__menu-btn" type="button" aria-expanded="false" aria-controls="menuDrawer">' +
      '<span>' + esc(b.menuLabel || '메뉴') + '</span><span class="bars" aria-hidden="true"><i></i><i></i></span>' +
      '</button>' +
      '</div>'
    );
  }

  function renderDrawer(c) {
    var b = c.brand || {};
    var nav = (c.nav || [])
      .map(function (n, i) {
        return '<a href="' + esc(n.href) + '"><span class="no">0' + (i + 1) + '</span>' + esc(n.label) + '</a>';
      })
      .join('');
    return (
      '<div class="drawer__top">' +
      '<span class="site-header__brand-ko">' + esc(b.nameKo || '') + '</span>' +
      '<button class="drawer__close" type="button" aria-label="' + esc(b.closeLabel || '닫기') + '">' +
      '<span>' + esc(b.closeLabel || '닫기') + '</span><span aria-hidden="true">✕</span>' +
      '</button>' +
      '</div>' +
      (b.menuTitle ? '<p class="drawer__title">' + esc(b.menuTitle) + '</p>' : '') +
      '<nav class="drawer__nav" aria-label="모바일 메뉴">' + nav + '</nav>' +
      '<div class="drawer__foot">' +
      (b.ctaLabel ? '<a class="pill pill--cream" href="' + esc(b.ctaHref || '#') + '"><span>' + esc(b.ctaLabel) + '</span>' + ARROW + '</a>' : '') +
      (b.tagline ? '<p class="drawer__contact">' + esc(b.tagline) + '</p>' : '') +
      '</div>'
    );
  }

  /* ---------- 공개 API ---------- */
  var KitApp = {
    content: null,
    glyphs: GLYPHS,
    render: function (content) {
      KitApp.content = content;
      applyTheme(content.theme);

      if (content.meta) {
        if (content.meta.title) document.title = content.meta.title;
        if (content.meta.description) {
          var md = document.querySelector('meta[name="description"]');
          if (md) md.setAttribute('content', content.meta.description);
        }
        if (content.meta.lang) document.documentElement.lang = content.meta.lang;
      }

      var header = document.getElementById('siteHeader');
      var drawer = document.getElementById('menuDrawer');
      var app = document.getElementById('app');
      if (header) header.innerHTML = renderHeader(content);
      if (drawer) drawer.innerHTML = renderDrawer(content);

      var sections = (content.sections || []).filter(function (s) {
        return s && s.enabled !== false && BLOCKS[s.type];
      });
      if (app) {
        app.innerHTML = sections
          .map(function (s) {
            return BLOCKS[s.type](s, content);
          })
          .join('');
      }
      return sections.map(function (s) {
        return s.type;
      });
    }
  };

  window.KitApp = KitApp;
})();
