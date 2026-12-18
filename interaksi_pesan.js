(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine   = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const COLORS     = ['#B97883', '#C99194', '#D9BFA5', '#9A6658', '#F7A8B8', '#FFB3C1', '#FFD6A5', '#FFF4D9'];
  const GOLD_INK   = ['#FFD6A5', '#FFF4D9', '#E6BE9A', '#C99194'];
  const STICKERS   = ['💗', '🥹', '✨', '🌸', '🫶', '🤍', '🌷'];
  const SELECT_MSG = ['Bagian favorit ya? ✨', 'Dibaca pelan-pelan ya 🤍', 'Semoga kalimat ini sampai ke hati 💗', 'Disimpan baik-baik ya 🌸'];

  const $    = (s) => document.querySelector(s);
  const $$   = (s) => [...document.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  const box = $('.container') || $('.message-card') || $('.pesan-card') || $('main');
  if (!box) return;

  let cvs = $('#fx');
  if (!cvs) {
    cvs = document.createElement('canvas');
    cvs.id = 'fx';
    document.body.appendChild(cvs);
  }

  const style = document.createElement('style');
  style.textContent = `
    #fx { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 9995; }
    #read-progress { position: fixed; top: 0; left: 0; height: 4px; width: 0%; z-index: 9998; background: linear-gradient(90deg, #B97883, #FFB3C1, #FFD6A5); box-shadow: 0 1px 8px rgba(185, 120, 131, .45); transition: width .15s ease-out; }
    .msg-line-interactive { position: relative; border-radius: 12px; padding: 6px 10px; margin-inline: -10px; cursor: pointer; transition: background-color .3s ease, transform .2s ease; }
    .msg-line-interactive:hover { background-color: rgba(255, 244, 217, .45); }
    .msg-line-interactive.is-touched { background-color: rgba(247, 168, 184, .18); }
    .msg-sticker { position: fixed; z-index: 9994; pointer-events: none; font-size: 1.35rem; transform: translate(-50%, -50%) scale(0); animation: stickerPop 1.4s cubic-bezier(.22, 1, .36, 1) forwards; filter: drop-shadow(0 4px 8px rgba(89, 72, 63, .18)); }
    @keyframes stickerPop {
      0%   { opacity: 0; transform: translate(-50%, -40%) scale(.3) rotate(-14deg); }
      22%  { opacity: 1; transform: translate(-50%, -65%) scale(1.25) rotate(8deg); }
      45%  { opacity: 1; transform: translate(-50%, -75%) scale(1) rotate(-4deg); }
      100% { opacity: 0; transform: translate(-50%, -120%) scale(.85) rotate(6deg); }
    }
    .petal-ambient { position: fixed; top: -30px; z-index: 2; pointer-events: auto; cursor: pointer; user-select: none; opacity: .72; animation: petalFall var(--dur, 10s) linear forwards; }
    @keyframes petalFall {
      0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }
      10%, 90% { opacity: .75; }
      100% { transform: translate3d(var(--sway, 40px), 108vh, 0) rotate(var(--rot, 240deg)); opacity: 0; }
    }
    .msg-extras { margin-top: 26px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .secret-note { width: min(100%, 380px); border-radius: 16px; border: 1px dashed rgba(154, 102, 88, .4); background: rgba(255, 253, 249, .85); padding: 14px 18px; text-align: center; cursor: pointer; color: #806B5E; font: 600 .92rem 'Nunito', sans-serif; box-shadow: 0 6px 18px rgba(89, 72, 63, .06); transition: transform .3s ease, background-color .3s ease, border-style .3s ease; }
    .secret-note:hover { transform: translateY(-2px); background: #FFFDF9; }
    .secret-note.is-open { border-style: solid; border-color: rgba(185, 120, 131, .45); background: linear-gradient(160deg, #FFFDF9, #FDF0F1); color: #59483F; cursor: default; }
    .secret-note-title { font: 700 .95rem 'Fredoka', 'Nunito', sans-serif; color: #9A6658; }
    .secret-note-body { display: none; margin-top: 8px; font: italic 500 .95rem/1.55 'Playfair Display', Georgia, serif; color: #59483F; animation: noteReveal .55s ease forwards; }
    .secret-note.is-open .secret-note-body { display: block; }
    @keyframes noteReveal { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    .msg-toast { max-width: calc(100vw - 32px); text-align: center; position: fixed; bottom: 24px; left: 50%; transform: translate(-50%, 16px); background: rgba(89, 72, 63, .92); color: #FFFDF9; padding: 10px 18px; border-radius: 999px; font: 700 .88rem 'Nunito', sans-serif; opacity: 0; pointer-events: none; z-index: 9999; box-shadow: 0 10px 24px rgba(89, 72, 63, .22); transition: opacity .3s ease, transform .3s ease; }
    .msg-toast.on { opacity: 1; transform: translate(-50%, 0); }
    @media (max-width: 480px) { .msg-line-interactive { margin-inline: -4px; padding: 6px 8px; } .secret-note { padding: 12px 14px; } }
  `;
  document.head.appendChild(style);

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
    if (parts.length > 600) parts.shift();
    parts.push({ x: 0, y: 0, vx: 0, vy: 0, g: .08, drag: .985, life: 70, age: 0, size: 7, rot: 0, vr: 0, shape: 'dot', color: '#FFD6A5', alpha: 1, ...o });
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
        const r = i % 2 ? s * .42 : s, a = -Math.PI / 2 + i * Math.PI / 5;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
    } else {
      ctx.arc(0, 0, s * .42, 0, Math.PI * 2); ctx.fill();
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
      ctx.globalAlpha = p.alpha * (k < .65 ? 1 : 1 - (k - .65) / .35);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      drawShape(p);
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(loop);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  function sparkleBurst(x, y, n = 14, power = 1, palette = COLORS) {
    if (reduce) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(1.5, 5.5) * power;
      add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: .1, drag: .96, life: rand(40, 75), size: rand(4, 9), rot: rand(0, 6), vr: rand(-.15, .15), shape: pick(['heart', 'star', 'dot']), color: pick(palette) });
    }
  }

  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'msg-toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2400);
  }

  /* ---------- Progress bar + kelopak jatuh ---------- */
  const bar = document.createElement('div');
  bar.id = 'read-progress';
  document.body.appendChild(bar);
  const updateProgress = () => {
    const docH = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = `${docH > 0 ? Math.min(100, Math.max(0, (scrollY / docH) * 100)) : 100}%`;
  };
  updateProgress();
  addEventListener('scroll', updateProgress, { passive: true });

  if (!reduce) {
    setInterval(() => {
      if (document.hidden) return;
      const el = document.createElement('div');
      el.className = 'petal-ambient';
      el.textContent = pick(['🌸', '✿', '♡', '✦']);
      el.style.left = `${rand(4, 94)}vw`;
      el.style.fontSize = `${rand(14, 24)}px`;
      el.style.color = pick(COLORS.slice(0, 4));
      el.style.setProperty('--dur', `${rand(8, 14)}s`);
      el.style.setProperty('--sway', `${rand(-60, 60)}px`);
      el.style.setProperty('--rot', `${rand(160, 360)}deg`);
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); sparkleBurst(e.clientX, e.clientY, 10, .9, GOLD_INK); el.remove(); });
      el.addEventListener('animationend', () => el.remove(), { once: true });
      document.body.appendChild(el);
    }, 1800);
  }

  /* ---------- Ketuk paragraf + blok teks ---------- */
  $$('.container p, .message-card p, .pesan-card p, .message-text').forEach((p) => {
    if (!p.textContent.trim()) return;
    p.classList.add('msg-line-interactive');
    p.addEventListener('pointerdown', (e) => {
      p.classList.add('is-touched');
      const sticker = document.createElement('div');
      sticker.className = 'msg-sticker';
      sticker.textContent = pick(STICKERS);
      sticker.style.left = `${e.clientX}px`; sticker.style.top = `${e.clientY}px`;
      document.body.appendChild(sticker);
      sticker.addEventListener('animationend', () => sticker.remove(), { once: true });
      sparkleBurst(e.clientX, e.clientY, 10, .85, COLORS);
    });
  });

  let selectCooldown = 0;
  document.addEventListener('selectionchange', () => {
    const text = window.getSelection()?.toString().trim() || '';
    const now = Date.now();
    if (text.length >= 12 && now - selectCooldown > 4500) {
      selectCooldown = now;
      toast(pick(SELECT_MSG));
    }
  });

  /* ---------- Jejak tinta emas + 3D tilt ---------- */
  let lastTrail = 0, rafTilt = 0, rx = 0, ry = 0;
  if (fine && !reduce) {
    box.style.transition = 'transform .22s ease-out';
    box.style.transformStyle = 'preserve-3d';
  }
  document.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (!reduce && now - lastTrail > 42) {
      lastTrail = now;
      add({ x: e.clientX + rand(-3, 3), y: e.clientY + rand(-3, 3), vx: rand(-.35, .35), vy: rand(.2, .7), g: .03, drag: .98, life: rand(26, 44), size: rand(3.5, 6.5), shape: pick(['star', 'dot']), color: pick(GOLD_INK), alpha: .85 });
    }
    if (fine && !reduce) {
      rx = (e.clientY / H - .5) * -4; ry = (e.clientX / W - .5) * 4;
      if (!rafTilt) rafTilt = requestAnimationFrame(() => { box.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)`; rafTilt = 0; });
    }
  });

  /* ---------- Catatan rahasia ---------- */
  const extras = document.createElement('div');
  extras.className = 'msg-extras';
  extras.innerHTML = `
    <div class="secret-note" role="button" tabindex="0" aria-expanded="false">
      <div class="secret-note-title">✉️ Ada catatan kecil tersembunyi (ketuk untuk buka)</div>
      <div class="secret-note-body">“Thanks dah udah jadi teman cerita,semoga besok besok gak bosan ko cerita..... Jangan lupa bahagia ya!”</div>
    </div>
  `;
  const backBtn = $('.back-button');
  box.insertBefore(extras, backBtn || null);

  const secret = extras.querySelector('.secret-note');
  const openSecret = () => {
    if (secret.classList.contains('is-open')) return;
    secret.classList.add('is-open');
    secret.setAttribute('aria-expanded', 'true');
    secret.querySelector('.secret-note-title').textContent = '💌 Catatan kecil untukmu';
    const r = secret.getBoundingClientRect();
    sparkleBurst(r.left + r.width / 2, r.top + r.height / 2, 24, 1.2, GOLD_INK);
  };
  secret.addEventListener('click', openSecret);
  secret.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSecret(); } });

  document.addEventListener('pointerdown', () => {
    const a = $('#bg-music');
    if (a && a.paused) a.play().catch(() => {});
  }, { once: true });

  addEventListener('resize', resize);
})();