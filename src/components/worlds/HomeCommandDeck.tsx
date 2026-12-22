import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { research } from '../../data/site';
import { sfx } from '../../lib/sfx';

type ArtifactNode = {
  id: string;
  name: string;
  sector: '产品工程' | '行业与学术';
  kpi: string;
  kpiLabel: string;
  summary: string;
  tags: string[];
  thumb?: string;
};

const ARTIFACTS: ArtifactNode[] = [
  {
    id: 'peertrace',
    name: 'PeerTrace',
    sector: '产品工程',
    kpi: '96.4%',
    kpiLabel: 'A 股留出年报读取准确率',
    summary: '全离线同业对标引擎：90 项指标自动抽取、三表勾稽、点任一数字就能打开年报原页。',
    tags: ['不用 AI、不联网', 'Excel 真实公式', '追到原页'],
    thumb: '/media/peertrace/report.webp',
  },
  {
    id: 'insightflow',
    name: 'InsightFlow',
    sector: '产品工程',
    kpi: '106万行',
    kpiLabel: 'UCI 真实零售账本零误差验证',
    summary: '开源经营分析平台：资金河下钻、利润桥拆解、245 组 Monte Carlo 方案搜索，WAPE 6.5%。',
    tags: ['WAPE 6.5%', 'AUC 0.79', '开源 GitHub'],
    thumb: '/media/insightflow/overview.webp',
  },
  {
    id: 'industry',
    name: '钨·钼产业链研究',
    sector: '行业与学术',
    kpi: '2 × 14页',
    kpiLabel: '两份产业链研究 PPT',
    summary: '围绕资源管控、中日贸易博弈、价格墙与高端靶材替代搭建四维框架，逐页写明数据出处与估算公式。',
    tags: ['USGS、海关等公开来源', '估算附公式', '可逐页翻阅'],
    thumb: '/media/slides/tungsten-03.webp',
  },
  {
    id: 'sea',
    name: 'SEA Scout',
    sector: '产品工程',
    kpi: '3 道闸门',
    kpiLabel: '离线受控选品与资金审批流',
    summary: '原始文件留只读快照，导入任一失败整批回滚，费率变更由人批准，先看风险再投钱。',
    tags: ['只读快照', '整批回滚', '人工审批'],
    thumb: '/media/sea/report.webp',
  },
  {
    id: 'research',
    name: '在审论文',
    sector: '行业与学术',
    kpi: '3 篇',
    kpiLabel: 'SSCI 期刊审稿中',
    summary: '技术与劳动市场、能源政策与企业行为、经济模型与情景推演。只展示议题与方法。',
    tags: ['双重差分', 'Double ML', '42 部门 CGE'],
  },
];

/* ---------- 1. Compact Expandable Telemetry Strip (leaves cliffside glass study 100% unobstructed) ---------- */
export function HomeCommandDeck({ go }: { go: (id: string) => void }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const item = openIdx !== null ? ARTIFACTS[openIdx] : null;

  return (
    <div
      className="relative"
      data-no-drag
      onMouseLeave={() => setOpenIdx(null)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpenIdx(null);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpenIdx(null);
      }}
    >
      {/* Floating Holographic Preview Card with seamless pb-3 hover bridge so cursor never drops popover */}
      <AnimatePresence>
        {item && (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 12, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="absolute bottom-full right-0 z-30 w-[min(34rem,100%)] pb-3"
          >
            <div className="glass-screen border-beam tech-grid p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="t-meta text-ice">
                  {item.sector}
                </span>
                <h3 className="mt-0.5 font-serif text-[1.24rem] text-white">{item.name}</h3>
              </div>
              <div className="text-right">
                <p className="t-num text-[1.7rem] leading-none text-lamp">{item.kpi}</p>
                <p className="mt-0.5 text-[0.7rem] text-dim">{item.kpiLabel}</p>
              </div>
            </div>

            {item.thumb ? (
              <div className="mt-3 overflow-hidden rounded-lg border border-fg/12 bg-[#070c16]">
                <img src={item.thumb} alt={item.name} className="aspect-[16/8.2] w-full object-cover object-top" />
              </div>
            ) : (
              <dl className="mt-3 divide-y divide-fg/8 rounded-lg border border-ice/18 bg-[#0a1324] px-3.5 text-[0.76rem]">
                {research.topics.map((t) => (
                  <div key={t.id} className="grid grid-cols-[8.2rem_minmax(0,1fr)] gap-3 py-2">
                    <dt className="text-ice">{t.area}</dt>
                    <dd className="text-fg/80">{t.methods.slice(-3).join('、')}</dd>
                  </div>
                ))}
              </dl>
            )}

            <p className="mt-2.5 text-[0.76rem] leading-[1.6] text-fg/82">{item.summary}</p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-fg/10 pt-2.5">
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((t) => (
                  <span key={t} className="mono rounded-md border border-ice/22 bg-ice/10 px-2 py-0.5 text-[0.7rem] text-ice">
                    {t}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(item.id)}
                className="rounded-full bg-lamp px-3.5 py-1 text-[0.74rem] font-medium text-void transition hover:shadow-[0_0_20px_rgb(224_180_107/0.75)]"
              >
                进入这一站 →
              </button>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Low-profile translucent telemetry strip — sits cleanly at lower right */}
      <div className="glass-screen border-beam px-3.5 py-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-[0.76rem] tracking-[0.08em] text-fg/88">五项代表作品</span>
          <span className="text-[0.7rem] text-dim">
            <span className="hidden lg:inline">悬停预览，点击进入</span>
            <span className="lg:hidden">点击进入</span>
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {ARTIFACTS.map((a, idx) => {
            const on = openIdx === idx;
            return (
              <button
                key={a.id}
                type="button"
                onMouseEnter={() => {
                  sfx.tick();
                  setOpenIdx(idx);
                }}
                onFocus={() => setOpenIdx(idx)}
                onClick={() => go(a.id)}
                className={`rounded-xl border px-2.5 py-2 text-left transition-all ${
                  on
                    ? 'border-ice/65 bg-ice/15 text-white shadow-[0_0_22px_-10px_rgb(79_209_232/0.8)]'
                    : 'border-fg/10 bg-void/65 text-fg/78 hover:border-fg/25 hover:text-white'
                }`}
              >
                <span className="block truncate text-[0.76rem] font-medium">{a.name.replace('产业链研究', '')}</span>
                <span className="t-num mt-1 block text-[0.95rem] text-lamp">{a.kpi}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. Ability × work matrix (every dot is backed by something done) + how AI is used ---------- */
const MATRIX_WORKS = [
  { id: 'research', label: '在审论文', world: 'research' },
  { id: 'gov', label: '政府委托', world: null },
  { id: 'industry', label: '钨、钼研究', world: 'industry' },
  { id: 'peertrace', label: 'PeerTrace', world: 'peertrace' },
  { id: 'insightflow', label: 'InsightFlow', world: 'insightflow' },
  { id: 'sea', label: 'SEA Scout', world: 'sea' },
] as const;

type WorkId = (typeof MATRIX_WORKS)[number]['id'];

const ABILITIES: { label: string; done: Partial<Record<WorkId, string>> }[] = [
  {
    label: '计量与统计检验',
    done: {
      research: '双重差分、事件研究、RIF 分位数回归与 Double ML；其中一篇用 Python 与 R 双路径独立复现。',
      peertrace: '在开发中没用过的 A 股年报上做留出测试，指标读取准确率 94.9%–96.4%。',
      insightflow: '流失预测模型经过跨期验证才启用；A/B 实验给出 Bootstrap 区间与样本量估算。',
    },
  },
  {
    label: '财务与税务分析',
    done: {
      gov: '广西、宁夏脱贫攻坚后评估：核查专项资金支出，异常事项形成专项材料上报。',
      industry: '拆解产业链各环节的成本占比与毛利分化，比较上市公司的盈利韧性。',
      peertrace: '约 90 项财务指标，生成杜邦、共同比、营运效率、偿债与税负拆解。',
      insightflow: '利润桥把价格、销量、结构、成本逐项相加，合计等于实际变化。',
      sea: '平台费率变更时重算 SKU 利润与保本指标，先看差异再批准。',
    },
  },
  {
    label: '行业与政策研究',
    done: {
      research: '以澳大利亚 Safeguard Mechanism 为制度背景，核验规则变化与受影响设施。',
      gov: '独立执笔 84 页兰州新区投资专题报告；参与甘肃省“十五五”卫生健康规划研究。',
      industry: '两份 14 页产业链研究，从资源、价格、政策到竞争格局，每页标明公开出处。',
    },
  },
  {
    label: '建模与情景模拟',
    done: {
      research: '以 42 部门社会核算矩阵搭建递归动态 CGE，比较税率路径与收入返还方式。',
      gov: '用 DEA 测算 32 个行业的投资效率，研判 2026 年投资形势与重点方向。',
      insightflow: 'Monte Carlo 模拟，并自动搜索 245 个价格、折扣与营销组合。',
    },
  },
  {
    label: '产品设计与开发',
    done: {
      peertrace: '从读取、核对到出报告全部独立开发，可导出 Excel 底稿、Word 简报与 PPT。',
      insightflow: '独立开发并开源，覆盖导入对账、利润桥、预测、定价、实验与行动清单。',
      sea: '个人开源的离线工作流，把证据、成本、阶段闸门与人工审批串成一条路径。',
    },
  },
];

export function CapabilityAndPipeline({ go }: { go: (id: string) => void }) {
  const [sel, setSel] = useState<{ r: number; w: WorkId }>({ r: 0, w: 'research' });
  const work = MATRIX_WORKS.find((w) => w.id === sel.w)!;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1.12fr)]">
      <div className="bento-card glow-edge flex flex-col justify-between p-5 sm:p-6">
        <div>
          <p className="font-serif text-[1.1rem] text-white">每项能力，用在了哪件作品里</p>
          <p className="mt-1 text-[0.8rem] text-fg/68">亮点代表真的做过，点开看具体做了什么。</p>
        </div>

        <table className="mt-3 w-full table-fixed border-collapse">
          <caption className="sr-only">能力与作品对照表</caption>
          <colgroup>
            <col className="w-[34%]" />
            {MATRIX_WORKS.map((w) => (
              <col key={w.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td />
              {MATRIX_WORKS.map((w) => (
                <th key={w.id} scope="col" className="h-[6.4rem] pb-2.5 align-bottom font-normal">
                  <span
                    className={`inline-block text-[0.78rem] tracking-[0.06em] transition-colors [writing-mode:vertical-rl] ${
                      sel.w === w.id ? 'text-lamp' : 'text-fg/72'
                    }`}
                  >
                    {w.label}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ABILITIES.map((a, r) => (
              <tr key={a.label} className={`border-t border-fg/10 transition-colors ${sel.r === r ? 'bg-ice/[0.07]' : ''}`}>
                <th
                  scope="row"
                  className={`py-1 pl-1.5 text-left text-[0.84rem] font-normal leading-[1.4] transition-colors ${sel.r === r ? 'text-white' : 'text-fg/78'}`}
                >
                  <span className="[word-break:keep-all]">
                    {a.label.split('与')[0]}与<wbr />
                    {a.label.split('与')[1]}
                  </span>
                </th>
                {MATRIX_WORKS.map((w) => {
                  const on = sel.r === r && sel.w === w.id;
                  return (
                    <td key={w.id} className={`p-0 text-center transition-colors ${sel.w === w.id ? 'bg-lamp/[0.06]' : ''}`}>
                      {a.done[w.id] ? (
                        <button
                          type="button"
                          aria-pressed={on}
                          aria-label={`${a.label}，${w.label}`}
                          onMouseEnter={() => setSel({ r, w: w.id })}
                          onFocus={() => setSel({ r, w: w.id })}
                          onClick={() => {
                            sfx.tick();
                            setSel({ r, w: w.id });
                          }}
                          className="grid h-11 w-full place-items-center"
                        >
                          <span
                            className={`block rounded-full transition-all duration-200 ${
                              on ? 'h-4 w-4 bg-lamp shadow-[0_0_18px_rgb(224_180_107/0.85)]' : 'h-2.5 w-2.5 bg-ice'
                            }`}
                          />
                        </button>
                      ) : (
                        <span className="grid h-11 place-items-center" aria-label="没有用到">
                          <span className="block h-1 w-1 rounded-full bg-fg/22" />
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 min-h-[6.6rem] rounded-lg border border-fg/12 bg-void/65 px-4 py-3" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.8rem] text-lamp">
              {work.label}
              <span className="ml-2 text-fg/60">{ABILITIES[sel.r].label}</span>
            </p>
            {work.world && (
              <button type="button" onClick={() => go(work.world!)} className="shrink-0 text-[0.78rem] text-ice hover:underline">
                去这一站
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[0.86rem] leading-[1.7] text-fg/88">{ABILITIES[sel.r].done[sel.w]}</p>
        </div>
      </div>

      <div className="bento-card glow-edge flex flex-col justify-between p-5 sm:p-6">
        <div>
          <p className="font-serif text-[1.1rem] text-white">我和 AI 怎么分工</p>
          <p className="mt-1 text-[0.8rem] text-fg/68">AI 加快检索、编码与排版；问题定义、口径核验和最终判断由我负责。</p>
        </div>

        <ol className="my-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            {
              title: '准备资料',
              items: ['上市公司公开年报 PDF', 'CPS、O*NET、UCI 等公开数据', 'USGS、自然资源部与政策文件'],
              tone: 'border-fg/12',
            },
            {
              title: '用 AI 协同开发',
              items: ['工具是 Claude Code 与 Codex', 'Python 与 R 双路径计量与清洗', '规则抽取与勾稽核对，不调用大模型'],
              tone: 'border-ice/30',
            },
            {
              title: '由我核验',
              items: ['对照年报原页，检查三表勾稽', '安慰剂、留一法与参数敏感性检验', '资金动作必须人工批准'],
              tone: 'border-lamp/45',
            },
            {
              title: '交付',
              items: ['带真实公式的 Excel、Word、PPT', '开源的分析平台与离线工具', '在审论文与政府委托报告'],
              tone: 'border-fg/12',
            },
          ].map((b, i) => (
            <li key={b.title} className={`rounded-xl border bg-void/55 p-4 ${b.tone}`}>
              <p className="flex items-baseline gap-2.5 font-serif text-[1rem] text-white">
                <span className="t-num text-[1.05rem] text-lamp">{i + 1}</span>
                {b.title}
              </p>
              <ul className="mt-2.5 space-y-1 text-[0.8rem] leading-[1.6] text-fg/76">
                {b.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        <TechStackMarquee />
      </div>
    </div>
  );
}

/* ---------- 3. Tools and methods marquee ---------- */
const STACK = [
  'Python', 'pandas、NumPy', 'R', 'Excel', 'SQLite', '双重差分', '事件研究', 'RIF 分位数回归', 'Double ML',
  '42 部门动态 CGE', 'DEA', 'Monte Carlo', 'React', 'Astro', 'TypeScript', 'WebGL', 'Git / GitHub', 'Claude Code', 'Codex',
];

export function TechStackMarquee() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-fg/10 bg-void/70 py-3">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#0b1220] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#0b1220] to-transparent" />
      <div className="marquee-track gap-2.5">
        {[...STACK, ...STACK].map((s, idx) => (
          <span
            key={`${s}-${idx}`}
            className="mono whitespace-nowrap rounded-full border border-fg/12 bg-panel/75 px-3.5 py-1 text-[0.74rem] text-fg/82 transition hover:border-ice/60 hover:text-ice"
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}
