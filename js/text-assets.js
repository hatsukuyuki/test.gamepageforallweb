import { getContentText } from './content.js';

const svgTextAssets = [
  { path: 'assets/images/card-back.svg', key: '卡背｜底部英文標示' },
  ...Array.from({ length: 12 }, (_, index) => {
    const id = String(index + 1).padStart(2, '0');
    return [
      { path: `assets/images/flowers/flower-${id}.svg`, key: `花卉紋章${id}｜圖像標示` },
      { path: `assets/images/characters/character-${id}.svg`, key: `角色立繪${id}｜圖像底部標示` }
    ];
  }).flat()
];

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// SVG 原始圖檔只包含一個文字節點；只替換該節點的文字，不改動任何圖形、座標或樣式。
function replaceSvgText(source, value, path) {
  const match = source.match(/(<text\b[^>]*>)([\s\S]*?)(<\/text>)/i);
  if (!match) throw new Error(`SVG 找不到預期文字節點：${path}`);
  return source.replace(match[0], `${match[1]}${escapeXml(value)}${match[3]}`);
}

export async function prepareTextAssets(content) {
  const urls = new Map();
  await Promise.all(svgTextAssets.map(async ({ path, key }) => {
    const response = await fetch(new URL(`../${path}`, import.meta.url));
    if (!response.ok) throw new Error(`素材載入失敗：${path}`);
    const originalSvg = await response.text();
    const updatedSvg = replaceSvgText(originalSvg, getContentText(content, key), path);
    const blob = new Blob([updatedSvg], { type: 'image/svg+xml' });
    urls.set(path, URL.createObjectURL(blob));
  }));
  return urls;
}
