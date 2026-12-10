import { getContentText } from './content.js';

// 負責將月令花精資料同步填入既有角色介紹節點；只替換文字，不更動版面結構。
export function initCharacterPanel(characters, content) {
  const section = document.querySelector('#characterSection');
  const art = document.querySelector('#characterArt');
  const artWrap = document.querySelector('.character-art-wrap');
  const nodes = {
    role: document.querySelector('#characterRole'), name: document.querySelector('#characterName'),
    flowerLine: document.querySelector('#characterFlowerLine'), tagline: document.querySelector('#characterTagline'),
    intro: document.querySelector('#characterIntro'), identity: document.querySelector('#characterIdentity'),
    personality: document.querySelector('#characterPersonality'), symbol: document.querySelector('#characterSymbol'),
    story: document.querySelector('#characterStory'), notes: document.querySelector('#characterNotes'), artIndex: document.querySelector('#characterArtIndex')
  };

  // 角色介紹浮現動畫結束後，自動平滑捲動到介紹區開頭。
  // 只在第二次點擊卡片、正式展開角色介紹時觸發；卡背輪轉不會觸發。
  function scrollToCharacterSection() {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    try {
      section.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
    } catch (error) {
      // 舊版 Safari 若不支援 scrollIntoView options，使用傳統捲動作為備援。
      const targetTop = Math.max(0, window.pageYOffset + section.getBoundingClientRect().top);
      window.scrollTo(0, targetTop);
    }
  }

  function scheduleCharacterScroll() {
    let completed = false;
    let fallbackTimer = 0;

    const finishReveal = (event) => {
      // 忽略子元素的動畫事件，只等待角色介紹區本身的浮現動畫。
      if (event && (event.target !== section || event.animationName !== 'profile-reveal')) return;
      if (completed) return;
      completed = true;
      section.removeEventListener('animationend', finishReveal);
      window.clearTimeout(fallbackTimer);
      // 留一小段緩衝，等浮現動畫完成後再開始捲動，避免兩段動態互相干擾。
      window.setTimeout(scrollToCharacterSection, 120);
    };

    section.addEventListener('animationend', finishReveal);
    // 若瀏覽器未派發 animationend（例如動畫被系統中斷），仍確保能完成自動捲動。
    fallbackTimer = window.setTimeout(() => finishReveal(), 1450);
  }

  function showCharacter(index, reveal = true) {
    const character = characters[index];
    if (!character) return;
    art.classList.add('is-changing');
    window.setTimeout(() => {
      art.src = character.portrait;
      art.alt = getContentText(content, '介面模板｜角色立繪替代文字', character);
      nodes.role.textContent = character.role;
      nodes.name.textContent = character.flower;
      nodes.flowerLine.textContent = getContentText(content, '介面模板｜角色花名行', character);
      nodes.tagline.textContent = character.tagline;
      nodes.intro.textContent = character.intro;
      nodes.identity.textContent = character.identity;
      nodes.personality.textContent = character.season;
      nodes.symbol.textContent = character.language;
      nodes.story.textContent = character.story;
      nodes.notes.textContent = character.notes;
      nodes.artIndex.textContent = getContentText(content, '介面模板｜角色立繪月份角標', character);
      document.documentElement.style.setProperty('--character-accent', character.color);
      document.documentElement.style.setProperty('--character-accent-deep', character.deep);
      artWrap.style.setProperty('--flower-mark-image', `url("${character.flowerMark}")`);
      art.classList.remove('is-changing');
    }, 220);

    if (reveal) {
      section.classList.add('is-visible', 'is-revealing');
      section.setAttribute('aria-hidden', 'false');
      scheduleCharacterScroll();
      window.setTimeout(() => section.classList.remove('is-revealing'), 1200);
    }
  }
  return { showCharacter };
}
