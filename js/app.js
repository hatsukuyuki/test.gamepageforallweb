import { initIntro } from './intro.js';
import { initCarousel } from './carousel.js';
import { initCursor } from './cursor.js';
import { initPetals } from './petals.js';
import { loadContent, applyStaticContent } from './content.js';
import { buildCharacters } from './data.js';
import { prepareTextAssets } from './text-assets.js';

// 先初始化主視覺點擊，避免 JSON 或 SVG 載入較慢時，使用者點擊沒有反應。
let carousel = null;
let carouselReady = false;
const hasIntro = Boolean(document.querySelector('#intro'));
let introAlreadyEntered = !hasIntro;

if (hasIntro) {
  initIntro({ onEnter: () => {
    introAlreadyEntered = true;
    if (carouselReady) carousel.enable();
  }});
} else {
  // 獨立角色分頁直接顯示圖鑑，不再重複播放首頁主視覺。
  document.body.classList.add('is-entered');
  document.querySelector('#experience')?.setAttribute('aria-hidden', 'false');
}
initCursor();
initPetals();

async function initializeWebsite() {
  try {
    const content = await loadContent();
    applyStaticContent(content);
    // 先套用 JSON 文案，再解除初始隱藏，避免角色頁載入時閃出 HTML 預設文案。
    document.documentElement.classList.remove('content-pending');
    const assetUrls = await prepareTextAssets(content);
    const characters = buildCharacters(content, assetUrls);
    carousel = initCarousel({
      content,
      characters,
      cardBack: assetUrls.get('assets/images/card-back.svg')
    });
    carouselReady = true;
    if (introAlreadyEntered) carousel.enable();
  } catch (error) {
    // 若資料載入失敗，解除隱藏以顯示 HTML 預設文案，避免入口文字永久消失。
    document.documentElement.classList.remove('content-pending');
    console.error('[月令花精] 網站文字資料載入失敗，請確認 content.json 與素材路徑。', error);
  }
}

initializeWebsite();
