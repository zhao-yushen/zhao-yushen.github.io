import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Story } from './story';
import { sfx } from '../../lib/sfx';

// The React half of a station with a story: which screen we are on, how its words come and go,
// and labels pinned to places in the landscape.

/** 1 on a screen, fading to 0 before the next one arrives. */
export const near = (d: number) => {
  const k = Math.min(1, Math.max(0, (0.44 - Math.abs(d)) / 0.22));
  return k * k * (3 - 2 * k);
};

type Spot = { el: HTMLElement; where: () => [number, number, number?]; show: () => number; side: 'l' | 'r' | 'c' };

/** `move` turns the distance from a screen into that station's own way of leaving it. */
export function useStory(active: boolean, story: Story<any>, move?: (d: number) => string) {
  const pin = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]);
  const spots = useRef(new Map<string, Spot>());
  const everyFrame = useRef<((at: number, W: number, H: number) => void) | null>(null);
  const [shot, setShot] = useState(0);
  const [flat, setFlat] = useState(false);
  const moveRef = useRef(move);
  moveRef.current = move;

  useEffect(() => {
    if (!active) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const loop = () => {
      const at = story.at,
        W = pin.current?.clientWidth ?? innerWidth,
        H = pin.current?.clientHeight ?? innerHeight;
      panels.current.forEach((el, k) => {
        if (!el) return;
        const o = near(at - k);
        el.style.opacity = String(o);
        el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
        if (!calm && moveRef.current) el.style.transform = moveRef.current(k - at);
      });
      spots.current.forEach((s) => {
        const o = s.show();
        s.el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
        if (o <= 0.01) return;
        const [u, v] = story.toScreen(...s.where()),
          room = ((s.el.firstElementChild as HTMLElement)?.offsetWidth ?? 0) + 14;
        const x = s.side === 'r' ? Math.min(u * W, W - room) : s.side === 'l' ? Math.max(u * W, room) : Math.min(W - room / 2, Math.max(room / 2, u * W));
        s.el.style.opacity = String(o);
        s.el.style.transform = `translate3d(${x.toFixed(1)}px, ${(v * H).toFixed(1)}px, 0)`;
      });
      everyFrame.current?.(at, W, H);
      if (!story.drawn) setFlat(true);
      setShot(Math.round(at));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active, story]);

  const jump = (k: number) => {
    sfx.tick();
    const box = pin.current?.closest('.world-scroll') as HTMLElement | null;
    if (!box) return;
    const top = k * story.step * box.clientHeight,
      lenis = (window as any).__lenis;
    if (lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) lenis.scrollTo(top, { duration: 1.4 });
    else box.scrollTo({ top });
  };

  return {
    pin,
    shot,
    flat,
    story,
    everyFrame,
    jump,
    /** props for the words of screen `k` */
    panel: (k: number) => ({
      ref: (el: HTMLElement | null) => {
        panels.current[k] = el;
      },
      inert: shot !== k,
      style: k ? ({ visibility: 'hidden', opacity: 0 } as const) : undefined,
    }),
    spot: (id: string, where: Spot['where'], show: Spot['show'], side: Spot['side']) => (el: HTMLElement | null) => {
      if (el) spots.current.set(id, { el, where, show, side });
      else spots.current.delete(id);
    },
  };
}
export type StoryState = ReturnType<typeof useStory>;

export function StoryFrame({ s, className = '', children }: { s: StoryState; className?: string; children: ReactNode }) {
  return (
    <div style={{ height: `${((s.story.shots - 1) * s.story.step + 1) * 100}svh` }}>
      <div ref={s.pin} data-shot={s.shot} className={`sticky top-0 h-[100svh] overflow-hidden ${className}`}>
        {children}
      </div>
    </div>
  );
}

/** A label pinned to a place in the picture. */
export function Spot({ s, id, where, show, side = 'r', className = '', children }: { s: StoryState; id: string; where: Spot['where']; show: Spot['show']; side?: Spot['side']; className?: string; children: ReactNode }) {
  return (
    <div ref={s.spot(id, where, show, side)} hidden={s.flat} className="pointer-events-none absolute left-0 top-0" style={{ visibility: 'hidden' }}>
      <div className={`spot spot--${side} ${className}`}>{children}</div>
    </div>
  );
}
