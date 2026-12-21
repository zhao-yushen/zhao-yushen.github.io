import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { resumeDossier } from '../data/site';
import { sfx } from '../lib/sfx';

type BulletItem = { term?: string; text: string };

function buildMarkdownDossier(): string {
  const r = resumeDossier;
  const kpiLines = r.kpis.map((k) => `- **${k.value}**｜${k.label}（${k.note}）`).join('\n');
  const eduLines = r.education
    .map((e) => `### ${e.school} · ${e.degree}（${e.when}）\n${e.highlights.map((h) => `- ${h}`).join('\n')}`)
    .join('\n\n');
  const internLines = r.internships
    .map((i) => {
      const head = `### ${i.org}｜${i.role}（${i.when}）`;
      const ctx = i.context ? `\n*${i.context}*` : '';
      const bs = i.bullets.map((b: BulletItem) => `- ${b.term ? `**${b.term}**：` : ''}${b.text}`).join('\n');
      return `${head}${ctx}\n${bs}`;
    })
    .join('\n\n');
  const govLines = r.govResearch
    .map((g) => {
      const head = `### ${g.title}｜${g.role}（${g.when}）`;
      const sub = g.subtitle ? `\n*${g.subtitle}*` : '';
      const bs = g.bullets.map((b: BulletItem) => `- ${b.term ? `**${b.term}**：` : ''}${b.text}`).join('\n');
      return `${head}${sub}\n${bs}`;
    })
    .join('\n\n');
  const paperLines = r.papers
    .map((p) => `### ${p.title}（${p.status}）\n${p.bullets.map((b) => `- ${b}`).join('\n')}`)
    .join('\n\n');
  const prodLines = r.products
    .map(
      (p) =>
        `### ${p.name}（${p.badge}）\n${p.bullets
          .map((b: BulletItem) => `- ${b.term ? `**${b.term}**：` : ''}${b.text}`)
          .join('\n')}`,
    )
    .join('\n\n');
  const skillLines = r.skills.map((s) => `- **${s.group}**：${s.items}`).join('\n');

  return [
    `# ${r.name}（${r.latin}）`,
    `**${r.tracks}** · ${r.statusLine}`,
    `- 邮箱：${r.email}`,
    `- GitHub：${r.github}`,
    `- 作品集：https://${r.portfolioDisplay}`,
    ``,
    `> ${r.summary}`,
    ``,
    `## 核心指标`,
    kpiLines,
    ``,
    `## 教育背景`,
    eduLines,
    ``,
    `## 实习经历`,
    internLines,
    ``,
    `## 政府委托研究`,
    govLines,
    ``,
    `## 研究成果`,
    paperLines,
    ``,
    `## 独立产品`,
    prodLines,
    ``,
    `## 专业技能`,
    skillLines,
  ].join('\n');
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

export default function ExecutiveDossier() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const r = resumeDossier;

  useEffect(() => {
    setMounted(true);
    const onOpen = () => {
      sfx.portal();
      setOpen(true);
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest('[data-open-dossier]')) {
        e.preventDefault();
        sfx.portal();
        setOpen(true);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClose = () => setOpen(false);
    window.addEventListener('open-dossier', onOpen);
    window.addEventListener('close-dossier', onClose);
    window.addEventListener('open-palette', onClose);
    window.addEventListener('toggle-overview', onClose);
    document.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('open-dossier', onOpen);
      window.removeEventListener('close-dossier', onClose);
      window.removeEventListener('open-palette', onClose);
      window.removeEventListener('toggle-overview', onClose);
      document.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    const lenis = (window as any).__lenis;
    if (open) {
      lenis?.stop();
    } else {
      lenis?.start();
    }
  }, [open]);

  const handleCopyMd = async () => {
    await copyText(buildMarkdownDossier());
    sfx.confirm();
    setCopiedMd(true);
    window.setTimeout(() => setCopiedMd(false), 2400);
  };

  const handleCopyEmail = async () => {
    await copyText(r.email);
    sfx.confirm();
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  const printPdf = () => {
    sfx.confirm();
    window.print();
  };

  const jumpAndClose = (hash: string) => {
    sfx.warp();
    setOpen(false);
    if (document.documentElement.classList.contains('immersive')) {
      window.dispatchEvent(new CustomEvent('world-jump', { detail: hash }));
    } else {
      location.href = `/index.html${hash}`;
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="dossier-print-root fixed inset-0 z-[96] flex items-start justify-center overflow-y-auto bg-[#040811]/88 px-4 py-5 backdrop-blur-xl md:py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="赵林涛完整版个人档案（可打印 PDF）"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 18, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 10, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="dossier-print-shell relative w-full max-w-[70rem] overflow-hidden rounded-2xl border border-ice/28 bg-[#0b1322]/98 shadow-[0_48px_130px_-28px_rgb(0_0_0/0.96),0_0_52px_-20px_rgb(79_209_232/0.3)]"
          >
            {/* Sticky Action Bar (hidden on print) */}
            <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-fg/12 bg-[#080e1a]/95 px-5 py-3 backdrop-blur-xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-ice shadow-[0_0_10px_var(--color-ice)]" />
                <span className="t-meta text-ice">EXECUTIVE DOSSIER · 简历完整版</span>
                <span className="hidden rounded-full border border-lamp/30 bg-lamp/10 px-2.5 py-0.5 text-[0.68rem] text-lamp sm:inline">
                  白底 A4 印刷样式已就绪 · 仅展示邮箱与 GitHub
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className={`mono inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.72rem] transition ${
                    copiedEmail
                      ? 'border-ice bg-ice/18 text-ice'
                      : 'border-fg/16 bg-void/70 text-fg/80 hover:border-ice/55 hover:text-white'
                  }`}
                >
                  {copiedEmail ? '✓ 邮箱已复制' : r.email}
                </button>
                <button
                  type="button"
                  onClick={handleCopyMd}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.76rem] transition ${
                    copiedMd
                      ? 'border-ice bg-ice/18 text-ice'
                      : 'border-fg/18 bg-void/70 text-fg/85 hover:border-ice/55 hover:text-white'
                  }`}
                >
                  <span>{copiedMd ? '✓ 已复制 Markdown 简历' : '复制 Markdown 简历'}</span>
                </button>
                <button
                  type="button"
                  onClick={printPdf}
                  className="inline-flex items-center gap-1.5 rounded-full bg-lamp px-3.5 py-1.5 text-[0.76rem] font-medium text-void shadow-[0_0_24px_-6px_rgb(224_180_107/0.7)] transition hover:brightness-110"
                >
                  <span>打印 / 导出 PDF</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.tick();
                    setOpen(false);
                  }}
                  className="mono rounded-full border border-fg/14 px-3 py-1.5 text-[0.7rem] text-fg/68 transition hover:border-fg/35 hover:text-white"
                >
                  ESC 关闭
                </button>
              </div>
            </div>

            {/* Printable Swiss Editorial Dossier Sheet */}
            <article className="dossier-print-sheet p-6 sm:p-8">
              {/* Top Identity Masthead */}
              <header className="dp-border grid gap-4 border-b border-fg/12 pb-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                <div>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h2 className="dp-ink t-cn-display text-[2.1rem] leading-none tracking-[0.14em] text-white">
                      {r.name}
                    </h2>
                    <span className="dp-accent t-signature text-[1.6rem] text-lamp">{r.latin}</span>
                    <span className="dp-pill rounded-full border border-ice/30 bg-ice/10 px-2.5 py-0.5 text-[0.72rem] text-ice">
                      {r.tracks}
                    </span>
                  </div>
                  <p className="dp-subtle mt-2 text-[0.78rem] text-fg/62">{r.statusLine}</p>
                  <p className="dp-muted mt-2 max-w-[60em] text-[0.86rem] leading-[1.68] text-fg/84">{r.summary}</p>
                </div>
                <div className="shrink-0 space-y-1 md:text-right">
                  <a
                    href={`mailto:${r.email}`}
                    className="dp-accent mono block whitespace-nowrap text-[0.76rem] text-lamp hover:underline"
                  >
                    {r.email}
                  </a>
                  <a
                    href={r.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dp-accent mono block whitespace-nowrap text-[0.76rem] text-ice hover:underline"
                  >
                    {r.githubDisplay} ↗
                  </a>
                  <p className="dp-subtle mono whitespace-nowrap text-[0.66rem] text-fg/52">{r.portfolioDisplay}</p>
                </div>
              </header>

              {/* 4 Verified Resume KPIs */}
              <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {r.kpis.map((k) => (
                  <div key={k.label} className="dp-card rounded-xl border border-fg/10 bg-[#0f192d]/85 px-4 py-3">
                    <p className="dp-ink font-serif text-[1.45rem] font-medium leading-none text-white">{k.value}</p>
                    <p className="dp-accent mt-1.5 text-[0.78rem] font-medium text-ice">{k.label}</p>
                    <p className="dp-subtle mt-1 text-[0.68rem] leading-[1.45] text-fg/58">{k.note}</p>
                  </div>
                ))}
              </section>

              {/* Main 2-Column Resume Grid */}
              <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)]">
                {/* LEFT COLUMN: Internships + Government-Commissioned Research + Independent Products */}
                <div className="space-y-5">
                  {/* Internships */}
                  <section>
                    <div className="dp-border mb-3 flex items-center justify-between border-b border-fg/10 pb-1.5">
                      <h3 className="dp-ink font-serif text-[1.06rem] text-white">实习经历</h3>
                      <span className="dp-subtle mono text-[0.64rem] text-ice">INTERNSHIPS · 03</span>
                    </div>
                    <div className="space-y-3">
                      {r.internships.map((item) => (
                        <div key={item.org} className="dp-card rounded-xl border border-fg/10 bg-[#0d1628]/82 p-3.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="dp-ink font-serif text-[0.96rem] font-medium text-white">
                              {item.org}
                              <span className="dp-subtle ml-2 font-sans text-[0.76rem] font-normal text-lamp">
                                {item.role}
                              </span>
                            </p>
                            <span className="dp-subtle mono whitespace-nowrap text-[0.66rem] text-ice/85">{item.when}</span>
                          </div>
                          {item.context && (
                            <p className="dp-subtle mt-1 text-[0.74rem] text-fg/62">{item.context}</p>
                          )}
                          <ul className="mt-2 space-y-1.5 text-[0.77rem] leading-[1.6] text-fg/80">
                            {item.bullets.map((b: BulletItem, bi) => (
                              <li key={bi} className="dp-muted">
                                {b.term && <strong className="dp-ink mr-1 font-medium text-white">{b.term}：</strong>}
                                {b.text}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Government-Commissioned Research */}
                  <section>
                    <div className="dp-border mb-3 flex items-center justify-between border-b border-fg/10 pb-1.5">
                      <h3 className="dp-ink font-serif text-[1.06rem] text-white">政府委托研究</h3>
                      <span className="dp-subtle mono text-[0.64rem] text-lamp">国家 · 省 · 市三级项目</span>
                    </div>
                    <div className="space-y-3">
                      {r.govResearch.map((g) => (
                        <div key={g.title} className="dp-card rounded-xl border border-fg/10 bg-[#0d1628]/82 p-3.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="dp-ink font-serif text-[0.94rem] font-medium text-white">{g.title}</p>
                            <span className="dp-subtle mono whitespace-nowrap text-[0.66rem] text-ice/85">{g.when}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.73rem]">
                            <span className="dp-accent text-lamp">{g.role}</span>
                            {g.subtitle && <span className="dp-subtle text-fg/58">· {g.subtitle}</span>}
                          </div>
                          <ul className="mt-2 space-y-1.5 text-[0.77rem] leading-[1.6] text-fg/80">
                            {g.bullets.map((b: BulletItem, bi) => (
                              <li key={bi} className="dp-muted">
                                {b.term && <strong className="dp-ink mr-1 font-medium text-white">{b.term}：</strong>}
                                {b.text}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Independent Products */}
                  <section>
                    <div className="dp-border mb-3 flex items-center justify-between border-b border-fg/10 pb-1.5">
                      <h3 className="dp-ink font-serif text-[1.06rem] text-white">独立产品与工具交付</h3>
                      <span className="dp-subtle mono text-[0.64rem] text-ice">INDEPENDENT PRODUCTS</span>
                    </div>
                    <div className="space-y-3">
                      {r.products.map((p) => (
                        <div key={p.name} className="dp-card rounded-xl border border-fg/10 bg-[#0d1628]/82 p-3.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="dp-ink font-serif text-[0.94rem] font-medium text-white">{p.name}</p>
                            <div className="flex items-center gap-2">
                              <span className="dp-pill mono rounded-full border border-ice/25 bg-ice/10 px-2 py-0.5 text-[0.63rem] text-ice">
                                {p.badge}
                              </span>
                              {p.hash && (
                                <button
                                  type="button"
                                  onClick={() => jumpAndClose(p.hash!)}
                                  className="no-print mono text-[0.66rem] text-lamp hover:underline"
                                >
                                  展台 →
                                </button>
                              )}
                            </div>
                          </div>
                          <ul className="mt-2 space-y-1.5 text-[0.77rem] leading-[1.6] text-fg/80">
                            {p.bullets.map((b: BulletItem, bi) => (
                              <li key={bi} className="dp-muted">
                                {b.term && <strong className="dp-ink mr-1 font-medium text-white">{b.term}：</strong>}
                                {b.text}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* RIGHT COLUMN: Education + Full SSCI Research Papers + Professional Skills */}
                <div className="space-y-5">
                  {/* Education */}
                  <section>
                    <div className="dp-border mb-3 flex items-center justify-between border-b border-fg/10 pb-1.5">
                      <h3 className="dp-ink font-serif text-[1.06rem] text-white">教育背景</h3>
                      <span className="dp-subtle mono text-[0.64rem] text-lamp">GPA 4.09/5.0 · 班级前二</span>
                    </div>
                    <div className="space-y-2.5">
                      {r.education.map((edu) => (
                        <div key={edu.school} className="dp-card rounded-xl border border-fg/10 bg-[#0d1628]/82 p-3.5">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <p className="dp-ink font-serif text-[0.95rem] font-medium text-white">
                              {edu.school}
                              <span className="dp-accent ml-2 font-sans text-[0.76rem] font-normal text-ice">
                                {edu.degree}
                              </span>
                            </p>
                            <span className="dp-subtle mono whitespace-nowrap text-[0.66rem] text-fg/62">{edu.when}</span>
                          </div>
                          <ul className="mt-2 space-y-1 text-[0.76rem] leading-[1.6] text-fg/80">
                            {edu.highlights.map((h) => (
                              <li key={h} className="dp-muted">
                                {h}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Full Research Papers (Disclosed strictly inside Dossier modal per user instruction) */}
                  <section>
                    <div className="dp-border mb-3 flex items-center justify-between border-b border-fg/10 pb-1.5">
                      <h3 className="dp-ink font-serif text-[1.06rem] text-white">研究成果</h3>
                      <span className="dp-subtle mono text-[0.64rem] text-ice">3 篇 SSCI 在审（2 篇独作）</span>
                    </div>
                    <div className="space-y-2.5">
                      {r.papers.map((p, idx) => (
                        <div key={p.title} className="dp-card rounded-xl border border-fg/10 bg-[#0d1628]/82 p-3.5">
                          <div className="flex items-start justify-between gap-2">
                            <p className="dp-ink font-serif text-[0.93rem] font-medium leading-snug text-white">
                              <span className="dp-accent mono mr-1.5 text-[0.68rem] text-lamp">0{idx + 1}</span>
                              {p.title}
                            </p>
                          </div>
                          <p className="dp-pill mt-1.5 inline-block rounded-full border border-ice/25 bg-ice/10 px-2 py-0.5 text-[0.65rem] text-ice">
                            {p.status}
                          </p>
                          <ul className="mt-2 space-y-1.5 text-[0.76rem] leading-[1.6] text-fg/80">
                            {p.bullets.map((b, bi) => (
                              <li key={bi} className="dp-muted">
                                {b}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Professional Skills & Certificates */}
                  <section>
                    <div className="dp-border mb-3 flex items-center justify-between border-b border-fg/10 pb-1.5">
                      <h3 className="dp-ink font-serif text-[1.06rem] text-white">专业技能与证书</h3>
                      <span className="dp-subtle mono text-[0.64rem] text-ice">SKILLS &amp; CERTIFICATIONS</span>
                    </div>
                    <div className="dp-card space-y-2.5 rounded-xl border border-fg/10 bg-[#0d1628]/82 p-3.5">
                      {r.skills.map((s) => (
                        <div key={s.group} className="grid grid-cols-[4.8rem_1fr] gap-2 text-[0.76rem]">
                          <span className="dp-accent font-medium text-lamp">{s.group}</span>
                          <span className="dp-muted leading-[1.6] text-fg/82">{s.items}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>

              {/* Footer Stamp */}
              <footer className="dp-border mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-fg/12 pt-3 text-[0.72rem]">
                <p className="dp-muted text-fg/70">
                  联系方式：{r.email} · {r.githubDisplay}（手机号已按隐私偏好隐藏）
                </p>
                <span className="dp-subtle mono text-[0.64rem] text-fg/48">
                  VERIFIED RESUME DOSSIER · 2026
                </span>
              </footer>
            </article>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
