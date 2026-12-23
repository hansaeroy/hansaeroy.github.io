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

  /* ───────── 헤더: 스크롤 상태 + 밝기 전환 + 접힌 내비 inert ───────── */
  var hdr = qs('#hdr');
  var hdrNav = qs('.hdr__nav');
  var hdrCta = qs('.hdr__cta');
  var hdrSections = qsa('[data-hdr]');
  function setInert(el, on){
    if (!el) return;
    if (on){ el.setAttribute('inert', ''); el.setAttribute('aria-hidden', 'true'); }
    else { el.removeAttribute('inert'); el.removeAttribute('aria-hidden'); }
  }
  function syncHdrA11y(scrolled){
    var menuOpen = body.classList.contains('menu-open');
    // 접힌 내비는 화면에서 사라질 때 접근성 트리와 탭 순서에서도 함께 뺀다
    var navHidden = scrolled || menuOpen;
    if (hdrNav && (hdrNav.hasAttribute('inert') !== navHidden)) setInert(hdrNav, navHidden);
    if (hdrCta && (hdrCta.hasAttribute('inert') !== menuOpen)) setInert(hdrCta, menuOpen);
  }
  function updateHdr(){
    var line = 34, theme = 'light';
    for (var i = 0; i < hdrSections.length; i++){
      var r = hdrSections[i].getBoundingClientRect();
      if (r.top <= line && r.bottom > line){ theme = hdrSections[i].getAttribute('data-hdr'); break; }
    }
    if (hdr.getAttribute('data-theme') !== theme) hdr.setAttribute('data-theme', theme);
    var scrolled = window.scrollY > 90;
    hdr.classList.toggle('is-scrolled', scrolled);
    syncHdrA11y(scrolled);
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
  var mainEl = qs('#main'), skipLink = qs('.skip'), hdrLogo = qs('.hdr__logo');
  function menuFocusables(){
    return qsa('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', menu).filter(function(el){
      return el.getClientRects().length > 0;
    });
  }
  function setMenu(open, restoreFocus){
    var wasOpen = body.classList.contains('menu-open');
    body.classList.toggle('menu-open', open);
    body.classList.toggle('is-locked', open);
    setInert(menu, !open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    // 메뉴가 열려 있는 동안에는 본문(<main>)·스킵 링크·헤더 로고를 접근성 트리와 탭 순서에서 뺀다
    setInert(mainEl, open);
    setInert(skipLink, open);
    setInert(hdrLogo, open);
    syncHdrA11y(window.scrollY > 90);
    if (open && !wasOpen){
      var first = menuFocusables()[0];
      if (first) first.focus();
    }
    if (!open && wasOpen && restoreFocus && menuBtn && menuBtn.getClientRects().length){
      menuBtn.focus();
    }
  }
  if (menuBtn && menu){
    menuBtn.addEventListener('click', function(){
      var open = !body.classList.contains('menu-open');
      setMenu(open, false);
    });
    doc.addEventListener('keydown', function(e){
      if (!body.classList.contains('menu-open')) return;
      if (e.key === 'Escape'){ setMenu(false, true); return; }
      if (e.key !== 'Tab') return;
      var f = menuFocusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], active = doc.activeElement;
      if (!menu.contains(active)){ e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
      if (e.shiftKey && active === first){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last){ e.preventDefault(); first.focus(); }
    });
  }

  /* ───────── 데모 안내(가상 연락처·채널) + 작업 노트 상세 모달 ───────── */
  var toastEl = qs('#toast'), toastTimer = null;
  function showToast(msg){
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toastEl.classList.remove('is-on'); }, 3800);
  }

  var NOTES = {
    n1: {
      date: '2026.11', cat: '준공 1년', title: '숭인동 목욕탕, 문을 연 지 1년',
      body: [
        '2025년 11월 둘째 주에 문을 열었습니다. 탕은 메우지 않고 바닥만 올렸습니다.',
        '원래 타일 벽과 천창은 그대로 두었습니다. 동네 사람들이 들어와 앉는 작업실로, 1년 동안 주말마다 사람이 오갔습니다.'
      ]
    },
    n2: {
      date: '2026.09', cat: '현장', title: '봉제공장 기계 22대 옮기기',
      body: [
        '기계 스무 대가 도는 동안 공사해야 했습니다. 소음과 먼지는 따로 막고, 창은 그대로 썼습니다.',
        '밤 열 시부터 아침 여섯 시 사이에 하루 두 대씩, 11일 동안 조금씩 옮겼습니다.'
      ]
    },
    n3: {
      date: '2026.08', cat: '소개', title: '성북동 주택, 건축 잡지 8월호',
      body: [
        '증축 과정을 여섯 쪽에 걸쳐 짧게 실었습니다.',
        '50년 된 기둥은 살리고, 지붕 아래 방 두 개를 더했습니다. 마당 한 평을 계단에 줬습니다.'
      ]
    },
    n4: {
      date: '2026.04', cat: '작업실', title: '도면을 거는 벽',
      body: [
        '말린 종이 도면을 펴서 걸어 두는 벽을 작업실에 만들었습니다.',
        '도면을 책상 위에 펴 놓고 회의하는 대신, 벽에 걸어 두고 함께 봅니다.'
      ]
    }
  };
  var noteDialog = qs('#noteDialog'), noteClose = qs('#noteDialogClose'), lastNoteLink = null;
  function openNote(key, trigger){
    var n = NOTES[key];
    if (!n || !noteDialog || typeof noteDialog.showModal !== 'function') return;
    lastNoteLink = trigger || null;
    qs('#noteDialogDate').textContent = n.date;
    qs('#noteDialogCat').textContent = n.cat;
    qs('#noteDialogTitle').textContent = n.title;
    var bodyEl = qs('#noteDialogBody');
    bodyEl.innerHTML = '';
    n.body.forEach(function(t){ var p = doc.createElement('p'); p.textContent = t; bodyEl.appendChild(p); });
    noteDialog.showModal();
  }
  if (noteDialog){
    if (noteClose) noteClose.addEventListener('click', function(){ noteDialog.close(); });
    noteDialog.addEventListener('click', function(e){ if (e.target === noteDialog) noteDialog.close(); });
    noteDialog.addEventListener('close', function(){ if (lastNoteLink && lastNoteLink.focus) lastNoteLink.focus(); });
  }

  // 가상 연락처(전화·메일) 버튼에 가상 예시 표기를 넣는다 — 실제 tel:/mailto: 링크는 HTML에 두지 않는다
  qsa('.js-demo-contact').forEach(function(btn){
    var txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
    if (!btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', txt + ' — 가상 예시, 실제 연결 안 됨');
  });

  doc.addEventListener('click', function(e){
    var contactBtn = e.target.closest ? e.target.closest('.js-demo-contact') : null;
    if (contactBtn){
      e.preventDefault();
      showToast(contactBtn.getAttribute('data-demo') || '가상 포트폴리오 예시입니다 — 실제 연락처가 아니라 연결되지 않습니다.');
      return;
    }
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    if (a.classList.contains('js-demo')){
      e.preventDefault();
      showToast(a.getAttribute('data-demo') || '가상 포트폴리오 예시입니다 — 실제 연결이 없는 데모 링크입니다.');
      return;
    }
    if (a.classList.contains('note__link')){
      e.preventDefault();
      openNote(a.getAttribute('data-note'), a);
      return;
    }
  });

  /* ───────── 앵커 이동 ───────── */
  doc.addEventListener('click', function(e){
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    if (a.classList.contains('note__link')) return; // 작업 노트는 상세 모달로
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
  var hi = 0, heroTimer = null, heroVisible = true;
  var heroUserPaused = false, heroHeld = false, heroHoldOverride = false;
  var heroToggle = qs('#heroToggle');
  function heroIsHeld(){ return heroHeld && !heroHoldOverride; }
  function heroIsStopped(){ return reduced || !heroVisible || doc.hidden || heroUserPaused || heroIsHeld(); }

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
    if (heroIsStopped()) return;
    heroTimer = setTimeout(function(){ heroGo(hi + 1); }, HERO_DUR);
  }
  function heroSync(){
    clearTimeout(heroTimer);
    if (heroIsStopped()){ heroBarStop(); return; }
    heroBarStart();
    heroSchedule();
  }
  function heroToggleUi(){
    if (!heroToggle) return;
    heroToggle.classList.toggle('is-paused', heroUserPaused);
    if (reduced){
      heroToggle.disabled = true;
      heroToggle.setAttribute('aria-label', '모션 최소화 설정에서는 첫 화면 자동 넘김이 꺼져 있습니다');
      heroToggle.removeAttribute('title');
      return;
    }
    heroToggle.disabled = false;
    heroToggle.setAttribute('aria-label', heroUserPaused ? '첫 화면 슬라이드 자동 넘김 다시 시작' : '첫 화면 슬라이드 자동 넘김 일시정지');
    heroToggle.setAttribute('title', heroUserPaused ? '자동 넘김 다시 시작' : '자동 넘김 일시정지');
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
    heroSync();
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
      else heroSync();
    });
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(entries){
        heroVisible = entries[0].isIntersecting;
        heroSync();
      }, { threshold: 0.18 }).observe(hero);
    }
    // 마우스 호버·키보드 포커스 시 자동 순환 일시정지 (토글 버튼 자체는 예외)
    hero.addEventListener('pointerenter', function(e){
      if (e.pointerType && e.pointerType !== 'mouse') return;
      heroHeld = true; heroHoldOverride = false; heroSync();
    });
    hero.addEventListener('pointerleave', function(){
      heroHeld = false; heroHoldOverride = false; heroSync();
    });
    hero.addEventListener('focusin', function(e){
      if (heroToggle && heroToggle.contains(e.target)) return;
      heroHeld = true; heroHoldOverride = false; heroSync();
    });
    hero.addEventListener('focusout', function(e){
      if (hero.contains(e.relatedTarget)) return;
      heroHeld = false; heroHoldOverride = false; heroSync();
    });
    if (heroToggle){
      heroToggle.addEventListener('click', function(){
        heroUserPaused = !heroUserPaused;
        if (!heroUserPaused) heroHoldOverride = true;
        heroToggleUi();
        heroSync();
      });
      heroToggleUi();
    }
    heroSync();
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
  var voiceUserPaused = false, voiceHeld = false, voiceHoldOverride = false;
  var vToggle = qs('#voiceToggle');
  var voicesSec = qs('.voices');
  function voiceIsHeld(){ return voiceHeld && !voiceHoldOverride; }
  function voiceIsStopped(){ return reduced || !vVisible || doc.hidden || voiceUserPaused || voiceIsHeld(); }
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
    if (voiceIsStopped()) return;
    vTimer = setTimeout(function(){ voiceGo(vi + 1); }, VOICE_DUR);
  }
  function voiceSync(){
    clearTimeout(vTimer);
    if (voiceIsStopped()){ voiceBarStop(); return; }
    voiceBarStart();
    voiceSchedule();
  }
  function voiceToggleUi(){
    if (!vToggle) return;
    if (reduced){
      vToggle.disabled = true;
      vToggle.textContent = '자동 넘김 꺼짐';
      vToggle.setAttribute('aria-label', '모션 최소화 설정에서는 의뢰인 말 자동 넘김이 꺼져 있습니다');
      return;
    }
    vToggle.disabled = false;
    vToggle.textContent = voiceUserPaused ? '재생' : '일시정지';
    vToggle.setAttribute('aria-label', voiceUserPaused ? '의뢰인 말 자동 넘김 재생' : '의뢰인 말 자동 넘김 일시정지');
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
    voiceSync();
  }
  if (vqs.length){
    if (vPrev) vPrev.addEventListener('click', function(){ voiceGo(vi - 1); });
    if (vNext) vNext.addEventListener('click', function(){ voiceGo(vi + 1); });
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(entries){
        vVisible = entries[0].isIntersecting;
        voiceSync();
      }, { threshold: 0.25 }).observe(voicesSec);
    }
    if (voicesSec){
      // 호버·포커스 시 자동 순환 일시정지 (토글 버튼 자체는 예외)
      voicesSec.addEventListener('pointerenter', function(e){
        if (e.pointerType && e.pointerType !== 'mouse') return;
        voiceHeld = true; voiceHoldOverride = false; voiceSync();
      });
      voicesSec.addEventListener('pointerleave', function(){
        voiceHeld = false; voiceHoldOverride = false; voiceSync();
      });
      voicesSec.addEventListener('focusin', function(e){
        if (vToggle && vToggle.contains(e.target)) return;
        voiceHeld = true; voiceHoldOverride = false; voiceSync();
      });
      voicesSec.addEventListener('focusout', function(e){
        if (voicesSec.contains(e.relatedTarget)) return;
        voiceHeld = false; voiceHoldOverride = false; voiceSync();
      });
    }
    if (vToggle){
      vToggle.addEventListener('click', function(){
        voiceUserPaused = !voiceUserPaused;
        if (!voiceUserPaused) voiceHoldOverride = true;
        voiceToggleUi();
        voiceSync();
      });
      voiceToggleUi();
    }
    voiceSync();
  }
})();
