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
    function show(i, user) {
      cur = i;
      vids.forEach(function (v, k) { var on = k === i; v.classList.toggle('on', on); if (on) { if (!v.src) v.src = v.dataset.src; if (!reduce && vis) { try { v.currentTime = 0; } catch (e) {} v.play().catch(function () {}); } } else v.pause(); });
      imgs.forEach(function (m, k) { m.classList.toggle('on', k === i); });
      tabs.forEach(function (b, k) { b.classList.remove('on'); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      void (tabs[i] && tabs[i].offsetWidth); if (tabs[i]) tabs[i].classList.add('on');
      if (host) host.textContent = tabs[i].dataset.host; if (live) live.href = tabs[i].dataset.url;
      schedule();
    }
    function schedule() { clearTimeout(timer); if (!reduce && vis) timer = setTimeout(function () { show((cur + 1) % tabs.length); }, DUR); }
    tabs.forEach(function (b, k) { b.addEventListener('click', function () { show(k, true); }); });
    new IntersectionObserver(function (e) { vis = e[0].isIntersecting; if (vis) { show(cur); } else { clearTimeout(timer); vids.forEach(function (v) { v.pause(); }); } }).observe(stage);
    if (reduce) tabs.forEach(function (b) { b.style.setProperty('--dur', '0s'); });
  }

  if (reduce) return;
  var rig = $('.h5-rig'), scs = $$('.sc-rig'), ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  function update() {
    ticking = false; var H = innerHeight, mob = innerWidth <= 900;
    if (rig) { var r = stage.getBoundingClientRect(), p = clamp(1 - (r.top - H * .18) / (H * .7), 0, 1), e = 1 - Math.pow(1 - p, 2);
      rig.style.setProperty('--rx', ((mob ? 14 : 22) * (1 - e)).toFixed(2) + 'deg'); rig.style.setProperty('--sc', (.93 + .07 * e).toFixed(4)); }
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
