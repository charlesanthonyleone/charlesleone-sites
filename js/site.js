/* Charles Leone studio site — no dependencies */
(() => {
  const d = document, root = d.documentElement, W = window;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = () => innerWidth < 900;
  const $ = (s, el = d) => el.querySelector(s), $$ = (s, el = d) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const CFG = W.SITE_CONFIG || { email: '' };
  const MAIL = String(CFG.email || '').trim();
  const MAIL_OK = /^[^\s@\[\]]+@[^\s@\[\]]+\.[^\s@\[\]]+$/.test(MAIL);

  /* ---------- page curtain transitions ---------- */
  const curtain = $('.curtain');
  const lift = () => { if (!curtain) return; curtain.classList.remove('cover', 'down'); curtain.classList.add('up'); };
  if (curtain) {
    if (reduce) curtain.style.display = 'none';
    else requestAnimationFrame(() => setTimeout(lift, 80));
    W.addEventListener('pageshow', e => { if (e.persisted) lift(); });
    d.addEventListener('click', e => {
      const a = e.target.closest('a'); if (!a || reduce) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      const href = a.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin) return;
      if (u.pathname === location.pathname && u.hash) return;
      e.preventDefault();
      curtain.classList.remove('up'); curtain.classList.add('down');
      void curtain.offsetWidth;
      curtain.classList.remove('down'); curtain.classList.add('cover');
      setTimeout(() => { location.href = u.href; }, 720);
    });
  }
  const markLoaded = () => root.classList.add('loaded');
  (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(() => setTimeout(markLoaded, reduce ? 0 : 250));
  setTimeout(markLoaded, 1500);

  /* ---------- header, menu, sticky CTA ---------- */
  const bar = $('.bar');
  const STICKY_ZONES = $$('.scrub, .hero-actions, .h5-acts, .h5-stage, .sc, .seq, .p-hero .p-devices, .more, .offer, .cta-band, .foot');
  const onScroll = () => {
    bar && bar.classList.toggle('solid', scrollY > 30);
    root.classList.toggle('show-sticky', scrollY > innerHeight * .75 && !root.classList.contains('no-sticky'));
    // hide the sticky bar while an in-page CTA (hero, offer, CTA band) or the footer is on screen
    let covered = false;
    for (const z of STICKY_ZONES) { const r = z.getBoundingClientRect(); if (r.top < innerHeight - 30 && r.bottom > innerHeight * .55) { covered = true; break; } }
    root.classList.toggle('sticky-hide', covered);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const mb = $('.menu-btn'), menu = $('#menu');
  if (mb && menu) {
    const set = open => {
      root.classList.toggle('menu-open', open); mb.setAttribute('aria-expanded', open);
      mb.querySelector('.mtxt').textContent = open ? 'Close' : 'Menu';
      menu.setAttribute('aria-hidden', !open);
      d.body.style.overflow = open ? 'hidden' : '';
      if (open) setTimeout(() => { const f = menu.querySelector('a'); f && f.focus(); }, 300); else mb.focus();
    };
    mb.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) set(false); });
    menu.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) set(false); });
  }
  $$('.yr').forEach(el => el.textContent = new Date().getFullYear());

  /* ---------- reveals & count-ups ---------- */
  const countUp = el => {
    const to = +el.dataset.count, pre = el.dataset.pre || '', fmt = n => pre + Math.round(n).toLocaleString('en-US');
    if (reduce) { el.firstChild.nodeValue = fmt(to); return; }
    const t0 = performance.now(), dur = 1300;
    const step = now => { const k = clamp((now - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.firstChild.nodeValue = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    if (e.target.dataset.count) countUp(e.target);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px', threshold: .06 });
  $$('.rv,.rv-mask,.rule,.head,[data-count]').forEach(el => io.observe(el));
  /* pricing: every tier icon redraws each time its row scrolls into view */
  const tio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('draw', e.isIntersecting)), { rootMargin: '-12% 0px -12% 0px', threshold: .25 });
  $$('.tier').forEach(el => tio.observe(el));

  /* ---------- contour field (marching squares on noise) ---------- */
  const P = new Uint8Array(512); { const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + t * (b - a);
  const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z); return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
  const noise = (x, y, z) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z), A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
    return lerp(lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  };
  let scrollVel = 0, lastY = scrollY;
  addEventListener('scroll', () => { scrollVel = Math.min(40, Math.abs(scrollY - lastY)); lastY = scrollY; }, { passive: true });
  let mx = .7, my = .45;
  if (fine) addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }, { passive: true });
  function contour(canvas, o) {
    const ctx = canvas.getContext('2d'); let Wd, H, cols, rows, vals, cell, vis = true, t = Math.random() * 50, last = 0, boost = 0;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, small() ? 1.25 : 2); Wd = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Wd * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = small() ? 22 : 17; cols = Math.ceil(Wd / cell) + 1; rows = Math.ceil(H / cell) + 1; vals = new Float32Array(cols * rows);
    };
    const lv = [-.55, -.38, -.22, -.08, .06, .2, .34, .5, .66];
    const draw = () => {
      ctx.clearRect(0, 0, Wd, H); const sc = o.scale;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = i * cell, y = j * cell, dx = x / Wd - mx, dy = y / H - my;
        vals[j * cols + i] = noise(x * sc, y * sc, t) + .5 * noise(x * sc * 2.1, y * sc * 2.1, t * 1.4) + Math.exp(-(dx * dx + dy * dy) * 9) * .35;
      }
      for (let L = 0; L < lv.length; L++) {
        const th = lv[L]; ctx.beginPath();
        for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
          const a = vals[j * cols + i], b = vals[j * cols + i + 1], c = vals[(j + 1) * cols + i + 1], e = vals[(j + 1) * cols + i];
          const k = (a > th ? 8 : 0) | (b > th ? 4 : 0) | (c > th ? 2 : 0) | (e > th ? 1 : 0); if (k === 0 || k === 15) continue;
          const x = i * cell, y = j * cell, T = [x + cell * (th - a) / (b - a), y], R = [x + cell, y + cell * (th - b) / (c - b)],
            Bm = [x + cell * (th - e) / (c - e), y + cell], Lf = [x, y + cell * (th - a) / (e - a)];
          const s = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (k) { case 1: case 14: s(Lf, Bm); break; case 2: case 13: s(Bm, R); break; case 3: case 12: s(Lf, R); break;
            case 4: case 11: s(T, R); break; case 6: case 9: s(T, Bm); break; case 7: case 8: s(Lf, T); break;
            case 5: s(Lf, T); s(Bm, R); break; case 10: s(T, R); s(Lf, Bm); break; }
        }
        const hi = L === 4; ctx.strokeStyle = hi ? o.hi : o.color; ctx.lineWidth = hi ? 1.2 : .8; ctx.stroke();
      }
    };
    const loop = now => {
      if (!vis) { cRunning = false; return; } // stop scheduling while off screen; the observer restarts it
      if (now - last > (small() ? 50 : 33)) { boost = Math.max(boost * .9, scrollVel * .0009); scrollVel *= .85; t += o.speed + boost; draw(); last = now; }
      requestAnimationFrame(loop);
    };
    let cRunning = false;
    const cStart = () => { if (!cRunning && !reduce) { cRunning = true; requestAnimationFrame(loop); } };
    size(); addEventListener('resize', () => { size(); draw(); });
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) cStart(); }).observe(canvas);
    draw(); cStart();
  }
  $$('canvas.field').forEach(c => contour(c, { scale: .0022, speed: .003, color: 'rgba(216,178,106,.15)', hi: 'rgba(216,178,106,.42)' }));
  $$('.river path').forEach(p => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));

  /* ---------- particles: stars / snow / neon ---------- */
  function particles(canvas, mode) {
    const ctx = canvas.getContext('2d'); let Wd, H, ps = [], vis = false;
    const N = { stars: 140, snow: 120, neon: 70 }[mode] * (small() ? .5 : 1);
    const cols = ['#3be37f', '#f5c542', '#c46bff', '#ff5ca8', '#5cc8ff'];
    const make = init => ({ x: Math.random() * Wd, y: init ? Math.random() * H : (mode === 'snow' ? -10 : Math.random() * H),
      r: mode === 'stars' ? Math.random() * 1.3 + .2 : mode === 'snow' ? Math.random() * 2.4 + .6 : Math.random() * 1.8 + .6,
      v: mode === 'snow' ? Math.random() * .6 + .3 : Math.random() * .15 + .03, a: Math.random() * 6.28, c: cols[(Math.random() * cols.length) | 0] });
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, 2); Wd = canvas.clientWidth; H = canvas.clientHeight; canvas.width = Wd * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ps = Array.from({ length: N }, () => make(true)); };
    const frame = () => {
      ctx.clearRect(0, 0, Wd, H);
      for (const p of ps) {
        p.a += .02;
        if (mode === 'snow') { p.y += p.v; p.x += Math.sin(p.a) * .4; if (p.y > H + 10) Object.assign(p, make(false)); ctx.fillStyle = 'rgba(255,255,255,.8)'; }
        else if (mode === 'stars') { p.x -= p.v; if (p.x < -2) p.x = Wd + 2; ctx.fillStyle = `rgba(230,228,255,${.35 + .45 * Math.sin(p.a)})`; }
        else { p.y -= p.v * 2; if (p.y < -4) p.y = H + 4; ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      ctx.shadowBlur = 0;
    };
    const loop = () => { if (!vis) { pRunning = false; return; } frame(); requestAnimationFrame(loop); };
    let pRunning = false;
    const pStart = () => { if (!pRunning && !reduce) { pRunning = true; requestAnimationFrame(loop); } };
    size(); addEventListener('resize', size);
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) pStart(); }).observe(canvas);
    frame(); pStart();
  }
  $$('canvas[data-particles]').forEach(c => particles(c, c.dataset.particles));

  /* ---------- lazy videos: play only when visible ---------- */
  // load a clip once its section is within about a screen; small screens get the small encode; play only while visible
  const pickSrc = v => (innerWidth >= 1100 && v.dataset.srcLg) || (innerWidth <= 900 && v.dataset.srcSm) || v.dataset.src;
  const vload = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const v = e.target; if (!v.getAttribute('src') && v.dataset.src) { v.preload = 'auto'; vshare(v, pickSrc(v)); } vload.unobserve(v); } }), { rootMargin: '100% 0px 100% 0px' });
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.getAttribute('src') && v.dataset.src) vshare(v, pickSrc(v)); if (!reduce) v.play().catch(() => {}); }
    else v.pause();
  }), { threshold: .2 });
  const startLazy = () => $$('video[data-lazy]').forEach(v => vload.observe(v));
  if (d.readyState === 'complete') setTimeout(startLazy, 600); else addEventListener('load', () => setTimeout(startLazy, 600));
  $$('video[data-lazy]').forEach(v => vio.observe(v));

  /* ---------- hero: cycling stage ---------- */
  const stage = $('#stage');
  if (stage) {
    const cards = $$('.card', stage), dots = $$('.hero-dots button'); let front = 0, timer, heroVis = true;
    const DUR = 6000;
    const place = () => {
      cards.forEach((c, i) => {
        const pos = (i - front + cards.length) % cards.length; c.dataset.pos = pos;
        const v = $('video', c);
        if (v) { if (pos === 0 && heroVis && !reduce) { if (!v.getAttribute('src')) vshare(v, v.dataset.src); v.currentTime = 0; v.play().catch(() => {}); } else v.pause(); }
      });
      dots.forEach((b, i) => { b.classList.toggle('on', i === front); b.setAttribute('aria-pressed', i === front); });
    };
    const next = () => { front = (front + 1) % cards.length; place(); };
    const run = () => { clearInterval(timer); if (!reduce && heroVis) timer = setInterval(next, DUR); };
    dots.forEach((b, i) => b.addEventListener('click', () => { front = i; place(); run(); }));
    stage.style.setProperty('--dur', DUR + 'ms'); dots.forEach(b => b.style.setProperty('--dur', DUR + 'ms'));
    new IntersectionObserver(es => { heroVis = es[0].isIntersecting; place(); run(); }).observe(stage);
    d.addEventListener('visibilitychange', () => { if (d.hidden) clearInterval(timer); else run(); });
    place(); run();
    if (!reduce) {
      let rx = 0, ry = 0, tx = 0, ty = 0, running = false;
      const tick = () => { rx += (tx - rx) * .07; ry += (ty - ry) * .07; stage.style.transform = (small() ? 'rotate(-4deg) ' : 'translateY(-46%) ') + `rotateY(${rx * 7}deg) rotateX(${-ry * 5}deg)`;
        if (Math.abs(tx - rx) + Math.abs(ty - ry) > .001 && heroVis) requestAnimationFrame(tick); else running = false; };
      const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
      if (fine) addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; kick(); }, { passive: true });
      W.addEventListener('cl-gyro', e => { tx = e.detail.x; ty = e.detail.y; kick(); });
    }
  }

  /* ---------- staged worlds: scroll-driven depth ---------- */
  const worlds = $$('[data-world]');
  const skyl = $$('.skyline path:not(.fillp)'); skyl.forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = reduce ? 0 : L; p._L = L; });
  const bp = $$('.blueprint [data-draw]'); bp.forEach(p => { const L = p.getTotalLength ? p.getTotalLength() : 1000; p.style.strokeDasharray = L; p.style.strokeDashoffset = reduce ? 0 : L; p._L = L; });
  const prog = el => { const r = el.getBoundingClientRect(); return clamp((innerHeight - r.top) / (r.height + innerHeight)); };
  const worldFrame = () => {
    for (const w of worlds) {
      const r = w.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      const p = prog(w), c = p - .5; // -0.5..0.5
      const bg = $('.world-bg', w), sc = $('.screen', w), ph = $('.phone', w), cp = $('.copy', w);
      if (bg) bg.style.transform = `translate3d(0,${c * -80}px,0) scale(${1.06 - Math.abs(c) * .06})`;
      if (!small()) {
        if (sc) sc.style.setProperty('--depth', `${(1 - Math.abs(c) * 1.4).toFixed(3)}`), sc.style.translate = `0 ${c * 60}px`, sc.style.scale = `${(1 - Math.max(0, c) * .12).toFixed(3)}`;
        if (ph) ph.style.translate = `0 ${c * -170}px`;
        if (cp) cp.style.translate = `${c * -50}px 0`;
      } else if (ph) ph.style.translate = `0 ${c * -60}px`;
      $$('.skyline path:not(.fillp)', w).forEach(s => s.style.strokeDashoffset = s._L * (1 - clamp(p * 2.2 - .2)));
    }
    const bg2 = $('.bigger'); if (bg2 && bp.length) { const p = clamp(prog(bg2) * 1.7 - .1); bp.forEach((s, i) => s.style.strokeDashoffset = s._L * (1 - clamp(p * 1.3 - i * .015))); }
  };
  if (!reduce && (worlds.length || bp.length)) { let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { worldFrame(); q = false; }); } }, { passive: true }); worldFrame(); addEventListener('resize', worldFrame); }

  /* ---------- screens: pointer light + tilt ---------- */
  $$('.screen').forEach(s => {
    if (!fine || reduce) return;
    s.addEventListener('pointermove', e => {
      const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      s.style.setProperty('--mx', x * 100 + '%'); s.style.setProperty('--my', y * 100 + '%');
      s.style.rotate = `${(y - .5) * -1} ${(x - .5)} 0 ${Math.hypot(x - .5, y - .5) * 9}deg`;
      $('.screen-in', s).style.boxShadow = `${(.5 - x) * 60}px ${50 + (.5 - y) * 40}px 120px -30px rgba(0,0,0,.95),0 0 0 1px rgba(255,255,255,.12)`;
    });
    s.addEventListener('pointerleave', () => { s.style.rotate = ''; $('.screen-in', s).style.boxShadow = ''; });
  });

  /* ---------- gyro depth on touch (permission behind a tap on iOS) ---------- */
  if (!fine && !reduce && 'DeviceOrientationEvent' in W) {
    const start = () => {
      addEventListener('deviceorientation', e => {
        if (e.gamma == null) return; const x = clamp(e.gamma / 30, -1, 1) * .5, y = clamp((e.beta - 45) / 30, -1, 1) * .5;
        W.dispatchEvent(new CustomEvent('cl-gyro', { detail: { x, y } }));
        $$('.screen').forEach(s => { s.style.rotate = `${-y} ${x} 0 ${Math.hypot(x, y) * 8}deg`; });
      });
    };
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      d.addEventListener('touchend', function once() { d.removeEventListener('touchend', once); DeviceOrientationEvent.requestPermission().then(r => r === 'granted' && start()).catch(() => {}); });
    } else start();
  }

  /* ---------- work index: floating preview follows cursor ---------- */
  const fl = $('.float');
  if (fl && fine) {
    const vids = $$('video', fl); let fx = 0, fy = 0, cx = 0, cy = 0, on = false;
    $$('.windex a').forEach(a => {
      a.addEventListener('pointerenter', () => { on = true; fl.classList.add('on'); startFollow(); const hh = $('.fl-host', fl); if (hh) hh.textContent = a.dataset.host || ''; vids.forEach(v => { const m = v.dataset.key === a.dataset.key; v.classList.toggle('on', m); if (m) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }); });
      a.addEventListener('pointerleave', () => { on = false; fl.classList.remove('on'); });
    });
    addEventListener('pointermove', e => { fx = e.clientX; fy = e.clientY; if (on) startFollow(); }, { passive: true });
    // park the preview on the right side of the screen, level with the cursor, so it never covers the project name
    const follow = () => {
      const w = fl.offsetWidth, h = fl.offsetHeight;
      const tx = innerWidth - w - Math.max(40, innerWidth * .05), ty = clamp(fy - h / 2, 90, innerHeight - h - 30);
      cx += (tx - cx) * .12; cy += (ty - cy) * .12;
      fl.style.left = cx + 'px'; fl.style.top = cy + 'px';
      if (on || Math.abs(tx - cx) + Math.abs(ty - cy) > .5) requestAnimationFrame(follow); else floatRunning = false;
    };
    let floatRunning = false;
    const startFollow = () => { if (!floatRunning && !reduce) { floatRunning = true; requestAnimationFrame(follow); } };
    startFollow();
  }

  /* ---------- how it works: scroll-scrubbed build ---------- */
  const scrub = $('.scrub');
  if (scrub) {
    const stps = $$('.stp', scrub), bars = $$('.progress i', scrub), dev = $('.device', scrub), url = $('.url', scrub), urlT = $('.url-t', scrub), covers = $$('.cover', scrub);
    const N = stps.length, slices = $$('.sl', scrub);
    const apply = p => {
      const seg = p * N, idx = Math.min(N - 1, Math.floor(seg)), f = seg - idx;
      stps.forEach((s, i) => s.classList.toggle('on', reduce ? true : i === idx));
      bars.forEach((b, i) => b.style.setProperty('--f', clamp(seg - i)));
      // 0: email arrives  1: mock-up assembles  2: watermark sweeps  3: watermark lifts, live
      dev.style.setProperty('--mc', idx === 0 ? 0 : clamp((seg - 1) * 3));
      // step 2: the bakery assembles section by section (nav + hero, promo strip, today's bake, hours & visit, footer)
      const build = idx === 0 ? 0 : clamp(seg - 1);
      const stops = [0, .356, .396, .728, .954, 1];
      let built = 1;
      if (build < 1) { const k = build * (stops.length - 1), j = Math.floor(k), f = k - j; built = stops[j] + (stops[j + 1] - stops[j]) * (f < .72 ? f / .72 : 1); }
      dev.style.setProperty('--built', built.toFixed(4));
      slices.forEach((el, i) => el.style.setProperty('--o', reduce ? 1 : clamp((build - i / slices.length) * slices.length / .75).toFixed(3)));
      const pg = clamp((seg - 1.25) / 1.75);
      dev.style.setProperty('--scroll', (pg * 100).toFixed(2));
      dev.style.setProperty('--built', (built + (1 - built) * pg).toFixed(4));
      dev.style.setProperty('--wm', clamp((seg - 2) * 1.6));
      dev.style.setProperty('--wmb', seg > 2.3 && seg < 3.2 ? 1 : 0);
      dev.style.setProperty('--wmo', 1 - clamp((seg - 3.1) * 3));
      const live = seg > 3.35; url.classList.toggle('live', live);
      urlT.textContent = live ? 'yourbakery.com' : (seg > 1 ? 'Private preview link' : 'New message');
      dev.style.setProperty('--ls', live ? 1 : 0);
      const ex = 0, pull = 0; dev.style.setProperty('--exit', ex); scrub.style.setProperty('--exit', ex); scrub.style.setProperty('--pull', pull);
    };
    if (reduce) apply(.999);
    else { const f = () => { const r = scrub.getBoundingClientRect(); apply(clamp(-r.top / (r.height - innerHeight), 0, .999)); }; addEventListener('scroll', () => requestAnimationFrame(f), { passive: true }); f(); }
  }

  /* ---------- care plans: tabs + monthly/yearly ---------- */
  const care = $('.care-ui');
  if (care) {
    const tabs = $$('.plan-tab', care), segs = $$('.seg button', care), amt = $('#care-amt', care), per = $('#care-per', care), feats = $$('.feat li', care), name = $('#care-name', care);
    let plan = 1, yearly = false;
    const plans = JSON.parse(care.dataset.plans);
    const render = () => {
      const p = plans[plan]; tabs.forEach((t, i) => t.setAttribute('aria-selected', i === plan));
      segs.forEach(b => b.setAttribute('aria-pressed', (b.dataset.y === '1') === yearly));
      name.textContent = p.name;
      const to = yearly ? p.yr : p.mo; amt.dataset.count = to; per.textContent = yearly ? 'per year, billed yearly (two months free)' : 'per month, month to month';
      countUp(amt);
      feats.forEach(li => { const v = p.f[li.dataset.k]; li.querySelector('b').textContent = v || 'Not included'; li.classList.toggle('off', !v); });
      $$('.plan-tab .pp', care).forEach((el, i) => el.textContent = '$' + (yearly ? plans[i].yr.toLocaleString('en-US') + '/yr' : plans[i].mo + '/mo'));
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => { plan = i; render(); }));
    segs.forEach(b => b.addEventListener('click', () => { yearly = b.dataset.y === '1'; render(); }));
    render();
  }

  /* ---------- start form → mailto ---------- */
  const form = $('#start-form');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const g = n => (form.elements[n].value || '').trim();
      const body = `Hi Charles,\n\nI'd like a free mock-up of my website.\n\nBusiness name: ${g('biz')}\nWhat we do: ${g('what')}\nBest way to reach me: ${g('reach')}\nCurrent website (if any): ${g('site') || 'None'}\nAnything else: ${g('more') || '—'}\n\n(I'll attach any photos or a logo to this email.)\n`;
      const sent = $('.sent', form.parentElement);
      if (!MAIL_OK) {
        sent.textContent = sent.dataset.sentSoon;
        sent.classList.add('on');
        return;
      }
      const href = `mailto:${MAIL}?subject=${encodeURIComponent('Free mock-up request: ' + g('biz'))}&body=${encodeURIComponent(body)}`;
      sent.textContent = sent.dataset.sentMail.replace('{email}', MAIL);
      sent.classList.add('on');
      location.href = href;
    });
  }
  // If no email is set, the photo note must not promise an email that opens.
  if (!MAIL_OK) { const n = $('.fnote'); if (n) n.textContent = 'Have photos or a logo? Keep them handy. You\'ll be able to send them along once inquiries open.'; }

  /* ---------- start form: a candy-cane rail that fills as you answer ---------- */
  const frm = $('#start-form'), rail = $('.frail');
  if (frm && rail) {
    const fs = $$('input,textarea', frm), nb = $('.frail-n b', rail);
    const upd = () => { const n = fs.filter(f => f.value.trim()).length; rail.style.setProperty('--fill', (n / fs.length).toFixed(3)); if (nb) nb.textContent = n; rail.classList.toggle('full', n === fs.length); paint(); };
    const mock = $('.fmock');
    const paint = () => { if (!mock) return; const v = id => (($('#' + id, frm) || {}).value || '').trim();
      $$('[data-fm]', mock).forEach(el => { const k = el.dataset.fm, val = v(k); if (!el.dataset.ph) el.dataset.ph = el.innerHTML;
        if (val) { const t = k === 'what' || k === 'more' ? (val.length > 90 ? val.slice(0, 88) + '…' : val) : k === 'reach' ? 'Contact: ' + val.slice(0, 32) : val.slice(0, 40); if (el.textContent !== t) el.textContent = t; el.classList.add('fm-on'); }
        else { el.innerHTML = el.dataset.ph; el.classList.remove('fm-on'); } });
      const host = v('site').replace(/^https?:\/\//, '').replace(/\/.*$/, ''); $('.fm-host', mock).textContent = host || (v('biz') ? v('biz').toLowerCase().replace(/[^a-z0-9]+/g, '') .slice(0, 24) + '.com' : 'yourbusiness.com');
      mock.style.setProperty('--fill', rail.style.getPropertyValue('--fill') || 0); mock.classList.toggle('ready', !!(v('biz') && v('what') && v('reach'))); };
    frm.addEventListener('input', upd); upd();
  }

  /* ---------- project pages: scroll-driven device sequence ---------- */
  const seqs = $$('[data-seq]');
  if (seqs.length) {
    const e = t => 1 - Math.pow(1 - t, 3);
    const seg = (p, a, b) => clamp((p - a) / (b - a));
    const seqFrame = () => {
      for (const q of seqs) {
        const r = q.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
        const p = clamp(-r.top / (r.height - innerHeight));
        const desk = $('.seq-desk', q), ph = $('.seq-phone', q), d1 = $('.d1', q), d2 = $('.d2', q);
        const a = e(seg(p, .12, .45)), b = e(seg(p, .5, .8)), b2 = e(seg(p, .56, .86));
        const mob = innerWidth <= 900, stg = q.querySelector('.seq-stage'), W = stg.offsetWidth, Hs = stg.offsetHeight;
        const sgn = parseFloat(getComputedStyle(q).getPropertyValue('--sgn')) || 1;
        q.style.setProperty('--b', b2.toFixed(3)); q.style.setProperty('--a', a.toFixed(3));
        if (mob) {
          // phone-first: the phone is big from the start, the desktop sits above it; details form a two-row grid
          desk.style.transform = `scale(${1 - a * .04})`; desk.style.filter = `brightness(${1 - a * .3})`; desk.style.opacity = 1 - b;
          const s = 1 + (.56 - 1) * b; ph.style.transformOrigin = '100% 0'; ph.style.opacity = 1;
          ph.style.transform = `translate3d(0,${(b * W * .30 + (1 - a) * 14).toFixed(1)}px,0) scale(${(s * (.94 + .06 * a)).toFixed(4)})`;
        } else {
          desk.style.transform = `translate3d(${-a * 10 * sgn}%,${-a * 4}%,${-a * 380}px) rotateY(${a * 16 * sgn}deg) scale(${1 - a * .12})`;
          const dimk = parseFloat(getComputedStyle(q).getPropertyValue('--dimk')); const dk = isNaN(dimk) ? 1 : dimk, fl = parseFloat(getComputedStyle(q).getPropertyValue('--opfloor')) || 0;
          desk.style.filter = `brightness(${1 - a * .45 * dk})`;
          desk.style.opacity = Math.max(fl, 1 - b * 1.6);
          let tx = 0, ty = 0, sc = 1;
          if (ph.offsetWidth) { const tw = W * (q.classList.contains("pk-herownhouse") ? (innerWidth > 1180 ? .2 : .17) : .14), s = tw / ph.offsetWidth; tx = (W * (q.classList.contains("pk-herownhouse") ? (innerWidth > 1180 ? .835 : .815) : .855) - ph.offsetLeft) * b; ty = (Hs * .9 - ph.offsetHeight * s - ph.offsetTop) * b; sc = 1 + (s - 1) * b; }
          ph.style.transformOrigin = '0 0'; ph.style.opacity = a;
          ph.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) translate3d(${(1 - a) * 40 * sgn}%,${(1 - a) * 30}%,${a * 60}px) rotate(${(1 - a) * 8 * sgn}deg) scale(${(sc * (.8 + a * .2)).toFixed(4)})`;
        }
        d1.style.opacity = b; d1.style.transform = `translate3d(0,${(1 - b) * 14}%,0) scale(${.96 + b * .04})`;
        d2.style.opacity = b2; d2.style.transform = `translate3d(0,${(1 - b2) * 14}%,0) scale(${.96 + b2 * .04})`;
        const caps = $$('.seq-caps li', q), idx = p < .3 ? 0 : p < .62 ? 1 : 2;
        caps.forEach((c, i) => c.classList.toggle('on', i === idx));
      }
    };
    if (reduce) { seqs.forEach(q => q.style.height = 'auto'); }
    let sq = false; addEventListener('scroll', () => { if (!sq) { sq = true; requestAnimationFrame(() => { seqFrame(); sq = false; }); } }, { passive: true }); seqFrame();
  }


  /* ---------- more work: a pinned reel that snaps each card to the centre ---------- */
  const reels = $$('[data-reel]');
  if (reels.length) {
    const sstep = t => { const k = clamp((t - .28) / .44); return k * k * (3 - 2 * k); }; // dwell on each card, then glide
    const reelFrame = () => {
      for (const r of reels) {
        const track = $('.strip', r), cards = $$('li', track), n = cards.length, cnt = $('.reel-count b', r);
        if (reduce || small()) { track.style.transform = ''; cards.forEach(c => { c.style.transform = ''; c.style.opacity = ''; }); continue; }
        const rect = r.getBoundingClientRect(); if (rect.bottom < 0 || rect.top > innerHeight) continue;
        const p = clamp(-rect.top / (r.offsetHeight - innerHeight)), f = p * (n - 1), k = Math.floor(f), pos = Math.min(n - 1, k + sstep(f - k));
        const w = cards[0].offsetWidth, gap = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : w;
        const x = innerWidth / 2 - (cards[0].offsetLeft + w / 2) - pos * gap;
        track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
        cards.forEach((c, i) => { const d = Math.min(1, Math.abs(i - pos)); c.style.transform = `scale(${(1 - .16 * d).toFixed(4)})`; c.style.opacity = (1 - .55 * d).toFixed(3); c.classList.toggle('on', d < .5); });
        if (cnt) cnt.textContent = String(Math.round(pos) + 1).padStart(2, '0');
        const bar = $('.reel-bar i', r); if (bar) bar.style.transform = `scaleX(${((pos + 1) / n).toFixed(3)})`;
      }
    };
    let rq = false, idle = 0; addEventListener('scroll', () => { if (!rq) { rq = true; requestAnimationFrame(() => { reelFrame(); rq = false; }); } }, { passive: true });
    addEventListener('resize', reelFrame); reelFrame();
    // once pinned, glide on to the next card after a few idle seconds (never under reduced motion)
    const bump = () => { clearTimeout(idle); if (reduce || small()) return; idle = setTimeout(() => {
      for (const r of reels) {
        const rect = r.getBoundingClientRect(), span = r.offsetHeight - innerHeight; if (rect.top > 1 || rect.bottom < innerHeight - 1) continue;
        const n = $$('.strip li', r).length, p = clamp(-rect.top / span), f = p * (n - 1); if (f > n - 1.1) continue;
        const next = Math.floor(f + .15) + 1; scrollTo({ top: r.offsetTop + next / (n - 1) * span + 2, behavior: 'smooth' });
      }
    }, 3600); };
    ['scroll', 'pointermove', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, bump, { passive: true }));
  }
})();
