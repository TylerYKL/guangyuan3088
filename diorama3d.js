// 光渊纪元 3088 · Three.js 三维舞台（diorama3d.js）
// 只使用 Three.js r160（vendor/three.module.js），无其它建模工具。
//
// 建模对象与外观：
//   1) 地下城广场：圆环石台、能量核心底座、传送门拱门、立柱（带霓虹灯带）、悬浮广告牌、
//      管线弯头、悬浮水晶、栏杆。B-01 锈熄街区（暖橙）/ B-02 冷却中枢（青蓝）/ B-03 裂隙深渊（紫）。
//   2) 训练师 Kael：黑色短发 + 战术目镜、黑色连帽夹克 + 工装裤护膝 + 战术靴、
//      腕表 / 腰挂终端、左手匕首。受击/出招/欢呼有动作反馈。
//   3) 同伴怪兽「微光萤」：暖橙发光球形身体、额头三枚光斑、尖耳+触角、圆眼高光、腮红、
//      短手短脚、尾灯；会浮动呼吸。
//   4) 特效：光尘粒子群、能量光束、冲击环、区域切换彩色光柱。
// ============================================================================

import * as THREE from 'three';

// 3D 舞台与游戏本体的正式桥接（由 game.js 注册；?dev=1 时 __GY 仅作为仿真回退）
const gameHost = () => window.__GY_BRIDGE || window.__GY;

// 2026-12 视觉对齐《雾锁山门》：墨金（暖灯/烛火）+ 冷夜（暗部/夜雾）的互补配色，
// 三区仍以 暖金 / 青霜 / 紫电 区分，但压低霓虹饱和、拉高空气感。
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
};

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
 * 一、建模：训练师「Kael」—— 黑夹克少年（参考图 Kael.png）
 *    黑色短发、战术目镜、黑色连帽夹克、内搭、工装裤+护膝、
 *    黑色战术靴（鞋底蓝光）、腰间挂件/怀表、手持匕首、手环。
 * ================================================================ */
function buildTrainer() {
  const root = grp(null);
  root.name = 'trainer';

  // —— 材质：以黑灰为主，点缀冷蓝屏幕光 ——
  const jacket = mat(0x1c1d20, { rough: 0.62, metal: 0.12 });
  const jacketDark = mat(0x131417, { rough: 0.7, metal: 0.08 });
  const tee = mat(0x2a2c30, { rough: 0.78, metal: 0.04 });
  const pants = mat(0x191a1d, { rough: 0.72, metal: 0.06 });
  const padMat = mat(0x101114, { rough: 0.5, metal: 0.2 });
  const bootMat = mat(0x141518, { rough: 0.55, metal: 0.15 });
  const skin = mat(0xd8a98a, { rough: 0.62, metal: 0.02 });
  const hair = mat(0x111214, { rough: 0.5, metal: 0.05 });
  const metal = mat(0x2e3238, { rough: 0.38, metal: 0.72 });
  const metalLight = mat(0x8a9198, { rough: 0.3, metal: 0.85 });
  const blueGlow = glowMat(0x39c8ff, 1.8);
  const screenGreen = glowMat(0x8fe8c8, 0.9);
  const strapMat = mat(0x0d0e10, { rough: 0.6, metal: 0.1 });

  // —— 双腿（工装裤）+ 护膝 + 战术靴 ——
  const legGeo = new THREE.CapsuleGeometry(0.095, 0.5, 4, 12);
  const legL = addMesh(root, legGeo, pants, -0.125, 0.47, 0);
  const legR = addMesh(root, legGeo, pants, 0.125, 0.47, 0);
  // 裤腿口袋
  addMesh(legL, new THREE.BoxGeometry(0.13, 0.16, 0.06), jacketDark, -0.03, 0.02, 0.085);
  addMesh(legR, new THREE.BoxGeometry(0.13, 0.16, 0.06), jacketDark, 0.03, 0.02, 0.085);
  // 护膝（圆角方垫）
  for (const s of [-1, 1]) {
    const knee = addMesh(root, new THREE.BoxGeometry(0.17, 0.17, 0.07), padMat, s * 0.125, 0.56, 0.075);
    knee.geometry.translate(0, 0, 0);
  }
  // 战术靴：鞋身 + 鞋底 + 蓝色鞋底灯
  const bootGeo = new THREE.BoxGeometry(0.21, 0.14, 0.34);
  for (const s of [-1, 1]) {
    const boot = addMesh(root, bootGeo, bootMat, s * 0.125, 0.085, 0.055);
    boot.geometry.translate(0, 0, 0);
    addMesh(root, new THREE.BoxGeometry(0.225, 0.045, 0.36), mat(0x0a0b0c, { rough: 0.8, metal: 0.05 }), s * 0.125, 0.022, 0.055);
    addMesh(root, new THREE.BoxGeometry(0.1, 0.022, 0.035), blueGlow, s * 0.125, 0.05, 0.21);
    // 靴筒
    addMesh(root, new THREE.CylinderGeometry(0.11, 0.12, 0.14, 12), bootMat, s * 0.125, 0.19, 0.01);
  }
  // 腰带
  const belt = addMesh(root, new THREE.TorusGeometry(0.205, 0.022, 8, 26), strapMat, 0, 0.84, 0);
  belt.rotation.x = Math.PI / 2;
  addMesh(root, new THREE.BoxGeometry(0.07, 0.06, 0.04), metal, 0, 0.84, 0.205);

  // —— 躯干：内搭 T 恤 + 连帽夹克 ——
  const torso = grp(root, 0, 1.06, 0);
  // 内搭
  const teeMesh = addMesh(torso, new THREE.CapsuleGeometry(0.2, 0.32, 6, 16), tee, 0, 0.06, 0);
  teeMesh.scale.set(1, 1, 0.7);
  // 夹克外身（稍宽）
  const chest = addMesh(torso, new THREE.CapsuleGeometry(0.25, 0.36, 6, 18), jacket, 0, 0.05, -0.005);
  chest.scale.set(1, 1, 0.72);
  // 夹克前襟开口：两条深色门襟（贴合胸廓弧面）
  addMesh(torso, new THREE.BoxGeometry(0.035, 0.38, 0.03), jacketDark, -0.075, 0.04, 0.185).rotation.x = -0.05;
  addMesh(torso, new THREE.BoxGeometry(0.035, 0.38, 0.03), jacketDark, 0.075, 0.04, 0.185).rotation.x = -0.05;
  // 立领
  const collar = addMesh(torso, new THREE.CylinderGeometry(0.15, 0.17, 0.09, 18, 1, true), jacketDark, 0, 0.28, -0.01);
  collar.material.side = THREE.DoubleSide;
  // 下摆
  addMesh(torso, new THREE.CylinderGeometry(0.225, 0.24, 0.08, 16), jacket, 0, -0.2, 0).scale.z = 0.74;
  // 胸前挂着的工牌 / 怀表（金色边框 + 浅色屏）
  const badge = addMesh(torso, new THREE.BoxGeometry(0.075, 0.11, 0.02), metalLight, 0, 0.02, 0.205);
  addMesh(torso, new THREE.BoxGeometry(0.05, 0.075, 0.012), mat(0xd8cfb4, { rough: 0.45, metal: 0.3 }), 0, 0.02, 0.216);
  addMesh(torso, new THREE.BoxGeometry(0.008, 0.16, 0.008), strapMat, 0, 0.14, 0.2);
  // 肩部背带
  for (const s of [-1, 1]) {
    addMesh(torso, new THREE.BoxGeometry(0.05, 0.3, 0.04), strapMat, s * 0.17, 0.1, 0.16).rotation.x = 0.12;
  }
  // —— 连帽（颈后）——
  const hood = addMesh(torso, new THREE.SphereGeometry(0.17, 18, 12), jacket, 0, 0.22, -0.16);
  hood.scale.set(1.15, 0.85, 0.8);
  // 肩部：夹克垫肩（黑色圆滑）
  for (const s of [-1, 1]) {
    addMesh(torso, new THREE.SphereGeometry(0.115, 16, 12), jacket, s * 0.3, 0.2, 0).scale.set(1.05, 0.85, 1);
  }
  // —— 手臂：袖子 + 手 ——
  for (const s of [-1, 1]) {
    const arm = addMesh(torso, new THREE.CapsuleGeometry(0.075, 0.34, 4, 12), jacket, s * 0.37, -0.03, 0.02);
    arm.rotation.z = s * 0.2;
    addMesh(torso, new THREE.CylinderGeometry(0.08, 0.075, 0.07, 12), jacketDark, s * 0.42, -0.2, 0.03);
    addMesh(torso, new THREE.SphereGeometry(0.07, 12, 10), skin, s * 0.445, -0.29, 0.035);
    // 上臂口袋（参考图右臂）
    if (s > 0) addMesh(torso, new THREE.BoxGeometry(0.1, 0.11, 0.05), jacketDark, s * 0.39, 0.05, 0.06);
  }
  // 右手腕表（屏幕微光）
  addMesh(torso, new THREE.TorusGeometry(0.082, 0.018, 8, 18), metal, 0.42, -0.2, 0.03).rotation.z = 0.2;
  addMesh(torso, new THREE.BoxGeometry(0.075, 0.06, 0.03), mat(0x16181c, { rough: 0.3, metal: 0.6 }), 0.47, -0.2, 0.075);
  addMesh(torso, new THREE.BoxGeometry(0.05, 0.035, 0.012), blueGlow, 0.47, -0.2, 0.092);

  // —— 腰间挂件：左侧工具罐、右侧绿色终端 ——
  addMesh(root, new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10), metal, -0.2, 0.74, 0.1);
  addMesh(root, new THREE.CylinderGeometry(0.026, 0.026, 0.1, 10), metalLight, -0.2, 0.9, 0.1);
  const terminal = addMesh(root, new THREE.BoxGeometry(0.09, 0.13, 0.035), mat(0x24282c, { rough: 0.35, metal: 0.5 }), 0.2, 0.76, 0.09);
  addMesh(terminal, new THREE.BoxGeometry(0.06, 0.085, 0.012), screenGreen, 0, 0, 0.024);
  addMesh(root, new THREE.CylinderGeometry(0.02, 0.02, 0.09, 8), metal, 0.22, 0.9, 0.05);

  // —— 头部：黑色短发 + 脸 + 战术目镜 ——
  const head = grp(root, 0, 1.5, 0);
  // 脸：球体 + 略收的下颌
  const skull = addMesh(head, new THREE.SphereGeometry(0.185, 28, 22), skin, 0, 0.06, 0.015);
  skull.scale.set(0.95, 1.02, 0.95);
  // 下颌轮廓（让脸更像少年，不是圆球）
  addMesh(head, new THREE.SphereGeometry(0.125, 16, 12), skin, 0, -0.035, 0.05).scale.set(1.0, 0.9, 0.9);
  // 脖子
  addMesh(head, new THREE.CylinderGeometry(0.075, 0.085, 0.12, 12), skin, 0, -0.13, 0);
  // 耳朵
  for (const s of [-1, 1]) addMesh(head, new THREE.SphereGeometry(0.045, 10, 8), skin, s * 0.175, 0.05, 0.0).scale.set(0.5, 0.9, 0.7);
  // —— 黑色短发：包裹头顶（半球壳）+ 前额蓬松刘海 + 两侧鬓角 ——
  const hairTop = addMesh(head, new THREE.SphereGeometry(0.197, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 0.075, -0.005);
  hairTop.scale.set(0.98, 0.98, 1.0);
  // 后脑勺头发
  addMesh(head, new THREE.SphereGeometry(0.185, 20, 14), hair, 0, 0.07, -0.045).scale.set(0.95, 0.92, 0.9);
  // 前额刘海：几片扁椭球互相叠加，形成蓬松碎发（比尖刺自然）
  const bang1 = addMesh(head, new THREE.SphereGeometry(0.085, 14, 10), hair, -0.085, 0.17, 0.135);
  bang1.scale.set(1.2, 0.62, 0.72); bang1.rotation.z = 0.35; bang1.rotation.x = 0.3;
  const bang2 = addMesh(head, new THREE.SphereGeometry(0.095, 14, 10), hair, 0.0, 0.18, 0.145);
  bang2.scale.set(1.15, 0.62, 0.72); bang2.rotation.x = 0.35;
  const bang3 = addMesh(head, new THREE.SphereGeometry(0.085, 14, 10), hair, 0.09, 0.165, 0.13);
  bang3.scale.set(1.2, 0.6, 0.72); bang3.rotation.z = -0.35; bang3.rotation.x = 0.3;
  // 顶部发丝翘起（一小撮呆毛/翘发）
  const ahoge = addMesh(head, new THREE.ConeGeometry(0.03, 0.1, 6), hair, 0.02, 0.265, 0.03);
  ahoge.rotation.x = -0.3; ahoge.rotation.z = -0.25;
  // 两侧鬓角
  for (const s of [-1, 1]) {
    const side = addMesh(head, new THREE.SphereGeometry(0.06, 12, 10), hair, s * 0.168, 0.09, 0.02);
    side.scale.set(0.55, 1.1, 0.95);
  }
  // —— 战术目镜：横跨额头的深色镜带 + 左眼圆形镜筒（参考图）——
  // 镜带主体（稍薄，贴额头）
  addMesh(head, new THREE.BoxGeometry(0.36, 0.06, 0.05), mat(0x1e2226, { rough: 0.35, metal: 0.7 }), 0, 0.115, 0.16);
  // 左侧镜框（方形底 + 圆形镜筒）
  addMesh(head, new THREE.BoxGeometry(0.14, 0.075, 0.055), mat(0x15181b, { rough: 0.3, metal: 0.75 }), -0.075, 0.105, 0.172);
  // 左侧圆镜筒：外圈 + 蓝光镜片
  const lensRing = addMesh(head, new THREE.CylinderGeometry(0.055, 0.06, 0.055, 20), mat(0x0e1114, { rough: 0.28, metal: 0.8 }), -0.075, 0.095, 0.2);
  lensRing.rotation.x = Math.PI / 2;
  const lens = addMesh(head, new THREE.CylinderGeometry(0.038, 0.038, 0.014, 20), mat(0x1d6fa0, { rough: 0.2, metal: 0.4, emissive: 0x2aa8e0, ei: 0.9 }), -0.075, 0.095, 0.232);
  lens.rotation.x = Math.PI / 2;
  // 镜筒外的一圈亮边
  const lensEdge = addMesh(head, new THREE.TorusGeometry(0.045, 0.005, 6, 24), mat(0x4a5560, { rough: 0.3, metal: 0.8 }), -0.075, 0.095, 0.241);
  // 镜带绕到耳后
  for (const s of [-1, 1]) addMesh(head, new THREE.BoxGeometry(0.028, 0.05, 0.2), mat(0x1a1d20, { rough: 0.45, metal: 0.5 }), s * 0.172, 0.115, 0.04);
  // 镜带上的小指示灯
  addMesh(head, new THREE.BoxGeometry(0.018, 0.012, 0.01), blueGlow, 0.05, 0.12, 0.186);
  // —— 右眼（露出的眼睛，稍大稍亮，带高光）——
  const eyeL = addMesh(head, new THREE.SphereGeometry(0.026, 14, 12), mat(0x14161a, { rough: 0.3, metal: 0.1 }), 0.07, 0.052, 0.176);
  eyeL.scale.set(1.25, 0.8, 0.45);
  addMesh(head, new THREE.SphereGeometry(0.007, 8, 8), mat(0xffffff, { rough: 0.2, metal: 0 }), 0.078, 0.06, 0.19);
  const eyeR = addMesh(head, new THREE.SphereGeometry(0.034, 14, 12), mat(0x1a1c1f, { rough: 0.3, metal: 0.1 }), -0.068, 0.06, 0.175);
  eyeR.scale.set(1.1, 0.85, 0.5); eyeR.visible = false;
  // 眉毛（右眉可见，左眉被目镜遮住）
  addMesh(head, new THREE.BoxGeometry(0.07, 0.013, 0.02), hair, 0.07, 0.105, 0.178).rotation.z = 0.14;
  // 鼻子
  addMesh(head, new THREE.SphereGeometry(0.014, 10, 8), skin, 0, 0.025, 0.2).scale.set(0.9, 1.1, 0.8);
  // 嘴（短横线）
  addMesh(head, new THREE.BoxGeometry(0.05, 0.01, 0.02), mat(0x9a5f52, { rough: 0.65, metal: 0.05 }), 0.004, -0.045, 0.182);
  // 右脸颊小疤痕
  addMesh(head, new THREE.BoxGeometry(0.03, 0.007, 0.01), mat(0x9a6052, { rough: 0.7, metal: 0.02 }), 0.118, 0.01, 0.155).rotation.z = -0.6;

  // —— 夹克后摆（替代披风，短款连帽夹克后片，保留摆动）——
  const capeG = addMesh(root, new THREE.PlaneGeometry(0.5, 0.42, 8, 8), mat(0x1c1d20, { rough: 0.66, metal: 0.1, side: THREE.DoubleSide }), 0, 0.92, -0.18);
  capeG.rotation.x = 0.14;
  const capeInner = addMesh(root, new THREE.PlaneGeometry(0.42, 0.34, 8, 8), mat(0x121316, { rough: 0.72, metal: 0.06, side: THREE.DoubleSide }), 0, 0.92, -0.2);
  capeInner.rotation.x = 0.14;

  // —— 左手匕首（参考图：左手持匕首，刀尖向下）——
  const staff = grp(root, -0.44, 0.78, 0.06);   // 保留 parts.staff 名称以兼容动画
  staff.rotation.z = 0.35; staff.rotation.x = 0.12;
  addMesh(staff, new THREE.CylinderGeometry(0.024, 0.028, 0.16, 10), mat(0x1a1c20, { rough: 0.5, metal: 0.3 }), 0, 0.02, 0);   // 刀柄
  addMesh(staff, new THREE.BoxGeometry(0.1, 0.03, 0.035), metal, 0, 0.1, 0);    // 护手
  const blade = addMesh(staff, new THREE.ConeGeometry(0.05, 0.34, 4), metalLight, 0, -0.18, 0);  // 刀身（朝下）
  blade.rotation.x = Math.PI; blade.scale.set(1, 1, 0.35);
  addMesh(staff, new THREE.BoxGeometry(0.012, 0.22, 0.03), metal, 0, -0.16, 0.012);
  // 刀柄上的小灯（替代 orb）
  const orb = addMesh(staff, new THREE.SphereGeometry(0.022, 10, 8), blueGlow, 0, 0.11, 0);
  const orbRing = addMesh(staff, new THREE.TorusGeometry(0.035, 0.007, 6, 16), glowMat(0x39c8ff, 1.0), 0, 0.11, 0);
  orbRing.rotation.x = Math.PI / 2;
  const staffLight = new THREE.PointLight(0x39c8ff, 0.5, 2.6, 2);
  staffLight.position.set(0, 0.11, 0); staff.add(staffLight);

  // —— 胸口微光（替代旧核心）：工牌/终端小光点 ——
  const core = addMesh(torso, new THREE.BoxGeometry(0.016, 0.016, 0.012), blueGlow, 0.0, 0.05, 0.228);
  const coreHalo = addMesh(torso, new THREE.TorusGeometry(0.022, 0.004, 6, 18), glowMat(0x39c8ff, 0.5), 0.0, 0.05, 0.228);

  root.userData.parts = { legL, legR, torso, head, core, coreHalo, capeG, capeInner, staff, orb, orbRing, eyeL, eyeR, staffLight };
  return root;
}

/* ================================================================
 * 二、建模：同伴怪兽「微光萤」
 * ================================================================ */
function buildMonster(speciesId = 'lumi', opts = {}) {
  const root = grp(null);
  root.name = 'pet';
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
  };
  const p = PAL[sp] || PAL.lumi;

  const bodyMat = mat(p.body, { rough: 0.36, metal: 0.12, emissive: p.em, ei: p.ei });
  const lightMat = glowMat(p.light, 2.5);
  const eyeMat = mat(p.eye, { rough: 0.3, metal: 0.25 });
  const cheekMat = mat(p.cheek, { rough: 0.5, metal: 0.1, emissive: p.cheekEm, ei: 0.45 });

  // —— 体型比例：按种族原型选择 ——
  const SHAPE = {
    // 圆润小兽（初始形态）
    lumi:  { r: 0.44, sy: 0.92, sz: 0.94, ears: 'leaf',  ear: [0.11, 0.3], tail: 'bulb',    wing: false, fin: false, horn: false, eyes: [0.18, 0.6] },
    umbry: { r: 0.42, sy: 0.9,  sz: 0.92, ears: 'leaf',  ear: [0.1, 0.26],  tail: 'wisp',   wing: false, fin: false, horn: false, eyes: [0.18, 0.6] },
    glint: { r: 0.5,  sy: 0.78, sz: 1.0,  ears: 'point', ear: [0.12, 0.28], tail: 'blade',  wing: false, fin: false, horn: false, eyes: [0.2, 0.62] },
    shade: { r: 0.44, sy: 0.85, sz: 0.92, ears: 'antenna', ear: [0.045, 0.32], tail: 'wisp',  wing: true,  fin: false, horn: false, eyes: [0.17, 0.62] },
    mirus: { r: 0.46, sy: 0.95, sz: 0.9,  ears: 'crystal', ear: [0.1, 0.26], tail: 'shard',  wing: false, fin: true,  horn: true,  eyes: [0.18, 0.62] },
    noctis:{ r: 0.5,  sy: 0.9,  sz: 0.95, ears: 'horn',  ear: [0.12, 0.3], tail: 'spike',  wing: true,  fin: false, horn: true,  eyes: [0.2, 0.6] },
    solara:{ r: 0.5,  sy: 1.02, sz: 0.9,  ears: 'halo',  ear: [0.1, 0.26], tail: 'feather', wing: true, fin: false, horn: true, eyes: [0.19, 0.64] },
    voidmaw:{ r: 0.54, sy: 0.95, sz: 1.0, ears: 'horn',  ear: [0.13, 0.3], tail: 'wisp',   wing: false, fin: true,  horn: true,  eyes: [0.21, 0.62] },
  };
  const sh = SHAPE[sp] || SHAPE.lumi;
  const R = sh.r;

  // 身体：压扁的球（按种族缩放）
  const body = addMesh(root, new THREE.SphereGeometry(R, 32, 24), bodyMat, 0, 0.52 * (R / 0.44), 0);
  body.scale.set(1, sh.sy, sh.sz);
  const bodyY = body.position.y;

  // 额头光斑（贴合球面，沿半径方向贴到身体表面）
  const spots = [];
  const spotSeed = [ [-0.11, 0.30, 0.40, 0.055], [0.0, 0.36, 0.36, 0.072], [0.12, 0.29, 0.40, 0.048] ];
  for (const [x, y, z, r] of spotSeed) {
    const d = addMesh(root, new THREE.SphereGeometry(r * (R / 0.44), 14, 10), lightMat, 0, 0, 0);
    const dir = new THREE.Vector3(x, y, z).normalize();
    d.position.copy(dir).multiplyScalar(R * 0.96);
    d.position.y += bodyY;
    d.scale.set(1, 1, 0.5);
    d.lookAt(d.position.clone().add(dir));
    spots.push(d);
  }
  // 头灯：按形态变化（圆顶 / 角 / 光环）
  let dome;
  if (sp === 'solara' || sp === 'mirus') {
    // 光环
    dome = addMesh(root, new THREE.TorusGeometry(R * 0.55, 0.03, 8, 28), lightMat, 0, bodyY + R * 1.05, 0);
    dome.rotation.x = Math.PI / 2;
  } else if (sp === 'glint' || sp === 'noctis' || sp === 'voidmaw') {
    // 尖角
    dome = addMesh(root, new THREE.ConeGeometry(R * 0.16, R * 0.5, 10), lightMat, 0, bodyY + R * 1.05, 0.02);
  } else {
    dome = addMesh(root, new THREE.CapsuleGeometry(R * 0.1, R * 0.12, 6, 12), lightMat, 0, bodyY + R * 1.0, 0.05);
    dome.rotation.x = 0.4;
  }

  // 双眼 + 高光 + 腮红
  const eyes = [];
  for (const s of [-1, 1]) {
    const ex = sh.eyes[0] * (R / 0.44), ey = sh.eyes[1] * (R / 0.44);
    const e = addMesh(root, new THREE.SphereGeometry(0.075 * (R / 0.44), 16, 12), eyeMat, s * ex, bodyY + (ey - 0.52) * (R / 0.44), R * 0.9);
    e.scale.set(1, 1.18, 0.55); eyes.push(e);
    addMesh(root, new THREE.SphereGeometry(0.024 * (R / 0.44), 8, 8), lightMat, s * (ex - 0.02), bodyY + (ey - 0.48) * (R / 0.44), R * 1.03);
    const ch = addMesh(root, new THREE.SphereGeometry(0.04 * (R / 0.44), 10, 8), cheekMat, s * 0.29 * (R / 0.44), bodyY + (0.5 - 0.52) * (R / 0.44), R * 0.75);
    ch.scale.set(1, 0.7, 0.5);
  }
  // 嘴：暗系更宽更凶，光系圆润
  const mouth = addMesh(root, new THREE.SphereGeometry(0.045 * (R / 0.43), 12, 8), eyeMat, 0, bodyY - 0.07 * (R / 0.44), R * 0.95);
  mouth.scale.set(light ? 1.3 : 1.6, light ? 0.45 : 0.7, 0.4);

  // —— 耳朵/触角：8 种形态 ——
  const ears = [];
  for (const s of [-1, 1]) {
    let ear;
    if (sh.ears === 'leaf') {
      ear = addMesh(root, new THREE.ConeGeometry(R * 0.25, R * 0.68, 16), bodyMat, s * R * 0.64, bodyY + R * 0.95, 0.06);
      ear.rotation.z = -s * 0.55; ear.rotation.x = -0.12;
    } else if (sh.ears === 'point') {
      ear = addMesh(root, new THREE.ConeGeometry(R * 0.2, R * 0.75, 8), bodyMat, s * R * 0.6, bodyY + R * 0.9, 0.02);
      ear.rotation.z = -s * 0.3;
    } else if (sh.ears === 'antenna') {
      ear = addMesh(root, new THREE.CylinderGeometry(R * 0.05, R * 0.04, R * 0.9, 6), bodyMat, s * R * 0.42, bodyY + R * 1.1, 0);
      ear.rotation.z = -s * 0.35;
      addMesh(ear, new THREE.SphereGeometry(R * 0.09, 10, 8), lightMat, 0, R * 0.45, 0);
    } else if (sh.ears === 'crystal') {
      ear = addMesh(root, new THREE.OctahedronGeometry(R * 0.2, 0), lightMat, s * R * 0.55, bodyY + R * 0.95, 0.02);
      ear.scale.set(0.7, 1.8, 0.5); ear.rotation.z = -s * 0.45;
    } else if (sh.ears === 'horn') {
      ear = addMesh(root, new THREE.ConeGeometry(R * 0.12, R * 0.7, 8), bodyMat, s * R * 0.42, bodyY + R * 1.05, -0.05);
      ear.rotation.z = -s * 0.5; ear.rotation.x = -0.25;
    } else { // halo（圣灵：两侧光羽）
      ear = addMesh(root, new THREE.ConeGeometry(R * 0.13, R * 0.6, 8), lightMat, s * R * 0.6, bodyY + R * 0.85, 0);
      ear.rotation.z = -s * 0.9;
    }
    ears.push(ear);
    if (sp === 'lumi' || sp === 'umbry') addMesh(root, new THREE.SphereGeometry(0.035 * (R / 0.44), 10, 8), lightMat, s * 0.36 * (R / 0.44), bodyY + 0.56 * (R / 0.44), 0.04);
  }

  // —— 短手短脚（犬类/圣灵有爪，其它圆手） ——
  for (const s of [-1, 1]) {
    const arm = addMesh(root, new THREE.CapsuleGeometry(R * 0.19, R * 0.22, 4, 12), bodyMat, s * R * 1.02, bodyY - 0.06 * (R / 0.44), R * 0.26);
    arm.rotation.z = s * 0.85;
    const foot = addMesh(root, new THREE.SphereGeometry(R * 0.25, 14, 10), bodyMat, s * R * 0.5, 0.16 * (R / 0.44), R * 0.32);
    foot.scale.set(1, 0.7, 1.2);
  }

  // —— 尾巴：按种族变化 ——
  let tail = null;
  if (sh.tail === 'bulb') {
    tail = addMesh(root, new THREE.ConeGeometry(0.07, 0.26, 12), bodyMat, 0, bodyY - 0.12, -R * 1.0);
    tail.rotation.x = 1.15;
    addMesh(root, new THREE.SphereGeometry(0.065, 14, 10), glowMat(0xffe98a, 2.8), 0, bodyY - 0.02, -R * 1.3);
  } else if (sh.tail === 'blade') {
    tail = addMesh(root, new THREE.ConeGeometry(0.08, 0.5, 6), bodyMat, 0, bodyY + 0.1, -R * 1.05);
    tail.rotation.x = 0.9;
    addMesh(tail, new THREE.ConeGeometry(0.05, 0.2, 6), lightMat, 0, 0.3, 0);
  } else if (sh.tail === 'shard') {
    tail = addMesh(root, new THREE.OctahedronGeometry(0.1, 0), lightMat, 0, bodyY, -R * 1.1);
    tail.scale.set(0.8, 2.0, 0.8);
  } else if (sh.tail === 'spike') {
    tail = addMesh(root, new THREE.ConeGeometry(0.1, 0.55, 5), bodyMat, 0, bodyY + 0.05, -R * 1.05);
    tail.rotation.x = 1.0;
    addMesh(tail, new THREE.ConeGeometry(0.05, 0.2, 5), lightMat, 0, 0.3, 0);
  } else if (sh.tail === 'feather') {
    tail = addMesh(root, new THREE.ConeGeometry(0.09, 0.6, 6), lightMat, 0, bodyY + 0.1, -R * 1.05);
    tail.rotation.x = 0.8; tail.scale.set(1, 1, 0.4);
  } else { // wisp 飘尾
    tail = addMesh(root, new THREE.ConeGeometry(0.08, 0.4, 8), bodyMat, 0, bodyY - 0.05, -R * 1.05);
    tail.rotation.x = 1.15;
    addMesh(root, new THREE.SphereGeometry(0.05, 10, 8), lightMat, 0, bodyY + 0.12, -R * 1.35);
  }

  // —— 翅膀（影蛾/渊夜兽/辉耀圣灵）：半透明发光薄翼 ——
  if (sh.wing) {
    const wingMat = mat(p.light, { rough: 0.4, metal: 0.1, emissive: p.light, ei: 1.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const w = addMesh(root, new THREE.CircleGeometry(R * 0.72, 3), wingMat, s * R * 1.15, bodyY + R * 0.35, -R * 0.45);
      w.rotation.y = s * (Math.PI / 2 - 0.25); w.scale.set(1, 0.62, 1);
      w.userData.wing = true;
    }
  }
  // —— 背鳍（尘镜灵/虚渊巨口）：一排发光晶刺 ——
  if (sh.fin) {
    for (let i = 0; i < 4; i++) {
      const f = addMesh(root, new THREE.ConeGeometry(R * 0.14, R * 0.5, 5), light ? lightMat : bodyMat, 0, bodyY + R * (0.9 - i * 0.12), -R * (0.1 + i * 0.22));
      f.rotation.x = -0.3;
    }
  }

  // —— 微光萤专属（萤火虫特征）：一对发光触角、两片小光翼、发光尾灯 ——
  if (sp === 'lumi') {
    const fire = glowMat(0xffe27a, 3.0);
    for (const s of [-1, 1]) {
      const ant = addMesh(root, new THREE.CylinderGeometry(0.018, 0.014, 0.34, 6), bodyMat, s * 0.2, bodyY + R * 1.28, 0.08);
      ant.rotation.z = -s * 0.32; ant.rotation.x = -0.2;
      addMesh(ant, new THREE.SphereGeometry(0.06, 12, 10), fire, 0, 0.2, 0);
    }
    const wingMat2 = mat(0xfff0b8, { rough: 0.4, metal: 0.05, emissive: 0xffd670, ei: 1.5, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const w = addMesh(root, new THREE.CircleGeometry(R * 0.55, 4), wingMat2, s * R * 1.0, bodyY + R * 0.5, -R * 0.4);
      w.rotation.y = s * (Math.PI / 2 - 0.35); w.scale.set(1, 0.6, 1);
    }
    // 腹部发光节（三点）
    for (let i = 0; i < 3; i++) {
      const seg = addMesh(root, new THREE.SphereGeometry(0.055, 12, 10), fire, 0, bodyY - R * 0.42 + i * 0.02, -R * (0.86 - i * 0.2));
      seg.scale.set(1.1 - i * 0.2, 0.8, 0.7);
    }
  }

  // —— 点光（照亮地面光色） ——
  const glow = new THREE.PointLight(light ? 0xffc670 : 0x8f6fff, 1.3, 4.5, 2);
  glow.position.set(0, 0.25, 0.3); root.add(glow);

  // —— 进化形态：星冠光环（保留旧行为） ——
  if (evolved) {
    const haloMat = glowMat(p.light, 2.2, { transparent: true, opacity: 0.85 });
    const halo = addMesh(root, new THREE.TorusGeometry(R * 0.78, 0.022, 8, 30), haloMat, 0, bodyY + R * 1.35, 0);
    halo.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      const ray = addMesh(root, new THREE.ConeGeometry(R * 0.05, R * 0.28, 4), haloMat, Math.cos(a) * R * 0.78, bodyY + R * 1.35, Math.sin(a) * R * 0.78);
      ray.rotation.z = -Math.cos(a) * 0.9; ray.rotation.x = Math.sin(a) * 0.9;
    }
    // 皇冠小尖
    for (let i = 0; i < 3; i++) {
      const cr = addMesh(root, new THREE.ConeGeometry(R * 0.1, R * 0.24, 4), haloMat, (i - 1) * R * 0.26, bodyY + R * 1.24, R * 0.12);
    }
  }

  root.userData.parts = { body, ears, eyes, spots, tail, glow, dome, mouth };
  root.userData.species = sp;
  root.userData.evolved = evolved;
  return root;
}

/* ================================================================
 * 三、建模：3D 地图（可行走的地下城区域）
 * ================================================================ */
// 布局：矩形中央广场（x -7.2..7.2, z -5.2..5.2）+ 北侧凹室（传送门，门洞 x ±1.5, z -5.2）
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

  // —— 地面：主广场 + 门槛 ——
  const floor = addMesh(root, new THREE.BoxGeometry(14.4, 0.3, 10.4), stoneDark, 0, -0.15, 0);
  floor.receiveShadow = true;
  const floorTex = makeFloorTexture(key, theme);
  if (floorTex) {
    const fm = new THREE.MeshStandardMaterial({ map: floorTex, color: 0xffffff, roughness: 0.86, metalness: 0.16 });
    const top = addMesh(root, new THREE.PlaneGeometry(14.4, 10.4), fm, 0, 0.001, 0);
    top.rotation.x = -Math.PI / 2;
    top.castShadow = false;
  }
  // 中央广场镶边（发光细线，循着地砖分区）
  const trimMat = glowMat(theme.accent2, 0.22);
  for (const z of [-4.6, 4.6]) addMesh(root, new THREE.BoxGeometry(14.4, 0.02, 0.035), trimMat, 0, 0.012, z);
  for (const x of [-6.9, 6.9]) addMesh(root, new THREE.BoxGeometry(0.035, 0.02, 10.4), trimMat, x, 0.012, 0);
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
  wallBlock(0, 5.21, 14.6, WALL_T);          // 南墙
  wallBlock(-7.21, 0, WALL_T, 10.4);         // 西墙
  wallBlock(7.21, 0, WALL_T, 10.4);          // 东墙
  wallBlock(-4.35, -5.21, 5.7, WALL_T);      // 北墙左段（x -7.2..-1.5）
  wallBlock(4.35, -5.21, 5.7, WALL_T);       // 北墙右段（x 1.5..7.2）
  // 北墙门洞两侧的方柱 + 门楣
  for (const s of [-1, 1]) {
    addMesh(root, new THREE.BoxGeometry(0.5, 2.5, 0.62), metal, s * 1.72, 1.25, -5.2);
    addMesh(root, new THREE.BoxGeometry(0.58, 0.12, 0.7), neon, s * 1.72, 2.52, -5.2);
  }
  addMesh(root, new THREE.BoxGeometry(3.9, 0.34, 0.5), metalDark, 0, 2.78, -5.2);
  addMesh(root, new THREE.BoxGeometry(3.4, 0.05, 0.52), neon2, 0, 2.61, -5.2);

  // 墙面装饰：规律分布的壁灯（小发光块 + 灯带）
  for (const x of [-5.2, -2.6, 2.6, 5.2]) {
    addMesh(root, new THREE.BoxGeometry(0.5, 0.28, 0.08), metalDark, x, 1.05, 4.99);
    addMesh(root, new THREE.BoxGeometry(0.34, 0.12, 0.03), neon, x, 1.05, 4.94);
  }
  for (const z of [-3.4, -1.2, 1.2, 3.4]) {
    for (const s of [-1, 1]) {
      addMesh(root, new THREE.BoxGeometry(0.08, 0.28, 0.5), metalDark, s * 6.99, 1.05, z);
      addMesh(root, new THREE.BoxGeometry(0.03, 0.12, 0.34), neon, s * 6.94, 1.05, z);
    }
  }

  // —— 北侧凹室 + 传送门拱门 ——
  const gate = grp(root, 0, 0, -6.1);
  addMesh(gate, new THREE.TorusGeometry(1.3, 0.11, 10, 56, Math.PI), mat(0x2c2a3c, { rough: 0.44, metal: 0.78 }), 0, 0, 0);
  addMesh(gate, new THREE.TorusGeometry(1.15, 0.02, 6, 56, Math.PI), neon, 0, 0.02, 0.02);
  addMesh(gate, new THREE.BoxGeometry(0.4, 0.3, 0.5), metal, -1.3, 0.15, 0);
  addMesh(gate, new THREE.BoxGeometry(0.4, 0.3, 0.5), metal, 1.3, 0.15, 0);
  const portalMat = new THREE.MeshBasicMaterial({ color: theme.portal, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const portalDisc = addMesh(gate, new THREE.CircleGeometry(1.12, 44), portalMat, 0, 1.3, -0.06);
  const portalMat2 = new THREE.MeshBasicMaterial({ color: theme.portal, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
  const portalDisc2 = addMesh(gate, new THREE.RingGeometry(0.62, 1.06, 44), portalMat2, 0, 1.3, -0.04);
  const portalRing = addMesh(gate, new THREE.TorusGeometry(0.92, 0.012, 6, 56), glowMat(theme.portal, 1.5), 0, 1.3, 0.0);
  const portalRing2 = addMesh(gate, new THREE.TorusGeometry(0.46, 0.01, 6, 44), neon, 0, 1.3, 0.04);
  addMesh(gate, new THREE.SphereGeometry(0.09, 14, 12), glowMat(theme.portal, 2.2), 0, 2.46, 0.04);
  const gateLight = new THREE.PointLight(theme.portal, 0.9, 7, 2);
  gateLight.position.set(0, 1.5, 0.6); gate.add(gateLight);
  // 凹室地面暖光
  const alcovePlate = addMesh(root, new THREE.BoxGeometry(4.0, 0.04, 2.2), stoneDark, 0, -0.01, -6.1);

  // —— 中央装置：能量核心（地台上，可绕行） ——
  const corePlinth = grp(root, 0, 0, 1.0);
  addMesh(corePlinth, new THREE.CylinderGeometry(0.5, 0.58, 0.10, 24), metalDark, 0, 0.05, 0);
  const coreOrb = addMesh(corePlinth, new THREE.IcosahedronGeometry(0.22, 1), glowMat(theme.accent, 2.0), 0, 0.42, 0);
  const coreCage = addMesh(corePlinth, new THREE.TorusGeometry(0.33, 0.015, 6, 28), neon2, 0, 0.42, 0);
  coreCage.rotation.x = Math.PI / 2;
  const coreCage2 = addMesh(corePlinth, new THREE.TorusGeometry(0.33, 0.012, 6, 28), neon, 0, 0.42, 0);
  coreCage2.rotation.y = Math.PI / 2;
  const coreLight = new THREE.PointLight(theme.accent, 0.8, 5, 2);
  coreLight.position.set(0, 0.6, 0); corePlinth.add(coreLight);

  // —— 立柱：四角 + 两侧中点（带霓虹灯带和顶灯） ——
  const pillars = [];
  const pillarSpots = [[-5.6, 3.6], [5.6, 3.6], [-5.9, -2.6], [5.9, -2.6]];
  for (const [px, pz] of pillarSpots) {
    const p = grp(root, px, 0, pz);
    addMesh(p, new THREE.CylinderGeometry(0.34, 0.42, 0.3, 12), metalDark, 0, 0.15, 0);
    addMesh(p, new THREE.CylinderGeometry(0.24, 0.28, 2.6, 12), metal, 0, 1.6, 0);
    const band = addMesh(p, new THREE.TorusGeometry(0.28, 0.035, 8, 24), neon, 0, 0.95, 0);
    band.rotation.x = Math.PI / 2;
    addMesh(p, new THREE.TorusGeometry(0.27, 0.025, 8, 24), neon2, 0, 1.95, 0).rotation.x = Math.PI / 2;
    addMesh(p, new THREE.CylinderGeometry(0.34, 0.32, 0.14, 12), metalDark, 0, 2.97, 0);
    const lamp = addMesh(p, new THREE.SphereGeometry(0.14, 16, 12), glowMat(theme.accent, 1.5), 0, 3.14, 0);
    addMesh(p, new THREE.BoxGeometry(0.05, 1.8, 0.05), neon2, 0.26, 1.55, 0.02);
    const pl = new THREE.PointLight(theme.accent, 0.5, 5, 2);
    pl.position.set(0, 3.0, 0.2); p.add(pl);
    pillars.push({ g: p, lamp, pl, band });
  }

  // —— 悬浮广告牌（东/西墙上） ——
  const billboards = [];
  for (const s of [-1, 1]) {
    const b = grp(root, s * 6.95, 2.5, -1.0);
    b.rotation.y = s * -0.42;
    addMesh(b, new THREE.BoxGeometry(1.5, 0.95, 0.07), metalDark, 0, 0, 0);
    const face = addMesh(b, new THREE.BoxGeometry(1.32, 0.78, 0.02), screen, 0, 0, 0.05);
    for (let k = 0; k < 3; k++) addMesh(b, new THREE.BoxGeometry(0.62 - k * 0.14, 0.05, 0.01), glowMat(theme.accent, 1.5), -0.28 + k * 0.05, 0.22 - k * 0.2, 0.065);
    addMesh(b, new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), metal, 0, 1.0, -0.05);
    billboards.push({ g: b, face, baseY: 2.5 });
  }

  // —— 管线：贴墙走线 + 地面接箍 ——
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 7.0, 0.25, 4.6),
      new THREE.Vector3(s * 7.0, 0.25, 2.6),
      new THREE.Vector3(s * 6.6, 0.25, 1.6),
      new THREE.Vector3(s * 6.4, 0.55, 0.4),
      new THREE.Vector3(s * 6.2, 0.8, -1.6),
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
  const crystalSpots = [[-4.4, 2.5, 1.2, 0.22], [4.6, 2.8, 0.4, 0.2], [-2.4, 3.0, -2.6, 0.16], [2.8, 3.2, -2.8, 0.18], [0.2, 3.3, 2.2, 0.18], [-3.6, 2.2, -0.6, 0.13]];
  for (const [x, y, z, r] of crystalSpots) {
    const c = addMesh(root, new THREE.OctahedronGeometry(r, 0), crystal, x, y, z);
    c.scale.set(1, 1.75, 1);
    c.rotation.set(0.3, 0.5, 0.2);
    crystals.push({ m: c, baseY: y, baseRot: c.rotation.clone(), r });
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
  const liquid = addMesh(tank, new THREE.CylinderGeometry(0.23, 0.23, 0.8, 18), glowMat(theme.accent2, 1.0, { transparent: true, opacity: 0.55 }), 0, 0.75, 0);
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

  // —— 三区环境差异化：B-02 冷却管道 + 蒸汽；B-03 裂隙浮石；B-01 暖灯招牌 ——
  if (key === 'B-02') {
    // 一面冷却主管：粗管 + 阀门 + 冷凝滴
    const pipeRoot = grp(root, -6.2, 0, 0.6);
    addMesh(pipeRoot, new THREE.CylinderGeometry(0.2, 0.2, 3.2, 14), mat(0x4a6a80, { rough: 0.32, metal: 0.85 }), 0, 1.6, 0);
    pipeRoot.rotation.x = Math.PI / 2; pipeRoot.position.y = 0.9;
    for (const zz of [-1.1, 0, 1.1]) addMesh(pipeRoot, new THREE.TorusGeometry(0.24, 0.03, 6, 18), neon, 0, 1.6, zz).rotation.x = Math.PI / 2;
    props.push(pipeRoot);
    // 蒸汽：几块柔光半透明球缓缓上升
    const steamMat = mat(0xcfe8f5, { rough: 0.5, metal: 0.0, emissive: 0x9fd3dc, ei: 0.6, transparent: true, opacity: 0.22 });
    for (let i = 0; i < 3; i++) {
      const st = addMesh(root, new THREE.SphereGeometry(0.26 + i * 0.06, 12, 10), steamMat, -5.9 + i * 0.2, 1.2 + i * 0.35, 4.1 - i * 0.12);
      props.push(st);
    }
  } else if (key === 'B-03') {
    // 裂隙浮石：几块悬浮的暗紫石块，呼吸般上下浮动
    const rockMat = mat(0x3a2e5e, { rough: 0.8, metal: 0.2, emissive: 0x2a1e48, ei: 0.6 });
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.4, rr = 3.4 + (i % 2) * 1.2;
      const rock = addMesh(root, new THREE.IcosahedronGeometry(0.3 + (i % 3) * 0.12, 0), rockMat, Math.cos(a) * rr, 1.5 + (i % 3) * 0.7, Math.sin(a) * rr * 0.8 - 1.5);
      rock.rotation.set(i * 0.7, i * 1.1, i * 0.3);
      rock.userData.floatRock = true;
      props.push(rock);
      addMesh(root, new THREE.TorusGeometry(0.42 + (i % 2) * 0.12, 0.016, 6, 22), glowMat(theme.accent, 1.6), 0, 0, 0).position.copy(rock.position).setY(rock.position.y - 0.55);
    }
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

  root.userData.parts = { gate, portalDisc, portalDisc2, portalRing, portalRing2, gateLight, coreOrb, coreCage, coreCage2, coreLight, pillars, billboards, crystals, props, liquid, stars, neon, neon2, crystalMat: crystal, screen, portalMat, portalMat2, loop, loop2 };
  root.userData.walls = walls;

  // —— 可收集物「光尘结晶 / 补给箱」：地图上 3 处发光物件，靠近自动拾取 ——
  const pickups = [];
  const PICKUP_SPOTS = [
    { id: key + '-a', x: -3.2, z: 2.4, type: 'crystal', label: '光尘结晶', icon: '✦', tint: theme.accent },
    { id: key + '-b', x: 3.4, z: -2.0, type: 'bait', label: '属性诱饵补给', icon: '◈', tint: theme.accent2 },
    { id: key + '-c', x: 0.0, z: -3.4, type: 'crystal', label: '光尘结晶', icon: '✦', tint: theme.portal },
  ];
  for (const spot of PICKUP_SPOTS) {
    const g = grp(root, spot.x, 0, spot.z);
    const gm = glowMat(spot.tint, 2.2);
    let core;
    if (spot.type === 'bait') {
      // 补给箱：小方箱 + 发光带
      core = addMesh(g, new THREE.BoxGeometry(0.42, 0.42, 0.42), mat(0x3a3022, { rough: 0.45, metal: 0.6 }), 0, 0.62, 0);
      addMesh(g, new THREE.BoxGeometry(0.46, 0.08, 0.46), gm, 0, 0.62, 0);
      addMesh(g, new THREE.BoxGeometry(0.08, 0.46, 0.46), gm, 0, 0.62, 0);
      addMesh(g, new THREE.TorusGeometry(0.34, 0.025, 6, 20), gm, 0, 0.62, 0).rotation.x = Math.PI / 2;
    } else {
      // 光尘结晶：旋转八面体 + 光环
      core = addMesh(g, new THREE.OctahedronGeometry(0.26, 0), gm, 0, 0.78, 0);
      core.scale.set(1, 1.5, 1);
      const ring = addMesh(g, new THREE.TorusGeometry(0.36, 0.022, 6, 24), glowMat(spot.tint, 1.8), 0, 0.78, 0);
      ring.rotation.x = Math.PI / 2;
    }
    // 地面标识环 + 点光
    const baseRing = addMesh(g, new THREE.RingGeometry(0.34, 0.42, 24), glowMat(spot.tint, 1.2, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), 0, 0.02, 0);
    baseRing.rotation.x = -Math.PI / 2;
    const light = new THREE.PointLight(spot.tint, 0.9, 3.6, 2);
    light.position.set(0, 0.8, 0);
    g.add(light);
    const ring = g.children.find((c) => c.geometry && c.geometry.type === 'TorusGeometry');
    g.userData.pickupId = spot.id;
    pickups.push({ id: spot.id, type: spot.type, label: spot.label, icon: spot.icon, g, core, ring, baseRing, light, baseY: 0.62, phase: Math.random() * 6.28, taken: false });
  }
  root.userData.pickups = pickups;

  // —— 事件点：NPC 训练师（发光人形立牌）/ 石碑（发光碑体） ——
  const eventPoints = [];
  // 与 game.js ZONES[i].events 的坐标/名称一一对应（每区 2 个事件点）
  const EV_MAP = {
    'B-01': { npc: { x: 4.6, z: 2.6, label: '流浪训练师 · 阿澈' }, stele: { x: -5.4, z: -2.6, label: '锈蚀石碑' } },
    'B-02': { npc: { x: -4.8, z: 2.8, label: '管线工程师 · 洛' }, stele: { x: 5.0, z: -2.8, label: '冷却石碑' } },
    'B-03': { npc: { x: -4.4, z: -2.9, label: '渊行者 · 岚' }, stele: { x: 4.6, z: 2.9, label: '裂隙石碑' } }
  };
  const spotsFor = EV_MAP[key] || EV_MAP['B-01'];
  const EVENT_SPOTS = [
    { id: key + '-npc', type: 'npc', x: spotsFor.npc.x, z: spotsFor.npc.z, label: spotsFor.npc.label },
    { id: key + '-stele', type: 'stele', x: spotsFor.stele.x, z: spotsFor.stele.z, label: spotsFor.stele.label }
  ];
  for (const spot of EVENT_SPOTS) {
    const g = grp(root, spot.x, 0, spot.z);
    const tint = THEMES[key]?.accent ?? 0xe3b76a;
    const em = glowMat(tint, 1.6);
    if (spot.type === 'npc') {
      // NPC 训练师：人身（双腿、躯干披风、头、肩灯）+ 头顶浮动光晶
      const skinM = mat(0xd8a98a, { rough: 0.7 });
      const clothM = mat(0x2a2434, { rough: 0.75, metal: 0.1 });
      const cloakM = mat(0x3a2c1c, { rough: 0.8 });
      addMesh(g, new THREE.BoxGeometry(0.12, 0.55, 0.14), clothM, -0.11, 0.28, 0);
      addMesh(g, new THREE.BoxGeometry(0.12, 0.55, 0.14), clothM, 0.11, 0.28, 0);
      addMesh(g, new THREE.BoxGeometry(0.42, 0.55, 0.26), cloakM, 0, 0.85, 0);
      addMesh(g, new THREE.BoxGeometry(0.44, 0.07, 0.28), em, 0, 0.62, 0);
      addMesh(g, new THREE.SphereGeometry(0.17, 16, 12), skinM, 0, 1.3, 0);
      addMesh(g, new THREE.SphereGeometry(0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0x111214, { rough: 0.8 }), 0, 1.34, 0);
      addMesh(g, new THREE.BoxGeometry(0.16, 0.3, 0.16), clothM, -0.3, 0.88, 0);
      addMesh(g, new THREE.BoxGeometry(0.16, 0.3, 0.16), clothM, 0.3, 0.88, 0);
      // 灯杖（肩侧斜举）+ 头顶感叹
      const rod = addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), mat(0x8a7a5a, { rough: 0.5, metal: 0.5 }), 0.36, 1.05, 0.04);
      rod.rotation.z = -0.12;
      addMesh(g, new THREE.SphereGeometry(0.07, 10, 8), em, 0.2, 1.72, 0.04);
      const mark = addMesh(g, new THREE.OctahedronGeometry(0.13, 0), em, 0, 2.15, 0);
      mark.userData.float = true;
    } else {
      // 石碑：碑座 + 碑身 + 符纹 + 顶部光球
      addMesh(g, new THREE.BoxGeometry(0.95, 0.16, 0.6), mat(0x241f1a, { rough: 0.8 }), 0, 0.08, 0);
      addMesh(g, new THREE.BoxGeometry(0.62, 1.35, 0.26), mat(0x3a332a, { rough: 0.75, metal: 0.1 }), 0, 0.82, 0);
      addMesh(g, new THREE.BoxGeometry(0.4, 0.86, 0.29), em, 0, 0.85, 0);
      addMesh(g, new THREE.BoxGeometry(0.74, 0.1, 0.34), mat(0x241f1a, { rough: 0.8 }), 0, 1.52, 0);
      const orb = addMesh(g, new THREE.SphereGeometry(0.11, 14, 10), em, 0, 1.78, 0);
      orb.userData.float = true;
    }
    const baseRing = addMesh(g, new THREE.RingGeometry(0.42, 0.52, 28), glowMat(tint, 1.0, { transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, 0.025, 0);
    baseRing.rotation.x = -Math.PI / 2;
    const light = new THREE.PointLight(tint, 0.8, 4.2, 2);
    light.position.set(0, 1.3, 0);
    g.add(light);
    g.userData.eventId = spot.id;
    eventPoints.push({ id: spot.id, type: spot.type, label: spot.label, g, baseRing, light, phase: Math.random() * 6.28, done: false });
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

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  renderer.shadowMap.enabled = true;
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
  scene.fog = new THREE.Fog(0x0e0c14, 14, 34);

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
  const orbit = { az: 0, target: new THREE.Vector3(0, 1.05, 2.6), zoom: 1, baseDist: 9.6 };
  function applyCamera() {
    const dist = orbit.baseDist * (orbit.zoom || 1);
    const pitch = 0.84; // 约 48° 俯视：拉近后角色与细节都在画面里
    camera.position.set(
      orbit.target.x + Math.sin(orbit.az) * Math.cos(pitch) * dist,
      orbit.target.y + Math.sin(pitch) * dist,
      orbit.target.z + Math.cos(orbit.az) * Math.cos(pitch) * dist
    );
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
  key.shadow.camera.left = -16; key.shadow.camera.right = 16;
  key.shadow.camera.top = 12; key.shadow.camera.bottom = -12;
  key.shadow.camera.near = 1; key.shadow.camera.far = 46;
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
  function createPet(speciesId, evolved) {
    if (pet) { world.remove(pet); disposeObject(pet); }
    pet = buildMonster(speciesId || 'lumi', { evolved: !!evolved });
    pet.scale.setScalar(1.0);
    world.add(pet);
    petSpecies = speciesId || 'lumi';
    petEvolved = !!evolved;
  }
  // 销毁旧模型：释放几何体，并把属于它的材质一起释放（材质有缓存复用，按 dispose 安全处理）
  function disposeObject(obj) {
    obj.traverse((o) => {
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
    const evo = !!act.evo;
    const sig = (act.uid || '') + '|' + sp + '|' + (evo ? 1 : 0);
    if (sig !== petSig) { petSig = sig; petForced = null; } // 出战兽或进化状态变了：解除强制并自动跟随
    if (petForced) return;
    if (sp !== petSpecies || evo !== petEvolved) createPet(sp, evo);
  }
  syncPet();

  /* ---------------- 玩家：可行走的地图角色 ---------------- */
  const PLAYER_R = 0.42;                        // 角色碰撞半径
  const BOUNDS = { x0: -7.0 + PLAYER_R, x1: 7.0 - PLAYER_R, z0: -5.0 + PLAYER_R, z1: 5.0 - PLAYER_R };
  const DOOR = { x0: -1.25, x1: 1.25, z0: -7.2 };   // 北侧门洞 + 凹室
  const SOLIDS = [                              // 圆形障碍（立柱 / 核心 / 冷却罐 / 招牌柱 / 晶簇 / 通风口）
    { x: -5.6, z: 3.6, r: 0.62 }, { x: 5.6, z: 3.6, r: 0.62 }, { x: -5.9, z: -2.6, r: 0.62 }, { x: 5.9, z: -2.6, r: 0.62 },
    { x: 0, z: 1.0, r: 0.78 },
    { x: -5.9, z: 4.3, r: 0.62 },
    { x: 5.9, z: 4.4, r: 0.5 },
    { x: 5.4, z: -4.1, r: 0.62 },
    { x: -5.4, z: -3.9, r: 0.62 },
  ];
  function inAlcove(x) { return x > DOOR.x0 && x < DOOR.x1; }
  function walkable(x, z) {
    if (z <= DOOR.z0) {
      // 凹室（只允许门洞宽度范围内）
      return x > DOOR.x0 + PLAYER_R * 0.3 && x < DOOR.x1 - PLAYER_R * 0.3 && z > DOOR.z0 && z < -4.6;
    }
    if (x < BOUNDS.x0 || x > BOUNDS.x1 || z > BOUNDS.z1) return false;
    // 北墙：除门洞外 z 不得低于 -5.0 + r
    if (z < BOUNDS.z0 && !inAlcove(x)) return false;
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
    const spawn = { 'B-01': [0, 3.0, Math.PI], 'B-02': [-3.4, 2.6, Math.PI * 0.5], 'B-03': [0, 3.2, Math.PI] }[key] || [0, 3.0, Math.PI];
    teleportPlayer(spawn[0], spawn[1], spawn[2]);
  }

  // —— 光尘粒子群（环绕场景缓慢上浮）——
  const DUST = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(DUST * 3);
  const dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 14.5;
    dpos[i * 3 + 1] = Math.random() * 5.2 + 0.1;
    dpos[i * 3 + 2] = (Math.random() - 0.5) * 11.5;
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
  function updateActors(dt) {
    // 训练师朝向：有目标时面向目标；否则保持
    const moving = !!player.moveGoal;
    trainer.position.set(player.x, 0.0, player.z);
    trainer.rotation.y = player.yaw;
    // 同伴怪兽：在角色左后方半个身位跟随
    const back = new THREE.Vector3(-0.62, 0, -0.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
    pet.position.set(player.x + back.x, 0.42 + Math.sin(elapsed * 1.55) * 0.05, player.z + back.z);
    pet.rotation.y = player.yaw + 0.25 + Math.sin(elapsed * 0.7) * 0.06;
    // 角色脚下的光环
    heroLight.position.set(player.x, 1.6, player.z);
    // 相机跟随（平滑）
    const k = 1 - Math.pow(0.0001, dt);
    camFollow.x += (player.x - camFollow.x) * k;
    camFollow.z += (player.z - camFollow.z) * k;
    orbit.target.set(camFollow.x, 0.95, camFollow.z);
    applyCamera();
  }

  function tick() {
    raf = requestAnimationFrame(tick);
    if (document.hidden) return;
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;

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
        // 相对相机朝向：把输入旋转到世界方向（相机在 +z 看 -z，az 为环绕角）
        const len = Math.hypot(mx, mz) || 1;
        const nx = mx / len, nz = mz / len;
        const ca = Math.cos(orbit.az), sa = Math.sin(orbit.az);
        const wx = nx * ca - nz * sa, wz = nx * sa + nz * ca;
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

    // —— 角色：行走 / 待机 / 反应 ——
    const tr = trainer.userData.parts;
    if (player.walking) {
      player.walkPhase += dt * 9.5;
      const sw = Math.sin(player.walkPhase);
      tr.legL.rotation.x = sw * 0.55;
      tr.legR.rotation.x = -sw * 0.55;
      trainer.position.y = Math.abs(Math.sin(player.walkPhase)) * 0.07;
      tr.capeG.rotation.x = -0.28 - Math.sin(player.walkPhase * 2) * 0.06;
      tr.capeG.rotation.y = Math.sin(player.walkPhase) * 0.08;
    } else {
      player.walkPhase *= 0.85;
      tr.legL.rotation.x *= 0.82;
      tr.legR.rotation.x *= 0.82;
      trainer.position.y = 0.0 + Math.sin(elapsed * 1.7) * 0.018;
      const breeze = Math.sin(elapsed * 1.3) * 0.04;
      tr.capeG.rotation.y = breeze; tr.capeInner.rotation.y = breeze * 0.7;
      tr.capeG.rotation.x = 0;
    }
    if (react.t > 0) {
      react.t = Math.max(0, react.t - dt);
      const p = 1 - react.t / react.dur;
      const env = Math.sin(p * Math.PI);
      if (react.kind === 'strike') {
        trainer.rotation.y = player.yaw + env * 0.5;
        trainer.position.x = player.x + 0.0;
        tr.staff.rotation.x = -0.14 - env * 0.9;
      } else if (react.kind === 'hurt') {
        trainer.rotation.z = env * 0.16;
        trainer.position.x = player.x - Math.sin(player.yaw) * -env * 0.22;
      } else if (react.kind === 'cheer') {
        trainer.position.y += Math.abs(Math.sin(p * Math.PI * 2)) * 0.28 * (1 - p * 0.3);
        tr.staff.rotation.z = -0.52 + env * 0.9;
        tr.staff.position.y = 1.0 + env * 0.25;
      }
      if (react.t === 0) {
        trainer.rotation.set(0, player.yaw, 0);
        tr.staff.rotation.set(-0.14, 0, -0.52);
        tr.staff.position.set(0.36, 1.0, 0.1);
      }
    }
    // 角色细节：头微转、核心脉冲、杖珠呼吸、眼睛闪烁
    tr.head.rotation.y = Math.sin(elapsed * 0.6) * 0.12;
    tr.head.rotation.x = Math.sin(elapsed * 0.8) * 0.03;
    const pulse = 1 + Math.sin(elapsed * 2.2) * 0.1;
    tr.core.scale.setScalar(pulse);
    tr.coreHalo.scale.setScalar(1 + (pulse - 1) * 1.6);
    tr.coreHalo.rotation.z = elapsed * 0.5;
    tr.orb.scale.setScalar(1 + Math.sin(elapsed * 2.6 + 1) * 0.08);
    tr.orbRing.rotation.z = elapsed * 0.9;
    tr.staffLight.intensity = 0.8 + Math.sin(elapsed * 2.6) * 0.25;
    const blink = Math.sin(elapsed * 1.9) > 0.965 ? 0.25 : 1;
    tr.eyeL.scale.y = blink; tr.eyeR.scale.y = blink;
    updateActors(dt);

    // —— 同伴怪兽：跟随当前出战怪兽（换兽/捕获/进化时同步模型）——
    syncPet();
    // —— 同伴怪兽：眨眼 / 额斑闪烁 / 耳朵抖动 ——
    const mp = pet.userData.parts;
    pet.rotation.z = Math.sin(elapsed * 0.9) * 0.03;
    const mblink = Math.sin(elapsed * 1.4 + 0.6) > 0.97 ? 0.2 : 1;
    for (const e of mp.eyes) e.scale.y = 1.18 * mblink;
    for (let i = 0; i < mp.spots.length; i++) mp.spots[i].scale.setScalar(1 + Math.sin(elapsed * 3 + i) * 0.12);
    for (let i = 0; i < mp.ears.length; i++) mp.ears[i].rotation.z = (i === 0 ? 1 : -1) * (0.55 + Math.sin(elapsed * 2.2 + i) * 0.05);
    mp.glow.intensity = 1.15 + Math.sin(elapsed * 2.4) * 0.3;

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
      bb.g.position.y = bb.baseY + Math.sin(elapsed * 0.9 + i * 2.1) * 0.08;
    }
    for (let i = 0; i < P.crystals.length; i++) {
      const cr = P.crystals[i];
      cr.m.position.y = cr.baseY + Math.sin(elapsed * 1.1 + i * 1.3) * 0.14;
      cr.m.rotation.y += dt * (0.25 + i * 0.05);
      cr.m.rotation.x = cr.baseRot.x + Math.sin(elapsed * 0.8 + i) * 0.15;
    }
    // —— 环境差异化道具动画：B-03 浮石上下浮动 / B-02 蒸汽缓慢上升 ——
    for (let i = 0; i < P.props.length; i++) {
      const pr = P.props[i];
      if (pr.userData && pr.userData.floatRock) {
        pr.position.y = pr.userData.floatRock.baseY + Math.sin(elapsed * 0.8 + pr.userData.floatRock.phase) * 0.22;
        pr.rotation.y += dt * 0.25;
      } else if (pr.geometry && pr.geometry.type === 'SphereGeometry' && pr.material && pr.material.transparent) {
        // B-02 蒸汽球：缓慢上升并淡出回到底部
        const t = (elapsed * 0.18 + i * 0.37) % 1;
        pr.position.y = 1.0 + t * 2.2;
        pr.material.opacity = 0.28 * Math.sin(t * Math.PI);
      }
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
        if (evp.baseRing) { evp.baseRing.scale.setScalar(pulse * (done ? 0.7 : 1)); evp.baseRing.visible = !done; }
        const children = evp.g.children;
        for (const c of children) if (c.userData && c.userData.float) { c.position.y = (evp.type === 'npc' ? 2.05 : 1.78) + Math.sin(elapsed * 2.0 + evp.phase) * 0.08; c.rotation.y = elapsed * 1.2; }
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
        pk.g.rotation.y = elapsed * 0.9 + pk.phase;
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
    P.liquid.material.opacity = 0.5 + Math.sin(elapsed * 1.6) * 0.12;
    P.stars.rotation.y = elapsed * 0.004;

    // —— 光尘：整体缓慢旋转 + 逐点上浮（循环，包住整张地图）——
    dust.rotation.y = elapsed * 0.02;
    {
      const pos = dustGeo.attributes.position.array;
      for (let i = 0; i < DUST; i++) {
        const y = pos[i * 3 + 1] + dt * (0.12 + dseed[i] * 0.25);
        pos[i * 3 + 1] = y > 5.2 ? 0.12 : y;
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
      orbit.zoom = clamp((orbit.zoom || 1) * (ev.deltaY > 0 ? 1.08 : 0.93), 0.55, 1.45);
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
    renderer, scene, camera, mapSets, trainer, pet, player,
    setTheme(key) { setTheme(key); pulseZoneFlash(); },
    setBattle(b) { activeBattle = !!(b && b.active); if (activeBattle) { player.moveGoal = null; marker.visible = false; } },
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
      ep[i * 3] = (rnd() - 0.5) * 15;
      ep[i * 3 + 1] = rnd() * 4.5;
      ep[i * 3 + 2] = (rnd() - 0.5) * 12;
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
    for (let i = 0; i < 5; i++) {
      const m = new THREE.MeshBasicMaterial({
        map: fogTex, transparent: true, opacity: 0.20 + (i % 2) * 0.06,
        depthWrite: false, blending: THREE.AdditiveBlending
      });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(12, 7), m);
      q.rotation.x = -Math.PI / 2;
      q.position.set(-8 + i * 4.2, 0.35 + (i % 2) * 0.25, -4.5 + (i % 3) * 3.4);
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
          if (f.m.position.x > 9) f.m.position.x = -9;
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
      try { mist.update(dt); } catch (e) { /* 忽略单帧异常 */ }
      requestAnimationFrame(pump);
    }
    requestAnimationFrame(pump);
  }
  diorama.mist = mist;
}
