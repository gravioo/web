(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine   = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const COLORS = ['#B97883', '#C99194', '#D9BFA5', '#9A6658', '#F7A8B8', '#FFB3C1', '#FFD6A5', '#FFF4D9'];
  const DECOS  = ['♥', '★', '✿', '✦', '🎈', '🦋', '🌸', '💗', '✧', '🍰'];
  const WORDS  = ['cantik', 'imut', 'manis', 'lucu', 'HBD!', 'yaay!', '💗', '🎉'];

  const $    = (s) => document.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const playMusic = () => { const a = $('#bg-music'); if (a && a.paused) a.play().catch(() => {}); };

  const cvs = $('#fx'), btn = $('.cta-button'), area = $('.cta-area'), box = $('.container');
  if (!cvs || !btn || !area) return;

  /* ---------- 0. Pembukaan interaktif (amplop) ---------- */
  function setupIntro() {
    const style = document.createElement('style');
    style.textContent = `
      #intro-overlay { position: fixed; inset: 0; z-index: 9990; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; padding: 24px; background: radial-gradient(circle at 30% 25%, #FFF8EA 0%, #FBE7E9 55%, #F3D5D8 100%); transition: opacity .75s ease, transform .75s ease; }
      #intro-overlay.is-done { opacity: 0; transform: scale(1.04); pointer-events: none; }
      .intro-tag { font: 800 .8rem 'Nunito', sans-serif; letter-spacing: .18em; text-transform: uppercase; color: #9A6658; opacity: .85; }
      .intro-envelope { position: relative; width: min(82vw, 300px); height: 195px; border: none; background: transparent; cursor: pointer; perspective: 900px; padding: 0; transition: transform .3s ease; }
      .intro-envelope:hover { transform: translateY(-6px) scale(1.02); }
      .intro-body { position: relative; width: 100%; height: 100%; border-radius: 18px; background: linear-gradient(160deg, #FFFDF7, #F9E3E4); border: 2px solid rgba(255, 255, 255, .95); box-shadow: 0 20px 45px rgba(89, 72, 63, .18); overflow: hidden; }
      .intro-body::before { content: ""; position: absolute; inset: 0; background: linear-gradient(to bottom right, transparent 49.5%, rgba(185, 120, 131, .16) 50%), linear-gradient(to bottom left, transparent 49.5%, rgba(185, 120, 131, .16) 50%); background-position: bottom left, bottom right; background-size: 50% 62%; background-repeat: no-repeat; }
      .intro-letter { position: absolute; left: 10%; right: 10%; bottom: 14px; height: 76%; border-radius: 12px; background: #FFFDF9; border: 1px solid rgba(185, 120, 131, .25); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: #59483F; font: 700 1.05rem 'Fredoka', 'Nunito', sans-serif; box-shadow: 0 4px 14px rgba(89, 72, 63, .08); transition: transform .65s cubic-bezier(.22, 1, .36, 1); }
      .intro-letter span { font: italic 500 .88rem 'Playfair Display', serif; color: #9A6658; }
      .intro-flap { position: absolute; top: 0; left: 0; right: 0; height: 56%; background: linear-gradient(180deg, #F4D2D6, #EBC0C6); clip-path: polygon(0 0, 100% 0, 50% 100%); transform-origin: top center; transition: transform .6s cubic-bezier(.22, 1, .36, 1); z-index: 2; }
      .intro-seal { position: absolute; top: 46%; left: 50%; translate: -50% -50%; width: 54px; height: 54px; border-radius: 50%; background: linear-gradient(135deg, #B97883, #9A6658); color: #fff; font-size: 1.4rem; display: grid; place-items: center; border: 2px solid #fff; box-shadow: 0 6px 18px rgba(154, 102, 88, .35); z-index: 3; animation: introPulse 1.8s ease-in-out infinite; transition: opacity .3s ease, transform .3s ease; }
      .intro-envelope.is-open .intro-flap { transform: rotateX(180deg); }
      .intro-envelope.is-open .intro-letter { transform: translateY(-48px); }
      .intro-envelope.is-open .intro-seal { opacity: 0; transform: scale(.5); }
      .intro-hint { font: 700 .95rem 'Nunito', sans-serif; color: #806B5E; text-align: center; }
      @media (max-width: 480px) { .intro-envelope { height: 175px; } .intro-letter { font-size: .95rem; } }
      @keyframes introPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.1); } }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'intro-overlay';
    overlay.innerHTML = `
      <div class="intro-tag">Special Surprise</div>
      <button type="button" class="intro-envelope" aria-label="Buka undangan kejutan">
        <div class="intro-body">
          <div class="intro-letter">Untuk Buyuttt <span>Selamat ulang tahun!</span></div>
          <div class="intro-flap"></div>
        </div>
        <div class="intro-seal"></div>
      </button>
      <div class="intro-hint">Ketuk amplop untuk membuka</div>
    `;
    document.body.appendChild(overlay);

    const env = overlay.querySelector('.intro-envelope');
    let opened = false;
    env.addEventListener('click', () => {
      if (opened) return;
      opened = true;
      playMusic();
      env.classList.add('is-open');
      const r = env.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      burst(cx, cy, 24, 1.25);
      confetti(cx, cy, 65, -90, 65, 1.1);
      setTimeout(() => {
        overlay.classList.add('is-done');
        overlay.addEventListener('transitionend', () => overlay.remove(), { once: true });
      }, 900);
    });
  }

  /* ---------- Kanvas partikel ---------- */
  const ctx = cvs.getContext('2d');
  let W = 0, H = 0, running = false, last = 0;
  const parts = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cvs.width = W * dpr; cvs.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  function add(o) {
    if (parts.length > 700) parts.shift();
    parts.push({ x: 0, y: 0, vx: 0, vy: 0, g: .12, drag: .99, life: 80, age: 0, size: 8, rot: 0, vr: 0, shape: 'dot', color: '#B97883', alpha: 1, flip: false, ...o });
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  }

  function drawShape(p) {
    const s = p.size;
    ctx.beginPath();
    if (p.shape === 'heart') {
      ctx.moveTo(0, s * .35);
      ctx.bezierCurveTo(-s * 1.1, -s * .25, -s * .55, -s * .95, 0, -s * .4);
      ctx.bezierCurveTo(s * .55, -s * .95, s * 1.1, -s * .25, 0, s * .35);
      ctx.fill();
    } else if (p.shape === 'star') {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? s * .45 : s, a = -Math.PI / 2 + i * Math.PI / 5;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
    } else if (p.shape === 'rect') {
      ctx.fillRect(-s / 2, -s / 3, s, s * .66);
    } else {
      ctx.arc(0, 0, s * .45, 0, 7); ctx.fill();
    }
  }

  function loop(t) {
    const dt = Math.min((t - last) / 16.67, 3);
    last = t;
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.age += dt;
      if (p.age >= p.life || p.y > H + 40) { parts.splice(i, 1); continue; }
      const d = Math.pow(p.drag, dt);
      p.vx *= d; p.vy = p.vy * d + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const k = p.age / p.life;
      ctx.save();
      ctx.globalAlpha = p.alpha * (k < .7 ? 1 : 1 - (k - .7) / .3);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.flip) ctx.scale(1, Math.cos(p.age * .2));
      ctx.fillStyle = p.color;
      drawShape(p);
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(loop);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  function burst(x, y, n = 12, power = 1, colors = COLORS) {
    if (reduce) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(2, 7) * power;
      add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, g: .16, drag: .96, life: rand(45, 80), size: rand(5, 11), rot: rand(0, 6), vr: rand(-.2, .2), shape: pick(['heart', 'heart', 'star', 'dot']), color: pick(colors) });
    }
  }

  function confetti(x, y, n, deg, spread, power) {
    if (reduce) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = (deg + rand(-spread, spread)) * Math.PI / 180, sp = rand(6, 15) * power;
      add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .28, drag: .965, life: rand(110, 190), size: rand(6, 11), rot: rand(0, 6), vr: rand(-.3, .3), shape: pick(['rect', 'rect', 'heart', 'star', 'dot']), color: pick(COLORS), flip: true });
    }
  }

  function dom(cls, x, y, text) {
    const el = document.createElement('div');
    el.className = cls;
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    if (text) el.textContent = text;
    document.body.appendChild(el);
    el.addEventListener('animationend', () => el.remove(), { once: true });
    return el;
  }

  function balloon() {
    const el = document.createElement('div'), c = pick(COLORS.slice(0, 6));
    el.className = 'balloon';
    el.style.left = `${rand(3, 92)}vw`;
    el.style.width = `${rand(46, 72)}px`;
    el.style.setProperty('--t', `${rand(5.5, 9)}s`);
    el.style.setProperty('--sw', `${rand(-45, 45)}px`);
    el.innerHTML = `<svg viewBox="0 0 60 100" aria-hidden="true"><path d="M30 2C13 2 4 16 4 32c0 18 14 34 26 38 12-4 26-20 26-38C56 16 47 2 30 2z" fill="${c}"/><ellipse cx="20" cy="22" rx="6" ry="10" fill="#fff" opacity=".35" transform="rotate(25 20 22)"/><path d="M26 70h8l-4 6z" fill="${c}"/><path d="M30 76c-6 8 6 14 0 24" stroke="#806B5E" stroke-width="1.5" fill="none"/></svg>`;
    el.addEventListener('animationend', () => el.remove(), { once: true });
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 3, 16, 1.2, [c, '#FFF4D9', '#FFD6A5']);
      el.remove();
    });
    document.body.appendChild(el);
  }

  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }

  setupIntro();

  const readyTimer = setInterval(() => {
    if (parseFloat(getComputedStyle(btn).opacity) > .6) {
      area.classList.add('is-ready');
      clearInterval(readyTimer);
    }
  }, 250);

  btn.addEventListener('click', () => {
    const r = btn.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height / 2, 90, -90, 60, 1.25);
    confetti(0, H, 70, -55, 25, 1.4);
    confetti(W, H, 70, -125, 25, 1.4);
    for (let i = 0, n = reduce ? 2 : 7; i < n; i++) setTimeout(balloon, i * 160);
    area.classList.remove('boom'); void area.offsetWidth; area.classList.add('boom');
    if (navigator.vibrate) navigator.vibrate(30);
  }, true);

  document.addEventListener('pointerdown', (e) => {
    playMusic();
    dom('ripple', e.clientX, e.clientY);
    if (!e.target.closest('.cta-button, .deco, .intro-envelope')) burst(e.clientX, e.clientY, 12, 1);
    if (!reduce && Math.random() < .35) dom('word', e.clientX, e.clientY - 14, pick(WORDS));
    const t = e.target.closest('h1, .greeting');
    if (t) { t.classList.remove('wiggle'); void t.offsetWidth; t.classList.add('wiggle'); }
  });
  document.addEventListener('animationend', (e) => e.target.classList.remove('wiggle'));

  let lastTrail = 0, px = 0, py = 0, rafPar = 0;
  document.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (!reduce && now - lastTrail > 35) {
      lastTrail = now;
      add({ x: e.clientX + rand(-4, 4), y: e.clientY + rand(-4, 4), vx: rand(-.5, .5), vy: rand(-.6, .2), g: .02, drag: .97, life: rand(28, 46), size: rand(4, 8), rot: rand(0, 6), vr: rand(-.1, .1), shape: pick(['star', 'heart', 'dot']), color: pick(COLORS) });
    }
    if (fine && box && !reduce) {
      px = (e.clientX / W - .5) * -10; py = (e.clientY / H - .5) * -10;
      if (!rafPar) rafPar = requestAnimationFrame(() => { box.style.translate = `${px}px ${py}px`; rafPar = 0; });
    }
  });

  const hoverTarget = '.cta-button, .deco, .balloon, .intro-envelope';
  document.addEventListener('pointerover', (e) => { if (e.target.closest(hoverTarget)) document.body.classList.add('hover-cta'); });
  document.addEventListener('pointerout',  (e) => { if (e.target.closest(hoverTarget)) document.body.classList.remove('hover-cta'); });

  /* ---------- Dekorasi melayang ---------- */
  let decos = [], popped = 0;
  function spot() {
    const r = box ? box.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0 };
    for (let i = 0; i < 25; i++) {
      const x = rand(10, W - 50), y = rand(10, H - 50);
      if (!(x > r.left - 30 && x < r.right && y > r.top - 30 && y < r.bottom)) return [x, y];
    }
    return [pick([rand(2, 22), W - rand(40, 60)]), rand(10, H - 50)];
  }

  function makeDeco(delay) {
    const el = document.createElement('div'), [x, y] = spot();
    el.className = 'deco';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = pick(DECOS);
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.style.fontSize = `${rand(20, 38)}px`;
    el.style.color = pick(COLORS.slice(0, 4));
    el.style.setProperty('--dx', `${rand(-26, 26)}px`);
    el.style.setProperty('--dy', `${rand(-34, -10)}px`);
    el.style.setProperty('--rot', `${rand(6, 22)}deg`);
    el.style.setProperty('--dur', `${rand(5, 9)}s`);
    el.style.setProperty('--delay', `${rand(0, 3)}s`);
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const r = el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 14, 1.1);
      dom('ripple', e.clientX, e.clientY);
      el.classList.add('pop');
      if (++popped % 5 === 0) {
        confetti(e.clientX, e.clientY, 45, -90, 50, 1);
        toast(`${popped} dipecahin! `);
      }
      setTimeout(() => { el.remove(); decos = decos.filter((d) => d !== el); makeDeco(0); }, 2600);
    });
    document.body.appendChild(el);
    decos.push(el);
    setTimeout(() => el.classList.add('show'), delay);
  }

  function spawnDecos(initial) {
    decos.forEach((d) => d.remove()); decos = [];
    for (let i = 0, n = W < 600 ? 8 : 16; i < n; i++) makeDeco(initial ? 3200 + i * 140 : 0);
  }
  spawnDecos(true);

  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); spawnDecos(false); }, 250); });
})();