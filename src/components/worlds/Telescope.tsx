import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { mix, scene } from './story';
import { sfx } from '../../lib/sfx';

// The telescope on the terrace works: drag to turn it, scroll to focus, and go to whatever it shows.
// The five views lie in the same order as the stations themselves.

const STOPS = [
  { id: 'research', view: 'canyon', place: '峡谷', name: '研究', ask: '工资涨了，是政策的功劳吗？', focus: 0.64, at: 0.6 },
  { id: 'industry', view: 'dunes', place: '风沙荒原', name: '钨、钼产业链', ask: '钨出自中国，高端刀片为什么还要靠进口？', focus: 0.3, at: 0.66 },
  { id: 'peertrace', view: 'valley', place: '晨光山谷', name: 'PeerTrace', ask: '年报里的这三个数，你敢直接用吗？', focus: 0.72, at: 0.56 },
  { id: 'insightflow', view: 'glacier', place: '冰川湖', name: 'InsightFlow', ask: '收入涨了，利润为什么掉了？', focus: 0.38, at: 0.52 },
  { id: 'sea', view: 'ocean', place: '月夜群岛', name: 'SEA Scout', ask: '得分第一的商品，为何没有放行？', focus: 0.58, at: 0.66 },
];
const LAST = STOPS.length - 1;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Screen position of the telescope in the photograph (same framing as the stage: focus 0.76 / 0.5, no zoom). */
function onTerrace() {
  const image = 2560 / 1441,
    aspect = innerWidth / innerHeight;
  let sx = aspect > image ? 1 : aspect / image,
    sy = aspect > image ? image / aspect : 1;
  // without WebGL the photograph is a plain picture that covers the page
  if (!scene.drawn) return [((0.699 - (1 - sx) * 0.76) / sx) * innerWidth, ((0.452 - (1 - sy) * 0.5) / sy) * innerHeight] as const;
  sx *= 0.94;
  sy *= 0.94;
  // the same movement the stage applies to a point at this depth
  const d = 0.533, // from studio-parallax
    k = 1 + scene.push * (0.1 + 0.52 * d),
    x = 0.76 + (0.699 - scene.mx * (d - 0.25) * 0.022 - 0.76) * k,
    y = 0.5 + (0.452 - scene.my * (d - 0.25) * 0.022 - 0.5) * k;
  const cx = clamp(0.76, sx / 2, 1 - sx / 2);
  return [((x - cx) / sx + 0.5) * innerWidth, ((y - 0.5) / sy + 0.5) * innerHeight] as const;
}

/** On a phone the words lie over the telescope itself, so there it is opened by a button among the others. */
export const TelescopeButton = ({ className = '' }: { className?: string }) => (
  <button type="button" className={className} onClick={() => dispatchEvent(new Event('telescope'))}>
    用望远镜看看
  </button>
);

export function Telescope({ go, active }: { go: (id: string) => void; active: boolean }) {
  const [open, setOpen] = useState<readonly [number, number] | null>(null);
  const spot = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const look = () => {
      const el = document.activeElement as HTMLElement,
        b = el?.tagName === 'BUTTON' ? el.getBoundingClientRect() : null;
      opener.current = el;
      sfx.portal();
      setOpen(b && !el.classList.contains('scope-spot') ? [b.x + b.width / 2, b.y + b.height / 2] : onTerrace());
    };
    addEventListener('telescope', look);
    return () => removeEventListener('telescope', look);
  }, []);
  // the ring stays on the telescope while the picture moves with the pointer
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const follow = () => {
      const [x, y] = onTerrace();
      if (spot.current) spot.current.style.transform = `translate3d(${(x - 22).toFixed(1)}px, ${(y - 22).toFixed(1)}px, 0)`;
      raf = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [active]);
  const close = useCallback((to?: string) => {
    setOpen(null);
    if (to) go(to);
    else opener.current?.focus({ preventScroll: true });
  }, [go]);

  return (
    <>
      <button ref={spot} type="button" className="scope-spot" onClick={() => dispatchEvent(new Event('telescope'))}>
        <i aria-hidden="true" />
        <span>用望远镜看看</span>
      </button>
      {open && createPortal(<Eyepiece from={open} close={close} />, document.body)}
    </>
  );
}

function Eyepiece({ from, close }: { from: readonly [number, number]; close: (to?: string) => void }) {
  const box = useRef<HTMLDivElement>(null),
    lens = useRef<HTMLDivElement>(null),
    strip = useRef<HTMLDivElement>(null),
    ring = useRef<SVGSVGElement>(null),
    dial = useRef<HTMLInputElement>(null);
  // turn: which way it points, in stations; focus: how far the ring is turned
  const s = useRef({ turn: 2, v: 0, to: null as number | null, focus: 0.2, idle: 0, grip: null as null | { x: number; turn: number; t: number }, helped: false });
  const [near, setNear] = useState(2);
  const [sharp, setSharp] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const face = useCallback((k: number) => {
    s.current.to = clamp(k, 0, LAST);
    s.current.v = 0;
    s.current.idle = 0;
  }, []);
  const focusBy = useCallback((d: number) => {
    s.current.focus = clamp(s.current.focus + d, 0, 1);
    s.current.idle = 0;
  }, []);
  const travel = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    sfx.confirm();
    setTimeout(() => close(STOPS[Math.round(s.current.turn)].id), still() ? 0 : 420);
  }, [close, leaving]);

  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    const calm = still();
    let raf = 0,
      last = performance.now(),
      wasNear = -1,
      wasSharp = false;
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000),
        c = s.current;
      last = t;
      c.idle += dt;
      if (!c.grip) {
        if (c.to !== null) {
          c.turn = calm ? c.to : mix(c.turn, c.to, 1 - Math.exp(-dt * 5));
          if (Math.abs(c.turn - c.to) < 0.002) (c.turn = c.to), (c.to = null);
        } else {
          // it keeps turning for a moment, then settles on the nearest view
          c.turn = clamp(c.turn + c.v * dt, -0.18, LAST + 0.18);
          c.v *= Math.exp(-dt * 3.2);
          if (Math.abs(c.v) < 0.5) c.turn = mix(c.turn, clamp(Math.round(c.turn), 0, LAST), 1 - Math.exp(-dt * 6));
        }
      }
      const k = clamp(Math.round(c.turn), 0, LAST),
        f = clamp(c.turn, 0, LAST),
        i = Math.min(LAST - 1, Math.floor(f)),
        right = mix(STOPS[i].focus, STOPS[i + 1].focus, f - i);
      // nobody should get stuck on a blurred view
      if (c.idle > 3.6) c.focus = calm ? right : mix(c.focus, right, 1 - Math.exp(-dt * 2.4));
      const off = Math.max(0, Math.abs(c.focus - right) - 0.022),
        clear = off < 0.006 && Math.abs(c.turn - k) < 0.12;
      if (!lens.current) return; // closed between two frames
      const D = lens.current.clientWidth;
      strip.current!.style.transform = `translate3d(${(-c.turn * 1.5 * D).toFixed(1)}px, 0, 0)`;
      lens.current.style.filter = off > 0.003 ? `blur(${Math.min(22, off * 62).toFixed(1)}px)` : 'none';
      ring.current!.style.transform = `rotate(${(c.focus * 300).toFixed(2)}deg)`;
      if (dial.current && document.activeElement !== dial.current) dial.current.value = String(Math.round(c.focus * 100));
      if (k !== wasNear) setNear((wasNear = k));
      if (clear !== wasSharp) {
        setSharp((wasSharp = clear));
        if (clear) sfx.tick();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      focusBy((Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 0.012 : 0.00042));
    };
    const el = box.current!;
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('wheel', wheel);
    };
  }, [focusBy]);

  const grab = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(s.current, { grip: { x: e.clientX, turn: s.current.turn, t: performance.now() }, to: null, v: 0, idle: 0 });
  };
  const turn = (e: React.PointerEvent) => {
    const c = s.current;
    if (!c.grip) return;
    const next = clamp(c.grip.turn - (e.clientX - c.grip.x) / (lens.current!.clientWidth * 1.15), -0.18, LAST + 0.18),
      now = performance.now();
    c.v = mix(c.v, (next - c.turn) / Math.max(0.004, (now - c.grip.t) / 1000), 0.4);
    c.turn = next;
    c.grip = { x: e.clientX, turn: next, t: now };
    c.idle = 0;
  };
  const drop = () => {
    const c = s.current;
    if (c.grip && performance.now() - c.grip.t > 90) c.v = 0; // held still before letting go
    c.v = clamp(c.v, -5, 5);
    c.grip = null;
  };
  const keys = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.key === 'Escape') return e.preventDefault(), close();
    if (e.key === 'Tab') {
      const all = [...box.current!.querySelectorAll<HTMLElement>('button, input')].filter((x) => x.offsetParent && !(x as HTMLButtonElement).disabled);
      const edge = e.shiftKey ? all[0] : all[all.length - 1];
      if (document.activeElement === edge || document.activeElement === box.current) {
        e.preventDefault();
        (e.shiftKey ? all[all.length - 1] : all[0])?.focus();
      }
      return;
    }
    if (t.tagName === 'INPUT') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') return e.preventDefault(), face(Math.round(s.current.to ?? s.current.turn) + (e.key === 'ArrowRight' ? 1 : -1));
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') return e.preventDefault(), focusBy(e.key === 'ArrowUp' ? 0.025 : -0.025);
    if (e.key === 'Enter' && t.tagName !== 'BUTTON') return e.preventDefault(), travel();
  };

  const v = STOPS[near];
  return (
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label="望远镜：转动方向找作品，调焦看清楚"
      tabIndex={-1}
      className={`scope no-print ${leaving ? 'is-leaving' : ''}`}
      style={{ ['--ox' as string]: `${from[0] - innerWidth / 2}px`, ['--oy' as string]: `${from[1] - innerHeight * 0.43}px` }}
      onPointerDown={grab}
      onPointerMove={turn}
      onPointerUp={drop}
      onPointerCancel={drop}
      onKeyDown={keys}
    >
      <div className="scope-tube">
        <div className="scope-glass">
          <div ref={lens} className="scope-lens">
            <div ref={strip} className="scope-strip" aria-hidden="true">
              {STOPS.map((x, i) => (
                <img key={x.id} src={`/media/scene/${x.view}.webp`} alt="" draggable={false} style={{ left: `${i * 150 + 50 - x.at * 177.7}%` }} />
              ))}
            </div>
          </div>
          <i aria-hidden="true" className="scope-cross" />
        </div>
        <svg ref={ring} aria-hidden="true" viewBox="0 0 400 400" className="scope-ring">
          <circle cx="200" cy="200" r="191" pathLength={720} />
        </svg>
      </div>

      <div className="scope-words">
        <p aria-live="polite">
          <span>
            {v.name}，{v.place}
          </span>
          <strong className={sharp ? 'is-sharp' : ''}>{sharp ? v.ask : '还没对上焦'}</strong>
        </p>
        <button type="button" className="btn btn-lamp" onClick={travel}>
          去{v.place}
        </button>
      </div>
      <label className="scope-dial">
        <span>对焦</span>
        <input ref={dial} type="range" min={0} max={100} defaultValue={20} onChange={(e) => focusBy(Number(e.target.value) / 100 - s.current.focus)} />
      </label>
      <nav aria-label="望远镜能看到的地方" className="scope-stops">
        {STOPS.map((x, i) => (
          <button key={x.id} type="button" aria-current={near === i ? 'true' : undefined} onClick={() => (sfx.tick(), face(i))}>
            {x.name}
          </button>
        ))}
      </nav>
      <p className="scope-help" aria-hidden="true">
        拖动转向，滚轮对焦，回车过去
      </p>
      <button type="button" className="scope-close" onClick={() => close()}>
        收起望远镜
      </button>
    </div>
  );
}
