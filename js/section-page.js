import { initCursor } from './cursor.js';
import { initPetals } from './petals.js';
import { loadContent, applyStaticContent } from './content.js';

initCursor();
initPetals();
document.body.classList.add('is-entered');
document.querySelector('#experience')?.setAttribute('aria-hidden', 'false');

async function initializeSectionPage() {
  try {
    const content = await loadContent();
    applyStaticContent(content);
    document.documentElement.classList.remove('content-pending');
  } catch (error) {
    document.documentElement.classList.remove('content-pending');
    console.error('[月令] 分頁文字資料載入失敗，請確認 content.json。', error);
  }
}
initializeSectionPage();
