import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { decks } from '../../data/site';
import { sfx } from '../../lib/sfx';
import { ROLE_ROUTES, type VisitorRole } from './SpatialOverview';

/* ============================================================================
   1. PeerTrace 3-Company Live Financial Comparison (100% verbatim from review.webp)
   ============================================================================ */
type MetricKey = 'rev' | 'roe' | 'gm' | 'npm';
type FirmData = {
  name: string;
  code: string;
  rev: { v: number; text: string; delta: string };
  roe: { v: number; text: string; delta: string };
  gm: { v: number; text: string; delta: string };
  npm: { v: number; text: string; delta: string };
  netProfit: string;
  assets: string;
};

const FIRMS: FirmData[] = [
  {
    name: '贵州茅台',
    code: '600519.SH',
    rev: { v: 168838, text: '168,838', delta: '−1.2%' },
    roe: { v: 32.5, text: '32.5%', delta: '−9.7pct' },
    gm: { v: 91.2, text: '91.2%', delta: '−0.8pct' },
    npm: { v: 48.8, text: '48.8%', delta: '−1.7pct' },
    netProfit: '82,320 百万元',
    assets: '303,835 百万元',
  },
  {
    name: '五粮液',
    code: '000858.SZ',
    rev: { v: 40529, text: '40,529', delta: '−54.6%' },
    roe: { v: 6.9, text: '6.9%', delta: '−70.5%' },
    gm: { v: 77.5, text: '77.5%', delta: '+0.5pct' },
    npm: { v: 22.1, text: '22.1%', delta: '−13.6pct' },
    netProfit: '8,954 百万元',
    assets: '189,984 百万元',
  },
  {
    name: '泸州老窖',
    code: '000568.SZ',
    rev: { v: 25731, text: '25,731', delta: '−17.5%' },
    roe: { v: 22.7, text: '22.7%', delta: '−25.6%' },
    gm: { v: 86.6, text: '86.6%', delta: '−0.9pct' },
    npm: { v: 42.1, text: '42.1%', delta: '−1.1pct' },
    netProfit: '10,831 百万元',
    assets: '64,795 百万元',
  },
];

const METRICS: { id: MetricKey; label: string; unit: string; max: number; insight: string }[] = [
  { id: 'rev', label: '营业收入', unit: '百万元', max: 175000, insight: '贵州茅台体量断层领先（16.88 万百万），五粮液 2025 年收入回撤 54.6% 为本期最大结构变化。' },
  { id: 'roe', label: '加权平均 ROE', unit: '报告口径 %', max: 36, insight: '杜邦回报显著分化：茅台 32.5%、泸州老窖 22.7%，五粮液随净利率下探回落至 6.9%。' },
  { id: 'gm', label: '毛利率', unit: '%', max: 100, insight: '三家高端白酒毛利均站稳 77% 以上，五粮液毛利率逆势微升 +0.5pct，体现产品底盘韧性。' },
  { id: 'npm', label: '归母净利率', unit: '%', max: 55, insight: '茅台（48.8%）与泸州老窖（42.1%）费用管控稳定，归母净利率与五粮液（22.1%）拉开梯度。' },
];

export function PeerTraceCompareChart() {
  const [metric, setMetric] = useState<MetricKey>('roe');
  const [focusFirm, setFocusFirm] = useState(0);
  const m = METRICS.find((x) => x.id === metric)!;
  const f = FIRMS[focusFirm];

  return (
    <div className="bento-card glow-edge tech-grid p-6" data-no-drag>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fg/10 pb-4">
        <div>
          <span className="t-meta text-ice">VERBATIM OUTPUT · 2025 ANNUAL REPORTS</span>
          <h4 className="mt-1 font-serif text-[1.16rem] text-white">三家上市公司真实对标数据仪</h4>
        </div>
        <div role="tablist" aria-label="切换财务对标维度" className="flex flex-wrap gap-1.5">
          {METRICS.map((it) => {
            const on = it.id === metric;
            return (
              <button
                key={it.id}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => {
                  sfx.tick();
                  setMetric(it.id);
                }}
                className={`rounded-full px-3 py-1 text-[0.74rem] transition ${
                  on ? 'bg-ice font-medium text-void' : 'border border-fg/14 bg-void/60 text-fg/75 hover:border-ice/50 hover:text-fg'
                }`}
              >
                {it.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)]">
        {/* Horizontal Spring Bars */}
        <div className="space-y-4">
          {FIRMS.map((firm, idx) => {
            const datum = firm[metric];
            const pctWidth = Math.max(8, Math.min(100, (datum.v / m.max) * 100));
            const isFocus = idx === focusFirm;
            const isPos = datum.delta.startsWith('+');
            return (
              <button
                key={firm.name}
                type="button"
                onClick={() => {
                  sfx.tick();
                  setFocusFirm(idx);
                }}
                onMouseEnter={() => setFocusFirm(idx)}
                className={`block w-full rounded-xl border p-3.5 text-left transition ${
                  isFocus ? 'border-ice/55 bg-ice/[0.07]' : 'border-fg/10 bg-void/55 hover:border-fg/22'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-serif text-[1rem] text-white">{firm.name}</span>
                    <span className="mono text-[0.68rem] text-dim">{firm.code}</span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className={`mono text-[0.72rem] ${isPos ? 'text-ice' : 'text-proof/90'}`}>{datum.delta}</span>
                    <span className="t-num text-[1.45rem] text-white">{datum.text}</span>
                  </div>
                </div>
                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-fg/10">
                  <motion.div
                    initial={false}
                    animate={{ width: `${pctWidth}%` }}
                    transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                    className={`h-full rounded-full ${
                      idx === 0
                        ? 'bg-gradient-to-r from-ice to-lamp'
                        : idx === 1
                          ? 'bg-gradient-to-r from-proof/85 to-lamp/85'
                          : 'bg-gradient-to-r from-ice/75 to-[#7cc8dd]'
                    }`}
                  />
                </div>
              </button>
            );
          })}
          <p className="text-[0.78rem] leading-[1.6] text-fg/76">
            <span className="mr-1.5 text-lamp">▸</span>
            {m.insight}
          </p>
        </div>

        {/* Focused Company Full Snapshot Card */}
        <div className="flex flex-col justify-between rounded-xl border border-fg/12 bg-[#080f1d]/90 p-5">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="t-meta text-lamp">COMPANY PROFILE</span>
              <span className="mono text-[0.68rem] text-ice">{f.code}</span>
            </div>
            <p className="mt-1 font-serif text-[1.4rem] text-white">{f.name}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-[0.78rem]">
              {[
                ['营业收入', `${f.rev.text} 百万`],
                ['归母净利润', f.netProfit],
                ['加权平均 ROE', f.roe.text],
                ['毛利率', f.gm.text],
                ['归母净利率', f.npm.text],
                ['资产总额', f.assets],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-fg/8 bg-void/70 px-3 py-2">
                  <dt className="text-[0.68rem] text-dim">{k}</dt>
                  <dd className="num mt-0.5 font-medium text-fg">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mono mt-4 border-t border-fg/10 pt-3 text-[0.66rem] text-dim">
            单位：百万元 / % · 摘自 PeerTrace 2025 年报留出实测界面（36/36 勾稽通过）
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. InsightFlow Interactive SVG "资金河" Cash River Sankey (verbatim overview.webp)
   ============================================================================ */
type RiverFlow = {
  id: string;
  label: string;
  amount: string;
  share: string;
  color: string;
  width: number;
  yTop: number;
  xStart: number;
  xEnd: number;
  note: string;
};

const RIVER_FLOWS: RiverFlow[] = [
  { id: 'discount', label: '折扣', amount: '£118.5K', share: '6.7%', color: '#e57c68', width: 15, yTop: 105, xStart: 120, xEnd: 118, note: '本期最大利润拖累项（较上期 −£35.0K），需结合价格弹性评估促销 ROI。' },
  { id: 'refund', label: '退款', amount: '£38.1K', share: '2.2%', color: '#d96e5d', width: 8, yTop: 100, xStart: 205, xEnd: 205, note: '退货取消率 2.8%（较上期 +0.8pct），需定位高退货品类与 SKU。' },
  { id: 'cogs', label: '商品成本', amount: '£974.7K', share: '55.4%', color: '#e06c59', width: 46, yTop: 82, xStart: 292, xEnd: 310, note: '全链路最大支出项，占商品毛额 55.4%，结构变化直接决定毛利中枢。' },
  { id: 'shipping', label: '物流', amount: '£43.3K', share: '2.5%', color: '#cf745c', width: 10, yTop: 68, xStart: 400, xEnd: 412, note: '跨境履约与运输费用；在口径治理中已与销售收入严格剥离。' },
  { id: 'payment', label: '支付', amount: '£26.8K', share: '1.5%', color: '#c47960', width: 8, yTop: 63, xStart: 474, xEnd: 486, note: '支付网关与通道手续费，随订单量（4,702 单）线性变动。' },
  { id: 'marketing', label: '营销', amount: '£62.9K', share: '3.6%', color: '#d68262', width: 12, yTop: 58, xStart: 548, xEnd: 560, note: '获客与投放费用，可在概率决策实验室与折扣做 245 组联合优化。' },
  { id: 'return_ops', label: '退货处理', amount: '£2.3K', share: '0.1%', color: '#b57b66', width: 5, yTop: 52, xStart: 620, xEnd: 632, note: '逆向物流与质检翻新处理成本，当前占比极低。' },
];

export function InsightCashRiver() {
  const [activeId, setActiveId] = useState<string>('cogs');
  const activeFlow = RIVER_FLOWS.find((f) => f.id === activeId);

  return (
    <div className="bento-card glow-edge tech-grid p-6" data-no-drag>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fg/10 pb-4">
        <div>
          <span className="t-meta text-ice">INTERACTIVE CASH RIVER · 模拟演示账本 2025 Q4</span>
          <h4 className="mt-1 font-serif text-[1.16rem] text-white">零售资金河动态下钻（悬停或点击任一支出支流）</h4>
        </div>
        <div className="flex items-center gap-4 text-right">
          <div>
            <span className="mono block text-[0.64rem] text-dim">商品毛额</span>
            <span className="t-num text-[1.35rem] text-ice">£1.76M</span>
          </div>
          <span className="text-fg/25">→</span>
          <div>
            <span className="mono block text-[0.64rem] text-dim">贡献利润 (30.8%)</span>
            <span className="t-num text-[1.35rem] text-lamp">£493.9K</span>
          </div>
        </div>
      </div>

      {/* Animated SVG River */}
      <div className="mt-4 overflow-x-auto">
        <svg viewBox="0 0 780 235" className="w-full min-w-[580px]" role="img" aria-label="InsightFlow 动态资金河桑基图">
          <defs>
            <linearGradient id="river-main" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#2dc5b3" />
              <stop offset="52%" stopColor="#4fd1e8" />
              <stop offset="100%" stopColor="#e0b46b" />
            </linearGradient>
            <linearGradient id="river-out" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#f25f4c" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#f25f4c" stopOpacity="0.18" />
            </linearGradient>
          </defs>

          {/* Main shrinking horizontal cash river */}
          <path
            d="M 24 22 L 738 22 L 738 52 L 620 52 L 548 58 L 474 63 L 400 68 L 285 96 L 208 102 L 122 108 L 24 108 Z"
            fill="url(#river-main)"
            fillOpacity={activeId === 'profit' ? 0.96 : 0.78}
            className="cursor-pointer transition-opacity duration-300"
            onMouseEnter={() => setActiveId('profit')}
            onClick={() => {
              sfx.tick();
              setActiveId('profit');
            }}
          />

          {/* Flowing energy stream lines inside the main river */}
          <path
            d="M 28 38 L 734 38"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.45"
            strokeWidth="1.4"
            strokeDasharray="10 18"
            className="river-flow-dash"
          />

          {/* Outflow branching streams flush with the shrinking river lower contour */}
          {RIVER_FLOWS.map((fl) => {
            const isSel = activeId === fl.id;
            const yMid = fl.yTop + (182 - fl.yTop) * 0.55;
            const d = `M ${fl.xStart - fl.width / 2} ${fl.yTop} C ${fl.xStart - fl.width / 2} ${yMid}, ${fl.xEnd - fl.width / 2} ${yMid + 14}, ${fl.xEnd - fl.width / 2} 182 L ${fl.xEnd + fl.width / 2} 182 C ${fl.xEnd + fl.width / 2} ${yMid + 10}, ${fl.xStart + fl.width / 2} ${yMid - 4}, ${fl.xStart + fl.width / 2} ${fl.yTop - 3} Z`;
            return (
              <g
                key={fl.id}
                className="cursor-pointer"
                onMouseEnter={() => setActiveId(fl.id)}
                onClick={() => {
                  sfx.tick();
                  setActiveId(fl.id);
                }}
              >
                <path
                  d={d}
                  fill="url(#river-out)"
                  opacity={isSel ? 1 : 0.38}
                  stroke={isSel ? '#ffd2c9' : 'none'}
                  strokeWidth={isSel ? '1.2' : '0'}
                  className="transition-all duration-300"
                />
                <text
                  x={fl.xEnd}
                  y="200"
                  textAnchor="middle"
                  className="text-[11px] font-medium"
                  style={{ fill: isSel ? '#ffffff' : 'rgba(241,245,249,0.68)' }}
                >
                  {fl.label}
                </text>
                <text
                  x={fl.xEnd}
                  y="216"
                  textAnchor="middle"
                  className="font-mono text-[10px]"
                  style={{ fill: isSel ? 'var(--color-lamp)' : 'rgba(140,156,178,0.85)' }}
                >
                  {fl.amount}
                </text>
                <text x={fl.xEnd} y="229" textAnchor="middle" className="fill-dim font-mono text-[9px]">
                  {fl.share}
                </text>
              </g>
            );
          })}

          {/* Start & End Labels */}
          <text x="26" y="15" className="fill-ice font-mono text-[10px]">GROSS £1.76M</text>
          <text x="738" y="15" textAnchor="end" className="fill-lamp font-mono text-[10px]">PROFIT £493.9K (30.8%)</text>
        </svg>
      </div>

      {/* Diagnostic Inspector Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-fg/10 bg-[#080f1d]/90 px-4 py-3 text-[0.8rem]">
        {activeId === 'profit' || !activeFlow ? (
          <>
            <p className="text-fg/88">
              <span className="mr-2 font-medium text-lamp">贡献利润 £493.9K（利润率 30.8%）</span>
              净销售额 £1.60M（+22.1%），最大助力为销量规模（+£119.6K），最大拖累为折扣力度（−£35.0K）。
            </p>
            <span className="mono text-[0.7rem] text-ice">订单 4,702 · 活跃客户 1,107</span>
          </>
        ) : (
          <>
            <p className="text-fg/88">
              <span className="mr-2 font-medium text-proof">
                {activeFlow.label} {activeFlow.amount}（占毛额 {activeFlow.share}）
              </span>
              {activeFlow.note}
            </p>
            <span className="mono text-[0.7rem] text-dim">点击其他支流继续下钻</span>
          </>
        )}
      </div>
      <style>{`.river-flow-dash { animation: riverFlow 1.8s linear infinite; } @keyframes riverFlow { from { stroke-dashoffset: 28; } to { stroke-dashoffset: 0; } }`}</style>
    </div>
  );
}

/* ============================================================================
   3. Clickable Deck Catalog with Fullscreen 2.4x Magnifying Lens Reader
   ============================================================================ */
export function DeckCatalogReader() {
  const flatSlides = decks.flatMap((d) =>
    d.slides.map((s, idx) => ({ ...s, deckName: d.name, pageNo: idx + 3 })),
  );
  const [readerIdx, setReaderIdx] = useState<number | null>(null);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const imgBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (readerIdx === null) return;
    const lenis = (window as any).__lenis;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') setReaderIdx(null);
      if (e.key === 'ArrowRight') {
        sfx.tick();
        setReaderIdx((r) => (r === null ? r : (r + 1) % flatSlides.length));
      }
      if (e.key === 'ArrowLeft') {
        sfx.tick();
        setReaderIdx((r) => (r === null ? r : (r - 1 + flatSlides.length) % flatSlides.length));
      }
    };
    addEventListener('keydown', onKey, true);
    return () => {
      removeEventListener('keydown', onKey, true);
      lenis?.start();
    };
  }, [readerIdx, flatSlides.length]);

  const activeSlide = readerIdx !== null ? flatSlides[readerIdx] : null;
  const bw = imgBox.current?.clientWidth ?? 0;
  const bh = imgBox.current?.clientHeight ?? 0;
  const R = 95;
  const Z = 2.4;

  let offset = 0;
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2" data-no-drag>
        {decks.map((d) => {
          const baseOffset = offset;
          offset += d.slides.length;
          return (
            <div key={d.id} className="bento-card glow-edge flex h-full flex-col p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-serif text-[1.3rem] text-white">{d.name}</p>
                <span className="t-meta text-ice">{d.frame.join(' · ')}</span>
              </div>
              <p className="mt-1 text-[0.8rem] text-dim">{d.full}</p>
              <ol className="mt-4 flex-1">
                {d.slides.map((s, i) => (
                  <li key={s.src} className="border-t border-fg/10">
                    <button
                      type="button"
                      onClick={() => {
                        sfx.tick();
                        setLens(null);
                        setReaderIdx(baseOffset + i);
                      }}
                      className="group flex w-full items-baseline gap-3.5 py-2.5 text-left text-[0.84rem] leading-[1.6] text-fg/82 transition hover:text-white"
                    >
                      <span className="t-num w-7 shrink-0 text-right text-[0.95rem] text-lamp">
                        P{String(i + 3).padStart(2, '0')}
                      </span>
                      <span className="flex-1">{s.title}</span>
                      <span className="mono shrink-0 text-[0.68rem] text-ice opacity-0 transition group-hover:opacity-100">
                        精读 ↗
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeSlide && readerIdx !== null && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={activeSlide.title}
                className="no-print fixed inset-0 z-[96] flex flex-col bg-[#060a12]/96 backdrop-blur-xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setReaderIdx(null)}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-fg/10 px-6 py-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <p className="truncate text-[0.9rem] text-fg">
                    <span className="mono mr-3 rounded bg-ice/15 px-2 py-0.5 text-[0.74rem] text-ice">
                      {activeSlide.deckName} · P{String(activeSlide.pageNo).padStart(2, '0')}
                    </span>
                    {activeSlide.title}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="mono hidden text-[0.7rem] text-dim sm:inline">鼠标悬停幻灯片启用 2.4× 放大镜</span>
                    <button
                      type="button"
                      onClick={() => setReaderIdx(null)}
                      className="btn btn-glass h-9 px-4 text-[0.82rem]"
                      autoFocus
                    >
                      关闭 ESC
                    </button>
                  </div>
                </div>

                <div
                  className="relative flex min-h-0 flex-1 items-center justify-center px-10 py-6 sm:px-16"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    ref={imgBox}
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'mouse' || !imgBox.current) return;
                      const r = imgBox.current.getBoundingClientRect();
                      setLens({ x: e.clientX - r.left, y: e.clientY - r.top });
                    }}
                    onPointerLeave={() => setLens(null)}
                    className="relative max-h-full max-w-full cursor-zoom-in overflow-hidden rounded-[8px] border border-fg/16 bg-white shadow-2xl"
                  >
                    <img
                      key={activeSlide.src}
                      src={activeSlide.src}
                      alt={activeSlide.title}
                      className="max-h-[78vh] w-auto max-w-full"
                    />
                    {lens && bw > 0 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute z-10 rounded-full border-2 border-ice shadow-[0_14px_40px_rgb(0_0_0/0.6)]"
                        style={{
                          width: R * 2,
                          height: R * 2,
                          left: lens.x - R,
                          top: lens.y - R,
                          backgroundImage: `url(${activeSlide.src})`,
                          backgroundRepeat: 'no-repeat',
                          backgroundSize: `${bw * Z}px ${bh * Z}px`,
                          backgroundPosition: `${-(lens.x * Z - R)}px ${-(lens.y * Z - R)}px`,
                        }}
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      sfx.tick();
                      setLens(null);
                      setReaderIdx((readerIdx - 1 + flatSlides.length) % flatSlides.length);
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-fg/18 bg-void/80 p-3 text-2xl text-fg backdrop-blur transition hover:border-ice hover:text-ice"
                    aria-label="上一页"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sfx.tick();
                      setLens(null);
                      setReaderIdx((readerIdx + 1) % flatSlides.length);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-fg/18 bg-void/80 p-3 text-2xl text-fg backdrop-blur transition hover:border-ice hover:text-ice"
                    aria-label="下一页"
                  >
                    ›
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

/* ============================================================================
   4. Visitor 30-Second Role Fast-Track Bar (for Studio Sheet)
   ============================================================================ */
const WORLD_LABELS: Record<string, string> = {
  research: 'SSCI 研究实验室',
  industry: '钨·钼深度研报',
  home: '书房 · 履历与报告',
  peertrace: 'PeerTrace 财报引擎',
  insightflow: 'InsightFlow 经营分析',
  sea: 'SEA Scout 风控流',
};

export function RoleFastTrackBar({ go }: { go: (id: string) => void }) {
  const [role, setRole] = useState<Exclude<VisitorRole, 'all'>>('product');
  const route = ROLE_ROUTES[role];

  return (
    <div className="bento-card glow-edge flex flex-col gap-4 p-5 sm:p-6" data-no-drag>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="t-meta text-ice">30-SECOND GUIDED TOUR</span>
          <p className="mt-0.5 font-serif text-[1.12rem] text-white">按你的来访视角，一键直达最相关的 3 站</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['consulting', 'product', 'academic'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                sfx.tick();
                setRole(r);
              }}
              className={`rounded-full px-3 py-1 text-[0.75rem] transition ${
                role === r ? 'bg-lamp font-medium text-void' : 'border border-fg/14 bg-void/65 text-fg/75 hover:border-ice/50'
              }`}
            >
              {ROLE_ROUTES[r].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {route.order.map((id, idx) => (
          <button
            key={`${role}-${id}`}
            type="button"
            onClick={() => {
              sfx.warp();
              go(id);
            }}
            className="group flex items-center justify-between rounded-xl border border-fg/12 bg-void/65 px-4 py-3 text-left transition hover:border-ice/60 hover:bg-ice/[0.08]"
          >
            <div>
              <span className="mono text-[0.65rem] text-lamp">STOP 0{idx + 1}</span>
              <p className="mt-0.5 text-[0.88rem] font-medium text-white group-hover:text-ice">{WORLD_LABELS[id]}</p>
            </div>
            <span className="text-fg/40 transition group-hover:translate-x-0.5 group-hover:text-ice">→</span>
          </button>
        ))}
      </div>
    </div>
  );
}
