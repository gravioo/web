const cursor = document.querySelector('.cursor');
document.addEventListener('mousemove', (e) => {
    if (!cursor) return;
    cursor.style.left = `${e.clientX}px`;
    cursor.style.top = `${e.clientY}px`;
});

const music = document.getElementById('bg-music');
if (music) {
    music.volume = 0.6;
    document.body.addEventListener('click', () => music.play().catch(() => {}), { once: true });
}

const greetingText = '“Semoga kamu selalu kuat di setiap prosesnya.”';
const greetingEl = document.querySelector('.greeting');
let charIndex = 0;

function typeGreeting() {
    if (greetingEl && charIndex < greetingText.length) {
        greetingEl.textContent += greetingText[charIndex++];
        setTimeout(typeGreeting, 80);
    }
}

const floatingIcons = ['>⩊<', '♡', '𐙚', '☘︎', '❀', '⏾'];
function createFloating() {
    const el = document.createElement('div');
    el.className = 'floating';
    el.textContent = floatingIcons[(Math.random() * floatingIcons.length) | 0];
    el.style.left = `${Math.random() * 100}vw`;
    el.style.top = `${Math.random() * 100}vh`;
    el.style.fontSize = `${Math.random() * 10 + 15}px`;
    document.body.appendChild(el);

    gsap.to(el, {
        y: -500,
        x: Math.random() * 100 - 50,
        rotation: Math.random() * 360,
        duration: Math.random() * 5 + 5,
        opacity: 1,
        ease: 'none',
        onComplete: () => el.remove()
    });
}

window.addEventListener('load', () => {
    gsap.to('h1', { opacity: 1, duration: 1, y: 20, ease: 'bounce.out' });
    gsap.to('.cta-button', { opacity: 1, duration: 1, y: -20, ease: 'back.out' });
    typeGreeting();
    setInterval(createFloating, 1000);
});

document.querySelectorAll('.cta-button').forEach((btn) => {
    btn.addEventListener('mouseenter', () => gsap.to(btn, { scale: 1.1, duration: 0.3 }));
    btn.addEventListener('mouseleave', () => gsap.to(btn, { scale: 1, duration: 0.3 }));
    btn.addEventListener('click', () => {
        gsap.to('body', {
            opacity: 0,
            duration: 1,
            onComplete: () => { window.location.href = 'cause.html'; }
        });
    });
});