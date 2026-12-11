/* ==========================================================================
   정원치과 템플릿 — 공지 슬라이드 팝업 (assets/popup.js)

   문구는 아래 POPUP_SLIDES 배열만 고치면 됩니다.
   · tab     상단 알약 탭 이름 (6자 안쪽으로)
   · kicker  탭 안 작은 라벨
   · title   제목 — <br>로 줄을 끊을 수 있습니다
   · desc    한두 문장 설명
   · rows    [라벨, 값] 세 쌍 — 라벨은 5자 안쪽
   · note    맨 아래 작은 안내 (필요 없으면 빈 문자열)

   슬라이드를 늘리거나 줄이면 탭·인디케이터·스와이프가 자동으로 따라갑니다.
   뜨는 시점과 여부는 assets/motion.js 의 MOTION_CONFIG 에서 바꿉니다.
   · popupEnabled  false → 저절로 열리지 않음 (헤더 '공지' 버튼으로는 열림)
   · popupDelayMs  페이지를 연 뒤 몇 ms 뒤에 열지
   · popupHideHours  '오늘 그만 보기'로 닫은 뒤 다시 뜨지 않을 시간
   ========================================================================== */
const POPUP_SLIDES = [
  {
    tab: '이달 진료일정',
    kicker: '12월 진료일정',
    title: '화·목 저녁 9시까지,<br>토요일 오후 1시까지',
    desc: '야간진료는 화·목에 있습니다. 접수는 진료 종료 30분 전까지입니다.',
    rows: [
      ['야간진료', '화·목 09:30–21:00'],
      ['토요일', '09:30–13:00'],
      ['점심시간', '13:00–14:00']
    ],
    note: '12월 25일(금)은 휴진합니다. 일요일과 공휴일도 휴진입니다.'
  },
  {
    tab: '신분증 지참',
    kicker: '접수 안내',
    title: '건강보험 본인확인이<br>의무입니다',
    desc: '접수할 때 신분증이나 모바일 건강보험증으로 본인을 확인합니다.',
    rows: [
      ['신분증', '주민등록증·운전면허증·여권'],
      ['모바일', '건강보험 앱의 모바일 건강보험증'],
      ['가족 대신', '가족관계 확인 서류를 함께 가져오세요']
    ],
    note: '휴대폰 본인인증으로 대신하는 경우도 있습니다. 접수할 때 확인해 드립니다.'
  },
  {
    tab: '야간·주차',
    kicker: '오시는 길',
    title: '하남풍산역 2번 출구<br>도보 6분입니다',
    desc: '건물 뒤편에 4대까지 주차할 수 있고, 진료를 받으시면 1시간은 무료입니다.',
    rows: [
      ['주차', '건물 뒤편 4대 · 1시간 무료'],
      ['지하철', '5호선 하남풍산역 2번 출구'],
      ['야간진료', '화·목 21:00까지']
    ],
    note: '주말 오전은 주차 자리가 빨리 찹니다. 가까운 공영주차장도 안내해 드립니다.'
  },
  {
    tab: '초진 20분',
    kicker: '초진',
    title: '촬영과 구강 검사까지<br>20분입니다',
    desc: '첫 방문은 30분 안쪽입니다. 검사 20분, 설명과 결정에 10분을 씁니다.',
    rows: [
      ['검사', '파노라마 촬영 · 구강 검사'],
      ['설명', '촬영 화면을 함께 보고 기록표를 드립니다'],
      ['치료', '당일 치료를 시작하지 않으셔도 됩니다']
    ],
    note: '오늘 할 치료와 지켜볼 치아를 나눠서 적어 드립니다.'
  }
];

(function () {
  'use strict';
  var C = window.MOTION_CONFIG || {};
  var enabled = C.popupEnabled !== false;
  var delay = typeof C.popupDelayMs === 'number' ? C.popupDelayMs : 1400;
  var hideHours = typeof C.popupHideHours === 'number' ? C.popupHideHours : 24;

  var KEY_UNTIL = 'jw_notice_hide_until';
  var KEY_SEEN = 'jw_notice_seen';

  function store(kind) {
    try { return kind === 'local' ? window.localStorage : window.sessionStorage; } catch (e) { return null; }
  }
  function read(kind, k) { var s = store(kind); try { return s ? s.getItem(k) : null; } catch (e) { return null; } }
  function write(kind, k, v) { var s = store(kind); try { if (s) s.setItem(k, v); } catch (e) {} }

  var n = POPUP_SLIDES.length;
  if (!n) return;

  /* ---------- 마크업 만들기 ---------- */
  function slideHTML(s, i) {
    var rows = s.rows.map(function (r) {
      return '<div class="notice__row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
    }).join('');
    return '<article class="notice__slide" role="tabpanel" id="notice-p' + i + '" aria-labelledby="notice-t' + i + '"' + (i ? ' aria-hidden="true"' : '') + '>'
      + '<p class="notice__kicker">' + s.kicker + '</p>'
      + '<h3 class="notice__title">' + s.title + '</h3>'
      + '<p class="notice__desc">' + s.desc + '</p>'
      + '<dl class="notice__rows">' + rows + '</dl>'
      + (s.note ? '<p class="notice__note">' + s.note + '</p>' : '')
      + '</article>';
  }

  var tabsHTML = POPUP_SLIDES.map(function (s, i) {
    return '<button class="notice__tab" type="button" role="tab" id="notice-t' + i + '" aria-controls="notice-p' + i + '"'
      + ' aria-selected="' + (i === 0 ? 'true' : 'false') + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + s.tab + '</button>';
  }).join('');

  var dotsHTML = POPUP_SLIDES.map(function (_, i) {
    return '<i class="' + (i === 0 ? 'is-on' : '') + '"></i>';
  }).join('');

  var box = document.createElement('div');
  box.className = 'notice';
  box.id = 'notice';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'false');
  box.setAttribute('aria-label', '정원치과의원 공지');
  box.setAttribute('aria-hidden', 'true');
  box.setAttribute('tabindex', '-1');
  box.innerHTML =
    '<div class="notice__in">'
    + '<div class="notice__top">'
    + '<p class="notice__label">공지 <b>' + n + '</b></p>'
    + '<button class="notice__x" type="button" data-notice-close aria-label="공지 닫기">'
    + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>'
    + '</div>'
    + '<div class="notice__tabs" role="tablist" aria-label="공지 목록">' + tabsHTML + '</div>'
    + '<div class="notice__view"><div class="notice__track">' + POPUP_SLIDES.map(slideHTML).join('') + '</div></div>'
    + '<div class="notice__foot">'
    + '<div class="notice__dots" aria-hidden="true">' + dotsHTML + '</div>'
    + '<div class="notice__acts">'
    + '<button class="notice__mute" type="button" data-notice-mute>오늘 그만 보기</button>'
    + '<button class="notice__close" type="button" data-notice-close>닫기</button>'
    + '</div></div>'
    + '</div>';
  document.body.appendChild(box);

  /* 헤더 '공지 4'의 숫자를 슬라이드 수와 맞춥니다 */
  [].slice.call(document.querySelectorAll('[data-notice-open] b')).forEach(function (b) {
    b.textContent = n;
  });

  var inEl = box.querySelector('.notice__in');
  var tabsBox = box.querySelector('.notice__tabs');
  var view = box.querySelector('.notice__view');
  var track = box.querySelector('.notice__track');
  var slides = [].slice.call(box.querySelectorAll('.notice__slide'));
  var tabs = [].slice.call(box.querySelectorAll('.notice__tab'));
  var dots = [].slice.call(box.querySelectorAll('.notice__dots i'));

  var index = 0;
  var isOpen = false;
  var lastFocus = null;

  /* ---------- 탭 전환 · 인디케이터 ---------- */
  function sizeView() {
    if (!isOpen) return;
    view.style.height = slides[index].offsetHeight + 'px';
  }

  function keepTabVisible(t) {
    if (!t) return;
    var boxW = tabsBox.clientWidth;
    var left = t.offsetLeft;
    var right = left + t.offsetWidth;
    if (left < tabsBox.scrollLeft) {
      tabsBox.scrollTo({ left: Math.max(0, left - 12), behavior: 'smooth' });
    } else if (right > tabsBox.scrollLeft + boxW) {
      tabsBox.scrollTo({ left: right - boxW + 12, behavior: 'smooth' });
    }
  }

  function go(i) {
    index = Math.max(0, Math.min(slides.length - 1, i));
    track.style.transform = 'translate3d(' + (-index * 100) + '%,0,0)';
    slides.forEach(function (s, k) {
      if (k === index) s.removeAttribute('aria-hidden');
      else s.setAttribute('aria-hidden', 'true');
    });
    tabs.forEach(function (t, k) {
      t.setAttribute('aria-selected', k === index ? 'true' : 'false');
      t.tabIndex = k === index ? 0 : -1;
    });
    dots.forEach(function (d, k) { d.classList.toggle('is-on', k === index); });
    keepTabVisible(tabs[index]);
    sizeView();
  }

  /* ---------- 열기 · 닫기 ---------- */
  function openBox() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    box.classList.add('is-open');
    box.setAttribute('aria-hidden', 'false');
    go(index);
    window.setTimeout(function () {
      box.focus({ preventScroll: true });
    }, 120);
  }

  function closeBox() {
    if (!isOpen) return;
    isOpen = false;
    box.classList.remove('is-open');
    box.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- 조작 연결 ---------- */
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { go(i); });
    t.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = Math.min(i + 1, tabs.length - 1);
      if (e.key === 'ArrowLeft') next = Math.max(i - 1, 0);
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      e.preventDefault();
      go(next);
      tabs[next].focus({ preventScroll: true });
    });
  });

  [].slice.call(box.querySelectorAll('[data-notice-close]')).forEach(function (b) {
    b.addEventListener('click', closeBox);
  });

  box.querySelector('[data-notice-mute]').addEventListener('click', function () {
    write('local', KEY_UNTIL, String(Date.now() + hideHours * 3600 * 1000));
    closeBox();
    if (typeof window.jwToast === 'function') {
      window.jwToast('오늘은 이 공지를 다시 띄우지 않습니다. 헤더의 공지 버튼으로 언제든 열 수 있습니다.');
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) closeBox();
  });

  /* ---------- 좌우 스와이프 (모바일 터치) ---------- */
  var startX = 0, startY = 0, dx = 0, dragging = false, axis = null;

  view.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    dx = 0;
    axis = null;
    dragging = true;
    track.style.transition = 'none';
  }, { passive: true });

  view.addEventListener('touchmove', function (e) {
    if (!dragging) return;
    var mx = e.touches[0].clientX - startX;
    var my = e.touches[0].clientY - startY;
    if (axis === null) {
      if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my)) axis = 'x';
      else if (Math.abs(my) > 8) axis = 'y';
    }
    if (axis !== 'x') return;
    if (e.cancelable) e.preventDefault();
    dx = mx;
    var edge = (index === 0 && dx > 0) || (index === slides.length - 1 && dx < 0);
    var shift = edge ? dx * 0.32 : dx;
    track.style.transform = 'translate3d(calc(' + (-index * 100) + '% + ' + shift.toFixed(1) + 'px),0,0)';
  }, { passive: false });

  function endSwipe() {
    if (!dragging) return;
    dragging = false;
    track.style.transition = '';
    if (axis === 'x' && Math.abs(dx) > 46) go(index + (dx < 0 ? 1 : -1));
    else go(index);
    dx = 0;
    axis = null;
  }
  view.addEventListener('touchend', endSwipe);
  view.addEventListener('touchcancel', endSwipe);

  /* ---------- 열기 버튼 (헤더 '공지 4') ---------- */
  [].slice.call(document.querySelectorAll('[data-notice-open]')).forEach(function (b) {
    b.addEventListener('click', openBox);
  });

  /* ---------- 저절로 열기 ---------- */
  function muted() {
    var v = parseInt(read('local', KEY_UNTIL) || '0', 10);
    return !!v && Date.now() < v;
  }

  if (enabled && !muted()) {
    window.setTimeout(function () {
      if (read('session', KEY_SEEN) === '1') return;
      openBox();
      write('session', KEY_SEEN, '1');
    }, delay);
  }

  /* ---------- 크기 다시 재기 ---------- */
  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(sizeView, 160);
  });
  window.addEventListener('load', function () { sizeView(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { sizeView(); });
  }
  box.addEventListener('transitionend', function (e) {
    if (e.target === box && isOpen) sizeView();
  });

  window.jwNotice = { open: openBox, close: closeBox, go: go };
})();
