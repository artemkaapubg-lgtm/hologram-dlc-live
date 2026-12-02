/* Holographic dot field for the hero.
   A sparse grid of white pixels brightens around two slowly drifting focus
   points, so the backdrop reads as a projection rather than a foggy photo. */
(function () {
  const cv = document.getElementById('heroBg');
  const hero = cv && cv.closest('.hero');
  if (!cv || !hero) return;
  const ctx = cv.getContext('2d', { alpha: false });
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LEVELS = 10;
  const MAX_A = 0.95;
  const tones = [];
  for (let i = 1; i <= LEVELS; i++) {
    tones.push('rgba(230,236,248,' + (i / LEVELS * MAX_A).toFixed(3) + ')');
  }

  let w = 0, h = 0, dpr = 1, gap = 20, cols = 0, rows = 0;
  let raf = 0, running = false, visible = true, start = performance.now();
  let fx = 0, fy = 0, px = 0, py = 0, mx = 0, my = 0, hasPointer = false;
  const buckets = Array.from({ length: LEVELS }, () => []);

  const size = () => {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = Math.max(2, Math.round(r.width * dpr));
    h = Math.max(2, Math.round(r.height * dpr));
    if (w === cv.width && h === cv.height) return;
    cv.width = w;
    cv.height = h;
    gap = (w < 720 ? 24 : 32) * dpr;
    cols = Math.ceil(w / gap);
    rows = Math.ceil(h / gap);
    px = 0;
    py = 0;
  };

  const draw = (time) => {
    const t = time / 1000;
    const gx = w * (0.70 + 0.055 * Math.sin(t * 0.11)) + px * w * 0.035;
    const gy = h * (0.44 + 0.045 * Math.cos(t * 0.09)) + py * h * 0.03;
    const hx = w * (0.38 + 0.06 * Math.cos(t * 0.07));
    const hy = h * (0.68 + 0.05 * Math.sin(t * 0.06));

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#050507';
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.56);
    glow.addColorStop(0, 'rgba(198,208,232,.085)');
    glow.addColorStop(0.5, 'rgba(170,182,208,.028)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < LEVELS; i++) buckets[i].length = 0;
    for (let row = 0; row < rows; row++) {
      const y = (row + 0.5) * gap;
      for (let col = 0; col < cols; col++) {
        const x = (col + 0.5) * gap;
        const left = Math.min(1, Math.max(0, (x / w - 0.2) / 0.42));
        if (left <= 0) continue;
        const d1x = (x - gx) / w * 2.0;
        const d1y = (y - gy) / h * 2.4;
        const d2x = (x - hx) / w * 2.6;
        const d2y = (y - hy) / h * 2.8;
        const core = Math.exp(-(d1x * d1x + d1y * d1y) * 1.9);
        const hot = Math.exp(-(d1x * d1x + d1y * d1y) * 16);
        const halo = Math.exp(-(d2x * d2x + d2y * d2y) * 4);
        const sweepY = ((t * 0.045) % 1.15) - 0.08;
        const sweep = Math.exp(-Math.pow((y / h - sweepY) * 10, 2)) * 0.3;
        const pdx = (x - mx) / (150 * dpr);
        const pdy = (y - my) / (150 * dpr);
        const cursor = hasPointer ? Math.exp(-(pdx * pdx + pdy * pdy)) * 0.85 : 0;
        const focus = core * 0.8 + hot * 0.9 + halo * 0.28 + sweep + cursor;
        const wave = 0.66 + 0.34 * Math.sin(t * 0.7 + x * 0.013 + y * 0.019);
        const a = (0.025 + focus * 1.05) * wave * left;
        if (a < 0.04) continue;
        const lvl = Math.min(LEVELS - 1, Math.round(a / MAX_A * (LEVELS - 1)));
        if (lvl < 0) continue;
        buckets[lvl].push(x, y);
      }
    }
    for (let i = 0; i < LEVELS; i++) {
      const pts = buckets[i];
      if (!pts.length) continue;
      ctx.fillStyle = tones[i];
      const size = i >= LEVELS - 3 ? Math.round(dpr * 2.0) : Math.round(dpr * 1.3);
      for (let j = 0; j < pts.length; j += 2) ctx.fillRect(pts[j], pts[j + 1], size, size);
    }

    const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(w, h) * 0.34);
    halo.addColorStop(0, 'rgba(210,220,242,.10)');
    halo.addColorStop(0.55, 'rgba(190,202,228,.035)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';

    const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, h * 0.24, w * 0.5, h * 0.44, h * 1.05);
    vig.addColorStop(0, 'rgba(4,4,6,0)');
    vig.addColorStop(0.7, 'rgba(4,4,6,.12)');
    vig.addColorStop(1, 'rgba(4,4,6,.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  };

  const frame = (ms) => {
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    px += (fx - px) * 0.05;
    py += (fy - py) * 0.05;
    draw(ms - start);
  };
  const run = () => {
    if (running || reduced) return;
    running = true;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  size();
  draw(reduced ? 4200 : 2600);
  hero.classList.add('has-bg');
  cv.classList.add('is-live');

  if (!reduced) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      fx = (e.clientX / r.width - 0.5) * 2;
      fy = (e.clientY / r.height - 0.5) * 2;
      mx = (e.clientX - r.left) * dpr;
      my = (e.clientY - r.top) * dpr;
      hasPointer = true;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { fx = 0; fy = 0; hasPointer = false; }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) run(); else stop();
      }, { threshold: 0.05 }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else if (visible) run();
    });
    let rz = 0;
    window.addEventListener('resize', () => {
      if (rz) return;
      rz = requestAnimationFrame(() => { rz = 0; size(); draw(performance.now() - start); });
    }, { passive: true });
    window.addEventListener('load', run, { once: true });
    run();
  } else {
    new ResizeObserver(() => { size(); draw(4200); }).observe(hero);
  }
})();
