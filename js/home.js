import { initIntro } from './intro.js';
import { initCursor } from './cursor.js';
import { initPetals } from './petals.js';
import { loadContent, applyStaticContent } from './content.js';
import { initFlowerNav } from './flower-nav.js';

const INTRO_KEY = 'yuelingIntroEntered';
const intro = document.querySelector('#intro');
const experience = document.querySelector('#experience');
const introAlreadySeen = document.documentElement.classList.contains('intro-seen');

initCursor();
initPetals();

if (introAlreadySeen) {
  // 已經看過開場：切回遊戲玩法頁時直接顯示，不再重播主視覺。
  if (intro) intro.hidden = true;
  document.body.classList.add('is-entered');
  experience?.setAttribute('aria-hidden', 'false');
} else {
  initIntro({
    onEnter: () => {
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (_) {}
      experience?.setAttribute('aria-hidden', 'false');
    }
  });
}

async function initializeHome() {
  try {
    const content = await loadContent();
    applyStaticContent(content);
    initFlowerNav();
    document.documentElement.classList.remove('content-pending');
  } catch (error) {
    document.documentElement.classList.remove('content-pending');
    console.error('[月令] 首頁文字資料載入失敗，請確認 content.json。', error);
  }
}

initializeHome();
