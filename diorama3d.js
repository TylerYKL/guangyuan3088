// 光渊纪元 3088 · Three.js 三维舞台（diorama3d.js）
// 只使用 Three.js r160（vendor/three.module.js），无其它建模工具。
//
// 建模对象与外观：
//   1) 地下城广场：圆环石台、能量核心底座、传送门拱门、立柱（带霓虹灯带）、悬浮广告牌、
//      管线弯头、悬浮水晶、栏杆。B-01 锈熄街区（暖橙）/ B-02 冷却中枢（青蓝）/ B-03 裂隙深渊（紫）/ B-04 晨昏残响（金红）。
//   2) 训练师 Kael：黑色短发 + 战术目镜、黑色连帽夹克 + 工装裤护膝 + 战术靴、
//      腕表 / 腰挂终端、左手匕首。受击/出招/欢呼有动作反馈。
//   3) 同伴怪兽「微光萤」：暖橙发光球形身体、额头三枚光斑、尖耳+触角、圆眼高光、腮红、
//      短手短脚、尾灯；会浮动呼吸。
//   4) 特效：光尘粒子群、能量光束、冲击环、区域切换彩色光柱。
// ============================================================================

import * as THREE from 'three';

// 战斗倍速（game.js 的 setBattleSpeed 写入 window.__BATTLE_SPEED）：战斗动画/特效/训练师反应按倍速加速
const battleSpeedOf = () => (typeof window !== 'undefined' && window.__BATTLE_SPEED) || 1;

// 3D 舞台与游戏本体的正式桥接（由 game.js 注册；?dev=1 时 __GY 仅作为仿真回退）
const gameHost = () => window.__GY_BRIDGE || window.__GY;

// 2026-12 视觉对齐《雾锁山门》：墨金（暖灯/烛火）+ 冷夜（暗部/夜雾）的互补配色，
// 四区以 暖金 / 青霜 / 紫电 / 金红 区分，但压低霓虹饱和、拉高空气感。
const THEMES = {
  'B-01': {
    sky: 0x0b0a10, fog: 0x0e0c14, ground: 0x1a1720, ground2: 0x2a2432,
    accent: 0xe3b76a, accent2: 0xc9a45c, rim: 0x6b7fb0, portal: 0xffd48a, crystal: 0xd9a95c,
    moon: 0x6b7fb0, hemi: 0x3a3446
  },
  'B-02': {
    sky: 0x081016, fog: 0x0b1218, ground: 0x14202a, ground2: 0x223744,
    accent: 0x9fd3dc, accent2: 0x6fb0c4, rim: 0x4d8aa0, portal: 0xb8e8f0, crystal: 0x9fd3dc,
    moon: 0x4d8aa0, hemi: 0x2a3c48
  },
  'B-03': {
    sky: 0x0e0a18, fog: 0x120d1e, ground: 0x1c1630, ground2: 0x2e2350,
    accent: 0xc0a2e8, accent2: 0x8f6fcf, rim: 0x6a54a8, portal: 0xe0cff5, crystal: 0xb99be8,
    moon: 0x8068c8, hemi: 0x3a2e5a
  },
  'B-04': {
    sky: 0x160b0c, fog: 0x1c0e10, ground: 0x241418, ground2: 0x3c2024,
    accent: 0xffb08a, accent2: 0xd8845a, rim: 0xa85a44, portal: 0xffd8b0, crystal: 0xffb08a,
    moon: 0xe08a5a, hemi: 0x4a2c26
  },
};

// 阶段 10：地图扩大（14.4×10.4 → 23.4×17.4）+ 四角建筑。
// 尺寸集中在这里：地面、围墙、碰撞边界、镜头遮挡、光尘/雾的范围都从 MAP 取。
const MAP = {
  floorW: 23.4, floorD: 17.4,
  hw: 11.5, hd: 8.5,           // 墙内沿 = 可行走边界（再减去玩家半径）
  wallX: 11.71, wallZ: 8.71,   // 墙体中心线（厚 0.42）
  gateZ: -9.7,                 // 北侧凹室中心（传送门拱门）
  doorZ0: -10.9,               // 凹室最北端
};
// 四角建筑：每区 4 栋，位置与占地一致（碰撞统一），外观与名字按区域不同。
// x,z 为中心；w×d 为占地；h 为墙身高度；top 为镜头遮挡用的总高；front 为门脸朝向（s 南 / n 北）。
const BUILDINGS = {
  'B-01': [
    { x: -9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.55, top: 3.6, kind: 'block', name: '锈熄宿舍', front: 's', rows: 3, cols: 4 },
    { x: 9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.0, top: 4.4, kind: 'tower', name: '旧钟楼', front: 's' },
    { x: -9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.1, top: 3.0, kind: 'shop', name: '补给站', front: 'n' },
    { x: 9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.35, top: 3.4, kind: 'block', name: '旧仓库', front: 'n', rows: 2, cols: 3 },
  ],
  'B-02': [
    { x: -9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.0, top: 4.4, kind: 'tower', name: '冷却塔', front: 's' },
    { x: 9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.45, top: 3.5, kind: 'block', name: '管线机房', front: 's', rows: 2, cols: 4 },
    { x: -9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.1, top: 3.0, kind: 'shop', name: '控制室', front: 'n' },
    { x: 9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.0, top: 3.2, kind: 'tank', name: '储液罐', front: 'n' },
  ],
  'B-03': [
    { x: -9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.0, top: 4.4, kind: 'tower', name: '观星塔', front: 's' },
    { x: 9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.2, top: 3.4, kind: 'temple', name: '裂隙圣殿', front: 's' },
    { x: -9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.35, top: 3.4, kind: 'block', name: '守望者石屋', front: 'n', rows: 2, cols: 3 },
    { x: 9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.2, top: 3.4, kind: 'temple', name: '祭坛遗址', front: 'n' },
  ],
  'B-04': [
    { x: -9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.0, top: 4.4, kind: 'tower', name: '晨昏灯塔', front: 's' },
    { x: 9.7, z: -7.08, w: 3.8, d: 2.8, h: 2.2, top: 3.4, kind: 'temple', name: '双辉圣殿', front: 's' },
    { x: -9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.35, top: 3.4, kind: 'block', name: '余响驿站', front: 'n', rows: 2, cols: 3 },
    { x: 9.7, z: 7.08, w: 3.8, d: 2.8, h: 2.2, top: 3.4, kind: 'temple', name: '残响祭坛', front: 'n' },
  ],
};
// 镜头遮挡用的建筑矩形（三区位置一致，top 取三区里最高的那栋）
const BUILDING_RECTS = (() => {
  const out = [], keys = Object.keys(BUILDINGS);
  for (let i = 0; i < 4; i++) {
    const list = keys.map((k) => BUILDINGS[k][i]).filter(Boolean);
    if (!list.length) continue;
    const b = list[0];
    out.push({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2, top: Math.max(...list.map((x) => x.top || x.h + 1.2)) });
  }
  return out;
})();

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOutBack = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* ---------------- 材质工厂 ---------------- */
function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.55,
    metalness: o.metal ?? 0.25,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.ei ?? 1,
    transparent: o.transparent ?? false,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
}
function glowMat(color, ei = 2.0, o = {}) {
  return mat(color, { rough: 0.3, metal: 0.1, emissive: color, ei, ...o });
}
function addMesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const mm = new THREE.Mesh(geo, material);
  mm.position.set(x, y, z);
  mm.castShadow = true;
  mm.receiveShadow = true;
  parent.add(mm);
  return mm;
}
function grp(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
}

/* ================================================================
 * 0. 程序内骨骼蒙皮工具（SkinRig）
 *    - Bone 搭骨架：位置/旋转都以「模型空间 rest 姿态」书写，自动换算成父骨骼局部坐标
 *    - 几何体顶点写入 skinIndex / skinWeight 绑定到骨骼（支持两骨骼平滑混合）
 *    - 同材质部件合并为一个 SkinnedMesh；多材质拆成多个共享同一骨架的 SkinnedMesh
 *    - 全部在运行时生成，不引入任何外部模型文件（保持零依赖）
 * ================================================================ */
function SkinRig() {
  const bones = [];
  const byName = {};
  const restWorld = new Map();      // Bone -> 模型空间 rest 矩阵
  const rootBone = new THREE.Bone();
  rootBone.name = 'rigRoot';
  bones.push(rootBone);
  byName.rigRoot = rootBone;
  restWorld.set(rootBone, new THREE.Matrix4());
  const buckets = new Map();        // material -> { material, chunks: [] }
  let pieceCount = 0;
  let vertCount = 0;

  const eulerOf = (o) => new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
  function composeLocal(x, y, z, o = {}) {
    const sc = o.scale;
    const s = Array.isArray(sc) ? new THREE.Vector3(sc[0], sc[1], sc[2]) : new THREE.Vector3().setScalar(sc == null ? 1 : sc);
    return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(eulerOf(o)), s);
  }

  // 定义骨骼（模型空间 rest 姿态）
  function bone(name, parentName, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (byName[name]) throw new Error('SkinRig: 重复骨骼 ' + name);
    const b = new THREE.Bone();
    b.name = name;
    const parent = (parentName && byName[parentName]) || rootBone;
    const pm = restWorld.get(parent);
    b.position.set(x, y, z).applyMatrix4(pm.clone().invert());
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    const pq = new THREE.Quaternion();
    pm.decompose(new THREE.Vector3(), pq, new THREE.Vector3());
    b.quaternion.copy(pq.invert().multiply(q));
    parent.add(b);
    restWorld.set(b, pm.clone().multiply(new THREE.Matrix4().compose(b.position, b.quaternion, b.scale)));
    byName[name] = b;
    bones.push(b);
    b.userData.rest = { x, y, z, rx, ry, rz };
    return b;
  }

  // 骨骼局部坐标点 → 模型空间 rest 坐标（用于给挂在旋转骨骼上的部件定支点）
  function point(boneName, x = 0, y = 0, z = 0) {
    const m = restWorld.get(byName[boneName]);
    if (!m) throw new Error('SkinRig: 未知骨骼 ' + boneName);
    return new THREE.Vector3(x, y, z).applyMatrix4(m);
  }

  // 直接以模型空间矩阵放置（例如沿球面法线朝向的光斑）
  function addMatrix(geo, material, boneName, matrix, opts = {}) {
    return addChunk(geo, material, boneName, matrix, opts);
  }
  // 把模型空间坐标换算到某根骨骼的局部坐标（用于挂在已旋转骨骼上的部件）
  function toLocal(boneName, x, y, z) {
    const m = restWorld.get(byName[boneName]);
    return new THREE.Vector3(x, y, z).applyMatrix4(m.clone().invert());
  }

  function addChunk(geo, material, boneName, matrix, opts = {}) {
    const b = byName[boneName];
    if (!b) throw new Error('SkinRig: 未知骨骼 ' + boneName);
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(matrix);
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const n = pos.count;
    const idx = new Uint16Array(n * 4);
    const wgt = new Float32Array(n * 4);
    const bi = bones.indexOf(b);
    let oi = -1, axis = 1, from = 0, to = 0;
    if (opts.blend) {
      const ob = byName[opts.blend.bone];
      if (!ob) throw new Error('SkinRig: 未知混合骨骼 ' + opts.blend.bone);
      oi = bones.indexOf(ob);
      axis = opts.blend.axis === 'x' ? 0 : opts.blend.axis === 'z' ? 2 : 1;
      from = opts.blend.from; to = opts.blend.to;
    }
    const arr = pos.array;
    for (let i = 0; i < n; i++) {
      idx[i * 4] = bi;
      if (oi >= 0) {
        const v = arr[i * 3 + axis];
        let w = (v - to) / (from - to);
        w = w < 0 ? 0 : w > 1 ? 1 : w;
        w = w * w * (3 - 2 * w);            // smoothstep：关节处平滑过渡
        idx[i * 4 + 1] = oi;
        wgt[i * 4] = w; wgt[i * 4 + 1] = 1 - w;
      } else {
        wgt[i * 4] = 1;
      }
    }
    let bucket = buckets.get(material);
    if (!bucket) { bucket = { material, chunks: [] }; buckets.set(material, bucket); }
    bucket.chunks.push({ pos: pos.array, nor: nor ? nor.array : null, uv: uv ? uv.array : null, idx, wgt, n });
    pieceCount++; vertCount += n;
    g.dispose();
    return matrix;
  }

  // 模型空间摆放（x,y,z + 旋转/缩放选项），绑定到 boneName
  function add(geo, material, boneName, x = 0, y = 0, z = 0, opts = {}) {
    return addChunk(geo, material, boneName, composeLocal(x, y, z, opts), opts);
  }
  // 骨骼局部空间摆放（相对骨骼 rest 原点）
  function addLocal(geo, material, boneName, x = 0, y = 0, z = 0, opts = {}) {
    const m = restWorld.get(byName[boneName]).clone().multiply(composeLocal(x, y, z, opts));
    return addChunk(geo, material, boneName, m, opts);
  }

  function build(name = 'rig') {
    const group = new THREE.Group();
    group.name = name;
    group.add(rootBone);
    const meshes = [];
    for (const bucket of buckets.values()) {
      const chunks = bucket.chunks;
      let total = 0, hasUv = true;
      for (const c of chunks) { total += c.n; if (!c.uv) hasUv = false; }
      const pos = new Float32Array(total * 3);
      const nor = new Float32Array(total * 3);
      const uv = new Float32Array(total * 2);
      const idx = new Uint16Array(total * 4);
      const wgt = new Float32Array(total * 4);
      let o = 0;
      for (const c of chunks) {
        pos.set(c.pos, o * 3);
        if (c.nor) nor.set(c.nor, o * 3);
        if (c.uv) uv.set(c.uv, o * 2);
        idx.set(c.idx, o * 4);
        wgt.set(c.wgt, o * 4);
        o += c.n;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (hasUv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
      geo.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));
      geo.computeBoundingSphere();
      const mesh = new THREE.SkinnedMesh(geo, bucket.material);
      mesh.name = name + ':' + (bucket.material.name || 'mat');
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;   // 蒙皮后的包围盒由骨骼决定，关闭视锥剔除避免误裁
      group.add(mesh);
      meshes.push(mesh);
    }
    // 骨架逆矩阵必须按 rest 姿态计算：此刻 group 尚未移动/旋转
    group.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(bones);
    for (const m of meshes) m.bind(skeleton);
    return { group, meshes, skeleton, bones: byName, boneList: bones, pieces: pieceCount, verts: vertCount };
  }

  return { bone, add, addLocal, addMatrix, point, toLocal, build, bones: byName };
}

/* ================================================================
 * 一、建模：训练师「Kael」—— 骨骼蒙皮角色
 *    黑色短发、战术目镜、黑色连帽夹克、内搭、工装裤+护膝、
 *    黑色战术靴（鞋底蓝光）、腰间挂件/怀表、左手匕首、手环。
 *    25 根骨骼：hips / spine / chest / head / 双臂 / 双腿 / 披风 / 武器 / 眼睛
 * ================================================================ */
function buildTrainer() {
  const rig = SkinRig();

  // —— 骨架（rest 姿态：模型空间，+z 为角色正面）——
  rig.bone('hips', null, 0, 0.86, 0);
  rig.bone('spine', 'hips', 0, 1.0, 0);
  rig.bone('chest', 'spine', 0, 1.2, 0);
  rig.bone('head', 'chest', 0, 1.5, 0);
  rig.bone('armL', 'chest', -0.31, 1.27, 0);
  rig.bone('foreArmL', 'armL', -0.39, 1.03, 0.02);
  rig.bone('handL', 'foreArmL', -0.445, 0.80, 0.035);
  rig.bone('armR', 'chest', 0.31, 1.27, 0);
  rig.bone('foreArmR', 'armR', 0.39, 1.03, 0.02);
  rig.bone('handR', 'foreArmR', 0.445, 0.80, 0.035);
  rig.bone('thighL', 'hips', -0.125, 0.82, 0);
  rig.bone('shinL', 'thighL', -0.125, 0.5, 0);
  rig.bone('footL', 'shinL', -0.125, 0.16, 0.02);
  rig.bone('thighR', 'hips', 0.125, 0.82, 0);
  rig.bone('shinR', 'thighR', 0.125, 0.5, 0);
  rig.bone('footR', 'shinR', 0.125, 0.16, 0.02);
  rig.bone('cape', 'chest', 0, 1.13, -0.17);
  rig.bone('capeTip', 'cape', 0, 0.92, -0.185);
  rig.bone('weapon', 'handL', -0.44, 0.78, 0.06, 0.12, 0, 0.35);
  const orbP = rig.point('weapon', 0, 0.11, 0);
  rig.bone('orb', 'weapon', orbP.x, orbP.y, orbP.z);
  rig.bone('orbRing', 'weapon', orbP.x, orbP.y, orbP.z, Math.PI / 2, 0, 0);
  rig.bone('core', 'chest', 0, 1.11, 0.228);
  rig.bone('coreHalo', 'chest', 0, 1.11, 0.228);
  rig.bone('eye', 'head', 0.07, 1.552, 0.176);

  // —— 材质：以黑灰为主，点缀冷蓝屏幕光 ——
  const jacket = mat(0x1c1d20, { rough: 0.62, metal: 0.12 });
  const jacketDark = mat(0x131417, { rough: 0.7, metal: 0.08 });
  const collarMat = mat(0x131417, { rough: 0.7, metal: 0.08, side: THREE.DoubleSide });
  const tee = mat(0x2a2c30, { rough: 0.78, metal: 0.04 });
  const pants = mat(0x191a1d, { rough: 0.72, metal: 0.06 });
  const padMat = mat(0x101114, { rough: 0.5, metal: 0.2 });
  const bootMat = mat(0x141518, { rough: 0.55, metal: 0.15 });
  const soleMat = mat(0x0a0b0c, { rough: 0.8, metal: 0.05 });
  const skin = mat(0xd8a98a, { rough: 0.62, metal: 0.02 });
  const hair = mat(0x111214, { rough: 0.5, metal: 0.05 });
  const metal = mat(0x2e3238, { rough: 0.38, metal: 0.72 });
  const metalLight = mat(0x8a9198, { rough: 0.3, metal: 0.85 });
  const blueGlow = glowMat(0x39c8ff, 1.8);
  const screenGreen = glowMat(0x8fe8c8, 0.9);
  const strapMat = mat(0x0d0e10, { rough: 0.6, metal: 0.1 });
  const visorMat = mat(0x1e2226, { rough: 0.35, metal: 0.7 });
  const visorFrameMat = mat(0x15181b, { rough: 0.3, metal: 0.75 });
  const lensRingMat = mat(0x0e1114, { rough: 0.28, metal: 0.8 });
  const lensMat = mat(0x1d6fa0, { rough: 0.2, metal: 0.4, emissive: 0x2aa8e0, ei: 0.9 });
  const lensEdgeMat = mat(0x4a5560, { rough: 0.3, metal: 0.8 });
  const eyeMat = mat(0x14161a, { rough: 0.3, metal: 0.1 });
  const whiteMat = mat(0xffffff, { rough: 0.2, metal: 0 });
  const badgeMat = mat(0xd8cfb4, { rough: 0.45, metal: 0.3 });
  const mouthMat = mat(0x9a5f52, { rough: 0.65, metal: 0.05 });
  const scarMat = mat(0x9a6052, { rough: 0.7, metal: 0.02 });
  const watchMat = mat(0x16181c, { rough: 0.3, metal: 0.6 });
  const terminalMat = mat(0x24282c, { rough: 0.35, metal: 0.5 });

  // 躯干混合：胸口以上跟 chest，腰以下跟 spine（关节处平滑过渡）
  const torsoBlend = { bone: 'spine', axis: 'y', from: 1.32, to: 1.02 };

  // —— 双腿：大腿/小腿（两骨骼混合）+ 护膝 + 战术靴 ——
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    rig.add(new THREE.CapsuleGeometry(0.095, 0.5, 4, 12), pants, 'thigh' + k, s * 0.125, 0.47, 0,
      { blend: { bone: 'shin' + k, axis: 'y', from: 0.58, to: 0.44 } });
    rig.add(new THREE.BoxGeometry(0.13, 0.16, 0.06), jacketDark, 'thigh' + k, s * 0.155, 0.49, 0.085);           // 裤袋
    rig.add(new THREE.BoxGeometry(0.17, 0.17, 0.07), padMat, 'thigh' + k, s * 0.125, 0.56, 0.075,
      { blend: { bone: 'shin' + k, axis: 'y', from: 0.62, to: 0.50 } });                                          // 护膝
    rig.add(new THREE.CylinderGeometry(0.11, 0.12, 0.14, 12), bootMat, 'shin' + k, s * 0.125, 0.19, 0.01,
      { blend: { bone: 'foot' + k, axis: 'y', from: 0.26, to: 0.14 } });                                          // 靴筒
    rig.add(new THREE.BoxGeometry(0.21, 0.14, 0.34), bootMat, 'foot' + k, s * 0.125, 0.085, 0.055);              // 鞋身
    rig.add(new THREE.BoxGeometry(0.225, 0.045, 0.36), soleMat, 'foot' + k, s * 0.125, 0.022, 0.055);            // 鞋底
    rig.add(new THREE.BoxGeometry(0.1, 0.022, 0.035), blueGlow, 'foot' + k, s * 0.125, 0.05, 0.21);              // 鞋底灯
  }

  // —— 腰带 + 腰间挂件（跟 hips）——
  rig.add(new THREE.TorusGeometry(0.205, 0.022, 8, 26), strapMat, 'hips', 0, 0.84, 0, { rx: Math.PI / 2 });
  rig.add(new THREE.BoxGeometry(0.07, 0.06, 0.04), metal, 'hips', 0, 0.84, 0.205);
  rig.add(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10), metal, 'hips', -0.2, 0.74, 0.1);
  rig.add(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 10), metalLight, 'hips', -0.2, 0.9, 0.1);
  rig.add(new THREE.BoxGeometry(0.09, 0.13, 0.035), terminalMat, 'hips', 0.2, 0.76, 0.09);
  rig.add(new THREE.BoxGeometry(0.06, 0.085, 0.012), screenGreen, 'hips', 0.2, 0.76, 0.114);
  rig.add(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 8), metal, 'hips', 0.22, 0.9, 0.05);

  // —— 躯干：内搭 T 恤 + 连帽夹克（胸口以下与 spine 混合）——
  rig.add(new THREE.CapsuleGeometry(0.2, 0.32, 6, 16), tee, 'chest', 0, 1.12, 0, { scale: [1, 1, 0.7], blend: torsoBlend });
  rig.add(new THREE.CapsuleGeometry(0.25, 0.36, 6, 18), jacket, 'chest', 0, 1.11, -0.005, { scale: [1, 1, 0.72], blend: torsoBlend });
  rig.add(new THREE.BoxGeometry(0.035, 0.38, 0.03), jacketDark, 'chest', -0.075, 1.10, 0.185, { rx: -0.05, blend: torsoBlend });
  rig.add(new THREE.BoxGeometry(0.035, 0.38, 0.03), jacketDark, 'chest', 0.075, 1.10, 0.185, { rx: -0.05, blend: torsoBlend });
  rig.add(new THREE.CylinderGeometry(0.15, 0.17, 0.09, 18, 1, true), collarMat, 'chest', 0, 1.34, -0.01);
  rig.add(new THREE.CylinderGeometry(0.225, 0.24, 0.08, 16), jacket, 'spine', 0, 0.86, 0, { scale: [1, 1, 0.74] });
  rig.add(new THREE.BoxGeometry(0.075, 0.11, 0.02), metalLight, 'chest', 0, 1.08, 0.205, { blend: torsoBlend });
  rig.add(new THREE.BoxGeometry(0.05, 0.075, 0.012), badgeMat, 'chest', 0, 1.08, 0.216, { blend: torsoBlend });
  rig.add(new THREE.BoxGeometry(0.008, 0.16, 0.008), strapMat, 'chest', 0, 1.20, 0.2, { blend: torsoBlend });
  for (const s of [-1, 1]) {
    rig.add(new THREE.BoxGeometry(0.05, 0.3, 0.04), strapMat, 'chest', s * 0.17, 1.16, 0.16, { rx: 0.12, blend: torsoBlend });
    rig.add(new THREE.SphereGeometry(0.115, 16, 12), jacket, 'chest', s * 0.3, 1.26, 0, { scale: [1.05, 0.85, 1] });
  }
  rig.add(new THREE.SphereGeometry(0.17, 18, 12), jacket, 'chest', 0, 1.28, -0.16, { scale: [1.15, 0.85, 0.8] });

  // —— 手臂：上臂/前臂（两骨骼混合）+ 袖口 + 手 + 右腕表 ——
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    rig.add(new THREE.CapsuleGeometry(0.075, 0.34, 4, 12), jacket, 'arm' + k, s * 0.37, 1.03, 0.02,
      { rz: s * 0.2, blend: { bone: 'foreArm' + k, axis: 'y', from: 1.13, to: 0.93 } });
    rig.add(new THREE.CylinderGeometry(0.08, 0.075, 0.07, 12), jacketDark, 'foreArm' + k, s * 0.42, 0.86, 0.03);
    rig.add(new THREE.SphereGeometry(0.07, 12, 10), skin, 'hand' + k, s * 0.445, 0.77, 0.035);
  }
  rig.add(new THREE.BoxGeometry(0.1, 0.11, 0.05), jacketDark, 'armR', 0.39, 1.11, 0.06);
  rig.add(new THREE.TorusGeometry(0.082, 0.018, 8, 18), metal, 'foreArmR', 0.42, 0.86, 0.03, { rz: 0.2 });
  rig.add(new THREE.BoxGeometry(0.075, 0.06, 0.03), watchMat, 'foreArmR', 0.47, 0.86, 0.075);
  rig.add(new THREE.BoxGeometry(0.05, 0.035, 0.012), blueGlow, 'foreArmR', 0.47, 0.86, 0.092);

  // —— 头部：黑色短发 + 脸 + 战术目镜（跟 head）——
  rig.add(new THREE.SphereGeometry(0.185, 28, 22), skin, 'head', 0, 1.56, 0.015, { scale: [0.95, 1.02, 0.95] });
  rig.add(new THREE.SphereGeometry(0.125, 16, 12), skin, 'head', 0, 1.465, 0.05, { scale: [1, 0.9, 0.9] });
  rig.add(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 12), skin, 'chest', 0, 1.37, 0);            // 脖子跟 chest
  for (const s of [-1, 1]) {
    rig.add(new THREE.SphereGeometry(0.045, 10, 8), skin, 'head', s * 0.175, 1.55, 0, { scale: [0.5, 0.9, 0.7] });
    rig.add(new THREE.SphereGeometry(0.06, 12, 10), hair, 'head', s * 0.168, 1.59, 0.02, { scale: [0.55, 1.1, 0.95] });
  }
  rig.add(new THREE.SphereGeometry(0.197, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 'head', 0, 1.575, -0.005, { scale: [0.98, 0.98, 1.0] });
  rig.add(new THREE.SphereGeometry(0.185, 20, 14), hair, 'head', 0, 1.57, -0.045, { scale: [0.95, 0.92, 0.9] });
  rig.add(new THREE.SphereGeometry(0.085, 14, 10), hair, 'head', -0.085, 1.67, 0.135, { scale: [1.2, 0.62, 0.72], rz: 0.35, rx: 0.3 });
  rig.add(new THREE.SphereGeometry(0.095, 14, 10), hair, 'head', 0.0, 1.68, 0.145, { scale: [1.15, 0.62, 0.72], rx: 0.35 });
  rig.add(new THREE.SphereGeometry(0.085, 14, 10), hair, 'head', 0.09, 1.665, 0.13, { scale: [1.2, 0.6, 0.72], rz: -0.35, rx: 0.3 });
  rig.add(new THREE.ConeGeometry(0.03, 0.1, 6), hair, 'head', 0.02, 1.765, 0.03, { rx: -0.3, rz: -0.25 });
  // 战术目镜
  rig.add(new THREE.BoxGeometry(0.36, 0.06, 0.05), visorMat, 'head', 0, 1.615, 0.16);
  rig.add(new THREE.BoxGeometry(0.14, 0.075, 0.055), visorFrameMat, 'head', -0.075, 1.605, 0.172);
  rig.add(new THREE.CylinderGeometry(0.055, 0.06, 0.055, 20), lensRingMat, 'head', -0.075, 1.595, 0.2, { rx: Math.PI / 2 });
  rig.add(new THREE.CylinderGeometry(0.038, 0.038, 0.014, 20), lensMat, 'head', -0.075, 1.595, 0.232, { rx: Math.PI / 2 });
  rig.add(new THREE.TorusGeometry(0.045, 0.005, 6, 24), lensEdgeMat, 'head', -0.075, 1.595, 0.241);
  for (const s of [-1, 1]) rig.add(new THREE.BoxGeometry(0.028, 0.05, 0.2), visorFrameMat, 'head', s * 0.172, 1.615, 0.04);
  rig.add(new THREE.BoxGeometry(0.018, 0.012, 0.01), blueGlow, 'head', 0.05, 1.62, 0.186);
  // 露出的眼睛（绑定 eye 骨骼，眨眼 = 骨骼缩放）
  rig.add(new THREE.SphereGeometry(0.026, 14, 12), eyeMat, 'eye', 0.07, 1.552, 0.176, { scale: [1.25, 0.8, 0.45] });
  rig.add(new THREE.SphereGeometry(0.007, 8, 8), whiteMat, 'eye', 0.078, 1.56, 0.19);
  rig.add(new THREE.BoxGeometry(0.07, 0.013, 0.02), hair, 'head', 0.07, 1.605, 0.178, { rz: 0.14 });
  rig.add(new THREE.SphereGeometry(0.014, 10, 8), skin, 'head', 0, 1.525, 0.2, { scale: [0.9, 1.1, 0.8] });
  rig.add(new THREE.BoxGeometry(0.05, 0.01, 0.02), mouthMat, 'head', 0.004, 1.455, 0.182);
  rig.add(new THREE.BoxGeometry(0.03, 0.007, 0.01), scarMat, 'head', 0.118, 1.51, 0.155, { rz: -0.6 });

  // —— 夹克后摆：两骨骼混合（cape → capeTip），随行走/待机飘动 ——
  const capeMat = mat(0x1c1d20, { rough: 0.66, metal: 0.1, side: THREE.DoubleSide });
  const capeInnerMat = mat(0x121316, { rough: 0.72, metal: 0.06, side: THREE.DoubleSide });
  const capeBlend = { bone: 'capeTip', axis: 'y', from: 1.05, to: 0.80 };
  rig.add(new THREE.PlaneGeometry(0.5, 0.42, 8, 8), capeMat, 'cape', 0, 0.92, -0.18, { rx: 0.14, blend: capeBlend });
  rig.add(new THREE.PlaneGeometry(0.42, 0.34, 8, 8), capeInnerMat, 'cape', 0, 0.92, -0.2, { rx: 0.14, blend: capeBlend });

  // —— 左手匕首（绑定 weapon 骨骼，随左手一起动）——
  rig.addLocal(new THREE.CylinderGeometry(0.024, 0.028, 0.16, 10), mat(0x1a1c20, { rough: 0.5, metal: 0.3 }), 'weapon', 0, 0.02, 0);
  rig.addLocal(new THREE.BoxGeometry(0.1, 0.03, 0.035), metal, 'weapon', 0, 0.1, 0);
  rig.addLocal(new THREE.ConeGeometry(0.05, 0.34, 4), metalLight, 'weapon', 0, -0.18, 0, { rx: Math.PI, scale: [1, 1, 0.35] });
  rig.addLocal(new THREE.BoxGeometry(0.012, 0.22, 0.03), metal, 'weapon', 0, -0.16, 0.012);
  rig.addLocal(new THREE.SphereGeometry(0.022, 10, 8), blueGlow, 'orb', 0, 0, 0);
  rig.addLocal(new THREE.TorusGeometry(0.035, 0.007, 6, 16), glowMat(0x39c8ff, 1.0), 'orbRing', 0, 0, 0);
  const staffLight = new THREE.PointLight(0x39c8ff, 0.5, 2.6, 2);
  staffLight.position.set(0, 0.11, 0);
  rig.bones.weapon.add(staffLight);

  // —— 胸口工牌微光（绑定 core / coreHalo 骨骼，呼吸脉动）——
  rig.add(new THREE.BoxGeometry(0.016, 0.016, 0.012), blueGlow, 'core', 0, 1.11, 0.228);
  rig.add(new THREE.TorusGeometry(0.022, 0.004, 6, 18), glowMat(0x39c8ff, 0.5), 'coreHalo', 0, 1.11, 0.228);

  const built = rig.build('trainer');
  built.group.userData.rig = { bones: built.bones, skeleton: built.skeleton, meshes: built.meshes, lights: { weaponLight: staffLight }, pieces: built.pieces, verts: built.verts };
  return built.group;
}

/* ================================================================
 * 二、建模：同伴怪兽 —— 骨骼蒙皮（8 种形态 + 进化态）
 *    骨架：body → head → (eyeL/eyeR, earL/earR, dome, crown, antennaL/R)
 *          body → (tail, wingL/R, armL/R, footL/R, fin)
 * ================================================================ */
function buildMonster(speciesId = 'lumi', opts = {}) {
  const sp = speciesId || 'lumi';
  const light = (sp === 'lumi' || sp === 'glint' || sp === 'mirus' || sp === 'solara');
  const evolved = !!opts.evolved;

  // —— 调色板：光系暖金 / 暗系深靛+紫焰；稀有度越高越亮 ——
  const PAL = {
    lumi:    { body: 0xffb347, em: 0xb35c10, ei: 0.6, light: 0xfff2b0, eye: 0x2a1a08, cheek: 0xff7b7b, cheekEm: 0x8a2020 },
    umbry:   { body: 0x3a3350, em: 0x1a1430, ei: 0.5, light: 0x9d7bff, eye: 0x0a0810, cheek: 0x5a3a8a, cheekEm: 0x2a1550 },
    glint:   { body: 0xffc95c, em: 0xc07818, ei: 0.7, light: 0xffe9a8, eye: 0x2a1a08, cheek: 0xff8a6a, cheekEm: 0x8a2020 },
    shade:   { body: 0x2d2a45, em: 0x141232, ei: 0.55, light: 0xb9a0ff, eye: 0x08070f, cheek: 0x4a3a7a, cheekEm: 0x201040 },
    mirus:   { body: 0x9fd0e8, em: 0x3a7ea0, ei: 0.75, light: 0xeaffff, eye: 0x14202a, cheek: 0xa8d8f0, cheekEm: 0x3a7ea0 },
    noctis:  { body: 0x1f1c3a, em: 0x0c0a20, ei: 0.5, light: 0x8f6fff, eye: 0x05050c, cheek: 0x3a2a6a, cheekEm: 0x180c38 },
    solara:  { body: 0xffe08a, em: 0xd8a020, ei: 0.95, light: 0xffffff, eye: 0x3a2408, cheek: 0xffb060, cheekEm: 0xa05010 },
    voidmaw: { body: 0x241a3c, em: 0x0a0618, ei: 0.45, light: 0xc08cff, eye: 0x020208, cheek: 0x4a2a8a, cheekEm: 0x1a0838 },
    aureon:  { body: 0xffd9a0, em: 0xd88a2a, ei: 0.9, light: 0xfff4d6, eye: 0x33220a, cheek: 0xffb070, cheekEm: 0xa05010 },
    nyxos:   { body: 0x1a1230, em: 0x0a0618, ei: 0.55, light: 0x7a5cff, eye: 0x050408, cheek: 0x3a2266, cheekEm: 0x160a30 },
  };
  const p = PAL[sp] || PAL.lumi;

  const bodyMat = mat(p.body, { rough: 0.36, metal: 0.12, emissive: p.em, ei: p.ei });
  const lightMat = glowMat(p.light, 2.5);
  const eyeMat = mat(p.eye, { rough: 0.3, metal: 0.25 });
  const cheekMat = mat(p.cheek, { rough: 0.5, metal: 0.1, emissive: p.cheekEm, ei: 0.45 });

  // —— 体型比例：按种族原型选择 ——
  const SHAPE = {
    lumi:  { r: 0.44, sy: 0.92, sz: 0.94, ears: 'leaf',  ear: [0.11, 0.3], tail: 'bulb',    wing: false, fin: false, horn: false, eyes: [0.18, 0.6] },
    umbry: { r: 0.42, sy: 0.9,  sz: 0.92, ears: 'leaf',  ear: [0.1, 0.26],  tail: 'wisp',   wing: false, fin: false, horn: false, eyes: [0.18, 0.6] },
    glint: { r: 0.5,  sy: 0.78, sz: 1.0,  ears: 'point', ear: [0.12, 0.28], tail: 'blade',  wing: false, fin: false, horn: false, eyes: [0.2, 0.62] },
    shade: { r: 0.44, sy: 0.85, sz: 0.92, ears: 'antenna', ear: [0.045, 0.32], tail: 'wisp',  wing: true,  fin: false, horn: false, eyes: [0.17, 0.62] },
    mirus: { r: 0.46, sy: 0.95, sz: 0.9,  ears: 'crystal', ear: [0.1, 0.26], tail: 'shard',  wing: false, fin: true,  horn: true,  eyes: [0.18, 0.62] },
    noctis:{ r: 0.5,  sy: 0.9,  sz: 0.95, ears: 'horn',  ear: [0.12, 0.3], tail: 'spike',  wing: true,  fin: false, horn: true,  eyes: [0.2, 0.6] },
    solara:{ r: 0.5,  sy: 1.02, sz: 0.9,  ears: 'halo',  ear: [0.1, 0.26], tail: 'feather', wing: true,  fin: false, horn: true,  eyes: [0.19, 0.64] },
    voidmaw:{ r: 0.54, sy: 0.95, sz: 1.0, ears: 'horn',  ear: [0.13, 0.3], tail: 'wisp',   wing: false, fin: true,  horn: true,  eyes: [0.21, 0.62] },
    aureon: { r: 0.52, sy: 1.0,  sz: 0.92, ears: 'halo',  ear: [0.1, 0.26],  tail: 'feather', wing: true, fin: false, horn: true, eyes: [0.19, 0.63] },
    nyxos:  { r: 0.55, sy: 0.95, sz: 1.0,  ears: 'horn',  ear: [0.14, 0.3],  tail: 'spike',  wing: true,  fin: true,  horn: true,  eyes: [0.21, 0.61] },
  };
  const sh = SHAPE[sp] || SHAPE.lumi;
  const R = sh.r;
  const bodyY = 0.52 * (R / 0.44);
  const rig = SkinRig();

  // 局部点 → 模型空间（用于求耳朵/尾巴/翅膀等部件的旋转支点）
  const P = (x, y, z, rx, ry, rz, lx, ly, lz, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
    return new THREE.Vector3(lx, ly, lz).applyMatrix4(m);
  };

  // —— 骨架：body / head ——
  rig.bone('body', null, 0, bodyY, 0);
  rig.bone('head', 'body', 0, bodyY + R * 0.3, 0);

  // —— 身体（绑定 body；呼吸/挤压由 body 骨骼缩放驱动）——
  rig.add(new THREE.SphereGeometry(R, 32, 24), bodyMat, 'body', 0, bodyY, 0, { scale: [1, sh.sy, sh.sz] });

  // —— 额头光斑（跟 head）——
  const spotSeed = [[-0.11, 0.30, 0.40, 0.055], [0.0, 0.36, 0.36, 0.072], [0.12, 0.29, 0.40, 0.048]];
  for (const [x, y, z, r] of spotSeed) {
    const dir = new THREE.Vector3(x, y, z).normalize();
    const pos = dir.clone().multiplyScalar(R * 0.96); pos.y += bodyY;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    const sc = new THREE.Vector3(1, 1, 0.5);
    const m = new THREE.Matrix4().compose(pos, q, sc);
    // 光斑朝向：让局部 +z 对准球面法线 dir（等价旧代码 lookAt）
    rig.addMatrix(new THREE.SphereGeometry(r * (R / 0.44), 14, 10), lightMat, 'head', m);
  }

  // —— 头灯：光环 / 尖角 / 圆顶（跟 head，可单独旋转/缩放）——
  const domePos = { x: 0, y: bodyY + (sp === 'solara' || sp === 'mirus' || sp === 'aureon' ? R * 1.05 : (sp === 'glint' || sp === 'noctis' || sp === 'voidmaw' || sp === 'nyxos') ? R * 1.05 : R * 1.0), z: sp === 'solara' || sp === 'mirus' || sp === 'aureon' ? 0 : (sp === 'glint' || sp === 'noctis' || sp === 'voidmaw' || sp === 'nyxos' ? 0.02 : 0.05) };
  rig.bone('dome', 'head', domePos.x, domePos.y, domePos.z);
  if (sp === 'solara' || sp === 'mirus' || sp === 'aureon') {
    rig.addLocal(new THREE.TorusGeometry(R * 0.55, 0.03, 8, 28), lightMat, 'dome', 0, 0, 0, { rx: Math.PI / 2 });
  } else if (sp === 'glint' || sp === 'noctis' || sp === 'voidmaw' || sp === 'nyxos') {
    rig.addLocal(new THREE.ConeGeometry(R * 0.16, R * 0.5, 10), lightMat, 'dome', 0, 0, 0);
  } else {
    rig.addLocal(new THREE.CapsuleGeometry(R * 0.1, R * 0.12, 6, 12), lightMat, 'dome', 0, 0, 0, { rx: 0.4 });
  }

  // —— 双眼 + 高光 + 腮红 + 嘴 ——
  const ex = sh.eyes[0] * (R / 0.44);
  const ey = bodyY + (sh.eyes[1] - 0.52) * (R / 0.44);
  rig.bone('eyeL', 'head', ex, ey, R * 0.9);
  rig.bone('eyeR', 'head', -ex, ey, R * 0.9);
  for (const s of [-1, 1]) {
    const eb = s < 0 ? 'eyeR' : 'eyeL';
    rig.add(new THREE.SphereGeometry(0.075 * (R / 0.44), 16, 12), eyeMat, eb, s * ex, ey, R * 0.9, { scale: [1, 1.18, 0.55] });
    rig.add(new THREE.SphereGeometry(0.024 * (R / 0.44), 8, 8), lightMat, eb, s * (ex - 0.02), bodyY + (sh.eyes[1] - 0.48) * (R / 0.44), R * 1.03);
    rig.add(new THREE.SphereGeometry(0.04 * (R / 0.44), 10, 8), cheekMat, 'head', s * 0.29 * (R / 0.44), bodyY + (0.5 - 0.52) * (R / 0.44), R * 0.75, { scale: [1, 0.7, 0.5] });
  }
  rig.add(new THREE.SphereGeometry(0.045 * (R / 0.43), 12, 8), eyeMat, 'head', 0, bodyY - 0.07 * (R / 0.44), R * 0.95,
    { scale: [light ? 1.3 : 1.6, light ? 0.45 : 0.7, 0.4] });

  // —— 耳朵/触角：8 种形态，各自有支点，可抖动 ——
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    let piv;
    if (sh.ears === 'leaf') {
      piv = P(s * R * 0.64, bodyY + R * 0.95, 0.06, -0.12, 0, -s * 0.55, 0, -R * 0.34, 0);
      rig.bone('ear' + k, 'head', piv.x, piv.y, piv.z);
      rig.add(new THREE.ConeGeometry(R * 0.25, R * 0.68, 16), bodyMat, 'ear' + k, s * R * 0.64, bodyY + R * 0.95, 0.06, { rx: -0.12, rz: -s * 0.55 });
    } else if (sh.ears === 'point') {
      piv = P(s * R * 0.6, bodyY + R * 0.9, 0.02, 0, 0, -s * 0.3, 0, -R * 0.375, 0);
      rig.bone('ear' + k, 'head', piv.x, piv.y, piv.z);
      rig.add(new THREE.ConeGeometry(R * 0.2, R * 0.75, 8), bodyMat, 'ear' + k, s * R * 0.6, bodyY + R * 0.9, 0.02, { rz: -s * 0.3 });
    } else if (sh.ears === 'antenna') {
      piv = P(s * R * 0.42, bodyY + R * 1.1, 0, 0, 0, -s * 0.35, 0, -R * 0.45, 0);
      rig.bone('ear' + k, 'head', piv.x, piv.y, piv.z);
      rig.add(new THREE.CylinderGeometry(R * 0.05, R * 0.04, R * 0.9, 6), bodyMat, 'ear' + k, s * R * 0.42, bodyY + R * 1.1, 0, { rz: -s * 0.35 });
      const tip = P(s * R * 0.42, bodyY + R * 1.1, 0, 0, 0, -s * 0.35, 0, R * 0.45, 0);
      rig.add(new THREE.SphereGeometry(R * 0.09, 10, 8), lightMat, 'ear' + k, tip.x, tip.y, tip.z);
    } else if (sh.ears === 'crystal') {
      rig.bone('ear' + k, 'head', s * R * 0.55, bodyY + R * 0.95, 0.02);
      rig.add(new THREE.OctahedronGeometry(R * 0.2, 0), lightMat, 'ear' + k, s * R * 0.55, bodyY + R * 0.95, 0.02, { scale: [0.7, 1.8, 0.5], rz: -s * 0.45 });
    } else if (sh.ears === 'horn') {
      piv = P(s * R * 0.42, bodyY + R * 1.05, -0.05, -0.25, 0, -s * 0.5, 0, -R * 0.35, 0);
      rig.bone('ear' + k, 'head', piv.x, piv.y, piv.z);
      rig.add(new THREE.ConeGeometry(R * 0.12, R * 0.7, 8), bodyMat, 'ear' + k, s * R * 0.42, bodyY + R * 1.05, -0.05, { rx: -0.25, rz: -s * 0.5 });
    } else {
      piv = P(s * R * 0.6, bodyY + R * 0.85, 0, 0, 0, -s * 0.9, 0, -R * 0.3, 0);
      rig.bone('ear' + k, 'head', piv.x, piv.y, piv.z);
      rig.add(new THREE.ConeGeometry(R * 0.13, R * 0.6, 8), lightMat, 'ear' + k, s * R * 0.6, bodyY + R * 0.85, 0, { rz: -s * 0.9 });
    }
    if (sp === 'lumi' || sp === 'umbry') rig.add(new THREE.SphereGeometry(0.035 * (R / 0.44), 10, 8), lightMat, 'head', s * 0.36 * (R / 0.44), bodyY + 0.56 * (R / 0.44), 0.04);
  }

  // —— 短手短脚（支点在肩/脚心）——
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'L' : 'R';
    const ap = P(s * R * 1.02, bodyY - 0.06 * (R / 0.44), R * 0.26, 0, 0, s * 0.85, 0, R * 0.3, 0);
    rig.bone('arm' + k, 'body', ap.x, ap.y, ap.z);
    rig.add(new THREE.CapsuleGeometry(R * 0.19, R * 0.22, 4, 12), bodyMat, 'arm' + k, s * R * 1.02, bodyY - 0.06 * (R / 0.44), R * 0.26, { rz: s * 0.85 });
    rig.bone('foot' + k, 'body', s * R * 0.5, 0.16 * (R / 0.44), R * 0.32);
    rig.add(new THREE.SphereGeometry(R * 0.25, 14, 10), bodyMat, 'foot' + k, s * R * 0.5, 0.16 * (R / 0.44), R * 0.32, { scale: [1, 0.7, 1.2] });
  }

  // —— 尾巴：支点在尾根（apex 朝身体），可摇摆 ——
  let tailPiv;
  if (sh.tail === 'bulb') {
    tailPiv = P(0, bodyY - 0.12, -R * 1.0, 1.15, 0, 0, 0, 0.13, 0);
    rig.bone('tail', 'body', tailPiv.x, tailPiv.y, tailPiv.z);
    rig.add(new THREE.ConeGeometry(0.07, 0.26, 12), bodyMat, 'tail', 0, bodyY - 0.12, -R * 1.0, { rx: 1.15 });
    rig.add(new THREE.SphereGeometry(0.065, 14, 10), glowMat(0xffe98a, 2.8), 'tail', 0, bodyY - 0.02, -R * 1.3);
  } else if (sh.tail === 'blade') {
    tailPiv = P(0, bodyY + 0.1, -R * 1.05, 0.9, 0, 0, 0, 0.25, 0);
    rig.bone('tail', 'body', tailPiv.x, tailPiv.y, tailPiv.z);
    rig.add(new THREE.ConeGeometry(0.08, 0.5, 6), bodyMat, 'tail', 0, bodyY + 0.1, -R * 1.05, { rx: 0.9 });
    const bt = P(0, bodyY + 0.1, -R * 1.05, 0.9, 0, 0, 0, 0.3, 0);
    rig.add(new THREE.ConeGeometry(0.05, 0.2, 6), lightMat, 'tail', bt.x, bt.y, bt.z, { rx: 0.9 });
  } else if (sh.tail === 'shard') {
    rig.bone('tail', 'body', 0, bodyY, -R * 1.1);
    rig.add(new THREE.OctahedronGeometry(0.1, 0), lightMat, 'tail', 0, bodyY, -R * 1.1, { scale: [0.8, 2.0, 0.8] });
  } else if (sh.tail === 'spike') {
    tailPiv = P(0, bodyY + 0.05, -R * 1.05, 1.0, 0, 0, 0, 0.275, 0);
    rig.bone('tail', 'body', tailPiv.x, tailPiv.y, tailPiv.z);
    rig.add(new THREE.ConeGeometry(0.1, 0.55, 5), bodyMat, 'tail', 0, bodyY + 0.05, -R * 1.05, { rx: 1.0 });
    const st = P(0, bodyY + 0.05, -R * 1.05, 1.0, 0, 0, 0, 0.3, 0);
    rig.add(new THREE.ConeGeometry(0.05, 0.2, 5), lightMat, 'tail', st.x, st.y, st.z, { rx: 1.0 });
  } else if (sh.tail === 'feather') {
    tailPiv = P(0, bodyY + 0.1, -R * 1.05, 0.8, 0, 0, 0, 0.3, 0);
    rig.bone('tail', 'body', tailPiv.x, tailPiv.y, tailPiv.z);
    rig.add(new THREE.ConeGeometry(0.09, 0.6, 6), lightMat, 'tail', 0, bodyY + 0.1, -R * 1.05, { rx: 0.8, scale: [1, 1, 0.4] });
  } else {
    tailPiv = P(0, bodyY - 0.05, -R * 1.05, 1.15, 0, 0, 0, 0.2, 0);
    rig.bone('tail', 'body', tailPiv.x, tailPiv.y, tailPiv.z);
    rig.add(new THREE.ConeGeometry(0.08, 0.4, 8), bodyMat, 'tail', 0, bodyY - 0.05, -R * 1.05, { rx: 1.15 });
    rig.add(new THREE.SphereGeometry(0.05, 10, 8), lightMat, 'tail', 0, bodyY + 0.12, -R * 1.35);
  }

  // —— 翅膀（影蛾/渊夜兽/辉耀圣灵）：半透明发光薄翼，支点在翼根 ——
  if (sh.wing) {
    const wingMat = mat(p.light, { rough: 0.4, metal: 0.1, emissive: p.light, ei: 1.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R';
      const wp = P(s * R * 1.15, bodyY + R * 0.35, -R * 0.45, 0, s * (Math.PI / 2 - 0.25), 0, -R * 0.72, 0, 0);
      rig.bone('wing' + k, 'body', wp.x, wp.y, wp.z);
      rig.add(new THREE.CircleGeometry(R * 0.72, 3), wingMat, 'wing' + k, s * R * 1.15, bodyY + R * 0.35, -R * 0.45, { ry: s * (Math.PI / 2 - 0.25), scale: [1, 0.62, 1] });
    }
  }
  // —— 背鳍（尘镜灵/虚渊巨口）：一排发光晶刺 ——
  if (sh.fin) {
    rig.bone('fin', 'body', 0, bodyY + R * 0.6, -R * 0.3);
    for (let i = 0; i < 4; i++) {
      rig.add(new THREE.ConeGeometry(R * 0.14, R * 0.5, 5), light ? lightMat : bodyMat, 'fin', 0, bodyY + R * (0.9 - i * 0.12), -R * (0.1 + i * 0.22), { rx: -0.3 });
    }
  }

  // —— 微光萤专属（萤火虫特征）：一对发光触角、两片小光翼、发光尾灯 ——
  if (sp === 'lumi') {
    const fire = glowMat(0xffe27a, 3.0);
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R';
      const ap = P(s * 0.2, bodyY + R * 1.28, 0.08, -0.2, 0, -s * 0.32, 0, -0.17, 0);
      rig.bone('antenna' + k, 'head', ap.x, ap.y, ap.z);
      rig.add(new THREE.CylinderGeometry(0.018, 0.014, 0.34, 6), bodyMat, 'antenna' + k, s * 0.2, bodyY + R * 1.28, 0.08, { rx: -0.2, rz: -s * 0.32 });
      const at = P(s * 0.2, bodyY + R * 1.28, 0.08, -0.2, 0, -s * 0.32, 0, 0.2, 0);
      rig.add(new THREE.SphereGeometry(0.06, 12, 10), fire, 'antenna' + k, at.x, at.y, at.z);
    }
    const wingMat2 = mat(0xfff0b8, { rough: 0.4, metal: 0.05, emissive: 0xffd670, ei: 1.5, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R';
      const wp = P(s * R * 1.0, bodyY + R * 0.5, -R * 0.4, 0, s * (Math.PI / 2 - 0.35), 0, -R * 0.55, 0, 0);
      rig.bone('wing' + k, 'body', wp.x, wp.y, wp.z);
      rig.add(new THREE.CircleGeometry(R * 0.55, 4), wingMat2, 'wing' + k, s * R * 1.0, bodyY + R * 0.5, -R * 0.4, { ry: s * (Math.PI / 2 - 0.35), scale: [1, 0.6, 1] });
    }
    for (let i = 0; i < 3; i++) {
      rig.add(new THREE.SphereGeometry(0.055, 12, 10), fire, 'body', 0, bodyY - R * 0.42 + i * 0.02, -R * (0.86 - i * 0.2), { scale: [1.1 - i * 0.2, 0.8, 0.7] });
    }
  }

  // —— 点光（照亮地面光色，挂在 body 骨骼上随呼吸移动）——
  const glow = new THREE.PointLight(light ? 0xffc670 : 0x8f6fff, 1.3, 4.5, 2);
  glow.position.set(0, 0.25 - bodyY, 0.3);
  rig.bones.body.add(glow);
  if (opts.ascend === true) glow.intensity = 2.0;

  // —— 进化形态：星冠光环（绑定 crown 骨骼，可缓慢旋转）——
  if (evolved) {
    rig.bone('crown', 'head', 0, bodyY + R * 1.35, 0);
    const haloMat = glowMat(p.light, 2.2, { transparent: true, opacity: 0.85 });
    rig.addLocal(new THREE.TorusGeometry(R * 0.78, 0.022, 8, 30), haloMat, 'crown', 0, 0, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      rig.addLocal(new THREE.ConeGeometry(R * 0.05, R * 0.28, 4), haloMat, 'crown', Math.cos(a) * R * 0.78, 0, Math.sin(a) * R * 0.78, { rz: -Math.cos(a) * 0.9, rx: Math.sin(a) * 0.9 });
    }
    for (let i = 0; i < 3; i++) {
      rig.addLocal(new THREE.ConeGeometry(R * 0.1, R * 0.24, 4), haloMat, 'crown', (i - 1) * R * 0.26, -R * 0.11, R * 0.12);
    }
  }

  // —— 升阶形态：在进化星冠之外再加一层金环 + 四方星钻 ——
  if (evolved && opts.ascend === true) {
    const ascMat = glowMat(p.light, 2.6, { transparent: true, opacity: 0.95 });
    rig.addLocal(new THREE.TorusGeometry(R * 1.02, 0.02, 8, 36), ascMat, 'crown', 0, 0, 0, { rx: Math.PI / 2.4 });
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + Math.PI / 4;
      rig.addLocal(new THREE.OctahedronGeometry(R * 0.09), ascMat, 'crown', Math.cos(a) * R * 1.02, 0, Math.sin(a) * R * 1.02);
    }
  }

  const built = rig.build('pet');
  built.group.userData.rig = {
    bones: built.bones, skeleton: built.skeleton, meshes: built.meshes,
    lights: { glow }, mats: { light: lightMat, body: bodyMat }, bodyY, species: sp, evolved,
    pieces: built.pieces, verts: built.verts,
  };
  built.group.userData.species = sp;
  built.group.userData.evolved = evolved;
  return built.group;
}

/* —— 怪兽 3D 立绘：离屏渲染 buildMonster 模型 → PNG dataURL（供图鉴 / 战斗头像等 2D 位置使用，
 *    替代 SVG 程序化图；WebGL 不可用时 game.js 自动回退 SVG）—— */
let portraitCtx = null;
function getPortraitCtx() {
  if (portraitCtx) return portraitCtx.ok ? portraitCtx : null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 288; canvas.height = 288;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(288, 288, false);
    renderer.setPixelRatio(2);
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const key = new THREE.DirectionalLight(0xfff2d8, 1.7); key.position.set(1.5, 2.6, 1.8); scene.add(key);
    const rim = new THREE.DirectionalLight(0x8fb7ff, 0.65); rim.position.set(-1.8, 1.2, -1.5); scene.add(rim);
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    portraitCtx = { ok: true, renderer, scene, cam, cache: new Map() };
  } catch (e) {
    portraitCtx = { ok: false };
  }
  return portraitCtx.ok ? portraitCtx : null;
}
function renderMonsterPortrait(speciesId, opts = {}) {
  const ctx = getPortraitCtx();
  if (!ctx) return null;
  const key = (speciesId || 'lumi') + '|' + (opts.evolved ? 1 : 0) + '|' + (opts.ascend ? 1 : 0);
  if (ctx.cache.has(key)) return ctx.cache.get(key);
  const m = buildMonster(speciesId || 'lumi', { evolved: !!opts.evolved, ascend: !!opts.ascend });
  ctx.scene.add(m);
  const box = new THREE.Box3().setFromObject(m);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const d = Math.max(size.x, size.y, size.z) * 1.55 + 0.5;
  ctx.cam.position.set(center.x + d * 0.22, center.y + d * 0.42, center.z + d * 0.92);
  ctx.cam.lookAt(center.x, center.y - size.y * 0.06, center.z);
  ctx.renderer.render(ctx.scene, ctx.cam);
  const url = ctx.renderer.domElement.toDataURL('image/png');
  ctx.scene.remove(m);
  m.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm.dispose());
  });
  ctx.cache.set(key, url);
  return url;
}
window.__monsterPortrait = renderMonsterPortrait;

/* ================================================================
 * 三、建模：3D 地图（可行走的地下城区域）
 * ================================================================ */
// 布局（阶段 10 扩大后）：中央广场 + 四角四栋建筑 + 环廊；北侧凹室（传送门，门洞 x ±1.5）
// 每个区域地面贴图（CanvasTexture）不同：B-01 裂隙石板路 / B-02 金属格栅 / B-03 暗紫结界
function buildMap(theme, key) {
  const root = grp(null);
  root.name = 'map-' + key;

  const stone = mat(theme.ground2, { rough: 0.82, metal: 0.12 });
  const stoneDark = mat(theme.ground, { rough: 0.86, metal: 0.1 });
  const metal = mat(0x2a2a36, { rough: 0.46, metal: 0.72 });
  const metalDark = mat(0x1a1822, { rough: 0.55, metal: 0.66 });
  const neon = glowMat(theme.accent, 0.4);
  const neon2 = glowMat(theme.accent2, 0.3);
  const crystal = mat(theme.crystal, { rough: 0.12, metal: 0.2, emissive: theme.crystal, ei: 0.55, transparent: true, opacity: 0.92 });
  const screen = glowMat(theme.accent2, 0.55);
  const WALL_H = 1.7, WALL_T = 0.42;

  // —— 地面：主广场 + 环廊 + 门槛（整块 23.4 × 17.4） ——
  const floor = addMesh(root, new THREE.BoxGeometry(MAP.floorW, 0.3, MAP.floorD), stoneDark, 0, -0.15, 0);
  floor.receiveShadow = true;
  const floorTex = makeFloorTexture(key, theme);
  if (floorTex) {
    const fm = new THREE.MeshStandardMaterial({ map: floorTex, color: 0xffffff, roughness: 0.86, metalness: 0.16 });
    const top = addMesh(root, new THREE.PlaneGeometry(MAP.floorW, MAP.floorD), fm, 0, 0.001, 0);
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
  }
  // 中央广场镶边（发光细线，循着地砖分区）
  const trimMat = glowMat(theme.accent2, 0.22);
  for (const z of [-4.6, 4.6]) addMesh(root, new THREE.BoxGeometry(14.4, 0.02, 0.035), trimMat, 0, 0.012, z);
  for (const x of [-6.9, 6.9]) addMesh(root, new THREE.BoxGeometry(0.035, 0.02, 10.4), trimMat, x, 0.012, 0);
  // 外圈镶边（新地图边界）
  for (const z of [-(MAP.hd - 0.25), MAP.hd - 0.25]) addMesh(root, new THREE.BoxGeometry(MAP.floorW - 0.5, 0.02, 0.035), trimMat, 0, 0.012, z);
  for (const x of [-(MAP.hw - 0.25), MAP.hw - 0.25]) addMesh(root, new THREE.BoxGeometry(0.035, 0.02, MAP.floorD - 0.5), trimMat, x, 0.012, 0);
  // 中央能量回路圆环
  const loop = addMesh(root, new THREE.TorusGeometry(2.1, 0.02, 6, 72), neon2, 0, 0.02, 1.0);
  loop.rotation.x = Math.PI / 2;
  const loop2 = addMesh(root, new THREE.TorusGeometry(1.25, 0.016, 6, 56), neon, 0, 0.022, 1.0);
  loop2.rotation.x = Math.PI / 2;

  // —— 围墙：南侧 / 西侧 / 东侧 + 北侧两段（中间留门洞） ——
  const walls = [];
  function wallBlock(x, z, w, d, h = WALL_H) {
    const m = addMesh(root, new THREE.BoxGeometry(w, h, d), stone, x, h / 2, z);
    // 压顶：哑光青铜压边（细线交给墙面灯带）
    addMesh(root, new THREE.BoxGeometry(w + 0.02, 0.045, d + 0.02), mat(0x3a3022, { rough: 0.55, metal: 0.6 }), x, h + 0.02, z);
    walls.push({ x, z, w, d });
    return m;
  }
  const nseg = (MAP.floorW / 2 - 1.5) / 2;   // 北墙单段长
  wallBlock(0, MAP.wallZ, MAP.floorW + 0.2, WALL_T);            // 南墙
  wallBlock(-MAP.wallX, 0, WALL_T, MAP.floorD);                  // 西墙
  wallBlock(MAP.wallX, 0, WALL_T, MAP.floorD);                   // 东墙
  wallBlock(-(1.5 + nseg), -MAP.wallZ, nseg, WALL_T);            // 北墙左段（x -11.7..-1.5）
  wallBlock(1.5 + nseg, -MAP.wallZ, nseg, WALL_T);               // 北墙右段（x 1.5..11.7）
  // 北墙门洞两侧的方柱 + 门楣
  for (const s of [-1, 1]) {
    addMesh(root, new THREE.BoxGeometry(0.5, 2.5, 0.62), metal, s * 1.72, 1.25, -MAP.hd - 0.2);
    addMesh(root, new THREE.BoxGeometry(0.58, 0.12, 0.7), neon, s * 1.72, 2.52, -MAP.hd - 0.2);
  }
  addMesh(root, new THREE.BoxGeometry(3.9, 0.34, 0.5), metalDark, 0, 2.78, -MAP.hd - 0.2);
  addMesh(root, new THREE.BoxGeometry(3.4, 0.05, 0.52), neon2, 0, 2.61, -MAP.hd - 0.2);

  // 墙面装饰：规律分布的壁灯（小发光块 + 灯带）
  for (const x of [-6.9, -4.6, -2.3, 2.3, 4.6, 6.9]) {
    addMesh(root, new THREE.BoxGeometry(0.5, 0.28, 0.08), metalDark, x, 1.05, MAP.hd - 0.01);
    addMesh(root, new THREE.BoxGeometry(0.34, 0.12, 0.03), neon, x, 1.05, MAP.hd - 0.06);
  }
  for (const z of [-4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8]) {
    for (const s of [-1, 1]) {
      addMesh(root, new THREE.BoxGeometry(0.08, 0.28, 0.5), metalDark, s * (MAP.hw - 0.01), 1.05, z);
      addMesh(root, new THREE.BoxGeometry(0.03, 0.12, 0.34), neon, s * (MAP.hw - 0.06), 1.05, z);
    }
  }

  // —— 北侧凹室 + 传送门拱门 ——
  const gate = grp(root, 0, 0, MAP.gateZ);
  addMesh(gate, new THREE.TorusGeometry(1.3, 0.11, 10, 56, Math.PI), mat(0x2c2a3c, { rough: 0.44, metal: 0.78 }), 0, 0, 0);
  addMesh(gate, new THREE.TorusGeometry(1.15, 0.02, 6, 56, Math.PI), neon, 0, 0.02, 0.02);
  addMesh(gate, new THREE.BoxGeometry(0.4, 0.3, 0.5), metal, -1.3, 0.15, 0);
  addMesh(gate, new THREE.BoxGeometry(0.4, 0.3, 0.5), metal, 1.3, 0.15, 0);
  const portalMat = new THREE.MeshBasicMaterial({ color: theme.portal, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const portalMat2 = new THREE.MeshBasicMaterial({ color: theme.portal, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  // 传送门光盘/光环：骨骼蒙皮（disc / disc2 / ring / ring2 四根骨骼各自旋转）
  const portalRig = SkinRig();
  portalRig.bone('disc', null, 0, 1.3, -0.06);
  portalRig.bone('disc2', null, 0, 1.3, -0.04);
  portalRig.bone('ring', null, 0, 1.3, 0.0);
  portalRig.bone('ring2', null, 0, 1.3, 0.04);
  portalRig.addLocal(new THREE.CircleGeometry(1.12, 44), portalMat, 'disc');
  portalRig.addLocal(new THREE.RingGeometry(0.62, 1.06, 44), portalMat2, 'disc2');
  portalRig.addLocal(new THREE.TorusGeometry(0.92, 0.012, 6, 56), glowMat(theme.portal, 1.5), 'ring');
  portalRig.addLocal(new THREE.TorusGeometry(0.46, 0.01, 6, 44), neon, 'ring2');
  const portalBuilt = portalRig.build('portal');
  gate.add(portalBuilt.group);
  const portalDisc = portalBuilt.bones.disc, portalDisc2 = portalBuilt.bones.disc2, portalRing = portalBuilt.bones.ring, portalRing2 = portalBuilt.bones.ring2;
  addMesh(gate, new THREE.SphereGeometry(0.09, 14, 12), glowMat(theme.portal, 2.2), 0, 2.46, 0.04);
  const gateLight = new THREE.PointLight(theme.portal, 0.9, 7, 2);
  gateLight.position.set(0, 1.5, 0.6); gate.add(gateLight);
  // 凹室地面暖光
  const alcovePlate = addMesh(root, new THREE.BoxGeometry(4.0, 0.04, 2.2), stoneDark, 0, -0.01, MAP.gateZ);

  // —— 中央装置：能量核心（地台上，可绕行） ——
  const corePlinth = grp(root, 0, 0, 1.0);
  addMesh(corePlinth, new THREE.CylinderGeometry(0.5, 0.58, 0.10, 24), metalDark, 0, 0.05, 0);
  // 能量核心：骨骼蒙皮（orb 球体浮动旋转 / cage、cage2 两条骨架环绕）
  const coreRig = SkinRig();
  coreRig.bone('orb', null, 0, 0.42, 0);
  coreRig.bone('cage', null, 0, 0.42, 0, Math.PI / 2, 0, 0);
  coreRig.bone('cage2', null, 0, 0.42, 0, 0, Math.PI / 2, 0);
  coreRig.addLocal(new THREE.IcosahedronGeometry(0.22, 1), glowMat(theme.accent, 2.0), 'orb');
  coreRig.addLocal(new THREE.TorusGeometry(0.33, 0.015, 6, 28), neon2, 'cage');
  coreRig.addLocal(new THREE.TorusGeometry(0.33, 0.012, 6, 28), neon, 'cage2');
  const coreBuilt = coreRig.build('core');
  corePlinth.add(coreBuilt.group);
  const coreOrb = coreBuilt.bones.orb, coreCage = coreBuilt.bones.cage, coreCage2 = coreBuilt.bones.cage2;
  const coreLight = new THREE.PointLight(theme.accent, 0.8, 5, 2);
  coreLight.position.set(0, 0.18, 0); coreBuilt.bones.orb.add(coreLight);   // 随核心球一起浮动

  // —— 立柱：四角 + 两侧中点（带霓虹灯带和顶灯） ——
  const pillars = [];
  const pillarSpots = [[-5.6, 3.6], [5.6, 3.6], [-5.9, -2.6], [5.9, -2.6]];
  // 立柱：骨骼蒙皮（整组共用一套骨架：每根立柱 band / lamp 两根骨骼，柱身绑在 rigRoot 上）
  {
    const pr = SkinRig();
    const lampGlow = glowMat(theme.accent, 1.5);
    pillarSpots.forEach(([px, pz], i) => {
      pr.bone('band' + i, null, px, 0.95, pz, Math.PI / 2, 0, 0);
      pr.bone('lamp' + i, null, px, 3.14, pz);
      pr.add(new THREE.CylinderGeometry(0.34, 0.42, 0.3, 12), metalDark, 'rigRoot', px, 0.15, pz);
      pr.add(new THREE.CylinderGeometry(0.24, 0.28, 2.6, 12), metal, 'rigRoot', px, 1.6, pz);
      pr.add(new THREE.TorusGeometry(0.28, 0.035, 8, 24), neon, 'band' + i, px, 0.95, pz, { rx: Math.PI / 2 });
      pr.add(new THREE.TorusGeometry(0.27, 0.025, 8, 24), neon2, 'rigRoot', px, 1.95, pz, { rx: Math.PI / 2 });
      pr.add(new THREE.CylinderGeometry(0.34, 0.32, 0.14, 12), metalDark, 'rigRoot', px, 2.97, pz);
      pr.add(new THREE.SphereGeometry(0.14, 16, 12), lampGlow, 'lamp' + i, px, 3.14, pz);
      pr.add(new THREE.BoxGeometry(0.05, 1.8, 0.05), neon2, 'rigRoot', px + 0.26, 1.55, pz + 0.02);
    });
    const pbuilt = pr.build('pillars');
    root.add(pbuilt.group);
    pillarSpots.forEach(([px, pz], i) => {
      const pl = new THREE.PointLight(theme.accent, 0.5, 5, 2);
      pl.position.set(px, 3.0, pz + 0.2);
      root.add(pl);
      pillars.push({ g: pbuilt.group, lamp: pbuilt.bones['lamp' + i], pl, band: pbuilt.bones['band' + i] });
    });
  }

  // —— 悬浮广告牌（东/西墙上） ——
  const billboards = [];
  // 悬浮广告牌：骨骼蒙皮（每块一块 board 骨骼，上下浮动）
  {
    const br = SkinRig();
    const barGlow = glowMat(theme.accent, 1.5);
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R';
      br.bone('board' + k, null, s * (MAP.hw - 0.05), 2.5, -1.0, 0, s * -0.42, 0);
      br.addLocal(new THREE.BoxGeometry(1.5, 0.95, 0.07), metalDark, 'board' + k, 0, 0, 0);
      br.addLocal(new THREE.BoxGeometry(1.32, 0.78, 0.02), screen, 'board' + k, 0, 0, 0.05);
      for (let j = 0; j < 3; j++) br.addLocal(new THREE.BoxGeometry(0.62 - j * 0.14, 0.05, 0.01), barGlow, 'board' + k, -0.28 + j * 0.05, 0.22 - j * 0.2, 0.065);
      br.addLocal(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), metal, 'board' + k, 0, 1.0, -0.05);
    }
    const bbuilt = br.build('billboards');
    root.add(bbuilt.group);
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R';
      billboards.push({ g: bbuilt.group, bone: bbuilt.bones['board' + k], baseY: 2.5 });
    }
  }

  // —— 管线：贴墙走线 + 地面接箍 ——
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * (MAP.hw - 0.28), 0.25, 5.3),
      new THREE.Vector3(s * (MAP.hw - 0.28), 0.25, 3.0),
      new THREE.Vector3(s * (MAP.hw - 0.62), 0.25, 1.4),
      new THREE.Vector3(s * (MAP.hw - 1.0), 0.55, -0.6),
      new THREE.Vector3(s * (MAP.hw - 1.3), 0.8, -2.6),
    ]);
    addMesh(root, new THREE.TubeGeometry(curve, 40, 0.085, 8, false), mat(0x5a6b8c, { rough: 0.35, metal: 0.85 }), 0, 0, 0);
    for (const t of [0.15, 0.55, 0.9]) {
      const pt = curve.getPoint(t);
      const ring = addMesh(root, new THREE.TorusGeometry(0.1, 0.018, 6, 16), metalDark, pt.x, pt.y, pt.z);
      ring.rotation.y = Math.PI / 2;
    }
  }

  // —— 悬浮水晶（空中，位于可行走区上方） ——
  const crystals = [];
  const crystalSpots = [[-4.4, 2.5, 1.2, 0.22], [4.6, 2.8, 0.4, 0.2], [-2.4, 3.0, -2.6, 0.16], [2.8, 3.2, -2.8, 0.18], [0.2, 3.3, 2.2, 0.18], [-3.6, 2.2, -0.6, 0.13],
    [9.2, 2.4, 3.6, 0.2], [-9.2, 2.4, -3.6, 0.2], [3.6, 3.0, -7.0, 0.16], [-3.6, 3.0, 7.0, 0.16]];
  // 骨骼蒙皮：每根 crystal 一根骨骼，各自浮动/自转
  {
    const cr = SkinRig();
    crystalSpots.forEach(([x, y, z, r], i) => {
      cr.bone('crystal' + i, null, x, y, z, 0.3, 0.5, 0.2);
      cr.addLocal(new THREE.OctahedronGeometry(r, 0), crystal, 'crystal' + i, 0, 0, 0, { scale: [1, 1.75, 1] });
    });
    const cbuilt = cr.build('crystals');
    root.add(cbuilt.group);
    crystalSpots.forEach(([x, y, z, r], i) => crystals.push({ m: cbuilt.bones['crystal' + i], baseY: y, baseRot: { x: 0.3, y: 0.5, z: 0.2 }, r }));
  }

  // —— 区域主题道具（贴着墙根摆放，不挡路） ——
  const props = [];
  // 招牌柱（东南角）
  const sign = grp(root, 5.9, 0, 4.4);
  sign.rotation.y = -0.45;
  addMesh(sign, new THREE.BoxGeometry(0.08, 1.15, 0.08), metalDark, 0, 0.57, 0);
  addMesh(sign, new THREE.BoxGeometry(1.05, 0.42, 0.06), metalDark, 0, 1.25, 0);
  addMesh(sign, new THREE.BoxGeometry(0.93, 0.32, 0.02), glowMat(theme.accent, 1.4), 0, 1.25, 0.04);
  addMesh(sign, new THREE.BoxGeometry(0.62, 0.05, 0.012), mat(0x08101c, { rough: 0.6, metal: 0.2 }), 0, 1.25, 0.052);
  props.push(sign);
  // 冷却罐（西南角）
  const tank = grp(root, -5.9, 0, 4.3);
  addMesh(tank, new THREE.CylinderGeometry(0.35, 0.35, 1.1, 20), mat(0x2b4a63, { rough: 0.3, metal: 0.8 }), 0, 0.75, 0);
  addMesh(tank, new THREE.SphereGeometry(0.35, 20, 12), mat(0x2b4a63, { rough: 0.3, metal: 0.8 }), 0, 1.3, 0).scale.set(1, 0.6, 1);
  addMesh(tank, new THREE.SphereGeometry(0.35, 20, 12), mat(0x2b4a63, { rough: 0.3, metal: 0.8 }), 0, 0.2, 0).scale.set(1, 0.6, 1);
  // 冷却液：骨骼蒙皮（liquid 骨骼上下起伏 + 材质透明度呼吸）
  const liquidMat = glowMat(theme.accent2, 1.0, { transparent: true, opacity: 0.55 });
  const liquidRig = SkinRig();
  liquidRig.bone('liquid', null, 0, 0.75, 0);
  liquidRig.addLocal(new THREE.CylinderGeometry(0.23, 0.23, 0.8, 18), liquidMat, 'liquid');
  const liquidBuilt = liquidRig.build('liquid');
  tank.add(liquidBuilt.group);
  const liquid = liquidBuilt.bones.liquid;
  addMesh(tank, new THREE.TorusGeometry(0.36, 0.025, 6, 24), neon, 0, 1.05, 0).rotation.x = Math.PI / 2;
  addMesh(tank, new THREE.TorusGeometry(0.36, 0.025, 6, 24), neon, 0, 0.45, 0).rotation.x = Math.PI / 2;
  props.push(tank);
  // 裂隙晶簇（东北角）
  const cluster = grp(root, 5.4, 0, -4.1);
  for (const [dx, dy, dz, r, rx, rz] of [[0, 0.2, 0, 0.3, 0.1, 0.05], [0.34, 0.13, 0.1, 0.19, 0.3, -0.4], [-0.3, 0.1, 0.12, 0.16, -0.2, 0.45], [0.1, 0.12, -0.3, 0.14, 0.5, 0.2]]) {
    const c = addMesh(cluster, new THREE.OctahedronGeometry(r, 0), crystal, dx, dy, dz);
    c.scale.set(1, 2.0, 1); c.rotation.set(rx, 0, rz);
  }
  props.push(cluster);
  // 通风口（西北角地面格栅）
  const vent = grp(root, -5.4, 0, -3.9);
  addMesh(vent, new THREE.BoxGeometry(0.9, 0.12, 0.9), metalDark, 0, 0.06, 0);
  for (let k = 0; k < 4; k++) addMesh(vent, new THREE.BoxGeometry(0.72, 0.03, 0.08), neon2, 0, 0.105, -0.3 + k * 0.2);
  props.push(vent);

  // —— 四区环境差异化：B-02 冷却管道 + 蒸汽；B-03 裂隙浮石；B-04 晨昏棱镜；B-01 暖灯招牌 ——
  const steam = [], rocks = [], prisms = [];
  if (key === 'B-02') {
    // 一面冷却主管：粗管 + 阀门 + 冷凝滴
    const pipeRoot = grp(root, -11.3, 0, 0.6);
    addMesh(pipeRoot, new THREE.CylinderGeometry(0.2, 0.2, 3.2, 14), mat(0x4a6a80, { rough: 0.32, metal: 0.85 }), 0, 1.6, 0);
    pipeRoot.rotation.x = Math.PI / 2; pipeRoot.position.y = 0.9;
    for (const zz of [-1.1, 0, 1.1]) addMesh(pipeRoot, new THREE.TorusGeometry(0.24, 0.03, 6, 18), neon, 0, 1.6, zz).rotation.x = Math.PI / 2;
    props.push(pipeRoot);
    // 蒸汽：几块柔光半透明球缓缓上升
    // 骨骼蒙皮：3 根 steam 骨骼缓缓上升，骨骼缩放淡出
    const steamMat = mat(0xcfe8f5, { rough: 0.5, metal: 0.0, emissive: 0x9fd3dc, ei: 0.6, transparent: true, opacity: 0.22 });
    const sr = SkinRig();
    for (let i = 0; i < 3; i++) {
      sr.bone('steam' + i, null, -10.9 + i * 0.2, 1.2 + i * 0.35, 1.4 - i * 0.12);
      sr.addLocal(new THREE.SphereGeometry(0.26 + i * 0.06, 12, 10), steamMat, 'steam' + i);
    }
    const sbuilt = sr.build('steam');
    root.add(sbuilt.group);
    for (let i = 0; i < 3; i++) steam.push({ bone: sbuilt.bones['steam' + i], baseX: -10.9 + i * 0.2, baseZ: 1.4 - i * 0.12 });
  } else if (key === 'B-03') {
    // 裂隙浮石：几块悬浮的暗紫石块，呼吸般上下浮动
    // 骨骼蒙皮：每块浮石 rock → ring 两骨骼链（浮石上下浮动/自转，光环跟随并摆动）
    const rockMat = mat(0x3a2e5e, { rough: 0.8, metal: 0.2, emissive: 0x2a1e48, ei: 0.6 });
    const rockGlow = glowMat(theme.accent, 1.6);
    const rr = SkinRig();
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.4, rad = 5.5 + (i % 2) * 1.8;
      const rx0 = Math.cos(a) * rad, ry0 = 1.5 + (i % 3) * 0.7, rz0 = Math.sin(a) * rad * 0.8 - 1.5;
      rr.bone('rock' + i, null, rx0, ry0, rz0, i * 0.7, i * 1.1, i * 0.3);
      rr.addLocal(new THREE.IcosahedronGeometry(0.3 + (i % 3) * 0.12, 0), rockMat, 'rock' + i);
      rr.bone('ring' + i, 'rock' + i, rx0, ry0 - 0.55, rz0);
      rr.addLocal(new THREE.TorusGeometry(0.42 + (i % 2) * 0.12, 0.016, 6, 22), rockGlow, 'ring' + i);
      rocks.push({ rock: rr.bones['rock' + i], ring: rr.bones['ring' + i], baseY: ry0, phase: i * 1.3 });
    }
    const rbuilt = rr.build('rocks');
    root.add(rbuilt.group);
  } else if (key === 'B-04') {
    // 晨昏棱镜：几枚悬浮双色棱镜（暖金本体 + 冷青光环），随呼吸缓缓明灭
    const prismMat = mat(0xffb08a, { rough: 0.35, metal: 0.1, emissive: 0x8a3a1a, ei: 0.9 });
    const prismCool = glowMat(0x9fd3dc, 1.5);
    const prisms = [];
    const prr = SkinRig();
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI * 2 + 0.9, rad = 6 + (i % 2) * 1.6;
      const px0 = Math.cos(a) * rad, py0 = 1.8 + (i % 3) * 0.5, pz0 = Math.sin(a) * rad * 0.8 - 1.2;
      prr.bone('prism' + i, null, px0, py0, pz0, i * 0.9, 0, i * 0.4);
      prr.addLocal(new THREE.OctahedronGeometry(0.34 + (i % 2) * 0.12, 0), prismMat, 'prism' + i);
      prr.bone('ring' + i, 'prism' + i, 0, -0.6, 0);
      prr.addLocal(new THREE.TorusGeometry(0.5 + (i % 2) * 0.1, 0.016, 6, 22), prismCool, 'ring' + i);
      prisms.push({ prism: prr.bones['prism' + i], ring: prr.bones['ring' + i], baseY: py0, phase: i * 1.6 });
    }
    const prbuilt = prr.build('prisms');
    root.add(prbuilt.group);
  } else {
    // B-01：两盏暖色立式灯柱 + 断墙残段
    const lampMat = glowMat(0xffb347, 1.8);
    for (const s of [-1, 1]) {
      const post = grp(root, s * 3.4, 0, 4.3);
      addMesh(post, new THREE.CylinderGeometry(0.06, 0.08, 1.9, 8), mat(0x3a3022, { rough: 0.5, metal: 0.6 }), 0, 0.95, 0);
      addMesh(post, new THREE.SphereGeometry(0.16, 14, 12), lampMat, 0, 1.98, 0);
      props.push(post);
    }
  }

  // —— 四角建筑（阶段 10）：每区 4 栋，带窗灯、门与名牌 ——
  {
    const winSlots = [];
    const plateCache = {};
    const plateMat = (text) => {
      if (plateCache[text]) return plateCache[text];
      try {
        const c = document.createElement('canvas'); c.width = 256; c.height = 64;
        const g2 = c.getContext('2d');
        if (!g2) return null;
        g2.fillStyle = 'rgba(10,9,15,0.92)'; g2.fillRect(0, 0, 256, 64);
        const col = '#' + theme.accent.toString(16).padStart(6, '0');
        g2.strokeStyle = col; g2.lineWidth = 4; g2.strokeRect(3, 3, 250, 58);
        g2.fillStyle = col; g2.font = 'bold 30px "Microsoft YaHei","PingFang SC",sans-serif';
        g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(text, 128, 34);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        plateCache[text] = new THREE.MeshBasicMaterial({ map: t, transparent: true });
        return plateCache[text];
      } catch (e) { return null; }
    };
    const addNamePlate = (bg, b, y) => {
      const m = plateMat(b.name);
      if (!m) return;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.44), m);
      pl.position.set(0, y, b.d / 2 + 0.06);
      bg.add(pl);
    };
    const addDoor = (bg, fz, D, B0, dx = 0) => {
      const z = fz * (D / 2 + 0.035);
      addMesh(bg, new THREE.BoxGeometry(0.88, 1.14, 0.08), metalDark, dx, B0 + 0.57, z);
      addMesh(bg, new THREE.BoxGeometry(0.64, 0.94, 0.06), glowMat(theme.accent2, 0.8), dx, B0 + 0.47, z + fz * 0.02);
      addMesh(bg, new THREE.BoxGeometry(1.02, 0.07, 0.12), neon, dx, B0 + 1.2, z);
    };
    const pushWindows = (b, rows, y0, dy, cols, ww, wh, skipFront) => {
      const W = b.w, D = b.d;
      for (let r = 0; r < rows; r++) {
        const y = y0 + r * dy;
        if (!skipFront) for (let c = 0; c < cols; c++) {
          const u = ((c + 0.5) / cols - 0.5) * (W - 0.8);
          if (Math.abs(u) < 0.62) continue;      // 中间留给门
          winSlots.push({ x: b.x + u, y, z: b.z + D / 2 + 0.025, w: ww, h: wh, ry: 0, lit: ((r * 3 + c * 5) % 7) < 4 });
          winSlots.push({ x: b.x + u, y, z: b.z - D / 2 - 0.025, w: ww, h: wh, ry: 0, lit: ((r * 5 + c * 3) % 7) < 3 });
        }
        const sc = Math.max(2, cols - 1);
        for (let c = 0; c < sc; c++) {
          const u = ((c + 0.5) / sc - 0.5) * (D - 0.8);
          winSlots.push({ x: b.x + W / 2 + 0.025, y, z: b.z + u, w: ww, h: wh, ry: Math.PI / 2, lit: ((r + c) % 3) < 2 });
          winSlots.push({ x: b.x - W / 2 - 0.025, y, z: b.z + u, w: ww, h: wh, ry: Math.PI / 2, lit: ((r * 2 + c) % 3) < 2 });
        }
      }
    };

    for (const b of (BUILDINGS[key] || BUILDINGS['B-01'])) {
      const bg = grp(root, b.x, 0, b.z);
      const W = b.w, D = b.d, H = b.h, B0 = 0.18;
      const fz = b.front === 'n' ? -1 : 1;
      addMesh(bg, new THREE.BoxGeometry(W + 0.26, B0, D + 0.26), metalDark, 0, B0 / 2, 0);

      if (b.kind === 'block') {
        addMesh(bg, new THREE.BoxGeometry(W, H, D), stone, 0, B0 + H / 2, 0);
        const rows = b.rows || 2;
        for (let r = 1; r < rows; r++) addMesh(bg, new THREE.BoxGeometry(W + 0.06, 0.06, D + 0.06), metalDark, 0, B0 + (H / rows) * r, 0);
        addMesh(bg, new THREE.BoxGeometry(W + 0.26, 0.16, D + 0.26), metalDark, 0, B0 + H + 0.08, 0);
        addMesh(bg, new THREE.BoxGeometry(W + 0.26, 0.2, 0.12), stoneDark, 0, B0 + H + 0.26, D / 2 + 0.07);
        addMesh(bg, new THREE.BoxGeometry(W + 0.26, 0.2, 0.12), stoneDark, 0, B0 + H + 0.26, -D / 2 - 0.07);
        addMesh(bg, new THREE.BoxGeometry(0.12, 0.2, D + 0.26), stoneDark, W / 2 + 0.07, B0 + H + 0.26, 0);
        addMesh(bg, new THREE.BoxGeometry(0.12, 0.2, D + 0.26), stoneDark, -W / 2 - 0.07, B0 + H + 0.26, 0);
        // 屋顶机组 + 天线灯
        addMesh(bg, new THREE.BoxGeometry(W * 0.3, 0.42, D * 0.32), metal, -W * 0.17, B0 + H + 0.4, 0);
        addMesh(bg, new THREE.CylinderGeometry(0.035, 0.045, 0.85, 6), metalDark, W * 0.22, B0 + H + 0.6, D * 0.08);
        addMesh(bg, new THREE.SphereGeometry(0.09, 10, 8), glowMat(theme.accent, 2.0), W * 0.22, B0 + H + 1.04, D * 0.08);
        addDoor(bg, fz, D, B0);
        pushWindows(b, rows, B0 + 0.82, (H - 0.9) / Math.max(1, rows), b.cols || 4, 0.34, 0.28, false);
        addNamePlate(bg, b, B0 + H - 0.28);
      } else if (b.kind === 'tower') {
        addMesh(bg, new THREE.BoxGeometry(W, H, D), stone, 0, B0 + H / 2, 0);
        addMesh(bg, new THREE.BoxGeometry(W + 0.2, 0.14, D + 0.2), metalDark, 0, B0 + H + 0.07, 0);
        const uW = W * 0.6, uH = 1.05;
        addMesh(bg, new THREE.BoxGeometry(uW, uH, uW), stone, 0, B0 + H + 0.14 + uH / 2, 0);
        addMesh(bg, new THREE.BoxGeometry(uW + 0.16, 0.1, uW + 0.16), metalDark, 0, B0 + H + 0.14 + uH + 0.05, 0);
        const roofH = 0.85, roofY = B0 + H + 0.14 + uH + 0.1 + roofH / 2;
        const roof = addMesh(bg, new THREE.ConeGeometry(uW * 0.82, roofH, 4), mat(0x3a2c1c, { rough: 0.7, metal: 0.25 }), 0, roofY, 0);
        roof.rotation.y = Math.PI / 4;
        addMesh(bg, new THREE.SphereGeometry(0.1, 12, 10), glowMat(theme.accent, 2.2), 0, roofY + roofH / 2 + 0.05, 0);
        // 钟面
        const cy = B0 + H * 0.78;
        addMesh(bg, new THREE.CircleGeometry(0.3, 32), glowMat(theme.accent, 0.75), 0, cy, D / 2 + 0.03);
        addMesh(bg, new THREE.TorusGeometry(0.3, 0.035, 8, 32), neon, 0, cy, D / 2 + 0.05);
        addMesh(bg, new THREE.BoxGeometry(0.045, 0.2, 0.03), metalDark, 0, cy + 0.07, D / 2 + 0.07);
        addMesh(bg, new THREE.BoxGeometry(0.14, 0.045, 0.03), metalDark, 0.05, cy, D / 2 + 0.07);
        for (const s of [-1, 1]) {
          addMesh(bg, new THREE.BoxGeometry(0.05, 0.5, 0.22), glowMat(theme.accent, 1.0), s * (W / 2 + 0.03), B0 + 1.1, 0.5);
          addMesh(bg, new THREE.BoxGeometry(0.05, 0.5, 0.22), glowMat(theme.accent, 1.0), s * (W / 2 + 0.03), B0 + 1.1, -0.5);
          addMesh(bg, new THREE.BoxGeometry(0.2, 0.32, 0.04), glowMat(theme.accent, 1.1), s * uW * 0.28, B0 + H + 0.14 + uH * 0.5, uW / 2 + 0.02);
        }
        addDoor(bg, fz, D, B0);
        addNamePlate(bg, b, B0 + H - 0.26);
      } else if (b.kind === 'shop') {
        addMesh(bg, new THREE.BoxGeometry(W, H, D), stone, 0, B0 + H / 2, 0);
        addMesh(bg, new THREE.BoxGeometry(W + 0.22, 0.14, D + 0.22), metalDark, 0, B0 + H + 0.07, 0);
        const awnM = mat(theme.accent2, { rough: 0.6, metal: 0.15, emissive: theme.accent2, ei: 0.22 });
        for (let i = 0; i < 6; i++) {
          const aw = (W * 0.88) / 6;
          const a = addMesh(bg, new THREE.BoxGeometry(aw * 0.94, 0.06, 0.62), i % 2 ? awnM : metalDark, -W * 0.44 + aw * (i + 0.5), B0 + 1.5, fz * (D / 2 + 0.27));
          a.rotation.x = fz * -0.28;
        }
        addMesh(bg, new THREE.BoxGeometry(W * 0.52, 0.62, 0.05), glowMat(theme.accent, 1.0), -W * 0.19, B0 + 0.9, fz * (D / 2 + 0.03));
        addMesh(bg, new THREE.BoxGeometry(W * 0.52 + 0.1, 0.07, 0.1), metalDark, -W * 0.19, B0 + 1.24, fz * (D / 2 + 0.04));
        addMesh(bg, new THREE.BoxGeometry(W * 0.52 + 0.1, 0.07, 0.1), metalDark, -W * 0.19, B0 + 0.56, fz * (D / 2 + 0.04));
        addDoor(bg, fz, D, B0, W * 0.28);
        pushWindows(b, 1, B0 + 1.2, 0.3, 3, 0.3, 0.26, true);
        addNamePlate(bg, b, B0 + H - 0.26);
      } else if (b.kind === 'temple') {
        addMesh(bg, new THREE.BoxGeometry(W + 0.3, 0.24, D + 0.3), stoneDark, 0, 0.12, 0);
        addMesh(bg, new THREE.BoxGeometry(W + 0.1, 0.16, D + 0.1), stone, 0, 0.32, 0);
        const zf = fz * (D / 2 - 0.55), zb = -fz * (D / 2 - 0.32);
        addMesh(bg, new THREE.BoxGeometry(W * 0.82, 1.45, 0.26), stone, 0, 0.4 + 0.725, zb);
        for (const px of [-W * 0.35, -W * 0.13, W * 0.13, W * 0.35]) {
          addMesh(bg, new THREE.CylinderGeometry(0.13, 0.16, 1.45, 10), stone, px, 0.4 + 0.725, zf);
          addMesh(bg, new THREE.BoxGeometry(0.36, 0.1, 0.36), metalDark, px, 0.45, zf);
          addMesh(bg, new THREE.BoxGeometry(0.36, 0.1, 0.36), metalDark, px, 1.86, zf);
        }
        addMesh(bg, new THREE.BoxGeometry(W * 0.94, 0.18, D * 0.94), stoneDark, 0, 0.4 + 1.45 + 0.1, 0);
        addMesh(bg, new THREE.BoxGeometry(W * 0.5, 0.16, D * 0.5), stone, 0, 0.4 + 1.45 + 0.27, 0);
        const gem = addMesh(bg, new THREE.OctahedronGeometry(0.24, 0), crystal, 0, 1.25, 0);
        gem.scale.set(1, 1.6, 1);
        addMesh(bg, new THREE.TorusGeometry(0.4, 0.02, 6, 24), neon, 0, 1.25, 0).rotation.x = Math.PI / 2;
        for (const s of [-1, 1]) addMesh(bg, new THREE.BoxGeometry(0.18, 0.5, 0.18), glowMat(theme.accent, 1.4), s * (W * 0.35), 0.55, zf + fz * 0.3);
        addNamePlate(bg, b, 0.4 + 1.45 + 0.55);
      } else if (b.kind === 'tank') {
        addMesh(bg, new THREE.BoxGeometry(W * 0.86, 0.2, D * 0.86), stoneDark, 0, 0.1, 0);
        for (const [dx, dz, rr, hh] of [[-0.85, 0.25, 0.82, 2.1], [0.85, -0.35, 0.72, 1.8]]) {
          const tm = mat(0x2b4a63, { rough: 0.32, metal: 0.8 });
          addMesh(bg, new THREE.CylinderGeometry(rr, rr, hh, 20), tm, dx, 0.2 + hh / 2, dz);
          const cap = addMesh(bg, new THREE.SphereGeometry(rr, 20, 12), tm, dx, 0.2 + hh, dz);
          cap.scale.set(1, 0.55, 1);
          for (const yy of [0.2 + hh * 0.3, 0.2 + hh * 0.62, 0.2 + hh * 0.9]) addMesh(bg, new THREE.TorusGeometry(rr + 0.02, 0.028, 6, 26), neon, dx, yy, dz).rotation.x = Math.PI / 2;
          addMesh(bg, new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), metalDark, dx, 0.2 + hh + rr * 0.5, dz);
        }
        addMesh(bg, new THREE.BoxGeometry(1.9, 0.14, 0.16), metalDark, 0, 1.9, -0.05);
        addNamePlate(bg, b, 2.75);
      }
    }

    // 窗灯：InstancedMesh 两种材质（亮 / 暗）
    if (winSlots.length) {
      const wgeo = new THREE.BoxGeometry(1, 1, 0.06);
      const litMat = glowMat(theme.accent, 1.05);
      const dimMat = mat(0x0c0e16, { rough: 0.35, metal: 0.5 });
      const lit = winSlots.filter((s) => s.lit), dim = winSlots.filter((s) => !s.lit);
      const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();
      const putWin = (arr, material) => {
        if (!arr.length) return;
        const im = new THREE.InstancedMesh(wgeo, material, arr.length);
        for (let i = 0; i < arr.length; i++) {
          const s = arr[i];
          e4.set(0, s.ry, 0); q4.setFromEuler(e4);
          v4.set(s.x, s.y, s.z); s4.set(s.w, s.h, 1);
          m4.compose(v4, q4, s4);
          im.setMatrixAt(i, m4);
        }
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = false; im.receiveShadow = false;
        root.add(im);
      };
      putWin(lit, litMat); putWin(dim, dimMat);
    }
  }

  // —— 环廊灯柱（贴墙摆放，碰撞见 SOLIDS） ——
  {
    const ringGlow = glowMat(theme.accent, 1.8);
    for (const [lx, lz] of [[-10.9, 0], [10.9, 0], [-4.8, -8.0], [4.8, -8.0], [-4.8, 8.0], [4.8, 8.0]]) {
      addMesh(root, new THREE.CylinderGeometry(0.07, 0.1, 2.6, 8), metalDark, lx, 1.3, lz);
      addMesh(root, new THREE.BoxGeometry(0.46, 0.1, 0.46), metal, lx, 2.62, lz);
      addMesh(root, new THREE.SphereGeometry(0.16, 14, 12), ringGlow, lx, 2.78, lz);
      const rg = addMesh(root, new THREE.TorusGeometry(0.26, 0.02, 6, 20), neon2, lx, 0.06, lz);
      rg.rotation.x = Math.PI / 2;
    }
  }

  // —— 穹顶星点 ——
  const starGeo = new THREE.BufferGeometry();
  const N = 200, arr = new Float32Array(N * 3);
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2, r = 13 + rnd() * 14, y = 3.5 + rnd() * 12;
    arr[i * 3] = Math.cos(a) * r; arr[i * 3 + 1] = y; arr[i * 3 + 2] = Math.sin(a) * r - 4;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9fc4ff, size: 0.07, transparent: true, opacity: 0.7, depthWrite: false }));
  root.add(stars);

  root.userData.parts = { gate, portalDisc, portalDisc2, portalRing, portalRing2, gateLight, coreOrb, coreCage, coreCage2, coreLight, pillars, billboards, crystals, props, liquid, liquidMat, steam, rocks, prisms, stars, neon, neon2, crystalMat: crystal, screen, portalMat, portalMat2, loop, loop2 };
  root.userData.walls = walls;

  // —— 可收集物「光尘结晶 / 补给箱」：地图上 3 处发光物件，靠近自动拾取 ——
  const pickups = [];
  const PICKUP_SPOTS = [
    { id: key + '-a', x: -3.2, z: 2.4, type: 'crystal', label: '光尘结晶', icon: '✦', tint: theme.accent },
    { id: key + '-b', x: 3.4, z: -2.0, type: 'bait', label: '属性诱饵补给', icon: '◈', tint: theme.accent2 },
    { id: key + '-c', x: 0.0, z: -3.4, type: 'crystal', label: '光尘结晶', icon: '✦', tint: theme.portal },
    { id: key + '-d', x: 10.2, z: 4.6, type: 'crystal', label: '光尘结晶', icon: '✦', tint: theme.accent },
    { id: key + '-e', x: -10.2, z: 4.6, type: 'bait', label: '属性诱饵补给', icon: '◈', tint: theme.accent2 },
  ];
  // 骨骼蒙皮：每个拾取物一套 SkinRig（rigRoot → core 浮动/自转、ring 环绕、base 地面环脉动）
  for (const spot of PICKUP_SPOTS) {
    const g = grp(root, spot.x, 0, spot.z);
    const gm = glowMat(spot.tint, 2.2);
    const pr = SkinRig();
    const baseY = spot.type === 'bait' ? 0.62 : 0.78;
    pr.bone('core', null, 0, baseY, 0);
    pr.bone('ring', null, 0, baseY, 0, Math.PI / 2, 0, 0);
    pr.bone('base', null, 0, 0.02, 0);
    if (spot.type === 'bait') {
      // 补给箱：小方箱 + 发光带
      pr.addLocal(new THREE.BoxGeometry(0.42, 0.42, 0.42), mat(0x3a3022, { rough: 0.45, metal: 0.6 }), 'core', 0, 0, 0);
      pr.addLocal(new THREE.BoxGeometry(0.46, 0.08, 0.46), gm, 'core', 0, 0, 0);
      pr.addLocal(new THREE.BoxGeometry(0.08, 0.46, 0.46), gm, 'core', 0, 0, 0);
      pr.addLocal(new THREE.TorusGeometry(0.34, 0.025, 6, 20), gm, 'ring', 0, 0, 0);
    } else {
      // 光尘结晶：旋转八面体 + 光环
      pr.addLocal(new THREE.OctahedronGeometry(0.26, 0), gm, 'core', 0, 0, 0, { scale: [1, 1.5, 1] });
      pr.addLocal(new THREE.TorusGeometry(0.36, 0.022, 6, 24), glowMat(spot.tint, 1.8), 'ring', 0, 0, 0);
    }
    // 地面标识环 + 点光（点光仍直接挂 g，隐藏时只关 intensity）
    pr.addLocal(new THREE.RingGeometry(0.34, 0.42, 24), glowMat(spot.tint, 1.2, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 'base', 0, 0, 0, { rx: -Math.PI / 2 });
    const pbuilt = pr.build('pickup-' + spot.id);
    g.add(pbuilt.group);
    const light = new THREE.PointLight(spot.tint, 0.9, 3.6, 2);
    light.position.set(0, 0.8, 0);
    g.add(light);
    g.userData.pickupId = spot.id;
    pickups.push({ id: spot.id, type: spot.type, label: spot.label, icon: spot.icon, g, rig: pbuilt, core: pbuilt.bones.core, ring: pbuilt.bones.ring, baseRing: pbuilt.bones.base, spin: pbuilt.bones.rigRoot, light, baseY, phase: Math.random() * 6.28, taken: false });
  }
  root.userData.pickups = pickups;

  // —— 事件点：NPC 训练师（发光人形立牌）/ 石碑（发光碑体） ——
  const eventPoints = [];
  // 与 game.js ZONES[i].events 的坐标/名称一一对应（每区 2 个事件点）
  const EV_MAP = {
    'B-01': { npc: { x: 8.6, z: 2.4, label: '流浪训练师 · 阿澈' }, stele: { x: -8.6, z: -2.4, label: '锈蚀石碑' } },
    'B-02': { npc: { x: -8.6, z: 2.4, label: '管线工程师 · 洛' }, stele: { x: 8.6, z: -2.4, label: '冷却石碑' } },
    'B-03': { npc: { x: -8.6, z: -2.4, label: '渊行者 · 岚' }, stele: { x: 8.6, z: 2.4, label: '裂隙石碑' } },
    'B-04': { npc: { x: 8.6, z: -2.4, label: '渊行者 · 澜' }, stele: { x: -8.6, z: 2.4, label: '晨昏石碑' } }
  };
  const spotsFor = EV_MAP[key] || EV_MAP['B-01'];
  const EVENT_SPOTS = [
    { id: key + '-npc', type: 'npc', x: spotsFor.npc.x, z: spotsFor.npc.z, label: spotsFor.npc.label },
    { id: key + '-stele', type: 'stele', x: spotsFor.stele.x, z: spotsFor.stele.z, label: spotsFor.stele.label }
  ];
  // 骨骼蒙皮：每个事件点一套 SkinRig（rigRoot → body 主体 / float 顶部浮动标记 / ring 地面光环）
  for (const spot of EVENT_SPOTS) {
    const g = grp(root, spot.x, 0, spot.z);
    const tint = THEMES[key]?.accent ?? 0xe3b76a;
    const em = glowMat(tint, 1.6);
    const er = SkinRig();
    er.bone('body', null, 0, 0, 0);
    er.bone('float', null, 0, spot.type === 'npc' ? 2.15 : 1.78, 0);
    er.bone('ring', null, 0, 0.025, 0, -Math.PI / 2, 0, 0);
    if (spot.type === 'npc') {
      // NPC 训练师：人身（双腿、躯干披风、头、肩灯）+ 头顶浮动光晶
      const skinM = mat(0xd8a98a, { rough: 0.7 });
      const clothM = mat(0x2a2434, { rough: 0.75, metal: 0.1 });
      const cloakM = mat(0x3a2c1c, { rough: 0.8 });
      er.add(new THREE.BoxGeometry(0.12, 0.55, 0.14), clothM, 'body', -0.11, 0.28, 0);
      er.add(new THREE.BoxGeometry(0.12, 0.55, 0.14), clothM, 'body', 0.11, 0.28, 0);
      er.add(new THREE.BoxGeometry(0.42, 0.55, 0.26), cloakM, 'body', 0, 0.85, 0);
      er.add(new THREE.BoxGeometry(0.44, 0.07, 0.28), em, 'body', 0, 0.62, 0);
      er.add(new THREE.SphereGeometry(0.17, 16, 12), skinM, 'body', 0, 1.3, 0);
      er.add(new THREE.SphereGeometry(0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0x111214, { rough: 0.8 }), 'body', 0, 1.34, 0);
      er.add(new THREE.BoxGeometry(0.16, 0.3, 0.16), clothM, 'body', -0.3, 0.88, 0);
      er.add(new THREE.BoxGeometry(0.16, 0.3, 0.16), clothM, 'body', 0.3, 0.88, 0);
      // 灯杖（肩侧斜举）+ 头顶感叹
      er.add(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), mat(0x8a7a5a, { rough: 0.5, metal: 0.5 }), 'body', 0.36, 1.05, 0.04, { rz: -0.12 });
      er.add(new THREE.SphereGeometry(0.07, 10, 8), em, 'body', 0.2, 1.72, 0.04);
      er.addLocal(new THREE.OctahedronGeometry(0.13, 0), em, 'float', 0, 0, 0);
    } else {
      // 石碑：碑座 + 碑身 + 符纹 + 顶部光球
      er.add(new THREE.BoxGeometry(0.95, 0.16, 0.6), mat(0x241f1a, { rough: 0.8 }), 'body', 0, 0.08, 0);
      er.add(new THREE.BoxGeometry(0.62, 1.35, 0.26), mat(0x3a332a, { rough: 0.75, metal: 0.1 }), 'body', 0, 0.82, 0);
      er.add(new THREE.BoxGeometry(0.4, 0.86, 0.29), em, 'body', 0, 0.85, 0);
      er.add(new THREE.BoxGeometry(0.74, 0.1, 0.34), mat(0x241f1a, { rough: 0.8 }), 'body', 0, 1.52, 0);
      er.addLocal(new THREE.SphereGeometry(0.11, 14, 10), em, 'float', 0, 0, 0);
    }
    er.addLocal(new THREE.RingGeometry(0.42, 0.52, 28), glowMat(tint, 1.0, { transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 'ring', 0, 0, 0);
    const ebuilt = er.build('event-' + spot.id);
    g.add(ebuilt.group);
    const light = new THREE.PointLight(tint, 0.8, 4.2, 2);
    light.position.set(0, 1.3, 0);
    g.add(light);
    g.userData.eventId = spot.id;
    eventPoints.push({ id: spot.id, type: spot.type, label: spot.label, g, rig: ebuilt, body: ebuilt.bones.body, floatBone: ebuilt.bones.float, baseRing: ebuilt.bones.ring, light, phase: Math.random() * 6.28, done: false });
  }
  root.userData.events = eventPoints;
  return root;
}

// 程序化地面贴图：用 2D canvas 画地砖 / 格栅 / 结界符文（CanvasTexture 走 Three.js 官方 API）
function makeFloorTexture(key, theme) {
  let cvs;
  try { cvs = document.createElement('canvas'); } catch (e) { return null; }
  if (!cvs || !cvs.getContext) return null;
  const w = 1024, h = 760;
  cvs.width = w; cvs.height = h;
  const g = cvs.getContext('2d');
  if (!g) return null;
  const base = '#' + theme.ground.toString(16).padStart(6, '0');
  const line = '#' + theme.accent2.toString(16).padStart(6, '0');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // 细网格
  g.strokeStyle = 'rgba(140,180,255,0.09)'; g.lineWidth = 1;
  for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  if (key === 'B-01') {
    // 断裂石板 + 锈迹
    for (let i = 0; i < 46; i++) {
      const x = (i * 197) % w, y = (i * 331) % h, s = 26 + (i % 5) * 10;
      g.strokeStyle = 'rgba(8,12,22,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * 0.6); g.lineTo(x + s * 0.4, y + s); g.stroke();
      g.fillStyle = 'rgba(255,150,60,0.06)'; g.fillRect(x + 4, y + 4, s * 0.6, s * 0.3);
    }
    g.strokeStyle = 'rgba(255,180,90,0.10)'; g.lineWidth = 3;
    g.strokeRect(160, 90, 704, 580);
  } else if (key === 'B-02') {
    // 金属格栅 + 冷却液管道
    g.strokeStyle = 'rgba(120,200,255,0.18)'; g.lineWidth = 2;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = 'rgba(80,200,255,0.07)';
    for (let i = 0; i < 12; i++) g.fillRect(0, i * 64 + 8, w, 6);
    g.strokeStyle = 'rgba(90,220,255,0.18)'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(w / 2, h / 2, 300, 210, 0, 0, Math.PI * 2); g.stroke();
  } else if (key === 'B-04') {
    // 晨昏纹路：暖金大环 + 冷青细环 + 贯穿的晨昏线
    g.strokeStyle = 'rgba(255,176,138,0.22)'; g.lineWidth = 5;
    g.beginPath(); g.arc(w / 2, h / 2, 240, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(140,220,235,0.16)'; g.lineWidth = 2;
    g.beginPath(); g.arc(w / 2, h / 2, 330, 0, Math.PI * 2); g.stroke();
    const band = g.createLinearGradient(0, 0, w, h);
    band.addColorStop(0, 'rgba(255,190,120,0.14)');
    band.addColorStop(0.5, 'rgba(255,220,170,0.22)');
    band.addColorStop(1, 'rgba(120,190,220,0.14)');
    g.strokeStyle = band; g.lineWidth = 26;
    g.beginPath(); g.moveTo(w * 0.1, h * 0.92); g.lineTo(w * 0.9, h * 0.08); g.stroke();
    g.fillStyle = 'rgba(255,200,140,0.3)';
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, r = 240;
      g.fillRect(w / 2 + Math.cos(a) * r - 4, h / 2 + Math.sin(a) * r - 4, 8, 8);
    }
  } else {
    // 暗紫裂隙 + 符文环
    g.strokeStyle = 'rgba(190,150,255,0.20)'; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      g.beginPath(); g.moveTo(w / 2, h / 2);
      g.lineTo(w / 2 + Math.cos(a) * 420, h / 2 + Math.sin(a) * 330); g.stroke();
    }
    g.strokeStyle = 'rgba(210,170,255,0.28)'; g.lineWidth = 5;
    g.beginPath(); g.arc(w / 2, h / 2, 150, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 270, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, r = 270;
      g.fillStyle = 'rgba(220,180,255,0.35)';
      g.fillRect(w / 2 + Math.cos(a) * r - 5, h / 2 + Math.sin(a) * r - 5, 10, 10);
    }
  }
  // 边缘暗角
  const grd = g.createRadialGradient(w / 2, h / 2, 200, w / 2, h / 2, 640);
  grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  try {
    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  } catch (e) { return null; }
}

/* ================================================================
 * 四、渲染器 / 相机 / 灯光
 * ================================================================ */
/* ================================================================
 * 四、渲染器 / 相机 / 灯光
 * ================================================================ */
function createDiorama() {
  const host = document.getElementById('stage3d');
  if (!host) return null;
  if (host.dataset.mounted) return null;

  // 画质分级（阶段 17）：low = 低端机自动降级（1.15 倍像素比、关阴影、半帧渲染）；mid = 像素比上限 2 倍。
  // 可由 window.__GY3D.setQuality('low') 手动切换，或由 game.js 设置面板写入 state.lowPerf 后调用。
  const QUALITY = { high: { dpr: 2, shadow: true, frameMs: 0 }, low: { dpr: 1.15, shadow: false, frameMs: 33 } };
  // 初始画质：优先跟游戏存档的 state.lowPerf（init 里已按低端机自动判定过），否则自动探测
  let quality = 'high';
  try {
    const gs = (typeof window !== 'undefined' && window.__GY && window.__GY.state) || null;
    if (gs && gs.lowPerf === true) quality = 'low';
    else if (!gs && ((isFinite(navigator.deviceMemory) && navigator.deviceMemory <= 2) || (isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency <= 2))) quality = 'low';
  } catch (e) { /* keep high */ }
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(QUALITY[quality].dpr);
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  renderer.shadowMap.enabled = QUALITY[quality].shadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);
  host.dataset.mounted = '1';

  // —— 场景（背景透明，叠加在 CSS 渐变之上）——
  const scene = new THREE.Scene();
  // 雾（线性雾，拉远层次；颜色稍后按主题切换）
  scene.fog = new THREE.Fog(0x0e0c14, 24, 60);

  // —— 相机：正面略俯视的 3/4 视角，窗口比例自适应 ——
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 160);
  function fitCamera() {
    const w = host.clientWidth || window.innerWidth, h = host.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    // 让主体在横屏/竖屏都留在画面中央区域：竖直视角随宽高比补偿
    const fov = aspect < 0.9 ? 52 : 38;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const orbit = { az: 0, target: new THREE.Vector3(0, 1.05, 2.6), zoom: 1, baseDist: 27.5 };
  // —— 战斗 3D 状态（必须声明在 applyCamera 首次调用之前，避免 TDZ）——
  const battle3d = {
    active: false, enemy: null, enemySpecies: '', enemyIsBoss: false, enemyRef: null,
    enemyDead: false, enemyPos: new THREE.Vector3(), allyPos: new THREE.Vector3(),
    trainerPos: new THREE.Vector3(), trainerYaw: 0,
    dirX: 0, dirZ: -1, toEX: 0, toEZ: 1, anims: [],
  };
  const bcam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), tpos: new THREE.Vector3(), tlook: new THREE.Vector3(), side: 0.24 };
  let camReturn = 0;
  let skillFocus = null; // 技能特写：{ who, t } —— 期间镜头推近施法者，0.7s 后自动收回到常规机位
  const camReturnFrom = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  let battleGlow = null;
  const _lookTmp = new THREE.Vector3();
  // 阶段 10：探索镜头被四角建筑挡住时，沿视线把镜头往回收
  function camBlockedByBuilding(cx, cy, cz, px, py, pz) {
    for (const r of BUILDING_RECTS) {
      if (px > r.x0 - 0.3 && px < r.x1 + 0.3 && pz > r.z0 - 0.3 && pz < r.z1 + 0.3 && py < r.top + 0.3) return true;
      for (let i = 1; i <= 14; i++) {
        const t = i / 14;
        const x = cx + (px - cx) * t, y = cy + (py - cy) * t, z = cz + (pz - cz) * t;
        if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && y < r.top) return true;
      }
    }
    return false;
  }
  let exploreDistNow = 0;
  function applyCamera() {
    // 战斗 3D：镜头由 updateBattleCamera 驱动
    if (battle3d.active) {
      camera.position.copy(bcam.pos);
      if (battleShake > 0.001) {
        // 受击震动：在基准机位上叠加短促抖动（衰减见 tick）
        camera.position.x += (Math.random() - 0.5) * battleShake;
        camera.position.y += (Math.random() - 0.5) * battleShake * 0.7;
        camera.position.z += (Math.random() - 0.5) * battleShake;
      }
      camera.lookAt(bcam.look);
      return;
    }
    const want = orbit.baseDist * (orbit.zoom || 1);
    const pitch = 0.84; // 约 48° 俯视：拉近后角色与细节都在画面里
    let dist = want;
    for (let k = 0; k < 30; k++) {
      const d = want - k * 0.5;
      if (d < 3.2) { dist = 3.2; break; }
      const qx = orbit.target.x + Math.sin(orbit.az) * Math.cos(pitch) * d;
      const qy = orbit.target.y + Math.sin(pitch) * d;
      const qz = orbit.target.z + Math.cos(orbit.az) * Math.cos(pitch) * d;
      if (!camBlockedByBuilding(orbit.target.x, orbit.target.y, orbit.target.z, qx, qy, qz)) { dist = d; break; }
      dist = d;
    }
    if (exploreDistNow <= 0) exploreDistNow = dist;
    exploreDistNow += (dist - exploreDistNow) * 0.22;
    const px = orbit.target.x + Math.sin(orbit.az) * Math.cos(pitch) * exploreDistNow;
    const py = orbit.target.y + Math.sin(pitch) * exploreDistNow;
    const pz = orbit.target.z + Math.cos(orbit.az) * Math.cos(pitch) * exploreDistNow;
    if (camReturn > 0) {
      // 战斗结束：从战斗镜头平滑滑回探索镜头
      const k = 1 - camReturn;
      camera.position.set(
        camReturnFrom.pos.x + (px - camReturnFrom.pos.x) * k,
        camReturnFrom.pos.y + (py - camReturnFrom.pos.y) * k,
        camReturnFrom.pos.z + (pz - camReturnFrom.pos.z) * k
      );
      _lookTmp.set(
        camReturnFrom.look.x + (orbit.target.x - camReturnFrom.look.x) * k,
        camReturnFrom.look.y + (orbit.target.y - camReturnFrom.look.y) * k,
        camReturnFrom.look.z + (orbit.target.z - camReturnFrom.look.z) * k
      );
      camera.lookAt(_lookTmp);
      return;
    }
    camera.position.set(px, py, pz);
    camera.lookAt(orbit.target);
  }
  applyCamera();
  fitCamera();

  // —— 根节点：地台整体略微俯视摆放 ——
  const world = grp(scene, 0, 0, 0);
  world.rotation.y = 0;

  // —— 灯光（墨金冷夜）：暗部压冷、主光暖、轮廓光弱 ——
  const hemi = new THREE.HemisphereLight(0x5a6a90, 0x05050a, 0.7);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight(0x40465e, 0.45);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xfff0d2, 1.85);
  key.position.set(5.5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -20; key.shadow.camera.right = 20;
  key.shadow.camera.top = 15; key.shadow.camera.bottom = -15;
  key.shadow.camera.near = 1; key.shadow.camera.far = 60;
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.04;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x8fa8d8, 0.55);
  fill.position.set(-7, 4.5, 5);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0x9fb4ff, 0.85);
  rim.position.set(-2.5, 5.5, -8);
  scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0x6fe0d8, 0.45);
  rim2.position.set(5, 3.5, -7);
  scene.add(rim2);

  // 角色正面补光（相机方向），保证深色铠甲在暗色场景里读得出体积
  const frontFill = new THREE.DirectionalLight(0xdfe6ff, 1.05);
  frontFill.position.set(2, 3.5, 9);
  scene.add(frontFill);
  const backLight = new THREE.PointLight(0x8fb0ff, 0.55, 12, 2);
  backLight.position.set(0, 3, 3.2);
  scene.add(backLight);
  // —— 建模：三张地图（三个区域各一张，常驻，按区域切换可见性）——
  const mapSets = {};
  for (const key of Object.keys(THEMES)) {
    const mp = buildMap(THEMES[key], key);
    mp.visible = false;
    world.add(mp);
    mapSets[key] = mp;
  }
  let zoneKey = 'B-01';

  // —— 建模：角色（训练师 Kael）+ 同伴怪兽 ——
  const trainer = buildTrainer();
  trainer.scale.setScalar(1.0);
  world.add(trainer);
  let pet = null;
  let petSpecies = '';
  let petEvolved = false;
  let petAscended = false;
  function createPet(speciesId, evolved, ascend) {
    if (pet) { world.remove(pet); disposeObject(pet); }
    pet = buildMonster(speciesId || 'lumi', { evolved: !!evolved, ascend: !!ascend });
    pet.scale.setScalar(1.0);
    world.add(pet);
    petSpecies = speciesId || 'lumi';
    petEvolved = !!evolved;
    petAscended = !!ascend;
  }
  // 销毁旧模型：释放几何体，并把属于它的材质一起释放（材质有缓存复用，按 dispose 安全处理）
  function disposeObject(obj) {
    obj.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton && o.skeleton.dispose) o.skeleton.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) { if (m && m.dispose) m.dispose(); }
      }
    });
  }
  createPet('lumi', false);
  let petForced = null; // 调试/外部强制指定：{ species, evolved }
  let petSig = '';       // 当前出战兽签名（uid|species|evo），变化时解除 petForced
  function syncPet() {
    const host = gameHost();
    const st = host && host.state;
    if (!st || !Array.isArray(st.collection)) return;
    const act = st.collection.find((m) => m.uid === st.activeUid) || st.collection[0];
    if (!act) return;
    const sp = act.species || 'lumi';
    const stage = act.evoStage || (act.evo ? 1 : 0);
    const evo = stage > 0;
    const asc = stage >= 2;
    const sig = (act.uid || '') + '|' + sp + '|' + stage;
    if (sig !== petSig) {
      petSig = sig; petForced = null; // 出战兽或进化状态变了：解除强制并自动跟随
      if (battle3d.active) {
        // 战斗换兽/进化：清掉旧的出战兽动作，新模型弹入场
        battle3d.anims = battle3d.anims.filter((a) => a.who !== 'ally');
        pushBattleAnim('ally', 'appear', 0.45);
        fireRing(battle3d.allyPos.x, battle3d.allyPos.z, THEMES[zoneKey]?.accent ?? 0x9fe6ff, false);
      }
    }
    if (petForced) return;
    if (sp !== petSpecies || evo !== petEvolved || asc !== petAscended) {
      createPet(sp, evo, asc);
      if (battle3d.active) {
        // 战斗中新上场的怪兽立即站到出战位（否则会闪一帧在原点）
        pet.position.set(battle3d.allyPos.x, 0.42, battle3d.allyPos.z);
        pet.rotation.set(0, Math.atan2(battle3d.dirX, battle3d.dirZ), 0);
      }
    }
  }
  syncPet();

  /* ================================================================
   * 战斗 3D（阶段 8）：敌方怪兽模型 + 战斗镜头 + 骨骼动作
   * 关键约束：战斗期间绝不增删点光源 —— 场景灯光数变化会让 Three.js
   * 重编译全部材质（实测单帧 ~1 秒卡顿，见拾取卡顿修复）。
   * 做法：敌方模型自带的点光在加入场景前摘掉，改用下面这盏常驻点光。
   * ================================================================ */
  battleGlow = new THREE.PointLight(0xffc670, 0, 6.5, 2);
  battleGlow.position.set(0, 1.0, 0);
  world.add(battleGlow);

  function removeBattleEnemy() {
    if (battle3d.enemy) { world.remove(battle3d.enemy); disposeObject(battle3d.enemy); battle3d.enemy = null; }
    battle3d.enemySpecies = '';
    battle3d.enemyDead = false;
    if (battleGlow) battleGlow.intensity = 0;
  }

  function createBattleEnemy(speciesId, isBoss) {
    if (battle3d.enemy) { world.remove(battle3d.enemy); disposeObject(battle3d.enemy); battle3d.enemy = null; }
    const sp = speciesId || 'lumi';
    const g = buildMonster(sp, { evolved: false });
    const rig = g.userData.rig;
    const ownGlow = rig && rig.lights && rig.lights.glow;
    if (ownGlow) {
      if (ownGlow.parent) ownGlow.parent.remove(ownGlow); // 摘掉自带点光，避免灯光数变化
      if (battleGlow) battleGlow.color.copy(ownGlow.color);
      rig.lights.glow = battleGlow;
    }
    g.userData.battleBase = isBoss ? 1.2 : 1.0;
    g.scale.setScalar(g.userData.battleBase);
    g.position.copy(battle3d.enemyPos);
    g.rotation.set(0, Math.atan2(-battle3d.dirX, -battle3d.dirZ), 0);
    world.add(g);
    battle3d.enemy = g;
    battle3d.enemySpecies = sp;
    battle3d.enemyIsBoss = !!isBoss;
    battle3d.enemyDead = false;
    if (battleGlow) battleGlow.intensity = 1.1;
  }

  // 站位：训练师面向敌方；敌方在正前方（被挡时按角度/距离退让）；出战兽在左前方
  function layoutBattle() {
    const px = player.x, pz = player.z;
    // 竖屏窄视角：站位整体收拢（否则 18° 的水平视角装不下 3.3m 的站位，出战兽会被切出画面）
    const narrow = (camera.aspect || 1) < 0.8;
    const k = narrow ? 0.72 : 1;
    let ex = px + Math.sin(player.yaw) * 2.9 * k, ez = pz + Math.cos(player.yaw) * 2.9 * k, found = false;
    for (const dd of [2.9, 2.5, 2.2, 1.9, 1.6]) {
      for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5, Math.PI]) {
        const yaw = player.yaw + da;
        const tx = px + Math.sin(yaw) * dd * k, tz = pz + Math.cos(yaw) * dd * k;
        if (walkable(tx, tz)) { ex = tx; ez = tz; found = true; break; }
      }
      if (found) break;
    }
    if (!found) { ex = clamp(px, BOUNDS.x0, BOUNDS.x1); ez = clamp(pz - 2.0, BOUNDS.z0, BOUNDS.z1); }
    const dx = ex - px, dz = ez - pz;
    const D = Math.hypot(dx, dz) || 1;
    battle3d.dirX = dx / D; battle3d.dirZ = dz / D;
    const rx = -battle3d.dirZ, rz = battle3d.dirX; // 屏幕右
    const ex2 = ex + rx * 0.32 * k, ez2 = ez + rz * 0.32 * k;
    if (walkable(ex2, ez2)) battle3d.enemyPos.set(ex2, 0, ez2); else battle3d.enemyPos.set(ex, 0, ez);
    // 出战兽站在左前方（不可走时逐步往训练师身边退）
    let alx = px + battle3d.dirX * 1.15 * k - rx * 0.82 * k, alz = pz + battle3d.dirZ * 1.15 * k - rz * 0.82 * k;
    if (!walkable(alx, alz)) { alx = px + battle3d.dirX * 0.9 * k - rx * 0.55 * k; alz = pz + battle3d.dirZ * 0.9 * k - rz * 0.55 * k; }
    if (!walkable(alx, alz)) { alx = px + battle3d.dirX * 0.6 * k; alz = pz + battle3d.dirZ * 0.6 * k; }
    battle3d.allyPos.set(alx, 0, alz);
    // 训练师站到己方出战兽外侧（同一深度），把镜头与怪兽之间的中线让出来
    let trx = alx - rx * 1.35 * k, trz = alz - rz * 1.35 * k;
    if (!walkable(trx, trz)) { trx = alx + rx * 1.35 * k; trz = alz + rz * 1.35 * k; }
    if (!walkable(trx, trz)) { trx = px; trz = pz; }
    battle3d.trainerPos.set(trx, 0, trz);
    battle3d.trainerYaw = Math.atan2(battle3d.enemyPos.x - trx, battle3d.enemyPos.z - trz);
    player.yaw = Math.atan2(battle3d.dirX, battle3d.dirZ);
    const ax = battle3d.enemyPos.x - battle3d.allyPos.x, az = battle3d.enemyPos.z - battle3d.allyPos.z;
    const L = Math.hypot(ax, az) || 1;
    battle3d.toEX = ax / L; battle3d.toEZ = az / L;
  }

  function pushBattleAnim(who, kind, dur, extra) {
    battle3d.anims.push(Object.assign({ who, kind, dur: dur || 0.5, t: 0 }, extra || {}));
  }

  // 战斗事件 → 骨骼/根节点动作 + 3D 技能特效（game.js 的 b3d() 调用，opts 带技能属性）
  function battleEvent(kind, opts) {
    if (!battle3d.active) return;
    opts = opts || {};
    const accent = THEMES[zoneKey]?.accent ?? 0x9fe6ff;
    const eX = battle3d.enemyPos.x, eZ = battle3d.enemyPos.z;
    const aX = battle3d.allyPos.x, aZ = battle3d.allyPos.z;
    switch (kind) {
      case 'allyAttack': pushBattleAnim('ally', 'lunge', 0.58, { dist: 1.25, hitAt: 0.72 }); moveFx('ally', opts); break;
      case 'enemyAttack': pushBattleAnim('enemy', 'lunge', 0.62, { dist: 1.15, hitAt: 0.8 }); moveFx('enemy', opts); break;
      case 'enemyHit': pushBattleAnim('enemy', 'hit', 0.42); fxImpact('enemy', opts); break;
      case 'allyHit': pushBattleAnim('ally', 'hit', 0.42); fxImpact('ally', opts); break;
      case 'bind': pushBattleAnim('enemy', 'bound', 0.9); fireRing(eX, eZ, 0x9fd3dc, false); fxSwirl(eX, eZ, 0x9fd3dc, 10); break;
      case 'enemyBound': pushBattleAnim('enemy', 'bound', 0.7); fxSwirl(eX, eZ, 0x9fd3dc, 6); break;
      case 'buff': pushBattleAnim('ally', 'buff', 0.55); fireRing(aX, aZ, accent, false); fxRise(aX, aZ, accent, 10); break;
      case 'charge': pushBattleAnim('ally', 'buff', 0.6); fireRing(aX, aZ, 0xffd76a, true); fxRise(aX, aZ, 0xffd76a, 16); break;
      case 'enemyCharge': pushBattleAnim('enemy', 'buff', 0.6); fireRing(eX, eZ, 0xff8a5a, true); fxRise(eX, eZ, 0xff8a5a, 16); break;
      case 'debuff': pushBattleAnim('enemy', 'debuff', 0.55); fxMist(eX, eZ, 0x8a6fd0, 12); break;
      case 'enemyBuff': pushBattleAnim('enemy', 'buff', 0.55); fireRing(eX, eZ, accent, false); fxRise(eX, eZ, accent, 10); break;
      case 'heal': pushBattleAnim('ally', 'heal', 0.6); fireRing(aX, aZ, 0x8fd6a0, false); fxRise(aX, aZ, 0x8fd6a0, 12); break;
      case 'miss': pushBattleAnim('enemy', 'dodge', 0.4); break;
      case 'allyDodge': pushBattleAnim('ally', 'dodge', 0.4); break;
      case 'bait': pushBattleAnim('ally', 'lunge', 0.45, { dist: 0.45, hitAt: 0.5 }); pushBattleAnim('enemy', 'bait', 0.55); break;
      case 'baitFail': pushBattleAnim('enemy', 'bait', 0.5); break;
      case 'capture': pushBattleAnim('enemy', 'capture', 0.8, { hold: true }); fireRing(eX, eZ, 0xffe08a, true); fxSwirl(eX, eZ, 0xffe08a, 12); break;
      case 'enemyFaint': battle3d.enemyDead = true; pushBattleAnim('enemy', 'faint', 0.85, { hold: true }); fireRing(eX, eZ, accent, true); fxBurst(eX, 0.9, eZ, accent, 22, { speed: 3.0, size: 0.5 }); break;
      case 'allyFaint': pushBattleAnim('ally', 'faint', 0.85, { hold: true }); fxBurst(aX, 0.7, aZ, 0x8fd6a0, 14, { speed: 2.2, size: 0.4 }); break;
      case 'swap': pushBattleAnim('ally', 'appear', 0.45); fireRing(aX, aZ, accent, false); fxRise(aX, aZ, accent, 8); break;
      default: break;
    }
  }

  /* ---------------- 阶段 11：战斗 / 技能特效动画（3D Sprite 粒子池） ---------------- */
  let battleShake = 0;    // 受击镜头震动（衰减）
  let battleFlash = 0;    // 命中瞬间 battleGlow 增亮（衰减）
  const fxAfterQ = [];    // 延时触发队列（同一次出手内的先后顺序）
  function fxAfter(t, fn) { fxAfterQ.push({ t, fn }); }

  function fxCanvasTex(size, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const fxTexGlow = fxCanvasTex(64, (g, s) => {
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.3, 'rgba(255,255,255,0.8)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
  });
  const fxTexStar = fxCanvasTex(64, (g, s) => {
    g.translate(s / 2, s / 2);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? s * 0.09 : s * 0.46;
      const a = i * Math.PI / 4 - Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.2);
    grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(0, 0, s * 0.2, 0, Math.PI * 2); g.fill();
  });
  const fxTexSlash = fxCanvasTex(64, (g, s) => {
    g.translate(s / 2, s / 2);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineWidth = s * 0.12;
    g.beginPath(); g.arc(0, 0, s * 0.3, -1.05, 1.05); g.stroke();
    g.lineWidth = s * 0.05;
    g.beginPath(); g.arc(0, 0, s * 0.4, -0.85, 0.85); g.stroke();
  });

  const FX_N = 96;
  const fxPool = [];
  for (let i = 0; i < FX_N; i++) {
    const mat = new THREE.SpriteMaterial({ map: fxTexGlow, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
    const spr = new THREE.Sprite(mat);
    spr.visible = false; spr.frustumCulled = false;
    world.add(spr);
    fxPool.push({ spr, mat, on: false, mode: 0, t: 0, life: 0, vx: 0, vy: 0, vz: 0, grav: 0, drag: 0, s0: 0.3, s1: 0.05, op: 1, rot: 0, rotV: 0, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, arc: 0, trail: 0, trailT: 0 });
  }
  function fxAlloc() {
    for (const p of fxPool) if (!p.on) return p;
    return fxPool[(Math.random() * FX_N) | 0];
  }
  function fxSetTex(p, tex) { if (p.mat.map !== tex) { p.mat.map = tex; p.mat.needsUpdate = true; } }

  // 普通粒子：从 (x,y,z) 出发，带初速度、重力、阻尼，缩放 s0→s1，透明度渐隐
  function fxParticle(o) {
    const p = fxAlloc();
    p.on = true; p.mode = 0; p.t = 0; p.life = o.life || 0.4;
    p.spr.position.set(o.x, o.y, o.z);
    p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0;
    p.grav = o.grav || 0; p.drag = o.drag || 0;
    p.s0 = o.s0 ?? 0.3; p.s1 = o.s1 ?? 0.02; p.op = o.op ?? 1;
    p.rot = o.rot || 0; p.rotV = o.rotV || 0;
    fxSetTex(p, o.tex || fxTexGlow);
    p.mat.color.setHex(o.color ?? 0xffffff);
    p.mat.opacity = p.op; p.mat.rotation = p.rot;
    p.spr.scale.setScalar(p.s0); p.spr.visible = true;
    return p;
  }
  // 一次性闪光（原地放大 + 渐隐）
  function fxFlash(x, y, z, color, size = 1.5, life = 0.3) {
    const p = fxAlloc();
    p.on = true; p.mode = 2; p.t = 0; p.life = life;
    p.spr.position.set(x, y, z);
    p.s0 = size * 0.35; p.s1 = size; p.op = 0.95;
    p.rot = Math.random() * Math.PI; p.rotV = (Math.random() - 0.5) * 2.4;
    fxSetTex(p, fxTexStar);
    p.mat.color.setHex(color); p.mat.opacity = 0.95; p.mat.rotation = p.rot;
    p.spr.scale.setScalar(p.s0); p.spr.visible = true;
  }
  // 投射物：从 (x0,y0,z0) 到 (x1,y1,z1) 沿抛物线飞，可拖尾
  function fxShot(o) {
    const p = fxAlloc();
    p.on = true; p.mode = 1; p.t = 0; p.life = o.dur || 0.42;
    p.x0 = o.x0; p.y0 = o.y0; p.z0 = o.z0; p.x1 = o.x1; p.y1 = o.y1; p.z1 = o.z1;
    p.arc = o.arc ?? 0.4; p.s0 = o.size || 0.6; p.s1 = p.s0 * 1.15; p.op = 1;
    p.trail = o.trail || 0; p.trailT = 0;
    fxSetTex(p, o.tex || fxTexGlow);
    p.mat.color.setHex(o.color ?? 0xffffff); p.mat.opacity = 1; p.mat.rotation = o.rot || 0;
    p.spr.position.set(o.x0, o.y0, o.z0); p.spr.scale.setScalar(p.s0); p.spr.visible = true;
    return p;
  }
  // 斩击：在目标处连闪 3 道弧光
  function fxSlash(x, y, z, color) {
    for (let i = 0; i < 3; i++) {
      fxAfter(i * 0.05, () => {
        const p = fxAlloc();
        p.on = true; p.mode = 2; p.t = 0; p.life = 0.26;
        p.spr.position.set(x + (Math.random() - 0.5) * 0.35, y + (Math.random() - 0.5) * 0.35, z + (Math.random() - 0.5) * 0.35);
        p.s0 = 0.8; p.s1 = 2.1; p.op = 0.95;
        p.rot = -0.9 + i * 0.5 + (Math.random() - 0.5) * 0.3; p.rotV = (i % 2 ? -1 : 1) * 1.3;
        fxSetTex(p, fxTexSlash);
        p.mat.color.setHex(color); p.mat.opacity = 0.95; p.mat.rotation = p.rot;
        p.spr.scale.setScalar(p.s0); p.spr.visible = true;
      });
    }
  }
  function fxBurst(x, y, z, color, n = 14, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const el = (Math.random() - 0.3) * (o.spread ?? 1.1);
      const sp = (o.speed ?? 2.5) * (0.35 + Math.random() * 0.9);
      fxParticle({
        x, y, z, color,
        vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * sp + (o.up ?? 0.8), vz: Math.sin(a) * Math.cos(el) * sp,
        life: (o.life ?? 0.45) * (0.65 + Math.random() * 0.6),
        s0: (o.size ?? 0.4) * (0.55 + Math.random() * 0.75), s1: 0.02,
        grav: o.grav ?? 3.4, drag: 2.2, op: 1,
        tex: Math.random() < 0.3 ? fxTexStar : fxTexGlow,
      });
    }
  }
  function fxRise(x, z, color, n = 10, spread = 0.7) {
    for (let i = 0; i < n; i++) {
      fxParticle({
        x: x + (Math.random() - 0.5) * spread * 2, y: 0.12 + Math.random() * 0.4, z: z + (Math.random() - 0.5) * spread * 2,
        vx: (Math.random() - 0.5) * 0.25, vy: 1.2 + Math.random() * 1.1, vz: (Math.random() - 0.5) * 0.25,
        life: 0.55 + Math.random() * 0.35, s0: 0.3 + Math.random() * 0.2, s1: 0.03,
        grav: -0.25, drag: 0.4, op: 0.95, color, tex: Math.random() < 0.4 ? fxTexStar : fxTexGlow,
      });
    }
  }
  function fxMist(x, z, color, n = 12) {
    for (let i = 0; i < n; i++) {
      fxParticle({
        x: x + (Math.random() - 0.5) * 1.3, y: 1.3 + Math.random() * 0.9, z: z + (Math.random() - 0.5) * 1.3,
        vx: (Math.random() - 0.5) * 0.35, vy: -0.5 - Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.35,
        life: 0.5 + Math.random() * 0.35, s0: 0.45 + Math.random() * 0.3, s1: 0.05,
        grav: 0.3, drag: 0.3, op: 0.85, color, tex: fxTexGlow,
      });
    }
  }
  function fxSwirl(x, z, color, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const r = 0.85 + Math.random() * 0.3;
      fxParticle({
        x: x + Math.cos(a) * r, y: 0.35 + Math.random() * 0.7, z: z + Math.sin(a) * r,
        vx: -Math.sin(a) * 1.5, vy: 0.5, vz: Math.cos(a) * 1.5,
        life: 0.5 + Math.random() * 0.25, s0: 0.32, s1: 0.04, grav: 0, drag: 1.2, op: 0.95, color,
        tex: Math.random() < 0.35 ? fxTexStar : fxTexGlow,
      });
    }
  }
  // 蓄力：粒子从四周向施法者胸口汇聚 + 胸口光斑
  function fxCharge(who, color) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.9 + Math.random() * 0.5;
      const x = from.x + Math.cos(a) * r, y = 0.4 + Math.random() * 1.2, z = from.z + Math.sin(a) * r;
      const d = Math.max(0.12, Math.hypot(from.x - x, 0.95 - y, from.z - z));
      fxParticle({
        x, y, z, color,
        vx: (from.x - x) / d * 3.4, vy: (0.95 - y) / d * 3.4, vz: (from.z - z) / d * 3.4,
        life: 0.3 + Math.random() * 0.08, s0: 0.22 + Math.random() * 0.1, s1: 0.02,
        grav: 0, drag: 0, op: 0.95, tex: Math.random() < 0.4 ? fxTexStar : fxTexGlow,
      });
    }
    fxFlash(from.x, 0.95, from.z, color, 0.5, 0.22);
  }
  // 冲步尘土：扑击起跳时脚下扬尘
  function fxDust(who) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    for (let i = 0; i < 6; i++) {
      fxParticle({
        x: from.x + (Math.random() - 0.5) * 0.5, y: 0.1, z: from.z + (Math.random() - 0.5) * 0.5,
        vx: (Math.random() - 0.5) * 1.1, vy: 0.5 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 1.1,
        life: 0.4 + Math.random() * 0.2, s0: 0.3, s1: 0.06, grav: 1.4, drag: 1.8, op: 0.5, color: 0xbfae96, tex: fxTexGlow,
      });
    }
  }
  // 按技能属性出手：光=星芒弹道，暗=延迟斩击，精神=三连光点；出手前先蓄力
  function fxCast(who, type, opts) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    const to = who === 'ally' ? battle3d.enemyPos : battle3d.allyPos;
    const dur = who === 'ally' ? 0.42 : 0.5;
    const col = type === 'light' ? 0xffe08a : type === 'dark' ? 0xb07cff : 0x9fd3dc;
    if (!(opts && opts.__charged)) { fxCharge(who, col); fxDust(who); }
    if (type === 'light') {
      fxFlash(from.x, 0.95, from.z, col, 1.1, 0.28);
      fxShot({ x0: from.x, y0: 0.95, z0: from.z, x1: to.x, y1: 1.0, z1: to.z, dur, arc: 0.5, size: 0.8, color: col, tex: fxTexStar, trail: 0.03 });
      fxShot({ x0: from.x, y0: 0.8, z0: from.z, x1: to.x, y1: 0.9, z1: to.z, dur: dur * 1.05, arc: 0.9, size: 0.35, color: 0xfff2c0, tex: fxTexGlow });
    } else if (type === 'dark') {
      fxFlash(from.x, 0.95, from.z, col, 0.9, 0.25);
      fxAfter(Math.max(0.05, dur - 0.16), () => fxSlash(to.x, 0.95, to.z, col));
    } else if (type === 'psychic') {
      fxFlash(from.x, 0.95, from.z, col, 0.8, 0.25);
      for (let i = 0; i < 3; i++) {
        fxShot({ x0: from.x, y0: 0.95, z0: from.z, x1: to.x, y1: 1.0, z1: to.z, dur: dur + i * 0.03, arc: 0.3 + i * 0.25, size: 0.32, color: col, tex: fxTexGlow, trail: 0.035 });
      }
    }
  }
  // 命中瞬间：闪光 + 火花 + 地面冲击环 + 镜头震动 + 光源增亮（克制时更大 + 属性分化特效 + 暗角闪光）
  function fxImpact(who, opts) {
    const p = who === 'enemy' ? battle3d.enemyPos : battle3d.allyPos;
    const type = opts.type || '';
    const col = type === 'light' ? 0xffe08a : type === 'dark' ? 0xb07cff : type === 'psychic' ? 0x9fd3dc : 0xffe08a;
    const big = (opts.eff || 1) > 1;
    fxFlash(p.x, 1.0, p.z, col, big ? 2.4 : 1.7, 0.3);
    fxBurst(p.x, 1.0, p.z, col, big ? 22 : 14, { speed: big ? 3.3 : 2.5, size: big ? 0.5 : 0.4, up: 0.9 });
    fireRing(p.x, p.z, col, big);
    if (type === 'light') {          // 圣光射线四散 + 金尘上浮
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        fxShot({ x0: p.x, y0: 1.0, z0: p.z, x1: p.x + Math.cos(a) * 1.5, y1: 1.0 + (i % 2 ? 0.6 : 0.15), z1: p.z + Math.sin(a) * 1.5, dur: 0.16, arc: 0.1, size: 0.28, color: 0xfff2c0, tex: fxTexStar });
      }
      fxRise(p.x, p.z, 0xffe08a, 6, 0.5);
    } else if (type === 'dark') {    // 暗蚀内爆：漩涡收拢 + 紫雾下沉
      fxSwirl(p.x, p.z, 0xb07cff, 8);
      fxMist(p.x, p.z, 0x6a3fd0, 6);
    } else if (type === 'psychic') { // 念力环波 + 青色升腾
      fireRing(p.x, p.z, 0x9fd3dc, false);
      fxRise(p.x, p.z, 0x9fd3dc, 6, 0.5);
    }
    if (big) { fxFlash(p.x, 1.05, p.z, 0xffffff, 3.0, 0.35); fireRing(p.x, p.z, 0xffffff, false); vignetteFlash(type); }
    battleShake = Math.max(battleShake, big ? 0.3 : 0.13);
    battleFlash = Math.max(battleFlash, big ? 2.2 : 1.0);
    if (opts.drain) {
      const other = who === 'enemy' ? battle3d.allyPos : battle3d.enemyPos;
      for (let i = 0; i < 4; i++) fxAfter(i * 0.05, () => fxShot({ x0: p.x, y0: 0.95, z0: p.z, x1: other.x, y1: 0.95, z1: other.z, dur: 0.3, arc: 0.12, size: 0.36, color: 0x8fd6a0, tex: fxTexGlow }));
    }
  }
  function fxUpdate(dt) {
    for (let i = fxAfterQ.length - 1; i >= 0; i--) {
      fxAfterQ[i].t -= dt * battleSpeedOf();
      if (fxAfterQ[i].t <= 0) { const f = fxAfterQ[i].fn; fxAfterQ.splice(i, 1); if (battle3d.active) f(); }
    }
    for (const p of fxPool) {
      if (!p.on) continue;
      p.t += dt * battleSpeedOf();
      const u = p.t / p.life;
      if (u >= 1) { p.on = false; p.spr.visible = false; continue; }
      if (p.mode === 1) {
        const e = u * u * (3 - 2 * u);
        const x = p.x0 + (p.x1 - p.x0) * e, z = p.z0 + (p.z1 - p.z0) * e;
        const y = p.y0 + (p.y1 - p.y0) * e + Math.sin(Math.PI * e) * p.arc;
        p.spr.position.set(x, y, z);
        p.spr.scale.setScalar(p.s0 * (0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.4))));
        p.mat.opacity = Math.min(1, u * 8) * (1 - u * u * 0.5);
        if (p.trail) {
          p.trailT -= dt;
          if (p.trailT <= 0) {
            p.trailT = p.trail;
            fxParticle({ x, y, z, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5, vz: (Math.random() - 0.5) * 0.5, life: 0.22, s0: 0.24, s1: 0.01, drag: 1.5, grav: 0, op: 0.8, color: p.mat.color.getHex(), tex: fxTexGlow });
          }
        }
      } else if (p.mode === 2) {
        const e = 1 - Math.pow(1 - u, 3);
        p.spr.scale.setScalar(p.s0 + (p.s1 - p.s0) * e);
        p.mat.opacity = p.op * (1 - u);
        p.mat.rotation = p.rot + p.rotV * p.t;
      } else {
        p.vx *= Math.max(0, 1 - p.drag * dt);
        p.vy *= Math.max(0, 1 - p.drag * dt);
        p.vz *= Math.max(0, 1 - p.drag * dt);
        p.vy -= p.grav * dt;
        p.spr.position.x += p.vx * dt; p.spr.position.y += p.vy * dt; p.spr.position.z += p.vz * dt;
        const s = p.s0 + (p.s1 - p.s0) * u;
        p.spr.scale.setScalar(s);
        p.mat.opacity = p.op * (1 - u * u);
      }
    }
  }
  function fxClear() {
    fxAfterQ.length = 0;
    for (const p of fxPool) { p.on = false; p.spr.visible = false; }
    battleShake = 0; battleFlash = 0;
  }

  /* ---------------- 属性克制命中的全屏暗角闪光（DOM 叠加层） ---------------- */
  let vigTimer = 0;
  function vignetteFlash(type) {
    const el = document.getElementById('fxVignette');
    if (!el) return;
    const rgb = type === 'light' ? '255,224,138' : type === 'dark' ? '176,124,255' : '159,211,220';
    el.style.background = 'radial-gradient(ellipse at center, transparent 42%, rgba(' + rgb + ',0.5) 100%)';
    el.classList.add('show');
    clearTimeout(vigTimer);
    vigTimer = setTimeout(() => el.classList.remove('show'), 150);
  }

  /* ---------------- 阶段 20：技能特写（镜头推近 + 招式横幅）与招式专属动画 ---------------- */

  // —— 技能特写横幅：出招时弹出「招式名 + 属性 + 说明」斜切卡片 ——
  let scTimer = 0;
  function skillCard(name, type, desc) {
    const el = document.getElementById('skillCard');
    if (!el || !name) return;
    el.querySelector('.sc-name').textContent = name;
    const tp = el.querySelector('.sc-type');
    tp.textContent = type === 'light' ? '光' : type === 'dark' ? '暗' : type === 'psychic' ? '念' : '变';
    tp.className = 'sc-type ' + (type || 'utility');
    el.querySelector('.sc-desc').textContent = desc || '';
    el.classList.remove('show');
    void el.offsetWidth; // 重置过渡
    el.classList.add('show');
    clearTimeout(scTimer);
    el.style.setProperty('--shine', type === 'light' ? '#ffe08a' : type === 'dark' ? '#b07cff' : type === 'psychic' ? '#9fd3dc' : '#c9d8f5');
    scTimer = setTimeout(() => el.classList.remove('show'), 950);
  }

  // —— 额外演出小件（全部基于现有粒子池，无新网格管理） ——
  // 星辉坠雨：从目标上空垂直落下
  function fxRain(x, z, color, n = 8) {
    for (let i = 0; i < n; i++) {
      fxParticle({
        x: x + (Math.random() - 0.5) * 1.3, y: 2.3 + Math.random() * 0.6, z: z + (Math.random() - 0.5) * 1.3,
        vx: 0, vy: -3.4 - Math.random() * 1.2, vz: 0,
        life: 0.38 + Math.random() * 0.1, s0: 0.34, s1: 0.05, grav: 1.6, drag: 0, op: 1,
        color, tex: Math.random() < 0.5 ? fxTexStar : fxTexGlow,
      });
    }
  }
  // 光柱坠击：目标处连续竖向闪光堆叠 + 冲天粒子
  function fxPillar(x, z, color, n = 3) {
    for (let i = 0; i < n; i++) fxAfter(i * 0.06, () => { fxFlash(x, 0.45 + i * 0.55, z, color, 1.6, 0.24); fxRise(x, z, color, 4, 0.35); });
    fxBurst(x, 0.25, z, color, 10, { speed: 1.6, up: 2.6, spread: 0.5, life: 0.5 });
  }
  // 喷吐吐息：施法者向前连续喷出锥形粒子流
  function fxSpray(who, to, color, n = 14) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    for (let i = 0; i < n; i++) {
      fxAfter(i * 0.026, () => fxShot({
        x0: from.x + (Math.random() - 0.5) * 0.3, y0: 0.9 + (Math.random() - 0.5) * 0.3, z0: from.z + (Math.random() - 0.5) * 0.3,
        x1: to.x + (Math.random() - 0.5) * 0.7, y1: 1.0 + (Math.random() - 0.5) * 0.7, z1: to.z + (Math.random() - 0.5) * 0.7,
        dur: 0.28 + Math.random() * 0.12, arc: 0.14, size: 0.45 + Math.random() * 0.3, color, tex: fxTexGlow, trail: 0.02,
      }));
    }
  }
  // 万镜齐射：粒子从目标四周同一时刻聚向目标
  function fxMirror(to, color) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      fxShot({ x0: to.x + Math.cos(a) * 1.7, y0: 1.0 + (i % 2) * 0.55, z0: to.z + Math.sin(a) * 1.7, x1: to.x, y1: 1.0, z1: to.z, dur: 0.32, arc: 0.05, size: 0.34, color, tex: fxTexStar, trail: 0.02 });
    }
    fxAfter(0.34, () => fxFlash(to.x, 1.0, to.z, 0xffffff, 2.2, 0.3));
  }
  // 光盾穹顶：粒子从施法者脚边沿弧线升起合拢到头顶
  function fxDome(who, color) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      fxShot({ x0: from.x + Math.cos(a) * 0.9, y0: 0.15, z0: from.z + Math.sin(a) * 0.9, x1: from.x, y1: 1.7, z1: from.z, dur: 0.4, arc: 0.2, size: 0.3, color, tex: fxTexGlow });
    }
    fxAfter(0.42, () => fxFlash(from.x, 1.2, from.z, color, 1.4, 0.3));
  }
  // 光翼展开：施法者背后左右两扇星芒扇形张开
  function fxWings(who, color) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    for (let i = 0; i < 12; i++) {
      const s = i < 6 ? -1 : 1, k = (i % 6) / 6;
      fxShot({ x0: from.x, y0: 1.2, z0: from.z, x1: from.x + s * (0.5 + k * 1.6), y1: 1.2 + k * 0.9, z1: from.z - 0.3 - k * 0.8, dur: 0.34, arc: 0.1, size: 0.4 - k * 0.15, color, tex: fxTexStar, trail: 0.02 });
    }
    fxAfter(0.36, () => fxFlash(from.x, 1.15, from.z, 0xffffff, 1.6, 0.28));
  }
  // 暗潮环浪：多重冲击环由内向外推进
  function fxTide(x, z, color) {
    for (let i = 0; i < 3; i++) fxAfter(i * 0.07, () => fireRing(x, z, color, i === 2));
    fxAfter(0.1, () => fxBurst(x, 0.25, z, color, 12, { speed: 3.2, up: 0.25, spread: 0.25, life: 0.35, size: 0.3 }));
  }
  // 内爆收束：四周粒子先向目标汇聚，随后原地炸开
  function fxImplode(x, z, color) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, r = 1.9 + Math.random() * 0.4;
      const x0 = x + Math.cos(a) * r, y0 = 0.4 + Math.random() * 1.2, z0 = z + Math.sin(a) * r;
      const d = Math.max(0.12, Math.hypot(x - x0, 0.95 - y0, z - z0));
      fxParticle({ x: x0, y: y0, z: z0, color, vx: (x - x0) / d * 2.4, vy: (0.95 - y0) / d * 2.4, vz: (z - z0) / d * 2.4, life: 0.42, s0: 0.26, s1: 0.03, grav: 0, drag: 0, op: 0.95, tex: fxTexGlow });
    }
    fxAfter(0.46, () => { fxFlash(x, 0.95, z, 0xffffff, 2.4, 0.32); fxBurst(x, 0.95, z, color, 16, { speed: 3.0 }); fireRing(x, z, color, true); });
  }
  // 束缚网格：三横四纵光线在目标处交织成网
  function fxNet(to, color) {
    for (let i = 0; i < 3; i++) {
      fxAfter(i * 0.05, () => fxShot({ x0: to.x - 1.4, y0: 0.6 + i * 0.45, z0: to.z, x1: to.x + 1.4, y1: 0.6 + i * 0.45, z1: to.z, dur: 0.18, arc: 0, size: 0.24, color, tex: fxTexGlow, trail: 0.015 }));
    }
    for (let i = 0; i < 4; i++) {
      fxAfter(0.16 + i * 0.04, () => fxShot({ x0: to.x - 0.9 + i * 0.6, y0: 0.35, z0: to.z, x1: to.x - 0.9 + i * 0.6, y1: 1.6, z1: to.z, dur: 0.16, arc: 0, size: 0.2, color, tex: fxTexGlow }));
    }
    fxAfter(0.4, () => { fxSwirl(to.x, to.z, color, 8); fxFlash(to.x, 0.9, to.z, color, 1.2, 0.25); });
  }
  // 汲取反抽：目标身上的能量被反向抽回施法者
  function fxDrainPull(who, to, color) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    for (let i = 0; i < 5; i++) {
      fxAfter(0.12 + i * 0.05, () => fxShot({ x0: to.x + (Math.random() - 0.5) * 0.6, y0: 0.8 + Math.random() * 0.5, z0: to.z + (Math.random() - 0.5) * 0.6, x1: from.x, y1: 0.95, z1: from.z, dur: 0.3, arc: 0.18, size: 0.34, color, tex: fxTexGlow }));
    }
    fxSwirl(to.x, to.z, color, 8);
  }
  // 低语侵蚀：慢速弧线粒子飘向目标并化为暗雾
  function fxWhisper(who, to, color) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    for (let i = 0; i < 5; i++) {
      fxShot({ x0: from.x, y0: 1.0 + i * 0.08, z0: from.z, x1: to.x, y1: 1.0, z1: to.z, dur: 0.55 + i * 0.04, arc: 0.6 + i * 0.1, size: 0.3, color, tex: fxTexGlow, trail: 0.03 });
    }
    fxAfter(0.6, () => fxMist(to.x, to.z, 0x6a3fd0, 10));
  }

  // —— 招式类别演出（签名招式从这里组合） ——
  function castSprinkle(f, t, c) { // 光尘：细碎光屑轻撒
    for (let i = 0; i < 3; i++) fxShot({ x0: f.x, y0: 0.95, z0: f.z, x1: t.x + (Math.random() - 0.5) * 0.4, y1: 1.0, z1: t.z + (Math.random() - 0.5) * 0.4, dur: 0.44 + i * 0.04, arc: 0.6, size: 0.22, color: c, tex: fxTexStar });
  }
  function castOrb(f, t, c) { // 光球/流光：大光弹带晕环
    fxShot({ x0: f.x, y0: 0.95, z0: f.z, x1: t.x, y1: 1.0, z1: t.z, dur: 0.4, arc: 0.45, size: 0.95, color: c, tex: fxTexStar, trail: 0.02 });
    fxShot({ x0: f.x, y0: 0.85, z0: f.z, x1: t.x, y1: 0.9, z1: t.z, dur: 0.44, arc: 0.6, size: 0.3, color: 0xfff2c0, tex: fxTexGlow });
    fxAfter(0.42, () => fxBurst(t.x, 1.0, t.z, c, 10, { speed: 2.2 }));
  }
  function castStream(f, t, c) { // 星流：同线速射六连
    for (let i = 0; i < 6; i++) fxAfter(i * 0.045, () => fxShot({ x0: f.x, y0: 0.95, z0: f.z, x1: t.x, y1: 1.0, z1: t.z, dur: 0.26, arc: 0.3, size: 0.4, color: c, tex: fxTexStar, trail: 0.03 }));
  }
  function castDash(f, t, c, who) { // 冲撞：残影速线从身后掠向目标
    fxFlash(f.x, 0.95, f.z, c, 1.5, 0.26);
    for (let i = 0; i < 4; i++) {
      fxShot({ x0: f.x - (t.x - f.x) * 0.5, y0: 0.6 + i * 0.15, z0: f.z - (t.z - f.z) * 0.5, x1: t.x, y1: 1.0, z1: t.z, dur: 0.22, arc: 0.05, size: 0.3, color: c, tex: fxTexGlow, trail: 0.02 });
    }
  }
  function castSlash(f, t, c) { // 刃/牙/爪：三重连斩
    fxSlash(t.x, 0.95, t.z, c);
    fxAfter(0.12, () => fxSlash(t.x, 1.05, t.z, c));
    fxAfter(0.22, () => fxFlash(t.x, 1.0, t.z, 0xffffff, 1.5, 0.24));
  }
  function castPillar(f, t, c) { // 坠日光柱：目标处光柱砸落 + 星辉坠雨
    fxRain(t.x, t.z, c, 6);
    fxAfter(0.18, () => fxPillar(t.x, t.z, c));
  }
  function castNova(f, t, c) { // 爆发/无双：施法者蓄亮后目标处能量新星
    fxFlash(f.x, 0.95, f.z, c, 1.6, 0.3);
    fxAfter(0.22, () => { fxFlash(t.x, 1.05, t.z, c, 2.2, 0.3); fxBurst(t.x, 1.0, t.z, c, 18, { speed: 3.2, up: 1.0 }); fireRing(t.x, t.z, c, true); });
  }
  function castBeam(f, t, c) { // 贯穿光束：一线横贯扫过目标
    const dx = t.x - f.x, dz = t.z - f.z, L = Math.max(0.4, Math.hypot(dx, dz));
    const ux = dx / L, uz = dz / L;
    for (let i = 0; i < 10; i++) {
      fxShot({ x0: t.x - ux * (1.6 - i * 0.28), y0: 0.95, z0: t.z - uz * (1.6 - i * 0.28), x1: t.x + ux * (i * 0.28), y1: 0.95, z1: t.z + uz * (i * 0.28), dur: 0.14, arc: 0, size: 0.26, color: 0xfff2c0, tex: fxTexGlow });
    }
    fxAfter(0.16, () => { fxSlash(t.x, 0.95, t.z, c); fxFlash(t.x, 1.0, t.z, c, 1.8, 0.26); });
  }
  function castMirror(f, t, c) { fxMirror(t, c); } // 万镜：四方镜面同时聚焦
  function castSun(f, t, c) { // 天日光幕：目标上空悬起大日 + 金雨
    fxFlash(t.x, 2.4, t.z, 0xfff2c0, 3.2, 0.8);
    fxRain(t.x, t.z, 0xffe08a, 12);
    fxAfter(0.3, () => fireRing(t.x, t.z, 0xffe08a, true));
  }
  function castWings(f, t, c, who) { fxWings(who, c); fxAfter(0.4, () => fxShot({ x0: f.x, y0: 1.2, z0: f.z, x1: t.x, y1: 1.0, z1: t.z, dur: 0.3, arc: 0.3, size: 0.6, color: c, tex: fxTexStar, trail: 0.02 })); }
  function castRain(f, t, c) { fxRain(t.x, t.z, c, 12); fxAfter(0.3, () => { fxBurst(t.x, 0.35, t.z, c, 12, { speed: 2.0, up: 0.5 }); fireRing(t.x, t.z, c, false); }); }
  function castMoon(f, t, c) { // 蚀月：暗月悬空压落 + 阴雾漫开
    fxFlash(t.x, 2.2, t.z, 0x6a3fd0, 2.6, 0.7);
    fxMist(t.x, t.z, 0x6a3fd0, 14);
    fxAfter(0.35, () => fxBurst(t.x, 0.5, t.z, 0xb07cff, 12, { speed: 1.8 }));
  }
  function castDrain(f, t, c, who) { fxDrainPull(who, t, c); }
  function castImplode(f, t, c) { fxImplode(t.x, t.z, c); }
  function castTide(f, t, c) { fxTide(t.x, t.z, c); }
  function castBreath(f, t, c, who) { fxSpray(who, t, c); fxAfter(0.4, () => fxBurst(t.x, 0.9, t.z, c, 12, { speed: 2.4, up: 0.7 })); }
  function castNet(f, t, c) { fxNet(t, c); }
  function castDome(f, t, c, who) { fxDome(who, c); }
  function castBuff(f, t, c, who) { // 强化：脚下升起光柱
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    fxPillar(from.x, from.z, c, 4);
    fxRise(from.x, from.z, c, 12, 0.5);
    fxAfter(0.08, () => { fxFlash(from.x, 0.95, from.z, 0xffffff, 1.3, 0.28); });
  }
  function castWhisper(f, t, c, who) { fxWhisper(who, t, c); }

  // —— 招式名 → 演出 注册表（未收录的按关键词/属性兜底） ——
  const MOVE_FX = {
    '光尘': castSprinkle, '圣光弹': castOrb, '流光冲击': castOrb, '星流万象': castStream, '萤火冲': castDash,
    '光牙': castSlash, '曙光刃': castSlash, '曦光刃': castSlash, '镜锋': castSlash, '烈阳裂爪': castSlash, '暗牙': castSlash, '影爪': castSlash, '渊龙牙': castSlash,
    '耀斑扑杀': castPillar, '炽阳焚天': castPillar, '破晓': castPillar,
    '圣晖爆发': castNova, '暗影爆发': castNova, '湮影无双': castNova,
    '晨昏一线': castBeam,
    '万象镜光': castMirror, '镜界裁决': castMirror,
    '永昼': castSun, '白昼恒明': castSun,
    '永晓天启': castWings, '天启曙光': castWings,
    '夜鳞': castRain, '蚀月之翼': castRain, '影蚀': castRain,
    '月蚀降临': castMoon,
    '暗噬': castDrain, '渊噬': castDrain, '虚噬': castDrain,
    '终焉吞世': castImplode, '终焉噬界': castImplode, '渊夜湮灭': castImplode,
    '终末暗潮': castTide,
    '终夜龙息': castBreath, '永夜葬送': castBreath, '永夜神葬': castBreath, '夜蚀咆哮': castBreath,
    '捕光网': castNet, '影网': castNet,
    '光盾': castDome, '耀升': castBuff, '破晓宣言': castBuff,
    '永夜低语': castWhisper,
  };
  const MOVE_FX_KEY = [
    [/刃|牙|爪|裂/, castSlash], [/网/, castNet], [/息|葬|潮|啸|吐/, castBreath], [/噬|吞/, castDrain],
    [/扑|坠|破晓|晓|昼|阳/, castPillar], [/镜/, castMirror], [/天启|翼|启/, castWings], [/爆发|无双|湮灭|焚/, castNova],
    [/盾|守/, castDome], [/鳞|雨|落|蚀/, castRain], [/一线|束|贯/, castBeam], [/语|吟|歌/, castWhisper],
  ];
  function pickMoveFx(name, type) {
    if (MOVE_FX[name]) return MOVE_FX[name];
    for (const [re, fn] of MOVE_FX_KEY) if (re.test(name)) return fn;
    return null;
  }
  // 出招统一入口：特写横幅 + 镜头推近 + 蓄力 + 专属演出（兜底按属性）
  function moveFx(who, opts) {
    const from = who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
    const to = who === 'ally' ? battle3d.enemyPos : battle3d.allyPos;
    const type = opts.type || '';
    const col = type === 'light' ? 0xffe08a : type === 'dark' ? 0xb07cff : 0x9fd3dc;
    skillCard(opts.name, type, opts.desc || '');
    skillFocus = { who, t: 0 };
    fxCharge(who, col);
    fxDust(who);
    const fn = pickMoveFx(opts.name || '', type);
    if (fn) fn(from, to, col, who); else fxCast(who, type, Object.assign({}, opts, { __charged: true }));
  }

  // 战斗镜头：从训练师身后斜上方看向敌方；画面中上留给角色、下方留给操作区
  // 障碍顶高写在 SOLIDS 的 top 字段里（阶段 10 起）
  // 视线是否被立柱/围墙挡住（look → cam 线段）
  function battleCamBlocked(cx, lookY, cz, px, py, pz) {
    const dx = px - cx, dz = pz - cz, dy = py - lookY;
    const L2 = dx * dx + dz * dz || 1e-6;
    if (camBlockedByBuilding(cx, lookY, cz, px, py, pz)) return true;
    for (let i = 0; i < SOLIDS.length; i++) {
      const s = SOLIDS[i];
      // 镜头本身不能贴着障碍（虽然视线越过柱顶，立柱也会怼在画面边缘）
      if ((px - s.x) * (px - s.x) + (pz - s.z) * (pz - s.z) < (s.r + 0.45) * (s.r + 0.45)) return true;
      const t = clamp(((s.x - cx) * dx + (s.z - cz) * dz) / L2, 0, 1);
      const qx = cx + dx * t, qz = cz + dz * t;
      const rr = s.r + 0.28;
      if ((qx - s.x) * (qx - s.x) + (qz - s.z) * (qz - s.z) < rr * rr
        && lookY + dy * t < (s.top ?? 3.3) + 0.25) return true;
    }
    // 围墙（高 1.7m、厚 0.42m）：镜头不能停在墙体里；到了墙外，视线必须越过墙顶
    const ax = Math.abs(px), az = Math.abs(pz);
    const WX = MAP.hw, WZ = MAP.hd;
    if ((ax > WX - 0.25 && ax < WX + 0.8) || (az > WZ - 0.25 && az < WZ + 0.8)) return true;
    if (ax > WX || az > WZ) {
      let t = 1;
      if (px > WX) t = Math.min(t, (WX - cx) / (px - cx));
      if (px < -WX) t = Math.min(t, (-WX - cx) / (px - cx));
      if (pz > WZ) t = Math.min(t, (WZ - cz) / (pz - cz));
      if (pz < -WZ) t = Math.min(t, (-WZ - cz) / (pz - cz));
      if (lookY + dy * t < 1.95) return true;
    }
    return false;
  }
  function battleCamTargets() {
    const cx = (player.x + battle3d.enemyPos.x) / 2, cz = (player.z + battle3d.enemyPos.z) / 2;
    const vfov = camera.fov * Math.PI / 180;
    const aspect = camera.aspect || 1;
    const tanV = Math.tan(vfov / 2), tanH = tanV * aspect;
    const dist0 = clamp(Math.max(3.3 / (2 * Math.max(0.05, tanH)), 4.3 / (2 * tanV)), 4.2, 11);
    const az = Math.atan2(battle3d.dirX, battle3d.dirZ) + Math.PI + bcam.side;
    const lookYFor = (d) => Math.max(0.12, 0.78 - 0.12 * 2 * d * tanV);
    let pitch = 0.5, dist = dist0, best = 1e9;
    // 理想机位被挡（如 B-02 西墙边的立柱）：在俯角 0.5..1.1 / 距离 dist0..2.6 的网格里
    // 挑代价最小的无遮挡机位——优先抬高俯角，其次收短距离
    for (let j = 0; j <= 12; j++) {
      const p = 0.5 + j * 0.05;
      for (let k = 0; k <= 14; k++) {
        const d = dist0 - k * 0.3;
        if (d < 2.6) break;
        const cost = j + k * 1.5;
        if (cost >= best) break;
        const ly = lookYFor(d);
        const qx = cx + Math.sin(az) * Math.cos(p) * d;
        const qz = cz + Math.cos(az) * Math.cos(p) * d;
        if (!battleCamBlocked(cx, ly, cz, qx, ly + Math.sin(p) * d, qz)) { best = cost; pitch = p; dist = d; break; }
      }
    }
    const lookY = lookYFor(dist);
    bcam.tlook.set(cx, lookY, cz);
    bcam.tpos.set(
      cx + Math.sin(az) * Math.cos(pitch) * dist,
      lookY + Math.sin(pitch) * dist,
      cz + Math.cos(az) * Math.cos(pitch) * dist
    );
  }
  function updateBattleCamera(dt) {
    if (skillFocus) {
      // 特写机位：贴近施法者胸口高度，浅俯角近距
      const f = skillFocus.who === 'ally' ? battle3d.allyPos : battle3d.enemyPos;
      const az = Math.atan2(battle3d.dirX, battle3d.dirZ) + Math.PI + bcam.side * 1.7;
      const pitch = 0.22, dist = 2.55;
      const ly = 0.86;
      bcam.tlook.set(f.x, ly, f.z);
      bcam.tpos.set(f.x + Math.sin(az) * Math.cos(pitch) * dist, ly + Math.sin(pitch) * dist, f.z + Math.cos(az) * Math.cos(pitch) * dist);
    } else {
      battleCamTargets();
    }
    const k = 1 - Math.pow(skillFocus ? 0.0004 : 0.0015, dt);
    bcam.pos.lerp(bcam.tpos, k);
    bcam.look.lerp(bcam.tlook, k);
  }

  // 每帧推进战斗动作：累加根节点位移/旋转/缩放，写回敌方与我方出战兽
  function updateBattle(dt) {
    if (!battle3d.active) return;
    // 事件战连战换敌：battleState.enemy 被替换 → 重建敌方模型
    const host = gameHost();
    const e = host && host.battle && host.battle.enemy;
    if (e && e !== battle3d.enemyRef) {
      battle3d.enemyRef = e;
      battle3d.anims = battle3d.anims.filter((a) => a.who !== 'enemy');
      const sp = e.species || 'lumi';
      if (!battle3d.enemy || sp !== battle3d.enemySpecies) createBattleEnemy(sp, battle3d.enemyIsBoss);
      else battle3d.enemyDead = false;
      pushBattleAnim('enemy', 'intro', 0.5);
      fireRing(battle3d.enemyPos.x, battle3d.enemyPos.z, THEMES[zoneKey]?.accent ?? 0x9fe6ff, true);
    }
    for (const a of battle3d.anims) a.t += dt * battleSpeedOf();
    battle3d.anims = battle3d.anims.filter((a) => a.t < a.dur || a.hold);
    if (skillFocus) { skillFocus.t += dt * battleSpeedOf(); if (skillFocus.t > 0.7) skillFocus = null; }

    let eox = 0, eoz = 0, eoy = 0, erz = 0, esc = 1, espin = 0;
    let aox = 0, aoz = 0, aoy = 0, arz = 0, asc = 1, aspin = 0;
    const rx = -battle3d.dirZ, rz = battle3d.dirX;
    for (const a of battle3d.anims) {
      const p = clamp(a.t / a.dur, 0, 1);
      const s = Math.sin(Math.PI * p);
      const toX = a.who === 'enemy' ? -battle3d.toEX : battle3d.toEX;
      const toZ = a.who === 'enemy' ? -battle3d.toEZ : battle3d.toEZ;
      let ox = 0, oz = 0, oy = 0, rzz = 0, sc = 1, spin = 0;
      switch (a.kind) {
        case 'lunge': {
          const hp = a.hitAt || 0.45;
          const env = p < hp ? Math.pow(p / hp, 0.8) : Math.max(0, 1 - (p - hp) / (1 - hp));
          ox += toX * (a.dist || 1.2) * env; oz += toZ * (a.dist || 1.2) * env;
          break;
        }
        case 'hit': {
          const k = 1 - p;
          ox += -toX * 0.22 * s; oz += -toZ * 0.22 * s;
          ox += rx * Math.sin(p * 32) * 0.07 * k; oz += rz * Math.sin(p * 32) * 0.07 * k;
          rzz += Math.sin(p * 28) * 0.22 * k;
          break;
        }
        case 'bound': rzz += Math.sin(p * Math.PI * 5) * 0.2 * s; oy += Math.abs(Math.sin(p * Math.PI * 3)) * 0.06 * s; break;
        case 'bait': rzz += Math.sin(p * Math.PI * 4) * 0.16 * s; oy += Math.abs(Math.sin(p * Math.PI * 2)) * 0.08 * s; break;
        case 'buff': sc *= 1 + 0.14 * s; break;
        case 'debuff': sc *= 1 - 0.1 * s; rzz += Math.sin(p * Math.PI * 4) * 0.08 * s; break;
        case 'heal': sc *= 1 + 0.1 * s; break;
        case 'dodge': ox += rx * 0.55 * s; oz += rz * 0.55 * s; oy += 0.25 * s; break;
        case 'faint': {
          const q = easeInOut(Math.min(1, p * 1.3));
          rzz += q * (a.who === 'enemy' ? 1.15 : -1.15);
          oy += -0.1 * q; sc *= 1 - 0.06 * q;
          break;
        }
        case 'capture': {
          const q = easeInOut(p);
          sc *= Math.max(0.001, 1 - q); spin += q * 9; oy += 0.3 * Math.sin(p * Math.PI);
          break;
        }
        case 'appear': case 'intro': { sc *= Math.max(0.001, 0.2 + 0.8 * easeOutBack(p)); break; }
        default: break;
      }
      if (a.who === 'enemy') { eox += ox; eoz += oz; eoy += oy; erz += rzz; esc *= sc; espin += spin; }
      else { aox += ox; aoz += oz; aoy += oy; arz += rzz; asc *= sc; aspin += spin; }
    }

    if (battle3d.enemy) {
      const g = battle3d.enemy;
      const base = g.userData.battleBase || 1;
      g.position.set(battle3d.enemyPos.x + eox, eoy, battle3d.enemyPos.z + eoz);
      g.rotation.set(0, Math.atan2(-battle3d.dirX, -battle3d.dirZ) + espin, erz);
      g.scale.setScalar(base * esc);
      battleGlow.position.set(g.position.x, 0.95 + eoy, g.position.z);
      battleGlow.intensity = battle3d.enemyDead ? 0.35 : 1.1 + Math.sin(elapsed * 2.4) * 0.28 + battleFlash;
    }
    if (pet) {
      pet.position.set(battle3d.allyPos.x + aox, 0.42 + aoy, battle3d.allyPos.z + aoz);
      pet.rotation.set(0, Math.atan2(battle3d.dirX, battle3d.dirZ) + aspin, arz);
      pet.scale.setScalar(asc);
    }
  }

  // 怪兽待机骨骼动画（地图同伴与战斗敌方共用）
  function idleMonsterRig(rig, t, moving) {
    const mb = rig.bones;
    const mb1 = Math.sin(t * 2.2);
    mb.body.scale.set(1 + mb1 * 0.025, 1 - mb1 * 0.03, 1 + mb1 * 0.025);
    mb.body.position.y = rig.bodyY + Math.sin(t * 1.55) * 0.02;
    mb.head.rotation.x = Math.sin(t * 1.3) * 0.04;
    mb.head.rotation.y = Math.sin(t * 0.7) * 0.06;
    const mblink = Math.sin(t * 1.4 + 0.6) > 0.97 ? 0.2 : 1;
    mb.eyeL.scale.y = mblink; mb.eyeR.scale.y = mblink;
    if (mb.earL) mb.earL.rotation.z = 0.07 + Math.sin(t * 2.2) * 0.07;
    if (mb.earR) mb.earR.rotation.z = -0.07 - Math.sin(t * 2.2 + 0.4) * 0.07;
    if (mb.tail) { mb.tail.rotation.y = Math.sin(t * 2.6) * 0.35; mb.tail.rotation.x = Math.sin(t * 1.9) * 0.1; }
    if (mb.wingL && mb.wingR) { const fl = Math.sin(t * 6) * 0.32; mb.wingL.rotation.z = 0.12 + fl; mb.wingR.rotation.z = -0.12 - fl; }
    if (mb.antennaL && mb.antennaR) { const aw = Math.sin(t * 2.8) * 0.12; mb.antennaL.rotation.z = aw; mb.antennaR.rotation.z = -aw; }
    if (mb.fin) mb.fin.rotation.x = Math.sin(t * 2.1) * 0.08;
    if (mb.dome) mb.dome.rotation.y = t * 0.8;
    if (mb.crown) mb.crown.rotation.y = t * 0.6;
    const mstep = moving ? Math.sin(t * 11) * 0.35 : 0;
    if (mb.footL) { mb.footL.rotation.x = mstep; mb.footR.rotation.x = -mstep; }
    if (mb.armL) { mb.armL.rotation.x = -mstep * 0.8; mb.armR.rotation.x = mstep * 0.8; }
    rig.mats.light.emissiveIntensity = 2.5 + Math.sin(t * 3) * 0.5;
  }

  // 在待机姿态之上叠加战斗动作的骨骼部分（手臂出击 / 受击缩眼 / 倒下闭眼）
  function applyBattleBones(rig, who) {
    if (!battle3d.active || !rig || !battle3d.anims.length) return;
    const mb = rig.bones;
    for (const a of battle3d.anims) {
      if (a.who !== who) continue;
      const p = clamp(a.t / a.dur, 0, 1);
      const s = Math.sin(Math.PI * p);
      if (a.kind === 'lunge') {
        const hp = a.hitAt || 0.45;
        const env = p < hp ? Math.pow(p / hp, 0.8) : Math.max(0, 1 - (p - hp) / (1 - hp));
        if (mb.armL) mb.armL.rotation.x += -1.1 * env;
        if (mb.armR) mb.armR.rotation.x += -1.1 * env;
        if (mb.head) mb.head.rotation.x += 0.16 * env;
      } else if (a.kind === 'hit') {
        if (mb.head) mb.head.rotation.x += -0.22 * s;
        if (mb.eyeL) mb.eyeL.scale.y = Math.min(mb.eyeL.scale.y, 0.35);
        if (mb.eyeR) mb.eyeR.scale.y = Math.min(mb.eyeR.scale.y, 0.35);
      } else if (a.kind === 'buff' || a.kind === 'heal') {
        if (mb.head) mb.head.rotation.x += -0.14 * s;
      } else if (a.kind === 'faint') {
        const q = Math.min(1, p * 1.3);
        if (mb.eyeL) mb.eyeL.scale.y = Math.max(0.15, 1 - q);
        if (mb.eyeR) mb.eyeR.scale.y = Math.max(0.15, 1 - q);
      }
    }
  }

  function setBattle(b) {
    const on = !!(b && b.active);
    const was = activeBattle;
    activeBattle = on;
    const bEl = document.getElementById('battle');
    const appEl = document.getElementById('app');
    if (on) {
      player.moveGoal = null; marker.visible = false;
      battle3d.active = true;
      battle3d.enemyIsBoss = !!(b && b.isBoss);
      battle3d.anims = [];
      fxClear();
      battle3d.enemyRef = (b && b.enemy) || null;
      layoutBattle();
      createBattleEnemy((b && b.enemy && b.enemy.species) || 'lumi', battle3d.enemyIsBoss);
      pushBattleAnim('enemy', 'intro', 0.5);
      battleCamTargets();
      bcam.pos.copy(camera.position);
      bcam.look.copy(orbit.target);
      camReturn = 0;
      if (bEl) bEl.classList.add('battle3d');
      if (appEl) appEl.classList.add('battle-3d');
    } else {
      if (was) {
        camReturn = 1;
        camReturnFrom.pos.copy(camera.position);
        camReturnFrom.look.copy(bcam.look);
      }
      battle3d.active = false;
      battle3d.anims = [];
      battle3d.enemyRef = null;
      fxClear();
      removeBattleEnemy();
      if (pet) { pet.scale.setScalar(1); pet.rotation.z = 0; }
      if (bEl) bEl.classList.remove('battle3d');
      if (appEl) appEl.classList.remove('battle-3d');
    }
  }

  /* ---------------- 玩家：可行走的地图角色 ---------------- */
  const PLAYER_R = 0.42;                        // 角色碰撞半径
  const BOUNDS = { x0: -MAP.hw + PLAYER_R, x1: MAP.hw - PLAYER_R, z0: -MAP.hd + PLAYER_R, z1: MAP.hd - PLAYER_R };
  const DOOR = { x0: -1.25, x1: 1.25, z0: MAP.doorZ0 };   // 北侧门洞 + 凹室
  const SOLIDS = [                              // 圆形障碍（立柱 / 核心 / 冷却罐 / 招牌柱 / 晶簇 / 通风口 / 环廊灯柱）
    { x: -5.6, z: 3.6, r: 0.62, top: 3.3 }, { x: 5.6, z: 3.6, r: 0.62, top: 3.3 }, { x: -5.9, z: -2.6, r: 0.62, top: 3.3 }, { x: 5.9, z: -2.6, r: 0.62, top: 3.3 },
    { x: 0, z: 1.0, r: 0.78, top: 0.85 },
    { x: -5.9, z: 4.3, r: 0.62, top: 1.55 },
    { x: 5.9, z: 4.4, r: 0.5, top: 1.5 },
    { x: 5.4, z: -4.1, r: 0.62, top: 0.2 },
    { x: -5.4, z: -3.9, r: 0.62, top: 0.2 },
    // 环廊灯柱（阶段 10）
    { x: -10.9, z: 0, r: 0.3, top: 3.0 }, { x: 10.9, z: 0, r: 0.3, top: 3.0 },
    { x: -4.8, z: -8.0, r: 0.3, top: 3.0 }, { x: 4.8, z: -8.0, r: 0.3, top: 3.0 },
    { x: -4.8, z: 8.0, r: 0.3, top: 3.0 }, { x: 4.8, z: 8.0, r: 0.3, top: 3.0 },
  ];
  function inAlcove(x) { return x > DOOR.x0 && x < DOOR.x1; }
  function walkable(x, z) {
    if (z <= DOOR.z0) {
      // 凹室（只允许门洞宽度范围内）
      return x > DOOR.x0 + PLAYER_R * 0.3 && x < DOOR.x1 - PLAYER_R * 0.3 && z > DOOR.z0 && z < -MAP.hd + 0.1;
    }
    if (x < BOUNDS.x0 || x > BOUNDS.x1 || z > BOUNDS.z1) return false;
    // 北墙：除门洞外 z 不得低于 -5.0 + r
    if (z < BOUNDS.z0 && !inAlcove(x)) return false;
    // 四角建筑：矩形碰撞（按玩家半径外扩）
    for (const r of BUILDING_RECTS) {
      if (x > r.x0 - PLAYER_R && x < r.x1 + PLAYER_R && z > r.z0 - PLAYER_R && z < r.z1 + PLAYER_R) return false;
    }
    for (const s of SOLIDS) {
      const dx = x - s.x, dz = z - s.z;
      if (dx * dx + dz * dz < (s.r + PLAYER_R) * (s.r + PLAYER_R)) return false;
    }
    return true;
  }
  const player = { x: 0, z: 3.0, yaw: Math.PI, moveGoal: null, speed: 3.4, bob: 0, walkPhase: 0, walking: false };
  let spawnFlashT = 0;
  const camFollow = { x: 0, z: 3.0 };

  // 光标：点击地面时落下的标记
  const markerMat = new THREE.MeshBasicMaterial({ color: THEMES[zoneKey]?.accent ?? 0xffd27a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 28), markerMat);
  marker.rotation.x = -Math.PI / 2; marker.position.set(0, 0.03, 0); marker.visible = false;
  world.add(marker);
  let markerT = 0;

  // 脚步尘土 / 落地闪光的小圆环池（Object3D 复用，不新建几何）
  const steps = [];
  {
    const stepGeo = new THREE.RingGeometry(0.10, 0.16, 16);
    for (let i = 0; i < 6; i++) {
      const sm = new THREE.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(stepGeo, sm);
      mesh.rotation.x = -Math.PI / 2; mesh.visible = false;
      world.add(mesh);
      steps.push({ mesh, mat: sm, life: 0, max: 0.5 });
    }
  }
  let stepTick = 0;
  function emitStep(x, z) {
    const slot = steps.find((s) => s.life <= 0) || steps[0];
    slot.life = slot.max = 0.5;
    slot.mesh.position.set(x, 0.04, z);
    slot.mat.color.setHex(THEMES[zoneKey]?.accent2 ?? 0x9fe6ff);
    slot.mat.opacity = 0.7;
    slot.mesh.visible = true;
    slot.mesh.scale.setScalar(0.6);
  }

  function axisMove(dx, dz) {
    // 分轴尝试（用初始位置做纯探针判断，避免 x 移动影响 z 判断）
    const m0x = dx !== 0 && walkable(player.x + dx, player.z);
    const m0z = dz !== 0 && walkable(player.x, player.z + dz);
    if (m0x) player.x += dx;
    if (m0z) player.z += dz;
    if (m0x || m0z) return;
    // 两轴都被圆形障碍挡住 → 沿切线滑动（尝试 ± 两个方向）
    const d = Math.hypot(dx, dz);
    if (d < 1e-9) return;
    const tx = -dz / d, tz = dx / d;
    if (walkable(player.x + tx * d, player.z + tz * d)) { player.x += tx * d; player.z += tz * d; }
    else if (walkable(player.x - tx * d, player.z - tz * d)) { player.x -= tx * d; player.z -= tz * d; }
  }
  function tryMoveTo(nx, nz) {
    // 分小步推进，避免大步长穿过窄障碍
    let dx = nx - player.x, dz = nz - player.z;
    const dist = Math.hypot(dx, dz);
    const maxStep = 0.12;
    if (dist <= maxStep) { axisMove(dx, dz); return; }
    const n = Math.ceil(dist / maxStep);
    for (let i = 0; i < n; i++) axisMove(dx / n, dz / n);
  }
  // —— 简单寻路：在可行走网格上 BFS，绕开立柱/核心等圆形障碍 ——
  const NAV = { minX: BOUNDS.x0, maxX: BOUNDS.x1, minZ: DOOR.z0, maxZ: BOUNDS.z1, cell: 0.3 };
  function navIndex(x, z) {
    const ix = Math.round((x - NAV.minX) / NAV.cell), iz = Math.round((z - NAV.minZ) / NAV.cell);
    return { ix, iz };
  }
  function navToWorld(ix, iz) { return { x: NAV.minX + ix * NAV.cell, z: NAV.minZ + iz * NAV.cell }; }
  // 寻路用带余量的可行走判定：避开紧贴障碍的格子，防止直线擦边卡住
  function navWalkable(x, z) {
    if (!walkable(x, z)) return false;
    for (const s of SOLIDS) { const dx = x - s.x, dz = z - s.z; const rr = s.r + PLAYER_R + 0.16; if (dx * dx + dz * dz < rr * rr) return false; }
    return true;
  }
  function findPath(sx, sz, tx, tz) {
    const cols = Math.ceil((NAV.maxX - NAV.minX) / NAV.cell) + 1, rows = Math.ceil((NAV.maxZ - NAV.minZ) / NAV.cell) + 1;
    const start = navIndex(sx, sz), goal = navIndex(tx, tz);
    const keyOf = (ix, iz) => iz * cols + ix;
    const clampIdx = (p) => ({ ix: Math.max(0, Math.min(cols - 1, p.ix)), iz: Math.max(0, Math.min(rows - 1, p.iz)) });
    const s = clampIdx(start), g = clampIdx(goal);
    const total = cols * rows;
    const prev = new Int32Array(total).fill(-1);
    const seen = new Uint8Array(total);
    const q = [keyOf(s.ix, s.iz)]; seen[q[0]] = 1;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    let head = 0, found = -1;
    while (head < q.length) {
      const cur = q[head++];
      if (cur === keyOf(g.ix, g.iz)) { found = cur; break; }
      const cx = cur % cols, cz = (cur - cx) / cols;
      for (const [dx, dz] of dirs) {
        const nx = cx + dx, nz = cz + dz;
        if (nx < 0 || nx >= cols || nz < 0 || nz >= rows) continue;
        const nk = keyOf(nx, nz);
        if (seen[nk]) continue;
        const w = navToWorld(nx, nz);
        if (!navWalkable(w.x, w.z)) continue;
        if (dx && dz) { // 斜向需两侧都通，避免穿角
          const a = navToWorld(nx, cz), b = navToWorld(cx, nz);
          if (!navWalkable(a.x, a.z) || !navWalkable(b.x, b.z)) continue;
        }
        seen[nk] = 1; prev[nk] = cur; q.push(nk);
      }
    }
    if (found < 0) return null;
    const pts = [];
    for (let c = found; c !== -1; c = prev[c]) { const cx = c % cols, cz = (c - cx) / cols; pts.push(navToWorld(cx, cz)); }
    pts.reverse();
    // 压缩路径：能直达的点直接连（带余量视线检测），从玩家真实位置出发
    const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z); const n = Math.max(1, Math.ceil(d / 0.1)); for (let k = 1; k <= n; k++) { const t = k / n; if (!navWalkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false; } return true; };
    const out = []; let cur = { x: sx, z: sz }; let i = 0;
    while (i < pts.length) {
      let j = pts.length - 1; for (; j > i; j--) if (clear(cur, pts[j])) break;
      out.push(pts[j]); cur = pts[j]; i = j + 1;
    }
    return out;
  }
  function setMoveGoal(x, z) {
    const path = findPath(player.x, player.z, x, z);
    player.moveGoal = { x, z, path: path || [{ x, z }] };
    marker.position.set(x, 0.03, z); marker.visible = true; markerT = 0.7;
  }
  function teleportPlayer(x, z, yaw) {
    player.x = x; player.z = z; player.moveGoal = null;
    if (typeof yaw === 'number') player.yaw = yaw;
    camFollow.x = x; camFollow.z = z;
    spawnFlashT = 0.7;
  }

  // 从游戏存档中的区域同步到地图：切图 + 把角色放到该地图的落点
  function placeOnZone(key) {
    const spawn = { 'B-01': [0, 3.0, Math.PI], 'B-02': [-3.4, 2.6, Math.PI * 0.5], 'B-03': [0, 3.2, Math.PI], 'B-04': [0, 3.2, Math.PI] }[key] || [0, 3.0, Math.PI];
    teleportPlayer(spawn[0], spawn[1], spawn[2]);
  }

  // —— 光尘粒子群（环绕场景缓慢上浮）——
  const DUST = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(DUST * 3);
  const dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * MAP.floorW;
    dpos[i * 3 + 1] = Math.random() * 6.5 + 0.1;
    dpos[i * 3 + 2] = (Math.random() - 0.5) * MAP.floorD;
    dseed[i] = Math.random();
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0x9fe6ff, size: 0.055, transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending });
  const dust = new THREE.Points(dustGeo, dustMat);
  world.add(dust);

  // —— 特效对象池：光束（发光柱）、冲击环 ——
  const beams = [];
  for (let i = 0; i < 3; i++) {
    const bm = new THREE.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.02, 7.5, 8, 1, true), bm);
    b.position.set(0, 3.75, 0); b.visible = false;
    world.add(b);
    beams.push({ mesh: b, mat: bm, life: 0, max: 0 });
  }
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const rm = new THREE.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const r = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 64), rm);
    r.rotation.x = -Math.PI / 2;
    r.position.set(0, 0.06, 0.2); r.visible = false;
    world.add(r);
    rings.push({ mesh: r, mat: rm, life: 0, max: 0, scaleFrom: 0.3, scaleTo: 3.2 });
  }
  // 区域切换光柱：竖直大光柱（复用 beams 之外单独一个）
  const zoneFlashMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const zoneFlash = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.06, 8, 16, 1, true), zoneFlashMat);
  zoneFlash.position.set(0, 4.5, -0.6); zoneFlash.visible = false;
  world.add(zoneFlash);
  let zoneFlashLife = 0;
  let lastNear = null;
  let lastPickupT = -10;

  // 附加点光：角色周围一圈柔光
  const heroLight = new THREE.PointLight(0xffe6c0, 1.1, 5, 2);
  heroLight.position.set(0.4, 2.2, 1.8);
  world.add(heroLight);

  /* ---------------- 状态：反应动作 ---------------- */
  const react = { kind: '', t: 0, dur: 0.62 };
  let activeBattle = false;
  let lastZoneIdx = ((gameHost()?.state?.zoneIdx) | 0) || 0;

  /* 区域照片背景（Pexels 免费许可）：setTheme 时同步切换 #bgPhoto */
  const BG_PHOTO = {
    'B-01': 'assets/bg-b01.jpg',
    'B-02': 'assets/bg-b02.jpg',
    'B-03': 'assets/bg-b03.jpg',
    'B-04': 'assets/bg-b04.jpg',
    corridor: 'assets/bg-corridor.jpg'
  };
  const bgPhotoCache = {};
  function applyZoneBg(key) {
    const el = document.getElementById('bgPhoto');
    if (!el || !BG_PHOTO[key]) return;
    if (!bgPhotoCache[key]) {
      const img = new Image();
      img.onload = () => { el.style.backgroundImage = 'url("' + BG_PHOTO[key] + '")'; el.classList.add('show'); };
      img.src = BG_PHOTO[key];
      bgPhotoCache[key] = img;
    } else {
      el.style.backgroundImage = 'url("' + BG_PHOTO[key] + '")';
      el.classList.add('show');
    }
  }
  window.__applyZoneBg = applyZoneBg; /* 回廊模式等外部入口复用 */

  function setTheme(key) {
    if (!THEMES[key] || key === zoneKey) return;
    zoneKey = key;
    const th = THEMES[key];
    for (const k of Object.keys(mapSets)) mapSets[k].visible = k === key;
    scene.fog.color.setHex(th.fog);
    hemi.color.setHex(th.moon);
    hemi.groundColor.setHex(0x060a14);
    // 光尘 / 标记颜色随主题
    dustMat.color.setHex(th.accent);
    zoneFlashMat.color.setHex(th.accent);
    markerMat.color.setHex(th.accent);
    applyZoneBg(key);
  }

  // 初始选择区域
  function currentZoneKey() {
    const host = gameHost();
    const st = host && host.state;
    const z = st && host.zones && host.zones[st.zoneIdx];
    return z ? z.id : 'B-01';
  }
  const initialKey = currentZoneKey();
  zoneKey = ''; setTheme(initialKey); zoneKey = initialKey;
  for (const k of Object.keys(mapSets)) mapSets[k].visible = k === initialKey;
  placeOnZone(initialKey);

  function syncZone(idx) {
    if (typeof idx !== 'number') return;
    if (idx !== lastZoneIdx) {
      lastZoneIdx = idx;
      const host = gameHost();
      const st = host && host.state;
      const z = st && host.zones && host.zones[idx];
      if (z && z.id !== zoneKey) {
        setTheme(z.id);
        placeOnZone(z.id);
      }
      pulseZoneFlash();
    }
  }

  /* ---------------- 特效触发 ---------------- */
  function fireBeam(x = 0, z = 0.2, color = null) {
    const slot = beams.find((b) => b.life <= 0) || beams[0];
    slot.life = slot.max = 0.9;
    slot.mat.color.setHex(color ?? (THEMES[zoneKey]?.accent ?? 0x9fe6ff));
    slot.mat.opacity = 0.85;
    slot.mesh.position.set(x, 3.75, z);
    slot.mesh.visible = true;
    slot.mesh.scale.set(1, 0.01, 1);
  }
  // 拾取后只隐藏网格、把点光强度归零，绝不隐藏含灯的组：
  // 场景里点光数量一旦变化，Three.js 会给所有材质重新编译着色器（实测拾取瞬间 1 帧卡顿 ~1 秒）。
  function setPickupGone(pk, gone) {
    if (pk.hidden === gone) return;
    pk.hidden = gone;
    pk.g.traverse((c) => { if (c.isMesh) c.visible = !gone; });
    if (pk.light) pk.light.intensity = gone ? 0 : 0.9;
  }
  function fireRing(x = 0, z = 0.2, color = null, big = false) {
    const slot = rings.find((r) => r.life <= 0) || rings[0];
    slot.life = slot.max = big ? 1.1 : 0.85;
    slot.mat.color.setHex(color ?? (THEMES[zoneKey]?.accent2 ?? 0x9fe6ff));
    slot.mat.opacity = 0.9;
    slot.mesh.position.set(x, 0.06, z);
    slot.mesh.visible = true;
    slot.scaleFrom = big ? 0.4 : 0.25; slot.scaleTo = big ? 6.0 : 3.2;
  }
  function pulseZoneFlash() {
    zoneFlashLife = 0.9;
    zoneFlashMat.color.setHex(THEMES[zoneKey]?.accent ?? 0xffe08a);
    zoneFlash.position.set(player.x, 4.5, player.z);
    zoneFlash.visible = true;
    fireRing(player.x, player.z, THEMES[zoneKey]?.portal ?? 0xffe08a, true);
  }

  function trigger(kind) {
    if (kind === 'strike' || kind === 'hurt' || kind === 'cheer') {
      react.kind = kind; react.t = react.dur;
      const fx = player.x + Math.sin(player.yaw) * 0.5, fz = player.z + Math.cos(player.yaw) * 0.5;
      if (kind === 'cheer') { fireRing(player.x, player.z, 0xffe08a, true); fireRing(player.x, player.z, THEMES[zoneKey]?.portal ?? 0xffe08a, true); }
      if (kind === 'strike') fireBeam(fx, fz, THEMES[zoneKey]?.accent ?? 0x9fe6ff);
    }
  }

  /* ---------------- 地面拾取：屏幕坐标 → 地面交点（直接通过 THREE.Vector3.unproject） ---------------- */
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  function screenToGround(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(groundPlane, hit)) return null;
    return hit;
  }

  /* ---------------- 输入：WASD / 方向键移动，点击地面寻路，空格探索，E 交互 ---------------- */
  const keys = new Set();
  let interactFn = null;   // 由外部（game.js 桥接）注册：按 E 时调用
  function requestExplore() {
    const host = gameHost();
    if (host && typeof host.exploreStep === 'function') {
      try { host.exploreStep(); } catch (e) { console.error('[diorama3d] exploreStep 失败', e); }
      return true;
    }
    return false;
  }

  /* ---------------- 每帧动画 ---------------- */
  const clock = new THREE.Clock();
  let raf = 0;
  let elapsed = 0;
  const tmpQ = new THREE.Quaternion();
  const tmpV = new THREE.Vector3();

  // 每帧把角色/同伴放到世界位置，并更新相机跟随
  let walkBob = 0;
  function updateActors(dt) {
    // 战斗 3D：训练师站到己方出战兽外侧观战；探索时就在玩家位置
    const tX = battle3d.active ? battle3d.trainerPos.x : player.x;
    const tZ = battle3d.active ? battle3d.trainerPos.z : player.z;
    const tYaw = battle3d.active ? battle3d.trainerYaw : player.yaw;
    trainer.position.set(tX, walkBob, tZ);
    trainer.rotation.set(0, tYaw, 0);
    // 反应动作的根位移（骨骼动画之外的整体位移：突刺转身 / 受击后仰 / 欢呼起跳）
    if (react.t > 0) {
      const p = 1 - react.t / react.dur;
      const env = Math.sin(p * Math.PI);
      if (react.kind === 'strike') {
        trainer.rotation.y = tYaw + env * 0.45;
      } else if (react.kind === 'hurt') {
        trainer.rotation.z = env * 0.16;
        trainer.position.x = tX - Math.sin(tYaw) * env * 0.22;
        trainer.position.z = tZ - Math.cos(tYaw) * env * 0.22;
      } else if (react.kind === 'cheer') {
        trainer.position.y = walkBob + Math.abs(Math.sin(p * Math.PI * 2)) * 0.28 * (1 - p * 0.3);
      }
    }
    if (!battle3d.active) {
      // 同伴怪兽：在角色左后方半个身位跟随
      const back = new THREE.Vector3(-0.62, 0, -0.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
      pet.position.set(player.x + back.x, 0.42 + Math.sin(elapsed * 1.55) * 0.05, player.z + back.z);
      pet.rotation.set(0, player.yaw + 0.25 + Math.sin(elapsed * 0.7) * 0.06, Math.sin(elapsed * 0.9) * 0.03);
      pet.scale.setScalar(1);
    } else {
      // 战斗 3D：摆放敌方与我方出战兽（含动作位移）
      updateBattle(dt);
    }
    // 角色脚下的光环
    heroLight.position.set(tX, 1.6, tZ);
    // 相机跟随（平滑）
    const k = 1 - Math.pow(0.0001, dt);
    camFollow.x += (player.x - camFollow.x) * k;
    camFollow.z += (player.z - camFollow.z) * k;
    orbit.target.set(camFollow.x, 0.95, camFollow.z);
    if (battle3d.active) updateBattleCamera(dt);
    applyCamera();
  }

  let lastRenderAt = 0, lastFrameAt = 0, framesOk = 0, slowFrames = 0;
  const frameStats = { frames: 0, slow: 0, avgMs: 0, _sum: 0, _n: 0 };
  function tick() {
    raf = requestAnimationFrame(tick);
    if (document.hidden) return;
    const nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const q = QUALITY[quality];
    if (q.frameMs && lastRenderAt && nowMs - lastRenderAt < q.frameMs - 1) return;
    // 帧耗时统计：连续 90 帧里有 ≥45 帧超过 34ms（≈<29fps）则自动降到 low 档（只降一次）
    if (lastFrameAt) {
      const d = nowMs - lastFrameAt;
      frameStats._sum += d; frameStats._n++; frameStats.frames++;
      if (d > 34) frameStats.slow++;
      if (frameStats._n >= 90) {
        frameStats.avgMs = frameStats._sum / frameStats._n; frameStats._sum = 0; frameStats._n = 0;
        if (quality === 'high' && (frameStats.slow >= 45 || frameStats.avgMs > 34)) { setQuality('low', true); try { const gs = window.__GY && window.__GY.state; if (gs) { gs.lowPerf = true; try { localStorage.setItem('guangyuan3088_v1', JSON.stringify(gs)); } catch (e) {} } } catch (e) {} }
        frameStats.slow = 0;
      }
    }
    lastFrameAt = nowMs; lastRenderAt = nowMs;
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;
    if (camReturn > 0) camReturn = Math.max(0, camReturn - dt / 0.55);
    if (battleShake > 0) battleShake = Math.max(0, battleShake - dt * 0.6);
    if (battleFlash > 0) battleFlash = Math.max(0, battleFlash - dt * 5);

    // —— 移动：键盘 + 点击目标 ——
    let mx = 0, mz = 0;
    if (activeBattle) {
      player.moveGoal = null;
    } else {
      if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (mx || mz) {
        // 相对相机朝向：相机在 target + (sin az, cos az)·d 处，屏幕前方 = (-sin az, -cos az)，
        // 屏幕右方 = (cos az, -sin az)；W/S/A/D 的输入按这两个方向合成世界位移。
        const len = Math.hypot(mx, mz) || 1;
        const nx = mx / len, nz = mz / len;
        const ca = Math.cos(orbit.az), sa = Math.sin(orbit.az);
        const wx = nx * ca + nz * sa, wz = -nx * sa + nz * ca;
        const step = player.speed * dt;
        tryMoveTo(player.x + wx * step, player.z + wz * step);
        player.moveGoal = null;
        player.yaw = Math.atan2(wx, wz);
        player.walking = true;
      } else if (player.moveGoal) {
        const path = player.moveGoal.path;
        // 沿路径航点前进；到达一个航点就切换下一个
        while (path && path.length && Math.hypot(path[0].x - player.x, path[0].z - player.z) < 0.16) path.shift();
        const wp = (path && path.length) ? path[0] : player.moveGoal;
        const dx = wp.x - player.x, dz = wp.z - player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.12) { player.moveGoal = null; player.walking = false; player.stuck = 0; }
        else {
          const step = Math.min(dist, player.speed * dt);
          const px = player.x, pz = player.z;
          tryMoveTo(player.x + (dx / dist) * step, player.z + (dz / dist) * step);
          const movedX = player.x - px, movedZ = player.z - pz;
          if (Math.hypot(movedX, movedZ) < 0.0005) { player.stuck = (player.stuck || 0) + 1; if (player.stuck > 12) { player.moveGoal = null; player.stuck = 0; } }
          else { player.stuck = 0; player.yaw = Math.atan2(movedX, movedZ); }
          player.walking = true;
        }
      } else {
        player.walking = false;
      }
    }

    if (player.walking) { stepTick += dt; if (stepTick > 0.22) { stepTick = 0; emitStep(player.x + Math.sin(player.yaw) * -0.15, player.z + Math.cos(player.yaw) * -0.15); } }
    const sg = mapSets[zoneKey];
    const P = sg.userData.parts;

    // —— 角色：行走 / 待机 / 反应（骨骼蒙皮动画：全部通过 rig.bones 驱动）——
    const tb = trainer.userData.rig.bones;
    const tl = trainer.userData.rig.lights;
    let sw = 0, movingNow = false;
    if (player.walking) {
      player.walkPhase += dt * 9.5;
      sw = Math.sin(player.walkPhase);
      movingNow = true;
      walkBob = Math.abs(Math.sin(player.walkPhase)) * 0.05;
    } else {
      player.walkPhase *= 0.85;
      sw = Math.sin(player.walkPhase) * 0.4;
      walkBob = 0;
    }
    // 反应强度包络（叠加在基础姿态之上）：突刺 / 受击 / 欢呼
    let env = 0, reactKind = '';
    if (react.t > 0) {
      react.t = Math.max(0, react.t - dt * battleSpeedOf());
      const p = 1 - react.t / react.dur;
      env = Math.sin(p * Math.PI);
      reactKind = react.kind;
    }
    const damp = 1 - Math.pow(0.0006, dt);   // 待机回正速度
    const k = movingNow ? 0.5 : damp;        // 行走时肢体跟得上节奏
    // 腿：大腿摆动、膝盖只向后弯、脚踝微调
    tb.thighL.rotation.x += (-sw * 0.62 - tb.thighL.rotation.x) * k;
    tb.thighR.rotation.x += (sw * 0.62 - tb.thighR.rotation.x) * k;
    tb.shinL.rotation.x += (Math.max(0, sw) * 0.78 - tb.shinL.rotation.x) * k;
    tb.shinR.rotation.x += (Math.max(0, -sw) * 0.78 - tb.shinR.rotation.x) * k;
    tb.footL.rotation.x += (-sw * 0.14 - tb.footL.rotation.x) * k;
    tb.footR.rotation.x += (sw * 0.14 - tb.footR.rotation.x) * k;
    // 手臂：与腿反向摆动，前臂自然弯曲
    tb.armL.rotation.x += (sw * 0.48 - tb.armL.rotation.x) * k;
    tb.armR.rotation.x += (-sw * 0.48 - tb.armR.rotation.x) * k;
    tb.armL.rotation.z += (0.06 - tb.armL.rotation.z) * damp;
    tb.armR.rotation.z += (-0.06 - tb.armR.rotation.z) * damp;
    tb.foreArmL.rotation.x += (-0.22 - Math.max(0, sw) * 0.3 - tb.foreArmL.rotation.x) * k;
    tb.foreArmR.rotation.x += (-0.22 - Math.max(0, -sw) * 0.3 - tb.foreArmR.rotation.x) * k;
    // 躯干与头：走路轻微扭转 + 待机呼吸
    const br = Math.sin(elapsed * 1.7);
    tb.hips.position.y = 0.86 + walkBob * 0.35 + br * 0.008;
    tb.spine.rotation.y += (sw * 0.09 - tb.spine.rotation.y) * k;
    tb.spine.rotation.x += (0.02 + br * 0.015 - tb.spine.rotation.x) * damp;
    tb.chest.rotation.x += (0.04 + br * 0.02 - tb.chest.rotation.x) * damp;
    tb.head.rotation.x += (Math.sin(elapsed * 0.8) * 0.03 - tb.head.rotation.x) * damp;
    tb.head.rotation.y += ((movingNow ? -sw * 0.06 : Math.sin(elapsed * 0.6) * 0.12) - tb.head.rotation.y) * damp;
    // 披风：行走时向后飘起，待机时随微风轻摆
    const capeX = movingNow ? 0.34 + Math.sin(player.walkPhase * 2) * 0.08 : 0.05 + Math.sin(elapsed * 1.3) * 0.03;
    tb.cape.rotation.x += (capeX - tb.cape.rotation.x) * damp;
    tb.cape.rotation.y += (sw * 0.1 - tb.cape.rotation.y) * damp;
    tb.capeTip.rotation.x += ((movingNow ? 0.18 + Math.sin(player.walkPhase * 2 + 0.9) * 0.1 : 0.04 + Math.sin(elapsed * 1.6 + 0.7) * 0.04) - tb.capeTip.rotation.x) * damp;
    if (env > 0) {
      if (reactKind === 'strike') {
        tb.armL.rotation.x += -1.55 * env;
        tb.foreArmL.rotation.x += -0.85 * env;
        tb.weapon.rotation.x = 0.12 - 0.7 * env;
        tb.weapon.rotation.z = 0.35 + 0.5 * env;
        tb.spine.rotation.y += -0.38 * env;
      } else if (reactKind === 'hurt') {
        tb.spine.rotation.x += -0.3 * env;
        tb.head.rotation.x += -0.22 * env;
        tb.armL.rotation.z += 0.45 * env;
        tb.armR.rotation.z += -0.45 * env;
      } else if (reactKind === 'cheer') {
        tb.armL.rotation.x += -2.3 * env;
        tb.armR.rotation.x += -2.3 * env;
        tb.armL.rotation.z += 0.35 * env;
        tb.armR.rotation.z += -0.35 * env;
        tb.weapon.rotation.z = 0.35 - 0.6 * env;
        tb.head.rotation.x += -0.18 * env;
      }
    } else {
      tb.weapon.rotation.x = 0.12;
      tb.weapon.rotation.z = 0.35;
    }
    // 角色细节：核心脉冲、匕首光珠呼吸、单眼眨眼
    const pulse = 1 + Math.sin(elapsed * 2.2) * 0.1;
    tb.core.scale.setScalar(pulse);
    tb.coreHalo.scale.setScalar(1 + (pulse - 1) * 1.6);
    tb.coreHalo.rotation.z = elapsed * 0.5;
    tb.orb.scale.setScalar(1 + Math.sin(elapsed * 2.6 + 1) * 0.08);
    tb.orbRing.rotation.z = elapsed * 0.9;
    tl.weaponLight.intensity = 0.8 + Math.sin(elapsed * 2.6) * 0.25;
    tb.eye.scale.y = Math.sin(elapsed * 1.9) > 0.965 ? 0.25 : 1;
    updateActors(dt);

    // —— 同伴怪兽：跟随当前出战怪兽（换兽/捕获/进化时同步模型）——
    syncPet();
    // —— 同伴怪兽：骨骼蒙皮动画（呼吸 / 眨眼 / 耳尾翼触角 / 走路小碎步）——
    const mr = pet.userData.rig;
    idleMonsterRig(mr, elapsed, movingNow);
    mr.lights.glow.intensity = 1.15 + Math.sin(elapsed * 2.4) * 0.3;

    // —— 战斗 3D：敌方怪兽待机 + 双方动作骨骼叠加 ——
    if (battle3d.active && battle3d.enemy) {
      const er = battle3d.enemy.userData.rig;
      idleMonsterRig(er, elapsed + 1.7, false);
      applyBattleBones(er, 'enemy');
    }
    if (battle3d.active) applyBattleBones(mr, 'ally');

    // —— 地图主题对象动画 ——
    P.portalMat.opacity = 0.14 + Math.sin(elapsed * 1.8) * 0.07 + Math.sin(elapsed * 4.6) * 0.02;
    P.portalMat2.opacity = 0.16 + Math.sin(elapsed * 2.4 + 1.2) * 0.1;
    P.portalRing.rotation.z = elapsed * 0.35;
    P.portalRing2.rotation.z = -elapsed * 0.6;
    P.portalDisc.rotation.z = elapsed * 0.1;
    P.portalDisc2.rotation.z = -elapsed * 0.22;
    P.gateLight.intensity = 1.1 + Math.sin(elapsed * 2.1) * 0.3;
    P.coreOrb.rotation.y = elapsed * 0.8; P.coreOrb.rotation.x = elapsed * 0.4;
    P.coreOrb.position.y = 0.42 + Math.sin(elapsed * 2.3) * 0.04;
    P.coreCage.rotation.z = elapsed * 0.5; P.coreCage.rotation.x = Math.PI / 2 + Math.sin(elapsed * 0.7) * 0.15;
    P.coreCage2.rotation.y = Math.PI / 2 + elapsed * 0.4;
    P.coreLight.intensity = 1.0 + Math.sin(elapsed * 2.3) * 0.25;
    for (let i = 0; i < P.pillars.length; i++) {
      const pl = P.pillars[i];
      const ph = elapsed * 1.4 + i * 1.7;
      pl.pl.intensity = 0.45 + Math.sin(ph) * 0.22;
      pl.lamp.scale.setScalar(1 + Math.sin(ph) * 0.06);
      pl.band.rotation.z = elapsed * 0.4 + i;
    }
    for (let i = 0; i < P.billboards.length; i++) {
      const bb = P.billboards[i];
      bb.bone.position.y = bb.baseY + Math.sin(elapsed * 0.9 + i * 2.1) * 0.08;
    }
    for (let i = 0; i < P.crystals.length; i++) {
      const cr = P.crystals[i];
      cr.m.position.y = cr.baseY + Math.sin(elapsed * 1.1 + i * 1.3) * 0.14;
      cr.m.rotation.y += dt * (0.25 + i * 0.05);
      cr.m.rotation.x = cr.baseRot.x + Math.sin(elapsed * 0.8 + i) * 0.15;
    }
    // —— 环境差异化道具动画（骨骼蒙皮）：B-03 浮石 rock→ring 骨骼链 / B-02 蒸汽骨骼上升淡出 ——
    for (let i = 0; i < P.rocks.length; i++) {
      const rk = P.rocks[i];
      rk.rock.position.y = rk.baseY + Math.sin(elapsed * 0.8 + rk.phase) * 0.22;
      rk.rock.rotation.y += dt * 0.25;
      rk.ring.rotation.z = elapsed * 0.7 + i;
      rk.ring.rotation.x = Math.sin(elapsed * 1.3 + i) * 0.35;
    }
    for (let i = 0; i < P.steam.length; i++) {
      const sb = P.steam[i].bone;
      const t = (elapsed * 0.18 + i * 0.37) % 1;
      sb.position.y = 1.0 + t * 2.2;
      sb.scale.setScalar(0.35 + 0.65 * Math.sin(t * Math.PI));
    }
    // B-04 晨昏棱镜：缓缓升降 + 自转，光环反向摆动
    for (let i = 0; i < P.prisms.length; i++) {
      const pm = P.prisms[i];
      pm.prism.position.y = pm.baseY + Math.sin(elapsed * 0.6 + pm.phase) * 0.18;
      pm.prism.rotation.y += dt * 0.4;
      pm.ring.rotation.z = -elapsed * 0.5 + i;
      pm.ring.rotation.x = Math.sin(elapsed * 1.1 + i) * 0.3;
    }
    // —— 事件点：NPC / 石碑 发光与「靠近触发」提示 ——
    let nearEvNow = null;
    {
      const evList = sg.userData.events || [];
      const doneMap = (gameHost()?.state?.events) || {};
      for (const evp of evList) {
        const done = evp.done || !!doneMap[evp.id];
        evp.g.visible = true;
        const pulse = 0.75 + Math.sin(elapsed * 2.2 + evp.phase) * 0.22;
        if (evp.light) evp.light.intensity = 0.55 + pulse * 0.5;
        if (evp.baseRing) evp.baseRing.scale.setScalar(done ? 0.0001 : pulse);
        if (evp.floatBone) {
          evp.floatBone.position.y = (evp.type === 'npc' ? 2.05 : 1.78) + Math.sin(elapsed * 2.0 + evp.phase) * 0.08;
          evp.floatBone.rotation.y = elapsed * 1.2;
        }
        if (evp.body) evp.body.rotation.y = Math.sin(elapsed * 0.9 + evp.phase) * 0.12;
        if (!done) {
          const d = Math.hypot(player.x - evp.g.position.x, player.z - evp.g.position.z);
          if (d < 2.3 && !nearEvNow) nearEvNow = evp;
        }
      }
    }
    // —— 可收集物：悬浮旋转 + 靠近提示 ——
    const pkList = sg.userData.pickups;
    if (pkList) {
      const takenSet = (gameHost()?.state?.pickups) || {};
      let near = null;
      for (const pk of pkList) {
        const gone = pk.taken || !!takenSet[pk.id];
        if (gone) pk.taken = true;
        setPickupGone(pk, gone);
        if (gone) { pk.light.intensity = 0; continue; }
        pk.spin.rotation.y = elapsed * 0.9 + pk.phase;
        pk.core.position.y = pk.baseY + Math.sin(elapsed * 1.8 + pk.phase) * 0.12;
        if (pk.ring) { pk.ring.rotation.z = elapsed * 0.6; pk.ring.position.y = pk.core.position.y; }
        pk.baseRing.scale.setScalar(1 + Math.sin(elapsed * 2.4 + pk.phase) * 0.08);
        pk.light.intensity = 0.8 + Math.sin(elapsed * 2.6 + pk.phase) * 0.26;
        const d = Math.hypot(player.x - pk.g.position.x, player.z - pk.g.position.z);
        if (d < 1.35 && !near) near = pk;
      }
      // 已完成的事件点仍然显示（提示“已完成”）；未完成事件优先级最高
      // 注意：即使 nearbyEvent 在 2.4 格内选中了别的（距离更近的）事件，这里也判 2.3 格内显示已完成的；未完成优先
      let nearDoneEv = null;
      if (!nearEvNow) {
        const evList2 = sg.userData.events || [];
        const doneMap2 = (gameHost()?.state?.events) || {};
        for (const evp of evList2) {
          if (!(evp.done || !!doneMap2[evp.id])) continue;
          const d2 = Math.hypot(player.x - evp.g.position.x, player.z - evp.g.position.z);
          if (d2 < 2.3 && !nearDoneEv) nearDoneEv = evp;
        }
      }
      const promptKey = (nearEvNow ? 'ev:' + nearEvNow.id : nearDoneEv ? 'done:' + nearDoneEv.id : near ? 'pk:' + near.id : null);
      if (promptKey !== lastNear) {
        lastNear = promptKey;
        const nearEl = document.getElementById('stage3dPickup');
        if (nearEl) {
          if (nearEvNow) {
            nearEl.textContent = (nearEvNow.type === 'npc' ? '⚔ ' : '▣ ') + nearEvNow.label + ' · 靠近后点「探索」触发';
            nearEl.classList.add('show');
          } else if (nearDoneEv) {
            nearEl.textContent = (nearDoneEv.type === 'npc' ? '⚔ ' : '▣ ') + nearDoneEv.label + ' · 已完成';
            nearEl.classList.add('show');
          } else if (near) { nearEl.textContent = '靠近拾取 ' + near.icon + ' ' + near.label; nearEl.classList.add('show'); }
          else nearEl.classList.remove('show');
        }
      }
      if (near && !activeBattle && !nearEvNow) {
        // 靠近自动拾取（每秒只触发一次）
        if (elapsed - lastPickupT > 0.5) {
          lastPickupT = elapsed;
          const host = gameHost();
          if (host && typeof host.collectPickup === 'function') {
            const ok = host.collectPickup(near.id);
            if (ok) { near.taken = true; setPickupGone(near, true); near.light.intensity = 0; fireRing(near.g.position.x, near.g.position.z, THEMES[zoneKey]?.accent ?? 0xffe08a, true); }
          }
        }
      }
    }
    P.liquid.position.y = 0.75 + Math.sin(elapsed * 1.3) * 0.03;
    P.liquidMat.opacity = 0.5 + Math.sin(elapsed * 1.6) * 0.12;
    P.stars.rotation.y = elapsed * 0.004;

    // —— 光尘：整体缓慢旋转 + 逐点上浮（循环，包住整张地图）——
    dust.rotation.y = elapsed * 0.02;
    {
      const pos = dustGeo.attributes.position.array;
      for (let i = 0; i < DUST; i++) {
        const y = pos[i * 3 + 1] + dt * (0.12 + dseed[i] * 0.25);
        pos[i * 3 + 1] = y > 6.5 ? 0.12 : y;
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
    dustMat.opacity = 0.5 + Math.sin(elapsed * 0.8) * 0.08;

    // —— 光标 / 出生闪光 ——
    if (markerT > 0) {
      markerT -= dt;
      const p = 1 - Math.max(0, markerT) / 0.7;
      marker.scale.setScalar(0.7 + easeOutBack(p) * 0.9);
      markerMat.opacity = 0.9 * (1 - p * 0.5);
      if (markerT <= 0) marker.visible = false;
    }
    if (spawnFlashT > 0) spawnFlashT -= dt;

    // —— 特效池推进 ——
    for (const b of beams) {
      if (b.life <= 0) { if (b.mesh.visible) b.mesh.visible = false; continue; }
      b.life -= dt;
      const p = 1 - Math.max(0, b.life) / b.max;
      b.mat.opacity = 0.85 * Math.sin(Math.min(1, p * 1.15) * Math.PI);
      b.mesh.scale.set(1 - p * 0.55, 0.25 + easeOutBack(Math.min(1, p * 2)) * 0.62, 1 - p * 0.55);
      b.mesh.rotation.y = p * 1.2;
      if (b.life <= 0) b.mesh.visible = false;
    }
    for (const r of rings) {
      if (r.life <= 0) { if (r.mesh.visible) r.mesh.visible = false; continue; }
      r.life -= dt;
      const p = 1 - Math.max(0, r.life) / r.max;
      r.mat.opacity = 0.9 * (1 - p);
      const sc = r.scaleFrom + (r.scaleTo - r.scaleFrom) * easeInOut(p);
      r.mesh.scale.setScalar(sc);
      if (r.life <= 0) r.mesh.visible = false;
    }
    for (const s of steps) {
      if (s.life <= 0) { if (s.mesh.visible) s.mesh.visible = false; continue; }
      s.life -= dt;
      const p = 1 - Math.max(0, s.life) / s.max;
      s.mat.opacity = 0.7 * (1 - p);
      s.mesh.scale.setScalar(0.6 + p * 1.6);
      if (s.life <= 0) s.mesh.visible = false;
    }
    fxUpdate(dt);
    if (zoneFlashLife > 0) {
      zoneFlashLife -= dt;
      const p = 1 - Math.max(0, zoneFlashLife) / 0.9;
      zoneFlashMat.opacity = Math.sin(p * Math.PI) * 0.28;
      zoneFlash.scale.set(1 + p * 2.4, 1, 1 + p * 2.4);
      if (zoneFlashLife <= 0) zoneFlash.visible = false;
    }

    heroLight.intensity = activeBattle ? 0.7 : 1.0 + Math.sin(elapsed * 1.6) * 0.15;
    renderer.render(scene, camera);
  }

  function resize() {
    fitCamera();
  }
  function setQuality(q, auto) {
    if (!QUALITY[q]) return quality;
    quality = q;
    const cfg = QUALITY[q];
    renderer.setPixelRatio(cfg.dpr);
    renderer.shadowMap.enabled = cfg.shadow;
    renderer.shadowMap.needsUpdate = true;
    scene.traverse((o) => { if (o.isMesh) { if (o.material && o.material.needsUpdate !== undefined) o.material.needsUpdate = true; } });
    if (renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate !== undefined) renderer.shadowMap.needsUpdate = true;
    if (auto) console.info('[diorama3d] 自动降级为低画质（帧率不足）');
    return quality;
  }
  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);

  // 键盘：WASD/方向键移动（已在 tick 里处理）；空格 = 探索；E = 交互；R = 回正
  window.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName || '')) return;
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); if (!activeBattle) requestExplore(); }
    else if (e.code === 'KeyE') { if (typeof interactFn === 'function') interactFn(); }
    else if (e.code === 'KeyR') { orbit.az = 0; applyCamera(); }
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });
  window.addEventListener('blur', () => keys.clear());

  // 触屏方向键（#movePad）：按住移动，点中心按钮探索
  {
    const pad = document.getElementById('movePad');
    if (pad) {
      for (const btn of pad.querySelectorAll('[data-move]')) {
        const m = btn.getAttribute('data-move');
        if (m === 'e') {
          btn.addEventListener('click', (ev) => { ev.stopPropagation(); if (!activeBattle) requestExplore(); });
          continue;
        }
        const code = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD' }[m];
        const down = (ev) => { ev.preventDefault(); ev.stopPropagation(); keys.add(code); btn.classList.add('down'); };
        const up = (ev) => { ev.preventDefault(); keys.delete(code); btn.classList.remove('down'); };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
      }
    }
  }

  // 指针：点击地面 → 走过去；拖动 → 环视；滚轮 → 缩放
  {
    const canvasEl = renderer.domElement;
    let drag = null, suppressClick = false;
    canvasEl.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY, az: orbit.az, moved: false }; });
    const onMove = (ev) => {
      if (!drag) return;
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 9) drag.moved = true;
      if (drag.moved) { orbit.az = clamp(drag.az - dx * 0.006, -1.0, 1.0); applyCamera(); }
    };
    const onUp = () => {
      if (!drag) return;
      suppressClick = drag.moved;
      drag = null;
      if (suppressClick) setTimeout(() => { suppressClick = false; }, 60);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    canvasEl.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      orbit.zoom = clamp((orbit.zoom || 1) * (ev.deltaY > 0 ? 1.08 : 0.93), 0.55, 1.9);
      applyCamera();
    }, { passive: false });
    const pickRay = new THREE.Raycaster();
    canvasEl.addEventListener('click', (ev) => {
      if (suppressClick) { ev.stopPropagation(); ev.preventDefault(); suppressClick = false; return; }
      if (activeBattle) return;
      // 地面点击只负责走路，不冒泡到 #app 触发探索
      ev.stopPropagation();
      // 优先检测是否点到了可拾取物：点中后直接走向它（靠近即自动拾取）
      const pkList0 = mapSets[zoneKey] && mapSets[zoneKey].userData.pickups;
      if (pkList0) {
        const rc = canvasEl.getBoundingClientRect();
        const ndc = new THREE.Vector2(((ev.clientX - rc.left) / rc.width) * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1);
        pickRay.setFromCamera(ndc, camera);
        const targets = pkList0.filter(p => !p.taken && p.g.visible).map(p => p.g);
        const hits = pickRay.intersectObjects(targets, true);
        if (hits.length) {
          let obj = hits[0].object; while (obj && !obj.userData.pickupId && obj.parent) obj = obj.parent;
          const targetPk = obj && obj.userData.pickupId ? pkList0.find(p => p.id === obj.userData.pickupId) : null;
          if (targetPk) {
            const gx = targetPk.g.position.x, gz = targetPk.g.position.z;
            if (walkable(gx, gz)) { setMoveGoal(gx, gz); return; }
          }
        }
      }
      const hit = screenToGround(ev.clientX, ev.clientY);
      if (!hit) return;
      let tx = clamp(hit.x, BOUNDS.x0, BOUNDS.x1), tz = clamp(hit.z, DOOR.z0 + 0.3, BOUNDS.z1);
      // 凹室限制：当点落在北墙之外时只允许门洞内
      if (tz < BOUNDS.z0 && !inAlcove(tx)) { tz = BOUNDS.z0 - 0.05; tx = clamp(tx, BOUNDS.x0, BOUNDS.x1); }
      if (walkable(tx, tz)) setMoveGoal(tx, tz);
    }, true);
  }

  // —— 3D 舞台：首帧成功渲染后再显示（防止白闪）——
  renderer.render(scene, camera);
  host.classList.add('ready');
  let hint = document.getElementById('stage3dHint');
  if (!hint) { hint = document.createElement('div'); hint.id = 'stage3dHint'; hint.className = 'stage3d-hint'; host.appendChild(hint); }
  hint.textContent = '点击地面移动 · WASD 行走 · 空格探索 · 拖动环视';
  document.documentElement.classList.add('stage3d-on');
  raf = requestAnimationFrame(tick);

  return {
    renderer, scene, camera, mapSets, trainer, player,
    get pet() { return pet; },
    setTheme(key) { setTheme(key); pulseZoneFlash(); },
    setBattle,
    battleEvent,
    get battle3d() { return { active: battle3d.active, species: battle3d.enemySpecies, enemyDead: battle3d.enemyDead, anims: battle3d.anims.map((a) => a.who + ':' + a.kind) }; },
    fxActive() { let n = 0; for (const p of fxPool) if (p.on) n++; return n; },
    setPet(speciesId, evolved) { if (speciesId) { petForced = { species: speciesId, evolved: !!evolved }; createPet(speciesId, !!evolved); } },
    clearPet() { petForced = null; },
    get petSpecies() { return { species: petSpecies, evolved: petEvolved }; },
    react: trigger,
    syncZone,
    setOrbit(az) { orbit.az = clamp(az, -1.0, 1.0); applyCamera(); },
    get orbitAz() { return orbit.az; },
    fireBeam, fireRing, pulseZoneFlash,
    get zoneKey() { return zoneKey; },
    get tris() { return renderer.info.render.triangles; },
    get quality() { return quality; },
    get lowPerf() { return quality === 'low'; },
    setQuality,
    frameStats,
    get calls() { return renderer.info.render.calls; },
    cameraPos() { return { x: camera.position.x, y: camera.position.y, z: camera.position.z }; },
    playerPos() { return { x: player.x, z: player.z, yaw: player.yaw }; },
    getPlayerPos() { return { x: player.x, z: player.z }; },
    moveTo(x, z) { setMoveGoal(x, z); },
    teleport(x, z, yaw) { teleportPlayer(x, z, yaw); },
    screenToGround(clientX, clientY) { return screenToGround(clientX, clientY); },
    walkable,
    setInteract(fn) { interactFn = fn; },
    dispose() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}

/* ================================================================
 * 编队擂台：可旋转的 3D 展示台（独立渲染器，只在编队面板打开时渲染）
 * ================================================================ */
function createArenaStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));
  const key = new THREE.DirectionalLight(0xfff2d8, 1.8); key.position.set(2.2, 3.4, 2.6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fb7ff, 0.9); rim.position.set(-2.2, 1.4, -2.0); scene.add(rim);
  const fill = new THREE.PointLight(0xffc670, 0.8, 9, 2); fill.position.set(0, 1.6, 1.8); scene.add(fill);

  const root = new THREE.Group(); scene.add(root);
  // —— 擂台：圆形石台 + 双层描金台阶 + 发光环 ——
  const platMat = new THREE.MeshStandardMaterial({ color: 0x2a2438, roughness: 0.62, metalness: 0.35 });
  const platMat2 = new THREE.MeshStandardMaterial({ color: 0x1a1626, roughness: 0.75, metalness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a45c, roughness: 0.35, metalness: 0.85 });
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.42, 0.16, 48), platMat); plat.position.y = -0.08; root.add(plat);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.72, 0.14, 48), platMat2); step.position.y = -0.23; root.add(step);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.028, 8, 64), goldMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; root.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.022, 8, 64), goldMat); ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.16; root.add(ring2);
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.016, 8, 64), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.55 }));
  glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 0.012; root.add(glowRing);
  // 台面花纹：八向刻线
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.012, 0.22), goldMat);
    tick.position.set(Math.sin(a) * 1.12, 0.012, Math.cos(a) * 1.12); tick.rotation.y = a; root.add(tick);
  }
  // 氛围光点（缓慢上升）
  const dust = [];
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xffe6b0, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), dustMat.clone());
    const a = (i * 137.5) % 360 * Math.PI / 180, r = 0.5 + (i % 5) * 0.22;
    m.position.set(Math.sin(a) * r, 0.1 + (i % 7) * 0.16, Math.cos(a) * r);
    m.userData.sp = 0.25 + (i % 4) * 0.12; m.userData.ph = i * 0.9;
    root.add(m); dust.push(m);
  }

  let mon = null, monKey = '', raf = 0, lastT = 0, visible = false;
  const state = { az: 0.55, pol: 0.34, dist: 5.0, auto: true, dragging: false, lastX: 0, lastY: 0, t: 0, asc: false };
  function setMonster(speciesId, stage, shiny) {
    const key = (speciesId || 'lumi') + '|' + (stage || 0) + '|' + (shiny ? 1 : 0);
    if (key === monKey) return;
    monKey = key;
    if (mon) { root.remove(mon); disposeObject3(mon); }
    mon = buildMonster(speciesId || 'lumi', { evolved: stage >= 1, ascend: stage >= 2 });
    if (shiny) mon.traverse((o) => { if (o.isMesh && o.material && o.material.color) { o.material.color.offsetHSL(0.36, 0, 0); } });
    mon.position.y = 0.02;
    root.add(mon);
  }
  function disposeObject3(obj) {
    obj.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton && o.skeleton.dispose) o.skeleton.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm && mm.dispose && mm.dispose());
    });
  }
  function resize() {
    const w = canvas.clientWidth || 320, h = canvas.clientHeight || 260;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
    }
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function applyCam() {
    const d = state.dist;
    camera.position.set(Math.sin(state.az) * Math.cos(state.pol) * d, 0.75 + Math.sin(state.pol) * d, Math.cos(state.az) * Math.cos(state.pol) * d);
    camera.lookAt(0, 0.72, 0);
  }
  function draw(t) {
    resize(); applyCam();
    if (mon) {
      const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
      mon.rotation.y += dt * 0.22;   // 自动缓慢转台（拖动时暂停）
      mon.position.y = 0.02 + Math.sin(t / 620) * 0.03;
    }
    for (const m of dust) { m.position.y += 0.0006 * m.userData.sp * 16 * 0.05; if (m.position.y > 1.9) m.position.y = 0.08; m.rotation.y += 0.004; }
    glowRing.material.opacity = 0.4 + Math.sin(t / 900) * 0.16;
    renderer.render(scene, camera);
  }
  function loop(t) { if (!visible) { raf = 0; return; } lastT = t; draw(t); raf = requestAnimationFrame(loop); }
  function start() { if (visible) return; visible = true; resize(); draw(performance.now()); raf = requestAnimationFrame(loop); }
  function stop() { visible = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  function dispose() { stop(); if (mon) { root.remove(mon); disposeObject3(mon); mon = null; } renderer.dispose(); }

  // —— 拖拽旋转（鼠标 + 触屏）——
  const onDown = (e) => { state.dragging = true; state.auto = false; state.lastX = e.clientX; state.lastY = e.clientY; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); };
  const onMove = (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX, dy = e.clientY - state.lastY;
    state.lastX = e.clientX; state.lastY = e.clientY;
    state.az -= dx * 0.011;
    state.pol = Math.max(-0.25, Math.min(1.1, state.pol + dy * 0.008));
  };
  const onUp = (e) => { state.dragging = false; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onUp);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); state.dist = Math.max(3.2, Math.min(7.5, state.dist + e.deltaY * 0.002)); }, { passive: false });
  // 双击 / 双指轻点：恢复自动旋转
  canvas.addEventListener('dblclick', () => { state.auto = true; });

  return {
    setMonster, start, stop, dispose,
    get info() { return { az: state.az, pol: state.pol, dist: state.dist, auto: state.auto, species: monKey }; },
    zoomBy(d) { state.dist = Math.max(3.2, Math.min(7.5, state.dist + d)); },
    reset() { state.az = 0.55; state.pol = 0.34; state.dist = 5.0; state.auto = true; },
    setAuto(v) { state.auto = !!v; },
    rotateBy(d) { state.az += d; state.auto = false; },
    renderNow() { draw(performance.now()); },
  };
}

/* ================================================================
 * 启动（失败时保持 2D 场景，不影响游玩）
 * ================================================================ */
let diorama = null;
try {
  diorama = createDiorama();
} catch (e) {
  console.warn('[diorama3d] 初始化失败，保留 2D 场景：', e);
  const h = document.getElementById('stage3d');
  if (h) h.remove();
}

if (diorama) {
  // 把 3D 舞台接到游戏回调：trainerReaction / enterBattle / endBattle 会调用
  window.__GY3D = diorama;
  window.__GYCreateArenaStage = createArenaStage;

  // ================================================================
  // 雾锁山门式氛围层：夜雾 + 飘雪/萤火 + 余烬光斑
  // 只用 Three.js 原生对象（Points / Sprite），独立 Group 挂在 scene 上。
  // ================================================================
  const mist = (() => {
    const scene = diorama.scene;
    const group = new THREE.Group();
    group.name = 'atmosphere';
    scene.add(group);

    // —— 1) 飘浮光点（雪 + 萤火）：300 个点，随风斜落并在落地后回到顶部 ——
    function softDotTexture(size, inner, outer) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grd.addColorStop(0, inner);
      grd.addColorStop(0.35, inner);
      grd.addColorStop(1, outer);
      g.fillStyle = grd;
      g.fillRect(0, 0, size, size);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }
    const dotTex = softDotTexture(64, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)');
    const SN = 300;
    const snowGeo = new THREE.BufferGeometry();
    const sp = new Float32Array(SN * 3), sv = new Float32Array(SN), sseed = new Float32Array(SN);
    let rs = 1337;
    const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
    for (let i = 0; i < SN; i++) {
      sp[i * 3] = (rnd() - 0.5) * 26;
      sp[i * 3 + 1] = rnd() * 9;
      sp[i * 3 + 2] = (rnd() - 0.5) * 20;
      sv[i] = 0.25 + rnd() * 0.55;
      sseed[i] = rnd();
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const snowMat = new THREE.PointsMaterial({
      map: dotTex, size: 0.12, transparent: true, opacity: 0.45,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0xcfd8ee, sizeAttenuation: true
    });
    const snow = new THREE.Points(snowGeo, snowMat);
    snow.frustumCulled = false;
    group.add(snow);

    // —— 2) 余烬光斑（暖金，稀疏上飘，靠近角色时更亮一点） ——
    const EN = 40;
    const emGeo = new THREE.BufferGeometry();
    const ep = new Float32Array(EN * 3), es = new Float32Array(EN), ese = new Float32Array(EN);
    for (let i = 0; i < EN; i++) {
      ep[i * 3] = (rnd() - 0.5) * 22;
      ep[i * 3 + 1] = rnd() * 4.5;
      ep[i * 3 + 2] = (rnd() - 0.5) * 16;
      es[i] = 0.3 + rnd() * 0.5;
      ese[i] = rnd() * 6.28;
    }
    emGeo.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    const emMat = new THREE.PointsMaterial({
      map: dotTex, size: 0.22, transparent: true, opacity: 0.7,
      depthWrite: false, blending: THREE.AdditiveBlending, color: 0xe8c07a, sizeAttenuation: true
    });
    const embers = new THREE.Points(emGeo, emMat);
    embers.frustumCulled = false;
    group.add(embers);

    // —— 3) 夜雾片：4 张大号柔光面片，贴近地面缓慢横移，制造空气感 ——
    const fogTex = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
      grd.addColorStop(0, 'rgba(120,130,170,0.55)');
      grd.addColorStop(0.5, 'rgba(90,100,140,0.22)');
      grd.addColorStop(1, 'rgba(60,70,100,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const fogs = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.MeshBasicMaterial({
        map: fogTex, transparent: true, opacity: 0.20 + (i % 2) * 0.06,
        depthWrite: false, blending: THREE.AdditiveBlending
      });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), m);
      q.rotation.x = -Math.PI / 2;
      q.position.set(-11 + i * 4.4, 0.35 + (i % 2) * 0.25, -6 + (i % 3) * 5);
      q.renderOrder = 2;
      group.add(q);
      fogs.push({ m: q, speed: 0.05 + (i % 3) * 0.02, phase: i * 1.7 });
    }

    let t = 0;
    let last = 0;
    diorama.scene.userData.mist = true;

    return {
      update(dt) {
        t += dt;
        // 飘雪/光点：斜落 + 循环
        const pp = snowGeo.attributes.position.array;
        for (let i = 0; i < SN; i++) {
          const k = i * 3;
          pp[k + 1] -= dt * sv[i] * (1.3 + sseed[i]);
          pp[k] += dt * (0.18 + sseed[i] * 0.35);
          pp[k + 2] += dt * 0.05;
          if (pp[k + 1] < 0) { pp[k + 1] = 8.5 + sseed[i] * 1.5; }
          if (pp[k] > 13) pp[k] = -13;
        }
        snowGeo.attributes.position.needsUpdate = true;
        snowMat.opacity = 0.42 + Math.sin(t * 0.6) * 0.08;

        // 余烬：上飘 + 轻微横摆
        const ep2 = emGeo.attributes.position.array;
        for (let i = 0; i < EN; i++) {
          const k = i * 3;
          ep2[k + 1] += dt * es[i] * 0.9;
          ep2[k] += Math.sin(t * 1.3 + ese[i]) * dt * 0.25;
          if (ep2[k + 1] > 4.8) { ep2[k + 1] = 0.05; }
        }
        emGeo.attributes.position.needsUpdate = true;
        emMat.opacity = 0.55 + Math.sin(t * 1.1) * 0.15;

        // 夜雾：面片缓慢横移并循环
        for (const f of fogs) {
          f.m.position.x += dt * f.speed;
          if (f.m.position.x > 12) f.m.position.x = -12;
          f.m.material.opacity = 0.16 + Math.sin(t * 0.35 + f.phase) * 0.05;
        }
      },
      dispose() { scene.remove(group); },
      get counts() { return { snow: SN, embers: EN, fogs: fogs.length }; }
    };
  })();

  // 让 atmosphere.update 跑在主循环里：给 renderer 挂一个 onBeforeRender 钩子不方便，
  // 直接包一层 requestAnimationFrame 回调驱动（零改动主 tick）。
  {
    let lt = performance.now();
    function pump() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lt) / 1000);
      lt = now;
      try {
        if (diorama && diorama.lowPerf) {
          if (!diorama._mistThrottle || now - (diorama._mistThrottle || 0) > 66) {
            diorama._mistThrottle = now;
            mist.update(dt * 2);
          }
        } else mist.update(dt);
      } catch (e) { /* 忽略单帧异常 */ }
      requestAnimationFrame(pump);
    }
    requestAnimationFrame(pump);
  }
  diorama.mist = mist;
}
