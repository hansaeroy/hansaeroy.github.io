/* 문턱건축 — 어워즈 레퍼런스 독립 시안
   외부 라이브러리 없이: 가벼운 관성 스크롤 · 슬라이드 · 마스크 리빌 · 패럴랙스 · 메뉴 푸시 */
(function(){
  'use strict';

  var doc = document, root = doc.documentElement, body = doc.body;
  var qs = function(s,c){ return (c||doc).querySelector(s); };
  var qsa = function(s,c){ return Array.prototype.slice.call((c||doc).querySelectorAll(s)); };
  var clamp = function(v,a,b){ return Math.max(a, Math.min(b, v)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var smoothOK = !reduced && finePointer;

  /* ───────── 헤더: 스크롤 상태 + 밝기 전환 ───────── */
  var hdr = qs('#hdr');
  var hdrSections = qsa('[data-hdr]');
  function updateHdr(){
    var line = 34, theme = 'light';
    for (var i = 0; i < hdrSections.length; i++){
      var r = hdrSections[i].getBoundingClientRect();
      if (r.top <= line && r.bottom > line){ theme = hdrSections[i].getAttribute('data-hdr'); break; }
    }
    if (hdr.getAttribute('data-theme') !== theme) hdr.setAttribute('data-theme', theme);
    hdr.classList.toggle('is-scrolled', window.scrollY > 90);
  }

  /* ───────── 관성 스크롤 (휠 입력을 부드럽게) ───────── */
  var SS = { cur: 0, target: 0, active: false };
  function maxScroll(){ return Math.max(0, root.scrollHeight - window.innerHeight); }
  SS.cur = SS.target = window.scrollY;

  if (smoothOK){
    window.addEventListener('wheel', function(e){
      if (e.ctrlKey || body.classList.contains('menu-open')) return;
      var d = e.deltaY;
      if (e.deltaMode === 1) d *= 16; else if (e.deltaMode === 2) d *= window.innerHeight;
      e.preventDefault();
      SS.target = clamp(SS.target + d, 0, maxScroll());
      SS.active = true;
    }, { passive: false });
  }
  window.addEventListener('scroll', function(){
    if (!SS.active){
      SS.cur = SS.target = window.scrollY;
    } else if (Math.abs(window.scrollY - SS.cur) > 60){
      // 스크롤바 드래그·키보드 등 외부 스크롤이 들어오면 그 위치를 따른다
      SS.cur = SS.target = window.scrollY; SS.active = false;
    }
  }, { passive: true });

  function absTop(el){
    var y = 0;
    while (el){ y += el.offsetTop; el = el.offsetParent; }
    return y;
  }
  function scrollToY(y){
    y = clamp(y, 0, maxScroll());
    if (smoothOK){ SS.target = y; SS.active = true; }
    else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  }

  /* ───────── 메뉴 (페이지를 아래로 밀어 내리는 패널) ───────── */
  var menuBtn = qs('#menuBtn'), menu = qs('#menu');
  function setMenu(open){
    body.classList.toggle('menu-open', open);
    body.classList.toggle('is-locked', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  if (menuBtn && menu){
    menuBtn.addEventListener('click', function(){
      setMenu(!body.classList.contains('menu-open'));
    });
    doc.addEventListener('keydown', function(e){
      if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false);
    });
  }

  /* ───────── 앵커 이동 ───────── */
  doc.addEventListener('click', function(e){
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href');
    if (!id || id === '#') return;
    if (id === '#note' && a.closest('.note__list')) return; // 노트 행은 제자리 링크
    var target = id === '#top' ? null : doc.getElementById(id.slice(1));
    if (id !== '#top' && !target) return;
    e.preventDefault();
    if (body.classList.contains('menu-open')) setMenu(false);
    requestAnimationFrame(function(){
      scrollToY(id === '#top' ? 0 : absTop(target));
      if (history.replaceState) history.replaceState(null, '', id === '#top' ? location.pathname + location.search : id);
    });
  });

  /* ───────── 첫 화면 슬라이드 ───────── */
  var hero = qs('.hero');
  var slides = qsa('.hero__slide');
  var heroLines = qsa('.hero__line');
  var heroThumbs = qsa('.hero__thumb');
  var heroNum = qs('#heroNum');
  var heroCap = qs('#heroCap');
  var heroBar = qs('#heroBar');
  var heroWord = qs('#heroWord');
  var HERO_DUR = 9000;
  var heroCaps = ['01 — 창신동 모퉁이 가게', '02 — 숭인동 목욕탕', '03 — 성북동 목조주택'];
  var hi = 0, heroTimer = null, heroVisible = true, heroPaused = false;

  function pad2(n){ return n < 10 ? '0' + n : '' + n; }
  function heroBarStart(){
    if (!heroBar) return;
    if (reduced){ heroBar.style.transform = 'scaleX(0)'; return; }
    heroBar.style.transition = 'none';
    heroBar.style.transform = 'scaleX(0)';
    void heroBar.offsetWidth;
    heroBar.style.transition = 'transform ' + HERO_DUR + 'ms linear';
    heroBar.style.transform = 'scaleX(1)';
  }
  function heroBarStop(){
    if (!heroBar) return;
    var cs = window.getComputedStyle(heroBar);
    var m = cs.transform && cs.transform !== 'none' ? cs.transform : '';
    heroBar.style.transition = 'none';
    heroBar.style.transform = m || 'scaleX(0)';
  }
  function heroSchedule(){
    clearTimeout(heroTimer);
    if (reduced || !heroVisible || heroPaused || doc.hidden) return;
    heroTimer = setTimeout(function(){ heroGo(hi + 1); }, HERO_DUR);
  }
  function heroGo(i){
    if (slides.length < 2) return;
    var next = (i + slides.length) % slides.length;
    if (next === hi) return;
    var prev = hi; hi = next;
    slides.forEach(function(s, k){
      s.classList.toggle('is-on', k === hi);
      s.classList.toggle('is-prev', k === prev);
    });
    heroLines.forEach(function(l, k){ l.classList.toggle('is-on', k === hi); });
    heroThumbs.forEach(function(t, k){
      var on = k === hi;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (heroNum) heroNum.textContent = pad2(hi + 1);
    if (heroCap) heroCap.textContent = heroCaps[hi] || '';
    if (heroWord && !reduced){
      heroWord.classList.remove('is-swap');
      void heroWord.offsetWidth;
      heroWord.classList.add('is-swap');
    }
    heroBarStart();
    heroSchedule();
  }
  if (hero && slides.length){
    heroThumbs.forEach(function(t){
      t.addEventListener('click', function(){ heroGo(parseInt(t.getAttribute('data-goto'), 10) || 0); });
    });
    doc.addEventListener('keydown', function(e){
      if (!heroVisible || body.classList.contains('menu-open')) return;
      if (e.key === 'ArrowRight') heroGo(hi + 1);
      if (e.key === 'ArrowLeft') heroGo(hi - 1);
    });
    doc.addEventListener('visibilitychange', function(){
      if (doc.hidden){ clearTimeout(heroTimer); heroBarStop(); }
      else if (!reduced && heroVisible && !heroPaused){ heroBarStart(); heroSchedule(); }
    });
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(entries){
        var en = entries[0];
        heroVisible = en.isIntersecting;
        if (heroVisible){ heroBarStart(); heroSchedule(); }
        else { clearTimeout(heroTimer); heroBarStop(); }
      }, { threshold: 0.18 }).observe(hero);
    }
    heroBarStart();
    heroSchedule();
  }

  /* ───────── 등장 리빌 (줄 마스크 · 클립 · 페이드) ───────── */
  var revealEls = qsa('[data-reveal], [data-lines]');
  if ('IntersectionObserver' in window && !reduced){
    // clip-path 로 가려진 요소는 그 자체로는 교차 판정이 되지 않으므로 부모를 관찰한다
    var watched = new Map();
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting){
          en.target.classList.add('is-in');
          (watched.get(en.target) || []).forEach(function(t){ t.classList.add('is-in'); });
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function(el){
      var isClip = el.getAttribute('data-reveal') === 'clip';
      var target = (isClip && el.parentElement) ? el.parentElement : el;
      if (isClip && el.parentElement){
        var list = watched.get(target) || [];
        list.push(el);
        watched.set(target, list);
      }
      io.observe(target);
    });
  } else {
    revealEls.forEach(function(el){ el.classList.add('is-in'); });
  }

  /* ───────── 패럴랙스 · 첫 화면 스크롤 효과 · 헤더 ───────── */
  var pxEls = qsa('[data-parallax]').map(function(el){
    return { el: el, fig: el.closest('.media'), amp: parseFloat(el.getAttribute('data-parallax')) || 40 };
  });
  var heroStage = qs('.hero__stage');
  var heroFoot = qs('.hero__foot');
  var tick = 0;

  function updateParallax(){
    if (reduced) return;
    var vh = window.innerHeight;
    for (var i = 0; i < pxEls.length; i++){
      var p = pxEls[i], fig = p.fig;
      if (!fig) continue;
      var r = fig.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) continue;
      var prog = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2); // -1 .. 1
      p.el.style.transform = 'translate3d(0,' + (prog * p.amp).toFixed(2) + 'px,0)';
    }
  }
  function updateHeroScroll(){
    if (!hero || reduced) return;
    var y = window.scrollY, h = window.innerHeight;
    if (y > h * 1.25) return;
    var p = clamp(y / h, 0, 1);
    if (heroStage) heroStage.style.transform = 'translate3d(0,' + (p * 12).toFixed(2) + '%,0) scale(' + (1 + p * 0.035).toFixed(4) + ')';
    if (heroWord){
      heroWord.style.transform = 'translate3d(0,calc(-50% + ' + (-p * 70).toFixed(1) + 'px),0)';
      heroWord.style.opacity = String(clamp(1 - p * 1.5, 0, 1));
    }
    if (heroFoot) heroFoot.style.opacity = String(clamp(1 - p * 2.2, 0, 1));
    var go = qs('.hero__go');
    if (go) go.style.opacity = String(clamp(1 - p * 2.2, 0, 1));
  }

  function frame(){
    if (SS.active){
      var diff = SS.target - SS.cur;
      SS.cur += diff * 0.115;
      if (Math.abs(diff) < 0.35){ SS.cur = SS.target; SS.active = false; }
      window.scrollTo(0, SS.cur);
    }
    updateHdr();
    updateHeroScroll();
    updateParallax();
    tick++;
  }
  function loop(){ frame(); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);

  /* ───────── 분야 목록: 호버·포커스에 따라 왼쪽 설명 교체 ───────── */
  var fieldItems = qsa('#fieldList li');
  var fieldDesc = qs('#fieldDesc');
  function setField(li){
    fieldItems.forEach(function(x){ x.classList.toggle('is-on', x === li); });
    if (!fieldDesc) return;
    var d = li.getAttribute('data-desc') || '';
    if (fieldDesc.textContent === d) return;
    fieldDesc.style.opacity = '0';
    setTimeout(function(){ fieldDesc.textContent = d; fieldDesc.style.opacity = '1'; }, 170);
  }
  fieldItems.forEach(function(li){
    li.addEventListener('mouseenter', function(){ setField(li); });
    li.addEventListener('focus', function(){ setField(li); });
  });

  /* ───────── 의뢰인 말: 자동 순환 + 숫자 축소 교체 ───────── */
  var vqs = qsa('.voices__q');
  var vNum = qs('#voiceNum');
  var vBar = qs('#voiceBar');
  var vPrev = qs('#voicePrev'), vNext = qs('#voiceNext');
  var VOICE_DUR = 10000;
  var vi = 0, vTimer = null, vVisible = true;
  function voiceBarStart(){
    if (!vBar) return;
    if (reduced){ vBar.style.transform = 'scaleX(0)'; return; }
    vBar.style.transition = 'none';
    vBar.style.transform = 'scaleX(0)';
    void vBar.offsetWidth;
    vBar.style.transition = 'transform ' + VOICE_DUR + 'ms linear';
    vBar.style.transform = 'scaleX(1)';
  }
  function voiceBarStop(){
    if (!vBar) return;
    var cs = window.getComputedStyle(vBar);
    vBar.style.transition = 'none';
    vBar.style.transform = (cs.transform && cs.transform !== 'none') ? cs.transform : 'scaleX(0)';
  }
  function voiceSchedule(){
    clearTimeout(vTimer);
    if (reduced || !vVisible || doc.hidden) return;
    vTimer = setTimeout(function(){ voiceGo(vi + 1); }, VOICE_DUR);
  }
  function voiceGo(i){
    if (vqs.length < 2) return;
    var next = (i + vqs.length) % vqs.length;
    if (next === vi) return;
    var prev = vi; vi = next;
    vqs[prev].classList.remove('is-on');
    vqs[vi].classList.add('is-on');
    if (vNum){
      vNum.classList.add('is-out');
      setTimeout(function(){
        vNum.textContent = pad2(vi + 1);
        vNum.classList.remove('is-out');
      }, reduced ? 0 : 240);
    }
    voiceBarStart();
    voiceSchedule();
  }
  if (vqs.length){
    if (vPrev) vPrev.addEventListener('click', function(){ voiceGo(vi - 1); });
    if (vNext) vNext.addEventListener('click', function(){ voiceGo(vi + 1); });
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(entries){
        vVisible = entries[0].isIntersecting;
        if (vVisible){ voiceBarStart(); voiceSchedule(); } else { clearTimeout(vTimer); voiceBarStop(); }
      }, { threshold: 0.25 }).observe(qs('.voices'));
    }
    voiceBarStart();
    voiceSchedule();
  }
})();
