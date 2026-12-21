import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { sfx } from '../../lib/sfx';

export type PortalMeta = {
  id: string;
  code: string;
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
    code: 'RES-01',
    label: 'SSCI 学术研究',
    place: '峡谷',
    group: '学术研究',
    kpi: '3 篇一区在审',
    summary: 'DID / Double ML、Python×R 双路径复现与 42 部门递归 CGE',
    image: '/media/scene/canyon.webp',
  },
  {
    id: 'industry',
    code: 'RES-02',
    label: '钨、钼产业链',
    place: '风沙荒原',
    group: '行业研究',
    kpi: '2 × 14 页 PPT',
    summary: '全球资源管控、中日贸易剪刀差、价格墙与高端靶材替代',
    image: '/media/scene/dunes.webp',
  },
  {
    id: 'home',
    code: 'HUB-00',
    label: '云端书房 · 中枢',
    place: '云端',
    group: '个人总览',
    kpi: '能力雷达 · 履历',
    summary: '量化实证指标、五维能力雷达、AI-Native 工程管线与完整经历',
    image: '/media/scene/studio-day.webp',
  },
  {
    id: 'peertrace',
    code: 'SYS-01',
    label: 'PeerTrace',
    place: '晨光山谷',
    group: '产品工程',
    kpi: '96.4% 精度 · 0 联网',
    summary: '全离线财报对标引擎，90 项指标、36 项勾稽与原页红圈溯源',
    image: '/media/scene/valley.webp',
  },
  {
    id: 'insightflow',
    code: 'SYS-02',
    label: 'InsightFlow',
    place: '冰川湖',
    group: '产品工程',
    kpi: '106 万行零误差',
    summary: '开源经营分析平台：资金河、利润桥、Monte Carlo 245 方案搜索',
    image: '/media/scene/glacier.webp',
  },
  {
    id: 'sea',
    code: 'SYS-03',
    label: 'SEA Scout',
    place: '月夜群岛',
    group: '产品工程',
    kpi: '3 道风控闸门',
    summary: 'SHA-256 快照、批量原子回滚与人工资金审批离线工作流',
    image: '/media/scene/ocean.webp',
  },
];

export type VisitorRole = 'all' | 'consulting' | 'product' | 'academic';

export const ROLE_ROUTES: Record<
  VisitorRole,
  { label: string; hint: string; order: string[] }
> = {
  all: {
    label: '全部 6 站',
    hint: '自由穿梭全部研究与产品空间',
    order: [],
  },
  consulting: {
    label: '投研 / 咨询视角',
    hint: '推荐 3 分钟路线：钨钼深度研报 → PeerTrace 财报核验 → 书房履历与 84 页政府报告',
    order: ['industry', 'peertrace', 'home'],
  },
  product: {
    label: '数据 / AI 产品视角',
    hint: '推荐 3 分钟路线：PeerTrace 离线引擎 → InsightFlow 106 万行分析 → SEA Scout 风控闭环',
    order: ['peertrace', 'insightflow', 'sea'],
  },
  academic: {
    label: '学术评审视角',
    hint: '推荐 3 分钟路线：SSCI 三篇方法实验室 → 钨钼产业链定量框架 → 书房能力雷达',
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
              <p className="t-meta flex items-center gap-2 text-ice">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ice shadow-[0_0_8px_var(--color-ice)]" />
                SPATIAL MISSION CONTROL · 06 WORLDS
              </p>
              <h2 className="t-cn-display mt-1 text-[clamp(1.4rem,2.4vw,2rem)] text-white">空间全景传送门</h2>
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
              返回当前站 <kbd className="mono ml-1 text-[0.68rem] text-ice">ESC</kbd>
            </button>
          </div>

          {/* Route guidance banner */}
          <div className="relative z-10 mx-auto mt-4 flex w-full max-w-[1320px] items-center justify-between rounded-xl border border-ice/20 bg-ice/[0.06] px-4 py-2.5 text-[0.8rem] text-fg/88">
            <span>
              <span className="mr-2 text-ice">▸</span>
              {route.hint}
            </span>
            <span className="mono hidden text-[0.68rem] text-dim sm:inline">CLICK ANY PORTAL TO WARP</span>
          </div>

          {/* 3D Portal Constellation Grid */}
          <div className="relative z-10 mx-auto my-6 grid w-full max-w-[1320px] gap-5 [perspective:1600px] sm:grid-cols-2 lg:grid-cols-3">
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
                  className={`group relative overflow-hidden rounded-2xl border text-left transition-colors ${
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
                      <span className="mono rounded-full border border-fg/18 bg-void/75 px-2.5 py-0.5 text-[0.66rem] text-ice backdrop-blur-md">
                        {p.code} · {p.place}
                      </span>
                      {isCur && (
                        <span className="mono rounded-full bg-ice px-2 py-0.5 text-[0.64rem] font-semibold text-void">
                          当前所在
                        </span>
                      )}
                    </div>
                    {routePos >= 0 && (
                      <span className="mono absolute right-3 top-3 rounded-full bg-lamp px-2.5 py-0.5 text-[0.68rem] font-semibold text-void shadow-[0_0_16px_rgb(224_180_107/0.75)]">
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
                        潜入 →
                      </span>
                    </div>
                    <p className="mt-1.5 text-[0.78rem] leading-[1.6] text-fg/74">{p.summary}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2 border-t border-fg/10 pt-3 text-[0.72rem] text-dim">
            <span>快捷键：M 切换全景 · ← → 横向穿梭 · ⌘K 打开极客终端</span>
            <span className="mono">36°03&apos;N · 103°50&apos;E · LANZHOU</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------- 2. 0.9s Precision Optical Aperture Boot (once per session) ---------- */
export function BootAperture() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (reduce) return;
    try {
      if (sessionStorage.getItem('zlt_boot_seen') === '1') return;
      sessionStorage.setItem('zlt_boot_seen', '1');
      setShow(true);
      const t = setTimeout(() => setShow(false), 980);
      return () => clearTimeout(t);
    } catch {
      return;
    }
  }, [reduce]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {show && (
        <motion.div
          onClick={() => setShow(false)}
          aria-hidden="true"
          className="fixed inset-0 z-[110] flex cursor-pointer flex-col items-center justify-center bg-[#060a12]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }}
          transition={{ duration: 0.45, ease: [0.25, 1, 0.5, 1] }}
        >
          <div className="relative flex h-44 w-44 items-center justify-center">
            <motion.div
              className="absolute inset-0 rounded-full border border-ice/45"
              initial={{ scale: 0.65, opacity: 0, rotate: -35 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.65, ease: [0.25, 1, 0.5, 1] }}
            />
            <motion.div
              className="absolute inset-4 rounded-full border border-dashed border-lamp/55"
              initial={{ scale: 1.25, opacity: 0, rotate: 45 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ duration: 0.7, ease: [0.25, 1, 0.5, 1] }}
            />
            <motion.span
              className="font-serif text-[2.2rem] font-light tracking-[0.25em] text-white"
              initial={{ opacity: 0, filter: 'blur(8px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              transition={{ duration: 0.45, delay: 0.1 }}
            >
              涛
            </motion.span>
          </div>
          <motion.p
            className="t-meta mt-5 text-[0.68rem] text-ice"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            OPTICAL STAGE READY · 36°03&apos;N 103°50&apos;E
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
