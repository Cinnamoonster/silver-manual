# 资料馆联调单 · v3 国产胶片史

2026-12-16　新增底稿 `887e128`，主体数据 `ccf15ac`，本单随逐件引文及最终校验指纹一起交付，在已合入的内容管线 `3a24354` 上构建。主工程现选 v3。这里只报告本机离线查询、数据与绑定校验，安装包和真机验收待前端执行。Gemini 负责设计，个人记录和预设保持原分工。

## 可直接转给前端会话

> 请接入含 `ccf15ac` 和本联调单的主线，核对 `npm run catalog:status` 中 v3 的 SHA 前八位为 `ad4dbd1b`。只使用已有 ACTIVE_CATALOG 和 Catalog.search、get、assertions。断网试「上海 GP3 400」「乐凯 C200」「代代红 5241」「公元 PSS」「亚运会」，同时展示正式专题和单独分页的原始线索。通过第五参 story、brand、packaging 取摘要，点开再用完整 ID 取详情。正文在 facts 的正文项，避免重复显示摘要首句。沿 related、sources 和 links 反查，关系须保留 label、scope、evidence_ids，证据查看 conditions 和 conflicts。把代代红与乐凯分开，勿将档案分类当盒面确证。保持研究只读，缺图用文字展签。按下表检查升级、回退和收藏，反馈平台、稳定 ID、实际值、期望及用途。数据错误交还数据会话。

## 实际接口与切换

| 用途 | v2 回退基线 | v3 当前资源 |
| --- | --- | --- |
| 唯一打包资源 | `assets/catalog.db` | `assets/catalog-v3.db` |
| SQLiteProvider 的 databaseName | `silver-catalog-v2.db` | `silver-catalog-v3-ad4dbd1b.db` |
| 版本及字节数 | 2，7,667,712 B | 3，8,564,736 B，较 v2 增加 897,024 B（11.70%），较上批增加 249,856 B |
| 领域分类 | film、process、work、source、raw | 仍是五类。source 的可选 section 区分故事、品牌、包装 |
| 详情关系 | sources 和 related | 两者继续返回摘要。可选 links 提供带证据的具体关系。没有该字段时保留原有关联 |

接口与上批 v3 完全一致。App 已从 [active.ts](../src/catalog/active.ts) 引用单份资产，版本核对见 [manifest.json](../src/catalog/manifest.json)。`catalog:status` 首行 Active 给出带哈希的实际文件名，下方资源列表只显示基础名。在 `film-wiki-app` 执行 `npm run catalog:sync -- --use assets/catalog-v3.db --rev-hash` 可重新选择本版，回退用 `npm run catalog:sync -- --use v2`。再次切入 v3 时也保留 `--rev-hash`，同哈希重复同步或从 v2 切回时，省略它可能复用旧文件名。无需手改 App.tsx。个人库 `silver-journal.db` 独立保留。回退后新 ID 的 get 可能为 null，保留原有收藏引用。

```ts
const topics = catalog.search('金200', 'film', 26, 0)
const clues = catalog.search('金200', 'raw', 26, 0)
const labels = catalog.search('金200', 'source', 26, 0, 'packaging')
const notes = catalog.search('乐凯', 'source', 26, 0, 'story')
const brands = catalog.search('公元', 'source', 26, 0, 'brand')
const article = catalog.get('story-13')
const body = article?.facts.find(f => f.assertion_id === 'story-13:body')
const link = article?.links?.find(r => r.id === '96dd905b730e446fbe34b5daef15ac3c')
const claims = catalog.assertions(link?.evidence_ids ?? [])
```

- 摘要按 26 取 25，下一页 offset 加 25。各分组独立分页。v2 带第五参返回空列表。空查询按专题分页共 53 条，可据已有 subtitle 的材料类别做分类。黑白 15、彩色负片 24、反转 13、电影 7，允许交叉。普通全文检索也会搜到解释文字，不宜拿来统计类别。
- `get(id)` 中的 `links[]` 形如 `{id, relation, label, scope, direction, evidence_ids}`。id 指向另一端，可在 related 或 sources 中找到。direction 为 forward 或 reverse，表示从哪端阅读，不能用来推断因果。点击证据再查 assertions，每次至多 64 个 ID，可跨条目。保留原有的单纯出处引用，不要求每条都有 links。
- `same` 留给已确认同版，本批零条。`candidate` 是候选，`different` 只说明给定范围的差异，`series` 仅同系列，`context` 为背景或对读，`documented` 仅在文献或实物记载的范围内成立。禁止沿多条关联传递身份。事实上的 conditions、conflicts、locator、version 与来源应随文可查。
- 编号、目录行号和外部短后缀都不能作搜索型号或对象 ID。实物使用固定快照第 0 张扫描的完整 32 位 UUID。故事、品牌的 url 可空，文献 URL、展签链接仅作联网延伸。奇特的 ISO、EI、有效期、标准号、代次和订货日按各自标签读，不据此推生产年。缺图只显示文字。

## 本批断网验收

| 入口 | 上批 v3 | 本批可复现的路径及用途 |
| --- | --- | --- |
| 上海 GP3 400 | 0 专题 | `film-gp3-bw400`、`film-gp3-color` 各一张，独立 raw 命中 L7748、L7751。两款同为 135-36，只有彩色款连 `proc-c41`。在 `story-40` 比材料，`story-41` 看货号与规格 |
| 上海 GP3 100 | 1 件 127 包装 | `film-gp3-127` ↔ `0e16f7ae50164c658acd22b8d62e52aa` 为候选，和 `film-gp3-220` 异规格。L7752 的图上只见 120，保留 220 线索。看 `story-38`、`story-39` 比画幅、张数和背纸 |
| 公元 PSS、韩志光 | `era` 只有一组目录对照 | 搜公元得 5 篇故事、5 条目录，PSS 指 L1777 和 `story-33`。沿 `story-34`、`story-36` 到 `work-han-2006`。摄影家为公元做过样照，展品拍摄卷种未定。看 `story-35:body` 的 conflicts 区分试制和投产 |
| 蚕花姑娘 | 0 作品 | `work-can-hua-print` ↔ `story-37` ↔ `ref-sh-1964`，试印正片只证实洗印环节，上海按地域对读 |
| 代代红、狐狸打猎人、5241 | 故事 17、18 | `daidaihong` → `film-ddh-negative` ↔ `work-fox-1978`，原底证据回 `C24`。正片 `film-ddh-positive` 连 `story-18` 和罐标故事 `story-42`，与摄影原底分开。片边 DDH 来自另一段样本 |
| 乐凯 BR100、亚运会 | 一只 BR100 外盒 | `film-lucky-br100` → `work-games-1990` → `ref-games-1990`、`ref-br100-1990`。按 1990 年同日两版限定照片范围。搜「乐凯 GBR100」只有目录和故事线索，无正式专题。看 `story-44` 的 conflicts 与 `ref-zou-2026`，看 `story-43`、`story-45` 读张雅心和邹竞 |
| 乐凯 C200 | 2 件、0 专题 | `film-lucky-c200` 首位，5 件展签，精确 raw 为 0。已读到 C200 内页的彩虹盒 `417dc63303e24ed58b36a4fbe55ab0cc` 和马年盒 `42a87df7b7af411488e419c49eaafaae` 为 135-36。另有 120 的 `c6cdb442b65a4e83ac71331c8fffe6f8`。两件档案称 C200、实物另题的 `4986ebbbced349e880b7dd92d9649c6c` 和 `698e4d8dc2ef4a5d8ea7c8d0e0d9f727` 只作背景对读，见 `story-49`、`story-46` |
| 停产、重新发售、乐凯 C400 | 0 专题 | `story-47` ↔ `story-48` 分清停产决议、有效期和发售。天气表对照由 `story-50` 回 `film-lucky-c400`、`64c1b1b53d274a4cbe3b3d41d9c7a02c` 与马年 C200，展会日期不能当生产日期 |

**前端兼容**　实测 `boxPalette` 把以「代代红」开头的标题标为 LUCKY。本批用 Film Atlas 的品牌拼法 Daidaihong 作两张专题主名，中文保留在副标题、品牌和检索中，实际输出 DAIDAIHONG。若前端改回纯中文主名，应先让 `film-ddh-negative` 与 `film-ddh-positive` 独立识别。包装没有图像授权推定，继续使用原生展签。故事 02、03、10 可复用 mail、cinema、roll 三个展项。

## 既有路径回归

| 入口或查询 | v2 现值 | v3 期望语义与用途 |
| --- | --- | --- |
| 炮塔400、Portra 400 | 0 专题 | `film-portra-400` 首位，5 件候选，`story-29` → `doc-e4050`。2016 年表 `doc-e4050-2016` 与 2025 年表片基不同，`doc-e4040` 另列 NC、VC。查到起始年 1998 的目录行仍是候选 |
| 金200、Gold 200 | 0 专题 | `film-gold-200` 首位，5 件候选。135 印相例回 `doc-e7022`，两件 120 都回 `doc-gold-120`。从 `story-30` 看背纸和地区订货日期 |
| 富士 C200、Fujicolor C200 | 0 专题 | `film-fujicolor-c200` 首位，3 件。2 件候选，`5f2a25eea5ed4846862cce7ae96c2585` 是 24 张装，和 `doc-af3-0249e` 的 36 张不同。看 `story-31` 区分 CA24 和张数。L2604、L2811 各自保留 |
| Tri-X 400、400TX | 0 专题 | `film-tri-x-400` 首位。按 Tri-X 400 查 5 件候选。另有旧 TX 135 `4064ecb41a56469a8c8aebb32e7dd9af`，仅同系列，接 `story-16`。`story-32` 可对读 400TX、320TXP。标称 ISO 400 与增感 EI 分列 |
| 亢奋、可怜的东西 | 已有作品和来源 | `story-03` ↔ `F011` ↔ `W001` / `W002` ↔ `S047` / `S048`。第一部具体负冲药浴未定。第二部可回 `proc-e6`。Portra、Gold、Fujicolor C200 可从 `proc-c41` 反查 |
| HP5+ | 已有原厂卡 | `story-10` ↔ `pdf-hp5` ↔ `doc-hp5`。片边编号见原厂，张数示例见 `S027`。同名 120 和 135 包装均为候选 |
| 黄信封、试用卷 | 只有档案来源 | `S005` ↔ `483191da2aa742bba3343cbe9f296477` ↔ `story-02`，可追历史工艺背景 `proc-k14`。`story-13` ↔ `96dd905b730e446fbe34b5daef15ac3c` 可看四张与两张的冲突 |
| 公元、汕头 | `S099` 缺少条目回链 | `S099` ↔ `era` ↔ `story-01` ↔ `row-1cb73ee8e8de1a47a09574824263d275ad8d15bcd8c25cd119ffcbfe05817834`。可定位经销商、图名和技术文字，未确认具体生产线 |
| 四种文字、代代红、5241 | 资料分散 | `story-14` ↔ `cd7927f99b904e108562dd8d7cb7a71c`。沿故事可到 `story-17`、`story-18` 和 `C24`。不能把片边样本写成影片原底，也不能因同号跨厂归并 |

**验收口径**　手机库共 9,104 条。本批新增 55 条，含 9 张专题、4 条作品或展览记录、18 篇短文、1 个品牌、5 件包装和 18 个文献入口。全库共 50 篇故事，其中 43 篇能直接回到胶片、作品、实物或原始目录。另 7 篇从品牌、故事或文献阅读。22 个品牌入口包含 FPA 20 家、公元与代代红。研究库 616 件包装中有 66 件获选为文字展签。没有发行扫描图、Logo、PDF 或 HTML。统计和构建见 [SOURCES.md](SOURCES.md)，查询断言见 [reading.test.ts](../tests/reading.test.ts)。

---

# v2 基线与旧版交接记录

以下保留原联调记录，仅供核查 v2 行为。切换方法与当前数值以上方为准。

**数据已就绪，可以直接接线。** 本批 `assets/catalog.db` 对应 `silver-catalog-v2.db`，包含 40 张专题、33 张工艺卡、6 件作品、131 个来源和 8,710 行目录。原件范围与重建方法见 [SOURCES.md](SOURCES.md)。当前阅读库已导出版本常量，已安装应用切换及界面验收由前端负责。

## 给前端会话的提示词

> 你负责「银盐手册」资料馆的展示与交互。我和数据会话共用工程，先看 git status、这份联调单及 src/catalog/index.ts。保留其他会话的未提交改动。你负责 src/ui/Library.tsx、需要的展示组件、App.tsx 的阅读库接线和界面回归。数据会话独占 scripts/import*.mjs、src/catalog/、assets/catalog.db、tests/catalog.test.ts、docs/SOURCES.md 和本单。不要自行跑 import、手改库、复制 JSON、另建模型库或改个人库。只提交自己负责的文件。
>
> 先用现有 Catalog.search(query, kind, 26, offset) 做分页。每页展示 25 条，额外一条仅判断还有下一页，offset 按已展示数量累加。查询或分类变化时复位，收藏单独处理。区分「胶片专题」「目录线索」「出处」，不要把原始行当作独立胶片。保留带关键词的全部检索与分组入口。详情先给一句用途、适用版本和两三条有辨识度的事实，其余按需展开。每条事实能看到出处与限制，工艺页可看作者试验和失败记录。保留收藏、建卷和返回位置。
>
> 从 ./src/catalog 导入 CATALOG_DATABASE，替换 App.tsx 里的 silver-catalog-v1.db 字面量，保留 require('./assets/catalog.db') 和 silver-journal.db。按下表接扩展字段，空数组就隐藏区块。只读研究不得生成配方或送入计时器。使用真实库跑下列样例并报告截图、失败项和测试平台。接口缺口请在前端会话回复「条目 ID / 查询词、现有值、期望语义、界面用途」，交由用户转给数据会话，避免双写。

## 联调协议

- 数据版本以 src/catalog/index.ts 导出的 CATALOG_DATABASE 和提交的 assets/catalog.db 为准。旧库也能走现有查询。切换 SQLiteProvider 文件名由前端完成，单独替换资源不会更新已安装的阅读库。
- 五种 Kind 不变。Summary 返回 id、kind、title、subtitle、summary、tags。Catalog.get(id) 可能返回 null。用 id 导航，不能拆标题猜片号。来源页的 url 指向外部原文，离线可读的是中文摘要和定位。
- 详情用 catalog.assertions(article.facts.map(f => f.assertion_id)) 一次读取，按 id 对齐。展示 status、conditions、conflicts、locator、version、source_ids 及可选 missing_fields。空版本表示原件未标明。各字段不要拼成一大段重复的小字。
- 新字段均在 Article 上。类型定义以 src/catalog/index.ts 为准。早期前端可先用现有 facts、related、sources 和 questions，不要提前用假数据填满屏幕。
- 从胶片页沿 related 的 process 条目查看研究记录，记录只挂在对应的工艺页。例如 F001 → proc-5207-reversal。来源卡中的 documents 允许一对多。新富士卡可用中性示意，不能把旧卡的包装、片号或 ISO 套上去。summary 与事实正文相同时，正文只显示一次并保留出处。

| 字段 | 放在哪里 | 含义 |
| --- | --- | --- |
| stages | 工艺页「过程概览」 | 仅概念阶段名称，不保证完整，不显示启动按钮 |
| observations | 工艺页「相关记录」 | 每条保留作者、日期、材料、结果、缺项和关联的 assertion_id。parameters 按 label、value、unit 展示，null 写「原文未说明」，保留 false 和 0，不重算配比 |
| documents | 来源页「原件与版次」 | 按 title、version、pages、basis、url 区分原件和镜像。sha256 可折叠。PDF 未随包发行 |
| chronology | S038 年表来源页 | code 对应若干 locators，每个 year 是年表章节，bullet 是条目序号。needs_review 为真时标记待核。显示为文献线索，不推定上市年份或对应现代同号材料 |

## 联调样例

| 路径 | 验收结果 |
| --- | --- |
| 原始目录 → 连续加载 | 第 101 条仍可打开，无重复 ID；换词复位。来源页签也能翻过 100 |
| 搜炮塔400、金200 | 能看到相应 Portra、Gold 目录线索，不能把多个版本合并为同一乳剂 |
| 搜富士 Velvia → 100 / 100F | 历史版次、片号与规格分别显示，不能标作在产 |
| F008 → proc-orwo-un54 → S033 | 区分两份德文规程与英文镜像，认证日期不作规程有效期 |
| F004 → proc-foma-reversal | 显示新旧说明再曝光相同及已核实的版本差异 |
| F001 → proc-5207-reversal | 同一作者两次记录，扫描和翻拍分开，未知 EI 不补值 |
| F002 → proc-aero-hybrid-reversal | 七条记录，含失败情形，原样保留 1:15 和缺项 |
| S038 → 5294 | 只显示历史提及位置，不当成 F011 的上市日期 |
| 覆盖升级与断网 | v2 新资料可见，旧收藏、卷、配方和历史快照不丢失；旧资料 ID 可回看 |

## 数据整理顺序

1. **本批** 固定本地原件与结构化增量的指纹，先改过期结论，再在同一个导入器内合并有出处的增量。保留旧 ID，核对来源、工艺和实验三者的引用，验证无执行入口。先用一批有原厂页码的富士历史材料做扩展样本。
2. **下一批** 优先补 Portra 400、Gold 200、C200、Tri-X 400 等常搜型号。按「厂商与代际 → 型号 → 规格 → 目录行」复核，把贴牌、分装、同名异版留为候选。先检查实际原件再写用途、曝光条件、幅面、原定工艺和出处。缺原件时只保留目录命中。
3. **扩展批** 用同一标准逐批扩大到 50–100 张有依据的专题。按可追溯事实、常搜词正式命中、已核目录关系和未解冲突统计覆盖。每批核对旧收藏与来源可达性，不以原始行数或自动聚合数充当产品数。

### 下一批复核样本

以原 CSV 物理行定位，交接包版本固定。下表只提供调查入口，不能直接当成确认关系。

| 型号 | 优先核对的目录行 | 主要分歧 |
| --- | --- | --- |
| Portra 400 | 4891–4896、4997–5002 | 分开 NC、VC、UC、400BW、散装和换代记录，12 行制造商字段均为空 |
| Gold 200 | 4379–4392、4433 | 135 与 120、不同代次和地区包装；Royal Gold 和 Super Gold 分列核对 |
| Fujicolor C200 | 2604、2811 | 原名和地区标签，不能从 C200 子串推定 SUPERIA 200、HDC200 或 SC200 |
| Tri-X 400 | 5025、5026、5535、5695 | 分开包装差异、400TX 标记、SO-517 特殊编号和试验 EI |
