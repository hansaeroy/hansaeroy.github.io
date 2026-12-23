(function () {
  var doc = document;
  doc.documentElement.classList.add('switcher-js');
  var data = window.MADANG || null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  /* ---------- 토스트 ---------- */
  var toast = doc.getElementById('toast');
  var timer = null;
  function show(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('is-on'); }, 3400);
  }
  window.showToast = show;

  /* ---------- 데이터 원본으로 목록·표 그리기 ---------- */
  function renderAll() {
    if (!data) return;
    var beans = data.beans;

    var aList = $('[data-render="a-beans"]');
    if (aList) {
      aList.innerHTML = beans.map(function (b) {
        return '<li class="rv" data-bean-id="' + esc(b.id) + '">' +
          '<div class="beanlist__top"><h3>' + esc(b.name) + '</h3><span class="beanlist__price">200g ' + won(b.price200) + '</span></div>' +
          '<p class="beanlist__meta">' + esc(b.metaA) + '</p>' +
          '<p class="beanlist__note">' + esc(b.note) + '</p>' +
          '<p class="beanlist__date">볶은 날짜 ' + esc(data.today.dateDot) + '</p>' +
          '</li>';
      }).join('');
    }

    var aLog = $('[data-render="a-log"]');
    if (aLog) {
      aLog.innerHTML = data.logOrder.map(function (id) {
        var g = data.getBean(id).roastLog;
        return '<tr><th scope="row">' + esc(g.name) + '</th><td>' + esc(g.charge) + '</td><td>' + esc(g.first) + '</td><td>' + esc(g.drop) + '</td><td>' + esc(g.time) + '</td></tr>';
      }).join('');
    }

    var bBody = $('[data-render="b-compare"]');
    if (bBody) {
      bBody.innerHTML = beans.map(function (b, i) {
        var rid = 'cmp-r' + (i + 1);
        function meter(label, n) {
          var bars = '';
          for (var k = 1; k <= 5; k++) bars += k <= n ? '<i class="on"></i>' : '<i></i>';
          return '<span class="meter" role="img" aria-label="' + label + ' 5단계 중 ' + n + '">' + bars + '</span>';
        }
        return '<tr id="' + esc(b.rowId) + '" data-bean-id="' + esc(b.id) + '">' +
          '<th scope="row" id="' + rid + '" headers="cmp-h-bean" data-label="원두"><strong>' + esc(b.name) + '</strong><span>' + esc(b.kind) + '</span></th>' +
          '<td data-label="산지 · 가공" headers="cmp-h-origin ' + rid + '">' + esc(b.origin) + '</td>' +
          '<td data-label="산미" headers="cmp-h-acid ' + rid + '">' + meter('산미', b.acidity) + '<b>' + b.acidity + '</b></td>' +
          '<td data-label="바디감" headers="cmp-h-body ' + rid + '">' + meter('바디감', b.body) + '<b>' + b.body + '</b></td>' +
          '<td data-label="배전도" headers="cmp-h-roast ' + rid + '">' + esc(b.roast) + ' · ' + esc(b.roastTemp) + '</td>' +
          '<td data-label="향미" headers="cmp-h-notes ' + rid + '">' + esc(b.notes) + '</td>' +
          '<td data-label="200g" headers="cmp-h-200 ' + rid + '" class="num">' + won(b.price200) + '</td>' +
          '<td data-label="1kg" headers="cmp-h-1000 ' + rid + '" class="num">' + won(b.price1000) + '</td>' +
          '</tr>';
      }).join('');
    }

    var bGuide = $('[data-render="b-guide"]');
    if (bGuide && data.guide) {
      bGuide.innerHTML = data.guide.map(function (g) {
        var bean = data.getBean(g.id);
        return '<li><span>' + esc(g.when) + '</span><a href="#' + esc(bean.rowId) + '">' + esc(g.label) + ' <span aria-hidden="true">→</span></a></li>';
      }).join('');
    }

    var cList = $('[data-render="c-beans"]');
    if (cList) {
      cList.innerHTML = beans.map(function (b) {
        var title = b.id === 'guji' || b.id === 'huila' ? b.short : b.short;
        return '<li class="rv" data-bean-id="' + esc(b.id) + '">' +
          '<a class="beans__link" href="#" data-toast="시안용 안내입니다 — 실제 오픈 시 [' + esc(b.short) + '] 상품 페이지로 이어집니다.">' +
          '<span class="beans__row"><span class="beans__txt">' +
          '<h3>' + esc(title.replace('에티오피아 ', '').replace('콜롬비아 ', '')) + '</h3>' +
          '<span class="beans__meta">' + esc(b.metaC) + '</span>' +
          '<span class="beans__note">' + esc(b.note) + '</span>' +
          '</span><span class="beans__price">200g ' + won(b.price200) + '</span></span>' +
          '</a></li>';
      }).join('');
    }
  }
  renderAll();

  /* ---------- 운영 정보(로스팅 시작·소금빵 마지막 판·향미 기간)도 data.js 원본으로 맞춘다 ---------- */
  function syncOps() {
    if (!data || !data.ops) return;
    $all('[data-op]').forEach(function (el) {
      var key = el.getAttribute('data-op');
      if (!Object.prototype.hasOwnProperty.call(data.ops, key)) return;
      var v = data.ops[key];
      el.textContent = Array.isArray(v) ? v.join(' · ') : String(v);
    });
  }
  syncOps();

  /* ---------- 3안 전환 바: 개별 안 페이지에서는 접힌 토글(넓은 화면), 좁은 화면에서는 본문 끝 ---------- */
  $all('.plan-switch--corner').forEach(function (sw) {
    var btn = $('.plan-switch__toggle', sw);
    var links = $('.plan-switch__links', sw);
    if (!btn || !links) return;
    function setOpen(open) {
      sw.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? '다른 시안 목록 닫기' : '다른 시안 보기');
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!sw.classList.contains('is-open'));
    });
    doc.addEventListener('click', function (e) {
      if (sw.classList.contains('is-open') && !sw.contains(e.target)) setOpen(false);
    });
    sw.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sw.classList.contains('is-open')) { setOpen(false); btn.focus(); }
    });
    // 검수용: ?review=1 로 열면 펼친 상태로 시작한다
    if (/[?&]review=1(&|$)/.test(location.search)) setOpen(true);
  });

  /* ---------- 데모 버튼·가상 번호 표기 ---------- */
  function markDemoLinks() {
    $all('a[data-toast], .btn[data-toast], [data-toast]').forEach(function (el) {
      if (el.hasAttribute('aria-label')) return;
      var label = (el.textContent || '').replace(/→/g, '').replace(/\s+/g, ' ').trim();
      el.setAttribute('aria-label', (label ? label + ' — ' : '') + '데모 버튼, 실제 연결 없음');
    });
    $all('a[href^="tel:"]').forEach(function (a) {
      if (a.hasAttribute('aria-label')) return;
      var txt = (a.textContent || '').replace(/\s+/g, ' ').trim();
      a.setAttribute('aria-label', '가상 번호 ' + txt + ' — 데모, 실제 연결 안 됨');
    });
  }
  markDemoLinks();

  doc.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-toast]') : null;
    if (t) {
      e.preventDefault();
      var msg = (t.getAttribute('data-toast') || '').replace(/^시안용 안내입니다\s*—\s*/, '');
      show('데모 버튼 — 실제 연결 없음. ' + msg);
      return;
    }
    var tel = e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
    if (tel) {
      e.preventDefault();
      show('데모 버튼 — 실제 연결 없음. 가상 번호 ' + tel.getAttribute('href').replace('tel:', '') + '입니다.');
    }
  });
  // 렌더 후 새로 생긴 데모 링크에도 표기 보강
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', markDemoLinks);

  /* ---------- B안: 취향 추천(3문항) + 원두 행 강조 ---------- */
  function setPicked(rowId, scroll) {
    var row = doc.getElementById(rowId);
    if (!row) return null;
    $all('.cmp tbody tr.is-picked').forEach(function (r) { r.classList.remove('is-picked'); });
    row.classList.add('is-picked');
    if (scroll) {
      if (row.scrollIntoView) row.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
    return row;
  }

  doc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#bean-"]') : null;
    if (!a) return;
    e.preventDefault();
    var id = a.getAttribute('href').slice(1);
    setPicked(id, true);
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });

  var quiz = doc.getElementById('beanQuiz');
  if (quiz && data) {
    /* 1문항(맛 선호)이 1차 기준이다.
       - 산미·과일 → 산미 3 이상(구지 함벨라, 우일라 핑크버번)
       - 고소·단맛 → 산미 2 이하(브라질 세하도, 마당 블렌드)
       적합한 쪽에 +1000을 주므로, 2·3문항 점수(최대 ±100 안팎)로는
       맛 선호가 다른 원두가 1순위가 될 수 없다. */
    function tasteFit(b, q1) { return q1 === 'fruit' ? b.acidity >= 3 : b.acidity <= 2; }
    function score(b, a) {
      var s = tasteFit(b, a.q1) ? 1000 : 0;
      if (a.q2 === 'milk') s += b.body * 12 + b.roastLevel * 8 - b.acidity * 4;
      else s += b.acidity * 5 + (3 - b.roastLevel) * 6;
      if (a.q3 === 'light') s += b.acidity * 10 + (3 - b.roastLevel) * 8;
      else s += b.body * 8 + b.roastLevel * 8 - b.acidity * 10;
      return s;
    }
    var quizNotes = {
      'fruit|black|light': '산미 4의 라이트 로스팅이라 블랙으로 마실 때 산미와 꽃향이 가장 또렷합니다.',
      'fruit|black|bold': '산미·과일을 고르셨지만 묵직하게 드신다면, 산미 3에 바디감 3인 미디엄 우일라가 균형을 잡아 줍니다.',
      'fruit|milk|light': '우유를 넣어도 산미가 묻히지 않도록 단맛과 바디감 3이 받쳐 주는 우일라로 골랐습니다.',
      'fruit|milk|bold': '산미·과일과 우유·묵직함이 서로 당기지만, 산미 3과 바디감 3을 함께 가진 우일라가 둘 다 가장 가깝습니다.',
      'nutty|black|light': '고소·단맛을 고르셨지만 가볍게 드신다면, 단맛은 살리고 산미 2로 무게를 던 마당 블렌드가 어울립니다.',
      'nutty|black|bold': '산미 1에 바디감 4, 배출 온도 211℃로 가장 묵직한 세하도가 맞습니다.',
      'nutty|milk|light': '우유를 넣어도 맛이 묻히지 않고 산미 2가 약간 있어 가볍게 마시기 좋은 마당 블렌드입니다.',
      'nutty|milk|bold': '산미 1로 적고 바디감 4라 묵직하게 우유와 잘 어울리는 세하도가 맞습니다.'
    };
    quiz.addEventListener('submit', function (e) {
      e.preventDefault();
      var ans = {};
      ['q1', 'q2', 'q3'].forEach(function (name) {
        var checked = quiz.querySelector('input[name="' + name + '"]:checked');
        ans[name] = checked ? checked.value : '';
      });
      var best = null, bestScore = -Infinity;
      data.beans.forEach(function (b) {
        var s = score(b, ans);
        if (s > bestScore) { bestScore = s; best = b; }
      });
      if (!best) return;
      setPicked(best.rowId, true);
      var out = doc.getElementById('quizResult');
      if (out) {
        var key = ans.q1 + '|' + ans.q2 + '|' + ans.q3;
        var note = quizNotes[key] || '';
        out.innerHTML = '추천 원두 — <b>' + esc(best.name) + '</b> (' + esc(best.kind) + '). 산미 ' + best.acidity + ' · 바디감 ' + best.body + ' · ' + esc(best.roast) + ' ' + esc(best.roastTemp) + '. ' + esc(note) + ' 아래 비교표에서 이 원두를 강조해 두었습니다.';
      }
    });
  }

  if (location.hash && /^#bean-\d$/.test(location.hash)) {
    setPicked(location.hash.slice(1), false);
  }

  /* ---------- 스크롤 등장 (.rv) ----------
     기본 CSS는 opacity:1; JS·IntersectionObserver 준비 후 html.io-ready일 때만
     화면 밖 요소를 숨겼다가 들어올 때 표시한다. */
  var items = $all('.rv');
  if (items.length) {
    if ('IntersectionObserver' in window && !reduce) {
      var vh = window.innerHeight || doc.documentElement.clientHeight;
      items.forEach(function (i) {
        var r = i.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > 0) i.classList.add('is-in');
      });
      doc.documentElement.classList.add('io-ready');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
      items.forEach(function (i) { io.observe(i); });
    } else {
      items.forEach(function (i) { i.classList.add('is-in'); });
    }
  }
})();
