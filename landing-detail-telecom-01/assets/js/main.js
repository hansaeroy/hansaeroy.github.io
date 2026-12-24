/* =====================================================================
   속시원통신 (가상 시안) — main.js
   data.js(window.SUXI_DATA) 하나만 읽어 모든 숫자·목록을 렌더링합니다.
   외부 라이브러리 없음: IntersectionObserver 순차 등장 · 카운터 · CSS 마퀴
   ===================================================================== */
(function () {
  'use strict';

  var D = window.SUXI_DATA;
  if (!D) return;

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js-ready');

  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function isReduce() { return !!(reduceMQ && reduceMQ.matches); }
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function fmt(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function won(n) { return fmt(n) + '원'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function findById(rows, id) {
    for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
    return null;
  }

  /* ---------- data path resolver (data-bind="a.b.c", ops.<key>.value) ---------- */
  function resolvePath(path) {
    var parts = String(path).split('.');
    var cur = D;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (cur == null) return '';
      if (Array.isArray(cur)) {
        var found = null;
        for (var j = 0; j < cur.length; j++) if (cur[j] && cur[j].key === p) { found = cur[j]; break; }
        if (found) { cur = found; continue; }
        cur = cur[Number(p)];
        continue;
      }
      cur = cur[p];
    }
    return cur == null ? '' : cur;
  }
  function bindText() {
    $$('[data-bind]').forEach(function (el) {
      var v = resolvePath(el.getAttribute('data-bind'));
      if (v !== '' && v != null) el.textContent = String(v);
    });
  }

  /* ---------- quote engine (single source: calculator data) ---------- */
  function calcQuote(carrierId, speedId, bundleId) {
    var c = findById(D.calculator.carriers, carrierId) || D.calculator.carriers[0];
    var s = findById(D.calculator.speeds, speedId) || D.calculator.speeds[0];
    var b = findById(D.calculator.bundles, bundleId) || D.calculator.bundles[0];
    var months = D.calculator.months;
    var monthly = s.monthly + c.monthlyDelta + b.monthlyAdd;
    var cash = s.cash + b.cashAdd;
    var discountTotal = b.monthlyDiscount * months;
    var rentalSupport = b.rentalSupport;
    return {
      carrier: c, speed: s, bundle: b, months: months,
      monthly: monthly, cash: cash, monthlyDiscount: b.monthlyDiscount,
      discountTotal: discountTotal, rentalSupport: rentalSupport,
      benefitTotal: cash + discountTotal + rentalSupport
    };
  }
  function maxQuote() {
    var best = null;
    D.calculator.carriers.forEach(function (c) {
      D.calculator.speeds.forEach(function (s) {
        D.calculator.bundles.forEach(function (b) {
          var q = calcQuote(c.id, s.id, b.id);
          if (!best || q.benefitTotal > best.benefitTotal) best = q;
        });
      });
    });
    return best;
  }
  function packageQuote(p) { return calcQuote(p.pick.carrier, p.pick.speed, p.pick.bundle); }
  function countTarget(key) {
    if (key === 'hero.total') return maxQuote().benefitTotal;
    var v = Number(resolvePath(key));
    return isNaN(v) ? 0 : v;
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('is-on'); }, 3400);
  }

  /* ---------- smooth scroll helper ---------- */
  function scrollToEl(el) {
    if (!el || !el.scrollIntoView) return;
    el.scrollIntoView({ behavior: isReduce() ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- apply form bridge (set from calculator / install / packages / rental) ---------- */
  var applyForm = {
    setProduct: function (id) {
      var sel = $('#apply-product'); if (!sel) return;
      sel.value = id;
      if (sel.value !== id) sel.value = '';
      var err = doc.getElementById('apply-product-err'); if (err) err.textContent = '';
      sel.removeAttribute('aria-invalid');
    },
    setDate: function (text) { var el = $('#apply-date'); if (el) el.value = text; },
    setMemo: function (text) { var el = $('#apply-memo'); if (el) el.value = text; }
  };

  /* ---------- HERO ---------- */
  function renderHero() {
    var q = maxQuote();
    var trust = $('#hero-trust');
    if (trust) trust.innerHTML = D.hero.trust.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    var lbl = D.hero.breakdownLabels;
    var bd = $('#hero-breakdown');
    if (bd) {
      bd.innerHTML =
        '<div class="receipt__row"><dt>' + esc(lbl.cash) + '</dt><dd>' + won(q.cash) + '</dd></div>' +
        '<div class="receipt__row"><dt>' + esc(lbl.discount) + '</dt><dd>' + won(q.discountTotal) + '<small>월 ' + fmt(q.monthlyDiscount) + '원 × ' + q.months + '개월</small></dd></div>' +
        '<div class="receipt__row"><dt>' + esc(lbl.rental) + '</dt><dd>' + won(q.rentalSupport) + '</dd></div>';
    }
    var st = $('#sticky-total');
    if (st) st.textContent = won(q.benefitTotal);
  }

  /* ---------- EMPATHY ---------- */
  var ICONS = {
    clock: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/></svg>',
    home: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>'
  };
  function renderEmpathy() {
    var wrap = $('#empathy-cards');
    if (!wrap) return;
    wrap.innerHTML = D.empathy.cards.map(function (c, i) {
      return '<article class="ecard ecard--' + esc(c.pastel) + ' rv" style="--d:' + (i * 80) + 'ms">' +
        '<span class="ecard__icon" aria-hidden="true">' + (ICONS[c.icon] || '') + '</span>' +
        '<span class="ecard__tag">' + esc(c.tag) + '</span>' +
        '<h3 class="ecard__title">' + c.titleHtml + '</h3>' +
        '<p class="ecard__body">' + esc(c.body) + '</p>' +
        '</article>';
    }).join('');
  }

  /* ---------- COMPARE TABLE ---------- */
  function renderCompare() {
    var head = $('#cmp-head-row');
    var body = $('#compare-body');
    if (!head || !body) return;
    head.innerHTML = D.compare.columns.map(function (c) {
      return '<th scope="col" id="' + esc(c.id) + '">' + esc(c.label) + '</th>';
    }).join('');
    body.innerHTML = D.compare.rows.map(function (r) {
      var rid = 'cmp-row-' + r.key;
      return '<tr>' +
        '<th scope="row" id="' + esc(rid) + '">' + esc(r.label) + '</th>' +
        '<td headers="' + esc(rid) + ' cmp-col-other"><span class="cmp__other"><span class="cmp__x" aria-hidden="true">✕</span><span>' + esc(r.other) + '</span></span></td>' +
        '<td headers="' + esc(rid) + ' cmp-col-ours"><span class="cmp__ours"><span class="cmp__check" aria-hidden="true">✓</span><span>' + esc(r.ours) + '</span></span></td>' +
        '</tr>';
    }).join('');
  }

  /* ---------- PACKAGES ---------- */
  function renderPackages() {
    var wrap = $('#package-cards');
    if (!wrap) return;
    wrap.innerHTML = D.packages.items.map(function (p, i) {
      var q = packageQuote(p);
      var featured = !!p.featured;
      var btnCls = featured ? 'btn btn--yellow btn--block js-pick-package' : 'btn btn--primary btn--block js-pick-package';
      return '<article class="pkg' + (featured ? ' pkg--featured' : '') + ' rv" id="' + esc(p.anchorId) + '" aria-labelledby="' + esc(p.anchorId) + '-title" style="--d:' + (i * 90) + 'ms">' +
        '<div class="pkg__top"><span class="pkg__tag">' + esc(p.tag) + '</span><span class="pkg__badge">' + esc(p.badge) + '</span></div>' +
        '<h3 class="pkg__name" id="' + esc(p.anchorId) + '-title">' + esc(p.short) + '</h3>' +
        '<p class="pkg__spec">' + esc(p.spec) + '</p>' +
        '<p class="pkg__summary">' + esc(p.summary) + '</p>' +
        '<div class="pkg__price"><span class="pkg__price-label">월 예상 요금</span><strong>' + fmt(q.monthly) + '</strong><span class="pkg__price-unit">원/' + esc(p.unit) + '</span></div>' +
        '<div class="pkg__benefit"><span>최대 지원 혜택</span><strong>' + won(q.benefitTotal) + '</strong></div>' +
        '<dl class="pkg__rows">' +
          '<div><dt>현금 사은품</dt><dd>' + won(q.cash) + '</dd></div>' +
          '<div><dt>' + q.months + '개월 요금 할인</dt><dd>' + won(q.discountTotal) + '</dd></div>' +
          (q.rentalSupport > 0 ? '<div><dt>가전렌탈 결합 지원</dt><dd>' + won(q.rentalSupport) + '</dd></div>' : '') +
        '</dl>' +
        '<div class="pkg__target"><span>이런 분께</span><p>' + esc(p.target) + '</p></div>' +
        '<ul class="pkg__points">' + p.points.map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') + '</ul>' +
        '<div class="pkg__cta"><button class="' + btnCls + '" type="button" data-package="' + esc(p.id) + '">' + esc(p.cta) + '</button></div>' +
        '</article>';
    }).join('');
  }

  /* ---------- POINT 01 · CALCULATOR ---------- */
  var calcSelects = null;
  function initCalculator() {
    var selC = $('#calc-carrier'), selS = $('#calc-speed'), selB = $('#calc-bundle');
    if (!selC || !selS || !selB) return;
    selC.innerHTML = D.calculator.carriers.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>'; }).join('');
    selS.innerHTML = D.calculator.speeds.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.label) + '</option>'; }).join('');
    selB.innerHTML = D.calculator.bundles.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.label) + '</option>'; }).join('');
    var dp = D.calculator.defaultPick;
    selC.value = dp.carrier; selS.value = dp.speed; selB.value = dp.bundle;
    var notes = $('#calc-notes');
    if (notes) notes.innerHTML = D.calculator.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
    calcSelects = { c: selC, s: selS, b: selB };

    function refresh() {
      var q = calcQuote(selC.value, selS.value, selB.value);
      $('#calc-monthly').textContent = fmt(q.monthly);
      $('#calc-benefit').textContent = won(q.benefitTotal);
      $('#calc-break').innerHTML =
        '<div><dt>현금 사은품</dt><dd>' + won(q.cash) + '</dd></div>' +
        '<div><dt>' + q.months + '개월 요금 할인 (월 ' + fmt(q.monthlyDiscount) + '원)</dt><dd>' + won(q.discountTotal) + '</dd></div>' +
        '<div><dt>가전렌탈 결합 지원</dt><dd>' + (q.rentalSupport ? won(q.rentalSupport) : '없음') + '</dd></div>';
      $('#calc-hint').textContent = q.carrier.name + ' · ' + q.carrier.note;
      return q;
    }
    [selC, selS, selB].forEach(function (el) { el.addEventListener('change', refresh); });
    refresh();

    var applyBtn = $('#calc-apply');
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        var q = calcQuote(selC.value, selS.value, selB.value);
        var pkgMap = { internet: 'internet', tv: 'internet-tv', allinone: 'all-in-one' };
        applyForm.setProduct(pkgMap[q.bundle.id] || '');
        applyForm.setMemo(q.carrier.name + ' · ' + q.speed.label + ' · ' + q.bundle.label + ' 조건으로 상담 원합니다. (예상 월 ' + fmt(q.monthly) + '원)');
        toast(D.form.messages.toastCalc);
        scrollToEl($('#apply'));
      });
    }
  }

  /* ---------- POINT 02 · INSTALL DATE ---------- */
  function initInstall() {
    var grid = $('#cal-grid'), titleEl = $('#cal-title'), prev = $('#cal-prev'), next = $('#cal-next');
    if (!grid || !titleEl) return;
    var CFG = D.install;
    var WD = CFG.labels.weekdays;
    var slotList = $('#cal-slots');
    var slotsEmpty = $('#slots-empty');
    var summaryEl = $('#cal-summary');

    function parseKey(key) { var a = key.split('-'); return new Date(Number(a[0]), Number(a[1]) - 1, Number(a[2])); }
    function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    var minD = parseKey(CFG.minDate), maxD = parseKey(CFG.maxDate), baseD = parseKey(CFG.baseDate);
    var viewY = baseD.getFullYear(), viewM = baseD.getMonth();
    var state = { dateKey: null, slot: null };

    function isClosed(d) {
      var k = keyOf(d);
      if (CFG.holidays.indexOf(k) >= 0) return true;
      if (CFG.closedWeekdays.indexOf(d.getDay()) >= 0) return true;
      return false;
    }
    function labelDate(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일(' + WD[d.getDay()] + ')'; }
    function slotsFor(d) { return d.getDay() === 6 ? CFG.saturdaySlots : CFG.weekdaySlots; }
    function slotById(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

    function renderMonth() {
      titleEl.textContent = viewY + '년 ' + (viewM + 1) + '월';
      var first = new Date(viewY, viewM, 1);
      var daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
      var html = '';
      for (var i = 0; i < first.getDay(); i++) html += '<span class="cal__day is-empty" aria-hidden="true"></span>';
      for (var day = 1; day <= daysInMonth; day++) {
        var d = new Date(viewY, viewM, day);
        var k = keyOf(d);
        var disabled = d < minD || d > maxD || isClosed(d);
        var cls = 'cal__day' + (d.getDay() === 0 ? ' is-sun' : '') + (k === CFG.baseDate ? ' is-today' : '');
        var small = k === CFG.baseDate ? '<small>' + esc(CFG.labels.today) + '</small>' : '';
        html += '<button type="button" class="' + cls + '" data-date="' + k + '" aria-pressed="' + (state.dateKey === k) + '" aria-label="' + d.getFullYear() + '년 ' + labelDate(d) + (disabled ? ' ' + esc(CFG.labels.closed) : '') + '"' + (disabled ? ' disabled' : '') + '>' + day + small + '</button>';
      }
      grid.innerHTML = html;
      prev.disabled = (viewY === baseD.getFullYear() && viewM === baseD.getMonth());
      next.disabled = (viewY === maxD.getFullYear() && viewM === maxD.getMonth());
    }

    function updateSummary() {
      if (!summaryEl) return;
      if (!state.dateKey) { summaryEl.textContent = '아직 선택하지 않았습니다'; return; }
      var d = parseKey(state.dateKey);
      var list = slotsFor(d);
      var s = slotById(list, state.slot);
      if (!s) { summaryEl.textContent = labelDate(d) + ' — 시간대를 선택하세요'; return; }
      summaryEl.textContent = labelDate(d) + ' ' + s.label + ' ' + CFG.selectedPrefix + ' (가상)';
    }

    function renderSlots() {
      if (!slotList) return;
      if (!state.dateKey) {
        slotList.innerHTML = '';
        if (slotsEmpty) slotsEmpty.hidden = false;
        updateSummary();
        return;
      }
      var d = parseKey(state.dateKey);
      var list = slotsFor(d);
      if (slotsEmpty) slotsEmpty.hidden = true;
      var dayNote = d.getDay() === 6 ? '토요일' : '평일';
      slotList.innerHTML = list.map(function (s) {
        return '<button type="button" class="slot" data-slot="' + esc(s.id) + '" aria-pressed="' + (state.slot === s.id) + '">' + esc(s.label) + '<small>' + dayNote + '</small></button>';
      }).join('');
      updateSummary();
    }

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-date]') : null;
      if (!btn || btn.disabled) return;
      state.dateKey = btn.getAttribute('data-date');
      var d = parseKey(state.dateKey);
      var list = slotsFor(d);
      state.slot = list.length ? list[0].id : null;
      $$('button[data-date]', grid).forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      renderSlots();
    });

    if (slotList) {
      slotList.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button[data-slot]') : null;
        if (!btn) return;
        state.slot = btn.getAttribute('data-slot');
        $$('button[data-slot]', slotList).forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        updateSummary();
      });
    }

    prev.addEventListener('click', function () {
      if (prev.disabled) return;
      viewM -= 1;
      if (viewM < 0) { viewM = 11; viewY -= 1; }
      renderMonth();
    });
    next.addEventListener('click', function () {
      if (next.disabled) return;
      viewM += 1;
      if (viewM > 11) { viewM = 0; viewY += 1; }
      renderMonth();
    });

    var legend = $('#cal-legend');
    if (legend) legend.innerHTML = '<span><i></i>선택한 날</span><span><i></i>오늘</span><span><i></i>선택 불가 (일요일·공휴일)</span>';

    var installApply = $('#install-apply');
    if (installApply) {
      installApply.addEventListener('click', function () {
        if (!state.dateKey) { toast(D.form.messages.toastDate); return; }
        var d = parseKey(state.dateKey);
        var s = slotById(slotsFor(d), state.slot);
        applyForm.setDate(labelDate(d) + ' ' + (s ? s.label : '') + ' (' + state.dateKey + ')');
        scrollToEl($('#apply'));
      });
    }

    renderMonth();
    renderSlots();
  }

  /* ---------- POINT 03 · RENTAL TABS ---------- */
  function renderRental() {
    var tabsEl = $('#rental-tabs'), panelsEl = $('#rental-panels');
    if (!tabsEl || !panelsEl) return;
    var tabs = D.rental.tabs;

    tabsEl.innerHTML = tabs.map(function (t, i) {
      return '<a class="rental__tab" role="tab" id="rent-tab-' + esc(t.id) + '" href="#rent-panel-' + esc(t.id) + '" aria-controls="rent-panel-' + esc(t.id) + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" tabindex="' + (i === 0 ? '0' : '-1') + '">' + esc(t.label) + '</a>';
    }).join('');

    panelsEl.innerHTML = tabs.map(function (t, i) {
      var cards = t.items.map(function (it) {
        return '<article class="rcard">' +
          '<h3 class="rcard__name">' + esc(it.name) + '</h3>' +
          '<p class="rcard__care">' + esc(it.care) + '</p>' +
          '<div class="rcard__price"><strong>' + fmt(it.monthly) + '</strong>원/월</div>' +
          '<div class="rcard__support"><span>지원금</span><strong>' + won(it.support) + '</strong></div>' +
          '<ul class="rcard__points">' + it.points.map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') + '</ul>' +
          '<button class="btn btn--primary btn--block js-pick-rental" type="button" data-rental="' + esc(it.id) + '">이 렌탈로 상담 신청</button>' +
          '</article>';
      }).join('');
      return '<div class="rental__panel" role="tabpanel" id="rent-panel-' + esc(t.id) + '" aria-labelledby="rent-tab-' + esc(t.id) + '" tabindex="0"' + (i === 0 ? '' : ' hidden') + '>' +
        '<div class="rental__cards">' + cards + '</div></div>';
    }).join('');

    var tabEls = $$('.rental__tab', tabsEl);
    function activate(idx, focus) {
      tabEls.forEach(function (t, i) {
        var on = i === idx;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) { if (on) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', ''); }
      });
      if (focus && tabEls[idx]) tabEls[idx].focus();
    }
    tabsEl.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('.rental__tab') : null;
      if (!a) return;
      e.preventDefault();
      activate(tabEls.indexOf(a), false);
    });
    tabsEl.addEventListener('keydown', function (e) {
      var a = e.target.closest ? e.target.closest('.rental__tab') : null;
      if (!a) return;
      var i = tabEls.indexOf(a), n = tabEls.length, to = -1;
      if (e.key === 'ArrowRight') to = (i + 1) % n;
      else if (e.key === 'ArrowLeft') to = (i - 1 + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(i, false); return; }
      if (to >= 0) { e.preventDefault(); activate(to, true); }
    });
  }

  /* ---------- POINT 04 · TIMELINE ---------- */
  function renderTimeline() {
    var wrap = $('#timeline-list');
    if (!wrap) return;
    wrap.innerHTML = D.timeline.steps.map(function (s, i) {
      return '<li class="tl rv" style="--d:' + (i * 80) + 'ms">' +
        '<div class="tl__head"><span class="tl__no">' + esc(s.no) + '</span><span class="tl__tag">' + esc(s.tag) + '</span></div>' +
        '<h3 class="tl__title">' + esc(s.title) + '</h3>' +
        '<span class="tl__time">' + esc(s.time) + '</span>' +
        '<p class="tl__desc">' + esc(s.desc) + '</p>' +
        '</li>';
    }).join('');
  }

  /* ---------- OPERATIONS ---------- */
  function renderOps() {
    var wrap = $('#ops-grid');
    if (!wrap) return;
    wrap.innerHTML = D.ops.map(function (op, i) {
      return '<div class="ops__card rv" style="--d:' + (i * 55) + 'ms">' +
        '<span class="ops__label">' + esc(op.label) + '</span>' +
        '<strong class="ops__value">' + esc(op.value) + '</strong>' +
        (op.note ? '<span class="ops__note">' + esc(op.note) + '</span>' : '') +
        '</div>';
    }).join('');
  }

  /* ---------- REVIEWS MARQUEE ---------- */
  function reviewCardHtml(r) {
    var stars = '';
    for (var i = 0; i < 5; i++) stars += i < r.stars ? '★' : '☆';
    return '<article class="rvw">' +
      '<div class="rvw__head"><span class="rvw__avatar" aria-hidden="true">' + esc(String(r.name).charAt(0)) + '</span>' +
      '<div><strong class="rvw__name">' + esc(r.name) + '</strong><span class="rvw__meta">' + esc(r.region) + ' · ' + esc(r.product) + '</span></div></div>' +
      '<div class="rvw__stars" role="img" aria-label="별점 ' + r.stars + '점">' + stars + '</div>' +
      '<p class="rvw__text">' + esc(r.text) + '</p>' +
      '<div class="rvw__foot"><span>받은 지원금</span><strong>' + won(r.support) + '</strong></div>' +
      '</article>';
  }
  function renderReviews() {
    var track = $('#reviews-track');
    if (!track) return;
    var html = D.reviews.items.map(reviewCardHtml).join('');
    track.innerHTML = '<div class="marquee__set">' + html + '</div><div class="marquee__set" aria-hidden="true" inert>' + html + '</div>';
    var btn = $('#marquee-toggle'), marquee = $('#marquee');
    if (btn && marquee) {
      btn.addEventListener('click', function () {
        var paused = marquee.classList.toggle('is-paused');
        btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
        var icon = btn.querySelector('.pausebtn__icon');
        var txt = btn.querySelector('.pausebtn__txt');
        if (icon) icon.textContent = paused ? '▶' : 'Ⅱ';
        if (txt) txt.textContent = paused ? '자동 넘김 다시 재생' : '자동 넘김 멈춤';
      });
    }
  }

  /* ---------- FAQ ---------- */
  function fillOps(text) {
    return String(text).replace(/\{\{ops:([a-z0-9_]+)\}\}/g, function (m, key) {
      for (var i = 0; i < D.ops.length; i++) if (D.ops[i].key === key) return D.ops[i].value;
      return m;
    });
  }
  function renderFaq() {
    var list = $('#faq-list');
    if (!list) return;
    list.innerHTML = D.faq.map(function (item, i) {
      return '<div class="faq__item">' +
        '<h3 class="faq__q"><button class="faq__btn" type="button" id="faq-btn-' + i + '" aria-expanded="false">' +
        '<span class="faq__qmark" aria-hidden="true">Q</span><span class="faq__qtext">' + esc(item.q) + '</span><span class="faq__icon" aria-hidden="true"></span></button></h3>' +
        '<div class="faq__a" id="faq-a-' + i + '" role="region" aria-labelledby="faq-btn-' + i + '" hidden><p>' + esc(fillOps(item.a)) + '</p></div>' +
        '</div>';
    }).join('');
    list.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.faq__btn') : null;
      if (!btn) return;
      var item = btn.closest('.faq__item');
      var panel = item.querySelector('.faq__a');
      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      $$('.faq__item', list).forEach(function (it) {
        if (it === item) return;
        it.classList.remove('is-open');
        var b = it.querySelector('.faq__btn');
        var p = it.querySelector('.faq__a');
        if (b) b.setAttribute('aria-expanded', 'false');
        if (p) p.setAttribute('hidden', '');
      });
      btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
      item.classList.toggle('is-open', !isOpen);
      if (isOpen) panel.setAttribute('hidden', '');
      else panel.removeAttribute('hidden');
    });
  }

  /* ---------- APPLY FORM ---------- */
  function initForm() {
    var form = $('#apply-form'), done = $('#apply-done');
    if (!form || !done) return;
    var nameEl = $('#apply-name'), phoneEl = $('#apply-phone'), prodEl = $('#apply-product');
    var dateEl = $('#apply-date'), memoEl = $('#apply-memo'), consentEl = $('#apply-consent');
    var MSG = D.form.messages;

    var opts = '<option value="">' + esc(D.form.productPlaceholder) + '</option>';
    D.packages.items.forEach(function (p) {
      var q = packageQuote(p);
      opts += '<option value="' + esc(p.id) + '">' + esc(p.short) + ' · 월 ' + fmt(q.monthly) + '원</option>';
    });
    opts += '<optgroup label="가전렌탈">';
    D.rental.tabs.forEach(function (t) {
      t.items.forEach(function (it) {
        opts += '<option value="' + esc(it.id) + '">' + esc(it.name.replace(' (가상)', '')) + ' · 월 ' + fmt(it.monthly) + '원</option>';
      });
    });
    opts += '</optgroup>';
    prodEl.innerHTML = opts;

    var consentLabel = $('#apply-consent-label');
    if (consentLabel) consentLabel.textContent = D.form.consentLabel;
    var submitBtn = $('#apply-submit');
    if (submitBtn) submitBtn.textContent = D.form.submitLabel;
    var privacy = $('#apply-privacy');
    if (privacy) {
      privacy.innerHTML = '<strong>' + esc(D.form.privacyTitle) + '</strong><ul>' +
        D.form.privacyItems.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    }
    var doneTitle = $('#apply-done-title');
    if (doneTitle) doneTitle.textContent = D.form.doneTitle;
    var doneBody = $('.applydone__body');
    if (doneBody) doneBody.textContent = D.form.doneBody;
    var resetBtn = $('#apply-reset');
    if (resetBtn) resetBtn.textContent = D.form.doneResetLabel;

    function errElOf(input) { return doc.getElementById(input.id + '-err'); }
    function setErr(input, msg) {
      var el = errElOf(input);
      if (el) el.textContent = msg || '';
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    function clearErr(input) { setErr(input, ''); }

    nameEl.addEventListener('input', function () { clearErr(nameEl); });
    phoneEl.addEventListener('input', function () {
      clearErr(phoneEl);
      var d = phoneEl.value.replace(/[^0-9]/g, '').slice(0, 11);
      var out = d;
      if (d.length > 3 && d.length <= 7) out = d.slice(0, 3) + '-' + d.slice(3);
      else if (d.length > 7) {
        out = d.length <= 10
          ? d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6)
          : d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
      }
      phoneEl.value = out;
    });
    prodEl.addEventListener('change', function () { clearErr(prodEl); });
    consentEl.addEventListener('change', function () { if (consentEl.checked) clearErr(consentEl); });

    function validate() {
      var ok = true, first = null;
      if (nameEl.value.trim().length < 2) { setErr(nameEl, MSG.name); ok = false; first = first || nameEl; } else clearErr(nameEl);
      var digits = phoneEl.value.replace(/[^0-9]/g, '');
      if (!/^01[016789]\d{7,8}$/.test(digits)) { setErr(phoneEl, MSG.phone); ok = false; first = first || phoneEl; } else clearErr(phoneEl);
      if (!prodEl.value) { setErr(prodEl, MSG.product); ok = false; first = first || prodEl; } else clearErr(prodEl);
      if (!consentEl.checked) { setErr(consentEl, MSG.consent); ok = false; first = first || consentEl; } else clearErr(consentEl);
      if (first && first.focus) first.focus();
      return ok;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) return;
      var digits = phoneEl.value.replace(/[^0-9]/g, '');
      var masked = digits.length === 11
        ? digits.slice(0, 3) + '-****-' + digits.slice(7)
        : digits.slice(0, 3) + '-***-' + digits.slice(-4);
      var prodLabel = prodEl.options[prodEl.selectedIndex] ? prodEl.options[prodEl.selectedIndex].textContent : '';
      var sum = $('#apply-done-summary');
      if (sum) {
        sum.innerHTML =
          '<div><span>이름</span><strong>' + esc(nameEl.value.trim()) + '</strong></div>' +
          '<div><span>연락처</span><strong>' + esc(masked) + '</strong></div>' +
          '<div><span>상품</span><strong>' + esc(prodLabel) + '</strong></div>' +
          '<div><span>희망 설치일</span><strong>' + esc(dateEl.value || '선택 안 함') + '</strong></div>';
      }
      form.hidden = true;
      done.hidden = false;
      toast(MSG.toastForm);
      if (doneTitle) {
        doneTitle.setAttribute('tabindex', '-1');
        doneTitle.focus({ preventScroll: true });
      }
      scrollToEl(done);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        prodEl.value = '';
        dateEl.value = '';
        $$('.err', form).forEach(function (el) { el.textContent = ''; });
        $$('[aria-invalid]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
        done.hidden = true;
        form.hidden = false;
        nameEl.focus();
        scrollToEl(form);
      });
    }
  }

  /* ---------- STICKY CTA (hero CTA 보일 때 숨김 · 신청 폼/푸터에서 숨김) ---------- */
  function initSticky() {
    var bar = $('#sticky-cta'), heroCta = $('#hero-cta'), apply = $('#apply'), footer = $('#footer');
    if (!bar || !heroCta) return;
    var ticking = false, lastOn = null;

    function setOn(on) {
      if (on === lastOn) return;
      lastOn = on;
      if (on) {
        bar.classList.add('is-on');
        bar.removeAttribute('aria-hidden');
        bar.removeAttribute('inert');
        if ('inert' in bar) bar.inert = false;
      } else {
        bar.classList.remove('is-on');
        bar.setAttribute('aria-hidden', 'true');
        bar.setAttribute('inert', '');
        if ('inert' in bar) bar.inert = true;
        if (bar.contains(doc.activeElement) && doc.activeElement.blur) doc.activeElement.blur();
      }
    }
    function update() {
      ticking = false;
      var vh = window.innerHeight || doc.documentElement.clientHeight || 0;
      var hc = heroCta.getBoundingClientRect();
      var pastHero = hc.bottom < 0;
      var inStop = false;
      if (apply) { var ap = apply.getBoundingClientRect(); if (ap.top < vh) inStop = true; }
      if (footer) { var ft = footer.getBoundingClientRect(); if (ft.top < vh) inStop = true; }
      setOn(pastHero && !inStop);
    }
    function request() {
      if (ticking) return;
      ticking = true;
      if (window.requestAnimationFrame) window.requestAnimationFrame(update);
      else window.setTimeout(update, 16);
    }
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    update();
    window.setTimeout(update, 350);
  }

  /* ---------- GLOBAL CLICK DELEGATION ---------- */
  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var goto = t.closest('.js-goto');
    if (goto) {
      e.preventDefault();
      var sel = goto.getAttribute('data-goto');
      var el = sel ? $(sel) : null;
      if (el) scrollToEl(el);
      return;
    }
    var demo = t.closest('.js-demo-contact');
    if (demo) {
      e.preventDefault();
      toast(D.form.messages.toastDemo);
      return;
    }
    var pkg = t.closest('.js-pick-package');
    if (pkg) {
      applyForm.setProduct(pkg.getAttribute('data-package'));
      toast(D.form.messages.toastPackage);
      scrollToEl($('#apply'));
      return;
    }
    var rental = t.closest('.js-pick-rental');
    if (rental) {
      applyForm.setProduct(rental.getAttribute('data-rental'));
      toast(D.form.messages.toastRental);
      scrollToEl($('#apply'));
      return;
    }
  });

  /* ---------- FOOTER LEGAL ---------- */
  function renderFooter() {
    var legal = $('#footer-legal');
    if (legal) legal.innerHTML = D.legalNotes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
  }

  /* ---------- REVEAL (IntersectionObserver) ---------- */
  function initReveal() {
    var els = $$('.rv');
    if (!('IntersectionObserver' in window) || isReduce()) {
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
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- COUNTERS ---------- */
  function animateCount(el) {
    var final = Number(el.getAttribute('data-final')) || 0;
    if (isReduce() || !window.requestAnimationFrame) { el.textContent = fmt(final); return; }
    var dur = 650, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(final * e);
      if (p < 1) window.requestAnimationFrame(step);
      else el.textContent = fmt(final);
    }
    window.requestAnimationFrame(step);
  }
  function initCounters() {
    var els = $$('[data-count]');
    els.forEach(function (el) {
      var final = countTarget(el.getAttribute('data-count'));
      el.setAttribute('data-final', String(final));
      el.textContent = fmt(final);
    });
    if (!('IntersectionObserver' in window) || isReduce() || !window.requestAnimationFrame) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        animateCount(en.target);
      });
    }, { threshold: 0.35 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- BOOT ---------- */
  bindText();
  renderHero();
  renderEmpathy();
  renderCompare();
  renderPackages();
  initCalculator();
  initInstall();
  renderRental();
  renderTimeline();
  renderOps();
  renderReviews();
  renderFaq();
  initForm();
  renderFooter();
  initSticky();
  initCounters();
  initReveal();
})();
