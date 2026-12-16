# 参与共建 · Contributing to Silver Manual

欢迎来到「银盐手册 · Silver Manual」！无论你是经常进暗房的胶片摄影师、老相机与老胶卷收藏者，还是喜欢折腾代码的开发者，都非常欢迎一起完善这份开放、可追溯的中文胶片资料库。

---

## 📷 如果你是胶片玩家（不需要会写代码！）

打开仓库的 **Issues → New issue**，选择下面任意一个表单填写即可：

1. **[📦 投稿胶卷盒 / 保质期线索](https://github.com/Cinnamoonster/silver-manual/issues/new?template=submit-film-box.yml)**
   - 翻翻冰箱或抽屉里的胶卷，把品牌、型号、画幅、ISO、**盒底有效期（`YYYY-MM`）**和盒面有趣的小字填进去就行（欢迎顺手拖入盒面照片作核对，照片不会打包进 App）。
2. **[📖 投稿胶片故事 / 说明书旁注 / 厂史线索](https://github.com/Cinnamoonster/silver-manual/issues/new?template=submit-film-story.yml)**
   - 欢迎分享老胶片说明书细节、电影用片出处、国内外胶片厂历史，尤其欢迎**国产胶片工业史**线索（乐凯、公元、上海、保定、汕头等）。
3. **[🏷️ 反馈在产/停产状态或资料纠错](https://github.com/Cinnamoonster/silver-manual/issues/new?template=report-status-or-errata.yml)**
   - 发现哪款胶片已官方停产、复产换代，或者条目有参数笔误，附个公告链接告诉我们即可。

### 我们整理资料的几个原则
- **言必有据**：每条事实都标注来源与适用版本，不凭空补全缺失参数，不把同名不同画幅的胶片强行合并成同一款。
- **写给人看**：用自然、好读的中文写给摄影师看，不在正文堆砌枯燥的工程术语。
- **只读不替你做决定**：内置工艺研究卡与历史配方仅供查阅参考，不会直接套用为可执行化学方案。

投稿经核对并发布新版数据包后，所有安装 App 的朋友只需在手机里点一下 **「设置 → 检查 GitHub 更新与数据包」** 就能立刻收到你的贡献！

---

## 🛠️ 如果你是开发者

- 代码目录位于 [`film-wiki-app/`](film-wiki-app/)（React Native + TypeScript + Expo SDK 56 + SQLite）。
- 数据文风与校验标准请参考 [`film-wiki-app/docs/CONTENT_STYLE_RULES.md`](film-wiki-app/docs/CONTENT_STYLE_RULES.md)。
- 资料库更新管线说明请参考 [`film-wiki-app/docs/CATALOG_PIPELINE.md`](film-wiki-app/docs/CATALOG_PIPELINE.md)。
- 提交 PR 前请确保在 `film-wiki-app/` 下运行 `npm run verify` 与 `npm run catalog:check` 全部通过。

---

## 📄 贡献协议说明
- 代码贡献遵循项目根目录的 [MIT License](LICENSE)。
- 资料库内容、故事与整理信息遵循 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，详见 [NOTICE](NOTICE)。
