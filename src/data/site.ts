// Single content source for the whole site: identity, verified metrics, works,
// research slices, experience, industry decks, case studies, and resume dossier.

export const person = {
  name: '赵林涛',
  latin: 'Lin Tao Zhao',
  tagline: ['把复杂的问题研究清楚，', '把有用的想法做成作品。'],
  intro: '兰州大学税务专业硕士。做行业与政策研究，也把分析方法做成别人能直接用的工具。',
  email: '772503729@qq.com',
  github: 'https://github.com/zhao-yushen',
};

export type Stat = { value: number; decimals?: number; prefix?: string; suffix: string; label: string; source: string };

export const stats: Stat[] = [
  { value: 106, suffix: '万行', label: '真实公开账本上的验证', source: 'InsightFlow 在 UCI Online Retail II 上完成导入、对账与全部页面测试' },
  { value: 96.4, decimals: 1, prefix: '94.9–', suffix: '%', label: 'A 股年报指标读取准确率', source: 'PeerTrace 在开发中没用过的年报上做留出测试' },
  { value: 84, suffix: '页', label: '独立执笔的投资专题报告', source: '兰州新区第五次全国经济普查专题，政府委托，用于课题结题与后续政策研究' },
  { value: 3, suffix: '篇', label: '论文在 SSCI 期刊审稿中', source: '只公开议题与方法，题目与结果待发表后公开' },
];

export type Media =
  | { type: 'image'; src: string; alt: string; caption: string; w: number; h: number }
  | { type: 'video'; src: string; poster: string; alt: string; caption: string; w: number; h: number };

export type Work = {
  id: string;
  name: string;
  kind: string;
  line: string;
  question: string;
  did: string;
  result: string;
  scene: string;
  frameTitle: string;
  media: Media[];
  links: { label: string; href: string }[];
  boundary: string;
};

export const works: Work[] = [
  {
    id: 'peertrace',
    name: 'PeerTrace',
    kind: '独立开发的本地对标工具',
    line: '把几家公司的年报拖进来，得到一份每个数字都能追到原文页码的同业对标分析。',
    question: '同业对标最费时间的一步，是把数字从几百页年报里找出来，再证明它没有抄错。',
    did: '从读取、核对到出报告全部独立开发：自动读取约 90 项财务指标，生成杜邦分析、共同比、营运效率、偿债与税负拆解；读不准的数字用红圈标出，交给人核对。',
    result: '在开发中没用过的 A 股年报上做留出测试，指标读取准确率 94.9%–96.4%。可导出带真实公式的 Excel 底稿、Word 简报和可编辑的 PPT。核心功能不用 AI，全程不联网。',
    scene: 'valley',
    frameTitle: 'PeerTrace 本地界面',
    media: [
      { type: 'image', src: '/media/peertrace/report.webp', alt: '2025 年度同业对标报告首屏：核心判断与关键指标', caption: '分析报告：先给核心判断，再展开指标', w: 1440, h: 900 },
      { type: 'image', src: '/media/peertrace/board.webp', alt: '分析看板：盈利、成长、营运、偿债、现金流五方面的能力画像', caption: '分析看板：五个方面的相对强弱', w: 1440, h: 860 },
      { type: 'image', src: '/media/peertrace/review.webp', alt: '核对数字：右侧打开年报原页并圈出数字', caption: '核对数字：点任一数字，右侧打开原页并圈出它', w: 1400, h: 900 },
    ],
    links: [{ label: '阅读案例', href: '/work/peertrace.html' }],
    boundary: '截图使用上市公司公开年报。工具在本地运行，暂未公开源码。',
  },
  {
    id: 'insightflow',
    name: 'InsightFlow',
    kind: '独立开发的开源经营分析平台',
    line: '把零售交易数据画成一条资金河：钱从哪里来、在哪里流失，做决定之前先模拟结果。',
    question: '经营分析的结论常常经不起一句追问：这个数从哪里来，口径对不对？',
    did: '围绕“口径统一、结论可追溯、预测说明不确定性”设计指标体系，覆盖导入对账、利润桥、客户、库存、定价、预测、A/B 实验和行动清单。',
    result: '在 106 万行公开零售账本上验证：对账零误差；营收预测误差 WAPE 6.5%，比“沿用上月”的基准低 55%；客户流失预测 AUC 0.79。',
    scene: 'glacier',
    frameTitle: 'InsightFlow 产品演示',
    media: [
      { type: 'video', src: '/media/insightflow/video/overview.mp4', poster: '/media/insightflow/video/overview.webp', alt: '经营总览：资金河钻取', caption: '经营总览：点击任一项流出，展开品类与市场明细', w: 1280, h: 720 },
      { type: 'video', src: '/media/insightflow/video/profit.mp4', poster: '/media/insightflow/video/profit.webp', alt: '利润桥接', caption: '利润为什么变了：各项相加等于实际变化', w: 1280, h: 720 },
      { type: 'video', src: '/media/insightflow/video/decision.mp4', poster: '/media/insightflow/video/decision.webp', alt: '概率决策实验室', caption: '概率决策：Monte Carlo 模拟与方案搜索', w: 1280, h: 720 },
      { type: 'video', src: '/media/insightflow/video/markets.mp4', poster: '/media/insightflow/video/markets.webp', alt: '全球市场地球仪', caption: '全球市场：拖动地球仪，点选市场查看详情', w: 1280, h: 720 },
    ],
    links: [
      { label: '阅读案例', href: '/work/insightflow.html' },
      { label: 'GitHub', href: 'https://github.com/zhao-yushen/InsightFlow-Analytics' },
    ],
    boundary: '截图与录屏使用可复现的模拟数据；真实数据验证使用公开数据集 UCI Online Retail II，不代表任何企业的经营结果。',
  },
  {
    id: 'industry',
    name: '钨、钼产业链研究',
    kind: '两份行业研究 PPT',
    line: '从资源、价格、政策到竞争格局，两份 14 页的产业链研究，每一页都写明数据出处。',
    question: '关键小金属的产业链，怎样同时受资源管控、出口管制和下游需求的牵动？',
    did: '独立完成资料研究、估算与制作：整理 USGS、自然资源部、行业协会与上市公司公告等公开来源，搭建“供给、价格、政策、路径”的分析框架，核心估算附公式与口径说明。',
    result: '钨的部分回答出口管制与中日博弈如何改变价格与贸易；钼的部分比较原生与伴生供给、特钢需求和高端靶材替代。',
    scene: 'dunes',
    frameTitle: '中国钨、钼产业链研究',
    media: [
      { type: 'image', src: '/media/slides/tungsten-03.webp', alt: '钨产业链研究：核心结论页', caption: '钨：核心结论', w: 1600, h: 900 },
      { type: 'image', src: '/media/slides/tungsten-08.webp', alt: '钨产业链研究：出口管制页', caption: '钨：出口管制与贸易流向', w: 1600, h: 900 },
      { type: 'image', src: '/media/slides/molybdenum-03.webp', alt: '钼产业链研究：核心结论页', caption: '钼：核心结论', w: 1600, h: 900 },
    ],
    links: [{ label: '翻阅全部页面', href: '/work/industry-research.html' }],
    boundary: '求职笔试作品，基于公开资料。展示时去掉了模板中的机构标识。',
  },
  {
    id: 'sea',
    name: 'SEA Scout',
    kind: '个人开源的离线决策工具',
    line: '先理解风险，再投入资金：让候选品、成本、审批和现金流走进同一条可核验的路径。',
    question: '小额跨境试销，怎样在选品、样品、审批和现金流之间留下明确的护栏？',
    did: '定义并实现证据采集、成本口径、阶段闸门与人工审批的工作流，把选品、样品、试销和对账串成受控流程。',
    result: '默认完全离线，不请求大模型；资金动作由人审批。批量导入任一失败即整批回滚，平台规则变更先显示差异，再由人批准。',
    scene: 'ocean',
    frameTitle: 'SEA Scout 演示报告',
    media: [
      { type: 'image', src: '/media/sea/report.webp', alt: '东南亚选品与利润审计报告首屏', caption: '演示报告：区分谨慎小测、证据未通过与淘汰', w: 1440, h: 1080 },
      { type: 'image', src: '/media/sea/health.webp', alt: '维护健康检查表', caption: '规则与完整性检查', w: 1418, h: 569 },
    ],
    links: [
      { label: '阅读案例', href: '/work/sea-scout.html' },
      { label: 'GitHub', href: 'https://github.com/zhao-yushen/sea-scout' },
    ],
    boundary: '演示报告使用合成数据，不代表真实商品机会、店铺利润或平台当前费率。',
  },
];

export const research = {
  status: '三篇论文均在 SSCI 期刊审稿中。这里只展示议题与方法，题目与结果待发表后公开。',
  topics: [
    {
      id: 'labor',
      area: '技术与劳动市场',
      question: '技术扩散，如何改变机会的分配？',
      body: '不同职业面对不同的技术暴露。研究关联美国 CPS 与 O*NET 公开数据，把职业任务、技术暴露与工资增长、职业流动放进同一个比较框架，用 DID 与事件研究检查识别条件，再用异质性分析和替代方法检验解释。',
      methods: ['CPS 微观数据', 'O*NET 职业任务', 'DID', '事件研究', 'RIF 分位数回归', 'Double ML'],
    },
    {
      id: 'energy',
      area: '能源政策与企业行为',
      question: '政策压力，怎样进入企业的决策？',
      body: '研究以澳大利亚 Safeguard Mechanism 为制度背景，把规则变化、受影响设施与时间变化放在同一框架中。分析数据冻结后，用 Python 与 R 两条路径独立复现，核对会计口径与识别假设。',
      methods: ['设施级面板', '制度核验', 'Python 与 R 双路径复现', '安慰剂与留一法'],
    },
    {
      id: 'cge',
      area: '经济模型与情景推演',
      question: '在一个经济系统里，政策是怎样传导的？',
      body: '以 42 部门社会核算矩阵搭建递归动态 CGE，使用嵌套 CES 结构与参数化的 Python 工作流，比较税率路径与收入返还方式，并用敏感性分析检查结论对参数的依赖。',
      methods: ['递归动态 CGE', '嵌套 CES', '情景比较', '敏感性分析'],
    },
  ],
  path: [
    { step: '提出问题', note: '机制，以及可能的反例' },
    { step: '建立证据', note: '来源、样本与口径' },
    { step: '设计比较', note: '假设与潜在偏误' },
    { step: '检验解释', note: '稳健性与替代机制' },
    { step: '清楚表达', note: '图表与文字忠于证据' },
  ],
};

export type ExperienceItem = {
  when: string;
  org: string;
  role: string;
  category: string;
  body: string;
  tags: string[];
};

export const experience: ExperienceItem[] = [
  {
    when: '2026.03 — 2026.06',
    org: '华信咨询研究院',
    role: '数智咨询研究院 · 研究实习生',
    category: '战略咨询实习',
    body: '服务中国电信集团“一带一路”亚太、中东市场洞察与埃及电信（TE）约 3000 万元级战略咨询投标：对比三大运营商专业公司布局与 2024Q3/2025Q3 财务变化，修订东南亚竞争格局与华为对标；制作埃及电信 SWOT、商业模式画布与路线图并完成数据核对与英译；参与政企部 4 部门/市场部/华为访谈，梳理 8 部委涉外政策、AI 治理与智能体安全专题及国际业务白皮书框架。',
    tags: ['3000 万级投标', '运营商财务对标', 'AI 治理专题', '英文翻译'],
  },
  {
    when: '2025.09 — 2026.03',
    org: '兰州新区投资结构调整与扩大有效投资路径研究',
    role: '政府委托 · 主笔（第五次全国经济普查专题 1）',
    category: '市级政府委托',
    body: '独立完成从数据整理到成稿全流程：整合统计年鉴、经普数据与投资项目台账并统一跨年/跨行业口径，按“总量—结构—行业”搭建框架；用 DEA 测算 32 个行业投资效率，结合 SWOT 研判 2026 年投资形势与重点方向，独立执笔形成 84 页正式报告用于课题结题与后续政策研究。',
    tags: ['独立执笔 84 页', 'DEA 32 行业效率', '五经普台账', 'SWOT 研判'],
  },
  {
    when: '2025.10 — 2026.01',
    org: '广西、宁夏脱贫攻坚计划审核及后评估',
    role: '国家级项目 · 现场核查成员',
    category: '国家级项目',
    body: '两次赴现场核查约 20 个地区、近百户家庭，访谈 20 余位市县领导与基层人员；运用财税专业知识核查专项资金支出，针对异常事项形成专项材料上报。',
    tags: ['国家级后评估', '20 地区近百户', '专项资金财税核查'],
  },
  {
    when: '2025.10 — 2026.01',
    org: '甘肃省“十五五”卫生健康规划研究',
    role: '省级政府委托 · 研究成员',
    category: '省级政府委托',
    body: '梳理甘肃历年卫生健康规划及青海、西藏、宁夏等省区的规划与政策文件，完成跨省横向比较与政策脉络提炼。',
    tags: ['省级十五五规划', '四省区横向比较', '政策文本分析'],
  },
  {
    when: '2025.07 — 2025.09',
    org: '长治市税务局',
    role: '办公室 · 实习生',
    category: '财税实务实习',
    body: '负责税务凭证分类与资料核验，协助办公室日常业务运转与跨部门材料协调。',
    tags: ['税务凭证核验', '跨部门材料协调'],
  },
  {
    when: '2022.06 — 2023.06',
    org: '山西潞安化工集团',
    role: '财务部 · 实习生',
    category: '企业财务实习',
    body: '处理财务前台业务、核对往来账款、整理会计档案；协助准备商务谈判与合同评审材料。',
    tags: ['往来账款核对', '会计档案', '合同评审材料'],
  },
];

// Verified resume dataset — phone number intentionally omitted.
// Used strictly inside #about (education/skills) and the ExecutiveDossier modal.
export const resumeDossier = {
  name: '赵林涛',
  latin: 'Lintao Zhao',
  tracks: '战略咨询 ｜ 行业研究 ｜ 商业分析',
  statusLine: '2027 届硕士 · 共青团员 · 求职地点不限',
  email: '772503729@qq.com',
  github: 'https://github.com/zhao-yushen',
  githubDisplay: 'github.com/zhao-yushen',
  portfolioDisplay: 'zhao-yushen.github.io',
  summary:
    '兰州大学税务专业硕士。在华信咨询研究院参与中国电信海外市场洞察与埃及电信战略咨询投标；独立完成 84 页政府委托投资专题报告；3 篇论文在 SSCI 期刊审稿中（2 篇为独立作者）；独立开发财报对标与经营分析工具。',
  kpis: [
    { value: '3 篇', label: 'SSCI 期刊论文在审', note: '2 篇独立作者、1 篇第一作者' },
    { value: '84 页', label: '独立执笔政府委托报告', note: '兰州新区五经普专题 1，DEA 测算 32 行业效率' },
    { value: '3 级', label: '国家 · 省 · 市委托项目', note: '覆盖国家级后评估、省级十五五规划与市级经普研究' },
    { value: '106 万行', label: '真实数据验证的分析平台', note: 'InsightFlow 零误差对账 · WAPE 6.5% · AUC 0.79' },
  ],
  education: [
    {
      school: '兰州大学',
      degree: '税务专业硕士',
      when: '2024.09—2027.06（预计）',
      highlights: [
        'GPA 4.09/5.0，班级前二；获研究生标兵、优秀研究生、优秀研究生干部、学业奖学金（2026）；任班长、学习委员。',
        '核心课程：税务管理（95）、税收筹划理论与实务（95）、中国税制专题（94）、国际税收（93）、数量分析方法（89）。',
      ],
    },
    {
      school: '集美大学诚毅学院',
      degree: '财政学 学士',
      when: '2018.09—2022.07',
      highlights: ['年均成绩排名前 30%；担任辅导员助理，校、院两级学生会成员。'],
    },
  ],
  internships: [
    {
      org: '华信咨询研究院',
      role: '数智咨询研究院 · 研究实习生',
      when: '2026.03—2026.06',
      context: '服务中国电信集团“一带一路”亚太、中东市场洞察项目及埃及电信战略咨询投标',
      bullets: [
        { term: '运营商对标', text: '对比国内三大运营商的专业公司布局及 2024Q3、2025Q3 货币资金与应收账款变化；负责东南亚市场洞察报告中竞争格局、华为对标两部分的修订。' },
        { term: '战略咨询投标', text: '为埃及电信（TE）战略咨询投标（项目规模约 3000 万元）研究公司财务与管理层，制作 SWOT、商业模式画布、实施路线图等页面，完成投标材料的数据核对与英文翻译。' },
        { term: '访谈与纪要', text: '参与中国电信集团政企部 4 个部门、集团市场部及华为的访谈，整理提纲、逐字稿与纪要，提炼国际客户拓展、项目交付与本地化运营中的关键问题。' },
        { term: '区域政企市场', text: '梳理贵州三家运营商近一年政企重大项目的规模与行业分布；收集广东、浙江“光进铜退 + FTTR”全光网方案与案例。' },
        { term: '政策与 AI 专题', text: '梳理 8 个部委的涉外政策与合规要求；完成 AI 治理、智能体安全与 AI 工具应用专题，用于客户 AI 主题分享；参与中国电信国际业务白皮书框架设计。' },
      ],
    },
    {
      org: '长治市税务局',
      role: '办公室 · 实习生',
      when: '2025.07—2025.09',
      bullets: [{ text: '负责税务凭证分类与资料核验，协助办公室日常业务与跨部门材料协调。' }],
    },
    {
      org: '山西潞安化工集团',
      role: '财务部 · 实习生',
      when: '2022.06—2023.06',
      bullets: [{ text: '处理财务前台业务、核对往来账款、整理会计档案；协助准备商务谈判与合同评审材料。' }],
    },
  ],
  govResearch: [
    {
      title: '兰州新区投资结构调整与扩大有效投资路径研究',
      role: '政府委托 · 主笔',
      when: '2025.09—2026.03',
      subtitle: '兰州新区第五次全国经济普查专题研究（专题 1）',
      bullets: [
        { term: '数据与框架', text: '独立完成从数据整理到成稿的全流程：整合统计年鉴、经普数据与投资项目台账，统一各年份、各行业口径，按“总量—结构—行业”搭建分析框架。' },
        { term: '建模与结论', text: '用 DEA 测算 32 个行业的投资效率，结合 SWOT 研判 2026 年投资形势与重点方向，形成 84 页正式报告，用于课题结题与后续政策研究。' },
      ],
    },
    {
      title: '广西、宁夏脱贫攻坚计划审核及后评估',
      role: '国家级项目 · 现场核查成员',
      when: '2025.10—2026.01',
      bullets: [
        { text: '两次赴现场核查约 20 个地区、近百户家庭，访谈 20 余位市县领导与基层人员；运用财税知识核查专项资金支出，异常事项形成专项材料上报。' },
      ],
    },
    {
      title: '甘肃省“十五五”卫生健康规划研究',
      role: '省级政府委托 · 研究成员',
      when: '2025.10—2026.01',
      bullets: [{ text: '梳理甘肃历年卫生健康规划及青海、西藏、宁夏等省区的规划与政策文件，完成横向比较。' }],
    },
  ],
  // Topics and methods only: titles and results stay out of this public repo until publication.
  papers: [
    {
      topic: '技术与劳动市场',
      status: '独立作者 · SSCI 期刊在审',
      bullets: [
        '关联美国 CPS 与 O*NET 公开数据，用双重差分与事件研究，比较不同技术暴露职业的工资增长与职业流动。',
        '完成前趋势、安慰剂、RIF 分位数回归与 Double ML 等稳健性检验，附可复现代码包。',
      ],
    },
    {
      topic: '能源政策与企业行为',
      status: '独立作者 · SSCI 期刊在审',
      bullets: [
        '以澳大利亚 Safeguard Mechanism 为制度背景，用设施级面板数据研究规则变化与企业行为的关系。',
        '完成安慰剂、留一法、外部数据验证与统计功效分析，并用 Python 与 R 独立复现主要估计。',
      ],
    },
    {
      topic: '经济模型与情景推演',
      status: '第一作者 · SSCI 期刊在审',
      bullets: [
        '以 42 部门社会核算矩阵搭建递归动态 CGE，比较不同税率路径与税收返还方式。',
        '用敏感性分析检查结论对参数的依赖。',
      ],
    },
  ],
  products: [
    {
      name: 'PeerTrace｜同业财报对标工具',
      badge: '独立开发 · 本地离线',
      hash: '#peertrace',
      bullets: [
        { term: '同业对标', text: '自动读取多家公司年报中约 90 项财务指标，生成杜邦分析、共同比、营运效率、偿债与税负拆解等对标报告，每个数字可追溯到原报告页码。' },
        { term: '准确性', text: '在开发中未使用过的年报上做留出测试，A 股指标读取准确率 94.9%—96.4%；不确定的数字自动标出交人工核对，可导出 Excel 底稿、Word 简报与 PPT。' },
      ],
    },
    {
      name: 'InsightFlow｜企业经营分析与决策平台',
      badge: '独立开发 · 开源',
      hash: '#insightflow',
      bullets: [
        { term: '产品设计', text: '围绕“口径统一、结论可追溯、预测说明不确定性”设计指标体系，覆盖导入对账、利润桥、客户、库存、定价、预测、A/B 实验与行动清单。' },
        { term: '真实数据验证', text: '在 106 万行公开零售数据上验证：对账零误差；营收预测误差（WAPE）6.5%，比“沿用上月”基准低 55%；客户流失预测 AUC 0.79。' },
        { term: '口径治理', text: '在真实账本中修复 3 类口径错误：缺折扣列被虚增折扣、零价行致整批拒收、邮费与平台费计入销售。' },
      ],
    },
    {
      name: '事实优先的简历优化流水线',
      badge: '自建 Agent Skill · 生成程序',
      bullets: [
        { text: '审查 4 个开源简历 Skill 后，设计以事实分级与禁止编造为规则的四阶段流水线，并编写单一内容源的多版本生成程序。' },
      ],
    },
    {
      name: '个人作品集网站',
      badge: '在线 · 配套开源 Skill',
      hash: '#home',
      bullets: [
        { text: '按“问题—个人贡献—交付—方法—边界”组织作品，提供项目拆解、作品对比与利润情景沙盘；制作方法整理为开源 Codex Skill personal-site-studio。' },
      ],
    },
  ],
  skills: [
    { group: '研究与咨询', items: '行业与企业对标、财报分析、政策文本分析、深度访谈与实地核查、研究报告与咨询 PPT 撰写' },
    { group: '计量与建模', items: '双重差分与事件研究、RIF 分位数回归、Double ML、递归动态 CGE、DEA、Monte Carlo / Bootstrap' },
    { group: '数据工具', items: 'Python（pandas、numpy）、Excel（函数与数据透视）、SQLite、Git / GitHub' },
    { group: 'AI 应用', items: '用 Claude Code、Codex 独立交付上述产品，按任务界定大模型适用边界；用 Obsidian 管理跨项目知识库' },
    { group: '语言与证书', items: 'CET-4，能阅读英文年报与监管文件、翻译投标材料；初级会计职称；计算机一级、二级' },
  ],
};

export const about = {
  lines: [
    '研究时，我在意证据是否可靠、解释能否成立；做产品时，我在意复杂的方法能否变成别人真正用得上的流程。',
    'PeerTrace、InsightFlow 和两份产业链研究，都是我借助 Claude Code、Codex 独立完成的。AI 加快检索、编码和排版，问题定义、口径核验和最终判断由我负责。',
  ],
};

export const nav = [
  { label: '作品', href: '/index.html#peertrace' },
  { label: '研究', href: '/index.html#research' },
  { label: '关于我', href: '/index.html#about' },
];

const t = (n: number) => `/media/slides/tungsten-${String(n).padStart(2, '0')}.webp`;
const mo = (n: number) => `/media/slides/molybdenum-${String(n).padStart(2, '0')}.webp`;
export const decks = [
  {
    id: 'tungsten',
    name: '钨产业链',
    full: '中国钨产业链升级与中日贸易及出口管制影响分析',
    frame: ['供给与价值', '价格与格局', '管制与中日博弈', '升级与路径'],
    slides: [
      '核心结论：资源管制重塑中枢，唯矿权一体化与高端制品穿越周期',
      '资源供给：中国控全球 79% 产量且指标趋紧，开采强度差与回收差距筑底',
      '价值解剖：原料占 APT 成本 93% 压缩加工差，全链呈两头高利周期分化',
      '价格复盘：精矿冲顶后大幅回撤筑底，欧洲 APT 构筑 2.5–3 倍价格墙',
      '竞争格局：26Q3 回调显盈利韧性分化，矿权一体与高端刀片抗跌突出',
      '出口管制：两阶段精准升级纳管 80 家日企，出口呈量降 23% 额增 198% 剪刀差',
      '中日博弈：中国握上游供给优势，但高端刀片仍存 1.39 倍逆差与 3 倍单价墙',
      '需求跃迁：消费稳增至 7.57 万吨，光伏钨丝、AI 微钻与航发成高增引擎',
      '生态与标杆：全链一体与专精冠军领跑，中钨、厦钨、华锐跑通三类范式',
      '前景与路径：高枢震荡与受益排序清晰，三类企业分阶段加速突围',
    ].map((title, i) => ({ title, src: t(i + 3) })),
  },
  {
    id: 'molybdenum',
    name: '钼产业链',
    full: '中国钼产业链升级与高端材料应用前景分析',
    frame: ['供给与产能', '需求与价格', '赛道与替代', '格局与路径'],
    slides: [
      '核心结论：硬缺口托举高位中枢至 2028，2029 沙坪沟迎供给分水岭',
      '资源供给：中国控 46% 储量 37% 产量，原生与伴生双轨共振偏紧',
      '产能辨析：三量换算还原体量，国内外 2026–28 实质放量皆稀缺',
      '供需政策：净进口两年翻近四倍，双口径闭环与再生保级待提',
      '需求剪刀差：粗钢跌破 10 亿吨，特钢结构升级与钢招逆增托底',
      '价格与价值：精矿跃升至 5375 元，剥离矿权后加工毛利高 17 个百分点',
      '赛道对标：炉料规模最大却内卷，化工稳健高利、金属深加工壁垒最高',
      '高端替代：面板靶材已破局、NAND 以钼代钨商用，须破四大制约',
      '竞争格局：资源一体化盈利领先，无矿深加工与独立铁厂分化显著',
      '前景与路径：锚定 2029 沙坪沟分水岭，分类三泳道抢占高纯高地',
    ].map((title, i) => ({ title, src: mo(i + 3) })),
  },
];

export type CaseSection = { heading: string; body?: string; list?: { term: string; text: string }[] };
export const cases: Record<string, { lead: string; sections: CaseSection[] }> = {
  peertrace: {
    lead: '做同业对标时，最耗时间的往往不是分析，而是把几家公司年报里的数字一个个找出来、对齐口径，再向别人证明它们没有抄错。PeerTrace 把这一步交给程序，把“这个数从哪来”的答案留在每个数字旁边。',
    sections: [
      { heading: '怎么用', body: '打开本地界面，进度条带你走完四步：添加报告、确认信息、读取分析、查看结果。第一次读一份年报要 10 到 30 秒，读过的报告下次不用再等；也可以一条命令直接出结果。核对数字时可以只用键盘：J 和 K 切换，Enter 确认，E 填写。' },
      { heading: '每个数字都能追到原页', body: '点任一数字，右侧打开报告原页并把它圈出来。实心红圈是需要人看一眼的数字，虚线圈是由它们算出来的比率，核对完会自动消失。核对记录保存在报告文件夹里，也会写进导出的报告。结论由固定规则写成，同样的报告永远得到同样的文字。' },
      {
        heading: '报告回答的问题',
        list: [
          { term: '核心判断', text: '谁领先，这一期最大的变化是什么' },
          { term: '回报从哪里来', text: '杜邦分析：ROE 的差距来自净利率、周转率还是杠杆' },
          { term: '每 100 元收入的去向', text: '共同比分析：成本、税金、各项费用和净利润的占比' },
          { term: '营运效率', text: '存货、应收、应付天数和现金转换周期' },
          { term: '偿债与现金流', text: '从净利润一步步调到经营现金流，起点和终点都与报表对上' },
          { term: '税负', text: '从法定税率到实际税率的逐项拆解' },
          { term: '风险信号', text: 'Altman Z″、Piotroski F、Beneish M 与应计比率等' },
          { term: '数据可靠性', text: '多少数字可以直接用，哪些待核对，每个数字的来源' },
        ],
      },
      { heading: '产出什么', body: '一份可以离线打开、直接发给别人的分析报告；一本十张表的 Excel 工作簿，“公式底稿”里是真实的 Excel 公式，改一个输入，下游比率跟着变；可以读进 Stata 或 pandas 的面板数据；以及结论做标题、原生图表可编辑的 Word 简报和 PPT。界面与全部产出都可以切换成英文。' },
    ],
  },
  insightflow: {
    lead: '经营分析的结论，常常经不起一句追问：这个数从哪来，口径对不对，预测有多大把握？InsightFlow 把零售交易数据画成一条资金河，让每一项流出都能钻取到来源，并在做决定之前先模拟结果。',
    sections: [
      {
        heading: '它能回答什么',
        list: [
          { term: '钱去了哪里', text: '动态资金流：点击任一项流出，钻取到品类和市场' },
          { term: '利润为什么变了', text: '价格、销量、结构、成本逐项桥接，相加等于实际变化' },
          { term: '该不该调价', text: '用订单数据估计价格弹性，估算每次调价的利润影响' },
          { term: '这个方案值不值得做', text: 'Monte Carlo 模拟，并自动搜索 245 个价格、折扣与营销组合' },
          { term: '哪些客户可能流失', text: '流失预测模型，经过跨期验证才启用' },
          { term: '这次 A/B 测试能下结论吗', text: 'Bootstrap 区间、分组检查与样本量估算' },
          { term: '这些数字可信吗', text: '逐行记录来源，指标可信度由最弱的输入决定' },
        ],
      },
      { heading: '在真实账本上验证', body: '在公开数据集 UCI Online Retail II 的 106 万行交易上测试了导入、对账和全部页面：对账零误差；营收预测误差 WAPE 6.5%，比“沿用上月”的基准低 55%；客户流失预测 AUC 0.79。' },
      { heading: '口径治理', body: '在真实账本里修复了三类口径错误：缺少折扣列时被虚增的折扣、零价行导致整批拒收、邮费与平台费被计入销售。' },
    ],
  },
  industry: {
    lead: '两份笔试作品，各 14 页，题目分别是中国钨产业链升级与中日贸易及出口管制影响、中国钼产业链升级与高端材料应用前景。我想回答的是：资源管控、出口管制和下游需求，怎样同时牵动一条关键小金属的产业链。',
    sections: [
      { heading: '研究框架', body: '两份研究都按“供给、价格、政策与竞争、升级路径”展开：先看资源和产能的真实体量，再看价格与价值在链条上怎样分配，然后进入政策、贸易与竞争格局，最后落到不同类型企业的路径。每一页标题就是这一页的结论。' },
      { heading: '每个数字站得住', body: '每页底部写明资料来源，涵盖 USGS、自然资源部、行业协会、海关与上市公司公告等公开资料；最后一页附核心口径与估算公式说明，另有一份逐条核对过可访问性的参考链接汇总。' },
    ],
  },
  sea: {
    lead: '候选品看起来有潜力，不代表成本已经算全、证据已经过关，或者现金流撑得住试销。SEA Scout 把选品、数据审计、利润风险测算、样品、外包任务、人工审批、试销和对账串成一条受控的流程。',
    sections: [
      {
        heading: '三道护栏',
        list: [
          { term: '数据进入前', text: '检查字段映射，以及新增、变化、未变、删除的记录' },
          { term: '资金投入前', text: '核对总预算、分类预算、任务验收与现金状态' },
          { term: '继续扩张前', text: '结合订单对账、库存现金流和阶段闸门' },
        ],
      },
      { heading: '变更可追溯', body: '原始文件保存只读快照与 SHA-256，批量导入任一失败时整批回滚。平台规则更新时，先显示新旧差异、重算 SKU 利润与保本指标，再由人批准。' },
      { heading: '一份可以检查的报告', body: '演示报告对五个合成候选完成审计，分成“谨慎小测”“关键证据未通过”和“淘汰”，判断与成本、风险、证据和建议的试销规模放在同一份输出里。' },
    ],
  },
};

/** How each project works, step by step. Shown on the case pages. */
type Step = { code: string; title: string; detail: string; accent?: 'ice' | 'lamp' | 'proof' };
export const steps: Record<string, Step[]> = {
  peertrace: [
    { code: '第 1 步', title: 'PDF 财报定位解析', detail: '拖入多家上市公司年报，自动定位合并三大表与附注。', accent: 'ice' },
    { code: '第 2 步', title: '90 项指标规则抽取', detail: '不调用大模型，用固定的财务规则对齐口径，输出杜邦、共同比与税负拆解。', accent: 'ice' },
    { code: '第 3 步', title: '勾稽校验与红圈核对', detail: '读不准的数字画红圈，由它算出的比率画虚线圈，用 J、K、Enter 就能对着原页核完。', accent: 'proof' },
    { code: '第 4 步', title: '导出可编辑的文件', detail: '离线 HTML 报告、带真实公式的十表 Excel 底稿、Stata 面板、Word 简报与 PPT。', accent: 'lamp' },
  ],
  sea: [
    { code: '第 1 步', title: '候选品证据采集', detail: '入库前校验字段映射与新增/变化/删除记录。', accent: 'ice' },
    { code: '第 2 步', title: '保存只读快照', detail: '原始文件存快照与 SHA-256，批量导入任一出错就整批回滚。', accent: 'ice' },
    { code: '第 3 步', title: '利润与费率差异重算', detail: '平台规则更新先展示差异并重算 SKU 保本点。', accent: 'lamp' },
    { code: '第 4 步', title: '人工资金审批闸门', detail: '总预算、分类预算与现金状态齐备方允许放行。', accent: 'proof' },
    { code: '第 5 步', title: '小额试销与外包验收', detail: '将选品、样品、任务验收与试销规模绑定输出。', accent: 'ice' },
    { code: '第 6 步', title: '订单对账与扩张复核', detail: '结合真实订单与库存现金流决定是否继续扩张。', accent: 'lamp' },
  ],
  industry: [
    { code: '供给', title: '资源供给与产能辨析', detail: '核对 USGS / 自然资源部指标、原生与伴生双轨、三量换算还原真实体量。', accent: 'ice' },
    { code: '价格', title: '价格复盘与价值解剖', detail: '拆解原料成本占比（APT 93%）、加工毛利分化与内外盘 2.5–3× 价墙。', accent: 'lamp' },
    { code: '政策', title: '出口管制与竞争博弈', detail: '追踪两阶段精准纳管 80 家日企后的量额剪刀差、高端刀片逆差与靶材突破。', accent: 'proof' },
    { code: '路径', title: '需求变化与企业路径', detail: '锚定光伏钨丝 / AI 微钻 / 2029 沙坪沟分水岭，分类梳理标杆企业突围泳道。', accent: 'ice' },
  ],
};
