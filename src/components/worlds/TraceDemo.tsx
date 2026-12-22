import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { sfx } from '../../lib/sfx';

// PeerTrace live audit sandbox: verbatim figures from review.webp & page-56.webp.
// Supports click OR keyboard (J / K to cycle metrics, Enter to confirm pending revenue figure) + 2.25x optical PDF lens.
type RowSpec = {
  id: 'rev' | 'gm' | 'gr';
  name: string;
  v: [string, string, string];
  g: [string, string, string];
  badge: string;
  kind: 'pending' | 'derived';
  targets: number[];
  note: string;
  pageLabel: string;
};

const FIRMS = ['贵州茅台', '五粮液', '泸州老窖'] as const;
const ROWS: RowSpec[] = [
  {
    id: 'rev',
    name: '营业收入',
    v: ['168,838', '40,529', '25,731'],
    g: ['−1.2%', '−54.6%', '−17.5%'],
    badge: '原页数字',
    kind: 'pending',
    targets: [0.60],
    note: '原文：其中：营业收入 40,528,509,770.23 元，在合并利润表。这里以百万元显示。',
    pageLabel: '五粮液2025年年度报告.pdf · 第 56 页',
  },
  {
    id: 'gm',
    name: '毛利率',
    v: ['91.2%', '77.5%', '86.6%'],
    g: ['−0.8pct', '+0.5pct', '−0.9pct'],
    badge: '由两行算出',
    kind: 'derived',
    targets: [0.60, 0.93],
    note: '(40,528.51 − 9,101.96) ÷ 40,528.51 = 77.54%。两条虚线分别指向原页的营业收入和营业成本。',
    pageLabel: '五粮液2025年年度报告.pdf · 第 56 页',
  },
  {
    id: 'gr',
    name: '收入增速',
    v: ['−1.2%', '−54.6%', '−17.5%'],
    g: ['较上年', '较上年', '较上年'],
    badge: '由两列算出',
    kind: 'derived',
    targets: [0.6],
    note: '同一行的两列相除：40,528.51 ÷ 89,175.18 − 1 = −54.6%。上年数也在这一页，不用再翻 2024 年的年报。',
    pageLabel: '五粮液2025年年度报告.pdf · 第 56 页',
  },
];

export default function TraceDemo({ active }: { active: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pageWrap = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [beamOn, setBeamOn] = useState(false);
  const [paths, setPaths] = useState<string[]>([]);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const reduce = useReducedMotion();

  const row = ROWS[selected];

  // Real keyboard shortcuts matching PeerTrace desktop UX (J / K / Enter)
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, [role="dialog"]')) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key.toLowerCase() === 'j') {
        sfx.tick();
        setSelected((s) => (s + 1) % ROWS.length);
        setBeamOn(true);
      } else if (e.key.toLowerCase() === 'k') {
        sfx.tick();
        setSelected((s) => (s - 1 + ROWS.length) % ROWS.length);
        setBeamOn(true);
      } else if (e.key === 'Enter' && selected === 0) {
        sfx.confirm();
        setConfirmed((c) => !c);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [active, selected]);

  useLayoutEffect(() => {
    const measure = () => {
      const bEl = box.current;
      const cEl = cellRefs.current[selected];
      const pEl = pageWrap.current;
      if (!bEl || !cEl || !pEl) return;
      const b = bEl.getBoundingClientRect();
      const c = cEl.getBoundingClientRect();
      const p = pEl.getBoundingClientRect();
      const sx = bEl.offsetWidth / (b.width || 1);
      const x1 = (c.right - b.left) * sx + 4;
      const y1 = (c.top + c.height / 2 - b.top) * sx;
      const x2 = (p.left - b.left) * sx - 4;
      const next = row.targets.map((frac) => {
        const y2 = (p.top + p.height * frac - b.top) * sx;
        const mx = (x1 + x2) / 2;
        return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
      });
      setPaths(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [active, selected, row.targets]);

  useEffect(() => {
    if (!active) {
      setBeamOn(false);
      return;
    }
    const t = setTimeout(() => setBeamOn(true), 140);
    return () => clearTimeout(t);
  }, [active]);

  const handleLensMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !pageWrap.current) return;
    const r = pageWrap.current.getBoundingClientRect();
    setLens({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  const pendingCount = confirmed ? 2 : 3;
  const isRedHighlight = row.kind === 'pending' && !confirmed;
  const pw = pageWrap.current?.clientWidth ?? 0;
  const ph = pageWrap.current?.clientHeight ?? 0;
  const R = 56;
  const Z = 2.25;

  return (
    <div ref={box} className="tech-grid relative" data-no-drag>
      {/* Telemetry & keyboard shortcut header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-ice/15 pb-3.5">
        <div className="mono flex flex-wrap gap-x-5 gap-y-1 text-[0.73rem] text-fg/68">
          <span>
            可直接使用 <b className="text-white">98%</b>
          </span>
          <span>
            待核对 <b className={confirmed ? 'text-ice' : 'text-proof'}>{pendingCount}</b>
          </span>
          <span>
            三表勾稽 <b className="text-ice">36/36</b>
          </span>
        </div>
        <p className="text-[0.76rem] text-fg/66 lg:hidden">点五粮液那一列的数字，看它在年报哪一行</p>
        <div className="hidden items-center gap-1.5 text-[0.74rem] text-fg/66 lg:flex">
          <kbd className="rounded border border-fg/18 bg-void/70 px-1.5 py-0.5 text-ice">J/K</kbd>
          <span>切换指标</span>
          <kbd className="ml-1 rounded border border-fg/18 bg-void/70 px-1.5 py-0.5 text-lamp">Enter</kbd>
          <span>核对</span>
        </div>
      </div>

      {/* Main split */}
      <div className="mt-4 grid grid-cols-1 items-center gap-6 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,1fr)]">
        <table className="w-full self-start text-[0.84rem]">
          <caption className="sr-only">2025 年度，单位百万元</caption>
          <thead>
            <tr className="text-fg/55">
              <th className="py-2 text-left text-[0.74rem] font-normal">2025 年度</th>
              {FIRMS.map((f, idx) => (
                <th key={f} className={`py-2 text-right text-[0.74rem] font-normal ${idx === 1 ? 'text-ice' : ''}`}>
                  {f}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, ri) => {
              const isSel = ri === selected;
              const isPendingRow = r.kind === 'pending' && !confirmed;
              const isDerivedRow = r.kind === 'derived';
              return (
                <tr key={r.id} className={`border-t border-fg/10 transition-colors ${isSel ? 'bg-ice/[0.06]' : ''}`}>
                  <th className="py-2.5 pl-1.5 text-left font-normal text-fg/92">{r.name}</th>
                  {r.v.map((v, ci) => {
                    const isWly = ci === 1;
                    return (
                      <td key={ci} className="py-2.5 pr-1 text-right">
                        {isWly ? (
                          <button
                            ref={(el) => {
                              cellRefs.current[ri] = el;
                            }}
                            type="button"
                            onClick={() => {
                              sfx.tick();
                              setSelected(ri);
                              setBeamOn(true);
                            }}
                            className={`relative inline-block rounded-md px-2 py-0.5 text-right transition ${
                              isSel ? 'bg-fg/10' : 'hover:bg-fg/6'
                            }`}
                            aria-pressed={isSel}
                            aria-label={`追溯五粮液 2025 年${r.name}`}
                          >
                            <span className="num block font-semibold text-white">{v}</span>
                            <span className="num block text-[0.7rem] text-fg/58">{r.g[ci]}</span>
                            {isSel && (
                              <svg
                                className="pointer-events-none absolute -inset-x-2 -inset-y-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+1rem)] overflow-visible"
                                viewBox="0 0 100 50"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                              >
                                <motion.ellipse
                                  cx="50"
                                  cy="25"
                                  rx="48"
                                  ry="23"
                                  fill="none"
                                  stroke={isPendingRow ? 'var(--color-proof)' : isDerivedRow ? 'var(--color-lamp)' : 'var(--color-ice)'}
                                  strokeWidth="2"
                                  strokeDasharray={isDerivedRow ? '6 4' : undefined}
                                  vectorEffect="non-scaling-stroke"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: active ? 1 : 0 }}
                                  transition={{ duration: 0.55 }}
                                />
                              </svg>
                            )}
                          </button>
                        ) : (
                          <>
                            <span className="num block text-fg/82">{v}</span>
                            <span className="num block text-[0.7rem] text-fg/48">{r.g[ci]}</span>
                          </>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Optical PDF Document Inspector */}
        <div className="min-w-0">
          <div className="overflow-hidden rounded-xl border border-ice/22 bg-[#080e1a] shadow-[0_24px_60px_-28px_rgb(0_0_0/0.95)]">
            <div className="flex items-center justify-between border-b border-fg/10 bg-[#101a2c] px-3 py-1.5 text-[0.7rem]">
              <span className="mono truncate text-fg/75">{row.pageLabel}</span>
              <span className="mono shrink-0 text-ice">{row.badge}</span>
            </div>
            <div
              ref={pageWrap}
              onPointerMove={handleLensMove}
              onPointerLeave={() => setLens(null)}
              className="relative cursor-zoom-in overflow-hidden bg-[#f4f6f8]"
              data-cursor="2.25× 放大"
            >
              <motion.img
                src="/media/peertrace/page-56.webp"
                alt="五粮液 2025 年年度报告第 56 页合并利润表"
                width={704}
                height={300}
                decoding="async"
                className="w-full"
                animate={{ opacity: beamOn ? 1 : 0.72, filter: beamOn ? 'brightness(0.99) contrast(1.06)' : 'brightness(0.86)' }}
                transition={{ duration: 0.24 }}
              />
              {row.id === 'gm' && beamOn && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="pointer-events-none absolute inset-x-0 top-[90.4%] h-[6.8%] border-y border-ice bg-ice/22"
                />
              )}
              {row.id === 'gr' && beamOn && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="pointer-events-none absolute inset-x-0 top-[57%] h-[6.8%] border-y border-ice/80 bg-ice/16"
                />
              )}
              {lens && pw > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 rounded-full border-2 border-ice shadow-[0_12px_30px_rgb(0_0_0/0.65)]"
                  style={{
                    width: R * 2,
                    height: R * 2,
                    left: lens.x - R,
                    top: lens.y - R,
                    backgroundImage: 'url(/media/peertrace/page-56.webp)',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: `${pw * Z}px ${ph * Z}px`,
                    backgroundPosition: `${-(lens.x * Z - R)}px ${-(lens.y * Z - R)}px`,
                  }}
                />
              )}
            </div>
          </div>

          <div className="mt-3 flex items-start justify-between gap-3">
            <p className="text-[0.74rem] leading-[1.6] text-fg/78">{row.note}</p>
            {row.kind === 'pending' && (
              <button
                type="button"
                onClick={() => {
                  sfx.confirm();
                  setConfirmed((c) => !c);
                }}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[0.72rem] transition ${
                  confirmed
                    ? 'border-ice/60 bg-ice/15 text-ice'
                    : 'border-lamp/65 bg-lamp/15 text-lamp hover:bg-lamp hover:text-void'
                }`}
              >
                {confirmed ? '✓ 已核对' : '确认无误'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Laser SVG Beam overlay */}
      <svg className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block" aria-hidden="true">
        <defs>
          <linearGradient id="beam-proof" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-proof)" />
            <stop offset="1" stopColor="var(--color-lamp)" />
          </linearGradient>
          <linearGradient id="beam-ice" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--color-lamp)" />
            <stop offset="1" stopColor="var(--color-ice)" />
          </linearGradient>
        </defs>
        {paths.map((d, idx) => (
          <g key={`${row.id}-${idx}`}>
            <motion.path
              d={d}
              fill="none"
              stroke={isRedHighlight ? 'url(#beam-proof)' : 'url(#beam-ice)'}
              strokeWidth={idx === 0 ? '1.8' : '1.4'}
              strokeDasharray={row.kind === 'derived' ? '5 4' : undefined}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: beamOn ? 1 : 0, opacity: beamOn ? 0.94 : 0 }}
              transition={{ duration: 0.55, delay: idx * 0.12, ease: [0.65, 0, 0.35, 1] }}
            />
            {beamOn && !reduce && (
              <path
                d={d}
                pathLength={1}
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="0.035 1.2"
                className="beam-dot"
              />
            )}
          </g>
        ))}
      </svg>
      <style>{`.beam-dot { animation: beam 1.5s linear infinite; } @keyframes beam { from { stroke-dashoffset: 0.035; } to { stroke-dashoffset: -1; } }`}</style>
    </div>
  );
}
