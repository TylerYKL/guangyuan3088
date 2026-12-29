// tools/sim_core.js — 在 Node 中加载 game.js（stub DOM），导出仿真用的确定性接口
// 目的：不复制任何数值/规则，所有计算都走游戏本体 __GY 暴露的函数。
// 用法：const sim = require('./sim_core'); const G = sim.G;
const fs = require('fs');
const path = require('path');

function ctxStub() {
  return new Proxy({}, { get(t, k) {
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop(){} });
    if (k === 'measureText') return () => ({ width: 10 });
    if (k === 'getImageData') return () => ({ data: [] });
    return () => {};
  } });
}
function makeEl() {
  return new Proxy(function(){}, {
    get(t, k) {
      if (k === 'classList') return { add(){}, remove(){}, toggle(){}, contains(){ return false; } };
      if (k === 'style') return { setProperty(){}, removeProperty(){} };
      if (k === 'dataset') return {}; if (k === 'children') return [];
      if (k === 'remove') return () => {};
      if (k === 'appendChild') return () => {};
      if (k === 'isConnected') return false;
      if (k === 'getContext') return () => ctxStub();
      if (k === 'addEventListener') return () => {};
      if (k === 'querySelector') return () => makeEl();
      if (k === 'querySelectorAll') return () => [];
      if (k === 'getBoundingClientRect') return () => ({ width: 100, height: 100, top: 0, left: 0 });
      if (k === 'appendChild') return () => {};
      if (k === 'width' || k === 'height' || k === 'clientWidth' || k === 'clientHeight') return 100;
      if (k === 'textContent' || k === 'innerHTML' || k === 'className' || k === 'onclick') return '';
      if (k === 'offsetWidth') return 10;
      return undefined;
    },
    set() { return true; },
    apply() { return makeEl(); }
  });
}

function mulberry32(a) { return function() { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function load(rng) {
  const code = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
  if (rng) Math.random = rng;
  global.document = { querySelector: () => makeEl(), querySelectorAll: () => [], getElementById: () => makeEl(), createElement: () => makeEl(), addEventListener(){}, readyState: 'complete', body: makeEl() };
  global.window = { addEventListener(){}, devicePixelRatio: 1, visualViewport: null };
  global.localStorage = { getItem: () => null, setItem(){}, removeItem(){} };
  global.location = { search: '?dev=1', reload(){} };
  global.requestAnimationFrame = () => 0; global.cancelAnimationFrame = () => {};
  global.Image = class { set src(v) { this._src = v; if (this.onload) this.onload(); } };
  global.XMLHttpRequest = class {};
  global.setTimeout = (fn) => { fn(); return 0; };
  (0, eval)(code);
  return global.window.__GY;
}

let cached = null;
const realRandom = Math.random;

/** 加载游戏逻辑；必须在设置好种子 RNG 后调用。 */
function loadGame(rng) {
  Math.random = rng || realRandom;
  cached = load(rng);
  return cached;
}
function getGY() {
  if (!cached) cached = load(null);
  return cached;
}
function resetRandom(rng) { Math.random = rng || realRandom; }

module.exports = { getGY, loadGame, resetRandom, mulberry32, realRandom };