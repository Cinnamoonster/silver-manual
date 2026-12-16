# 阅读库与发行范围

## 构建和核对

当前 App 通过 [active.ts](../src/catalog/active.ts) 绑定一份 `assets/catalog-v3.db`。v2 的 `assets/catalog.db` 保留为回退基线。使用已提交资源时无需重建。切换和验收见[联调单](CATALOG_HANDOFF.md)。下列为重建 v2 的两组本机输入，v3 另需本文后列的包装快照、文献和故事稿。

1. 将交接包解压到 `reference/developer_handoff_v1.0/`。
2. 准备 `reference/research-2026-12-15/`，以下文件放在该目录第一层，保留文件名。所有研究原件均仅存于本机离线目录，构建及运行期间均不连接任何云盘服务。

| 档案目录 | 本地增量输入 |
| --- | --- |
| `02_DeepResearch_Vault/Film_Wiki/04_Source_Index/` | `source_assets_manifest.json`、`source_assets_manifest_v03.json`、`source_assets_data_proposals.json` |
| `04_Heavy_Artifacts/Film_Wiki/02_Datasets/` | `v0.2/new_evidence.json` 和 `v0.3/kodak_chronology_code_audit.json` |
| `04_Heavy_Artifacts/Film_Wiki/01_Originals/` | 各厂商子目录中的 21 份增量 PDF。S059 和 S100 与交接包中的 AHU、5207 文件分别同哈希，直接复用交接包原件 |

在 `film-wiki-app/` 下使用支持直接导入 TypeScript 的 Node.js 22.18 或更新版本运行。测试只需已提交的数据库。

```sh
# 仅重建 v2 基线时使用
npm run import
node --import tsx --test tests/catalog.test.ts
```

原交接 ZIP 的 SHA-256 为 `913048ff024db67c7f93fef3020ce9dd65af5115c1dd802010400577b4f8a8b5`。导入器逐项验证 HANDOFF_MANIFEST 的 32 个文件、REFERENCE_INDEX 的 26 个参考文件及 4 份 PDF 的长度与 SHA-256，再核对行数、引用目标、不可执行标记及数据库完整性。在内存中构建，全部通过才替换阅读库。手机上的个人档案、用户配方和历史执行快照独立存储。

| 来自交接包的内容 | 数量 | 检索和显示口径 |
| --- | ---: | --- |
| CSV 原始目录行 | 8,710 | 目录观察，保留 7 条完全重复的额外行。不能据此推算乳剂、品牌或量产数 |
| 胶片专题 | 12 | 编者研究摘要，材料结构、批次和实际卷身份仍须区分 |
| 工艺卡 | 33 | 全部只能阅读，现成可运行配方为 0 |
| 来源索引 | 109 | 有核对说明的文献入口，含访问受限或只读过摘要的来源 |
| 作品条目 | 6 | 用材线索带有范围限制，求证以作品对应来源为准 |

## v2 合并结果

共 8,920 个条目。除上表外，`origin = 'supplement'` 包括 HP5 Plus、27 张富士历史卡、HP5 Plus 和 Cs41 的原厂入口以及 20 条研究与普查来源。最终为 40 张胶片专题、33 张工艺卡、6 件作品、131 个来源和 8,710 行原始目录。以下为条目内部的数据，不再计为新的胶片或工艺。

| 输入 | 合入内容及限制 |
| --- | --- |
| 25 份不同的本地 PDF | 五份增量 JSON 固定 SHA-256，原件按清单核验字节数与哈希。来源卡带版本、页数、URL 和校验值。只摘录选定事实。A005、A016、A019 三份未取回的文件不计入原件 |
| 12 条原件建议 | AP001、002 对应 F001 已有事实。005、007、009、010 更新原字段。003、004、011、012 新增带页码的事实。006、008 与 REV02-C05、C04 合并呈现 |
| 反转研究 v0.2 | 16 条来源引用复用 13 个已有引用位置，另增 3 个入口。12 条研究断言关联 11 条原厂或作者记录。保留作者、日期、原始配比写法、缺项和解释限制，不补齐未披露的条件 |
| 勘误 | ORWO 4185 与 4186 均已取得，另存不同版次的英文镜像。FOMA 两版再曝光相同，B2 形态等有差异。历史镜像对比沿用 v0.2 研究结论。另修正 2383、SCALA 和富士手册的查阅状态 |
| 普查 v0.3 | 24 条来源记录按 URL 复用，新增 17 个来源。S038 收录原文的 175 个数字串、352 处定位。未将缩写推演的 11 个代码升格。5738、5744 排印待查 |
| S027 富士美国版 AF3-207U | PDF 第 4–7、36 页含 10 款彩色反转、14 款彩负、3 款黑白负片。按该版手册分别记录感光标记、代表规格、用途和工艺线索。CH、CZ 存在共用，不据此合并 |

研究条目和实验记录一律不可执行。常规容量和扩容上限分别保留，不能用其估算某次实际剩余容量。未导入危险品与急救说明，未据此生成化学配方。

## v3 阅读库与复核方法

在 `3a24354` 引入的内容管线上，主体数据 `ccf15ac` 与本次逐件引文校订共用一份 v3 资产。两份自动生成的绑定文件随文稿指纹同步。单元测试直接读已提交的数据库。只有重建者需要本机研究原件。

```sh
# 在 film-wiki-app 下重建时执行这两行，单独验收时跳过
npm run import -- --reading
npm run catalog:sync -- --use assets/catalog-v3.db --rev-hash

# 校验已提交的资源、单一绑定、证据与回链
npm run catalog:check
npm run verify
shasum -a 256 assets/catalog.db assets/catalog-v3.db
```

| 项目 | v2 | 上批 v3 · b290110 | 当前 v3 · ad4dbd1b（文件哈希前缀） |
| --- | ---: | ---: | ---: |
| SQLite 文件字节数 | 7,667,712 | 8,314,880 | 8,564,736 |
| 条目 | 8,920 | 9,049 | 9,104 |
| 专题 / 工艺 / 作品 / 原始行 | 40 / 33 / 6 / 8,710 | 44 / 33 / 6 / 8,710 | 53 / 33 / 10 / 8,710 |
| 来源类总数 | 131 | 256 | 298 |
| 文献或档案 / 故事 / 品牌 / 包装 | 131 / 0 / 0 / 0 | 142 / 32 / 21 / 61 | 160 / 50 / 22 / 66 |
| 非原始行内的事实，有出处及定位 | 859 / 859 | 1,258 / 1,258 | 1,385 / 1,385 |
| 非原始行 detail.source_ids 去重 | 65 | 84 | 102 |
| 构建校验 PDF 数 | 25 | 33 | 34 |
| 带范围的双向关系 / 涉及原始目录行 | 0 / 0 | 268 / 71 | 381 / 85 |

- 未压缩文件较上批增加 249,856 字节，较 v2 增加 897,024 字节。连续两次重建 SHA-256 相同，均为 `ad4dbd1b762e826ceb17ff78e448b98df39265fd3e270eae28d63770c9a5672d`。v2 仍为 `0d8bae06b25b1e4b19d8a74c30ea00dad7833b49e746fb628ef7660b15e212cf`。真机占用及安装升级由前端验证。
- 净增 127 条事实。专题 33 条，作品 4 条，包装 53 条（含旧件 BR100 补录折页归属待核），故事正文 18 条，品牌 1 条，文献说明 18 条。50 则正文共引用 43 个不同的出处。来源统计排除来源卡自引及查询时生成的 49,874 个原始非空字段断言。1,385 条中仍有 658 条定位到交接包的 wiki_payload.json，属于可回查原稿、外部原件未逐一重核的资料。
- 上批 9,049 个 ID 及 268 对关系均可回查，8,710 行 12 列原始记录未变。补充了公元、上海 10 行限定别名，写入 v3 的 search_key。保留目录原名及独立身份，避免把南方盒标按经销商一概改称公元。原 v2 的 ID、事实、研究记录、重复指针和只读约束由测试逐项比对。
- 66 件包装中 64 件含有效期，2 件未定，4 件有明确冲突或待核断言。早期 35 件的 48 组对照继续保留。四款常用片的 18 件同名包装仍为 17 件候选、1 件异规格。新一批的 documented 限于明载的样本、型号或工艺。全库 762 个方向，零条 same，零条可执行研究记录。
- 通过 [reading.test.ts](../tests/reading.test.ts) 检查反向回查和证据断言。全部 76 项回归通过。检索词、实际 ID、适用范围和升级回退见[联调单](CATALOG_HANDOFF.md)。

### 第四辑本地原件与证据边界

[国产胶片史 18 则](../../docs/film-stories-04.md) 以公元、上海、代代红和乐凯为入口。研究档案 `reference/research-2026-12-15/editions/` 本次新增 17 份网页快照和 1 册会讯，共 17,653,362 字节。以 `<来源 ID>.html` 或 `ref-era-lin.pdf` 保存。原件仅在本地保留，未进入版本库。重建需要原来这批快照，重新下载的动态页面字节可能不同。[导入器](../scripts/import-reading.mjs) 的 captures 固定摘要，按原始字节复核，provenance.reading 仅带版本、指纹及说明。

| 一组证据 | 可回查范围 |
| --- | --- |
| 汕头 | [会讯第 40–41 页](https://www.chiuchow.org.hk/wp-content/uploads/2018/02/2013052539696485.pdf#page=22)、[韩志光年表](https://www.gdmoa.org/Exhibition/Exhibitions/2006/xgwd_2006/200607/t20060725_5776.shtml)及[展览前言](https://www.gdmoa.org/Exhibition/Exhibitions/2006/200607/t20060725_10786.shtml)已留档。[市档案馆](https://daj.shantou.gov.cn/daj/zdlyxx/202307/9d150d3f69ce4dff8f3146b61254e8eb.shtml)与[市政协](https://stzx.shantou.gov.cn/stzx/zxzczb/202607/2e96512813bf447f9a67ab51b74f7016.shtml)已在线核读，直接存档均返回 403，保留链接和定位。软片试制、批量生产与投产口径并列 |
| 上海 | [1964 年试印报道](https://cn.govopendata.com/renminribao/1964/09/25/2/#329444)与剑诚的 [127](https://shop.shjcfilm.com/products/shanghai-gp3-100-127)、[220](https://shop.shjcfilm.com/products/shanghai-gp3-100-220)、[黑白 400](https://shop.shjcfilm.com/products/shanghai-gp3-400-black-and-white-negative-film-35mm)、[彩色 400](https://shop.shjcfilm.com/products/shenguang-400-135-color-negative-film)各按具体材料和规格引用。两项十卷装货号来自存档页面的商品选项 |
| 保定电影片 | [Film Atlas](https://www.filmatlas.com/entry/608) 复用 C24，保存为 C24.html。电影原底、另一条片边样本、正片罐标分别举证。商标启用日期与[新京报回顾](https://news.ifeng.com/c/7faOTmM8T3o)的口径不同 |
| 画页与人物 | [张雅心自述](https://cn.govopendata.com/renminribao/1990/08/25/2/#880006)、[第 4 版署名](https://cn.govopendata.com/renminribao/1990/09/23/4/#849645)、[第 2 版说明](https://cn.govopendata.com/renminribao/1990/09/23/2/#849633)均按报纸文字转录引用。与[科普时报回顾](https://www.zgkpw.org.cn/newspaper/content_474127.html)的 BR100 / GBR100 分歧见故事 44。[邹竞报道](https://news.tju.edu.cn/info/1005/297059.htm)未把院士廊照片指定到某一卷种 |
| 乐凯彩卷 | [停产公告](https://www.spacechina.com/n25/n142/n162/n203053/n203057/c367692/content.html)、[重新发售现场](https://www.thepaper.cn/newsDetail_forward_31204921)、[C400 参展报道](https://www.spacechina.com/n25/n2014789/n2014809/c4661581/content.html)只确认相应事件。S005 的五件新增包装沿用原有实物快照，型号、说明书标题、标准号和有效期分开 |

### 既有 v3 输入

在上述 v2 文件之外，继续使用同一份 [FPA 固定快照](https://github.com/dekuNukem/Film-Packaging/blob/a1bc0a518350e336d94fc4cc9b8cf5f18884a3a7/film_packaging/database.csv) 的 `reference/visual-2026-12-15/fpa-commit.csv` 及 [35 件对照记录](../../docs/visual-audit/brand-samples.tsv)。FPA 提交为 `a1bc0a518350e336d94fc4cc9b8cf5f18884a3a7`。UUID 取同件第 0 张，贡献者、品牌与有效期取自已校验的 CSV。中文展签在 [reading-packs.mjs](../scripts/reading-packs.mjs)。原件读法见[第一辑](../../docs/film-stories.md)、[第二辑](../../docs/film-stories-02.md)、[第三辑](../../docs/film-stories-03.md)。仅将有两位编号、全角空格标题、单段正文与引用行的条目按编号提取。前端不必解析 Markdown。补充的三份网络出处是 [Macro 5 SLR 说明书](https://cameramanuals.org/polaroid_pdf/polaroid_marco_5_slr.pdf#page=8)、[重要科学技术史资料 00193](https://sts.kahaku.go.jp/material/2015pdf/no193.pdf)和 [Horaczek 的使用回忆](https://www.popphoto.com/polaroid-fade-to-black-film-made-photos-that-disappeared-way-before-snapchat/)，不计为新增本地厂商原件。

上批八份原件合计 17,054,757 字节。重建时按下表的文献 ID 保存为 `reference/research-2026-12-15/editions/<id>.pdf`。[film-editions.mjs](../scripts/film-editions.mjs) 记录每份的版本、页数、URL、SHA-256、核查日期和引用页码。导入器核对字节指纹，随库的 documents 只保留元数据。

| 对象 | 文献与适用范围 |
| --- | --- |
| Portra 400 | [doc-e4050](https://www.kodakprofessional.com/sites/default/files/2025-07/e4050.pdf) 与 [doc-e4050-2016](https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/e4050_portra_400.pdf) 的片基表分别引用。[doc-e4040](https://imaging.kodakalaris.com/sites/default/files/files/resources/KODAK-PROFESSIONAL-PORTRA160nc160vc400nv400vc800.pdf) 将 NC 和 VC 分列 |
| Gold 200 | [doc-e7022](https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/E7022_Gold_200.pdf) 的 135 印相例与 [doc-gold-120](https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/Kodak%20Professional%20Gold%20120%20FAQs.pdf) 的 120 五卷装问答适用范围不同 |
| Fujicolor C200 | [doc-af3-0249e](https://asset.fujifilm.com/www/id/files/2020-11/9bbcb0825d811738a63b4144942a333b/films_c200_datasheet_01.pdf) 对应生产编号 C74 起、135-36、片边代号 CA24。相近扩印条件不证明与 SUPERIA 200 相同 |
| Tri-X 400 | [doc-f4017](https://www.kodakprofessional.com/sites/default/files/wysiwyg/pro/resources/f4017_TriX.pdf) 说明 400TX 和 320TXP 的差别。[doc-kodak-lineup](https://kodakprofessional.com/sites/default/files/files/resources/Kodak%20Catalogue%20-%20Final%20-%20High%20Res%20%28Print%29.pdf) 用于核标称感光度和规格。未建立可执行的显影参数 |

## 标识、来源和检索

- [Dxdatabase CSV](https://github.com/dxdatabase/Open-source-film-database/blob/0b8c630e8b4ae318f8d78e41413aa154b0493198/film_database.csv) 对应快照日期为 2026-12-15。文件 SHA-256 为 `f750358a501b7dfd80ed3dffe7ed03d140b116df4fb5206de1faa7d763e80154`。按分号和 CSV 引号规则读取 12 列，跳过末尾空记录。保留物理行号（表头为 1）、Pic 文件名、Ava 和 reliability 原码及空字符串。缺值不推定为零或在产。
- 原始行的稳定 ID 使用 12 个原始字段按表头顺序组成的 JSON 数组的 SHA-256。完全相同的后续行另加出现序号并指向最早一行。ID、行号、Pic 和原始状态码不参与型号检索。旧的 DX05207 生成号与 5207 片号无关。
- 研究卡沿用资料包中的稳定 ID。编辑内容从 wiki_payload 的 films、processes、sources、works 读取，跳过 records 和早期会话引用。来源别名、快照、原件校验值、许可与修改说明存入 provenance。只读投影 `entry` 通过 CHECK 强制 `machine_executable = 0`，没有运行器可读取的配方或时长表。
- 搜索统一做 NFKC、大小写、空格和连字符处理，中文短词走子串。炮塔、波特拉和金 200 为检索别名。专题、工艺和作品优先；来源和原始目录之间优先标题直接命中。查询上限为每页 100 条，后续用 offset 读取。作品仅在有明确关联时链接。
- 每项事实保留可解析的断言 ID、适用条件与定位。指向编辑卡的定位只能复查整理文字。原件重点事实保留页码和版次，AHU 原件未标日期，版权年另标 ©。查看旧归档时以当时冻结的事实快照为准。

## 署名与权利

[The Big Film Database / Open-source-film-database](https://github.com/dxdatabase/Open-source-film-database) © 2018 Dxdatabase。原始目录、本次包内的中文整理与本应用增加的检索、关联、事实摘要和 SQLite 派生数据库按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供。改动包括重复指针、来源定位与上述文献补记。原许可说明随数据库保留。

包装照片、PDF、参考作品、扫描样片和 HTML 内嵌实物图不进入应用资源。本库仅保存书目信息、必要链接和中文事实摘要。第三方材料分别遵守原权利条件，数据许可没有决定应用源码的许可。

## 开发参考

导入器使用 [CSV Parse 同步读取](https://csv.js.org/parse/api/sync/) 和 [Node SQLite](https://nodejs.org/api/sqlite.html)。手机检索使用 [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/) 的参数绑定查询，测试在同一份数据库上运行。
