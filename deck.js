(function () {
  "use strict";
  var W = 1920, H = 1080;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var deck = $("#deck"), stage = $("#stage"), canvas = $("#canvas");
  var slides = Array.prototype.slice.call(document.querySelectorAll("#canvas > .slide"));
  var TOTAL = slides.length;
  var SECTIONS = [
    { label: "Portada", from: 0, to: 0 },
    { label: "Redes", from: 1, to: 1 },
    { label: "Mail", from: 2, to: 2 },
    { label: "Cierre", from: 3, to: 3 }
  ];
  var index = -1, overviewOpen = false, viewerOpen = false;


  /* ---- texto por carácter / palabra (se prepara antes de clonar para la vista general) ---- */
  (function splitAll() {
    slides.forEach(function (sl) {
      var d0 = 0.14;
      Array.prototype.forEach.call(sl.querySelectorAll("[data-split]"), function (el) {
        var mode = el.getAttribute("data-split"), text = el.textContent, n = 0, frag = document.createDocumentFragment();
        var units = (mode === "word") ? text.split(/(\s+)/) : Array.from(text);
        var count = units.filter(function (u) { return u.trim() !== ""; }).length;
        var step = mode === "word" ? 0.07 : mode === "big" ? 0.085 : mode === "rise" ? 0.05 : (count <= 24 ? 0.035 : 0.02);
        var blur = mode === "rise" || mode === "big";
        units.forEach(function (u) {
          if (u.trim() === "") { frag.appendChild(document.createTextNode(u)); return; }
          var sp = document.createElement("span");
          sp.className = "ch" + (blur ? " blur" : "");
          sp.style.setProperty("--d", (d0 + n++ * step).toFixed(3) + "s");
          sp.textContent = u; frag.appendChild(sp);
        });
        el.setAttribute("aria-label", text); el.textContent = ""; el.appendChild(frag);
        if (mode === "rise") el.style.setProperty("--i", "1");
        if (mode === "big") el.style.setProperty("--i", "1");
        d0 += 0.16;
      });
    });
  })();

  /* ---- escala del lienzo 1920×1080 ---- */
  function fit() { canvas.style.transform = "scale(" + (stage.clientWidth / W) + ")"; }
  new ResizeObserver(fit).observe(stage); fit();

  /* ---- barra de secciones ---- */
  var nav = $("#sections");
  SECTIONS.forEach(function (s, i) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", "Ir a " + s.label);
    b.style.flex = String(s.to - s.from + 1);
    b.innerHTML = '<span class="bar"><i></i></span><span class="lbl tb">' + s.label + "</span>";
    b.addEventListener("click", function (e) { e.stopPropagation(); go(s.from); });
    nav.appendChild(b);
  });
  function paintNav() {
    Array.prototype.forEach.call(nav.children, function (b, i) {
      var s = SECTIONS[i], n = s.to - s.from + 1;
      var done = Math.max(0, Math.min(1, (index - s.from + 1) / n));
      b.querySelector("i").style.width = done * 100 + "%";
      b.classList.toggle("act", index >= s.from && index <= s.to);
    });
  }

  /* ---- navegación ---- */
  function show(i) {
    slides.forEach(function (s, k) { s.classList.toggle("on", k === i); });
    var bg = slides[i].dataset.bg;
    deck.style.backgroundColor = bg;
    $("#rotate").classList.toggle("dk", bg === "#101010");
    index = i; paintNav(); onSlide(i); if (typeof syncSlideVideo === "function") syncSlideVideo();
    if (location.hash !== "#" + (i + 1)) history.replaceState(null, "", "#" + (i + 1));
  }
  function go(i) {
    i = Math.max(0, Math.min(TOTAL - 1, i));
    if (i === index) return;
    show(i);
  }
  function next() { go(index + 1); }
  function prev() { go(index - 1); }

  /* ---- vista general ---- */
  var ov = $("#overview"), grid = $("#ov-grid"), thumbsBuilt = false;
  function buildOverview() {
    if (thumbsBuilt) return; thumbsBuilt = true;
    slides.forEach(function (s, i) {
      var it = document.createElement("button");
      it.type = "button"; it.className = "ov-item"; it.setAttribute("data-i", i);
      var th = document.createElement("div"); th.className = "ov-thumb";
      var c = s.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll("video"), function (v) { v.removeAttribute("autoplay"); v.removeAttribute("src"); v.remove(); }); c.classList.add("static"); c.classList.remove("on"); th.appendChild(c);
      it.appendChild(th);
      var m = document.createElement("div"); m.className = "ov-meta";
      m.innerHTML = "<span>" + String(i + 1).padStart(2, "0") + "</span><span>" + s.dataset.title + "</span>";
      it.appendChild(m);
      it.addEventListener("click", function () { go(i); closeOv(); });
      grid.appendChild(it);
    });
  }
  function scaleThumbs() {
    Array.prototype.forEach.call(grid.querySelectorAll(".ov-thumb"), function (t) {
      t.firstChild.style.transform = "scale(" + (t.clientWidth / W) + ")";
    });
  }
  function openOv() {
    buildOverview(); ov.hidden = false; overviewOpen = true; scaleThumbs();
    Array.prototype.forEach.call(grid.children, function (c, i) { c.classList.toggle("cur", i === index); });
  }
  function closeOv() { ov.hidden = true; overviewOpen = false; }
  $("#open-overview").addEventListener("click", function (e) { e.stopPropagation(); openOv(); });
  $("#close-overview").addEventListener("click", closeOv);
  window.addEventListener("resize", function () { if (overviewOpen) scaleThumbs(); });

  /* ---- teclado ---- */
  window.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (viewerOpen) {
      if (k === "Escape") { closeViewer(); e.preventDefault(); }
      else if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown") { e.preventDefault(); viewStep(1); }
      else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp") { e.preventDefault(); viewStep(-1); }
      return;
    }
    if ((k === "v" || k === "V") && !overviewOpen && index === 1) { openViewer(0); return; }
    if ((k === "Enter" || k === " ") && e.target.closest && e.target.closest("button")) return;
    if (k === "g" || k === "G") { overviewOpen ? closeOv() : openOv(); return; }
    if (k === "Escape") { closeOv(); return; }
    if (k === "f" || k === "F") {
      if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
      return;
    }
    if (overviewOpen) return;
    if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].indexOf(k) > -1) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].indexOf(k) > -1) { e.preventDefault(); prev(); }
    else if (k === "Home") go(0);
    else if (k === "End") go(TOTAL - 1);
  });

  /* (la rueda ya no cambia de slide: solo click, teclado y swipe en táctil) */

  /* ---- swipe ---- */
  var t0 = null;
  deck.addEventListener("touchstart", function (e) { t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  deck.addEventListener("touchend", function (e) {
    if (!t0 || overviewOpen || viewerOpen) return;
    var dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y; t0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy)) return;
    dx < 0 ? next() : prev();
  }, { passive: true });

  /* ---- click: 30 % izquierdo retrocede, el resto avanza ---- */
  function zone(x) { return x < window.innerWidth * 0.3 ? "prev" : "next"; }
  deck.addEventListener("mousemove", function (e) { deck.style.cursor = zone(e.clientX) === "prev" ? "w-resize" : "e-resize"; });
  deck.addEventListener("click", function (e) {
    if (overviewOpen || viewerOpen || e.button !== 0 || e.target.closest("button, a, #hud, #overview, #rotate, #viewer, .mscroll")) return;
    zone(e.clientX) === "prev" ? prev() : next();
  });

  /* ---- aviso de giro en celular ---- */
  $("#rotate").hidden = false;
  $("#rotate button").addEventListener("click", function () { $("#rotate").hidden = true; });

  /* ---- hash #N ---- */
  window.addEventListener("hashchange", function () {
    var n = parseInt(location.hash.slice(1), 10);
    if (n >= 1 && n <= TOTAL) go(n - 1);
  });


  /* ================= visor de posts ================= */
  var POSTS = ["hero", "p17", "p34", "p26", "p14", "p25", "p24", "p22", "p23"];
  var vw = $("#viewer"), vimg = $("#v-img"), vthumbs = $("#v-thumbs"), vcur = 0, lastFocus = null, vbusy = false;
  function postSrc(i) { return "assets/posts/" + POSTS[i] + (i === 0 ? ".jpg" : ".jpg"); }
  function postLo(i) { return "assets/posts/" + POSTS[i] + "-lo.png"; }
  function setImg(img, i) {
    img.onerror = function () { img.onerror = null; img.src = postLo(i); };
    img.src = postSrc(i);
  }
  /* el post pinneado es un video: si assets/posts/hero.mp4 existe se reproduce, si no se muestra el still */
  var vvid = $("#v-vid"), slideVid = document.querySelector("#canvas .post-vid"), heroVideo = false;
  function setMedia(i) {
    var useVid = i === 0 && heroVideo;
    vvid.hidden = !useVid; vimg.hidden = useVid;
    if (useVid) { if (!vvid.getAttribute("src")) vvid.src = "assets/posts/hero.mp4"; vvid.currentTime = 0; var p = vvid.play(); if (p && p.catch) p.catch(function () {}); }
    else { vvid.pause(); setImg(vimg, i); }
  }
  (function probeHero() {
    var pv = document.createElement("video"); pv.muted = true; pv.preload = "auto";
    pv.addEventListener("loadeddata", function () {
      heroVideo = true;
      slideVid.src = "assets/posts/hero.mp4"; slideVid.hidden = false; syncSlideVideo();
    });
    pv.src = "assets/posts/hero.mp4";
  })();
  function syncSlideVideo() {
    if (heroVideo) {
      if (index === 1 && !viewerOpen) { var p = slideVid.play(); if (p && p.catch) p.catch(function () {}); } else slideVid.pause();
    }
    // GIF del newsletter (video): solo corre mientras se ve la slide Mail; ambos mockups sincronizados
    Array.prototype.forEach.call(document.querySelectorAll("#canvas .mail-vid"), function (v) {
      if (index === 2) { try { v.currentTime = 0; } catch (e) {} var q = v.play(); if (q && q.catch) q.catch(function () {}); } else v.pause();
    });
  }
  POSTS.forEach(function (p, i) {
    var b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Post " + (i + 1));
    var im = document.createElement("img"); im.alt = ""; im.draggable = false;
    im.onerror = function () { im.onerror = null; im.src = postLo(i); };
    im.src = postSrc(i);
    b.appendChild(im); b.addEventListener("click", function () { viewTo(i, i > vcur ? 1 : -1); });
    vthumbs.appendChild(b);
  });
  function paintViewer() {
    $("#v-count").textContent = String(vcur + 1).padStart(2, "0") + " / " + String(POSTS.length).padStart(2, "0");
    Array.prototype.forEach.call(vthumbs.children, function (b, k) { b.classList.toggle("cur", k === vcur); });
    var cur = vthumbs.children[vcur]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest", inline: "center" });
  }
  function openViewer(i) {
    lastFocus = document.activeElement; vcur = i; setMedia(i); vimg.classList.remove("out"); vvid.classList.remove("out"); paintViewer(); syncSlideVideo();
    vw.hidden = false; viewerOpen = true; document.body.dataset.viewer = "1";
    requestAnimationFrame(function () { vw.classList.add("in"); }); $("#v-close").focus({ preventScroll: true });
  }
  function closeViewer() {
    vw.classList.remove("in"); viewerOpen = false; vvid.pause(); syncSlideVideo(); delete document.body.dataset.viewer;
    setTimeout(function () { if (!viewerOpen) vw.hidden = true; }, 280);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function viewTo(i, dir) {
    i = (i + POSTS.length) % POSTS.length; if (i === vcur || vbusy) return; vbusy = true;
    [vimg, vvid].forEach(function (m) { m.classList.add("out", dir > 0 ? "l" : "r"); });
    setTimeout(function () {
      vcur = i; setMedia(i); paintViewer();
      [vimg, vvid].forEach(function (m) { m.classList.remove("l"); m.classList.add(dir > 0 ? "r" : "l"); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { [vimg, vvid].forEach(function (m) { m.classList.remove("out", "l", "r"); }); vbusy = false; }); });
    }, 200);
  }
  function viewStep(d) { viewTo(vcur + d, d); }
  Array.prototype.forEach.call(document.querySelectorAll("[data-post]"), function (b) {
    b.addEventListener("click", function (e) { e.stopPropagation(); openViewer(parseInt(b.getAttribute("data-post"), 10)); });
  });
  $("#v-close").addEventListener("click", closeViewer);
  $("#v-prev").addEventListener("click", function () { viewStep(-1); });
  $("#v-next").addEventListener("click", function () { viewStep(1); });
  vw.addEventListener("click", function (e) { if (e.target === vw || e.target.id === "v-stage") closeViewer(); });
  var vt = null;
  vw.addEventListener("touchstart", function (e) { vt = e.touches[0].clientX; }, { passive: true });
  vw.addEventListener("touchend", function (e) { if (vt === null) return; var dx = e.changedTouches[0].clientX - vt; vt = null; if (Math.abs(dx) > 50) viewStep(dx < 0 ? 1 : -1); }, { passive: true });
  vw.addEventListener("wheel", function (e) { e.stopPropagation(); }, { passive: true });

  /* ================= newsletter scrolleable (desktop y mobile en espejo) ================= */
  var scrollers = Array.prototype.map.call(document.querySelectorAll("#canvas .mscroll"), function (vp) {
    return { vp: vp, inner: vp.firstChild, y: 0, target: 0, max: 0 };
  });
  var raf = 0;
  var cues = document.querySelectorAll("#canvas .scroll");
  function markSeen(s) { s.seen = true; var e = cues[scrollers.indexOf(s)]; if (e) e.classList.add("seen"); }
  function scaleNow() { return stage.clientWidth / W; }
  function measure() {
    scrollers.forEach(function (s) { s.max = Math.max(0, s.inner.offsetHeight - s.vp.clientHeight); });
  }
  function ratioSet(s, r) {
    r = Math.max(0, Math.min(1, r));
    s.target = r * s.max;
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function ratioOf(s) { return s.max ? s.target / s.max : 0; }
  function tick() {
    raf = 0; var moving = false;
    scrollers.forEach(function (s) {
      var d = s.target - s.y;
      if (Math.abs(d) > 0.2) { s.y += d * 0.16; moving = true; } else s.y = s.target;
      s.inner.style.transform = "translate3d(0," + (-s.y).toFixed(2) + "px,0)";
    });
    scrollers.forEach(function (s, k) {
      var pr = s.max ? Math.max(0, Math.min(1, s.y / s.max)) : 0;
      if (cues[k]) cues[k].style.setProperty("--p", pr.toFixed(3));
    });
    if (moving) raf = requestAnimationFrame(tick);
  }
  scrollers.forEach(function (s) {
    var drag = null;
    function by(dy) { var m = s.max || 1; ratioSet(s, (s.target + dy) / m); markSeen(s); }
    s.vp.addEventListener("wheel", function (e) {
      if (!s.max) return;
      var atEnd = (e.deltaY > 0 && s.target >= s.max - 0.5) || (e.deltaY < 0 && s.target <= 0.5);
      e.stopPropagation(); if (atEnd) return;
      e.preventDefault(); by(e.deltaY / scaleNow());
    }, { passive: false });
    s.vp.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || !s.max) return;
      drag = { y: e.clientY, t: s.target }; s.vp.classList.add("grabbing"); s.vp.setPointerCapture(e.pointerId); e.stopPropagation();
    });
    s.vp.addEventListener("pointermove", function (e) {
      if (!drag) return; markSeen(s);
      ratioSet(s, (drag.t - (e.clientY - drag.y) / scaleNow()) / s.max);
    });
    function end(e) { if (!drag) return; drag = null; s.vp.classList.remove("grabbing"); }
    s.vp.addEventListener("pointerup", end); s.vp.addEventListener("pointercancel", end);
  });
  // imagen completa del newsletter (export de Figma); si todavía no está, se usa el recorte del PDF
  (function loadMail() {
    var probe = new Image();
    function apply(src) {
      document.querySelectorAll(".mail-img").forEach(function (im) { im.onload = function () { measure(); }; im.src = src; });
    }
    probe.onload = function () { apply("assets/mail-full.png"); };
    probe.onerror = function () { apply("assets/mail-top.png"); };
    probe.src = "assets/mail-full.png";
  })();
  window.addEventListener("resize", measure);

  /* ================= al entrar a cada slide ================= */
  var demoT = [], cued = false;
  function onSlide(i) {
    demoT.forEach(clearTimeout); demoT = [];
    // slide 2: barrido que muestra qué posts se pueden abrir
    if (i === 1 && !cued) {
      cued = true;
      var hits = Array.prototype.slice.call(document.querySelectorAll("#canvas .grid-clip .hit")).concat(document.querySelector("#canvas .hit-hero"));
      hits.forEach(function (h, k) {
        demoT.push(setTimeout(function () { h.classList.add("cue"); }, 1500 + k * 110));
        demoT.push(setTimeout(function () { h.classList.remove("cue"); }, 1500 + k * 110 + 260));
      });
    }
    // slide 3: el newsletter se desliza solo para mostrar que se puede recorrer
    if (i === 2) {
      measure(); scrollers.forEach(function (s) { s.target = 0; });
      scrollers.forEach(function (s) {
        demoT.push(setTimeout(function () { if (!s.seen) ratioSet(s, 0.16); }, 2200));
        demoT.push(setTimeout(function () { if (!s.seen) ratioSet(s, 0); }, 3900));
      });
    }
  }

  /* ---- arranque: esperar tipografías para animar ---- */
  var start = parseInt(location.hash.slice(1), 10);
  var loads = ['400 20px "HN"', '700 20px "HN"', '400 20px "Founders Grotesk"'].map(function (f) { return document.fonts.load(f).catch(function () {}); });
  Promise.race([Promise.all(loads), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
    show(start >= 1 && start <= TOTAL ? start - 1 : 0);
  });
})();
