import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { isSfxEnabled, setSfxEnabled, sfx, toggleSfx } from '../lib/sfx';

type Item = { label: string; hint: string; href: string; action?: () => void };
type CliLine = { id: number; kind: 'cmd' | 'out' | 'ok' | 'err'; text: string };
type PaletteMode = 'index' | 'qa' | 'cli';
type QaCategory = '全部' | '产品工程' | '研究方法' | 'AI 工作流';

type QaItem = {
  id: string;
  category: Exclude<QaCategory, '全部'>;
  tag: string;
  q: string;
  a: string;
  evidence: string;
  target?: { label: string; hash?: string; dossier?: boolean };
};

const QA_ITEMS: QaItem[] = [
  {
    id: 'pt-zero-ai',
    category: '产品工程',
    tag: 'PeerTrace · 架构抉择',
    q: '为什么 PeerTrace 核心读取与结论生成坚持“不用 AI、全程不联网”？',
    a: '同业对标最怕“幻觉数字”和“同份年报跑出两套结论”。PeerTrace 用确定性规则提取约 90 项财务指标并做三表勾稽；读不准的数字用实心红圈交给人核对，衍生比率标虚线圈，确认后自动消去并写进导出报告。所以同一份年报每次得到的结果都一样，也能逐项复查。',
    evidence: 'A 股留出测试准确率 94.9%–96.4% · 不调用任何外部模型',
    target: { label: '前往 PeerTrace', hash: '#peertrace' },
  },
  {
    id: 'pt-audit',
    category: '产品工程',
    tag: 'PeerTrace · 交付溯源',
    q: '如何向审阅者证明对标报告里的每个数字都没有抄错？',
    a: '界面中点击任意数字，右侧会直接打开 PDF 年报原页并用红圈定位；核对全程支持纯键盘（J/K 切换、Enter 确认、E 补填）。产出除离线 HTML 报告外，还包含 10 张表的真实公式 Excel 底稿（改动任一输入，下游杜邦与比率同步重算）、Stata/pandas 面板以及可编辑 Word 与 PPT。',
    evidence: 'HTML / 10 表公式 XLSX / Stata / DOCX / PPTX（支持中英切换）',
    target: { label: '试用 PeerTrace 核对演示', hash: '#peertrace' },
  },
  {
    id: 'if-bugs',
    category: '产品工程',
    tag: 'InsightFlow · 口径治理',
    q: '在 106 万行真实公开账本（UCI Online Retail II）上踩过哪些口径坑？',
    a: '真实交易表远比样例复杂。导入对账中定位并修复了三类隐蔽错误：① 缺少独立折扣列时折扣被虚增；② 零价行触发整批导入拒收；③ 邮费与平台费被混入商品销售额。治理后实现 106 万行导入对账零误差，并在系统层强制“指标可信度由最弱输入决定”。',
    evidence: 'UCI Online Retail II 106 万行 · 导入对账 0 误差 · 3 类口径修复',
    target: { label: '前往 InsightFlow', hash: '#insightflow' },
  },
  {
    id: 'if-forecast',
    category: '产品工程',
    tag: 'InsightFlow · 概率决策',
    q: '营收预测 WAPE 6.5% 和 245 组合仿真如何避免“拍脑袋拍数字”？',
    a: '营收预测 WAPE 6.5% 对比“沿用上月”基线降低 55% 误差；客户流失预测（AUC 0.79）必须通过跨期验证才允许启用。调价和促销决策前，先用订单数据估计价格弹性，再做 Monte Carlo 模拟并自动搜索 245 个“价格 × 折扣 × 营销”组合，给出概率区间而非单点乐观值；A/B 实验同步计算 Bootstrap 区间与样本量。',
    evidence: 'WAPE 6.5% (−55%) · Churn AUC 0.79 · 245 方案 Monte Carlo 搜索',
    target: { label: '试用利润桥沙盘', hash: '#insightflow' },
  },
  {
    id: 'sea-gates',
    category: '产品工程',
    tag: 'SEA Scout · 资金护栏',
    q: '小额跨境试销为什么需要三道闸门和 SHA-256 原子回滚？',
    a: '候选品表面毛利高，往往遗漏隐性平台费率、物流退货或现金流约束。SEA Scout 串起“数据准入 → 预算与任务验收 → 订单对账与扩张”三道闸门：原始表存只读快照与 SHA-256，批量导入任一失败即整批回滚；平台费率更新时先展示新旧差异并重算保本点，所有资金动作必须人工审批。',
    evidence: '默认完全离线 · 3 道闸门 · 失败整批原子回滚 · 资金人工审批',
    target: { label: '试用 SEA Scout 闸门演练', hash: '#sea' },
  },
  {
    id: 'res-dual',
    category: '研究方法',
    tag: 'SSCI 实证 · 复现纪律',
    q: '能源政策研究中为什么坚持“数据冻结 + Python 与 R 双路径独立复现”？',
    a: '以澳大利亚 Safeguard Mechanism 设施级面板为制度背景。为排除单脚本静默错误或统计包默认口径差异，在分析样本与会计口径冻结后，用 Python 与 R 两条独立代码路径分别复现主要估计，再做安慰剂检验与留一法，核对会计口径与识别假设。',
    evidence: '设施级面板 · 制度核验 · Python × R 双路径独立复现',
    target: { label: '查看研究方法', hash: '#research' },
  },
  {
    id: 'res-labor-cge',
    category: '研究方法',
    tag: 'SSCI 实证 · 微观与宏观',
    q: '劳动市场微观实证与 42 部门动态 CGE 分别回答哪类政策问题？',
    a: '微观研究关联美国 CPS 与 O*NET 职业任务数据，用 DID、事件研究、RIF 分位数回归与 Double ML 检验技术扩散对工资增长与职业流动的异质性；宏观层面基于 42 部门社会核算矩阵与嵌套 CES 构建递归动态 CGE，比较税率路径与收入返还传导，并用敏感性分析检查参数边界。（3 篇均在 SSCI 期刊审稿中，题目与结果待发表后公开。）',
    evidence: 'DID / 事件研究 / RIF / Double ML · 42 部门递归动态 CGE',
    target: { label: '查看三个议题的方法', hash: '#research' },
  },
  {
    id: 'ind-verify',
    category: '研究方法',
    tag: '钨/钼行研 · 来源闭环',
    q: '两份 14 页钨、钼产业链研究如何保证每一页结论都经得起追问？',
    a: '全文遵循“供给与产能 → 价格与价值分配 → 政策贸易与格局 → 升级路径”四段闭环，每页标题直接写成判断句；每页底部注明 USGS、自然资源部、行业协会、海关或上市公司公告出处，末页单列核心口径与三量换算等估算公式，并附逐条核验可访问性的参考链接清单。',
    evidence: '钨/钼各 14 页 · 每页标注公开出处 · 末页附估算公式与核验链接',
    target: { label: '翻阅 20 页钨、钼研究', hash: '#industry' },
  },
  {
    id: 'ai-boundary',
    category: 'AI 工作流',
    tag: '人机分工 · 工程边界',
    q: '借助 Claude Code 和 Codex 独立完成这些作品，人和 AI 的边界在哪？',
    a: 'AI 擅长加速文献检索、脚手架编码、交互图表与排版迭代；但核心的问题定义、财务与统计口径核验、核对规则的设计、Python 与 R 双路径复现以及最终判断都由我本人把关——这也是我在每个工具里都把“红圈人工核对、资金闸门审批”放在关键节点的原因。',
    evidence: 'Claude Code + Codex 协同 · 人工口径核验与最终判断负责制',
    target: { label: '查看 AI 分工与履历', hash: '#about' },
  },
  {
    id: 'fit-profile',
    category: 'AI 工作流',
    tag: '背景定位 · 适配场景',
    q: '税务专硕背景叠加量化与工具工程能力，最适合哪类合作或岗位？',
    a: '最匹配“既懂财税/行业/政策口径，又能把方法直接落成可用模型或工具”的复合方向：战略与行业咨询（华信咨询研究院 ICT 研究、独立执笔的 84 页兰州新区投资专题报告、钨钼行研）、经营分析与数据/AI 产品（InsightFlow / PeerTrace），以及应用经济学量化政策研究。',
    evidence: '兰大税务专硕 · 华信咨询实习 · 独立执笔 84 页政府委托报告',
    target: { label: '打开个人档案（PDF / Markdown）', dossier: true },
  },
];

const WELCOME: CliLine[] = [
  { id: 1, kind: 'ok', text: '赵林涛的主站 · 命令行' },
  { id: 2, kind: 'out', text: '输入 help 查看指令，或尝试: ls · grid · qa · resume · audit · warp peertrace' },
];

const QUICK_CMDS = ['ls', 'grid', 'qa', 'resume', 'audit', 'warp peertrace'] as const;

export default function CommandPalette({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<PaletteMode>('index');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [qaQuery, setQaQuery] = useState('');
  const [qaCat, setQaCat] = useState<QaCategory>('全部');
  const [openQaId, setOpenQaId] = useState<string>(QA_ITEMS[0].id);
  const [cmdInput, setCmdInput] = useState('');
  const [lines, setLines] = useState<CliLine[]>(WELCOME);
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);

  const searchRef = useRef<HTMLInputElement>(null);
  const qaRef = useRef<HTMLInputElement>(null);
  const cliRef = useRef<HTMLInputElement>(null);
  const cliLogRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const seq = useRef(10);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        opener.current = document.activeElement as HTMLElement;
        setOpen((o) => {
          const next = !o;
          if (next) window.dispatchEvent(new CustomEvent('close-dossier'));
          return next;
        });
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-open-palette]');
      if (t) {
        opener.current = t;
        const targetMode = t.dataset.openPalette as PaletteMode | undefined;
        if (targetMode === 'qa' || targetMode === 'cli' || targetMode === 'index') {
          setMode(targetMode);
        }
        window.dispatchEvent(new CustomEvent('close-dossier'));
        setOpen(true);
      }
    };
    const onCustomOpen = (e: Event) => {
      const detail = (e as CustomEvent<{ mode?: PaletteMode }>).detail;
      if (detail?.mode) setMode(detail.mode);
      window.dispatchEvent(new CustomEvent('close-dossier'));
      setOpen(true);
    };
    const onExternalClose = () => setOpen(false);
    addEventListener('keydown', onKey);
    addEventListener('click', onClick);
    window.addEventListener('open-palette', onCustomOpen);
    window.addEventListener('open-dossier', onExternalClose);
    window.addEventListener('toggle-overview', onExternalClose);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('click', onClick);
      window.removeEventListener('open-palette', onCustomOpen);
      window.removeEventListener('open-dossier', onExternalClose);
      window.removeEventListener('toggle-overview', onExternalClose);
    };
  }, []);

  useEffect(() => {
    const lenis = (window as any).__lenis;
    if (open) {
      sfx.tick();
      setQ('');
      setSel(0);
      lenis?.stop();
      requestAnimationFrame(() => {
        if (mode === 'cli') cliRef.current?.focus();
        else if (mode === 'qa') qaRef.current?.focus();
        else searchRef.current?.focus();
      });
    } else {
      lenis?.start();
      opener.current?.focus?.();
    }
  }, [open, mode]);

  useEffect(() => {
    if (cliLogRef.current) cliLogRef.current.scrollTop = cliLogRef.current.scrollHeight;
  }, [lines]);

  const jumpWorld = (hash: string) => {
    setOpen(false);
    if (document.documentElement.classList.contains('immersive')) {
      window.dispatchEvent(new CustomEvent('world-jump', { detail: hash }));
    } else {
      location.href = `/index.html${hash === '#home' ? '' : hash}`;
    }
  };

  const openDossier = () => {
    setOpen(false);
    window.dispatchEvent(new CustomEvent('open-dossier'));
  };

  const enhancedItems = useMemo<Item[]>(() => {
    const actions: Item[] = [
      {
        label: '打开个人档案（可复制 Markdown、导出 PDF）',
        hint: '简历完整版',
        href: '#__dossier',
        action: openDossier,
      },
      {
        label: '项目问答（10 个常见追问）',
        hint: '问答',
        href: '#__qa',
        action: () => {
          sfx.tick();
          setMode('qa');
        },
      },
      {
        label: '打开全景地图',
        hint: '快捷键 M',
        href: '#__overview',
        action: () => {
          setOpen(false);
          if (document.documentElement.classList.contains('immersive')) {
            window.dispatchEvent(new CustomEvent('toggle-overview'));
          } else {
            location.href = '/index.html';
          }
        },
      },
      {
        label: `切换界面音效（当前：${isSfxEnabled() ? '开启' : '静音'}）`,
        hint: '开关',
        href: '#__sfx',
        action: () => {
          toggleSfx();
          setOpen(false);
        },
      },
    ];
    return [...actions, ...items];
  }, [items, open]);

  const results = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? enhancedItems.filter((i) => (i.label + i.hint).toLowerCase().includes(k)) : enhancedItems;
  }, [q, enhancedItems]);

  const qaResults = useMemo(() => {
    const k = qaQuery.trim().toLowerCase();
    return QA_ITEMS.filter((item) => {
      if (qaCat !== '全部' && item.category !== qaCat) return false;
      if (!k) return true;
      return (item.q + item.a + item.tag + item.evidence).toLowerCase().includes(k);
    });
  }, [qaQuery, qaCat]);

  const go = (i: Item) => {
    sfx.tick();
    if (i.action) {
      i.action();
      return;
    }
    setOpen(false);
    if (i.href.startsWith('http')) {
      window.open(i.href, '_blank', 'noopener');
      return;
    }
    const url = new URL(i.href, location.href);
    const sameHome =
      document.documentElement.classList.contains('immersive') &&
      url.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '');
    if (sameHome) {
      window.dispatchEvent(new CustomEvent('world-jump', { detail: url.hash || '#home' }));
      return;
    }
    location.href = i.href;
  };

  const pushLines = (entries: Omit<CliLine, 'id'>[]) => {
    setLines((prev) => [...prev, ...entries.map((e) => ({ ...e, id: ++seq.current }))]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setHistory((h) => [trimmed, ...h.slice(0, 19)]);
    setHistIdx(-1);
    setCmdInput('');

    const parts = trimmed.toLowerCase().split(/\s+/);
    const cmd = parts[0];
    const arg = parts[1] ?? '';

    const out: Omit<CliLine, 'id'>[] = [{ kind: 'cmd', text: `zlt@studio:~$ ${trimmed}` }];

    if (cmd === 'clear') {
      setLines(WELCOME);
      sfx.tick();
      return;
    }

    if (cmd === 'help') {
      sfx.tick();
      out.push(
        { kind: 'ok', text: '可用指令清单：' },
        { kind: 'out', text: '  ls                 列出全部 6 站与主要指标' },
        { kind: 'out', text: '  warp <站名>        前往某一站 (home / research / industry / peertrace / insightflow / sea)' },
        { kind: 'out', text: '  grid               打开全景地图' },
        { kind: 'out', text: '  qa                 打开项目问答（10 个常见追问）' },
        { kind: 'out', text: '  resume / pdf       打开个人档案（可复制 Markdown、打印 PDF）' },
        { kind: 'out', text: '  audit              输出 PeerTrace 的测试与勾稽结果' },
        { kind: 'out', text: '  stack              列出研究与开发用到的工具' },
        { kind: 'out', text: '  whoami             打印个人简介与 GitHub 链接' },
        { kind: 'out', text: '  sfx on | off       开启或关闭界面音效' },
        { kind: 'out', text: '  clear              清空屏幕' },
      );
    } else if (cmd === 'ls') {
      sfx.tick();
      out.push(
        { kind: 'ok', text: '1 research     · 峡谷     · 3 篇 SSCI 在审论文的议题与方法' },
        { kind: 'ok', text: '2 industry     · 风沙荒原 · 钨、钼产业链研究 2×14 页' },
        { kind: 'ok', text: '3 home         · 云端书房 · 履历、能力与作品对照' },
        { kind: 'ok', text: '4 peertrace    · 晨光山谷 · 离线年报对标，准确率 94.9–96.4%' },
        { kind: 'ok', text: '5 insightflow  · 冰川湖   · 106 万行对账零误差，WAPE 6.5%' },
        { kind: 'ok', text: '6 sea          · 月夜群岛 · 3 道闸门，失败整批回滚' },
      );
    } else if (cmd === 'grid' || cmd === 'map') {
      sfx.portal();
      setOpen(false);
      if (document.documentElement.classList.contains('immersive')) {
        window.dispatchEvent(new CustomEvent('toggle-overview'));
      } else {
        location.href = '/index.html';
      }
      return;
    } else if (cmd === 'resume' || cmd === 'pdf' || cmd === 'dossier') {
      openDossier();
      return;
    } else if (cmd === 'qa' || cmd === 'ask') {
      sfx.tick();
      setMode('qa');
      return;
    } else if (cmd === 'warp' || cmd === 'cd' || cmd === 'go') {
      const alias: Record<string, string> = {
        home: '#home',
        studio: '#home',
        about: '#about',
        research: '#research',
        cge: '#research',
        industry: '#industry',
        ppt: '#industry',
        peertrace: '#peertrace',
        pt: '#peertrace',
        insightflow: '#insightflow',
        if: '#insightflow',
        sea: '#sea',
        scout: '#sea',
      };
      const target = alias[arg];
      if (!target) {
        sfx.alert();
        out.push({ kind: 'err', text: `未知站点 "${arg || '(空)'}"。试试: warp peertrace 或 warp research` });
      } else {
        sfx.warp();
        jumpWorld(target);
        return;
      }
    } else if (cmd === 'audit') {
      sfx.confirm();
      out.push(
        { kind: 'ok', text: 'PeerTrace 测试结果' },
        { kind: 'out', text: '  读取准确率   94.9% – 96.4%（开发中没用过的 A 股年报）' },
        { kind: 'out', text: '  三表勾稽     36 / 36 通过（茅台、五粮液、泸州老窖 2025 年报）' },
        { kind: 'out', text: '  指标         约 90 项，不调用 AI，全程离线' },
        { kind: 'out', text: '  导出         HTML / 10 表公式 Excel / Stata / Word / PPT' },
      );
    } else if (cmd === 'stack') {
      sfx.tick();
      out.push(
        { kind: 'ok', text: '研究与开发用到的工具' },
        { kind: 'out', text: '  研究   Python · R · 双重差分 · RIF 分位数回归 · Double ML · 42 部门动态 CGE' },
        { kind: 'out', text: '  本站   Astro 7 · React 19 · TypeScript · WebGL · Tailwind 4 · Motion' },
        { kind: 'out', text: '  AI     Claude Code · Codex（口径核验与最终判断由我负责）' },
      );
    } else if (cmd === 'whoami') {
      sfx.tick();
      out.push(
        { kind: 'ok', text: '赵林涛 (Lin Tao Zhao) · 兰州大学税务专业硕士' },
        { kind: 'out', text: '定位：把复杂的问题研究清楚，把有用的想法做成作品。' },
        { kind: 'out', text: 'GitHub：https://github.com/zhao-yushen' },
      );
    } else if (cmd === 'sfx') {
      if (arg === 'on' || arg === '1') {
        setSfxEnabled(true);
        out.push({ kind: 'ok', text: '界面音效已开启。' });
      } else if (arg === 'off' || arg === '0') {
        setSfxEnabled(false);
        out.push({ kind: 'out', text: '界面音效已关闭。' });
      } else {
        const next = toggleSfx();
        out.push({ kind: 'ok', text: `界面音效：${next ? '开启' : '关闭'}` });
      }
    } else {
      sfx.alert();
      out.push({ kind: 'err', text: `未知命令: ${cmd}。输入 help 查看可用指令。` });
    }

    pushLines(out);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="no-print fixed inset-0 z-[95] flex items-start justify-center bg-[#050911]/78 px-4 pt-[9vh] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="站内索引、项目问答与命令行"
            className="w-full max-w-[46rem] overflow-hidden rounded-2xl border border-ice/25 bg-[#0c1424]/96 shadow-[0_40px_120px_-28px_rgb(0_0_0/0.95),0_0_42px_-16px_rgb(79_209_232/0.3)] backdrop-blur-2xl"
            initial={{ y: 14, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mode Switcher Bar (3 modes: Index · Ask My Work Q&A · CLI) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-fg/10 bg-[#080e1a] px-4 py-2.5">
              <div role="tablist" aria-label="切换模式" className="inline-flex rounded-full border border-fg/12 bg-void p-0.5 text-[0.74rem]">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'index'}
                  onClick={() => {
                    sfx.tick();
                    setMode('index');
                  }}
                  className={`rounded-full px-3.5 py-1 transition ${mode === 'index' ? 'bg-lamp font-medium text-void' : 'text-fg/72 hover:text-fg'}`}
                >
                  索引搜索
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'qa'}
                  onClick={() => {
                    sfx.tick();
                    setMode('qa');
                  }}
                  className={`rounded-full px-3.5 py-1 transition ${mode === 'qa' ? 'bg-ice font-medium text-void' : 'text-fg/72 hover:text-fg'}`}
                >
                  问答
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'cli'}
                  onClick={() => {
                    sfx.tick();
                    setMode('cli');
                  }}
                  className={`mono rounded-full px-3.5 py-1 transition ${mode === 'cli' ? 'bg-fg font-medium text-void' : 'text-fg/72 hover:text-fg'}`}
                >
                  命令行
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={openDossier}
                  className="mono hidden text-[0.7rem] text-lamp hover:underline sm:inline"
                >
                  个人档案 PDF ↗
                </button>
                <button type="button" onClick={() => setOpen(false)} className="mono text-[0.7rem] text-dim hover:text-fg">
                  关闭 Esc
                </button>
              </div>
            </div>

            {mode === 'index' ? (
              <div
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setOpen(false);
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setSel((s) => Math.min(s + 1, results.length - 1));
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setSel((s) => Math.max(s - 1, 0));
                  }
                  if (e.key === 'Enter' && results[sel]) go(results[sel]);
                }}
              >
                <div className="flex items-center gap-3 border-b border-fg/10 px-5 py-3.5">
                  <span className="shrink-0 text-[0.8rem] text-ice">搜索</span>
                  <input
                    ref={searchRef}
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setSel(0);
                    }}
                    placeholder="输入作品、档案、问答、全景…"
                    aria-label="查找"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls="palette-list"
                    aria-activedescendant={results[sel] ? `palette-${sel}` : undefined}
                    className="w-full bg-transparent text-[0.96rem] text-fg outline-none placeholder:text-dim"
                  />
                </div>
                <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-auto p-2">
                  {results.length === 0 && (
                    <li className="px-4 py-6 text-[0.9rem] text-dim">没有找到“{q}”。试试切换到上方“问答”或“命令行”。</li>
                  )}
                  {results.map((r, i) => (
                    <li key={r.href + r.label} id={`palette-${i}`} role="option" aria-selected={i === sel}>
                      <button
                        type="button"
                        onMouseEnter={() => setSel(i)}
                        onClick={() => go(r)}
                        className={`flex w-full items-baseline justify-between gap-4 rounded-xl px-4 py-2.5 text-left transition-colors ${
                          i === sel ? 'bg-ice text-void' : 'text-fg hover:bg-fg/5'
                        }`}
                      >
                        <span className="text-[0.92rem] font-normal">{r.label}</span>
                        <span className={`text-[0.76rem] ${i === sel ? 'text-void/75' : 'text-dim'}`}>{r.hint}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between border-t border-fg/10 px-5 py-2.5 text-[0.72rem] text-dim">
                  <span>↑ ↓ 选择 · Enter 执行</span>
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={() => setMode('qa')} className="text-ice hover:underline">
                      看 10 组常见问答 →
                    </button>
                    <button type="button" onClick={() => setMode('cli')} className="mono text-lamp hover:underline">
                      命令行
                    </button>
                  </div>
                </div>
              </div>
            ) : mode === 'qa' ? (
              <div className="flex flex-col">
                {/* Q&A Search & Category Filter Bar */}
                <div className="border-b border-fg/10 bg-[#091120] px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="shrink-0 text-[0.8rem] text-ice">问答</span>
                    <input
                      ref={qaRef}
                      value={qaQuery}
                      onChange={(e) => setQaQuery(e.target.value)}
                      placeholder="按关键词检索问题（如：零 AI、WAPE、双路径、CGE、回滚、Claude）…"
                      aria-label="检索项目问答"
                      className="w-full bg-transparent text-[0.9rem] text-fg outline-none placeholder:text-dim"
                    />
                    {qaQuery && (
                      <button
                        type="button"
                        onClick={() => setQaQuery('')}
                        className="mono text-[0.7rem] text-dim hover:text-white"
                      >
                        清空
                      </button>
                    )}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {(['全部', '产品工程', '研究方法', 'AI 工作流'] as QaCategory[]).map((cat) => {
                        const count = cat === '全部' ? QA_ITEMS.length : QA_ITEMS.filter((x) => x.category === cat).length;
                        const active = qaCat === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              sfx.tick();
                              setQaCat(cat);
                            }}
                            className={`rounded-full border px-2.5 py-0.5 text-[0.72rem] transition ${
                              active
                                ? 'border-ice bg-ice/16 text-ice'
                                : 'border-fg/12 bg-void/65 text-fg/68 hover:border-fg/28 hover:text-white'
                            }`}
                          >
                            {cat} <span className="mono ml-0.5 opacity-70">{count}</span>
                          </button>
                        );
                      })}
                    </div>
                    <span className="mono text-[0.7rem] text-fg/50">
                      回答都对应已核对过的内容
                    </span>
                  </div>
                </div>

                {/* Q&A Accordion List */}
                <div className="max-h-[54vh] space-y-2 overflow-y-auto p-3.5">
                  {qaResults.length === 0 && (
                    <p className="px-3 py-8 text-center text-[0.88rem] text-dim">
                      未匹配到“{qaQuery}”。试试清空关键词或切换分类查看全部 10 组问答。
                    </p>
                  )}
                  {qaResults.map((item) => {
                    const expanded = openQaId === item.id || (qaQuery.trim().length > 0 && qaResults.length <= 3);
                    return (
                      <div
                        key={item.id}
                        className={`overflow-hidden rounded-xl border transition ${
                          expanded
                            ? 'border-ice/42 bg-[#0e1a30]/95 shadow-[0_14px_38px_-22px_rgb(79_209_232/0.45)]'
                            : 'border-fg/10 bg-[#0a1222]/75 hover:border-fg/24'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            sfx.tick();
                            setOpenQaId((cur) => (cur === item.id ? '' : item.id));
                          }}
                          className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="mono rounded border border-lamp/30 bg-lamp/10 px-1.5 py-0.5 text-[0.7rem] text-lamp">
                                {item.category}
                              </span>
                              <span className="mono text-[0.7rem] text-ice/85">{item.tag}</span>
                            </div>
                            <p className="mt-1.5 font-serif text-[0.95rem] leading-[1.45] text-white">{item.q}</p>
                          </div>
                          <span className={`mono mt-1 shrink-0 text-[0.8rem] transition ${expanded ? 'text-ice' : 'text-dim'}`}>
                            {expanded ? '−' : '+'}
                          </span>
                        </button>
                        {expanded && (
                          <div className="border-t border-fg/8 bg-[#08101e]/90 px-4 py-3.5">
                            <p className="text-[0.84rem] leading-[1.78] text-fg/85">{item.a}</p>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-fg/8 pt-2.5">
                              <span className="mono text-[0.7rem] text-ice/90">依据：{item.evidence}</span>
                              {item.target && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (item.target?.dossier) openDossier();
                                    else if (item.target?.hash) {
                                      sfx.warp();
                                      jumpWorld(item.target.hash);
                                    }
                                  }}
                                  className="mono rounded-full border border-lamp/40 bg-lamp/12 px-2.5 py-0.5 text-[0.7rem] text-lamp transition hover:bg-lamp hover:text-void"
                                >
                                  {item.target.label} →
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col">
                <div ref={cliLogRef} className="mono h-[38vh] overflow-y-auto bg-[#060b14] p-4 text-[0.78rem] leading-[1.72]">
                  {lines.map((l) => (
                    <p
                      key={l.id}
                      className={`whitespace-pre-wrap ${
                        l.kind === 'cmd'
                          ? 'mt-2 text-lamp'
                          : l.kind === 'ok'
                            ? 'text-ice'
                            : l.kind === 'err'
                              ? 'text-proof'
                              : 'text-fg/80'
                      }`}
                    >
                      {l.text}
                    </p>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5 border-t border-fg/10 bg-[#080e1a] px-4 py-2">
                  {QUICK_CMDS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => runCommand(c)}
                      className="mono rounded-md border border-fg/14 bg-void px-2 py-0.5 text-[0.7rem] text-fg/75 transition hover:border-ice hover:text-ice"
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runCommand(cmdInput);
                  }}
                  className="flex items-center gap-2 border-t border-fg/10 bg-[#0a111f] px-4 py-3"
                >
                  <span className="mono text-[0.8rem] text-ice">zlt@studio:~$</span>
                  <input
                    ref={cliRef}
                    value={cmdInput}
                    onChange={(e) => setCmdInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setOpen(false);
                      if (e.key === 'ArrowUp' && history.length > 0) {
                        e.preventDefault();
                        const next = Math.min(histIdx + 1, history.length - 1);
                        setHistIdx(next);
                        setCmdInput(history[next]);
                      }
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        const next = histIdx - 1;
                        setHistIdx(next);
                        setCmdInput(next < 0 ? '' : history[next]);
                      }
                    }}
                    placeholder="输入 help / ls / grid / qa / resume / warp peertrace…"
                    className="mono w-full bg-transparent text-[0.85rem] text-white outline-none placeholder:text-dim"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
