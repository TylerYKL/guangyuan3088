// tools/simulate.js — 三档策略数值仿真（借鉴 OpenGame「确定性核心 + 数值仿真」思路）
// 所有战斗规则都调用 game.js 本体，不复制数值。运行：node tools/simulate.js [局数=300] [输出json]
'use strict';
const fs = require('fs');
const path = require('path');
const { loadGame, mulberry32 } = require('./sim_core');

loadGame(null);
const N = Number(process.argv[2] || 300);
const OUT = process.argv[3] || path.join(__dirname, 'sim_report.json');

/* ---------------- 三档策略 ---------------- */
// rookie: 只会攻击、从不捕获/用道具
// balanced: 50% 血以下尝试束缚+诱饵捕获，会用凝胶
// expert: 35% 血以下低血捕获 + 属性克制 + 会用 buff/凝胶
const POLICIES = {
  rookie:   { name: '新手：只会攻击（不捕获、不用道具）', captureAt: 0,    useUtility: false, useHeal: false, netWhenHealthy: false, maxSteps: 250 },
  balanced: { name: '普通：束缚+诱饵捕获，会用凝胶',     captureAt: 0.5,  useUtility: false, useHeal: true,  netWhenHealthy: true,  maxSteps: 600 },
  expert:   { name: '老手：低血捕获 + 克制输出 + buff',   captureAt: 0.25, useUtility: true,  useHeal: true,  netWhenHealthy: false, maxSteps: 600 },
};

function eff(move, enemySp) {
  if ((move.type === 'light' && enemySp.dim === 'dark') || (move.type === 'dark' && enemySp.dim === 'light')) return 1.5;
  if ((move.type === 'light' || move.type === 'dark') && move.type === enemySp.dim) return 0.75;
  return 1;
}
function dmgRank(G, b) {
  const sp = G.SPECIES_MAP[b.ally.species];
  const enemySp = G.SPECIES_MAP[b.enemy.species];
  const list = sp.moves.map((m, i) => ({ m, i })).filter(({ m }) => m.type !== 'utility' && m.type !== 'psychic' && (m.cost || 0) <= b.ep);
  list.sort((a, b2) => (b2.m.power || 0) * eff(b2.m, enemySp) * (b2.m.acc || 0.95) - (a.m.power || 0) * eff(a.m, enemySp) * (a.m.acc || 0.95));
  return list;
}
const netIdx = (G, b) => G.SPECIES_MAP[b.ally.species].moves.findIndex((m) => m.type === 'psychic');
const utilIdx = (G, b) => G.SPECIES_MAP[b.ally.species].moves.findIndex((m) => m.type === 'utility');

async function fight(G, P, b, log) {
  let guard = 0;
  while (b.active && guard++ < 200) {
    const e = b.enemy, a = b.ally;
    const hpRatio = e.hp / e.maxHp, aRatio = a.hp / a.maxHp;
    const dmg = dmgRank(G, b);
    const nIdx = netIdx(G, b), uIdx = utilIdx(G, b);

    // 属性不利时，换一只克制属性的伙伴（队伍里有的话）
    if (P.useUtility && eff({ type: G.SPECIES_MAP[a.species].dim }, G.SPECIES_MAP[e.species]) < 1) {
      const curAdv = eff({ type: G.SPECIES_MAP[a.species].dim }, G.SPECIES_MAP[e.species]);
      const best = G.state.collection
        .filter((m) => m.hp > m.maxHp * 0.55 && m.uid !== a.uid)
        .map((m) => ({ m, adv: eff({ type: G.SPECIES_MAP[m.species].dim }, G.SPECIES_MAP[e.species]), atk: m.atk }))
        .filter((x) => x.adv > curAdv)
        .sort((x, y) => (y.adv * y.atk) - (x.adv * x.atk))[0];
      if (best) { await G.doSwap(best.m.uid); continue; }
    }
    if (log && log.length < 80) log.push(`r${b.round} hp=${Math.round(hpRatio*100)}% bind=${b.bind} ep=${b.ep} chance=${Math.round(G.getCatchChance())}`);
    // 捕获流程（非首领）
    if (!e.isBoss && P.captureAt > 0 && hpRatio <= P.captureAt) {
      if (b.bind <= 0 && nIdx >= 0) { await G.doPlayerMove(nIdx); continue; }
      if (G.state.baits > 0) {
        const chance = G.getCatchChance();
        if (chance >= (P.useUtility ? 30 : 22)) { if (log && log.length < 80) log.push(` -> bait ${Math.round(chance)}%`); await G.doBait(); continue; }
        if (dmg.length && e.hp > 1) { await G.doPlayerMove(dmg[0].i); continue; }
      }
    }

    if (P.useHeal && aRatio < (P.useUtility ? 0.45 : 0.35) && G.state.potions > 0) { await G.doHeal(); continue; }

    if (P.useUtility && uIdx >= 0 && b.round <= 2 && b.ep >= 1 && hpRatio > 0.5) {
      const um = G.SPECIES_MAP[a.species].moves[uIdx];
      if (um.buff) { await G.doPlayerMove(uIdx); continue; }
    }

    if ((P.netWhenHealthy || P.useUtility) && !e.isBoss && b.bind <= 0 && hpRatio > P.captureAt && nIdx >= 0 && (P.useUtility || Math.random() < 0.3)) {
      await G.doPlayerMove(nIdx); continue;
    }

    if (dmg.length) { await G.doPlayerMove(dmg[0].i); }
    else if (uIdx >= 0) { await G.doPlayerMove(uIdx); }
    else if (nIdx >= 0) { await G.doPlayerMove(nIdx); }
    else return;
  }
  if (b.active) G.retreatBattle();
}

function resolveOutcome(G, st, before) {
  const b = G.battle;
  if (st.collection.length > before.coll) return 'capture';
  if (G.state.bosses.includes(G.ZONES[before.zone].id) && !before.bosses.includes(G.ZONES[before.zone].id)) return 'bossWin';
  if (b.enemy && b.enemy.hp <= 0) return 'win';
  return 'loss';
}

async function runCampaign(policyKey, seed) {
  const G = loadGame(mulberry32(seed));
  const st = G.newState();
  G.setState(st);
  G.setBattle({ active: false });
  const P = POLICIES[policyKey];
  const res = { seed, policy: policyKey, battles: 0, wins: 0, losses: 0, captures: 0, bossBattles: 0, bossWins: 0, bossTries: [0,0,0], bossWinsByZone: [0,0,0], cleared: false, zoneReached: 0, trainerLv: 1, teamSize: 1, steps: 0 };
  while (res.steps < P.maxSteps && !st.cleared) {
    res.steps++;
    G.exploreStep();
    if (!G.battle.active) continue;
    res.battles++;
    const before = { coll: st.collection.length, zone: st.zoneIdx, bosses: st.bosses.slice(), isBoss: !!G.battle.isBoss };
    if (before.isBoss) { res.bossBattles++; res.bossTries[before.zone]++; }
    await fight(G, P, G.battle);
    const outcome = resolveOutcome(G, st, before);
    if (outcome === 'capture') { res.captures++; res.wins++; }
    else if (outcome === 'bossWin') { res.bossWins++; res.bossWinsByZone[before.zone]++; res.wins++; }
    else if (outcome === 'win') res.wins++;
    else res.losses++;
  }
  res.cleared = !!st.cleared;
  res.zoneReached = st.zoneIdx + 1;
  res.trainerLv = st.trainerLv;
  res.teamSize = st.collection.length;
  return res;
}

async function main() {
  const report = { generatedAt: new Date().toISOString(), runsPerPolicy: N, policies: {} };
  for (const key of Object.keys(POLICIES)) {
    const runs = [];
    for (let i = 0; i < N; i++) runs.push(await runCampaign(key, 20261227 + i * 7919));
    const n = runs.length;
    const avg = (f) => +(runs.reduce((a, r) => a + f(r), 0) / n).toFixed(2);
    report.policies[key] = {
      name: POLICIES[key].name,
      runs: n,
      cleared: runs.filter((r) => r.cleared).length,
      clearRate: +(runs.filter((r) => r.cleared).length / n * 100).toFixed(1),
      reachZone2Rate: +(runs.filter((r) => r.zoneReached >= 2).length / n * 100).toFixed(1),
      reachZone3Rate: +(runs.filter((r) => r.zoneReached >= 3).length / n * 100).toFixed(1),
      avgSteps: avg((r) => r.steps),
      avgBattles: avg((r) => r.battles),
      avgCaptures: avg((r) => r.captures),
      avgBossWins: avg((r) => r.bossWins),
      avgLosses: avg((r) => r.losses),
      avgBossTries: avg((r) => r.bossBattles),
      bossClearRate: [0, 1, 2].map((z) => +(runs.filter((r) => r.bossWinsByZone[z] > 0).length / n * 100).toFixed(1)),
      bossFirstTryRate: [0, 1, 2].map((z) => { const tr = runs.filter((r) => r.bossWinsByZone[z] > 0); return tr.length ? +(tr.filter((r) => r.bossTries[z] === 1).length / tr.length * 100).toFixed(1) : 0; }),
      avgTrainerLv: avg((r) => r.trainerLv),
      avgTeamSize: avg((r) => r.teamSize),
    };
  }
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exit(0);
}
if (require.main === module) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
module.exports = { POLICIES, fight, runCampaign, eff, dmgRank };