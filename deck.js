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
  var index = -1, overviewOpen = false;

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
    index = i; paintNav();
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
      var c = s.cloneNode(true); c.classList.add("static"); c.classList.remove("on"); th.appendChild(c);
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

  /* ---- rueda: un gesto = un paso ---- */
  var locked = false;
  window.addEventListener("wheel", function (e) {
    if (overviewOpen || locked) return;
    var d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(d) < 28) return;
    locked = true; d > 0 ? next() : prev();
    setTimeout(function () { locked = false; }, 900);
  }, { passive: true });

  /* ---- swipe ---- */
  var t0 = null;
  deck.addEventListener("touchstart", function (e) { t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  deck.addEventListener("touchend", function (e) {
    if (!t0 || overviewOpen) return;
    var dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y; t0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy)) return;
    dx < 0 ? next() : prev();
  }, { passive: true });

  /* ---- click: 30 % izquierdo retrocede, el resto avanza ---- */
  function zone(x) { return x < window.innerWidth * 0.3 ? "prev" : "next"; }
  deck.addEventListener("mousemove", function (e) { deck.style.cursor = zone(e.clientX) === "prev" ? "w-resize" : "e-resize"; });
  deck.addEventListener("click", function (e) {
    if (overviewOpen || e.button !== 0 || e.target.closest("button, a, #hud, #overview, #rotate")) return;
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

  /* ---- arranque: esperar tipografías para animar ---- */
  var start = parseInt(location.hash.slice(1), 10);
  var loads = ['400 20px "HN"', '700 20px "HN"', '400 20px "Founders Grotesk"'].map(function (f) { return document.fonts.load(f).catch(function () {}); });
  Promise.race([Promise.all(loads), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
    show(start >= 1 && start <= TOTAL ? start - 1 : 0);
  });
})();
