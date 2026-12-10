// 控制全螢幕主視覺淡出。整個主視覺都是點擊區，不建立實體按鈕。
export function initIntro({ onEnter }) {
  const intro = document.querySelector('#intro');
  const experience = document.querySelector('#experience');
  let entered = false;

  function enterSite() {
    if (entered) return;
    entered = true;
    intro.classList.add('is-leaving');
    document.body.classList.remove('is-intro');
    document.body.classList.add('is-entered');
    experience.setAttribute('aria-hidden', 'false');
    // 等待淡出動畫啟動後再開放輪播互動。
    window.setTimeout(() => {
      intro.hidden = true;
      onEnter?.();
    }, 1050);
  }

  document.body.classList.add('is-intro');
  intro.addEventListener('click', enterSite);
  intro.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') enterSite();
  });
}
