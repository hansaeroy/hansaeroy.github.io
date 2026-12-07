(function () {
  "use strict";

  /* ---------- mobile menu ---------- */
  var burger = document.querySelector(".burger");
  if (burger) {
    var setMenu = function (open) {
      document.body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    };
    burger.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("menu-open"));
    });
    document.querySelectorAll("#mnav a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    addEventListener("keyup", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
    matchMedia("(min-width: 761px)").addEventListener("change", function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- number count ---------- */
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var counters = document.querySelectorAll("[data-count]");
  function runCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dec = parseInt(el.getAttribute("data-dec") || "0", 10);
    var fmt = function (v) { return v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
    if (reduce) { el.textContent = fmt(target); return; }
    var t0 = performance.now(), dur = 1100;
    function frame(now) {
      var p = Math.min((now - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = fmt(target);
    }
    requestAnimationFrame(frame);
  }
  if (counters.length) {
    if ("IntersectionObserver" in window) {
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { runCount(en.target); co.unobserve(en.target); }
        });
      }, { threshold: 0.6 });
      counters.forEach(function (el) { co.observe(el); });
    } else {
      counters.forEach(runCount);
    }
  }

  /* ---------- tabs ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (group) {
    var tabs = group.querySelectorAll(".tab");
    var panels = group.querySelectorAll(".panel");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) { t.classList.remove("on"); t.setAttribute("aria-selected", "false"); });
        panels.forEach(function (p) { p.classList.remove("on"); });
        tab.classList.add("on");
        tab.setAttribute("aria-selected", "true");
        var target = group.querySelector("#" + tab.getAttribute("data-target"));
        if (target) target.classList.add("on");
      });
    });
  });

  /* ---------- sub nav scroll spy ---------- */
  var sub = document.querySelector(".subnav-in");
  if (sub) {
    var links = Array.prototype.slice.call(sub.querySelectorAll("a"));
    var sections = links.map(function (a) {
      return document.querySelector(a.getAttribute("href"));
    }).filter(Boolean);
    if (sections.length) {
      var spy = function () {
        var y = window.scrollY + 140;
        var current = sections[0];
        sections.forEach(function (s) { if (s.offsetTop <= y) current = s; });
        links.forEach(function (a) {
          a.classList.toggle("on", a.getAttribute("href") === "#" + current.id);
        });
      };
      addEventListener("scroll", spy, { passive: true });
      spy();
    }
  }


  /* ---------- spec tables: mobile stacking labels ---------- */
  document.querySelectorAll("table.spec").forEach(function (table) {
    var head = table.querySelector("thead tr");
    if (!head) return;
    var labels = Array.prototype.map.call(head.children, function (th) {
      return th.textContent.trim();
    });
    table.classList.add("stack");
    table.querySelectorAll("tbody tr").forEach(function (tr) {
      Array.prototype.forEach.call(tr.children, function (td, i) {
        if (labels[i]) td.setAttribute("data-label", labels[i]);
      });
    });
  });

  /* ---------- contact form (static preview) ---------- */
  var form = document.querySelector("[data-inquiry]");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = form.querySelector(".form-msg");
      var name = form.querySelector("#f-name");
      var mail = form.querySelector("#f-mail");
      var body = form.querySelector("#f-body");
      var ok = true;
      [name, mail, body].forEach(function (f) {
        if (!f) return;
        var bad = !f.value.trim() || (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
        f.style.borderColor = bad ? "#b3423a" : "";
        if (bad) ok = false;
      });
      if (!ok) {
        if (msg) {
          msg.textContent = "필수 항목과 이메일 주소를 확인해 주세요.";
          msg.classList.add("on");
        }
        return;
      }
      if (msg) {
        msg.textContent = "시안 화면입니다 — 실제 문의는 전송되지 않습니다. 실제 사이트에서는 영업일 기준 1일 안에 회신합니다.";
        msg.classList.add("on");
      }
    });
  }
})();
