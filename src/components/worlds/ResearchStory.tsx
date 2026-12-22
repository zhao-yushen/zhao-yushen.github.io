import { useEffect, useRef, useState } from 'react';
import type { WorldProps } from './Worlds';
import { STRATA, canyon } from './canyon';
import { Spot, StoryFrame, near, useStory } from './useStory';
import { research } from '../../data/site';
import { sfx } from '../../lib/sfx';

// Research: before any answer the visitor draws their own. Then the comparison group shows what would have happened anyway.
// Every series here is simulated; nothing is an estimate from the papers under review.

/** Same rise after the policy each time, three different truths. Index, five years before to five years after. */
const ACTUAL = [103, 105.4, 108, 110.3, 112.6, 115];
const ROUNDS = [
  { before: [99.2, 100.1, 100.7, 101.6, 102.2, 103], without: [103, 104.7, 106.2, 107.9, 109.4, 111], say: '另外 8 个点，没有政策也会涨。' },
  { before: [91.2, 93.4, 95.9, 98.1, 100.7, 103], without: [103, 105.3, 107.8, 110.4, 112.5, 115], say: '政策之前就在这样涨，后来只是照旧。' },
  { before: [103.2, 102.8, 103.1, 102.9, 103.1, 103], without: [103, 103.1, 102.8, 103.2, 102.9, 103], say: '没有政策，工资会原地不动。' },
];
const X = (i: number) => 0.07 + (i / 10) * 0.8;
const Y = (v: number) => 0.72 - ((v - 90) / 26) * 0.4;
const val = (y: number) => 90 + ((0.72 - y) / 0.4) * 26;

/** Two channels of the river, in picture coordinates: apart around the island, together again downstream. */
const ROUTES = [
  { id: 'Python', at: 0.47, side: 'l', d: [[0.566, 0.489], [0.522, 0.523], [0.486, 0.562], [0.52, 0.62], [0.582, 0.688], [0.65, 0.745], [0.73, 0.797], [0.81, 0.853], [0.885, 0.905]] },
  { id: 'R', at: 0.5, side: 'r', d: [[0.569, 0.491], [0.528, 0.527], [0.503, 0.565], [0.553, 0.605], [0.612, 0.645], [0.675, 0.692], [0.745, 0.735], [0.815, 0.795], [0.866, 0.853], [0.885, 0.905]] },
] as const;

export function ResearchStory({ active }: WorldProps) {
  const s = useStory(active, canyon);
  const [size, setSize] = useState({ w: 1440, h: 900 });
  const [round, setRound] = useState(0);
  const [drawn, setDrawn] = useState<[number, number][]>([]);
  const [shown, setShown] = useState(false);
  const [layer, setLayer] = useState(0);
  const pen = useRef(false);
  const routes = useRef<(SVGPathElement | null)[]>([]);
  const names = useRef<(SVGTextElement | null)[]>([]);
  const r = ROUNDS[round];
  const [labor, energy, cge] = research.topics;

  useEffect(() => {
    const el = s.pin.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [s.pin]);

  // The two routes follow the river, so they are projected again on every frame.
  s.everyFrame.current = (at, W, H) => {
    const o = near(at - 2);
    ROUTES.forEach((route, n) => {
      const el = routes.current[n],
        name = names.current[n];
      if (!el || !name) return;
      el.style.opacity = name.style.opacity = String(o);
      if (o < 0.01) return;
      const p = route.d.map(([x, y]) => canyon.toScreen(x, y, 0.07)).map(([u, v]) => [u * W, v * H]);
      let d = `M${p[0]}`;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[Math.max(0, i - 1)],
          b = p[i],
          c = p[i + 1],
          e = p[Math.min(p.length - 1, i + 2)];
        d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`;
      }
      el.setAttribute('d', d);
      const m = p[n ? 5 : 4];
      name.setAttribute('x', String(m[0] + (n ? 16 : -20)));
      name.setAttribute('y', String(m[1] + (n ? -16 : 22)));
    });
  };

  // Arriving at the last screen, the rock is knocked once so the visitor sees what a knock does.
  const knocked = useRef(false);
  useEffect(() => {
    if (s.shot !== 3 || knocked.current) return;
    const t = setTimeout(() => {
      knocked.current = true;
      setLayer(canyon.knock(0.8, 0.72));
    }, 700);
    return () => clearTimeout(t);
  }, [s.shot]);

  const at = (e: React.PointerEvent): [number, number] => {
    const b = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
  };
  const extend = (x: number, y: number) =>
    setDrawn((old) => {
      const from = old.length ? old : ([[X(5), Y(103)]] as [number, number][]);
      const last = from[from.length - 1][0],
        nx = Math.min(X(10), Math.max(X(5), x)),
        ny = Math.min(0.8, Math.max(0.24, y));
      if (nx <= last) {
        // going back redraws from there
        const keep = from.filter(([px]) => px < nx - 0.002);
        return keep.length ? [...keep, [nx, ny]] : from.slice(0, 1);
      }
      return [...from, [nx, ny]];
    });
  const finish = () => {
    if (!pen.current) return;
    pen.current = false;
    setDrawn((old) => {
      const end = old[old.length - 1];
      if (!end || end[0] < X(5) + 0.06) return [];
      setTimeout(() => (sfx.confirm(), setShown(true)), 260);
      return end[0] < X(10) ? [...old, [X(10), end[1]]] : old;
    });
  };

  const { w, h } = size;
  const line = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(x * w).toFixed(1)} ${(y * h).toFixed(1)}`).join('');
  const before = r.before.map((v, i) => [X(i), Y(v)] as const),
    after = ACTUAL.map((v, i) => [X(5 + i), Y(v)] as const),
    without = r.without.map((v, i) => [X(5 + i), Y(v)] as const);
  const guess = drawn.length > 1 ? val(drawn[drawn.length - 1][1]) - 103 : null,
    truth = r.without[5] - 103,
    effect = Math.round(12 - truth);
  const narrow = w < 700;

  return (
    <StoryFrame s={s} className="st-canyon">
      <div aria-hidden="true" className="st-shade pointer-events-none absolute inset-0" />

      {/* 1. draw first */}
      <section {...s.panel(0)} className="absolute inset-0">
        <svg
          className="draw absolute inset-0 h-full w-full"
          viewBox={`0 0 ${w} ${h}`}
          data-no-drag
          role="img"
          aria-label="模拟的工资指数：政策实施后五年从 103 涨到 115"
          onPointerDown={(e) => {
            const [x, y] = at(e);
            if (shown || x < X(5) - 0.04 || y < 0.2 || y > 0.84) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pen.current = true;
            setDrawn([]);
            extend(x, y);
          }}
          onPointerMove={(e) => pen.current && extend(...at(e))}
          onPointerUp={finish}
          onPointerCancel={finish}
        >
          <line className="draw-day" x1={X(5) * w} x2={X(5) * w} y1={0.27 * h} y2={(narrow ? 0.735 : 0.79) * h} />
          <text className="draw-label" x={X(5) * w} y={(narrow ? 0.76 : 0.82) * h} textAnchor="middle">
            政策实施
          </text>
          {shown && <path className="draw-gap" d={`${line(after)}${line([...without].reverse()).replace('M', 'L')}Z`} />}
          <path className="draw-actual" d={line([...before, ...after.slice(1)])} />
          {drawn.length > 1 && <path className="draw-guess" d={line(drawn)} />}
          {shown && <path className="draw-without" pathLength={1} d={line(without)} />}
          {!drawn.length && !shown && <path className="draw-hint" d={`M${X(5) * w} ${Y(103) * h}q${0.12 * w} ${-0.005 * h} ${0.2 * w} ${0.03 * h}`} />}
          <circle className={`draw-start ${shown ? '' : 'is-live'}`} cx={X(5) * w} cy={Y(103) * h} r={9} />
          <text className="draw-end" x={X(10) * w + 12} y={Y(115) * h + 6}>
            +12
          </text>
          {!narrow && (
            <text className="draw-label" x={X(10) * w + 12} y={Y(115) * h + 28}>
              实际
            </text>
          )}
          {shown && (
            <>
              {truth < 11 && (
                <text className="draw-end is-without" x={X(10) * w + 12} y={Y(r.without[5]) * h + 6}>
                  {truth > 0.5 ? `+${Math.round(truth)}` : '0'}
                </text>
              )}
              {!narrow && (
                <text className="draw-label" x={X(10) * w + 12} y={(truth < 11 ? Y(r.without[5]) : Y(115) + 0.05) * h + 28}>
                  没有政策
                </text>
              )}
            </>
          )}
        </svg>
        <div className="shell pointer-events-none relative mx-auto pt-[12svh] lg:pt-[13.5svh]">
          <h2 tabIndex={-1} className="st-title text-[clamp(1.46rem,min(3.2vw,5.4svh),3.05rem)] outline-none">
            {shown ? `涨的12个点里，${effect === 12 ? '全部' : effect ? `只有${effect}个` : '没有一个'}归政策。` : (
              <>
                政策之后，工资涨了12个点。<span className="block sm:inline">是政策的功劳吗？</span>
              </>
            )}
          </h2>
          <p className="st-lead mt-3 max-w-[36em]">
            {shown ? (
              <>
                {r.say}
                {guess !== null && `你画的是${Math.abs(guess) < 0.5 ? '不涨也不跌' : `${guess > 0 ? '涨' : '跌'} ${Math.abs(guess).toFixed(0)} 个点`}，对照组${truth > 0.5 ? `涨了 ${truth.toFixed(0)} 个点` : '没有动'}。`}
              </>
            ) : (
              '先别急着看答案。按住亮点往右画：要是没有这项政策，工资会怎么走？'
            )}
          </p>
        </div>
        <div className="shell pointer-events-none absolute inset-x-0 bottom-[12.5svh] mx-auto flex flex-wrap items-center gap-x-5 gap-y-3" data-no-drag>
          {shown ? (
            <button
              type="button"
              className="btn st-btn pointer-events-auto"
              onClick={() => {
                sfx.tick();
                setShown(false);
                setDrawn([]);
                setRound((round + 1) % ROUNDS.length);
              }}
            >
              换一个地区再猜
            </button>
          ) : (
            <button type="button" className="btn st-btn pointer-events-auto" onClick={() => (sfx.tick(), setShown(true))}>
              不猜了，直接看
            </button>
          )}
          <p className="text-[0.8rem] text-white/85">{shown ? '同样涨 12 个点，三个地区的答案都不一样。模拟数据。' : '工资指数，模拟数据，不是论文结果。'}</p>
        </div>
      </section>

      {/* 2. technology and work */}
      <section {...s.panel(1)} className="shell pointer-events-none absolute inset-0 mx-auto flex flex-col justify-center">
        <Topic t={labor} note="夕阳只照到一部分岩壁，新技术也只先碰到一部分职业。我比较的，就是照到和没照到的两边。" />
      </section>

      <Spot s={s} id="lit" where={() => [0.84, 0.3, 0.05]} show={() => (canyon.narrow ? 0 : near(canyon.at - 1))} side="c" className="wall-note wall-note--lit">
        先照到的：新技术碰得到的职业
      </Spot>
      <Spot s={s} id="dim" where={() => [0.8, 0.6, 0.08]} show={() => (canyon.narrow ? 0 : near(canyon.at - 1))} side="c" className="wall-note">
        还在影子里：没碰到的职业
      </Spot>

      {/* 3. policy and firms */}
      <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${s.flat ? 'hidden' : ''}`}>
        {ROUTES.map((x, n) => (
          <g key={x.id}>
            <path
              ref={(el) => {
                routes.current[n] = el;
              }}
              pathLength={1}
              className={`route route--${n} ${s.shot === 2 ? 'is-on' : ''}`}
            />
            <text
              ref={(el) => {
                names.current[n] = el;
              }}
              textAnchor={n ? 'start' : 'end'}
              className="route-name"
            >
              {x.id}
            </text>
          </g>
        ))}
      </svg>
      <section {...s.panel(2)} className="shell pointer-events-none absolute inset-0 mx-auto flex flex-col justify-start pt-[11svh] lg:justify-end lg:pb-[11svh] lg:pt-0">
        <Topic t={energy} note="同一份冻结的数据，用 Python 和 R 各写一遍，中途互不参看。两条水道最后要汇到一处，结论才往下写。" />
      </section>

      {/* 4. the economy as rock */}
      <button
        type="button"
        aria-label="敲一下岩壁"
        tabIndex={s.shot === 3 ? 0 : -1}
        className={`absolute inset-y-0 right-0 w-full lg:w-[58%] ${s.shot === 3 ? 'cursor-pointer' : 'pointer-events-none'}`}
        onClick={(e) => {
          knocked.current = true;
          const b = s.pin.current!.getBoundingClientRect(),
            key = e.detail === 0;
          const n = canyon.knock(key ? 0.8 : (e.clientX - b.left) / b.width, key ? 0.6 : (e.clientY - b.top) / b.height);
          setLayer(n);
          sfx.knock(n / 42);
        }}
      />
      <section {...s.panel(3)} className="shell pointer-events-none absolute inset-0 mx-auto flex flex-col justify-center">
        <Topic
          t={cge}
          note={
            s.flat
              ? '动其中一个部门的税率，其余的迟早都会收到消息。'
              : `把 ${STRATA} 个部门想成 ${STRATA} 层岩石。敲一下岩壁，震动会一层层传开${layer ? `，刚才那一下落在第 ${layer} 层` : ''}。动一个部门的税率，也是这样。`
          }
        />
        <div className="mt-7 flex max-w-[34rem] flex-wrap items-center gap-x-6 gap-y-3">
          <a href="/research.html" className="btn st-btn pointer-events-auto">
            打开研究专页
          </a>
          <p className="max-w-[20em] text-[0.84rem] leading-[1.7] text-white/85">{research.status}</p>
        </div>
      </section>
    </StoryFrame>
  );
}

function Topic({ t, note }: { t: (typeof research.topics)[number]; note: string }) {
  return (
    <div className="max-w-[31rem]">
      <h2 className="st-title text-[clamp(1.8rem,min(3.2vw,5.4svh),3.05rem)]">
        {t.question.split('，').map((part, i, all) => (
          <span key={part} className="block">
            {part}
            {i < all.length - 1 ? '，' : ''}
          </span>
        ))}
      </h2>
      <p className="st-lead mt-5">{note}</p>
      <p className="mt-4 text-[0.92rem] leading-[1.85] text-white/85">用到的方法和数据：{t.methods.join('、')}。</p>
    </div>
  );
}
