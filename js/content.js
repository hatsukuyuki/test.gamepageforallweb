// 從 content.json 載入全站文字。使用者只需要修改「目前文本」欄位。
export async function loadContent() {
  const response = await fetch(new URL('../content.json', import.meta.url), { cache: 'no-cache' });
  if (!response.ok) throw new Error(`content.json 載入失敗：HTTP ${response.status}`);
  const records = await response.json();
  if (!Array.isArray(records)) throw new TypeError('content.json 必須是陣列格式。');

  const values = Object.create(null);
  records.forEach((record, index) => {
    if (!record || typeof record['文本種類'] !== 'string' || typeof record['目前文本'] !== 'string') {
      throw new TypeError(`content.json 第 ${index + 1} 筆格式錯誤，請保留「文本種類」與「目前文本」兩個欄位。`);
    }
    const key = record['文本種類'];
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      throw new Error(`content.json 有重複的文本種類：${key}`);
    }
    values[key] = record['目前文本'];
  });
  return { records, values };
}

// 讀取單筆文字，並代入 {month}、{flower} 等動態欄位。
export function getContentText(content, kind, variables = {}) {
  const template = content?.values?.[kind];
  if (typeof template !== 'string') {
    throw new Error(`content.json 找不到文本種類：${kind}`);
  }
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match
  );
}

// 將 index.html 既有文字與屬性綁定到 content.json；不新增或重排任何頁面元素。
export function applyStaticContent(content) {
  // 組合型文字區塊使用既有 DOM 子節點逐一替換文字，不新增或重排 HTML 元素。
  document.querySelectorAll('[data-content-parts]').forEach((element) => {
    const keys = element.getAttribute('data-content-parts').split('|');
    const nodes = Array.from(element.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE || node.nodeType === Node.ELEMENT_NODE);
    if (nodes.length !== keys.length) throw new Error(`文字區塊節點數不符：${element.className}`);
    nodes.forEach((node, index) => {
      const value = getContentText(content, keys[index]);
      if (node.nodeType === Node.TEXT_NODE) {
        // 保留原有文字節點的前後空白，避免標籤間距因文本載入而改變。
        const original = node.textContent;
        const leading = original.match(/^\s*/)?.[0] || '';
        const trailing = original.match(/\s*$/)?.[0] || '';
        node.textContent = `${leading}${value}${trailing}`;
      } else {
        node.textContent = value;
      }
    });
  });
  document.querySelectorAll('[data-content-key]').forEach((element) => {
    const key = element.getAttribute('data-content-key');
    const value = getContentText(content, key);
    const attribute = element.getAttribute('data-content-attribute');
    if (attribute) element.setAttribute(attribute, value);
    else element.textContent = value;
  });
  const pageTitleKey = document.documentElement.getAttribute('data-page-title-key') || '網站｜分頁標題';
  document.title = getContentText(content, pageTitleKey);
  // CSS 偽元素中的裝飾花形符號也使用同一筆文本；只控制字元，不影響排版。
  document.documentElement.style.setProperty('--flower-symbol', JSON.stringify(getContentText(content, '介面裝飾｜花形符號')));
}
