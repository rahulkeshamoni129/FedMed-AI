import React from 'react';
import { 
  Network, 
  Layers, 
  Stethoscope, 
  Sparkles, 
  BarChart3, 
  ShieldAlert, 
  FileText, 
  Terminal, 
  Activity, 
  Server, 
  Building2, 
  ArrowRight, 
  ShieldCheck, 
  Clock, 
  TrendingDown, 
  Wifi, 
  WifiOff, 
  AlertTriangle,
  Play,
  RotateCcw,
  CheckCircle2
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip 
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { ModuleTab } from '../../types';
import { ClinicalTooltip } from '../common/ClinicalTooltip';

export const ModuleHomeOverview: React.FC = () => {
  const {
    setActiveModule,
    currentRound,
    maxRounds,
    convergenceHistory,
    nodes,
    isHospitalCOffline,
    differentialPrivacyEnabled,
    dpEpsilon,
    weightsInFlight,
    simulateLiveRound,
    resetSimulation,
    logs,
    useLiveBackend
  } = useApp();

  const latestStats = convergenceHistory[convergenceHistory.length - 1] || {
    globalLoss: 0.342,
    globalAuc: 0.878,
    globalF1: 0.849,
    weightDivergence: 0.076,
    payloadKB: 142.6,
  };

  const onlineNodes = nodes.filter(n => n.status !== 'offline');

  // Module quick launcher items
  const moduleCards: {
    id: ModuleTab;
    code: string;
    title: string;
    desc: string;
    icon: React.ReactNode;
    color: string;
    badge: string;
  }[] = [
    {
      id: 'orchestrator',
      code: 'M1',
      title: 'Global Orchestrator & Convergence',
      desc: 'Flower server coordinator, loss convergence curves, and weight divergence metrics.',
      icon: <Network className="w-5 h-5 text-cyan-400" />,
      color: 'border-cyan-500/40 hover:border-cyan-400',
      badge: 'FLWR Hub'
    },
    {
      id: 'federation',
      code: 'M2',
      title: 'Hospital Node Federation & Non-IID',
      desc: 'Inspect Hospital A, B, and C partitions, label skews, and Dirichlet feature heterogeneity.',
      icon: <Layers className="w-5 h-5 text-teal-400" />,
      color: 'border-teal-500/40 hover:border-teal-400',
      badge: 'Dirichlet α=0.5'
    },
    {
      id: 'decision_support',
      code: 'M3',
      title: 'Clinical Decision Support (Risk Predictor)',
      desc: 'Interactive 13-parameter UCI biomarker input, presets, and cardiovascular risk tiering.',
      icon: <Stethoscope className="w-5 h-5 text-cyan-300" />,
      color: 'border-cyan-400/40 hover:border-cyan-300',
      badge: 'UCI Schema'
    },
    {
      id: 'shap_xai',
      code: 'M4',
      title: 'Explainable AI & SHAP Transparency',
      desc: 'SHAP Waterfall force plots, counterfactual "What-If" vital adjustments, and global rankings.',
      icon: <Sparkles className="w-5 h-5 text-indigo-400" />,
      color: 'border-indigo-500/40 hover:border-indigo-400',
      badge: 'TreeSHAP'
    },
    {
      id: 'benchmark',
      code: 'M5',
      title: 'Three-Way Research Benchmark & Fairness',
      desc: 'Direct comparison: Isolated Local vs Centralized (Pooled) vs FedMed AI with parity audit.',
      icon: <BarChart3 className="w-5 h-5 text-teal-300" />,
      color: 'border-teal-500/40 hover:border-teal-300',
      badge: 'Audit & Parity'
    },
    {
      id: 'privacy_defense',
      code: 'M6',
      title: 'Privacy Defense & Attack Resilience',
      desc: 'Rényi Differential Privacy simulator, DLG gradient inversion resilience, and mTLS 1.3.',
      icon: <ShieldAlert className="w-5 h-5 text-emerald-400" />,
      color: 'border-emerald-500/40 hover:border-emerald-400',
      badge: 'DP Defense'
    },
    {
      id: 'physician_report',
      code: 'M7',
      title: 'Physician Report & Audit Trail',
      desc: 'Print/PDF diagnostic summary, physician validation workflow, and 21 CFR Part 11 audit stamps.',
      icon: <FileText className="w-5 h-5 text-amber-400" />,
      color: 'border-amber-500/40 hover:border-amber-400',
      badge: 'FDA SaMD'
    },
    {
      id: 'logs_api',
      code: 'M8',
      title: 'Live System Logs & OpenAPI Sandbox',
      desc: 'Streaming telemetry logs, environment switch, and live Swagger-ready REST endpoint testing.',
      icon: <Terminal className="w-5 h-5 text-purple-400" />,
      color: 'border-purple-500/40 hover:border-purple-400',
      badge: 'OpenAPI REST'
    }
  ];

  // SVG Topology positions in mini view
  const serverPos = { x: 260, y: 130 };
  const nodeAPos = { x: 90, y: 65 };
  const nodeBPos = { x: 430, y: 65 };
  const nodeCPos = { x: 260, y: 220 };

  return (
    <div className="space-y-6">
      {/* 1. Global System Status & Environmental Context Banner */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-400 glow-cyan">
            <Server className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white tracking-wide">
                FedMed AI Collaborative Federation Central Cockpit
              </h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                ACTIVE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Flower FLWR Aggregation Hub coordinating 3 distributed hospital nodes across privacy-preserving secure enclaves.
            </p>
          </div>
        </div>

        {/* Live Simulation Notice & Quick Action */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right text-xs font-mono">
            <div className="text-slate-400">Operating Environment:</div>
            <div className={useLiveBackend ? "text-emerald-400 font-bold" : "text-amber-400 font-bold"}>
              {useLiveBackend ? "Live FastAPI Service (Port 8000)" : "Deterministic Client Simulation"}
            </div>
          </div>
          <button
            onClick={() => setActiveModule('orchestrator')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors shadow-md"
          >
            <span>Open M1 Cockpit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Key Federated KPI Performance Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Federated Training Progress */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5 font-mono">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              FLWR Progress
            </span>
            <span className="text-cyan-400 font-bold">Round {currentRound} / {maxRounds}</span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-2xl font-black text-white font-mono">{currentRound * 10}%</span>
            <span className="text-xs text-slate-400 font-sans">global cycle completed</span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-cyan-500 to-teal-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${(currentRound / maxRounds) * 100}%` }}
            />
          </div>
        </div>

        {/* Cross-Entropy Loss */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5 font-mono">
            <span className="flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-teal-400" />
              Cross-Entropy Loss
            </span>
            <span className="text-emerald-400 font-bold">Converged</span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-2xl font-black text-teal-300 font-mono">{latestStats.globalLoss.toFixed(3)}</span>
            <span className="text-xs text-slate-400 font-sans">FedAvg global loss</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Target threshold: &lt; 0.350
          </div>
        </div>

        {/* Global Discrimination Accuracy */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5 font-mono">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              Model Discrimination
            </span>
            <span className="text-indigo-300 font-bold">F1: {(latestStats.globalF1 * 100).toFixed(1)}%</span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-2xl font-black text-indigo-200 font-mono">{(latestStats.globalAuc * 100).toFixed(1)}%</span>
            <span className="text-xs text-slate-400 font-sans">ROC-AUC</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            n=1,050 multi-center patients
          </div>
        </div>

        {/* Privacy Budget (RDP) */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5 font-mono">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Privacy Defense
            </span>
            <span className="text-emerald-400 font-bold">
              {differentialPrivacyEnabled ? 'DP Noise ON' : 'Noise OFF'}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-2xl font-black text-emerald-300 font-mono">ε = {dpEpsilon}</span>
            <span className="text-xs text-slate-400 font-mono">δ = 10⁻⁵</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400">
            Zero raw records egressed
          </div>
        </div>
      </div>

      {/* 3. Mid Grid: Interactive Topology Map & Loss Convergence Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Network Topology Visualizer Canvas */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Network className="w-4 h-4 text-cyan-400" />
                Multi-Center Distributed Network Topology
              </h3>
              <p className="text-xs text-slate-400">
                Pulsing gradient streams ($\Delta W$) flying from hospital client silos to the Central Flower Aggregator.
              </p>
            </div>
            <button
              onClick={() => setActiveModule('orchestrator')}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <span>Full View</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* SVG Canvas */}
          <div className="relative w-full aspect-[16/9] min-h-[260px] bg-slate-950/80 rounded-xl border border-slate-800/80 overflow-hidden flex items-center justify-center bg-grid-pattern">
            <svg className="w-full h-full" viewBox="0 0 520 280" fill="none">
              <defs>
                <filter id="homeGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Channels */}
              <path
                d={`M ${serverPos.x} ${serverPos.y} L ${nodeAPos.x} ${nodeAPos.y}`}
                stroke="#0d9488"
                strokeWidth="1.8"
                strokeDasharray="4 4"
                strokeOpacity="0.6"
              />
              <path
                d={`M ${serverPos.x} ${serverPos.y} L ${nodeBPos.x} ${nodeBPos.y}`}
                stroke="#6366f1"
                strokeWidth="1.8"
                strokeDasharray="4 4"
                strokeOpacity="0.6"
              />
              <path
                d={`M ${serverPos.x} ${serverPos.y} L ${nodeCPos.x} ${nodeCPos.y}`}
                stroke={isHospitalCOffline ? '#ef4444' : '#f59e0b'}
                strokeWidth={isHospitalCOffline ? '1.2' : '1.8'}
                strokeDasharray={isHospitalCOffline ? '2 6' : '4 4'}
                strokeOpacity={isHospitalCOffline ? '0.3' : '0.6'}
              />

              {/* Weight Particles */}
              {weightsInFlight && (
                <>
                  <circle r="3.5" fill="#2dd4bf" filter="url(#homeGlow)">
                    <animateMotion
                      path={`M ${nodeAPos.x} ${nodeAPos.y} L ${serverPos.x} ${serverPos.y}`}
                      dur="1.2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle r="3.5" fill="#818cf8" filter="url(#homeGlow)">
                    <animateMotion
                      path={`M ${nodeBPos.x} ${nodeBPos.y} L ${serverPos.x} ${serverPos.y}`}
                      dur="1.4s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  {!isHospitalCOffline && (
                    <circle r="3.5" fill="#fbbf24" filter="url(#homeGlow)">
                      <animateMotion
                        path={`M ${nodeCPos.x} ${nodeCPos.y} L ${serverPos.x} ${serverPos.y}`}
                        dur="2.0s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                </>
              )}

              {/* Central Server Node */}
              <g transform={`translate(${serverPos.x}, ${serverPos.y})`}>
                <circle r="36" fill="#090d16" stroke="#06b6d4" strokeWidth="2.5" filter="url(#homeGlow)" />
                <circle r="26" fill="#06b6d4" fillOpacity="0.15" />
                <text y="-4" textAnchor="middle" fill="#22d3ee" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
                  FLOWER HUB
                </text>
                <text y="9" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                  FedAvg Server
                </text>
                <text y="19" textAnchor="middle" fill="#38bdf8" fontSize="8" fontFamily="monospace">
                  R{currentRound}/10
                </text>
              </g>

              {/* Hospital A */}
              <g transform={`translate(${nodeAPos.x}, ${nodeAPos.y})`}>
                <circle r="28" fill="#090d16" stroke="#0d9488" strokeWidth="2" />
                <circle r="20" fill="#0d9488" fillOpacity="0.15" />
                <text y="-3" textAnchor="middle" fill="#2dd4bf" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
                  Hospital A
                </text>
                <text y="9" textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="monospace">
                  Cardiology
                </text>
              </g>

              {/* Hospital B */}
              <g transform={`translate(${nodeBPos.x}, ${nodeBPos.y})`}>
                <circle r="28" fill="#090d16" stroke="#6366f1" strokeWidth="2" />
                <circle r="20" fill="#6366f1" fillOpacity="0.15" />
                <text y="-3" textAnchor="middle" fill="#a5b4fc" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
                  Hospital B
                </text>
                <text y="9" textAnchor="middle" fill="#94a3b8" fontSize="7" fontFamily="monospace">
                  Metro Gen
                </text>
              </g>

              {/* Hospital C */}
              <g transform={`translate(${nodeCPos.x}, ${nodeCPos.y})`}>
                <circle 
                  r="28" 
                  fill="#090d16" 
                  stroke={isHospitalCOffline ? '#ef4444' : '#f59e0b'} 
                  strokeWidth="2" 
                />
                <circle 
                  r="20" 
                  fill={isHospitalCOffline ? '#ef4444' : '#f59e0b'} 
                  fillOpacity="0.15" 
                />
                <text 
                  y="-3" 
                  textAnchor="middle" 
                  fill={isHospitalCOffline ? '#fca5a5' : '#fcd34d'} 
                  fontSize="10" 
                  fontWeight="bold" 
                  fontFamily="sans-serif"
                >
                  Hospital C
                </text>
                <text 
                  y="9" 
                  textAnchor="middle" 
                  fill={isHospitalCOffline ? '#ef4444' : '#94a3b8'} 
                  fontSize="7" 
                  fontFamily="monospace"
                >
                  {isHospitalCOffline ? 'STRAGGLER' : 'Rural Clinic'}
                </text>
              </g>
            </svg>
          </div>

          {/* Node Summary Row */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono pt-1">
            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-teal-400 block font-bold">Hospital A</span>
              <span className="text-[11px] text-slate-300">450 cases • 38ms</span>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className="text-indigo-400 block font-bold">Hospital B</span>
              <span className="text-[11px] text-slate-300">320 cases • 52ms</span>
            </div>
            <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
              <span className={isHospitalCOffline ? "text-rose-400 block font-bold" : "text-amber-400 block font-bold"}>
                Hospital C
              </span>
              <span className="text-[11px] text-slate-300">
                {isHospitalCOffline ? "Offline" : "280 cases • 112ms"}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Convergence Trend Chart */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                FedAvg Loss Trajectory
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                Rounds 1 - {currentRound}
              </span>
            </div>

            <p className="text-xs text-slate-400 my-2.5">
              Global model cross-entropy loss monotonically decreasing across federated optimization rounds.
            </p>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={convergenceHistory} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="round" stroke="#64748b" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => `R${v}`} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10, fill: '#64748b' }} domain={[0.25, 0.75]} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Line type="monotone" dataKey="globalLoss" name="Global FedAvg" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="hospitalALoss" name="Hospital A" stroke="#0d9488" strokeWidth={1} strokeDasharray="2 2" dot={false} />
                  <Line type="monotone" dataKey="hospitalBLoss" name="Hospital B" stroke="#6366f1" strokeWidth={1} strokeDasharray="2 2" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 mt-2 text-xs font-mono flex items-center justify-between">
            <span className="text-slate-400">Weight Divergence (||W_k - W_G||):</span>
            <span className="text-cyan-300 font-bold">{latestStats.weightDivergence.toFixed(3)}</span>
          </div>
        </div>
      </div>

      {/* 4. Connected Hospital Nodes Overview Section */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-400" />
              Connected Hospital Nodes & Local Silo Profiles
            </h3>
            <p className="text-xs text-slate-400">
              Each clinical center maintains sovereign patient data; only mathematical weight deltas are communicated.
            </p>
          </div>
          <button
            onClick={() => setActiveModule('federation')}
            className="text-xs font-mono text-teal-400 hover:text-teal-300 flex items-center gap-1"
          >
            <span>Inspect Non-IID Skew (M2)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {nodes.filter(n => n.type === 'client').map(node => {
            const isOffline = node.id === 'hospital_c' && isHospitalCOffline;
            return (
              <div 
                key={node.id}
                className={`p-4 rounded-xl border transition-all ${
                  isOffline 
                    ? 'bg-rose-950/20 border-rose-800/60' 
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-2.5 h-2.5 rounded-full" 
                      style={{ backgroundColor: isOffline ? '#ef4444' : node.color }}
                    />
                    <span className="font-bold text-sm text-white">{node.name.split(' (')[0]}</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isOffline ? 'bg-rose-950 text-rose-300 border-rose-800' : 'bg-slate-800 text-slate-300 border-slate-700'
                  }`}>
                    {isOffline ? 'OFFLINE' : 'ONLINE'}
                  </span>
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 mb-3">
                  {node.cohortDescription}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-slate-800">
                  <div>
                    <span className="text-slate-500 text-[10px] block">Cohort Size</span>
                    <span className="text-white font-semibold">{node.recordsCount} cases</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Disease Ratio</span>
                    <span className="text-teal-400 font-semibold">{(node.highRiskRatio * 100).toFixed(0)}% CAD</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Local SGD</span>
                    <span className="text-slate-300">{node.localEpochs} epochs</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Privacy Bound</span>
                    <span className="text-emerald-400">ε={node.privacyEpsilon}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Quick Navigation Grid to All 8 Platform Modules */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div>
          <h3 className="text-base font-bold text-white tracking-wide">
            Platform Modules Direct Navigation
          </h3>
          <p className="text-xs text-slate-400">
            Click any module below or use the top navigation bar to access specialized clinical workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {moduleCards.map(mod => (
            <button
              key={mod.id}
              onClick={() => setActiveModule(mod.id)}
              className={`p-4 rounded-xl bg-slate-950/70 border text-left transition-all duration-200 hover:-translate-y-0.5 shadow-md group ${mod.color}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                  {mod.icon}
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 group-hover:bg-slate-700">
                  {mod.code} • {mod.badge}
                </span>
              </div>

              <div className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors mb-1">
                {mod.title}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                {mod.desc}
              </p>

              <div className="mt-3 flex items-center gap-1 text-xs font-mono text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">
                <span>Launch module</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 6. Recent System Telemetry Activity */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Recent Distributed Federation Telemetry</h3>
          </div>
          <button
            onClick={() => setActiveModule('logs_api')}
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            <span>View All Streaming Logs (M8)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1.5 font-mono text-xs max-h-48 overflow-y-auto">
          {logs.slice(0, 4).map(log => (
            <div key={log.id} className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-start gap-2.5">
              <span className="text-slate-400 text-[10px] whitespace-nowrap mt-0.5">{log.timestamp}</span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-800 text-cyan-300 border border-slate-700">
                {log.level}
              </span>
              <span className="text-slate-300 text-xs truncate flex-1">{log.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

