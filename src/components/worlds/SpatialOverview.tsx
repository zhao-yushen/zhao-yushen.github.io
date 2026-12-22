import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { sfx } from '../../lib/sfx';
import { paletteKey } from '../../lib/shortcut';

export type PortalMeta = {
  id: string;
  label: string;
  place: string;
  group: string;
  kpi: string;
  summary: string;
  image: string;
};

export const PORTALS: PortalMeta[] = [
  {
    id: 'research',
    label: '学术研究',
    place: '峡谷',
    group: '学术研究',
    kpi: '3 篇 SSCI 在审',
    summary: '技术与劳动市场、能源政策与企业行为、经济模型与情景推演的议题与方法',
    image: '/media/scene/canyon.webp',
  },
  {
    id: 'industry',
    label: '钨、钼产业链',
    place: '风沙荒原',
    group: '行业研究',
    kpi: '2 × 14 页 PPT',
    summary: '资源管控、出口管制、价格分化与高端材料替代，每页标明公开出处',
    image: '/media/scene/dunes.webp',
  },
  {
    id: 'home',
    label: '云端书房',
    place: '云端',
    group: '个人总览',
    kpi: '履历与能力',
    summary: '关于我、能力与作品对照、教育背景与完整经历',
    image: '/media/scene/studio-day.webp',
  },
  {
    id: 'peertrace',
    label: 'PeerTrace',
    place: '晨光山谷',
    group: '产品工程',
    kpi: '准确率 94.9–96.4%',
    summary: '离线财报对标工具，约 90 项指标，每个数字都能追到年报原页',
    image: '/media/scene/valley.webp',
  },
  {
    id: 'insightflow',
    label: 'InsightFlow',
    place: '冰川湖',
    group: '产品工程',
    kpi: '106 万行对账零误差',
    summary: '开源经营分析平台：资金河、利润桥，决策前先模拟 245 个方案',
    image: '/media/scene/glacier.webp',
  },
  {
    id: 'sea',
    label: 'SEA Scout',
    place: '月夜群岛',
    group: '产品工程',
    kpi: '3 道闸门',
    summary: '离线的跨境试销决策工具，资金动作由人审批，导入失败整批回滚',
    image: '/media/scene/ocean.webp',
  },
];

export type VisitorRole = 'all' | 'consulting' | 'product' | 'academic';

export const ROLE_ROUTES: Record<
  VisitorRole,
  { label: string; hint: string; order: string[] }
> = {
  all: {
    label: '全部',
    hint: '六站任选，左边是研究，右边是产品',
    order: [],
  },
  consulting: {
    label: '投研、咨询',
    hint: '建议先看：钨、钼产业链研究，再看 PeerTrace，最后到书房看履历',
    order: ['industry', 'peertrace', 'home'],
  },
  product: {
    label: '数据、产品',
    hint: '建议先看：PeerTrace，再看 InsightFlow，最后看 SEA Scout',
    order: ['peertrace', 'insightflow', 'sea'],
  },
  academic: {
    label: '学术',
    hint: '建议先看：研究议题与方法，再看钨、钼产业链研究，最后到书房看履历',
    order: ['research', 'industry', 'home'],
  },
};

/* ---------- 1. 3D Mission Control Spatial Overview ---------- */
export function SpatialOverview({
  open,
  currentId,
  onClose,
  onSelect,
}: {
  open: boolean;
  currentId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
}) {
  const [role, setRole] = useState<VisitorRole>('all');

  useEffect(() => {
    if (!open) return;
    const lenis = (window as any).__lenis;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    addEventListener('keydown', onKey, true);
    return () => {
      removeEventListener('keydown', onKey, true);
      lenis?.start();
    };
  }, [open, onClose]);

  const route = ROLE_ROUTES[role];
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="3D 空间全景总览"
          className="no-print fixed inset-0 z-[92] flex flex-col justify-between overflow-y-auto bg-[#060a12]/95 px-5 py-6 backdrop-blur-2xl sm:px-10 sm:py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
        >
          {/* Ambient optical grid backdrop */}
          <div aria-hidden="true" className="tech-grid pointer-events-none fixed inset-0 opacity-60" />

          {/* Header Bar */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4 border-b border-fg/10 pb-4">
            <div>
              <h2 className="t-cn-display text-[clamp(1.4rem,2.4vw,2rem)] text-white">全景地图</h2>
            </div>

            {/* Visitor Role Route Filter */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-fg/14 bg-void/80 p-1">
              {(Object.keys(ROLE_ROUTES) as VisitorRole[]).map((r) => {
                const on = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      sfx.tick();
                      setRole(r);
                    }}
                    className={`rounded-full px-3 py-1 text-[0.74rem] transition ${
                      on ? 'bg-ice font-medium text-void' : 'text-fg/72 hover:text-fg'
                    }`}
                  >
                    {ROLE_ROUTES[r].label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                sfx.tick();
                onClose();
              }}
              className="btn btn-glass h-9 px-4 text-[0.8rem]"
            >
              返回当前站 <kbd className="mono ml-1 text-[0.7rem] text-ice">Esc</kbd>
            </button>
          </div>

          {/* Route guidance banner */}
          <div className="relative z-10 mx-auto mt-4 flex w-full max-w-[1320px] items-center justify-between rounded-xl border border-ice/20 bg-ice/[0.06] px-4 py-2.5 text-[0.8rem] text-fg/88">
            <span>
              <span className="mr-2 text-ice">▸</span>
              {route.hint}
            </span>
          </div>

          {/* 3D Portal Constellation Grid */}
          <div className="relative z-10 mx-auto my-6 grid grid-cols-1 w-full max-w-[1320px] gap-5 [perspective:1600px] sm:grid-cols-2 lg:grid-cols-3">
            {PORTALS.map((p, idx) => {
              const isCur = p.id === currentId;
              const routePos = route.order.indexOf(p.id);
              const isHighlighted = role === 'all' || routePos >= 0;
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  onMouseEnter={() => sfx.tick()}
                  onClick={() => {
                    sfx.warp();
                    onSelect(p.id);
                  }}
                  initial={{ opacity: 0, y: 24, rotateX: 10 }}
                  animate={{
                    opacity: isHighlighted ? 1 : 0.34,
                    y: 0,
                    rotateX: 0,
                    scale: isHighlighted ? 1 : 0.96,
                  }}
                  whileHover={{ y: -6, scale: 1.02 }}
                  transition={{ duration: 0.38, delay: idx * 0.04, ease: [0.25, 1, 0.5, 1] }}
                  className={`group relative flex flex-col justify-start overflow-hidden rounded-2xl border text-left transition-colors ${
                    routePos >= 0
                      ? 'border-lamp/75 bg-[#0c1424] shadow-[0_24px_70px_-24px_rgb(0_0_0/0.9),0_0_40px_-14px_rgb(224_180_107/0.45)]'
                      : isCur
                        ? 'border-ice/75 bg-[#0c1424] shadow-[0_24px_70px_-24px_rgb(0_0_0/0.9),0_0_40px_-14px_rgb(79_209_232/0.45)]'
                        : 'border-fg/14 bg-[#0b1220] hover:border-ice/55'
                  }`}
                >
                  <div className="relative aspect-[16/8.8] w-full overflow-hidden">
                    <img
                      src={p.image}
                      alt={p.label}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1220] via-[#0b1220]/35 to-transparent" />
                    <div className="absolute left-3 top-3 flex items-center gap-2">
                      <span className="mono rounded-full border border-fg/18 bg-void/75 px-2.5 py-0.5 text-[0.7rem] text-ice backdrop-blur-md">
                        {p.place}
                      </span>
                      {isCur && (
                        <span className="mono rounded-full bg-ice px-2 py-0.5 text-[0.7rem] font-semibold text-void">
                          当前所在
                        </span>
                      )}
                    </div>
                    {routePos >= 0 && (
                      <span className="mono absolute right-3 top-3 rounded-full bg-lamp px-2.5 py-0.5 text-[0.7rem] font-semibold text-void shadow-[0_0_16px_rgb(224_180_107/0.75)]">
                        推荐第 {routePos + 1} 站
                      </span>
                    )}
                    <span className="t-num absolute bottom-2.5 right-3.5 rounded-lg border border-fg/14 bg-void/75 px-2.5 py-1 text-[0.88rem] text-lamp backdrop-blur-md">
                      {p.kpi}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-[1.18rem] text-white group-hover:text-ice">{p.label}</h3>
                      <span className="text-[0.74rem] text-dim transition-transform group-hover:translate-x-1 group-hover:text-lamp">
                        进入 →
                      </span>
                    </div>
                    <p className="mt-1.5 text-[0.78rem] leading-[1.6] text-fg/74">{p.summary}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2 border-t border-fg/10 pt-3 text-[0.72rem] text-dim">
            <span>快捷键：M 开关全景，← → 左右切换，{paletteKey} 打开索引</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
