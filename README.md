<div align="center">

<img src="film-wiki-app/assets/mark.png" alt="银盐手册 · Silver Manual" width="84" height="84" />

# 银盐手册 · Silver Manual

**离线可追溯的胶片资料馆、3D 暗房货架与个人冲洗工作台**

*An offline-first film photography encyclopedia, tactile darkroom shelf, and physical development workbench built with React Native, TypeScript, Expo SDK 56, and SQLite.*

<p>
  <a href="https://github.com/Cinnamoonster/silver-manual/releases/latest">
    <img src="https://img.shields.io/badge/Android%20APK-v1.0.1%20arm64--v8a-1b7c4d?style=flat-square&logo=android&logoColor=white" alt="Download Android APK" />
  </a>
  <img src="https://img.shields.io/badge/React%20Native-0.85-1b2620?style=flat-square" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo%20SDK-56-2c4a3e?style=flat-square" alt="Expo SDK 56" />
  <img src="https://img.shields.io/badge/Offline-SQLite-467359?style=flat-square" alt="Offline SQLite" />
  <img src="https://img.shields.io/badge/Code-MIT-2c4a3e?style=flat-square" alt="Code MIT License" />
  <img src="https://img.shields.io/badge/Data-CC%20BY--SA%204.0-cf4b27?style=flat-square" alt="Data CC BY-SA 4.0" />
  <img src="https://img.shields.io/badge/Stories-50%20Essays-8c5500?style=flat-square" alt="50 Stories" />
</p>

[下载 Android APK](#-下载安装android) · [界面预览](#-界面预览) · [核心特性](#-核心特性) · [离线资料库](#-离线资料库概览) · [快速运行](#-快速运行) · [内容更新管线](#-资料库内容更新管线) · [数据来源与引用](#-数据来源引用与开源署名)

</div>

---

## 📦 下载安装（Android）

> **无需联网、开箱即用**：安装包已内嵌完整的 v3 离线资料库（53 款胶片专题、50 篇中文故事、22 个品牌、66 件包装档案、8,710 条原始目录）与原生暗房物理计时器。

- **直接下载**：前往 [**Releases · 最新版本**](https://github.com/Cinnamoonster/silver-manual/releases/latest) 下载 `SilverManual-1.0.1-arm64-v8a.apk`（约 35 MB，适用 Android 7.0+ / ARM64 设备，同页提供 `.sha256` 校验文件与独立离线数据包）。
- **应用内在线更新**：打开 App「设置 → 检查 GitHub 更新与数据包」，可检测新版 Android 安装包，并支持**直接从 GitHub 下载最新 SQLite 资料数据包**（自动校验 SHA-256 与完整性后即时热切换，无需重装 APK，并支持一键恢复内置库）。

---

## ✨ 界面预览

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/showcase/01-home.png" width="240" alt="首页与胶片故事选读" /><br />
      <sub><b>首页 · 胶片特写与故事选读</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/02-rack.png" width="240" alt="暗房胶卷盒顶面货架" /><br />
      <sub><b>暗房货架 · 密铺顶面参数签</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/03-carton.png" width="240" alt="3D 倾斜光影纸盒" /><br />
      <sub><b>3D 盒面 · 倾角光影与阻尼惯性</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="docs/showcase/04-story.png" width="240" alt="胶片故事阅读页" /><br />
      <sub><b>胶片故事 · 50 篇离线短文与出处</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/05-placard.png" width="240" alt="胶片包装档案页" /><br />
      <sub><b>包装档案 · 历代外盒与说明书记录</b></sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/06-timer.png" width="240" alt="暗房发条物理计时器" /><br />
      <sub><b>暗房工作台 · 独立物理计时器</b></sub>
    </td>
  </tr>
</table>

---

## 🎯 核心特性

- **暗房空间与物理交互**
  - **密铺顶面盒标货架 (`FilmRack`)**：以摄影师暗房胶卷架为灵感，按品牌、感光度与材料类别生成顶面参数签网格，支持 3D 滚动透视与右侧字母放大镜速查。
  - **双轴倾角光影纸盒 (`Carton` / `Specimen`)**：支持手势拖转、弹簧阻尼惯性回弹、随倾角流动的镜面高光带、135 / 120 / 页片画幅切换及卡片到详情的共享元素转场。
- **严守证据边界的离线胶片资料馆**
  - 每条编者事实均附带可展开的**原文定位、文献版次、适用条件、冲突说明与核对状态**。
  - 双向关联显式区分 **`候选关联` / `明确差异` / `同系列` / `背景对读` / `文献记载`**，拒绝跨包装或同名子串推断为同一乳剂；点按即可按需调阅跨条目原始断言。
  - 所有只读研究、故事、品牌与包装展签通过 SQLite `CHECK (machine_executable = 0)` 隔离，**永不直接生成可执行化学配方或送入计时器**。
- **个人录卷、手工配方与独立暗房计时器**
  - 本地 `silver-journal.db` 独立记录个人胶卷、设备/药液预设、手工实验配方（支持四浴骨架与空罐演练）、选定快照与冲后档案，支持完整 JSON 导出与恢复（与模型凭据双向隔离）。
  - 暗房计时由原生单调时钟 (`FilmClock`) 驱动，不受系统墙钟跳变与断网影响；支持语音播报、屏幕快捷键、全黑防眩光与超时追溯修正。
- **自带模型规划（BYOK，完全可选）**
  - 浏览、录卷、手工配方、计时与归档均 **100% 离线可用**。如需模型辅助查证，可配置个人 OpenAI Chat Completions 或 Responses 端点；凭据仅存本机系统安全存储（Web 预览仅驻内存），绝不上传或写入仓库。
- **自动化内容更新管线**
  - 资料库通过单点清单绑定 (`src/catalog/active.ts` + `manifest.json`) 接入，持续新增国产胶片史、故事、品牌或包装展签时，只需一条命令即可完成契约校验、版本切换与自动破缓存。

---

## 📚 离线资料库概览

当前随包生效的离线阅读库（`silver-catalog-v3`，约 8.2 MiB，纯文字结构化索引，不含扫描图或 PDF 原件）：

| 内容分区 | 当前收录 | 说明 |
|---|---:|---|
| **胶片正式专题 (`film`)** | 53 | 含柯达、富士、伊尔福、爱克发、福马、ORWO 及国产乐凯、公元、上海、代代红等正式专题 |
| **胶片故事 (`story`)** | 50 | 四辑中文胶片史与工艺旁注（[第一辑](docs/film-stories.md) · [第二辑](docs/film-stories-02.md) · [第三辑](docs/film-stories-03.md) · [第四辑](docs/film-stories-04.md)） |
| **品牌档案 (`brand`)** | 22 | 国内外胶片厂商与档案入口 |
| **包装实物展签 (`packaging`)** | 66 | 原生文字展签卡片（保留原始有效期、张数冲突与目录对照） |
| **只读工艺卡 (`process`)** | 33 | 含反转研究记录、作者试验参数与失败观察（只读不可执行） |
| **影视参考作品 (`work`)** | 10 | 明确限定片场与出处范围的用材线索 |
| **原始目录行 (`raw`)** | 8,710 | 完整保留 12 个原始字段、物理行号与重复指针 |
| **可追溯事实 / 双向关联** | 1,385 / 381 组 | 全量可解析断言 ID 与双向互逆关系 |

---

## 🚀 快速运行

> 推荐使用支持内置 `node:sqlite` 的 **Node.js 24 LTS** 或更高版本。

### 1. 网页端本地预览

```bash
cd film-wiki-app
npm ci
npm run web
```

打开浏览器访问 `http://127.0.0.1:8090/`（如需更换端口可运行 `PORT=8093 npm run web`）。
本地预览自动配置 `COOP/COEP` 隔离响应头以支持 Expo SQLite WebAssembly；语音识别、系统通知与原生单调时钟需原生开发构建体验。

> 💡 **首次体验建议**：在资料馆中搜索 `HP5` 或浏览 `故事` / `包装`，然后点击任意胶片进入「建立这一卷」，在准备页底部体验「查看空罐演练」（不装片、不加药液即可完整体验倒计时、超时与归档闭环）。

### 2. 类型检查、单元测试与离线 E2E 验收

```bash
cd film-wiki-app
npm run verify                             # TypeScript 检查 + 76 项领域/目录/管线/计时器单测
npm run qa                                 # 需另一终端已启动 npm run web 与本机 Chrome
PREVIEW=http://127.0.0.1:8090/ node scripts/qa-library.mjs   # 33 项断网资料馆 E2E 回归
```

### 3. 原生开发构建（iOS / Android）

```bash
cd film-wiki-app
npm ci
npm run native                             # 锁定 Expo bare 56.0.38 模板生成原生工程
# iOS:     cd ios && pod install && cd .. && npm run ios -- --device
# Android: npm run android -- --device
```

---

## 🔄 资料库内容更新管线

当数据侧继续挖掘并产出新版离线库（如 `assets/catalog-v4.db` 或同版本增量更新）时，无需修改前端代码：

```bash
cd film-wiki-app
npm run catalog:status                     # 查看当前生效版本与 assets/ 下所有候选库对比
npm run catalog:check                      # 只检不切：完整性、安全净荷、旧 ID 兼容、证据链校验
npm run catalog:sync -- --latest           # 校验通过后自动切换单点绑定并按需破缓存
npm run catalog:publish -- --latest        # 一键发布独立离线数据包到 GitHub Releases（供 App 热更新）
npm run catalog:sync -- --use v2           # 随时一键安全回退至 v2（保留用户记录库）
```

详见 [内容更新管线文档](film-wiki-app/docs/CATALOG_PIPELINE.md)、[内容文风与边界规范](film-wiki-app/docs/CONTENT_STYLE_RULES.md) 与 [资料馆联调单](film-wiki-app/docs/CATALOG_HANDOFF.md)。

---

## 📖 数据来源、引用与开源署名

本项目严格区分**应用源码**与**离线只读资料数据**的来源与权利边界；所有第三方图像、原厂 PDF 扫描件均**不随仓库或应用包分发**，仅保留书目元数据、定位页码、校验指纹与中文事实摘要。

### 主要开放数据与档案来源

1. **The Big Film Database / Open-source-film-database**
   - 版权与作者：© 2018 Dxdatabase
   - 仓库与固定快照：[dxdatabase/Open-source-film-database](https://github.com/dxdatabase/Open-source-film-database)（`film_database.csv`，commit `0b8c630e8b4ae318f8d78e41413aa154b0493198`）
   - 许可协议：[**CC BY-SA 4.0**](https://creativecommons.org/licenses/by-sa/4.0/)
   - 派生与修改说明：本项目保留 8,710 行原始目录及 12 列原值，新增中文检索、重复行指针、来源定位、原厂文献补记、反转研究摘要、故事与双向关联，派生的离线 SQLite 阅读库（`film-wiki-app/assets/catalog*.db`）沿用 **CC BY-SA 4.0** 协议并在库内 `provenance` 表与 App「设置 → 资料版本与署名」中保留完整署名。
2. **Film Packaging Archive (FPA)**
   - 仓库与固定快照：[dekuNukem/Film-Packaging](https://github.com/dekuNukem/Film-Packaging)（commit `a1bc0a518350e336d94fc4cc9b8cf5f18884a3a7`）
   - 使用范围：仅引用已校验 CSV 中的件号 UUID、品牌、规格、贡献者与有效期文字信息构建原生文字展签；**不打包或分发原仓库扫描图片**。
3. **厂商公开技术资料与历史文献**
   - 涵盖 **Kodak Professional / Kodak Alaris**（E-4050、E-4040、E-7022、Gold 120 FAQ、F-4017 等）、**ILFORD Photo / HARMAN**（HP5 Plus 等）、**Fujifilm**（AF3-207U、AF3-0249E 等）、**Foma Bohemia**、**ORWO / Filmotec**、**Polaroid** 以及国产胶片工业档案与公开文献（**乐凯 Lucky、公元 Era、上海 Shanghai、保定代代红** 等）。
   - 每条引用均在 [SOURCES.md](film-wiki-app/docs/SOURCES.md) 与应用内来源页注明原件标题、版次、页码、外部链接与 SHA-256 指纹，原件 PDF 不入库。
4. **编者故事辑**
   - [第一辑](docs/film-stories.md)、[第二辑](docs/film-stories-02.md)、[第三辑](docs/film-stories-03.md)、[第四辑](docs/film-stories-04.md) 均为基于上述可核查出处撰写的中文短文，每篇附出处索引与证据边界说明。

### 安全与商标声明

- 本应用内置的所有资料与工艺研究卡均为**只读参考资料**，不构成化学操作建议、安全指导或配方保证。用户自行录入的冲洗配方与暗房操作须自行核实化学品安全数据表（SDS）与防护规范。
- 文中涉及的胶片品牌、型号与商标名称均归其各自权利人所有，仅作历史与技术资料标识用途。

---

## 📄 开源协议

- **应用源码、脚本与测试**：遵循 [MIT License](LICENSE)。
- **离线只读资料库 (`film-wiki-app/assets/catalog*.db`) 与派生整理内容**：遵循 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，完整上游署名见 [NOTICE](NOTICE) 与 [SOURCES.md](film-wiki-app/docs/SOURCES.md)。

---

## 🗂 工程结构

| 路径 | 说明 |
|---|---|
| [film-wiki-app/App.tsx](film-wiki-app/App.tsx)、[src/ui/](film-wiki-app/src/ui) | 应用主导航、3D 暗房货架、纸盒与展签展示、录卷、配方、审阅、设置与归档界面 |
| [film-wiki-app/src/catalog/](film-wiki-app/src/catalog) | 只读 SQLite 检索内核、单点版本绑定 `active.ts` 与清单 `manifest.json` |
| [film-wiki-app/src/domain.ts](film-wiki-app/src/domain.ts)、[src/storage.ts](film-wiki-app/src/storage.ts) | 领域校验、快照冻结、演练与本地个人记录库 `silver-journal.db` |
| [film-wiki-app/src/planner/](film-wiki-app/src/planner) | BYOK 模型适配器（Chat Completions / Responses）、工具约束与预算控制 |
| [film-wiki-app/src/runtime/](film-wiki-app/src/runtime)、[modules/film-clock/](film-wiki-app/modules/film-clock) | 暗房运行状态机、语音/通知提示与 iOS / Android 原生单调时钟模块 |
| [film-wiki-app/scripts/](film-wiki-app/scripts) | 数据导入器、内容更新管线 (`catalog-pipeline.mjs`)、本地预览与 Playwright 验收脚本 |
| [film-wiki-app/docs/](film-wiki-app/docs) | [验收记录](film-wiki-app/docs/ACCEPTANCE.md)、[运行边界](film-wiki-app/docs/CONTRACTS.md)、[数据来源](film-wiki-app/docs/SOURCES.md)、[内容管线](film-wiki-app/docs/CATALOG_PIPELINE.md) |
