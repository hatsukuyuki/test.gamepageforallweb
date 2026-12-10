import { initCursor } from './cursor.js';
import { initPetals } from './petals.js';
import { loadContent, applyStaticContent } from './content.js';

initCursor();
initPetals();
document.body.classList.add('is-entered');
document.querySelector('#experience')?.setAttribute('aria-hidden', 'false');

function initScrollReveal() {
  const targets = document.querySelectorAll('[data-reveal]');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach((el) => observer.observe(el));
}

async function initializeWorldPage() {
  try {
    const content = await loadContent();
    applyStaticContent(content);
    initScrollReveal();
    document.documentElement.classList.remove('content-pending');
  } catch (error) {
    document.documentElement.classList.remove('content-pending');
    console.error('[月令] 劇情主題頁文字資料載入失敗，請確認 content.json。', error);
  }
}

initializeWorldPage();
