import { useEffect, useRef, useState } from 'react';
import type { WorldProps } from './Worlds';
import Coverflow from './Coverflow';
import { PRICE, dunes } from './dunes';
import { Spot, StoryFrame, near, useStory } from './useStory';
import { decks } from '../../data/site';
import { sfx } from '../../lib/sfx';

// 钨、钼: the camera travels sideways past monuments of numbers. Words arrive from the right and leave to the left.

const slides = decks.flatMap((d) => (d.id === 'tungsten' ? [0, 1, 2, 3, 5, 6, 7] : [0, 1, 5, 7]).map((k) => ({ ...d.slides[k], deck: d.name })));

export function IndustryStory({ active }: WorldProps) {
  const s = useStory(active, dunes, (d) => `translate3d(${d * 62}vw, 0, 0)`);
  const [month, setMonth] = useState(0);
  const touched = useRef(false);

  // Arriving at the price dune, the marker walks over it once.
  useEffect(() => {
    if (s.shot !== 1 || touched.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setMonth(4);
    let n = 0;
    setMonth(0);
    const t = setInterval(() => {
      if (touched.current || n >= PRICE.length - 1) return clearInterval(t);
      setMonth(++n);
    }, 330);
    return () => clearInterval(t);
  }, [s.shot]);

  // The last number lies under sand until somebody brushes it off.
  const [bare, setBare] = useState(false);
  const hand = useRef<[number, number] | null>(null),
    heard = useRef(0);
  const uncover = () => {
    dunes.cleared = true;
    setBare(true);
    sfx.sweep(0.25, 0.5);
  };
  const sweep = (e: React.PointerEvent) => {
    const b = s.pin.current!.getBoundingClientRect(),
      p: [number, number] = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height];
    if (hand.current) {
      dunes.brush(hand.current, p);
      const t = performance.now(),
        far = Math.hypot(p[0] - hand.current[0], p[1] - hand.current[1]);
      if (far > 0.006 && t - heard.current > 110) {
        heard.current = t;
        sfx.sweep(0.35 + Math.min(0.5, far * 6), 0.12);
      }
      if (dunes.cleared && !bare) uncover();
    }
    hand.current = p;
  };
  const known = bare || s.flat;

  const now = PRICE[month];
  const walk = useRef<HTMLDivElement>(null);
  // the slider lies exactly under the crest, so the pointer and the marker stay together
  s.everyFrame.current = (_at, W) => {
    if (!walk.current) return;
    walk.current.style.left = `${dunes.toScreen(...dunes.point(0))[0] * W - 1}px`;
    walk.current.style.right = `${(1 - dunes.toScreen(...dunes.point(PRICE.length - 1))[0]) * W - 1}px`;
  };
  const ridge = () => near(dunes.at - 1);
  const words = 'shell pointer-events-none absolute inset-0 mx-auto flex flex-col';

  return (
    <StoryFrame s={s} className="st-dunes">
      <div aria-hidden="true" className="st-shade pointer-events-none absolute inset-0" />

      <section {...s.panel(0)} className={`${words} justify-end pb-[15svh] lg:pb-[14svh]`}>
        <p className="text-[0.9rem] text-[#ffe6c4]">钨、钼产业链研究，两份行业报告，各 14 页</p>
        <h2 tabIndex={-1} className="st-title mt-3 text-[clamp(1.65rem,min(3.5vw,5.9svh),3.35rem)] outline-none">
          <span className="block">全球近八成的钨出自中国。</span>
          <span className="block">
            高端刀片，<span className="block sm:inline">为什么还要靠进口？</span>
          </span>
        </h2>
        <p className="mt-4 text-[0.8rem] text-white/75">中国占全球钨矿产量 78.8%，储量 53%。来源：USGS 2026</p>
      </section>

      <section {...s.panel(1)} className={`${words} pt-[13svh] lg:pt-[15svh]`}>
        <h2 className="st-title text-[clamp(1.8rem,min(3.1vw,5.2svh),3rem)] ">
          <span className="block">不到两年，</span>
          <span className="block">价格翻过一座沙丘。</span>
        </h2>
        <p className="st-lead mt-4 max-w-[21em]">{s.flat ? '每吨 APT 的价格，单位万元。APT 是钨最常见的交易形态。' : '沙丘的高度，就是每吨 APT 的价格。APT 是钨最常见的交易形态。沿着脊线拖动，看每一段发生了什么。'}</p>
        {/* on a phone the peak's label sits right under these words, so the source goes to the foot of the dune */}
        <p className="absolute bottom-[4.4rem] left-[inherit] text-[0.76rem] text-white/75 lg:static lg:mt-3">来源：中钨在线、SMM、百川盈孚；时间点不等距</p>
        {s.flat && (
          <ol className="mt-6 grid max-w-[30rem] grid-cols-3 gap-x-6 gap-y-2 text-[0.9rem]">
            {PRICE.map((p) => (
              <li key={p.when} className="flex justify-between gap-3">
                <span className="text-white/75">{p.when}</span>
                <span className="t-num">{p.p}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <div ref={walk} className={`absolute bottom-[9%] top-[36%] ${s.shot === 1 && !s.flat ? '' : 'pointer-events-none'}`} data-no-drag>
        <input
          type="range"
          min={0}
          max={PRICE.length - 1}
          value={month}
          disabled={s.shot !== 1}
          aria-label="沿着价格沙丘移动"
          aria-valuetext={`${now.when}，每吨 ${now.p} 万元，${now.note}`}
          onPointerDown={() => (touched.current = true)}
          onChange={(e) => {
            touched.current = true;
            setMonth(Number(e.target.value));
          }}
          className="ridge-range h-full w-full"
        />
      </div>
      {[0, 4, 8].map((i) => (
        <Spot key={i} s={s} id={`p${i}`} side="c" where={() => [...dunes.point(i), 0]} show={() => (month === i ? 0 : ridge())} className="ridge-tick">
          <span className="t-num">{PRICE[i].p} 万</span>
          <i />
        </Spot>
      ))}
      <Spot s={s} id="now" side="c" where={() => [...dunes.point(month), 0]} show={ridge} className="ridge-now">
        <span className="t-num text-[2.1rem] leading-none">
          {now.p}
          <small>万元</small>
        </span>
        <span className="text-[0.84rem]">{now.when}</span>
        <span className="ridge-note">{now.note}</span>
        <i />
      </Spot>

      <section {...s.panel(2)} className={`${words} justify-end pb-[13svh] lg:items-end lg:pb-[11.5svh]`}>
        <div className="lg:w-[33rem]">
        <h2 className="st-title text-[clamp(1.6rem,min(3.3vw,5.5svh),3.15rem)]">
          <span className="block">卖出去的少了近四分之一，</span>
          <span className="block">收回来的钱却近三倍。</span>
        </h2>
        <p className="st-lead mt-4 max-w-[33em]">
          {s.flat && '出口量 −23%，出口额 +198%。'}2026 年前 10 个月，中国出口钨品 9,946 吨，收入 128.5 亿元。出口管制压住的是初级原料，不是生意。
        </p>
        <p className="mt-3 text-[0.78rem] text-white/80">同比，不含刀具与卤钨灯。来源：海关总署</p>
        </div>
      </section>

      <section {...s.panel(3)} className={`${words} justify-end pb-[13svh] lg:justify-center lg:pb-0`}>
        <div className="lg:max-w-[29rem]">
          <h2 className="st-title text-[clamp(1.8rem,min(3.3vw,5.5svh),3.15rem)]">
            <span className="block">{known ? '缺的不是钨，' : '一片进口刀片，'}</span>
            <span className="block">{known ? '是磨成好刀片的本事。' : '能买几片国产的？'}</span>
          </h2>
          {!known && (
            <>
              <p className="st-lead mt-5">答案埋在这堆沙子下面。{s.story.narrow ? '用手指左右拂开它。' : '用鼠标来回拂几下。'}</p>
              <button type="button" className="btn st-btn pointer-events-auto mt-5" onClick={uncover} data-no-drag>
                直接揭开
              </button>
            </>
          )}
          <div hidden={!known} className={known ? 'st-arrive' : ''}>
          <p className="st-lead mt-5">一片进口刀片的均价，接近国产出口价的 3 倍。2025 年前 9 个月，硬质合金刀片进口 26.98 亿元，出口只有 19.44 亿元。</p>
          <p className="st-lead mt-3">所以报告的判断是：谁先把原料就地做成高端成品，谁才留得住这段差价。</p>
          <p className="mt-4 text-[0.78rem] text-white/75">来源：中国海关、机床工具协会</p>
          </div>
        </div>
      </section>

      <section {...s.panel(4)} className={`${words} justify-center gap-4 pb-[6svh] pt-14 lg:gap-6 lg:pb-0`}>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
          <h2 className="st-title text-[clamp(1.7rem,min(2.9vw,4.9svh),2.8rem)]">
            <span className="block">换成钼，问法不变，</span>
            <span className="block">答案变了。</span>
          </h2>
          <div className="max-w-[30rem]">
            <p className="st-lead">中国有全球 46% 的钼储量，却要净进口。供给真正松动，要等 2029 年沙坪沟达产。下面是两份报告的原页，点开可以放大读。</p>
            <a href="/work/industry-research.html" className="btn st-btn pointer-events-auto mt-4">
              逐页翻完两份报告
            </a>
          </div>
        </div>
        <div className="st-flow pointer-events-auto" data-no-drag>
          <Coverflow slides={slides} active={active && s.shot === 4} near={active && s.shot > 1} />
        </div>
      </section>

      {!known && (
        <div
          className={`st-sweep ${s.shot === 3 ? '' : 'pointer-events-none'}`}
          data-no-drag
          onPointerMove={sweep}
          onPointerDown={(e) => {
            hand.current = null;
            sweep(e);
          }}
          onPointerLeave={() => (hand.current = null)}
        />
      )}

      <nav aria-label="这一站的五屏" className="st-trail" data-on={s.shot > 0} data-no-drag>
        {['产量', '价格', '出口', '刀片', '钼'].map((l, k) => (
          <button key={l} type="button" aria-current={s.shot === k ? 'step' : undefined} onClick={() => s.jump(k)}>
            {l}
          </button>
        ))}
      </nav>
    </StoryFrame>
  );
}
