// 桌面游標花瓣尾跡。依月份主題使用柔粉、杏白、淡金與葉綠色，不再使用星光或氣泡。
export function initCursor() {
  const layer = document.querySelector('#cursorLayer');
  if (!layer || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const maxParticles = 54;
  const palette = ['#e9b5b4', '#f0d8c0', '#e1c78b', '#e9cbd3', '#c4d0ad'];
  let lastX = 0, lastY = 0, lastTime = 0, particleCount = 0;

  window.addEventListener('pointermove', (event) => {
    const now = performance.now();
    if (now - lastTime < 18) return;
    const dx = event.clientX - lastX, dy = event.clientY - lastY;
    if (Math.hypot(dx, dy) < 3.2) return;
    lastX = event.clientX; lastY = event.clientY; lastTime = now;

    const petal = document.createElement('span');
    const isBlossom = particleCount % 8 === 4;
    const size = isBlossom ? 9 + Math.random() * 5 : 7 + Math.random() * 8;
    const life = 1050 + Math.random() * 700;
    petal.className = `cursor-petal${isBlossom ? ' cursor-petal--blossom' : ''}`;
    petal.style.left = `${event.clientX}px`;
    petal.style.top = `${event.clientY}px`;
    petal.style.setProperty('--petal-size', `${size}px`);
    petal.style.setProperty('--petal-life', `${life}ms`);
    petal.style.setProperty('--petal-color', palette[Math.floor(Math.random() * palette.length)]);
    petal.style.setProperty('--petal-rotate', `${Math.random() * 360}deg`);
    petal.style.setProperty('--petal-drift', `${(Math.random() - .5) * 54}px`);
    petal.style.setProperty('--petal-rise', `${18 + Math.random() * 38}px`);
    layer.appendChild(petal);
    particleCount += 1;
    while (layer.childElementCount > maxParticles) layer.firstElementChild?.remove();
    petal.addEventListener('animationend', () => petal.remove(), { once: true });
  }, { passive: true });
}
