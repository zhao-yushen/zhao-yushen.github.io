import { useEffect, useRef, useState } from 'react';

// Precision optical cursor (Obsidian · Glacial Cyan · Titanium Gold):
// - Default: crisp hairline ring + titanium-gold pinpoint center
// - Hovering links/buttons: hollow glacial-cyan optical ring (NEVER obscures label text)
// - Hovering [data-cursor]: crisp frosted glass badge at native 11px
// - Hovering text inputs: smoothly fades away so the native I-beam caret stays unobstructed
// - Pressing mouse button: subtle tactile spring compression
export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'idle' | 'link' | 'pill' | 'text'>('idle');
  const [label, setLabel] = useState('');
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ring.current!;
    const pt = dot.current!;
    let x = innerWidth / 2,
      y = innerHeight / 2,
      tx = x,
      ty = y,
      raf = 0,
      shown = false;

    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        shown = true;
        x = tx;
        y = ty;
        el.style.opacity = '1';
        pt.style.opacity = '1';
      }
      pt.style.transform = `translate3d(${tx}px, ${ty}px, 0) translate(-50%, -50%)`;

      const target = e.target as HTMLElement | null;
      const isTextField = Boolean(target?.closest('input:not([type="range"]), textarea, [contenteditable="true"]'));
      if (isTextField) {
        setMode((prev) => (prev === 'text' ? prev : 'text'));
        setLabel((prev) => (prev === '' ? prev : ''));
        return;
      }

      const tagged = target?.closest<HTMLElement>('[data-cursor]');
      const interactive = target?.closest<HTMLElement>('a, button, input[type=range], [role="tab"], canvas.cursor-grab');
      const nextLabel = tagged?.dataset.cursor?.trim() ?? '';

      if (nextLabel) {
        setMode((prev) => (prev === 'pill' ? prev : 'pill'));
        setLabel((prev) => (prev === nextLabel ? prev : nextLabel));
      } else if (interactive) {
        setMode((prev) => (prev === 'link' ? prev : 'link'));
        setLabel((prev) => (prev === '' ? prev : ''));
      } else {
        setMode((prev) => (prev === 'idle' ? prev : 'idle'));
        setLabel((prev) => (prev === '' ? prev : ''));
      }
    };

    const down = () => setPressed(true);
    const up = () => setPressed(false);
    const leave = () => {
      shown = false;
      setPressed(false);
      el.style.opacity = '0';
      pt.style.opacity = '0';
    };
    const loop = () => {
      x += (tx - x) * 0.24;
      y += (ty - y) * 0.24;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', down, { passive: true });
    addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointerleave', leave);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', down);
      removeEventListener('pointerup', up);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <>
      <div
        ref={ring}
        aria-hidden="true"
        className={`cursor-ring pointer-events-none fixed left-0 top-0 z-[120] flex items-center justify-center rounded-full opacity-0 ${
          mode === 'text'
            ? '!opacity-0 h-5 w-5'
            : mode === 'pill'
              ? 'is-pill h-8 px-3.5'
              : mode === 'link'
                ? 'is-link h-11 w-11'
                : 'h-7 w-7'
        } ${pressed && mode !== 'pill' ? 'is-down' : ''}`}
      >
        {mode === 'pill' && (
          <span className="whitespace-nowrap font-mono text-[11px] tracking-[0.12em] text-fg">{label}</span>
        )}
      </div>
      <div
        ref={dot}
        aria-hidden="true"
        className={`cursor-dot pointer-events-none fixed left-0 top-0 z-[121] h-1.5 w-1.5 rounded-full bg-lamp opacity-0 shadow-[0_0_8px_rgb(224_180_107/0.8)] transition-opacity duration-200 ${
          mode === 'pill' || mode === 'text' ? '!opacity-0' : ''
        }`}
      />
      <style>{`
        .cursor-ring {
          border: 1px solid rgb(241 245 249 / 0.32);
          transition: width 0.24s var(--ease-out-quart), height 0.24s var(--ease-out-quart), padding 0.24s var(--ease-out-quart), background-color 0.22s, border-color 0.22s, box-shadow 0.22s, opacity 0.2s;
        }
        .cursor-ring.is-link {
          border-color: rgb(79 209 232 / 0.78);
          background: rgb(79 209 232 / 0.06);
          box-shadow: 0 0 20px -4px rgb(79 209 232 / 0.5);
        }
        .cursor-ring.is-pill {
          border-color: rgb(79 209 232 / 0.58);
          background: rgb(9 15 26 / 0.88);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: 0 12px 28px -10px rgb(0 0 0 / 0.85), 0 0 18px -6px rgb(79 209 232 / 0.35);
        }
        .cursor-ring.is-down {
          border-color: rgb(224 180 107 / 0.92);
          background: rgb(224 180 107 / 0.12);
        }
        @media (pointer: coarse) { .cursor-ring, .cursor-dot { display: none; } }
      `}</style>
    </>
  );
}
