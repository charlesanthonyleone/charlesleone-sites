/* Gingerbread workshop: hero art layout, window snow, and a light seasonal particle layer.
   Season comes from SITE_CONFIG.season in js/config.js: winter (Christmas, default), spring, summer, fall. */
(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {}, season = cfg.season || 'winter';
  var root = document.documentElement; root.setAttribute('data-season', season);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var art = document.querySelector('.gb-art'), plane = art && art.querySelector('.gb-plane');
  function layout() {
    if (!art) return;
    var r = art.getBoundingClientRect(), W = r.width, H = r.height, s = Math.max(W / 1280, H / 720), ox, oy;
    if (window.innerWidth > 900) { ox = 0; oy = -(720 * s - H) * .72; }
    else { ox = Math.min(0, Math.max(W - 1280 * s, W / 2 - 660 * s)); oy = -(720 * s - H) * .6; }
    plane.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + s + ')';
    art.classList.add('ready');
  }
  if (art) { layout(); addEventListener('resize', layout); addEventListener('load', layout); }

  /* ---- particles ---- */
  var PAL = {
    winter: { rgb: '255,255,255', n: 64, vy: [22, 62], drift: 14 },
    spring: { rgb: '255,190,205', n: 34, vy: [18, 40], drift: 30 },
    summer: { rgb: '255,236,140', n: 30, vy: [-12, 12], drift: 16, glow: true },
    fall:   { rgb: '235,150,70', n: 34, vy: [24, 52], drift: 36 }
  };
  var P = PAL[season] || PAL.winter;
  function sprite(rgb, soft) {
    var c = document.createElement('canvas'); c.width = c.height = 32; var g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(soft ? .15 : .45, 'rgba(' + rgb + ',' + (soft ? .55 : .9) + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c;
  }
  var spr = sprite(P.rgb, P.glow);
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var cv, cx, W = 0, H = 0, dpr = 1, flakes = [];
  function newFlake(any) {
    var z = Math.random();
    return { x: rnd(0, W), y: any ? rnd(0, H) : rnd(-20, -4), z: z, r: 1.6 + z * z * 5.2, v: rnd(P.vy[0], P.vy[1]) * (.5 + z * .8), p: rnd(0, 6.28), a: .3 + z * .45 };
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(P.n * (W < 700 ? .55 : 1)); flakes = []; for (var i = 0; i < n; i++) flakes.push(newFlake(true));
  }
  /* window snow (inside the painted window, drawn in art space) */
  var wc = document.querySelector('.gb-win'), wx = wc && wc.getContext('2d'), wf = [], stars = [], heroVis = true;
  if (wc) {
    for (var i = 0; i < 70; i++) wf.push({ x: rnd(0, 560), y: rnd(0, 620), r: rnd(.8, 3.2), v: rnd(30, 95), p: rnd(0, 6.28) });
    for (i = 0; i < 26; i++) stars.push({ x: rnd(30, 530), y: rnd(10, 300), r: rnd(.6, 1.6), p: rnd(0, 6.28), s: rnd(.8, 2.4) });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { heroVis = e[0].isIntersecting; }).observe(art);
  }
  var last = 0, running = false;
  function frame(ms) {
    if (!running) return;
    var dt = Math.min(.05, (ms - last) / 1000); last = ms; var t = ms / 1000;
    cx.clearRect(0, 0, W, H);
    var wind = Math.sin(t * .18) * P.drift * .6 + P.drift * .5;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i]; f.y += f.v * dt; f.p += dt * (.8 + f.z); f.x += (wind * (.3 + f.z) + Math.sin(f.p) * 12) * dt;
      if (f.y > H + 14 || f.x > W + 20 || f.x < -20) { flakes[i] = newFlake(false); if (Math.random() < .5) flakes[i].x = rnd(0, W); continue; }
      var a = f.a; if (P.glow) a *= .5 + .5 * Math.sin(f.p * 2.4);
      cx.globalAlpha = a; cx.drawImage(spr, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    cx.globalAlpha = 1;
    if (wx && heroVis) {
      wx.clearRect(0, 0, 560, 620); wx.fillStyle = '#fff';
      for (i = 0; i < stars.length; i++) { var s = stars[i]; wx.globalAlpha = .25 + .55 * (.5 + .5 * Math.sin(t * s.s + s.p)); wx.beginPath(); wx.arc(s.x, s.y, s.r, 0, 6.283); wx.fill(); }
      for (i = 0; i < wf.length; i++) { var q = wf[i]; q.y += q.v * dt; q.p += dt; q.x += (Math.sin(q.p) * 10 - 14) * dt; if (q.y > 630) { q.y = -6; q.x = rnd(0, 580); } if (q.x < -6) q.x = 566;
        wx.globalAlpha = .55 + q.r / 8; wx.drawImage(spr, q.x - q.r * 1.6, q.y - q.r * 1.6, q.r * 3.2, q.r * 3.2); }
      wx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  function start() { if (running || reduce) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function stop() { running = false; }
  function init() {
    cv = document.createElement('canvas'); cv.className = 'xm-snow'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    cx = cv.getContext('2d'); size();
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 200); });
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
