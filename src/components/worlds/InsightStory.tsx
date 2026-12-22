import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import type { WorldProps } from './Worlds';
import { InsightConsole } from './Primitives';
import { BASE, LEDGER, PAD, SHOTS, STEP, lake, profitOf, slotOf } from './lake';
import { works } from '../../data/site';
import { sfx } from '../../lib/sfx';

// InsightFlow as a question the visitor can answer by hand: one river on the glacier lake, five camera positions.
// Scrolling moves the camera (lake.ts, stage.ts); this file only holds the words, the controls and the labels.

const yuan = (n: number) => `${n < 0 ? '−' : ''}¥${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n) < 10 ? Math.abs(n).toFixed(1).replace(/\.0$/, '') : Math.round(Math.abs(n))}%`;
const size = (n: number) => signed(n).replace(/^[+−]/, '');
const pounds = (k: number) => (k >= 1000 ? `£${(k / 1000).toFixed(2)}M` : `£${k.toFixed(1)}K`);

const Ice = ({ children }: { children: ReactNode }) => <span className="lake-ice">{children}</span>;
const Gold = ({ children }: { children: ReactNode }) => <span className="lake-gold">{children}</span>;
const Red = ({ children }: { children: ReactNode }) => <span className="lake-red">{children}</span>;

function Range({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="whitespace-nowrap text-[0.84rem] text-fg/85">
          {label}
        </label>
        <output htmlFor={id} className="t-num text-[1.4rem] text-white">
          {value > 0 && min < 0 ? '+' : value < 0 ? '−' : ''}
          {Math.abs(value)}%
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lake-range mt-1 w-full"
        style={{ ['--fill' as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
    </div>
  );
}

type Tag = {
  id: string;
  side: 'l' | 'r';
  /** which screens it belongs to */
  from: number;
  to: number;
  at: () => [number, number];
  name: string;
  value: string;
  note?: string;
  tone: 'ice' | 'gold' | 'red' | 'dim';
  slot?: number;
};

const COST = slotOf(2);

/** The river as plain bars, for browsers that cannot draw the scene. */
function Bars({ ledger, m }: { ledger: boolean; m: ReturnType<typeof profitOf> }) {
  const rows: [string, number, string, string][] = ledger
    ? [['商品毛额', LEDGER.gross, pounds(LEDGER.gross), 'ice'], ...LEDGER.out.map((o): [string, number, string, string] => [o.label, o.k, pounds(o.k), 'red']), ['留下的利润', LEDGER.profit, pounds(LEDGER.profit), 'gold']]
    : [
        ['收入', m.revenue, yuan(m.revenue), 'ice'],
        ['成本', m.cost, yuan(m.cost), 'red'],
        [m.profit < 0 ? '亏损' : '利润', Math.abs(m.profit), yuan(Math.abs(m.profit)), m.profit < 0 ? 'red' : 'gold'],
      ];
  const top = Math.max(...rows.map((r) => r[1]));
  return (
    <ul className={`lake-bars ${ledger ? 'is-ledger' : ''}`}>
      {rows.map(([name, n, text, tone]) => (
        <li key={name} className={`lake-tag--${tone}`}>
          <span>{name}</span>
          <i aria-hidden="true" style={{ width: `${(n / top) * 100}%` }} />
          <span className="t-num">{text}</span>
        </li>
      ))}
    </ul>
  );
}

const near = (d: number) => {
  const k = Math.min(1, Math.max(0, (0.44 - Math.abs(d)) / 0.22));
  return k * k * (3 - 2 * k);
};

/** What the lake shows beside the river: a grid seen in perspective, and the line along which the profit stays what it was. */
function chart(W: number, H: number) {
  const at = (d: number, q: number) => {
    const [x, y] = lake.toScreen(...lake.pad(d, q));
    return `${(x * W).toFixed(1)} ${(y * H).toFixed(1)}`;
  };
  const [d0, d1] = PAD.discount,
    [q0, q1] = PAD.volume;
  const row = (q: number) => `M${at(d0, q)}L${at(d1, q)}`,
    col = (d: number) => `M${at(d, q0)}L${at(d, q1)}`;
  const line = Array.from({ length: 16 }, (_, i) => at(i, (30 / (30 - i) - 1) * 100));
  return {
    grid: [0, 10, 20, 30, 40].map(col).join('') + [-20, 0, 20, 40, 60, 80, 100].map(row).join(''),
    keep: `M${line.join('L')}`,
    // everything on the viewer's side of the line earns at least as much as before
    good: `M${line.join('L')}L${at(d0, q1)}Z`,
  };
}

const crosses = (a: number[], b: number[], c: number[], d: number[]) => {
  const side = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};
/** Without goods there is nothing to sell, so this stream cannot be cut. */
const GOODS = slotOf(2);

export function InsightStory({ active }: WorldProps) {
  const w = works.find((x) => x.id === 'insightflow')!;
  const [discount, setDiscount] = useState(0);
  const [volume, setVolume] = useState(0);
  const [shot, setShot] = useState(0);
  const [hot, setHot] = useState(-1);
  const touched = useRef(false);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const tags = useRef<(HTMLElement | null)[]>([]);
  const pin = useRef<HTMLDivElement>(null);
  // the buoy needs open water beside the river, which a phone does not show; there the two sliders stay
  const [narrow, setNarrow] = useState(false);
  const pad = useRef<HTMLDivElement>(null),
    buoy = useRef<HTMLDivElement>(null),
    drawn = useRef<Record<string, SVGPathElement | null>>({});
  // streams of the ledger that were cut off
  const [cut, setCut] = useState<number[]>([]);
  const [stubborn, setStubborn] = useState(0);
  const blade = useRef<{ pts: number[][]; id: number; hit?: boolean; goods?: boolean } | null>(null),
    trail = useRef<SVGPathElement>(null);

  const m = useMemo(() => profitOf(discount, volume), [discount, volume]);
  lake.model = m;
  useEffect(() => {
    lake.hot = hot;
  }, [hot]);

  // On arrival the river starts whole, then the price cut plays once, unless the visitor is already holding a slider.
  useEffect(() => {
    if (!active || touched.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      touched.current = true;
      setDiscount(15);
      setVolume(20);
      return;
    }
    let raf = 0;
    const t0 = performance.now() + 900;
    const tick = (t: number) => {
      if (touched.current) return;
      const k = Math.min(1, Math.max(0, (t - t0) / 1700)),
        e = 1 - Math.pow(1 - k, 3);
      setDiscount(Math.round(15 * e));
      setVolume(Math.round(20 * e));
      if (k < 1) raf = requestAnimationFrame(tick);
      else touched.current = true;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const hold = (f: () => void) => {
    touched.current = true;
    f();
  };

  lake.cut = useMemo(() => new Set(cut), [cut]);
  const saved = LEDGER.out.reduce((a, o, n) => a + (cut.includes(slotOf(n)) ? o.k : 0), 0);
  const sever = (slot: number, toggle = false) => {
    if (slot === GOODS) return sfx.alert(), setStubborn((n) => n + 1);
    if (!toggle && lake.cut.has(slot)) return;
    lake.cut.add(slot); // the next stretch of the same stroke must already know
    setStubborn(0);
    sfx.sweep(0.8, 0.12);
    setCut((c) => (c.includes(slot) ? (toggle ? c.filter((x) => x !== slot) : c) : [...c, slot]));
  };
  const swing = (e: React.PointerEvent) => {
    const b = blade.current;
    if (!b || b.id !== e.pointerId) return;
    const box = pin.current!.getBoundingClientRect(),
      p = [e.clientX - box.left, e.clientY - box.top],
      q = b.pts[b.pts.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 5) return;
    b.pts.push(p);
    if (b.pts.length > 14) b.pts.shift();
    trail.current?.setAttribute('d', `M${b.pts.map((x) => x.map((n) => n.toFixed(1)).join(' ')).join('L')}`);
    LEDGER.out.forEach((_, n) => {
      if (lake.cut.has(slotOf(n))) return;
      const way = lake.course(n).map((x) => lake.toScreen(...x).map((k, i) => k * (i ? box.height : box.width)));
      if (!way.some((x, i) => i > 0 && crosses(q, p, way[i - 1], x))) return;
      if (slotOf(n) === GOODS) b.goods = true;
      else (b.hit = true), sever(slotOf(n));
    });
  };
  const swung = useRef(false);
  const unsheathe = (e: React.PointerEvent) => {
    if (e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = pin.current!.getBoundingClientRect();
    blade.current = { id: e.pointerId, pts: [[e.clientX - box.left, e.clientY - box.top]] };
    trail.current?.setAttribute('d', '');
    trail.current?.classList.remove('is-gone');
  };
  const sheathe = () => {
    swung.current = (blade.current?.pts.length ?? 0) > 1;
    if (blade.current?.goods && !blade.current.hit) sever(GOODS);
    blade.current = null;
    trail.current?.classList.add('is-gone');
  };
  // the names lie on the streams, so a stroke may start on one of them as well
  const stroke = { onPointerDown: unsheathe, onPointerMove: swing, onPointerUp: sheathe, onPointerCancel: sheathe };

  const float = (e: React.PointerEvent) => {
    const box = pin.current!.getBoundingClientRect(),
      [d, q] = lake.unpad((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
    hold(() => {
      setDiscount(Math.round(d));
      setVolume(Math.round(q));
    });
  };

  const list: Tag[] = useMemo(() => {
    const edge = (slot: number, v: number | (() => number), side: 'l' | 'r') => (): [number, number] => {
      const [l, r, y] = lake.span(slot, typeof v === 'number' ? v : v());
      return [side === 'l' ? l : r, y];
    };
    const both = { from: 0, to: 1 };
    // on a phone the sliders cover the foreground, so the first screen labels the river further out
    // and on a short laptop nothing may slip under the navigation bar
    const v = (wide: number, first: number, second: number) => () => {
      if (lake.narrow) return first + (second - first) * Math.min(1, lake.at);
      const H = pin.current?.clientHeight ?? 900,
        far = lake.toScreen(...lake.lakeAt(0))[1] * H,
        near = lake.toScreen(...lake.lakeAt(1))[1] * H;
      return Math.min(wide, (H - 84 + 60 * Math.min(1, lake.at) - far) / (near - far));
    };
    return [
      { id: 'revenue', ...both, side: 'r', at: edge(COST, v(0.17, 0.12, 0.12), 'r'), name: '收入', value: yuan(m.revenue), note: Math.abs(m.revenueChange) < 0.05 ? '没有变' : signed(m.revenueChange), tone: 'ice' },
      { id: 'cost', ...both, side: 'r', at: edge(COST, v(0.5, 0.3, 0.52), 'r'), name: '成本', value: yuan(m.cost), tone: 'red' },
      {
        id: 'profit',
        ...both,
        side: 'l',
        at: edge(0, v(0.7, 0.38, 0.62), 'l'),
        name: m.profit < 0 ? '亏损' : '利润',
        value: yuan(Math.abs(m.profit)),
        note: Math.abs(m.profitChange) < 0.05 ? '没有变' : m.profit < 0 ? undefined : signed(m.profitChange),
        tone: m.profit < 0 ? 'red' : 'gold',
      },
      { id: 'was', ...both, side: 'r', at: () => lake.was(v(0.8, 0.76, 0.76)()), name: '原来', value: discount || volume ? yuan(m.baseProfit) : '', tone: 'dim' },
      { id: 'gross', from: 2, to: 2, side: 'l', at: edge(0, 0.1, 'l'), name: '商品毛额', value: pounds(LEDGER.gross), tone: 'ice' },
      { id: 'kept', from: 2, to: 2, side: 'l', at: edge(0, 0.78, 'l'), name: '留下的利润', value: pounds(LEDGER.profit + saved), tone: 'gold' },
      ...LEDGER.out.map(
        (o, n): Tag => ({
          id: o.id,
          from: 2,
          to: 2,
          side: 'r',
          at: edge(slotOf(n), () => lake.tail(n), 'r'),
          name: o.label,
          value: pounds(o.k),
          tone: 'red',
          slot: slotOf(n),
          note: `${((o.k / LEDGER.gross) * 100).toFixed(1)}%`,
        }),
      ),
    ];
  }, [m, discount, volume, saved]);
  const [flat, setFlat] = useState(false);
  const listRef = useRef(list);
  listRef.current = list;

  useEffect(() => {
    if (!active) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0,
      last = -1;
    const loop = () => {
      const at = lake.at,
        W = pin.current?.clientWidth ?? innerWidth,
        H = pin.current?.clientHeight ?? innerHeight;
      panels.current.forEach((el, k) => {
        if (!el) return;
        const o = near(at - k);
        el.style.opacity = String(o);
        el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
        if (!calm) el.style.transform = `translate3d(0, ${(k - at) * 9}vh, 0)`;
      });
      listRef.current.forEach((t, n) => {
        const el = tags.current[n];
        if (!el) return;
        let o = near(at < t.from ? at - t.from : at > t.to ? at - t.to : 0);
        if (t.id === 'was') o *= lake.narrow ? lake.ghost * near(1 - Math.min(1, at)) : lake.ghost;
        if (t.id === 'revenue' && lake.narrow) o *= near(at); // the words sit there on the second screen
        el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
        if (o <= 0.01) return;
        const [px, py] = t.at(),
          [sx, y] = lake.toScreen(px, py),
          room = (el.firstElementChild as HTMLElement).offsetWidth + 14; // keep the whole label on screen
        const x = t.side === 'r' ? Math.min(sx * W, W - room) : Math.max(sx * W, room);
        el.style.opacity = String(o);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y * H).toFixed(1)}px, 0)`;
      });
      if (!lake.drawn) setFlat(true);
      setNarrow(lake.narrow);
      if (pad.current) pad.current.style.visibility = at < 0.5 ? 'visible' : 'hidden';
      if (pad.current && at < 0.5) {
        const c = chart(W, H),
          { discount: d, volume: q } = lake.model,
          [bx, by] = lake.toScreen(...lake.pad(d, q)),
          [x0, y0] = lake.toScreen(...lake.pad(PAD.discount[0], PAD.volume[1])),
          [x1, y1] = lake.toScreen(...lake.pad(PAD.discount[1], PAD.volume[0]));
        for (const k of ['grid', 'keep', 'good'] as const) drawn.current[k]?.setAttribute('d', c[k]);
        pad.current.style.opacity = String(near(at));
        buoy.current!.style.transform = `translate3d(${(bx * W).toFixed(1)}px, ${(by * H).toFixed(1)}px, 0)`;
        const s = pad.current.style; // corners of the grid, for its captions and for the area that can be grabbed
        s.setProperty('--x0', `${(x0 * W).toFixed(1)}px`);
        s.setProperty('--x1', `${(x1 * W).toFixed(1)}px`);
        s.setProperty('--y0', `${(y1 * H).toFixed(1)}px`);
        s.setProperty('--y1', `${(y0 * H).toFixed(1)}px`);
        s.setProperty('--near', `${(lake.toScreen(...lake.pad(PAD.discount[1], PAD.volume[1]))[0] * W).toFixed(1)}px`);
        s.setProperty('--far', `${(lake.toScreen(...lake.pad(PAD.discount[0], PAD.volume[0]))[0] * W).toFixed(1)}px`);
      }
      const k = Math.round(at);
      if (k !== last) {
        last = k;
        setShot(k);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const jump = (k: number) => {
    sfx.tick();
    const box = pin.current?.closest('.world-scroll') as HTMLElement | null;
    if (!box) return;
    const top = k * STEP * box.clientHeight,
      smooth = (window as any).__lenis;
    if (smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches) smooth.scrollTo(top, { duration: 1.4 });
    else box.scrollTo({ top });
  };

  const panel = (k: number, className: string, children: ReactNode) => (
    <section
      ref={(el) => {
        panels.current[k] = el;
      }}
      inert={shot !== k}
      className={`shell pointer-events-none absolute inset-0 mx-auto flex flex-col ${className}`}
      style={k ? { visibility: 'hidden', opacity: 0 } : undefined}
    >
      {children}
    </section>
  );

  const up = m.revenueChange >= 0.05,
    down = m.revenueChange <= -0.05,
    less = m.profitChange <= -0.05,
    more = m.profitChange >= 0.05;
  const even = m.breakEven === null ? null : Math.ceil(m.breakEven - 1e-6); // rounded up, so reaching it really does restore the profit
  const extra = Math.round(m.qty - BASE.qty);

  return (
    <div style={{ height: `${((SHOTS - 1) * STEP + 1) * 100}svh` }}>
      <div ref={pin} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* soft shade behind the words, on the side away from the river */}
        <div aria-hidden="true" className="lake-shade pointer-events-none absolute inset-0" data-shot={shot} />

        {flat && shot < 3 && <Bars ledger={shot === 2} m={m} />}

        {/* the buoy: one hand sets the price and the volume together */}
        {!flat && !narrow && (
          <div ref={pad} className={`lake-pad ${shot === 0 ? '' : 'pointer-events-none'}`} data-no-drag style={{ opacity: 0 }}>
            <svg aria-hidden="true">
              {['good', 'grid', 'keep'].map((k) => (
                <path
                  key={k}
                  ref={(el) => {
                    drawn.current[k] = el;
                  }}
                  className={`pad-${k}`}
                />
              ))}
            </svg>
            <div
              className="pad-water"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.classList.add('is-held');
                float(e);
              }}
              onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && float(e)}
              onPointerUp={(e) => e.currentTarget.classList.remove('is-held')}
              onPointerCancel={(e) => e.currentTarget.classList.remove('is-held')}
            />
            <p className="pad-name">
              往右降价更多，往前卖得更多
            </p>
            <p className="pad-name pad-name--line">
              虚线左边，利润不减
              <i aria-hidden="true" />
            </p>
            <div ref={buoy} className="pad-buoy">
              <input type="range" aria-label="降价幅度" aria-valuetext={`降价 ${discount}%`} min={0} max={40} value={discount} disabled={shot !== 0} onChange={(e) => hold(() => setDiscount(Number(e.target.value)))} />
              <input type="range" aria-label="销量变化" aria-valuetext={`销量 ${volume}%`} min={-20} max={100} value={volume} disabled={shot !== 0} onChange={(e) => hold(() => setVolume(Number(e.target.value)))} />
              <svg aria-hidden="true" viewBox="0 0 40 64">
                <ellipse cx="20" cy="56" rx="19" ry="6" fill="#ffd9a4" opacity=".28" />
                <path d="M6 45 34 45 30 57Q20 62 10 57Z" fill="#8c4a35" />
                <path d="M20 45 34 45 30 57Q25 60 20 60Z" fill="#5a2f2b" />
                <ellipse cx="20" cy="45" rx="14" ry="4.4" fill="#e9a56b" />
                <path d="M11 44 17 19M29 44 23 19M13 36 27 36M15 28 25 28" fill="none" stroke="#f6cfa0" strokeWidth="1.8" />
                <circle cx="20" cy="13" r="6.4" fill="#fff6e2" />
                <path d="M14 19H26" stroke="#f6cfa0" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
              <span aria-hidden="true">
                降价<b className="t-num">{discount}%</b>销量<b className="t-num">{signed(volume)}</b>
              </span>
            </div>
          </div>
        )}

        {/* the water of the whole ledger can be cut with one stroke */}
        {!flat && (
          <div
            className={`lake-blade ${shot === 2 ? '' : 'pointer-events-none'}`}
            data-no-drag
            {...stroke}
          />
        )}
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
          <path ref={trail} className="lake-stroke is-gone" />
        </svg>

        {/* labels that ride on the water */}
        <div className="pointer-events-none absolute inset-0" hidden={flat}>
          {list.map((t, n) => (
            <div
              key={t.id}
              ref={(el) => {
                tags.current[n] = el;
              }}
              className="absolute left-0 top-0"
              style={{ visibility: 'hidden' }}
            >
              {t.slot !== undefined ? (
                <button
                  type="button"
                  data-no-drag
                  disabled={shot !== 2}
                  aria-pressed={cut.includes(t.slot)}
                  aria-label={`${t.name} ${t.value}，${cut.includes(t.slot) ? '已截断，放回去' : '截断'}`}
                  className={`lake-tag lake-tag--${t.side} lake-tag--${t.tone} pointer-events-auto lake-tag--small ${hot === t.slot ? 'is-hot' : ''}`}
                  onPointerEnter={() => setHot(t.slot!)}
                  onPointerLeave={() => setHot(-1)}
                  {...stroke}
                  onClick={() => (swung.current ? (swung.current = false) : sever(t.slot!, true))}
                >
                  <i aria-hidden="true" />
                  <span className="lake-tag-name">{t.name}</span>
                  <span className="t-num">{t.value}</span>
                  <span className="lake-tag-note t-num">{t.note}</span>
                </button>
              ) : (
                <div className={`lake-tag lake-tag--${t.side} lake-tag--${t.tone}`}>
                  <i aria-hidden="true" />
                  <span className="lake-tag-name">{t.name}</span>
                  <span className="t-num">{t.value}</span>
                  {t.note && <span className="lake-tag-note t-num">{t.note}</span>}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 1. the question */}
        {panel(
          0,
          'pt-[13svh] pb-[11.5svh] lg:pt-[17svh] lg:pb-[9.5svh] justify-between',
          <>
            <div className="lg:max-w-[46rem]">
              <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="t-display metal-text text-[clamp(1.35rem,1.9vw,1.75rem)]">InsightFlow</span>
                <span className="text-[0.84rem] text-fg/80">{w.kind}</span>
              </p>
              <h2 tabIndex={-1} className="lake-title mt-4 text-[clamp(2.05rem,4.7vw,4.5rem)] outline-none">
                <span className="block">
                  {up || down ? (
                    <>
                      收入{up ? '涨' : '跌'}了<Ice>{size(m.revenueChange)}</Ice>，
                    </>
                  ) : (
                    '收入没有变，'
                  )}
                </span>
                <span className="block">
                  {m.profit < 0 ? (
                    '卖得越多，亏得越多。'
                  ) : less ? (
                    <>
                      利润{up ? '为什么掉' : '掉了'}<Gold>{size(m.profitChange)}</Gold>
                      {up ? '？' : '。'}
                    </>
                  ) : more ? (
                    <>
                      利润涨了<Gold>{size(m.profitChange)}</Gold>。
                    </>
                  ) : (
                    `利润${up || down ? '却' : '也'}没有变。`
                  )}
                </span>
              </h2>
              <p className="lake-lead mt-5 max-w-[24em]">{flat ? '每一条有多长，就是多少钱。' : '湖上这条河就是钱，每一股水有多宽，就是多少钱。'}{flat || narrow ? '拖一拖降价幅度，看它怎么变。' : '抓住左边水面上的浮标，拖到别处试试。'}</p>
              {!flat && !narrow && <p className="mt-2 text-[0.8rem] text-fg/78">教学算例：原价 ¥100，原来卖 1,000 件，每件成本 ¥70。</p>}
            </div>

            <div>
              {(flat || narrow) && (
                <div className="pointer-events-auto lake-panel w-full lg:max-w-[27rem]" data-no-drag>
                  <div className="flex gap-6 sm:gap-8">
                    <Range label="降价幅度" value={discount} min={0} max={40} onChange={(v) => hold(() => setDiscount(v))} />
                    <Range label="销量变化" value={volume} min={-20} max={100} onChange={(v) => hold(() => setVolume(v))} />
                  </div>
                  <p className="mt-2 text-[0.76rem] leading-[1.6] text-fg/70">教学算例：原价 ¥100，原来卖 1,000 件，每件成本 ¥70。</p>
                </div>
              )}
              <p aria-hidden="true" className="lake-cue">
                向下滚动，看利润去了哪里
              </p>
            </div>
          </>,
        )}

        {/* 2. the reason */}
        {panel(
          1,
          'justify-start pt-[13svh] lg:justify-center lg:pt-0',
          <div className="lg:max-w-[33rem]">
            <h2 className="lake-title whitespace-nowrap text-[clamp(1.6rem,3.1vw,3rem)]">
              {discount > 0 ? (
                <>
                  <span className="block">
                    降价先让出<Red>{yuan(m.givenAway)}</Red>，
                  </span>
                  <span className="block">
                    {extra <= 0 ? '销量却没有跟上。' : m.unit < 0 ? '多卖的每件还在亏。' : m.unit === 0 ? '多卖的一分不赚。' : (
                      <>
                        多卖{m.wonBack < m.givenAway ? '只' : ''}挣回<Gold>{yuan(m.wonBack)}</Gold>。
                      </>
                    )}
                  </span>
                </>
              ) : (
                <span className="block">没有降价，利润只跟着销量走。</span>
              )}
            </h2>
            <dl className="lake-sum mt-7">
              <div>
                <dt>原来的利润</dt>
                <dd className="t-num">{yuan(m.baseProfit)}</dd>
              </div>
              <div>
                <dt>原来的 1,000 件，每件少收 {yuan(BASE.price - m.price)}</dt>
                <dd className="t-num lake-red">{m.givenAway ? `−${yuan(m.givenAway)}` : yuan(0)}</dd>
              </div>
              <div>
                <dt>
                  {extra >= 0 ? '多卖' : '少卖'} {Math.abs(extra).toLocaleString('en-US')} 件，每件{m.unit < 0 ? '亏' : '赚'} {yuan(Math.abs(m.unit))}
                </dt>
                <dd className={`t-num ${m.wonBack < 0 ? 'lake-red' : 'lake-gold'}`}>
                  {m.wonBack > 0 ? '+' : ''}
                  {yuan(m.wonBack)}
                </dd>
              </div>
              <div className="lake-sum-end">
                <dt>现在的利润</dt>
                <dd className="t-num">{yuan(m.profit)}</dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="lake-lead max-w-[19em]">
                {even === null ? (
                  `按这个价格，${m.unit < 0 ? '卖得越多亏得越多' : '每件都不赚钱'}，涨多少销量都守不住。`
                ) : discount === 0 ? (
                  '回到第一屏降一点价，再看这笔账。'
                ) : (
                  <>
                    想守住 {yuan(m.baseProfit)}，销量要涨 <Gold>{even}%</Gold>
                    {volume < even ? `，现在是 ${signed(volume) || '0%'}。` : '，已经守住了。'}
                  </>
                )}
              </p>
              {even !== null && discount > 0 && even <= 100 && (
                <button
                  type="button"
                  className="btn btn-cyan pointer-events-auto text-[0.86rem]"
                  onClick={() =>
                    hold(() => {
                      sfx.tick();
                      setVolume(volume === even ? 20 : even);
                    })
                  }
                >
                  {volume === even ? '放回 +20%' : `把销量拉到 +${even}%`}
                </button>
              )}
            </div>
          </div>,
        )}

        {/* 3. the whole ledger */}
        {panel(
          2,
          'pt-[13svh] lg:pt-[15svh]',
          <div className="lg:max-w-[36rem]">
            <h2 className="lake-title text-[clamp(1.75rem,3.5vw,3.3rem)]">
              <span className="block">换成一整本账，</span>
              <span className="block">{flat ? '钱' : '水'}从七处流走。</span>
            </h2>
            <p className="lake-lead mt-5 max-w-[25em]">
              每 £100 的商品毛额，商品成本拿走 £55，折扣、退款和几项费用再拿走 £17，最后留下 <Gold>£28</Gold>。
            </p>
            <p className="mt-2 text-[0.78rem] text-fg/72">InsightFlow 的演示账本，2025 年第四季度，模拟数据。</p>
            {!flat && (
              <div className="mt-3 lg:mt-5 lg:min-h-[5.2em]">
                <p className="lake-lead max-w-[25em]" aria-live="polite">
                  {stubborn > 0 ? (
                    '商品成本截不断。没有货，就没有这条河。'
                  ) : saved > 0 ? (
                    <>
                      截住这 {cut.length} 股，每 £100 能多留 <Gold>£{((saved / LEDGER.gross) * 100).toFixed(1)}</Gold>。这里只是把钱加回利润，没有算它对销量的影响。
                    </>
                  ) : (
                    narrow ? '用手指横着划过一股水，看看少付它会怎样。' : '要是少付一笔会怎样？按住鼠标，朝那股水划一刀。'
                  )}
                </p>
                {saved > 0 && (
                  <button type="button" className="lake-undo pointer-events-auto" data-no-drag onClick={() => (sfx.tick(), setCut([]), setStubborn(0))}>
                    把水放回去
                  </button>
                )}
              </div>
            )}
          </div>,
        )}

        {/* 4. why believe it */}
        {panel(
          3,
          'justify-center',
          <div className="lg:max-w-[42rem]">
            <h2 className="lake-title text-[clamp(1.75rem,3.5vw,3.3rem)]">这些数，凭什么信？</h2>
            <dl className="lake-proof mt-8">
              <div>
                <dt className="t-num">
                  106<small>万行</small>
                </dt>
                <dd>拿真实的公开零售账本 UCI Online Retail II 导入，逐项对账，误差为零。</dd>
              </div>
              <div>
                <dt className="t-num">
                  6.5<small>%</small>
                </dt>
                <dd>营收预测的误差（WAPE），比“沿用上月”的做法低 55%。</dd>
              </div>
              <div>
                <dt className="t-num">0.79</dt>
                <dd>客户流失预测的 AUC，通过跨期验证才启用。</dd>
              </div>
            </dl>
            <p className="lake-lead mt-7 max-w-[34em]">
              也是在这本账上，我修好了三类口径错误：缺少折扣列时被虚增的折扣，零价行让整批数据被拒收，邮费和平台费被算进销售。
            </p>
          </div>,
        )}

        {/* 5. the tool itself */}
        {panel(
          4,
          'justify-center pt-14',
          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] lg:gap-10">
            <div className="pointer-events-auto glass-screen order-2 lg:order-1">
              <InsightConsole active={active && shot === 4} recordingsOnly />
            </div>
            <div className="order-1 lg:order-2 lg:pb-4">
              <h2 className="lake-title text-[clamp(1.75rem,2.75vw,2.65rem)]">
                <span className="block">改价之前，</span>
                <span className="block">先在这里演一遍。</span>
              </h2>
              <p className="lake-lead mt-4">它用蒙特卡洛模拟，在 245 种价格、折扣与营销组合里找方案。工具由我独立开发，源码公开。</p>
              <div className="pointer-events-auto mt-6 flex flex-wrap gap-3">
                <a href={w.links[1].href} target="_blank" rel="noopener noreferrer" className="btn btn-lamp">
                  看源码
                </a>
                <a href={w.links[0].href} className="btn btn-cyan">
                  读完整案例
                </a>
              </div>
              <p className="mt-5 hidden max-w-[30em] text-[0.74rem] leading-[1.7] text-fg/68 sm:block">{w.boundary}</p>
            </div>
          </div>,
        )}

        {/* where we are in the story */}
        <nav aria-label="这一站的五屏" className="lake-steps" data-on={shot > 0} data-no-drag>
          {['问题', '原因', '整本账', '凭什么信', '工具'].map((l, k) => (
            <button key={l} type="button" aria-current={shot === k ? 'step' : undefined} onClick={() => jump(k)}>
              <span>{l}</span>
              <i aria-hidden="true" />
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
