import { useId, useState } from 'react';
import { motion } from 'motion/react';
import { research } from '../../data/site';
import { sfx } from '../../lib/sfx';

// Teaches how to read the methods behind the three papers under review.
// Everything drawn here is simulated or conceptual: no estimate from the papers appears on this site.
// `wide` is the ResearchWorld hero (topic list + visualizer); the compact form is used on research.html.

const TABS = [
  { id: 'labor', label: '怎么读事件研究' },
  { id: 'energy', label: '双路径复现' },
  { id: 'cge', label: '政策怎样传导' },
] as const;

/* Simulated series: three textbook situations, not results. */
const EVENT_CASES = {
  hold: {
    label: '前期平稳',
    pts: [0.02, -0.03, 0.02, 0, 0.2, 0.34, 0.45, 0.52],
    ci: [0.1, 0.1, 0.09, 0, 0.11, 0.12, 0.13, 0.14],
    verdict: '可以继续往下检验',
    note: '冲击之前，各期的置信区间都包含零，两组走势接近。这时冲击之后出现的差距，才有资格讨论是不是冲击带来的。',
  },
  pre: {
    label: '前期已有趋势',
    pts: [-0.2, -0.14, -0.07, 0, 0.12, 0.23, 0.35, 0.46],
    ci: [0.05, 0.05, 0.05, 0, 0.08, 0.09, 0.1, 0.11],
    verdict: '不能归因于冲击',
    note: '冲击之前差距就在单向变化。之后的上升很可能只是旧趋势的延续，这时下因果结论是错的，需要换对照组或换设计。',
  },
  null: {
    label: '看不出效应',
    pts: [0.02, -0.02, 0.01, 0, 0.03, -0.02, 0.04, 0.01],
    ci: [0.1, 0.1, 0.09, 0, 0.12, 0.13, 0.14, 0.15],
    verdict: '还要看统计功效',
    note: '冲击前后都包含零。没有发现效应也要如实报告，并说明样本能检测到多大的效应，把“没有影响”和“看不出来”分开。',
  },
} as const;
type EventCase = keyof typeof EVENT_CASES;

const CHECKS = [
  { id: 'base', label: '独立复现', py: '按同一份口径说明写一遍估计脚本', r: '不看前者，再写一遍估计脚本', ask: '两边的主要估计一致吗？', note: '数据冻结之后再估计。两条路径各写各的，能排除单个脚本的静默错误和软件默认口径的差异。' },
  { id: 'placebo', label: '安慰剂检验', py: '把处理时点或处理对象随机打乱', r: '同样打乱，重复估计', ask: '假的政策也能得到同样大的效应吗？', note: '如果随机安排的“政策”也能得到差不多大的效应，原来的识别就站不住。' },
  { id: 'loo', label: '留一法', py: '每次去掉一个对象，重新估计', r: '同样逐个去掉，重新估计', ask: '去掉哪一个，结论会变？', note: '看结论是不是被个别极端样本带着走。去掉任何一个都不改变判断，才算稳。' },
] as const;

const RECYCLE = {
  household: { label: '返还家庭', path: ['居民可支配收入', '消费需求'] },
  firm: { label: '减轻企业税负', path: ['企业生产成本', '产出与就业'] },
  green: { label: '投向绿色投资', path: ['资本存量', '长期产能'] },
} as const;

const SimTag = ({ children }: { children: string }) => (
  <span className="shrink-0 rounded-full border border-lamp/55 bg-lamp/12 px-3 py-1 text-[0.76rem] text-lamp">{children}</span>
);

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-[0.76rem] transition ${
    on ? 'border-ice/60 bg-ice/16 text-ice' : 'border-fg/14 text-fg/72 hover:border-fg/35 hover:text-fg'
  }`;

export default function ResearchLab({ wide = false }: { wide?: boolean }) {
  const pillId = useId(); // one per copy: two copies sharing a layoutId would hide each other's pill
  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [evCase, setEvCase] = useState<EventCase>('hold');
  const [check, setCheck] = useState<0 | 1 | 2>(0);
  const [recycle, setRecycle] = useState<keyof typeof RECYCLE>('household');

  const ev = EVENT_CASES[evCase];
  const ck = CHECKS[check];
  const X = (i: number) => 48 + i * 48;
  const Y = (v: number) => 92 - v * 104;

  const visualizer = (
    <div className="p-4 sm:p-5">
      {tab === 0 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-serif text-[1.02rem] text-white">怎么读一张事件研究图</p>
            <SimTag>模拟数据，不是论文结果</SimTag>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="切换模拟情形">
            {(Object.keys(EVENT_CASES) as EventCase[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={evCase === k}
                onClick={() => {
                  sfx.tick();
                  setEvCase(k);
                }}
                className={chip(evCase === k)}
              >
                {EVENT_CASES[k].label}
              </button>
            ))}
          </div>

          <div className="mt-2.5 rounded-xl border border-fg/12 bg-[#080e1a]/90 p-3">
            <svg viewBox="0 0 420 148" className="w-full" role="img" aria-label={`模拟的事件研究图：${ev.label}。${ev.verdict}`}>
              <rect x="32" y="10" width="160" height="118" fill="rgba(79,209,232,0.05)" />
              <line x1="32" y1={Y(0)} x2="404" y2={Y(0)} stroke="rgba(241,245,249,0.28)" strokeDasharray="4 4" />
              <line x1={X(3)} y1="10" x2={X(3)} y2="128" stroke="rgba(224,180,107,0.6)" strokeDasharray="3 3" />
              <text x={X(3) + 6} y="20" className="fill-lamp text-[10px]">冲击发生</text>
              <text x="38" y="20" className="fill-ice text-[10px]">先看这一段</text>
              <text x="22" y={Y(0) + 3} textAnchor="middle" className="fill-dim text-[10px]">0</text>
              <motion.path
                fill="none"
                stroke="var(--color-ice)"
                strokeWidth="2"
                initial={false}
                animate={{ d: ev.pts.map((v, i) => `${i === 0 ? 'M' : 'L'} ${X(i)} ${Y(v)}`).join(' ') }}
                transition={{ type: 'spring', stiffness: 180, damping: 24 }}
              />
              {ev.pts.map((v, i) => (
                <g key={i}>
                  <motion.line
                    x1={X(i)}
                    x2={X(i)}
                    initial={false}
                    animate={{ y1: Y(v + ev.ci[i]), y2: Y(v - ev.ci[i]) }}
                    stroke="rgba(79,209,232,0.5)"
                    strokeWidth="1.5"
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                  />
                  <motion.circle
                    cx={X(i)}
                    r={i > 3 ? 4 : 3}
                    initial={false}
                    animate={{ cy: Y(v) }}
                    fill={i > 3 ? 'var(--color-lamp)' : 'var(--color-ice)'}
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                  />
                  <text x={X(i)} y="142" textAnchor="middle" className="fill-dim text-[10px]">
                    {i < 3 ? `前 ${3 - i} 期` : i === 3 ? '当期' : `后 ${i - 3} 期`}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <p className="mt-2.5 text-[0.82rem] leading-[1.65] text-fg/84">
            <span className="mr-2 text-lamp">{ev.verdict}。</span>
            {ev.note}
          </p>
        </div>
      )}

      {tab === 1 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-serif text-[1.02rem] text-white">同一份冻结数据，写两遍，再互相核对</p>
            <SimTag>流程示意</SimTag>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="切换检验方法">
            {CHECKS.map((m, i) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={check === i}
                onClick={() => {
                  sfx.tick();
                  setCheck(i as 0 | 1 | 2);
                }}
                className={chip(check === i)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="mt-3 rounded-xl border border-fg/12 bg-[#080e1a]/90 p-4">
            <p className="mx-auto w-fit rounded-lg border border-fg/18 bg-void/70 px-4 py-2 text-[0.82rem] text-fg/88">冻结后的设施级面板与会计口径</p>
            <svg viewBox="0 0 400 26" preserveAspectRatio="none" className="h-6 w-full" aria-hidden="true">
              <motion.path key={`a-${ck.id}`} d="M200 0 V9 H100 V26" fill="none" stroke="var(--color-ice)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45 }} />
              <motion.path key={`b-${ck.id}`} d="M200 0 V9 H300 V26" fill="none" stroke="var(--color-lamp)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45 }} />
            </svg>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-ice/35 bg-ice/[0.06] px-3.5 py-2.5">
                <p className="text-[0.88rem] text-ice">Python</p>
                <p className="mt-1 text-[0.8rem] leading-[1.6] text-fg/82">{ck.py}</p>
              </div>
              <div className="rounded-lg border border-lamp/40 bg-lamp/[0.06] px-3.5 py-2.5">
                <p className="text-[0.88rem] text-lamp">R</p>
                <p className="mt-1 text-[0.8rem] leading-[1.6] text-fg/82">{ck.r}</p>
              </div>
            </div>
            <svg viewBox="0 0 400 26" preserveAspectRatio="none" className="h-6 w-full" aria-hidden="true">
              <motion.path key={`c-${ck.id}`} d="M100 0 V17 H200 V26" fill="none" stroke="var(--color-ice)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.3 }} />
              <motion.path key={`d-${ck.id}`} d="M300 0 V17 H200 V26" fill="none" stroke="var(--color-lamp)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.3 }} />
            </svg>
            <p className="mx-auto w-fit rounded-lg border border-fg/22 bg-void/80 px-4 py-2 text-center font-serif text-[0.92rem] text-white">{ck.ask}</p>
          </div>
          <p className="mt-2.5 text-[0.82rem] leading-[1.65] text-fg/84">{ck.note}</p>
        </div>
      )}

      {tab === 2 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-serif text-[1.02rem] text-white">一次税率调整，怎样传到整个经济</p>
            <SimTag>机制示意，不含模拟结果</SimTag>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="切换税收去向">
            <span className="mr-1 text-[0.78rem] text-fg/62">新增税收的去向</span>
            {(Object.keys(RECYCLE) as (keyof typeof RECYCLE)[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={recycle === k}
                onClick={() => {
                  sfx.tick();
                  setRecycle(k);
                }}
                className={chip(recycle === k)}
              >
                {RECYCLE[k].label}
              </button>
            ))}
          </div>

          <div className="mt-3 rounded-xl border border-fg/12 bg-[#080e1a]/90 p-4 text-[0.84rem]">
            <p className="text-[0.76rem] text-fg/62">价格这条线</p>
            <Chain items={['税率调整', '能源价格', '各部门成本', '产出与要素需求']} tone="ice" id="price" />
            <p className="mt-4 text-[0.76rem] text-fg/62">收入这条线</p>
            <Chain items={['税率调整', '政府收入', ...RECYCLE[recycle].path]} tone="lamp" id={recycle} />
            <p className="mt-4 border-t border-fg/10 pt-3 text-fg/80">两条线在下一期的资本与价格里汇合，再开始新一轮调整。逐年推进，就是“递归动态”。</p>
          </div>
          <p className="mt-2.5 text-[0.82rem] leading-[1.65] text-fg/84">
            42 个部门通过投入产出互相牵动，所以要放在同一个系统里算。参数取值会影响结论，因此最后都要做敏感性分析。
          </p>
        </div>
      )}
    </div>
  );

  if (wide) {
    return (
      <div className="tech-grid relative grid grid-cols-1 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)]" data-no-drag>
        {/* Left synchronized 3-topic thesis selector */}
        <div className="flex flex-col border-b border-ice/14 bg-[#0a1222]/84 p-4 lg:border-b-0 lg:border-r">
          <p className="mb-3 text-[0.84rem] text-fg/84">三篇在审论文的议题，点选看方法</p>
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
                    <span className="text-[0.74rem] text-fg/62">{TABS[i].label}</span>
                  </div>
                  <p className="mt-1 font-serif text-[0.95rem] text-white">{t.question}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {t.methods.slice(0, on ? 5 : 3).map((m) => (
                      <span
                        key={m}
                        className={`rounded px-1.5 py-0.5 text-[0.7rem] ${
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
                    layoutId={pillId}
                    className="absolute inset-0 rounded-full bg-ice"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {visualizer}
    </div>
  );
}

function Chain({ items, tone, id }: { items: readonly string[]; tone: 'ice' | 'lamp'; id: string }) {
  const line = tone === 'ice' ? 'bg-ice' : 'bg-lamp';
  const box = tone === 'ice' ? 'border-ice/35 bg-ice/[0.06]' : 'border-lamp/40 bg-lamp/[0.06]';
  return (
    <ol className="mt-1.5 flex flex-col sm:flex-row sm:items-center">
      {items.map((t, i) => (
        <li key={`${id}-${t}`} className="flex flex-col sm:flex-1 sm:flex-row sm:items-center">
          {i > 0 && (
            <motion.span
              aria-hidden="true"
              className={`ml-6 h-3 w-px shrink-0 origin-top sm:ml-0 sm:h-px sm:w-4 sm:origin-left ${line}`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.25, delay: i * 0.14 }}
            />
          )}
          <motion.span
            className={`flex-1 rounded-lg border px-2.5 py-2 text-white sm:text-center ${box}`}
            initial={{ opacity: 0.25 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: i * 0.14 }}
          >
            {t}
          </motion.span>
        </li>
      ))}
    </ol>
  );
}
