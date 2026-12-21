/* ==========================================================================
   [테스트] 연세맑은치과의원 — 병원 공통 설정 (assets/js/clinic-config.js)

   전화번호·주소·진료시간·예약 링크처럼 5페이지에 반복되는 값은 여기 한 곳만
   고치면 index·about·treatments·doctors·contact 에 모두 반영됩니다.

   ── 값 고치는 곳 ──
   · phone / tel        화면에 보이는 번호 / 눌렀을 때 걸리는 주소(tel:)
   · address            주소 한 줄
   · hours.week         요일별 진료시간. open·close 를 null 로 두면 휴진입니다.
                        close 가 20시 이후면 '야간진료' 표시가 자동으로 붙습니다.
   · hours.lunch/closed 점심시간과 휴진 안내 문구
   · links              예약 신청서 · 네이버 예약 · 카카오톡 주소
                        (빈 값이면 버튼을 누를 때 '준비 중' 안내가 뜹니다)

   ── HTML 에서 쓰는 법 (한 곳만 고치면 따라 바뀌는 자리) ──
   · <span data-clinic="phone"></span>            글자만 바꿈
   · <p data-clinic-html="hours.ctaHtml"></p>     줄바꿈(<br>)이 있는 문구
   · <a data-clinic-href="tel">…</a>              링크 주소
   · <a data-clinic-aria="전화 {phone}">…</a>      aria-label 같은 문장
   · <table class="tu-hours"><tbody data-hours-table>…</tbody></table>
                                                  요일표를 설정에서 다시 그림
   · <p data-today></p>                           '오늘 진료' 줄의 요일표를 설정에서 채움

   설정을 읽지 못하는 환경(스크립트 차단 등)에서도 화면이 맞도록, HTML 에 적힌
   기본 글자도 이 파일과 같은 값으로 맞춰 두었습니다.
   ========================================================================== */
const CLINIC_CONFIG = {
  "name": "[테스트] 연세맑은치과의원",
  "brand": "[테스트] 연세맑은치과",
  "dept": "치과의원",
  "nameEn": "Yeonse Malgeun Dental",
  "owner": "김서준",
  "since": "",
  "phone": "031-000-0000",
  "tel": "tel:0310000000",
  "address": "경기 하남시 미사강변대로 000, 3층",
  "bizNo": "000-00-00000",
  "licenseNo": "00000000",
  "hours": {
    "note": "접수는 진료 종료 30분 전까지",
    "lunch": "13:00–14:00",
    "closed": "일·공휴일",
    "week": [
      {
        "day": 1,
        "label": "월요일",
        "short": "월",
        "open": "09:30",
        "close": "19:00"
      },
      {
        "day": 2,
        "label": "화요일",
        "short": "화",
        "open": "09:30",
        "close": "19:00"
      },
      {
        "day": 3,
        "label": "수요일",
        "short": "수",
        "open": "09:30",
        "close": "19:00"
      },
      {
        "day": 4,
        "label": "목요일",
        "short": "목",
        "open": "09:30",
        "close": "19:00"
      },
      {
        "day": 5,
        "label": "금요일",
        "short": "금",
        "open": "09:30",
        "close": "19:00"
      },
      {
        "day": 6,
        "label": "토요일",
        "short": "토",
        "open": "09:30",
        "close": "13:00"
      },
      {
        "day": 0,
        "label": "일요일",
        "short": "일",
        "open": null,
        "close": null
      }
    ]
  },
  "links": {
    "booking": "contact.html#booking",
    "naver": "",
    "kakao": ""
  }
};

(function () {
  'use strict';
  var C = CLINIC_CONFIG;
  window.CLINIC_CONFIG = C;

  var WEEK = C.hours.week;

  function byDay(d) {
    for (var i = 0; i < WEEK.length; i++) if (WEEK[i].day === d) return WEEK[i];
    return null;
  }
  function isNight(w) { return !!(w && w.open && parseInt(w.close, 10) >= 20); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function minus30(hhmm) {
    var p = hhmm.split(':');
    var m = (+p[0]) * 60 + (+p[1]) - 30;
    if (m < 0) m = 0;
    return pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  }

  /* ── 요일 묶음 계산 — 월·수·금 / 화·목 / 토 처럼 같은 시간끼리 묶습니다 ── */
  var groups = [];
  [1, 2, 3, 4, 5, 6].forEach(function (d) {
    var w = byDay(d);
    if (!w || !w.open) return;
    var key = w.open + '–' + w.close;
    var g = null;
    for (var i = 0; i < groups.length; i++) if (groups[i].key === key) g = groups[i];
    if (!g) { g = { key: key, open: w.open, close: w.close, days: [], night: isNight(w) }; groups.push(g); }
    g.days.push(w.short);
  });

  function line(g) { return g ? g.days.join('·') + ' ' + g.open + '–' + g.close : ''; }

  /* 앞의 셋을 요일 순서대로 '주중 / 야간 / 토요일'로 씁니다.
     진료시간을 바꾸면 이 문구도 같이 따라옵니다. */
  function rangeOf(days) {
    var first = null, keep = [];
    days.forEach(function (d) {
      var w = byDay(d);
      if (!w || !w.open) return;
      if (!first) first = w;
      if (w.open !== first.open || w.close !== first.close) return;
      keep.push(w.short);
    });
    if (!keep.length) return '';
    var label = keep.length === 5 ? '평일' : keep.join('·');
    return label + ' ' + first.open + '–' + first.close;
  }
  function shortOf(days) {
    return days.map(function (d) { var w = byDay(d); return w && w.open ? w.short : ''; })
      .filter(Boolean).join('·');
  }
  var WD = [1, 2, 3, 4, 5];
  var isNight = function (d) { var w = byDay(d); return !!(w && w.open && parseInt(w.close, 10) >= 20); };
  var dayRange = rangeOf(WD.filter(function (d) { var w = byDay(d); return w && w.open && !isNight(d); }));
  var nightRange = rangeOf(WD.filter(isNight));
  /* 낮과 야간이 실제로 갈릴 때만 night 를 따로 쓴다(모두 20시 마감이면 weekday 한 줄). */
  C.hours.night = (dayRange && nightRange) ? nightRange : '';
  C.hours.weekday = dayRange || rangeOf(WD);
  C.hours.sat = rangeOf([6]);
  C.hours.weekdayShort = shortOf(WD.filter(function (d) { var w = byDay(d); return w && w.open && !(C.hours.night && isNight(d)); }));
  C.hours.nightShort = C.hours.night ? shortOf(WD.filter(isNight)) : '';
  C.hours.satShort = shortOf([6]);

  /* 줄바꿈이 있는 문구 — cta 카드·푸터에서 씁니다 */
  C.hours.shortHtml = [C.hours.weekday, C.hours.night, C.hours.sat]
    .filter(Boolean).join('<br>');
  C.hours.weekdayNightHtml = [C.hours.weekday, C.hours.night]
    .filter(Boolean).join(' · ');
  C.hours.ctaHtml = C.hours.weekdayNightHtml
    ? C.hours.weekdayNightHtml + '<br>' + [C.hours.sat, C.hours.closed + ' 휴진'].filter(Boolean).join(' · ')
    : C.hours.shortHtml;

  /* 푸터 맨 아래 사업자 안내 한 줄도 같은 값에서 만듭니다 */
  C.footerLine = [
    C.name, C.address, '대표자 ' + C.owner,
    '사업자등록번호 ' + C.bizNo, '요양기관번호 ' + C.licenseNo, '전화 ' + C.phone
  ].join(' · ');

  /* '오늘 진료' 줄이 읽는 요일표 (일:휴진|월:09:30–18:30|…) */  C.hours.todayAttr = [0, 1, 2, 3, 4, 5, 6].map(function (d) {
    var w = byDay(d);
    var s = byDay(d) ? w.short : '';
    return s + ':' + (w && w.open ? w.open + '–' + w.close : '휴진');
  }).join('|');

  /* ── 값 꺼내기 ── */
  function val(path) {
    return path.split('.').reduce(function (o, k) {
      return (o == null) ? undefined : o[k];
    }, C);
  }

  function rows() {
    var out = '';
    WEEK.forEach(function (w) {
      var off = !w.open;
      var td = off ? '휴진' : w.open + '–' + w.close + (isNight(w) ? ' <small>야간진료</small>' : '');
      var recv = off ? '—' : minus30(w.close) + '까지';
      out += '<tr data-day="' + w.day + '"' + (off ? ' class="is-off"' : '') + '>'
        + '<th scope="row">' + w.label + '</th><td>' + td + '</td><td>' + recv + '</td></tr>';
    });
    return out;
  }

  function bind() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-clinic]'), function (el) {
      var v = val(el.getAttribute('data-clinic'));
      if (v != null) el.textContent = v;
      if (!v && el.tagName === 'A') el.style.display = 'none';
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-clinic-html]'), function (el) {
      var v = val(el.getAttribute('data-clinic-html'));
      if (v != null) el.innerHTML = v;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-clinic-href]'), function (el) {
      var v = val(el.getAttribute('data-clinic-href'));
      if (v) el.setAttribute('href', v);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-clinic-aria]'), function (el) {
      var t = el.getAttribute('data-clinic-aria').replace(/\{([\w.]+)\}/g, function (m, k) {
        var v = val(k);
        return v == null ? m : v;
      });
      el.setAttribute('aria-label', t);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-hours-table]'), function (tb) {
      tb.innerHTML = rows();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-today]'), function (el) {
      el.setAttribute('data-hours', C.hours.todayAttr);
    });

    /* 요일표를 다시 그렸으니 '오늘 진료' 표시(assets/js/main.js)를 한 번 더 칠합니다 */
    if (typeof window.jwToday === 'function') window.jwToday();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
