/* 背包物件图标（程序化 SVG，内联零请求）：统一 96×96 视图框、双层描边 + 渐变上光。 */
const BAG_ICON_SHEETS = (function () {
  const S = (id, a, b, body) => '<svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
    + '<defs><linearGradient id="g-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'
    + '<radialGradient id="h-' + id + '" cx="0.35" cy="0.28" r="0.62"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'
    + body + '</svg>';
  return {
    /* 属性诱饵：金饵 + 引线 */
    bait: S('bait', '#fff3c4', '#c9902f',
      '<circle cx="48" cy="56" r="30" fill="url(#g-bait)" stroke="#2a1d08" stroke-width="2.5"/>'
      + '<circle cx="48" cy="56" r="30" fill="url(#h-bait)" opacity="0.55"/>'
      + '<circle cx="48" cy="56" r="21" fill="none" stroke="#7a5417" stroke-width="2" stroke-dasharray="3 5" opacity="0.75"/>'
      + '<path d="M48 41 L62 56 L48 71 L34 56 Z" fill="#241708" stroke="#ffe9a8" stroke-width="1.6"/>'
      + '<circle cx="48" cy="56" r="5.5" fill="#ffe9a8"/>'
      + '<path d="M48 26 C48 16 56 12 62 9" fill="none" stroke="#f1d9a6" stroke-width="3" stroke-linecap="round"/>'
      + '<circle cx="62" cy="9" r="4" fill="#fff3c4" stroke="#7a5417" stroke-width="1.6"/>'
      + '<path d="M30 37 a30 30 0 0 1 26 -15" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.7"/>'),
    /* 急救凝胶：软瓶 + 十字 */
    gel: S('gel', '#ffd9d0', '#b93b2f',
      '<rect x="39" y="12" width="18" height="14" rx="3" fill="#f3efe1" stroke="#3a1a12" stroke-width="2.5"/>'
      + '<rect x="36" y="24" width="24" height="8" rx="2" fill="#d8c9a8" stroke="#3a1a12" stroke-width="2.5"/>'
      + '<rect x="24" y="30" width="48" height="56" rx="12" fill="url(#g-gel)" stroke="#3a1a12" stroke-width="2.5"/>'
      + '<rect x="24" y="30" width="48" height="56" rx="12" fill="url(#h-gel)" opacity="0.5"/>'
      + '<rect x="42" y="44" width="12" height="28" rx="2" fill="#fff7ee" stroke="#3a1a12" stroke-width="1.8"/>'
      + '<rect x="34" y="52" width="28" height="12" rx="2" fill="#fff7ee" stroke="#3a1a12" stroke-width="1.8"/>'
      + '<rect x="30" y="36" width="36" height="7" rx="2" fill="#fff" opacity="0.35"/>'),
    /* 充能饮料：罐 + 闪电 */
    drink: S('drink', '#a8f0ff', '#2a7bd6',
      '<rect x="31" y="14" width="34" height="66" rx="9" fill="url(#g-drink)" stroke="#0c1b33" stroke-width="2.5"/>'
      + '<rect x="34" y="20" width="9" height="52" rx="4" fill="#fff" opacity="0.35"/>'
      + '<ellipse cx="48" cy="16" rx="17" ry="5" fill="#d8e6f5" stroke="#0c1b33" stroke-width="2.5"/>'
      + '<ellipse cx="48" cy="16" rx="9" ry="2.4" fill="#8fa6c2"/>'
      + '<path d="M53 34 L40 54 H48 L43 70 L60 48 H51 L57 34 Z" fill="#fff6c9" stroke="#0c1b33" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M31 62 h34" stroke="#0c1b33" stroke-width="2" opacity="0.35"/>'
      + '<path d="M36 76 h24" stroke="#c9e8ff" stroke-width="3" stroke-linecap="round" opacity="0.7"/>'),
    /* 经验书：紫皮书 + 星芒 */
    book: S('book', '#f0d6ff', '#7a4fc0',
      '<path d="M22 16 H70 a7 7 0 0 1 7 7 V78 a7 7 0 0 1 -7 7 H26 a6 6 0 0 1 -6 -6 V18 a2 2 0 0 1 2 -2 Z" fill="url(#g-book)" stroke="#1d1233" stroke-width="2.5"/>'
      + '<path d="M26 88 V22 a4 4 0 0 1 4 -4" fill="none" stroke="#1d1233" stroke-width="2.5"/>'
      + '<path d="M60 26 H68 V44 L64 40 L60 44 Z" fill="#ffe08a" stroke="#1d1233" stroke-width="2"/>'
      + '<path d="M47 34 L51 46 L63 50 L51 54 L47 66 L43 54 L31 50 L43 46 Z" fill="#ffe9b0" stroke="#241337" stroke-width="2" stroke-linejoin="round"/>'
      + '<path d="M44 68 H68 M44 74 H68 M44 80 H60" stroke="#3b2360" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/>'),
    /* 光之水晶：多面晶体 */
    crystal: S('crystal', '#d9f3ff', '#4f8fe0',
      '<g stroke="#0f1d3a" stroke-width="2.5" stroke-linejoin="round">'
      + '<path d="M48 8 L68 34 L63 78 L33 78 L28 34 Z" fill="url(#g-crystal)"/>'
      + '<path d="M48 8 L58 36 L48 78 L38 36 Z" fill="#fff" opacity="0.28" stroke="none"/>'
      + '<path d="M28 34 H68" fill="none" opacity="0.5"/>'
      + '<path d="M48 8 L38 36 L33 78 M48 8 L58 36 L63 78" fill="none" opacity="0.45"/></g>'
      + '<path d="M48 14 L62 34" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.85"/>'
      + '<circle cx="76" cy="20" r="2.6" fill="#dff6ff"/>'
      + '<circle cx="18" cy="26" r="2" fill="#dff6ff" opacity="0.8"/>'
      + '<path d="M76 20 l0 -6 M76 20 l0 6 M76 20 l-6 0 M76 20 l6 0" stroke="#dff6ff" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>'),
    /* 补给箱：木箱 + 铁角 */
    supply: S('supply', '#e8cf9b', '#9b6b2c',
      '<rect x="16" y="28" width="64" height="52" rx="6" fill="url(#g-supply)" stroke="#241506" stroke-width="2.5"/>'
      + '<rect x="16" y="28" width="64" height="15" rx="4" fill="#c9a25a" stroke="#241506" stroke-width="2.5"/>'
      + '<rect x="16" y="28" width="64" height="52" rx="6" fill="url(#h-supply)" opacity="0.45"/>'
      + '<rect x="41" y="40" width="14" height="16" rx="2" fill="#ffe9a8" stroke="#241506" stroke-width="2"/>'
      + '<path d="M16 50 H80" stroke="#241506" stroke-width="2" opacity="0.6"/>'
      + '<path d="M28 34 V28 M68 34 V28" stroke="#241506" stroke-width="3" stroke-linecap="round"/>'
      + '<path d="M26 64 H70 M26 70 H70" stroke="#fff" stroke-width="2" opacity="0.28"/>'
      + '<rect x="30" y="22" width="36" height="8" rx="2" fill="#b5863f" stroke="#241506" stroke-width="2.5"/>'),
    /* 金币 */
    coin: S('coin', '#ffe9a0', '#b8862f',
      '<ellipse cx="48" cy="72" rx="30" ry="9" fill="#b8862f" stroke="#3a2605" stroke-width="2.5"/>'
      + '<ellipse cx="48" cy="64" rx="30" ry="9" fill="url(#g-coin)" stroke="#3a2605" stroke-width="2.5"/>'
      + '<ellipse cx="48" cy="56" rx="30" ry="9" fill="url(#g-coin)" stroke="#3a2605" stroke-width="2.5"/>'
      + '<ellipse cx="48" cy="56" rx="16" ry="4.6" fill="none" stroke="#7a5417" stroke-width="2"/>'
      + '<ellipse cx="66" cy="34" rx="16" ry="15" fill="url(#g-coin)" stroke="#3a2605" stroke-width="2.5"/>'
      + '<ellipse cx="66" cy="34" rx="9.5" ry="8.5" fill="none" stroke="#7a5417" stroke-width="2"/>'
      + '<text x="66" y="38.5" font-size="13" font-weight="700" text-anchor="middle" fill="#7a5417" font-family="Georgia,serif">G</text>'
      + '<ellipse cx="30" cy="36" rx="12" ry="11" fill="url(#g-coin)" stroke="#3a2605" stroke-width="2.5"/>'
      + '<ellipse cx="30" cy="36" rx="6" ry="5.5" fill="none" stroke="#7a5417" stroke-width="1.8"/>'),
    /* 训练手册：硬皮书 + 徽章 */
    manual: S('manual', '#ffe9b8', '#b07a2c',
      '<path d="M20 14 H68 a8 8 0 0 1 8 8 V80 a6 6 0 0 1 -6 6 H24 a4 4 0 0 1 -4 -4 Z" fill="url(#g-manual)" stroke="#2a1705" stroke-width="2.5"/>'
      + '<path d="M24 86 V20 a6 6 0 0 1 6 -6" fill="none" stroke="#2a1705" stroke-width="2.5"/>'
      + '<rect x="32" y="26" width="34" height="34" rx="3" fill="#fff3d6" stroke="#2a1705" stroke-width="2"/>'
      + '<path d="M49 31 L52.5 41.5 L63 41.5 L54.5 48 L57.5 58.5 L49 52 L40.5 58.5 L43.5 48 L35 41.5 L45.5 41.5 Z" fill="#e3c47f" stroke="#7a5417" stroke-width="1.8" stroke-linejoin="round"/>'
      + '<path d="M33 68 H64 M33 74 H60" stroke="#3a2208" stroke-width="2.2" stroke-linecap="round" opacity="0.55"/>'),
    /* 属性诱饵 ×5 */
    bait5: S('bait5', '#fff3c4', '#c9902f',
      '<circle cx="34" cy="40" r="16" fill="url(#g-bait5)" stroke="#2a1d08" stroke-width="2.5"/>'
      + '<path d="M34 30 L42 40 L34 50 L26 40 Z" fill="#241708"/>'
      + '<circle cx="62" cy="34" r="16" fill="url(#g-bait5)" stroke="#2a1d08" stroke-width="2.5"/>'
      + '<path d="M62 24 L70 34 L62 44 L54 34 Z" fill="#241708"/>'
      + '<circle cx="48" cy="66" r="16" fill="url(#g-bait5)" stroke="#2a1d08" stroke-width="2.5"/>'
      + '<path d="M48 56 L56 66 L48 76 L40 66 Z" fill="#241708"/>'
      + '<path d="M30 31 a10 10 0 0 1 8 -5" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>'),
    /* 急救凝胶 ×3 */
    gel3: S('gel3', '#ffd9d0', '#b93b2f',
      '<rect x="16" y="34" width="28" height="46" rx="8" fill="url(#g-gel3)" stroke="#3a1a12" stroke-width="2.5"/>'
      + '<rect x="21" y="44" width="6" height="24" rx="2" fill="#fff7ee"/><rect x="13.5" y="53" width="21" height="6" rx="2" fill="#fff7ee"/>'
      + '<rect x="34" y="22" width="28" height="46" rx="8" fill="url(#g-gel3)" stroke="#3a1a12" stroke-width="2.5"/>'
      + '<rect x="39" y="32" width="6" height="24" rx="2" fill="#fff7ee"/><rect x="31.5" y="41" width="21" height="6" rx="2" fill="#fff7ee"/>'
      + '<rect x="52" y="36" width="28" height="46" rx="8" fill="url(#g-gel3)" stroke="#3a1a12" stroke-width="2.5"/>'
      + '<rect x="57" y="46" width="6" height="24" rx="2" fill="#fff7ee"/><rect x="49.5" y="55" width="21" height="6" rx="2" fill="#fff7ee"/>'
      + '<rect x="20" y="38" width="20" height="5" rx="2" fill="#fff" opacity="0.35"/>')
  };
})();

/* 背包格子条目：顺序即展示顺序；id 与 DOM 的 data-bag 对齐 */
const BAG_ITEMS = [
  { id: 'bait',    name: '属性诱饵', icon: 'bait',    badge: 'cyan',  desc: '战斗中投掷，可提高捕获概率。敌人 HP 越低、被束缚时效果越好。', act: null },
  { id: 'gel',     name: '急救凝胶', icon: 'gel',     badge: 'cyan',  desc: '战斗中回复出战怪兽约 45% HP。', act: 'battle' },
  { id: 'drink',   name: '充能饮料', icon: 'drink',   badge: 'cyan',  desc: '战斗中回复 2 点能量，大招立刻又能放。', act: 'battle' },
  { id: 'book',    name: '经验书',   icon: 'book',    badge: 'light', desc: '使用后立刻给出战怪兽 +80 经验。', act: 'useBook' },
  { id: 'manual',  name: '训练手册', icon: 'manual',  badge: 'light', desc: '使用后立刻给出战怪兽 +20 经验。', act: 'useManual' },
  { id: 'crystal', name: '光之水晶', icon: 'crystal', badge: 'light', desc: '地图上靠近发光物件会自动拾取：✦ 光尘结晶 +2 水晶，◈ 补给箱 +2 诱饵（每区 5 处，拾取后消失）。', act: null },
  { id: 'coin',    name: '金币',     icon: 'coin',    badge: 'light', desc: '在补给站购买诱饵、凝胶、饮料、训练手册与经验书。', act: null }
];

function bagIconSvg(id) {
  return BAG_ICON_SHEETS[id] || BAG_ICON_SHEETS.coin;
}

/* ---------------- 底部栏图标（阶段 21）：与背包同款线性+微光风格 ---------------- */
const BAR_ICON_SHEETS = (function () {
  const S = (id, body) => '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
    + '<defs><linearGradient id="bi-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2dfa8"/><stop offset="1" stop-color="#c9a45c"/></linearGradient>'
    + '<radialGradient id="bir-' + id + '" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fff6d8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient></defs>'
    + '<circle cx="32" cy="32" r="30" fill="url(#bir-' + id + ')" opacity=".5"/>'
    + body + '</svg>';
  return {
    // 背包：束口行囊 + 斜挎带
    bag: S('bag', '<path d="M22 26 h20 l4 22 a4 4 0 0 1 -4 4 h-20 a4 4 0 0 1 -4 -4 z" fill="#1a1424" stroke="url(#bi-bag)" stroke-width="2.6"/>'
      + '<path d="M25 26 c0 -7 3 -10 7 -10 s7 3 7 10" fill="none" stroke="url(#bi-bag)" stroke-width="2.6" stroke-linecap="round"/>'
      + '<path d="M22 30 h20" stroke="#e3c47f" stroke-width="2.2" opacity=".8"/>'
      + '<circle cx="32" cy="38" r="3.4" fill="#e3c47f"/><path d="M27 50 h10" stroke="#c9a45c" stroke-width="2" stroke-linecap="round" opacity=".6"/>'),
    // 补给站：带十字的补给箱
    shop: S('shop', '<path d="M14 27 l18 -9 l18 9 v22 l-18 9 l-18 -9 z" fill="#1a1424" stroke="url(#bi-shop)" stroke-width="2.6" stroke-linejoin="round"/>'
      + '<path d="M14 27 l18 9 l18 -9 M32 36 v22" stroke="url(#bi-shop)" stroke-width="2.2" opacity=".85"/>'
      + '<rect x="26" y="30" width="12" height="12" rx="2" fill="#e3c47f" opacity=".9"/><path d="M32 32 v8 M28 36 h8" stroke="#1a1424" stroke-width="2.2"/>'),
    // 编队：三枚并排棋子
    team: S('team', '<circle cx="20" cy="24" r="6" fill="#1a1424" stroke="url(#bi-team)" stroke-width="2.4"/><path d="M10 46 c0 -7 4 -11 10 -11 s10 4 10 11 z" fill="#1a1424" stroke="url(#bi-team)" stroke-width="2.4" stroke-linejoin="round"/>'
      + '<circle cx="44" cy="24" r="6" fill="#1a1424" stroke="url(#bi-team)" stroke-width="2.4"/><path d="M34 46 c0 -7 4 -11 10 -11 s10 4 10 11 z" fill="#1a1424" stroke="url(#bi-team)" stroke-width="2.4" stroke-linejoin="round"/>'
      + '<circle cx="32" cy="34" r="6.5" fill="#2a1f12" stroke="#f2dfa8" stroke-width="2.4"/><path d="M22 56 c0 -7 4 -11 10 -11 s10 4 10 11 z" fill="#2a1f12" stroke="#f2dfa8" stroke-width="2.4" stroke-linejoin="round"/>'),
    // 装备：盾牌 + 中心宝石
    gear: S('gear', '<path d="M32 10 l18 6 v16 c0 12 -8 20 -18 24 c-10 -4 -18 -12 -18 -24 v-16 z" fill="#1a1424" stroke="url(#bi-gear)" stroke-width="2.6" stroke-linejoin="round"/>'
      + '<path d="M32 20 l8 12 l-8 12 l-8 -12 z" fill="#e3c47f" opacity=".9"/><path d="M20 40 l12 -4 l12 4" fill="none" stroke="#c9a45c" stroke-width="2" opacity=".6"/>'),
    // 挂机：沙漏（自动修炼）
    idle: S('idle', '<path d="M20 12 h24 M20 54 h24" stroke="url(#bi-idle)" stroke-width="2.8" stroke-linecap="round"/>'
      + '<path d="M23 14 c0 10 9 12 9 18 c0 -6 9 -8 9 -18 z" fill="#1a1424" stroke="url(#bi-idle)" stroke-width="2.4" stroke-linejoin="round"/>'
      + '<path d="M23 52 c0 -10 9 -12 9 -20 c0 8 9 10 9 20 z" fill="#1a1424" stroke="url(#bi-idle)" stroke-width="2.4" stroke-linejoin="round"/>'
      + '<path d="M32 30 v6" stroke="#e3c47f" stroke-width="2" stroke-dasharray="2 3"/><circle cx="32" cy="48" r="2.4" fill="#e3c47f"/>'),
    // 图鉴：翻开的书
    dex: S('dex', '<path d="M32 18 c-6 -4 -14 -4 -20 -2 v32 c6 -2 14 -2 20 2 c6 -4 14 -4 20 -2 v-32 c-6 -2 -14 -2 -20 2 z" fill="#1a1424" stroke="url(#bi-dex)" stroke-width="2.6" stroke-linejoin="round"/>'
      + '<path d="M32 18 v32" stroke="#e3c47f" stroke-width="2.2"/>'
      + '<path d="M17 26 c4 -1 8 -1 11 1 M17 34 c4 -1 8 -1 11 1 M36 27 c3 -2 7 -2 11 -1 M36 35 c3 -2 7 -2 11 -1" stroke="#c9a45c" stroke-width="2" stroke-linecap="round" opacity=".75"/>'),
    // 任务：罗盘 / 卷轴
    goal: S('goal', '<circle cx="32" cy="32" r="20" fill="#1a1424" stroke="url(#bi-goal)" stroke-width="2.6"/>'
      + '<circle cx="32" cy="32" r="14" fill="none" stroke="#c9a45c" stroke-width="1.6" stroke-dasharray="2 3" opacity=".8"/>'
      + '<path d="M32 18 l5 14 l-5 14 l-5 -14 z" fill="#e3c47f"/><path d="M32 32 l-5 14 l5 -4 l5 4 z" fill="#8a6a2e"/>'
      + '<circle cx="32" cy="32" r="2.4" fill="#1a1424"/>'),
    // 重置：环形箭头
    reset: S('reset', '<path d="M50 32 a18 18 0 1 1 -6 -13" fill="none" stroke="url(#bi-reset)" stroke-width="3" stroke-linecap="round"/>'
      + '<path d="M46 10 l4 10 l-10 3" fill="none" stroke="url(#bi-reset)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
      + '<path d="M32 25 v14 M26 32 h12" stroke="#e3c47f" stroke-width="2.4" opacity=".8"/>'),
  };
})();

function barIconSvg(id) {
  return BAR_ICON_SHEETS[id] || BAR_ICON_SHEETS.bag;
}
