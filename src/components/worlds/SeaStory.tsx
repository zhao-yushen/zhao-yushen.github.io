import { useEffect, useRef, useState } from 'react';
import type { WorldProps } from './Worlds';
import { GATE, PRODUCT, REEFS, ocean } from './ocean';
import { Spot, StoryFrame, near, useStory } from './useStory';
import { works } from '../../data/site';
import { sfx } from '../../lib/sfx';

// SEA Scout: aim the lamp, find the costs under the water. All figures come from the tool's synthetic demo report.

const y2 = (n: number) => `${n < 0 ? '−' : ''}¥${Math.abs(n).toFixed(2)}`;
const START = PRODUCT.gross - PRODUCT.goods - PRODUCT.freight;

const CANDIDATES = [
  { name: '可折叠旅行收纳袋', place: '马来西亚', score: 67.15, unit: 11.92, verdict: '放行小测', ok: 2, why: '每件赚 ¥11.92，压力情景全部通过。首批只放 20 件，预算 ¥1,455。' },
  { name: '宠物车载防污垫', place: '马来西亚', score: 66.85, unit: 13.76, verdict: '放行小测', ok: 2, why: '每件赚 ¥13.76，七种压力情景过了六种。同样只放 20 件。' },
  { name: '鞋袋旅行收纳套装', place: '越南', score: 69.98, unit: -0.31, verdict: '拦下', ok: 1, why: '得分最高，但每件亏 ¥0.31，退货率只是估计值，预算也不够起订量 80 件。' },
  { name: '衣柜分隔板', place: '泰国', score: 62.22, unit: -15.3, verdict: '拦下', ok: 1, why: '每件亏 ¥15.30，近 30 天销量的证据也过期了。' },
  { name: '桌面理线夹套装', place: '菲律宾', score: 61.08, unit: -5.09, verdict: '淘汰', ok: 0, why: '每件亏 ¥5.09。卖得越多，亏得越多。' },
];

/** A crate on its way: carried by the hand, flying to the arch, through it, turned back, or simply missed. */
type Flight = { i: number; how: 'held' | 'aimed' | 'through' | 'back' | 'loose'; x: number; y: number; vx: number; vy: number; t: number; dur: number; from: [number, number]; bend: [number, number]; turn: number; size: number };

export function SeaStory({ active }: WorldProps) {
  const w = works.find((x) => x.id === 'sea')!;
  const s = useStory(active, ocean, (d) => `scale(${(1 + d * -0.09).toFixed(4)})`);
  const [found, setFound] = useState<number[]>([]);
  const [who, setWho] = useState(2);
  // the visitor has just seen the first-ranked product fail; the other four still have to be sent to the arch
  const [judged, setJudged] = useState<number[]>([2]);
  const [carried, setCarried] = useState(-1);
  const [missed, setMissed] = useState(false);
  const crate = useRef<HTMLDivElement>(null),
    fly = useRef<Flight | null>(null),
    grip = useRef<{ i: number; x0: number; y0: number; path: [number, number, number][]; moved: boolean } | null>(null),
    clock = useRef(0);
  const [held, setHeld] = useState(0);
  const dwell = useRef({ i: -1, t: 0 });
  const holding = useRef(0);

  const discover = (i: number) => {
    if (ocean.known.has(i)) return;
    ocean.known.add(i);
    sfx.tick();
    setFound([...ocean.known]);
  };
  const judge = (i: number) => {
    setJudged((l) => (l.includes(i) ? l : [...l, i]));
    setWho(i);
    setMissed(false);
  };
  const gateAt = (W: number, H: number): [number, number] => {
    const [u, v] = ocean.toScreen(GATE.x, GATE.y, 0);
    return [u * W, v * H];
  };
  /** Send crate `i` from a place on the screen; without a throw it is simply carried there. */
  const launch = (i: number, x: number, y: number, vx = 0, vy = 0) => {
    const b = s.pin.current!.getBoundingClientRect(),
      [gx, gy] = gateAt(b.width, b.height),
      dx = gx - x,
      dy = gy - y,
      far = Math.hypot(dx, dy),
      speed = Math.hypot(vx, vy);
    const thrown = speed > 260,
      aimed = !speed || far < b.height * 0.13 || (thrown && (vx * dx + vy * dy) / (speed * far) > 0.8);
    const lift: [number, number] = speed ? [x + vx * 0.24, y + vy * 0.24 - far * 0.12] : [x + dx * 0.45, y + dy * 0.45 - far * 0.42];
    fly.current = { i, how: aimed ? 'aimed' : 'loose', x, y, vx, vy, t: 0, dur: Math.min(0.95, Math.max(0.42, far / Math.max(speed, 900))), from: [x, y], bend: lift, turn: 0, size: 1 };
    setCarried(i);
    sfx.sweep(0.55, 0.22);
  };
  const steer = (dt: number, W: number, H: number) => {
    const f = fly.current,
      el = crate.current;
    if (!f || !el) return;
    f.t += dt;
    const [gx, gy] = gateAt(W, H),
      sea = ocean.toScreen(GATE.x, GATE.water, 0)[1] * H;
    let fade = 1;
    if (f.how === 'aimed') {
      const k = Math.min(1, f.t / f.dur),
        a = (1 - k) * (1 - k),
        m = 2 * k * (1 - k);
      f.x = a * f.from[0] + m * f.bend[0] + k * k * gx;
      f.y = a * f.from[1] + m * f.bend[1] + k * k * gy;
      f.size = 1 - 0.6 * k;
      f.turn += dt * 220;
      if (k >= 1) {
        const ok = CANDIDATES[f.i].ok === 2;
        ocean.answer(ok);
        judge(f.i);
        if (ok) sfx.confirm();
        else sfx.thud();
        Object.assign(f, ok ? { how: 'through', t: 0 } : { how: 'back', t: 0, vx: -W * 0.17, vy: -H * 0.34 });
      }
    } else if (f.how === 'through') {
      // on and away over the water behind the arch
      const k = Math.min(1, f.t / 0.75);
      f.x = gx + W * 0.012 * k;
      f.y = gy + H * 0.045 * k * k;
      f.size = 0.4 - 0.32 * k;
      f.turn += dt * 60;
      fade = 1 - k * k;
      if (k >= 1) return land();
    } else if (f.how === 'back' || f.how === 'loose') {
      f.vy += H * (f.how === 'back' ? 1.7 : 2.1) * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.turn += dt * (f.vx > 0 ? 260 : -260);
      const floor = f.how === 'back' ? sea : Math.max(sea, Math.min(H * 0.86, f.from[1]));
      if (f.vy > 0 && f.y >= floor) {
        ocean.drop(f.x / W, floor / H);
        sfx.sweep(0.1, 0.4);
        if (f.how === 'loose') setMissed(true);
        return land();
      }
      if (f.x > W + 80 || f.x < -80) return land();
    }
    el.style.opacity = String(fade);
    el.style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${f.how === 'held' ? Math.max(-16, Math.min(16, f.vx * 0.02)).toFixed(1) : f.turn.toFixed(1)}deg) scale(${f.size.toFixed(3)})`;
  };
  const land = () => {
    fly.current = null;
    if (crate.current) crate.current.style.opacity = '0';
    setCarried(-1);
  };

  const take = (e: React.PointerEvent, i: number) => {
    if (e.button || fly.current) return;
    grip.current = { i, x0: e.clientX, y0: e.clientY, path: [[e.clientX, e.clientY, performance.now()]], moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const carry = (e: React.PointerEvent) => {
    const g = grip.current;
    if (!g) return;
    const b = s.pin.current!.getBoundingClientRect(),
      x = e.clientX - b.left,
      y = e.clientY - b.top;
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 8) return;
      g.moved = true;
      sfx.tick();
      setCarried(g.i);
      setWho(g.i);
      setMissed(false);
      fly.current = { i: g.i, how: 'held', x, y, vx: 0, vy: 0, t: 0, dur: 1, from: [x, y], bend: [x, y], turn: 0, size: 1 };
    }
    g.path.push([e.clientX, e.clientY, performance.now()]);
    while (g.path.length > 2 && g.path[g.path.length - 1][2] - g.path[0][2] > 90) g.path.shift();
    const f = fly.current;
    if (f?.how === 'held') Object.assign(f, { x, y, vx: throwOf(g.path)[0] });
  };
  const throwOf = (p: [number, number, number][]): [number, number] => {
    const a = p[0],
      z = p[p.length - 1],
      dt = Math.max(0.012, (z[2] - a[2]) / 1000);
    return [(z[0] - a[0]) / dt, (z[1] - a[1]) / dt];
  };
  const letGo = () => {
    const g = grip.current,
      f = fly.current;
    if (!g?.moved || f?.how !== 'held') return;
    const still = performance.now() - g.path[g.path.length - 1][2] > 90,
      [vx, vy] = still ? [0, 0] : throwOf(g.path);
    launch(g.i, f.x, f.y, vx || 0.01, vy || 0.01);
  };
  const send = (i: number, el: HTMLElement) => {
    const was = grip.current;
    grip.current = null;
    if (was?.moved || fly.current) return; // this click only ends a throw
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || s.flat) return sfx.tick(), judge(i);
    const b = s.pin.current!.getBoundingClientRect(),
      r = el.getBoundingClientRect();
    launch(i, r.left - b.left + r.width * 0.5, r.top - b.top + r.height / 2);
  };

  s.everyFrame.current = (at, W, H) => {
    const t = performance.now();
    steer(Math.min(0.05, (t - clock.current) / 1000), W, H);
    clock.current = t;
    if (at > 0.4 || !ocean.steered) return;
    const i = ocean.hit(),
      d = dwell.current,
      now = performance.now();
    if (i !== d.i) dwell.current = { i, t: now };
    else if (i >= 0 && now - d.t > 260) discover(i);
  };
  useEffect(() => {
    if (!s.flat) return;
    REEFS.forEach((_, i) => discover(i));
    setJudged(CANDIDATES.map((_, i) => i));
  }, [s.flat]);

  const left = START - found.reduce((a, i) => a + REEFS[i].yuan, 0),
    done = found.length === REEFS.length;

  // Money only moves while a person keeps the button pressed.
  const press = () => {
    if (held >= 1) return;
    cancelAnimationFrame(holding.current);
    const t0 = performance.now() - held * 1400;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setHeld(k);
      if (k < 1) holding.current = requestAnimationFrame(tick);
      else sfx.confirm();
    };
    holding.current = requestAnimationFrame(tick);
  };
  const release = () => {
    cancelAnimationFrame(holding.current);
    setHeld((k) => (k >= 1 ? 1 : 0));
  };
  useEffect(() => () => cancelAnimationFrame(holding.current), []);

  const c = CANDIDATES[who];

  return (
    <StoryFrame s={s} className="st-ocean">
      <div aria-hidden="true" className="st-shade pointer-events-none absolute inset-0" />

      {/* the sea itself listens to the pointer */}
      <div
        className={`absolute inset-x-0 bottom-0 top-[30%] touch-pan-y ${s.shot === 0 ? '' : 'pointer-events-none'}`}
        data-no-drag
        onPointerMove={(e) => aim(e)}
        onPointerDown={(e) => aim(e)}
      />
      {REEFS.map((r, i) => (
        <Spot key={r.id} s={s} id={r.id} side="c" where={() => [ocean.place(i)[0], ocean.place(i)[1] - 0.04, 0.1]} show={() => near(ocean.at) * ocean.found[i]} className="reef">
          <span className="t-num">−¥{r.yuan.toFixed(2)}</span>
          <span>{r.label}</span>
        </Spot>
      ))}

      <section {...s.panel(0)} className="shell pointer-events-none absolute inset-0 mx-auto">
        <div className="absolute left-[inherit] top-[12svh] flex flex-row-reverse items-start gap-5 lg:top-[13svh] lg:gap-7">
          <h2 tabIndex={-1} className="st-title st-vertical text-[clamp(1.75rem,min(3.05vw,4.7svh),2.9rem)] outline-none">
            <span>得分第一的商品</span>
            <span>为何没有放行？</span>
          </h2>
          <p className="st-vertical st-vertical--small">
            <span className="t-display">SEA Scout</span>
            <span>离线选品决策工具</span>
          </p>
        </div>
        <div className="absolute inset-x-0 bottom-[12svh] flex flex-wrap items-end justify-between gap-x-10 gap-y-3 px-[inherit]">
          <div>
            <p className="text-[0.92rem] text-white/90">
              {PRODUCT.name}，卖 {y2(PRODUCT.gross)}。{done ? '五处暗礁都照出来了，每件实际' : '扣掉进货和运费，看起来每件还赚'}
            </p>
            <p className={`t-num mt-1 text-[clamp(3rem,6.4vw,6rem)] ${left < 0 ? 'text-[#ff9f86]' : 'text-[#f7e3b4]'}`} aria-live="polite">
              {y2(left)}
            </p>
          </div>
          <div className="max-w-[23rem] pb-2 lg:text-right" data-no-drag>
            <p className="st-lead text-balance">{done ? '每件亏三毛一，卖得越多亏得越多，所以工具拦下了它。' : `移动灯光，水面下还有 ${REEFS.length - found.length} 处没算进去的成本。`}</p>
            {!done && (
              <button type="button" className="btn st-btn pointer-events-auto mt-3" onClick={() => REEFS.forEach((_, i) => discover(i))}>
                全部照亮
              </button>
            )}
          </div>
        </div>
      </section>

      <section {...s.panel(1)} className="shell pointer-events-none absolute inset-0 mx-auto flex flex-col justify-center">
        <h2 className="st-title text-[clamp(1.8rem,min(3.2vw,5.4svh),3.05rem)]">
          <span className="block">五件候选品，</span>
          <span className="block">只有两件过得了石门。</span>
        </h2>
        {!s.flat && <p className="st-lead mt-4 max-w-[33rem]">{judged.length < CANDIDATES.length ? `猜猜是哪两件？抓起一件，朝${ocean.narrow ? '' : '右边的'}石门扔过去。` : '五件都审完了。放行的两件也只能小批试卖。'}</p>}
        <ul className="cands pointer-events-auto mt-4 w-full lg:max-w-[35rem]" data-no-drag>
          {CANDIDATES.map((x, i) => {
            const seen = judged.includes(i);
            return (
              <li key={x.name}>
                <button
                  type="button"
                  aria-current={who === i ? 'true' : undefined}
                  className={`cand ${seen ? `cand--${x.ok}` : 'cand--new'} ${carried === i ? 'is-away' : ''}`}
                  onPointerDown={(e) => take(e, i)}
                  onPointerMove={carry}
                  onPointerUp={letGo}
                  onPointerCancel={() => fly.current?.how === 'held' && land()}
                  onClick={(e) => send(i, e.currentTarget)}
                >
                  <i aria-hidden="true" />
                  <span className="cand-name">{x.name}</span>
                  <span className="t-num">{seen ? y2(x.unit) : `${x.score} 分`}</span>
                  <span className="cand-verdict">{seen ? x.verdict : '待审'}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="st-lead mt-4 min-h-[5.6em] max-w-[33rem] lg:min-h-[3.8em]" aria-live="polite">
          {missed ? '没进石门，掉进海里了。再抓一次，朝洞口扔。' : judged.includes(who) ? `${c.name}，${c.place}。${c.why}` : `${c.name}，${c.place}，综合得分 ${c.score}。能不能放行，扔过去才知道。`}
        </p>
        {!s.flat && judged.length < CANDIDATES.length && (
          <button type="button" className="cand-all pointer-events-auto self-start" data-no-drag onClick={() => (sfx.tick(), setMissed(false), setJudged(CANDIDATES.map((_, i) => i)))}>
            不扔了，直接看结果
          </button>
        )}
      </section>

      <div ref={crate} aria-hidden="true" className="crate" style={{ opacity: 0 }}>
        <svg viewBox="0 0 100 100">
          <path d="M50 6 92 26 50 47 8 26Z" fill="#e2c188" />
          <path d="M8 26 50 47V95L8 73Z" fill="#6d5a48" />
          <path d="M92 26 50 47V95L92 73Z" fill="#3d3a44" />
          <path d="M29 16 71 37V52L63 48V41L21 20Z" fill="#f7e6bd" />
          <path d="M8 26 50 47 92 26M50 47V95" fill="none" stroke="#fff3d2" strokeOpacity=".55" strokeWidth="1.4" />
          <path d="M15 55 33 64M15 61 27 67" stroke="#f3dca6" strokeOpacity=".7" strokeWidth="2.2" />
        </svg>
      </div>

      <section {...s.panel(2)} className="shell pointer-events-none absolute inset-0 mx-auto flex flex-col justify-center">
        <div className="max-w-[31rem]">
          <h2 className="st-title text-[clamp(1.8rem,min(3.2vw,5.4svh),3.05rem)]">
            <span className="block">最后一步，</span>
            <span className="block">必须由人按下去。</span>
          </h2>
          <p className="st-lead mt-5">工具负责算账、查证据、留快照。钱要不要花出去，它不替人决定。你来放行这 20 个收纳袋试试。</p>
          <div className="pointer-events-auto mt-6" data-no-drag>
            <button
              type="button"
              className={`hold ${held >= 1 ? 'is-done' : ''}`}
              style={{ ['--k' as string]: held }}
              onPointerDown={press}
              onPointerUp={release}
              onPointerLeave={release}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && (e.preventDefault(), press())}
              onKeyUp={release}
              onContextMenu={(e) => e.preventDefault()}
            >
              <span>{held >= 1 ? '已放行 20 件' : '按住放行'}</span>
            </button>
            <p className="mt-3 text-[0.9rem] text-white/90" aria-live="polite">
              {held >= 1 ? '预算上限 ¥1,455.20，亏到 ¥1,268.60 就停，下一批要重新审。' : '松手就算没批。'}
            </p>
          </div>
          <div className="pointer-events-auto mt-9 flex flex-wrap gap-3">
            <a href={w.links[1].href} target="_blank" rel="noopener noreferrer" className="btn st-btn">
              看源码
            </a>
            <a href={w.links[0].href} className="btn btn-glass">
              读完整案例和演示报告
            </a>
          </div>
          <p className="mt-5 max-w-[30em] text-[0.8rem] leading-[1.7] text-white/80">{w.boundary}</p>
        </div>
      </section>
    </StoryFrame>
  );

  function aim(e: React.PointerEvent) {
    const b = s.pin.current!.getBoundingClientRect();
    ocean.point((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  }
}
