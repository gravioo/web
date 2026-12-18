const reasons = [
    {
        text: "Dulu kamu cuma bocil kecil yang belum tahu bakal tumbuh jadi orang sehebat dan secantik sekarang. Eh, tapi setelah dipikir-pikir, dari bayi sampai sekarang kayaknya nggak ada perubahan deh, duh mana imut lagi kok bisa gitu ya . Kok bisa sih dari bayi udah secantik dan selucu itu? ",
        photos: ["img/bayi grav.jpeg", "img/tk.jpeg", "img/sd.jpeg"]
    },
    {
        text: "Langkah kecil yang dulu kamu ambil ternyata bisa membawa kamu sejauh ini. Siapa sangka bocil yang dulu masih sibuk dengan dunianya sendiri sekarang sudah tumbuh sejauh ini. Ternyata perjalananmu nggak main-main juga, ya. Boleh lah sesekali bangga sama diri sendiri, walaupun jangan sampai lupa diri dan merasa paling hebat . Tapi serius, itu baru permulaan. Masih banyak hal keren yang menunggu kamu di depan. Jadi, terus jalan dan jangan gampang menyerah, Buyuttt",
        photos: ["img/miror.jpeg", "img/jembatan.jpeg", "img/kumis.jpeg"]
    },
    {
        text: "Di setiap proses kamu tumbuh, ternyata ada saja orang-orang yang diam-diam ikut menyaksikan perjalananmu. Dari yang dulu masih kecil sampai sekarang sudah mulai banyak tingkah dan punya cerita sendiri. Foto ini jadi bukti kalau perjalananmu nggak cuma tentang kamu seorang. Ada orang-orang yang pernah hadir, menemani, dan melihat kamu sampai di titik sekarang. Jadi, jangan pernah merasa sendirian, Buyutt. Banyak yang peduli sama kamu, meskipun kadang mungkin lebih sering bikin kesal daripada bikin tenang",
        photos: ["img/pacar shrek.jpeg"]
    },
    {
        text: "Di balik semua hal yang sudah kamu lewati, ada orang-orang di rumah yang selalu mendoakan kamu, meskipun nggak setiap saat mereka mengatakannya secara langsung. Mereka mungkin nggak selalu ada di setiap langkahmu, tapi percayalah, dukungan dan doa mereka nggak pernah berhenti. Sekarang kamu sudah tumbuh sejauh ini, dan pastinya masih banyak harapan yang ingin mereka lihat terwujud dari diri kamu. Jadi, teruslah berkembang, jangan bikin mereka khawatir terus, dan jangan lupa sesekali kasih kabar, Buyutt.",
        photos: ["img/kuliah.jpeg", "img/malino grav.jpeg", "img/kuliah grav.jpeg"]
    }
];

const $ = (s) => document.querySelector(s);
const music = $('#bg-music');
if (music) {
    music.volume = 0.6;
    music.play().catch(() => {
        document.body.addEventListener('click', () => music.play().catch(() => {}), { once: true });
    });
}

let currentReasonIndex = 0, isTransitioning = false, touchStartX = 0;
const reasonsContainer = $('#reasons-container');
const shuffleButton = $('.shuffle-button');
const prevButton = $('.prev-button');
const reasonCounter = $('.reason-counter');
const customCursor = $('.custom-cursor');
const titleEl = $('.container h1');
const teddyHug = $('.teddy-hug');
const endingText = $('.ending-text');
const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const styleEl = document.createElement('style');
styleEl.textContent = `
    .card-tap-hint { display: inline-block; margin-top: 12px; padding: 5px 12px; border-radius: 999px; background: rgba(255, 105, 180, .14); color: #b03a75; font-size: .82rem; font-weight: 700; transition: opacity .25s ease; }
    .photo-gallery { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; width: 100%; }
    .photo-gallery img { flex: 0 1 auto; max-width: 240px; max-height: 240px; width: auto; height: auto; object-fit: contain; border-radius: 12px; cursor: zoom-in; box-shadow: 0 4px 14px rgba(0, 0, 0, .12); transition: transform .25s ease, box-shadow .25s ease; }
    .photo-gallery img:hover { transform: scale(1.04) rotate(-1deg); box-shadow: 0 8px 20px rgba(255, 105, 180, .35); }
    .photo-gallery.single img { max-width: 100%; max-height: 300px; }
    .photo-lightbox { position: fixed; inset: 0; z-index: 2000; background: rgba(42, 12, 28, .82); backdrop-filter: blur(6px); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 20px; cursor: zoom-out; }
    .photo-lightbox img { max-width: min(92vw, 680px); max-height: 80vh; border-radius: 16px; border: 6px solid #fff; box-shadow: 0 20px 50px rgba(0, 0, 0, .45); object-fit: contain; }
    .photo-lightbox span { color: #ffe885; font-size: .9rem; font-weight: 700; }
    .sparkle-pop, .cursor-trail, .confetti-pop, .hug-bubble { position: fixed; pointer-events: none; z-index: 1500; user-select: none; }
    .sparkle-pop { font-size: 16px; }
    .cursor-trail { font-size: 12px; opacity: .78; }
    .confetti-pop { width: 9px; height: 9px; border-radius: 2px; }
    .hug-bubble { padding: 8px 15px; border-radius: 999px; background: #fff9fb; color: #9c275e; font-size: .86rem; font-weight: 700; border: 1px solid rgba(255, 105, 180, .35); box-shadow: 0 6px 18px rgba(0, 0, 0, .16); transform: translate(-50%, -100%); }
    .floating-sticker { position: fixed; z-index: 40; cursor: pointer; user-select: none; padding: 6px; filter: drop-shadow(0 3px 6px rgba(0, 0, 0, .16)); transition: transform .18s ease; }
    .floating-sticker:hover { transform: scale(1.3) rotate(8deg); }
    .teddy-hug { cursor: pointer; }
`;
document.head.appendChild(styleEl);

function softSparkle(x, y, count = 7, symbols = ['✨', '🌸', '✿', '⋆']) {
    for (let i = 0; i < count; i++) {
        const el = document.createElement('div');
        el.className = 'sparkle-pop';
        el.textContent = symbols[i % symbols.length];
        el.style.left = `${x}px`; el.style.top = `${y}px`;
        document.body.appendChild(el);
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45, dist = 26 + Math.random() * 30;
        gsap.to(el, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 14, opacity: 0, scale: 0.55, duration: 0.65, ease: 'power2.out', onComplete: () => el.remove() });
    }
}

function miniConfetti(x, y, count = 28) {
    const colors = ['#ff69b4', '#ffe885', '#ff8ec7', '#7bdff2', '#b2f7ef', '#ffffff'];
    for (let i = 0; i < count; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-pop';
        piece.style.left = `${x}px`; piece.style.top = `${y}px`;
        piece.style.background = colors[i % colors.length];
        document.body.appendChild(piece);
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1, dist = 60 + Math.random() * 110;
        gsap.to(piece, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist + 90, rotation: (Math.random() - 0.5) * 540, opacity: 0, duration: 1.1 + Math.random() * 0.45, ease: 'power2.out', onComplete: () => piece.remove() });
    }
}

document.addEventListener('pointerdown', (e) => softSparkle(e.clientX, e.clientY, 6));

if (titleEl) {
    titleEl.addEventListener('click', (e) => {
        gsap.fromTo(titleEl, { scale: 1, rotation: 0 }, { scale: 1.07, rotation: -1.6, duration: 0.13, yoyo: true, repeat: 3, ease: 'power1.inOut' });
        softSparkle(e.clientX, e.clientY, 9, ['✨', '💛', '🌸', '🎉']);
    });
}

if (isFinePointer) {
    let lastTrail = 0;
    const trailSymbols = ['✦', '✿', '⋆', '·'];
    window.addEventListener('pointermove', (e) => {
        if (customCursor) gsap.to(customCursor, { x: e.clientX, y: e.clientY, duration: 0.16, ease: 'power2.out' });
        const now = performance.now();
        if (now - lastTrail > 55) {
            lastTrail = now;
            const dot = document.createElement('div');
            dot.className = 'cursor-trail';
            dot.textContent = trailSymbols[(Math.random() * trailSymbols.length) | 0];
            dot.style.left = `${e.clientX + Math.random() * 10 - 5}px`;
            dot.style.top = `${e.clientY + Math.random() * 10 - 5}px`;
            dot.style.color = '#ff85c0';
            document.body.appendChild(dot);
            gsap.to(dot, { y: -14, opacity: 0, scale: 0.5, duration: 0.55, ease: 'power2.out', onComplete: () => dot.remove() });
        }
    });

    if (customCursor) {
        const hoverSel = 'button, .reason-card, .floating-sticker, .teddy-hug, h1';
        document.addEventListener('pointerover', (e) => { if (e.target.closest(hoverSel)) gsap.to(customCursor, { scale: 1.35, duration: 0.2 }); });
        document.addEventListener('pointerout',  (e) => { if (e.target.closest(hoverSel)) gsap.to(customCursor, { scale: 1, duration: 0.2 }); });
    }
}

function openPhotoZoom(src) {
    const lb = document.createElement('div');
    lb.className = 'photo-lightbox';
    lb.innerHTML = `<img src="${src}" alt="Zoom Photo"><span>Ketuk di mana saja untuk menutup</span>`;
    document.body.appendChild(lb);
    gsap.from(lb, { opacity: 0, duration: 0.22 });
    gsap.from(lb.querySelector('img'), { scale: 0.85, duration: 0.3, ease: 'back.out(1.4)' });
    lb.addEventListener('click', () => gsap.to(lb, { opacity: 0, duration: 0.2, onComplete: () => lb.remove() }));
}

if (teddyHug) {
    const hugNotes = ['Peluk virtual buat Buyuttt! 🧸💗', 'Semangat terus ya, calon orang sukses! ✨', 'Jangan lupa senyum hari ini 😊'];
    let hugIndex = 0;
    teddyHug.title = 'Ketuk bonekanya!';
    teddyHug.addEventListener('click', (e) => {
        gsap.fromTo(teddyHug, { scale: 1, rotation: 0 }, { scale: 1.14, rotation: -6, duration: 0.14, yoyo: true, repeat: 3, ease: 'power1.inOut' });
        softSparkle(e.clientX, e.clientY, 8, ['🧸', '💗', '✨', '🌸']);
        const bubble = document.createElement('div');
        bubble.className = 'hug-bubble';
        bubble.textContent = hugNotes[hugIndex++ % hugNotes.length];
        bubble.style.left = `${e.clientX}px`; bubble.style.top = `${e.clientY - 12}px`;
        document.body.appendChild(bubble);
        gsap.to(bubble, { y: -38, opacity: 0, duration: 1.45, ease: 'power2.out', onComplete: () => bubble.remove() });
        if (endingText) gsap.fromTo(endingText, { scale: 1 }, { scale: 1.1, duration: 0.18, yoyo: true, repeat: 1 });
    });
}

function createReasonCard(reason, direction = 1) {
    const card = document.createElement('div');
    card.className = 'reason-card';
    const photoList = Array.isArray(reason.photos) ? reason.photos : (reason.jpg ? [reason.jpg] : []);

    card.innerHTML = `<div class="image-overlay"><div class="photo-gallery ${photoList.length === 1 ? 'single' : ''}"></div></div><div class="reason-text">${reason.text}</div><div class="card-tap-hint">📷 Ketuk kartu untuk melihat foto</div>`;
    const gallery = card.querySelector('.photo-gallery');
    const hint = card.querySelector('.card-tap-hint');

    photoList.forEach((src, i) => {
        const img = document.createElement('img');
        img.src = src; img.alt = `Memory Photo ${i + 1}`; img.title = 'Klik foto untuk memperbesar';
        img.addEventListener('click', (e) => {
            if (card.classList.contains('show-image')) { e.stopPropagation(); openPhotoZoom(src); }
        });
        gallery.appendChild(img);
    });

    card.addEventListener('click', () => {
        const showing = card.classList.toggle('show-image');
        hint.style.display = showing ? 'none' : 'inline-block';
        gsap.fromTo(card, { scale: 0.95, y: 6 }, { scale: 1, y: 0, duration: 0.42, ease: 'elastic.out(1, 0.55)' });
        if (showing) {
            gsap.fromTo(gallery.querySelectorAll('img'), { opacity: 0, y: 18, scale: 0.88, rotation: -3 }, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.45, stagger: 0.09, ease: 'back.out(1.4)' });
        }
    });

    if (isFinePointer) {
        card.addEventListener('pointermove', (e) => {
            const r = card.getBoundingClientRect();
            gsap.to(card, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 7, rotateX: -((e.clientY - r.top) / r.height - 0.5) * 7, transformPerspective: 900, duration: 0.35, ease: 'power2.out' });
        });
        card.addEventListener('pointerleave', () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.45, ease: 'power2.out' }));
    }

    gsap.from(card, { opacity: 0, x: direction * 34, y: 20, scale: 0.94, duration: 0.5, ease: 'back.out(1.35)' });
    return card;
}

function displayNewReason(direction = 1) {
    if (isTransitioning) return;
    isTransitioning = true;
    const oldCard = reasonsContainer.querySelector('.reason-card');

    const renderNext = () => {
        reasonsContainer.innerHTML = '';
        reasonsContainer.appendChild(createReasonCard(reasons[currentReasonIndex], direction));
        if (reasonCounter) { reasonCounter.textContent = ''; reasonCounter.style.display = 'none'; }

        prevButton.style.opacity = currentReasonIndex === 0 ? '0' : '1';
        prevButton.style.pointerEvents = currentReasonIndex === 0 ? 'none' : 'auto';

        const isLast = currentReasonIndex === reasons.length - 1;
        shuffleButton.textContent = isLast ? 'Lanjut Moment Berharga' : 'Selanjutnya →';
        shuffleButton.classList.toggle('story-mode', isLast);
        if (isLast) {
            const rect = reasonsContainer.getBoundingClientRect();
            miniConfetti(rect.left + rect.width / 2, rect.top + 40, 28);
        }

        createFloatingElement();
        setTimeout(() => { isTransitioning = false; }, 420);
    };

    if (oldCard) gsap.to(oldCard, { opacity: 0, x: direction * -26, duration: 0.22, ease: 'power2.in', onComplete: renderNext });
    else renderNext();
}

function goNext() {
    if (isTransitioning) return;
    if (currentReasonIndex === reasons.length - 1) {
        const r = shuffleButton.getBoundingClientRect();
        miniConfetti(r.left + r.width / 2, r.top, 30);
        gsap.to('body', { opacity: 0, duration: 0.85, onComplete: () => { window.location.href = 'last.html'; } });
        return;
    }
    gsap.fromTo(shuffleButton, { scale: 1 }, { scale: 1.08, y: -4, duration: 0.14, yoyo: true, repeat: 1, ease: 'power1.out' });
    currentReasonIndex++;
    displayNewReason(1);
}

function goPrev() {
    if (isTransitioning || currentReasonIndex === 0) return;
    gsap.fromTo(prevButton, { scale: 1 }, { scale: 1.08, y: -4, duration: 0.14, yoyo: true, repeat: 1, ease: 'power1.out' });
    currentReasonIndex--;
    displayNewReason(-1);
}

[shuffleButton, prevButton].forEach((b) => {
    if (!b) return;
    b.addEventListener('mouseenter', () => gsap.to(b, { y: -3, scale: 1.04, duration: 0.2, ease: 'power2.out' }));
    b.addEventListener('mouseleave', () => gsap.to(b, { y: 0, scale: 1, duration: 0.2, ease: 'power2.out' }));
});

shuffleButton.addEventListener('click', goNext);
prevButton.addEventListener('click', goPrev);
window.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') goNext(); else if (e.key === 'ArrowLeft') goPrev(); });
reasonsContainer.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
reasonsContainer.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 55) dx < 0 ? goNext() : goPrev();
}, { passive: true });

function createFloatingElement() {
    const stickers = ['🎈', '🌸', '🦋', '🍰', '✨', '💗', '✿'];
    const el = document.createElement('div');
    el.className = 'floating-sticker';
    el.textContent = stickers[(Math.random() * stickers.length) | 0];
    el.style.left = `${10 + Math.random() * (window.innerWidth - 60)}px`;
    el.style.top = `${window.innerHeight + 20}px`;
    el.style.fontSize = `${Math.random() * 10 + 22}px`;
    el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        softSparkle(e.clientX, e.clientY, 9, ['✨', '💗', '🌸', '🎉']);
        gsap.to(el, { scale: 1.6, opacity: 0, duration: 0.2, onComplete: () => el.remove() });
    });
    document.body.appendChild(el);
    gsap.to(el, { y: -(window.innerHeight + 120), x: (Math.random() - 0.5) * 80, rotation: (Math.random() - 0.5) * 40, duration: Math.random() * 6 + 9, ease: 'none', onComplete: () => el.remove() });
}

setInterval(createFloatingElement, 2000);
displayNewReason(1);