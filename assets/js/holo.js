// HOLO mascot: 128px sprite strips + Undertale-style dialog on click.
(() => {
  const SPRITE = document.getElementById('holoSprite');
  const MOOD = document.getElementById('holoMood');
  const HOLO = document.getElementById('holo');
  const BUBBLE = document.getElementById('holoBubble');
  const TEXT = document.getElementById('holoText');
  const NEXT = document.getElementById('holoNext');
  if (!SPRITE || !HOLO) return;

  const BASE = 'assets/img/holo128/';
  const STATES = {
    idle:        { file: 'idle.png',        n: 5, fps: 1,  label: 'idle' },
    talk:        { file: 'talk.png',        n: 8, fps: 10, label: 'talking' },
    wink:        { file: 'wink.png',        n: 3, fps: 8,  label: 'wink' },
    happy:       { file: 'happy.png',       n: 8, fps: 8,  label: 'happy' },
    sad:         { file: 'sad.png',         n: 8, fps: 6,  label: 'sad' },
    angry:       { file: 'angry.png',       n: 8, fps: 8,  label: 'angry' },
    surprised:   { file: 'surprised.png',   n: 8, fps: 8,  label: 'surprised', once: true },
    confused:    { file: 'confused.png',    n: 8, fps: 6,  label: 'confused' },
    embarrassed: { file: 'embarrassed.png', n: 8, fps: 6,  label: 'embarrassed' },
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FULL = (TEXT ? TEXT.textContent : '').trim();

  let state = 'idle';
  let frame = 0;
  let acc = 0;
  let last = 0;
  let raf = 0;
  let started = false;
  let typing = 0;
  let shown = 0;
  let open = false;
  let sheet = '';
  let cues = [];

  const cue = (fn, ms) => { cues.push(setTimeout(fn, ms)); };
  const clearCues = () => { cues.forEach(clearTimeout); cues = []; };

  const paint = () => {
    const st = STATES[state] || STATES.idle;
    if (sheet !== st.file) {
      sheet = st.file;
      SPRITE.style.backgroundImage = `url("${BASE}${st.file}")`;
    }
    const w = SPRITE.clientWidth || 160;
    SPRITE.style.backgroundSize = `${st.n * w}px ${w}px`;
    SPRITE.style.backgroundPosition = `${-frame * w}px 0`;
    if (MOOD) MOOD.textContent = st.label;
  };

  const setState = (name) => {
    if (!STATES[name]) return;
    state = name;
    frame = 0;
    acc = 0;
    paint();
  };

  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    if (document.hidden) { last = now; return; }
    if (!last) last = now;
    const dt = Math.min(now - last, 120);
    last = now;
    if (reduced) return;
    const st = STATES[state];
    acc += dt;
    const dur = 1000 / st.fps;
    if (acc >= dur) {
      const step = Math.floor(acc / dur);
      acc -= step * dur;
      if (st.once && frame + step >= st.n) {
        frame = st.n - 1;
        paint();
        setState('happy');
        return;
      }
      frame = (frame + step) % st.n;
      paint();
    }
  };

  const start = () => {
    if (started) return;
    started = true;
    paint();
    if (!reduced) raf = requestAnimationFrame(tick);
  };

  // Undertale-ish text blip: short square chirp that falls in pitch.
  let audio = null;
  let blips = 0;
  const ctx = () => {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio = new AC();
      window.__holoAudioCtx = audio;
    }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  };

  const blip = () => {
    const ac = ctx();
    if (!ac) return;
    blips += 1;
    window.__holoBlips = blips;
    const t = ac.currentTime + 0.004;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(560 + (blips % 4) * 26, t);
    osc.frequency.exponentialRampToValueAtTime(360, t + 0.032);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.042, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  };

  const CHAR_MS = 85;
  const WINK_AT = FULL.toLowerCase().indexOf('а я подожду');
  const WINK_MS = 520;
  let typeTimer = 0;
  let winked = false;

  const finishTyping = () => {
    if (!typing) return;
    typing = 0;
    clearInterval(typeTimer);
    typeTimer = 0;
    shown = FULL.length;
    TEXT.textContent = FULL;
    NEXT.hidden = false;
    setState('idle');
    cue(() => { if (open) closeDialog(); }, 3000);
  };

  const typeStep = () => {
    if (!typing) return;
    shown += 1;
    TEXT.textContent = FULL.slice(0, shown);
    const ch = FULL[shown - 1];
    if (ch && !' ,.)'.includes(ch)) blip();
    if (!winked && WINK_AT >= 0 && shown >= WINK_AT + 1) {
      winked = true;
      setState('wink');
      blip();
      cue(() => { if (open && typing) setState('talk'); }, WINK_MS);
    }
    if (shown >= FULL.length) finishTyping();
  };

  const type = () => {
    clearInterval(typeTimer);
    TEXT.textContent = '';
    shown = 0;
    winked = false;
    NEXT.hidden = true;
    typing = 1;
    if (reduced) { finishTyping(); return; }
    setState('talk');
    typeTimer = setInterval(typeStep, CHAR_MS);
    typeStep();
  };

  const openDialog = () => {
    if (!BUBBLE || open) return;
    clearCues();
    open = true;
    document.body.classList.add('holo-open');
    BUBBLE.setAttribute('aria-hidden', 'false');
    void BUBBLE.offsetWidth;
    BUBBLE.classList.add('is-open');
    type();
    const r = BUBBLE.getBoundingClientRect();
    if (r.bottom > window.innerHeight - 12) BUBBLE.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    blip();
  };

  const closeDialog = () => {
    if (!open) return;
    open = false;
    clearCues();
    typing = 0;
    clearInterval(typeTimer);
    typeTimer = 0;
    document.body.classList.remove('holo-open');
    BUBBLE.classList.remove('is-open');
    BUBBLE.setAttribute('aria-hidden', 'true');
    setState('idle');
  };

  HOLO.addEventListener('click', () => {
    if (!open) return openDialog();
    if (typing) return finishTyping();
    closeDialog();
  });

  HOLO.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); HOLO.click(); }
    if (e.key === 'Escape') closeDialog();
  });

  if (BUBBLE) {
    BUBBLE.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typing) return finishTyping();
      closeDialog();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) closeDialog();
  });

  document.addEventListener('visibilitychange', () => { last = 0; });
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf));

  // preload every strip (9 small PNGs) and start on the idle one
  let pending = 0;
  Object.values(STATES).forEach((st) => {
    pending += 1;
    const im = new Image();
    im.onload = im.onerror = () => { pending -= 1; if (!pending) start(); };
    im.src = BASE + st.file;
    if (im.complete) { pending -= 1; if (!pending) start(); }
  });
  if (!pending) start();
})();
