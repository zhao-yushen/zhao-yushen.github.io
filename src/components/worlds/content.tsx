import { useEffect, useRef, type ReactNode } from 'react';
import type { WorldProps } from './Worlds';
import TraceDemo from './TraceDemo';
import GlassBridge from './GlassBridge';
import Coverflow from './Coverflow';
import { CapabilityAndPipeline, HomeCommandDeck, TechStackMarquee } from './HomeCommandDeck';
import ResearchLab from './ResearchLab';
import { DeckCatalogReader, InsightCashRiver, PeerTraceCompareChart, RoleFastTrackBar } from './DataVisuals';
import { GlowTimeline, InsightConsole, NumberTicker, PipelineFlow, Reveal, SeaGateSimulator, SectionBar } from './Primitives';
import { works, cases, research, experience, about, decks, person, stats, resumeDossier } from '../../data/site';

/* ======================= shared optical pieces ======================= */

export function Screen({
  children,
  title,
  active = true,
  reflect = false,
  beam = false,
  className = '',
}: {
  children: ReactNode;
  title?: string;
  active?: boolean;
  reflect?: boolean;
  beam?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!active || !matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.transform = '';
      return;
    }
    let raf = 0,
      tx = 0,
      ty = 0,
      x = 0,
      y = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    };
    const loop = () => {
      x += (tx - x) * 0.065;
      y += (ty - y) * 0.065;
      el.style.transform = `rotateY(${x * -5.5}deg) rotateX(${y * 4}deg)`;
      el.style.setProperty('--sheen', `${50 + x * 56}%`);
      raf = requestAnimationFrame(loop);
    };
    addEventListener('pointermove', move, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
    };
  }, [active]);

  return (
    <div className={`[perspective:1500px] ${className}`}>
      <div ref={ref} className={`glass-screen ${reflect ? 'glass-screen--reflect' : ''} ${beam ? 'border-beam' : ''}`}>
        {title && (
          <div className="flex items-center gap-2 border-b border-ice/14 bg-[#0b1322]/90 px-4 py-2.5">
            <i className="h-2 w-2 rounded-full bg-fg/22" />
            <i className="h-2 w-2 rounded-full bg-fg/22" />
            <i className="h-2 w-2 rounded-full bg-ice/60" />
            <span className="t-meta ml-2 text-ice/85">{title}</span>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function Meta({ group, n, place }: { group: string; n: number; place: string }) {
  return (
    <div className="flex items-center gap-3 text-fg/80">
      <span className="t-meta text-ice">{group}</span>
      <span className="t-num text-[1.15rem] text-lamp">{String(n).padStart(2, '0')}</span>
      <span className="hairline w-14" />
      <span className="text-[0.8rem] tracking-[0.26em] text-fg/75">{place}</span>
    </div>
  );
}

function Title({ text, active, cn = false, className = '' }: { text: string; active: boolean; cn?: boolean; className?: string }) {
  return (
    <h2 tabIndex={-1} aria-label={text} className={`outline-none ${cn ? 't-cn-display' : 't-display'} ${className}`}>
      {[...text].map((c, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-visible align-bottom">
          <span
            className={`metal-text inline-block px-[0.02em] py-[0.06em] -mx-[0.02em] drop-shadow-[0_10px_32px_rgb(6_10_20/0.72)] ${
              active ? 'title-in' : 'title-out'
            }`}
            style={{ animationDelay: `${0.01 + i * 0.014}s` }}
          >
            {c === ' ' ? '\u00a0' : c}
          </span>
        </span>
      ))}
    </h2>
  );
}

type FigureItem = { value: number; decimals?: number; prefix?: string; u?: string; l: string };
function Figures({ items, active }: { items: FigureItem[]; active: boolean }) {
  return (
    <dl className="mt-7 grid max-w-[36rem] grid-cols-3 gap-2.5">
      {items.map((f) => (
        <div key={f.l} className="rounded-xl border border-fg/12 bg-void/58 px-3.5 py-3 backdrop-blur-md">
          <dd className="t-num whitespace-nowrap text-[clamp(1.6rem,2.4vw,2.45rem)] text-white">
            <NumberTicker value={f.value} decimals={f.decimals} prefix={f.prefix} active={active} />
            {f.u && <span className="ml-1 font-serif text-[0.44em] tracking-[0.06em] text-ice">{f.u}</span>}
          </dd>
          <dt className="mt-1.5 text-[0.72rem] leading-[1.45] text-fg/72">{f.l}</dt>
        </div>
      ))}
    </dl>
  );
}

function Cue({ text }: { text: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[4.35rem] left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 lg:bottom-[4.45rem]"
    >
      <span className="whitespace-nowrap rounded-full border border-ice/25 bg-void/78 px-3.5 py-0.5 text-[0.66rem] tracking-[0.2em] text-fg/85 backdrop-blur-md">
        {text}
      </span>
      <span className="relative hidden h-3.5 w-px overflow-hidden bg-ice/30 lg:block">
        <span className="cue-dot absolute left-0 top-0 block h-2 w-px bg-ice" />
      </span>
    </div>
  );
}

const Hero = ({ children }: { children: ReactNode }) => (
  <section className="relative flex min-h-[100svh] items-center pt-16 pb-20 lg:items-end lg:pb-[15.2vh]">{children}</section>
);

function Sheet({ children }: { children: ReactNode }) {
  return (
    <div className="relative z-10 pb-28 pt-6">
      <div className="shell">
        <article className="sheet px-[clamp(1.25rem,3.6vw,3.4rem)] py-4">{children}</article>
      </div>
    </div>
  );
}

function QDR({ id }: { id: string }) {
  const w = works.find((x) => x.id === id)!;
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {(
        [
          ['01 · PROBLEM', '要解决的问题', w.question],
          ['02 · APPROACH', '工程与研究做法', w.did],
          ['03 · EVIDENCE', '可核验结果', w.result],
        ] as const
      ).map(([code, k, v], i) => (
        <Reveal key={k} delay={i * 0.05}>
          <li className="bento-card glow-edge flex h-full flex-col p-5">
            <span className="t-meta text-[0.64rem] text-ice">{code}</span>
            <p className="mt-1 font-serif text-[1.06rem] text-lamp">{k}</p>
            <p className="t-body mt-3 text-[0.9rem] text-fg/82">{v}</p>
          </li>
        </Reveal>
      ))}
    </ol>
  );
}

function Terms({ list }: { list: { term: string; text: string }[] }) {
  return (
    <dl className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
      {list.map((l, i) => (
        <Reveal key={l.term} delay={i * 0.03}>
          <div className="bento-card glow-edge h-full p-4.5">
            <dt className="flex items-center gap-2 font-serif text-[1rem] text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-ice shadow-[0_0_8px_var(--color-ice)]" />
              {l.term}
            </dt>
            <dd className="t-body mt-2 text-[0.84rem] text-fg/72">{l.text}</dd>
          </div>
        </Reveal>
      ))}
    </dl>
  );
}

function Shots({ shots, title }: { shots: { src: string; alt: string; caption: string }[]; title: string }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {shots.map((m, i) => (
        <Reveal key={m.src} delay={i * 0.05} className={i === 0 ? 'md:col-span-2' : ''}>
          <figure>
            <div className="frame transition-transform duration-400 hover:-translate-y-0.5">
              <div className="frame-bar">
                <i /><i /><i />
                <span className="t-meta">{title}</span>
              </div>
              <img src={m.src} alt={m.alt} loading="lazy" decoding="async" className="w-full" />
            </div>
            <figcaption className="mt-3 flex gap-3 text-[0.82rem] text-fg/72">
              <span className="t-num text-ice">Fig. 0{i + 1}</span>
              {m.caption}
            </figcaption>
          </figure>
        </Reveal>
      ))}
    </div>
  );
}

function Links({ id, more }: { id: string; more?: string }) {
  const w = works.find((x) => x.id === id)!;
  return (
    <Reveal>
      <div className="bento-card glow-edge flex flex-wrap items-center justify-between gap-5 p-6">
        <p className="source-note max-w-[44em] text-fg/70">{w.boundary}</p>
        <div className="flex flex-wrap items-center gap-3">
          <a href={w.links[0].href} className="btn btn-lamp">
            {more ?? '阅读完整案例'} <span className="arrow" aria-hidden="true">↗</span>
          </a>
          {w.links[1] && (
            <a href={w.links[1].href} target="_blank" rel="noopener noreferrer" className="btn btn-cyan text-[0.88rem]">
              GitHub 源码 <span className="arrow" aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>
    </Reveal>
  );
}

const splitHero = 'shell grid items-end gap-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-10';

/* ======================= 书房 (OPEN ARCHITECTURAL CINEMA + COMPACT TELEMETRY STRIP) ======================= */
export function HomeWorld({ go, active }: WorldProps) {
  return (
    <>
      <Hero>
        <div className="shell grid items-end gap-8 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-10">
          {/* Left Identity & Action Column (lower third, leaving upper sky & right cliff study 100% open) */}
          <div>
            <p className="t-meta hero-copy mb-3.5 inline-flex items-center gap-2.5 rounded-full border border-ice/28 bg-void/70 px-3.5 py-1 text-[0.66rem] text-ice backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ice shadow-[0_0_8px_var(--color-ice)]" />
              QUANTITATIVE RESEARCH · ANALYTICS ENGINEERING
            </p>
            <h1 className="sr-only">
              {person.name}（{person.latin}）
            </h1>
            <div
              aria-hidden="true"
              className="t-cn-display text-[clamp(3.6rem,6.6vw,6.2rem)] leading-none tracking-[0.22em]"
            >
              {[...person.name].map((c, i) => (
                <span key={i} className="inline-block overflow-visible align-bottom">
                  <span
                    className="metal-text hero-char inline-block px-[0.03em] py-[0.06em] -mx-[0.03em] drop-shadow-[0_14px_38px_rgb(6_10_20/0.75)]"
                    style={{ animationDelay: `${0.12 + i * 0.08}s` }}
                  >
                    {c}
                  </span>
                </span>
              ))}
            </div>
            <div className="hero-copy max-w-[33rem]">
              <p className="t-signature mt-2.5 text-[clamp(1.65rem,2.1vw,2.1rem)] text-lamp [text-shadow:0_4px_24px_rgb(8_12_22/0.92)]">
                {person.latin}
              </p>
              <p className="t-cn-sub mt-3.5 text-[clamp(1.24rem,1.82vw,1.68rem)] text-white [text-shadow:0_6px_30px_rgb(6_10_20/0.78)]">
                {person.tagline.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </p>
              <p className="t-body mt-3 max-w-[29em] text-[0.9rem] text-fg/85 [text-shadow:0_2px_16px_rgb(6_10_20/0.9)]">
                {person.intro}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <button type="button" onClick={() => go('peertrace')} className="btn btn-lamp">
                  进入作品展 <span className="arrow" aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('toggle-overview'))}
                  className="btn btn-cyan"
                >
                  3D 全景 <kbd className="mono ml-1 text-[0.7rem]">M</kbd>
                </button>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-dossier'))}
                  className="btn btn-glass"
                >
                  一页纸档案 PDF
                </button>
              </div>
            </div>
          </div>

          {/* Right bottom: Compact expandable telemetry strip leaving the entire cliffside glass study open above it! */}
          <div className="hidden lg:block lg:self-end">
            <HomeCommandDeck go={go} />
          </div>
        </div>
        <Cue text="向下滚动 · 访客路线、能力雷达、AI 工程管线与完整履历" />
      </Hero>

      <Sheet>
        {/* Mobile embedded Command Deck */}
        <div className="py-4 lg:hidden">
          <div className="overflow-hidden rounded-2xl border border-ice/20 bg-void/90">
            <HomeCommandDeck go={go} />
          </div>
        </div>

        {/* 00 · 30-Second Visitor Perspective Router */}
        <section className="sheet-section">
          <RoleFastTrackBar go={go} />
        </section>

        {/* 01 · Identity & Quantitative Telemetry */}
        <section className="sheet-section" id="about">
          <SectionBar index="01" code="PROFILE & EVIDENCE" title="关于我与量化实证" right="战略咨询 · 行业研究 · 商业分析 · 2027 届硕士" />
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.25fr)]">
            <div className="bento-card glow-edge tech-grid flex flex-col justify-between p-6">
              <div>
                <p className="t-cn-display metal-text text-[clamp(1.9rem,3vw,2.8rem)]">保持好奇，把问题做透。</p>
                <div className="mt-4 space-y-3">
                  {about.lines.map((l) => (
                    <p key={l} className="t-lead text-[0.98rem] text-fg/88">
                      {l}
                    </p>
                  ))}
                </div>
              </div>
              <div className="mt-5">
                <TechStackMarquee />
              </div>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2">
              {stats.map((st, idx) => (
                <Reveal key={st.label} delay={idx * 0.05}>
                  <div className="bento-card glow-edge flex h-full flex-col justify-between p-5">
                    <div>
                      <span className="t-meta text-[0.64rem] text-ice">VERIFIED METRIC · 0{idx + 1}</span>
                      <dd className="t-num mt-2 text-[clamp(2rem,2.8vw,2.65rem)] text-white">
                        <NumberTicker value={st.value} decimals={st.decimals} prefix={st.prefix} active={active} />
                        <span className="ml-1 font-serif text-[0.44em] text-lamp">{st.suffix}</span>
                      </dd>
                      <dt className="mt-1.5 text-[0.88rem] text-fg/92">{st.label}</dt>
                    </div>
                    <p className="mt-3 border-t border-fg/10 pt-2.5 text-[0.74rem] leading-[1.55] text-dim">{st.source}</p>
                  </div>
                </Reveal>
              ))}
            </dl>
          </div>

          {/* Verified Education & Skills Matrix (synced from latest resume) */}
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.25fr)]">
            <div className="bento-card glow-edge p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="t-meta text-ice">EDUCATION · 教育背景</span>
                <span className="mono rounded-full border border-lamp/35 bg-lamp/10 px-2.5 py-0.5 text-[0.66rem] text-lamp">
                  GPA 4.09 / 5.0 · 班级前二
                </span>
              </div>
              <div className="mt-4 space-y-4">
                {resumeDossier.education.map((edu) => (
                  <div key={edu.school} className="rounded-xl border border-fg/10 bg-void/55 p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-serif text-[1.06rem] text-white">
                        {edu.school}
                        <span className="ml-2 font-sans text-[0.82rem] text-ice">{edu.degree}</span>
                      </p>
                      <span className="mono text-[0.68rem] text-dim">{edu.when}</span>
                    </div>
                    <ul className="mt-2.5 space-y-1.5 text-[0.82rem] leading-[1.68] text-fg/78">
                      {edu.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="bento-card glow-edge p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="t-meta text-ice">SKILLS &amp; CREDENTIALS · 专业技能与证书</span>
                <span className="mono text-[0.66rem] text-fg/58">初级会计职称 · CET-4</span>
              </div>
              <dl className="mt-4 space-y-2.5">
                {resumeDossier.skills.map((s) => (
                  <div
                    key={s.group}
                    className="grid gap-1.5 rounded-xl border border-fg/8 bg-void/50 px-3.5 py-2.5 sm:grid-cols-[6rem_1fr] sm:items-baseline sm:gap-3"
                  >
                    <dt className="font-serif text-[0.86rem] text-lamp">{s.group}</dt>
                    <dd className="text-[0.82rem] leading-[1.65] text-fg/82">{s.items}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* 02 · Capability Radar & AI-Native Engineering Pipeline */}
        <section className="sheet-section">
          <SectionBar index="02" code="CAPABILITY & WORKFLOW" title="五维能力雷达与 AI 工程闭环" right="人机协同 · 零幻觉校验" />
          <CapabilityAndPipeline />
        </section>

        {/* 03 · Experience Timeline */}
        <section className="sheet-section">
          <SectionBar index="03" code="TRACK RECORD" title="实习经历与三级政府委托研究" right="国家 · 省 · 市委托 · 战略咨询 · 财税实务" />
          <GlowTimeline items={experience} />
        </section>

        {/* 04 · Direct Warp & Contact */}
        <section className="sheet-section">
          <div className="bento-card glow-edge tech-grid flex flex-wrap items-end justify-between gap-6 p-7">
            <div>
              <p className="t-meta text-ice">OPEN TO STRATEGY · RESEARCH · ANALYTICS ROLES · 2027 届硕士</p>
              <p className="t-cn-display mt-2 text-[clamp(1.65rem,2.8vw,2.5rem)] text-white">有值得一起研究的问题，欢迎来找我。</p>
              <div className="mt-4 flex flex-wrap gap-2 text-[0.78rem]">
                {[
                  ['peertrace', 'PeerTrace 财报溯源'],
                  ['insightflow', 'InsightFlow 经营分析'],
                  ['industry', '钨·钼产业链 PPT'],
                  ['sea', 'SEA Scout 风控'],
                  ['research', 'SSCI 研究方法'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => go(id)}
                    className="rounded-full border border-fg/14 bg-void/70 px-3 py-1 text-fg/82 transition hover:border-ice hover:text-ice"
                  >
                    {label} →
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a className="btn btn-cyan" href={`mailto:${person.email}`}>
                {person.email} <span className="arrow" aria-hidden="true">↗</span>
              </a>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open-dossier'))}
                className="btn btn-glass"
              >
                一页纸档案 PDF
              </button>
              <a className="btn btn-lamp" href={person.github} target="_blank" rel="noopener noreferrer">
                GitHub · zhao-yushen <span className="arrow" aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
          <p className="mt-6 text-[0.74rem] tracking-[0.08em] text-fg/42">
            © 2026 {person.name}　景观插画由 AI 生成，作品截图与实证边界均逐项注明
          </p>
        </section>
      </Sheet>
    </>
  );
}

/* ======================= PeerTrace ======================= */
export function PeerTraceWorld({ active }: WorldProps) {
  const w = works.find((x) => x.id === 'peertrace')!,
    c = cases.peertrace;
  return (
    <>
      <Hero>
        <div className={splitHero}>
          <div>
            <Meta group="产品工程" n={1} place="晨光山谷" />
            <Title text="PeerTrace" active={active} className="mt-3 text-[clamp(2.7rem,4.7vw,4.55rem)]" />
            <p className="t-lead mt-4 max-w-[24em] text-[clamp(1.05rem,1.4vw,1.26rem)] text-white/92">{w.line}</p>
            <Figures
              active={active}
              items={[
                { value: 96.4, decimals: 1, u: '%', l: 'A 股留出年报读取准确率（94.9–96.4%）' },
                { value: 90, u: '项', l: '自动抽取财务与税负指标' },
                { value: 0, u: '次', l: '全离线规则引擎 · 零联网' },
              ]}
            />
          </div>
          <Screen active={active} beam title="PEERTRACE · LIVE AUDIT ENGINE" className="hidden lg:block">
            <div className="p-5">
              <TraceDemo active={active} />
            </div>
          </Screen>
        </div>
        <Cue text="向下滚动 · 查看架构管线、界面实录与 8 维分析体系" />
      </Hero>

      <Sheet>
        <div className="py-4 lg:hidden">
          <div className="bento-card p-4">
            <TraceDemo active={active} />
          </div>
        </div>

        <section className="sheet-section">
          <SectionBar index="01" code="PIPELINE ARCHITECTURE" title="全离线四段式核验管线" right="首次解析 10–30s · 缓存复读 <1s" />
          <PipelineFlow
            steps={[
              { code: 'STEP 01 · PARSE', title: 'PDF 财报定位解析', detail: '拖入多家上市公司年报，自动锁定合并三大表与附注坐标。', accent: 'ice' },
              { code: 'STEP 02 · EXTRACT', title: '90 项指标规则抽取', detail: '不依赖大模型幻觉，通过确定性财务规则对齐口径，输出杜邦/共同比/税负。', accent: 'ice' },
              { code: 'STEP 03 · AUDIT', title: '36 项勾稽与红圈核对', detail: '低置信度项自动打红圈、衍生比率打虚线圈，J/K/Enter 键盘直追原页核验。', accent: 'proof' },
              { code: 'STEP 04 · EXPORT', title: '多格式可编辑交付', detail: '一键导出离线 HTML、10 表真实公式 Excel 底稿、Stata 面板、Word 简报与 PPT。', accent: 'lamp' },
            ]}
          />
          <div className="mt-5">
            <QDR id="peertrace" />
          </div>
        </section>

        <section className="sheet-section">
          <SectionBar index="02" code="LIVE BENCHMARK OUTPUT" title="三企真实财报对标数据仪与界面实录" right="茅台 · 五粮液 · 泸州老窖 2025 年报" />
          <div className="mb-6">
            <PeerTraceCompareChart />
          </div>
          <Shots title="PeerTrace 本地界面" shots={w.media.map((m) => ({ src: m.src, alt: m.alt, caption: m.caption }))} />
        </section>

        <section className="sheet-section">
          <SectionBar index="03" code="ANALYTICAL COVERAGE" title="报告回答的 8 大核心维度" right="中英双语界面与产出" />
          <Terms list={c.sections[2].list!} />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="bento-card glow-edge p-5">
              <span className="t-meta text-ice">TRACEABILITY</span>
              <p className="mt-1 font-serif text-[1.06rem] text-white">{c.sections[1].heading}</p>
              <p className="t-body mt-2.5 text-[0.88rem] text-fg/78">{c.sections[1].body}</p>
            </div>
            <div className="bento-card glow-edge p-5">
              <span className="t-meta text-lamp">DELIVERABLES</span>
              <p className="mt-1 font-serif text-[1.06rem] text-white">{c.sections[3].heading}</p>
              <p className="t-body mt-2.5 text-[0.88rem] text-fg/78">{c.sections[3].body}</p>
            </div>
          </div>
        </section>

        <section className="sheet-section">
          <Links id="peertrace" />
        </section>
      </Sheet>
    </>
  );
}

/* ======================= InsightFlow (32/68 OVERSIZED FLOATING GLACIER CINEMA) ======================= */
export function InsightWorld({ active }: WorldProps) {
  const w = works.find((x) => x.id === 'insightflow')!,
    c = cases.insightflow;
  return (
    <>
      <Hero>
        <div className="shell grid items-end gap-8 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1.38fr)] lg:gap-10">
          <div>
            <Meta group="产品工程" n={2} place="冰川湖" />
            <Title text="InsightFlow" active={active} className="mt-3 text-[clamp(2.15rem,3.3vw,3.15rem)]" />
            <p className="t-lead mt-4 text-[1.06rem] text-white/92">{w.line}</p>
            <dl className="mt-6 space-y-2.5">
              {[
                { value: 106, u: '万行', l: 'UCI 真实公开账本验证 · 对账零误差' },
                { value: 6.5, decimals: 1, u: '%', l: '营收预测 WAPE · 较基准降 55%' },
                { value: 0.79, decimals: 2, u: '', l: '跨期验证客户流失预测 AUC' },
              ].map((f) => (
                <div key={f.l} className="flex items-baseline justify-between gap-4 rounded-xl border border-fg/12 bg-void/65 px-4 py-2.5 backdrop-blur-md">
                  <dt className="text-[0.75rem] text-fg/74">{f.l}</dt>
                  <dd className="t-num shrink-0 text-[1.6rem] text-white">
                    <NumberTicker value={f.value} decimals={f.decimals} active={active} />
                    {f.u && <span className="ml-1 font-serif text-[0.46em] text-ice">{f.u}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <Screen active={active} beam reflect className="mb-6 hidden lg:block">
            <InsightConsole active={active} />
          </Screen>
        </div>
        <Cue text="向下滚动 · 动态资金河、利润沙盘与四段实录" />
      </Hero>

      <Sheet>
        <div className="py-4 lg:hidden">
          <div className="overflow-hidden rounded-2xl border border-ice/20 bg-void/90">
            <InsightConsole active={active} />
          </div>
        </div>

        <section className="sheet-section">
          <SectionBar index="01" code="CASH RIVER & PROFIT BRIDGE" title="动态资金河与利润护栏沙盘" right="£1.76M 毛额流向拆解 · 价格 × 销量 × 成本" />
          <div className="mb-5">
            <InsightCashRiver />
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.82fr)]">
            <GlassBridge />
            <div className="flex flex-col gap-4">
              <div className="bento-card glow-edge flex-1 p-5">
                <span className="t-meta text-ice">REAL-LEDGER BENCHMARK</span>
                <p className="mt-1 font-serif text-[1.1rem] text-white">106 万行真实账本验证</p>
                <p className="t-body mt-2.5 text-[0.88rem] text-fg/80">{c.sections[1].body}</p>
              </div>
              <div className="bento-card glow-edge flex-1 p-5">
                <span className="t-meta text-lamp">METRIC GOVERNANCE</span>
                <p className="mt-1 font-serif text-[1.1rem] text-white">修复的三类真实口径陷阱</p>
                <p className="t-body mt-2.5 text-[0.88rem] text-fg/80">{c.sections[2].body}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="sheet-section">
          <SectionBar index="02" code="LIVE MODULE CAPTURES" title="四大核心驾驶舱实录" right="悬停自动播放 · 可复现模拟数据" />
          <div className="grid gap-5 sm:grid-cols-2">
            {[
              ['profit', '利润桥接：价格 / 销量 / 结构 / 成本逐项相加'],
              ['decision', '概率决策实验室：Monte Carlo 与 245 组方案搜索'],
              ['markets', '全球市场地球仪：拖动点选区域下钻明细'],
              ['pricing', '定价实验室：由历史订单估计价格弹性与利润边际'],
            ].map(([k, l], i) => (
              <Reveal key={k} delay={i * 0.05}>
                <figure>
                  <div className="frame" data-cursor="悬停播放">
                    <video
                      className="aspect-video w-full"
                      src={`/media/insightflow/video/${k}.mp4`}
                      poster={`/media/insightflow/video/${k}.webp`}
                      muted
                      loop
                      playsInline
                      preload="none"
                      aria-label={l}
                      onPointerEnter={(e) => e.currentTarget.play().catch(() => {})}
                      onPointerLeave={(e) => e.currentTarget.pause()}
                    />
                  </div>
                  <figcaption className="mt-2.5 flex gap-3 text-[0.82rem] text-fg/74">
                    <span className="t-num text-ice">0{i + 1}</span>
                    {l}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="sheet-section">
          <SectionBar index="03" code="DECISION CAPABILITIES" title="7 项核心经营决策能力" right="口径统一 · 置信区间显式化" />
          <Terms list={c.sections[0].list!} />
          <div className="mt-5">
            <QDR id="insightflow" />
          </div>
        </section>

        <section className="sheet-section">
          <Links id="insightflow" />
        </section>
      </Sheet>
    </>
  );
}

/* ======================= SEA Scout (REVERSED MOONLIT LIGHTHOUSE COMPOSITION) ======================= */
export function SeaWorld({ active }: WorldProps) {
  const w = works.find((x) => x.id === 'sea')!,
    c = cases.sea;
  return (
    <>
      <Hero>
        <div className="shell grid items-end gap-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12">
          {/* LEFT: Risk Gate Simulator & Live Audit Terminal */}
          <Screen active={active} beam className="order-2 hidden lg:order-1 lg:block">
            <SeaGateSimulator active={active} />
          </Screen>

          {/* RIGHT: Moonlit Lighthouse Narrative Column */}
          <div className="order-1 lg:order-2 lg:text-right">
            <div className="flex items-center gap-3 text-fg/80 lg:justify-end">
              <span className="text-[0.8rem] tracking-[0.26em] text-fg/75">月夜群岛</span>
              <span className="hairline w-14" />
              <span className="t-num text-[1.15rem] text-lamp">03</span>
              <span className="t-meta text-ice">产品工程</span>
            </div>
            <Title text="SEA Scout" active={active} className="mt-3 text-[clamp(2.8rem,4.85vw,4.7rem)]" />
            <p className="t-lead mt-4 max-w-[25em] text-[clamp(1.05rem,1.4vw,1.26rem)] text-white/92 lg:ml-auto">{w.line}</p>
            <div className="lg:flex lg:justify-end">
              <Figures
                active={active}
                items={[
                  { value: 3, u: '道', l: '数据 · 资金 · 扩张前置风控' },
                  { value: 100, u: '%', l: '完全离线运行，不调用大模型' },
                  { value: 0, u: '容忍', l: '导入任一失败整批原子回滚' },
                ]}
              />
            </div>
          </div>
        </div>
        <Cue text="向下滚动 · 查看受控风控状态机与演示审计报告" />
      </Hero>

      <Sheet>
        <div className="py-4 lg:hidden">
          <div className="overflow-hidden rounded-2xl border border-ice/20 bg-void/90">
            <SeaGateSimulator active={active} />
          </div>
        </div>

        <section className="sheet-section">
          <SectionBar index="01" code="CONTROLLED STATE MACHINE" title="六阶段受控试销闭环" right="SHA-256 快照 · 人工审批闸门" />
          <PipelineFlow
            steps={[
              { code: 'NODE 01', title: '候选品证据采集', detail: '入库前校验字段映射与新增/变化/删除记录。', accent: 'ice' },
              { code: 'NODE 02', title: 'SHA-256 只读快照', detail: '原始文件留痕哈希，批导入任一出错整批回滚。', accent: 'ice' },
              { code: 'NODE 03', title: '利润与费率差异重算', detail: '平台规则更新先展示差异并重算 SKU 保本点。', accent: 'lamp' },
              { code: 'NODE 04', title: '人工资金审批闸门', detail: '总预算、分类预算与现金状态齐备方允许放行。', accent: 'proof' },
              { code: 'NODE 05', title: '小额试销与外包验收', detail: '将选品、样品、任务验收与试销规模绑定输出。', accent: 'ice' },
              { code: 'NODE 06', title: '订单对账与扩张复核', detail: '结合真实订单与库存现金流决定是否继续扩张。', accent: 'lamp' },
            ]}
          />
          <div className="mt-5">
            <QDR id="sea" />
          </div>
        </section>

        <section className="sheet-section">
          <SectionBar index="02" code="AUDIT REPORT OUTPUT" title="合成数据演示审计报告" right="谨慎小测 / 证据未通过 / 淘汰" />
          <Shots title="SEA Scout 演示报告" shots={w.media.map((m) => ({ src: m.src, alt: m.alt, caption: m.caption }))} />
        </section>

        <section className="sheet-section">
          <Links id="sea" />
        </section>
      </Sheet>
    </>
  );
}

/* ======================= 钨、钼产业链 ======================= */
export function IndustryWorld({ active }: WorldProps) {
  const w = works.find((x) => x.id === 'industry')!,
    c = cases.industry;
  const pick = (d: (typeof decks)[number], idx: number[]) => idx.map((k) => ({ ...d.slides[k], deck: d.name }));
  const slides = [...pick(decks[0], [0, 1, 2, 5, 6, 7]), ...pick(decks[1], [0, 1, 5, 7])];

  return (
    <>
      <section className="relative flex min-h-[100svh] flex-col justify-end pb-[12vh] pt-20">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <Meta group="行业研究" n={2} place="风沙荒原" />
              <Title text="钨、钼产业链研究" cn active={active} className="mt-2.5 text-[clamp(2.3rem,4.5vw,4.3rem)]" />
            </div>
            {/* Verbatim Dual-Metal Intelligence Telemetry Strip */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                ['79%', '中国控全球钨产量'],
                ['+198%', '钨出口额剪刀差'],
                ['46%', '中国控全球钼储量'],
                ['2029', '沙坪沟钼供给分水岭'],
              ].map(([val, lbl]) => (
                <div key={lbl} className="rounded-xl border border-fg/14 bg-void/70 px-3 py-2 backdrop-blur-md">
                  <p className="t-num text-[1.35rem] text-lamp">{val}</p>
                  <p className="text-[0.68rem] text-fg/72">{lbl}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6" data-no-drag>
            <Coverflow slides={slides} active={active} />
          </div>
        </div>
      </section>

      <Sheet>
        <section className="sheet-section">
          <SectionBar index="01" code="FOUR-PILLAR FRAMEWORK" title="四维产业链研究框架" right="2 × 14 页 · 逐页标明公开信源与估算口径" />
          <PipelineFlow
            steps={[
              { code: 'PILLAR 01', title: '资源供给与产能辨析', detail: '核对 USGS / 自然资源部指标、原生与伴生双轨、三量换算还原真实体量。', accent: 'ice' },
              { code: 'PILLAR 02', title: '价格复盘与价值解剖', detail: '拆解原料成本占比（APT 93%）、加工毛利分化与内外盘 2.5–3× 价墙。', accent: 'lamp' },
              { code: 'PILLAR 03', title: '出口管制与竞争博弈', detail: '追踪两阶段精准纳管 80 家日企后的量额剪刀差、高端刀片逆差与靶材突破。', accent: 'proof' },
              { code: 'PILLAR 04', title: '需求跃迁与企业路径', detail: '锚定光伏钨丝 / AI 微钻 / 2029 沙坪沟分水岭，分类梳理标杆企业突围泳道。', accent: 'ice' },
            ]}
          />
          <div className="mt-5">
            <QDR id="industry" />
          </div>
        </section>

        <section className="sheet-section">
          <SectionBar index="02" code="INTERACTIVE DECK CATALOG" title="两份 14 页完整目录（点击任意页直开 2.4× 放大镜）" right="20 页核心论点 · 全屏精读" />
          <DeckCatalogReader />
        </section>

        <section className="sheet-section">
          <Links id="industry" more="进入放大镜逐页精读" />
        </section>
      </Sheet>
    </>
  );
}

/* ======================= 研究 (PANORAMIC HORIZON + FULL-WIDTH LAB STAGE) ======================= */
export function ResearchWorld({ active }: WorldProps) {
  return (
    <>
      <section className="relative flex min-h-[100svh] flex-col justify-end pb-[14.8vh] pt-20">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <Meta group="学术研究" n={1} place="峡谷" />
              <Title text="问题，先于答案。" cn active={active} className="mt-2.5 text-[clamp(2.5rem,5vw,4.8rem)]" />
            </div>
            <p className="t-body max-w-[28em] rounded-xl border border-fg/14 bg-void/65 px-4 py-3 text-[0.86rem] text-fg/88 backdrop-blur-md">
              {research.status}
            </p>
          </div>

          <Screen active={active} beam className="mt-6">
            <ResearchLab wide />
          </Screen>
        </div>
        <Cue text="向下滚动 · 查看三大议题方法细目与可证伪研究路径" />
      </section>

      <Sheet>
        <div className="py-4 lg:hidden">
          <div className="overflow-hidden rounded-2xl border border-ice/20 bg-void/90">
            <ResearchLab />
          </div>
        </div>

        <section className="sheet-section">
          <SectionBar index="01" code="UNDER-REVIEW TOPICS" title="三篇 SSCI 一区在审论文 · 议题与方法" right="仅展示公开方法框架" />
          <div className="grid gap-4 lg:grid-cols-3">
            {research.topics.map((t, i) => (
              <Reveal key={t.id} delay={i * 0.06}>
                <article className="bento-card glow-edge flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <span className="t-num text-[2rem] text-lamp">0{i + 1}</span>
                      <span className="t-meta text-[0.68rem] text-ice">{t.area}</span>
                    </div>
                    <h4 className="mt-2 font-serif text-[1.25rem] leading-snug text-white">{t.question}</h4>
                    <p className="t-body mt-3 text-[0.88rem] text-fg/78">{t.body}</p>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-1.5 border-t border-fg/10 pt-3.5" aria-label="方法与数据">
                    {t.methods.map((m) => (
                      <li key={m} className="mono rounded-md border border-ice/22 bg-ice/[0.07] px-2.5 py-0.5 text-[0.68rem] text-ice">
                        {m}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="sheet-section">
          <SectionBar index="02" code="FALSIFIABLE WORKFLOW" title="让问题可以被反驳 · 五步实证闭环" right="证据忠实 · 稳健可复现" />
          <ol className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {research.path.map((p, i) => (
              <Reveal key={p.step} delay={i * 0.04}>
                <li className="bento-card glow-edge flex h-full flex-col justify-between p-5">
                  <span className="t-num text-[1.85rem] text-ice">0{i + 1}</span>
                  <div className="mt-4">
                    <p className="font-serif text-[1.06rem] text-white">{p.step}</p>
                    <p className="mt-1.5 text-[0.8rem] leading-[1.6] text-fg/68">{p.note}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
          <div className="mt-6 flex justify-end">
            <a href="/research.html" className="btn btn-cyan">
              打开独立研究专页 <span className="arrow" aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </Sheet>
    </>
  );
}
