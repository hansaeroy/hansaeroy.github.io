// 마메든LAB A안 시안 — 최소 스크립트
// 모션은 CSS가 담당하고, 여기서는 헤더 상태만 다룹니다.

(function () {
  var header = document.getElementById('header');
  if (!header) return;

  var update = function () {
    if (window.scrollY > 8) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
})();
