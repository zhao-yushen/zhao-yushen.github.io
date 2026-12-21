import { useState } from 'react';
import { motion } from 'motion/react';
import { research } from '../../data/site';
import { sfx } from '../../lib/sfx';

// Interactive methodology lab for the 3 under-review SSCI papers.
// Supports `wide` panoramic stage (for ResearchWorld hero: left 3-topic selector synced with right live visualizer)
// and compact mode (for standalone research.html).

const TABS = [
  { id: 'labor', code: '01', label: 'DID / 事件研究', area: '技术与劳动市场' },
  { id: 'energy', code: '02', label: 'Python × R 双路径', area: '能源政策与企业行为' },
  { id: 'cge', code: '03', label: '42 部门动态 CGE', area: '经济模型与情景推演' },
] as const;

const EVENT_SERIES = {
  high: {
    pts: [0.02, -0.01, 0.03, 0, 0.24, 0.42, 0.56, 0.65],
    ci: [0.12, 0.11, 0.1, 0, 0.13, 0.14, 0.15, 0.16],
    desc: 't < 0 事前趋势围绕零轴波动满足平行趋势假定；扩散冲击后逐期显现异质性分化（CPS × O*NET 关联框架）。',
  },
  dml: {
    pts: [0.01, 0.02, -0.01, 0, 0.21, 0.37, 0.49, 0.58],
    ci: [0.1, 0.09, 0.09, 0, 0.11, 0.12, 0.12, 0.13],
    desc: '交叉拟合去偏机器学习（DML）控制高维协变量与非线性混淆，并与 RIF 分位数回归交叉检验尾部影响。',
  },
} as const;

const ROBUST_MODES = [
  { id: 'base', label: '基准识别', py: 'fixest-equiv / statsmodels', r: 'fixest::feols()', note: '设施级面板冻结后，Python 与 R 独立编写脚本复现，核对会计口径与标准误。' },
  { id: 'placebo', label: '安慰剂检验', py: '500x random treatment', r: '500x permutation', note: '随机抽签分配虚拟政策时点与受控设施，验证效应分布收敛于零均值。' },
  { id: 'loo', label: '留一法 (LOO)', py: 'drop-industry iter', r: 'leave-one-cluster', note: '逐行业/逐设施剔除重估，排查单一极端排放体对整体估计的杠杆干扰。' },
] as const;

const CGE_RECYCLE = {
  household: { label: '居民转移返还', energy: -24, mfg: -9, service: +14, note: '将税收收入定向返还居民，缓冲消费收缩并拉动低排放服务业需求。' },
  firm: { label: '企业减税降负', energy: -20, mfg: +5, service: +7, note: '通过降低生产侧税负对冲成本冲击，缓解资本密集型制造部门压力。' },
  green: { label: '绿色技术补贴', energy: -31, mfg: +3, service: +11, note: '引导嵌套 CES 生产函数向清洁要素替代，长期动态减排与产出弹性更优。' },
} as const;

export default function ResearchLab({ wide = false }: { wide?: boolean }) {
  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [didMode, setDidMode] = useState<'high' | 'dml'>('high');
  const [robust, setRobust] = useState<0 | 1 | 2>(0);
  const [recycle, setRecycle] = useState<'household' | 'firm' | 'green'>('household');
  const [taxRate, setTaxRate] = useState(2);

  const ev = EVENT_SERIES[didMode];
  const rb = ROBUST_MODES[robust];
  const cg = CGE_RECYCLE[recycle];
  const scale = taxRate * 0.65 + 0.35;

  const visualizer = (
    <div className="p-4 sm:p-5">
      {tab === 0 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="t-meta text-ice">EVENT STUDY · CPS × O*NET</p>
              <p className="mt-0.5 text-[0.86rem] text-white">事前平行趋势与冲击后动态识别框架</p>
            </div>
            <div className="inline-flex rounded-full border border-fg/14 bg-void/70 p-0.5 text-[0.7rem]">
              {(
                [
                  ['high', 'DID 基准'],
                  ['dml', 'Double ML'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    sfx.tick();
                    setDidMode(k);
                  }}
                  className={`rounded-full px-2.5 py-0.5 transition ${
                    didMode === k ? 'bg-lamp font-medium text-void' : 'text-fg/70 hover:text-fg'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-fg/12 bg-[#080e1a]/90 p-3">
            <svg viewBox="0 0 420 140" className="w-full" role="img" aria-label="事件研究法平行趋势示意图">
              <line x1="32" y1="96" x2="404" y2="96" stroke="rgba(241,245,249,0.22)" strokeDasharray="4 4" />
              <line x1="198" y1="12" x2="198" y2="118" stroke="rgba(224,180,107,0.55)" strokeDasharray="3 3" />
              <text x="204" y="21" className="fill-lamp font-mono text-[9px]">SHOCK t=0</text>
              <text x="8" y="99" className="fill-dim font-mono text-[9px]">0.0</text>
              <motion.path
                d={ev.pts.map((v, i) => `${i === 0 ? 'M' : 'L'} ${48 + i * 48} ${96 - v * 102}`).join(' ')}
                fill="none"
                stroke="var(--color-ice)"
                strokeWidth="2"
                initial={false}
                animate={{ d: ev.pts.map((v, i) => `${i === 0 ? 'M' : 'L'} ${48 + i * 48} ${96 - v * 102}`).join(' ') }}
                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
              />
              {ev.pts.map((v, i) => {
                const x = 48 + i * 48;
                const y = 96 - v * 102;
                const err = ev.ci[i] * 102;
                const label = i < 3 ? `t−${3 - i}` : i === 3 ? 't0' : `t+${i - 3}`;
                return (
                  <g key={label}>
                    {err > 0 && (
                      <motion.line
                        x1={x}
                        x2={x}
                        animate={{ y1: y - err, y2: y + err }}
                        stroke="rgba(79,209,232,0.42)"
                        strokeWidth="1.5"
                        transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                      />
                    )}
                    <motion.circle
                      cx={x}
                      animate={{ cy: y }}
                      r={i >= 4 ? 4 : 3}
                      fill={i >= 4 ? 'var(--color-lamp)' : 'var(--color-ice)'}
                      transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                    />
                    <text x={x} y="132" textAnchor="middle" className="fill-dim font-mono text-[9px]">
                      {label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="mt-2.5 text-[0.75rem] leading-[1.6] text-fg/78">{ev.desc}</p>
        </div>
      )}

      {tab === 1 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="t-meta text-ice">DUAL-PATH REPLICATION · SAFEGUARD MECHANISM</p>
              <p className="mt-0.5 text-[0.86rem] text-white">数据冻结后 Python × R 双路径独立复现</p>
            </div>
            <div className="flex gap-1">
              {ROBUST_MODES.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    sfx.tick();
                    setRobust(i as 0 | 1 | 2);
                  }}
                  className={`rounded-full border px-2.5 py-0.5 text-[0.7rem] transition ${
                    robust === i ? 'border-ice/60 bg-ice/16 text-ice' : 'border-fg/12 text-fg/68 hover:text-fg'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-ice/30 bg-[#080f1d] p-3.5">
              <div className="flex items-center justify-between">
                <span className="mono text-[0.72rem] text-ice">PATH A · PYTHON</span>
                <span className="mono text-[0.65rem] text-ice/80">HASH LOCKED</span>
              </div>
              <p className="mono mt-2 text-[0.75rem] text-fg/90">{rb.py}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-fg/10">
                <motion.div key={`py-${rb.id}`} initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 0.65 }} className="h-full bg-ice" />
              </div>
            </div>
            <div className="rounded-xl border border-lamp/30 bg-[#080f1d] p-3.5">
              <div className="flex items-center justify-between">
                <span className="mono text-[0.72rem] text-lamp">PATH B · R LANG</span>
                <span className="mono text-[0.65rem] text-lamp/80">INDEPENDENT</span>
              </div>
              <p className="mono mt-2 text-[0.75rem] text-fg/90">{rb.r}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-fg/10">
                <motion.div key={`r-${rb.id}`} initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 0.65, delay: 0.1 }} className="h-full bg-lamp" />
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-ice/25 bg-ice/[0.07] px-4 py-2 text-[0.75rem]">
            <span className="mono text-ice">✓ CROSS-CHECK DIFF = 0.0000 · 口径与稳健性一致</span>
            <span className="mono text-fg/65">{rb.label}</span>
          </div>
          <p className="mt-2.5 text-[0.75rem] leading-[1.6] text-fg/78">{rb.note}</p>
        </div>
      )}

      {tab === 2 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="t-meta text-ice">42-SECTOR RECURSIVE DYNAMIC CGE · NESTED CES</p>
              <p className="mt-0.5 text-[0.86rem] text-white">税率路径与收入返还机制传导示意</p>
            </div>
            <div className="flex items-center gap-1.5 text-[0.7rem]">
              <span className="text-dim">强度</span>
              {[1, 2, 3].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    sfx.tick();
                    setTaxRate(lvl);
                  }}
                  className={`mono rounded-md border px-2 py-0.5 ${
                    taxRate === lvl ? 'border-lamp bg-lamp font-semibold text-void' : 'border-fg/14 text-fg/70'
                  }`}
                >
                  T{lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(Object.keys(CGE_RECYCLE) as Array<keyof typeof CGE_RECYCLE>).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  sfx.tick();
                  setRecycle(k);
                }}
                className={`rounded-full border px-3 py-1 text-[0.72rem] transition ${
                  recycle === k ? 'border-ice/60 bg-ice/16 text-ice' : 'border-fg/12 text-fg/70 hover:text-fg'
                }`}
              >
                {CGE_RECYCLE[k].label}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-2.5 rounded-xl border border-fg/12 bg-[#080e1a]/90 p-3.5">
            {[
              { name: '能源开采与高排放部门', val: Math.round(cg.energy * scale) },
              { name: '中间制造与装备部门', val: Math.round(cg.mfg * scale) },
              { name: '服务业与低碳消费部门', val: Math.round(cg.service * scale) },
            ].map((row) => {
              const pos = row.val >= 0;
              const w = Math.min(100, Math.abs(row.val) * 2.1);
              return (
                <div key={row.name} className="grid grid-cols-[10rem_minmax(0,1fr)_3.2rem] items-center gap-3 text-[0.74rem]">
                  <span className="truncate text-fg/80">{row.name}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-fg/10">
                    <motion.div
                      animate={{ width: `${w}%` }}
                      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
                      className={`h-full rounded-full ${pos ? 'bg-ice' : 'bg-proof/85'}`}
                    />
                  </div>
                  <span className={`mono text-right ${pos ? 'text-ice' : 'text-proof'}`}>
                    {pos ? '+' : ''}
                    {row.val}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[0.75rem] leading-[1.6] text-fg/78">{cg.note}</p>
        </div>
      )}
    </div>
  );

  if (wide) {
    return (
      <div className="tech-grid relative grid lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)]" data-no-drag>
        {/* Left synchronized 3-topic thesis selector */}
        <div className="flex flex-col border-b border-ice/14 bg-[#0a1222]/84 p-4 lg:border-b-0 lg:border-r">
          <div className="mb-3 flex items-center justify-between">
            <span className="t-meta text-[0.65rem] text-ice">03 UNDER-REVIEW SSCI TOPICS</span>
            <span className="mono text-[0.62rem] text-lamp">SCHEMATIC ONLY</span>
          </div>
          <div role="tablist" aria-label="切换研究议题" className="flex flex-1 flex-col justify-between gap-2">
            {research.topics.map((t, i) => {
              const on = tab === i;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => {
                    sfx.tick();
                    setTab(i as 0 | 1 | 2);
                  }}
                  className={`block w-full rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                    on
                      ? 'border-ice/60 bg-ice/12 text-white shadow-[0_0_24px_-12px_rgb(79_209_232/0.8)]'
                      : 'border-fg/10 bg-void/55 text-fg/72 hover:border-fg/25 hover:text-fg'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className="t-num text-[1.1rem] text-lamp">0{i + 1}</span>
                      <span className="text-[0.76rem] tracking-[0.12em] text-ice">{t.area}</span>
                    </span>
                    <span className="mono text-[0.62rem] text-dim">{TABS[i].label}</span>
                  </div>
                  <p className="mt-1 font-serif text-[0.95rem] text-white">{t.question}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {t.methods.slice(0, on ? 5 : 3).map((m) => (
                      <span
                        key={m}
                        className={`mono rounded px-1.5 py-0.5 text-[0.6rem] ${
                          on ? 'border border-ice/28 bg-ice/10 text-ice/95' : 'bg-fg/6 text-fg/55'
                        }`}
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        {/* Right synchronized live visualizer */}
        {visualizer}
      </div>
    );
  }

  return (
    <div className="tech-grid relative" data-no-drag>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ice/15 bg-[#0b1322]/90 px-4 py-2.5">
        <div role="tablist" aria-label="切换研究方法控制台" className="flex flex-wrap gap-1">
          {TABS.map((t, i) => {
            const on = tab === i;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => {
                  sfx.tick();
                  setTab(i as 0 | 1 | 2);
                }}
                className={`relative rounded-full px-3 py-1 text-[0.74rem] transition-colors ${
                  on ? 'font-medium text-void' : 'text-fg/72 hover:text-fg'
                }`}
              >
                {on && (
                  <motion.span
                    layoutId="research-lab-tab"
                    className="absolute inset-0 rounded-full bg-ice"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">
                  {t.code} · {t.label}
                </span>
              </button>
            );
          })}
        </div>
        <span className="mono text-[0.62rem] text-lamp/85">SCHEMATIC · 非未发表结果</span>
      </div>
      {visualizer}
    </div>
  );
}
