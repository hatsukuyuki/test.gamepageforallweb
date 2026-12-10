import { initCursor } from './cursor.js';
import { initPetals } from './petals.js';
import { loadContent, applyStaticContent, getContentText } from './content.js';

initCursor();
initPetals();
document.body.classList.add('is-entered');
document.querySelector('#experience')?.setAttribute('aria-hidden', 'false');

const SEASONS = [
  { id: 'spring', key: '春', flowerIds: ['01', '02', '03'] },
  { id: 'summer', key: '夏', flowerIds: ['04', '05', '06'] },
  { id: 'autumn', key: '秋', flowerIds: ['07', '08', '09'] },
  { id: 'winter', key: '冬', flowerIds: ['10', '11', '12'] }
];

function safeText(content, key, fallback = '') {
  try {
    return getContentText(content, key);
  } catch (_) {
    return fallback;
  }
}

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

function initSeasonExplorer(content) {
  const tabsEl = document.querySelector('#seasonTabs');
  const enEl = document.querySelector('#seasonEn');
  const titleEl = document.querySelector('#seasonTitle');
  const descEl = document.querySelector('#seasonDesc');
  const flowersEl = document.querySelector('#seasonFlowers');
  if (!tabsEl || !flowersEl) return;

  const linkLabel = safeText(content, '劇情主題｜四季花箋｜查看角色提示', '前往角色圖鑑 →');
  let activeIndex = 0;

  function renderSeason(index) {
    activeIndex = index;
    const season = SEASONS[index];
    const prefix = `劇情主題｜四季｜${season.key}`;

    tabsEl.querySelectorAll('.season-tab').forEach((btn, idx) => {
      const isSelected = idx === index;
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });

    if (enEl) enEl.textContent = safeText(content, `${prefix}｜英文標示`);
    if (titleEl) titleEl.textContent = safeText(content, `${prefix}｜章節標題`);
    if (descEl) descEl.textContent = safeText(content, `${prefix}｜說明`);

    flowersEl.innerHTML = '';
    season.flowerIds.forEach((id) => {
      const month = safeText(content, `花精${id}｜月份`);
      const flower = safeText(content, `花精${id}｜花名`);
      const subtitle = safeText(content, `花精${id}｜角色副標題`);
      const language = safeText(content, `花精${id}｜花語意象（目前顯示於花語欄位）`);
      const quote = safeText(content, `花精${id}｜角色代表句`);

      const card = document.createElement('a');
      card.className = 'season-flower';
      card.href = 'characters.html';

      const meta = document.createElement('div');
      meta.className = 'season-flower__meta';
      const monthSpan = document.createElement('span');
      monthSpan.textContent = month;
      const langSpan = document.createElement('span');
      langSpan.textContent = language;
      meta.append(monthSpan, langSpan);

      const name = document.createElement('h4');
      name.className = 'season-flower__name';
      name.textContent = flower;

      const sub = document.createElement('p');
      sub.className = 'season-flower__sub';
      sub.textContent = subtitle;

      const quoteP = document.createElement('p');
      quoteP.className = 'season-flower__quote';
      quoteP.textContent = quote;

      const link = document.createElement('span');
      link.className = 'season-flower__link';
      link.textContent = linkLabel;

      card.append(meta, name, sub, quoteP, link);
      flowersEl.appendChild(card);
    });
  }

  tabsEl.innerHTML = '';
  SEASONS.forEach((season, index) => {
    const prefix = `劇情主題｜四季｜${season.key}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'season-tab';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-controls', 'seasonPanel');
    btn.setAttribute('aria-selected', String(index === 0));
    btn.tabIndex = index === 0 ? 0 : -1;

    const nameSpan = document.createElement('span');
    nameSpan.className = 'season-tab__name';
    nameSpan.textContent = safeText(content, `${prefix}｜名稱`, season.key);

    const monthsSpan = document.createElement('span');
    monthsSpan.className = 'season-tab__months';
    monthsSpan.textContent = safeText(content, `${prefix}｜月份範圍`);

    btn.append(nameSpan, monthsSpan);
    btn.addEventListener('click', () => renderSeason(index));
    btn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const next = (activeIndex + 1) % SEASONS.length;
        renderSeason(next);
        tabsEl.children[next]?.focus();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prev = (activeIndex - 1 + SEASONS.length) % SEASONS.length;
        renderSeason(prev);
        tabsEl.children[prev]?.focus();
      }
    });

    tabsEl.appendChild(btn);
  });

  renderSeason(0);
}

async function initializeWorldPage() {
  try {
    const content = await loadContent();
    applyStaticContent(content);
    initSeasonExplorer(content);
    initScrollReveal();
    document.documentElement.classList.remove('content-pending');
  } catch (error) {
    document.documentElement.classList.remove('content-pending');
    console.error('[月令] 劇情主題頁文字資料載入失敗，請確認 content.json。', error);
  }
}

initializeWorldPage();
