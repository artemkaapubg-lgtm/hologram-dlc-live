(function () {
  document.documentElement.classList.add('js');
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header ---------- */
  const head = $('#head');
  const onScroll = () => head.classList.toggle('is-stuck', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile drawer ---------- */
  const burger = $('#burger');
  const drawer = $('#drawer');
  const setDrawer = (open) => {
    drawer.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    const icon = burger.querySelector('use');
    if (icon) icon.setAttribute('href', open ? '#i-x' : '#i-menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (burger && drawer) {
    burger.addEventListener('click', () => setDrawer(drawer.hidden));
    $$('a', drawer).forEach((a) => a.addEventListener('click', () => setDrawer(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) setDrawer(false);
    });
  }

  /* ---------- reveal ---------- */
  const revealTargets = $$('.sec-head, .stage, .feat, .plan, .pay-note');
  revealTargets.forEach((el, i) => {
    el.classList.add('rv');
    el.style.transitionDelay = (i % 4) * 70 + 'ms';
  });
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('in'));
  }

  /* ---------- hero tilt ---------- */
  const hero = $('.hero');
  const shot = $('.shot');
  if (hero && shot && !reduced && window.matchMedia('(hover: hover)').matches) {
    let raf = 0;
    let tx = 0;
    let ty = 0;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        shot.style.transform = `rotateY(${-13 + tx * 5}deg) rotateX(${4.5 - ty * 4}deg) rotateZ(-1.2deg) translate3d(${tx * 6}px, ${ty * 4}px, 0)`;
      });
    });
    hero.addEventListener('pointerleave', () => {
      shot.style.transform = '';
    });
  }

  /* ---------- plan cards: pointer light + tilt ---------- */
  const plansWrap = $('.plans');
  if (plansWrap && !reduced) {
    const plans = $$('.plan', plansWrap);
    let raf = 0, last = null, px = 0, py = 0;
    const reset = (card) => {
      if (!card) return;
      card.style.transform = '';
      card.style.setProperty('--mx', '50%');
      card.style.setProperty('--my', '0%');
    };
    plansWrap.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const card = e.target.closest('.plan');
      if (!card) return;
      if (card !== last) { reset(last); last = card; }
      const r = card.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width;
      py = (e.clientY - r.top) / r.height;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform = 'rotateX(' + ((0.5 - py) * 2.2).toFixed(2) + 'deg) rotateY(' + ((px - 0.5) * 2.6).toFixed(2) + 'deg) translateY(-3px)';
      });
    }, { passive: true });
    plansWrap.addEventListener('pointerleave', () => { reset(last); last = null; }, { passive: true });
  }

  /* ---------- buy dialog ---------- */
  const PLANS = {
    day: { title: 'Доступ на сутки', price: '199 ₽', text: '24 часа с момента выдачи ключа. Полный набор функций и обновления.' },
    week: { title: 'Доступ на неделю', price: '899 ₽', text: '7 дней доступа. Четыре профиля настроек и приоритет в поддержке.' },
    month: { title: 'Доступ на месяц', price: '3 131 ₽', text: '30 дней доступа. Обновления весь срок и перенос на другой ПК по запросу.' },
  };
  const dialog = $('#buyDialog');
  const dlgTitle = $('#dlgTitle');
  const dlgPrice = $('#dlgPrice');
  const dlgText = $('#dlgText');
  const dlgBuy = $('#dlgBuy');
  const BUY_URL = 'https://funpay.com/users/7988683/';

  if (dialog && dlgTitle) {
    $$('[data-buy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const plan = PLANS[btn.dataset.buy] || PLANS.day;
        dlgTitle.textContent = plan.title;
        dlgPrice.textContent = plan.price;
        dlgText.textContent = plan.text;
        if (dlgBuy) dlgBuy.href = BUY_URL;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      });
    });
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
  }


  /* ---------- hero dust ---------- */
  const dustCv = document.getElementById('heroDust');
  const heroEl = document.querySelector('.hero');
  if (dustCv && heroEl) {
    const ctx = dustCv.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, parts = [], raf = 0, live = true;
    const seed = () => {
      const r = heroEl.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      dustCv.width = Math.round(w * dpr);
      dustCv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(110, Math.round((w * h) / 15000));
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.5 + Math.random() * 1.5,
        a: 0.12 + Math.random() * 0.5,
        vy: 0.06 + Math.random() * 0.22,
        vx: (Math.random() - 0.5) * 0.08,
        ph: Math.random() * Math.PI * 2,
      }));
    };
    const draw = (t = 0) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        const tw = 0.55 + 0.45 * Math.sin(t * 0.0012 + p.ph);
        ctx.fillStyle = 'rgba(255,255,255,' + (p.a * tw).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const tick = (t) => {
      if (!live || document.hidden) { raf = 0; return; }
      for (const p of parts) {
        p.y -= p.vy;
        p.x += p.vx;
        if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
        if (p.x < -4) p.x = w + 4;
        else if (p.x > w + 4) p.x = -4;
      }
      draw(t);
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!raf && !reduced && live) raf = requestAnimationFrame(tick); };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    seed();
    if (reduced) draw(0);
    else start();
    new ResizeObserver(() => { seed(); if (reduced) draw(0); }).observe(heroEl);
    new IntersectionObserver(([e]) => {
      live = e.isIntersecting;
      if (live) start();
      else stop();
    }).observe(heroEl);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });
  }

})();
