import { useId, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { sfx } from '../../lib/sfx';

type Slide = { src: string; title: string; deck: string };

const FILTERS = ['全部精选', '钨产业链', '钼产业链'] as const;

// 3D coverflow suspended over the desert horizon with deck filters, optical dark bezel,
// SFX feedback, and fullscreen reader equipped with a 2.4x optical magnifying lens.
export default function Coverflow({ slides, active, near = active }: { slides: Slide[]; active: boolean; near?: boolean }) {
  // the pages are 1.5 MB together: fetch them when someone comes close, not with the first screen
  const [wanted, setWanted] = useState(near);
  useEffect(() => {
    if (near) setWanted(true);
  }, [near]);
  const pillId = useId(); // one per copy: two copies sharing a layoutId would hide each other's pill
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('全部精选');
  const [i, setI] = useState(0);
  const [hover, setHover] = useState(false);
  const [reader, setReader] = useState<number | null>(null);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const reduce = useReducedMotion();
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const imgBox = useRef<HTMLDivElement>(null);

  const visible = useMemo(
    () => (filter === '全部精选' ? slides : slides.filter((s) => s.deck === filter)),
    [slides, filter],
  );
  const n = visible.length;
  const safeI = i % Math.max(1, n);

  useEffect(() => {
    setI(0);
  }, [filter]);

  useEffect(() => {
    if (!active || hover || reduce || reader !== null || n <= 1) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 3800);
    return () => clearInterval(t);
  }, [active, hover, reduce, reader, n]);

  useEffect(() => {
    if (reader === null) return;
    const lenis = (window as any).__lenis;
    lenis?.stop();
    const k = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        sfx.tick();
        setReader(null);
      }
      if (e.key === 'ArrowRight') {
        sfx.tick();
        setLens(null);
        setReader((r) => (r === null ? r : (r + 1) % n));
      }
      if (e.key === 'ArrowLeft') {
        sfx.tick();
        setLens(null);
        setReader((r) => (r === null ? r : (r - 1 + n) % n));
      }
    };
    addEventListener('keydown', k, true);
    return () => {
      removeEventListener('keydown', k, true);
      lenis?.start();
    };
  }, [reader, n]);

  const step = (d: number) => {
    sfx.tick();
    setI((x) => (x + d + n) % n);
  };

  const bw = imgBox.current?.clientWidth ?? 0;
  const bh = imgBox.current?.clientHeight ?? 0;
  const R = 95;
  const Z = 2.4;

  return (
    <div onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      {/* Filter pill bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="筛选产业链报告" className="glass inline-flex rounded-full p-1">
          {FILTERS.map((f) => {
            const on = filter === f;
            return (
              <button
                key={f}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => {
                  sfx.tick();
                  setFilter(f);
                }}
                className={`relative rounded-full px-3.5 py-1 text-[0.76rem] transition-colors ${
                  on ? 'font-medium text-void' : 'text-fg/72 hover:text-fg'
                }`}
              >
                {on && (
                  <motion.span
                    layoutId={pillId}
                    className="absolute inset-0 rounded-full bg-lamp"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{f}</span>
              </button>
            );
          })}
        </div>
        <span className="t-meta rounded-full border border-fg/14 bg-void/65 px-3.5 py-1.5 text-fg/82 backdrop-blur-md">
          {String(safeI + 1).padStart(2, '0')} / {String(n).padStart(2, '0')} · 点击居中页全屏精读
        </span>
      </div>

      {/* 3D Perspective Stage */}
      <div
        className="relative h-[clamp(250px,33vh,360px)] touch-pan-y select-none [perspective:1400px]"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 55) {
            step(dx < 0 ? 1 : -1);
            d.x = e.clientX;
            d.moved = true;
          }
        }}
        onPointerUp={() => {
          setTimeout(() => {
            drag.current = null;
          }, 0);
        }}
        onPointerLeave={() => {
          drag.current = null;
        }}
      >
        {visible.map((s, k) => {
          let o = k - safeI;
          if (o > n / 2) o -= n;
          if (o < -n / 2) o += n;
          const abs = Math.abs(o);
          const isCenter = o === 0;
          return (
            <motion.button
              key={s.src}
              type="button"
              tabIndex={isCenter ? 0 : -1}
              aria-label={isCenter ? `全屏阅读：${s.title}` : s.title}
              data-cursor={isCenter ? '全屏精读' : '切换此页'}
              onClick={() => {
                if (drag.current?.moved) return;
                sfx.tick();
                if (isCenter) {
                  setLens(null);
                  setReader(k);
                } else {
                  setI(k);
                }
              }}
              className={`absolute left-1/2 top-1/2 w-[min(76vw,580px)] overflow-hidden rounded-[10px] border bg-[#0c1424] p-[3px] sm:w-[min(52vw,600px)] ${
                isCenter
                  ? 'border-lamp/60 shadow-[0_36px_90px_-24px_rgb(0_0_0/0.92),0_0_52px_-18px_rgb(224_180_107/0.46)]'
                  : 'border-fg/15 shadow-[0_30px_70px_-30px_rgb(0_0_0/0.85)]'
              }`}
              style={{ zIndex: 50 - abs, transformStyle: 'preserve-3d' }}
              animate={{
                x: `calc(-50% + ${o * 34}%)`,
                y: '-50%',
                rotateY: o * -36,
                z: -abs * 155,
                opacity: abs > 3 ? 0 : 1 - abs * 0.2,
                filter: `brightness(${1 - abs * 0.2})`,
              }}
              transition={{ type: 'spring', stiffness: 155, damping: 23 }}
            >
              <img
                src={wanted ? s.src : undefined}
                alt={s.title}
                draggable={false}
                loading="lazy"
                decoding="async"
                className="aspect-video w-full rounded-[7px]"
              />
            </motion.button>
          );
        })}
      </div>

      {/* Caption & step controls */}
      <div className="mt-4 flex items-center justify-between gap-4 rounded-full border border-fg/12 bg-void/65 px-4 py-2 backdrop-blur-md">
        <p className="min-w-0 flex-1 truncate text-[0.86rem] text-fg/90">
          <span className="mr-2.5 text-lamp">{visible[safeI]?.deck}</span>
          {visible[safeI]?.title}
        </p>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => step(-1)}
            className="grid h-8 w-8 place-items-center rounded-full border border-fg/18 text-fg/80 transition hover:border-ice hover:text-ice"
            aria-label="上一页 PPT"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            className="grid h-8 w-8 place-items-center rounded-full border border-fg/18 text-fg/80 transition hover:border-ice hover:text-ice"
            aria-label="下一页 PPT"
          >
            ›
          </button>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {reader !== null && visible[reader] && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={visible[reader].title}
                className="no-print fixed inset-0 z-[96] flex flex-col bg-[#060a12]/96 backdrop-blur-xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setReader(null)}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-fg/10 px-6 py-3.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <p className="truncate pr-4 text-[0.9rem] text-fg">
                    <span className="mono mr-3 rounded bg-ice/15 px-2 py-0.5 text-[0.74rem] text-ice">
                      {visible[reader].deck} · {String(reader + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
                    </span>
                    {visible[reader].title}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="mono hidden text-[0.7rem] text-dim sm:inline">鼠标悬停启用 2.4× 放大镜 · ← → 翻页</span>
                    <button
                      type="button"
                      onClick={() => {
                        sfx.tick();
                        setReader(null);
                      }}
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
                    data-cursor="2.4× 放大"
                  >
                    <img
                      key={visible[reader].src}
                      src={visible[reader].src}
                      alt={visible[reader].title}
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
                          backgroundImage: `url(${visible[reader].src})`,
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
                      setReader((reader - 1 + n) % n);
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
                      setReader((reader + 1) % n);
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
    </div>
  );
}
