// tools/sim_corridor.js — 光渊回廊数值仿真：先用原策略打通关（得到真实通关存档），
// 再从该存档进入回廊，用同样风格的策略一路「继续深入」直到全灭，看能走多深。
// 运行：node tools/sim_corridor.js [种子数=24] [每档回廊轮数=3] [层数上限=25]
'use strict';
const { loadGame, mulberry32 } = require('./sim_core');
const { POLICIES, fight, eff, dmgRank } = require('./simulate');

const SEEDS = Number(process.argv[2] || 24);
const RUNS = Number(process.argv[3] || 3);
const MAX_FLOOR = Number(process.argv[4] || 25);

const netIdx = (G, b) => G.SPECIES_MAP[b.ally.species].moves.findIndex((m) => m.type === 'psychic');
const utilIdx = (G, b) => G.SPECIES_MAP[b.ally.species].moves.findIndex((m) => m.type === 'utility');

async function runCampaignKeep(policyKey, seed) {
  const G = loadGame(mulberry32(seed));
  const st = G.newState();
  G.setState(st);
  G.setBattle({ active: false });
  const P = POLICIES[policyKey];
  let steps = 0;
  while (steps < P.maxSteps && !st.cleared) {
    steps++;
    G.exploreStep();
    if (!G.battle.active) continue;
    await fight(G, P, G.battle);
  }
  return { G, st, cleared: !!st.cleared, trainerLv: st.trainerLv, teamSize: st.collection.length };
}

function pickAction(G, P) {
  const b = G.battle, e = b.enemy, a = b.ally;
  const hpRatio = e.hp / e.maxHp, aRatio = a.hp / a.maxHp;
  const dmg = dmgRank(G, b);
  const uIdx = utilIdx(G, b);
  if (P.useUtility) {
    const curAdv = eff({ type: G.SPECIES_MAP[a.species].dim }, G.SPECIES_MAP[e.species]);
    if (curAdv < 1) {
      const best = G.state.collection
        .filter((m) => m.hp > m.maxHp * 0.55 && m.uid !== a.uid)
        .map((m) => ({ m, adv: eff({ type: G.SPECIES_MAP[m.species].dim }, G.SPECIES_MAP[e.species]), atk: m.atk }))
        .filter((x) => x.adv > curAdv)
        .sort((x, y) => (y.adv * y.atk) - (x.adv * x.atk))[0];
      if (best) return { kind: 'swap', uid: best.m.uid };
    }
  }
  if (P.useHeal && aRatio < (P.useUtility ? 0.45 : 0.35) && G.state.potions > 0) return { kind: 'heal' };
  if (P.useUtility && uIdx >= 0 && b.round <= 2 && b.ep >= 1 && hpRatio > 0.5) {
    const um = G.SPECIES_MAP[a.species].moves[uIdx];
    if (um.buff) return { kind: 'move', i: uIdx };
  }
  if (dmg.length) return { kind: 'move', i: dmg[0].i };
  if (uIdx >= 0) return { kind: 'move', i: uIdx };
  return { kind: 'move', i: 0 };
}

// 执行一个动作；如果这一步通关并弹出了「继续/离开」选择，就按 decision 选。
async function act(G, P, decision) {
  const a = pickAction(G, P);
  const p = a.kind === 'heal' ? G.doHeal() : a.kind === 'swap' ? G.doSwap(a.uid) : G.doPlayerMove(a.i);
  let settled = false;
  p.then(() => { settled = true; });
  for (let k = 0; k < 3000 && !settled; k++) await Promise.resolve();
  if (settled) return false;
  const ok = G.corridorChoose(decision);
  if (!ok) throw new Error('corridor stuck without a pending choice');
  await p;
  return true;
}

async function corridorRun(G, P) {
  G.startCorridor();
  let guard = 0;
  while (G.battle.active && guard++ < 600) {
    const b = G.battle;
    const decision = b.enemy.corridorFloor >= MAX_FLOOR ? 'leave' : 'next';
    await act(G, P, decision);
  }
  return G.state.corridor.best;
}

async function main() {
  const out = {};
  for (const key of ['balanced', 'expert']) {
    const P = POLICIES[key];
    const depths = [];
    const clearedRuns = [];
    for (let i = 0; i < SEEDS; i++) {
      const seed = 20261227 + i * 7919;
      const c = await runCampaignKeep(key, seed);
      if (!c.cleared) continue;
      const runs = [];
      for (let r = 0; r < RUNS; r++) runs.push(await corridorRun(c.G, P));
      depths.push(...runs);
      clearedRuns.push({ seed, trainerLv: c.trainerLv, teamSize: c.teamSize, runs });
    }
    const n = depths.length;
    const avg = +(depths.reduce((a, b) => a + b, 0) / Math.max(1, n)).toFixed(2);
    const dist = {};
    depths.forEach((d) => { dist[d] = (dist[d] || 0) + 1; });
    out[key] = {
      clearedCampaigns: clearedRuns.length,
      corridorRuns: n,
      avgDepth: avg,
      maxDepth: Math.max(0, ...depths),
      reached5: depths.filter((d) => d >= 5).length,
      reached10: depths.filter((d) => d >= 10).length,
      reached15: depths.filter((d) => d >= 15).length,
      dist,
      sample: clearedRuns.slice(0, 4),
    };
    console.log(key, JSON.stringify(out[key]));
  }
  console.log('SUMMARY ' + JSON.stringify(out));
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
