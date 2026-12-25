/* =========================================================
   CHARACTER ARCHIVE — موسوعة الشخصيات
   صفحة واحدة، توجيه بالهاش، بيانات من archive.json
   بدون مكتبات، بدون صوت.
   ========================================================= */
(function () {
  "use strict";

  var ROOT = document.getElementById("arch");
  var DATA = null;
  var byId = {};
  var state = {
    spoiler: lsGet("arch:spoiler") !== "off",
    chapter: 0,
    fav: lsJSON("arch:fav", []),
    scroll: {}
  };
  var TYPE_COLOR = { friend: "#5B8CFF", family: "#C9A66B", rival: "#E0574F", mystery: "#9B6BE0" };
  var TYPE_LABEL = { friend: "صداقة", family: "عائلة", rival: "خصومة", mystery: "غموض" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function novelOf(id) {
    for (var i = 0; i < DATA.novels.length; i++) if (DATA.novels[i].id === id) return DATA.novels[i];
    return DATA.novels[0];
  }
  function charsOf(novelId) {
    return DATA.characters.filter(function (c) { return c.novel === novelId; });
  }
  /* تخزين محلي محمي: أي فشل أو JSON بايظ ميكسرش الأرشيف */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsJSON(k, fallback) {
    var raw = lsGet(k);
    if (!raw) return fallback;
    try {
      var v = JSON.parse(raw);
      return Array.isArray(fallback) ? (Array.isArray(v) ? v.filter(function (x) { return typeof x === "string"; }) : fallback) : (v || fallback);
    } catch (e) { return fallback; }
  }
  function normAr(s) {
    return (s == null ? "" : String(s))
      .replace(/[\u064B-\u0652\u0670\u0640\u200e\u200f]/g, "")
      .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064a")
      .replace(/\u0629/g, "\u0647")
      .replace(/\u0624/g, "\u0648")
      .replace(/\u0626/g, "\u064a")
      .replace(/\s+/g, " ")
      .toLowerCase()
      .trim();
  }

  function isFav(id) { return state.fav.indexOf(id) > -1; }
  function toggleFav(id) {
    var i = state.fav.indexOf(id);
    if (i > -1) state.fav.splice(i, 1); else state.fav.push(id);
    lsSet("arch:fav", JSON.stringify(state.fav));
  }
  function placeholder(txt) { return '<span class="is-empty">' + esc(txt) + "</span>"; }

  /* ---------------- particles ---------------- */
  var particles = { raf: 0, canvas: null, ctx: null, pts: [], w: 0, h: 0, io: null, paused: false };
  function startParticles() {
    var cv = document.getElementById("arch-particles");
    if (!cv) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    particles.canvas = cv;
    particles.ctx = cv.getContext("2d");
    resizeParticles();
    particles.pts = [];
    var COUNT = window.innerWidth < 1200 ? 7 : 14;
    for (var i = 0; i < COUNT; i++) {
      particles.pts.push({
        x: Math.random(), y: Math.random(),
        r: .6 + Math.random() * 1.6, s: .00006 + Math.random() * .00016,
        a: .25 + Math.random() * .5
      });
    }
    cancelAnimationFrame(particles.raf);
    var last = 0;
    function tick(t) {
      if (!particles.ctx) return;
      if (document.hidden || particles.paused) { particles.raf = requestAnimationFrame(tick); return; }
      if (t - last > 32) {
        last = t;
        var ctx = particles.ctx, w = particles.w, h = particles.h;
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < particles.pts.length; i++) {
          var p = particles.pts[i];
          p.y -= p.s * 16;
          if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
          ctx.beginPath();
          ctx.arc(p.x * w, p.y * h, p.r, 0, 6.283);
          ctx.fillStyle = "rgba(201,166,107," + p.a + ")";
          ctx.fill();
        }
      }
      particles.raf = requestAnimationFrame(tick);
    }
    particles.raf = requestAnimationFrame(tick);
    if ("IntersectionObserver" in window) {
      if (particles.io) particles.io.disconnect();
      particles.io = new IntersectionObserver(function (es) {
        particles.paused = !es[0].isIntersecting;
      }, { threshold: 0 });
      particles.io.observe(cv);
    }
  }
  function stopParticles() {
    if (particles.io) { particles.io.disconnect(); particles.io = null; }
    cancelAnimationFrame(particles.raf);
    particles.raf = 0;
    particles.ctx = null;
  }
  function resizeParticles() {
    if (!particles.canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = particles.canvas.getBoundingClientRect();
    particles.w = r.width; particles.h = r.height;
    particles.canvas.width = Math.round(r.width * dpr);
    particles.canvas.height = Math.round(r.height * dpr);
    particles.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------------- 01 المدخل ---------------- */
  function viewEntrance() {
    stopParticles();
    var m = DATA.meta;
    var portals = DATA.novels.map(function (n, i) {
      var count = charsOf(n.id).length;
      return '<button class="arch-portal" data-go="#/n/' + n.id + '" style="--pc:' + n.accent + '">' +
        '<span class="arch-portal__art" data-bg="assets/img/cover-' + n.id + '.jpg"></span>' +
        '<span class="arch-portal__num">0' + (i + 1) + "</span>" +
        '<span class="arch-portal__glyph">' + (n.id === "lost" ? "L" : (n.id === "matha" ? "م" : "ح")) + "</span>" +
        '<h2 class="arch-portal__title' + (n.id === "lost" ? " arch-portal__title--lat" : "") + '">' + esc(n.title) + "</h2>" +
        '<p class="arch-portal__tag">' + esc(n.genre) + " — " + esc(n.tagline) + "</p>" +
        '<span class="arch-portal__meta"><span class="arch-portal__count">' + count + " شخصية</span>" +
        "<span>" + esc(n.chapters.length ? n.chapters.length + " فصلًا" : "") + "</span></span>" +
        '<span class="arch-portal__go">استكشف الشخصيات <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg></span>' +
        "</button>";
    }).join("");

    ROOT.innerHTML =
      '<section class="arch-entrance">' +
        '<div class="arch-entrance__halo" aria-hidden="true"></div>' +
        '<canvas id="arch-particles" aria-hidden="true"></canvas>' +
        '<header class="arch-entrance__head">' +
          '<span class="arch-entrance__kicker">' + esc(m.title) + "</span>" +
          '<h1 class="arch-entrance__title">' + esc(m.titleAr) + "<span>" + esc(m.title) + "</span></h1>" +
          '<p class="arch-entrance__sub">' + esc(m.subtitleAr) + "</p>" +
          '<p class="arch-entrance__sub arch-entrance__sub--lat" dir="ltr">' + esc(m.subtitle) + "</p>" +
        "</header>" +
        '<div class="arch-portals">' + portals + "</div>" +
      "</section>";
    startParticles();
    lazyBackgrounds();
    pauseOffscreenAnimations();
    document.title = m.titleAr + " — عالم إياد الأدبي";
    window.scrollTo(0, 0);
  }

  /* صور البوابات تتحمّل لما تقرب من الشاشة بدل ما تتحمّل كلها مرة واحدة */
  function lazyBackgrounds() {
    var els = Array.prototype.slice.call(ROOT.querySelectorAll("[data-bg]"));
    if (!els.length) return;
    var load = function (el) {
      var src = el.getAttribute("data-bg");
      if (!src) return;
      el.style.backgroundImage = "url(" + src + ")";
      el.removeAttribute("data-bg");
    };
    if (!("IntersectionObserver" in window)) { els.forEach(load); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { load(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: "300px 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* أي أنيميشن CSS مش ظاهر على الشاشة يتوقف */
  function pauseOffscreenAnimations() {
    var els = Array.prototype.slice.call(ROOT.querySelectorAll(".arch-portal, .arch-stage__glow, .arch-entrance__halo"));
    if (!els.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        e.target.classList.toggle("anim-paused", !e.isIntersecting);
      });
    }, { threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- 02 المختار ---------------- */
  function viewStage(novelId, charId) {
    stopParticles();
    var novel = novelOf(novelId);
    var list = charsOf(novel.id);
    var c = byId[charId] && byId[charId].novel === novel.id ? byId[charId] : list[0];
    var chips = list.map(function (x) {
      return '<button class="arch-chip" data-char="' + x.id + '" aria-current="' + (x.id === c.id) + '">' +
        '<span class="arch-chip__ph"><img src="' + x.thumb + '" alt="" width="78" height="78" loading="lazy" decoding="async"></span>' +
        '<span class="arch-chip__n">' + esc(x.name) + "</span></button>";
    }).join("");
    var q = c.quotes && c.quotes.length ? c.quotes[0] : null;

    ROOT.innerHTML =
      '<section class="arch-stage" style="--cc:' + c.color + '">' +
        '<div class="arch-stage__glow" aria-hidden="true"></div>' +
        '<div class="arch-stage__inner">' +
          '<div class="arch-stage__art">' +
            '<img class="is-on is-first" src="' + c.imageSmall + '" srcset="' + c.imageSmall + ' 420w, ' + c.image + ' 900w" sizes="(max-width: 899px) 100vw, 58vw" alt="بورتريه ' + esc(c.name) + '" width="900" height="1200" fetchpriority="high" decoding="async">' +
            '<span class="arch-stage__emblem" aria-hidden="true">' + esc(c.symbol) + "</span>" +
          "</div>" +
          '<div class="arch-stage__info">' +
            '<h2 class="arch-stage__name">' + esc(c.name) + "</h2>" +
            '<p class="arch-stage__role">' + esc(c.title) + " · " + esc(novel.title) + "</p>" +
            (q ? '<blockquote class="arch-stage__quote">«' + esc(q.text) + "»<small>" + esc(q.ref) + "</small></blockquote>" : "") +
            '<p class="arch-stage__desc">' + esc(c.description) + "</p>" +
            '<div class="arch-stage__cta">' +
              '<button class="arch-btn arch-btn--solid" data-go="#/c/' + c.id + '">افتح الملف الكامل' +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg></button>' +
              '<button class="arch-btn" data-go="#/map/' + novel.id + '">خريطة العلاقات</button>' +
              '<button class="arch-btn" data-fav="' + c.id + '" aria-pressed="' + isFav(c.id) + '">' +
                (isFav(c.id) ? "★ في المفضلة" : "☆ أضف للمفضلة") + "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="arch-roster">' +
          '<div class="arch-roster__label">' +
            '<span class="arch-roster__novel">' + esc(novel.title) + "</span>" +
            '<span class="arch-roster__count">' + (list.indexOf(c) + 1) + " / " + list.length + "</span>" +
            '<span class="arch-roster__acts">' +
              '<button type="button" class="arch-mini" data-picker="search" aria-label="بحث عن شخصية">بحث</button>' +
              '<button type="button" class="arch-mini" data-picker="filter" aria-label="تصفية الشخصيات">تصفية</button>' +
              '<button type="button" class="arch-mini arch-mini--wide" data-picker="all" aria-label="كل الشخصيات">كل الشخصيات</button>' +
            "</span>" +
          "</div>" +
          '<div class="arch-roster__strip">' + chips + "</div>" +
        "</div>" +
      "</section>";

    var strip = ROOT.querySelector(".arch-roster__strip");
    var active = strip.querySelector('[aria-current="true"]');
    if (active && strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft = active.offsetLeft - strip.clientWidth / 2 + active.offsetWidth / 2;
    }
    var firstImg = ROOT.querySelector(".arch-stage__art img");
    if (firstImg) {
      setTimeout(function () {
        if (getComputedStyle(firstImg).opacity === "0") firstImg.style.opacity = "1";
      }, 700);
    }
    var st0 = ROOT.querySelector(".arch-stage");
    if (st0) st0.style.setProperty("--art-img", 'url("/' + c.image + '")');
    document.body.classList.add("arch-roster-on");
    document.title = c.name + " — " + novel.title;
    window.scrollTo(0, 0);
  }

  var swapToken = 0;
  function swapStageChar(charId) {
    var c = byId[charId];
    if (!c) return;
    var stage = ROOT.querySelector(".arch-stage");
    if (!stage) return;
    var token = ++swapToken;
    stage.style.setProperty("--cc", c.color);
    stage.style.setProperty("--art-img", 'url("/' + c.image + '")');
    var img = stage.querySelector(".arch-stage__art img");
    var emblem = stage.querySelector(".arch-stage__emblem");
    var next = new Image();
    next.src = c.image;
    var apply = function () {
      if (token !== swapToken) return; /* اختيار أحدث بس هو اللي بيوصل للشاشة */
      img.srcset = c.imageSmall + " 420w, " + c.image + " 900w";
      img.src = c.imageSmall;
      img.alt = "بورتريه " + c.name;
      img.classList.remove("is-on");
      img.classList.remove("is-first");
      requestAnimationFrame(function () { img.classList.add("is-on"); });
      emblem.textContent = c.symbol;
      emblem.classList.remove("is-pop");
      void emblem.offsetWidth;
      emblem.classList.add("is-pop");
      stage.querySelector(".arch-stage__name").textContent = c.name;
      stage.querySelector(".arch-stage__role").textContent = c.title + " · " + novelOf(c.novel).title;
      var qEl = stage.querySelector(".arch-stage__quote");
      var q = c.quotes && c.quotes.length ? c.quotes[0] : null;
      if (q) {
        if (!qEl) {
          qEl = document.createElement("blockquote");
          qEl.className = "arch-stage__quote";
          stage.querySelector(".arch-stage__desc").before(qEl);
        }
        qEl.innerHTML = "«" + esc(q.text) + "»<small>" + esc(q.ref) + "</small>";
      } else if (qEl) { qEl.remove(); }
      stage.querySelector(".arch-stage__desc").textContent = c.description;
      stage.querySelector('[data-go^="#/c/"]').setAttribute("data-go", "#/c/" + c.id);
      var favBtn = stage.querySelector("[data-fav]");
      favBtn.setAttribute("data-fav", c.id);
      favBtn.setAttribute("aria-pressed", String(isFav(c.id)));
      favBtn.textContent = isFav(c.id) ? "★ في المفضلة" : "☆ أضف للمفضلة";
      var label = stage.querySelector(".arch-roster__count");
      var list = charsOf(c.novel);
      if (label) label.textContent = (list.indexOf(c) + 1) + " / " + list.length;
      Array.prototype.forEach.call(stage.querySelectorAll(".arch-chip"), function (b) {
        b.setAttribute("aria-current", String(b.getAttribute("data-char") === c.id));
      });
      document.title = c.name + " — " + novelOf(c.novel).title;
      history.replaceState(null, "", "#/n/" + c.novel + "/" + c.id);
    };
    if (next.decode) next.decode().then(apply).catch(apply); else next.onload = apply;
  }

  /* ---------------- 03 البروفايل ---------------- */
  function spoilerWrap(inner, label) {
    return '<div class="spoiler" data-hidden="' + state.spoiler + '">' +
      '<div class="spoiler__body">' + inner + "</div>" +
      '<div class="spoiler__cover"><div><span>' + esc(label || "محتوى قد يكشف أحداثًا") + "</span>" +
      '<button type="button" data-reveal>اكشف المحتوى</button></div></div></div>';
  }

  function viewProfile(charId) {
    stopParticles();
    var c = byId[charId];
    if (!c) { location.hash = "#/"; return; }
    var novel = novelOf(c.novel);
    var rels = (c.relationships || []).map(function (r) {
      var o = byId[r.with];
      if (!o) return "";
      return '<a class="arch-rel__item" href="#/c/' + o.id + '">' +
        '<img src="' + o.thumb + '" alt="" width="30" height="30" loading="lazy">' +
        '<span class="arch-rel__dot" style="background:' + TYPE_COLOR[r.type] + '"></span>' +
        "<span>" + esc(o.name) + "</span>" +
        '<span class="arch-rel__note">' + esc(r.note) + "</span></a>";
    }).join("");

    var quotes = (c.quotes || []).map(function (q) {
      return '<blockquote class="arch-quote">«' + esc(q.text) + "»<small>" + esc(q.ref) + "</small></blockquote>";
    }).join("");

    var chapOpts = '<option value="0">من البداية</option>' + novel.chapters.map(function (ch, i) {
      return '<option value="' + (i + 1) + '">' + esc((ch.n && ch.n !== "—" ? "الفصل " + ch.n + " — " : "") + ch.title) + "</option>";
    }).join("");

    var timeline = novel.chapters.map(function (ch, i) {
      var hidden = state.spoiler && state.chapter > 0 && (i + 1) > state.chapter;
      return '<li' + (hidden ? ' class="is-locked"' : "") + ' data-ch="' + (i + 1) + '">' +
        "<b>" + esc(ch.title) + "</b><span>" + esc((ch.n && ch.n !== "—" ? "الفصل " + ch.n + " · " : "") + "صفحة " + ch.page) + "</span></li>";
    }).join("");

    ROOT.innerHTML =
      '<article class="arch-profile" style="--cc:' + c.color + '">' +
        '<header class="arch-hero" style="--hero-img:url(&quot;' + c.image + '&quot;)">' +
          '<img class="arch-hero__bg" src="' + c.image + '" alt="بورتريه ' + esc(c.name) + '" width="900" height="1200" fetchpriority="high" decoding="async">' +
          '<div class="arch-hero__body">' +
            '<span class="arch-hero__novel">' + esc(novel.title) + " · " + esc(novel.genre) + "</span>" +
            '<h1 class="arch-hero__name">' + esc(c.name) + "</h1>" +
            '<p class="arch-hero__title">' + esc(c.title) + "</p>" +
          "</div>" +
        "</header>" +

        '<section class="arch-sec reveal"><div class="arch-sec__head"><span class="arch-sec__n">01</span><h2 class="arch-sec__h">الهوية</h2></div>' +
          '<dl class="arch-facts">' +
            '<div class="arch-fact"><dt>الاسم</dt><dd>' + esc(c.name) + "</dd></div>" +
            '<div class="arch-fact"><dt>الرواية</dt><dd>' + esc(novel.title) + "</dd></div>" +
            '<div class="arch-fact"><dt>الدور</dt><dd>' + esc(c.title) + "</dd></div>" +
            '<div class="arch-fact"><dt>العمر</dt><dd>' + (c.age ? esc(c.age) : placeholder("غير محدَّد في النص")) + "</dd></div>" +
            '<div class="arch-fact"><dt>أول ظهور</dt><dd>' + (c.firstAppearance ? esc(c.firstAppearance) : placeholder("لم يُحدَّد بعد")) + "</dd></div>" +
          "</dl></section>" +

        '<section class="arch-sec reveal"><div class="arch-sec__head"><span class="arch-sec__n">02</span><h2 class="arch-sec__h">لمحة عن الشخصية</h2></div>' +
          "<p>" + esc(c.description) + "</p>" +
          (c.appearance ? "<p>" + esc(c.appearance) + "</p>" : "") +
        "</section>" +

        '<section class="arch-sec reveal"><div class="arch-sec__head"><span class="arch-sec__n">03</span><h2 class="arch-sec__h">التحليل</h2></div>' +
          (c.personality ? "<p>" + esc(c.personality) + "</p>"
            : '<div class="arch-tags"><span class="arch-tag">' + esc(c.title) + '</span><span class="arch-tag">' + esc(novel.genre) + '</span></div><p style="margin-top:14px">' +
              esc("التحليل الشخصي التفصيلي لم يُكتب بعد. البيانات هنا مأخوذة من النص فقط، وأي إضافة تبقى قابلة للتعديل من ملف البيانات.") + "</p>") +
        "</section>" +

        '<section class="arch-sec reveal"><div class="arch-sec__head"><span class="arch-sec__n">04</span><h2 class="arch-sec__h">العلاقات</h2></div>' +
          (rels ? '<div class="arch-rel">' + rels + "</div>"
                : '<p>' + esc("لا توجد علاقات موثّقة لهذه الشخصية في النص بعد.") + "</p>") +
        "</section>" +

        '<section class="arch-sec reveal"><div class="arch-sec__head"><span class="arch-sec__n">05</span><h2 class="arch-sec__h">اقتباسات</h2></div>' +
          (quotes || '<p>' + esc("لا يوجد اقتباس منسوب لهذه الشخصية في النص المتاح.") + "</p>") +
        "</section>" +

        '<section class="arch-sec reveal"><div class="arch-sec__head"><span class="arch-sec__n">06</span><h2 class="arch-sec__h">الخط الزمني</h2></div>' +
          '<div class="arch-chapter"><label for="arch-ch">أنا وصلت إلى</label><select id="arch-ch">' + chapOpts + "</select>" +
          '<span style="font-size:.78rem;color:var(--muted)">اختر فصلك الحالي لإخفاء ما بعده</span></div>' +
          spoilerWrap('<ul class="arch-tl">' + timeline + "</ul>", "خط زمني قد يكشف أحداثًا") +
        "</section>" +

        '<section class="arch-sec reveal"><div class="arch-sec__head"><span class="arch-sec__n">07</span><h2 class="arch-sec__h">تنقّل</h2></div>' +
          '<div class="arch-stage__cta">' +
            '<a class="arch-btn" href="#/n/' + novel.id + "/" + c.id + '">رجوع إلى الاختيار</a>' +
            '<a class="arch-btn" href="#/map/' + novel.id + '">خريطة العلاقات</a>' +
            '<a class="arch-btn" href="world-' + novel.id + '.html">صفحة العالم</a>' +
            '<button class="arch-btn" data-fav="' + c.id + '" aria-pressed="' + isFav(c.id) + '">' + (isFav(c.id) ? "★ في المفضلة" : "☆ أضف للمفضلة") + "</button>" +
          "</div>" +
        "</section>" +
      "</article>";

    var sel = ROOT.querySelector("#arch-ch");
    if (sel) {
      sel.value = String(state.chapter);
      sel.addEventListener("change", function () {
        state.chapter = parseInt(sel.value, 10) || 0;
        applyChapter();
      });
    }
    applyChapter();
    observeReveals();
    document.title = c.name + " — " + novel.title;
    var y = state.scroll[c.id] || 0;
    window.scrollTo(0, y);
    window.__archScrollTrack = function () { state.scroll[c.id] = window.scrollY; };
  }

  function applyChapter() {
    var wrap = ROOT.querySelector(".spoiler");
    if (!wrap) return;
    wrap.setAttribute("data-hidden", String(state.spoiler));
    Array.prototype.forEach.call(ROOT.querySelectorAll(".arch-tl li"), function (li) {
      var ch = parseInt(li.getAttribute("data-ch"), 10);
      var lock = state.spoiler && state.chapter > 0 && ch > state.chapter;
      li.style.display = lock ? "none" : "";
    });
  }

  /* ---------------- 04 خريطة العلاقات ---------------- */
  function viewMap(novelId) {
    stopParticles();
    var novel = novelOf(novelId);
    var list = charsOf(novel.id);
    var narrow = window.innerWidth < 900;
    var W = narrow ? 640 : 1000, H = narrow ? 820 : 700;
    var cx = W / 2, cy = H / 2;
    /* دائرة على الموبايل، وشكل بيضاوي على الديسكتوب عشان الرسم يملا الشاشة */
    var RX = narrow ? 270 : 380, RY = narrow ? 270 : 230;
    var pos = {};
    list.forEach(function (c, i) {
      var a = (i / list.length) * Math.PI * 2 - Math.PI / 2;
      pos[c.id] = { x: cx + Math.cos(a) * RX, y: cy + Math.sin(a) * RY };
    });
    var links = DATA.relationships.filter(function (r) { return pos[r.a] && pos[r.b]; }).map(function (r) {
      var p1 = pos[r.a], p2 = pos[r.b];
      return '<line class="map-link" data-a="' + r.a + '" data-b="' + r.b + '" x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="' + TYPE_COLOR[r.type] + '"><title>' + esc(TYPE_LABEL[r.type]) + " — " + esc(r.note) + "</title></line>";
    }).join("");
    var NR = narrow ? 44 : 34, IR = narrow ? 37 : 28, FS = narrow ? 19 : 11;
    var nodes = list.map(function (c) {
      var p = pos[c.id];
      return '<g class="map-node" data-id="' + c.id + '" transform="translate(' + p.x + ',' + p.y + ')">' +
        '<circle class="ring" r="' + NR + '" stroke="' + c.color + '"></circle>' +
        '<clipPath id="clip-' + c.id + '"><circle r="' + IR + '"></circle></clipPath>' +
        '<image href="' + c.thumb + '" x="-' + IR + '" y="-' + IR + '" width="' + (IR * 2) + '" height="' + (IR * 2) + '" clip-path="url(#clip-' + c.id + ')" preserveAspectRatio="xMidYMid slice"></image>' +
        '<text y="' + (NR + 18) + '" style="font-size:' + FS + 'px">' + esc(c.name) + "</text></g>";
    }).join("");

    ROOT.innerHTML =
      '<section class="arch-map">' +
        '<svg viewBox="' + (cx - RX - (narrow ? 40 : 80)) + " " + (cy - RY - 130) + " " + (RX * 2 + (narrow ? 80 : 160)) + " " + (RY * 2 + 240) + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="خريطة علاقات شخصيات ' + esc(novel.title) + '">' +
          '<g id="map-view">' + links + nodes + "</g>" +
        "</svg>" +
        '<div class="arch-map__note" id="map-note">' + (links ? "" : "لا توجد علاقات موثّقة في النص لهذه الرواية.") + "</div>" +
        '<div class="arch-map__hint">اضغط على شخصية لإبراز علاقاتها · اسحب للتحريك · اقرص للتكبير</div>' +
        '<div class="arch-map__legend">' +
          Object.keys(TYPE_LABEL).map(function (k) {
            return '<span><i style="background:' + TYPE_COLOR[k] + '"></i>' + TYPE_LABEL[k] + "</span>";
          }).join("") +
        "</div>" +
        '<div class="arch-map__tools"><button type="button" data-zoom="in" aria-label="تكبير">+</button><button type="button" data-zoom="out" aria-label="تصغير">−</button><button type="button" data-zoom="reset" aria-label="إعادة">⟲</button></div>' +
      "</section>";

    var svg = ROOT.querySelector("svg");
    var g = ROOT.querySelector("#map-view");
    var view = { x: 0, y: 0, k: 1 };
    function applyView() {
      g.setAttribute("transform", "translate(" + view.x + " " + view.y + ") scale(" + view.k + ")");
    }
    function zoom(f, ox, oy) {
      var k2 = Math.min(3, Math.max(.6, view.k * f));
      if (ox == null) { ox = W / 2; oy = H / 2; }
      view.x = ox - (ox - view.x) * (k2 / view.k);
      view.y = oy - (oy - view.y) * (k2 / view.k);
      view.k = k2;
      applyView();
    }
    var drag = null;
    svg.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var r = svg.getBoundingClientRect();
      view.x = drag.vx + (e.clientX - drag.x) * (W / r.width);
      view.y = drag.vy + (e.clientY - drag.y) * (H / r.height);
      applyView();
    });
    svg.addEventListener("pointerup", function () { drag = null; });
    svg.addEventListener("pointercancel", function () { drag = null; });
    svg.addEventListener("wheel", function (e) {
      e.preventDefault();
      var r = svg.getBoundingClientRect();
      zoom(e.deltaY < 0 ? 1.12 : .89, (e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height));
    }, { passive: false });

    ROOT.querySelector(".arch-map__tools").addEventListener("click", function (e) {
      var b = e.target.closest("[data-zoom]");
      if (!b) return;
      var k = b.getAttribute("data-zoom");
      if (k === "reset") { view = { x: 0, y: 0, k: 1 }; applyView(); }
      else zoom(k === "in" ? 1.25 : .8);
    });

    var selected = null;
    function highlight(id) {
      selected = id;
      Array.prototype.forEach.call(ROOT.querySelectorAll(".map-node"), function (n) {
        n.classList.toggle("is-dim", !!id && n.getAttribute("data-id") !== id && !isNeighbour(id, n.getAttribute("data-id")));
      });
      Array.prototype.forEach.call(ROOT.querySelectorAll(".map-link"), function (l) {
        var on = !!id && (l.getAttribute("data-a") === id || l.getAttribute("data-b") === id);
        l.classList.toggle("is-hi", on);
        l.classList.toggle("is-dim", !!id && !on);
      });
      var note = ROOT.querySelector("#map-note");
      if (note) {
        var has = !id || DATA.relationships.some(function (r) {
          return (r.a === id || r.b === id);
        });
        note.textContent = (id && !has) ? "لا توجد علاقات موثّقة في النص لهذه الشخصية." : (DATA.relationships.some(function (r) { return pos[r.a] && pos[r.b]; }) ? "" : "لا توجد علاقات موثّقة في النص لهذه الرواية.");
      }
    }
    function isNeighbour(a, b) {
      return DATA.relationships.some(function (r) {
        return (r.a === a && r.b === b) || (r.b === a && r.a === b);
      });
    }
    svg.addEventListener("click", function (e) {
      var node = e.target.closest(".map-node");
      if (node) {
        var id = node.getAttribute("data-id");
        if (selected === id) { location.hash = "#/c/" + id; return; }
        highlight(id);
        return;
      }
      highlight(null);
    });
    document.title = "خريطة العلاقات — " + novel.title;
    window.scrollTo(0, 0);
  }

  /* ---------------- الراوتر ---------------- */
  function markPage() { if (document.body) document.body.classList.add("arch-page"); }

  function route() {
    var h = (location.hash || "#/").replace(/^#/, "");
    var parts = h.split("/").filter(Boolean); // ["", "n", "hayth", "irem"]
    if (window.__archScrollTrack) { window.__archScrollTrack(); window.__archScrollTrack = null; }
    document.body.classList.remove("arch-roster-on");
    if (parts[0] === "n" && parts[1]) return viewStage(parts[1], parts[2]);
    if (parts[0] === "c" && parts[1]) return viewProfile(parts[1]);
    if (parts[0] === "map") return viewMap(parts[1] || DATA.novels[0].id);
    return viewEntrance();
  }

  /* ---------------- البحث والتصفية وكل الشخصيات ---------------- */
  var picker = { q: "", novel: "all", role: "all", fav: false };

  function pickerResults() {
    var q = normAr(picker.q);
    return DATA.characters.filter(function (c) {
      if (picker.novel !== "all" && c.novel !== picker.novel) return false;
      if (picker.role !== "all" && (c.role || "") !== picker.role) return false;
      if (picker.fav && !isFav(c.id)) return false;
      if (!q) return true;
      var hay = normAr([c.name, c.title, c.role, (novelOf(c.novel) || {}).title].join(" "));
      return hay.indexOf(q) > -1;
    });
  }

  function renderPicker() {
    var box = ROOT.querySelector(".arch-picker");
    if (!box) return;
    var list = pickerResults();
    var grid = box.querySelector(".arch-picker__grid");
    grid.innerHTML = list.length
      ? list.map(function (c) {
          return '<button type="button" class="arch-pcard" data-pick="' + c.id + '">' +
            '<span class="arch-pcard__ph"><img src="' + c.thumb + '" alt="" width="96" height="96" loading="lazy" decoding="async"></span>' +
            '<span class="arch-pcard__n">' + esc(c.name) + "</span>" +
            '<span class="arch-pcard__r">' + esc(c.role || "") + "</span>" +
            '<span class="arch-pcard__nov">' + esc((novelOf(c.novel) || {}).title || "") + "</span></button>";
        }).join("")
      : '<div class="arch-picker__empty"><p>مفيش شخصية بالاسم ده.</p>' +
        '<button type="button" class="arch-btn" data-picker-reset>امسح البحث والتصفية</button></div>';
    box.querySelector(".arch-picker__count").textContent = list.length + " من " + DATA.characters.length + " شخصية";
    Array.prototype.forEach.call(box.querySelectorAll("[data-f]"), function (b) {
      var k = b.getAttribute("data-f"), v = b.getAttribute("data-v");
      var on = k === "fav" ? picker.fav : picker[k] === v;
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function openPicker(mode) {
    closePicker();
    var roles = [];
    DATA.characters.forEach(function (c) { if (c.role && roles.indexOf(c.role) < 0) roles.push(c.role); });
    var box = document.createElement("div");
    box.className = "arch-picker";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "كل الشخصيات");
    box.innerHTML =
      '<div class="arch-picker__sheet">' +
        '<div class="arch-picker__top">' +
          '<input type="search" class="arch-picker__input" placeholder="ابحث باسم الشخصية أو الرواية" aria-label="بحث" autocomplete="off">' +
          '<button type="button" class="arch-picker__close" data-picker-close aria-label="إغلاق">✕</button>' +
        "</div>" +
        '<div class="arch-picker__filters" role="group" aria-label="تصفية">' +
          '<button type="button" data-f="novel" data-v="all">كل الروايات</button>' +
          DATA.novels.map(function (n) { return '<button type="button" data-f="novel" data-v="' + n.id + '">' + esc(n.title) + "</button>"; }).join("") +
          '<button type="button" data-f="fav">★ المفضلة</button>' +
          roles.map(function (r) { return '<button type="button" data-f="role" data-v="' + esc(r) + '">' + esc(r) + "</button>"; }).join("") +
        "</div>" +
        '<p class="arch-picker__count" aria-live="polite"></p>' +
        '<div class="arch-picker__grid"></div>' +
      "</div>";
    ROOT.appendChild(box);
    document.documentElement.style.overflow = "hidden";
    renderPicker();
    if (mode === "search" || mode === "filter") {
      var inp = box.querySelector(".arch-picker__input");
      try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
    }
    var sheet = box.querySelector(".arch-picker__sheet");
    if (sheet) sheet.scrollTop = 0;
  }

  function closePicker() {
    var box = ROOT.querySelector(".arch-picker");
    if (box) box.remove();
    document.documentElement.style.overflow = "";
  }

  /* ---------------- الأحداث العامة ---------------- */
  function syncSpoilerBtn() {
    var b = document.querySelector("[data-spoiler-toggle]");
    if (b) b.setAttribute("aria-pressed", String(state.spoiler));
  }

  document.addEventListener("click", function (e) {
    var pickBtn = e.target.closest("[data-picker]");
    if (pickBtn) { openPicker(pickBtn.getAttribute("data-picker")); return; }
    if (e.target.closest("[data-picker-close]")) { closePicker(); return; }
    if (e.target.closest("[data-picker-reset]")) { picker = { q: "", novel: "all", role: "all", fav: false }; var bi = ROOT.querySelector(".arch-picker__input"); if (bi) bi.value = ""; renderPicker(); return; }
    var fbtn = e.target.closest("[data-f]");
    if (fbtn) {
      var k = fbtn.getAttribute("data-f"), v = fbtn.getAttribute("data-v");
      if (k === "fav") picker.fav = !picker.fav;
      else if (k === "novel") picker.novel = picker.novel === v && v !== "all" ? "all" : v;
      else picker.role = picker.role === v ? "all" : v;
      renderPicker();
      return;
    }
    var pick = e.target.closest("[data-pick]");
    if (pick) {
      var id = pick.getAttribute("data-pick");
      var target = byId[id];
      closePicker();
      if (target) {
        if (ROOT.querySelector(".arch-stage")) swapStageChar(id);
        else location.hash = "#/n/" + target.novel + "/" + id;
      }
      return;
    }
    if (e.target.closest(".arch-picker") && !e.target.closest(".arch-picker__sheet")) { closePicker(); return; }
    var go = e.target.closest("[data-go]");
    if (go) { location.hash = go.getAttribute("data-go"); return; }
    var chip = e.target.closest("[data-char]");
    if (chip) { swapStageChar(chip.getAttribute("data-char")); return; }
    var fav = e.target.closest("[data-fav]");
    if (fav) {
      var id = fav.getAttribute("data-fav");
      toggleFav(id);
      fav.setAttribute("aria-pressed", String(isFav(id)));
      fav.textContent = isFav(id) ? "★ في المفضلة" : "☆ أضف للمفضلة";
      return;
    }
    var rev = e.target.closest("[data-reveal]");
    if (rev) {
      var wrap = rev.closest(".spoiler");
      if (wrap) { wrap.setAttribute("data-hidden", "false"); }
      return;
    }
    var tog = e.target.closest("[data-spoiler-toggle]");
    if (tog) {
      state.spoiler = !state.spoiler;
      localStorage.setItem("arch:spoiler", state.spoiler ? "on" : "off");
      syncSpoilerBtn();
      if (ROOT.querySelector(".spoiler")) applyChapter();
      return;
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.classList && e.target.classList.contains("arch-picker__input")) {
      picker.q = e.target.value;
      renderPicker();
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (ROOT.querySelector(".arch-picker")) { closePicker(); e.preventDefault(); return; } }
    if (e.target.matches("input, select, textarea, [contenteditable]")) return;
    if (e.target.closest("button, a")) return;
    var stage = ROOT.querySelector(".arch-stage");
    if (!stage) return;
    var list = Array.prototype.slice.call(stage.querySelectorAll(".arch-chip"));
    var i = list.findIndex(function (b) { return b.getAttribute("aria-current") === "true"; });
    if (e.key === "ArrowRight" && i > 0) { list[i - 1].click(); list[i - 1].scrollIntoView({ block: "nearest", inline: "center" }); }
    if (e.key === "ArrowLeft" && i < list.length - 1) { list[i + 1].click(); list[i + 1].scrollIntoView({ block: "nearest", inline: "center" }); }
    if (e.key === "Enter" && i > -1) { location.hash = "#/c/" + list[i].getAttribute("data-char"); }
  });

  var io = null;
  function observeReveals() {
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(ROOT.querySelectorAll(".reveal"), function (el) { el.classList.add("is-in"); });
      return;
    }
    if (io) io.disconnect();
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: .08 });
    Array.prototype.forEach.call(ROOT.querySelectorAll(".reveal"), function (el) { io.observe(el); });
  }

  window.addEventListener("resize", function () { if (particles.canvas) resizeParticles(); });
  window.addEventListener("hashchange", route);
  window.addEventListener("scroll", function () { if (window.__archScrollTrack) window.__archScrollTrack(); }, { passive: true });

  /* ---------------- الإقلاع ---------------- */
  markPage();
  ROOT.innerHTML = '<div class="arch-loading"><div><i></i>جارٍ فتح الأرشيف…</div></div>';
  fetch("assets/archive/archive.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error("json " + r.status); return r.json(); })
    .then(function (data) {
      DATA = data;
      data.characters.forEach(function (c) { byId[c.id] = c; });
      syncSpoilerBtn();
      route();
    })
    .catch(function () {
      ROOT.innerHTML = '<div class="arch-loading"><div>تعذّر تحميل بيانات الأرشيف. افتح الصفحة من الموقع مباشرة.</div></div>';
    });
})();
