# 赵林涛 · 个人研究与作品主站（Lin Tao Zhao Portfolio）

**把复杂的问题研究清楚，把有用的想法做成作品。**

在线访问：**[https://zhao-yushen.github.io/](https://zhao-yushen.github.io/)**

本仓库托管赵林涛（兰州大学税务专业硕士）的桌面端沉浸式个人作品集与研究展示主站源码，基于 **Astro 7 + React 19 + Tailwind CSS 4 + WebGL GLSL + Motion + Lenis** 构建，通过 GitHub Actions 自动编译并部署至 GitHub Pages。

![云端书房主屏](docs/screenshots/01-home.jpg)

露台上的望远镜可以使用：拖动转向，滚轮对焦，看清楚一件作品的问题后按回车过去。

---

## 空间地图：6 大场景与 5 项代表成果

主站以**「云端书房」**为中枢，向左侧延展至**研究世界**（学术研究、产业链行研），向右侧延展至**产品工程世界**（PeerTrace、InsightFlow、SEA Scout）。访客可通过键盘 `1`–`6`、`←` `→` 方向键、拖拽画布、底部空间导航条或 `M` 键全景传送门自由穿梭。

| 序号 | 场景地标 | 主题 | 核心内容与可核验指标 |
| :---: | :--- | :--- | :--- |
| `01` | 峡谷（`#research`） | **学术研究** | 3 篇 SSCI 在审论文的议题与方法，附事件研究图读法、双路径复现流程和政策传导示意（图中均为模拟或示意，题目与结果待发表后公开） |
| `02` | 风沙荒原（`#industry`） | **钨、钼产业链研究** | 2 × 14 页全公开来源行研报告：3D Coverflow 精读画廊、2.4× 光学放大镜与全屏精读 |
| `03` | 云端书房（`#home`） | **个人中枢 & 履历** | 代表作品直达条、访客路线、能力与作品对照表、我和 AI 的分工、完整履历与可打印的个人档案 |
| `04` | 晨光山谷（`#peertrace`） | **PeerTrace** | 全离线 A 股年报同业对标工具：留出测试准确率 94.9%–96.4%、90 项自动指标、每个数字可追到年报原页 |
| `05` | 冰川湖（`#insightflow`） | **InsightFlow** | 开源零售经营分析平台：106 万行公开账本零误差对账、WAPE 6.5%、流失预测 AUC 0.79（[源码仓库](https://github.com/zhao-yushen/InsightFlow-Analytics)） |
| `06` | 月夜群岛（`#sea`） | **SEA Scout** | 离线跨境选品与风控决策系统：三道前置护栏、SHA-256 只读快照与批量原子回滚（[源码仓库](https://github.com/zhao-yushen/sea-scout)） |

---

## 页面实景一览（1440×900 桌面端）

### 1. 学术研究 · 峡谷（`#research`）
先提一个问题：工资涨了 12 个点，是政策的功劳吗？访客自己画出「没有政策会怎样」，再和对照组比较。往下是三项研究的议题与方法；敲一下岩壁，震动逐层传开，说明 42 部门模型怎样传导。图中均为模拟数据，不展示论文题目与结果。

![学术研究：画出没有政策的那条线](docs/screenshots/02-research.jpg)

### 2. 钨、钼产业链研究 · 风沙荒原（`#industry`）
把两份 14 页行研报告的关键数字立在沙漠里：沿着沙丘的脊线走一遍价格，拂开沙子看进口刀片与国产刀片的价差，最后翻阅报告原页。

![钨钼产业链研究：拂开沙子看答案](docs/screenshots/03-industry.jpg)

### 3. PeerTrace · 晨光山谷（`#peertrace`）
从三个数字里挑一个追问，先看它由哪几行算出，再回到年报第 56 页。核对方式与工具本身一致：`J` / `K` 换数，`Enter` 盖章。最后一屏可以直接翻看一份样例报告。

![PeerTrace：在年报原页上核对](docs/screenshots/04-peertrace.jpg)

### 4. InsightFlow · 冰川湖（`#insightflow`）
湖上的河就是钱，水有多宽就是多少钱。拖动浮标，同时改变降价幅度和销量，看利润怎么变；在整本账里朝一股支出划一刀，看少付它能多留多少。第一屏为教学算例，账本为模拟数据，页面上均已注明。

![InsightFlow：拖动浮标看利润](docs/screenshots/05-insightflow.jpg)

### 5. SEA Scout · 月夜群岛（`#sea`）
移动灯塔的光，照出藏在水下的成本；把候选商品扔向石门，只有两件过得去；最后一步必须由人长按放行。

![SEA Scout：把候选品扔向石门](docs/screenshots/06-sea-scout.jpg)

### 6. 3D 空间全景传送门（快捷键 `M`）
一屏鸟瞰全部 6 大世界缩略卡，并可按**投研、咨询**、**数据、产品**、**学术**筛选入口。

![3D 空间全景传送门](docs/screenshots/07-spatial-overview.jpg)

---

## 设计与工程特性

- **光学 WebGL 舞台**：`src/components/worlds/stage.ts` 基于深度图实现 3D 法线重打光、鼠标视差、6 套独立气候粒子（云雾、沙尘、水面反光、月夜光晕）以及滚屏时的 9 采样圆形散景（Bokeh）景深虚化。
- **「黛曜·冰钛金」视觉与字体体系**：
  - 配色：深曜石底 `#090E18`、冰川青 `#4FD1E8`、精密钛金 `#E0B46B`、审计红 `#F25F4C`。
  - 字体（全部采用开源/免费商用本地分包）：中文大标题采用**装甲明朝体（`SoukouMincho`）**配同源超粗 `Noto Serif SC Variable`（`font-synthesis-weight: none` 保障简繁笔画无缝统一）；英文工程大标题采用 **Cinzel Variable**；金色署名采用 **Cormorant Garamond Variable Italic**；核心指标数字采用 **Space Grotesk Variable**。
- **高效交互与招聘方工具**：
  - **全站索引（`Ctrl+K`，Mac 为 `⌘K`）**：搜索、常见问答与命令行跳转。
  - **个人档案（`ExecutiveDossier`）**：复制邮箱、复制 Markdown 简历、打印或导出白底 A4 PDF。
  - **全站快捷键**：`1`–`6` 瞬移对应世界、`←` `→` 左右穿梭、`M` 全景地图、`Ctrl+K` 索引、`Esc` 关闭弹窗。
- **性能**：构建后由 `scripts/prune-fonts.mjs` 删除页面用不到的中文字体分包；渲染分辨率有上限，掉帧时自动降低，弹窗打开时暂停绘制。

---

## 本地运行与构建

需要 Node.js 20+（推荐 Node 22）：

```bash
npm install
npm run dev      # 启动本地开发预览（默认 http://localhost:4321）
npm run build    # 生成静态站点至 dist/
npm run preview  # 本地预览 dist/ 构建产物
```

### 内容维护
全站身份介绍、核验指标、作品详情、研究切片、行业报告目录与履历数据集中在单一数据源文件：
- `src/data/site.ts`

### 自动部署
仓库内置 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)。向 `main` 分支推送提交后，GitHub Actions 会自动执行 `npm ci && npm run build` 并将 `dist/` 部署到 `https://zhao-yushen.github.io/`。

---

## 公开范围与说明

- **隐私边界**：公开站点与本仓库仅保留联系邮箱（`772503729@qq.com`）与 GitHub 主页，不公开个人手机号或私人证件信息。
- **研究与数据边界**：在审 SSCI 论文在主站公共展示区与本 README 中仅呈现研究议题与方法框架，不公开正式论文题目与未发表实证结果；作品展示严格区分公开年报、公开数据集（UCI Online Retail II）与合成演示数据。
- **配套方法仓库**：主站的内容组织与迭代方法同步整理在 [personal-site-studio](https://github.com/zhao-yushen/personal-site-studio)。
