import { useEffect, useRef, useState } from 'react';
import type { WorldProps } from './Worlds';
import { valley } from './valley';
import { StoryFrame, useStory } from './useStory';
import { works } from '../../data/site';
import { sfx } from '../../lib/sfx';

// PeerTrace: pick a figure you doubt, then sink through the mist to the page it came from.
// The only station set in dark ink on a bright ground. Figures are those of page 56 of Wuliangye's 2025 annual report.

type Pick = 'rev' | 'gm' | 'gr';
const PICKS: Record<Pick, { name: string; value: string; unit?: string; peers: string; how: string; sum: { v: string; l: string }[]; op: string[]; open?: boolean; ring: string[]; note: string }> = {
  rev: {
    name: '营业收入',
    value: '40,529',
    unit: '百万元',
    peers: '茅台 168,838，泸州老窖 25,731',
    how: '这个数没有计算，是照着报表抄下来的。',
    sum: [{ v: '40,528,509,770.23', l: '合并利润表，营业收入，元' }],
    op: [],
    ring: ['rev-25'],
    note: '抄下来的数，和原页一分不差。',
  },
  gm: {
    name: '毛利率',
    value: '77.5%',
    peers: '茅台 91.2%，泸州老窖 86.6%',
    how: '这个数是由两行算出来的。',
    sum: [
      { v: '40,528.51', l: '营业收入，百万元' },
      { v: '9,101.96', l: '营业成本，百万元' },
    ],
    op: ['−', ') ÷ 40,528.51 = 77.5%'],
    open: true,
    ring: ['rev-25', 'cost-25'],
    note: '两个原始数都在这一页，圈在一起给你看。',
  },
  gr: {
    name: '收入增速',
    value: '−54.6%',
    peers: '茅台 −1.2%，泸州老窖 −17.5%',
    how: '这个数是由两列算出来的。',
    sum: [
      { v: '40,528.51', l: '2025 年，百万元' },
      { v: '89,175.18', l: '2024 年，百万元' },
    ],
    op: ['÷', '− 1 = −54.6%'],
    ring: ['rev-25', 'rev-24'],
    note: '上年数也在这一页，不用再翻 2024 年的年报。',
  },
};
const ORDER: Pick[] = ['rev', 'gm', 'gr'];
const PAGE: [string, string, string, string][] = [
  ['total', '一、营业总收入', '40,528,509,770.23', '89,175,178,322.70'],
  ['rev', '其中：营业收入', '40,528,509,770.23', '89,175,178,322.70'],
  ['a', '利息收入', '', ''],
  ['b', '已赚保费', '', ''],
  ['c', '手续费及佣金收入', '', ''],
  ['d', '二、营业总成本', '28,652,689,973.67', '45,321,474,085.74'],
  ['cost', '其中：营业成本', '9,101,956,953.59', '20,461,423,083.74'],
];

const Ring = ({ on, delay }: { on: boolean; delay: number }) => (
  <svg aria-hidden="true" viewBox="0 0 200 50" preserveAspectRatio="none" className={`ink-ring ${on ? 'is-on' : ''}`} style={{ transitionDelay: `${delay}ms` }}>
    <path pathLength={1} d="M28 12C70 1 150 0 184 14c20 10 10 26-30 31C104 51 34 49 12 34 -4 21 22 8 78 5" />
  </svg>
);

export function PeerStory({ active }: WorldProps) {
  const w = works.find((x) => x.id === 'peertrace')!;
  const s = useStory(active, valley, (d) => `translate3d(0, ${d * 78}vh, 0)`);
  const [pick, setPick] = useState<Pick>('gr');
  const [loaded, setLoaded] = useState(false);
  const p = PICKS[pick];

  useEffect(() => {
    if (s.shot >= 2) setLoaded(true); // the report is only fetched when the visitor gets close to it
  }, [s.shot]);

  // Page 56 is checked the way the tool itself is used: J and K walk through the figures, Enter puts the stamp on.
  const [checked, setChecked] = useState<Pick[]>([]);
  const [down, setDown] = useState('');
  const done = checked.length === ORDER.length;
  const act = useRef<(k: 'J' | 'K' | 'Enter') => void>(() => {});
  act.current = (k) => {
    if (k === 'Enter') {
      if (checked.includes(pick)) return setChecked(checked.filter((x) => x !== pick));
      setChecked([...checked, pick]);
      sfx.thud();
      return;
    }
    sfx.tick();
    setPick(ORDER[(ORDER.indexOf(pick) + (k === 'J' ? 1 : ORDER.length - 1)) % ORDER.length]);
  };
  useEffect(() => {
    if (!active || s.shot !== 2) return;
    // by position on the keyboard, so that a Chinese input method does not swallow the letters
    const name = (e: KeyboardEvent) => ({ KeyJ: 'J', KeyK: 'K', Enter: 'Enter' })[e.code] as 'J' | 'K' | 'Enter' | undefined;
    const press = (e: KeyboardEvent) => {
      const k = name(e),
        el = e.target as HTMLElement;
      if (!k || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]') || el.closest('input, textarea')) return;
      if (k === 'Enter' && el.closest('a, button') && !el.closest('.keys, .ink-tabs')) return;
      e.preventDefault();
      if (e.repeat) return;
      setDown(k);
      act.current(k);
    };
    const lift = () => setDown('');
    addEventListener('keydown', press);
    addEventListener('keyup', lift);
    return () => {
      removeEventListener('keydown', press);
      removeEventListener('keyup', lift);
      setDown('');
    };
  }, [active, s.shot]);

  // White lettering in the page header would vanish in the mist.
  useEffect(() => {
    const h = document.getElementById('site-header');
    h?.classList.toggle('is-ink', active && s.shot > 0);
    return () => h?.classList.remove('is-ink');
  }, [active, s.shot]);

  const words = 'shell pointer-events-none absolute inset-0 mx-auto flex flex-col items-center text-center';

  return (
    <StoryFrame s={s} className={`st-valley ${s.flat ? 'is-flat' : ''}`}>
      <section {...s.panel(0)} className={`${words} justify-end pb-[13svh] lg:pb-[12.5svh]`}>
        <p className="text-[0.95rem]">
          <span className="t-display mr-3 text-[1.35rem]">PeerTrace</span>
          {w.kind}
        </p>
        <h2 tabIndex={-1} className="st-title mt-3 text-[clamp(1.9rem,min(4.1vw,6.8svh),3.9rem)] outline-none">
          五粮液这三个数，<span className="block sm:inline">你敢直接用吗？</span>
        </h2>
        <p className="mt-3 text-[1rem]">点一个你想追问的，我们一起找到它的出处。</p>
        <div className="pointer-events-auto mt-6 grid w-full max-w-[62rem] grid-cols-3 lg:mt-8" data-no-drag>
          {(Object.keys(PICKS) as Pick[]).map((k) => (
            <button
              key={k}
              type="button"
              className="doubt"
              onClick={() => {
                sfx.tick();
                setPick(k);
                s.jump(1);
              }}
            >
              <span className="text-[0.92rem]">{PICKS[k].name}</span>
              <span className="doubt-value t-num">
                {PICKS[k].value}
                {PICKS[k].unit && <small>{PICKS[k].unit}</small>}
              </span>
              <span className="doubt-peers">{PICKS[k].peers}</span>
            </button>
          ))}
        </div>
      </section>

      <section {...s.panel(1)} className={`${words} justify-center`}>
        <p className="text-[1rem]">
          五粮液 2025 年{p.name}，{p.value}
          {p.unit}
        </p>
        <h2 className="st-title mt-3 text-[clamp(1.55rem,min(3.4vw,5.8svh),3.2rem)]">{p.how}</h2>
        <div className="mt-[7svh] flex flex-wrap items-start justify-center gap-x-6 gap-y-5">
          {p.open && <span className="ink-op t-num -mr-4">(</span>}
          {p.sum.map((x, i) => (
            <div key={x.l} className="flex items-start gap-x-6">
              {i > 0 && <span className="ink-op t-num">{p.op[0]}</span>}
              <p>
                <span className="ink-figure t-num">{x.v}</span>
                <span className="mt-2 block text-[0.88rem]">{x.l}</span>
              </p>
            </div>
          ))}
          {p.op[1] && <span className="ink-op t-num">{p.op[1]}</span>}
        </div>
        <p className="mt-[8svh] text-[0.95rem]">再往下，就是它们原来待的那一页。</p>
      </section>

      <section {...s.panel(2)} className={`${words} justify-center pt-10`}>
        <h2 className="st-title text-[clamp(1.6rem,min(2.7vw,4.5svh),2.55rem)]">{done ? '三个数，都核完了。' : '找到了，年报第56页。'}</h2>
        <div className="paper mt-6 w-full max-w-[56rem] text-left">
          <p className="paper-head">宜宾五粮液股份有限公司 2025 年度报告全文</p>
          <div className="flex items-end justify-between">
            <p className="font-serif text-[1.05rem] font-semibold">3、合并利润表</p>
            <p className="text-[0.82rem]">单位：元</p>
          </div>
          <table>
            <thead>
              <tr>
                <th scope="col">项目</th>
                <th scope="col">2025 年度</th>
                <th scope="col">2024 年度</th>
              </tr>
            </thead>
            <tbody>
              {PAGE.map(([id, name, a, b]) => (
                <tr key={id} className={p.ring.some((r) => r.startsWith(`${id}-`)) ? 'is-hit' : ''}>
                  <th scope="row">{name}</th>
                  <td>
                    {a}
                    {p.ring.includes(`${id}-25`) && <Ring key={pick} on={s.shot === 2} delay={350} />}
                  </td>
                  <td>
                    {b}
                    {p.ring.includes(`${id}-24`) && <Ring key={pick} on={s.shot === 2} delay={800} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {checked.includes(pick) && (
            <p key={pick} className="stamp">
              <span>{p.name}</span>
              <strong>已核对</strong>
            </p>
          )}
        </div>
        <p className="mt-5 text-[1rem]">
          {p.note}
          <span className="ml-2 text-[0.84rem] opacity-80">表格按原页重新排版，数字未改。</span>
        </p>
        <div className="pointer-events-auto mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[0.92rem] lg:gap-x-9" data-no-drag>
          <div className="ink-tabs flex gap-5">
            {ORDER.map((k) => (
              <button key={k} type="button" aria-pressed={pick === k} className={`ink-tab ${checked.includes(k) ? 'is-checked' : ''}`} onClick={() => (sfx.tick(), setPick(k))}>
                {PICKS[k].name}
                {checked.includes(k) && <span className="sr-only">，已核对</span>}
              </button>
            ))}
          </div>
          <div className="keys" role="group" aria-label="核对用的按键">
            {(
              [
                ['J', 'J', '下一个数'],
                ['K', 'K', '上一个数'],
                ['Enter', 'Enter', checked.includes(pick) ? '撤回' : '盖章'],
              ] as const
            ).map(([k, cap, what]) => (
              <button key={k} type="button" className={`key ${down === k ? 'is-down' : ''}`} onClick={() => act.current(k)}>
                <kbd>{cap}</kbd>
                <span>{what}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section {...s.panel(3)} className="shell pointer-events-none absolute inset-0 mx-auto grid grid-cols-1 content-center items-center gap-6 pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)] lg:gap-12">
        <div>
          <h2 className="st-title text-[clamp(1.7rem,min(2.9vw,4.9svh),2.75rem)]">
            <span className="block">约90项指标，</span>
            <span className="block">每一个都这样留底。</span>
          </h2>
          <p className="mt-4 max-w-[24em] text-[1rem] leading-[1.85]">
            在开发中没用过的 A 股年报上测试，读取准确率 94.9% 到 96.4%。读不准的数字会自己画上红圈，等人核对。不用大模型，全程不联网。
          </p>
          <p className="mt-3 max-w-[24em] text-[1rem] leading-[1.85]">这是它真正导出的报告，可以滚动。鼠标停在数字上，会显示出自哪一页。</p>
          <div className="pointer-events-auto mt-5 flex flex-wrap gap-3">
            <a href="/samples/peertrace-report.html" target="_blank" rel="noopener" className="btn btn-ink">
              单独打开报告
            </a>
            <a href={w.links[0].href} className="btn btn-inkline">
              读完整案例
            </a>
          </div>
        </div>
        <div className="paper paper--live pointer-events-auto" data-no-drag data-lenis-prevent>
          {loaded && <iframe src="/samples/peertrace-report.html" title="PeerTrace 导出的同业对标报告：贵州茅台、五粮液、海天味业" onLoad={(e) => e.currentTarget.contentDocument?.documentElement.setAttribute('data-theme', 'light')} />}
        </div>
      </section>

      <div aria-hidden="true" className="depth-line" data-on={s.shot === 1 || s.shot === 2}>
        {['结论', '算法', '原页', '报告'].map((l, k) => (
          <span key={l} className={s.shot === k ? 'is-on' : ''}>
            {l}
          </span>
        ))}
      </div>
    </StoryFrame>
  );
}
