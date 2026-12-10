/* v5 motion: hero device tilts flat as you scroll and cycles through real sites; showcases drift and tilt to the pointer. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* hero cycle */
  var stage = $('#h5stage');
  if (stage) {
    var vids = $$('.h5-bw video'), imgs = $$('.h5-ph img'), tabs = $$('.h5-tabs button'), host = $('.h5-host'), live = $('.h5-live');
    var cur = 0, timer = 0, vis = true, DUR = 6500;
    tabs.forEach(function (b) { b.style.setProperty('--dur', DUR + 'ms'); });
    var mob = function () { return innerWidth <= 900; };
    function srcOf(v) { return (mob() && v.dataset.srcSm) || v.dataset.src; }
    function show(i, user) {
      var prev = cur; cur = i; var v = vids[i], tok = (show._k = (show._k || 0) + 1);
      if (v && !v.getAttribute('src')) vshare(v, srcOf(v));
      /* swap only once the incoming clip has a frame, so the URL pill and the picture always change together */
      var go = function () { if (tok !== show._k) return; swap(i, prev); };
      if (!v || v.readyState >= 2 || reduce) go();
      else { var done = false, once = function () { if (!done) { done = true; go(); } }; v.addEventListener('loadeddata', once, { once: true }); setTimeout(once, 2500); }
      tabs.forEach(function (b, k) { b.classList.remove('on'); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      void (tabs[i] && tabs[i].offsetWidth); if (tabs[i]) tabs[i].classList.add('on');
      schedule();
    }
    function swap(i, prev) {
      vids.forEach(function (v, k) {
        var on = k === i; v.classList.toggle('on', on); v.classList.toggle('out', k === prev && !on);
        if (on) { if (!reduce && vis) { try { v.currentTime = 0; } catch (e) {} v.play().catch(function () {}); } }
        else if (k !== prev) v.pause();
      });
      clearTimeout(show._t); show._t = setTimeout(function () { vids.forEach(function (v, k) { if (k !== cur) { v.pause(); v.classList.remove('out'); } }); imgs.forEach(function (m) { m.classList.remove('out'); }); }, 1100);
      imgs.forEach(function (m, k) { m.classList.toggle('on', k === i); m.classList.toggle('out', k === prev && k !== i); });
      /* the address changes as the incoming page crosses the middle of the frame */
      clearTimeout(swap._h); swap._h = setTimeout(function () { if (host) host.textContent = tabs[i].dataset.host; if (live) live.href = tabs[i].dataset.url; }, i === prev ? 0 : 480);
      /* warm the next clip only once this one is playing, so the first screen loads one video */
      var nx = vids[(i + 1) % vids.length]; if (nx && !reduce) setTimeout(function () { if (!nx.getAttribute('src')) { nx.preload = 'auto'; vshare(nx, srcOf(nx)); } }, 3500);
    }
    function schedule() { clearTimeout(timer); if (!reduce && vis) timer = setTimeout(function () { show((cur + 1) % tabs.length); }, DUR); }
    tabs.forEach(function (b, k) { b.addEventListener('click', function () { show(k, true); }); });
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) { show(cur); } else { clearTimeout(timer); vids.forEach(function (v) { v.pause(); }); } }).observe(stage);
    if (reduce) tabs.forEach(function (b) { b.style.setProperty('--dur', '0s'); });
  }

  /* the drawn skyline fills the free space under the hero copy on wide screens, never under the text */
  var sky = $('.h5-sky'), hero = $('.h5'), acts = $('.h5-acts');
  function fitSky() { if (!sky || !hero || !acts) return; if (innerWidth <= 1100) { sky.style.width = ''; sky.style.visibility = ''; return; }
    var hb = hero.getBoundingClientRect(), ab = acts.getBoundingClientRect(), avail = hb.bottom - 8 - ab.bottom - 36, w = Math.min(470, innerWidth * .29, avail * 700 / 300);
    sky.style.width = Math.max(0, w) + 'px'; sky.style.visibility = w < 200 ? 'hidden' : ''; }
  fitSky(); addEventListener('resize', fitSky); addEventListener('load', fitSky);
  if (reduce) return;
  var rig = $('.h5-rig'), scs = $$('.sc-rig'), ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function update() {
    ticking = false; var H = innerHeight, mob = innerWidth <= 900;
    if (rig) { if (innerWidth > 1100) { var q = clamp(scrollY / (H * .55), 0, 1), f = 1 - Math.pow(1 - q, 2);
        rig.style.setProperty('--hry', (-13 * (1 - f)).toFixed(2) + 'deg'); rig.style.setProperty('--hrx', (5 * (1 - f)).toFixed(2) + 'deg'); rig.style.setProperty('--sc', (.96 + .04 * f).toFixed(4)); }
      else { var r = stage.getBoundingClientRect(), p = clamp(1 - (r.top - H * .18) / (H * .7), 0, 1), e = 1 - Math.pow(1 - p, 2);
        rig.style.setProperty('--rx', ((mob ? 14 : 22) * (1 - e)).toFixed(2) + 'deg'); rig.style.setProperty('--sc', (.93 + .07 * e).toFixed(4)); } }
    scs.forEach(function (el) { var b = el.parentNode.getBoundingClientRect(); if (b.bottom < -100 || b.top > H + 100) return;
      var c = (b.top + b.height / 2 - H / 2) / H; el.style.setProperty('--py', (c * (mob ? -30 : -70)).toFixed(1) + 'px'); });
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); update();
  /* pointer tilt on showcases (fine pointers only) */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) scs.forEach(function (el) {
    var st = el.parentNode, flip = st.closest('.flip'), by = flip ? 9 : -9;
    st.addEventListener('pointermove', function (ev) { var b = st.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width - .5, y = (ev.clientY - b.top) / b.height - .5;
      el.style.setProperty('--ry', (by * .4 + x * 10).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg'); el.style.setProperty('--gx', ((1 - (x + .5)) * 100).toFixed(0) + '%'); });
    st.addEventListener('pointerleave', function () { el.style.removeProperty('--ry'); el.style.removeProperty('--rx'); el.style.setProperty('--gx', '100%'); });
  });
})();
