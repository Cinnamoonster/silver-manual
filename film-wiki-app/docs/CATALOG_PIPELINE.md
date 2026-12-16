# 资料库内容更新管线（Catalog Content Pipeline）

本管线用于把数据会话持续产出的离线 SQLite 资料库（如 `catalog-v3.db` → `catalog-v4.db`、以及同版本持续增补的国产胶片史/故事/品牌/包装展签）安全、自动化、单点接入到 App 前端与验收脚本中，**无需手动改 `App.tsx`、UI 组件或测试路径**。

---

## 1. 一键更新命令

在 `film-wiki-app/` 目录下执行：

```bash
# 1) 查看当前生效版本与 assets/ 下所有候选库对比
npm run catalog:status

# 2) 只检不切：对最新候选库执行完整性、兼容性、证据链、体积与安全扫描
npm run catalog:check

# 3) 切到最新版本（自动校验并更新单点绑定 src/catalog/active.ts 与 manifest.json）
npm run catalog:sync -- --latest

# 4) 指定版本或指定文件接入（例如未来的 v4）
npm run catalog:sync -- --use v4
npm run catalog:sync -- --use assets/catalog-v4.db

# 5) 一键安全回退到 v2（保留用户 silver-journal.db 与历史收藏）
npm run catalog:sync -- --use v2

# 6) 直接发布离线数据包到 GitHub Releases（用户可在 App 内一键热更新，无需重装 APK）
npm run catalog:publish -- --latest --tag data-v3.2

# 7) 跑通全量类型检查 + 单元测试 + 管线契约回归
npm run verify
```

---

## 2. 管线自动做了什么？

1. **自动发现候选库**：扫描 `assets/catalog*.db` 并读取 `PRAGMA user_version`、SHA-256 指纹、条目数、分区数（`story` / `brand` / `packaging`）、事实数与双向关联数。
2. **上线前自动契约闸门（Contract Gate）**：
   - `PRAGMA integrity_check === 'ok'` 与 `foreign_key_check` 无异常；
   - 全表 `machine_executable === 0`（只读资料绝不混入可执行配方）；
   - 净荷安全扫描（禁止 `%PDF-`、`data:image`、`;base64,`、`<html>`、本机路径或研究库残留）；
   - **基线兼容检查**：比对 `assets/catalog.db`（v2），确保所有旧 ID 与 `kind` 完整保留，老用户收藏不断链；
   - **关联与证据完整度检查**：检查每条 `ReadingLink` 目标存在、双向互逆、`relation` 合法、`label`/`scope`/`evidence_ids` 非空且证据属主存在；
   - **分区契约检查**：`story` 必含 `<id>:body` 正文与至少一个出处；`packaging` 必为 32 位十六进制 UUID。
3. **严格单资源静态绑定（防双库打包）**：
   - 自动生成 [src/catalog/active.ts](../src/catalog/active.ts) 与 [src/catalog/manifest.json](../src/catalog/manifest.json)；
   - `active.ts` 内永远只包含 **唯一一个** 静态 `require(...)`，避免 Metro / Expo 同时打包两个 SQLite 文件导致包体翻倍；
   - `App.tsx`、`Settings.tsx`、`tests/pipeline.test.ts` 与 `scripts/qa-library.mjs` 全部以 `active.ts` / `manifest.json` 为单一真源。
4. **同版本内容增量自动破缓存**：
   - 若数据会话在**不升 `user_version`**（如仍是 `v3`）的情况下覆盖更新了 `assets/catalog-v3.db`（SHA-256 变化），`catalog:sync` 会自动把 `databaseName` 切为 `silver-catalog-v3-<8位hash>.db`（也可显式传 `--rev-hash`），确保已安装设备上的 Expo `SQLiteProvider` 立即解压新版阅读库，且**绝不改动用户记录库 `silver-journal.db`**。

---

## 3. 前端为何能“零改代码”接纳新内容？

- **分区自适应**：`Library` 与 `LibraryHome` 会动态探测当前阅读库是否有 `story`、`brand`、`packaging` 分区。未来若新增更多故事、品牌或包装展签，分页、标签页、首页选读与统计数自动生效；若回退到 v2，新分区自动隐藏不留空页。
- **暗房货架自动配色**：`src/ui/motion.ts` 的 `boxPalette()` 已内置国产（乐凯 / 公元 / 上海 / 代代红）与国际（柯达 / 富士 / 伊尔福 / 爱克发 / 福马 / 沃尔芬 / 宝丽来等）胶片盒面自适应配色规则。后续数据会话新增国产或海外正式胶片专题时，直接上暗房货架与 3D 盒面，无需改前端代码。
- **缺失条目优雅降级**：若用户切回旧版库并点开仅存于新版的收藏 ID，详情页会提示“当前资料库版本未收录该条目”并保留原收藏引用，不崩溃、不丢数据。

---

## 4. 数据会话 ↔ 前端会话协作边界

- **数据会话负责**：`scripts/import*.mjs`、`scripts/reading-packs.mjs`、`src/catalog/index.ts`、`assets/catalog*.db`、`tests/catalog.test.ts`、`tests/reading.test.ts`、`docs/SOURCES.md`、`docs/CATALOG_HANDOFF.md`。
- **内容管线与前端负责**：`scripts/catalog-pipeline.mjs`、`src/catalog/active.ts`、`src/catalog/manifest.json`、`App.tsx`、`src/ui/*`、`tests/pipeline.test.ts`、`scripts/qa-library.mjs`。

数据会话只需把通过自身验收的 `assets/catalog-vN.db` 放入 `assets/`，在前端侧运行 `npm run catalog:sync -- --latest && npm run verify` 即可完成一轮接入与校验。
