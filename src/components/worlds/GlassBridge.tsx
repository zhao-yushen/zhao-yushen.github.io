import { useId, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { sfx } from '../../lib/sfx';

// InsightFlow profit bridge sandbox: cross-browser optical reflections + quick presets.
// Teaching model with synthetic parameters: price 100, volume 1000, unit variable cost 70.
const P0 = 100, Q0 = 1000, C0 = 70;
const yuan = (n: number) => `${n < 0 ? '−' : ''}¥${Math.abs(Math.round(n)).toLocaleString('zh-CN')}`;
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`;

const PRESETS = [
  { label: '降价陷阱（−15% / +20%）', discount: 15, response: 20 },
  { label: '守住利润线（−10% / +50%）', discount: 10, response: 50 },
  { label: '深度大促（−25% / +80%）', discount: 25, response: 80 },
] as const;

function Slider({
  label,
  value,
  min,
  max,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  unit: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-[12rem] flex-1">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[0.84rem] text-fg/80">
          {label}
        </label>
        <output htmlFor={id} className="t-num text-[1.35rem] text-fg">
          {unit(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="bridge-range mt-2.5 w-full"
        style={{ ['--fill' as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
    </div>
  );
}

export default function GlassBridge() {
  const [discount, setDiscount] = useState(15);
  const [response, setResponse] = useState(20);

  const m = useMemo(() => {
    const p1 = P0 * (1 - discount / 100),
      q1 = Q0 * (1 + response / 100);
    const base = (P0 - C0) * Q0,
      dEff = -(P0 - p1) * Q0,
      vEff = (p1 - C0) * (q1 - Q0),
      scheme = (p1 - C0) * q1;
    const unit = p1 - C0;
    return {
      base,
      dEff,
      vEff,
      scheme,
      rev: ((p1 * q1) / (P0 * Q0) - 1) * 100,
      prof: (scheme / base - 1) * 100,
      needed: unit > 0 ? Math.ceil((30 / unit - 1) * 1000) / 10 : null,
    };
  }, [discount, response]);

  const bars = [
    { label: '原方案利润', from: 0, to: m.base, tone: 'ice' },
    { label: '降价损失', from: m.base, to: m.base + m.dEff, tone: 'neg' },
    { label: '增量拉动', from: m.base + m.dEff, to: m.scheme, tone: m.vEff >= 0 ? 'pos' : 'neg' },
    { label: '新方案利润', from: 0, to: m.scheme, tone: m.prof < -0.05 ? 'neg' : 'lamp' },
  ];
  const max = Math.max(m.base, ...bars.map((b) => Math.max(b.from, b.to)), 1);
  const H = 205;
  const down = m.prof < -0.05;

  return (
    <div className="bento-card glow-edge p-6 sm:p-8" data-no-drag>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-fg/10 pb-5">
        <div className="flex flex-wrap gap-x-10 gap-y-2">
          <p>
            <span className="t-meta block text-dim">REVENUE DELTA</span>
            <span className="t-num mt-1 inline-block text-[2.2rem] text-fg">{pct(m.rev)}</span>
          </p>
          <p>
            <span className="t-meta block text-dim">PROFIT DELTA</span>
            <span className={`t-num mt-1 inline-block text-[2.2rem] ${down ? 'text-proof' : 'text-lamp'}`}>
              {pct(m.prof)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const active = discount === p.discount && response === p.response;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  sfx.tick();
                  setDiscount(p.discount);
                  setResponse(p.response);
                }}
                className={`rounded-full border px-3 py-1 text-[0.74rem] transition ${
                  active
                    ? 'border-lamp/70 bg-lamp/18 text-lamp'
                    : 'border-fg/12 bg-fg/[0.03] text-fg/70 hover:border-fg/30 hover:text-fg'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Columns */}
      <div className="mt-7 flex items-end justify-between gap-4 sm:gap-6" style={{ height: H + 34 }} role="img" aria-label={`利润从 ${yuan(m.base)} 变为 ${yuan(m.scheme)}`}>
        {bars.map((b) => {
          const lo = Math.max(0, Math.min(b.from, b.to)),
            hi = Math.max(b.from, b.to);
          const h = Math.max(4, ((hi - lo) / max) * H),
            bottom = (lo / max) * H;
          const val = b.tone === 'ice' || b.label === '新方案利润' ? b.to : b.to - b.from;
          return (
            <div key={b.label} className="relative h-full flex-1">
              <motion.div
                className={`glass-col glass-col--${b.tone} absolute inset-x-0`}
                initial={false}
                animate={{ height: h, bottom }}
                transition={{ type: 'spring', stiffness: 170, damping: 24 }}
              >
                <span className="num absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.82rem] font-semibold text-fg">
                  {val > 0 && b.label !== '原方案利润' && b.label !== '新方案利润' ? '+' : ''}
                  {yuan(val)}
                </span>
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Cross-browser optical reflection strip (works on Firefox, Safari, Chrome) */}
      <div aria-hidden="true" className="relative h-8 overflow-hidden border-t border-fg/22">
        <div className="flex h-full justify-between gap-4 opacity-28 blur-[1.5px] sm:gap-6">
          {bars.map((b) => (
            <div key={b.label} className={`glass-col--${b.tone} h-full flex-1 rounded-b-md`} />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent to-[#0b1220]" />
      </div>

      <div className="mt-1 flex justify-between gap-4 sm:gap-6">
        {bars.map((b) => (
          <p key={b.label} className="flex-1 text-center text-[0.76rem] text-fg/72">
            {b.label}
          </p>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap gap-6">
        <Slider label="降价幅度" value={discount} min={0} max={40} unit={(v) => `${v}%`} onChange={setDiscount} />
        <Slider
          label="销量变化（假设）"
          value={response}
          min={-20}
          max={100}
          unit={(v) => `${v > 0 ? '+' : ''}${v}%`}
          onChange={setResponse}
        />
      </div>

      <p className="mt-5 rounded-xl border border-fg/10 bg-void/55 px-4 py-3 text-[0.9rem] leading-[1.7] text-fg/88" aria-live="polite">
        <span className={`mr-2 inline-block h-2 w-2 rounded-full ${down ? 'bg-proof' : 'bg-lamp'}`} />
        {down ? '收入可能在涨，利润却在下降。' : '利润守住了，下一步要验证销量真能涨这么多。'}
        {m.needed === null
          ? ' 按现在的价格，每多卖一件都在亏钱。'
          : ` 守住原利润，销量至少要涨 ${m.needed.toFixed(1)}%。`}
      </p>
      <p className="mt-3 text-[0.72rem] text-dim">合成教学参数：单价 ¥100，销量 1,000 件，单件可变成本 ¥70。</p>

      <style>{`
        .glass-col { border-radius: 7px 7px 2px 2px; backdrop-filter: blur(8px); border: 1px solid rgb(255 255 255 / 0.28); }
        .glass-col--ice { background: linear-gradient(180deg, rgb(79 209 232 / 0.84), rgb(79 209 232 / 0.22)); box-shadow: 0 0 28px rgb(79 209 232 / 0.28), inset 0 1px 0 rgb(255 255 255 / 0.55); }
        .glass-col--pos { background: linear-gradient(180deg, rgb(146 232 246 / 0.72), rgb(79 209 232 / 0.16)); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.55); }
        .glass-col--neg { background: linear-gradient(180deg, rgb(242 95 76 / 0.86), rgb(242 95 76 / 0.24)); box-shadow: 0 0 28px rgb(242 95 76 / 0.32), inset 0 1px 0 rgb(255 255 255 / 0.45); }
        .glass-col--lamp { background: linear-gradient(180deg, rgb(224 180 107 / 0.9), rgb(224 180 107 / 0.26)); box-shadow: 0 0 28px rgb(224 180 107 / 0.36), inset 0 1px 0 rgb(255 255 255 / 0.55); }
        .bridge-range { appearance: none; height: 3px; border-radius: 999px; background: linear-gradient(90deg, var(--color-ice) var(--fill), rgb(241 245 249 / 0.2) var(--fill)); cursor: pointer; }
        .bridge-range::-webkit-slider-thumb { appearance: none; width: 17px; height: 17px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 4px rgb(79 209 232 / 0.34), 0 0 18px rgb(79 209 232 / 0.7); }
        .bridge-range::-moz-range-thumb { width: 16px; height: 16px; border-radius: 50%; background: #fff; border: 0; }
      `}</style>
    </div>
  );
}
