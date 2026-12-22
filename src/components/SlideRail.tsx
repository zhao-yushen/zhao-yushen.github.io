import { useId, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { sfx } from '../lib/sfx';

type Slide = { src: string; title: string };
type Deck = { id: string; name: string; slides: Slide[] };

// Dense consulting slides are hard to read at thumbnail size, so both the rail
// and the portaled full-screen reader carry a crisp 2.4x optical magnifying lens.
function LensSlide({ slide, onOpen }: { slide: Slide; onOpen: () => void }) {
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLButtonElement>(null);
  const R = 92,
    Z = 2.4;
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const r = box.current!.getBoundingClientRect();
    setLens({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const w = box.current?.clientWidth ?? 0,
    h = box.current?.clientHeight ?? 0;
  return (
    <button
      ref={box}
      type="button"
      onClick={() => {
        sfx.tick();
        onOpen();
      }}
      onPointerMove={move}
      onPointerLeave={() => setLens(null)}
      data-cursor="2.4× 精读"
      className="relative block w-full cursor-zoom-in overflow-hidden rounded-[8px] border border-fg/14 bg-white shadow-[0_18px_50px_-24px_rgb(8_15_26/0.65)] transition hover:border-ice/55"
      aria-label={`放大查看：${slide.title}`}
    >
      <img src={slide.src} alt={slide.title} loading="lazy" decoding="async" className="aspect-video w-full" />
      {lens && w > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border-2 border-ice shadow-[0_12px_34px_rgb(0_0_0/0.5)]"
          style={{
            width: R * 2,
            height: R * 2,
            left: lens.x - R,
            top: lens.y - R,
            backgroundImage: `url(${slide.src})`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${w * Z}px ${h * Z}px`,
            backgroundPosition: `${-(lens.x * Z - R)}px ${-(lens.y * Z - R)}px`,
          }}
        />
      )}
    </button>
  );
}

export default function SlideRail({ decks }: { decks: Deck[] }) {
  const pillId = useId(); // one per copy: two copies sharing a layoutId would hide each other's pill
  const [deck, setDeck] = useState(0);
  const [reader, setReader] = useState<number | null>(null);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const imgBox = useRef<HTMLDivElement>(null);
  const slides = decks[deck].slides;

  const close = useCallback(() => {
    sfx.tick();
    setLens(null);
    setReader(null);
  }, []);

  useEffect(() => {
    if (reader === null) return;
    const lenis = (window as any).__lenis;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') {
        sfx.tick();
        setLens(null);
        setReader((r) => (r === null ? r : Math.min(r + 1, slides.length - 1)));
      }
      if (e.key === 'ArrowLeft') {
        sfx.tick();
        setLens(null);
        setReader((r) => (r === null ? r : Math.max(r - 1, 0)));
      }
    };
    addEventListener('keydown', onKey, true);
    return () => {
      removeEventListener('keydown', onKey, true);
      lenis?.start();
    };
  }, [reader, slides.length, close]);

  const scrollBy = (dir: number) => {
    sfx.tick();
    rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: 'smooth' });
  };

  const bw = imgBox.current?.clientWidth ?? 0;
  const bh = imgBox.current?.clientHeight ?? 0;
  const R = 96;
  const Z = 2.4;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="选择研究" className="glass inline-flex rounded-full p-1">
          {decks.map((d, i) => (
            <button
              key={d.id}
              role="tab"
              aria-selected={i === deck}
              onClick={() => {
                sfx.tick();
                setDeck(i);
                rail.current?.scrollTo({ left: 0, behavior: 'smooth' });
              }}
              className={`relative rounded-full px-5 py-2 text-[0.92rem] transition-colors ${i === deck ? 'font-medium text-void' : 'text-fg/80 hover:text-white'}`}
            >
              {i === deck && (
                <motion.span
                  layoutId={pillId}
                  className="absolute inset-0 rounded-full bg-lamp"
                  transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                />
              )}
              <span className="relative z-10">{d.name}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => scrollBy(-1)} className="btn btn-glass h-11 w-11 justify-center p-0" aria-label="上一组">
            ‹
          </button>
          <button type="button" onClick={() => scrollBy(1)} className="btn btn-glass h-11 w-11 justify-center p-0" aria-label="下一组">
            ›
          </button>
        </div>
      </div>

      <div ref={rail} data-lenis-prevent className="mt-8 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-6">
        {slides.map((s, i) => (
          <figure key={s.src} className="w-[min(78vw,640px)] shrink-0 snap-start">
            <LensSlide slide={s} onOpen={() => setReader(i)} />
            <figcaption className="mt-3 flex gap-3 text-[0.88rem] text-fg/80">
              <span className="t-num text-ice">P{String(i + 3).padStart(2, '0')}</span>
              {s.title}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-2 text-[0.82rem] text-dim">鼠标移到页面上可局部 2.4× 放大，点击进入全屏光学精读。</p>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {reader !== null && slides[reader] && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={slides[reader].title}
                className="no-print fixed inset-0 z-[96] flex flex-col bg-[#060a12]/96 backdrop-blur-xl"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={close}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-fg/10 px-6 py-4 text-fg"
                  onClick={(e) => e.stopPropagation()}
                >
                  <p className="truncate text-[0.92rem]">
                    <span className="mono mr-3 rounded bg-ice/15 px-2 py-0.5 text-[0.74rem] text-ice">
                      {decks[deck].name} · P{String(reader + 3).padStart(2, '0')}
                    </span>
                    {slides[reader].title}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="mono hidden text-[0.7rem] text-dim sm:inline">悬停启用 2.4× 放大镜 · ← → 翻页</span>
                    <button type="button" onClick={close} className="btn btn-glass h-9 px-4 text-[0.82rem]" autoFocus>
                      关闭 ESC
                    </button>
                  </div>
                </div>
                <div
                  className="relative flex min-h-0 flex-1 items-center justify-center px-16 py-6"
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
                      key={slides[reader].src}
                      src={slides[reader].src}
                      alt={slides[reader].title}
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
                          backgroundImage: `url(${slides[reader].src})`,
                          backgroundRepeat: 'no-repeat',
                          backgroundSize: `${bw * Z}px ${bh * Z}px`,
                          backgroundPosition: `${-(lens.x * Z - R)}px ${-(lens.y * Z - R)}px`,
                        }}
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={reader === 0}
                    onClick={() => {
                      sfx.tick();
                      setLens(null);
                      setReader(reader - 1);
                    }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full border border-fg/18 bg-void/80 p-3 text-2xl text-fg backdrop-blur transition hover:border-ice hover:text-ice disabled:opacity-25"
                    aria-label="上一页"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    disabled={reader === slides.length - 1}
                    onClick={() => {
                      sfx.tick();
                      setLens(null);
                      setReader(reader + 1);
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full border border-fg/18 bg-void/80 p-3 text-2xl text-fg backdrop-blur transition hover:border-ice hover:text-ice disabled:opacity-25"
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
