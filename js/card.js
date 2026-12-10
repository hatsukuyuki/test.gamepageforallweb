import { getContentText } from './content.js';

// 建立單張月令花精卡片。版面結構與原本 V8.3.1 相同，文字統一讀取 content.json。
export function createCard(character, backImage, onActivate, content) {
  const card = document.createElement('div');
  card.className = 'character-card is-hidden';
  card.dataset.characterId = String(character.id);
  card.dataset.index = String(character.id - 1);
  card.style.setProperty('--card-accent', character.color);
  card.style.setProperty('--card-accent-deep', character.deep);
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', getContentText(content, '介面模板｜選取卡片無障礙文字', character));
  card.innerHTML = `
    <div class="character-card__inner">
      <div class="character-card__face character-card__face--back">
        <img class="character-card__back-ground" alt="" draggable="false">
        <span class="character-card__back-month"></span>
        <img class="character-card__flower-mark" draggable="false">
        <span class="character-card__back-flower"></span>
        <span class="character-card__back-caption"></span>
      </div>
      <div class="character-card__face character-card__face--front">
        <img class="character-card__portrait" draggable="false">
        <img class="character-card__front-flower" alt="" draggable="false">
        <span class="character-card__number"></span>
        <span class="character-card__label"></span>
        <span class="character-card__flower-name"></span>
      </div>
    </div>`;

  // 透過 textContent 寫入使用者可編輯的文字，避免內容被當作 HTML 執行。
  const setText = (selector, value) => { card.querySelector(selector).textContent = value; };
  const setAlt = (selector, value) => { card.querySelector(selector).setAttribute('alt', value); };
  card.querySelector('.character-card__back-ground').src = backImage;
  setText('.character-card__back-month', character.month);
  const backMark = card.querySelector('.character-card__flower-mark');
  backMark.src = character.flowerMark;
  setAlt('.character-card__flower-mark', getContentText(content, '介面模板｜卡片紋章替代文字', character));
  setText('.character-card__back-flower', character.flower);
  setText('.character-card__back-caption', character.en);
  const portrait = card.querySelector('.character-card__portrait');
  portrait.src = character.image;
  setAlt('.character-card__portrait', getContentText(content, '介面模板｜卡片立繪替代文字', character));
  card.querySelector('.character-card__front-flower').src = character.flowerMark;
  setText('.character-card__number', getContentText(content, '介面模板｜卡片月份編號', {
    ...character, id: String(character.id).padStart(2, '0')
  }));
  setText('.character-card__label', character.flower);
  setText('.character-card__flower-name', getContentText(content, '介面｜卡片正面身份文字'));

  card.addEventListener('click', (event) => {
    if (card.dataset.suppressClick === 'true') {
      card.dataset.suppressClick = 'false';
      event.preventDefault();
      return;
    }
    onActivate(character.id - 1);
  });
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onActivate(character.id - 1);
    }
  });
  return card;
}
