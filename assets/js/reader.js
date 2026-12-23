/* =========================================================
   Reader — pdf.js based, dark chrome, resume, bookmark, TOC
   ========================================================= */
(function () {
  "use strict";
  const D = window.EYAD;
  const $ = s => document.querySelector(s);
  const store = window.EYADstore;

  const params = new URLSearchParams(location.search);
  const bookId = params.get("book") || D.books[0].id;
  const book = D.books.find(b => b.id === bookId) || D.books[0];

  const el = {
    title: $("#book-title"), pageLabel: $("#page-label"), zoomLabel: $("#zoom-label"),
    prev: $("#prev"), next: $("#next"), zin: $("#zoom-in"), zout: $("#zoom-out"),
    bm: $("#bookmark"), fs: $("#fullscreen"), pdf: $("#pdf-link"), toc: $("#contents"),
    stage: $("#stage"), status: $("#status"), wrap: $("#wrap"), canvas: $("#canvas"),
    bar: $("#bar"), pct: $("#pct"), resume: $("#resume"), resumeN: $("#resume-n"),
    tocPanel: $("#toc"), tocList: $("#toc-list")
  };

  el.title.textContent = book.title;
  document.title = book.title + " — القارئ";
  el.pdf.href = book.pdf;

  let pdf = null, pageNum = 1, scale = 1, fitScale = 1, rendering = false, pending = null;
  const saved = store.get("eyad.read." + book.id, null) || {};
  if (saved.page && saved.page > 1) {
    el.resume.hidden = false;
    el.resumeN.textContent = saved.page;
    el.resume.addEventListener("click", () => goTo(saved.page));
  }
  const bookmark = saved.bookmark || null;

  /* ---------- TOC ---------- */
  el.tocList.innerHTML = book.chapters.map(c =>
    '<a href="#" data-page="' + c.page + '" style="font-size:1rem;padding:10px 2px;border-bottom:1px solid var(--line-soft);display:flex;justify-content:space-between;gap:10px">' +
    '<span>' + c.title + '</span><i style="font-style:normal;color:var(--gold);font-size:.78rem">ص ' + c.page + '</i></a>'
  ).join("");
  el.tocList.addEventListener("click", e => {
    const a = e.target.closest("[data-page]");
    if (!a) return;
    e.preventDefault();
    goTo(parseInt(a.getAttribute("data-page"), 10));
    closeToc();
  });
  function openToc() { el.tocPanel.classList.add("is-open"); el.tocPanel.setAttribute("aria-hidden", "false"); }
  function closeToc() { el.tocPanel.classList.remove("is-open"); el.tocPanel.setAttribute("aria-hidden", "true"); }
  el.toc.addEventListener("click", openToc);
  document.querySelectorAll("[data-toc-close]").forEach(b => b.addEventListener("click", closeToc));

  /* ---------- status helpers ---------- */
  function showStatus(title, msg, actions) {
    el.status.hidden = false;
    el.status.innerHTML = '<div class="reader-status__box"><h2>' + title + "</h2><p>" + msg + "</p>" + (actions || "") + "</div>";
    el.wrap.hidden = true;
  }
  function hideStatus() { el.status.hidden = true; el.wrap.hidden = false; }

  /* ---------- fit ---------- */
  function computeFit() {
    if (!pdf) return 1;
    const pad = window.innerWidth < 700 ? 20 : 56;
    const availW = el.stage.clientWidth - pad;
    const availH = el.stage.clientHeight - pad;
    return pdf.getPage(pageNum).then(p => {
      const vp = p.getViewport({ scale: 1 });
      return Math.min(availW / vp.width, availH / vp.height);
    });
  }

  /* ---------- render ---------- */
  function render(num) {
    if (!pdf || rendering) { pending = num; return; }
    rendering = true;
    pageNum = Math.min(Math.max(1, num), pdf.numPages);
    pdf.getPage(pageNum).then(page => {
      const base = page.getViewport({ scale: 1 });
      const s = scale === "fit" ? fitScale : scale;
      const vp = page.getViewport({ scale: s });
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      el.canvas.width = Math.floor(vp.width * dpr);
      el.canvas.height = Math.floor(vp.height * dpr);
      el.canvas.style.width = Math.floor(vp.width) + "px";
      el.canvas.style.height = Math.floor(vp.height) + "px";
      const ctx = el.canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return page.render({ canvasContext: ctx, viewport: vp }).promise;
    }).then(() => {
      rendering = false;
      hideStatus();
      updateChrome();
      if (pending != null) { const p = pending; pending = null; if (p !== pageNum) render(p); }
      el.canvas.classList.remove("reader-turn");
      void el.canvas.offsetWidth;
      el.canvas.classList.add("reader-turn");
      el.stage.scrollTop = 0;
    }).catch(err => {
      rendering = false;
      console.error(err);
    });
  }

  function updateChrome() {
    el.pageLabel.textContent = pageNum + " / " + (pdf ? pdf.numPages : book.pages);
    el.zoomLabel.textContent = Math.round((scale === "fit" ? fitScale : scale) * 100) + "%";
    const pct = Math.round((pageNum / (pdf ? pdf.numPages : book.pages)) * 100);
    el.bar.style.width = pct + "%";
    el.pct.textContent = pct + "%";
    el.prev.disabled = pageNum <= 1;
    el.next.disabled = pdf && pageNum >= pdf.numPages;
    el.bm.classList.toggle("is-on", bookmark === pageNum);
    store.set("eyad.read." + book.id, { page: pageNum, total: pdf ? pdf.numPages : book.pages, bookmark: bookmark });
  }

  function goTo(n) { render(n); }
  function nextPage() { if (!pdf || pageNum >= pdf.numPages) return; render(pageNum + 1); }
  function prevPage() { if (pageNum <= 1) return; render(pageNum - 1); }

  el.next.addEventListener("click", nextPage);
  el.prev.addEventListener("click", prevPage);
  el.zin.addEventListener("click", () => { scale = Math.min(3, (scale === "fit" ? fitScale : scale) + .15); render(pageNum); });
  el.zout.addEventListener("click", () => { scale = Math.max(.4, (scale === "fit" ? fitScale : scale) - .15); render(pageNum); });
  el.bm.addEventListener("click", () => {
    const cur = store.get("eyad.read." + book.id, {});
    const isOn = cur.bookmark === pageNum;
    store.set("eyad.read." + book.id, Object.assign(cur, { page: pageNum, bookmark: isOn ? null : pageNum }));
    window.EYADtoast(isOn ? "تم إزالة العلامة" : "تم حفظ علامة عند صفحة " + pageNum);
    el.bm.classList.toggle("is-on", !isOn);
    render(pageNum);
  });
  el.fs.addEventListener("click", () => {
    const t = document.documentElement;
    if (!document.fullscreenElement) (t.requestFullscreen || t.webkitRequestFullscreen || function(){}).call(t);
    else (document.exitFullscreen || document.webkitExitFullscreen || function(){}).call(document);
  });

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", e => {
    if (e.target.matches("input, textarea")) return;
    if (e.key === "ArrowLeft" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); nextPage(); }
    else if (e.key === "ArrowRight" || e.key === "PageUp") { e.preventDefault(); prevPage(); }
    else if (e.key === "Home") { e.preventDefault(); render(1); }
    else if (e.key === "End") { e.preventDefault(); if (pdf) render(pdf.numPages); }
    else if (e.key === "+" || e.key === "=") el.zin.click();
    else if (e.key === "-") el.zout.click();
    else if (e.key === "Escape") closeToc();
  });

  /* ---------- touch ---------- */
  let tx = 0, ty = 0;
  el.stage.addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  el.stage.addEventListener("touchend", e => {
    const dx = e.changedTouches[0].clientX - tx;
    const dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { dx > 0 ? prevPage() : nextPage(); }
  }, { passive: true });

  /* ---------- resize ---------- */
  let rz;
  window.addEventListener("resize", () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      computeFit().then(f => { fitScale = f; if (scale === "fit") render(pageNum); });
    }, 200);
  });

  /* ---------- boot ---------- */
  function boot() {
    if (!window.pdfjsLib) return fail("تعذّر تحميل محرّك القراءة.", "يمكنك فتح ملف الكتاب مباشرة من الزر أعلى الصفحة.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/vendor/pdf.worker.min.js";
    window.pdfjsLib.getDocument({
      url: book.pdf,
      disableFontFace: true
    }).promise.then(doc => {
      pdf = doc;
      return computeFit();
    }).then(f => {
      fitScale = f;
      scale = "fit";
      const start = parseInt(params.get("page"), 10) || saved.page || 1;
      pageNum = start;
      render(start);
    }).catch(err => {
      console.error(err);
      fail("تعذّر فتح الملف داخل الصفحة.", "هذا يحدث عادةً عند فتح الموقع من الملفات مباشرة بدل سيرفر. يمكنك فتح الكتاب من زر PDF أعلى الصفحة.");
    });
  }

  function fail(title, msg) {
    showStatus(title, msg,
      '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:8px">' +
      '<a class="btn btn--gold" href="' + book.pdf + '" target="_blank" rel="noopener">فتح ملف PDF</a>' +
      '<a class="btn btn--ghost" href="library.html">المكتبة</a></div>');
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
