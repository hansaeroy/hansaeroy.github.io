/* 정원치과 템플릿 — 공통 동작 (assets/js/main.js)
   모션은 assets/motion.js, 병원 공통 값은 assets/js/clinic-config.js 에서 관리합니다. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rootEl = document.documentElement;

  /* Lenis(부드러운 스크롤)가 준비됐으면 그 손맛으로, 아니면 브라우저 스크롤로 이동 */
  var jwScroll = function (y) {
    if (window.jwScrollTo) window.jwScrollTo(y);
    else window.scrollTo({ top: y, behavior: 'auto' });
  };

  /* ---------- 첫 화면 정리 ----------
     scroll = 0 에서는 사진·메시지·예약 CTA만 보입니다.
     우측 플로팅 버튼(ui.floatAt) → 하단 빠른 상담 바(ui.askAt) 순서로 나타납니다.
     숫자는 assets/motion.js 의 MOTION_CONFIG.ui 에서 바꿉니다. */
  if (rootEl.classList.contains('has-ui')) {
    var ui = (window.MOTION_CONFIG && window.MOTION_CONFIG.ui) || {};
    var floatAt = typeof ui.floatAt === 'number' ? ui.floatAt : 0.45;
    var askAt = typeof ui.askAt === 'number' ? ui.askAt : 1.0;
    var uiTick = function () {
      var y = window.pageYOffset || window.scrollY || 0;
      var h = window.innerHeight || 800;
      rootEl.classList.toggle('is-past-top', y > h * floatAt);
      rootEl.classList.toggle('is-past-hero', y > h * askAt);
    };
    var uiRaf = null;
    window.addEventListener('scroll', function () {
      if (uiRaf) return;
      uiRaf = requestAnimationFrame(function () { uiRaf = null; uiTick(); });
    }, { passive: true });
    window.addEventListener('resize', uiTick);
    uiTick();
  }

  /* ---------- 헤더 그림자 ---------- */
  var hd = document.querySelector('.hd');
  if (hd) {
    var onScroll = function () {
      hd.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 모바일 메뉴 ---------- */
  var burger = document.querySelector('.burger');
  var mmenu = document.getElementById('mmenu');
  if (burger && mmenu) {
    var setMenu = function (open) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      mmenu.classList.toggle('is-open', open);
      mmenu.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('is-locked', open && window.innerWidth <= 1080);
    };
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    mmenu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1080) setMenu(false);
    });
  }

  /* ---------- 오늘 진료 (요일·시간은 data-hours에서) ----------
     병원 공통 설정(clinic-config.js)이 요일표를 다시 그린 뒤에도 한 번 더 부를 수 있게
     함수로 두고 window.jwToday 로 열어 둡니다. */
  function applyToday() {
    var todayEl = document.getElementById('todayline');
    if (!todayEl || !todayEl.dataset.hours) return;
    var NAMES = ['일', '월', '화', '수', '목', '금', '토'];
    var table = {};
    todayEl.dataset.hours.split('|').forEach(function (pair) {
      var i = pair.indexOf(':');
      if (i > 0) table[pair.slice(0, i)] = pair.slice(i + 1);
    });
    var now = new Date();
    var dayName = NAMES[now.getDay()];
    var value = table[dayName] || '휴진';
    var slot = todayEl.querySelector('span:last-child');
    var dot = todayEl.querySelector('.dot');
    /* 하단 바가 아니라 '오시는 길' 섹션의 한 줄 알약에 넣습니다 — 짧게. */
    var line = '<b>오늘 ' + dayName + '요일</b> · ';
    if (value === '휴진' || value.indexOf('–') === -1) {
      if (dot) dot.classList.add('is-off');
      line += '휴진';
    } else {
      var parts = value.split('–');
      var toMin = function (s) { var t = s.split(':'); return (+t[0]) * 60 + (+t[1]); };
      var open = toMin(parts[0]), close = toMin(parts[1]);
      var mins = now.getHours() * 60 + now.getMinutes();
      var night = close >= 20 * 60 ? ' 야간진료' : '';
      var state = mins < open ? parts[0] + ' 진료 시작' : (mins > close ? '오늘 진료 종료' : '지금 진료 중');
      if (mins >= open && mins <= close && dot) dot.classList.add('is-live');
      if (dot) dot.classList.remove('is-off');
      line += value + night + ' · ' + state;
    }
    if (slot) slot.innerHTML = line;

    Array.prototype.forEach.call(document.querySelectorAll('.tu-hours tr[data-day], .hours tr[data-day]'), function (tr) {
      tr.classList.toggle('is-today', tr.getAttribute('data-day') === String(now.getDay()));
    });
  }
  applyToday();
  window.jwToday = applyToday;

  /* ---------- 진료 분야 탭 (해시 #check #cavity …) ---------- */
  var tablist = document.querySelector('[role="tablist"]');
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var select = function (tab, push) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
        /* 새로 보이는 패널은 스크롤을 기다리지 않고 바로 열립니다 */
        if (on && panel && window.jwReveal) window.jwReveal(panel);
      });
      if (push !== false) history.replaceState(null, '', '#' + tab.id.replace('tab-', ''));
    };
    tabs.forEach(function (tab, i) {
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); next.focus(); select(next); }
      });
    });

    var fromHash = function (first) {
      var h = (location.hash || '').replace('#', '');
      if (!h) return;
      var tab = document.getElementById('tab-' + h);
      if (!tab || tabs.indexOf(tab) === -1) return;
      select(tab, false);
      if (first) {
        var panel = document.getElementById(tab.getAttribute('aria-controls'));
        if (panel) {
          var y = panel.getBoundingClientRect().top + window.pageYOffset - 110;
          jwScroll(y);
        }
      }
    };
    fromHash(true);
    window.addEventListener('hashchange', function () { fromHash(false); });
  } else {
    var jump = function () {
      var id = (location.hash || '').replace('#', '');
      var el = id && document.getElementById(id);
      if (!el) return;
      var y = el.getBoundingClientRect().top + window.pageYOffset - 96;
      jwScroll(y);
    };
    window.addEventListener('hashchange', jump);
  }

  /* ---------- 아코디언: 한 번에 하나만 열기(같은 묶음 안에서) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.faq'), function (group) {
    var all = group.querySelectorAll('details');
    Array.prototype.forEach.call(all, function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        Array.prototype.forEach.call(all, function (o) { if (o !== d) o.open = false; });
      });
    });
  });

  /* ---------- 예약 폼 (시안: 실제 전송 없음) ---------- */
  var form = document.getElementById('booking-form');
  if (form) {
    var types = Array.prototype.slice.call(form.querySelectorAll('input[name="type"]'));
    var syncFields = function () {
      var checked = form.querySelector('input[name="type"]:checked');
      var v = checked ? checked.value : '';
      Array.prototype.forEach.call(form.querySelectorAll('[data-when]'), function (wrap) {
        wrap.hidden = wrap.dataset.when.split(' ').indexOf(v) === -1;
      });
    };
    types.forEach(function (r) { r.addEventListener('change', syncFields); });
    syncFields();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = document.getElementById('booking-ok');
      var name = (form.querySelector('#name').value || '').trim();
      var tel = (form.querySelector('#tel').value || '').trim();
      var agree = form.querySelector('#agree').checked;
      var checked = form.querySelector('input[name="type"]:checked');
      var type = checked ? checked.value : '첫 방문';

      if (!name || !tel) {
        ok.textContent = '이름과 연락처를 적어 주세요. 나머지는 상담할 때 정해도 됩니다.';
        ok.classList.add('is-on');
        return;
      }
      if (!agree) {
        ok.textContent = '개인정보 수집·이용에 동의해 주셔야 예약을 받을 수 있습니다.';
        ok.classList.add('is-on');
        return;
      }
      ok.textContent = name + '님, ' + type + ' 신청 내용을 확인했습니다. (' + tel + ') 지금은 시안이라 실제로 전송되지 않습니다. 실제 사이트에서는 접수 후 다음 진료일 안내를 문자로 보내드립니다.';
      ok.classList.add('is-on');
      ok.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
  }

  /* ---------- 하단 고정 빠른 상담 바 (시안: 실제 전송 없음) ---------- */
  var quick = document.getElementById('quick-form');
  if (quick) {
    quick.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = (quick.querySelector('#qf-name').value || '').trim();
      var tel = (quick.querySelector('#qf-tel').value || '').trim();
      var type = quick.querySelector('#qf-type').value || '첫 방문·검진';
      var agree = quick.querySelector('#qf-agree').checked;
      quick.classList.toggle('is-error', !name || !tel || !agree);
      if (!name || !tel) {
        showToast('성함과 연락처를 적어 주세요. 진료과목은 상담할 때 정해도 됩니다.');
        return;
      }
      if (!agree) {
        showToast('개인정보 수집·이용에 동의해 주셔야 상담을 받을 수 있습니다.');
        return;
      }
      showToast(name + '님, ' + type + ' 상담 신청을 받았습니다. 지금은 시안이라 실제로 전송되지 않습니다.');
    });
    quick.addEventListener('input', function () { quick.classList.remove('is-error'); });
  }

  /* ---------- 진료 카드 가로 슬라이드 (DENTAL SERVICES) ---------- */
  var rail = document.getElementById('servrail');
  var bar = document.querySelector('.tu-serv__bar i');
  if (rail) {
    var cards = Array.prototype.slice.call(rail.querySelectorAll('.svc'));
    var step = function () {
      var w = cards.length ? cards[0].getBoundingClientRect().width : 0;
      var gap = parseFloat(getComputedStyle(rail).columnGap || '0') || 0;
      return w + gap;
    };
    var drawBar = function () {
      if (!bar || !cards.length) return;
      var max = rail.scrollWidth - rail.clientWidth;
      var p = max > 4 ? rail.scrollLeft / max : 0;
      var scale = Math.max(1 / cards.length, 1 / cards.length);
      bar.style.width = (100 / cards.length) + '%';
      bar.style.transform = 'translateX(' + (p * (cards.length - 1) * 100) + '%)';
      var prev = document.querySelector('[data-rail="prev"]');
      var next = document.querySelector('[data-rail="next"]');
      if (prev) prev.disabled = rail.scrollLeft < 8;
      if (next) next.disabled = rail.scrollLeft > max - 8;
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-rail]'), function (b) {
      b.addEventListener('click', function () {
        rail.scrollBy({ left: (b.getAttribute('data-rail') === 'next' ? 1 : -1) * step(), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    rail.addEventListener('scroll', drawBar, { passive: true });
    window.addEventListener('resize', drawBar);
    drawBar();
  }

  /* ---------- 네이버 예약 · 카카오톡 자리 (주소를 넣기 전 안내) ---------- */
  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  document.body.appendChild(toast);
  var toastTimer = null;
  var showToast = function (msg) {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 3600);
  };
  window.jwToast = showToast;   /* 공지 팝업(assets/popup.js)에서도 같은 토스트를 씁니다 */

  Array.prototype.forEach.call(document.querySelectorAll('[data-link-slot]'), function (a) {
    a.addEventListener('click', function (e) {
      var url = a.getAttribute('data-link-slot');
      if (url && url !== '#') return;
      e.preventDefault();
      showToast(a.dataset.linkMsg || '여기에 예약 주소를 연결하면 바로 이동합니다.');
    });
  });
})();
