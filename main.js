(() => {
  const d = document, root = d.documentElement;
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const yr = d.getElementById('yr'); if (yr) yr.textContent = new Date().getFullYear();

  // header state
  const bar = d.querySelector('.bar');
  const onScrollBar = () => bar.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScrollBar, { passive: true }); onScrollBar();

  // reveal
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  d.querySelectorAll('.r').forEach(el => io.observe(el));

  // ---- living contour field (simplex-ish noise + marching squares)
  const P = new Uint8Array(512); { const p = [...Array(256).keys()];
    for (let i = 255; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + t * (b - a);
  const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v); };
  function noise(x, y, z) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    const u = fade(x), v = fade(y), w = fade(z);
    const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
    return lerp(lerp(lerp(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), lerp(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), lerp(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  }
  function field(canvas, opts) {
    const ctx = canvas.getContext('2d'); let W, H, cols, rows, vals, dpr, cell, visible = true, t = Math.random() * 100, last = 0;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = W < 700 ? 13 : 17; cols = Math.ceil(W / cell) + 1; rows = Math.ceil(H / cell) + 1; vals = new Float32Array(cols * rows);
    };
    let mx = .7, my = .4;
    if (finePointer) addEventListener('pointermove', e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }, { passive: true });
    const levels = opts.levels;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      const sc = opts.scale;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = i * cell, y = j * cell;
        const dx = x / W - mx, dy = y / H - my, bump = Math.exp(-(dx * dx + dy * dy) * 9) * .35;
        vals[j * cols + i] = noise(x * sc, y * sc, t) + .5 * noise(x * sc * 2.1, y * sc * 2.1, t * 1.4) + bump;
      }
      for (let L = 0; L < levels.length; L++) {
        const th = levels[L];
        ctx.beginPath();
        for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
          const a = vals[j * cols + i], b = vals[j * cols + i + 1], c = vals[(j + 1) * cols + i + 1], e = vals[(j + 1) * cols + i];
          const k = (a > th ? 8 : 0) | (b > th ? 4 : 0) | (c > th ? 2 : 0) | (e > th ? 1 : 0);
          if (k === 0 || k === 15) continue;
          const x = i * cell, y = j * cell;
          const T = [x + cell * (th - a) / (b - a), y], R = [x + cell, y + cell * (th - b) / (c - b)],
                B = [x + cell * (th - e) / (c - e), y + cell], Lf = [x, y + cell * (th - a) / (e - a)];
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (k) {
            case 1: case 14: seg(Lf, B); break; case 2: case 13: seg(B, R); break; case 3: case 12: seg(Lf, R); break;
            case 4: case 11: seg(T, R); break; case 6: case 9: seg(T, B); break; case 7: case 8: seg(Lf, T); break;
            case 5: seg(Lf, T); seg(B, R); break; case 10: seg(T, R); seg(Lf, B); break;
          }
        }
        const hi = L === Math.floor(levels.length / 2);
        ctx.strokeStyle = hi ? opts.hi : opts.color; ctx.lineWidth = hi ? 1.2 : .8; ctx.stroke();
      }
    }
    function loop(now) {
      if (visible && now - last > 33) { t += opts.speed; draw(); last = now; }
      requestAnimationFrame(loop);
    }
    size(); addEventListener('resize', () => { size(); draw(); });
    new IntersectionObserver(es => visible = es[0].isIntersecting).observe(canvas);
    draw(); if (!reduce) requestAnimationFrame(loop);
  }
  const lv = [-.55, -.38, -.22, -.08, .06, .2, .34, .5, .66];
  const f1 = d.getElementById('field'); if (f1) field(f1, { levels: lv, scale: .0021, speed: .0032, color: 'rgba(216,178,106,.16)', hi: 'rgba(216,178,106,.42)' });
  const f2 = d.getElementById('field2'); if (f2) field(f2, { levels: lv, scale: .0026, speed: .0025, color: 'rgba(216,178,106,.12)', hi: 'rgba(216,178,106,.3)' });

  if (reduce) return;

  // hero stack: entrance fan-out, mouse depth, scroll drift
  const stack = d.getElementById('stack');
  if (stack) {
    const cards = [...stack.querySelectorAll('.s')];
    const base = [[0, 0, -240], [0, 0, -160], [0, 0, -80], [0, 0, 0]];
    let rx = 0, ry = 0, sy = 0, tx = 0, ty = 0;
    const apply = () => cards.forEach((c, i) => {
      const depth = (i + 1) / cards.length;
      c.style.transform = `translate3d(${rx * 26 * depth}px, ${ry * 18 * depth - sy * (0.12 + 0.28 * (1 - depth))}px, ${base[i][2]}px) rotateY(${-14 + rx * 6}deg) rotateX(${4 - ry * 4}deg)`;
    });
    cards.forEach((c, i) => { c.style.opacity = 0; c.style.transform = `translate3d(0,120px,${base[i][2] - 200}px) rotateY(-24deg)`; });
    requestAnimationFrame(() => setTimeout(() => cards.forEach((c, i) => { c.style.transition = `transform 1.6s cubic-bezier(.2,.7,.1,1) ${i * .13}s, opacity 1s ${i * .13}s`; c.style.opacity = 1; apply(); setTimeout(() => c.style.transition = 'transform .9s cubic-bezier(.2,.7,.1,1)', 2400); }), 120));
    if (finePointer) addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    addEventListener('scroll', () => { sy = Math.min(scrollY, innerHeight); }, { passive: true });
    (function tick() { rx += (tx - rx) * .06; ry += (ty - ry) * .06; if (scrollY < innerHeight * 1.2) apply(); requestAnimationFrame(tick); })();
  }

  // project screens: tilt + travel down the real page on hover; auto-travel on touch
  d.querySelectorAll('[data-tilt]').forEach(fig => {
    const view = fig.querySelector('.screen-view'), pan = fig.querySelector('.pan');
    const travel = on => { if (!pan) return; const dist = Math.max(0, pan.offsetHeight - view.offsetHeight);
      pan.style.transitionDuration = on ? Math.min(14, 3 + dist / 450) + 's' : '1.4s';
      pan.style.transform = on ? `translateY(${-dist}px)` : 'translateY(0)'; };
    if (finePointer) {
      fig.addEventListener('pointermove', e => {
        const r = fig.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        fig.style.transform = `perspective(1400px) rotateY(${x * 7}deg) rotateX(${-y * 6}deg) translateZ(10px)`;
      });
      fig.addEventListener('pointerenter', () => travel(true));
      fig.addEventListener('pointerleave', () => { fig.style.transform = ''; travel(false); });
    } else if (pan) {
      new IntersectionObserver(es => es.forEach(e => travel(e.intersectionRatio > .6)), { threshold: [0, .6, 1] }).observe(view);
    }
  });

  // gentle parallax on phones in each project
  const phones = [...d.querySelectorAll('.phone')];
  const par = () => { phones.forEach(p => { if (!p.classList.contains('in')) return; const r = p.parentElement.getBoundingClientRect();
    const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; p.style.transform = `translate3d(0, ${k * 36}px, 60px)`; }); };
  addEventListener('scroll', () => requestAnimationFrame(par), { passive: true });
})();
