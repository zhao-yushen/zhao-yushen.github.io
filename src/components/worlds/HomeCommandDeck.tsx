import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { sfx } from '../../lib/sfx';

type ArtifactNode = {
  id: string;
  code: string;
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
    code: 'SYS-01',
    name: 'PeerTrace',
    sector: '产品工程',
    kpi: '96.4%',
    kpiLabel: 'A 股留出年报读取准确率',
    summary: '全离线同业对标引擎：90 项指标自动抽取、36/36 三表勾稽、点击数字直追年报原页红圈。',
    tags: ['0 AI 联网', 'Excel 真实公式', '原页锚定'],
    thumb: '/media/peertrace/report.webp',
  },
  {
    id: 'insightflow',
    code: 'SYS-02',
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
    code: 'RES-02',
    name: '钨·钼产业链研究',
    sector: '行业与学术',
    kpi: '2 × 14页',
    kpiLabel: '全链条可核验行业深度 PPT',
    summary: '围绕资源管控、中日贸易博弈、价格墙与高端靶材替代搭建四维框架，逐页写明信源与公式。',
    tags: ['USGS/海关', '公式口径闭环', '3D 展陈'],
    thumb: '/media/slides/tungsten-03.webp',
  },
  {
    id: 'sea',
    code: 'SYS-03',
    name: 'SEA Scout',
    sector: '产品工程',
    kpi: '3 道闸门',
    kpiLabel: '离线受控选品与资金审批流',
    summary: 'SHA-256 原始快照、批量导入原子回滚、平台费率差异人工审批，先控风险再投资金。',
    tags: ['SHA-256 快照', '原子回滚', '人工闸门'],
    thumb: '/media/sea/report.webp',
  },
  {
    id: 'research',
    code: 'RES-01',
    name: 'SSCI 在审研究',
    sector: '行业与学术',
    kpi: '3 篇',
    kpiLabel: 'SSCI 一区期刊审稿中',
    summary: '技术暴露与劳动市场（DID/DML）、能源制度双路径复现（Python×R）、42 部门递归动态 CGE。',
    tags: ['DID / Event Study', 'Double ML', '42 部门 CGE'],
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
                <span className="t-meta text-[0.64rem] text-ice">
                  {item.sector} · {item.code}
                </span>
                <h3 className="mt-0.5 font-serif text-[1.24rem] text-white">{item.name}</h3>
              </div>
              <div className="text-right">
                <p className="t-num text-[1.7rem] leading-none text-lamp">{item.kpi}</p>
                <p className="mt-0.5 text-[0.65rem] text-dim">{item.kpiLabel}</p>
              </div>
            </div>

            {item.thumb ? (
              <div className="mt-3 overflow-hidden rounded-lg border border-fg/12 bg-[#070c16]">
                <img src={item.thumb} alt={item.name} className="aspect-[16/8.2] w-full object-cover object-top" />
              </div>
            ) : (
              <div className="mt-3 rounded-lg border border-ice/18 bg-[#0a1324] p-3">
                <div className="flex items-center justify-between text-[0.64rem] text-ice/80">
                  <span className="mono">ECONOMETRICS &amp; CGE LAB</span>
                  <span className="mono">PYTHON × R DUAL-PATH</span>
                </div>
                <svg viewBox="0 0 260 62" className="mt-1.5 h-12 w-full" aria-hidden="true">
                  <line x1="0" y1="38" x2="260" y2="38" stroke="rgba(241,245,249,0.14)" strokeDasharray="3 3" />
                  <line x1="110" y1="5" x2="110" y2="56" stroke="rgba(224,180,107,0.45)" strokeDasharray="2 3" />
                  <path d="M 10 39 L 45 37 L 80 40 L 110 38 L 145 27 L 185 19 L 220 14 L 250 11" fill="none" stroke="var(--color-ice)" strokeWidth="2" />
                  {[[10, 39], [45, 37], [80, 40], [110, 38], [145, 27], [185, 19], [220, 14], [250, 11]].map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r={idx >= 4 ? 3 : 2} fill={idx >= 4 ? 'var(--color-lamp)' : 'var(--color-ice)'} />
                  ))}
                </svg>
              </div>
            )}

            <p className="mt-2.5 text-[0.76rem] leading-[1.6] text-fg/82">{item.summary}</p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-fg/10 pt-2.5">
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((t) => (
                  <span key={t} className="mono rounded-md border border-ice/22 bg-ice/10 px-2 py-0.5 text-[0.63rem] text-ice">
                    {t}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => go(item.id)}
                className="rounded-full bg-lamp px-3.5 py-1 text-[0.74rem] font-medium text-void transition hover:shadow-[0_0_20px_rgb(224_180_107/0.75)]"
              >
                跃迁进入 →
              </button>
            </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Low-profile translucent telemetry strip — sits cleanly at lower right */}
      <div className="glass-screen border-beam px-3.5 py-3">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="t-meta flex items-center gap-2 text-[0.64rem] text-ice">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ice shadow-[0_0_8px_var(--color-ice)]" />
            QUICK RADAR · 悬停预览 / 点击直达
          </span>
          <span className="mono text-[0.62rem] text-dim">05 ARTIFACTS</span>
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
                <span className={`mono block text-[0.58rem] ${on ? 'text-ice' : 'text-dim'}`}>{a.code}</span>
                <span className="mt-0.5 block truncate text-[0.76rem] font-medium">{a.name.replace('产业链研究', '').replace(' 在审研究', '')}</span>
                <span className="t-num mt-1 block text-[0.95rem] text-lamp">{a.kpi}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. Capability Radar + AI-Native Engineering Pipeline ---------- */
const AXES = [
  { label: '实证计量 · 因果识别', short: '计量因果', score: 0.94, note: 'DID / 事件研究 / RIF / Double ML / 稳健性检验' },
  { label: '财务审计 · 指标工程', short: '财报工程', score: 0.96, note: 'PeerTrace 90 项指标解析、36 项三表勾稽与原页溯源' },
  { label: '行业研究 · 政策分析', short: '产业研究', score: 0.90, note: '钨钼全链研报、84 页政府提交投研报告、运营商战略' },
  { label: '全栈数据产品开发', short: '产品工程', score: 0.92, note: 'InsightFlow / SEA Scout / Astro+React+WebGL 交付' },
  { label: '经济建模 · 情景仿真', short: '建模仿真', score: 0.88, note: '42 部门递归动态 CGE、嵌套 CES、Monte Carlo 搜索' },
];

export function CapabilityAndPipeline() {
  const [hoverAxis, setHoverAxis] = useState(0);
  const cx = 130, cy = 118, R = 78;
  const pt = (idx: number, ratio: number) => {
    const a = -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;
    return [cx + Math.cos(a) * R * ratio, cy + Math.sin(a) * R * ratio] as const;
  };
  const poly = AXES.map((ax, i) => pt(i, ax.score).join(',')).join(' ');

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
      {/* Left: Interactive 5-Axis Capability Radar */}
      <div className="bento-card glow-edge tech-grid flex flex-col justify-between p-6">
        <div className="flex items-center justify-between">
          <span className="t-meta text-ice">CAPABILITY MATRIX</span>
          <span className="mono text-[0.68rem] text-dim">悬停维度查看</span>
        </div>

        <div className="my-2 grid items-center gap-4 sm:grid-cols-[15rem_minmax(0,1fr)]">
          <svg viewBox="0 0 260 236" className="mx-auto w-full max-w-[240px]" aria-label="五维核心能力雷达图">
            {[0.33, 0.66, 1].map((r) => (
              <polygon
                key={r}
                points={AXES.map((_, i) => pt(i, r).join(',')).join(' ')}
                fill="none"
                stroke="rgba(241,245,249,0.11)"
                strokeWidth="1"
              />
            ))}
            {AXES.map((_, i) => {
              const [x, y] = pt(i, 1);
              return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(241,245,249,0.1)" strokeWidth="1" />;
            })}
            <polygon points={poly} fill="rgba(79,209,232,0.16)" stroke="var(--color-ice)" strokeWidth="1.8" />
            {AXES.map((ax, i) => {
              const [x, y] = pt(i, ax.score);
              const [lx, ly] = pt(i, 1.24);
              const active = i === hoverAxis;
              return (
                <g key={ax.short} onMouseEnter={() => setHoverAxis(i)} className="cursor-pointer">
                  <circle cx={x} cy={y} r={active ? 5 : 3.2} fill={active ? 'var(--color-lamp)' : 'var(--color-ice)'} />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-fg/85 text-[10.5px]"
                    style={{ fill: active ? 'var(--color-lamp)' : 'rgba(241,245,249,0.75)' }}
                  >
                    {ax.short}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="space-y-2">
            {AXES.map((ax, i) => (
              <button
                key={ax.short}
                type="button"
                onMouseEnter={() => setHoverAxis(i)}
                onClick={() => setHoverAxis(i)}
                className={`block w-full rounded-lg border px-3 py-2 text-left transition ${
                  hoverAxis === i
                    ? 'border-ice/50 bg-ice/10 text-white'
                    : 'border-fg/8 bg-void/45 text-fg/70 hover:border-fg/20'
                }`}
              >
                <div className="flex items-center justify-between text-[0.78rem]">
                  <span>{ax.label}</span>
                  <span className="mono text-[0.7rem] text-lamp">{Math.round(ax.score * 100)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <p className="rounded-lg border border-fg/10 bg-void/65 px-3.5 py-2.5 text-[0.8rem] text-fg/82">
          <span className="mr-2 text-ice">▸</span>
          {AXES[hoverAxis].note}
        </p>
      </div>

      {/* Right: AI-Native Research & Engineering Pipeline */}
      <div className="bento-card glow-edge flex flex-col justify-between p-6">
        <div className="flex items-center justify-between">
          <span className="t-meta text-lamp">AI-NATIVE RESEARCH &amp; BUILD PIPELINE</span>
          <span className="mono rounded-full border border-ice/25 bg-ice/10 px-2.5 py-0.5 text-[0.65rem] text-ice">
            HUMAN-VERIFIED LOOP
          </span>
        </div>

        <div className="my-5 grid gap-3 sm:grid-cols-2">
          {[
            {
              step: '01 · INPUT',
              title: '原始数据源与制度文本',
              items: ['上市公司公开年报 PDF', 'CPS / O*NET / UCI 百万级微观数据', 'USGS / 自然资源部 / 政策文件'],
              tone: 'border-fg/12',
            },
            {
              step: '02 · ENGINE',
              title: 'Claude Code + Codex 协同开发',
              items: ['Python / R 双路径计量与清洗', '规则抽取 + 勾稽引擎（零幻觉）', 'React / WebGL 交互式可视化前端'],
              tone: 'border-ice/30 bg-ice/[0.04]',
            },
            {
              step: '03 · VERIFY',
              title: '硬核口径核验与风控闸门',
              items: ['原页红圈锚定 & 36 项勾稽检查', 'SHA-256 只读快照与原子回滚', '安慰剂 / 留一法 / 参数敏感性'],
              tone: 'border-lamp/30 bg-lamp/[0.04]',
            },
            {
              step: '04 · OUTPUT',
              title: '可交付、可复现的真实成果',
              items: ['带真实公式 Excel / Stata 面板 / PPT', '106 万行零误差经营分析平台', 'SSCI 一区在审论文 & 政府提交报告'],
              tone: 'border-fg/12',
            },
          ].map((b) => (
            <div key={b.step} className={`rounded-xl border p-4 ${b.tone} bg-void/55`}>
              <span className="t-meta text-[0.64rem] text-ice">{b.step}</span>
              <p className="mt-1 font-serif text-[0.98rem] text-white">{b.title}</p>
              <ul className="mt-2.5 space-y-1 text-[0.76rem] text-fg/72">
                {b.items.map((it) => (
                  <li key={it} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-lamp" />
                    <span>{it}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="text-[0.78rem] text-dim">
          AI 负责加速检索、编码与排版迭代；<b className="font-normal text-fg">问题定义、统计口径核验、风控闸门与最终判断全部由人把关。</b>
        </p>
      </div>
    </div>
  );
}

/* ---------- 3. Infinite Tech & Methods Stack Marquee ---------- */
const STACK = [
  'Python', 'R Language', 'Stata', 'TypeScript', 'React 19', 'Astro 7', 'WebGL / GLSL',
  'DID / Event Study', 'Double ML', 'RIF Quantile', '42-Sector CGE', 'Nested CES',
  'Monte Carlo', 'Pandas / DuckDB', 'Tailwind CSS 4', 'Motion / Lenis', 'Claude Code', 'Codex',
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
