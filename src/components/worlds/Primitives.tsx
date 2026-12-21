import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import GlassBridge from './GlassBridge';
import { sfx } from '../../lib/sfx';

/* ---------- 1. NumberTicker ---------- */
export function NumberTicker({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  active = true,
  className = '',
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  active?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!active || !inView) return;
    if (reduce) {
      setDisplay(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const dur = 460;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - k, 4);
      setDisplay(value * ease);
      if (k < 1) raf = requestAnimationFrame(step);
      else setDisplay(value);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, inView, value, reduce]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString('zh-CN');
  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/* ---------- 2. Reveal ---------- */
export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14, filter: 'blur(3px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.52, delay, ease: [0.25, 1, 0.5, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- 3. Technical Section Header (Full-Width Bento) ---------- */
export function SectionBar({
  index,
  code,
  title,
  right,
}: {
  index: string;
  code: string;
  title: string;
  right?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="t-num text-[1.45rem] text-ice">{index}</span>
        <span className="t-meta text-[0.66rem] text-lamp">{code}</span>
        <span className="h-3.5 w-px bg-fg/18" />
        <h3 className="font-serif text-[1.15rem] tracking-[0.12em] text-white">{title}</h3>
      </div>
      {right && <span className="mono text-[0.7rem] text-dim">{right}</span>}
      <div className="hairline mt-1 w-full" />
    </div>
  );
}

/* ---------- 4. Horizontal Architecture / Workflow Pipeline ---------- */
export function PipelineFlow({
  steps,
}: {
  steps: { code: string; title: string; detail: string; accent?: 'ice' | 'lamp' | 'proof' }[];
}) {
  return (
    <ol className={`grid gap-3.5 sm:grid-cols-2 ${steps.length >= 5 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
      {steps.map((s, i) => (
        <Reveal key={s.code} delay={i * 0.05}>
          <li className="bento-card glow-edge relative flex h-full flex-col justify-between p-4.5">
            <div className="flex items-center justify-between">
              <span
                className={`t-meta text-[0.65rem] ${
                  s.accent === 'lamp' ? 'text-lamp' : s.accent === 'proof' ? 'text-proof' : 'text-ice'
                }`}
              >
                {s.code}
              </span>
              {i < steps.length - 1 && <span className="mono text-[0.72rem] text-fg/28">→</span>}
            </div>
            <div className="mt-2.5">
              <p className="font-serif text-[1.02rem] text-white">{s.title}</p>
              <p className="mt-1.5 text-[0.8rem] leading-[1.62] text-fg/72">{s.detail}</p>
            </div>
          </li>
        </Reveal>
      ))}
    </ol>
  );
}

/* ---------- 5. InsightFlow Hero 5-Mode Console (4 Captures + Live Bridge) ---------- */
const INSIGHT_VIEWS = [
  { id: 'overview', label: '资金河', note: '点击任一项流出，下钻品类与市场明细' },
  { id: 'profit', label: '利润桥', note: '价格、销量、结构与成本逐项加总对齐' },
  { id: 'decision', label: '概率决策', note: 'Monte Carlo 模拟与 245 组方案搜索' },
  { id: 'markets', label: '全球市场', note: '交互地球仪下钻区域收入与流失率' },
  { id: 'sandbox', label: '⚡ 实时沙盘', note: '亲手拖动滑块验证降价对利润的真实冲击' },
] as const;

export function InsightConsole({ active }: { active: boolean }) {
  const [tab, setTab] = useState(0);
  const vid = useRef<HTMLVideoElement>(null);
  const cur = INSIGHT_VIEWS[tab];
  const isSandbox = cur.id === 'sandbox';

  useEffect(() => {
    const v = vid.current;
    if (!v || isSandbox) return;
    if (active) {
      v.currentTime = 0;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [active, tab, isSandbox]);

  return (
    <div data-no-drag>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ice/15 bg-[#0b1322]/90 px-4 py-2.5">
        <div role="tablist" aria-label="切换 InsightFlow 模块演示" className="flex flex-wrap gap-1">
          {INSIGHT_VIEWS.map((v, i) => {
            const on = i === tab;
            return (
              <button
                key={v.id}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => {
                  sfx.tick();
                  setTab(i);
                }}
                className={`relative rounded-full px-2.5 py-1 text-[0.72rem] transition-colors ${
                  on ? 'font-medium text-void' : 'text-fg/72 hover:text-fg'
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="insight-hero-tab"
                    className={`absolute inset-0 rounded-full ${v.id === 'sandbox' ? 'bg-ice' : 'bg-lamp'}`}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{v.label}</span>
              </button>
            );
          })}
        </div>
        <span className="t-meta hidden items-center gap-1.5 text-[0.64rem] text-ice sm:inline-flex">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ice shadow-[0_0_8px_var(--color-ice)]" />
          {isSandbox ? 'LIVE SIM' : 'REAL CAPTURE'}
        </span>
      </div>

      {isSandbox ? (
        <div className="max-h-[385px] overflow-y-auto bg-[#09101e] p-3">
          <GlassBridge />
        </div>
      ) : (
        <div className="relative bg-[#080e1a]">
          <video
            key={cur.id}
            ref={vid}
            src={`/media/insightflow/video/${cur.id}.mp4`}
            poster={`/media/insightflow/video/${cur.id}.webp`}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={`InsightFlow ${cur.label}演示`}
            className="aspect-video w-full"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fg/10 bg-[#0b1322]/95 px-4 py-2 text-[0.72rem]">
        <span className="text-fg/78">{cur.note}</span>
        <span className="mono text-[0.66rem] text-ice">UCI 106万行 · ERR 0.00 · WAPE 6.5%</span>
      </div>
    </div>
  );
}

/* ---------- 6. SEA Scout 3-Scenario Risk Gate Simulator + Audit Terminal ---------- */
type ScenarioId = 'pass' | 'block' | 'rollback';

const SCENARIOS: Record<
  ScenarioId,
  {
    label: string;
    failIdx: number; // -1 means all pass
    verdict: string;
    footer: string;
    log: string;
    override?: Record<number, string>;
  }
> = {
  pass: {
    label: '达标候选品',
    failIdx: -1,
    verdict: '谨慎小测',
    footer: '三道护栏全部通过 · 建议进入小额受控试销',
    log: '[OK] sha256=9f8a4c2e · budget=OK · human_approval=GRANTED -> TEST_BATCH',
  },
  block: {
    label: '费率未批拦截',
    failIdx: 1,
    verdict: '红线拦截',
    footer: '检测到平台费率变更未获人工批准，自动冻结资金动作',
    log: '[HALT] fee_diff=+2.4% unapproved -> BLOCK_DISBURSEMENT (human sign-off required)',
    override: { 1: '平台费率变更未批准 · 资金闸门锁定' },
  },
  rollback: {
    label: '导入原子回滚',
    failIdx: 0,
    verdict: '整批回滚',
    footer: '批量导入第 14 行字段校验失败，触发整批原子回滚保持账本洁净',
    log: '[ROLLBACK] batch_row_14 schema_mismatch -> REVERT_ALL · snapshot_intact=TRUE',
    override: { 0: '第 14 行字段缺失 · 整批原子回滚至上一快照' },
  },
};

const GATE_STEPS = [
  { g: '数据进入前', d: 'SHA-256 只读快照与字段映射校验（新增 / 变化 / 删除）', okText: '快照已锁定 · 字段零缺失' },
  { g: '资金投入前', d: '总预算、分类预算、平台费率差异与现金状态核验', okText: '预算合规 · 费率差异已批准' },
  { g: '继续扩张前', d: '订单对账、库存现金流与阶段闸门联合复核', okText: '现金流健康 · 放行下一阶段' },
];

export function SeaGateSimulator({ active }: { active: boolean }) {
  const [scenario, setScenario] = useState<ScenarioId>('pass');
  const [step, setStep] = useState(0);
  const cfg = SCENARIOS[scenario];

  useEffect(() => {
    if (!active) {
      setStep(0);
      return;
    }
    setStep(0);
    let k = 0;
    const maxStep = cfg.failIdx < 0 ? 4 : cfg.failIdx + 1;
    const t = setInterval(() => {
      k++;
      setStep(k);
      if (k >= maxStep) clearInterval(t);
    }, 340);
    return () => clearInterval(t);
  }, [active, scenario, cfg.failIdx]);

  const blocked = cfg.failIdx >= 0 && step >= cfg.failIdx + 1;
  const passed = cfg.failIdx < 0 && step >= 4;

  return (
    <div className="tech-grid" data-no-drag>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ice/15 bg-[#0b1322]/90 px-4 py-2.5">
        <span className="t-meta text-[0.66rem] text-ice">RISK GATE ENGINE · OFFLINE</span>
        <div role="tablist" aria-label="切换候选品演练情景" className="inline-flex rounded-full border border-fg/14 bg-void/80 p-0.5">
          {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={scenario === id}
              onClick={() => {
                if (id === 'pass') sfx.confirm();
                else sfx.alert();
                setScenario(id);
              }}
              className={`rounded-full px-2.5 py-1 text-[0.7rem] transition ${
                scenario === id
                  ? id === 'pass'
                    ? 'bg-ice font-medium text-void'
                    : 'bg-proof font-medium text-white'
                  : 'text-fg/70 hover:text-fg'
              }`}
            >
              {SCENARIOS[id].label}
            </button>
          ))}
        </div>
      </div>

      <ol className="space-y-1.5 p-4">
        {GATE_STEPS.map((g, idx) => {
          const isBlockHere = cfg.failIdx === idx && step >= idx + 1;
          const isAborted = cfg.failIdx >= 0 && idx > cfg.failIdx && blocked;
          const isPassHere = !isBlockHere && !isAborted && step > idx;
          const stateText = isBlockHere ? '已拦截' : isAborted ? '已中止' : isPassHere ? '通过' : '待检';
          return (
            <li
              key={g.g}
              className={`gate flex items-center gap-3.5 rounded-xl px-4 py-3 ${
                isBlockHere ? 'is-blocked' : isPassHere ? 'is-lit' : 'bg-void/45'
              }`}
            >
              <span className="t-num w-6 text-[1.2rem] text-fg/40">0{idx + 1}</span>
              <span className="gate-lamp relative h-2.5 w-2.5 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <p className="font-serif text-[0.98rem] tracking-[0.06em] text-white">{g.g}</p>
                <p className="mt-0.5 text-[0.75rem] text-fg/66">
                  {isBlockHere ? cfg.override?.[idx] : isPassHere ? g.okText : g.d}
                </p>
              </div>
              <span className={`t-meta shrink-0 ${isBlockHere ? 'text-proof' : isPassHere ? 'text-ice' : 'text-fg/35'}`}>
                {stateText}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="border-t border-fg/10 bg-[#080e1a]/95 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[0.76rem] text-fg/74">{cfg.footer}</span>
          <span
            className={`verdict rounded-full border px-3.5 py-0.5 text-[0.74rem] tracking-[0.1em] ${
              blocked ? 'is-blocked' : passed ? 'is-lit' : ''
            }`}
          >
            {blocked || passed ? cfg.verdict : '审计中…'}
          </span>
        </div>
        <p className="mono mt-2 truncate rounded-md border border-fg/8 bg-void px-2.5 py-1 text-[0.65rem] text-ice/80">
          {cfg.log}
        </p>
      </div>
    </div>
  );
}

/* ---------- 7. Dense Deliverable-Tagged GlowTimeline ---------- */
const EXP_TAGS: Record<string, string[]> = {
  华信咨询研究院: ['亚太/中东 ICT', '埃及电信投标', 'AI 治理专题'],
  地方规划与政策评估: ['甘肃卫健规划', '广西/宁夏后评估', '入户核查'],
  兰州新区投资研究: ['84 页投研报告', '政府正式提交', '统计可视化'],
  兰州大学: ['税务专业硕士', 'Python / R / AI', '3 篇 SSCI 在审'],
};

export function GlowTimeline({
  items,
}: {
  items: { when: string; org: string; role: string; body: string; category?: string; tags?: string[] }[];
}) {
  return (
    <div className="relative pl-6 sm:pl-8">
      <div aria-hidden="true" className="absolute bottom-3 left-[7px] top-3 w-px bg-gradient-to-b from-ice via-lamp/55 to-fg/10" />
      <ol className="grid gap-4 md:grid-cols-2">
        {items.map((e, idx) => {
          const tags = e.tags ?? EXP_TAGS[e.org];
          return (
            <Reveal key={e.org + e.when} delay={idx * 0.04}>
              <li className="bento-card glow-edge relative flex h-full flex-col justify-between p-5">
                <span
                  aria-hidden="true"
                  className="absolute -left-[23px] top-6 h-2.5 w-2.5 rounded-full border border-ice bg-void shadow-[0_0_12px_var(--color-ice)] sm:-left-[31px] md:hidden"
                />
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {e.category ? (
                      <span className="mono rounded-full border border-ice/28 bg-ice/10 px-2.5 py-0.5 text-[0.64rem] text-ice">
                        {e.category}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className="t-meta text-[0.68rem] text-lamp">{e.when}</span>
                  </div>
                  <p className="mt-2.5 font-serif text-[1.15rem] leading-snug tracking-[0.04em] text-white">{e.org}</p>
                  <p className="mt-1 text-[0.78rem] text-ice/90">{e.role}</p>
                  <p className="t-body mt-3 text-[0.86rem] text-fg/78">{e.body}</p>
                </div>
                {tags && tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-fg/8 pt-3">
                    {tags.map((tag) => (
                      <span key={tag} className="mono rounded-md border border-fg/12 bg-void/65 px-2 py-0.5 text-[0.66rem] text-fg/75">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </li>
            </Reveal>
          );
        })}
      </ol>
    </div>
  );
}
