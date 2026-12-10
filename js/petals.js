// 背景中的少量自然飄落花瓣，與游標尾跡分開，避免干擾卡片互動。
export function initPetals() {
  const layer = document.querySelector('#ambientPetals');
  if (!layer) return;
  const palette = ['#e3b6b3', '#e9d4b8', '#d4c28c', '#d2a9b6', '#b8c5a6'];
  const count = window.matchMedia('(max-width: 760px)').matches ? 10 : 18;
  for (let i = 0; i < count; i += 1) {
    const petal = document.createElement('span');
    petal.className = 'ambient-petal';
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.setProperty('--petal-size', `${7 + Math.random() * 11}px`);
    petal.style.setProperty('--petal-duration', `${17 + Math.random() * 24}s`);
    petal.style.setProperty('--petal-delay', `${-Math.random() * 30}s`);
    petal.style.setProperty('--petal-color', palette[i % palette.length]);
    petal.style.setProperty('--petal-sway', `${-45 + Math.random() * 90}px`);
    layer.appendChild(petal);
  }
}
