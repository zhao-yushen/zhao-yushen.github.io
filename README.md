# 赵林涛 · 个人研究与作品主站（Lin Tao Zhao Portfolio）

**把复杂的问题研究清楚，把有用的想法做成作品。**

在线访问：**[https://zhao-yushen.github.io/](https://zhao-yushen.github.io/)**

本仓库托管赵林涛（兰州大学税务专业硕士）的桌面端沉浸式个人作品集与研究展示主站源码，基于 **Astro 7 + React 19 + Tailwind CSS 4 + WebGL GLSL + Motion + Lenis** 构建，通过 GitHub Actions 自动编译并部署至 GitHub Pages。

![云端书房主屏](docs/screenshots/01-home.jpg)

---

## 空间地图：6 大场景与 5 项代表成果

主站以**「云端书房」**为中枢，向左侧延展至**研究世界**（学术研究、产业链行研），向右侧延展至**产品工程世界**（PeerTrace、InsightFlow、SEA Scout）。访客可通过键盘 `1`–`6`、`←` `→` 方向键、拖拽画布、底部空间导航条或 `M` 键全景传送门自由穿梭。

| 序号 | 场景地标 | 主题 | 核心内容与可核验指标 |
| :---: | :--- | :--- | :--- |
| `01` | 峡谷（`#research`） | **学术研究** | 3 项 SSCI 在审研究的方法切片与交互式 Event Study / Double ML 识别框架（遵循审稿保密边界，主站暂不公开正式题目与未发表结果） |
| `02` | 风沙荒原（`#industry`） | **钨、钼产业链研究** | 2 × 14 页全公开来源行研报告：3D Coverflow 精读画廊、2.4× 光学放大镜与全屏精读 |
| `03` | 云端书房（`#home`） | **个人中枢 & 履历** | `QUICK RADAR` 悬浮直达条、访客路线分流、五维能力雷达、AI-Native 工程管线、完整履历与一页纸 PDF 档案 |
| `04` | 晨光山谷（`#peertrace`） | **PeerTrace** | 全离线 A 股年报同业对标工具：留出测试准确率 94.9%–96.4%、90 项自动指标、红圈直追年报原页 |
| `05` | 冰川湖（`#insightflow`） | **InsightFlow** | 开源零售经营分析平台：106 万行公开账本零误差对账、WAPE 6.5%、流失预测 AUC 0.79（[源码仓库](https://github.com/zhao-yushen/InsightFlow-Analytics)） |
| `06` | 月夜群岛（`#sea`） | **SEA Scout** | 离线跨境选品与风控决策系统：三道前置护栏、SHA-256 只读快照与批量原子回滚（[源码仓库](https://github.com/zhao-yushen/sea-scout)） |

---

## 页面实景一览（1440×900 桌面端）

### 1. 学术研究 · 峡谷（`#research`）
展示技术与劳动市场、能源政策与企业行为、42 部门动态 CGE 三条研究主线的方法与识别逻辑，右侧内置可切换的 **DID 基准 / Double ML** 事前平行趋势交互示意台。

![学术研究与事件研究识别框架](docs/screenshots/02-research.jpg)

### 2. 钨、钼产业链研究 · 风沙荒原（`#industry`）
汇集两份 14 页产业链行研核心结论与 4 组关键指标（79% 全球钨产量占比、+198% 出口额剪刀差、46% 全球钼储量占比、2029 沙坪沟供给分水岭），支持按主题筛选与 3D Coverflow 翻页精读。

![钨钼产业链研究与3D画廊](docs/screenshots/03-industry.jpg)

### 3. PeerTrace · 晨光山谷（`#peertrace`）
内置可操作的实时核对沙盒（`J` / `K` 切换指标、`Enter` 确认核对），点击待核对红圈即可联动右侧年报原文页码切片，直观呈现「每个数字都能追到原页」的审计体验。

![PeerTrace 实时核对引擎](docs/screenshots/04-peertrace.jpg)

### 4. InsightFlow · 冰川湖（`#insightflow`）
呈现经营驾驶舱资金河、利润桥、概率决策沙盘与全球市场视图的真实应用录屏与可验证指标，清晰说明合成演示数据与 UCI 公开账本验证的边界。

![InsightFlow 资金河驾驶舱](docs/screenshots/05-insightflow.jpg)

### 5. SEA Scout · 月夜群岛（`#sea`）
右侧展示离线风控定位，左侧提供三道前置闸门模拟器（数据进入前 / 资金投入前 / 继续扩张前），可切换「达标候选品 / 费率未批拦截 / 导入原子回滚」三种风控状态。

![SEA Scout 三道离线风控闸门](docs/screenshots/06-sea-scout.jpg)

### 6. 3D 空间全景传送门（快捷键 `M`）
一屏鸟瞰全部 6 大世界缩略卡，并支持按**投研/咨询视角**、**数据/AI 产品视角**、**学术评审视角**快速筛选重点入口。

![3D 空间全景传送门](docs/screenshots/07-spatial-overview.jpg)

---

## 设计与工程特性

- **光学 WebGL 舞台**：`src/components/worlds/stage.ts` 基于深度图实现 3D 法线重打光、鼠标视差、6 套独立气候粒子（云雾、沙尘、水面反光、月夜光晕）以及滚屏时的 9 采样圆形散景（Bokeh）景深虚化。
- **「黛曜·冰钛金」视觉与字体体系**：
  - 配色：深曜石底 `#090E18`、冰川青 `#4FD1E8`、精密钛金 `#E0B46B`、审计红 `#F25F4C`。
  - 字体（全部采用开源/免费商用本地分包）：中文大标题采用**装甲明朝体（`SoukouMincho`）**配同源超粗 `Noto Serif SC Variable`（`font-synthesis-weight: none` 保障简繁笔画无缝统一）；英文工程大标题采用 **Cinzel Variable**；金色署名采用 **Cormorant Garamond Variable Italic**；核心指标数字采用 **Space Grotesk Variable**。
- **高效交互与招聘方工具**：
  - **全局命令终端（`⌘K` / `Ctrl+K`）**：支持全站秒搜、CLI 快捷跳转及「深度答辩 Q&A」专栏。
  - **一页纸档案 PDF（`ExecutiveDossier`）**：支持一键复制邮箱、复制 Markdown 简历及白底 A4 印刷级 PDF 导出。
  - **全站快捷键**：`1`–`6` 瞬移对应世界、`←` `→` 左右穿梭、`M` 全景传送门、`⌘K` 命令终端、`Esc` 关闭弹窗。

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
