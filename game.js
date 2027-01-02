/* 光渊纪元 · 3088 — 纯前端移动端 RPG 原型
   零依赖，localStorage 存档。 */
(() => {
'use strict';

/* ---------------- 工具 ---------------- */
const $ = (s) => document.querySelector(s);
const rand = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rand(a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 战斗倍速（×1/×2/×3）：加速战斗节奏延时与 3D 动画；随存档持久化
let battleSpeed = 1;
window.__BATTLE_SPEED = 1; // diorama3d.js 的 3D 战斗动画按此加速
const sleep = (ms) => new Promise((r) => setTimeout(r, ms / battleSpeed));
function setBattleSpeed(v) {
  battleSpeed = (v === 2 || v === 3) ? v : 1;
  window.__BATTLE_SPEED = battleSpeed;
  if (state) { state.battleSpeed = battleSpeed; saveState(); }
  const b = document.querySelector('#btlSpeed');
  if (b) { b.textContent = '×' + battleSpeed; b.classList.toggle('on', battleSpeed > 1); }
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');

/* ---------------- 静态数据 ---------------- */
const DIMS = {
  dark: { name: '暗', icon: '☾', color: '#b08cff', color2: '#5f3dff' },
  light: { name: '光', icon: '✦', color: '#ffe08a', color2: '#ff9d2e' }
};

const TYPES = {
  attack: { name: '物理', color: '#cfe0ff' },
  light: { name: '光', color: '#ffe08a' },
  dark: { name: '暗', color: '#b08cff' },
  psychic: { name: '捕获', color: '#57e6ff' },
  utility: { name: '辅助', color: '#8ef7c2' }
};

const SPECIES = [
  { id: 'lumi', name: '微光萤', dim: 'light', rarity: 1, base: { hp: 44, atk: 11, def: 8, spd: 12 }, catch: 0.30,
    desc: '吸收旧城灯光残片而生的光灵，性情温顺。',
    moves: [ { name: '光尘', type: 'light', power: 22, acc: 0.96, cost: 0, desc: '洒下细碎光尘，稳定伤害。' },
             { name: '萤火冲', type: 'light', power: 34, acc: 0.88, cost: 1, desc: '凝聚光能向前冲撞。' },
             { name: '捕光网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用光网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'umbry', name: '暗绒', dim: 'dark', rarity: 1, base: { hp: 46, atk: 12, def: 8, spd: 10 }, catch: 0.30,
    desc: '潜藏在管线阴影里的小型暗兽，怕强光。',
    moves: [ { name: '影爪', type: 'dark', power: 22, acc: 0.96, cost: 0, desc: '从影子里挥出利爪。' },
             { name: '暗噬', type: 'dark', power: 34, acc: 0.88, cost: 1, desc: '吞噬目标一点光能，并回复自身。', drain: 0.35 },
             { name: '影网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用影网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'glint', name: '烈光犬', dim: 'light', rarity: 2, base: { hp: 58, atk: 16, def: 11, spd: 14 }, catch: 0.18,
    desc: '皮毛会反射探照灯，是下城区最忠诚的守夜兽。',
    moves: [ { name: '光牙', type: 'light', power: 28, acc: 0.95, cost: 0, desc: '闪着光的利齿撕咬。' },
             { name: '耀斑扑杀', type: 'light', power: 46, acc: 0.85, cost: 2, desc: '跃起后释放灼热光斑。' },
             { name: '捕光网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用光网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'shade', name: '影蛾', dim: 'dark', rarity: 2, base: { hp: 54, atk: 15, def: 10, spd: 16 }, catch: 0.18,
    desc: '翅膀上的鳞粉能吸收声音，在黑暗中几乎不可见。',
    moves: [ { name: '夜鳞', type: 'dark', power: 28, acc: 0.95, cost: 0, desc: '抖落带有暗属性的鳞粉。' },
             { name: '影蚀', type: 'dark', power: 46, acc: 0.85, cost: 2, desc: '让目标被暗影侵蚀，命中后削弱其防御。', debuff: { stat: 'def', steps: 1 } },
             { name: '影网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用影网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'mirus', name: '尘镜灵', dim: 'light', rarity: 3, base: { hp: 66, atk: 18, def: 15, spd: 11 }, catch: 0.12,
    desc: '由废弃镜面与光尘组成的灵体，能反射攻击。',
    moves: [ { name: '镜锋', type: 'light', power: 32, acc: 0.95, cost: 0, desc: '以折射光刃切割敌人。' },
             { name: '光盾', type: 'utility', power: 0, acc: 1, cost: 1, desc: '提升自身防御 2 级。', buff: { stat: 'def', steps: 2 } },
             { name: '圣晖爆发', type: 'light', power: 52, acc: 0.85, cost: 2, desc: '释放积蓄的圣晖能量。' },
             { name: '捕光网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用光网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'noctis', name: '渊夜兽', dim: 'dark', rarity: 3, base: { hp: 68, atk: 20, def: 14, spd: 12 }, catch: 0.12,
    desc: '深渊裂隙渗出的暗影巨兽，是旧时代的战争造物。',
    moves: [ { name: '暗牙', type: 'dark', power: 34, acc: 0.95, cost: 0, desc: '带着暗能的尖牙撕咬。' },
             { name: '暗雾', type: 'utility', power: 0, acc: 1, cost: 1, desc: '降低敌方攻击 1 级。', debuff: { stat: 'atk', steps: 1 } },
             { name: '渊噬', type: 'dark', power: 54, acc: 0.85, cost: 2, desc: '张开深渊般的巨口吞噬一切。', drain: 0.2 },
             { name: '影网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用影网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'solara', name: '辉耀圣灵', dim: 'light', rarity: 4, base: { hp: 86, atk: 24, def: 19, spd: 15 }, catch: 0.08,
    desc: '传说中照亮整座地下城的圣光体，极少现身。',
    moves: [ { name: '圣光弹', type: 'light', power: 36, acc: 0.95, cost: 0, desc: '凝成光球射向目标。' },
             { name: '耀升', type: 'utility', power: 0, acc: 1, cost: 1, desc: '提升自身攻击 2 级。', buff: { stat: 'atk', steps: 2 } },
             { name: '破晓', type: 'light', power: 62, acc: 0.85, cost: 2, desc: '引来一小片破晓之光。' },
             { name: '捕光网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用光网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'voidmaw', name: '虚渊巨口', dim: 'dark', rarity: 4, base: { hp: 90, atk: 26, def: 18, spd: 13 }, catch: 0.08,
    desc: '终焉裂隙的守卫者，吞食光与希望而愈发强大。',
    moves: [ { name: '虚噬', type: 'dark', power: 38, acc: 0.95, cost: 0, desc: '撕开现实咬向敌手。' },
             { name: '终末暗潮', type: 'dark', power: 64, acc: 0.85, cost: 2, desc: '掀起扑灭光明的暗潮。' },
             { name: '影网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用影网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] }
  ,{ id: 'aureon', name: '曦辉天翼', dim: 'light', rarity: 5, base: { hp: 96, atk: 28, def: 22, spd: 17 }, catch: 0.06,
    desc: '终局区「晨昏残响」里的光之巨鸟，羽翼展开时如同破晓。',
    moves: [ { name: '曦光刃', type: 'light', power: 40, acc: 0.95, cost: 0, desc: '羽翼凝出光刃划向敌人。' },
             { name: '破晓宣言', type: 'utility', power: 0, acc: 1, cost: 1, desc: '提升自身攻击 2 级。', buff: { stat: 'atk', steps: 2 } },
             { name: '晨昏一线', type: 'light', power: 68, acc: 0.85, cost: 2, desc: '沿晨昏线劈下贯穿之光。' },
             { name: '捕光网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用光网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] },
  { id: 'nyxos', name: '永夜渊龙', dim: 'dark', rarity: 5, base: { hp: 100, atk: 30, def: 21, spd: 15 }, catch: 0.06,
    desc: '盘踞在晨昏残响最深处的暗龙，据说它的鳞片封存着旧夜。',
    moves: [ { name: '渊龙牙', type: 'dark', power: 42, acc: 0.95, cost: 0, desc: '暗鳞利牙撕裂敌手。' },
             { name: '永夜低语', type: 'utility', power: 0, acc: 1, cost: 1, desc: '降低敌方攻击 1 级。', debuff: { stat: 'atk', steps: 1 } },
             { name: '终夜龙息', type: 'dark', power: 70, acc: 0.85, cost: 2, desc: '喷吐吞光的永夜龙息。', drain: 0.2 },
             { name: '影网', type: 'psychic', power: 0, acc: 0.92, cost: 0, desc: '用影网束缚敌人 2 回合，捕获率 +15。', bind: 2, capture: 15 } ] }
];
const SPECIES_MAP = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/* ---------------- 进化 ---------------- */
// 每种怪兽的进化形态：需达到等级 + 消耗光之水晶。
const EVOS = {
  lumi:    { name: '辉光萤',   dim: 'light', atk: 16, def: 12, spd: 14, cost: 8,  lv: 6,  move: { name: '流光冲击', type: 'light', power: 46, acc: 0.88, cost: 1, desc: '引动耀眼流光冲撞对手。' } },
  umbry:   { name: '夜绒兽',   dim: 'dark',  atk: 17, def: 12, spd: 12, cost: 8,  lv: 6,  move: { name: '暗影爆发', type: 'dark', power: 46, acc: 0.88, cost: 1, desc: '从影中爆发暗能。' } },
  glint:   { name: '烈光獒',   dim: 'light', atk: 22, def: 15, spd: 17, cost: 12, lv: 8,  move: { name: '烈阳裂爪', type: 'light', power: 52, acc: 0.86, cost: 2, desc: '爪刃燃起烈阳。' } },
  shade:   { name: '暗影蛾皇', dim: 'dark',  atk: 21, def: 14, spd: 19, cost: 12, lv: 8,  move: { name: '蚀月之翼', type: 'dark', power: 52, acc: 0.86, cost: 2, desc: '振翅洒下吞噬月光的鳞粉。' } },
  mirus:   { name: '镜渊圣灵', dim: 'light', atk: 24, def: 20, spd: 14, cost: 16, lv: 10, move: { name: '万象镜光', type: 'light', power: 60, acc: 0.86, cost: 2, desc: '万面镜光同时聚焦。' } },
  noctis:  { name: '渊夜魔',   dim: 'dark',  atk: 26, def: 19, spd: 15, cost: 16, lv: 10, move: { name: '夜蚀咆哮', type: 'dark', power: 60, acc: 0.86, cost: 2, desc: '令夜与暗化作咆哮。' } },
  solara:  { name: '辉耀神使', dim: 'light', atk: 31, def: 24, spd: 18, cost: 24, lv: 12, move: { name: '永昼',     type: 'light', power: 68, acc: 0.86, cost: 2, desc: '唤来永不坠落的日光。' } },
  voidmaw: { name: '虚渊终焉', dim: 'dark',  atk: 33, def: 23, spd: 16, cost: 24, lv: 12, move: { name: '终焉吞世', type: 'dark', power: 68, acc: 0.86, cost: 2, desc: '吞噬现世与希望。' } },
  aureon:  { name: '曦辉神翼', dim: 'light', atk: 35, def: 27, spd: 20, cost: 30, lv: 14, move: { name: '永晓天启', type: 'light', power: 74, acc: 0.86, cost: 2, desc: '以神翼展开永昼天启。' } },
  nyxos:   { name: '永夜龙皇', dim: 'dark',  atk: 37, def: 26, spd: 18, cost: 30, lv: 14, move: { name: '永夜葬送', type: 'dark', power: 74, acc: 0.86, cost: 2, desc: '以龙皇之名葬送光明。' } }
};

/* ---------------- 第三次进化（升阶） ----------------
   进化形态达到指定等级后可再升阶一次：属性大幅提升、换名、专属技升级为升阶技。
   属性增幅约为进化形态的 +50%，等级要求 = 进化等级 + 8，水晶消耗更高。 */
const EVO2 = {
  lumi:    { name: '曜辉星萤', atk: 8,  def: 6,  spd: 7,  cost: 14, lv: 14, move: { name: '星流万象', type: 'light', power: 84,  acc: 0.87, cost: 3, desc: '万千星辉汇成流光洪流。' } },
  umbry:   { name: '渊影夜君', atk: 9,  def: 6,  spd: 6,  cost: 14, lv: 14, move: { name: '湮影无双', type: 'dark',  power: 84,  acc: 0.87, cost: 3, desc: '将整片夜色化作利刃落下。' } },
  glint:   { name: '曦阳圣獒', atk: 11, def: 8,  spd: 9,  cost: 20, lv: 16, move: { name: '炽阳焚天', type: 'light', power: 92,  acc: 0.85, cost: 3, desc: '烈阳坠地，焚尽一切。' } },
  shade:   { name: '蚀月蛾神', atk: 11, def: 7,  spd: 10, cost: 20, lv: 16, move: { name: '月蚀降临', type: 'dark',  power: 92,  acc: 0.85, cost: 3, desc: '蛾翼遮月，噬光无声。' } },
  mirus:   { name: '万象天镜', atk: 12, def: 10, spd: 7,  cost: 26, lv: 18, move: { name: '镜界裁决', type: 'light', power: 100, acc: 0.85, cost: 3, desc: '万千镜面同时降下裁决之光。' } },
  noctis:  { name: '夜渊主宰', atk: 13, def: 10, spd: 8,  cost: 26, lv: 18, move: { name: '渊夜湮灭', type: 'dark',  power: 100, acc: 0.85, cost: 3, desc: '夜之深渊吞没一切声响。' } },
  solara:  { name: '永昼圣曜', atk: 16, def: 12, spd: 9,  cost: 38, lv: 20, move: { name: '白昼恒明', type: 'light', power: 110, acc: 0.85, cost: 3, desc: '日光永驻，黑暗永逝。' } },
  voidmaw: { name: '噬虚吞渊', atk: 17, def: 12, spd: 8,  cost: 38, lv: 20, move: { name: '终焉噬界', type: 'dark',  power: 110, acc: 0.85, cost: 3, desc: '连虚无也一并吞噬。' } },
  aureon:  { name: '曦光圣穹', atk: 18, def: 14, spd: 10, cost: 48, lv: 22, move: { name: '天启曙光', type: 'light', power: 118, acc: 0.85, cost: 3, desc: '神翼展开，曙光如审判降临。' } },
  nyxos:   { name: '冥夜龙神', atk: 19, def: 13, spd: 9,  cost: 48, lv: 22, move: { name: '永夜神葬', type: 'dark',  power: 118, acc: 0.85, cost: 3, desc: '龙神一声长啸，葬尽长夜。' } }
};

/* ---------------- 区域事件点 ----------------
   每个区域 2 个事件点：NPC 训练师对战（给金币与医药补给）与石碑剧情（给光尘记载）。
   地图上是发光物件（见 diorama3d.js 的 EVENTS），靠近后按「探索」触发；每处只能完成一次。 */
const ZONES = [
  { id: 'B-01', name: '锈熄街区', desc: '废弃宿舍与管线交错的下层街区，微光与暗绒出没。',
    species: [ ['lumi', .34], ['umbry', .34], ['glint', .18], ['shade', .14] ],
    req: 0, boss: { id: 'glint', name: '锈蚀的看守兽', lv: 3, hpMul: 1.2, atkMul: 1.0 },
    events: [
      { id: 'B-01-npc', type: 'npc', name: '流浪训练师 · 阿澈', icon: '人', x: 8.6, z: 2.4,
        team: [ { id: 'umbry', lv: 2, name: '阿澈的暗绒' }, { id: 'lumi', lv: 2, name: '阿澈的微光萤' } ],
        intro: '「新来的？想在这片街区活下去，先过我这关。输了可别哭。」',
        win: '「不错，有几分训练师的样子。这些补给拿去，前面还有更难对付的东西。」',
        reward: { coins: 25, potions: 2 } },
      { id: 'B-01-stele', type: 'stele', name: '锈蚀石碑', icon: '碑', x: -8.6, z: -2.4,
        title: 'B-01 · 锈蚀石碑',
        text: '碑面残存着旧城的刻度：『第一缕光不是从天上来的，是有人在地下点燃的。』\n\n字迹被锈蚀吞去了一半，背面刻着一个小小的光纹。',
        reward: { crystals: 3 } }
    ] },
  { id: 'B-02', name: '冷却中枢', desc: '恒温管道深处，稀有灵体被冷却液的气雾吸引。',
    species: [ ['glint', .27], ['shade', .27], ['mirus', .23], ['noctis', .23] ],
    req: 1, boss: { id: 'noctis', name: '冷却管区的暴走体', lv: 5, hpMul: 1.25, atkMul: 1.05 },
    events: [
      { id: 'B-02-npc', type: 'npc', name: '管线工程师 · 洛', icon: '人', x: -8.6, z: 2.4,
        team: [ { id: 'mirus', lv: 4, name: '洛的尘镜灵' }, { id: 'shade', lv: 4, name: '洛的影蛾' } ],
        intro: '「这片管区归我检修。你的队伍若不够硬，就别往深层走。」',
        win: '「行啊，连冷却管区的暴走体都难不住你了。收下吧，深层需要更多准备。」',
        reward: { coins: 45, potions: 3, crystals: 2 } },
      { id: 'B-02-stele', type: 'stele', name: '冷却石碑', icon: '碑', x: 8.6, z: -2.4,
        title: 'B-02 · 冷却石碑',
        text: '石碑被冷却液浸得发蓝：『光与暗本是一体。分开了，才有了训练师。』\n\n你发现碑文旁刻着一行小字：『把光还给整座地下城。』',
        reward: { crystals: 5 } }
    ] },
  { id: 'B-03', name: '裂隙深渊', desc: '地下城最深处的裂隙，光暗圣灵在此共鸣。',
    species: [ ['mirus', .2], ['noctis', .2], ['solara', .3], ['voidmaw', .3] ],
    req: 2, boss: { id: 'voidmaw', name: '终焉守卫 · 渊祖', lv: 8, hpMul: 1.35, atkMul: 1.1 },
    events: [
      { id: 'B-03-npc', type: 'npc', name: '渊行者 · 岚', icon: '人', x: -8.6, z: -2.4,
        team: [ { id: 'glint', lv: 7, name: '岚的烈光犬' }, { id: 'noctis', lv: 7, name: '岚的渊夜兽' }, { id: 'mirus', lv: 7, name: '岚的尘镜灵' } ],
        intro: '「走到这里的人不多。让我看看，你够不够格面对渊祖。」',
        win: '「很好。真正的光从不是等来的——去把它夺回来。」',
        reward: { coins: 70, potions: 3, crystals: 5 } },
      { id: 'B-03-stele', type: 'stele', name: '裂隙石碑', icon: '碑', x: 8.6, z: 2.4,
        title: 'B-03 · 裂隙石碑',
        text: '裂隙边缘的石碑半浸在光里：『光渊之门不为强者而开，只为愿意把光分给别人的训练师而开。』\n\n碑前的裂隙微微发亮，仿佛在回应你。',
        reward: { crystals: 8 } }
    ] },
  { id: 'B-04', name: '晨昏残响', desc: '主线之后的终局地带：光与暗的余响在此交汇，曦辉与永夜盘踞。',
    species: [ ['aureon', .3], ['nyxos', .3], ['solara', .2], ['voidmaw', .2] ],
    req: 3, boss: { id: 'nyxos', name: '永夜龙皇 · 冕', lv: 13, hpMul: 1.5, atkMul: 1.2 },
    events: [
      { id: 'B-04-npc', type: 'npc', name: '渊行者 · 澜', icon: '人', x: 8.6, z: -2.4,
        team: [ { id: 'solara', lv: 12, name: '澜的辉耀圣灵' }, { id: 'aureon', lv: 12, name: '澜的曦辉天翼' }, { id: 'voidmaw', lv: 12, name: '澜的虚渊巨口' } ],
        intro: '「连渊祖都倒在了你面前……那么，晨昏残响的另一头，也交给你了。」',
        win: '「永夜龙皇不是终点，是开始。收下这些，替我看看那条晨昏线的尽头。」',
        reward: { coins: 120, potions: 4, crystals: 8 } },
      { id: 'B-04-stele', type: 'stele', name: '晨昏石碑', icon: '碑', x: -8.6, z: 2.4,
        title: 'B-04 · 晨昏石碑',
        text: '石碑一半浸在光里、一半沉在夜里：『光渊从未闭合——它只是在等待愿意同时握住光与暗的人。』\n\n碑身微微震颤，晨昏的余响在回应你的足迹。',
        reward: { crystals: 10 } }
    ] }
];
const ZONE_MAP = Object.fromEntries(ZONES.map((z) => [z.id, z]));
const RANKS = ['见习训练师', '初级训练师', '精英训练师', '渊行者'];

/* ---------------- 存档 ---------------- */
const SAVE_KEY = 'guangyuan3088_v1';
const SAVE_VERSION = 5;
let state = null;

// 存档版本迁移：老档（v1 / 无版本号）补齐新字段后升级到当前版本。
// 返回 false 表示不是可读的存档（坏档，或来自更新版本的存档）。
function migrateSave(s) {
  if (!s || typeof s !== 'object') return false;
  const v = typeof s.v === 'number' ? s.v : 1;
  if (v > SAVE_VERSION) return false;
  if (v < 2) {
    if (!s.corridor || typeof s.corridor !== 'object') s.corridor = { week: '', best: 0, claimed: 0, bestEver: 0, runs: 0 };
    s.v = 2;
  }
  if (v < 3) {
    (Array.isArray(s.collection) ? s.collection : []).forEach((m) => {
      if (m && typeof m === 'object') {
        if (typeof m.shiny !== 'boolean') m.shiny = false;
        if (typeof m.trait !== 'string') m.trait = TRAITS[(Math.random() * TRAITS.length) | 0].id;
      }
    });
    s.v = 3;
  }
  if (v < 4) {
    if (!Array.isArray(s.gear)) s.gear = [];
    (Array.isArray(s.collection) ? s.collection : []).forEach((m) => { if (m && typeof m === 'object' && !m.equip) m.equip = {}; });
    if (typeof s.idleOn !== 'boolean') s.idleOn = false;
    s.v = 4;
  }
  if (v < 5) {
    if (typeof s.checkpoint !== 'object' || s.checkpoint === null) s.checkpoint = null;
    if (typeof s.checkpoints !== 'number') s.checkpoints = 0;
    s.v = 5;
  }
  if (typeof s.drinks !== 'number') s.drinks = 0;
  if (typeof s.books !== 'number') s.books = 0;
  if (typeof s.manuals !== 'number') s.manuals = 0;
  if (typeof s.autoBattle !== 'boolean') s.autoBattle = false;
  if (typeof s.autoCheckpoint !== 'boolean') s.autoCheckpoint = true;
  if (typeof s.checkpoint !== 'object' || s.checkpoint === null) s.checkpoint = null;
  if (typeof s.checkpoints !== 'number') s.checkpoints = 0;
  return true;
}

/* 个体天赋：每只非 BOSS 怪兽生成时随机 1 条词条；异色个体 3% 概率，属性 ×1.08 */
const TRAITS = [
  { id: 'atk',   name: '猛攻', desc: '造成的伤害 +8%。' },
  { id: 'def',   name: '坚壳', desc: '受到的伤害 -8%。' },
  { id: 'spd',   name: '疾风', desc: '速度提升 10%，更容易抢到先手。' },
  { id: 'catch', name: '引灵', desc: '出战时捕获率 +5。' },
  { id: 'ep',    name: '蓄能', desc: '战斗开始时额外获得 2 点能量。' },
  { id: 'tough', name: '厚血', desc: '最大生命 +10%（生成时生效）。' },
  { id: 'xp',    name: '好学', desc: '出战时获得的经验 +20%。' },
  { id: 'coin',  name: '寻宝', desc: '出战时战斗获得的金币 +30%。' }
];
const TRAIT_MAP = {};
TRAITS.forEach((t) => { TRAIT_MAP[t.id] = t; });

/* ---------------- 装备系统：三槽位（攻击核心/装甲板/疾行靴），战斗读取点生效 ---------------- */
const GEAR_SLOTS = [
  { id: 'weapon', name: '攻击核心', stat: 'atk' },
  { id: 'armor', name: '装甲板', stat: 'def' },
  { id: 'boots', name: '疾行靴', stat: 'spd' }
];
const GEAR_SLOT_MAP = {};
GEAR_SLOTS.forEach((s) => { GEAR_SLOT_MAP[s.id] = s; });
const GEAR_RARITIES = [
  { id: 'common', name: '普通', mul: 1, sell: 15, color: '#9fb4c8' },
  { id: 'rare', name: '稀有', mul: 1.6, sell: 40, color: '#57e6ff' },
  { id: 'epic', name: '史诗', mul: 2.4, sell: 110, color: '#b08cff' },
  { id: 'legend', name: '传说', mul: 3.4, sell: 280, color: '#ffd76a' }
];
const GEAR_RARITY_MAP = {};
GEAR_RARITIES.forEach((r) => { GEAR_RARITY_MAP[r.id] = r; });
const GEAR_CAP = 24;
let gearSeq = 0;
function rollRarity(boss) {
  const pool = boss
    ? ['rare', 'rare', 'rare', 'epic', 'epic', 'legend', 'common']
    : ['common', 'common', 'common', 'common', 'common', 'common', 'rare', 'rare', 'rare', 'epic', 'epic', 'legend'];
  return GEAR_RARITY_MAP[pool[(Math.random() * pool.length) | 0]];
}
function rollGear(lv, boss = false) {
  const rar = rollRarity(boss);
  const slot = GEAR_SLOTS[(Math.random() * GEAR_SLOTS.length) | 0];
  return {
    id: 'g' + Date.now().toString(36) + (gearSeq++).toString(36),
    slot: slot.id, rarity: rar.id, lv: Math.max(1, lv | 0),
    val: Math.max(2, Math.round((2 + Math.max(1, lv | 0) * 0.7) * rar.mul)),
    name: rar.name + slot.name
  };
}
function eqBonus(m, slotId) {
  const it = m && m.equip && m.equip[slotId];
  return it && typeof it.val === 'number' ? it.val : 0;
}

/* ---------------- 挂机修炼：8 秒一跳的模拟刷怪（经验 ≈ 手动 35%，消耗 HP） ---------------- */
const IDLE_INTERVAL = 8;
let idleTimer = 0;
function setIdle(on, why) {
  state.idleOn = on === true;
  idleTimer = 0;
  saveState();
  renderHud();
  if (why) toast(why);
}
function idleFight() {
  const m = activeMon();
  if (!m || m.hp <= 0) { setIdle(false); toast('挂机停止：无可战怪兽'); return; }
  if (m.hp <= m.maxHp * 0.2) { setIdle(false); toast('挂机停止：' + monName(m) + ' HP 过低，先回复再挂'); return; }
  const z = zone();
  const sp = rollSpecies(z);
  const lv = state.zoneIdx >= 3
    ? clamp(10 + Math.floor(Math.random() * 4), 10, 14)
    : clamp(1 + Math.floor(state.zoneIdx * 2 + (z.req === 0 ? 0 : 1) + Math.random() * 2.2), 1, 12);
  const win = Math.random() < clamp(0.55 + (m.level - lv) * 0.12, 0.3, 0.95);
  const exp = Math.max(1, Math.round((12 + lv * 4) * (win ? 0.35 : 0.15)));
  const coins = win ? Math.round((6 + lv * 2) * 0.4) : 0;
  const dmg = Math.max(1, Math.round(m.maxHp * (win ? 0.06 : 0.11)));
  m.hp = Math.max(1, m.hp - dmg);
  grantMonXp(m, exp);
  state.coins += coins;
  addTrainerXp(Math.max(1, Math.round(exp * 0.6)));
  checkAchievements();
  saveState();
  renderHud();
  toast('挂机·' + (win ? '胜' : '负') + '：+' + exp + ' 经验' + (coins ? ' +' + coins + ' 金' : '') + ' -' + dmg + ' HP', 1200);
}

function newInstance(speciesId, level, isBoss = false) {
  const sp = SPECIES_MAP[speciesId];
  const shiny = !isBoss && Math.random() < 0.03;
  const m = {
    uid: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    species: speciesId, level, isBoss, xp: 0,
    shiny,
    trait: isBoss ? null : TRAITS[(Math.random() * TRAITS.length) | 0].id
  };
  const shine = shiny ? 1.08 : 1;
  const hp = Math.floor((sp.base.hp + level * sp.base.hp * 0.42) * (m.trait === 'tough' ? 1.1 : 1) * shine);
  m.hp = hp; m.maxHp = hp;
  m.atk = Math.floor((sp.base.atk + level * sp.base.atk * 0.2) * shine);
  m.def = Math.floor((sp.base.def + level * sp.base.def * 0.2) * shine);
  m.spd = Math.floor((sp.base.spd + Math.floor(level * 0.3)) * shine);
  return m;
}

function newState() {
  const starter = newInstance('lumi', 1);
  return {
    v: SAVE_VERSION,
    audio: { sound: true, sfxVol: 0.6, musicVol: 0.22 },
    trainerLv: 1, xp: 0, xpToNext: 24,
    crystals: 0, coins: 0,
    baits: 3, potions: 2, drinks: 1, books: 0, manuals: 0,
    zoneIdx: 0, explored: 0,
    collection: [starter], activeUid: starter.uid,
    seen: {}, caught: {}, dex: [starter.species],
    bosses: [], cleared: false,
    pickups: {},
    gear: [],
    events: {},
    storySeen: [], tutorialSeen: [], achievements: [], createdAt: Date.now(),
    daily: { date: '', done: false, wins: 0 },
    corridor: { week: '', best: 0, claimed: 0, bestEver: 0, runs: 0 },
    autoBattle: false,
    idleOn: false,
    autoCheckpoint: true,
    lowPerf: false,
    checkpoint: null,
    checkpoints: 0
  };
}

function isMon(o) {
  return o && typeof o === 'object' && typeof o.species === 'string' && SPECIES_MAP[o.species]
    && typeof o.hp === 'number' && typeof o.maxHp === 'number' && typeof o.level === 'number';
}

function loadState() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    let s;
    try { s = JSON.parse(raw); if (!Array.isArray(s.collection) || !s.collection.every(isMon) || !s.collection.length) throw new Error('bad save'); }
    catch (e1) {
      // 坏档兜底：主存档损坏时尝试读取上次正常保存份；都不行就返回 null（新档），并把坏档原样留作 .corrupt
      try {
        const bak = localStorage.getItem(SAVE_KEY + '_bak');
        if (bak) {
          const ok = JSON.parse(bak);
          if (ok && Array.isArray(ok.collection) && ok.collection.length && ok.collection.every(isMon)) { s = ok; window.__GY_SAVE_RECOVERED = true; }
        }
        if (!s) { try { localStorage.setItem(SAVE_KEY + '_corrupt', raw); } catch (e2) {} }
      } catch (e3) {}
      if (!s) return null;
    }
    if (!migrateSave(s)) return null;
    if (!Array.isArray(s.collection) || !s.collection.every(isMon)) return null;
    if (!s.collection.length) return null;
    if (!s.collection.some((m) => m.uid === s.activeUid)) s.activeUid = s.collection[0].uid;
    s.collection.forEach((m) => {
      const sp = SPECIES_MAP[m.species];
      const hp = Math.floor(sp.base.hp + m.level * sp.base.hp * 0.42);
      m.maxHp = Math.max(hp, m.maxHp || 0);
      m.hp = clamp(m.hp, 0, m.maxHp);
      m.atk = Math.max(1, Math.floor(m.atk || sp.base.atk));
      m.def = Math.max(1, Math.floor(m.def || sp.base.def));
      m.spd = Math.max(1, Math.floor(m.spd || sp.base.spd));
      if (typeof m.xp !== 'number') m.xp = 0;
      if (!m.uid) m.uid = 'u' + Math.random().toString(36).slice(2, 9);
      if (typeof m.shiny !== 'boolean') m.shiny = false;
      if (typeof m.trait !== 'string') m.trait = TRAITS[(Math.random() * TRAITS.length) | 0].id;
      if (!m.equip || typeof m.equip !== 'object') m.equip = {};
      ['weapon', 'armor', 'boots'].forEach((sl) => {
        const it = m.equip[sl];
        if (!it || typeof it !== 'object' || !GEAR_SLOT_MAP[it.slot] || !GEAR_RARITY_MAP[it.rarity] || typeof it.val !== 'number') m.equip[sl] = null;
      });
    });
    if (!Array.isArray(s.dex)) s.dex = [];
    s.dex = Array.from(new Set(s.dex.filter((id) => SPECIES_MAP[id])));
    if (!s.dex.length) s.dex = [s.collection[0].species];
    if (!Array.isArray(s.bosses)) s.bosses = [];
    if (!Array.isArray(s.gear)) s.gear = [];
    s.gear = s.gear.filter((it) => it && typeof it === 'object' && GEAR_SLOT_MAP[it.slot] && GEAR_RARITY_MAP[it.rarity] && typeof it.val === 'number').slice(0, GEAR_CAP);
    if (typeof s.idleOn !== 'boolean') s.idleOn = false;
    if (!Array.isArray(s.storySeen)) s.storySeen = [];
    if (!Array.isArray(s.tutorialSeen)) s.tutorialSeen = [];
    if (!Array.isArray(s.achievements)) s.achievements = [];
    if (!s.audio || typeof s.audio !== 'object') s.audio = { sound: true, sfxVol: 0.6, musicVol: 0.22 };
    if (typeof s.audio.sound !== 'boolean') s.audio.sound = true;
    s.audio.sfxVol = clamp(typeof s.audio.sfxVol === 'number' ? s.audio.sfxVol : 0.6, 0, 1);
    s.audio.musicVol = clamp(typeof s.audio.musicVol === 'number' ? s.audio.musicVol : 0.22, 0, 1);
    if (!s.pickups || typeof s.pickups !== 'object') s.pickups = {};
    if (!s.events || typeof s.events !== 'object') s.events = {};
    if (!s.daily || typeof s.daily !== 'object') s.daily = { date: '', done: false, wins: 0 };
    if (typeof s.daily.date !== 'string') s.daily.date = '';
    if (typeof s.daily.done !== 'boolean') s.daily.done = false;
    if (typeof s.daily.wins !== 'number') s.daily.wins = 0;
    if (!s.corridor || typeof s.corridor !== 'object') s.corridor = { week: '', best: 0, claimed: 0, bestEver: 0, runs: 0 };
    if (typeof s.corridor.week !== 'string') s.corridor.week = '';
    s.corridor.best = Math.max(0, s.corridor.best | 0);
    s.corridor.claimed = Math.max(0, s.corridor.claimed | 0);
    s.corridor.bestEver = Math.max(0, s.corridor.bestEver | 0);
    s.corridor.runs = Math.max(0, s.corridor.runs | 0);
    s.v = SAVE_VERSION;
    s.zoneIdx = clamp(s.zoneIdx | 0, 0, ZONES.length - 1);
    s.baits = Math.max(0, s.baits | 0); s.potions = Math.max(0, s.potions | 0); s.drinks = Math.max(0, s.drinks | 0);
    s.books = Math.max(0, s.books | 0); s.manuals = Math.max(0, s.manuals | 0);
    if (typeof s.autoBattle !== 'boolean') s.autoBattle = false;
    if (typeof s.autoCheckpoint !== 'boolean') s.autoCheckpoint = true;
    if (typeof s.lowPerf !== 'boolean') s.lowPerf = false;
    if (![1, 2, 3].includes(s.battleSpeed)) s.battleSpeed = 1;
    s.coins = Math.max(0, s.coins | 0); s.crystals = Math.max(0, s.crystals | 0);
    s.trainerLv = Math.max(1, s.trainerLv | 0); s.xp = Math.max(0, s.xp | 0);
    s.xpToNext = Math.max(4, s.xpToNext | 0); s.explored = Math.max(0, s.explored | 0);
    if (typeof s.cleared !== 'boolean') s.cleared = false;
    if (!s.seen || typeof s.seen !== 'object') s.seen = {};
    if (!s.caught || typeof s.caught !== 'object') s.caught = {};
    if (typeof s.checkpoints !== 'number' || !isFinite(s.checkpoints)) s.checkpoints = 0;
    if (s.checkpoint && typeof s.checkpoint !== 'object') s.checkpoint = null;
    if (!s.collection.some((m) => m.uid === s.activeUid)) s.activeUid = s.collection[0].uid;
    return s;
  } catch (e) { return null; }
}

function saveState() {
  const body = JSON.stringify(state);
  try { localStorage.setItem(SAVE_KEY, body); } catch (e) { /* ignore */ }
  // 上次正常保存份：读完备份就别再写，免得把仅存的好档覆盖掉
  if (!window.__GY_SAVE_RECOVERED) { try { localStorage.setItem(SAVE_KEY + '_bak', body); } catch (e) { /* ignore */ } }
  else window.__GY_SAVE_RECOVERED = false;
}

/* ---------------- 存档导入（阶段 17） ----------------
   parseSaveText(text) 解析并校验存档码 → 归一化对象或 null；不写盘。
   importSaveText(text) 兼容旧/新格式：纯 Base64 JSON 或 GY3088:<b64>；
   写入前先把当前存档备份，再写；失败不覆盖。 */
const SAVE_CODE_PREFIX = 'GY3088:';
function parseSaveText(text) {
  try {
    let raw = String(text == null ? '' : text).trim();
    if (!raw) return null;
    if (raw.indexOf(SAVE_CODE_PREFIX) === 0) raw = raw.slice(SAVE_CODE_PREFIX.length);
    raw = raw.replace(/\s+/g, '');
    const obj = JSON.parse(decodeURIComponent(escape(atob(raw))));
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    if (!Array.isArray(obj.collection) || !obj.collection.length || !obj.collection.every(isMon)) return null;
    if (!migrateSave(obj)) return null;
    return obj;
  } catch (e) { return null; }
}
function importSaveText(text) {
  const obj = parseSaveText(text);
  if (!obj) return false;
  try { const cur = localStorage.getItem(SAVE_KEY); if (cur) localStorage.setItem(SAVE_KEY + '_bak', cur); } catch (e) { /* ignore */ }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(obj));
    location.reload();
    return true;
  } catch (e) { return false; }
}

/* ---------------- 战斗前自动存档点（checkpoint） ----------------
   开战前把「可回档的状态」存进 state.checkpoint，随存档一起落盘。
   规则：
   - 野生遇敌 / 首领战 / 剧情战 / 每日试炼 / 回廊：开战前自动存一次，同一场战斗（连战换敌）不重复覆盖。
   - 战斗结束（无论胜负）后自动存档点被清掉：败仗或误操作可以「回到战斗前」，不会污染进度。
   - 回廊跨层保留（每层开战前刷新），回档后从回廊第 1 层重来，已拿的层间奖励作废。
   - 任何「已被消费」的东西都随快照一起还原：金币、水晶、被消耗的诱饵/凝胶/饮料/经验书、被捕获的新怪兽、
     导致的升级、成就、每日试炼完成状态、回廊最佳层数等。
   - 设置里可关闭自动存档点；手动存档点（导出档 / 本机快照）是另一条通路，见 settings 面板。 */
let checkpointArmed = false;   // 本次开战前是否已写入
function buildCheckpoint(label) {
  let snap;
  try { snap = JSON.parse(JSON.stringify(state)); } catch (e) { return null; }
  if (!snap || typeof snap !== 'object') return null;
  // 快照自身不携带上一份 checkpoint，避免递归膨胀
  snap.checkpoint = null;
  delete snap.activeBattleId;
  return {
    at: Date.now(), label: label || '战斗前',
    snap: snap
  };
}
function saveCheckpoint(label) {
  if (!state || state.autoCheckpoint === false) return false;
  const cp = buildCheckpoint(label || '战斗前');
  if (!cp) return false;
  state.checkpoint = cp;
  checkpointArmed = true;
  state.checkpoints = (state.checkpoints || 0) + 1;
  saveState();
  return true;
}
function clearCheckpoint() {
  if (state && state.checkpoint) { state.checkpoint = null; saveState(); }
  checkpointArmed = false;
}
function checkpointInfo() {
  const cp = state && state.checkpoint;
  if (!cp || !cp.snap || typeof cp.snap !== 'object') return null;
  const s = cp.snap;
  const when = new Date(cp.at || 0);
  const pad = (n) => String(n).padStart(2, '0');
  const time = when.getFullYear() + '-' + pad(when.getMonth() + 1) + '-' + pad(when.getDate()) + ' ' + pad(when.getHours()) + ':' + pad(when.getMinutes());
  return {
    label: cp.label || '战斗前', when: time,
    zone: s.zoneIdx >= 0 && ZONES[s.zoneIdx] ? ZONES[s.zoneIdx].id : '',
    coins: s.coins | 0, crystals: s.crystals | 0,
    trainerLv: s.trainerLv | 0,
    monsters: Array.isArray(s.collection) ? s.collection.length : 0
  };
}
// 回到最近一次自动存档点：还原战前状态并安全退出战斗场景
function restoreCheckpoint() {
  const cp = state && state.checkpoint;
  if (!cp || !cp.snap || typeof cp.snap !== 'object' || !Array.isArray(cp.snap.collection) || !cp.snap.collection.length) { toast('没有可用的战斗前存档点'); return false; }
  if (battleState.active) {
    if (battleState.busy) { toast('当前回合结算中，稍等片刻再回档'); return false; }
    if (typeof corridorResolve === 'function' && corridorResolve) { corridorResolve = null; }
    corridorRun = null;
    battleState.active = false;
    $('#battle').classList.add('hidden');
    document.getElementById('app').classList.remove('is-battle');
    if (window.__GY3D && window.__GY3D.setBattle) window.__GY3D.setBattle({ active: false });
    if (typeof window.__applyZoneBg === 'function') window.__applyZoneBg(zone().id);
  }
  try {
    const raw = JSON.parse(JSON.stringify(cp.snap));
    raw.checkpoint = null;
    if (!migrateSave(raw)) throw new Error('bad snapshot');
    if (!Array.isArray(raw.collection) || !raw.collection.length || !raw.collection.every(isMon)) throw new Error('bad snapshot');
    // 保留当前自动存档点开关与统计，其余全部还原
    raw.checkpoints = state.checkpoints || 0;
    if (typeof state.autoCheckpoint === 'boolean') raw.autoCheckpoint = state.autoCheckpoint;
    state = raw;
    state.checkpoint = { at: cp.at, label: cp.label, snap: JSON.parse(JSON.stringify(raw)) };
    state.checkpoint.snap.checkpoint = null;
  } catch (e) { toast('存档点数据损坏，无法回档'); return false; }
  // 回到开战前：存档点保留（下次开战会被新快照覆盖），并解除「已存档」标记，保证下一场遇敌重新存档
  checkpointArmed = false;
  saveState(); renderHud();
  return true;
}
// 开战前自动存档：同一场战斗（连战换敌）只存一次
function armCheckpoint(label) {
  if (checkpointArmed && state && state.checkpoint) return;
  saveCheckpoint(label);
}

const activeMon = () => state.collection.find((m) => m.uid === state.activeUid) || state.collection[0];
const zone = () => ZONES[state.zoneIdx];

/* ---------------- 进化 / 成就 工具 ---------------- */
const monName = (m) => (m && m.evoName) || (m && SPECIES_MAP[m.species] ? SPECIES_MAP[m.species].name : '?');
const monSprite = (m) => (m && m.evoForm) || (m && m.species);
const canEvolve = (m) => !!(m && m.evo !== true && EVOS[m.species]);
const canEvolveNow = (m) => canEvolve(m) && m.level >= EVOS[m.species].lv && state.crystals >= EVOS[m.species].cost;
const evoStatus = (m) => canEvolve(m) ? { lv: EVOS[m.species].lv, cost: EVOS[m.species].cost, okLv: m.level >= EVOS[m.species].lv, okCost: state.crystals >= EVOS[m.species].cost } : null;
// 升阶（第三次进化）：进化形态（evoStage 1）达到等级 + 水晶后可再升一阶
const evoStageOf = (m) => (m ? (m.evoStage || (m.evo === true ? 1 : 0)) : 0);
const canAscend = (m) => !!(m && evoStageOf(m) === 1 && EVOS[m.species] && EVO2[m.species]);
const canAscendNow = (m) => canAscend(m) && m.level >= EVO2[m.species].lv && state.crystals >= EVO2[m.species].cost;
const ascStatus = (m) => canAscend(m) ? { name: EVO2[m.species].name, lv: EVO2[m.species].lv, cost: EVO2[m.species].cost, okLv: m.level >= EVO2[m.species].lv, okCost: state.crystals >= EVO2[m.species].cost } : null;

// 每场战斗后检查成就（不弹窗打断战斗，只发 toast + 音效 + 写存档）
function checkAchievements() {
  if (!Array.isArray(state.achievements)) state.achievements = [];
  const got = [];
  ACHIEVEMENTS.forEach((a) => { if (!state.achievements.includes(a.id) && a.check()) { state.achievements.push(a.id); got.push(a); } });
  got.forEach((a) => { toast('成就解锁：' + a.name + '（金币 +' + (a.reward || 0) + '）', 2200); if (a.reward) state.coins += a.reward; sfx('levelup'); });
  return got;
}

// 成就清单：每条有 id / name / desc / reward / check()
const ACHIEVEMENTS = [
  { id: 'first-catch', name: '初次捕获', desc: '捕获第一只野生怪兽。', reward: 10, check: () => Object.keys(state.caught || {}).length >= 1 },
  { id: 'light-dark', name: '光与暗', desc: '同时拥有光属性与暗属性的怪兽。', reward: 15, check: () => caughtType('light') && caughtType('dark') },
  { id: 'dex-five', name: '图鉴五器', desc: '在光渊图鉴中收录 5 种怪兽。', reward: 20, check: () => (state.dex || []).length >= 5 },
  { id: 'first-boss', name: '街区守卫', desc: '击败 B-01 锈蚀的看守兽。', reward: 20, check: () => (state.bosses || []).includes('B-01') },
  { id: 'deep-dive', name: '深入裂隙', desc: '解锁 B-03 · 裂隙深渊。', reward: 25, check: () => state.zoneIdx >= 2 || (state.bosses || []).includes('B-02') },
  { id: 'clear', name: '渊行者', desc: '击败最终的终焉守卫。', reward: 50, check: () => state.cleared === true },
  { id: 'evo-first', name: '觉醒之始', desc: '完成第一次怪兽进化。', reward: 15, check: () => (state.collection || []).some((m) => m.evo === true) },
  { id: 'evo-all', name: '万象全开', desc: '集齐全部 10 种进化形态。', reward: 40, check: () => Object.keys(EVOS).filter((id) => state.collection.some((m) => m.species === id && m.evo === true)).length >= Object.keys(EVOS).length },
  { id: 'lv10', name: '久经历练', desc: '训练师达到 Lv.10。', reward: 30, check: () => state.trainerLv >= 10 },
  { id: 'dex-all', name: '光渊全录', desc: '在图鉴中收录全部 10 种怪兽。', reward: 60, check: () => (state.dex || []).length >= SPECIES.length },
  { id: 'rich', name: '小有积蓄', desc: '持有 200 金币。', reward: 20, check: () => state.coins >= 200 },
  { id: 'corridor-10', name: '回廊行者', desc: '在光渊回廊中到达第 10 层。', reward: 30, check: () => ((state.corridor && state.corridor.bestEver) || 0) >= 10 }
  ,{ id: 'shiny', name: '星光猎手', desc: '捕获一只异色怪兽。', reward: 30, check: () => (state.collection || []).some((m) => m.shiny === true) }
  ,{ id: 'gear-first', name: '初装在身', desc: '获得第一件装备。', reward: 15, check: () => (state.gear || []).length >= 1 || (state.collection || []).some((m) => m.equip && Object.values(m.equip).some(Boolean)) }
  ,{ id: 'abyss', name: '晨昏之主', desc: '击败终局区 B-04 的永夜龙皇。', reward: 80, check: () => (state.bosses || []).includes('B-04') }
];

/* ---------------- 音效（WebAudio 程序化合成，零素材） ---------------- */
/* 所有声音都由振荡器/噪声即时合成，不加载任何音频文件。
   手机浏览器要求用户手势后才能开声，所以 AudioContext 在第一次点击/触摸时才创建。 */
const AudioFX = (() => {
  const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
  let ctx = null, master = null, musicGain = null, noiseBuf = null;
  let musicTimer = 0, musicStep = 0;
  const cfg = () => (state && state.audio) || { sound: true, sfxVol: 0.6, musicVol: 0.22 };
  function ensure() {
    if (!AC) return null;
    if (ctx) return ctx;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.connect(ctx.destination);
      master.gain.value = cfg().sound ? cfg().sfxVol : 0;
      musicGain.gain.value = cfg().sound ? cfg().musicVol : 0;
      const len = ctx.sampleRate * 1.2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      noiseBuf = buf;
    } catch (e) { ctx = null; return null; }
    return ctx;
  }
  function live() { return cfg().sound; }
  function sync() {
    const c = cfg();
    if (!ctx) return;
    try {
      master.gain.value = c.sound ? c.sfxVol : 0;
      musicGain.gain.value = c.sound ? c.musicVol : 0;
      if (ctx.state === 'suspended' && c.sound) ctx.resume();
    } catch (e) {}
  }
  function tone(freq, dur, opt) {
    if (!live() || !ctx) return;
    opt = opt || {};
    const t = ctx.currentTime + (opt.delay || 0);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = opt.type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (opt.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opt.slideTo), t + dur);
    const v = (opt.vol == null ? 0.25 : opt.vol);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + (opt.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(opt.dest || master);
    osc.start(t); osc.stop(t + dur + 0.03);
  }
  function noise(dur, opt) {
    if (!live() || !ctx || !noiseBuf) return;
    opt = opt || {};
    const t = ctx.currentTime + (opt.delay || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = opt.type || 'bandpass';
    f.frequency.setValueAtTime(opt.freq || 1500, t);
    if (opt.slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, opt.slideTo), t + dur);
    f.Q.value = opt.q || 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, opt.vol == null ? 0.16 : opt.vol), t + (opt.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.03);
  }
  const sfx = {
    click() { tone(620, 0.06, { type: 'sine', vol: 0.1, slideTo: 460 }); },
    explore() { tone(300, 0.12, { type: 'sine', vol: 0.14, slideTo: 560 }); },
    encounter() { tone(440, 0.12, { type: 'triangle', vol: 0.18, slideTo: 880 }); tone(660, 0.16, { type: 'triangle', vol: 0.16, delay: 0.1, slideTo: 1320 }); },
    attack(type) {
      if (type === 'dark') { noise(0.2, { freq: 320, slideTo: 90, type: 'lowpass', vol: 0.22 }); tone(140, 0.22, { type: 'sawtooth', vol: 0.16, slideTo: 60 }); }
      else if (type === 'light' || type === 'psychic') { tone(880, 0.14, { type: 'sine', vol: 0.18, slideTo: 1500 }); noise(0.12, { freq: 3200, vol: 0.08 }); }
      else { noise(0.14, { freq: 900, slideTo: 250, vol: 0.2 }); tone(220, 0.1, { type: 'square', vol: 0.08, slideTo: 120 }); }
    },
    hit() { noise(0.16, { freq: 800, slideTo: 120, type: 'lowpass', vol: 0.24 }); tone(160, 0.18, { type: 'sawtooth', vol: 0.12, slideTo: 70 }); },
    hurt() { tone(210, 0.2, { type: 'square', vol: 0.14, slideTo: 90 }); noise(0.12, { freq: 500, vol: 0.1 }); },
    bind() { tone(1200, 0.14, { type: 'sine', vol: 0.14, slideTo: 700 }); tone(900, 0.16, { type: 'sine', vol: 0.12, delay: 0.09, slideTo: 520 }); },
    bait() { tone(700, 0.09, { type: 'triangle', vol: 0.16, slideTo: 1000 }); noise(0.1, { freq: 2000, vol: 0.08, delay: 0.05 }); },
    heal() { tone(520, 0.14, { type: 'sine', vol: 0.16, slideTo: 780 }); tone(780, 0.18, { type: 'sine', vol: 0.14, delay: 0.12, slideTo: 1040 }); },
    capture() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.18, delay: i * 0.09 })); },
    fail() { tone(300, 0.16, { type: 'sawtooth', vol: 0.12, slideTo: 180 }); },
    victory() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.18, delay: i * 0.12 })); },
    levelup() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, { type: 'sine', vol: 0.18, delay: i * 0.08 })); },
    boss() { tone(110, 0.5, { type: 'sawtooth', vol: 0.22, slideTo: 55 }); tone(165, 0.5, { type: 'sawtooth', vol: 0.14, delay: 0.16, slideTo: 70 }); noise(0.4, { freq: 300, type: 'lowpass', vol: 0.22 }); },
    retreat() { tone(420, 0.16, { type: 'sine', vol: 0.14, slideTo: 240 }); },
    pickup() { tone(880, 0.1, { type: 'triangle', vol: 0.16, slideTo: 1320 }); tone(1320, 0.12, { type: 'triangle', vol: 0.12, delay: 0.08 }); },
    buy() { tone(660, 0.07, { type: 'square', vol: 0.1 }); tone(990, 0.1, { type: 'triangle', vol: 0.12, delay: 0.06 }); }
  };
  /* 背景氛围：低频脉动 + 稀疏五声音阶铃音，避免单调嗡嗡声 */
  const PENTA = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];
  function startMusic() {
    if (musicTimer || !ensure()) return;
    musicTimer = setInterval(() => {
      if (!ctx || !live() || document.hidden) return;
      const c = ctx;
      musicStep++;
      const t = c.currentTime;
      try {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = musicStep % 8 === 0 ? 55 : 82.4;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 1.55);
        if (musicStep % 3 === 0) {
          const f = PENTA[(musicStep * 7 + 3) % PENTA.length];
          tone(f * 2, 0.9, { type: 'triangle', vol: 0.05, dest: musicGain });
        }
        if (musicStep % 5 === 0) tone(PENTA[(musicStep * 3) % PENTA.length], 1.1, { type: 'sine', vol: 0.06, dest: musicGain });
      } catch (e) {}
    }, 700);
  }
  function unlock() { if (ensure()) { try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) {} startMusic(); } }
  return { unlock, sync, sfx, startMusic, get ctx() { return ctx; } };
})();
function sfx(name, arg) { try { AudioFX.unlock(); const fn = AudioFX.sfx[name]; if (fn) fn(arg); } catch (e) {} }


/* ---------------- 怪兽视觉（程序化 SVG → Canvas） ---------------- */
let uidCounter = 0;

function buildMonsterSVG(speciesId, opts = {}) {
  const sp = SPECIES_MAP[speciesId];
  const dim = DIMS[sp.dim];
  const c1 = dim.color, c2 = dim.color2;
  let art = '';
  const f = opts.facing || 'up';
  const flip = f === 'left' ? ' transform="translate(100 0) scale(-1 1)"' : '';
  const evolved = opts.evolved === true;
  if (evolved && EVOS[speciesId]) {
    // 进化形态：在原形上叠加光环 / 尖角 / 光翼，视觉明显强一档
    const e = EVOS[speciesId];
    let base = '';
    // 先画原形（不带 flip，统一在最后翻转）
    if (speciesId === 'lumi') base = P('M 50 30 C 66 30 78 42 78 58 C 78 68 72 74 66 78 C 64 86 57 92 50 92 C 43 92 36 86 34 78 C 28 74 22 68 22 58 C 22 42 34 30 50 30 Z', c2)
      + P('M 40 32 C 34 24 28 22 22 22 C 26 28 30 34 34 40 Z', c1) + P('M 60 32 C 66 24 72 22 78 22 C 74 28 70 34 66 40 Z', c1)
      + E(66, 56, 7, 9, c1) + E(60, 50, 3, 4, '#ffffff') + E(44, 56, 7, 9, c1) + E(38, 50, 3, 4, '#ffffff')
      + E(56, 62, 2.4, 3, '#1b1430') + E(34, 62, 2.4, 3, '#1b1430') + P('M 45 74 C 48 78 52 78 55 74 C 53 82 47 82 45 74 Z', '#1b1430')
      + E(28, 68, 5, 3.5, '#ff9dbf') + E(72, 68, 5, 3.5, '#ff9dbf');
    else if (speciesId === 'umbry') base = P('M 30 34 L 18 12 L 42 24 Z', '#2a1b4d') + P('M 70 34 L 82 12 L 58 24 Z', '#2a1b4d')
      + E(50, 60, 34, 30, c2) + E(50, 62, 24, 22, '#1c1236')
      + E(38, 54, 6, 7.5, c1) + E(62, 54, 6, 7.5, c1) + E(38, 54, 2.6, 4.4, '#0a0616') + E(62, 54, 2.6, 4.4, '#0a0616')
      + P('M 40 74 L 45 78 L 50 74 L 55 78 L 60 74 L 55 84 L 45 84 Z', '#0a0616')
      + P('M 18 64 C 8 68 8 80 18 86 C 14 78 14 72 18 68 Z', c1) + P('M 82 64 C 92 68 92 80 82 86 C 86 78 86 72 82 68 Z', c1);
    else if (speciesId === 'glint') base = P('M 26 44 L 18 8 L 40 31 Z', c2) + P('M 74 44 L 82 8 L 60 31 Z', c2)
      + E(50, 62, 36, 26, c1) + E(30, 80, 14, 17, c1) + E(70, 80, 14, 17, c1) + E(40, 76, 3, 11, '#fff7d6')
      + E(42, 58, 5, 6, '#3d2a12') + E(58, 58, 5, 6, '#3d2a12') + P('M 50 66 L 56 70 L 52 73 L 57 77 L 46 75 L 43 71 Z', '#3d2a12');
    else if (speciesId === 'shade') base = E(50, 60, 26, 24, '#1a1230') + E(42, 54, 5, 6, c1) + E(58, 54, 5, 6, c1)
      + P('M 50 62 L 46 70 L 52 68 L 50 78 L 56 70 L 54 64 Z', '#0a0616')
      + P('M 14 62 C 4 40 12 22 30 16 C 24 28 26 36 28 42 L 22 46 L 26 52 L 20 56 Z', c2)
      + P('M 86 62 C 96 40 88 22 70 16 C 76 28 74 36 72 42 L 78 46 L 74 52 L 80 56 Z', c2);
    else if (speciesId === 'mirus') base = P('M 50 10 L 64 50 L 50 90 L 36 50 Z', c2) + P('M 10 50 L 50 36 L 90 50 L 50 64 Z', c1)
      + P('M 50 28 L 62 50 L 50 72 L 38 50 Z', '#fff7d6') + P('M 24 50 L 50 42 L 76 50 L 50 58 Z', c2);
    else if (speciesId === 'noctis') base = P('M 30 42 L 20 6 L 42 32 Z', '#2a1b4d') + P('M 70 42 L 80 6 L 58 32 Z', '#2a1b4d')
      + E(50, 62, 40, 30, c2) + E(50, 68, 19, 17, '#1c1236') + C(20, 78, 10, '#1c1236') + C(80, 78, 10, '#1c1236')
      + E(42, 58, 4, 5, '#ff5c7a') + E(60, 58, 4, 5, '#ff5c7a')
      + P('M 40 76 L 45 72 L 48 77 L 51 72 L 54 77 L 57 72 L 62 76 L 56 88 L 44 88 Z', '#f3ecff');
    else if (speciesId === 'solara') base = C(50, 50, 30, c2) + C(50, 50, 25, c1) + C(50, 50, 18, '#fff7d6')
      + E(43, 47, 3.2, 4.8, '#3d2a12') + E(57, 47, 3.2, 4.8, '#3d2a12') + P('M 45 57 C 48 61 52 61 55 57 C 52 66 48 66 45 57 Z', '#3d2a12')
      + E(35, 56, 4, 2.4, '#ff9dbf') + E(65, 56, 4, 2.4, '#ff9dbf');
    else if (speciesId === 'voidmaw') base = E(50, 52, 44, 38, '#1c1236') + E(50, 52, 35, 30, '#2a1b4d') + E(50, 56, 24, 21, '#08040f')
      + E(50, 56, 14, 12, '#3a1d6e') + E(50, 56, 6, 5, c1) + P('M 22 34 L 28 12 L 37 30 Z', c2)
      + P('M 63 30 L 72 12 L 78 34 Z', c2) + P('M 24 74 L 30 92 L 38 78 Z', c2) + P('M 62 78 L 70 92 L 76 74 Z', c2);
    else if (speciesId === 'aureon') base = P('M 10 48 C 24 30 38 24 50 26 C 62 24 76 30 90 48 C 76 44 66 46 58 52 C 66 55 70 60 72 66 C 60 61 54 62 50 66 C 46 62 40 61 28 66 C 30 60 34 55 42 52 C 34 46 24 44 10 48 Z', c2)
      + E(50, 54, 17, 26, c1)
      + E(50, 68, 11, 15, '#fff7d6')
      + E(43, 46, 4, 5.4, '#3d2a12') + E(57, 46, 4, 5.4, '#3d2a12')
      + P('M 46 56 L 50 60 L 54 56 L 52 64 L 48 64 Z', '#3d2a12')
      + P('M 45 18 L 50 4 L 55 18 L 50 25 Z', c1)
      + E(50, 29, 7, 5, c2)
      + G(50, 42, 2.6, '#fff7d6') + G(22, 44, 2, c1) + G(78, 44, 2, c1);
    else if (speciesId === 'nyxos') base = P('M 6 60 C 18 36 34 28 50 28 C 66 28 82 36 94 60 C 80 53 72 54 66 59 C 73 64 75 69 75 73 C 62 67 56 68 50 72 C 44 68 38 67 25 73 C 25 69 27 64 34 59 C 28 54 20 53 6 60 Z', '#2a1b4d')
      + E(50, 55, 20, 25, c2)
      + E(50, 61, 13, 17, '#1c1236')
      + P('M 33 33 L 22 8 L 43 29 Z', c1) + P('M 67 33 L 78 8 L 57 29 Z', c1)
      + E(43, 51, 4.4, 5.6, '#ff5c7a') + E(57, 51, 4.4, 5.6, '#ff5c7a')
      + P('M 42 67 L 46 63 L 50 68 L 54 63 L 58 67 L 54 78 L 46 78 Z', '#f3ecff')
      + P('M 50 6 L 57 17 L 50 26 L 43 17 Z', c1)
      + G(50, 78, 6, c1, 0.85);
    // 进化光环：外圈光冠 + 星芒 + 皇冠
    const halo = '<circle cx="50" cy="54" r="46" fill="none" stroke="' + c1 + '" stroke-width="2.4" opacity="0.75"/>'
      + '<circle cx="50" cy="54" r="40" fill="none" stroke="' + c1 + '" stroke-width="1.2" opacity="0.45" stroke-dasharray="4 6"/>'
      + [0, 60, 120, 180, 240, 300].map((deg) => { const a = deg * Math.PI / 180, x1 = 50 + 36 * Math.cos(a), y1 = 54 + 36 * Math.sin(a), x2 = 50 + 47 * Math.cos(a), y2 = 54 + 47 * Math.sin(a); return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + c1 + '" stroke-width="2.6" stroke-linecap="round" opacity="0.9"/>'; }).join('')
      + '<path d="M 40 16 L 44 8 L 50 14 L 56 8 L 60 16 L 56 22 L 44 22 Z" fill="' + c1 + '" opacity="0.95"/>'
      + G(50, 54, 3, '#fff7d6');
    art = base + halo;
    // 升阶形态：外层金环 + 四方星钻 + 内圈光纹，与进化形态明显区分
    if (opts.ascend) {
      const gems = [45, 135, 225, 315].map((deg) => {
        const a = deg * Math.PI / 180, x = 50 + 49 * Math.cos(a), y = 54 + 49 * Math.sin(a);
        return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + deg + ')"><rect x="-3.2" y="-3.2" width="6.4" height="6.4" fill="#fff7d6" stroke="' + c1 + '" stroke-width="1" opacity="0.95" transform="rotate(45)"/></g>';
      }).join('');
      art += '<circle cx="50" cy="54" r="49" fill="none" stroke="#fff7d6" stroke-width="1.4" opacity="0.85"/>'
        + '<circle cx="50" cy="54" r="43" fill="none" stroke="' + c2 + '" stroke-width="1" opacity="0.4" stroke-dasharray="2 5"/>'
        + gems
        + '<circle cx="50" cy="54" r="49.5" fill="' + c1 + '" opacity="0.08"/>';
    }
  } else if (speciesId === 'lumi') {
    art = P('M 50 24 C 68 24 82 38 82 56 C 82 68 76 74 68 78 C 66 88 58 94 50 94 C 42 94 34 88 32 78 C 24 74 18 68 18 56 C 18 38 32 24 50 24 Z', c2)
      + P('M 40 26 C 34 18 28 16 22 16 C 26 22 30 28 34 34 Z', c1)
      + P('M 60 26 C 66 18 72 16 78 16 C 74 22 70 28 66 34 Z', c1)
      + E(65, 52, 8, 10, c1) + E(59, 46, 3.5, 4.5, '#ffffff')
      + E(43, 52, 8, 10, c1) + E(37, 46, 3.5, 4.5, '#ffffff')
      + E(56, 58, 2.6, 3.2, '#1b1430') + E(34, 58, 2.6, 3.2, '#1b1430')
      + P('M 45 72 C 48 76 52 76 55 72 C 53 80 47 80 45 72 Z', '#1b1430')
      + E(28, 64, 5, 3.5, '#ff9dbf') + E(72, 64, 5, 3.5, '#ff9dbf')
      + G(50, 38, 3, '#fff7d6');
  } else if (speciesId === 'umbry') {
    art = P('M 28 30 L 18 10 L 40 20 Z', '#2a1b4d')
      + P('M 72 30 L 82 10 L 60 20 Z', '#2a1b4d')
      + E(50, 58, 34, 32, c2)
      + E(50, 60, 24, 22, '#1c1236')
      + E(38, 52, 6.5, 8, c1) + E(62, 52, 6.5, 8, c1)
      + E(38, 52, 3, 5, '#0a0616') + E(62, 52, 3, 5, '#0a0616')
      + P('M 40 72 L 45 76 L 50 72 L 55 76 L 60 72 L 55 82 L 45 82 Z', '#0a0616')
      + P('M 18 62 C 8 66 8 78 18 84 C 14 76 14 70 18 66 Z', c1)
      + P('M 82 62 C 92 66 92 78 82 84 C 86 76 86 70 82 66 Z', c1);
  } else if (speciesId === 'glint') {
    art = P('M 28 44 L 22 12 L 40 31 Z', c2, flip)
      + P('M 72 44 L 78 12 L 60 31 Z', c2, flip)
      + E(50, 62, 36, 26, c1, flip)
      + E(30, 80, 14, 17, c1, flip)
      + E(70, 80, 14, 17, c1, flip)
      + E(40, 76, 3, 11, '#fff7d6', flip)
      + E(42, 58, 5, 6, '#3d2a12', flip) + E(58, 58, 5, 6, '#3d2a12', flip)
      + P('M 50 66 L 56 70 L 52 73 L 57 77 L 46 75 L 43 71 Z', '#3d2a12', flip)
      + E(50, 48, 5, 5, '#fff7d6', flip);
  } else if (speciesId === 'shade') {
    art = E(50, 60, 26, 24, '#1a1230')
      + E(42, 54, 5, 6, c1) + E(58, 54, 5, 6, c1)
      + P('M 50 62 L 46 70 L 52 68 L 50 78 L 56 70 L 54 64 Z', '#0a0616')
      + P('M 14 62 C 4 40 12 22 30 16 C 24 28 26 36 28 42 L 22 46 L 26 52 L 20 56 Z', c2)
      + P('M 86 62 C 96 40 88 22 70 16 C 76 28 74 36 72 42 L 78 46 L 74 52 L 80 56 Z', c2)
      + G(20, 34, 2.6, c1) + G(80, 34, 2.6, c1);
  } else if (speciesId === 'mirus') {
    art = P('M 50 10 L 64 50 L 50 90 L 36 50 Z', c2)
      + P('M 10 50 L 50 36 L 90 50 L 50 64 Z', c1)
      + P('M 50 28 L 62 50 L 50 72 L 38 50 Z', '#fff7d6')
      + P('M 24 50 L 50 42 L 76 50 L 50 58 Z', c2)
      + G(50, 50, 3, '#fff7d6');
  } else if (speciesId === 'noctis') {
    art = P('M 30 42 L 20 6 L 42 32 Z', '#2a1b4d', flip)
      + P('M 70 42 L 80 6 L 58 32 Z', '#2a1b4d', flip)
      + E(50, 62, 40, 30, c2, flip)
      + E(50, 68, 19, 17, '#1c1236', flip)
      + C(20, 78, 10, '#1c1236', flip) + C(80, 78, 10, '#1c1236', flip)
      + E(42, 58, 4, 5, '#ff5c7a', flip) + E(60, 58, 4, 5, '#ff5c7a', flip)
      + P('M 40 76 L 45 72 L 48 77 L 51 72 L 54 77 L 57 72 L 62 76 L 56 88 L 44 88 Z', '#f3ecff', flip)
      + G(50, 80, 8, c1, 0.85, flip);
  } else if (speciesId === 'solara') {
    const rays = [];
    for (let i = 0; i < 12; i++) {
      const a = (i * 30) * Math.PI / 180;
      const x1 = 50 + 28 * Math.cos(a), y1 = 50 + 28 * Math.sin(a);
      const x2 = 50 + 45 * Math.cos(a), y2 = 50 + 45 * Math.sin(a);
      rays.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + c1 + '" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>');
    }
    art = rays.join('')
      + C(50, 50, 30, c2)
      + C(50, 50, 25, c1)
      + C(50, 50, 18, '#fff7d6')
      + E(43, 47, 3.2, 4.8, '#3d2a12') + E(57, 47, 3.2, 4.8, '#3d2a12')
      + P('M 45 57 C 48 61 52 61 55 57 C 52 66 48 66 45 57 Z', '#3d2a12')
      + E(35, 56, 4, 2.4, '#ff9dbf') + E(65, 56, 4, 2.4, '#ff9dbf');
  } else if (speciesId === 'voidmaw') {
    art = E(50, 52, 44, 38, '#1c1236')
      + E(50, 52, 35, 30, '#2a1b4d')
      + E(50, 56, 24, 21, '#08040f')
      + E(50, 56, 14, 12, '#3a1d6e')
      + E(50, 56, 6, 5, c1)
      + P('M 22 34 L 28 12 L 37 30 Z', c2)
      + P('M 63 30 L 72 12 L 78 34 Z', c2)
      + P('M 24 74 L 30 92 L 38 78 Z', c2)
      + P('M 62 78 L 70 92 L 76 74 Z', c2)
      + G(50, 32, 2.6, c1) + G(34, 52, 2, c1) + G(66, 52, 2, c1);
  } else if (speciesId === 'aureon') {
    art = P('M 8 50 C 24 28 38 22 50 24 C 62 22 76 28 92 50 C 76 45 66 47 58 53 C 66 56 70 61 72 68 C 60 63 54 63 50 68 C 46 63 40 63 28 68 C 30 61 34 56 42 53 C 34 47 24 45 8 50 Z', c2)
      + E(50, 52, 18, 27, c1)
      + E(50, 68, 12, 16, '#fff7d6')
      + E(43, 44, 4.2, 5.6, '#3d2a12') + E(57, 44, 4.2, 5.6, '#3d2a12')
      + P('M 46 54 L 50 58 L 54 54 L 52 62 L 48 62 Z', '#3d2a12')
      + P('M 45 16 L 50 2 L 55 16 L 50 24 Z', c1)
      + E(50, 27, 7.4, 5.2, c2)
      + G(50, 40, 2.6, '#fff7d6') + G(20, 46, 2, c1) + G(80, 46, 2, c1)
      + G(50, 82, 4, c1, 0.7);
  } else if (speciesId === 'nyxos') {
    art = P('M 4 62 C 16 36 34 26 50 26 C 66 26 84 36 96 62 C 80 55 72 56 66 61 C 73 66 75 71 75 75 C 62 69 56 70 50 74 C 44 70 38 69 25 75 C 25 71 27 66 34 61 C 28 56 20 55 4 62 Z', '#2a1b4d')
      + E(50, 55, 20, 26, c2)
      + E(50, 62, 13, 17, '#1c1236')
      + P('M 32 32 L 20 6 L 42 28 Z', c1) + P('M 68 32 L 80 6 L 58 28 Z', c1)
      + E(43, 50, 4.4, 5.6, '#ff5c7a') + E(57, 50, 4.4, 5.6, '#ff5c7a')
      + P('M 42 67 L 46 63 L 50 68 L 54 63 L 58 67 L 54 78 L 46 78 Z', '#f3ecff')
      + P('M 50 4 L 57 16 L 50 25 L 43 16 Z', c1)
      + G(50, 80, 6, c1, 0.85) + G(50, 16, 2.4, c1);
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
    + '<defs><radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + c1 + '" stop-opacity="0.38"/><stop offset="100%" stop-color="' + c1 + '" stop-opacity="0"/></radialGradient></defs>'
    + '<circle cx="50" cy="54" r="48" fill="url(#glow)"/>'
    + art + '</svg>';
  return svg;
}

function P(d, fill, extra = '') { return '<path d="' + d + '" fill="' + fill + '"' + extra + '/>'; }
function E(cx, cy, rx, ry, fill, extra = '') { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + extra + '/>'; }
function G(cx, cy, r, fill, opacity = 1, extra = '') { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" opacity="' + opacity + '"' + extra + '/>'; }
function C(cx, cy, r, fill, extra = '') { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"' + extra + '/>'; }

const svgCache = {};
// evolved 参数语义：0 = 原始形态，1 = 进化形态，2 = 升阶形态（进化 + 升阶光饰）
function monoImage(speciesId, facing = 'up', evolved = false) {
  const stage = evolved === true ? 1 : (evolved === 2 ? 2 : 0);
  const key = speciesId + ':' + facing + (stage ? ':e' + stage : '');
  if (!svgCache[key]) {
    const img = new Image();
    // 优先用 3D 模型离屏渲染的立绘（diorama3d 提供）；WebGL 不可用或模块未加载时回退 SVG
    let url = null;
    try { if (typeof window.__monsterPortrait === 'function') url = window.__monsterPortrait(speciesId, { evolved: stage >= 1, ascend: stage >= 2 }); } catch (e) { url = null; }
    img.src = url || ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(buildMonsterSVG(speciesId, { facing, evolved: stage >= 1, ascend: stage >= 2 })));
    svgCache[key] = img;
  }
  return svgCache[key];
}

function drawMonsterOnCanvas(canvas, speciesId, facing = 'up', evolved = false, shiny = false) {
  const ctx = canvas.getContext('2d');
  const img = monoImage(speciesId, facing, evolved);
  const paint = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (shiny) ctx.filter = 'hue-rotate(150deg) saturate(1.4)';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.filter = 'none';
  };
  if (img.complete) paint(); else img.onload = paint;
}

/* ---------------- 场景（地下城视差层） ---------------- */
const scene = (() => {
  const cvs = $('#scene');
  const ctx = cvs.getContext('2d');
  let w = 0, h = 0, raf = 0, t = 0;
  let motes = [], pipeGlows = [], scanbar = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = cvs.clientWidth; h = cvs.clientHeight;
    cvs.width = Math.floor(w * dpr); cvs.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    motes = Array.from({ length: 44 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 0.8 + Math.random() * 2.1, s: 0.12 + Math.random() * 0.5,
      a: 0.15 + Math.random() * 0.5, ph: Math.random() * 6.28,
      purple: Math.random() < 0.42
    }));
    pipeGlows = Array.from({ length: 5 }, (_, i) => ({ x: (i + 0.5) / 5 * w, ph: Math.random() * 6.28 }));
    renderStaticBg();
  }

  function renderStaticBg() {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1224'); g.addColorStop(0.45, '#0c1730'); g.addColorStop(1, '#050810');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 背景“城市轮廓”
    const cityBase = h * 0.62;
    for (let layer = 0; layer < 3; layer++) {
      const alpha = 0.10 + layer * 0.06;
      const tint = layer === 0 ? '#1a2b55' : layer === 1 ? '#132246' : '#0e1a36';
      ctx.fillStyle = tint;
      let x = -40;
      const seed = layer * 37;
      let i = 0;
      while (x < w + 40) {
        const bw = 30 + ((i * 53 + seed) % 60);
        const bh = 40 + ((i * 97 + seed * 3) % 150) * (1 - layer * 0.16);
        ctx.globalAlpha = 1;
        ctx.fillRect(x, cityBase - bh, bw, bh + 40);
        // 窗格
        ctx.globalAlpha = alpha + 0.1;
        ctx.fillStyle = layer % 2 ? '#57e6ff' : '#9f7bff';
        for (let wy = cityBase - bh + 10; wy < cityBase - 6; wy += 18) {
          for (let wx = x + 6; wx < x + bw - 7; wx += 12) {
            if ((Math.floor(wx / 7) + Math.floor(wy / 9) + i + layer) % 5 === 0) ctx.fillRect(wx, wy, 3.5, 5);
          }
        }
        ctx.fillStyle = tint;
        x += bw + 8 + ((i * 13) % 14);
        i++;
      }
      ctx.globalAlpha = 1;
    }
    // 顶部/底部管线
    ctx.strokeStyle = 'rgba(87,230,255,0.10)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const y = 30 + i * 14;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(w * 0.3, y + 8, w * 0.6, y - 8, w, y + 2); ctx.stroke();
    }
    const floorY = h * 0.845;
    const fg = ctx.createLinearGradient(0, floorY, 0, h);
    fg.addColorStop(0, 'rgba(87,230,255,0.10)'); fg.addColorStop(0.16, 'rgba(10,18,36,0.92)'); fg.addColorStop(1, '#050810');
    ctx.fillStyle = fg; ctx.fillRect(0, floorY, w, h - floorY);
    // 地面网格
    ctx.strokeStyle = 'rgba(120,170,255,0.13)'; ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i++) {
      const x0 = w / 2 + i * w * 0.16;
      ctx.beginPath(); ctx.moveTo(x0, floorY); ctx.lineTo(w / 2 + i * w * 0.34, h); ctx.stroke();
    }
    for (let j = 0; j < 5; j++) {
      const y = floorY + Math.pow(j / 4, 1.7) * (h - floorY);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(87,230,255,0.28)';
    ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();
  }

  let bgCache = null;
  function cacheBg() { bgCache = document.createElement('canvas'); bgCache.width = cvs.width; bgCache.height = cvs.height; }
  function draw() {
    t += 0.016;
    if (!bgCache || bgCache.width !== cvs.width || bgCache.height !== cvs.height) {
      renderStaticBg();
      cacheBg();
      bgCache.getContext('2d').drawImage(cvs, 0, 0);
    } else {
      ctx.drawImage(bgCache, 0, 0, cvs.width, cvs.height, 0, 0, w, h);
    }
    // 粒子浮尘
    for (const m of motes) {
      m.y -= m.s; if (m.y < -4) { m.y = h + 4; m.x = Math.random() * w; }
      const a = m.a * (0.6 + 0.4 * Math.sin(t * 1.6 + m.ph));
      ctx.beginPath();
      ctx.fillStyle = m.purple ? 'rgba(176,140,255,' + a + ')' : 'rgba(87,230,255,' + a + ')';
      ctx.arc(m.x + Math.sin(t * 0.5 + m.ph) * 7, m.y, m.r, 0, 6.283);
      ctx.fill();
    }
    // 管线示波
    scanbar += 0.9;
    const floorY = h * 0.845;
    for (const p of pipeGlows) {
      const a = 0.05 + 0.05 * Math.sin(t * 1.3 + p.ph);
      const g = ctx.createRadialGradient(p.x, floorY, 0, p.x, floorY, 70);
      g.addColorStop(0, 'rgba(87,230,255,' + a + ')'); g.addColorStop(1, 'rgba(87,230,255,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - 70, floorY - 70, 140, 140);
    }
    const sx = (scanbar % (w + 160)) - 80;
    const sg = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0);
    sg.addColorStop(0, 'rgba(87,230,255,0)'); sg.addColorStop(0.5, 'rgba(87,230,255,0.05)'); sg.addColorStop(1, 'rgba(87,230,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(sx - 60, 0, 120, h);

    // 场景中心：传送门/深渊光环
    if (state) {
      const cx = w / 2, cy = h * 0.42, R = Math.min(w, h) * 0.19;
      const z = zone();
      const dimColor = z.species[z.species.length - 1][0];
      const isLight = SPECIES_MAP[dimColor].dim === 'light';
      const col = isLight ? '255,224,138' : '176,140,255';
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.2);
      const rg = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.8);
      rg.addColorStop(0, 'rgba(' + col + ',' + (0.25 + pulse * 0.10) + ')');
      rg.addColorStop(0.5, 'rgba(' + col + ',0.08)');
      rg.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, R * 1.8, 0, 6.283); ctx.fill();
      // 环
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, R * (0.72 + k * 0.2), R * (0.72 + k * 0.2), t * (0.15 - k * 0.04) + k, 0, 6.283);
        ctx.strokeStyle = 'rgba(' + col + ',' + (0.20 - k * 0.05) + ')';
        ctx.lineWidth = 1.4; ctx.stroke();
      }
      // 下落的“数据雨”
      ctx.fillStyle = 'rgba(' + col + ',0.10)';
      for (let i = 0; i < 14; i++) {
        const px = cx + Math.sin(i * 7.3 + t * 0.2) * R * 1.04;
        const py = cy + (((t * (26 + i * 3)) + i * 90) % (R * 2.2)) - R * 1.1;
        ctx.fillRect(px, py, 1.6, 6 + (i % 3) * 4);
      }
    }
    raf = requestAnimationFrame(draw);
  }
  function start() { resize(); if (!raf) raf = requestAnimationFrame(draw); }
  return { start, resize };
})();


/* ---------------- 场景舞台（角色 / 怪兽 / 建模 / 特效） ---------------- */
/*  主场景原本只有 canvas 背景与传送门。这里在它之上叠加四类元素：
    建模 = #structures 的程序化场景道具（机械结构 / 灯牌 / 晶体 / 拱门）
    角色 = #trainer 的训练师 Kael（Three.js 程序化 3D 模型）
    怪兽 = #petCanvas 跟随出战的同伴（复用 buildMonsterSVG）
    特效 = #fxLayer 的氛围粒子 / 光束 / 脉冲波纹                     */
const stageFx = (() => {
  const layer = $('#fxLayer');
  const canDom = layer && typeof layer.appendChild === 'function' && typeof document.createElement === 'function' && (() => { try { const t = document.createElement('div'); return typeof t.remove === 'function' && t.classList; } catch (e) { return false; } })();
  if (!canDom) return { ambient() {}, burst() {}, beam() {}, spawn() {}, pulse() {} };
  const reduced = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function add(cls, html, ms) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html || '';
    layer.appendChild(el);
    const t = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 550); }, ms);
    return el;
  }
  function ambient() {
    if (reduced || !layer.isConnected) return;
    // 上升的能源光点
    add('fx-particle', '<i style="left:14%;--dx:-14px"></i><i style="left:27%;--dx:10px"></i><i style="left:41%;--dx:-8px"></i><i style="left:58%;--dx:16px"></i><i style="left:73%;--dx:-12px"></i><i style="left:86%;--dx:8px"></i>', 3600);
    // 地面脉冲波纹
    if (Math.random() < 0.4) add('fx-ring', '', 1600);
  }
  function burst(color) {
    add('fx-burst', '<i></i><i></i><i></i><i></i><i></i><i></i>', 900);
  }
  function beam(color) { add('fx-beam', '', 1400); }
  function spawn() {
    // 遭遇野生怪兽时：闪光 + 扩散环
    add('fx-flash', '', 500);
    add('fx-spawn', '', 900);
  }
  function pulse() { add('fx-ring', '', 1600); }
  return { ambient, burst, beam, spawn, pulse };
})();

/* 建模：每个区域一套程序化场景道具（会随区域切换重建） */
function buildStructures() {
  const host = $('#structures');
  if (!host || !host.style || typeof host.style.setProperty !== 'function' || !state) return;
  const z = zone();
  const isLight = SPECIES_MAP[z.species[z.species.length - 1][0]].dim === 'light';
  const accent = isLight ? '#ffe08a' : '#b08cff';
  const props = [
    { cls: 'st-pillar l', inner: '<span class="st-light"></span>' },
    { cls: 'st-pillar r', inner: '<span class="st-light"></span>' },
    { cls: 'st-arch', inner: '<span class="st-arc"></span>' },
    { cls: 'st-tower t1', inner: '<span class="st-windows"></span>' },
    { cls: 'st-tower t2', inner: '<span class="st-windows"></span>' },
    { cls: 'st-cage', inner: '<span class="st-bars"></span><span class="st-core"></span>' },
    { cls: 'st-sign', inner: '<b>' + z.id + '</b><span>· ' + z.name + ' ·</span>' },
    { cls: 'st-crystal c1', inner: '' },
    { cls: 'st-crystal c2', inner: '' },
    { cls: 'st-crystal c3', inner: '' },
    { cls: 'st-vent', inner: '<span class="st-steam"></span><span class="st-steam s2"></span>' },
    { cls: 'st-pipe p1', inner: '' },
    { cls: 'st-pipe p2', inner: '' },
    { cls: 'st-holo', inner: '<span class="st-holo-ring"></span><span class="st-holo-glyph">✦</span>' },
    { cls: 'st-billboard', inner: '<span class="st-bb-line"></span><span class="st-bb-line s2"></span>' },
    { cls: 'st-rail', inner: '' },
  ];
  host.innerHTML = props.map((p) => '<div class="st ' + p.cls + '">' + p.inner + '</div>').join('');
  host.style.setProperty('--accent', accent);
  host.dataset.zone = z.id;
}

/* 同伴怪兽：显示当前出战怪兽，随战斗状态换装 */
function renderPet() {
  const cvs = $('#petCanvas');
  if (!cvs || !state || typeof cvs.getContext !== 'function') return;
  const m = battleState.active ? battleState.ally : activeMon();
  if (!m) return;
  drawMonsterOnCanvas(cvs, m.species, 'left', evoStageOf(m), m.shiny === true);
  const holder = $('#petHolder');
  if (holder) holder.dataset.species = m.species;
  if (holder) holder.dataset.evo = String(evoStageOf(m));
}

/* 场景特效循环：氛围粒子 / 脉冲 / 光束 */
let stageFxTimer = 0;
function startStageFx() {
  const fl = $('#fxLayer');
  if (!fl || typeof fl.appendChild !== 'function' || typeof document.createElement !== 'function') return;
  let probe = null; try { probe = document.createElement('div'); } catch (e) {}
  if (!probe || typeof probe.remove !== 'function' || typeof requestAnimationFrame !== 'function') return;
  clearInterval(stageFxTimer);
  let tick = 0;
  stageFxTimer = setInterval(() => {
    if (document.hidden || !$('#stage')) return;
    if ($('#battle') && !$('#battle').classList.contains('hidden')) return;
    tick++;
    if (tick % 3 === 0) stageFx.ambient();
    if (tick % 7 === 0) stageFx.beam();
    if (tick % 11 === 0) stageFx.pulse();
  }, 1100);
}
/* 战斗 3D：把战斗事件转给 3D 舞台做骨骼动作（2D 回退时静默忽略） */
function b3d(kind, opts) {
  if (window.__GY3D && window.__GY3D.battleEvent) window.__GY3D.battleEvent(kind, opts);
}
/* 训练师受击 / 欢呼 / 探索时的动作反馈 */
function trainerReaction(cls) {
  if (window.__GY3D && window.__GY3D.react) window.__GY3D.react(cls);
  const k = $('#trainer');
  if (!k) return;
  k.classList.remove('strike', 'hurt', 'cheer');
  void k.offsetWidth;
  k.classList.add(cls);
  setTimeout(() => k.classList.remove(cls), 620);
}

/* ---------------- 剧情 ---------------- */
const STORY_INTRO = { id: 'intro', title: 'B-01 · 锈熄街区', text: '3088 年。地下城的光源正在熄灭，暗影从穹顶裂隙渗出。作为新晋训练师，你带着一只能量不稳的微光萤，走进了锈熄街区。', short: '进入街区' };
const STORY_Z2 = { id: 'z2', title: 'B-02 · 冷却中枢', text: '你击退了看守兽。管道深处传来低鸣，冷却中枢的雾气里，光与暗的灵体正被同一股力量吸引。地下城更深处的裂隙……在召唤你。', short: '前往冷却中枢' };
const STORY_END = { id: 'end', title: 'B-03 · 裂隙深处', text: '终焉守卫倒下时，整座地下城的光重新亮起。裂隙中浮现出光与暗共生的纹路——那是 3088 年的第一缕“新光”。', short: '见证新光' };
const STORY_B4 = { id: 'b4', title: 'B-04 · 晨昏残响', text: '裂隙闭合之后，地下城更深处传来新的回响——那里光与暗尚未分家，晨昏一线同时亮着两色。曦辉天翼与永夜渊龙盘踞于此，终局的探索，从晨昏残响开始。', short: '前往晨昏残响' };

// 剧情卡（阶段 17）：可跳过——点「跳过」等同「继续探索」，剧情仍记为已读，不会反复弹出
function showStory(story) {
  const el = $('#story');
  const primary = story.id === 'intro'
    ? '<div class="story-actions"><button id="storyNext">' + (story.short || '进入街区') + '</button><button class="story-skip" id="storySkip">跳过</button></div>'
    : '<button id="storyNext">' + (story.short || '继续探索') + '</button>';
  el.innerHTML = '<div class="story-title">' + story.title + '</div><div>' + story.text + '</div>' + primary;
  el.classList.remove('hidden');
  document.getElementById('app').classList.add('is-story');
  const dismiss = () => {
    el.classList.add('hidden');
    document.getElementById('app').classList.remove('is-story');
    if (!state.storySeen.includes(story.id)) { state.storySeen.push(story.id); saveState(); }
  };
  $('#storyNext').onclick = dismiss;
  const sk = $('#storySkip');
  if (sk) sk.onclick = dismiss;
}

/* ---------------- HUD / 主界面 ---------------- */
// 底部栏图标：一次性把 SVG 填进各按钮的 .abtn-ico（图标表在 bag_icons.js）
let barIconsPainted = false;
function paintBarIcons() {
  if (barIconsPainted) return;
  if (typeof barIconSvg !== 'function') return;
  let n = 0;
  document.querySelectorAll('.action-bar .abtn-ico[data-bar-ico]').forEach((el) => {
    el.innerHTML = barIconSvg(el.dataset.barIco); n++;
  });
  if (n) barIconsPainted = true;
}

function renderHud() {
  const z = zone();
  if (window.__GY3D && window.__GY3D.syncZone) window.__GY3D.syncZone(state.zoneIdx | 0);
  $('#zoneId').textContent = z.id;
  $('#zoneName').textContent = z.name;
  $('#rank').textContent = RANKS[Math.min(RANKS.length - 1, state.trainerLv >> 1)];
  $('#trainerLv').textContent = state.trainerLv;
  $('#crystal').textContent = state.crystals;
  $('#coin').textContent = state.coins;
  paintBarIcons();
  $('#bagHint').textContent = '诱饵 ×' + state.baits;
  const sh = document.getElementById('shopHint'); if (sh) sh.textContent = '金币 ' + state.coins;
  $('#dexHint').textContent = state.dex.length + '/' + SPECIES.length;
  const th = $('#teamHint'); if (th) th.textContent = state.collection.filter((m) => m.hp > 0).length + ' 只可战';
  const g = currentGoal();
  $('#goalHint').textContent = g.short;
  const gh = $('#gearHint'); if (gh) gh.textContent = (state.gear || []).length + ' 件';
  const ih = $('#idleHint'); if (ih) ih.textContent = state.idleOn ? '修炼中' : '关闭';
  const ib = $('#btnIdle'); if (ib) ib.classList.toggle('primary', !!state.idleOn);
  buildStructures();
  renderPet();
}

let toastTimer = 0;
function toast(msg, ms = 1900) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// 靠近地图上的发光物件时调用（diorama3d.js 检测距离）：按 id 拾取一次，并即时入账
function collectPickup(id) {
  if (!id || state.pickups[id]) return false;
  state.pickups[id] = true;
  if (id.endsWith('-b') || id.endsWith('-e')) {
    state.baits += 2;
    toast('拾取补给箱：属性诱饵 +2');
  } else {
    state.crystals += 2;
    toast('拾取光尘结晶：光之水晶 +2');
  }
  saveState();
  renderHud();
  sfx('pickup');
  return true;
}

/* ---------------- 区域事件点（NPC 对战 / 石碑剧情） ---------------- */
const EXPLORE_NEED = 10; // 探索次数：每区探索满 10 次后触发本区首领（阶段 4 仿真：8 次过紧，10 次通关率 ~96%/90%）

function zoneEvents(z = zone()) { return Array.isArray(z.events) ? z.events : []; }
function findEvent(id) {
  for (const z of ZONES) { const ev = zoneEvents(z).find((e) => e.id === id); if (ev) return { zone: z, ev }; }
  return null;
}
function eventDone(id) { return !!(state.events && state.events[id]); }

// 地图上距离训练师最近（2.4 格内）且尚未完成的事件点；没有则返回 null
function nearbyEvent() {
  const g3 = window.__GY3D;
  const pos = g3 && g3.getPlayerPos ? g3.getPlayerPos() : null;
  if (!pos) return null;
  const list = zoneEvents().filter((e) => !eventDone(e.id));
  let best = null, bd = 2.4;
  for (const e of list) {
    const d = Math.hypot(pos.x - e.x, pos.z - e.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// 任务面板里的事件点进度
function eventProgressHtml() {
  const list = zoneEvents();
  if (!list.length) return '';
  const rows = list.map((e) => {
    const done = eventDone(e.id);
    return '<div class="row" style="margin-top:6px"><span>' + (e.type === 'npc' ? '⚔ ' : '▣ ') + e.name + '</span><span class="pill ' + (done ? 'cyan' : 'light') + '">' + (done ? '已完成' : '未探索') + '</span></div>';
  }).join('');
  return '<div style="margin-top:10px">' + rows + '</div>';
}

// 给事件奖励：{coins, crystals, potions, baits} 入账，返回描述文本
function grantReward(r) {
  if (!r) return '';
  const parts = [];
  if (r.coins) { state.coins += r.coins; parts.push('金币 +' + r.coins); }
  if (r.crystals) { state.crystals += r.crystals; parts.push('光之水晶 +' + r.crystals); }
  if (r.potions) { state.potions += r.potions; parts.push('急救凝胶 +' + r.potions); }
  if (r.baits) { state.baits += r.baits; parts.push('属性诱饵 +' + r.baits); }
  return parts.join(' · ');
}

// 剧情文本：支持 \n 换行（弹窗内用 <br> 展示）
function textHtml(t) { return String(t || '').replace(/\n/g, '<br>'); }

// 触发事件（探索按钮 / 地图靠近后点击）：未完成的事件执行对应逻辑
function triggerEvent(id) {
  const found = findEvent(id);
  if (!found) return false;
  const ev = found.ev;
  if (eventDone(id)) { toast('这里已经探索过了'); return false; }
  if (battleState.active) return false;
  if (ev.type === 'stele') {
    // 石碑剧情：弹窗展示碑文 + 奖励
    state.events[id] = true;
    const got = grantReward(ev.reward);
    saveState(); renderHud();
    sfx('pickup');
    openSheet(ev.title || ev.name, '<div class="card"><p class="muted" style="margin:0;line-height:1.8">' + textHtml(ev.text) + '</p>'
      + (got ? '<p class="muted" style="margin:10px 0 0;color:var(--g-gold2)">获得：' + got + '</p>' : '') + '</div>'
      + '<div class="btn-row"><button class="btn primary" id="evtClose">收起</button></div>');
    $('#evtClose').onclick = closeSheet;
    checkAchievements();
    return true;
  }
  if (ev.type === 'npc') {
    // NPC 训练师对战：先看对话，确认后进入对战
    openSheet(ev.name, '<div class="card"><p class="muted" style="margin:0;line-height:1.8">' + ev.intro + '</p>'
      + '<p class="muted" style="margin:10px 0 0">队伍：' + ev.team.map((t) => monOwnerlessName(t) + ' Lv.' + t.lv).join(' · ') + '</p></div>'
      + '<div class="btn-row"><button class="btn primary" id="evtFight">接受挑战</button><button class="btn" id="evtLater">稍后再来</button></div>');
    $('#evtFight').onclick = () => { closeSheet(); startNpcBattle(ev); };
    $('#evtLater').onclick = closeSheet;
    return true;
  }
  return false;
}
function monOwnerlessName(t) { return SPECIES_MAP[t.id] ? SPECIES_MAP[t.id].name : t.name; }

// 事件战：以第一位成员为对手，敌方为「训练师队伍」按 isBoss=true 处理（奖励更高、不可捕获/撤退）
function startNpcBattle(ev) {
  if (battleState.active) return false;
  if (eventDone(ev.id)) { toast('这里已经探索过了'); return false; }
  const first = ev.team[0];
  ev._defeated = 0;
  const en = newInstance(first.id, first.lv, true);
  en.name = first.name || monOwnerlessName(first);
  en.eventId = ev.id;
  enterBattle(en, true);
  return true;
}

// 事件战一回合：若对方还有后备怪兽则换上下一位继续；否则事件完成并结算奖励
// 返回 true 表示事件已完成（战斗将结束）
function finishEventBattle(ev, defeated) {
  if (!ev || eventDone(ev.id)) return true;
  ev._defeated = (ev._defeated || 0) + 1;
  if (ev._defeated < (ev.team || []).length) {
    const next = ev.team[ev._defeated];
    const en = newInstance(next.id, next.lv, true);
    en.name = next.name || monOwnerlessName(next);
    en.eventId = ev.id;
    en.dim = SPECIES_MAP[next.id].dim;
    en.stages = { atk: 0, def: 0, spd: 0 };
    battleState.enemy = en;
    en.charged = false;
    battleState.bind = 0; battleState.capture = 0; battleState.enemyUsedUtility = false;
    battleState.round++; battleState.ep = Math.min(EP_CAP, battleState.ep + EP_PER_TURN);
    battleState.enemyUsedUtility = false;
    setLog(ev.name + ' 派出了 ' + en.name + '！');
    renderBattleAll();
    return false;
  }
  state.events[ev.id] = true;
  const got = grantReward(ev.reward);
  sfx('victory');
  toast('『' + ev.name + '』认输了！' + (got ? ' ' + got : ''), 2600);
  openSheet(ev.name, '<div class="card"><p class="muted" style="margin:0;line-height:1.8">' + ev.win + '</p>'
    + (got ? '<p class="muted" style="margin:10px 0 0;color:var(--g-gold2)">获得：' + got + '</p>' : '') + '</div>'
    + '<div class="btn-row"><button class="btn primary" id="evtClose">收下</button></div>');
  $('#evtClose').onclick = closeSheet;
  return true;
}

function caughtType(type) {
  return Object.keys(state.caught).some(id => state.caught[id] && SPECIES_MAP[id] && SPECIES_MAP[id].dim === type);
}

function currentGoal() {
  const capturedAny = Object.keys(state.caught).length > 0;
  if (!capturedAny) {
    return { short: '捕获一只', title: '初次共鸣', desc: '在锈熄街区遇到野生怪兽后，先使用「捕光网/影网」束缚它，再投掷诱饵提升捕获率。', done: false };
  }
  if (!caughtType('light') || !caughtType('dark')) {
    return { short: '光暗各一', title: '光与暗的平衡', desc: '分别捕获一只光属性与一只暗属性怪兽。当前：' + (caughtType('light') ? '光 ✓' : '光 ✗') + ' · ' + (caughtType('dark') ? '暗 ✓' : '暗 ✗'), done: false };
  }
  if (!state.bosses.length) {
    return { short: '击败首领', title: '街区守卫', desc: '探索到 ' + EXPLORE_NEED + ' 次后会遭遇首领「' + zone().boss.name + '」。击败它即可解锁下一区域。', done: false };
  }
  if (state.zoneIdx < ZONES.length - 1) {
    return { short: '前往下一层', title: '深入地下城', desc: '点击左上角区域名称，前往已解锁的 ' + ZONES[state.zoneIdx + 1].name + ' 继续探索。', done: false };
  }
  if (!state.cleared) {
    return { short: '最终首领', title: '裂隙的终焉', desc: '在裂隙深渊探索满 ' + EXPLORE_NEED + ' 次后挑战首领「' + zone().boss.name + '」，让地下城重现光明。', done: false };
  }
  if (state.zoneIdx < ZONES.length - 1) {
    return { short: '终局探索', title: '晨昏残响', desc: '主线已完成！终局区 ' + ZONES[state.zoneIdx + 1].id + ' · ' + ZONES[state.zoneIdx + 1].name + ' 已解锁，点击左上角区域名称前往，挑战更强的曦辉与永夜。', done: false };
  }
  if (!(state.bosses || []).includes('B-04')) {
    return { short: '晨昏龙皇', title: '终局的回响', desc: '在晨昏残响探索满 ' + EXPLORE_NEED + ' 次后，挑战终局首领「' + zone().boss.name + '」。', done: false };
  }
  return { short: '已完成', title: '渊行者', desc: '主线与终局区都已完成。你已同时握住光与暗，可以继续捕获全图鉴、打磨装备，或闯光渊回廊。', done: true };
}

function openSheet(title, bodyHtml) {
  disposeArenaStage();
  $('#sheetTitle').textContent = title;
  $('#sheetBody').innerHTML = bodyHtml;
  $('#modal').classList.remove('hidden');
}
function closeSheet() {
  $('#modal').classList.add('hidden');
  disposeArenaStage();
  // 回廊「继续 / 离开」弹窗被关掉（× / 点遮罩 / Esc）时按「带着奖励离开」处理，避免卡在已通关的战斗里
  if (corridorResolve) { const r = corridorResolve; corridorResolve = null; r('leave'); }
}

/* ---------------- 弹窗：背包 / 补给站 ---------------- */

function bagItemTone(id) {
  const it = BAG_ITEMS.find((x) => x.id === id) || BAG_ITEMS[0];
  return 'bag-tone-' + (it.icon.startsWith('bait') ? 'bait' : it.icon);
}

function bagCellCount(it) {
  if (it.id === 'bait') return state.baits;
  if (it.id === 'gel') return state.potions;
  if (it.id === 'drink') return state.drinks || 0;
  if (it.id === 'book') return state.books || 0;
  if (it.id === 'manual') return state.manuals || 0;
  if (it.id === 'crystal') return state.crystals;
  return state.coins;
}

function renderBagSheet(keepId) {
  const cells = BAG_ITEMS.map((it) => {
    const n = bagCellCount(it);
    const off = n <= 0;
    return '<button class="bag-cell' + (off ? ' off' : '') + '" data-bag="' + it.id + '" aria-label="' + it.name + '">'
      + '<span class="bag-ico">' + bagIconSvg(it.icon) + '</span>'
      + '<span class="bag-name">' + it.name + '</span>'
      + (it.badge === 'light' ? '<span class="pill light bag-count">×' + n + '</span>' : '<span class="pill cyan bag-count">×' + n + '</span>')
      + '</button>';
  }).join('');
  const html = '<div class="card bag-summary"><div class="row"><b>行囊</b><span class="muted">金币 ' + state.coins + ' · 水晶 ' + state.crystals + '</span></div>'
    + '<p class="muted" style="margin:6px 0 0">点击格子查看说明。战斗中的消耗品按「道具」按钮投出；经验书、训练手册可在格子里直接使用。</p></div>'
    + '<div class="bag-grid">' + cells + '</div>'
    + '<div id="bagInfo" class="bag-info hidden"></div>'
    + '<div class="btn-row">'
    + '<button class="btn" id="bagShopBtn">前往补给站</button>'
    + '<button class="btn" id="openAch">成就 ' + (state.achievements || []).length + '/' + ACHIEVEMENTS.length + '</button>'
    + '</div>';
  openSheet('背包', html);

  // 背包格子：点击切换说明条（再点收起）
  const info = document.getElementById('bagInfo');
  document.querySelectorAll('.bag-cell').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.bag;
      const it = BAG_ITEMS.find((x) => x.id === id);
      if (!it) return;
      sfx('click');
      const already = !info.classList.contains('hidden') && info.dataset.id === id;
      document.querySelectorAll('.bag-cell').forEach((b) => b.classList.toggle('sel', b === btn && !already));
      if (already) { info.classList.add('hidden'); return; }
      info.dataset.id = id;
      const n = bagCellCount(it);
      let actions = '';
      if (it.act === 'useBook' && n > 0) actions += '<button class="btn primary" id="bagUse">使用 ×1</button>';
      if (it.act === 'useManual' && n > 0) actions += '<button class="btn primary" id="bagUse">使用 ×1</button>';
      if (it.act === 'battle') actions += '<span class="muted bag-usehint">战斗中在「道具」里使用</span>';
      info.innerHTML = '<div class="bag-info-ico">' + bagIconSvg(it.icon) + '</div>'
        + '<div class="bag-info-txt"><b>' + it.name + '</b><span class="pill ' + (it.badge === 'light' ? 'light' : 'cyan') + '">×' + n + '</span>'
        + '<p class="muted">' + it.desc + '</p>'
        + (actions ? '<div class="btn-row">' + actions + '</div>' : '')
        + '</div>';
      info.classList.remove('hidden');
      const use = document.getElementById('bagUse');
      if (use) use.onclick = () => {
        const m = activeMon();
        if (it.act === 'useBook') { state.books = (state.books || 0) - 1; grantMonXp(m, 80, false); toast(monName(m) + ' 获得 80 经验'); }
        if (it.act === 'useManual') { state.manuals = (state.manuals || 0) - 1; grantMonXp(m, 20, false); toast(monName(m) + ' 获得 20 经验'); }
        saveState(); renderHud(); sfx('buy'); renderBagSheet(id);
      };
    };
  });
  if (keepId) { const keepBtn = document.querySelector('.bag-cell[data-bag="' + keepId + '"]'); if (keepBtn) keepBtn.click(); }

  $('#bagShopBtn').onclick = () => { sfx('click'); renderShopSheet(); };
  $('#openAch').onclick = renderAchievementsSheet;
}

/* ---------------- 弹窗：补给站（独立入口，不再混在背包里） ---------------- */
function renderShopSheet() {
  const html = '<div class="card shop-summary"><div class="row"><b>补给站</b><span class="pill light">金币 ' + state.coins + ' · 水晶 ' + state.crystals + '</span></div>'
    + '<p class="muted" style="margin:6px 0 2px">用金币购买补给，或用水晶为全队回复。买到的补给会放进背包。</p></div>'
    + '<div class="card shop-card"><div class="shop-grid">'
    + shopRow('bait', '属性诱饵 ×1', 30, 'buyBait', '诱饵')
    + shopRow('gel', '急救凝胶 ×1', 40, 'buyGel', '凝胶')
    + shopRow('bait5', '属性诱饵 ×5', 130, 'buyBait5', '诱饵')
    + shopRow('gel3', '急救凝胶 ×3', 110, 'buyGel3', '凝胶')
    + shopRow('drink', '充能饮料 ×1', 25, 'buyDrink', '饮料')
    + shopRow('manual', '训练手册', 60, 'buyManual', '手册')
    + shopRow('book', '经验书 ×1', 150, 'buyBook', '经验书')
    + shopRow('book', '经验书 ×3', 420, 'buyBook3', '经验书')
    + '</div></div>'
    + '<div class="btn-row">'
    + '<button class="btn" id="buyHeal" ' + (state.crystals < 10 ? 'disabled' : '') + '>全队回满 · 10水晶</button>'
    + '<button class="btn" id="shopToBag">打开背包</button>'
    + '</div>';
  openSheet('补给站', html);
  const buy = (cost, kind, n, name) => {
    if (state.coins < cost) return;
    state.coins -= cost;
    if (kind === 'baits') state.baits += n;
    if (kind === 'potions') state.potions += n;
    if (kind === 'drinks') state.drinks = (state.drinks || 0) + n;
    if (kind === 'books') state.books = (state.books || 0) + n;
    if (kind === 'manuals') state.manuals = (state.manuals || 0) + n;
    saveState(); renderHud(); sfx('buy'); toast('购买' + name + ' ×' + n); renderShopSheet();
  };
  $('#buyBait').onclick = () => buy(30, 'baits', 1, '属性诱饵');
  $('#buyGel').onclick = () => buy(40, 'potions', 1, '急救凝胶');
  $('#buyBait5').onclick = () => buy(130, 'baits', 5, '属性诱饵');
  $('#buyGel3').onclick = () => buy(110, 'potions', 3, '急救凝胶');
  $('#buyDrink').onclick = () => buy(25, 'drinks', 1, '充能饮料');
  $('#buyManual').onclick = () => buy(60, 'manuals', 1, '训练手册');
  $('#buyBook').onclick = () => buy(150, 'books', 1, '经验书');
  $('#buyBook3').onclick = () => buy(420, 'books', 3, '经验书');
  $('#buyHeal').onclick = () => { if (state.crystals < 10) return; state.crystals -= 10; state.collection.forEach((m) => { m.hp = m.maxHp; }); saveState(); renderHud(); sfx('heal'); toast('全队已回满 HP'); renderShopSheet(); };
  $('#shopToBag').onclick = () => { sfx('click'); renderBagSheet(); };
}

function shopRow(icon, label, price, id, name) {
  const off = state.coins < price;
  return '<button class="shop-row' + (off ? ' off' : '') + '" id="' + id + '"' + (off ? ' disabled' : '') + '>'
    + '<span class="shop-ico">' + bagIconSvg(icon) + '</span>'
    + '<span class="shop-name">' + label + '</span>'
    + '<span class="shop-price">' + price + ' 金</span>'
    + '</button>';
}

/* ---------------- 弹窗：任务 / 编队 / 图鉴 / 设置 ---------------- */
/* ---------------- 每日挑战 · 裂隙试炼 ----------------
   每天 0 点刷新一次。今天的对手由日期哈希决定（8 种怪兽之一，等级随进度 5–9），
   奖励：金币 40、光之水晶 4、急救凝胶 2（每日一次）。对手为裂隙投影：不可捕获、不可撤退。 */
function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function dailyInfo() {
  const date = todayStr();
  const h = hashStr('rift-' + date);
  const pool = SPECIES.map((s) => s.id);
  const sp = pool[h % pool.length];
  const lvs = (state.collection || []).map((m) => m.level).sort((a, b) => b - a);
  const top = lvs.slice(0, 3);
  const avgLv = top.length ? Math.round(top.reduce((a, b) => a + b, 0) / top.length) : 1;
  const lv = clamp(avgLv + 1 + (h % 3), 2, 10);
  const done = state.daily.date === date && state.daily.done;
  return { date, done, species: sp, lv, name: '裂隙投影 · ' + SPECIES_MAP[sp].name, reward: { coins: 40, crystals: 4, potions: 2 } };
}
function startDaily() {
  if (battleState.active) return false;
  const info = dailyInfo();
  if (info.done) { toast('今日裂隙试炼已完成，明天再来'); return false; }
  const en = newInstance(info.species, info.lv, true);
  en.name = info.name;
  en.daily = true;
  en.atk = Math.round(en.atk * 1.05); en.maxHp = Math.round(en.maxHp * 1.12); en.hp = en.maxHp;
  enterBattle(en, true);
  setLog('裂隙试炼开启：' + en.name + ' 现身！每日一次，击败可获得丰厚奖励。');
  return true;
}
// 每日挑战胜利结算（handleEnemyDefeated 中调用）。返回 true 表示是每日挑战并已处理。
function finishDaily(en) {
  const info = dailyInfo();
  const firstToday = state.daily.date !== info.date || !state.daily.done;
  state.daily.date = info.date; state.daily.done = true; state.daily.wins = (state.daily.wins || 0) + 1;
  const got = firstToday ? grantReward(info.reward) : '';
  sfx('victory');
  if (firstToday) {
    toast('今日裂隙试炼通过！获得：' + got, 2600);
    openSheet('裂隙试炼 · 完成', '<div class="card daily-card"><div class="row"><b>' + en.name + ' 已击破</b><span class="daily-tag">今日已完成</span></div>'
      + '<p class="muted" style="margin:10px 0 0;line-height:1.7">' + (got ? '获得：' + got : '') + '</p></div>'
      + '<div class="btn-row"><button class="btn primary" id="evtClose">收下</button></div>');
    $('#evtClose').onclick = closeSheet;
  }
  checkAchievements(); saveState(); renderHud();
  return true;
}

function renderGoalSheet() {
  const g = currentGoal();
  openSheet('任务', '<div class="card"><div class="row"><b>' + g.title + '</b>'
    + '<span class="pill ' + (g.done ? 'cyan' : 'light') + '">' + (g.done ? '已完成' : '进行中') + '</span></div>'
    + '<p class="muted" style="margin:8px 0 0;line-height:1.6">' + g.desc + '</p></div>'
    + '<div class="card"><div class="row"><b>当前区域</b><span class="pill cyan">' + zone().id + '</span></div>'
    + '<p class="muted" style="margin:8px 0 0;line-height:1.6">' + zone().desc + '</p>'
    + '<p class="muted" style="margin:6px 0 0">探索进度 ' + Math.min(state.explored, EXPLORE_NEED) + ' / ' + EXPLORE_NEED + ' · 首领：' + zone().boss.name + '（Lv.' + zone().boss.lv + '）</p>' + eventProgressHtml() + '</div>'
    + '<div class="card"><div class="row"><b>训练师</b><span class="muted">Lv.' + state.trainerLv + ' · ' + RANKS[Math.min(RANKS.length - 1, state.trainerLv >> 1)] + '</span></div>'
    + '<p class="muted" style="margin:8px 0 0">训练师等级由捕获与战斗经验提升，升级会回复全队并提高捕获率。</p></div>'
    + dailyCardHtml()
    + corridorCardHtml()
    + '<div class="card"><div class="row"><b>打不过？</b><span class="pill light">训练师手册</span></div>'
    + '<p class="muted" style="margin:8px 0 10px;line-height:1.6">属性克制、束缚连招、换兽与练级技巧都在手册里，右下角「手册」随时可看。</p>'
    + '<button class="btn primary" id="goalGuideBtn">打开训练师手册</button></div>');
  $('#goalGuideBtn').onclick = renderGuideSheet;
  $('#goalDailyBtn').onclick = () => { closeSheet(); startDaily(); };
  const cStart = document.getElementById('corridorStart');
  if (cStart) cStart.onclick = () => { closeSheet(); startCorridor(); };
  const cClaim = document.getElementById('corridorClaim');
  if (cClaim) cClaim.onclick = () => { if (claimCorridorReward()) renderGoalSheet(); };
  const dc = document.getElementById('dailySprite');
  if (dc) { const di = dailyInfo(); drawMonsterOnCanvas(dc, di.species, 'down', false); }
}

// 任务面板里的「每日裂隙试炼」卡片：显示今日对手、奖励与状态，可直接开始
function dailyCardHtml() {
  const info = dailyInfo();
  const sp = SPECIES_MAP[info.species], d = DIMS[sp.dim];
  return '<div class="card daily-card"><div class="row"><b><span class="daily-ic">裂</span>每日裂隙试炼</b>'
    + '<span class="daily-tag">' + (info.done ? '今日已完成' : '每日一次') + '</span></div>'
    + '<div class="daily-enemy"><canvas id="dailySprite" width="128" height="128"></canvas>'
    + '<div><b>' + info.name + '</b> Lv.' + info.lv + '<br><span class="pill ' + sp.dim + '">' + d.name + '</span>'
    + '<div class="muted" style="font-size:11px;margin-top:4px">奖励：金币 +' + info.reward.coins + ' · 水晶 +' + info.reward.crystals + ' · 凝胶 +' + info.reward.potions + '</div></div></div>'
    + '<p class="muted" style="margin:0 0 10px;line-height:1.6">由日期决定的裂隙投影，每天 0 点更换；不可捕获、不可撤退，击败即得奖励。</p>'
    + '<button class="btn primary" id="goalDailyBtn" ' + (info.done ? 'disabled' : '') + '>' + (info.done ? '今日已完成 · 明天再来' : '迎战 · 今日裂隙试炼') + '</button></div>';
}

/* ---------------- 光渊回廊 · 无尽层数 + 周常目标 ----------------
   通关 B-03 后开放。每个自然周（周一 0 点起）按「周次 + 层数」哈希出一串固定的投影守卫：
   从第 1 层起逐层挑战，层数越高投影越强；每通过一层拿到回廊奖励。
   每通过一层可选「继续深入」或「带着奖励离开」；全灭 / 撤退即结束本次挑战。
   本周最佳层数达到 5 / 10 / 15 层可在任务面板领取周常奖励（每周一次，周一刷新）。 */
const CORRIDOR_TIERS = [
  { floor: 5, coins: 80, crystals: 6 },
  { floor: 10, coins: 160, crystals: 12, potions: 3 },
  { floor: 15, coins: 260, crystals: 20, potions: 4 }
];
let corridorRun = null;        // 当前回廊挑战 { floor: 正在打第几层 }；不在回廊中为 null
let corridorResolve = null;    // 通关后「继续 / 离开」弹窗的 Promise resolve

// ISO 周次（周一为一周开始）：如 2026-W53
function weekStr() {
  const d = new Date();
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;             // 周一=1 … 周日=7
  t.setUTCDate(t.getUTCDate() + 4 - day);     // 移到本周四
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const wk = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  return t.getUTCFullYear() + '-W' + String(wk).padStart(2, '0');
}
function syncCorridorWeek() {
  const c = state.corridor;
  const w = weekStr();
  if (c.week !== w) { c.week = w; c.best = 0; c.claimed = 0; }
  return c;
}
function corridorInfo() {
  const c = syncCorridorWeek();
  return { week: c.week, unlocked: !!state.cleared, best: c.best, claimed: c.claimed, bestEver: c.bestEver || 0, runs: c.runs || 0, tiers: CORRIDOR_TIERS };
}
// 第 floor 层的投影守卫（由周次 + 层数决定，同一周内固定；纯计算，无副作用）
function corridorEnemyDef(floor) {
  const h = hashStr('corridor-' + weekStr() + '-' + floor);
  const pool = floor <= 3 ? ['lumi', 'umbry', 'glint', 'shade']
    : floor <= 7 ? ['glint', 'shade', 'mirus', 'noctis']
    : ['mirus', 'noctis', 'solara', 'voidmaw'];
  const species = pool[h % pool.length];
  return { species, level: clamp(1 + Math.floor(floor * 0.7), 1, 30), hpMul: 1 + 0.03 * (floor - 1), atkMul: 1 + 0.015 * (floor - 1) };
}
function corridorEnemy(floor) {
  const d = corridorEnemyDef(floor);
  const en = newInstance(d.species, d.level, false);
  en.name = '回廊投影 · ' + SPECIES_MAP[d.species].name;
  en.corridor = true;
  en.corridorFloor = floor;
  en.maxHp = Math.round(en.maxHp * d.hpMul); en.hp = en.maxHp;
  en.atk = Math.round(en.atk * d.atkMul);
  return en;
}
function corridorNextFloor() {
  if (!corridorRun) corridorRun = { floor: 0 };
  corridorRun.floor++;
  checkpointArmed = false; // 每层进战前刷新存档点（回档回到本层开战前）
  if (typeof window.__applyZoneBg === 'function') window.__applyZoneBg('corridor'); // 回廊战斗换走廊照片背景
  const en = corridorEnemy(corridorRun.floor);
  enterBattle(en, false);
  setLog('光渊回廊 · 第 ' + corridorRun.floor + ' 层：' + en.name + '（Lv.' + en.level + '）现身！');
  return true;
}
function startCorridor() {
  if (battleState.active) return false;
  if (!state.cleared) { toast('通关 B-03 的终焉守卫后开放「光渊回廊」'); return false; }
  syncCorridorWeek();
  corridorRun = { floor: 0 };
  state.corridor.runs = (state.corridor.runs || 0) + 1;
  saveState();
  return corridorNextFloor();
}
// 回廊每层通关：记最佳、发奖励、小回复 → 弹窗选择「继续深入 / 带着奖励离开」
async function corridorFloorCleared(e) {
  const floor = (corridorRun && corridorRun.floor) || e.corridorFloor || 1;
  const c = syncCorridorWeek();
  if (floor > c.best) c.best = floor;
  if (floor > c.bestEver) c.bestEver = floor;
  const bonus = { coins: 10 + floor * 3, crystals: floor % 5 === 0 ? 3 : 0 };
  const got = grantReward(bonus);
  // 回廊层间不自动回复：每场战斗结束（含继续下一层）后血条都会回满
  checkAchievements();
  saveState(); renderHud();
  const nextDef = corridorEnemyDef(floor + 1);
  const nextSp = SPECIES_MAP[nextDef.species];
  openSheet('光渊回廊 · 第 ' + floor + ' 层 通过',
    '<div class="card corridor-card"><div class="row"><b>本周最佳 第 ' + c.best + ' 层</b><span class="daily-tag">历史最深 第 ' + c.bestEver + ' 层</span></div>'
    + '<p class="muted" style="margin:8px 0 0;line-height:1.7">回廊奖励：' + got + '</p>'
    + '<p class="muted" style="margin:6px 0 0;line-height:1.7">下一层 第 ' + (floor + 1) + ' 层：' + nextSp.name + '（Lv.' + nextDef.level + '）</p></div>'
    + '<div class="btn-row"><button class="btn primary" id="corridorNext">继续深入 · 第 ' + (floor + 1) + ' 层</button>'
    + '<button class="btn" id="corridorLeave">带着奖励离开</button></div>');
  $('#corridorNext').onclick = () => corridorChoose('next');
  $('#corridorLeave').onclick = () => corridorChoose('leave');
  const choice = await new Promise((resolve) => { corridorResolve = resolve; });
  if (choice === 'next') { corridorNextFloor(); return; }
  corridorRun = null;
  if (typeof window.__applyZoneBg === 'function') window.__applyZoneBg(zone().id); // 带着奖励离开：恢复区域照片
  endBattle();
  toast('已离开光渊回廊 · 本周最佳 第 ' + c.best + ' 层', 2400);
}
// 回廊「继续 / 离开」选择（按钮 / 关闭弹窗共用）：返回是否确有选择在等
function corridorChoose(kind) {
  if (!corridorResolve) return false;
  const r = corridorResolve; corridorResolve = null;
  closeSheet();
  r(kind === 'next' ? 'next' : 'leave');
  return true;
}
// 结束回廊挑战（撤退 / 全灭）：清掉本次挑战进度，返回止步层数
function endCorridorRun() {
  if (!corridorRun) return 0;
  const f = corridorRun.floor;
  corridorRun = null;
  if (typeof window.__applyZoneBg === 'function') window.__applyZoneBg(zone().id); // 离开回廊恢复区域照片
  return f;
}
function claimCorridorReward() {
  const c = syncCorridorWeek();
  let got = 0; const txt = [];
  while (c.claimed < CORRIDOR_TIERS.length && c.best >= CORRIDOR_TIERS[c.claimed].floor) {
    txt.push(grantReward(CORRIDOR_TIERS[c.claimed]));
    c.claimed++; got++;
  }
  if (!got) { toast('暂无可领取的回廊周常奖励'); return false; }
  sfx('levelup');
  toast('已领取回廊周常奖励：' + txt.join(' · '), 2600);
  checkAchievements(); saveState(); renderHud();
  return true;
}
// 任务面板里的「光渊回廊」卡片
function corridorCardHtml() {
  if (!state.cleared) {
    return '<div class="card corridor-card"><div class="row"><b><span class="daily-ic">廊</span>光渊回廊</b><span class="daily-tag">通关后开放</span></div>'
      + '<p class="muted" style="margin:8px 0 0;line-height:1.6">通关 B-03 的终焉守卫后开放：无尽层数的投影守卫，每周一刷新周常目标与最佳纪录。</p></div>';
  }
  const info = corridorInfo();
  const rows = CORRIDOR_TIERS.map((t, i) => {
    const claimed = i < info.claimed;
    const ok = !claimed && info.best >= t.floor;
    const st = claimed ? '已领取' : ok ? '可领取' : '还差 ' + (t.floor - info.best) + ' 层';
    return '<div class="corridor-tier' + (claimed ? ' done' : ok ? ' ok' : '') + '"><span class="ct-floor">第 ' + t.floor + ' 层</span>'
      + '<span class="ct-rw">金币 ' + t.coins + ' · 水晶 ' + t.crystals + (t.potions ? ' · 凝胶 ' + t.potions : '') + '</span>'
      + '<span class="ct-st">' + st + '</span></div>';
  }).join('');
  const claimable = CORRIDOR_TIERS.some((t, i) => i >= info.claimed && info.best >= t.floor);
  return '<div class="card corridor-card"><div class="row"><b><span class="daily-ic">廊</span>光渊回廊</b><span class="daily-tag">周常 · 无尽</span></div>'
    + '<p class="muted" style="margin:8px 0 0;line-height:1.6">本周最佳 <b>第 ' + info.best + ' 层</b> · 历史最深 第 ' + info.bestEver + ' 层 · 已挑战 ' + info.runs + ' 次</p>'
    + '<div class="corridor-tiers">' + rows + '</div>'
    + '<p class="muted" style="margin:8px 0 10px;line-height:1.6">逐层挑战：每过一层拿奖励，可随时选择继续或离开；全灭 / 撤退结束本次挑战。周一 0 点刷新周常。</p>'
    + '<div class="btn-row"><button class="btn primary" id="corridorStart">进入回廊 · 第 1 层</button>'
    + '<button class="btn" id="corridorClaim" ' + (claimable ? '' : 'disabled') + '>' + (claimable ? '领取周常奖励' : '周常奖励') + '</button></div></div>';
}

// 装备界面的目标怪兽（null = 跟随出战兽）。所有穿戴/卸下操作都作用于它。
let gearTargetUid = null;
function gearTargetMon() {
  return state.collection.find((x) => x.uid === gearTargetUid) || activeMon();
}

function renderGearSheet() {
  const m = gearTargetMon();
  if (!m.equip) m.equip = {};
  const chipHtml = '<div class="card"><div class="row"><b>装备对象</b><span class="pill cyan">先选谁穿</span></div>'
    + '<div class="btn-row" style="margin-top:6px;flex-wrap:wrap;gap:6px">'
    + state.collection.map((x) => '<button class="btn gear-chip' + (x.uid === m.uid ? ' primary' : '') + '" data-uid="' + x.uid + '">' + monName(x) + ' <i style="font-style:normal;opacity:.7">Lv.' + x.level + '</i></button>').join('')
    + '</div></div>';
  const slotHtml = GEAR_SLOTS.map((s) => {
    const it = m.equip && m.equip[s.id];
    const rar = it ? GEAR_RARITY_MAP[it.rarity] : null;
    return '<div class="card"><div class="row"><b>' + s.name + '</b>'
      + (it
        ? '<span class="pill" style="color:' + rar.color + '">' + it.name + ' +' + it.val + '</span><button class="btn gear-uneq" data-slot="' + s.id + '">卸下</button>'
        : '<span class="muted">空 · 加成 0</span>')
      + '</div></div>';
  }).join('');
  const invHtml = (state.gear || []).length
    ? state.gear.map((it) => {
        const rar = GEAR_RARITY_MAP[it.rarity];
        return '<div class="row"><span style="color:' + rar.color + '">' + it.name + '</span><span class="muted">Lv.' + it.lv + ' +' + it.val + '</span>'
          + '<button class="btn gear-eq" data-id="' + it.id + '">装备</button><button class="btn gear-sell" data-id="' + it.id + '">卖 ' + rar.sell + '金</button></div>';
      }).join('')
    : '<p class="muted" style="margin:6px 0 0">装备库是空的。击败野生怪兽约 12% 掉落，首领必掉（稀有度更高），回廊怪 8%。</p>';
  openSheet('装备库',
    chipHtml
    + '<div class="card"><div class="row"><b>当前对象 · ' + monName(m) + ' Lv.' + m.level + '</b>'
    + '<span class="pill light">攻 +' + eqBonus(m, 'weapon') + ' · 防 +' + eqBonus(m, 'armor') + ' · 速 +' + eqBonus(m, 'boots') + '</span></div>'
    + '<p class="muted" style="margin:6px 2px 0">装备加成直接计入战斗的攻击/防御/速度计算（先手判定也吃速度加成），不改变面板 HP。点上方头像切换装备对象。</p></div>'
    + slotHtml
    + '<div class="card"><div class="row"><b>装备库</b><span class="pill cyan">' + (state.gear || []).length + ' / ' + GEAR_CAP + '</span></div></div>'
    + invHtml);
  document.querySelectorAll('.gear-chip').forEach((b) => {
    b.onclick = () => { gearTargetUid = b.dataset.uid; sfx('click'); renderGearSheet(); };
  });
  document.querySelectorAll('.gear-eq').forEach((b) => {
    b.onclick = () => {
      const it = state.gear.find((x) => x.id === b.dataset.id);
      if (!it) return;
      const old = m.equip[it.slot] || null;
      state.gear = state.gear.filter((x) => x.id !== it.id);
      m.equip[it.slot] = it;
      if (old) state.gear.push(old);
      saveState(); renderHud(); renderGearSheet(); refreshArenaGear(m);
      toast('已装备 ' + it.name + '（+' + it.val + '）'); sfx('pickup');
    };
  });
  document.querySelectorAll('.gear-uneq').forEach((b) => {
    b.onclick = () => {
      const it = m.equip[b.dataset.slot];
      if (!it) return;
      if (state.gear.length >= GEAR_CAP) { toast('装备库已满，无法卸下'); return; }
      m.equip[b.dataset.slot] = null;
      state.gear.push(it);
      saveState(); renderHud(); renderGearSheet(); refreshArenaGear(m);
      toast('已卸下 ' + it.name);
    };
  });
  document.querySelectorAll('.gear-sell').forEach((b) => {
    b.onclick = () => {
      const it = state.gear.find((x) => x.id === b.dataset.id);
      if (!it) return;
      state.gear = state.gear.filter((x) => x.id !== it.id);
      state.coins += GEAR_RARITY_MAP[it.rarity].sell;
      saveState(); renderHud(); renderGearSheet();
      toast('卖出 ' + it.name + '，+' + GEAR_RARITY_MAP[it.rarity].sell + ' 金'); sfx('pickup');
    };
  });
}

/* ---------------- 编队 · 3D 擂台查看器 ---------------- */
let arenaStage = null;
let arenaMon = null;

function getArenaStage() {
  if (arenaStage) return arenaStage;
  if (typeof window.__GYCreateArenaStage !== 'function') return null;
  const c = document.getElementById('arenaCanvas');
  if (!c) return null;
  try { arenaStage = window.__GYCreateArenaStage(c); } catch (e) { arenaStage = null; console.warn('[arena] 3D 舞台不可用：', e); }
  return arenaStage;
}

function disposeArenaStage() {
  if (arenaStage) { try { arenaStage.dispose(); } catch (e) {} }
  arenaStage = null;
}

function teamMight(m) {
  const sp = SPECIES_MAP[m.species];
  return Math.round(sp.base.atk + sp.base.def + sp.base.spd + eqBonus(m, 'weapon') + eqBonus(m, 'armor') + eqBonus(m, 'boots'));
}

function renderArenaHtml() {
  const m = arenaMon || activeMon();
  const sp = SPECIES_MAP[m.species];
  const d = DIMS[sp.dim];
  const stage = evoStageOf(m);
  const evoTag = stage === 2 ? ' ✦✦' : (stage === 1 ? ' ✦' : '');
  const side = (slot) => {
    const s = GEAR_SLOT_MAP[slot];
    if (!m.equip) m.equip = {};
    const it = m.equip[slot];
    if (!it) {
      return '<button class="arena-gear empty" data-slot="' + slot + '" aria-label="' + s.name + ' 空">'
        + '<span class="ag-label">' + s.name + '</span>'
        + '<span class="ag-icon">' + bagIconSvg('supply') + '</span>'
        + '<span class="ag-empty">空位</span>'
        + '</button>';
    }
    const rar = GEAR_RARITY_MAP[it.rarity];
    const statName = s.stat === 'atk' ? '攻击' : (s.stat === 'def' ? '防御' : '速度');
    return '<button class="arena-gear" data-slot="' + slot + '" style="border-color:' + rar.color + ';box-shadow:0 0 14px ' + rar.color + '33, inset 0 0 18px ' + rar.color + '22" aria-label="' + s.name + ' ' + it.name + '">'
      + '<span class="ag-label">' + s.name + '</span>'
      + '<span class="ag-icon">' + gearIconSvg(slot, it.rarity) + '</span>'
      + '<span class="ag-name" style="color:' + rar.color + '">' + it.name + '</span>'
      + '<span class="ag-bonus">' + statName + ' +' + it.val + '</span>'
      + '</button>';
  };
  const canEvo = stage === 0 ? evoStatus(m) : (ascStatus(m) || null);
  const canDo = stage === 0 ? canEvolveNow(m) : canAscendNow(m);
  const evoLabel = canEvo
    ? (canDo ? (stage === 0 ? '✦ 进化为 ' + canEvo.name : '✦✦ 升阶为 ' + canEvo.name) + ' · ' + canEvo.cost + '晶' : (stage === 0 ? '进化' : '升阶') + '需 Lv.' + canEvo.lv + ' · ' + canEvo.cost + '晶')
    : '';
  return '<div class="arena" data-uid="' + m.uid + '">'
    + '<div class="arena-side arena-left">' + side('weapon') + side('armor') + '</div>'
    + '<div class="arena-mid">'
    + '<div class="arena-top"><span class="pill ' + sp.dim + '">' + d.name + '</span><b class="arena-name">' + monName(m) + evoTag + '</b><span class="pill cyan">Lv.' + m.level + '</span></div>'
    + '<div class="arena-stagewrap"><canvas id="arenaCanvas" class="arena-canvas"></canvas><span class="arena-badge">擂台</span></div>'
    + '<div class="arena-hp"><div class="hp-mini"><i style="width:' + Math.round(m.hp / m.maxHp * 100) + '%"></i></div><span class="muted">HP ' + m.hp + '/' + m.maxHp + '</span></div>'
    + '<div class="arena-foot"><span class="muted">攻 ' + sp.base.atk + ' · 防 ' + sp.base.def + ' · 速 ' + sp.base.spd + '</span>'
    + '<button class="btn arena-reset" id="arenaReset">复位</button></div>'
    + (evoLabel ? '<button class="btn ' + (canDo ? 'primary' : '') + ' team-evo arena-evo" data-uid="' + m.uid + '" ' + (canDo ? '' : 'disabled') + '>' + evoLabel + '</button>' : '')
    + '</div>'
    + '<div class="arena-side arena-right">' + side('boots') + '</div>'
    + '</div>';
}

// 装备图标：按槽位/稀有度程序化绘制（与背包同一套 SVG 风格）
function gearIconSvg(slot, rarity) {
  const rar = GEAR_RARITY_MAP[rarity] || GEAR_RARITY_MAP.common;
  const col = rar.color, hi = '#ffffff';
  const defs = '<defs><linearGradient id="gg-' + slot + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '"/><stop offset="1" stop-color="#2a2233"/></linearGradient></defs>';
  let body = '';
  if (slot === 'weapon') {
    body = '<circle cx="48" cy="48" r="30" fill="#1a1526" stroke="' + col + '" stroke-width="2.5"/>'
      + '<circle cx="48" cy="48" r="22" fill="url(#gg-weapon)" stroke="' + col + '" stroke-width="1.6"/>'
      + '<circle cx="48" cy="48" r="12" fill="#120e1c" stroke="' + hi + '" stroke-width="1.6" opacity="0.8"/>'
      + '<path d="M48 18 L54 42 L48 78 L42 42 Z" fill="' + hi + '" opacity="0.85"/>'
      + '<circle cx="48" cy="48" r="4" fill="' + col + '"/>'
      + '<path d="M22 24 l6 6 M74 24 l-6 6 M22 72 l6 -6 M74 72 l-6 -6" stroke="' + col + '" stroke-width="2.4" stroke-linecap="round"/>';
  } else if (slot === 'armor') {
    body = '<path d="M48 12 L76 22 V48 C76 64 64 76 48 84 C32 76 20 64 20 48 V22 Z" fill="url(#gg-armor)" stroke="' + col + '" stroke-width="2.5"/>'
      + '<path d="M48 20 V76" stroke="' + hi + '" stroke-width="2" opacity="0.35"/>'
      + '<path d="M30 32 H66 M30 50 H66 M30 64 H66" stroke="' + hi + '" stroke-width="1.8" opacity="0.5"/>'
      + '<path d="M48 24 L58 36 L48 52 L38 36 Z" fill="' + hi + '" opacity="0.7"/>';
  } else {
    body = '<path d="M30 62 C30 52 42 50 48 58 C54 50 66 52 66 62 L66 68 H56 L54 80 H42 L40 68 H30 Z" fill="url(#gg-boots)" stroke="' + col + '" stroke-width="2.5"/>'
      + '<path d="M48 20 L56 34 L48 48 L40 34 Z" fill="' + hi + '" opacity="0.8"/>'
      + '<path d="M28 74 H68" stroke="' + col + '" stroke-width="3" stroke-linecap="round"/>';
  }
  return '<svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + defs + body + '</svg>';
}

// 换装后只刷新擂台左右两栏（保留 3D 舞台不重建）
function refreshArenaGear(m) {
  const holder = document.querySelector('.team-sheet .arena');
  if (!holder) return;
  if (m && arenaMon && m.uid !== arenaMon.uid) return;
  const mon = m || arenaMon || activeMon();
  const tmp = document.createElement('div');
  tmp.innerHTML = renderArenaHtml();
  const fresh = tmp.querySelector('.arena');
  if (!fresh) return;
  const oldCanvas = document.getElementById('arenaCanvas');
  const freshCanvas = fresh.querySelector('#arenaCanvas');
  // 保留原画布（3D 渲染上下文不重建），只替换左右两栏
  if (oldCanvas && freshCanvas) freshCanvas.replaceWith(oldCanvas);
  holder.replaceWith(fresh);
  document.querySelectorAll('.team-sheet .arena-gear').forEach((b) => {
    b.onclick = () => { if (arenaMon) gearTargetUid = arenaMon.uid; renderGearSheet(); sfx('click'); };
  });
  const rst = document.getElementById('arenaReset');
  if (rst && arenaStage) rst.onclick = () => arenaStage.reset();
}

function bindArena(mon) {
  const st = getArenaStage();
  if (!st) return;
  st.setMonster(mon.species, evoStageOf(mon), mon.shiny === true);
  st.start();
  const rst = document.getElementById('arenaReset');
  if (rst) rst.onclick = () => { st.reset(); };
  const c = document.getElementById('arenaCanvas');
  if (c) {
    // 触屏：单指拖动旋转，双指缩放（简化：上下拖 = 俯仰，左右拖 = 旋转）
    let pinch = null;
    c.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
    c.addEventListener('touchmove', (e) => { if (e.touches.length === 2 && pinch) { const d2 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); st.zoomBy((pinch - d2) * 0.01); pinch = d2; } }, { passive: true });
    c.addEventListener('touchend', () => { pinch = null; }, { passive: true });
  }
}

function renderTeamSheet(edit = false) {
  const cur = arenaMon && state.collection.some((x) => x.uid === arenaMon.uid) ? arenaMon : activeMon();
  arenaMon = cur;
  const list = state.collection.map((m) => {
    const sp = SPECIES_MAP[m.species];
    const d = DIMS[sp.dim];
    const active = m.uid === state.activeUid;
    const selected = m.uid === cur.uid;
    const ev = evoStatus(m);
    const stage = evoStageOf(m);
    const asc = ascStatus(m);
    const evoTag = stage === 2 ? '<span class="pill light">✦✦ 升阶</span>' : (stage === 1 ? '<span class="pill light">✦ 进化</span>' : '');
    const shinyTag = m.shiny === true ? '<span class="pill light">✨ 异色</span>' : '';
    const traitTag = m.trait && TRAIT_MAP[m.trait] ? '<span class="pill cyan">天赋·' + TRAIT_MAP[m.trait].name + '</span>' : '';
    let evoBtn = '';
    if (stage === 0 && ev) {
      evoBtn = '<button class="btn ' + (canEvolveNow(m) ? 'primary' : '') + ' team-evo" data-uid="' + m.uid + '" ' + (canEvolveNow(m) ? '' : 'disabled') + '>' + (canEvolveNow(m) ? '✦ 进化为 ' + EVOS[m.species].name + ' · ' + ev.cost + '水晶' : '进化需 Lv.' + ev.lv + ' · ' + ev.cost + '水晶') + '</button>';
    } else if (asc) {
      evoBtn = '<button class="btn ' + (canAscendNow(m) ? 'primary' : '') + ' team-evo" data-uid="' + m.uid + '" ' + (canAscendNow(m) ? '' : 'disabled') + '>' + (canAscendNow(m) ? '✦✦ 升阶为 ' + asc.name + ' · ' + asc.cost + '水晶' : '升阶需 Lv.' + asc.lv + ' · ' + asc.cost + '水晶') + '</button>';
    }
    return '<div class="collect-card team-row' + (selected ? ' selected' : '') + (active ? ' active' : '') + '" data-uid="' + m.uid + '">'
      + (active ? '<span class="active-tag">出战</span>' : '')
      + '<canvas class="cdim" data-uid="' + m.uid + '" data-evo="' + stage + '" width="180" height="180"></canvas>'
      + '<div class="cname">' + monName(m) + '</div>'
      + '<div class="clv">Lv.' + m.level + ' · <span class="pill ' + sp.dim + '">' + d.name + '</span> ' + evoTag + shinyTag + traitTag + '</div>'
      + '<div class="hp-mini"><i style="width:' + Math.round(m.hp / m.maxHp * 100) + '%"></i></div>'
      + '<div class="clv">HP ' + m.hp + '/' + m.maxHp + '</div>'
      + (edit ? '' : '<div class="btn-row"><button class="btn ' + (active ? '' : 'primary') + ' team-active" data-uid="' + m.uid + '" ' + (active ? 'disabled' : '') + '>' + (active ? '当前出战' : '设为出战') + '</button>' + evoBtn + '</div>')
      + skillBoxHtml(m)
      + '</div>';
  }).join('');
  const html = '<div class="team-sheet">'
    + renderArenaHtml()
    + '<div class="team-listhead"><b>我的编队</b><span class="muted">共 ' + state.collection.length + ' 只 · 点卡片切换擂台预览，点「设为出战」决定出场</span></div>'
    + '<div class="team-roster">' + list + '</div>'
    + '<p class="muted" style="margin:10px 2px 0;line-height:1.6">进化会改变外形、提升属性并解锁一个专属技能。需要达到指定等级并消耗光之水晶（击败首领、首次收录图鉴、拾取结晶获得）。进化形态达到 14 级以上可「✦✦ 升阶」：属性再涨约五成、专属技升级为升阶技。</p>'
    + '<p class="muted" style="margin:6px 2px 0;line-height:1.6">技能强化：用金币把任意技能升到 Lv.3（每级威力 +20%，命中 +3%）。点卡片下方「技能强化」展开。</p>'
    + '</div>';
  openSheet('编队', html);
  bindArena(cur);
  document.querySelectorAll('#sheetBody .team-row').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const m = state.collection.find((x) => x.uid === card.dataset.uid);
      if (!m) return;
      arenaMon = m;
      document.querySelectorAll('#sheetBody .team-row').forEach((c) => c.classList.toggle('selected', c === card));
      const old = document.getElementById('arenaStageHolder');
      const html2 = renderArenaHtml();
      const holder = document.querySelector('.arena');
      if (holder) { holder.outerHTML = html2; bindArena(m); }
      sfx('click');
    });
  });
  document.querySelectorAll('.team-active').forEach((b) => {
    b.onclick = () => {
      state.activeUid = b.dataset.uid; saveState(); renderHud();
      const m = state.collection.find((x) => x.uid === state.activeUid) || activeMon();
      arenaMon = m;
      renderTeamSheet(); toast(SPECIES_MAP[activeMon().species].name + ' 已出战');
    };
  });
  document.querySelectorAll('#sheetBody .cdim').forEach((c) => {
    const m = state.collection.find((x) => x.uid === c.dataset.uid);
    if (m) drawMonsterOnCanvas(c, m.species, 'up', evoStageOf(m), m.shiny === true);
  });
  document.querySelectorAll('.team-sheet .arena-gear').forEach((b) => {
    b.onclick = () => {
      if (arenaMon) gearTargetUid = arenaMon.uid;
      renderGearSheet();
      sfx('click');
    };
  });
  document.querySelectorAll('.team-evo').forEach((b) => {
    b.onclick = () => {
      if (evolveMonster(b.dataset.uid)) {
        const m = state.collection.find((x) => x.uid === b.dataset.uid);
        if (m) arenaMon = m;
        renderTeamSheet();
      }
    };
  });
  document.querySelectorAll('.sk-up').forEach((b) => {
    b.onclick = () => { if (upgradeSkill(b.dataset.uid, b.dataset.move)) renderTeamSheet(); };
  });
}

// 编队卡片里的「技能强化」折叠区：列出该怪兽全部技能的当前威力 / 强化等级 / 升级按钮
function skillBoxHtml(m) {
  const moves = monMoves(m);
  const rows = moves.map((mv) => {
    const bm = boostedMove(m, mv);
    const lv = skillLv(m, mv.name);
    const maxed = lv >= SKILL_MAX;
    const cost = skillUpCost(lv);
    const pw = mv.power > 0 ? '威力 ' + bm.power : (mv.type === 'psychic' ? '捕获+' + (bm.capture || 15) : '变化');
    const btn = maxed
      ? '<span class="sk-max">已满级</span>'
      : '<button class="btn sk-up" data-uid="' + m.uid + '" data-move="' + mv.name + '" ' + (state.coins >= cost ? '' : 'disabled') + '>强化 · ' + cost + '金</button>';
    return '<div class="sk-row"><span class="sk-name">' + mv.name + ' <i class="sk-lv">Lv.' + lv + '</i></span>'
      + '<span class="sk-cat">' + pw + '</span>' + btn + '</div>';
  }).join('');
  return '<details class="skill-box"><summary>技能强化（金币）</summary>' + rows + '</details>';
}

// 执行进化 / 升阶：消耗水晶、提升属性、换名换外形、追加（升级）专属技能
// evoStage：0 原始 → 1 进化（EVOS）→ 2 升阶（EVO2）
function evolveMonster(uid) {
  const m = state.collection.find((x) => x.uid === uid);
  if (!m) return false;
  const stage = evoStageOf(m);
  if (stage >= 2) { toast(monName(m) + ' 已是最终形态'); return false; }
  const asc = stage === 1;
  const ev = asc ? EVO2[m.species] : EVOS[m.species];
  if (!ev) { toast(monName(m) + ' 无法继续进化'); return false; }
  if (m.level < ev.lv) { toast('需要等级 Lv.' + ev.lv + ' 才能' + (asc ? '升阶' : '进化') + '（当前 Lv.' + m.level + '）'); return false; }
  if (state.crystals < ev.cost) { toast('光之水晶不足（需要 ' + ev.cost + '，当前 ' + state.crystals + '）'); return false; }
  state.crystals -= ev.cost;
  m.evo = true;
  m.evoStage = asc ? 2 : 1;
  m.evoName = ev.name; m.evoForm = m.species;
  m.atk += ev.atk; m.def += ev.def; m.spd += ev.spd;
  if (asc) {
    m.maxHp = Math.round(m.maxHp * 1.22) + 15; m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.22) + 15);
  } else {
    m.maxHp = Math.round(m.maxHp * 1.28) + 10; m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.28) + 10);
  }
  // 专属技能：首次进化把专属技插到捕获技前；升阶把旧专属技原地替换为升阶技
  const sp = SPECIES_MAP[m.species];
  const moves = (asc ? monMoves(m) : sp.moves).map((x) => Object.assign({}, x));
  if (asc) {
    const oldSig = EVOS[m.species].move.name;
    const idx = moves.findIndex((x) => x.name === oldSig);
    if (idx >= 0) moves[idx] = Object.assign({}, ev.move);
    else moves.push(Object.assign({}, ev.move));
  } else {
    const capIdx = moves.findIndex((x) => x.type === 'psychic');
    if (capIdx >= 0) moves.splice(capIdx, 0, Object.assign({}, ev.move));
    else moves.push(Object.assign({}, ev.move));
  }
  m.evoMoves = moves;
  sfx('levelup');
  checkAchievements();
  saveState(); renderHud(); renderTeamSheet();
  toast((asc ? '✦✦ ' : '✦ ') + ev.name + (asc ? ' 升阶成功！' : ' 进化成功！'), 2200);
  return true;
}

// 取当前技能表：进化后使用 evoMoves（首 3 个与原来一致，第 4 个为专属技）
function monMoves(m) {
  if (m && Array.isArray(m.evoMoves) && m.evoMoves.length) return m.evoMoves;
  return SPECIES_MAP[m.species].moves;
}

/* ---------------- 技能强化（金币） ----------------
   每只怪兽每个技能可强化到 Lv.3。每级：攻击威力 +20%，命中 +3%（捕获技：捕获加成 +4）。
   强化记录在 m.skillLv[技能名]，随存档保存。 */
const SKILL_MAX = 3;
function skillLv(m, moveName) {
  return (m && m.skillLv && m.skillLv[moveName]) ? clamp(m.skillLv[moveName] | 0, 1, SKILL_MAX) : 1;
}
function skillUpCost(lv) { return 40 + lv * 40; } // 1→2: 80, 2→3: 120 金币
// 返回强化后的技能副本（不改动原数据）
function boostedMove(m, mv) {
  const lv = skillLv(m, mv.name);
  if (lv <= 1) return mv;
  const out = Object.assign({}, mv);
  if (mv.power > 0) out.power = Math.round(mv.power * (1 + 0.2 * (lv - 1)));
  if (mv.acc) out.acc = Math.min(0.99, mv.acc + 0.03 * (lv - 1));
  if (mv.type === 'psychic' && mv.capture) out.capture = mv.capture + 4 * (lv - 1);
  return out;
}
function upgradeSkill(uid, moveName) {
  const m = state.collection.find((x) => x.uid === uid);
  if (!m) return false;
  const base = SPECIES_MAP[m.species].moves.find((x) => x.name === moveName) || (m.evoMoves || []).find((x) => x.name === moveName);
  if (!base) return false;
  const lv = skillLv(m, moveName);
  if (lv >= SKILL_MAX) { toast(moveName + ' 已达最高强化等级'); return false; }
  const cost = skillUpCost(lv);
  if (state.coins < cost) { toast('金币不足（需要 ' + cost + '，当前 ' + state.coins + '）'); return false; }
  state.coins -= cost;
  if (!m.skillLv) m.skillLv = {};
  m.skillLv[moveName] = lv + 1;
  sfx('levelup'); checkAchievements(); saveState(); renderHud();
  toast('『' + moveName + '』强化到 Lv.' + (lv + 1) + '！');
  return true;
}

function renderDexSheet() {
  const html = '<div class="dex-grid">' + SPECIES.map((sp) => {
    const caught = state.dex.includes(sp.id);
    const seen = state.seen[sp.id] || caught;
    if (!caught) {
      return '<div class="dex-card locked"><canvas data-sp="' + sp.id + '" width="180" height="180"></canvas>'
        + '<div class="dname">' + (seen ? sp.name : '？？？') + '</div>'
        + '<div class="pill ' + sp.dim + '">' + DIMS[sp.dim].name + '</div>'
        + '<div class="ddesc">' + (seen ? '遭遇过，尚未捕获。' : '未发现的灵体。') + '</div></div>';
    }
    return '<div class="dex-card"><canvas data-sp="' + sp.id + '" width="180" height="180"></canvas>'
      + '<div class="dname">' + sp.name + '</div>'
      + '<div class="pill ' + sp.dim + '">' + DIMS[sp.dim].name + '属性</div>'
      + '<div class="ddesc">' + sp.desc + '</div>'
      + '<div class="drate">基础捕获率 ' + Math.round(sp.catch * 100) + '% · 稀有度 ' + '★'.repeat(sp.rarity) + '</div></div>';
  }).join('') + '</div>';
  openSheet('图鉴', '<div class="card" style="margin-bottom:10px"><b>属性克制</b><p class="muted" style="margin:6px 0 0;line-height:1.55">光克制暗，暗克制光（伤害 ×1.5）；同属性伤害 ×0.75。战斗中「捕获网」可束缚敌人并提高捕获率，再投掷诱饵。</p></div>' + html);
  document.querySelectorAll('#sheetBody canvas').forEach((c) => drawMonsterOnCanvas(c, c.dataset.sp));
}

/* ---------------- 训练师手册（攻略） ---------------- */
const GUIDE_TIPS = [
  { k: '属性', t: '光克暗，暗克光：伤害 ×1.5；同属性 ×0.75。首领属性固定，带克制它的怪兽上场。' },
  { k: '束缚', t: '每只怪兽第 3 个技能是捕光网/影网，命中后敌方 2 回合无法行动——白给两回合输出或投饵。' },
  { k: '捕获', t: '先把敌人血量压到 1/3 以下，再投属性诱饵（+14 捕获率，首领无效）；失败会吃一次敌方回合，尽量在束缚回合里投。' },
  { k: '换兽', t: '战斗中可随时换兽（会吃一次敌方行动）。残血就换，别让一只硬扛到死。' },
  { k: '全灭', t: '队伍全灭不会丢进度：全队自动回满，不扣金币。首领打不过可以反复消耗。' },
  { k: '能量', t: '开局只有 2 点能量，每行动一次 +1。耗 2 的大招先攒一回合再放，别空转。' },
  { k: '练级', t: '训练师升级会全队回满并送 2 诱饵 + 1 凝胶；多打野生怪升级比硬磕首领效率高。' },
  { k: '补给', t: '每区有 5 个可拾取物：光尘结晶（水晶 +2）和补给箱（诱饵 +2），进新区域先绕着捡。' },
  { k: '凝胶', t: '急救凝胶回复约 45% HP，别等到丝血才用。' },
  { k: '事件点', t: '每区有 2 个事件点（发光的 NPC 或石碑）：走近后点「探索」即可触发。NPC 对战奖励丰厚，石碑会给光尘记载与水晶。' },
  { k: '回廊', t: '通关 B-03 后开放「光渊回廊」：无尽层数、每周一刷新。每过一层拿金币，可继续或离开；本周最佳达到 5 / 10 / 15 层可在任务面板领周常奖励。' }
  ,{ k: '存档点', t: '每场战斗开打前自动存一次档，战斗结束后自动清除。打输了或误投了诱饵？在战斗里点「撤退」回安全区，或在设置里点「回到战斗前」撤销这一战的花费与捕获。' }
];
function renderGuideSheet() {
  const z = zone(), bossSp = SPECIES_MAP[z.boss.id];
  const counterDim = bossSp.dim === 'light' ? 'dark' : 'light';
  const counterName = DIMS[counterDim].name;
  const recLv = [2, 4, 6][state.zoneIdx] || 2;
  const zoneCard = '<div class="card guide-now"><div class="row"><b>当前：' + z.id + ' · ' + z.name + '</b>'
    + '<span class="pill ' + counterDim + '">推荐 ' + counterName + '属性</span></div>'
    + '<p class="muted" style="margin:8px 0 0;line-height:1.6">首领「' + z.boss.name + '」是 <b>' + DIMS[bossSp.dim].name + '属性</b>（Lv.' + z.boss.lv
    + '），用 <b>' + counterName + '属性</b>怪兽打它伤害 ×1.5。推荐等级 Lv.' + recLv + ' 以上，先束缚再输出。</p>'
    + '<p class="muted" style="margin:6px 0 0">本区野生：' + z.species.map(([id]) => SPECIES_MAP[id].name + '（' + DIMS[SPECIES_MAP[id].dim].name + '）').join('、') + '</p>'
    + (zoneEvents(z).length ? '<p class="muted" style="margin:6px 0 0">事件点：' + zoneEvents(z).map((e) => (eventDone(e.id) ? '✓ ' : '') + (e.type === 'npc' ? '⚔ ' : '▣ ') + e.name).join(' · ') + '</p>' : '') + '</div>';
  const tips = GUIDE_TIPS.map((g) => '<div class="card"><div class="row"><b>' + g.k + '</b></div>'
    + '<p class="muted" style="margin:6px 0 0;line-height:1.6">' + g.t + '</p></div>').join('');
  const startCard = '<div class="card guide-start"><div class="row"><b>30 秒上手</b><span class="pill cyan">新手先看这里</span></div>'
    + '<ol class="guide-steps"><li><b>探索</b>：点画面空白处 / 按「探索」（空格），或走到发光物件旁拾取补给。</li>'
    + '<li><b>战斗</b>：先点「捕光网 / 影网」束缚敌人 2 回合 → 攻击压低血量 → 点「道具」投属性诱饵捕获。</li>'
    + '<li><b>成长</b>：光克暗、暗克光（×1.5）。探索满 ' + EXPLORE_NEED + ' 次遇首领；打不过就换克制属性、练级、进化。</li></ol></div>';
  openSheet('训练师手册', startCard + zoneCard + tips);
}

function renderZoneSheet() {
  const html = ZONES.map((z, i) => {
    const unlocked = i <= state.zoneIdx || (i > 0 && state.bosses.includes(ZONES[i - 1].id));
    const locked = !unlocked;
    const cleared = state.bosses.includes(z.id);
    const cur = i === state.zoneIdx;
    return '<div class="card" style="' + (locked ? 'opacity:.55' : '') + '">'
      + '<div class="row"><b>' + z.id + ' · ' + z.name + '</b>'
      + '<span class="pill ' + (cleared ? 'cyan' : 'light') + '">' + (locked ? '未解锁' : cleared ? '已通关' : cur ? '当前' : '可前往') + '</span></div>'
      + '<p class="muted" style="margin:6px 0 10px;line-height:1.55">' + z.desc + '</p>'
      + (zoneEvents(z).length ? '<div class="muted" style="margin:0 0 8px;font-size:12px">事件点：' + zoneEvents(z).map((e) => (e.type === 'npc' ? '⚔ ' : '▣ ') + e.name + (eventDone(e.id) ? '（已完成）' : '')).join(' · ') + '</div>' : '')
      + '<button class="btn ' + (cur || locked ? '' : 'primary') + '" data-zone="' + i + '" ' + (cur || locked ? 'disabled' : '') + '>' + (locked ? '击败上一层首领后解锁' : cur ? '正在探索' : '前往探索') + '</button></div>';
  }).join('');
  openSheet('区域', '<p class="muted" style="margin:0 0 10px;line-height:1.6">每击败一层首领，就会解锁更深一层地下城。探索进度满 ' + EXPLORE_NEED + ' 后会遭遇本层首领。</p>' + html);
  document.querySelectorAll('#sheetBody [data-zone]').forEach((b) => {
    b.onclick = () => {
      const i = parseInt(b.dataset.zone, 10);
      const unlocked = i <= state.zoneIdx || (i > 0 && state.bosses.includes(ZONES[i - 1].id));
      if (!unlocked) return;
      state.zoneIdx = i; state.explored = 0; saveState(); buildStructures(); renderHud(); closeSheet();
      toast('来到 ' + ZONES[i].id + ' · ' + ZONES[i].name);
      if (ZONES[i].id === 'B-04' && !state.storySeen.includes('b4')) setTimeout(() => showStory(STORY_B4), 250);
      stageFx.pulse();
    };
  });
}

function renderAchievementsSheet() {
  if (!Array.isArray(state.achievements)) state.achievements = [];
  const cards = ACHIEVEMENTS.map((a) => {
    const got = state.achievements.includes(a.id);
    return '<div class="card" style="' + (got ? '' : 'opacity:.62') + '"><div class="row"><b>' + (got ? '✓ ' : '') + a.name + '</b>'
      + '<span class="pill ' + (got ? 'cyan' : '') + '">' + (got ? '已达成' : '未达成') + '</span></div>'
      + '<p class="muted" style="margin:6px 0 0;line-height:1.55">' + a.desc + ' · 奖励 ' + a.reward + ' 金币</p></div>';
  }).join('');
  const done = state.achievements.length, total = ACHIEVEMENTS.length;
  openSheet('成就', '<div class="card"><div class="row"><b>光渊成就</b><span class="pill light">' + done + ' / ' + total + '</span></div>'
    + '<p class="muted" style="margin:6px 0 0;line-height:1.55">完成成就自动发放金币奖励，无需领取。' + (done === total ? '全部达成，你是真正的渊行者。' : '继续探索地下城来解锁更多成就吧。') + '</p></div>' + cards);
}

function exportSaveText() {
  try { return SAVE_CODE_PREFIX + btoa(unescape(encodeURIComponent(JSON.stringify(state)))); }
  catch (e) { return ''; }
}

/* ---------------- PWA：离线缓存与安装 ---------------- */
const PWA = (() => {
  let reg = null;
  let installEvt = null;
  let installed = false;
  let lastErr = '';
  const supported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const secure = typeof location !== 'undefined' && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '[::1]');

  function init() {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
    window.addEventListener('appinstalled', () => { installed = true; installEvt = null; toast('已安装到桌面'); });
    window.addEventListener('online', () => toast('网络已恢复'));
    window.addEventListener('offline', () => toast('已离线 · 仍可继续游玩'));
    // 调试：地址带 ?nosw=1 时不注册 Service Worker（本地改代码后避免读到旧缓存）
    if (typeof location !== 'undefined' && /[?&]nosw=1/.test(location.search)) return;
    if (!supported || !secure) return;
    const start = () => {
      navigator.serviceWorker.register('./sw.js').then((r) => {
        reg = r;
        r.addEventListener('updatefound', () => {
          const w = r.installing;
          if (!w) return;
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) toast('新版本已缓存，下次打开生效');
          });
        });
      }).catch((e) => { lastErr = String((e && e.message) || e); });
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
  }

  async function status() {
    const out = {
      supported: supported, secure: secure, controlled: false, cached: 0,
      installable: !!installEvt,
      installed: installed || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches),
      error: lastErr
    };
    try {
      if (supported && navigator.serviceWorker.controller) out.controlled = true;
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        for (const k of keys) {
          if (k.indexOf('guangyuan3088') !== 0) continue;
          const c = await caches.open(k);
          const reqs = await c.keys();
          out.cached = Math.max(out.cached, reqs.length);
        }
      }
    } catch (e) { /* 状态显示失败不影响游玩 */ }
    return out;
  }

  async function promptInstall() {
    if (!installEvt) return false;
    try {
      installEvt.prompt();
      const ch = await installEvt.userChoice;
      if (ch && ch.outcome === 'accepted') { installed = true; installEvt = null; return true; }
    } catch (e) { /* ignore */ }
    installEvt = null;
    return false;
  }

  async function refresh() {
    try {
      if (reg) {
        await reg.update();
        try { await Promise.all(['./index.html', './styles.css', './game.js', './diorama3d.js'].map((u) => fetch(u, { cache: 'no-store' }).catch(() => null))); } catch (e) {}
        return true;
      }
      if (supported && secure) { reg = await navigator.serviceWorker.register('./sw.js'); return true; }
    } catch (e) { lastErr = String((e && e.message) || e); }
    return false;
  }

  return { init: init, status: status, promptInstall: promptInstall, refresh: refresh };
})();

// 低配流畅模式：把开关同步到 3D 渲染层（diorama3d.js 的 setQuality），没有 3D 时只记状态
function applyLowPerfSetting() {
  try { if (window.__GY3D && typeof window.__GY3D.setQuality === 'function') window.__GY3D.setQuality(state && state.lowPerf ? 'low' : 'high'); } catch (e) {}
  try { document.documentElement.classList.toggle('low-perf', !!(state && state.lowPerf)); } catch (e) {}
}

function renderSettingsSheet() {
  const au = state.audio || { sound: true, sfxVol: 0.6, musicVol: 0.22 };
  const pct = (v) => Math.round(v * 100);
  openSheet('设置',
    '<div class="card"><div class="row"><b>音频</b><span class="pill ' + (au.sound ? 'cyan' : '') + '" id="audioState">' + (au.sound ? '已开启' : '已静音') + '</span></div>'
    + '<p class="muted" style="margin:6px 0 10px">音效由浏览器即时合成（WebAudio），不加载任何音频文件。设置会自动保存。</p>'
    + '<div class="btn-row"><button class="btn ' + (au.sound ? 'primary' : '') + '" id="soundToggle">' + (au.sound ? '🔊 静音' : '🔇 开启声音') + '</button></div>'
    + '<div class="audio-row"><label for="sfxVol">音效音量</label><input type="range" id="sfxVol" min="0" max="100" value="' + pct(au.sfxVol) + '" aria-label="音效音量"><span id="sfxVolText">' + pct(au.sfxVol) + '%</span></div>'
    + '<div class="audio-row"><label for="musicVol">背景音量</label><input type="range" id="musicVol" min="0" max="100" value="' + pct(au.musicVol) + '" aria-label="背景音量"><span id="musicVolText">' + pct(au.musicVol) + '%</span></div>'
    + '</div>'
    + '<div class="card"><b>存档</b><div class="muted" style="margin-top:6px">进度保存在本机浏览器 localStorage。可导出存档码换个设备继续玩；重置将清空所有怪兽与进度。</div>'
    + '<div class="btn-row"><button class="btn primary" id="exportBtn">导出存档</button><button class="btn" id="importBtn">导入存档</button><button class="btn" id="resetBtn">重置存档</button></div>'
    + '</div>'
    + '<div class="card"><div class="row"><b>离线与安装</b><span class="pill" id="pwaState">检测中…</span></div>'
    + '<p class="muted" style="margin:6px 0 10px;line-height:1.6">首次打开后，游戏会把全部文件缓存到本机：断网也能继续探索、战斗和培养。安装到主屏幕后可像 App 一样全屏打开。</p>'
    + '<div class="btn-row"><button class="btn primary" id="pwaInstall" style="display:none">安装到桌面</button><button class="btn" id="pwaRefresh">立即缓存 / 检查更新</button></div>'
    + '<p class="muted" id="pwaHint" style="margin:8px 0 0;line-height:1.6"></p>'
    + '</div>');
  const syncAudioUI = () => {
    $('#audioState').textContent = au.sound ? '已开启' : '已静音';
    $('#audioState').className = 'pill ' + (au.sound ? 'cyan' : '');
    $('#soundToggle').textContent = au.sound ? '🔊 静音' : '🔇 开启声音';
    $('#soundToggle').className = 'btn ' + (au.sound ? 'primary' : '');
  };
  $('#soundToggle').onclick = () => {
    au.sound = !au.sound;
    state.audio = au; saveState();
    AudioFX.unlock(); AudioFX.sync();
    syncAudioUI();
    if (au.sound) sfx('click');
    toast(au.sound ? '声音已开启' : '已静音');
  };
  $('#sfxVol').oninput = (e) => { au.sfxVol = clamp(parseInt(e.target.value, 10) / 100 || 0, 0, 1); state.audio = au; saveState(); $('#sfxVolText').textContent = pct(au.sfxVol) + '%'; AudioFX.sync(); };
  $('#musicVol').oninput = (e) => { au.musicVol = clamp(parseInt(e.target.value, 10) / 100 || 0, 0, 1); state.audio = au; saveState(); $('#musicVolText').textContent = pct(au.musicVol) + '%'; AudioFX.sync(); };
  $('#resetBtn').onclick = () => {
    openSheet('确认重置', '<div class="card"><b>确定清空存档？</b><div class="muted" style="margin-top:6px">所有捕获与进度都会丢失，无法恢复。</div></div>'
      + '<div class="btn-row"><button class="btn" id="resetNo">取消</button><button class="btn primary" id="resetYes">确认重置</button></div>');
    $('#resetNo').onclick = closeSheet;
    $('#resetYes').onclick = () => { localStorage.removeItem(SAVE_KEY); location.reload(); };
  };
  $('#exportBtn').onclick = () => {
    const code = exportSaveText();
      openSheet('导出存档', '<div class="card"><b>存档码</b><div class="muted" style="margin-top:6px">复制这串字符，粘贴到另一个设备的「导入存档」即可继续。</div>'
      + '<textarea id="saveCode" readonly style="width:100%;height:120px;margin-top:8px;background:#14111c;color:#e9e4d6;border:1px solid #c9a45c55;border-radius:6px;padding:8px;font-size:12px;word-break:break-all"></textarea>'
      + '<div class="muted" id="saveSize" style="margin-top:6px"></div>'
      + '<div class="btn-row"><button class="btn primary" id="copySave">复制</button><button class="btn" id="closeExport">关闭</button></div></div>');
    const ta = $('#saveCode'); ta.value = code;
    const sz = $('#saveSize'); if (sz) sz.textContent = '已生成 · ' + code.length + ' 字符（适合粘贴到微信 / 备忘录保存）';
    $('#copySave').onclick = () => { ta.select(); try { document.execCommand('copy'); toast('已复制到剪贴板'); } catch (e) { toast('请手动复制'); } };
    $('#closeExport').onclick = () => renderSettingsSheet();
  };
  $('#importBtn').onclick = () => {
    openSheet('导入存档', '<div class="card"><b>粘贴存档码</b><div class="muted" style="margin-top:6px">导入会覆盖当前进度，请先导出备份。支持本作新旧两种存档码。</div>'
      + '<textarea id="saveIn" style="width:100%;height:120px;margin-top:8px;background:#14111c;color:#e9e4d6;border:1px solid #c9a45c55;border-radius:6px;padding:8px;font-size:12px" placeholder="粘贴存档码（以 GY3088: 开头，或旧版纯字母数字串）…"></textarea>'
      + '<div class="muted" id="saveInInfo" style="margin-top:6px;min-height:18px"></div>'
      + '<div class="btn-row"><button class="btn primary" id="doImport">导入并读取</button><button class="btn" id="closeImport">取消</button></div></div>');
    $('#closeImport').onclick = () => renderSettingsSheet();
    const refreshIn = () => {
      const v = ($('#saveIn').value || '').trim();
      const info = $('#saveInInfo'); if (!info) return;
      if (!v) { info.textContent = ''; info.style.color = ''; return; }
      const obj = parseSaveText(v);
      if (obj) {
        const cur = obj.collection.find((m) => m.uid === obj.activeUid) || obj.collection[0];
        const sp = SPECIES_MAP[cur.species] || { name: '?' };
        info.textContent = '检测到存档：训练师 Lv.' + obj.trainerLv + ' · 队伍 ' + obj.collection.length + ' 只 · 出战 ' + sp.name + (obj.zoneIdx ? ' · ' + ZONES[obj.zoneIdx].id : '');
        info.style.color = 'var(--g-gold2)';
      } else { info.textContent = '还无法识别——请粘贴完整存档码。'; info.style.color = '#e08a7a'; }
    };
    $('#saveIn').addEventListener('input', refreshIn);
    $('#doImport').onclick = () => {
      if (!parseSaveText($('#saveIn').value)) { toast('存档码无效，请检查是否粘贴完整'); $('#saveInInfo').style.color = '#e08a7a'; $('#saveInInfo').textContent = '存档码无效，未覆盖当前存档。'; return; }
      const ok = importSaveText($('#saveIn').value);
      if (!ok) toast('存档码无效，请检查是否粘贴完整');
    };
  };
  // 体验卡片（阶段 17）：低配流畅模式 + 新手教学回看；插在「存档」卡片之后
  let expCard = document.getElementById('expCard');
  if (!expCard) { expCard = document.createElement('div'); expCard.id = 'expCard'; }
  expCard.className = 'card';
  expCard.innerHTML = '<div class="row"><b>低配流畅模式</b><span class="pill ' + (state.lowPerf ? 'cyan' : '') + '" id="lowPerfState">' + (state.lowPerf ? '已开启' : '关闭') + '</span></div>'
    + '<p class="muted" style="margin:6px 0 10px;line-height:1.6">关闭 3D 阴影、降低渲染分辨率；低端机自动开启，也可手动强制开启。</p>'
    + '<div class="btn-row" style="flex-wrap:wrap"><button class="btn ' + (state.lowPerf ? 'primary' : '') + '" id="lowPerfToggle">' + (state.lowPerf ? '关闭低配模式' : '开启低配模式') + '</button>'
    + '<button class="btn" id="tutReplay">回看新手教学</button></div>';
  (() => {
    const body0 = $('#sheetBody');
    const cards0 = body0.querySelectorAll('.card');
    const anchor0 = cards0[1] || cards0[cards0.length - 1];
    if (anchor0 && anchor0.parentNode) anchor0.parentNode.insertBefore(expCard, anchor0.nextSibling); else body0.appendChild(expCard);
    $('#lowPerfToggle').onclick = () => {
      state.lowPerf = !state.lowPerf; saveState();
      applyLowPerfSetting();
      renderSettingsSheet();
      toast(state.lowPerf ? '已开启低配流畅模式' : '已关闭低配流畅模式');
    };
    $('#tutReplay').onclick = () => showFirstBattleGuide();
  })();
  // 战斗前自动存档点卡片：插在「存档」卡片之后
  (() => {
    const cp = checkpointInfo();
    const holder = document.createElement('div');
    holder.innerHTML = '<div class="card"><div class="row"><b>战斗前自动存档点</b>'
      + '<span class="pill ' + (cp ? 'cyan' : '') + '" id="cpState">' + (cp ? '就绪' : '无') + '</span></div>'
      + '<p class="muted" style="margin:6px 0 10px;line-height:1.6">'
      + (cp
        ? '最近存档：' + cp.label + ' · ' + cp.when + ' · ' + cp.zone + ' · 金币 ' + cp.coins + ' · 水晶 ' + cp.crystals + ' · 队伍 ' + cp.monsters + ' 只'
        : '尚未遇敌。下一场战斗（野外 / 首领 / 剧情 / 每日 / 回廊）开战前会自动存档一次；战斗结束（无论胜负）后存档点自动清除。')
      + '</p>'
      + '<p class="muted" style="margin:0 0 10px;line-height:1.6">战斗中点「撤退」只退回安全区并回满血，不消耗存档点；点「回到战斗前」可撤销这一战里花掉的金币/道具与捕获，回到开战前那一刻。</p>'
      + '<div class="btn-row" style="flex-wrap:wrap">'
      + '<button class="btn primary" id="cpRestore" ' + (cp ? '' : 'disabled') + '>回到战斗前</button>'
      + '<button class="btn" id="cpToggle">' + (state.autoCheckpoint === false ? '自动存档点：关' : '自动存档点：开') + '</button>'
      + '</div></div>';
    const card = holder.firstChild;
    const body = $('#sheetBody');
    // 找第二个 card（存档卡）之后插入
    const cards = body.querySelectorAll('.card');
    const anchor = document.getElementById('expCard') || cards[1] || cards[cards.length - 1];
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(card, anchor.nextSibling);
    else body.appendChild(card);
    const cpRestore = $('#cpRestore');
    if (cpRestore) cpRestore.onclick = () => {
      const info = checkpointInfo();
      if (!info) { toast('没有可用的存档点'); return; }
      openSheet('回到战斗前？', '<div class="card"><b>' + info.label + '（' + info.when + '）</b>'
        + '<p class="muted" style="margin:8px 0 0;line-height:1.7">将把进度还原到 ' + info.when + ' 的状态：金币 ' + info.coins + ' · 水晶 ' + info.crystals + ' · 训练师 Lv.' + info.trainerLv + ' · 队伍 ' + info.monsters + ' 只。<br>这一战里获得或消耗的货币、道具、捕获、升级、成就与每日/回廊进度都会一并作废。</p></div>'
        + '<div class="btn-row"><button class="btn" id="cpNo">取消</button><button class="btn primary" id="cpYes">确认回到战斗前</button></div>');
      $('#cpNo').onclick = () => renderSettingsSheet();
      $('#cpYes').onclick = () => {
        const ok = restoreCheckpoint();
        if (ok) { closeSheet(); toast('已回到战斗前 · 金币 ' + (state.coins | 0), 2200); }
      };
    };
    const cpToggle = $('#cpToggle');
    if (cpToggle) cpToggle.onclick = () => {
      state.autoCheckpoint = state.autoCheckpoint === false;
      saveState();
      renderSettingsSheet();
      toast(state.autoCheckpoint ? '已开启战斗前自动存档点' : '已关闭战斗前自动存档点');
    };
  })();
  const paintPwa = () => {
    PWA.status().then((st) => {
      const el = $('#pwaState'); if (!el) return;
      let label = '缓存准备中…', cls = 'pill';
      if (!st.supported) label = '不支持离线缓存';
      else if (!st.secure) label = '需要 HTTPS 或 localhost';
      else if (st.cached > 0) { label = (st.controlled ? '离线就绪 · ' : '已缓存 ') + st.cached + ' 项'; cls = 'pill cyan'; }
      if (st.installed) label += ' · 已安装';
      el.textContent = label; el.className = cls;
      const ib = $('#pwaInstall'); if (ib) ib.style.display = (st.installable && !st.installed) ? '' : 'none';
      const hint = $('#pwaHint');
      if (hint) {
        let h = '';
        if (!st.secure) h = '提示：离线缓存与安装需要 https:// 或 localhost 环境（GitHub Pages 线上版已满足）。';
        else if (st.installed) h = '已安装到桌面：可以从主屏幕图标直接全屏打开，断网也能玩。';
        else if (st.installable) h = '点「安装到桌面」把游戏装到主屏幕；iPhone 可在 Safari 点「分享 → 添加到主屏幕」。';
        else h = 'iPhone / iPad：Safari 底部「分享」→「添加到主屏幕」；安卓 Chrome：右上角菜单 →「安装应用」或「添加到主屏幕」。';
        if (st.error) h += '（缓存错误：' + st.error + '）';
        hint.textContent = h;
      }
    });
  };
  paintPwa();
  $('#pwaInstall').onclick = async () => {
    const ok = await PWA.promptInstall();
    if (ok) { toast('已安装到桌面'); paintPwa(); }
    else toast('当前浏览器未提供安装入口，请用浏览器菜单「添加到主屏幕」');
  };
  $('#pwaRefresh').onclick = async () => {
    toast('正在检查更新…');
    const ok = await PWA.refresh();
    toast(ok ? '已检查更新，缓存保持最新' : '当前环境不支持离线缓存');
    paintPwa();
  };
}

/* ---------------- 野外探索 ---------------- */
function exploreStep() {
  if (battleState.active) return;
  // 附近有未完成的事件点（地图上靠近 / 点击「探索」）：优先触发事件，不消耗探索次数
  const nearEv = nearbyEvent();
  if (nearEv && triggerEvent(nearEv.id)) {
    if (window.__GY3D && window.__GY3D.pulseZoneFlash) window.__GY3D.pulseZoneFlash();
    return;
  }
  state.explored++;
  sfx('explore');
  trainerReaction('strike');
  if (window.__GY3D && window.__GY3D.pulseZoneFlash) window.__GY3D.pulseZoneFlash();
  stageFx.pulse();
  const roll = Math.random();
  if (roll < 0.80) {
    startWild();
  } else if (roll < 0.91) {
    const n = 1 + rand(2);
    state.baits += n;
    saveState(); renderHud();
    toast('在废墟里搜到 ' + n + ' 个诱饵');
  } else if (roll < 0.96) {
    state.potions += 1;
    saveState(); renderHud();
    toast('发现一个急救凝胶');
  } else {
    toast('这一带很安静……只有管线低鸣');
  }
}

function rollSpecies(z) {
  let r = Math.random(), acc = 0;
  for (const [id, w] of z.species) { acc += w; if (r < acc) return id; }
  return z.species[0][0];
}

function startWild() {
  const z = zone();
  if (state.explored >= EXPLORE_NEED && !state.bosses.includes(z.id)) {
    const b = z.boss;
    const en = newInstance(b.id, b.lv, true);
    en.name = b.name;
    en.maxHp = Math.round(en.maxHp * b.hpMul); en.hp = en.maxHp;
    en.atk = Math.round(en.atk * b.atkMul);
    enterBattle(en, true);
    return;
  }
  const sp = rollSpecies(z);
  const lv = state.zoneIdx >= 3
    ? clamp(10 + Math.floor(Math.random() * 4), 10, 14)
    : clamp(1 + Math.floor(state.zoneIdx * 2 + (z.req === 0 ? 0 : 1) + Math.random() * 2.2), 1, 12);
  const en = newInstance(sp, lv, false);
  enterBattle(en, false);
}

/* ---------------- 战斗核心 ---------------- */
let battleState = { active: false };
/* ---------------- 能量 / 蓄力规则（阶段 22） ----------------
   每回合能量 +2，上限 EP_CAP；大招（耗 2）不再需要攒两回合，但每回合只能做一件事，
   所以「放大招」还是「攒一回合蓄力」成了真正的取舍。
   蓄力：本回合不攻击，下回合攻击技能伤害 ×CHARGE_MULT（无论命中与否都消耗）。 */
const EP_CAP = 4;
const EP_PER_TURN = 1;
const CHARGE_MULT = 2;

function statStage(mon, stat) {
  const d = mon.stages && mon.stages[stat] ? mon.stages[stat] : 0;
  return d >= 0 ? (2 + 0.3333 * d) : 2 / (2 - 0.3333 * d);
}
function isAttackMove(m) { return !!m && (m.type === 'light' || m.type === 'dark') && (m.power || 0) > 0; }
function calcDamage(att, def, move) {
  const stab = att.species === move.dim || (move.type === att.dim) ? 1.25 : 1;
  const eff = (move.type === 'light' && def.dim === 'dark') || (move.type === 'dark' && def.dim === 'light') ? 1.5
    : (move.type === 'light' || move.type === 'dark') && move.type === def.dim ? 0.75 : 1;
  const base = (move.power * ((att.atk + eqBonus(att, 'weapon')) * statStage(att, 'atk')) / Math.max(1, (def.def + eqBonus(def, 'armor')) * statStage(def, 'def')) / 50) * 2.2 * 10 / 2;
  const tAtt = att.trait === 'atk' ? 1.08 : 1;
  const tDef = def.trait === 'def' ? 0.92 : 1;
  const charged = att.charged ? CHARGE_MULT : 1;
  const dmg = Math.max(1, Math.round((base + 5) * (0.9 + Math.random() * 0.2) * stab * eff * tAtt * tDef * charged));
  return { dmg, eff, charged: charged > 1 };
}
const effSpd = (m) => Math.round(((m && m.spd ? m.spd : 0) + eqBonus(m, 'boots')) * (m && m.trait === 'spd' ? 1.1 : 1));

function enterBattle(enemy, isBoss) {
  // 开战前自动存档点（同一场连战只存一次；不把「已战斗」状态写进快照）
  if (!checkpointArmed) {
    checkpointArmed = true;
    const label = enemy && enemy.corridor ? '回廊第 ' + (enemy.corridorFloor || 1) + ' 层前'
      : enemy && enemy.daily ? '每日试炼前'
      : enemy && enemy.eventId ? '剧情战前'
      : isBoss ? '首领战前' : '野外遇敌前';
    if (!saveCheckpoint(label)) checkpointArmed = false; // 关闭自动存档点时保持未武装
  }
  const ally = activeMon();
  battleState = {
    active: true, enemy, ally, isBoss, round: 1, busy: false,
    capture: 0, bind: 0, status: { enemy: null }, ep: 2 + Math.floor(state.zoneIdx / 2) + state.trainerLv + (ally && ally.trait === 'ep' ? 2 : 0),
    enemyUsedUtility: false, swappedThisTurn: false, eventId: enemy.eventId || null
  };
  enemy.dim = SPECIES_MAP[enemy.species].dim;
  ally.dim = SPECIES_MAP[ally.species].dim;
  ally.stages = { atk: 0, def: 0, spd: 0 };
  enemy.stages = { atk: 0, def: 0, spd: 0 };
  ally.charged = false; enemy.charged = false;
  enemy.hp = Math.min(enemy.hp, enemy.maxHp);
  state.seen[enemy.species] = true;
  if (isBoss) state.seen[enemy.species] = true;
  saveState();
  $('#battle').classList.remove('hidden');
  document.getElementById('app').classList.add('is-battle');
  closePanels();
  renderBattleAll();
  stageFx.spawn();
  const isEvent = !!battleState.eventId;
  if (isBoss) { stageFx.beam(); sfx(isEvent ? 'encounter' : 'boss'); } else { sfx('encounter'); }
  if (window.__GY3D && window.__GY3D.setBattle) window.__GY3D.setBattle({ active: true, enemy, ally, isBoss });
  setLog(isEvent
    ? findEvent(battleState.eventId).ev.name + ' 的前锋 ' + enemy.name + ' 登场！'
    : isBoss
      ? '⚠ ' + enemy.name + ' 苏醒了！'
      : '野生的 ' + SPECIES_MAP[enemy.species].name + ' 出现了！'
        + (enemy.shiny ? ' <span style="color:#ffd76a">✨ 异色个体！</span>' : '')
        + (enemy.trait && TRAIT_MAP[enemy.trait] ? '（天赋：' + TRAIT_MAP[enemy.trait].name + '）' : ''));
  // 首次进入战斗：弹出一次 3 步战斗教学（① 束缚 ② 压血 ③ 投饵捕获），每步一行要点
  if (!isBoss && !state.tutorialSeen.includes('firstBattle')) {
    state.tutorialSeen.push('firstBattle');
    saveState();
    showFirstBattleGuide();
  }
  maybeAuto(1100);
}

// 新手：首战 3 步教学（战斗中可以打开关闭，关掉后不再自动弹）
function showFirstBattleGuide() {
  openSheet('第一次战斗 · 三步上手',
    '<div class="card tut-card"><div class="tut-row"><span class="tut-n">1</span><div><b>先束缚</b><span class="muted">点技能「捕光网 / 影网」，让敌人 2 回合无法行动，也更难逃跑。</span></div></div>'
    + '<div class="tut-row"><span class="tut-n">2</span><div><b>再压血</b><span class="muted">用攻击技能把它的 HP 压低——HP 越低，捕获越容易。</span></div></div>'
    + '<div class="tut-row"><span class="tut-n">3</span><div><b>投饵捕获</b><span class="muted">点「道具」→ 选属性诱饵投出，成功后它就会加入队伍。</span></div></div>'
    + '<div class="tut-tip">小提示：属性克制——光克暗、暗克光（伤害 ×1.5）。</div></div>'
    + '<div class="btn-row"><button class="btn primary" id="tutOk">开始战斗</button></div>');
  $('#tutOk').onclick = () => { closeSheet(); if (state) saveState(); };
}

// 教学/提示卡：用弹窗层（战斗中也能盖在最上层），记录在 tutorialSeen
function showTutorial(id, title, text) {
  openSheet(title, '<div class="card"><p class="muted" style="margin:0;line-height:1.7">' + text + '</p></div>'
    + '<div class="btn-row"><button class="btn primary" id="tutOk">知道了</button></div>');
  $('#tutOk').onclick = () => {
    closeSheet();
    if (!state.tutorialSeen.includes(id)) { state.tutorialSeen.push(id); saveState(); }
  };
}

function renderBattleAll() {
  const b = battleState;
  if (!b.active) return;
  const e = b.enemy, a = b.ally;
  const eSp = SPECIES_MAP[e.species], aSp = SPECIES_MAP[a.species];
  $('#btlRound').textContent = '第 ' + b.round + ' 回合';
  $('#btlField').textContent = e.corridor ? ('光渊回廊 · 第 ' + e.corridorFloor + ' 层') : (zone().id + ' · ' + zone().name);
  // 战斗提示条：首领战显示本区首领的克制属性；野生战显示当前敌人的属性与克制建议
  const guideTip = $('#btlTip');
  if (guideTip) {
    if (b.eventId) {
      const edim = eSp.dim, cdim = edim === 'light' ? 'dark' : 'light';
      guideTip.textContent = '训练师对战 · 不能被捕获，但奖励丰厚 → 用' + DIMS[cdim].name + '属性克制（×1.5）';
    } else if (b.enemy && b.enemy.daily) {
      const edim = eSp.dim, cdim = edim === 'light' ? 'dark' : 'light';
      guideTip.textContent = '裂隙试炼 · ' + DIMS[edim].name + '属性投影 → 用' + DIMS[cdim].name + '属性克制（×1.5）';
    } else if (b.enemy && b.enemy.corridor) {
      const edim = eSp.dim, cdim = edim === 'light' ? 'dark' : 'light';
      guideTip.textContent = '光渊回廊 第 ' + e.corridorFloor + ' 层 · ' + DIMS[edim].name + '属性投影 → 用' + DIMS[cdim].name + '属性克制（×1.5）';
    } else if (b.isBoss) {
      const bz = zone(), bsp = SPECIES_MAP[bz.boss.id];
      const cdim = bsp.dim === 'light' ? 'dark' : 'light';
      guideTip.textContent = '首领「' + bz.boss.name + '」是' + DIMS[bsp.dim].name + '属性 → 用' + DIMS[cdim].name + '属性克制（×1.5）';
    } else {
      const edim = eSp.dim, cdim = edim === 'light' ? 'dark' : 'light';
      guideTip.textContent = '敌人是' + DIMS[edim].name + '属性 → 用' + DIMS[cdim].name + '属性克制（×1.5），或先束缚再压血捕获';
    }
  }
  $('#eName').textContent = e.name || eSp.name;
  $('#eLv').textContent = 'Lv.' + e.level;
  $('#eTrait').textContent = DIMS[eSp.dim].name;
  $('#eTrait').className = 'trait-badge ' + eSp.dim;
  $('#aName').textContent = monName(a);
  $('#aLv').textContent = 'Lv.' + a.level;
  $('#aTrait').textContent = DIMS[aSp.dim].name;
  $('#aTrait').className = 'trait-badge ' + aSp.dim;
  $('#eHp').style.width = Math.max(0, e.hp / e.maxHp * 100) + '%';
  $('#aHp').style.width = Math.max(0, a.hp / a.maxHp * 100) + '%';
  $('#eHpText').textContent = e.hp + '/' + e.maxHp;
  const eNameEl = $('#eName');
  if (eNameEl) eNameEl.title = '击败' + (e.name || eSp.name) + '可获得经验与金币';
  $('#aHpText').textContent = a.hp + '/' + a.maxHp;
  if (e.isBoss || e.corridor) {
    $('#eCap').style.width = '0%';
    $('#eCapText').textContent = '不可捕获';
  } else {
    $('#eCap').style.width = clamp(Math.round(b.capture + (1 - e.hp / e.maxHp) * 55), 0, 100) + '%';
    $('#eCapText').textContent = '捕获率 ' + clamp(Math.round(stateTrainerBonus() * 100) + Math.round((1 - e.hp / e.maxHp) * 40 + b.capture), 1, 95) + '%';
  }
  $('#aExp').style.width = clamp(Math.round(a.xp / expForLevel(a.level) * 100), 0, 100) + '%';
  $('#aExpText').textContent = 'EXP ' + a.xp + '/' + expForLevel(a.level);
  const est = statusTags(e, false);
  $('#eStatus').innerHTML = est;
  const epEl = $('#aEnergy');
  if (epEl) epEl.textContent = '能量 ' + (b.ep|0) + '/' + EP_CAP + ' · 可战 ' + state.collection.filter((m) => m.hp > 0).length + ' 只';
  const chargeEl = $('#aCharge');
  if (chargeEl) chargeEl.style.display = a.charged ? '' : 'none';
  drawMonsterOnCanvas($('#enemySprite'), e.species, 'up', false, e.shiny === true);
  drawMonsterOnCanvas($('#allySprite'), a.species, 'left', evoStageOf(a), a.shiny === true);
  renderMovePanel();
}

function stateTrainerBonus() {
  return 0.24 + state.trainerLv * 0.02;
}

function currentCatchChance() {
  const b = battleState;
  if (!b.active || b.enemy.isBoss || b.enemy.corridor) return 0;
  const sp = SPECIES_MAP[b.enemy.species];
  return clamp(sp.catch * 100 * (1 + (1 - b.enemy.hp / b.enemy.maxHp) * 1.6) + b.capture + (state.trainerLv - 1) * 3 + (b.bind > 0 ? 10 : 0) + (b.ally && b.ally.trait === 'catch' ? 5 : 0), 1, 95);
}

function statusTags(mon, ally) {
  let html = '';
  if (mon.stages && mon.stages.atk < 0) html += '<span class="st atkdown">攻击↓' + (-mon.stages.atk) + '</span>';
  if (mon.stages && mon.stages.atk > 0) html += '<span class="st guard">攻击↑' + mon.stages.atk + '</span>';
  if (mon.stages && mon.stages.def > 0) html += '<span class="st guard">防御↑' + mon.stages.def + '</span>';
  if (mon.stages && mon.stages.def < 0) html += '<span class="st atkdown">防御↓' + (-mon.stages.def) + '</span>';
  if (battleState.status && !ally && battleState.status.enemy === 'bind') html += '<span class="st guard">束缚</span>';
  if (battleState.status && ally && battleState.status.bind > 0) html += '<span class="st guard">被束缚</span>';
  if (ally && battleState.ally && battleState.ally.charged) html += '<span class="st charge">⚡蓄力 · 下次攻击 ×' + CHARGE_MULT + '</span>';
  return html;
}

function renderMovePanel() {
  const b = battleState, a = b.ally;
  const sp = SPECIES_MAP[a.species];
  const btns = monMoves(a).map((m, i) => {
    const bm = boostedMove(a, m);
    const slv = skillLv(a, m.name);
    const typeName = TYPES[m.type] ? TYPES[m.type].name : '';
    const cls = m.type === 'light' || m.type === 'dark' ? m.type : (m.type === 'utility' || m.type === 'psychic' ? 'utility' : '');
    const power = bm.power > 0 ? '威力 ' + bm.power : (m.type === 'psychic' ? '束缚 · 捕获+' + (bm.capture || 15) : '变化');
    const mp = m.cost > 0 ? ' · 耗能 ' + m.cost : '';
    const stv = slv > 1 ? ' · <span class="sk-lv">强化 Lv.' + slv + '</span>' : '';
    const disabled = m.cost > b.ep ? ' disabled' : '';
    const charged = a.charged && isAttackMove(m) ? ' <span class="mcharge">⚡蓄力 ×' + CHARGE_MULT + '</span>' : '';
    return '<button class="move-btn ' + (m.type === 'utility' ? 'utility' : '') + (charged ? ' charged' : '') + '" data-move="' + i + '"' + disabled + '>'
      + '<div class="mrow"><span class="mname">' + m.name + '</span><span class="mtype ' + cls + '">' + typeName + '</span></div>'
      + '<span class="mpow">' + power + mp + stv + charged + '</span><span class="mdesc">' + m.desc + '</span></button>';
  }).join('');
  const chargeHint = a.charged
    ? '<div class="charge-hint on">⚡ 蓄力中：下一次攻击技能伤害 ×' + CHARGE_MULT + '（使用后消耗）</div>'
    : '<div class="charge-hint">能量每回合 +' + EP_PER_TURN + '（上限 ' + EP_CAP + '）· 可放弃本回合行动来「蓄力」，下回合攻击 ×' + CHARGE_MULT + '</div>';
  $('#moveGrid').innerHTML = chargeHint + btns
    + '<div class="btn-row"><button class="btn" id="openItems">道具</button><button class="btn" id="openSwap">换兽</button>'
    + '<button class="btn" id="chargeBtn"' + (a.charged ? ' disabled' : '') + '>⚡ 蓄力</button>'
    + '<button class="btn' + (state.autoBattle ? ' primary' : '') + '" id="autoBtn" title="自动战斗">⏵ 自动</button></div>';
  document.querySelectorAll('#moveGrid .move-btn').forEach((btn) => {
    btn.onclick = () => playerAction('move', parseInt(btn.dataset.move, 10));
  });
  const chargeBtn = $('#chargeBtn');
  if (chargeBtn) chargeBtn.onclick = () => playerAction('charge');
  $('#openItems').onclick = openItemPanel;
  $('#openSwap').onclick = openSwapPanel;
  $('#autoBtn').onclick = () => {
    state.autoBattle = !state.autoBattle;
    saveState();
    sfx('click');
    toast(state.autoBattle ? '自动战斗：开（随时可再点关闭）' : '自动战斗：关');
    renderMovePanel();
    if (state.autoBattle) maybeAuto(600);
  };
}

function openItemPanel() {
  $('#movePanel').classList.add('hidden');
  $('#itemPanel').classList.remove('hidden');
  const b = battleState, e = b.enemy;
  const canCatch = !e.isBoss && e.hp > 0;
  $('#itemGrid').innerHTML = 
    '<button class="item-btn" id="itemBait" ' + (state.baits <= 0 ? 'disabled' : '') + '>◈ 属性诱饵 <b>×' + state.baits + '</b></button>'
    + '<button class="item-btn" id="itemGel" ' + (state.potions <= 0 ? 'disabled' : '') + '>✚ 急救凝胶 <b>×' + state.potions + '</b></button>'
    + '<button class="item-btn" id="itemDrink" ' + ((state.drinks || 0) <= 0 ? 'disabled' : '') + '>⚡ 充能饮料 <b>×' + (state.drinks || 0) + '</b></button>';
  $('#itemBait').onclick = () => playerAction('bait');
  $('#itemGel').onclick = () => playerAction('heal');
  $('#itemDrink').onclick = () => playerAction('drink');
}
function openSwapPanel() {
  $('#movePanel').classList.add('hidden');
  $('#swapPanel').classList.remove('hidden');
  $('#swapGrid').innerHTML = state.collection.map((m) => {
    const sp = SPECIES_MAP[m.species];
    const active = m.uid === battleState.ally.uid;
    const fainted = m.hp <= 0;
    return '<button class="item-btn swap-btn" data-uid="' + m.uid + '" ' + (active || fainted ? 'disabled' : '') + '>'
      + monName(m) + (m.shiny ? ' ✨' : '') + ' <b>Lv.' + m.level + '</b><span class="pill ' + sp.dim + '">' + DIMS[sp.dim].name + '</span>'
      + (m.trait && TRAIT_MAP[m.trait] ? '<span class="pill cyan">' + TRAIT_MAP[m.trait].name + '</span>' : '')
      + '<span class="muted">HP ' + m.hp + '/' + m.maxHp + '</span></button>';
  }).join('');
  document.querySelectorAll('.swap-btn').forEach((btn) => btn.onclick = () => playerAction('swap', btn.dataset.uid));
}

let logs = [];
function setLog(msg) {
  logs.push(msg);
  if (logs.length > 2) logs = logs.slice(-2);
  $('#btlLog').innerHTML = logs.map((l, i) => '<span style="opacity:' + (0.55 + i * 0.45) + '">' + l + '</span>').join(' ');
}

/* 战斗浮字：在敌我半场上方弹出伤害 / 回复数字（DOM 战斗与 3D 战斗通用） */
function floatDmg(side, text, kind) {
  const host = document.querySelector('#battle .side.' + side);
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'dmg-float' + (kind ? ' ' + kind : '');
  el.textContent = text;
  host.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

function closePanels() {
  $('#itemPanel').classList.add('hidden');
  $('#swapPanel').classList.add('hidden');
  $('#movePanel').classList.remove('hidden');
}

/* ---------------- 自动战斗 ----------------
   开启后按简单评分自动出招：优先增益/减益（各一次）、其次束缚（仅野生怪）、
   最后选期望伤害最高的攻击招。每回合结算完成后自动继续；弹窗打开时暂停等待。 */
let autoTimer = null;
function maybeAuto(delay) {
  if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  if (!state.autoBattle || !battleState.active) return;
  autoTimer = setTimeout(() => { autoTimer = null; autoAct(); }, delay || 900);
}
function autoBlocked() {
  const b = battleState;
  if (b.busy) return true;
  if (b.ally.hp <= 0) return true;
  if (!$('#battle') || $('#battle').classList.contains('hidden')) return true;
  if (!$('#modal').classList.contains('hidden')) return true; // 回廊选择 / 教学等弹窗
  return false;
}
function autoPickMove() {
  const b = battleState, a = b.ally, e = b.enemy;
  const moves = monMoves(a);
  let best = 0, bestScore = -1;
  for (let i = 0; i < moves.length; i++) {
    const bm = boostedMove(a, moves[i]);
    if ((bm.cost || 0) > b.ep) continue;
    let score = -1;
    if (bm.type === 'psychic') {
      if (b.bind <= 0 && !e.isBoss) score = 40 + (bm.capture || 15);
    } else if (bm.type === 'utility') {
      if (bm.buff && a.stages[bm.buff.stat] < 2) score = 55;
      else if (bm.debuff && e.stages[bm.debuff.stat] > -2) score = 45;
    } else {
      const stab = bm.type === a.dim ? 1.25 : 1;
      const eff = (bm.type === 'light' && e.dim === 'dark') || (bm.type === 'dark' && e.dim === 'light') ? 1.5
        : (bm.type === 'light' || bm.type === 'dark') && bm.type === e.dim ? 0.75 : 1;
      score = (bm.power || 0) * stab * eff * (bm.acc || 0.95);
    }
    if (score > bestScore) { bestScore = score; best = i; }
  }
  // 蓄力：本回合放不起任何攻击技（且不在蓄力中）时蓄力一回合
  if (!a.charged && bestScore < 0) return 'charge';
  return best;
}
async function autoAct() {
  const b = battleState;
  if (!state.autoBattle || !b.active) return;
  if (autoBlocked()) { maybeAuto(900); return; }
  const pickMv = autoPickMove();
  if (pickMv === 'charge') playerAction('charge');
  else playerAction('move', pickMv);
}

async function playerAction(kind, value) {
  const b = battleState;
  if (!b.active || b.busy) return;
  b.busy = true;
  closePanels();
  try {
    if (kind === 'move') await doPlayerMove(value);
    else if (kind === 'bait') await doBait();
    else if (kind === 'heal') await doHeal();
    else if (kind === 'drink') await doDrink();
    else if (kind === 'swap') await doSwap(value);
    else if (kind === 'charge') await doCharge();
  } catch (err) { console.error(err); }
  // 若战斗已结束（例如撤退/被捕获），不要写回已失效的战斗对象
  if (battleState === b && b.active) b.busy = false;
  if (battleState === b && b.active) maybeAuto();
}

function fx(which, cls) {
  const el = which === 'enemy' ? $('#enemyFx') : $('#allyFx');
  el.className = 'fx';
  void el.offsetWidth;
  el.classList.add(cls);
}

async function enemyTurn() {
  const b = battleState, e = b.enemy, a = b.ally;
  if (!b.active || e.hp <= 0) return;
  if (a.hp <= 0) return;
  if (b.round >= 5 && (b.round - 5) % 3 === 0 && !e.charged && !e.isBoss) {
    if (b.bind > 0) { b.bind--; setLog('『' + (e.name || SPECIES_MAP[e.species].name) + '』被束缚，蓄力被打断！'); b3d('enemyBound'); await sleep(550); return; }
    e.charged = true;
    setLog('『' + (e.name || SPECIES_MAP[e.species].name) + '』摆出架势，正在积蓄力量……下回合攻击 ×' + CHARGE_MULT + '（可趁此机会用束缚打断，或准备防御）！');
    b3d('enemyCharge');
    sfx('bind');
    await sleep(650);
    renderBattleAll();
    return;
  }
  if (b.bind > 0) {
    b.bind--;
    setLog('『' + (e.name || SPECIES_MAP[e.species].name) + '』被束缚，无法行动！');
    b3d('enemyBound');
    await sleep(550);
    return;
  }
  const moves = SPECIES_MAP[e.species].moves.filter((m) => m.type !== 'utility' && (m.cost || 0) <= 99);
  let mv = pick(moves);
  if (!b.enemyUsedUtility) {
    const util = SPECIES_MAP[e.species].moves.find((m) => m.type === 'utility');
    if (util && Math.random() < 0.35) { mv = util; b.enemyUsedUtility = true; }
  }
  const enemyCharged = !!e.charged;
  if (isAttackMove(mv)) e.charged = false;
  setLog('『' + (e.name || SPECIES_MAP[e.species].name) + '』使用了 ' + mv.name + '！' + (enemyCharged ? '（⚡蓄力释放 ×' + CHARGE_MULT + '）' : ''));
  sfx('attack', mv.type);
  b3d('enemyAttack', { type: mv.type, power: mv.power || 0, name: mv.name, desc: mv.desc || '' });
  await sleep(500);
  if (mv.type === 'utility') {
    if (mv.buff) { e.stages[mv.buff.stat] = clamp(e.stages[mv.buff.stat] + mv.buff.steps, -3, 3); setLog('敌方' + (mv.buff.stat === 'atk' ? '攻击' : '防御') + '提升了！'); }
    if (mv.debuff) { a.stages[mv.debuff.stat] = clamp(a.stages[mv.debuff.stat] - mv.debuff.steps, -3, 3); setLog('我方' + (mv.debuff.stat === 'atk' ? '攻击' : '防御') + '下降了！'); }
    b3d('enemyBuff');
    await sleep(500);
    renderBattleAll();
    return;
  }
  if (Math.random() > (mv.acc || 0.95)) { setLog('但是没有命中……'); b3d('allyDodge'); await sleep(550); return; }
  const { dmg, eff } = calcDamage(e, a, mv);
  a.hp = Math.max(0, a.hp - dmg);
  fx('ally', 'hit');
  b3d('allyHit', { eff, dmg, type: mv.type });
  trainerReaction('hurt');
  sfx('hurt');
  setLog('对 ' + monName(a) + ' 造成 ' + dmg + ' 点伤害' + (eff > 1 ? '（效果绝佳！）' : eff < 1 ? '（效果不佳）' : '') + (enemyCharged ? ' ⚡蓄力爆发！' : ''));
  floatDmg('ally-side', '-' + dmg, eff > 1 ? 'eff' : eff < 1 ? 'weak' : '');
  if (mv.debuff) a.stages[mv.debuff.stat] = clamp(a.stages[mv.debuff.stat] - mv.debuff.steps, -3, 3);
  if (mv.drain) { const dhp = Math.round(dmg * mv.drain); e.hp = Math.min(e.maxHp, e.hp + dhp); floatDmg('enemy-side', '+' + dhp, 'heal'); }
  await sleep(600);
  renderBattleAll();
  if (a.hp <= 0) await handleAllyFaint();
}

async function doPlayerMove(idx) {
  const b = battleState, a = b.ally, e = b.enemy;
  if (a.hp <= 0) return;
  const mv = boostedMove(a, monMoves(a)[idx]);
  if (mv.cost > b.ep) { setLog('能量不足，无法使用 ' + mv.name + '！'); await sleep(600); renderBattleAll(); return; }
  // 先手：速度更快的敌人（未被束缚时）先出手
  if (b.bind <= 0 && effSpd(e) > effSpd(a) && a.hp > 0) {
    setLog('『' + (e.name || SPECIES_MAP[e.species].name) + '』速度更快，抢先出手！');
    await sleep(350);
    const uidBefore = b.ally.uid;
    await enemyTurn();
    if (!b.active) return;
    if (b.ally.uid !== uidBefore || a.hp <= 0) {
      // 我方已倒下并自动换兽：本回合行动作废
      b.ep = Math.min(EP_CAP, b.ep + EP_PER_TURN); b.round++; renderBattleAll(); return;
    }
  }
  b.ep -= (mv.cost || 0);
  if (b.bind > 0 && mv.type !== 'psychic') { /* 束缚只影响敌方 */ }
  const wasCharged = !!a.charged;
  if (isAttackMove(mv)) a.charged = false; // 攻击（无论命中）都会消耗蓄力
  setLog(monName(a) + ' 使用了 ' + mv.name + '！' + (wasCharged ? '（⚡蓄力释放 ×' + CHARGE_MULT + '）' : ''));
  sfx('attack', mv.type);
  trainerReaction('strike');
  stageFx.beam();
  b3d('allyAttack', { type: mv.type, power: mv.power || 0, name: mv.name, cost: mv.cost || 0, desc: mv.desc || '' });
  await sleep(420);

  let skipEnemy = false;
  if (mv.type === 'utility') {
    if (mv.buff) {
      a.stages[mv.buff.stat] = clamp(a.stages[mv.buff.stat] + mv.buff.steps, -3, 3);
      fx('ally', 'heal');
      b3d('buff');
      setLog(mv.buff.stat === 'atk' ? '自身攻击提升了！' : '自身防御提升了！');
    }
    if (mv.debuff) {
      e.stages[mv.debuff.stat] = clamp(e.stages[mv.debuff.stat] - mv.debuff.steps, -3, 3);
      b3d('debuff');
      setLog('敌方' + (mv.debuff.stat === 'atk' ? '攻击' : '防御') + '下降了！');
    }
  } else if (mv.type === 'psychic') {
    if (Math.random() <= (mv.acc || 0.95)) {
      b.bind = mv.bind || 2;
      b.capture = clamp(b.capture + (mv.capture || 15), 0, 95);
      setLog('敌方被束缚 ' + b.bind + ' 回合！捕获率提升。');
      fx('enemy', 'burst');
      sfx('bind');
      b3d('bind');
    } else {
      setLog('束缚没有命中……');
      b3d('miss');
    }
  } else {
    if (Math.random() > (mv.acc || 0.95)) {
      setLog('但是没有命中……');
      b3d('miss');
    } else {
      const { dmg, eff } = calcDamage(a, e, mv);
      e.hp = Math.max(0, e.hp - dmg);
      fx('enemy', 'burst');
      sfx('hit');
      b3d('enemyHit', { eff, dmg, type: mv.type, drain: !!mv.drain });
      setLog('造成 ' + dmg + ' 点伤害' + (eff > 1 ? '（效果绝佳！）' : eff < 1 ? '（效果不佳）' : '') + (wasCharged ? ' ⚡蓄力爆发！' : ''));
      floatDmg('enemy-side', '-' + dmg, eff > 1 ? 'eff' : eff < 1 ? 'weak' : '');
      if (mv.drain) { a.hp = Math.min(a.maxHp, a.hp + Math.round(dmg * mv.drain)); b3d('heal'); floatDmg('ally-side', '+' + Math.round(dmg * mv.drain), 'heal'); }
    }
  }
  await sleep(620);
  renderBattleAll();
  if (e.hp <= 0) { await handleEnemyDefeated(); return; }
  if (skipEnemy) {
    setLog('敌方被束缚，无法行动！');
    b.bind = Math.max(0, b.bind - 1);
    await sleep(600);
  } else {
    await enemyTurn();
  }
  if (b.active) {
    b.ep = Math.min(EP_CAP, b.ep + EP_PER_TURN);
    b.round++;
    renderBattleAll();
  }
}

// 蓄力：放弃本回合行动，下回合的攻击技能伤害 ×CHARGE_MULT
async function doCharge() {
  const b = battleState, a = b.ally;
  if (!b.active || a.hp <= 0) return;
  if (a.charged) { setLog('已经在蓄力了，直接攻击吧！'); await sleep(400); return; }
  a.charged = true;
  b3d('charge');
  sfx('bind');
  setLog(monName(a) + ' 开始蓄力……下回合攻击 ×' + CHARGE_MULT + '！');
  await sleep(600);
  renderBattleAll();
  await enemyTurn();
  if (b.active) {
    b.ep = Math.min(EP_CAP, b.ep + EP_PER_TURN);
    b.round++;
    renderBattleAll();
  }
}

async function doBait() {
  const b = battleState, e = b.enemy;
  if (e.isBoss) { setLog('首领级灵体不会回应诱饵！'); await sleep(700); renderBattleAll(); return; }
  if (e.corridor) { setLog('回廊投影不会回应诱饵！'); await sleep(700); renderBattleAll(); return; }
  if (state.baits <= 0) { setLog('没有诱饵了。'); await sleep(500); return; }
  state.baits--;
  saveState(); renderHud();
  const sp = SPECIES_MAP[e.species];
  b.capture = clamp(b.capture + 14, 0, 95);
  const chance = currentCatchChance();
  setLog('投出属性诱饵，捕获率升至 ' + Math.round(chance) + '%！');
  sfx('bait');
  b3d('bait');
  renderBattleAll();
  await sleep(700);
  const success = Math.random() * 100 < chance;
  fx('enemy', 'burst');
  if (success) {
    await captureMonster(e, sp);
    return;
  }
  sfx('fail');
  b3d('baitFail');
  setLog(sp.name + ' 挣脱了诱饵！');
  await sleep(650);
  await enemyTurn();
  if (b.active) { b.round++; renderBattleAll(); }
}

async function captureMonster(e, sp) {
  const b = battleState;
  const inst = newInstance(e.species, e.level, false);
  inst.hp = Math.max(1, Math.round(e.hp / Math.max(1, e.maxHp) * inst.maxHp));
  state.collection.push(inst);
  if (!state.caught[e.species]) {
    state.caught[e.species] = true;
    state.coins += 12 + e.level * 3;
    addDex(sp.id);
  } else {
    state.coins += 8 + e.level * 2;
  }
  addTrainerXp(8 + e.level * 3);
  checkAchievements();
  saveState(); renderHud();
  $('#eCap').style.width = '100%';
  $('#btlLog').innerHTML = '<span style="color:var(--ok)">捕获成功！</span> ' + sp.name + '（Lv.' + e.level + '）加入了队伍。';
  trainerReaction('cheer');
  stageFx.burst();
  sfx('capture');
  b3d('capture');
  await sleep(900);
  endBattle();
  if (inst.shiny) { state.coins += 30; }
  toast('已捕获 ' + sp.name + '！可在编队中设为出战' + (inst.shiny ? ' ✨异色个体 +30 金！' : ''));
  renderHud();
}

function addDex(id) {
  if (!state.dex.includes(id)) {
    state.dex.push(id);
    state.crystals += 3;
    const sp = SPECIES_MAP[id];
    toast('图鉴收录：' + sp.name + '（水晶 +3）');
  }
}

function addTrainerXp(n) {
  state.xp += n;
  while (state.xp >= state.xpToNext) {
    state.xp -= state.xpToNext;
    state.trainerLv++;
    state.xpToNext = Math.round(state.xpToNext * 1.35 + 10);
    // 升级奖励
    state.baits += 2; state.potions += 1;
    state.collection.forEach((m) => { m.hp = m.maxHp; });
    sfx('levelup');
    toast('训练师升到 Lv.' + state.trainerLv + '！全队已回复');
    checkAchievements();
  }
}

// 怪兽获得经验并处理升级（可跨多级）；viaLog=true 时写入战斗日志，否则用 toast
function grantMonXp(m, n, viaLog) {
  m.xp += n;
  while (m.xp >= expForLevel(m.level)) {
    m.xp -= expForLevel(m.level);
    m.level++;
    const oldMax = m.maxHp;
    m.maxHp = Math.round(m.maxHp * 1.12) + 4;
    m.atk += 2; m.def += 1; m.spd += 1;
    m.hp = Math.min(m.maxHp, m.hp + (m.maxHp - oldMax));
    sfx('levelup');
    const msg = monName(m) + ' 升到了 Lv.' + m.level + '！';
    if (viaLog) setLog(msg); else toast(msg);
  }
}

async function doHeal() {
  const b = battleState, a = b.ally;
  if (state.potions <= 0) { setLog('没有急救凝胶了。'); await sleep(500); return; }
  if (a.hp >= a.maxHp) { setLog('HP 已满，不需要治疗。'); await sleep(500); return; }
  state.potions--;
  saveState(); renderHud();
  const add = Math.max(12, Math.round(a.maxHp * 0.45));
  a.hp = Math.min(a.maxHp, a.hp + add);
  fx('ally', 'heal');
  sfx('heal');
  b3d('heal');
  setLog('使用了急救凝胶，回复 ' + add + ' HP。');
  floatDmg('ally-side', '+' + add, 'heal');
  await sleep(650);
  renderBattleAll();
  await enemyTurn();
  if (b.active) { b.ep = Math.min(EP_CAP, b.ep + EP_PER_TURN); b.round++; renderBattleAll(); }
}

async function doDrink() {
  const b = battleState, a = b.ally;
  if ((state.drinks || 0) <= 0) { setLog('没有充能饮料了。'); await sleep(500); return; }
  if (b.ep >= EP_CAP) { setLog('能量已满，不需要饮料。'); await sleep(500); return; }
  state.drinks--;
  saveState(); renderHud();
  b.ep = Math.min(99, b.ep + 2);
  fx('ally', 'heal');
  sfx('heal');
  b3d('buff');
  setLog('一饮而尽，能量 +2（当前 ' + b.ep + '/' + EP_CAP + '）。');
  await sleep(650);
  renderBattleAll();
  await enemyTurn();
  if (b.active) { b.ep = Math.min(EP_CAP, b.ep + EP_PER_TURN); b.round++; renderBattleAll(); }
}

async function doSwap(uid) {
  const b = battleState;
  const m = state.collection.find((x) => x.uid === uid);
  if (!m || m.hp <= 0 || m.uid === b.ally.uid) return;
  b.ally = m;
  state.activeUid = m.uid;
  b.ally.dim = SPECIES_MAP[m.species].dim;
  b.ally.stages = { atk: 0, def: 0, spd: 0 };
  b.ally.charged = false;
  saveState();
  sfx('click');
  setLog('去吧，' + monName(m) + '！');
  await sleep(500);
  renderBattleAll();
  await enemyTurn();
  if (b.active) { b.ep = Math.min(EP_CAP, b.ep + EP_PER_TURN); b.round++; renderBattleAll(); }
}

async function handleEnemyDefeated() {
  const b = battleState, e = b.enemy, a = b.ally;
  setLog('『' + (e.name || SPECIES_MAP[e.species].name) + '』倒下了！');
  b3d('enemyFaint');
  trainerReaction('cheer');
  stageFx.burst();
  sfx('victory');
  await sleep(600);
  const gain = Math.round((12 + e.level * 4 + (e.isBoss ? 20 : 0)) * (a.trait === 'xp' ? 1.2 : 1));
  const coins = Math.round((6 + e.level * 2 + (e.isBoss ? 15 : 0)) * (a.trait === 'coin' ? 1.3 : 1));
  state.coins += coins; state.crystals += e.isBoss ? 5 : 0;
  const dropRate = e.isBoss ? 1 : e.corridor ? 0.08 : 0.12;
  if (Math.random() < dropRate) {
    const item = rollGear(e.level + state.zoneIdx * 2, e.isBoss);
    if (state.gear.length >= GEAR_CAP) {
      const sell = GEAR_RARITY_MAP[item.rarity].sell;
      state.coins += sell;
      toast('装备库已满，「' + item.name + '」自动卖出 +' + sell + ' 金');
    } else {
      state.gear.push(item);
      toast('掉落装备：「' + item.name + '」 +' + item.val + ' ' + GEAR_SLOT_MAP[item.slot].name.slice(2));
    }
  }
  addTrainerXp(gain);
  grantMonXp(a, gain, true);
  if (!state.caught[e.species] && e.isBoss) { /* 首领不直接捕获 */ }
  if (e.eventId && battleState.eventId) {
    // 事件战胜利：若对手还有后备怪兽则继续对战，否则结算事件并结束
    const evf = findEvent(e.eventId);
    const finished = evf ? finishEventBattle(evf.ev, e) : true;
    checkAchievements();
    saveState(); renderHud();
    await sleep(900);
    if (finished) endBattle();
    return;
  }
  if (e.daily) {
    finishDaily(e);
    saveState(); renderHud();
    await sleep(900);
    endBattle();
    return;
  }
  if (e.corridor) {
    await corridorFloorCleared(e);
    return;
  }
  if (e.isBoss) {
    if (!state.bosses.includes(zone().id)) state.bosses.push(zone().id);
    if (zone().id === 'B-01' && state.zoneIdx < 1) { state.zoneIdx = 1; showStory(STORY_Z2); }
    else if (zone().id === 'B-02' && state.zoneIdx < 2) { state.zoneIdx = 2; toast('新区域解锁：B-03 · 裂隙深渊'); }
    else if (zone().id === 'B-03' && !state.cleared) {
      state.cleared = true;
      if (state.zoneIdx < 3) { state.zoneIdx = 3; toast('终局区解锁：B-04 · 晨昏残响'); }
      setTimeout(() => { $('#ending').classList.remove('hidden'); showStory(STORY_END); }, 400);
    }
    else if (zone().id === 'B-04') {
      state.coins += 200; state.crystals += 20;
      toast('晨昏线的尽头已被照亮——你成为渊境的守望者！ +200 金币 +20 晶核');
    }
    state.explored = 0;
  }
  checkAchievements();
  saveState(); renderHud();
  await sleep(650);
  endBattle();
  toast('获得 ' + gain + ' 经验 · ' + coins + ' 金币');
}

async function handleAllyFaint() {
  const b = battleState, a = b.ally;
  sfx('hurt');
  setLog(monName(a) + ' 倒下了……');
  b3d('allyFaint');
  await sleep(650);
  const alive = state.collection.find((m) => m.hp > 0);
  if (alive) {
    state.activeUid = alive.uid;
    b.ally = alive;
    if (!b.ally.stages) b.ally.stages = { atk: 0, def: 0, spd: 0 };
    b.ally.charged = false;
    setLog('自动换上 ' + monName(alive) + '！');
    await sleep(600);
    renderBattleAll();
  } else {
    setLog('队伍全部失去战斗力……撤退到安全区回复。');
    await sleep(800);
    healAllParty();
    saveState(); renderHud();
    endBattle();
    const cf = endCorridorRun();
    if (cf) toast('回廊挑战结束 · 止步第 ' + cf + ' 层', 2600);
    else toast('队伍已回复，撤退成功');
    // 首次战败：自动给出「打不过怎么办」指引
    if (!state.tutorialSeen.includes('firstDefeat')) {
      state.tutorialSeen.push('firstDefeat');
      saveState();
      setTimeout(() => showDefeatGuide(), 300);
    }
  }
}

// 新手：首次全灭后的「打不过怎么办」四条指引（阶段 17 改成要点列表，可一眼扫完）
function showDefeatGuide() {
  openSheet('打不过怎么办？',
    '<div class="card tut-card"><ul class="tut-list">'
    + '<li><b>换克制</b><span class="muted">光克暗、暗克光，伤害 ×1.5；同属性 ×0.75。</span></li>'
    + '<li><b>先束缚</b><span class="muted">「捕光网 / 影网」让敌人 2 回合不能行动。</span></li>'
    + '<li><b>保住血线</b><span class="muted">残血用急救凝胶，或换一只满血的怪兽顶上。</span></li>'
    + '<li><b>练级再来</b><span class="muted">打野生怪升训练师等级；更多技巧点右下角「手册」。</span></li>'
    + '</ul></div>'
    + '<div class="btn-row"><button class="btn primary" id="tutOk">知道了</button></div>');
  $('#tutOk').onclick = closeSheet;
}

// 全队回复满 HP（战斗结束/战败复活用，不扣任何资源）
function healAllParty() {
  state.collection.forEach((m) => { m.hp = m.maxHp; });
}
function endBattle() {
  battleState.active = false;
  battleState.bind = 0;
  // 脱离或结束战斗后，全队血条恢复满（含撤退、全灭、捕获、通关等所有战斗结束路径）
  healAllParty();
  // 战斗结束（无论胜负）：自动存档点完成使命，清掉以免占用 / 误用
  if (state) { state.checkpoint = null; }
  checkpointArmed = false;
  saveState();
  $('#battle').classList.add('hidden');
  document.getElementById('app').classList.remove('is-battle');
  closePanels();
  renderHud();
  if (window.__GY3D && window.__GY3D.setBattle) window.__GY3D.setBattle({ active: false });
  if (state.bosses.length && zone().id === 'B-01' && !state.storySeen.includes('z2')) {
    // 引导
  }
  if (state.explored >= EXPLORE_NEED && state.bosses.includes(zone().id)) state.explored = 0;
}

let retreating = false;
function retreatBattle() {
  const b = battleState;
  if (!b.active) return;
  if (b.enemy.isBoss) { toast('首领战无法撤退'); return; }
  if (retreating) return;
  // 动画进行中（敌方回合/结算）时给出提示，避免玩家以为按钮坏了
  if (b.busy) { toast('当前回合结算中，稍等片刻再撤退'); return; }
  retreating = true;
  sfx('retreat');
  setLog('你带着队伍撤退了。');
  endBattle();
  const cf = endCorridorRun();
  if (cf) toast('已离开光渊回廊 · 止步第 ' + cf + ' 层', 2200);
  else toast('已脱离战斗 · 全队 HP 已回满', 2200);
  retreating = false;
}

function expForLevel(lv) { return 18 + lv * 14; }

/* ---------------- 初始化 ---------------- */
function init() {
  // 低端机自动默认开启低配模式（仅首次：用户手动选择后以存档为准）；
  // 必须在 loadState 之前定，因为 loadState 里的 migrateSave 会把缺失的 lowPerf 补成 false。
  let hwLow = false;
  try { hwLow = (isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 2) || (isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency <= 2); } catch (e) {}
  const rawSaveForLow = (() => { try { const r = localStorage.getItem(SAVE_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } })();
  state = loadState() || newState();
  if (hwLow && !(rawSaveForLow && typeof rawSaveForLow.lowPerf === 'boolean')) { state.lowPerf = true; try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} }
  applyLowPerfSetting();
  setBattleSpeed(state.battleSpeed);
  saveState();
  renderHud();
  scene.start();
  buildStructures();
  renderPet();
  startStageFx();

  $('#btnBag').onclick = renderBagSheet;
  $('#btnShop').onclick = renderShopSheet;
  $('#btnGear').onclick = renderGearSheet;
  $('#btnDex').onclick = renderDexSheet;
  $('#btnGoal').onclick = renderGoalSheet;
  $('#btnIdle').onclick = () => {
    AudioFX.unlock();
    if (!state.idleOn) {
      const m = activeMon();
      if (!m || m.hp <= 0) { toast('出战怪兽 HP 为 0，先回复再挂机'); return; }
      state.idleOn = true; idleTimer = 0; saveState(); renderHud();
      toast('挂机修炼开启：每 ' + IDLE_INTERVAL + ' 秒自动刷一场（经验/金币约为手动战斗的 35%，会消耗 HP）');
    } else setIdle(false, '挂机修炼已关闭');
    sfx('click');
  };
  // 挂机主循环：战斗/弹窗/切后台时自动暂停
  setInterval(() => {
    if (!state || !state.idleOn) return;
    if (battleState.active) return;
    if (!$('#modal').classList.contains('hidden')) return;
    if ($('#story') && !$('#story').classList.contains('hidden')) return;
    if (document.hidden) return;
    idleTimer++;
    if (idleTimer >= IDLE_INTERVAL) { idleTimer = 0; idleFight(); }
  }, 1000);
  $('#btnDex').onclick = renderDexSheet;
  $('#btnGoal').onclick = renderGoalSheet;
  $('#btnReset').onclick = renderSettingsSheet;
  $('#btnReset').addEventListener('click', () => AudioFX.unlock());
  $('#btnTeam').onclick = () => renderTeamSheet(false);
  $('#btnGuide').onclick = renderGuideSheet;
  $('#btlGuide').onclick = renderGuideSheet;

  $('#sheetClose').onclick = closeSheet;
  $('.hud-zone').style.pointerEvents = 'auto';
  $('.hud-zone').style.cursor = 'pointer';
  $('.hud-zone').onclick = renderZoneSheet;
  $('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) closeSheet(); });

  $('#btlFlee').onclick = retreatBattle;
  $('#btlSpeed').onclick = () => { setBattleSpeed(battleSpeed >= 3 ? 1 : battleSpeed + 1); sfx('click'); };
  // 战斗中的「回到战斗前」：撤离当前战斗并把进度还原到开战前（保留存档点；仅当自动存档点已存在）
  $('#btlCheckpoint').onclick = () => {
    if (!state || !state.checkpoint) { toast('没有可用的战斗前存档点'); return; }
    if (battleState.busy) { toast('当前回合结算中，稍等片刻再回档'); return; }
    openSheet('回到战斗前？', '<div class="card"><b>确认回档</b>'
      + '<p class="muted" style="margin:8px 0 0;line-height:1.7">将退出当前战斗，并把进度还原到开战前那一刻：这一战里花掉的金币/道具、捕获的怪兽、获得的经验与升级都会作废。</p></div>'
      + '<div class="btn-row"><button class="btn" id="cpNo2">继续战斗</button><button class="btn primary" id="cpYes2">确认回到战斗前</button></div>');
    $('#cpNo2').onclick = closeSheet;
    $('#cpYes2').onclick = () => { const ok = restoreCheckpoint(); if (ok) { closeSheet(); toast('已回到战斗前 · 金币 ' + (state.coins | 0), 2200); } };
  };
  $('#itemBack').onclick = () => { closePanels(); };
  $('#swapBack').onclick = () => { closePanels(); };
  $('#endingClose').onclick = () => {
    $('#ending').classList.add('hidden');
    if (!state.storySeen.includes('b4')) setTimeout(() => showStory(STORY_B4), 250);
  };

  // 主场景点击 = 探索一步
  $('#app').addEventListener('click', (e) => {
    if (e.target.closest('button') || e.target.closest('.story') || !$('#modal').classList.contains('hidden')) return;
    if (!$('#battle').classList.contains('hidden')) return;
    exploreStep();
  });

  // 首次进入剧情
  if (!state.storySeen.includes('intro')) {
    setTimeout(() => showStory(STORY_INTRO), 500);
  }

  // 音效：首次用户手势时解锁 AudioContext（移动端浏览器要求）
  const unlockAudio = () => { AudioFX.unlock(); };
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('keydown', (e) => { AudioFX.unlock(); });
  // 设置面板打开时同步音量（保证打开设置也算一次手势）
  $('#btnReset').addEventListener('click', () => { AudioFX.unlock(); });
  window.addEventListener('resize', () => scene.resize());
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => scene.resize());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeSheet(); }
  });

  // PWA：注册离线缓存 Service Worker、监听安装与在线/离线状态
  PWA.init();
}

// 开发调试后门（仅 URL ?dev=1 时激活，用于自动化验证）
// 3D 舞台 ↔ 游戏逻辑的正式桥接：生产环境（无 ?dev=1）也依赖此接口
window.__GY_BRIDGE = {
  get state() { return state; },
  get zones() { return ZONES; },
  exploreStep,
  collectPickup,
  get battle() { return battleState; },
  get eventPoints() { return ZONES.flatMap((z) => zoneEvents(z).map((e) => ({ id: e.id, type: e.type, name: e.name, x: e.x, z: e.z }))); },
};

if (/[?&]dev=1\b/.test(location.search)) {
  window.__GY = {
    get state() { return state; }, get battle() { return battleState; },
    exploreStep, enterBattle, startWild, endBattle, renderHud, renderBattleAll, collectPickup,
    triggerEvent, startNpcBattle, nearbyEvent, eventDone, zoneEvents, EXPLORE_NEED,
    newInstance, SPECIES, SPECIES_MAP, ZONES, EVOS, ACHIEVEMENTS, evolveMonster, checkAchievements,
    upgradeSkill, boostedMove, skillLv, skillUpCost, dailyInfo, startDaily, finishDaily, todayStr, PWA,
    jumpZone(i) { state.zoneIdx = i; state.explored = EXPLORE_NEED; saveState(); renderHud(); },
    setExplored(n) { state.explored = n; saveState(); },
    spawnBoss() { state.explored = EXPLORE_NEED; startWild(); },
    // 供仿真测试使用的确定性入口（?dev=1 才暴露）
    getCatchChance: currentCatchChance, calcDamage, statStage,
    doPlayerMove, doBait, doHeal, doSwap, doCharge, enemyTurn, retreatBattle, isAttackMove, EP_CAP, EP_PER_TURN, CHARGE_MULT,
    corridorInfo, startCorridor, corridorNextFloor, corridorEnemy, corridorEnemyDef, corridorChoose,
    claimCorridorReward, weekStr, migrateSave, SAVE_VERSION,
    rollGear, eqBonus, GEAR_SLOTS, GEAR_RARITY_MAP, GEAR_CAP, renderGearSheet, renderTeamSheet,
    get arenaInfo() { return arenaStage ? arenaStage.info : null; },
  idleFight, setIdle, IDLE_INTERVAL, grantMonXp, addTrainerXp,
    saveCheckpoint, restoreCheckpoint, checkpointInfo, clearCheckpoint, armCheckpoint, buildCheckpoint,
    parseSaveText, importSaveText, exportSaveText, applyLowPerfSetting, renderShopSheet, renderBagSheet, showFirstBattleGuide, showDefeatGuide, showStory, STORY_INTRO, STORY_Z2, STORY_END, STORY_B4,
    get checkpointArmed() { return checkpointArmed; },
    get audio() { return AudioFX; }, sfx,
    get gy3d() { return window.__GY3D || null; },
    getZone() { return zone(); }, newState,
    setState(st) { state = st; }, setBattle(bs) { battleState = bs; }
  };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
