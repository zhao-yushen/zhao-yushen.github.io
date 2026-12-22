import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { motion } from 'motion/react';
import Lenis from 'lenis';
import { Stage, type Scene } from './stage';
import { Still, liteOf } from './Still';
import { afterPaint } from '../../lib/gl';
import { HomeWorld } from './content';
import { InsightStory } from './InsightStory';
import { IndustryStory } from './IndustryStory';
import { PeerStory } from './PeerStory';
import { ResearchStory } from './ResearchStory';
import { SeaStory } from './SeaStory';
import { scene as sceneState } from './story';
import { lake } from './lake';
import { dunes } from './dunes';
import { valley } from './valley';
import { canyon } from './canyon';
import { ocean } from './ocean';
import { SpatialOverview } from './SpatialOverview';
import { sfx } from '../../lib/sfx';

export type WorldProps = { active: boolean; go: (id: string) => void };

type World = {
  id: string;
  label: string;
  shortLabel: string;
  place: string;
  group?: '研究' | '产品';
  scene: Scene;
  View: (p: WorldProps) => ReactElement;
};

const S = (id: string, focus: [number, number], atmo: number, extra: Partial<Scene> = {}): Scene => ({
  id,
  day: `/media/scene/${id}-hd.webp`,
  depth: `/media/scene/${id}-depth.webp`,
  focus,
  atmo,
  ...extra,
});

const WORLDS: World[] = [
  { id: 'research', label: '研究', shortLabel: '研究', place: '峡谷', group: '研究', scene: S('canyon', [0.5, 0.55], 1, { story: canyon }), View: ResearchStory },
  { id: 'industry', label: '钨、钼产业链', shortLabel: '钨钼', place: '风沙荒原', group: '研究', scene: S('dunes', [0.55, 0.5], 2, { story: dunes }), View: IndustryStory },
  {
    id: 'home',
    label: '书房',
    shortLabel: '书房',
    place: '云端',
    scene: {
      id: 'studio',
      day: '/media/scene/studio-day-hd.webp',
      night: '/media/scene/studio-night-hd.webp',
      depth: '/media/scene/studio-depth.webp',
      parallax: '/media/scene/studio-parallax.webp',
      focus: [0.76, 0.5],
      atmo: 0,
      clouds: true,
      sun: [0.254, 0.409],
    },
    View: HomeWorld,
  },
  { id: 'peertrace', label: 'PeerTrace', shortLabel: 'PeerTrace', place: '晨光山谷', group: '产品', scene: S('valley', [0.55, 0.5], 3, { story: valley }), View: PeerStory },
  { id: 'insightflow', label: 'InsightFlow', shortLabel: 'InsightFlow', place: '冰川湖', group: '产品', scene: S('glacier', [0.5, 0.55], 4, { story: lake }), View: InsightStory },
  { id: 'sea', label: 'SEA Scout', shortLabel: 'SEA', place: '月夜群岛', group: '产品', scene: S('ocean', [0.6, 0.5], 5, { story: ocean }), View: SeaStory },
];

const HOME = 2;
/** Stations with a story: scrolling moves their camera through the scene instead of covering it with a sheet. */
const storyOf = (i: number) => WORLDS[i]?.scene.story;
const indexOf = (hash: string) => {
  const id = hash.replace('#', '');
  if (id === 'about') return HOME;
  if (id === 'work') return 3;
  const i = WORLDS.findIndex((w) => w.id === id);
  return i < 0 ? HOME : i;
};
const io3 = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function Worlds() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const scrollers = useRef<(HTMLDivElement | null)[]>([]);
  const veil = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const dockButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const [cur, setCur] = useState(HOME);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const [webgl, setWebgl] = useState(true);
  const [moving, setMoving] = useState(false);
  const [reading, setReading] = useState(false);
  const [dockExpanded, setDockExpanded] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const curRef = useRef(cur);
  const overviewRef = useRef(false);
  overviewRef.current = overviewOpen;

  const T = useRef({
    from: cur,
    to: -1,
    t: 0,
    dir: 1,
    drag: false,
    anim: null as null | { t0: number; target: number; start: number; dur: number },
  });
  const peek = useRef({ v: 0, target: 0, dir: 1 });
  const lenis = useRef<Lenis | null>(null);
  const scrollP = useRef<number[]>(WORLDS.map(() => 0));
  const fromPop = useRef(false);
  const pendingAbout = useRef(false);

  const begin = useCallback((to: number, dir: number) => {
    const s = T.current;
    if (s.to >= 0 || to < 0 || to >= WORLDS.length || to === curRef.current) return false;
    s.from = curRef.current;
    s.to = to;
    s.t = 0;
    s.dir = dir;
    const sc = scrollers.current[to];
    if (sc) sc.scrollTop = 0;
    scrollP.current[to] = 0;
    setReading(false);
    setDockExpanded(false);
    setMoving(true);
    sfx.warp();
    return true;
  }, []);

  const animateTo = (target: number, dur = 0.68) => {
    const s = T.current;
    s.anim = { t0: s.t, target, start: performance.now(), dur: dur * 1000 * Math.max(0.32, Math.abs(target - s.t)) };
  };

  const go = useCallback(
    (id: string | number) => {
      const to = typeof id === 'number' ? id : WORLDS.findIndex((w) => w.id === id);
      if (begin(to, Math.sign(to - curRef.current))) animateTo(1, 0.68 + Math.min(2, Math.abs(to - curRef.current) - 1) * 0.08);
    },
    [begin],
  );
  const goId = useCallback((id: string) => go(id), [go]);

  const scrollTopCur = () => {
    sfx.tick();
    const sc = scrollers.current[curRef.current];
    if (!sc) return;
    if (lenis.current) lenis.current.scrollTo(0, { duration: 1.0 });
    else sc.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollAbout = () => {
    pendingAbout.current = false;
    const target = scrollers.current[HOME]?.querySelector('#about') as HTMLElement | null;
    if (!target) return;
    if (lenis.current) lenis.current.scrollTo(target, { offset: -95, duration: 1.3 });
    else target.scrollIntoView({ behavior: 'smooth' });
  };

  // Sync top status badge, dynamic document.title, and mobile dock scroll
  useEffect(() => {
    const w = WORLDS[cur];
    const codeEl = document.getElementById('world-status-code');
    const nameEl = document.getElementById('world-status-name');
    if (codeEl) codeEl.textContent = `${String(cur + 1).padStart(2, '0')} / 0${WORLDS.length}`;
    if (nameEl) nameEl.textContent = `${w.label} · ${w.place}`;
    document.title = w.id === 'home' ? '赵林涛｜研究与作品' : `${w.label} · 赵林涛`;
    dockButtons.current[cur]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [cur]);

  const settle = () => {
    const s = T.current;
    if (s.t >= 1 && s.to >= 0) {
      curRef.current = s.to;
      setCur(s.to);
      const id = WORLDS[s.to].id;
      if (!fromPop.current) history.pushState({ w: id }, '', id === 'home' ? location.pathname : `#${id}`);
      fromPop.current = false;
    }
    s.from = curRef.current;
    s.to = -1;
    s.t = 0;
    s.anim = null;
    s.drag = false;
    setMoving(false);
  };

  useEffect(() => {
    document.documentElement.classList.add('immersive');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const first = indexOf(location.hash);
    if (first !== HOME) {
      curRef.current = first;
      T.current.from = first;
      setCur(first);
    }
    if (location.hash === '#about') pendingAbout.current = true;

    let stage: Stage | null = null;
    let gone = false,
      drawing = false,
      dead = false;
    const still = () => {
      if (gone) return;
      sceneState.drawn = false;
      dead = true;
      setWebgl(false);
      setReady(true);
    };
    // Text and the still picture come first; the moving scene fades in over them.
    afterPaint().then(() => {
      if (gone) return;
      // the light photographs go first: about 150 KB, and every station has a landscape to show
      const near = WORLDS.map((w, i) => [Math.abs(i - first), w.scene.id] as const).sort((x, y) => x[0] - y[0]);
      for (const [, id] of near) if (id !== 'studio') Object.assign(new Image(), { fetchPriority: 'high', src: liteOf(id) });
      // once the first screen has its fonts, lay out the other stations one at a time, which fetches theirs
      document.fonts.ready.then(() => {
        const rest = layers.current.filter((el) => el && el.style.contentVisibility === 'hidden');
        const next = () => {
          const el = rest.shift();
          if (gone || !el) return;
          el.style.contentVisibility = 'visible';
          setTimeout(next, 120);
        };
        setTimeout(next, 400);
      });
      try {
        stage = new Stage(canvas.current!, WORLDS.map((w) => w.scene), first);
        stage.onLoad = (i) => setLoaded((l) => ({ ...l, [i]: true }));
        stage.ready.then(() => {
          if (gone) return;
          drawing = true;
          setReady(true);
        }, still);
      } catch {
        still();
      }
    });
    const ro = new ResizeObserver(() => stage?.resize());
    ro.observe(canvas.current!);
    const t0 = performance.now();

    let before = t0,
      raf = 0,
      tick = 0,
      covered = false;
    const frame = () => {
      const s = T.current,
        now = performance.now();
      if (s.anim) {
        const k = Math.min(1, (now - s.anim.start) / s.anim.dur);
        s.t = s.anim.t0 + (s.anim.target - s.anim.t0) * io3(k);
        if (k >= 1) {
          s.t = s.anim.target;
          settle();
        }
      }
      const p = peek.current;
      p.v += (p.target - p.v) * 0.085;
      const c = curRef.current;
      let a = c,
        b = c,
        t = 0,
        dir = 1;
      if (s.to >= 0) {
        a = s.from;
        b = s.to;
        t = s.t;
        dir = s.dir;
      } else if (Math.abs(p.v) > 0.002 && WORLDS[c + p.dir]) {
        b = c + p.dir;
        t = p.v;
        dir = p.dir;
      }

      const intro = reduce ? 0 : Math.pow(Math.max(0, 1 - (now - t0) / 2400), 3) * 0.42;
      // A station someone goes to is fetched before the others; until it is there a still picture stands in for it.
      if (stage && !dead && !stage.isLoaded(b)) stage.need(b).catch(() => {});
      const live = drawing && !dead && !!stage?.isLoaded(c);
      sceneState.push = live ? intro : 0;
      sceneState.mx = reduce || !live ? 0 : (stage?.pointer.sx ?? 0);
      sceneState.my = reduce || !live ? 0 : (stage?.pointer.sy ?? 0);
      const dt = Math.min(0.1, (now - before) / 1000);
      before = now;
      for (const i of a === b ? [a] : [a, b]) {
        const box = scrollers.current[i],
          m = reduce ? undefined : stage?.pointer;
        if (box) storyOf(i)?.advance(box.scrollTop / Math.max(1, box.clientHeight), dt, box.clientWidth / Math.max(1, box.clientHeight), m?.sx ?? 0, m?.sy ?? 0, reduce);
      }
      const push = (i: number) => storyOf(i)?.cam.push ?? scrollP.current[i] * 1.25;
      const dim = s.to >= 0 || storyOf(c) ? 0 : Math.min(1, Math.max(0, (scrollP.current[c] - 0.3) / 0.65)) * 0.88;
      // Behind an open dialog nothing moves; behind the reading sheet a third of the frames is plenty.
      tick++;
      if (tick % 12 === 0) covered = !!document.querySelector('[role="dialog"]') || overviewRef.current;
      const resting = s.to < 0 && !s.drag && (covered || (dim > 0.86 && tick % 3 !== 0));
      if (!resting) stage?.render(
        {
          a,
          b,
          t,
          dir,
          pushA: push(a) + (a === HOME ? intro : 0),
          pushB: push(b),
          nightA: WORLDS[a].id === 'home' ? Math.min(1, scrollP.current[a] * 1.6) : 0,
          nightB: 0,
          dim,
        },
        reduce,
        dim < 0.05,
      );
      if (veil.current) veil.current.style.opacity = String(storyOf(c) || s.to >= 0 ? 0 : Math.min(1, scrollP.current[c] * 1.25));
      // stations with a story bring their own shading
      const shadeOf = (i: number) => (WORLDS[i].id === 'insightflow' ? 0.25 : storyOf(i) ? 0 : 1);
      if (shade.current) shade.current.style.opacity = String(shadeOf(a) + (shadeOf(b) - shadeOf(a)) * (b === a ? 0 : t));

      const e = io3(Math.min(1, Math.max(0, t)));
      layers.current.forEach((el, i) => {
        if (!el) return;
        let o: number | null = null;
        if (s.to >= 0) {
          if (i === a) o = -dir * e;
          else if (i === b) o = dir * (1 - e);
        } else if (i === c) {
          o = -p.dir * p.v * 0.28;
        }
        if (o === null) {
          if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden';
          return;
        }
        el.style.visibility = 'visible';
        el.style.contentVisibility = 'visible';
        const mag = Math.abs(o);
        el.style.transform = `translate3d(${o * 24}vw, 0, 0) scale(${1 - mag * 0.035})`;
        el.style.opacity = String(Math.max(0, 1 - mag * 2.15));
        el.style.pointerEvents = s.to < 0 && i === c ? 'auto' : 'none';
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Keyboard shortcuts: ← → or 1-6 switch worlds, M toggles 3D Mission Control Overview
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, [role="dialog"]')) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(curRef.current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(curRef.current - 1);
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key >= '1' && e.key <= String(WORLDS.length)) {
        e.preventDefault();
        go(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        sfx.portal();
        setOverviewOpen((v) => !v);
      } else if (e.key === 'Home' && e.altKey) {
        go(HOME);
      }
    };
    addEventListener('keydown', onKey);

    const onToggleOverview = () => {
      sfx.portal();
      setOverviewOpen((v) => !v);
    };
    const onCloseOverview = () => setOverviewOpen(false);
    addEventListener('toggle-overview', onToggleOverview);
    addEventListener('open-dossier', onCloseOverview);
    addEventListener('open-palette', onCloseOverview);

    // Pointer swipe
    let start: { x: number; y: number; id: number; lock: '' | 'x' | 'y'; t: number } | null = null;
    const r = root.current!;
    const down = (e: PointerEvent) => {
      const el = e.target as HTMLElement;
      if (T.current.to >= 0 || el.closest('a, button, input, video, nav, [data-no-drag], .glass-screen, .sheet')) return;
      if (e.pointerType === 'mouse') e.preventDefault();
      start = { x: e.clientX, y: e.clientY, id: e.pointerId, lock: '', t: performance.now() };
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (!start.lock) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) start.lock = 'x';
        else if (Math.abs(dy) > 12) {
          start = null;
          return;
        } else return;
        r.setPointerCapture(e.pointerId);
      }
      const dir = dx < 0 ? 1 : -1;
      const s = T.current;
      if (s.to < 0) {
        if (!WORLDS[curRef.current + dir]) {
          peek.current.dir = dir;
          peek.current.target = Math.min(0.06, (Math.abs(dx) / innerWidth) * 0.2);
          return;
        }
        begin(curRef.current + dir, dir);
        s.drag = true;
      }
      if (s.drag) {
        if (Math.sign(-dx) !== s.dir) {
          s.t = 0;
          return;
        }
        s.t = Math.min(1, Math.abs(dx) / (innerWidth * 0.72));
      }
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const s = T.current;
      const v = Math.abs(e.clientX - start.x) / Math.max(1, performance.now() - start.t);
      if (s.drag) {
        s.drag = false;
        animateTo(s.t > 0.26 || v > 0.55 ? 1 : 0, 0.85);
      }
      peek.current.target = 0;
      start = null;
    };
    r.addEventListener('pointerdown', down);
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);

    // Trackpad horizontal swipe
    let wheelT = 0,
      acc = 0;
    const onWheel = (e: WheelEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('nav, [data-no-drag], [role="dialog"]')) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return;
      e.preventDefault();
      const s = T.current;
      if (s.anim) return;
      acc += e.deltaX;
      const dir = acc > 0 ? 1 : -1;
      if (s.to < 0) {
        if (!WORLDS[curRef.current + dir]) {
          acc = 0;
          return;
        }
        begin(curRef.current + dir, dir);
        s.drag = true;
      }
      if (s.drag) s.t = Math.min(1, Math.max(0, Math.abs(acc) / (innerWidth * 0.58)) * (Math.sign(acc) === s.dir ? 1 : 0));
      clearTimeout(wheelT);
      wheelT = window.setTimeout(() => {
        if (s.drag) {
          s.drag = false;
          animateTo(s.t > 0.22 ? 1 : 0, 0.8);
        }
        acc = 0;
      }, 140);
    };
    r.addEventListener('wheel', onWheel, { passive: false });

    const onPop = () => {
      const i = indexOf(location.hash);
      if (i !== curRef.current) {
        fromPop.current = true;
        go(i);
      }
    };
    addEventListener('popstate', onPop);

    const onHashLink = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest('a');
      if (!link) return;
      const url = new URL(link.href, location.href);
      if (url.pathname.replace(/index\.html$/, '') !== location.pathname.replace(/index\.html$/, '') || !url.hash) return;
      e.preventDefault();
      const i = indexOf(url.hash);
      if (url.hash === '#about') {
        pendingAbout.current = true;
        if (i !== curRef.current) go(i);
        else scrollAbout();
        return;
      }
      go(i);
    };
    document.addEventListener('click', onHashLink);

    const onWorldJump = (e: Event) => {
      const hash = (e as CustomEvent<string>).detail;
      if (!hash) return;
      setOverviewOpen(false);
      const i = indexOf(hash);
      if (hash === '#about') {
        pendingAbout.current = true;
        if (i !== curRef.current) go(i);
        else scrollAbout();
        return;
      }
      go(i);
    };
    addEventListener('world-jump', onWorldJump);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      gone = true;
      stage?.destroy();
      removeEventListener('keydown', onKey);
      removeEventListener('toggle-overview', onToggleOverview);
      removeEventListener('open-dossier', onCloseOverview);
      removeEventListener('open-palette', onCloseOverview);
      r.removeEventListener('pointerdown', down);
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      r.removeEventListener('wheel', onWheel);
      removeEventListener('popstate', onPop);
      document.removeEventListener('click', onHashLink);
      removeEventListener('world-jump', onWorldJump);
      document.documentElement.classList.remove('immersive');
    };
  }, [begin, go]);

  // Smooth scrolling inside active world + drives top 2px laser progress bar
  useEffect(() => {
    const sc = scrollers.current[cur];
    if (!sc) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const header = document.getElementById('site-header');
    const laser = document.getElementById('scroll-laser');
    let lastReading = false;
    const onScroll = () => {
      const p = Math.min(1, sc.scrollTop / innerHeight);
      scrollP.current[cur] = p;
      header?.classList.toggle('is-solid', !storyOf(cur) && sc.scrollTop > innerHeight * 0.16);
      if (laser) {
        const max = Math.max(1, sc.scrollHeight - sc.clientHeight);
        laser.style.transform = `scaleX(${Math.min(1, sc.scrollTop / max)})`;
      }
      const nextReading = sc.scrollTop > innerHeight * 0.24;
      if (nextReading !== lastReading) {
        lastReading = nextReading;
        setReading(nextReading);
        if (!nextReading) setDockExpanded(false);
      }
    };
    onScroll();
    sc.addEventListener('scroll', onScroll, { passive: true });

    let raf = 0;
    if (!reduce) {
      const l = new Lenis({ wrapper: sc, content: sc.firstElementChild as HTMLElement, lerp: 0.1, gestureOrientation: 'vertical' });
      lenis.current = l;
      (window as any).__lenis = l;
      const loop = (t: number) => {
        l.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    (sc.querySelector('h1, h2') as HTMLElement | null)?.focus({ preventScroll: true });
    const about = cur === HOME && pendingAbout.current ? setTimeout(scrollAbout, 140) : 0;
    return () => {
      clearTimeout(about);
      cancelAnimationFrame(raf);
      sc.removeEventListener('scroll', onScroll);
      lenis.current?.destroy();
      lenis.current = null;
    };
  }, [cur]);

  const left = WORLDS[cur - 1],
    right = WORLDS[cur + 1];

  const edge = (side: 'l' | 'r') => {
    const w = side === 'l' ? left : right;
    if (!w) return null;
    const dir = side === 'l' ? -1 : 1;
    return (
      <button
        type="button"
        onClick={() => go(cur + dir)}
        onPointerEnter={() => {
          if (reading) return;
          peek.current.dir = dir;
          peek.current.target = 0.1;
        }}
        onPointerLeave={() => {
          peek.current.target = 0;
        }}
        className={`edge group absolute top-1/2 z-20 hidden h-[44vh] w-[5.2vw] min-w-[68px] -translate-y-1/2 items-center transition-opacity duration-500 lg:flex ${
          side === 'l' ? 'left-0 justify-start pl-4' : 'right-0 justify-end pr-4'
        } ${reading ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
        aria-label={`${side === 'l' ? '向左' : '向右'}：${w.label}`}
        data-cursor={`${side === 'l' ? '← ' : ''}${w.label}${side === 'r' ? ' →' : ''}`}
      >
        <span
          className={`flex items-center gap-3 rounded-full border border-fg/18 bg-void/55 py-1.5 backdrop-blur-md transition-all duration-500 group-hover:border-ice/75 group-hover:bg-void/85 ${
            side === 'l' ? 'flex-row pl-1.5 pr-1.5 group-hover:pr-4' : 'flex-row-reverse pl-1.5 pr-1.5 group-hover:pl-4'
          }`}
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-fg/10 text-[0.88rem] text-fg transition group-hover:bg-ice group-hover:text-void">
            {side === 'l' ? '←' : '→'}
          </span>
          <span className="max-w-0 overflow-hidden whitespace-nowrap text-[0.82rem] text-fg opacity-0 transition-all duration-500 group-hover:max-w-[11rem] group-hover:opacity-100">
            {w.label}
            <span className="ml-2 text-dim">{w.place}</span>
          </span>
        </span>
      </button>
    );
  };

  return (
    <div ref={root} className="worlds fixed inset-0 overflow-hidden bg-void" aria-label="作品地图">
      <canvas
        ref={canvas}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full ${ready ? 'opacity-100' : 'opacity-0'}`}
      />
      <Still key={cur} scene={WORLDS[cur].scene} on={!webgl || !ready || !loaded[cur]} late={ready} full={!webgl} />

      <div ref={shade} className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgb(9_14_24/0.76)_0%,rgb(9_14_24/0.32)_44%,rgb(9_14_24/0.08)_72%),linear-gradient(0deg,rgb(9_14_24/0.74)_0%,transparent_36%),linear-gradient(180deg,rgb(9_14_24/0.46)_0%,transparent_18%)]" />
      <div ref={veil} className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgb(9_14_24/0.94),rgb(9_14_24/0.68))] opacity-0" />

      {/* Precision Optical Viewfinder Frame */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-5 z-10 hidden transition-opacity duration-700 lg:block ${reading ? 'opacity-0' : 'opacity-100'}`}
      >
        <div className="hud-corners">
          <i /><i /><i /><i />
        </div>
      </div>

      {/* World layers */}
      <div className="absolute inset-0">
        {WORLDS.map((w, i) => (
          <div
            key={w.id}
            ref={(el) => {
              layers.current[i] = el;
            }}
            className="world absolute inset-0 will-change-transform"
            // the browser leaves a hidden station's layout and fonts alone until the first screen has its own
            style={{ visibility: i === cur ? 'visible' : 'hidden', contentVisibility: i === HOME ? 'visible' : 'hidden' }}
            aria-hidden={i !== cur}
          >
            <div
              ref={(el) => {
                scrollers.current[i] = el;
              }}
              className="world-scroll absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-width:none]"
            >
              <div>
                <w.View active={i === cur && !moving && !overviewOpen} go={goId} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {edge('l')}
      {edge('r')}

      {/* Spatial Dock */}
      <nav
        aria-label="作品地图"
        className={`pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 transition-all duration-400 ${
          reading && !dockExpanded ? 'translate-y-16 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div
          className={`glass flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full p-1 [scrollbar-width:none] ${
            reading && !dockExpanded ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <span className="t-meta hidden shrink-0 px-3 text-[0.7rem] text-fg/40 lg:inline">研究</span>
          {WORLDS.map((w, i) => {
            const isCurrent = i === cur;
            return (
              <button
                key={w.id}
                ref={(el) => {
                  dockButtons.current[i] = el;
                }}
                type="button"
                onClick={() => {
                  sfx.tick();
                  if (isCurrent && reading) scrollTopCur();
                  else go(i);
                }}
                aria-current={isCurrent ? 'page' : undefined}
                className={`relative shrink-0 rounded-full transition-colors duration-200 ${
                  w.id === 'home' ? 'mx-0.5 px-3.5 py-1.5 md:px-4' : 'px-2.5 py-1.5 md:px-3.5'
                } ${isCurrent ? 'text-void' : 'text-fg/72 hover:text-fg'}`}
              >
                {isCurrent && (
                  <motion.span
                    layoutId="world-dock-pill"
                    className="absolute inset-0 rounded-full bg-lamp shadow-[0_0_24px_-4px_rgb(224_180_107/0.75)]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className={`relative z-10 text-[0.78rem] md:text-[0.8rem] ${w.id === 'home' ? 'font-serif font-[700]' : 'font-normal'}`}>
                  <span className="md:hidden">{w.shortLabel}</span>
                  <span className="hidden md:inline">{w.label}</span>
                </span>
              </button>
            );
          })}
          <span className="t-meta hidden shrink-0 px-3 text-[0.7rem] text-fg/40 lg:inline">产品</span>

          {reading && (
            <button
              type="button"
              onClick={() => {
                sfx.tick();
                setDockExpanded(false);
              }}
              className="ml-1 shrink-0 rounded-full border border-fg/14 px-2.5 py-1 text-[0.72rem] text-fg/70 transition hover:border-ice hover:text-ice"
              aria-label="收起地图条"
            >
              收起
            </button>
          )}
        </div>
      </nav>

      {/* Corner floating pill while reading */}
      <div
        className={`fixed bottom-5 right-5 z-30 flex items-center gap-2 transition-all duration-400 ${
          reading && !dockExpanded ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            sfx.portal();
            setOverviewOpen(true);
          }}
          className="glass hidden rounded-full px-3 py-2 text-[0.74rem] text-ice transition hover:border-ice/70 sm:inline-flex"
        >
          全景 M
        </button>
        <button
          type="button"
          onClick={() => {
            sfx.tick();
            setDockExpanded(true);
          }}
          className="glass rounded-full px-3.5 py-2 text-[0.76rem] text-fg/88 transition hover:border-lamp/65 hover:text-lamp"
        >
          地图 · {WORLDS[cur].shortLabel}
        </button>
        <button
          type="button"
          onClick={scrollTopCur}
          className="glass grid h-9 w-9 place-items-center rounded-full text-[0.88rem] text-lamp transition hover:border-lamp/70 hover:bg-lamp hover:text-void"
          aria-label="回到首屏"
        >
          ↑
        </button>
      </div>

      <p
        className={`t-meta pointer-events-none fixed bottom-6 right-9 z-20 hidden text-[0.7rem] text-fg/40 transition-opacity duration-500 xl:block ${
          reading ? 'opacity-0' : 'opacity-100'
        }`}
      >
        ← → 切换，M 全景，<span data-palette-key>Ctrl K</span> 索引
      </p>

      {/* Overview map */}
      <SpatialOverview
        open={overviewOpen}
        currentId={WORLDS[cur].id}
        onClose={() => setOverviewOpen(false)}
        onSelect={(id) => {
          setOverviewOpen(false);
          go(id);
        }}
      />
    </div>
  );
}
