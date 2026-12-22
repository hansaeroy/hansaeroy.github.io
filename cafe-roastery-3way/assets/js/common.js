(function () {
  var toast = document.getElementById('toast');
  var timer = null;
  function show(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('is-on'); }, 2800);
  }
  window.showToast = show;

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-toast]') : null;
    if (t) {
      e.preventDefault();
      show(t.getAttribute('data-toast'));
      return;
    }
    var tel = e.target.closest ? e.target.closest('a[href^="tel:"]') : null;
    if (tel) {
      e.preventDefault();
      show('시안용 번호입니다 — 실제 오픈 시 ' + tel.getAttribute('href').replace('tel:', '') + '로 걸립니다.');
    }
  });

  // 스크롤 등장
  var items = document.querySelectorAll('.rv');
  if (items.length) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window && !reduce) {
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
