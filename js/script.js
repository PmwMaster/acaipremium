// AÇAÍ PREMIUM - SCRIPT PRINCIPAL

// ─── PRELOADER ───────────────────────────────────────────────
const preloader = document.getElementById('preloader');
const loaderBar  = document.getElementById('loaderBar');
let loadedImages = 0;

const bgElement  = document.querySelector('.hero-bg-animation');
const frameCount = 25;
const frames     = [];

function preloadImages() {
    for (let i = 1; i <= frameCount; i++) {
        const img = new Image();
        img.src = `imagens/ezgif-frame-${i.toString().padStart(3,'0')}.png`;
        img.onload = () => {
            loadedImages++;
            if (loaderBar) loaderBar.style.width = `${(loadedImages / frameCount) * 100}%`;
            if (loadedImages === frameCount) setTimeout(hidePreloader, 400);
        };
        img.onerror = () => {
            loadedImages++;
            if (loadedImages === frameCount) setTimeout(hidePreloader, 400);
        };
        frames.push(img);
    }
}

function hidePreloader() {
    if (preloader) {
        preloader.style.opacity     = '0';
        preloader.style.visibility  = 'hidden';
        document.body.classList.remove('overflow-hidden');
    }
}

// ─── ANIMAÇÃO DE SCROLL (FRAMES) ─────────────────────────────
function updateFrame() {
    const scrollTop    = window.pageYOffset || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
    const fraction     = scrollHeight > 0 ? Math.max(0, Math.min(scrollTop / scrollHeight, 1)) : 0;
    const frameIndex   = Math.min(frameCount - 1, Math.floor(fraction * frameCount));

    if (frames[frameIndex]?.complete && frames[frameIndex].src) {
        if (bgElement) bgElement.style.backgroundImage = `url('${frames[frameIndex].src}')`;
    }

    document.querySelectorAll('.reveal').forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight - 80) {
            el.classList.add('active');
        }
    });
}

// ─── CARROSSEL ───────────────────────────────────────────────
const carouselItems  = Array.from(document.querySelectorAll('.carousel-item'));
const flavorName     = document.getElementById('currentFlavorName');
const flavorDesc     = document.getElementById('currentFlavorDesc');
const flavorPrice    = document.getElementById('currentFlavorPrice');
const orderButton    = document.getElementById('orderButton');
const flavorInfoBox  = document.querySelector('.flavor-info');
const whatsappNumber = '5511999999999';

let currentIndex = 0;
let isAnimating  = false;

// Retorna o item na posição relativa ao currentIndex
function getItem(offset) {
    return carouselItems[(currentIndex + offset + carouselItems.length) % carouselItems.length];
}

// Remove transforms inline (usados durante o drag) e restaura classes CSS
function resetInlineTransforms() {
    carouselItems.forEach(item => {
        item.style.transform  = '';
        item.style.opacity    = '';
        item.style.filter     = '';
        item.style.transition = '';
    });
}

// Aplica classes de posição (active / prev / next)
function applyClasses() {
    carouselItems.forEach((item, i) => {
        item.classList.remove('active', 'prev', 'next');
        const offset = (i - currentIndex + carouselItems.length) % carouselItems.length;
        if (offset === 0)                            item.classList.add('active');
        else if (offset === 1)                       item.classList.add('next');
        else if (offset === carouselItems.length - 1) item.classList.add('prev');
    });
}

function goTo(index) {
    if (isAnimating) return;
    isAnimating = true;

    resetInlineTransforms();
    currentIndex = (index + carouselItems.length) % carouselItems.length;
    applyClasses();
    updateInfo();

    // Libera o lock após a duração da transição CSS (1.4s)
    setTimeout(() => { isAnimating = false; }, 1400);
}

function updateInfo() {
    const item  = carouselItems[currentIndex];
    const name  = item.dataset.name;
    const price = item.dataset.price;
    const desc  = item.dataset.desc;

    flavorInfoBox.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    flavorInfoBox.style.opacity    = '0';
    flavorInfoBox.style.transform  = 'translateY(15px)';

    setTimeout(() => {
        if (flavorName)  flavorName.textContent  = name;
        if (flavorDesc)  flavorDesc.textContent  = desc;
        if (flavorPrice) flavorPrice.textContent = price;
        const msg = encodeURIComponent(`Olá! Gostaria de pedir o ${name} (R$ ${price}).`);
        if (orderButton) orderButton.href = `https://wa.me/${whatsappNumber}?text=${msg}`;

        flavorInfoBox.style.opacity   = '1';
        flavorInfoBox.style.transform = 'translateY(0)';
    }, 400);
}

// Botões Laterais Invisíveis
document.getElementById('prevBtn')?.addEventListener('click', () => goTo(currentIndex - 1));
document.getElementById('nextBtn')?.addEventListener('click', () => goTo(currentIndex + 1));

// ─── DRAG INTERATIVO (SEGUE O DEDO) ──────────────────────────
const flavorsSection = document.getElementById('flavors');

if (flavorsSection) {
    let startX  = 0;
    let startY  = 0;
    let dragging = false;
    let dragLocked = false; // trava drag vertical

    function getDragItems() {
        return {
            active: getItem(0),
            prev:   getItem(-1),
            next:   getItem(1),
        };
    }

    flavorsSection.addEventListener('touchstart', e => {
        if (isAnimating) return;
        startX   = e.touches[0].clientX;
        startY   = e.touches[0].clientY;
        dragging  = true;
        dragLocked = false;

        // Remove a animation CSS para que o drag manual não seja sobrescrito
        const { active, prev, next } = getDragItems();
        [active, prev, next].forEach(el => {
            if (!el) return;
            el.style.transition = 'none'; // Sem transição durante o drag
            el.style.animation  = 'none';
        });
    }, { passive: true });

    flavorsSection.addEventListener('touchmove', e => {
        if (!dragging || isAnimating) return;

        const dX = e.touches[0].clientX - startX;
        const dY = e.touches[0].clientY - startY;

        // Determina se o drag é horizontal ou vertical (só na primeira movimentação)
        if (!dragLocked) {
            if (Math.abs(dY) > Math.abs(dX)) {
                dragging = false; // Era vertical, cancela
                return;
            }
            dragLocked = true;
        }

        const trackWidth  = window.innerWidth;
        const progress    = dX / trackWidth; // -1 a 1
        const absProg     = Math.min(Math.abs(progress), 1);

        const { active, prev, next } = getDragItems();

        // Ativo: segue o dedo (diminui levemente em escala ao arrastar)
        const scale = 1.15 - absProg * 0.15; // 1.15 → 1.0
        active.style.transform = `translate3d(${dX}px, 0, 120px) scale(${scale})`;
        active.style.opacity   = `${1 - absProg * 0.4}`;

        if (dX < 0 && next) {
            // Arrastando para esquerda: próximo vem pela direita
            const nx = 100 + dX / trackWidth * 100; // 100% → 0%
            next.style.transform = `translate3d(${nx}%, 0, -150px) rotateY(-15deg)`;
            next.style.opacity   = `${absProg}`;
            next.style.filter    = `blur(${(1 - absProg) * 12}px)`;
        }

        if (dX > 0 && prev) {
            // Arrastando para direita: anterior vem pela esquerda
            const px = -100 + dX / trackWidth * 100; // -100% → 0%
            prev.style.transform = `translate3d(${px}%, 0, -150px) rotateY(15deg)`;
            prev.style.opacity   = `${absProg}`;
            prev.style.filter    = `blur(${(1 - absProg) * 12}px)`;
        }
    }, { passive: true });

    flavorsSection.addEventListener('touchend', e => {
        if (!dragging) return;
        dragging = false;

        const dX = e.changedTouches[0].clientX - startX;
        const dY = e.changedTouches[0].clientY - startY;

        // Reativa transições CSS
        const { active, prev, next } = getDragItems();
        const transitionCSS = 'transform 1.2s cubic-bezier(0.4, 0, 0.2, 1), opacity 1.2s ease, filter 1.2s ease';

        [active, prev, next].forEach(el => {
            if (!el) return;
            el.style.transition = transitionCSS;
            el.style.animation  = '';
        });

        // Threshold: 25% da largura da tela para confirmar o swipe
        const threshold = window.innerWidth * 0.25;

        if (Math.abs(dX) > Math.abs(dY) * 1.5 && Math.abs(dX) > threshold) {
            // Confirma o swipe
            resetInlineTransforms();
            goTo(dX < 0 ? currentIndex + 1 : currentIndex - 1);
        } else {
            // Cancela — volta para o estado original suavemente
            resetInlineTransforms();
            applyClasses();
        }
    }, { passive: true });
}

// ─── INICIALIZAÇÃO ────────────────────────────────────────────
preloadImages();
window.addEventListener('scroll', updateFrame, { passive: true });
window.addEventListener('DOMContentLoaded', () => {
    applyClasses();
    updateInfo();
    updateFrame();
});
window.addEventListener('load', () => {
    applyClasses();
    if (bgElement) bgElement.style.opacity = '1';
    setTimeout(hidePreloader, 3000);
});
