# 光渊纪元 · 3088 — 开发计划与建议

> 记录日期：2026-12-31。状态：**阶段 0–6 全部完成；阶段 7 · 骨骼蒙皮改造已完成 ✅；阶段 8 · 战斗 3D 化已完成 ✅；阶段 9 · 光渊回廊 + 存档版本迁移已完成 ✅；阶段 10 · 地图扩大 + 四角建筑已完成 ✅；阶段 11 · 战斗技能 3D 特效动画已完成 ✅；阶段 12 · 商店扩品 + 自动战斗已完成 ✅；阶段 13 · 个体天赋 + 异色怪已完成 ✅；阶段 14 · 挂机修炼 + 装备系统已完成 ✅；阶段 15 · 第 4 区 + 双新怪已完成 ✅；阶段 16 · 战斗前自动存档点已完成 ✅；阶段 17 · 新手引导 + 移动端流畅 + 存档健壮化已完成 ✅；阶段 18 · 背包格子化 + 物件图标已完成 ✅；阶段 19 · 背包与补给站分离已完成 ✅；阶段 20 · 编队擂台 3D 化已完成 ✅；阶段 21 · 底部栏图标化已完成 ✅**（存档版本 v5）。

## 当前状态与目标

**当前状态**：可完整通关的原型（3 区域 / 8 怪兽 / 3 首领 / 结局 / 6 个事件点），含墨金暗夜视觉、3D 可走动地图（23.4×17.4，四角 12 栋建筑）与 Kael、点击自动寻路拾取（每区 5 处）、训练师手册、战斗提示条、新手教学、背包补给站、速度先手、任务引导、怪兽进化与成就、NPC 连战与石碑剧情、通关后「光渊回廊」无尽层数 + 周常奖励；零依赖、localStorage 存档（`guangyuan3088_v1`，存档内带 `v` 版本号，v2 起支持旧档迁移）。

**已知不足**：无社交 / 分享 / 排行榜；P2 统一卡通低多边形画风未做；3D 舞台需要静态服务器或线上地址（file:// 直接打开会退回 2D）。

**目标**：从「能通关的原型」打磨成「手机网页上愿意反复玩的小型 RPG」，保留零依赖、随手打开的轻量定位，补足反馈感、成长纵深与内容密度。（待确认：更看重快速分享还是做深做长）

---

## 一、分阶段计划

### 阶段 0 · 回归与验收（已完成 ✅）
- 内容：重跑 `node tools/simulate.js 300` 更新报告；浏览器走全流程（新档→B-01→B-02→B-03→结局）；清理过时备份 `_bak_diorama3d_pre_kael.js`、`_bak_game_pre_retreat.js`。
- 依据：仿真报告 12-27 04:37 早于当天 19:30/19:58 两次代码改动；两个 `_bak_*` 仍在根目录。
- 验收：仿真生成 ✅（rookie 0% / balanced 97.3% / expert 98%）、无 console error ✅、结局可触发 ✅（三首领 `bosses: [B-01,B-02,B-03]`、`cleared: true`、光渊之门已开启画面确认）。
- 验收记录（2026-12-28）：新档 → 真实点击探索/技能/诱饵/捕获 → 首战教学与全灭教学弹出 → B-01→B-02→B-03 首领战（含提示条属性切换、换兽、束缚、速度先手）→ 结局画面 → `#endingClose` 关闭返回地图，console 无 error；`tools/SIMULATION.md` 已更新为新仿真数据。

### 阶段 1 · 音效与反馈（已完成 ✅）
- 内容：WebAudio 程序化音效（探索/遇怪/出手/受击/捕获/升级/首领登场/点击）；设置页音量开关写入存档。
- 依据：`game.js:778` 设置页明写不含音效；战斗已有动作与粒子特效但缺听觉反馈。
- 验收：各事件有声 ✅、可总静音 ✅、刷新后记忆 ✅、移动端手势可用 ✅（首次 pointerdown/touchstart/keydown 解锁 AudioContext）。
- 验收记录（2026-12-28）：设置面板新增音频卡片（总开关 + 音效/背景音量滑杆）；AudioFX 提供 17 种合成音效 + 低频脉动背景；全部 sfx 函数调用无异常、ctx.state=running；切换静音后 `state.audio.sound=false` 写入存档，重载后仍为静音且滑杆数值保留；恢复开启后状态回写正常；战斗冒烟测试（束缚/攻击/撤退）无 console error；短仿真 5 局可跑（Node stub 兼容）。

### 阶段 2 · 成长纵深（已完成 ✅）
- 内容：8 种怪兽各 1 次进化（等级 + 光之水晶触发，换外形光环+专属技能+数值成长）；成就 11 条（自动发放金币）；进化与成就写入存档。
- 依据：等级只加数值无新形态；金币水晶去处只有 3 个商品（`renderBagSheet`）。
- 验收：编队面板出现「✦ 进化为 X · N 水晶」按钮，满足 Lv/水晶后点击即进化；进化后战斗技能栏出现专属技、精灵显示星冠光环、日志与面板显示进化名；成就面板 11 条可查看、达成自动发金币并 toast；刷新后保留。
- 验收记录（2026-12-28）：`node --check` 通过；lv6+crystals20 点击真实 `.team-evo` 按钮 → `evo=true / 辉光萤 / 水晶 12 / 成就 evo-first`；进战斗 4 技能「光尘/萤火冲/流光冲击/捕光网」；成就面板显示 1/11；console 无 error。未做：补给站「进化石/技能强化」扩展（进化直接消耗水晶）。

### 阶段 3 · 地图与探索内容（已完成 ✅）
- 内容：每区 2 个事件点（NPC 训练师对战 + 石碑剧情）；探索次数 12 → 8（`EXPLORE_NEED`）。
- 依据：每区地图互动仅 3 个拾取物；探索 12 次必出首领。
- 验收：靠近事件点提示条出现（⚔/▣ 名称 · 靠近后点「探索」触发）→ 点探索触发；石碑显示碑文+水晶奖励；NPC 对战弹出对话 → 接受挑战 → 多只连战 → 胜利结算奖励/完成；事件不消耗探索次数；已完成事件不再触发并显示「已完成」；事件记录写入 `state.events` 刷新后保留。
- 验收记录（2026-12-28）：B-01 锈蚀石碑触发后水晶 12→15、explored 1→1；完成后再探索 explored 1→2 进入野生战。B-01 阿澈 2 只连战：暗绒→微光萤自动接续，胜利金币 0→75（含战斗奖励 + 事件 +25）、急救凝胶 2→6（含 +2）、`events.B-01-npc=true`；B-03 岚 3 只连战：全部击破后 `events.B-03-npc=true`，金币 +70、水晶 +5、凝胶 +3。`node --check game.js/diorama3d.js` 通过、`sim_core` 加载通过（`GY OK need 8 events 2`）、浏览器 console 无 error。

### 阶段 4 · 平衡与长线（已完成 ✅）
- 内容：技能强化（金币，Lv.1–3）；每日裂隙试炼（每天一次，跟随队伍等级）；探索次数 8 → 10；仿真复跑 300 局。
- 依据：`tools/SIMULATION.md` 指出普通 100% 通关、首领首通率 97%+，数值偏宽松；阶段 3 把探索次数改成 8 后通关率掉到 80.7%。
- 验收：编队面板每个技能可强化（80 / 120 金币，威力 +20%、命中 +0.03、捕获 +4）；任务面板每日卡片可迎战并领取金币 40 / 水晶 4 / 凝胶 2；仿真 900 局：rookie 0% / balanced 93% / expert 92.7%，写入 `tools/SIMULATION.md`。
- 验收记录（2026-12-29）：`node --check` 通过；点击「光尘 强化 · 80金」→ coins 500→440、skillLv {"光尘":2}、威力 26；每日试炼战斗提示「裂隙试炼 · 暗属性投影 → 用光属性克制（×1.5）」，击败后 `daily {date, done:true, wins:1}`、金币 +69（含战斗与每日奖励）、水晶 +9、凝胶 +3；重复 `startDaily()` 返回 false；刷新后保持；console error 0。
- 说明：3D 需求确认后已暂停 PWA 离线计划（m05817），阶段 5 不含 PWA。

### 阶段 5 · 打磨与发布（已完成 ✅）
- 内容：手机竖屏（390×760 / 360×640）实测与布局修复；设置面板新增存档导出（Base64 存档码）与导入；新增 `启动游戏.bat` 本地启动脚本与静态托管发布说明。
- 依据：PLAN 原定「手机竖屏实测修布局；存档导出/导入；部署静态托管并给链接」。
- 验收：窄屏下编队卡片单列、按钮不挤压；短屏战斗精灵 130px 且可滚动；导出码 720 字符，重置后导入恢复 coins=321/crystals=7；`启动游戏.bat` 已生成；README 写入「阶段 5」章节与发布方式。
- 补充（2026-12-30）：已部署 GitHub Pages → https://tylerykl.github.io/guangyuan3088/ （`.github/workflows/pages.yml`，push 到 main 自动发布）。


### 阶段 6 · PWA 离线与安装（已完成 ✅）
- 内容：Web App Manifest（`manifest.webmanifest`）、Service Worker 离线缓存（`sw.js`）、应用图标（`icons/`，由 `tools/make_icons.js` 纯 Node 生成）、设置面板「离线与安装」卡片、训练师手册顶部「30 秒上手」新手卡。
- 依据：线上版已发布；无网络时无法打开；手机浏览器「添加到主屏幕」后可像 App 一样全屏离线游玩。
- 验收：首次打开后 Service Worker 激活并缓存 11 项资源；关掉本地服务器后重新打开页面仍可加载 3D 场景、遇敌、撤退；console error 0；设置面板可查看状态并「立即缓存 / 检查更新」。
- 验收记录（2026-12-30）：`?dev=1` 下 `navigator.serviceWorker.controller=true`、`cacheKeys=["guangyuan3088-v1"]`、缓存 11 项（./、index.html、styles.css、game.js、diorama3d.js、vendor/three.module.js、manifest.webmanifest、4 个图标）；manifest 返回 `application/manifest+json;charset=utf-8`；停掉 8123 端口的 node 进程后重新加载页面：标题、3D 画布、`window.__GY` 均在，`startWild()` 进入战斗并撤退成功，console error 0；设置面板显示「离线就绪 · 11 项」，点击「立即缓存 / 检查更新」提示「已检查更新，缓存保持最新」；手册顶部「30 秒上手」3 步卡片显示正常。
- 说明：安装入口依赖浏览器 `beforeinstallprompt`（桌面 Chrome / 安卓 Chrome 满足条件时出现「安装到桌面」按钮）；iPhone 用 Safari「分享 → 添加到主屏幕」。

### 阶段 7 · 骨骼蒙皮改造（已完成 ✅）
- 内容：在 `diorama3d.js` 内实现 `SkinRig`（Bone 骨架 + 合并 SkinnedMesh + 手写 skinIndex/skinWeight 权重），把 Kael 训练师、8 种怪兽（含进化态）以及所有会动的环境道具（传送门、能量核心、立柱灯带、悬浮广告牌、悬浮水晶、冷却液面、B-02 蒸汽、B-03 浮石 + 光环、3 处拾取物、每区 2 个事件点）改为骨骼驱动；行走/待机/攻击/受击/欢呼、呼吸/眨眼/扇翅/摆尾、浮动/自转/脉动全部改为骨骼动画。
- 依据：用户要求「人物建模使用骨骼」，澄清后选定「程序内做真骨骼蒙皮角色」且范围为「全场景（人物 + 怪兽 + 环境道具）」，保持零外部模型文件、零依赖。
- 验收：`node --check diorama3d.js` 通过；无头测试 trainer 32 meshes / 25 bones / 38418 verts，8 怪兽 + 进化态无坏权重、无 NaN；浏览器（?dev=1，8126）场景 159 个 SkinnedMesh 全部绑定骨架，console error 0；Kael 正面/行走/受击/攻击/欢呼与 8 怪兽 + 进化态截图通过；三区环境、事件点触发、野生战/首领战/撤退回归通过；拾取 rAF 采样 196 帧中位 13.3ms、最大 13.5ms、无 >25ms 帧，programs 20 → 20（无着色器重编译）。
- 验收记录（2026-12-31）：`__GY3D.setPet` 逐一截图 umbry / glint / shade / mirus / noctis / solara / voidmaw / lumi(evolved)；`__GY.jumpZone(1|2)` 截图 B-02 / B-03；B-01 锈蚀石碑触发 crystals 2→5、explored 不变；野生战（shade）→ 撤退成功；首领战（锈蚀的看守兽）→ 战败后安全区回复流程正常；localStorage 测试存档已清空还原新档；SW 缓存升到 `guangyuan3088-v3`。

### 阶段 8 · 战斗 3D 化（已完成 ✅）
- 内容：战斗时保留 3D 舞台（`#battle.battle3d` 半透明覆盖，`#app.battle-3d`），镜头切到战斗机位：训练师 Kael 站在外侧，出战兽在左前，敌方怪兽在正前方按种族/首领生成（复用 `buildMonster` 骨骼模型，战斗点光用常驻 `battleGlow`，不增删灯光）；`game.js` 的 `b3d(kind)` 把 出手 / 受击 / 束缚 / 诱饵 / 治疗 / 换兽 / 倒下 / 捕获 等事件交给 `__GY3D.battleEvent`，驱动骨骼动画（lunge / hit / faint / appear / cheer 等）与特效；2D 回退（无 3D 舞台）保持原样。
- 依据：用户选择「战斗 3D 化：骨骼模型进战斗」。
- 验收：`node --check diorama3d.js / game.js` 通过；三区野生战（B-01 暗绒 / B-02 渊夜兽 / B-03 尘镜灵）+ 首领战（锈蚀的看守兽）3D 战斗截图正常，`?dev=1` 下 console error 0；出手/受击/束缚/诱饵/捕获/倒下/换兽/撤退/连战回归通过；镜头遮挡修复：B-02 出生点镜头原先被立柱挡住（raycast 命中 `pillars:mat` d=1.71），新增 `battleCamBlocked`（视线/端点/墙带检查）+ 候选网格（俯角 0.5–1.1、距离网格）选无遮挡机位，三区出生点均正常；竖屏（390×844 iframe）`camera.aspect<0.8` 时站位收拢 k=0.72，出战兽不再被切出画面；FPS：桌面战斗待机 179 帧中位 13.3ms / p95 13.4 / 最大 13.4，出手过程 219 帧中位 13.3 / 最大 13.6，竖屏 149 帧中位 13.3 / p95 13.4（tris ≈3.9 万、calls ≈132–138）。
- 验收记录（2026-12-31）：三区出生点 + 首领战截图、`doPlayerMove`/`doBait`/`doSwap`/`retreat` 等操作后状态与日志核对；手机 iframe 内 `doPlayerMove(0)` 生效（ehp 267→255、ahp 73→68）。
- 修复（同日，用户反馈「移动镜头后 WASD 不正确」）：输入→世界方向的旋转矩阵写反（`wx = nx·cos az − nz·sin az, wz = nx·sin az + nz·cos az`），只有 az=0 才对；改为 `wx = nx·cos az + nz·sin az, wz = −nx·sin az + nz·cos az`。验收：az = 0.6 / −0.8 / 0 下 W/A/S/D 位移方向与期望方向点积均为 1.000。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v5`；调试时可用 `?nosw=1` 跳过 Service Worker 注册，避免读到旧缓存。

### 阶段 9 · 光渊回廊 + 存档版本迁移（已完成 ✅）
- 内容：通关 B-03（`state.cleared`）后开放「光渊回廊」：从第 1 层起逐层挑战，`state.corridor = { week, best, claimed, bestEver }`，按 ISO 周（`weekStr()`）每周一刷新；每层敌人 `corridorEnemy(floor)` 由 `hashStr('corridor-'+week+'-'+floor)` 选种（1–3 层 lumi/umbry/glint/shade；4–7 层 glint/shade/mirus/noctis；8 层+ mirus/noctis/solara/voidmaw），等级 `clamp(1 + Math.floor(floor * 0.7), 1, 30)`、hpMul `1 + 0.03*(floor-1)`、atkMul `1 + 0.015*(floor-1)`，命名「回廊投影 · X」；每过一层金币 `10 + floor*3`、每 5 层 +3 水晶、全队存活回复 20% 最大 HP，然后弹「继续下一层 / 离开回廊」选择；全灭或撤退结束本次挑战；周常三档 5 / 10 / 15 层奖励（金币 + 水晶 + 凝胶，`state.corridor.claimed` 记录已领，`best` 每周重置）。回廊投影不可捕获（`doBait` 提示、`currentCatchChance` 返回 0、`#eCap` 显示不可捕获）。存档：`SAVE_VERSION = 2`，新档 `v: 2`，`loadState` 对 v1 存档走 `migrateSave` 补 `corridor` 默认值并写回 v2。任务面板（`renderGoalSheet`）新增回廊卡片：未通关显示锁定文案，通关后显示三档奖励 / 本周最佳 / 历史最深 / 进入回廊 / 领取奖励按钮；`GUIDE_TIPS` 增加「回廊」条。
- 依据：阶段 8 收尾时的推荐第 1、2 条（通关后无长期目标、存档无版本迁移）；用户回复「继续」。
- 验收：`node --check game.js/diorama3d.js/sw.js` 通过；新档回廊卡片显示「通关后开放」；通关档显示三档奖励与「进入回廊 · 第 1 层」；进入后战斗显示「光渊回廊 · 第 N 层」、提示条、不可捕获；通过后弹「光渊回廊 · 第 N 层 通过」面板（本周最佳 / 历史最深 / 奖励 / 下一层）；继续 / 离开 / 领取 / 撤退 / 全灭 各路径正确；旧 v1 存档刷新后 `v:2` 且 `corridor` 默认值补全；`node tools/sim_corridor.js 24 3 25`：balanced avg 11.91 / max 16 / 到 10 层 55/69 / 到 15 层 3/69，expert avg 13.47 / max 17 / 到 10 层 61/66 / 到 15 层 22/66；SW 缓存名升到 `guangyuan3088-v6`。
- 验收记录（2026-12-31）：浏览器 `?dev=1&nosw=1`（8132）实测：新档卡片锁定 → 设 `cleared` 后卡片出现「进入回廊 · 第 1 层」→ 进入 3D 战斗（回廊投影 · 烈光犬 Lv4 155/155，提示条「光属性投影 → 用暗属性克制（×1.5）」，`eCap` 不可捕获）→ 通关面板 → 继续第 2 层（影蛾 Lv5）→ 连续打到第 5 层（best 5、crystals +3、potions +4、coins 506）→ 离开 → 领取三档中第 1 档（coins 506→586、crystals 3→9、claimed 1）→ 再进第 1 层按 `#btlFlee` 撤退（「已离开光渊回廊 · 止步第 1 层」）→ 全灭路径（全员倒下后回满、金币 -10、「回廊挑战结束 · 止步第 1 层（金币 -10）」）→ 旧 v1 存档刷新迁移成功（v 2、corridor 默认值补全、cleared/coins/collection 保留）。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v6`；回廊数值由 `tools/sim_corridor.js` 仿真（见 `tools/SIMULATION.md`）。

### 阶段 10 · 地图扩大 + 四角建筑（已完成 ✅）
- 内容：`MAP` 从 14.4×10.4 扩到 23.4×17.4（hw 11.5 / hd 8.5，`wallX 11.71` / `wallZ 8.71` / `gateZ -9.7` / `doorZ0 -10.9`）；`BUILDINGS` 给每区四角各加 4 栋建筑（共 12 栋，位置 (±9.7, ±7.08)、3.8×2.8）：B-01 锈熄宿舍 / 旧钟楼 / 补给站 / 旧仓库，B-02 冷却塔 / 管线机房 / 控制室 / 储液罐，B-03 观星塔 / 裂隙圣殿 / 守望者石屋 / 祭坛遗址；kind = block / tower / shop / temple / tank 程序化外观（墙+腰线+女儿墙+屋顶机组+天线灯、钟面指针、雨棚橱窗、台基 4 柱+水晶、双罐+球盖+箍环），InstancedMesh 窗户 + canvas 名牌 + 门 + 点光；`BUILDING_RECTS` 矩形碰撞、`SOLIDS` 加 6 根环廊灯柱、`NAV` 由 BOUNDS 派生；`camBlockedByBuilding` + `exploreDistNow` 相机遮挡拉近、`battleCamBlocked` 墙带改由 MAP 派生并先判建筑；`baseDist 27.5`、zoom 0.55–1.9、Fog 24–60、阴影 ±20/±15、雾片 6、余烬 22/16；事件点搬到环廊四角（8.6, ±2.4 等），拾取物 3→5（`-d` 10.2,4.6 / `-e` −10.2,4.6），`collectPickup` 的 `-e` 也给诱饵。
- 依据：用户 m02242「接下来把地图做大，添加建筑」。
- 验收：`node --check diorama3d.js / game.js / sw.js` 通过；三区截图（四栋建筑 + 名牌 + 灯柱）；`walkable` 建筑中心/灯柱 false、事件点/新拾取点 true；WASD 撞建筑沿边滑动；点击寻路 (0,3)→(8.6,2.4) 绕柱到达；`nearbyEvent` → B-01-npc / B-01-stele；拾取 d 水晶 4→6、e 诱饵 3→5；建筑旁开战镜头正常；390×844 手机 iframe 探索/战斗正常；rAF 1.5s 75fps（tris 4.1 万 / calls 221）；console error 0；SW 缓存 `guangyuan3088-v7`。
- 验收记录（2026-12-31，`?dev=1&nosw=1`，8132）：`walkable(9.7,0)` 等 true、建筑中心 false；W 撞墙从 (−9.7,−5.0) 滑到 (−7.34,−5.77) 停在建筑外；PATHTEST trail (1.7,2.8)→(3.4,2.6)→(5.1,2.4)→(6.8,2.3)→(8.5,2.3)；B-01/B-02/B-03 截图正常；战斗 cam (2.55,3.26,6.20)、建筑旁 cam (−10.60,5.69,−6.46)；手机 iframe MOB 390×844、MOBB 战斗正常；tris 4.1–4.7 万 calls 198–305。

### 阶段 11 · 战斗技能 3D 特效动画（已完成 ✅）
- 内容：`diorama3d.js` 新增 96 个 Sprite 粒子池（CanvasTexture：光晕 / 星芒 / 斩击弧光，AdditiveBlending，不增删灯光不动材质数）与三类特效模式（自由粒子 / 抛物线投射物 + 拖尾 / 原地闪光）；`battleEvent(kind, opts)` 按 `opts.type`（light/dark/psychic）与 `opts.eff/dmg/drain` 选特效：光=星芒双弹道、暗=延迟三连斩击弧光、精神=三连光点、命中=闪光+火花爆发+地面冲击环+受击镜头震动（battleShake）+battleGlow 增亮（battleFlash），克制（eff>1）加倍；buff/debuff/heal 上浮光点 / 下坠暗雾 / 回复绿光，束缚/捕获粒子环绕，倒下爆发粒子，drain 绿色回流弹道；`fxAfter` 延时队列随战斗结束清空，`setBattle(false)` 时 `fxClear()`。
- 依据：用户 m02891「战斗和技能的特效，使用动画」。
- 验收：`node --check diorama3d.js / game.js` 通过；`node tools/simulate.js 300` 与基线一致（balanced 93% / expert 92.7%，本次纯视觉零数值改动）；浏览器 `?dev=1&nosw=1`（8132）真实战斗：`doPlayerMove` 出手瞬间 fxActive 8（出手）→ 27（命中，anims ally:lunge + enemy:hit）→ 动画结束归零；手动批量触发 13 类事件峰值 89 粒子（< 96 池上限）1.2s 内全部自然回收；捕获特效（缩小消失 + 金色环绕 + 大冲击环）截图确认；撤退后 battle/b3d/fx 全部归零、`#app` 类名清空；console error 0。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v8`。

### 阶段 12 · 商店扩品 + 自动战斗（已完成 ✅）
- 内容：① 补给站（背包）新增 4 项购买：诱饵 ×5 · 130 金、凝胶 ×3 · 110 金（批量装八八折）、充能饮料 ×1 · 25 金、训练手册 · 60 金（出战怪兽 +20 经验，`grantMonXp`）；背包新增充能饮料卡片，战斗道具面板新增饮料按钮。② 自动战斗：`state.autoBattle` 开关（出招面板「⏵ 自动战斗」按钮，开启后高亮），`maybeAuto/autoAct/autoPickMove` 简单评分出招——增益/减益各一次（55/45 分）、束缚仅野生怪（55 分）、其余取期望伤害最高（威力 × 本系 1.25 × 克制 1.5/被克 0.75 × 命中率）；战斗开始（enterBattle，回廊续层覆盖）、每回合结算尾部、手动开关三处挂钩；弹窗打开或结算中自动暂停等待。③ 充能饮料：战斗中消耗回复 2 能量（消耗回合，走完整敌方回合）。④ 存档：`migrateSave`/`loadState` 对缺省字段补默认（drinks=0、autoBattle=false），旧档无损；新档赠 1 瓶饮料。⑤ `grantMonXp` 抽取升级逻辑（支持跨多级），击败经验的升级块改为复用。
- 依据：用户 m03131「添加商店可购买的物品，也添加战斗时自动攻击和出技能」。
- 验收：`node --check game.js` 通过；`node tools/simulate.js 300` 与基线一致（balanced 93% / expert 92.7% / rookie 0%）；浏览器实测：商店 4 项购买金币与数量精确匹配（500→175，诱饵 +5、凝胶 +3、饮料 +1、经验 +20）；新档默认 drinks=1/autoBattle=false；自动战斗 16 秒内 round 1→9（束缚→攻击→再束缚的评分路径正确），关闭后立即停手；充能饮料 ep 3→6、数量 1→0、敌方回合照常；删除新字段的旧存档读入后 drinks=0/autoBattle=false 且其余进度保留；console error 0。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v9`。

### 阶段 13 · 个体天赋 + 异色怪（已完成 ✅）
- 内容：① 个体天赋：`TRAITS` 8 条词条（猛攻 伤害+8% / 坚壳 受伤-8% / 疾风 速度+10% 抢先手 / 引灵 捕获率+5 / 蓄能 开局能量+2 / 厚血 HP+10% 生成时 / 好学 经验+20% / 寻宝 金币+30%），非 BOSS 怪兽 `newInstance` 时随机 1 条（敌方也有，遭遇日志显示「（天赋：名）」）；生效点：`calcDamage`（tAtt/tDef）、`effSpd` + `doPlayerMove` 先手判定、`currentCatchChance`、`enterBattle` ep、`handleEnemyDefeated` gain/coins。② 异色怪：非 BOSS 生成 3% 概率 `shiny`，全属性 ×1.08，`drawMonsterOnCanvas` 第 5 参 hue-rotate(150deg) 变色，编队/换宠面板 ✨ 标记，野生遭遇日志金字提示，捕获 +30 金；新成就「星光猎手」（捕到异色，30 水晶）。③ 编队卡片新增「✨ 异色」「天赋·名」pill。④ 存档：`SAVE_VERSION` 2→3，`migrateSave` v<3 补 trait/shiny（老档每只随机分 1 条天赋），`loadState` 兜底补。
- 依据：用户 m03344「怎么让游戏不会无聊」采纳建议①+②；用户 m03356「继续」。
- 验收：`node --check game.js` 通过；`node tools/simulate.js 300` 与基线一致（balanced 93.3% / expert 93%，sim_core 不引用 trait/shiny）；浏览器实测：新档 starter 带 trait、强制 shiny 后编队 ✨+变色、野生遭遇日志显示天赋/异色、捕获异色 +30 金、星光猎手成就解锁、老档（v2）读入迁移 v3 每只获得天赋且进度无损；console error 0。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v10`。

### 阶段 14 · 挂机修炼 + 装备系统（已完成 ✅）
- 内容：① 挂机修炼：底部栏新增「挂机」按钮，开启后每 8 秒（`IDLE_INTERVAL`）自动模拟一场野外刷怪（`idleFight`）：经验约为手动战斗 35%（胜）/15%（负），金币 40%，同时给训练师经验；出战怪兽按胜负扣 6%/11% maxHp，HP ≤ 20% 自动停止并提示；战斗中/弹窗/剧情/切后台自动暂停（`setInterval` 守卫）。② 装备系统：怪兽可穿 3 槽位装备（weapon 攻击核心 / armor 装甲板 / boots 疾行靴），存 `m.equip`；加成在战斗读取点生效：`calcDamage` 攻/防、`effSpd`（影响先手）速度，不改面板与 maxHp。4 档稀有度：普通 ×1 卖15 / 稀有 ×1.6 40 / 史诗 ×2.4 110 / 传说 ×3.4 280；`rollGear(lv, boss)`：野生掉落 12%（首领必掉、稀有度更高、回廊怪 8%），数值 = (2+lv×0.7)×稀有度倍率；装备库上限 24 件，满自动卖出；「装备」面板：出战怪兽三槽位 + 卸下/装备/卖出，卡片显示合计加成；新成就「初装在身」（15 金币）。③ 存档：`SAVE_VERSION` 3→4，`migrateSave` v<4 补 gear/equip/idleOn，`loadState` 过滤非法装备并校验 `m.equip` 三槽。④ 底部栏改 7 列（背包/编队/装备/挂机/图鉴/任务/重置）。
- 依据：用户 m03611「只能靠战斗关卡获取 exp……想添加挂机刷怪也可以获得。添加关卡怪兽可掉落装备，添加系统。」
- 验收：`node --check game.js` 通过；`node tools/simulate.js 300` 与基线一致（balanced 92.3% / expert 94.3%，空装备不影响战斗数值）；浏览器实测：野怪/首领掉落 toast 与入库、装备后攻防速加成进入伤害与先手计算、挂机每 8 秒一跳给经验金币扣 HP 且低血自动停、老档（v3）读入迁移 v4 无损、7 列布局手机宽度可用；console error 0。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v11`。
---

### 阶段 15 · 第 4 区「晨昏残响」+ 双新怪（已完成 ✅）
- 内容：① 新怪兽 ×2：`aureon 曦辉天翼`（光 ★5，捕获 6%：曦光刃 40 / 破晓宣言 atk+2 / 晨昏一线 68 / 捕光网）与 `nyxos 永夜渊龙`（暗 ★5，捕获 6%：渊龙牙 42 / 永夜低语 atk−1 / 终夜龙息 70 吸血 20% / 影网）；进化形态 `曦辉神翼`（永晓天启 74）/`永夜龙皇`（永夜葬送 74），均 30 晶 lv14。② 新区域 `B-04 · 晨昏残响`（解锁：击败 B-03 首领；剧情 STORY_B4 首入触发）：怪池 aureon/nyxos/solara/voidmaw，野外等级钳 10–13（终局区公式）；首领「永夜龙皇 · 冕」nyxos lv13 ×1.5HP ×1.2ATK；事件：渊行者·澜 NPC 战（solara/aureon/voidmaw lv12，胜 120 金 8 凝胶 4 晶）+ 晨昏石碑（10 晶）。③ 成长收口：击败 B-03 首领不再立即通关——先解锁 B-04，击败 B-04 首领才 `cleared=true`（仿真主线不受影响）；图鉴/成就计数 8→10 种，新成就「晨昏之主」（80 金）。④ 美术：2D 巨鸟/巨龙画法（normal+evolved）×2；3D `THEMES['B-04']` 金红黄昏、地板「晨昏线」对角渐变带 + 双色大环、晨昏灯塔/双辉圣殿/余响驿站/残响祭坛 4 栋、悬浮晨昏棱镜道具（升降自转 + 光环反摆）、aureon 光尘身/光环耳/羽尾、nyxos 暗渊身/巨角/尖刺尾。⑤ 存档：无需迁移（新数据为纯新增），SW 缓存 `v11→v12`。
- 依据：用户 m03356「继续」（推荐路线 3：第 4 区 + 新怪兽）。
- 验收：`node --check` 通过；仿真 300 与基线一致（balanced 92.3% / expert 94.3%，B-04 不在主线）；浏览器实测：4 区注册（boss nyxos + 2 事件）、B-04 野怪池与等级 10–13 钳制正确、图鉴 10 卡全渲染、B-04 NPC 战 3v3 全程（进化形态 3D 渲染 ✓ 光暗克制提示 ✓）、剧情弹窗/成就/图鉴计数更新、老档 v4 无损读入。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v12`。
---

### 阶段 16 · 战斗前自动存档点（已完成 ✅）
- 内容：每场战斗开打前自动存一份「战斗前存档点」`state.checkpoint`（含 `label` 与开战前完整状态快照），用于防误点撤退/翻车：野生遇敌「野外遇敌前」、首领「首领战前」、NPC 连战「剧情战前」、每日试炼「每日试炼前」、回廊「回廊第 N 层前」（每层刷新，`corridorNextFloor` 里 `checkpointArmed=false`）。战斗顶部新增「回到战前」按钮（`#btlCheckpoint`，确认弹窗 `#cpYes2/#cpNo2`），设置面板「存档」区新增卡片（`#cpState/#cpRestore/#cpToggle`，可开关「战斗前自动存档点」`state.autoCheckpoint`）。恢复后：还原快照、关闭战斗、保留存档点本身与开关设置、重置 `checkpointArmed`，之后再次开战会刷新存档点。战斗正常结束（胜/负/退）时 `endBattle` 清空存档点。`window.__GY` 导出 `saveCheckpoint/restoreCheckpoint/checkpointInfo/clearCheckpoint/armCheckpoint/buildCheckpoint` 便于测试。
- 存档：`SAVE_VERSION` 4→5，`migrateSave` v<5 补 `checkpoint=null`、`checkpoints=0`、`autoCheckpoint=true`；`loadState` 对非法 `checkpoint` 归一为 null。
- 验收：`node --check game.js sw.js` 通过；浏览器 `?dev=1` 实测：野生遇敌自动存（label=野外遇敌前，coins 100）；恢复后金币/诱饵/水晶/图鉴/计时全部回滚、战斗关闭、存档点保留、armed 重置；回档后再遇敌会重新存档（checkpoints 1→2，快照更新）；战斗结束清空存档点；`autoCheckpoint=false` 时不存；首领/每日/回廊标签分别「首领战前」「每日试炼前」「回廊第 1 层前」，`corridorNextFloor` 后变为「回廊第 2 层前」；投饵失败消耗后回到战前（诱饵 6→恢复 6、金币 200、战斗结束）；真实点击「回到战前」→确认→回到主界面并弹「已回到战斗前」；v4 旧档无损迁移到 v5；测试后清空 localStorage 测试档。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v21`。
---

### 阶段 17 · 新手引导 + 移动端低配流畅 + 存档导出/导入（已完成 ✅）
- 内容：① 剧情卡改为卡片式（`.story` overlay），首次开场带「进入街区 / 跳过」双按钮，其余剧情带短标题副文案；② 首次野怪战弹出「第一次战斗 · 三步上手」（束缚→压血→投饵，附属性克制提示），首次全灭弹出「打不过怎么办？」四条建议，设置页「回看新手教学」可重放；③ 设置页新增「低配流畅模式」开关：关闭 3D 阴影、降像素比、跳帧，并自动检测低端机默认开启、掉帧（avg>34ms 或慢帧≥45）自动降档并写入存档；④ 存档健壮化：`exportSaveText()/importSaveText()` 导出为 `GY3088:` 前缀码、导入前 `parseSaveText` 校验并全局预览（训练师等级/队伍数/出战怪），无效导入不覆盖；写入前备份 `_bak`，主档损坏自动尝试 `_bak` 恢复，均失败则保留 `_corrupt` 并以新档启动；⑤ 剧情卡显示时隐藏右下角「手册」避免叠压，≤640px 按钮加高。
- 依据：用户 m06896 批准建议（新手体验 / 移动端流畅 / 存档健壮化）。
- 验收（浏览器实测，0 pageerror）：开场双按钮且 390 宽不溢出、跳过写入 `storySeen`；首战三步向导与首败四条建议正常弹出；低配模式开关即时生效（quality=low 阴影关闭）且重载记忆，模拟 2GB/2 核低端机自动低配；导出码 `GY3088:` 2255 字符，自身/带空白/旧档无前缀均可解析，空/乱码/空队伍返回 null；有效导入刷新后金币/诱饵/等级/区域/怪兽等级/剧情进度全部生效并生成 `_bak`，无效导入原档不变；坏 JSON 或含非法怪兽的坏档从 `_bak` 恢复（金币 4242/等级 9），无备份则新档并保留 `_corrupt`。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v22`。
---

### 阶段 18 · 背包格子化 + 物件图标（已完成 ✅）
- 内容：① 新增 `bag_icons.js`（在 `game.js` 前加载）：10 个手绘风格内联 SVG 物件图标（诱饵/凝胶/饮料/经验书/训练手册/光之水晶/金币 + 诱饵×5、凝胶×3 商店小图），统一 96×96 视图框、渐变上光 + 深色描边；`BAG_ITEMS` 条目表（7 个格子：属性诱饵、急救凝胶、充能饮料、经验书、训练手册、光之水晶、金币），`bagIconSvg(id)` 取图。② `renderBagSheet()` 重做：顶部「行囊」摘要卡 → 4 列自适应格子网格（`.bag-cell`，图标 + 名称 + 数量角标，数量为 0 自动变暗）→ 点击格子展开「说明条」（大图 + 描述 + 可直接使用的「使用 ×1」按钮，或战斗内使用提示）→ 下方补给站改为带图标的行式商品列表（`.shop-row`，价格右侧，金币不足置灰），保留全队回满与成就入口。③ 经验书 / 训练手册改为可存库存（`state.books` / `state.manuals`，购买后进背包、在格子里使用），不再「买了立刻用」；存档 v5 新增这两个字段（缺省补 0，`loadState` 归一化，无需升版本号）。④ 使用经验书后保留当前格子选中与说明条（`renderBagSheet(keepId)`）。
- 依据：用户 m07099「升级背包，使用格子方式。然后每个物件使用icon/图。」。
- 验收（浏览器实测 390×844 手机 + 1280×800 桌面，0 pageerror）：背包 7 个格子全部渲染 SVG 图标与数量；点经验书格子 → 说明条 +「使用 ×1」→ 经验书 2→1、说明条保留；点属性诱饵 → 只显示描述与战斗内提示；补给站买凝胶金币 200→160、凝胶 2→3；`node --check` 通过。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v23`，并把 `bag_icons.js` 加入预缓存清单。
---

### 阶段 19 · 背包与补给站分离（已完成 ✅）
- 内容：① `renderBagSheet()` 只保留「行囊」摘要 + 格子网格 + 说明条，底部按钮改为「前往补给站 / 成就」；② 新增 `renderShopSheet()` 独立「补给站」面板（金币/水晶摘要 + 8 个带图标的商品行 + 全队回满 + 「打开背包」）；③ 底部栏新增「补给站」按钮（`#btnShop`，副标题实时显示金币），7 列 → 8 列，≤430px 收紧内边距与字号保证 8 个按钮不换行；④ 两个面板可互相跳转，购买/回复后各自面板原地刷新；`window.__GY` 导出 `renderShopSheet`。
- 依据：用户 m07215「请你把补给站和背包分开。」。
- 验收（浏览器实测 390×844 / 360×640 / 1280×800，0 pageerror）：底部栏 8 个按钮 `btnBag:12-55 … btnReset:335-378` 均在 390 宽视口内不换行；背包面板内不再出现补给站商品（`shop-row=0`）；点「前往补给站」标题变「补给站」且 8 个商品行齐全；买凝胶金币 200→160、凝胶 2→3，面板留在补给站；买诱饵×5 金币 300→170、诱饵 3→8，回背包角标显示 ×8；水晶 12→2 全队回满；背包内使用经验书 2→1 且说明条保留；底部「补给站」按钮可直接打开。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v24`。
### 阶段 20 · 编队擂台 3D 化 + 左右装备栏（已完成 ✅）
- 内容：① `diorama3d.js` 新增 `createArenaStage(canvas)` 独立擂台渲染器（暴露为 `window.__GYCreateArenaStage`）：圆形石台 + 双层描金台阶 + 发光环 + 八向刻线 + 上升光尘；`setMonster(species, stage, shiny)` 用 `buildMonster` 生成进化/升阶形态，空闲时缓慢自转并上下浮动；拖拽旋转（`az`/`pol`）、滚轮缩放（`dist` 3.2–7.5）、双击恢复自动旋转、`zoomBy`（触屏双指）。② `game.js` 新增 `renderArenaHtml()` / `bindArena()` / `getArenaStage()` / `disposeArenaStage()` / `refreshArenaGear()` / `gearIconSvg(slot, rarity)`：编队面板顶部是擂台，**左栏**「攻击核心 + 装甲板」、**右栏**「疾行靴」，每格显示装备图标 + 名称 + 属性加成（空位为虚线空槽）；点装备格 → 打开装备库并把对象指向当前擂台怪兽；换装/卸下后 `refreshArenaGear` 只替换左右两栏、保留 3D 画布不重建。③ 编队列表改为横向滚动小卡（`.team-roster`），点卡片只切换擂台预览（`arenaMon`），「设为出战」才改 `state.activeUid`；`openSheet` / `closeSheet` 时 `disposeArenaStage()` 释放渲染器。④ 擂台区 CSS 全部限定在 `.team-sheet` 下（**踩坑**：`.arena` / `.arena-side` / `.arena-top` 与战斗面板旧样式同名，不加作用域会把编队擂台撑成纵向布局，已用 `.team-sheet .arena*` 作用域隔离）。
- 依据：用户 m07255「接下来优化编队，当前出战的显示在擂台上。可旋转观看立体。左右边显示当前穿的装备。」。
- 验收（浏览器实测 390×844 / 360×640 / 1280×800，0 pageerror）：编队面板标题下即擂台，画布 330×240（手机）/ 448×300（桌面）；左右装备栏与擂台同排（左 2 格 x=29、右 1 格、中栏 332 宽，均在 390 视口内）；拖拽 az 0.55→-0.77、滚轮 dist 5→5.6、复位 az 回到 0.55；点第 2 只卡片擂台名字切为「暗绒」且 `activeUid` 不变，点「设为出战」后 `activeUid` 变更；点武器空位打开装备库且对象=擂台怪兽，装备后重开编队左栏显示「裂光核心 攻击 +14」。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v25`；`window.__GY` 增加 `renderTeamSheet` 与 `arenaInfo`。
### 阶段 21 · 底部栏图标化（已完成 ✅）
- 内容：① `bag_icons.js` 新增 `BAR_ICON_SHEETS` 与 `barIconSvg(id)`，8 个 64×64 SVG 线性+微光图标（背包行囊 / 补给站补给箱 / 编队三棋子 / 装备盾牌宝石 / 挂机沙漏 / 图鉴翻书 / 任务罗盘 / 重置环形箭头）；② `index.html` 底部栏 8 个 `.abtn` 各加 `<i class="abtn-ico" data-bar-ico="…">` 与 `aria-label`，文字标签与副标题保留；③ `game.js` 新增 `paintBarIcons()`（`renderHud` 首次调用时注入 SVG，一次性）；④ `styles.css` 加图标尺寸与 ≤430px 的紧凑规则（图标 26→24px、文字 11→10px、副标题 9→8px）。
- 依据：用户 m07402「接下来，把底部的按钮都变成了icon/图」。
- 验收（浏览器实测 390×844 / 360×640 / 1280×800，0 pageerror）：8 个按钮全部带 SVG 图标（8/8），按钮高度 65px（手机）/ 71px（桌面），底栏无横向溢出，文字与副标题不换行；3 倍截图核对 8 个图标可辨认、与暗金主题协调。
- 修正（用户 m07443「批准」）：`.team-sheet .arena` 原先被同名的战斗旧样式 `.arena{flex:1;flex-direction:column}` 覆盖，导致手机端两侧装备栏上下堆叠；已用 `!important` 锁定横向布局（`.arena` 横排、`.arena-side` 竖列固定 92px、`.arena-mid` 弹性 1），并把窄屏擂台画布改为 `aspect-ratio:1/1` 自适应高度。实测 390/360/1280 三档左右栏均与擂台并排（390：左栏 x=13–105、中栏 113–277、右栏 285–377）。
- 注意：Service Worker 缓存名升到 `guangyuan3088-v26`。
---
## 二、建议

1. **先做阶段 0 回归**：仿真早于最近改动，且还有两个备份文件；不复跑就调数值等于闭眼改拳。
2. **音效优先于新系统**：投入最小、感知提升最大，设置页已有「音频」落点（`game.js:778`）。
3. **进化作为核心成长目标**：8 种怪兽数据与外形齐全，进化能直接放大捕获—培养循环。
4. **调难度时保留「捕获取胜」门槛**：仿真显示只攻击 0% 通关、B-01 是墙（avgLosses 196）；若要放宽新手，建议提高击败经验而不是降首领强度。
5. **3D 是加分项不是必选项**：`file://` 退回 2D（README 7–9 行），新内容都应在 2D 场景也验证。
6. **每改数值就重跑仿真**：`tools/simulate.js` 固定种子、成本极低，作为改动后固定步骤。
7. **清理并归档备份**：过时 `_bak_*` 只会增加混淆。
8. **待确认再动手**：是否公开分享（影响云存档）、是否多人/排行榜、目标平台是否只手机浏览器——不定下来阶段 5 无法开工。

---

## 三、待确认清单
- [ ] 目标是快速分享还是做深做长
- [ ] 进化：纯数值 / 换外形+技能池
- [ ] 剧情文案来源
- [ ] 是否接受新手靠练级通关的折中
- [ ] 发布平台与是否公开分享、多人/排行榜、目标设备是否仅手机竖屏
