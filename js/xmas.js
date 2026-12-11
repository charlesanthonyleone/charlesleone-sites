/* Seasonal layer. SITE_CONFIG.season in js/config.js: 'winter' (Christmas night), 'spring', 'summer', 'fall'.
   Winter = a midnight-blue starfield (star sprites + twinkle ported from IntelOasis / RecordOfLaw / Leone Library's OasisGL sky),
   layered snowfall, big multicolour C9 string lights, and a snowy painted downtown (img/winter-town*.webp).
   Styling lives in css/v12.css; this file only builds the moving parts. */
(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {}, season = cfg.season || 'winter';
  var root = document.documentElement;
  root.setAttribute('data-season', season);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var me = document.currentScript || document.querySelector('script[src*="xmas.js"]');
  var JS_DIR = me && me.src ? me.src.replace(/[^\/]*$/, '') : 'js/';
  var IMG = JS_DIR.replace(/js\/$/, 'img/');

  function whenLoaded(f) { if (root.classList.contains('loaded')) return f(); var mo = new MutationObserver(function () { if (root.classList.contains('loaded')) { mo.disconnect(); f(); } }); mo.observe(root, { attributes: true, attributeFilter: ['class'] }); }

  /* ---------- string lights: classic C9 bulbs (red, green, blue, amber, warm white) on a drooping wire ---------- */
  var KINDS = ['r', 'g', 'b', 'a', 'w'];
  function lights() {
    if (season !== 'winter') return;
    Array.prototype.forEach.call(document.querySelectorAll('.lights'), function (box) {
      var rule = box.classList.contains('rule-lights');
      function build() {
        var W = box.clientWidth, mob = W < 700;
        if (!W) return;
        var gap = rule ? (mob ? 34 : 44) : (mob ? 40 : 56);                  // px between bulbs
        var swags = Math.max(2, +(box.dataset.swags || Math.round(W / (rule ? 300 : (mob ? 200 : 330)))));
        var sag = rule ? (mob ? 11 : 16) : (mob ? 17 : 25), top = 5;
        var seg = W / swags, per = Math.max(3, Math.round(seg / gap)), d = '', html = '', n = 0;
        for (var s = 0; s < swags; s++) {
          var x0 = s * seg;
          for (var q = 0; q <= 24; q++) { var u0 = q / 24; d += (s === 0 && q === 0 ? 'M' : ' L') + (x0 + seg * u0).toFixed(1) + ' ' + (top + sag * 4 * u0 * (1 - u0) + (q % 24 ? Math.sin(u0 * 9 + s * 2.3) * .7 : 0)).toFixed(1); }
          for (var i = 0; i < per; i++) {
            var u = (i + .5) / per, x = x0 + seg * u, y = top + sag * 4 * u * (1 - u);
            var slope = sag * 4 * (1 - 2 * u) / seg, ang = Math.atan(slope) * 57.3;
            var k = KINDS[(n * 2 + (n % 3 === 0 ? 1 : 0) + s) % 5]; n++;   // interleaved so no two neighbours match
            html += '<b class="k-' + k + '" style="left:' + x.toFixed(1) + 'px;top:' + (y - 1).toFixed(1) + 'px;--r:' + (ang * .35 + rnd(-4, 4)).toFixed(1) + 'deg;--on:' + (.3 + x / W * 1.2).toFixed(2) + 's;--d:' + (-rnd(0, 7)).toFixed(2) + 's;--t:' + rnd(2.8, 6).toFixed(2) + 's;--sw:' + rnd(4.5, 8).toFixed(2) + 's"><i></i></b>';
          }
        }
        box.innerHTML = '<svg aria-hidden="true"><path class="w0" d="' + d + '"/><path class="w1" d="' + d + '"/></svg>' + html;
      }
      build(); var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 200); });
      if (!reduce && !rule) { box.classList.add('ignite'); whenLoaded(function () { setTimeout(function () { box.classList.remove('ignite'); }, 3200); }); }   // the string switches on left to right once, on load
    });
  }

  /* ---------- camera: a slow parallax drift from the pointer and scroll (desktop, motion allowed). Sky, far town and near town move by different amounts ---------- */
  var CAM = { mx: 0, my: 0, tx: 0, ty: 0, sy: 0, lx: 9, ly: 9, ls: -1 };
  if (!reduce && window.matchMedia && matchMedia('(min-width: 901px) and (pointer: fine)').matches) {
    addEventListener('pointermove', function (e) { CAM.tx = e.clientX / innerWidth * 2 - 1; CAM.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    document.addEventListener('pointerleave', function () { CAM.tx = CAM.ty = 0; });
  }
  function camStep(dt) {
    var k = 1 - Math.exp(-dt * 2.2); CAM.mx += (CAM.tx - CAM.mx) * k; CAM.my += (CAM.ty - CAM.my) * k;
    CAM.sy = Math.min(scrollY || 0, innerHeight * 1.2);
    if (Math.abs(CAM.mx - CAM.lx) < .002 && Math.abs(CAM.my - CAM.ly) < .002 && CAM.sy === CAM.ls) return;
    CAM.lx = CAM.mx; CAM.ly = CAM.my; CAM.ls = CAM.sy;
    for (var i = 0; i < liveTowns.length; i++) { var st = liveTowns[i].el.style; st.setProperty('--mx', CAM.mx.toFixed(4)); st.setProperty('--sy', CAM.sy.toFixed(1)); }
  }

  /* ---------- the painted downtown: standing at the foot of every hero, or atop the footer on pages without one.
     Static art is img/winter-town.webp (pre-rasterised from winter-town.svg so its paint filter never re-renders on scroll, zoom or DPR changes); the twinkle (tree bulbs, lamps, clock, a few windows) is drawn on a small canvas at ~20fps ---------- */
  var liveTowns = [], glowData = null;
  function glowSprites(cols) { return cols.map(function (c) { var k = document.createElement('canvas'); k.width = k.height = 48; var g = k.getContext('2d'), r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    r.addColorStop(0, c); r.addColorStop(.3, c + '66'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, 48, 48); return k; }); }
  function town() {
    if (season !== 'winter') return;
    function make(host, cls) {
      if (host.querySelector(':scope > .town')) return;
      var t = document.createElement('div'); t.className = 'town ' + cls; t.setAttribute('aria-hidden', 'true');
      t.innerHTML = '<img class="town-base" src="' + IMG + 'winter-town.webp" srcset="' + IMG + 'winter-town-1x.webp 1900w, ' + IMG + 'winter-town.webp 3800w" sizes="(max-width:900px) 500px, 100vw" alt="" width="1900" height="380" decoding="async"' + (cls === 'town-foot' || (host.classList.contains('h5') && window.matchMedia('(max-width:900px)').matches) ? ' loading="lazy"' : '') + '>' + (reduce ? '' : '<canvas class="town-live"></canvas>');
      host.insertBefore(t, host.firstChild);
      if (!reduce) { var o = { el: t, cv: t.querySelector('canvas'), on: true, w: 0, h: 0 }; liveTowns.push(o);
        if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { o.on = e[0].isIntersecting; }).observe(t); }
    }
    var heroes = document.querySelectorAll('.h5, .p-hero, .nf404');
    if (heroes.length) Array.prototype.forEach.call(heroes, function (h) { make(h, 'town-hero'); });
    else { var f = document.querySelector('.foot'); if (f) make(f, 'town-foot'); }
    if (liveTowns.length) fetch(IMG + 'winter-town-glows.json').then(function (r) { return r.json(); }).then(function (d) { glowData = d; glowData.sp = glowSprites(d.colors); }).catch(function () {});
  }
  function drawTowns(t) {
    if (!glowData) return;
    liveTowns.forEach(function (o) {
      if (!o.on || o.el.offsetParent === null && !o.el.getClientRects().length) return;
      var w = o.el.clientWidth, h = o.el.clientHeight; if (!w || !h) return;
      if (o.w !== w || o.h !== h) { o.w = w; o.h = h; o.cv.width = w; o.cv.height = h; o.c = o.cv.getContext('2d'); }
      var c = o.c, sc = Math.max(w / glowData.w, h / glowData.h), ox = (w - glowData.w * sc) / 2, oy = h - glowData.h * sc;
      c.clearRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < glowData.glows.length; i++) {
        var g = glowData.glows[i], x = g[0] * sc + ox; if (x < -40 || x > w + 40) continue;
        var u = ((t + g[4]) % g[5]) / g[5], a = .12 + .88 * Math.pow(Math.sin(u * 3.1416), 2), R = g[2] * sc * 1.25;
        c.globalAlpha = a; c.drawImage(glowData.sp[g[3]], x - R, g[1] * sc + oy - R, R * 2, R * 2);
      }
      c.globalAlpha = 1;
    });
  }

  /* ---------- night sky: glow-sprite stars with diffraction spikes on the brightest, slowly turning, multi-frequency twinkle ---------- */
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var TEMPS = ['175,200,255', '205,220,255', '240,244,255', '255,244,222', '255,214,170', '255,184,150'];
  function glowSprite(rgb) { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.1, 'rgba(' + rgb + ',.85)'); r.addColorStop(.28, 'rgba(' + rgb + ',.22)'); r.addColorStop(.55, 'rgba(' + rgb + ',.05)'); r.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = r; g.beginPath(); g.arc(32, 32, 32, 0, 6.2832); g.fill(); return c; }
  function spikeSprite() { var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    [false, true].forEach(function (vert) { var r = vert ? g.createLinearGradient(64, 0, 64, 128) : g.createLinearGradient(0, 64, 128, 64);
      r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(.5, 'rgba(220,228,255,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r;
      g.beginPath(); if (vert) g.ellipse(64, 64, .9, 64, 0, 0, 6.2832); else g.ellipse(64, 64, 64, .9, 0, 0, 6.2832); g.fill(); });
    return c; }
  function Sky() {
    var wrap = document.createElement('div'); wrap.className = 'sky-night'; wrap.setAttribute('aria-hidden', 'true');
    var cv = document.createElement('canvas'); wrap.appendChild(cv); document.body.insertBefore(wrap, document.body.firstChild);
    var cx = cv.getContext('2d'), W = 0, H = 0, stars = [], glows = TEMPS.map(glowSprite), spike = spikeSprite(), shoot = null, nextShoot = 6;
    function size() {
      W = innerWidth; H = innerHeight; var dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var rr = mulberry(7), D = Math.hypot(W, H) * 1.35, n = Math.round(Math.min(900, W * H / (W < 700 ? 1500 : 1700)));
      stars = []; for (var i = 0; i < n; i++) { var m = Math.pow(rr(), 6.5), ct = rr();
        stars.push({ r: Math.sqrt(rr()) * D, a: rr() * 6.2832, m: m, c: ct < .12 ? 0 : ct < .32 ? 1 : ct < .7 ? 2 : ct < .86 ? 3 : ct < .96 ? 4 : 5, f1: 1.5 + rr() * 3.5, f2: 4 + rr() * 6, p: rr() * 6.283 }); }
    }
    function draw(t) {
      cx.clearRect(0, 0, W, H); cx.globalCompositeOperation = 'lighter';
      var px = W * .78 - CAM.mx * 14, py = -H * .55 - CAM.my * 9 - CAM.sy * .04, rot = t * .0045;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], a = s.a + rot, x = px + Math.cos(a) * s.r, y = py + Math.sin(a) * s.r;
        if (x < -20 || x > W + 20 || y < -20 || y > H) continue;
        var ext = Math.min(1, (H - y) / (H * .3)); ext *= ext;                       // stars thin out toward the rooftops
        var sc = reduce ? .8 : Math.max(0, .62 + .38 * Math.sin(t * s.f1 + s.p) * Math.sin(t * s.f2 + s.p * 1.7) + .18 * Math.sin(t * (9 + i % 7) + s.p * 3) * s.m);
        var rad = (1.1 + s.m * 8) * (.75 + .45 * sc); cx.globalAlpha = Math.min(1, (.3 + .9 * s.m) * sc * ext * .92);
        cx.drawImage(glows[s.c], x - rad, y - rad, rad * 2, rad * 2);
        if (s.m > .42) { var L = (8 + 30 * s.m) * (.5 + .6 * sc); cx.globalAlpha = .45 * sc * ext * s.m; cx.drawImage(spike, x - L, y - L, L * 2, L * 2);
          if (s.m > .7) { cx.save(); cx.translate(x, y); cx.rotate(.785); cx.globalAlpha *= .35; cx.drawImage(spike, -L * .6, -L * .6, L * 1.2, L * 1.2); cx.restore(); } }
      }
      if (shoot && !reduce) { var k = (t - shoot.t0) / shoot.life; if (k >= 1) shoot = null; else { var hx = shoot.x + shoot.vx * (t - shoot.t0), hy = shoot.y + shoot.vy * (t - shoot.t0), g = cx.createLinearGradient(hx, hy, hx - shoot.vx * .09, hy - shoot.vy * .09);
          g.addColorStop(0, 'rgba(255,244,225,' + (.9 * (1 - k)) + ')'); g.addColorStop(1, 'rgba(255,244,225,0)'); cx.globalAlpha = 1; cx.strokeStyle = g; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(hx - shoot.vx * .09, hy - shoot.vy * .09); cx.stroke(); } }
      else if (!reduce && t > nextShoot) { var dir = Math.random() < .5 ? -1 : 1, sp = 700 + Math.random() * 500, an = .25 + Math.random() * .35; shoot = { t0: t, life: .55 + Math.random() * .4, x: W * rnd(.15, .85), y: H * rnd(.05, .4), vx: Math.cos(an) * sp * dir, vy: Math.sin(an) * sp }; nextShoot = t + 9 + Math.random() * 14; }
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    }
    size(); var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); draw(last); }, 200); });
    var last = 0, tick = 0;
    return { draw: function (t) { last = t; if ((tick++ & 1) === 0) draw(t); }, still: function () { draw(40); } };   // half-rate: twinkle needs no more
  }

  /* ---------- snow in depth: far flakes small and slow, near flakes big, fast and soft; a few drift in front of the page ---------- */
  var PAL = { winter: '244,248,255', spring: '255,196,210', summer: '255,236,150', fall: '236,152,74' };
  var rgb = PAL[season] || PAL.winter, glowy = season === 'summer';
  function sprite(soft) {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(soft, 'rgba(' + rgb + ',.85)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
  var SP = [sprite(.55), sprite(.32), sprite(.1)];                 // crisp, mid, blurred
  var LAYERS = [ // n per 1440px width, radius px, speed px/s, alpha, sprite, parallax wind
    { n: 90, r: [.7, 1.3], v: [11, 20], a: .5, s: 0, front: false, w: .4 },
    { n: 44, r: [1.5, 2.5], v: [26, 42], a: .62, s: 1, front: false, w: .8 },
    { n: 16, r: [2.8, 4.2], v: [58, 86], a: .7, s: 1, front: false, w: 1.3 },
    { n: 5, r: [5.5, 8.5], v: [105, 150], a: .36, s: 2, front: true, w: 2.2 }
  ];
  if (season === 'summer') LAYERS.forEach(function (L) { L.v = [-10, 10]; L.n = Math.round(L.n * .35); });
  function Field(cls, layers) {
    var cv = document.createElement('canvas'); cv.className = cls; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    var cx = cv.getContext('2d'), W, H, ps = [];
    function make(L, any) { return { L: L, x: rnd(0, W), y: any ? rnd(0, H) : rnd(-30, -10), r: rnd(L.r[0], L.r[1]), v: rnd(L.v[0], L.v[1]), p: rnd(0, 6.28), w: rnd(.5, 1.5) }; }
    function size() {
      var dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ps = []; layers.forEach(function (L) { var n = L.n === 0 ? 0 : Math.max(2, Math.round(L.n * W / 1440 * (W < 700 ? 1.2 : 1))); for (var i = 0; i < n; i++) ps.push(make(L, true)); });
    }
    function draw(t, dt) {
      cx.clearRect(0, 0, W, H); var wind = 8 + Math.sin(t * .13) * 10;
      for (var i = 0; i < ps.length; i++) {
        var f = ps[i], L = f.L; f.y += f.v * dt; f.p += dt * f.w; f.x += (wind * L.w * .5 + Math.sin(f.p) * 9 * f.w * (.4 + L.w * .3)) * dt;
        if (f.y > H + 20 || f.y < -40 || f.x > W + 30 || f.x < -30) { ps[i] = make(L, false); if (L.v[0] < 0) ps[i].y = rnd(0, H); continue; }
        var a = L.a; if (glowy) a *= .5 + .5 * Math.sin(f.p * 3);
        cx.globalAlpha = a; var R = f.r * 2; cx.drawImage(SP[L.s], f.x - R, f.y - R, R * 2, R * 2);
      }
      cx.globalAlpha = 1;
    }
    size(); var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 200); });
    return { draw: draw, still: function () { draw(0, 0); } };
  }
  function init() {
    lights(); town();
    var calm = root.getAttribute('data-snow') === 'calm';
    if (calm) { LAYERS[0].n = 60; LAYERS[1].n = 26; LAYERS[2].n = 7; LAYERS[3].n = 2; }
    var sky = season === 'winter' ? Sky() : null;
    var back = Field('snow-back', LAYERS.filter(function (L) { return !L.front; })), front = Field('snow-front', LAYERS.filter(function (L) { return L.front; }));
    if (reduce) { if (sky) sky.still(); back.still(); front.still(); return; }
    frame.k = -1;
    var last = performance.now(), on = true;
    function frame(ms) { if (!on) return; var dt = Math.min(.05, (ms - last) / 1000); last = ms; var t = ms / 1000; camStep(dt); if (sky) sky.draw(t); if (((t * 20) | 0) !== frame.k) { frame.k = (t * 20) | 0; drawTowns(t); } back.draw(t, dt); front.draw(t, dt); requestAnimationFrame(frame); }
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () { if (document.hidden) on = false; else if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
