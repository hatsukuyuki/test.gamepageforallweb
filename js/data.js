import { getContentText } from './content.js';

// 只存放角色視覺設定：顏色與圖片路徑。所有可編輯文字統一放在專案根目錄 content.json。
const characterVisuals = [
  {
    "id": 1,
    "color": "#d9a6a7",
    "deep": "#7f4c58",
    "image": "assets/images/characters/character-01.svg",
    "portrait": "assets/images/characters/character-01.svg",
    "flowerMark": "assets/images/flowers/flower-01.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 2,
    "color": "#e8b79b",
    "deep": "#98634e",
    "image": "assets/images/characters/character-02.svg",
    "portrait": "assets/images/characters/character-02.svg",
    "flowerMark": "assets/images/flowers/flower-02.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 3,
    "color": "#e8a0a9",
    "deep": "#9d5969",
    "image": "assets/images/characters/character-03.svg",
    "portrait": "assets/images/characters/character-03.svg",
    "flowerMark": "assets/images/flowers/flower-03.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 4,
    "color": "#d98c9d",
    "deep": "#8d465a",
    "image": "assets/images/characters/character-04.svg",
    "portrait": "assets/images/characters/character-04.svg",
    "flowerMark": "assets/images/flowers/flower-04.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 5,
    "color": "#df7659",
    "deep": "#8f4331",
    "image": "assets/images/characters/character-05.svg",
    "portrait": "assets/images/characters/character-05.svg",
    "flowerMark": "assets/images/flowers/flower-05.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 6,
    "color": "#8db9ad",
    "deep": "#426b62",
    "image": "assets/images/characters/character-06.svg",
    "portrait": "assets/images/characters/character-06.svg",
    "flowerMark": "assets/images/flowers/flower-06.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 7,
    "color": "#d88ca5",
    "deep": "#87445e",
    "image": "assets/images/characters/character-07.svg",
    "portrait": "assets/images/characters/character-07.svg",
    "flowerMark": "assets/images/flowers/flower-07.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 8,
    "color": "#d6b36d",
    "deep": "#7f6534",
    "image": "assets/images/characters/character-08.svg",
    "portrait": "assets/images/characters/character-08.svg",
    "flowerMark": "assets/images/flowers/flower-08.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 9,
    "color": "#cbb77c",
    "deep": "#70603c",
    "image": "assets/images/characters/character-09.svg",
    "portrait": "assets/images/characters/character-09.svg",
    "flowerMark": "assets/images/flowers/flower-09.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 10,
    "color": "#c58d9c",
    "deep": "#764b61",
    "image": "assets/images/characters/character-10.svg",
    "portrait": "assets/images/characters/character-10.svg",
    "flowerMark": "assets/images/flowers/flower-10.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 11,
    "color": "#b96f79",
    "deep": "#713b49",
    "image": "assets/images/characters/character-11.svg",
    "portrait": "assets/images/characters/character-11.svg",
    "flowerMark": "assets/images/flowers/flower-11.svg",
    "cardBack": "assets/images/card-back.svg"
  },
  {
    "id": 12,
    "color": "#d8d6a7",
    "deep": "#78794d",
    "image": "assets/images/characters/character-12.svg",
    "portrait": "assets/images/characters/character-12.svg",
    "flowerMark": "assets/images/flowers/flower-12.svg",
    "cardBack": "assets/images/card-back.svg"
  }
];

// 依照 content.json 的「文本種類」合併角色文字與視覺素材。
export function buildCharacters(content, assetUrls) {
  return characterVisuals.map((visual) => {
    const id = Number(visual.id);
    const key = (label) => `花精${String(id).padStart(2, '0')}｜${label}`;
    const asset = (path) => assetUrls.get(path) || path;
    return {
      ...visual,
      name: getContentText(content, key('人物姓名（目前頁面以花名作為標題）')),
      month: getContentText(content, key('月份')),
      identity: getContentText(content, key('花精月令')),
      flower: getContentText(content, key('花名')),
      en: getContentText(content, key('英文花名')),
      season: getContentText(content, key('花期意象（目前顯示於花期欄位）')),
      language: getContentText(content, key('花語意象（目前顯示於花語欄位）')),
      personality: getContentText(content, key('人物性格（目前未顯示）')),
      role: getContentText(content, key('角色英文標題')),
      title: getContentText(content, key('角色副標題')),
      symbol: getContentText(content, key('花卉象徵（目前未顯示）')),
      tagline: getContentText(content, key('角色代表句')),
      intro: getContentText(content, key('角色簡介')),
      story: getContentText(content, key('背景故事')),
      notes: getContentText(content, key('花卉誌內容')),
      image: asset(visual.image),
      portrait: asset(visual.portrait),
      flowerMark: asset(visual.flowerMark),
      cardBack: asset(visual.cardBack)
    };
  });
}
