// 花株導覽互動：預設只呈現花形；滑鼠移入或鍵盤聚焦花瓣時顯示對應頁面名稱。
export function initFlowerNav() {
  const nav = document.querySelector('.flower-nav');
  if (!nav) return;

  const info = nav.querySelector('.flower-nav__info');
  const infoTitle = nav.querySelector('.flower-nav__info-title');
  const infoSubtitle = nav.querySelector('.flower-nav__info-subtitle');
  const petals = [...nav.querySelectorAll('.flower-nav__petal')];
  if (!info || !infoTitle || !infoSubtitle || petals.length === 0) return;

  let activePetal = null;

  const hideInfo = () => {
    if (document.activeElement && petals.includes(document.activeElement)) return;
    activePetal?.classList.remove('is-hovered');
    activePetal = null;
    nav.classList.remove('has-active-petal');
    info.classList.remove('is-visible');
  };

  const showInfo = (petal) => {
    const title = petal.querySelector('.flower-nav__petal-copy strong')?.textContent?.trim() || petal.getAttribute('aria-label') || '';
    const subtitle = petal.querySelector('.flower-nav__petal-copy small')?.textContent?.trim() || '';
    const navRect = nav.getBoundingClientRect();
    const petalRect = petal.getBoundingClientRect();

    infoTitle.textContent = title;
    infoSubtitle.textContent = subtitle;
    info.classList.add('is-visible');
    activePetal?.classList.remove('is-hovered');
    activePetal = petal;
    activePetal.classList.add('is-hovered');
    nav.classList.add('has-active-petal');

    // 把提示框放在目前花瓣的外側，並限制在花株容器內。
    const panelWidth = info.offsetWidth || 156;
    const panelHeight = info.offsetHeight || 52;
    const petalCenterX = petalRect.left + petalRect.width / 2;
    const showOnRight = petalCenterX < navRect.left + navRect.width / 2;
    let left = showOnRight
      ? petalRect.right - navRect.left + 12
      : petalRect.left - navRect.left - panelWidth - 12;
    let top = petalRect.top + petalRect.height / 2 - navRect.top - panelHeight / 2;

    left = Math.max(4, Math.min(left, navRect.width - panelWidth - 4));
    top = Math.max(8, Math.min(top, navRect.height - panelHeight - 8));
    info.style.left = `${left}px`;
    info.style.top = `${top}px`;
  };

  petals.forEach((petal) => {
    petal.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      showInfo(petal);
    });
    petal.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'touch') return;
      if (activePetal === petal && document.activeElement !== petal) hideInfo();
    });
    petal.addEventListener('focus', () => showInfo(petal));
    petal.addEventListener('blur', () => {
      activePetal?.classList.remove('is-hovered');
      activePetal = null;
      nav.classList.remove('has-active-petal');
      info.classList.remove('is-visible');
    });
  });

  nav.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch' && !petals.includes(document.activeElement)) hideInfo();
  });
}
