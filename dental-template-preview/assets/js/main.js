/* 정원치과 템플릿 — 공통 스크립트
   모션은 한 종류(등장 페이드 + 밴드 패럴랙스)만 씁니다. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  /* ---------- 오늘 진료 안내 (요일·시간은 data-hours에서) ---------- */
  var todayEl = document.getElementById('todayline');
  if (todayEl && todayEl.dataset.hours) {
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
    var dot = todayEl.querySelector('.topbar__dot');
    var line = '<b>오늘 ' + dayName + '요일</b> · ';

    if (value === '휴진' || value.indexOf('–') === -1) {
      if (dot) dot.classList.add('is-off');
      line += '휴진입니다. 다음 진료는 평일 09:30부터입니다.';
    } else {
      var parts = value.split('–');
      var toMin = function (s) { var t = s.split(':'); return (+t[0]) * 60 + (+t[1]); };
      var open = toMin(parts[0]), close = toMin(parts[1]);
      var mins = now.getHours() * 60 + now.getMinutes();
      var night = close >= 20 * 60 ? ' 야간진료' : '';
      if (mins < open) line += value + night + ' · ' + parts[0] + '부터 진료합니다.';
      else if (mins > close) line += value + night + ' · 오늘 진료가 끝났습니다.';
      else line += value + night + ' · 지금 진료 중입니다.';
      if (dot) dot.classList.remove('is-off');
    }
    if (slot) slot.innerHTML = line;

    var rows = document.querySelectorAll('.hours tr[data-day]');
    Array.prototype.forEach.call(rows, function (tr) {
      if (tr.getAttribute('data-day') === String(now.getDay())) tr.classList.add('is-today');
    });
  }

  /* ---------- 등장 모션 ---------- */
  var rvs = Array.prototype.slice.call(document.querySelectorAll('.rv'));
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 밴드 패럴랙스 (±30px) ---------- */
  var bands = Array.prototype.slice.call(document.querySelectorAll('.band'));
  if (!reduce && bands.length) {
    var ticking = false;
    var move = function () {
      bands.forEach(function (band) {
        var r = band.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        var img = band.querySelector('img');
        if (img) img.style.transform = 'translate3d(0,' + (p * -30).toFixed(1) + 'px,0) scale(1.08)';
      });
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { window.requestAnimationFrame(move); ticking = true; }
    }, { passive: true });
    move();
  }

  /* ---------- 진료 분야 탭 (해시 #check #cavity …) ---------- */
  var tablist = document.querySelector('[role="tablist"]');
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var select = function (tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      history.replaceState(null, '', '#' + tab.id.replace('tab-', ''));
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

    var fromHash = function () {
      var h = (location.hash || '').replace('#', '');
      if (!h) return;
      var tab = document.getElementById('tab-' + h);
      if (!tab || tabs.indexOf(tab) === -1) return;
      select(tab);
      var panel = document.getElementById(tab.getAttribute('aria-controls'));
      if (panel) {
        var y = panel.getBoundingClientRect().top + window.pageYOffset - 110;
        window.scrollTo({ top: y, behavior: 'auto' });
      }
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
  } else {
    /* 해시 이동 시 고정 헤더 높이만큼 띄우기 */
    var jump = function () {
      var id = (location.hash || '').replace('#', '');
      var el = id && document.getElementById(id);
      if (!el) return;
      var y = el.getBoundingClientRect().top + window.pageYOffset - 96;
      window.scrollTo({ top: y, behavior: 'auto' });
    };
    window.addEventListener('hashchange', jump);
  }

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
})();
