/* =========================================================
   موسوعة الشخصيات — سلوك الصفحة
   شاشة واحدة بثلاثة أعمدة: القائمة (يمين) + البورتريه (وسط)
   + البيانات (شمال). كل عمود بيسكرول لوحده.
   البيانات كلها من assets/js/characters.js (مصفوفة واحدة).
   ========================================================= */
(function () {
  "use strict";

  var DATA = window.EYAD_CHARACTERS || [];
  if (!DATA.length) return;

  var DIR = "assets/img/characters/";
  /* الموسوعة مرتّبة بالروايات زي الـPDF: ماذا تنتظر؟ ← Lost Horizon ← حيث لا نصل */
  var BOOKS = [
    { key: "matha", title: "ماذا تنتظر؟", mark: "م" },
    { key: "lost", title: "Lost Horizon", mark: "L" },
    { key: "hayth", title: "حيث لا نصل", mark: "ح" }
  ];
  var MOBILE = 980;

  var listEl = document.getElementById("enc-names");
  var lettersEl = document.getElementById("enc-letters");
  var portraitEl = document.getElementById("enc-portrait");
  var detailEl = document.getElementById("enc-detail");
  var qEl = document.getElementById("enc-q");
  var countEl = document.getElementById("enc-count");
  var encEl = document.getElementById("enc");
  var pickerEl = document.getElementById("enc-picker-name");
  var backdrop = document.querySelector(".enc__backdrop");
  if (!listEl || !portraitEl || !detailEl) return;

  var byId = {};
  DATA.forEach(function (c) { byId[c.id] = c; });

  var current = null;
  var query = "";

  /* ---------- helpers ---------- */
  function norm(s) {
    return String(s || "")
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .trim();
  }
  function initial(name) {
    var c = norm(name).charAt(0);
    return LETTERS.indexOf(c) > -1 ? c : "#";
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function relabel() {
    if (window.EYADi18n) window.EYADi18n.apply();
  }
  function isMobile() { return window.innerWidth <= MOBILE; }
  function thumbOf(file) { return DIR + file.replace(/\.jpg$/i, "-thumb.jpg"); }

  /* ---------- letter rail ---------- */
  function renderLetters() {
    var have = {};
    DATA.forEach(function (c) { have[c.book] = true; });
    lettersEl.innerHTML = BOOKS.map(function (b) {
      var on = !!have[b.key];
      return '<button type="button" class="enc__letter' + (on ? " is-on" : "") + '" data-book="' + b.key + '"' +
        ' title="' + esc(b.title) + '" aria-label="' + esc(b.title) + '"' +
        (on ? "" : " disabled") + ">" + b.mark + "</button>";
    }).join("");
  }

  /* ---------- names list ---------- */
  function renderList() {
    var q = norm(query);
    var items = DATA.filter(function (c) {
      if (!q) return true;
      return norm(c.name).indexOf(q) > -1 || norm(c.tag).indexOf(q) > -1 || norm(c.bookTitle).indexOf(q) > -1;
    });

    if (countEl) countEl.textContent = String(items.length);

    if (!items.length) {
      listEl.innerHTML = '<p class="enc__empty">لا توجد شخصية بهذا الاسم.</p>';
      return;
    }

    var groups = [];
    BOOKS.forEach(function (b) {
      var list = items.filter(function (c) { return c.book === b.key; });
      if (list.length) groups.push({ key: b.key, title: b.title, items: list });
    });

    var html = "";
    groups.forEach(function (g) {
      html += '<div class="enc__group" data-group="' + g.key + '">' +
        '<div class="enc__group-h">' + esc(g.title) + "</div>";
      g.items.forEach(function (c) {
        var av = c.img
          ? '<span class="enc-row__av"><img src="' + thumbOf(c.img) + '" alt="" width="44" height="44" loading="lazy" decoding="async"></span>'
          : '<span class="enc-row__av enc-row__av--l">' + esc(initial(c.name)) + "</span>";
        html += '<button type="button" class="enc-row' + (current && current.id === c.id ? " is-active" : "") +
          '" data-id="' + c.id + '">' + av +
          '<span class="enc-row__txt"><b>' + esc(c.name) + "</b><i>" + esc(c.bookTitle) + " · " + esc(c.tag) + "</i></span>" +
          "</button>";
      });
      html += "</div>";
    });
    listEl.innerHTML = html;

    /* a missing thumbnail falls back to the initial circle */
    Array.prototype.forEach.call(listEl.querySelectorAll(".enc-row__av img"), function (img) {
      img.addEventListener("error", function () {
        var c = byId[img.closest(".enc-row").getAttribute("data-id")];
        var span = document.createElement("span");
        span.className = "enc-row__av enc-row__av--l";
        span.textContent = c ? initial(c.name) : "";
        img.parentNode.replaceWith(span);
      });
    });
  }

  function markActive() {
    Array.prototype.forEach.call(listEl.querySelectorAll(".enc-row"), function (b) {
      b.classList.toggle("is-active", !!current && b.getAttribute("data-id") === current.id);
    });
  }

  /* ---------- portrait ---------- */
  function renderPortrait(c) {
    var hasImg = !!c.img;
    var html = '<div class="enc__frame' + (hasImg ? "" : " is-missing") + '">';
    if (hasImg) {
      html += '<img src="' + DIR + c.img + '"' +
        ' srcset="' + DIR + c.img.replace(/\.jpg$/i, "-sm.jpg") + " 480w, " + DIR + c.img + ' 800w"' +
        ' sizes="(max-width: 980px) 100vw, 46vw" width="760" height="1013"' +
        ' alt="بورتريه ' + esc(c.name) + '" loading="lazy" decoding="async">';
    }
    html += '<div class="enc__soon"><i></i><span>قريبًا</span><small>' + esc(c.name) + "</small></div>";
    html += "</div>";
    portraitEl.innerHTML = html;

    var img = portraitEl.querySelector("img");
    if (img) {
      img.addEventListener("error", function () {
        var frame = img.parentNode;
        if (frame) frame.classList.add("is-missing");
        img.remove();
      });
    }
  }

  /* ---------- detail ---------- */
  function renderDetail(c) {
    var attrs = [["الرواية", c.bookTitle], ["الدور", c.tag], ["التصنيف", c.genre]];

    detailEl.innerHTML =
      '<div class="enc__head">' +
        '<h2 class="enc__name">' + esc(c.name) + "</h2>" +
        '<p class="enc__sub">' + esc(c.tag) + " · " + esc(c.bookTitle) + "</p>" +
      "</div>" +
      '<div class="tabs" role="tablist" aria-label="تبويبات الشخصية">' +
        '<button class="tab" type="button" role="tab" id="enc-t-about" aria-controls="enc-p-about" aria-selected="true" data-enc-tab="about">نبذة</button>' +
        '<button class="tab" type="button" role="tab" id="enc-t-detail" aria-controls="enc-p-detail" aria-selected="false" data-enc-tab="detail">تفاصيل</button>' +
      "</div>" +
      '<div class="enc__panel" id="enc-p-about" role="tabpanel" aria-labelledby="enc-t-about">' +
        '<dl class="enc__attrs">' +
          attrs.map(function (a) {
            return '<div class="enc__attr"><dt>' + a[0] + "</dt><dd>" + esc(a[1]) + "</dd></div>";
          }).join("") +
        "</dl>" +
        '<p class="enc__bio">' + esc(c.role) + "</p>" +
      "</div>" +
      '<div class="enc__panel" id="enc-p-detail" role="tabpanel" aria-labelledby="enc-t-detail" hidden>' +
        '<p class="enc__label">الوصف البصري</p>' +
        '<p class="enc__bio">' + esc(c.portrait) + "</p>" +
        '<a class="btn btn--quiet btn--sm enc__world" href="world-' + c.book + '.html">صفحة العالم</a>' +
      "</div>";

    bindTabs();
  }

  function bindTabs() {
    var tabs = detailEl.querySelectorAll("[data-enc-tab]");
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.addEventListener("click", function () {
        Array.prototype.forEach.call(tabs, function (t) {
          var on = t === tab;
          t.setAttribute("aria-selected", String(on));
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !on;
        });
        relabel();
      });
    });
  }

  /* ---------- selection ---------- */
  function scrollActiveIntoView() {
    var active = listEl.querySelector(".enc-row.is-active");
    if (!active) return;
    var box = listEl.getBoundingClientRect();
    var r = active.getBoundingClientRect();
    if (r.top < box.top + 8) listEl.scrollTop -= (box.top + 8 - r.top);
    else if (r.bottom > box.bottom - 8) listEl.scrollTop += (r.bottom - box.bottom + 8);
  }

  function select(id, opts) {
    var c = byId[id] || DATA[0];
    current = c;
    renderPortrait(c);
    renderDetail(c);
    markActive();
    if (pickerEl) pickerEl.textContent = c.name;
    if (!opts || opts.hash !== false) {
      try { history.replaceState(null, "", "#" + c.id); } catch (e) {}
    }
    if (isMobile()) closeList();
    relabel();
    scrollActiveIntoView();
    if (detailEl.scrollTop) detailEl.scrollTop = 0;
  }

  /* ---------- list drawer (mobile) ---------- */
  function openList() {
    if (!encEl) return;
    encEl.classList.add("is-list-open");
    if (backdrop) backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    if (qEl) setTimeout(function () { qEl.focus(); }, 120);
  }
  function closeList() {
    if (!encEl) return;
    encEl.classList.remove("is-list-open");
    if (backdrop) backdrop.hidden = true;
    document.body.style.overflow = "";
  }

  /* ---------- events ---------- */
  listEl.addEventListener("click", function (e) {
    var item = e.target.closest(".enc-row");
    if (item) select(item.getAttribute("data-id"));
  });

  lettersEl.addEventListener("click", function (e) {
    var b = e.target.closest(".enc__letter");
    if (!b || b.disabled) return;
    var group = listEl.querySelector('[data-group="' + b.getAttribute("data-book") + '"]');
    if (!group) return;
    listEl.scrollTop += group.getBoundingClientRect().top - listEl.getBoundingClientRect().top - 4;
  });

  if (qEl) {
    qEl.addEventListener("input", function () {
      query = qEl.value;
      renderList();
      relabel();
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-list-open]"), function (b) {
    b.addEventListener("click", openList);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-list-close]"), function (b) {
    b.addEventListener("click", closeList);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeList();
  });

  /* ---------- boot ---------- */
  renderLetters();
  renderList();
  var start = (location.hash || "").replace("#", "");
  select(byId[start] ? start : DATA[0].id, { hash: false });
})();
