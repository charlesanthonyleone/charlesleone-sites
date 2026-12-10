/* Seasonal layer. SITE_CONFIG.season in js/config.js: 'winter' (Christmas: string lights + snow), 'spring', 'summer', 'fall'. */
(function () {
  'use strict';
  var cfg = window.SITE_CONFIG || {}, season = cfg.season || 'winter';
  document.documentElement.setAttribute('data-season', season);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---- string lights: a warm strand in shallow swags, rebuilt on resize ---- */
  function lights() {
    if (season !== 'winter') return;
    Array.prototype.forEach.call(document.querySelectorAll('.lights'), function (box) {
      var rule = box.classList.contains('rule-lights');
      function build() {
        var W = box.clientWidth, mob = W < 700, swags = +(box.dataset.swags || (mob ? 2 : rule ? 3 : 4)), sag = rule ? (mob ? 12 : 18) : (mob ? 22 : 34), top = 6, per = rule ? (mob ? 7 : 11) : (mob ? 9 : 13);
        if (!W) return;
        var seg = W / swags, d = '', html = '';
        for (var s = 0; s < swags; s++) {
          var x0 = s * seg;
          // a hand-hung wire: each swag sampled as a curve with a little wobble, so it reads as drawn, not ruled
          for (var q = 0; q <= 24; q++) { var u0 = q / 24, xx = x0 + seg * u0, yy = top + sag * 4 * u0 * (1 - u0) + (q % 24 ? Math.sin(u0 * 9 + s * 2.3) * .9 : 0); d += (s === 0 && q === 0 ? 'M' : ' L') + xx.toFixed(1) + ' ' + yy.toFixed(1); }
          for (var i = 1; i < per; i++) {
            var u = i / per, x = x0 + seg * u, y = top + sag * 4 * u * (1 - u) + 1;
            var slope = sag * 4 * (1 - 2 * u) / seg, ang = Math.atan(slope) * 57.3;
            html += '<b style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;--r:' + (ang * .6 + rnd(-8, 8)).toFixed(1) + 'deg;--d:' + (-rnd(0, 6)).toFixed(2) + 's;--t:' + rnd(3, 6.5).toFixed(2) + 's"></b>';
          }
        }
        box.innerHTML = '<svg aria-hidden="true"><path d="' + d + '"/></svg>' + html;
      }
      build(); var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 200); });
    });
  }

  /* ---- particles in three depths: far and mid behind the content, a few soft near flakes in front ---- */
  var PAL = { winter: '255,255,255', spring: '255,196,210', summer: '255,236,150', fall: '236,152,74' };
  var rgb = PAL[season] || PAL.winter, glowy = season === 'summer';
  function sprite(soft) {
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(soft, 'rgba(' + rgb + ',.85)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
  var SP = [sprite(.5), sprite(.3), sprite(.08)];
  var LAYERS = [ // n per 1440px width, size px, speed px/s, alpha, sprite
    { n: 70, r: [.8, 1.6], v: [14, 26], a: .45, s: 0, front: false },
    { n: 34, r: [1.8, 3.2], v: [30, 52], a: .6, s: 1, front: false },
    { n: 4, r: [3, 4.2], v: [70, 100], a: .5, s: 1, front: true }
  ];
  if (season === 'summer') LAYERS.forEach(function (L) { L.v = [-10, 10]; L.n = Math.round(L.n * .45); });
  function Field(cls, layers) {
    var cv = document.createElement('canvas'); cv.className = cls; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    var cx = cv.getContext('2d'), W, H, ps = [];
    function make(L, any) { return { L: L, x: rnd(0, W), y: any ? rnd(0, H) : rnd(-30, -10), r: rnd(L.r[0], L.r[1]), v: rnd(L.v[0], L.v[1]), p: rnd(0, 6.28), w: rnd(.5, 1.5) }; }
    function size() {
      var dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ps = []; layers.forEach(function (L) { var n = L.n === 0 ? 0 : Math.max(2, Math.round(L.n * W / 1440 * (W < 700 ? 1.3 : 1))); for (var i = 0; i < n; i++) ps.push(make(L, true)); });
    }
    function draw(t, dt) {
      cx.clearRect(0, 0, W, H); var wind = 8 + Math.sin(t * .13) * 10;
      for (var i = 0; i < ps.length; i++) {
        var f = ps[i], L = f.L; f.y += f.v * dt; f.p += dt * f.w; f.x += (wind * (f.r / 3) * .4 + Math.sin(f.p) * 9 * f.w) * dt;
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
    lights();
    var calm = document.documentElement.getAttribute('data-snow') === 'calm';
    if (calm) { LAYERS[0].n = 40; LAYERS[1].n = 14; LAYERS[2].n = 0; }
    var back = Field('snow-back', LAYERS.filter(function (L) { return !L.front; })), front = Field('snow-front', LAYERS.filter(function (L) { return L.front; }));
    if (reduce) { back.still(); return; }
    var last = performance.now(), on = true;
    function frame(ms) { if (!on) return; var dt = Math.min(.05, (ms - last) / 1000); last = ms; back.draw(ms / 1000, dt); front.draw(ms / 1000, dt); requestAnimationFrame(frame); }
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', function () { if (document.hidden) on = false; else if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
