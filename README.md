# LoomCraft Agent — SillyTavern & Interactive-Narrative UI Beautifier Agent

[![CI](https://github.com/Sealkeeper/tavern-ui-beautifier-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/Sealkeeper/tavern-ui-beautifier-agent/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Studio-GitHub%20Pages-6366f1?style=flat-square)](https://sealkeeper.github.io/tavern-ui-beautifier-agent/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=flat-square)](./LICENSE)

> **在线体验 Live Studio**：https://sealkeeper.github.io/tavern-ui-beautifier-agent/

**LoomCraft Agent** 是一个面向 SillyTavern 角色卡与交互式叙事作品的 **世界观感知 UI 美化与局部精修工作台**。输入任意角色卡/世界书 JSON，系统自动识别题材、氛围与状态栏结构，输出 **3 套工艺级主题方案**，并基于 **7-Slot 隔离 UI-AST 补丁引擎** 实现自然语言多轮布局调整与**严格局部精修（1/7 模块更新 · 6/7 模块 AST/DOM 哈希 100% 未变更）**。

---

## 核心工程能力

1. **任意 JSON 世界观解析引擎 (`docs/src/analyzer.js`)**
   - 内置 4 套高完成度差异化题材预设：**《霓虹裂隙：零号义体》**（赛博朋克）、**《青霄问剑录》**（东方仙侠）、**《雾都档案：1894》**（维多利亚克苏鲁）、**《星海商路：边疆执政官》**（太空歌剧）。
   - 支持粘贴任意陌生 SillyTavern V2 Character Card (`chara_card_v2`) 或扁平 RPG JSON，自动推导题材、视觉气质、进度条/参数/装备词条、对话流、行动选项与 3 套推荐主题。
2. **4 套结构级差异化主题工艺 (`docs/styles/themes.css`)**
   - 并非简单换色，而是覆盖底纹材质、SVG 角饰、字体搭配、印章徽记、进度条形态（含星图环形 SVG 仪表盘）与容器几何：
     - **赛博全息终端 (`cyber-hud`)**：切角战术框 + 扫描线玻璃 + 分段霓虹进度条
     - **宣纸篆刻古卷 (`ink-scroll`)**：温润宣纸底纹 + 朱砂篆刻印章 + 典雅衬线描金
     - **维多利亚黄铜典籍 (`brass-dossier`)**：深墨绿丝绒革 + 鎏金黄铜花丝 + 火漆印徽
     - **深空战术星图 (`orbital-glass`)**：星点深空梯度 + 环形 SVG 遥测仪表盘 + 低温磨砂玻璃
3. **7-Slot 隔离 UI-AST 补丁引擎与实时哈希审计 (`docs/src/ast-engine.js`, `docs/src/renderer.js`)**
   - 将游玩舞台拆分为严格隔离的 7 个语义槽位：`header` / `statusBar` / `sceneBanner` / `portraitPanel` / `dialogueStream` / `choiceDock` / `themeTokens`。
   - 对话式自然语言指令（支持内置确定性中/英文语义编译器，也支持可选 BYOK OpenAI 兼容 Tool-Calling）仅向单一目标槽位打结构化 JSON Patch，并用 **64-bit FNV-1a 确定性哈希 + 局部 DOM 增量更新 (`rev`)** 实时审计，确保其余 **6/7 模块零改动**。
4. **状态栏极限压测与零溢出防护**
   - 一键注入 `999999/999999`、`0%`、18 字中文 Buff、6+ 并行 Debuff 与超长无断点 Token，容器级抗溢出 CSS + 实时 `Overflow Guard` 探针保证 `0px` 水平溢出与零遮挡。
5. **确定性多步 Undo / Redo 与版本时间线**
   - 每次切换主题或局部精修均压入不可变快照栈（`v1`, `v2`, `v3`...），支持连续多次撤回、重做及点击时间线精准恢复历史 AST 与槽位哈希。
6. **内置 `390×844` 移动端预览框 + 真机响应式布局**
   - 画布内一键切换 `桌面 1280px` ↔ `手机 390×844` 仿真边框，同时整个工作台在 `390×844` 真实窄屏下保持零水平溢出。
7. **SillyTavern 一键导出 (`docs/src/exporter.js`)**
   - 导出带唯一作用域 ID 的独立 HTML + Scoped CSS 卡片、可直接导入 SillyTavern Regex 扩展的 JSON 脚本，以及完整 7-Slot UI-AST 蓝图。

---

## 局部修改隔离架构

```mermaid
flowchart LR
    JSON["Work Spec JSON / ST V2 Card"] --> AN["Worldview Analyzer"]
    AN --> AST["Immutable 7-Slot UI-AST"]
    CHAT["Natural Language Edit / BYOK Tool-Call"] --> PARSER["Scoped Patch Compiler"]
    PARSER --> PATCH["JSON Patch (target_slot = 1/7)"]
    PATCH --> AST
    AST --> HASH["FNV-1a 64-bit Slot Hasher"]
    HASH --> AUDIT["Isolation Audit Bar (1 Modified · 6 Locked 100%)"]
    HASH --> DOM["Surgical DOM Patcher (Untouched 6/7 Nodes)"]
    AST --> STACK["Immutable Undo/Redo History Stack"]
    AST --> EXP["SillyTavern HTML/CSS + Regex JSON Exporter"]
```

---

## 本地运行与自动化测试

无需构建步骤，零第三方运行时依赖（Node.js >= 20）：

```bash
# 运行完整单元测试（世界观解析、4套主题、2布局+8局部隔离哈希断言、连续撤回、极限压测、SillyTavern导出）
npm test

# 启动本地静态预览
npm run serve
```

---

## 目录结构

```text
├── .github/workflows/ci.yml        # GitHub Actions 自动化单元测试与静态产物校验
├── docs/                           # GitHub Pages 静态发布目录
│   ├── index.html                  # LoomCraft Studio 主页面
│   ├── styles/
│   │   ├── studio.css              # 工作台响应式壳层（1280px & 390×844 零溢出）
│   │   └── themes.css              # 4 套高工艺舞台皮肤 + 局部样式变体
│   └── src/
│       ├── presets.js              # 4 套题材预设 + 陌生 V2 JSON 样例 + 快捷指令
│       ├── analyzer.js             # 通用 JSON 世界观推导器
│       ├── ast-engine.js           # 7-Slot UI-AST + FNV-1a 哈希 + Undo/Redo 状态栈
│       ├── renderer.js             # 纯槽位渲染器 + 增量 DOM 局部补丁更新器
│       ├── exporter.js             # Scoped HTML/CSS 与 SillyTavern Regex JSON 导出器
│       └── app.js                  # Studio 交互控制器
└── tests/
    └── ast_patch_engine.test.mjs   # Node.js 原生测试套件 (node --test)
```

## License

MIT © 2026 [Sealkeeper](https://github.com/Sealkeeper)
