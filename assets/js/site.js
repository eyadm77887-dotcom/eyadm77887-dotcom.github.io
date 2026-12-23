/* =========================================================
   EYAD'S UNIVERSE — shared site behaviour
   ========================================================= */
(function () {
  "use strict";

  const D = window.EYAD;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- storage helpers ---------------- */
  const store = {
    get(k, fb) { try { const v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  window.EYADstore = store;

  /* ---------------- brand injection ---------------- */
  function injectBrand() {
    const b = D.brand;
    $$("[data-brand]").forEach(el => {
      const k = el.getAttribute("data-brand");
      if (b[k] != null) el.textContent = b[k];
    });
    $$("[data-brand-html]").forEach(el => {
      const k = el.getAttribute("data-brand-html");
      if (b[k] != null) el.innerHTML = b[k];
    });
    const t = document.title;
    if (t.indexOf("%NAME%") > -1) document.title = t.replace(/%NAME%/g, b.name);
  }

  /* ---------------- theme ---------------- */
  function initTheme() {
    const root = document.documentElement;
    const saved = store.get("eyad.theme", null);
    const sys = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    root.setAttribute("data-theme", saved || "dark");
    document.addEventListener("click", e => {
      const btn = e.target.closest("[data-theme-toggle]");
      if (!btn) return;
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      store.set("eyad.theme", next);
      syncThemeIcon();
      const m = document.querySelector('meta[name="theme-color"]');
      if (m) m.setAttribute("content", next === "light" ? "#F4EFE6" : "#080B12");
    });
    syncThemeIcon();
    function syncThemeIcon() {
      const light = root.getAttribute("data-theme") === "light";
      $$("[data-theme-toggle]").forEach(b => {
        b.setAttribute("aria-label", light ? "التبديل إلى الوضع الليلي" : "التبديل إلى الوضع النهاري");
        b.innerHTML = light
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/></svg>';
      });
    }
  }

  /* ---------------- nav + drawer ---------------- */
  function initNav() {
    const nav = $(".nav");
    if (nav) {
      const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 24);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    const toggle = $("[data-drawer-open]");
    const drawer = $("#drawer");
    if (toggle && drawer) {
      const close = () => { drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; };
      toggle.addEventListener("click", () => {
        drawer.classList.add("is-open");
        drawer.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
      });
      $$("[data-drawer-close]", drawer).forEach(b => b.addEventListener("click", close));
      $$("a", drawer).forEach(a => a.addEventListener("click", close));
      document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    }
  }

  /* ---------------- search ---------------- */
  function buildIndex() {
    const idx = [];
    D.books.forEach(b => {
      idx.push({ t: b.title, s: b.genre + " — " + b.tagline, u: b.world, k: "عالم" });
      idx.push({ t: "اقرأ " + b.title, s: "القارئ — " + b.pages + " صفحة", u: "reader.html?book=" + b.id, k: "قراءة" });
      b.characters.forEach(c => idx.push({ t: c.name, s: c.role + " — " + c.desc, u: b.world + "#characters", k: "شخصية" }));
      b.quotes.forEach(q => idx.push({ t: q.text.slice(0, 90), s: q.ref + " — " + b.title, u: b.world + "#quotes", k: "اقتباس" }));
      b.chapters.forEach(c => idx.push({ t: c.title, s: "فصل " + c.n + " — " + b.title, u: "reader.html?book=" + b.id + "&page=" + c.page, k: "فصل" }));
    });
    idx.push({ t: "عن المؤلف", s: D.brand.role + " — سيرة قصيرة وفلسفة إبداعية", u: "about.html", k: "صفحة" });
    idx.push({ t: "المكتبة", s: "كل الأعمال وتقدّم القراءة", u: "library.html", k: "صفحة" });
    idx.push({ t: "الرئيسية", s: D.brand.tagline, u: "index.html", k: "صفحة" });
    return idx;
  }

  function initSearch() {
    const overlay = $("#search");
    if (!overlay) return;
    const input = $("input", overlay);
    const results = $(".search__results", overlay);
    const hint = $(".search__hint", overlay);
    const index = buildIndex();
    let open = false;

    function render(q) {
      const term = q.trim();
      if (!term) {
        hint.textContent = "اكتب اسم رواية، شخصية، فصل، أو كلمة من اقتباس…";
        results.innerHTML = "";
        return;
      }
      const hits = index.filter(i => (i.t + " " + i.s).toLowerCase().indexOf(term.toLowerCase()) > -1).slice(0, 24);
      hint.textContent = hits.length ? hits.length + " نتيجة" : "لا شيء يطابق «" + term + "»";
      results.innerHTML = hits.map(h =>
        '<a class="sr-item" href="' + h.u + '"><i>' + h.k + '</i><b>' + esc(h.t) + '</b><span>' + esc(h.s) + '</span></a>'
      ).join("");
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

    function show() { overlay.classList.add("is-open"); overlay.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; setTimeout(() => input.focus(), 60); open = true; }
    function hide() { overlay.classList.remove("is-open"); overlay.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; open = false; }

    $$("[data-search-open]").forEach(b => b.addEventListener("click", show));
    $$("[data-search-close]", overlay).forEach(b => b.addEventListener("click", hide));
    input.addEventListener("input", e => render(e.target.value));
    overlay.addEventListener("click", e => { if (e.target === overlay) hide(); });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && open) hide();
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); show(); }
    });
    render("");
  }

  /* ---------------- reveal ---------------- */
  function initReveal() {
    const els = $$(".reveal");
    if (!els.length) return;
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          const i = Number(en.target.dataset.delay || 0);
          setTimeout(() => en.target.classList.add("is-in"), i);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });
    els.forEach(e => io.observe(e));
  }

  /* ---------------- particles ---------------- */
  function initParticles() {
    const c = $("#particles");
    if (!c || reduce) return;
    const ctx = c.getContext("2d");
    let w, h, dots = [], raf = null, visible = true;
    function size() {
      w = c.width = Math.floor(window.innerWidth * devicePixelRatio);
      h = c.height = Math.floor(window.innerHeight * devicePixelRatio);
      c.style.width = window.innerWidth + "px";
      c.style.height = window.innerHeight + "px";
      const n = Math.min(46, Math.round(window.innerWidth / 28));
      dots = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: (Math.random() * 1.2 + .4) * devicePixelRatio,
        vy: -(Math.random() * .16 + .04) * devicePixelRatio,
        vx: (Math.random() - .5) * .06 * devicePixelRatio,
        a: Math.random() * .5 + .12
      }));
    }
    function tick() {
      if (!visible) { raf = requestAnimationFrame(tick); return; }
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.x += d.vx; d.y += d.vy;
        if (d.y < -10) { d.y = h + 10; d.x = Math.random() * w; }
        if (d.x < -10) d.x = w + 10; if (d.x > w + 10) d.x = -10;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(214,186,132," + d.a + ")";
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    document.addEventListener("visibilitychange", () => { visible = !document.hidden; });
    size(); tick();
    let t; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(size, 180); });
  }

  /* ---------------- hero parallax ---------------- */
  function initParallax() {
    const bg = $(".hero__bg");
    if (!bg || reduce) return;
    let y = 0, ticking = false;
    window.addEventListener("scroll", () => {
      y = window.scrollY;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(() => {
          if (y < window.innerHeight * 1.2) bg.style.transform = "scale(1.06) translate3d(0," + (y * 0.16) + "px,0)";
          ticking = false;
        });
      }
    }, { passive: true });
  }

  /* ---------------- awakening transition ---------------- */
  function awaken(book, href) {
    if (reduce) { window.location.href = href; return; }
    const el = document.createElement("div");
    el.className = "awaken";
    el.innerHTML =
      '<div class="awaken__stage">' +
        '<div class="awaken__cover" style="background-image:url(' + book.cover + ')"></div>' +
      '</div>' +
      '<div class="awaken__label">ادخل العالم…</div>';
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("is-on"));
    setTimeout(() => { window.location.href = href; }, 840);
  }

  function initPortals() {
    $$("[data-awaken]").forEach(btn => {
      btn.addEventListener("click", e => {
        const id = btn.getAttribute("data-awaken");
        const book = D.books.find(b => b.id === id);
        if (!book) return;
        e.preventDefault();
        awaken(book, book.world);
      });
    });
  }

  /* ---------------- book 3D markup ---------------- */
  function bookMarkup(book, opts) {
    opts = opts || {};
    return '<div class="book-stage"><div class="book3d' + (opts.pulse ? " book3d--pulse" : "") + '" data-book="' + book.id + '">' +
      '<div class="book3d__glow" style="background:radial-gradient(closest-side,' + book.accentSoft + ',transparent 72%)"></div>' +
      '<div class="book3d__spine"></div>' +
      '<div class="book3d__pages"></div>' +
      '<div class="book3d__face"><img src="' + book.cover + '" alt="غلاف ' + book.title + '" loading="lazy" width="900" height="1274"></div>' +
      '</div></div>';
  }
  window.EYADbookMarkup = bookMarkup;

  /* ---------------- tabs ---------------- */
  function initTabs() {
    $$("[data-tabs]").forEach(group => {
      const tabs = $$("[role=tab]", group);
      const panels = $$("[role=tabpanel]", group);
      function select(tab) {
        tabs.forEach(t => t.setAttribute("aria-selected", String(t === tab)));
        panels.forEach(p => {
          const on = p.id === tab.getAttribute("aria-controls");
          p.hidden = !on;
          if (on) { p.classList.remove("panel--anim"); void p.offsetWidth; p.classList.add("panel--anim"); }
        });
      }
      tabs.forEach(t => {
        t.addEventListener("click", () => { select(t); history.replaceState(null, "", "#" + t.id.replace("tab-", "")); });
        t.addEventListener("keydown", e => {
          const i = tabs.indexOf(t);
          if (e.key === "ArrowLeft") { e.preventDefault(); tabs[(i + 1) % tabs.length].focus(); }
          if (e.key === "ArrowRight") { e.preventDefault(); tabs[(i - 1 + tabs.length) % tabs.length].focus(); }
        });
      });
      const hash = location.hash.replace("#", "");
      const match = tabs.find(t => t.id === "tab-" + hash);
      if (match) select(match);
    });
  }

  /* ---------------- progress ---------------- */
  function readingProgress(book) {
    const p = store.get("eyad.read." + book.id, null);
    if (!p || !p.page) return { pct: 0, page: 0, done: false };
    const pct = Math.max(0, Math.min(100, Math.round((p.page / book.pages) * 100)));
    return { pct: pct, page: p.page, done: pct > 97 };
  }
  window.EYADprogress = readingProgress;

  /* ---------------- path widget ---------------- */
  function initPath() {
    const card = $("#path-card");
    if (!card) return;
    const P = D.paths;
    let node = P.start, step = 0;
    const icons = {
      compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2.1 5.4-5.4 2.1 2.1-5.4z"/></svg>',
      book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15.5H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M19 18.5H6.5"/></svg>',
      arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 12h13M12 5l7 7-7 7"/></svg>',
      star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 3l2.4 6.1L21 12l-6.6 2.9L12 21l-2.4-6.1L3 12l6.6-2.9z"/></svg>',
      clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/></svg>'
    };
    function draw() {
      const n = P.nodes[node];
      if (n.end) {
        card.innerHTML =
          '<span class="eyebrow eyebrow--plain">نهاية المسار</span>' +
          '<h3 class="path-card__q">' + n.title + '</h3>' +
          '<p style="color:var(--muted);max-width:52ch;margin:0 auto 22px">' + n.text + '</p>' +
          '<div class="path-card__foot"><button class="btn btn--gold" data-again>جرّب مسارًا آخر</button>' +
          '<span class="path-note">' + P.note + '</span></div>';
        $("[data-again]", card).addEventListener("click", () => { node = P.start; step = 0; draw(); });
        return;
      }
      card.innerHTML =
        '<span class="eyebrow eyebrow--plain">اختر مسارك</span>' +
        '<h3 class="path-card__q">' + n.q + '</h3>' +
        '<div class="path-card__opts">' + n.options.map(o =>
          '<button class="path-card__opt" data-next="' + o.next + '">' + (icons[o.icon] || "") + '<span>' + o.label + '</span></button>'
        ).join("") + '</div>' +
        '<div class="path-card__foot"><div class="path-card__progress">' +
        '<i class="path-card__dot is-on"></i><i class="path-card__dot ' + (step > 0 ? "is-on" : "") + '"></i><i class="path-card__dot ' + (step > 1 ? "is-on" : "") + '"></i>' +
        '</div><span class="path-note">' + P.note + '</span></div>';
      $$("[data-next]", card).forEach(b => b.addEventListener("click", () => {
        node = b.getAttribute("data-next"); step++; draw();
      }));
    }
    draw();
  }

  /* ---------------- toast ---------------- */
  let toastT;
  window.EYADtoast = function (msg) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg;
    requestAnimationFrame(() => t.classList.add("is-on"));
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("is-on"), 2600);
  };

  /* ---------------- boot ---------------- */
  document.addEventListener("DOMContentLoaded", () => {
    injectBrand();
    initTheme();
    initNav();
    initSearch();
    initReveal();
    initParticles();
    initParallax();
    initPortals();
    initTabs();
    initPath();
    const y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  });
})();
