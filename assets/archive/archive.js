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
      var coverBase = "assets/archive/img/cover-" + n.id;
      var coverSizes = (i === 2 ? "(min-width: 1024px) 168px, (min-width: 720px) 300px, 128px" : "(min-width: 720px) 168px, 128px");
      return '<button class="arch-portal" data-go="#/n/' + n.id + '" style="--pc:' + n.accent + '">' +
        '<span class="arch-portal__cover">' +
          '<img src="' + coverBase + '-480.jpg" srcset="' + coverBase + '-480.jpg 480w, ' + coverBase + '-900.jpg 900w" ' +
            'sizes="' + coverSizes + '" alt="غلاف ' + esc(n.title) + '" width="900" height="1350" loading="lazy" decoding="async">' +
        "</span>" +
        '<span class="arch-portal__body">' +
          '<span class="arch-portal__top"><span class="arch-portal__num">0' + (i + 1) + "</span>" +
            '<span class="arch-portal__glyph" aria-hidden="true">' + (n.id === "lost" ? "L" : (n.id === "matha" ? "م" : "ح")) + "</span></span>" +
          '<span class="arch-portal__title' + (n.id === "lost" ? " arch-portal__title--lat" : "") + '">' + esc(n.title) + "</span>" +
          '<span class="arch-portal__tag">' + esc(n.genre) + " — " + esc(n.tagline) + "</span>" +
          '<span class="arch-portal__meta"><span class="arch-portal__count">' + count + " شخصية</span>" +
            "<span>" + esc(n.chapters.length ? n.chapters.length + " فصلًا" : "") + "</span></span>" +
          '<span class="arch-portal__go">استكشف الشخصيات <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg></span>' +
        "</span>" +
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
  /* ألوان كل رواية: ذهبي عتيق + حبر غامق، ولكل رواية لوحتها */
  var CAST_THEME = {
    matha: { bg: "#100C0B", bg2: "#241614", ring: "#E2C69C", accent: "#C08A5A" },
    lost:  { bg: "#0F0B06", bg2: "#241A0B", ring: "#E3C98F", accent: "#C9A227" },
    hayth: { bg: "#06080D", bg2: "#0E1526", ring: "#D9BC7E", accent: "#C9A227" }
  };

  function castDust(n) {
    var out = "";
    for (var i = 0; i < n; i++) {
      var x = (i * 37 + 11) % 100, y = (i * 61 + 13) % 100;
      var dur = 11 + (i % 6) * 3, del = -(i % 9) * 1.7, sz = 1 + (i % 3) * .7;
      out += '<i style="left:' + x + '%;top:' + y + '%;animation-duration:' + dur + 's;' +
        'animation-delay:' + del + 's;width:' + sz + 'px;height:' + sz + 'px"></i>';
    }
    return out;
  }

  function castNovel() {
    var last = lsGet("arch:cast-novel");
    return byId && DATA && DATA.novels.some(function (n) { return n.id === last; }) ? last : "hayth";
  }

  var ORN = '<svg class="arch-cast__orn" width="46" height="12" viewBox="0 0 46 12" fill="none" aria-hidden="true">' +
    '<path d="M23 1c3 3.2 7.6 4.3 12 4.6-4.4.3-9 1.4-12 4.6-3-3.2-7.6-4.3-12-4.6 4.4-.3 9-1.4 12-4.6z" fill="currentColor" opacity=".9"/>' +
    '<path d="M1 6h8M37 6h8" stroke="currentColor" stroke-width=".8" opacity=".7"/></svg>';
  var ICO_BOOK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h6a2 2 0 012 2v12a2 2 0 00-2-2H4z"/><path d="M20 5h-6a2 2 0 00-2 2v12a2 2 0 012-2h6z"/></svg>';

  function viewStage(novelId, charId) {
    stopParticles();
    var novel = novelOf(novelId) || DATA.novels[0];
    var list = charsOf(novel.id);
    var c = byId[charId] && byId[charId].novel === novel.id ? byId[charId] : list[0];
    var th = CAST_THEME[novel.id] || CAST_THEME.hayth;
    lsSet("arch:cast-novel", novel.id);
    function chipHtml(x, clone) {
      return '<button type="button" class="arch-chip arch-cast__item' + (clone ? " is-clone" : "") + '" data-char="' + x.id + '"' +
        (clone ? ' tabindex="-1" aria-hidden="true"' : "") +
        ' aria-current="' + (!clone && x.id === c.id) + '" aria-label="' + esc(x.name) + '">' +
        '<span class="arch-chip__ph"><img src="' + x.thumb + '" srcset="' + x.thumb + ' 140w, ' + thumb2xOf(x) + ' 280w" sizes="92px" alt="" width="92" height="92" loading="lazy" decoding="async"></span>' +
        '<span class="arch-chip__n">' + esc(x.name) + "</span></button>";
    }
    /* حلقتين زيادة في الطرفين عشان المختار يبقى دايمًا بين جارين */
    var realChips = list.map(function (x) { return chipHtml(x, false); });
    var leadClones = list.length > 2 ? [chipHtml(list[list.length - 2], true), chipHtml(list[list.length - 1], true)] : [];
    var tailClones = list.length > 2 ? [chipHtml(list[0], true), chipHtml(list[1], true)] : [];
    var chips = leadClones.join("") + realChips.join("") + tailClones.join("");
    var novelOpts = DATA.novels.map(function (n) {
      return '<button type="button" class="arch-cast__novelopt" data-go="#/n/' + n.id + '" aria-current="' + (n.id === novel.id) + '">' +
        "<span>" + esc(n.title) + "</span><small>" + esc(n.genre) + " · " + n.count + "</small></button>";
    }).join("");

    ROOT.innerHTML =
      '<section class="arch-stage arch-cast" data-novel="' + novel.id + '"' +
        ' style="--th-bg:' + th.bg + ';--th-bg2:' + th.bg2 + ';--th-gold:' + th.ring + ';--th-accent:' + th.accent + '">' +
        '<img class="arch-cast__bg" src="assets/archive/img/cover-' + novel.id + '-900.jpg" alt="" aria-hidden="true" decoding="async">' +
        '<div class="arch-cast__veil" aria-hidden="true"></div>' +

        '<header class="arch-cast__top">' +
          '<button type="button" class="arch-cast__ico" data-picker="search" aria-label="بحث عن شخصية">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></button>' +
          '<button type="button" class="arch-cast__title" data-cast-novels aria-haspopup="dialog">' +
            ORN + "<h1>عالم الروايات</h1></button>" +
          '<button type="button" class="arch-cast__ico" data-drawer-open aria-label="القائمة">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
        "</header>" +

        '<div class="arch-cast__hero">' +
          '<div class="arch-stage__art arch-cast__art">' +
            '<img class="is-on is-first" data-cid="' + c.id + '" src="' + c.imageSmall + '" srcset="' + c.imageSmall + ' 420w, ' + c.image + ' 900w"' +
              ' sizes="100vw"' + artDims(c) +
              ' alt="بورتريه ' + esc(c.name) + '" fetchpriority="high" decoding="async">' +
          "</div>" +
        "</div>" +

        '<div class="arch-cast__meta">' +
          '<h2 class="arch-stage__name arch-cast__name">' + esc(c.name) + "</h2>" +
          '<p class="arch-stage__role arch-cast__sub">' + esc(c.title) + " · " + esc(novel.title) + "</p>" +
          '<p class="arch-cast__tag">«' + esc(novel.tagline || "") + '»</p>' +
          '<button type="button" class="arch-cast__go" data-go="#/c/' + c.id + '">' +
            "عرض ملف الشخصية" +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        "</div>" +

        '<div class="arch-cast__rail">' +
          '<button type="button" class="arch-cast__arrow" data-cast-prev aria-label="الشخصية السابقة">' +
            '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 6l6 6-6 6"/></svg></button>' +
          '<div class="arch-roster__strip arch-cast__strip">' +
            '<span class="arch-cast__pad" aria-hidden="true"></span>' + chips +
            '<span class="arch-cast__pad" aria-hidden="true"></span>' + "</div>" +
          '<button type="button" class="arch-cast__arrow" data-cast-next aria-label="الشخصية التالية">' +
            '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        "</div>" +

        '<div class="arch-cast__bar">' +
          '<button type="button" class="arch-cast__act" data-fav="' + c.id + '" aria-pressed="' + isFav(c.id) + '">' +
            '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z"/></svg>' +
            '<span class="arch-fav__label">' + (isFav(c.id) ? "في المفضلة" : "المفضلة") + "</span></button>" +
          '<button type="button" class="arch-cast__act" data-go="#/map/' + novel.id + "/" + c.id + '">' +
            '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="7" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="12" cy="17" r="2.2"/><path d="M8 8.4l3.2 6.8M16.6 7.6l-3 7"/></svg>' +
            "خريطة العلاقات</button>" +
          '<button type="button" class="arch-cast__act" data-picker="filter">' +
            '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 6h16M7 12h10M10 18h4"/></svg>' +
            "تصفية الشخصيات</button>" +
        "</div>" +

        '<span class="arch-roster__count arch-cast__count">' + (list.indexOf(c) + 1) + " / " + list.length + "</span>" +
        '<div class="arch-stage__desc arch-cast__desc" hidden>' + esc(c.description || "") + "</div>" +

        '<div class="arch-cast__sheet" hidden>' +
          '<div class="arch-cast__sheetbox" role="dialog" aria-label="تبديل الرواية">' +
            "<h2>الروايات</h2>" + novelOpts +
          "</div>" +
        "</div>" +
      "</section>";

    var strip = ROOT.querySelector(".arch-cast__strip");
    var active = strip.querySelector('[aria-current="true"]');
    if (active) {
      strip.style.scrollBehavior = "auto";
      active.scrollIntoView({ block: "nearest", inline: "center" });
      requestAnimationFrame(function () { strip.style.scrollBehavior = ""; });
    }

    var firstImg = ROOT.querySelector(".arch-cast__art img");
    if (firstImg) {
      setTimeout(function () {
        if (getComputedStyle(firstImg).opacity === "0") firstImg.style.opacity = "1";
      }, 600);
      firstImg.addEventListener("error", function () { firstImg.style.visibility = "hidden"; });
    }
    preloadNeighbours(c);
    document.body.classList.add("arch-cast-on");
    document.title = c.name + " — " + novel.title;
    window.scrollTo(0, 0);
  }

  /* أسهم الكاروسيل + ورقة تبديل الرواية */
  document.addEventListener("click", function (e) {
    var sheetBtn = e.target.closest("[data-cast-novels]");
    if (sheetBtn) {
      var sheet = ROOT.querySelector(".arch-cast__sheet");
      if (sheet) sheet.hidden = !sheet.hidden;
      return;
    }
    var sheet = ROOT.querySelector(".arch-cast__sheet");
    if (sheet && !sheet.hidden && e.target === sheet) { sheet.hidden = true; return; }
    var arrow = e.target.closest("[data-cast-prev], [data-cast-next]");
    if (arrow) {
      var chips = Array.prototype.slice.call(ROOT.querySelectorAll(".arch-cast__item:not(.is-clone)"));
      var i = chips.findIndex(function (b) { return b.getAttribute("aria-current") === "true"; });
      if (i < 0) return;
      var n = arrow.hasAttribute("data-cast-next") ? i + 1 : i - 1;
      if (n < 0 || n >= chips.length) return;
      chips[n].click();
      return;
    }
  });

  /* سلّم الصور: 420 / 900 / 1086 للأصل، و480 / 1086 لنسخة الوش، و140 / 280 للثمبنيل */
  var mqShort = window.matchMedia("(max-height: 700px), (min-width: 700px) and (max-width: 899px)");
  function faceOf(c) { return c.image.replace(/\.jpg$/, "-face.jpg"); }
  function faceXlOf(c) { return c.image.replace(/\.jpg$/, "-face-xl.jpg"); }
  function xlOf(c) { return c.image.replace(/\.jpg$/, "-xl.jpg"); }
  function thumb2xOf(c) { return c.thumb.replace(/\.jpg$/, "2x.jpg"); }
  /* رابط مطلق للصورة: الخلفيات المحيطية بتتحل نسبةً لملف الـCSS، فالرابط النسبي بيتضاعف */
  function artAbs(c) { try { return new URL(c.image, document.baseURI).href; } catch (e) { return c.image; } }
  function portraitSet(c) { return c.imageSmall + " 420w, " + c.image + " 900w, " + xlOf(c) + " 1086w"; }
  function faceSet(c) { return faceOf(c) + " 480w, " + faceXlOf(c) + " 1086w"; }
  /* البروفايل والستيدج بيستخدموا البورتريه الكامل في كل المقاسات — نسخة الوش للثمبنيلز بس */
  function artSet(c) { return portraitSet(c); }
  function artDims(c) { return ' width="900" height="1200"'; }
  function artSrc(c) { return c.image; }
  function artSrcSmall(c) { return c.imageSmall; }
  function setArtSrc(img, c) {
    if (!img || !c) return;
    img.setAttribute("data-cid", c.id);
    var inCast = img.closest && img.closest(".arch-cast__art");
    /* الشاشة السينمائية: 900w كحد أقصى للبورتريه الكبير — من غير ملف 1086 */
    img.srcset = inCast ? (c.imageSmall + " 420w, " + c.image + " 900w") : artSet(c);
    img.src = c.imageSmall;
  }
  function refreshArtSrc() {
    var img = ROOT.querySelector(".arch-stage__art img");
    var cid = img && img.getAttribute("data-cid");
    if (cid && byId[cid]) setArtSrc(img, byId[cid]);
    var hb = ROOT.querySelector(".arch-hero__bg");
    var hid = hb && hb.getAttribute("data-cid");
    if (hid && byId[hid]) hb.src = artSrc(byId[hid]);
  }
  if (mqShort.addEventListener) mqShort.addEventListener("change", refreshArtSrc);
  else if (mqShort.addListener) mqShort.addListener(refreshArtSrc);

  function preloadNeighbours(c) {
    if (!c) return;
    var l = charsOf(c.novel);
    var i = l.indexOf(c);
    if (i < 0) return;
    [i - 1, i + 1].forEach(function (k) {
      var n = l[(k + l.length) % l.length];
      if (!n || n.id === c.id) return;
      /* نحمّل البورتريه الكبير للجار في وقت الخمول، فالتبديل يبقى فوري */
      var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 220); };
      idle(function () {
        var im = new Image();
        im.decoding = "async";
        im.src = artSrc(n);
      });
    });
  }

  var swapToken = 0;
  function swapStageChar(charId) {
    var c = byId[charId];
    if (!c) return;
    var stage = ROOT.querySelector(".arch-stage");
    if (!stage) return;
    var token = ++swapToken;
    stage.style.setProperty("--cc", c.color);
    stage.style.setProperty("--art-img", 'url("' + artAbs(c) + '")');
    var img = stage.querySelector(".arch-stage__art img");
    var emblem = stage.querySelector(".arch-stage__emblem");
    var next = new Image();
    next.src = artSrc(c);
    preloadNeighbours(c);
    var apply = function () {
      if (token !== swapToken) return; /* اختيار أحدث بس هو اللي بيوصل للشاشة */
      setArtSrc(img, c);
      img.alt = "بورتريه " + c.name;
      img.classList.remove("is-on");
      img.classList.remove("is-first");
      requestAnimationFrame(function () { img.classList.add("is-on"); });
      if (emblem) {
        emblem.textContent = c.symbol;
        emblem.classList.remove("is-pop");
        void emblem.offsetWidth;
        emblem.classList.add("is-pop");
      }
      var nameEl = stage.querySelector(".arch-stage__name");
      if (nameEl) nameEl.textContent = c.name;
      var roleEl = stage.querySelector(".arch-stage__role");
      if (roleEl) roleEl.textContent = c.title + " · " + novelOf(c.novel).title;
      var descEl = stage.querySelector(".arch-stage__desc");
      var qEl = stage.querySelector(".arch-stage__quote");
      var q = c.quotes && c.quotes.length ? c.quotes[0] : null;
      if (q && descEl) {
        if (!qEl) {
          qEl = document.createElement("blockquote");
          qEl.className = "arch-stage__quote";
          descEl.before(qEl);
        }
        qEl.innerHTML = "«" + esc(q.text) + "»<small>" + esc(q.ref) + "</small>";
      } else if (qEl) { qEl.remove(); }
      if (descEl) descEl.textContent = c.description || "";
      var goEl = stage.querySelector('[data-go^="#/c/"]');
      if (goEl) goEl.setAttribute("data-go", "#/c/" + c.id);
      var favBtn = stage.querySelector("[data-fav]");
      if (favBtn) {
        favBtn.setAttribute("data-fav", c.id);
        favBtn.setAttribute("aria-pressed", String(isFav(c.id)));
        var favLabel = favBtn.querySelector(".arch-fav__label");
        var txt = isFav(c.id) ? "في المفضلة" : "المفضلة";
        if (favLabel) favLabel.textContent = txt; else favBtn.textContent = txt;
      }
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

    var th = CAST_THEME[novel.id] || CAST_THEME.hayth;
    var ICO = {
      person: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-3.6 3.1-5.4 7-5.4s7 1.8 7 5.4"/></svg>',
      star: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 4l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z"/></svg>',
      link: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M10 13a4 4 0 005.7 0l2.3-2.3a4 4 0 10-5.7-5.7L11 6.3"/><path d="M14 11a4 4 0 00-5.7 0L6 13.3a4 4 0 105.7 5.7l1.3-1.3"/></svg>',
      eye: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
      quote: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 7H5v5h4c0 2.5-1.3 4-4 5M19 7h-4v5h4c0 2.5-1.3 4-4 5"/></svg>',
      clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/></svg>'
    };
    function sec(icon, title, body) {
      if (!body) return "";
      return '<section class="arch-prof2__sec"><h2><span>' + esc(title) + "</span></h2>" + body + "</section>";
    }

    var relHtml = rels ? '<div class="arch-prof2__rel">' + rels + "</div>" : "";

    ROOT.innerHTML =
      '<article class="arch-prof2" data-novel="' + novel.id + '"' +
        ' style="--th-bg:' + th.bg + ';--th-bg2:' + th.bg2 + ';--th-gold:' + th.ring + ';--th-accent:' + th.accent + '">' +
        '<header class="arch-prof2__top">' +
          '<a class="arch-prof2__ico" href="#/n/' + novel.id + "/" + c.id + '" aria-label="رجوع">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 6l6 6-6 6"/></svg></a>' +
          '<a class="arch-prof2__title" href="#/n/' + novel.id + '/' + c.id + '">' + ORN + "<h1>عالم الروايات</h1></a>" +
          '<button type="button" class="arch-prof2__ico" data-picker="search" aria-label="بحث">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></button>' +
        "</header>" +

        '<div class="arch-prof2__hero">' +
          '<img data-cid="' + c.id + '" src="' + c.imageSmall + '" srcset="' + c.imageSmall + ' 420w, ' + c.image + ' 900w"' +
            ' sizes="100vw"' + artDims(c) + ' alt="بورتريه ' + esc(c.name) + '" fetchpriority="high" decoding="async">' +
        "</div>" +

        '<div class="arch-prof2__id">' +
          "<h1>" + esc(c.name) + "</h1>" +
          "<p>" + esc(c.title) + " · " + esc(novel.title) + "</p>" +
          '<p class="arch-prof2__tag">«' + esc(novel.tagline || "") + '»</p>' +
        "</div>" +

        '<div class="arch-prof2__body">' +
          sec(ICO.person, "نبذة عن الشخصية", c.description ? "<p>" + esc(c.description) + "</p>" : "") +
          sec(ICO.eye, "ملامحها", c.appearance ? "<p>" + esc(c.appearance) + "</p>" : "") +
          sec(ICO.star, "شخصيتها", c.personality ? "<p>" + esc(c.personality) + "</p>" : "") +
          sec(ICO.link, "علاقاتها", relHtml) +
          sec(ICO.quote, "اقتباسات", quotes) +
          sec(ICO.person, "أول ظهور", c.firstAppearance ? "<p>" + esc(c.firstAppearance) + "</p>" : "") +
          sec(ICO.clock, "الخط الزمني",
            '<div class="arch-chapter"><label for="arch-ch">أنا وصلت إلى</label><select id="arch-ch">' + chapOpts + "</select></div>" +
            spoilerWrap('<ul class="arch-tl">' + timeline + "</ul>", "خط زمني قد يكشف أحداثًا")) +
          '<div class="arch-prof2__acts">' +
            '<a class="arch-btn" href="#/n/' + novel.id + "/" + c.id + '">رجوع إلى الاختيار</a>' +
            '<a class="arch-btn" href="#/map/' + novel.id + "/" + c.id + '">خريطة العلاقات</a>' +
            '<a class="arch-btn" href="world-' + novel.id + '.html">صفحة العالم</a>' +
            '<button class="arch-btn" data-fav="' + c.id + '" aria-pressed="' + isFav(c.id) + '">' + (isFav(c.id) ? "★ في المفضلة" : "☆ أضف للمفضلة") + "</button>" +
          "</div>" +
        "</div>" +
      "</article>";

    document.body.classList.add("arch-cast-on");
    document.title = c.name + " — " + novel.title;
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
  function relsOf(id) {
    return DATA.relationships.filter(function (r) { return r.a === id || r.b === id; });
  }
  function otherEnd(r, id) { return r.a === id ? r.b : r.a; }
  function pairRel(a, b) {
    for (var i = 0; i < DATA.relationships.length; i++) {
      var r = DATA.relationships[i];
      if ((r.a === a && r.b === b) || (r.b === a && r.a === b)) return r;
    }
    return null;
  }

  function viewMap(novelId, focusId) {
    stopParticles();
    if (state.mapTeardown) { state.mapTeardown(); state.mapTeardown = null; }
    var novel = novelOf(novelId);
    var list = charsOf(novel.id);
    var revealed = {};
    var mode = "focus";
    var focus = (focusId && byId[focusId] && byId[focusId].novel === novel.id) ? byId[focusId] : null;
    if (!focus) {
      var wired = list.filter(function (c) { return relsOf(c.id).length; });
      focus = wired[0] || list[0];
    }
    if (!focus) {
      ROOT.innerHTML = '<section class="arch-map"><p class="arch-map__note">لا توجد شخصيات في هذه الرواية.</p></section>';
      return;
    }

    ROOT.innerHTML =
      '<section class="arch-map" data-mode="focus">' +
        '<div class="arch-map__top">' +
          '<div class="arch-map__title"><span>' + esc(novel.title) + '</span><b id="map-mode-name">عرض متمركز</b></div>' +
          '<button type="button" class="arch-map__toggle" data-map-mode aria-pressed="false">الشبكة الكاملة</button>' +
        "</div>" +
        '<svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid meet" role="img" aria-label="خريطة علاقات شخصيات ' + esc(novel.title) + '">' +
          '<g id="map-view"></g>' +
        "</svg>" +
        '<div class="arch-map__legend">' +
          Object.keys(TYPE_LABEL).map(function (k) {
            return '<span><i style="background:' + TYPE_COLOR[k] + '"></i>' + TYPE_LABEL[k] + "</span>";
          }).join("") +
        "</div>" +
        '<div class="arch-map__tools">' +
          '<button type="button" data-zoom="in" aria-label="تكبير">+</button>' +
          '<button type="button" data-zoom="out" aria-label="تصغير">−</button>' +
          '<button type="button" data-zoom="reset" aria-label="إعادة ضبط">⟲</button>' +
        "</div>" +
        '<aside class="arch-map__panel" hidden aria-live="polite"></aside>' +
      "</section>";

    var svg = ROOT.querySelector("svg");
    var g = ROOT.querySelector("#map-view");
    var panel = ROOT.querySelector(".arch-map__panel");
    var view = { x: 0, y: 0, k: 1 };
    var selected = null;
    var pos = {}, radii = {}, box = { W: 1000, H: 1000 }, S = 1;

    function metrics() {
      var r = svg.getBoundingClientRect();
      var W = 1000;
      var H = Math.max(700, Math.min(1900, Math.round(W * (r.height / Math.max(1, r.width)))));
      S = r.width < 560 ? 1.3 : 1;
      return { W: W, H: H };
    }
    function applyView() {
      g.setAttribute("transform", "translate(" + view.x + " " + view.y + ") scale(" + view.k + ")");
    }
    function scaleOf() {
      var m = svg.getScreenCTM();
      return m ? Math.hypot(m.a, m.b) || 1 : 1;
    }
    function toUser(cx, cy) {
      var pt = svg.createSVGPoint();
      pt.x = cx; pt.y = cy;
      var m = svg.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
    }

    function layout() {
      box = metrics();
      svg.setAttribute("viewBox", "0 0 " + box.W + " " + box.H);
      var cx = box.W / 2, cy = box.H / 2;
      var rx = 320, ry = Math.min(box.H * 0.32, 600);
      pos = {}; radii = {};
      if (mode === "overview") {
        /* شبكة مرتبة: المرتبطون أولًا في مجموعات، ثم المنفردون — أسهل في القراءة من دايرة مزنوقة */
        var wiredIds = [], looseIds = [];
        list.forEach(function (c) { (relsOf(c.id).length ? wiredIds : looseIds).push(c.id); });
        var order = [];
        DATA.relationships.forEach(function (r) {
          if (wiredIds.indexOf(r.a) > -1 && order.indexOf(r.a) < 0) order.push(r.a);
          if (wiredIds.indexOf(r.b) > -1 && order.indexOf(r.b) < 0) order.push(r.b);
        });
        wiredIds.forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); });
        var all = order.concat(looseIds);
        var n0 = all.length;
        var cols = Math.max(2, Math.min(5, Math.round(Math.sqrt(n0 * box.W / box.H))));
        var rows = Math.ceil(n0 / cols);
        var y0 = box.H * 0.1, y1 = box.H * 0.9;
        var cw = box.W / cols, ch = (y1 - y0) / rows;
        all.forEach(function (id, i) {
          var r0 = Math.floor(i / cols), c0 = i % cols;
          var rowCount = Math.min(cols, n0 - r0 * cols);
          var offset = (cols - rowCount) * cw / 2;
          pos[id] = { x: offset + cw * c0 + cw / 2, y: y0 + ch * r0 + ch / 2 };
          radii[id] = { out: 44 * S, img: 36 * S };
        });
        return;
      }
      var nb = [];
      relsOf(focus.id).forEach(function (r) {
        var o = byId[otherEnd(r, focus.id)];
        if (o && o.novel === novel.id && nb.indexOf(o) < 0) nb.push(o);
      });
      pos[focus.id] = { x: cx, y: cy };
      radii[focus.id] = { out: 86 * S, img: 72 * S };
      var n = nb.length;
      var rr = n <= 1 ? 0.72 : 1;
      nb.forEach(function (c, i) {
        var a = -Math.PI / 2 + (i / n) * Math.PI * 2;
        pos[c.id] = { x: cx + Math.cos(a) * rx * rr, y: cy + Math.sin(a) * ry * rr };
        radii[c.id] = { out: 56 * S, img: 45 * S };
      });
    }

    function edgeList() {
      var out = [];
      DATA.relationships.forEach(function (r) {
        if (!pos[r.a] || !pos[r.b]) return;
        if (mode === "overview" || r.a === focus.id || r.b === focus.id) out.push(r);
      });
      return out;
    }

    function draw() {
      layout();
      var es = edgeList();
      var labels = mode === "focus" && es.length <= 7;
      var html = "";
      es.forEach(function (r) {
        var p1 = pos[r.a], p2 = pos[r.b];
        html += '<line class="map-link" data-a="' + r.a + '" data-b="' + r.b + '" x1="' + p1.x + '" y1="' + p1.y +
          '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="' + (TYPE_COLOR[r.type] || "#8A8F9B") + '"></line>';
      });
      if (labels) {
        es.forEach(function (r) {
          var p1 = pos[r.a], p2 = pos[r.b];
          var mx = p1.x + (p2.x - p1.x) * 0.5, my = p1.y + (p2.y - p1.y) * 0.5;
          html += '<text class="map-link__label" x="' + mx + '" y="' + my + '" style="font-size:' + Math.round(34 * S) + 'px" fill="' + (TYPE_COLOR[r.type] || "#8A8F9B") + '">' +
            esc(TYPE_LABEL[r.type] || "") + "</text>";
        });
      }
      Object.keys(pos).forEach(function (id) {
        var c = byId[id];
        if (!c) return;
        var p = pos[id], rr = radii[id];
        var isF = id === focus.id;
        html += '<g class="map-node' + (isF ? " is-focus" : "") + '" data-id="' + id + '" transform="translate(' + p.x + "," + p.y + ')">' +
          '<circle class="halo" r="' + (rr.out + 14 * S) + '"></circle>' +
          '<circle class="ring" r="' + rr.out + '" stroke="' + c.color + '"></circle>' +
          '<clipPath id="mclip-' + id + '"><circle r="' + rr.img + '"></circle></clipPath>' +
          '<image href="' + thumb2xOf(c) + '" x="-' + rr.img + '" y="-' + rr.img + '" width="' + rr.img * 2 + '" height="' + rr.img * 2 +
            '" clip-path="url(#mclip-' + id + ')" preserveAspectRatio="xMidYMin slice"></image>' +
          '<text y="' + (rr.out + 32 * S) + '" style="font-size:' + Math.round((mode === "overview" ? 27 : 30) * S) + 'px">' + esc(c.name) + "</text>" +
        "</g>";
      });
      g.innerHTML = html;
      applyView();
      paint();
    }

    function neighbours(id) {
      var s = {};
      relsOf(id).forEach(function (r) { s[otherEnd(r, id)] = 1; });
      return s;
    }
    function paint() {
      var nb = selected ? neighbours(selected) : null;
      Array.prototype.forEach.call(g.querySelectorAll(".map-node"), function (n) {
        var id = n.getAttribute("data-id");
        n.classList.toggle("is-sel", id === selected);
        n.classList.toggle("is-dim", !!selected && id !== selected && !(nb && nb[id]));
      });
      Array.prototype.forEach.call(g.querySelectorAll(".map-link"), function (l) {
        var on = !!selected && (l.getAttribute("data-a") === selected || l.getAttribute("data-b") === selected);
        l.classList.toggle("is-hi", on);
        l.classList.toggle("is-dim", !!selected && !on);
      });
    }

    function panelFor(id) {
      if (!id || !byId[id]) { panel.hidden = true; panel.innerHTML = ""; return; }
      var c = byId[id];
      var rel = (mode === "focus" && id !== focus.id) ? pairRel(focus.id, id) : null;
      var all = relsOf(id);
      var relHtml = "";
      if (rel) {
        relHtml = '<p class="arch-map__rel"><i style="background:' + (TYPE_COLOR[rel.type] || "#8A8F9B") + '"></i>' +
          esc(TYPE_LABEL[rel.type] || "") + " مع " + esc(focus.name) + "</p>";
        if (rel.note) {
          relHtml += (state.spoiler && !revealed[id])
            ? '<p class="arch-map__note-line"><button type="button" class="arch-map__reveal" data-map-reveal="' + id + '">الملاحظة مخفية لحد ما تكشفها</button></p>'
            : '<p class="arch-map__note-line">' + esc(rel.note) + "</p>";
        }
      } else if (!all.length) {
        relHtml = '<p class="arch-map__note-line">لا توجد علاقات موثّقة في النص لهذه الشخصية.</p>';
      } else {
        relHtml = '<p class="arch-map__rel">' + all.length + " علاقة موثّقة في النص</p>";
      }
      panel.hidden = false;
      panel.innerHTML =
        '<div class="arch-map__phead"><img src="' + thumb2xOf(c) + '" alt="" width="44" height="44" loading="lazy" decoding="async">' +
          "<div><b>" + esc(c.name) + "</b><span>" + esc(c.title || "") + "</span></div></div>" +
        relHtml +
        '<div class="arch-map__pacts">' +
          '<a class="arch-btn arch-btn--solid" href="#/c/' + c.id + '">افتح الملف الكامل</a>' +
          (mode === "focus" && id === focus.id ? "" : '<button type="button" class="arch-btn" data-focus="' + c.id + '">تمركز هنا</button>') +
        "</div>";
    }

    function select(id) {
      selected = id;
      paint();
      panelFor(id);
    }

    function zoomAt(f, p) {
      var k2 = Math.min(3.2, Math.max(0.55, view.k * f));
      if (Math.abs(k2 - view.k) < 0.0001) return;
      view.x = p.x - (p.x - view.x) * (k2 / view.k);
      view.y = p.y - (p.y - view.y) * (k2 / view.k);
      view.k = k2;
      applyView();
    }
    function hitTest(p) {
      var x = (p.x - view.x) / view.k, y = (p.y - view.y) / view.k;
      var best = null, bestD = 1e9;
      Object.keys(pos).forEach(function (id) {
        var q = pos[id], rr = radii[id];
        var d = Math.sqrt((x - q.x) * (x - q.x) + (y - q.y) * (y - q.y));
        if (d <= rr.out + 16 * S && d < bestD) { best = id; bestD = d; }
      });
      return best;
    }

    var pointers = {}, drag = null, pinch = null, tap = null;
    function down(e) {
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
      var ids = Object.keys(pointers);
      if (ids.length === 1) {
        tap = { x: e.clientX, y: e.clientY, t: Date.now(), moved: 0 };
        drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
      } else if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinch = {
          d0: Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)) || 1,
          k0: view.k, m0: toUser((a.x + b.x) / 2, (a.y + b.y) / 2), vx: view.x, vy: view.y
        };
        drag = null; tap = null;
      }
    }
    function move(e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length >= 2 && pinch) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var d = Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2)) || 1;
        var m = toUser((a.x + b.x) / 2, (a.y + b.y) / 2);
        var k2 = Math.min(3.2, Math.max(0.55, pinch.k0 * (d / pinch.d0)));
        view.k = k2;
        view.x = m.x - (pinch.m0.x - pinch.vx) * (k2 / pinch.k0);
        view.y = m.y - (pinch.m0.y - pinch.vy) * (k2 / pinch.k0);
        applyView();
        return;
      }
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (tap) tap.moved = Math.max(tap.moved, Math.sqrt(dx * dx + dy * dy));
      var s = scaleOf();
      view.x = drag.vx + dx / s;
      view.y = drag.vy + dy / s;
      applyView();
    }
    function up(e) {
      var p = pointers[e.pointerId];
      delete pointers[e.pointerId];
      try { svg.releasePointerCapture(e.pointerId); } catch (err) {}
      if (Object.keys(pointers).length < 2) pinch = null;
      if (Object.keys(pointers).length === 0) {
        if (tap && p && tap.moved < 12 && Date.now() - tap.t < 800) select(hitTest(toUser(e.clientX, e.clientY)));
        tap = null; drag = null;
      }
    }
    svg.addEventListener("pointerdown", down);
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerup", up);
    svg.addEventListener("pointercancel", up);
    svg.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.15 : 0.87, toUser(e.clientX, e.clientY));
    }, { passive: false });

    ROOT.querySelector(".arch-map__tools").addEventListener("click", function (e) {
      var b = e.target.closest("[data-zoom]");
      if (!b) return;
      var kind = b.getAttribute("data-zoom");
      var r = svg.getBoundingClientRect();
      if (kind === "reset") { view = { x: 0, y: 0, k: 1 }; applyView(); }
      else zoomAt(kind === "in" ? 1.25 : 0.8, toUser(r.left + r.width / 2, r.top + r.height / 2));
    });

    var modeBtn = ROOT.querySelector("[data-map-mode]");
    modeBtn.addEventListener("click", function () {
      mode = mode === "focus" ? "overview" : "focus";
      var over = mode === "overview";
      modeBtn.setAttribute("aria-pressed", String(over));
      modeBtn.textContent = over ? "عرض متمركز" : "الشبكة الكاملة";
      ROOT.querySelector(".arch-map").setAttribute("data-mode", mode);
      ROOT.querySelector("#map-mode-name").textContent = over ? "الشبكة الكاملة" : "عرض متمركز";
      view = { x: 0, y: 0, k: 1 };
      selected = null;
      draw();
      panel.hidden = true; panel.innerHTML = "";
    });

    panel.addEventListener("click", function (e) {
      var rev = e.target.closest("[data-map-reveal]");
      if (rev) {
        revealed[rev.getAttribute("data-map-reveal")] = 1;
        panelFor(selected);
        return;
      }
      var f = e.target.closest("[data-focus]");
      if (f) location.hash = "#/map/" + novel.id + "/" + f.getAttribute("data-focus");
    });

    function onResize() {
      view = { x: 0, y: 0, k: 1 };
      draw();
      if (selected) panelFor(selected);
    }
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    state.mapTeardown = function () {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };

    draw();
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
    document.body.classList.remove("arch-cast-on");
    if (parts[0] === "n" && parts[1]) return viewStage(parts[1], parts[2]);
    if (parts[0] === "c" && parts[1]) return viewProfile(parts[1]);
    if (parts[0] === "map") return viewMap(parts[1] || DATA.novels[0].id, parts[2]);
    /* شاشة اختيار الشخصيات بقت المدخل الأساسي للأرشيف */
    return viewStage(castNovel(), null);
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
            '<span class="arch-pcard__ph"><img src="' + thumb2xOf(c) + '" srcset="' + thumb2xOf(c) + ' 280w, ' + c.imageSmall + ' 420w" sizes="96px" alt="" width="96" height="96" loading="lazy" decoding="async"></span>' +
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
  /* نسخة الكاش من وسم السكربت نفسه — تتغير مع كل دفعة (tools/stamp.py) */
  var ASSET_VER = (function () {
    try {
      var s = document.currentScript || document.querySelector('script[src*="archive.js"]');
      var m = s && /[?&]v=([0-9a-f]+)/.exec(s.src);
      return m ? m[1] : "";
    } catch (e) { return ""; }
  })();
  fetch("assets/archive/archive.json" + (ASSET_VER ? "?v=" + ASSET_VER : ""), { cache: "no-cache" })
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
