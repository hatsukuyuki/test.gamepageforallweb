import { getContentText } from './content.js';
import { createCard } from './card.js';
import { initCharacterPanel } from './character.js';


// 取得目前裝置適合顯示的卡片數：桌面最多五張，手機三張。
function getVisibleRadius() {
  return window.matchMedia('(max-width: 760px)').matches ? 1 : 2;
}

// 取得循環索引的最短距離，確保從第 12 張可順暢回到第 1 張。
function getCircularOffset(index, activeIndex, total) {
  let offset = index - activeIndex;
  if (offset > total / 2) offset -= total;
  if (offset < -total / 2) offset += total;
  return offset;
}

// 依照使用者提供的單側月牙草圖配置五個卡位：
// 從上方偏左開始，沿弧線向下延伸至中央偏下，再往右側收起。
// 卡片本身維持直立；只有位置與大小沿弧線變化。
function getArcPosition(offset) {
  const mobile = window.matchMedia('(max-width: 760px)').matches;

  if (mobile) {
    // 手機保留三張卡片，將主卡片置中，左右卡片拉開至約 14% 與 86%，減少放大後的互相遮擋。
    const positions = {
      '-1': { x: 14, y: 32, scale: .82 },
      '0': { x: 50, y: 61, scale: 1 },
      '1': { x: 86, y: 85, scale: .80 }
    };
    return positions[String(offset)] || { x: 50, y: 61, scale: 1 };
  }

  // 桌面五個卡位依照原本單側月牙軌跡等比例向外展開，並將整組卡片中心移至舞台中央。
  // 這樣卡片加大後仍保有原本的非對稱弧線，不會全部擠在畫面右側。
  const positions = {
    // 稍微向左展開整組卡片，讓左側留白減少，但不增加卡片數或改變月牙輪廓。
    '-2': { x: 24, y: 19, scale: .68 },
    '-1': { x: 31, y: 47, scale: .86 },
    '0': { x: 47, y: 63, scale: 1 },
    '1': { x: 64, y: 65, scale: .82 },
    '2': { x: 78, y: 59, scale: .66 }
  };
  return positions[String(offset)] || { x: 50, y: 63, scale: 1 };
}

function setCardPosition(card, position, duration = true) {
  card.style.transitionDuration = duration ? '' : '0ms';
  card.style.left = `${position.x}%`;
  card.style.top = `${position.y}%`;
  card.style.transform = `translate(-50%, -50%) scale(${position.scale})`;
}

// 使用 Catmull-Rom 曲線讓卡片沿著既有月牙卡位平順移動。
// 路徑控制點直接取自輪播位置：桌面為 +2 → +1 → 0 → -1 → -2，
// 手機為 +1 → 0 → -1；因此收納方向與卡片輪播的旋轉方向一致。
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2*p0.x - 5*p1.x + 4*p2.x - p3.x) * t2 + (-p0.x + 3*p1.x - 3*p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2*p0.y - 5*p1.y + 4*p2.y - p3.y) * t2 + (-p0.y + 3*p1.y - 3*p2.y + p3.y) * t3)
  };
}

// 對單一數值使用 Catmull-Rom 插值，讓卡片縮放也沿曲線平順變化。
function catmullRomValue(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2*p0 - 5*p1 + 4*p2 - p3) * t2 + (-p0 + 3*p1 - 3*p2 + p3) * t3);
}

// 取得月牙軌跡上任意偏移量的位置。超出最外側卡位時沿切線自然延伸，
// 讓離場卡片可以繼續走弧線淡出，而不是從一個卡位直線切到另一個卡位。
// 桌面版只固定 V8.3 原本五個可見卡位；隱藏的七個節點會依實際舞台像素尺寸，
// 從這五個點反算同一個圓的圓心與半徑，再沿圓周補齊上半軌道。
// 這樣不會動到月牙造型，但左上離場尾卡會走到更高的位置，整體輪轉更接近正圓。
const DESKTOP_VISIBLE_NODES = [
  { x: 24, y: 19, scale: .68 }, // -2：月牙最上方（保留 V8.3 原位）
  { x: 31, y: 47, scale: .86 }, // -1
  { x: 47, y: 63, scale: 1.00 }, // 0：中央
  { x: 64, y: 65, scale: .82 }, // +1
  { x: 78, y: 59, scale: .66 } // +2：月牙右側
];
const DESKTOP_HIDDEN_SCALES = [.59, .55, .52, .50, .50, .54, .58];

// 手機版保留 V8.3 原本三張可見卡位；因三點幾乎共線，不使用桌面五點圓擬合，
// 只把隱藏上弧稍微提高，避免產生過大的圓半徑。
const MOBILE_ORBIT_NODES = [
  { x: 14, y: 32, scale: .82 }, // -1：月牙上端
  { x: 50, y: 61, scale: 1.00 }, // 0：中央
  { x: 86, y: 85, scale: .80 }, // +1：月牙右下
  { x: 92, y: 69, scale: .70 }, // +2：右側外緣
  { x: 91, y: 51, scale: .62 }, // +3
  { x: 83, y: 33, scale: .56 }, // +4
  { x: 71, y: 18, scale: .52 }, // +5
  { x: 68, y: 10, scale: .50 }, // +6：隱藏上弧稍微提高
  { x: 60, y: 5, scale: .51 },  // +7
  { x: 50, y: 3, scale: .56 },  // +8：隱藏上弧最高點
  { x: 38, y: 9, scale: .65 },  // +9
  { x: 28, y: 16, scale: .68 }  // +10：左上離場尾端提高
];

let orbitStageElement = null;
let desktopOrbitCache = null;

// 解 3×3 線性方程組（部分選主元高斯消去），供最小平方圓擬合使用。
function solveLinear3(matrix, vector) {
  const rows = matrix.map((row, index) => [...row, vector[index]]);
  for (let column = 0; column < 3; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < 3; row += 1) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    }
    if (Math.abs(rows[pivot][column]) < 1e-9) return null;
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    const divisor = rows[column][column];
    for (let cell = column; cell < 4; cell += 1) rows[column][cell] /= divisor;
    for (let row = 0; row < 3; row += 1) {
      if (row === column) continue;
      const factor = rows[row][column];
      for (let cell = column; cell < 4; cell += 1) rows[row][cell] -= factor * rows[column][cell];
    }
  }
  return rows.map((row) => row[3]);
}

// 以既有五個月牙卡位的像素座標做最小平方圓擬合。
function fitCircleToVisibleSlots(nodes, stageWidth, stageHeight) {
  const points = nodes.map((node) => ({
    x: node.x * stageWidth / 100,
    y: node.y * stageHeight / 100
  }));
  const rows = points.map(({ x, y }) => [2 * x, 2 * y, 1]);
  const values = points.map(({ x, y }) => x * x + y * y);
  const normal = Array.from({ length: 3 }, (_, row) =>
    Array.from({ length: 3 }, (_, column) =>
      rows.reduce((sum, valuesRow) => sum + valuesRow[row] * valuesRow[column], 0)
    )
  );
  const right = Array.from({ length: 3 }, (_, column) =>
    rows.reduce((sum, valuesRow, index) => sum + valuesRow[column] * values[index], 0)
  );
  const solution = solveLinear3(normal, right);
  if (!solution) return null;
  const [centerX, centerY, constant] = solution;
  const radiusSquared = centerX * centerX + centerY * centerY + constant;
  if (!Number.isFinite(radiusSquared) || radiusSquared <= 0) return null;
  return { centerX, centerY, radius: Math.sqrt(radiusSquared) };
}

// 生成桌面完整圓軌：+2 到 -2 之間留出 8 個等角段，補上右側、上方與左上隱藏弧線。
function buildDesktopOrbitNodes(stageWidth, stageHeight) {
  const visible = DESKTOP_VISIBLE_NODES.map((node) => ({ ...node }));
  const circle = fitCircleToVisibleSlots(visible, stageWidth, stageHeight);
  if (!circle) return [...visible, ...DESKTOP_HIDDEN_SCALES.map((scale, index) => ({
    x: [85, 86, 78, 66, 54, 44, 34][index],
    y: [46, 31, 17, 3, 0, 3, 8][index],
    scale
  }))];

  const { centerX, centerY, radius } = circle;
  const firstAngle = Math.atan2(
    (visible[0].y * stageHeight / 100) - centerY,
    (visible[0].x * stageWidth / 100) - centerX
  );
  const lastVisible = visible[visible.length - 1];
  const startAngle = Math.atan2(
    (lastVisible.y * stageHeight / 100) - centerY,
    (lastVisible.x * stageWidth / 100) - centerX
  );
  let endAngle = firstAngle;
  while (endAngle >= startAngle) endAngle -= Math.PI * 2;

  // node +2 到 node -2 之間共有 8 段；逐段等角補點，隱藏上弧便是同一個圓。
  const angleStep = (endAngle - startAngle) / (DESKTOP_HIDDEN_SCALES.length + 1);
  const hidden = DESKTOP_HIDDEN_SCALES.map((scale, index) => {
    const angle = startAngle + angleStep * (index + 1);
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    return {
      x: x / stageWidth * 100,
      y: y / stageHeight * 100,
      scale
    };
  });
  return [...visible, ...hidden];
}

// 依裝置取得完整軌道。桌面圓軌會依容器尺寸快取，視窗尺寸改變時自動重算。
function getOrbitConfig() {
  const mobile = window.matchMedia('(max-width: 760px)').matches;
  if (mobile) return { nodes: MOBILE_ORBIT_NODES, firstOffset: -1 };

  const rect = orbitStageElement?.getBoundingClientRect();
  const stageWidth = Math.max(1, rect?.width || window.innerWidth || 1400);
  const stageHeight = Math.max(1, rect?.height || window.innerHeight || 900);
  const cacheKey = `${Math.round(stageWidth)}x${Math.round(stageHeight)}`;
  if (!desktopOrbitCache || desktopOrbitCache.key !== cacheKey) {
    desktopOrbitCache = {
      key: cacheKey,
      nodes: buildDesktopOrbitNodes(stageWidth, stageHeight)
    };
  }
  return { nodes: desktopOrbitCache.nodes, firstOffset: -2 };
}

// 將任意 offset 轉成 12 個控制點中的循環位置，再以週期 Catmull-Rom
// 插值。這樣卡片從新月可見弧線離場後，會自然接到滿月的上半圈，
// 而不是在月牙端點沿切線直線飛走。
function getArcPositionAtOffset(offset) {
  const { nodes, firstOffset } = getOrbitConfig();
  const count = nodes.length;

  // 左上端的離場段使用明確的二次曲線控制：從可見月牙上端直接朝右上方內側弧線走，
  // 不再先往畫面左側外拋再折返。這一段同時被一般輪轉與最上方卡片收納動畫共用。
  // offset 從 firstOffset 走到 firstOffset - 1 時，progress 會由 0 增加到 1。
  if (offset <= firstOffset && offset >= firstOffset - 1) {
    const progress = firstOffset - offset;
    const start = nodes[0];
    const end = nodes[count - 1];
    // 依照離場端之後的下一個軌道節點推算控制點，讓這一段的尾端切線
    // 與後續滿月上弧方向一致；卡片會直接往內側右上方走，不會先向左外拋。
    const nextOnOrbit = nodes[count - 2];
    const control = {
      x: end.x - (nextOnOrbit.x - end.x) * .5,
      y: end.y - (nextOnOrbit.y - end.y) * .5
    };
    const inverse = 1 - progress;
    const easedScale = progress * progress * (3 - 2 * progress);
    return {
      x: inverse * inverse * start.x + 2 * inverse * progress * control.x + progress * progress * end.x,
      y: inverse * inverse * start.y + 2 * inverse * progress * control.y + progress * progress * end.y,
      scale: Math.max(.42, start.scale + (end.scale - start.scale) * easedScale)
    };
  }

  const wrapped = ((offset - firstOffset) % count + count) % count;
  const segment = Math.floor(wrapped);
  const t = wrapped - segment;
  const p0 = nodes[(segment - 1 + count) % count];
  const p1 = nodes[segment % count];
  const p2 = nodes[(segment + 1) % count];
  const p3 = nodes[(segment + 2) % count];
  const point = catmullRom(p0, p1, p2, p3, t);
  return {
    x: point.x,
    y: point.y,
    scale: Math.max(.42, catmullRomValue(p0.scale, p1.scale, p2.scale, p3.scale, t))
  };
}

// 建立卡片切換的弧線影格。離開可視範圍的卡片沿弧線向外走，並同步淡出；
// 新進入可視範圍的卡片則從弧線外側淡入，讓整體輪播不會像位置瞬間交換。
// 量測同一條月軌上兩個 offset 之間的實際像素長度。
// 收納時用它設定與一般輪轉相同的移動速度，不另造一套座標或時間曲線。
function measureOrbitPathLength(fromOffset, toOffset, stageWidth, stageHeight) {
  const distance = Math.abs(toOffset - fromOffset);
  const samples = Math.max(64, Math.ceil(distance * 80));
  let totalLength = 0;
  let previous = getArcPositionAtOffset(fromOffset);

  for (let index = 1; index <= samples; index += 1) {
    const progress = index / samples;
    const point = getArcPositionAtOffset(fromOffset + (toOffset - fromOffset) * progress);
    const dx = (point.x - previous.x) * stageWidth / 100;
    const dy = (point.y - previous.y) * stageHeight / 100;
    totalLength += Math.hypot(dx, dy);
    previous = point;
  }

  return totalLength;
}

function buildCarouselMotion(fromOffset, toOffset, fromOpacity, toOpacity, stageWidth, stageHeight, fadeStart = 0) {
  const distance = Math.abs(toOffset - fromOffset);
  const samples = Math.max(48, Math.ceil(distance * 64));
  const points = [];
  const distances = [0];
  let totalLength = 0;

  for (let index = 0; index <= samples; index += 1) {
    const progress = index / samples;
    const point = getArcPositionAtOffset(fromOffset + (toOffset - fromOffset) * progress);
    points.push({ ...point });
    if (index > 0) {
      const previous = points[index - 1];
      const dx = (point.x - previous.x) * stageWidth / 100;
      const dy = (point.y - previous.y) * stageHeight / 100;
      totalLength += Math.hypot(dx, dy);
      distances.push(totalLength);
    }
  }

  return points.map((point, index) => {
    // 以實際像素路徑長度作為動畫時間軸，卡片沿曲線移動時速度較均勻。
    const progress = totalLength > 0
      ? distances[index] / totalLength
      : index / Math.max(1, points.length - 1);
    // 一般輪轉預設從整段路徑開始淡入／淡出；收納可指定只在最後一段離場弧線淡出。
    const fadeProgressRaw = fadeStart >= 1
      ? (progress >= 1 ? 1 : 0)
      : Math.max(0, Math.min(1, (progress - fadeStart) / (1 - fadeStart)));
    const fadeProgress = fadeProgressRaw * fadeProgressRaw * (3 - 2 * fadeProgressRaw);
    const opacity = fromOpacity + (toOpacity - fromOpacity) * fadeProgress;
    const blur = (1 - Math.min(1, opacity)) * 2.6;
    return {
      left: `${point.x}%`,
      top: `${point.y}%`,
      transform: `translate(-50%, -50%) scale(${point.scale})`,
      opacity: Math.max(0, Math.min(1, opacity)),
      filter: `blur(${blur.toFixed(2)}px)`,
      offset: progress
    };
  });
}

// 收納不再使用獨立路徑；直接呼叫 buildCarouselMotion()，確保軌跡、方向及弧線完全一致。

// 依照 keyframe 的實際 offset 取樣，讓不支援 Web Animations API 的瀏覽器
// 也能沿著等距弧線移動，不會因為影格參數不均而忽快忽慢。
function sampleMotionFrame(keyframes, progress) {
  if (progress <= keyframes[0].offset) return keyframes[0];
  if (progress >= keyframes[keyframes.length - 1].offset) return keyframes[keyframes.length - 1];

  let upperIndex = keyframes.findIndex((frame) => frame.offset >= progress);
  if (upperIndex < 1) upperIndex = 1;
  const a = keyframes[upperIndex - 1];
  const b = keyframes[upperIndex];
  const span = Math.max(.000001, b.offset - a.offset);
  const t = (progress - a.offset) / span;
  const lerp = (start, end) => Number(start) + (Number(end) - Number(start)) * t;
  const aScale = Number(a.transform.match(/scale\(([-0-9.]+)\)/)?.[1] || 1);
  const bScale = Number(b.transform.match(/scale\(([-0-9.]+)\)/)?.[1] || 1);
  const aBlur = Number(a.filter.match(/blur\(([-0-9.]+)px\)/)?.[1] || 0);
  const bBlur = Number(b.filter.match(/blur\(([-0-9.]+)px\)/)?.[1] || 0);

  return {
    left: `${lerp(parseFloat(a.left), parseFloat(b.left))}%`,
    top: `${lerp(parseFloat(a.top), parseFloat(b.top))}%`,
    transform: `translate(-50%, -50%) scale(${lerp(aScale, bScale)})`,
    opacity: lerp(a.opacity, b.opacity),
    filter: `blur(${lerp(aBlur, bBlur)}px)`
  };
}

// 共用弧線動畫執行器。Safari 支援 Web Animations API 時使用原生動畫；
// 舊版或不支援時，以 requestAnimationFrame 播放同一組曲線影格。
function playPathAnimation(card, keyframes, duration, delay = 0) {
  if (typeof card.animate === 'function') {
    const animation = card.animate(keyframes, {
      duration,
      delay,
      easing: 'linear',
      fill: 'forwards'
    });
    return animation.finished.catch(() => {});
  }

  const startedAt = performance.now() + delay;
  return new Promise((resolve) => {
    const tick = (now) => {
      const elapsed = now - startedAt;
      if (elapsed < 0) {
        requestAnimationFrame(tick);
        return;
      }
      const progress = Math.min(1, elapsed / duration);
      const frame = sampleMotionFrame(keyframes, progress);
      card.style.left = frame.left;
      card.style.top = frame.top;
      card.style.transform = frame.transform;
      card.style.opacity = String(frame.opacity);
      card.style.filter = frame.filter;
      if (progress < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

export function initCarousel({ content, characters, cardBack }) {
  const text = (kind, variables = {}) => getContentText(content, kind, variables);
  const stage = document.querySelector('#carouselStage');
  orbitStageElement = stage;
  desktopOrbitCache = null;
  const field = document.querySelector('#cardField');
  const stageIndex = document.querySelector('#stageIndex');
  const hint = document.querySelector('#carouselHint');
  const panel = initCharacterPanel(characters, content);
  const cards = characters.map((character) => {
    const card = createCard(character, cardBack, selectCard, content);
    field.appendChild(card);
    return card;
  });

  let activeIndex = 0;
  let enabled = false;
  let animating = false;
  let switching = false; // 卡片輪播及翻面期間暫時鎖定點擊，避免連點跳過第二階段。
  let expanded = true;
  let pointerStart = null;
  let dragged = false;
  let resizeTimer = null;

  function updateIndex() {
    // 右下角以月份取代流水編號，並顯示花名，讓月份成為主要識別。
    stageIndex.querySelector('span').textContent = characters[activeIndex].month;
    stageIndex.querySelector('small').textContent = characters[activeIndex].flower;
    // 輪播切換時同步改變舞台微光色，讓目前月份帶出自己的花色。
    document.documentElement.style.setProperty('--character-accent', characters[activeIndex].color);
    document.documentElement.style.setProperty('--character-accent-deep', characters[activeIndex].deep);
  }

  function updateCardFace(card, showFront, animate = true) {
    const wasFront = card.classList.contains('is-front');
    if (wasFront === showFront) return null;
    if (!animate) {
      card.classList.toggle('is-front', showFront);
      return null;
    }

    // 翻面期間暫停外層 edge blur／半透明效果，避免 Safari 將內層 3D 正反面壓平成同一平面。
    card.classList.add('is-flipping');
    card.classList.toggle('is-front', showFront);

    const inner = card.querySelector('.character-card__inner');
    return new Promise((resolve) => {
      let completed = false;
      let fallbackTimer = 0;
      const finishFlip = (event) => {
        if (event && (event.target !== inner || !['transform', '-webkit-transform'].includes(event.propertyName))) return;
        if (completed) return;
        completed = true;
        inner.removeEventListener('transitionend', finishFlip);
        window.clearTimeout(fallbackTimer);
        card.classList.remove('is-flipping');
        resolve();
      };
      inner.addEventListener('transitionend', finishFlip);
      // 部分 Safari 情況下 transitionend 可能未派發，備援清理並完成鎖定。
      fallbackTimer = window.setTimeout(() => finishFlip(), 900);
    });
  }

  function renderCarousel({ immediate = false, animateFaces = true } = {}) {
    const radius = getVisibleRadius();
    const faceFlipPromises = [];
    cards.forEach((card, index) => {
      const offset = getCircularOffset(index, activeIndex, characters.length);
      const visible = Math.abs(offset) <= radius;
      card.classList.remove('is-selected', 'is-entering', 'is-gone');
      card.classList.toggle('is-hidden', !visible);
      const faceFlip = updateCardFace(card, offset === 0, animateFaces);
      if (faceFlip) faceFlipPromises.push(faceFlip);
      card.classList.toggle('is-active-slot', offset === 0);
      card.classList.toggle('is-edge', Math.abs(offset) === radius);
      card.setAttribute('aria-label', offset === 0
        ? text('介面模板｜中央卡片無障礙文字', characters[index])
        : text('介面模板｜非中央卡片無障礙文字', characters[index]));
      card.style.zIndex = String(20 - Math.abs(offset));
      card.style.visibility = visible ? 'visible' : 'hidden';
      card.style.opacity = visible ? (Math.abs(offset) === radius ? '.72' : '1') : '0';
      // 清除切換動畫留下的 inline filter，讓目前卡位的 edge 樣式重新接管模糊程度。
      card.style.removeProperty('filter');
      if (visible) setCardPosition(card, getArcPosition(offset), !immediate);
    });
    updateIndex();
    expanded = true;
    stage.classList.remove('is-animating', 'has-selection');
    hint.textContent = text('輪播提示｜初始提示');
    return Promise.all(faceFlipPromises);
  }

  // 卡片切換不直接交換 left/top，而是沿著新月可見弧線與隱藏的滿月上半軌道連續移動。
  // 離開可視範圍的卡片會沿完整軌道淡出，新進入卡片則從另一側沿弧線淡入。
  async function transitionCarousel(nextIndex) {
    if (switching || animating || !expanded || nextIndex === activeIndex) return;

    const previousActiveIndex = activeIndex;
    const radius = getVisibleRadius();
    const stageRect = stage.getBoundingClientRect();
    const animations = [];

    // 先記錄新舊索引偏移，避免更新 activeIndex 後失去原本的弧線位置。
    const oldOffsets = new Map();
    const newOffsets = new Map();
    cards.forEach((card) => {
      const index = Number(card.dataset.index);
      oldOffsets.set(card, getCircularOffset(index, previousActiveIndex, characters.length));
      newOffsets.set(card, getCircularOffset(index, nextIndex, characters.length));
    });

    activeIndex = nextIndex;
    switching = true;
    stage.classList.add('is-animating');
    hint.textContent = text('輪播提示｜切換中');
    updateIndex();

    cards.forEach((card) => {
      const oldOffset = oldOffsets.get(card);
      const newOffset = newOffsets.get(card);
      const wasVisible = Math.abs(oldOffset) <= radius;
      const willBeVisible = Math.abs(newOffset) <= radius;
      if (!wasVisible && !willBeVisible) return;

      const startOffset = oldOffset;
      const endOffset = newOffset;
      const startPosition = getArcPositionAtOffset(startOffset);
      const startOpacity = wasVisible ? (Math.abs(oldOffset) === radius ? .72 : 1) : 0;
      const endOpacity = willBeVisible ? (Math.abs(newOffset) === radius ? .72 : 1) : 0;

      card.classList.remove('is-hidden', 'is-gone', 'is-selected', 'is-entering');
      // 翻牌延後到整段月弧位移結束後，由 renderCarousel() 統一切換。
      // 避免 iOS Safari 同時合成外層 WAAPI 位移／濾鏡與內層 3D 翻面。
      card.classList.toggle('is-active-slot', newOffset === 0);
      card.classList.toggle('is-edge', willBeVisible && Math.abs(newOffset) === radius);
      card.style.visibility = 'visible';
      card.style.zIndex = String(newOffset === 0 ? 80 : 30 - Math.abs(newOffset));
      card.setAttribute('aria-label', newOffset === 0
        ? text('介面模板｜中央卡片切換後無障礙文字', characters[Number(card.dataset.index)])
        : text('介面模板｜非中央卡片無障礙文字', characters[Number(card.dataset.index)]));

      // 新進場卡片先放在月弧外側、透明度為 0；其他卡片從目前位置開始。
      card.style.left = `${startPosition.x}%`;
      card.style.top = `${startPosition.y}%`;
      card.style.transform = `translate(-50%, -50%) scale(${startPosition.scale})`;
      card.style.opacity = String(startOpacity);
      card.style.filter = `blur(${((1 - startOpacity) * 2.6).toFixed(2)}px)`;

      const distance = Math.abs(endOffset - startOffset);
      // 這段 duration 只負責沿月弧移動；翻牌會在所有位移完成後才開始。
      const duration = Math.max(840, Math.min(1160, 630 + distance * 220));
      const keyframes = buildCarouselMotion(
        startOffset, endOffset, startOpacity, endOpacity, stageRect.width, stageRect.height
      );

      if (typeof card.animate === 'function') {
        const animation = card.animate(keyframes, {
          duration,
          easing: 'linear',
          fill: 'forwards'
        });
        animations.push({ animation, card });
      } else {
        // 不支援 Web Animations API 的瀏覽器以 requestAnimationFrame 逐格沿曲線計算，
        // 保留弧線路徑，而不是退回 left/top 的直線 transition。
        const startedAt = performance.now();
        const fallback = new Promise((resolve) => {
          const tick = (now) => {
            const progress = Math.min(1, (now - startedAt) / duration);
            const frame = sampleMotionFrame(keyframes, progress);
            card.style.left = frame.left;
            card.style.top = frame.top;
            card.style.transform = frame.transform;
            card.style.opacity = String(frame.opacity);
            card.style.filter = frame.filter;
            if (progress < 1) requestAnimationFrame(tick);
            else resolve();
          };
          requestAnimationFrame(tick);
        });
        animations.push({ promise: fallback, card });
      }
    });

    await Promise.all(animations.map(({ animation, promise }) =>
      animation ? animation.finished.catch(() => {}) : promise
    ));

    // 先取消移動動畫，再用正式卡位渲染；等待翻牌完成後才解除點擊鎖定。
    animations.forEach(({ animation }) => animation?.cancel());
    await renderCarousel({ immediate: true });
    hint.textContent = text('輪播提示｜中央已選取');
    switching = false;
  }

  async function reopenCarousel() {
    if (animating || expanded || switching) return;
    switching = true;
    panelSectionReset();
    cards.forEach((card) => {
      card.getAnimations?.().forEach((animation) => animation.cancel());
      card.style.removeProperty('left');
      card.style.removeProperty('top');
      card.style.removeProperty('transform');
      card.style.removeProperty('opacity');
      card.style.removeProperty('visibility');
      card.style.removeProperty('filter');
      card.classList.remove('is-gone', 'is-selected', 'is-entering');
    });
    await renderCarousel({ immediate: false });
    hint.textContent = text('輪播提示｜初始提示');
    switching = false;
  }

  function panelSectionReset() {
    const section = document.querySelector('#characterSection');
    section.classList.remove('is-visible', 'is-revealing');
    section.setAttribute('aria-hidden', 'true');
  }

  function selectCard(index) {
    if (!enabled || animating || switching) return;

    if (!expanded) {
      // 角色介紹已展開時，點擊主卡片可回到輪播；不直接切換角色內容。
      if (index === activeIndex) reopenCarousel();
      return;
    }

    if (index !== activeIndex) {
      // 第一段操作：點擊卡背只會沿著月牙曲線輪播至中央，不會直接打開角色介紹。
      transitionCarousel(index);
      return;
    }

    // 第二段操作：只有再次點擊中央正面卡片，才開始角色登場動畫與介紹。
    runEntranceAnimation(index);
  }

  // 點擊選中卡片後：主卡片移至中央；其他卡片沿一般輪轉相同的月軌方向持續向上離場。
  // 不把卡片收斂到同一點，也不在右下方補入新卡片。
  async function runEntranceAnimation(selectedIndex) {
    animating = true;
    expanded = false;
    stage.classList.add('is-animating');
    hint.textContent = text('輪播提示｜展開角色');

    const selected = cards[selectedIndex];
    const others = cards.filter((card) => card !== selected && !card.classList.contains('is-hidden'));
    const stageRect = stage.getBoundingClientRect();

    // 保留目前的卡片視覺狀態，確保收納動畫從原卡位自然接續。
    cards.forEach((card) => card.classList.add('is-entering'));

    // 主卡片先移到中央並放大，層級高於其他收納中的卡片。
    selected.classList.add('is-selected', 'is-front');
    selected.classList.remove('is-hidden');
    selected.style.visibility = 'visible';
    selected.style.opacity = '1';
    // 主卡片固定在最上層；收納中的卡片即使重疊，也不能蓋過它。
    selected.style.zIndex = '1000';
    selected.style.transitionDuration = '.9s';
    selected.style.left = '50%';
    selected.style.top = '46%';
    selected.style.transform = 'translate(-50%, -50%) scale(1.23)';

    // 等主卡片定位完成，再讓其他卡片沿原本月牙的方向開始移動。
    await wait(760);

    const radius = getVisibleRadius();
    const { firstOffset } = getOrbitConfig();
    // 一般「向上輪轉」是 offset 遞減；最上方可見卡片再前進一格即為離場點。
    // 桌面離場點為 -3，手機為 -2，與一般輪轉離場的 offset 完全一致。
    const exitOffset = firstOffset - 1;
    const stageWidth = stageRect.width;
    const stageHeight = stageRect.height;
    const total = characters.length;

    // 每張非選中卡片沿同一方向持續繞行，直到各自抵達左上離場點。
    // 不把它們收斂到同一個位置，也不建立右下角的新卡片補位。
    const stepsUntilExit = (offset) => {
      const steps = ((offset - exitOffset) % total + total) % total;
      return steps === 0 ? total : steps;
    };

    // 量測整條軌道各一格的平均像素長度，以同一移動速度推算多段路徑的時長。
    let fullOrbitLength = 0;
    for (let step = 0; step < total; step += 1) {
      const from = firstOffset - step;
      fullOrbitLength += measureOrbitPathLength(from, from - 1, stageWidth, stageHeight);
    }
    const averageStepLength = Math.max(1, fullOrbitLength / total);
    const stepDuration = 50;
    const exitSegmentLength = measureOrbitPathLength(
      exitOffset + 1, exitOffset, stageWidth, stageHeight
    );

    const movementItems = others.map((card) => {
      const offset = getCircularOffset(Number(card.dataset.index), selectedIndex, total);
      const steps = stepsUntilExit(offset);
      const endOffset = offset - steps;
      const pathLength = measureOrbitPathLength(offset, endOffset, stageWidth, stageHeight);
      // 直到進入最後一格左上離場弧線才淡出；前面的路段維持卡片原有清晰度。
      const fadeStart = Math.max(0, Math.min(.98,
        (pathLength - exitSegmentLength) / Math.max(1, pathLength)
      ));
      const startOpacity = Math.abs(offset) === radius ? .72 : 1;
      const keyframes = buildCarouselMotion(
        offset, endOffset, startOpacity, 0,
        stageWidth, stageHeight, fadeStart
      );
      const duration = Math.max(400, Math.round((pathLength / averageStepLength) * stepDuration));
      return { card, keyframes, offset, duration };
    }).sort((a, b) => b.offset - a.offset);

    movementItems.forEach(({ card }, order) => {
      // 被選中的卡片固定在最上層；其他卡片保持原有前後層次。
      card.style.zIndex = String(24 + order);
      card.style.visibility = 'visible';
    });

    // 與一般輪轉共用 getArcPositionAtOffset() 及 buildCarouselMotion()，
    // 所有現有卡片都沿 offset 遞減方向移動；唯一差異是收納模式不補入右下角新卡片。
    const movementPromises = movementItems.map(({ card, keyframes, duration }) =>
      playPathAnimation(card, keyframes, duration)
    );
    await Promise.all(movementPromises);

    // 每張卡片在左上弧線離場點已完全透明，完成後隱藏，保留被選中的主卡。
    others.forEach((card) => {
      card.classList.add('is-gone');
      card.style.opacity = '0';
      card.style.visibility = 'hidden';
      card.style.filter = 'blur(0px)';
    });

    selected.classList.remove('is-entering');
    selected.style.transitionDuration = '';
    selected.style.left = '50%';
    selected.style.top = '46%';
    selected.style.transform = 'translate(-50%, -50%) scale(1.23)';
    stage.classList.remove('is-animating');
    stage.classList.add('has-selection');
    hint.textContent = text('輪播提示｜返回輪播');
    panel.showCharacter(selectedIndex, true);
    animating = false;
  }

  function wait(ms) { return new Promise((resolve) => window.setTimeout(resolve, ms)); }

  // Pointer Events 同時處理滑鼠拖曳與手機觸控滑動。
  field.addEventListener('pointerdown', (event) => {
    if (!enabled || animating || switching || !expanded) return;
    if (event.target.closest('.character-card') && event.pointerType === 'mouse' && event.button !== 0) return;
    pointerStart = { x: event.clientX, y: event.clientY, time: performance.now() };
    dragged = false;
    // 不在容器上 setPointerCapture，避免觸控點擊的 click target 被改成父層。
    // move/up 改由 window 接收，拖曳超出輪播區時仍能完成手勢判斷。
  });
  window.addEventListener('pointermove', (event) => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.12) dragged = true;
  }, { passive: true });
  window.addEventListener('pointerup', (event) => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    const elapsed = performance.now() - pointerStart.time;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.08) {
      const nextIndex = (activeIndex + (dx < 0 ? 1 : -1) + characters.length) % characters.length;
      transitionCarousel(nextIndex);
      // 防止 pointerup 後瀏覽器把拖曳辨識成卡片 click。
    }
    // 拖曳或滑動完成後，短暫攔截卡片 click，避免手勢結束時誤選角色。
    if (dragged || Math.abs(dx) > 42) {
      cards.forEach((card) => { card.dataset.suppressClick = 'true'; });
      window.setTimeout(() => cards.forEach((card) => { card.dataset.suppressClick = 'false'; }), Math.max(180, 500 - elapsed));
    }
    pointerStart = null;
    if (dragged) window.setTimeout(() => { dragged = false; }, 80);
  });
  window.addEventListener('pointercancel', () => { pointerStart = null; dragged = false; });

  // 使用左右方向鍵也能切換卡片，提升鍵盤操作性。
  field.addEventListener('keydown', (event) => {
    if (!enabled || animating || switching || !expanded) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextIndex = (activeIndex + (event.key === 'ArrowRight' ? 1 : -1) + characters.length) % characters.length;
      transitionCarousel(nextIndex);
    }
  });

  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (enabled && expanded && !animating) renderCarousel({ immediate: true });
    }, 120);
  }, { passive: true });

  function enable() {
    enabled = true;
    // 首次進場先直接設定中央卡正面，避免初次浮現的外層淡入和 3D 翻牌重疊。
    renderCarousel({ immediate: true, animateFaces: false });
    // 初次進入時讓卡片輕柔浮現。
    cards.forEach((card, index) => {
      if (!card.classList.contains('is-hidden')) {
        card.animate?.([{ opacity: 0, transform: 'translate(-50%,-46%) scale(.94)' }, { opacity: Number(card.style.opacity), transform: card.style.transform }], { duration: 620, delay: index * 55, easing: 'ease-out' });
      }
    });
  }

  return { enable };
}
