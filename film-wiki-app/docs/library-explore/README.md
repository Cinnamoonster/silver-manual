# 银盐手册 · 资料馆探索与对读验收

2026-12-15 · 数据 `ffe76f9` · 前端 `ee07565` · [联调单](../CATALOG_HANDOFF.md) · [来源与许可](../SOURCES.md)

## 从首页开始读

| 入口 | 实际交互 |
| --- | --- |
| [精选](web/work-home.png) → [下一款材料](web/featured.png) | 滑动或点箭头切换胶片，点图读专题。下方依次可看同册对读、反转试验、作品用材和历史年表。未对应到确切材料的卡片使用中性纸签 |
| [手册对读](web/compare.png) | 从 S027 的 27 张历史专题中选两张。选择左栏或右栏，再按型号或标记查找。仅显示明确引用该手册的事实，逐行对照感光标记、规格、用途和工艺，保留版次与定位。打开专题后返回保留选项 |
| [查 CH](web/compare-shared.png) · [换成 NEOPAN](web/compare-missing.png) | 三个共用 CH 的条目先于品牌子串命中，保持独立。找不到条目时保留当前两栏。缺项提示「未收录」，不从名称推断 |
| [工艺主题](web/topics.png) | 六个主题来自现有工艺标签。可在关键词下进一步缩小范围，清除主题保留关键词。当前版本按完整主题词查找，六组结果均与标签归属一致 |
| [5207](web/section-links-film.png) · [AEROCOLOR](web/aero-film.png) | 先读用途、特点与有依据的适用范围。技术资料可以展开，单条查看证据。过程概览、研究记录、关联阅读、出处分别定位。资料馆列表和最近四层详情保留阅读状态，更早的详情返回时可能从页首开始 |

## 实库联调

类型检查和 48 项测试通过。Chrome 159 在 320 × 640 和 390 × 844 两种手机视口运行 17 组交互，全部通过，缺数据 0 组，失败 0 组。每组在独立临时环境载入应用与阅读库，随后断网。复用上一轮截图的条目已逐文件比对，两轮 PNG 字节相同。

| 路径 | 核对结果 |
| --- | --- |
| [原始目录](web/raw-101.png) · [出处](web/source-101.png) | 每次取 26 条，显示 25 条。两类列表各连续检查五页，可打开第 101 条，返回位置正确，换词复位。另以相同参数只读遍历 349 页目录和 6 页出处，8,710 个原始行 ID 和 131 个出处 ID 无遗漏、无重复。目录行数不代表乳剂数 |
| [炮塔400](../library-v2/web/aliases-炮塔400.png) · [金200](../library-v2/web/aliases-金200.png) | 分列 Portra、Gold 目录线索，保留检索词，收藏中可按别名再查 |
| 富士 Velvia [100](web/velvia-fuji05-fujichrome-velvia-100.png) 和 [100F](web/velvia-fuji05-fujichrome-velvia-100f.png) | 标记、规格、用途和美国版年份分列。另用只读接口核对 S027 共 351 种双卡组合，引用均能解析出版本与定位。界面抽测换栏、行高对齐、缺失标记、共用标记及返回 |
| F008 → proc-orwo-un54 → [S033](web/orwo.png) | 可分别查阅两份德文资料和一份英文镜像的原件信息。认证日期与规程版次分开 |
| F004 → [proc-foma-reversal](web/foma.png) | 新旧版本再曝光相同，保留 B2 形态等差异 |
| [F001 证据](web/bookmarks-citation.png) → [proc-5207-reversal](web/section-links.png) | 同一作者的[扫描](../library-v2/web/5207-5207-20250506.png)和[翻拍](../library-v2/web/5207-5207-20251220.png)分开，缺失 EI 不补值 |
| F002 → [proc-aero-hybrid-reversal](web/aero-records.png) | 五个概念阶段与七条记录分别跳转。逐条核对参数、单位、否定值、[失败报告](../library-v2/web/aero-AERO-20250409.png)、[原文 1:15](../library-v2/web/aero-AERO-20250511.png) 和缺项。另核对 [200T 时长未说明](web/blank-duration.png) |
| [S038 → 5294](web/chronology.png) · F011 → [W001](web/work.png) → S047 | 仅展示年表章节与条目位置，5738 标注待核。作品可回查材料及出处 |

## 覆盖与离线

- Android 16 ARM64 项目专用模拟器，飞行模式、同包名、同内测签名，从前一版 v2 覆盖安装本轮构建。核对已安装 APK 指纹，完成[首页](android/home.png)、[输入 CH](android/shared.png)、[切换 NEOPAN](android/compare-neopan.png)、[原 HP5 收藏](android/bookmark.png)和[原空罐档案](android/record.png)回看。APK 签名 v2、v3 和 16 KB 对齐检查通过。内测包 SHA-256 为 `e5ad0d43e04d53598f126c153db90b59754572dd5fa4f019bcbca555ead8c535`。
- Chrome 另在相同站点从旧 v1 构建切到本轮 v2，加载新版后断网。旧 HP5 收藏仍可按 ID 打开。升级前后导出的 1 卷、1 个实验配方、2 份计划、2 次运行与 2 份结果逐字段相同。覆盖升级及全量遍历为单独验收，未写入个人档案。
- 完整手机回归走通建卷、空罐超时、保存回看、手工配方缺项拦截、规划恢复、中断、时钟异常、终止和导出。规划使用本地协议测试替身。未验证真实模型服务、实体手机、iOS 原生和外部链接现时可用性。
- 阅读库沿用 `CATALOG_DATABASE` 和包内 `assets/catalog.db`，个人库沿用 `silver-journal.db`。数据和署名按 [SOURCES.md](../SOURCES.md) 保留。胶片物件为示意，未增加原厂 PDF、样片或包装照片。33 张工艺研究及 11 条观察只读，可执行化学预置仍为 0。

## 给数据会话的反馈

以下仅为接口需求，沿用[上轮反馈](../library-v2/README.md#给数据会话的接口反馈)中的版本、DX、语种及关系建议。

| 条目 ID 或查询词 | 当前数据 | 期望字段或语义 | 界面用途 |
| --- | --- | --- | --- |
| T1 · F001、F002 | related 为相同结构的摘要，原定工艺和作者试验均可出现 | 关系类型、适用材料版本、支撑关系的 assertion_id，未证实的关系标为待核 | 将原厂指定与作者试验分开阅读 |
| T1 · S027 / fuji05-neopan-100-acros、fuji05-neopan-400-professional、fuji05-neopan-1600-professional | 均有感光标记、规格和用途，缺手册标记及工艺举例 | 若原件有记载请补原文和页码，若无则区分原件未列、尚未提取、待核 | 对读缺项时说明原因，防止误以为某种处理不适用 |
| T2 · 反转 / proc-aero-hybrid-reversal | Summary 中无记录数，当前需打开候选详情才能知道该条有 7 条记录 | 可选的 observations 数量及作者记录的筛选条件，与详情保持一致 | 首页减少同步查询，列表可直接筛选含实测记录的工艺 |
| T2 · S027 / CH、CZ | 标记在 tags 和事实中，多个不同名称共用相同标记 | 带有来源、市场及版次的标记字段，保持多对多，不作为唯一键 | 支持跨手册精确查找，避免同号误合并 |

## 重跑界面验收

在 `film-wiki-app` 目录使用项目已有依赖、Node.js 22.18 以上和本机 Chrome。第一终端执行以下命令。

```sh
npm run verify
PORT=8135 npm run web
```

第二终端在相同目录运行。截图写到新建的临时目录，控制台会打印路径。

```sh
PREVIEW=http://127.0.0.1:8135 node scripts/qa-library.mjs
```
