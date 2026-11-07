import React from 'react';
import { 
  Activity, 
  TrendingDown, 
  ShieldCheck, 
  Server, 
  HardDrive, 
  Clock, 
  Wifi, 
  WifiOff, 
  ArrowUpRight, 
  Zap, 
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  Legend, 
  AreaChart, 
  Area 
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { ClinicalTooltip } from '../common/ClinicalTooltip';

export const Module1GlobalOrchestrator: React.FC = () => {
  const {
    currentRound,
    maxRounds,
    convergenceHistory,
    nodes,
    isHospitalCOffline,
    differentialPrivacyEnabled,
    dpEpsilon,
    weightsInFlight,
    simulateLiveRound,
    resetSimulation
  } = useApp();

  const latestStats = convergenceHistory[convergenceHistory.length - 1] || {
    globalLoss: 0.342,
    globalAuc: 0.878,
    globalF1: 0.849,
    weightDivergence: 0.076,
    payloadKB: 142.6,
  };

  const prevStats = convergenceHistory.length > 1 
    ? convergenceHistory[convergenceHistory.length - 2] 
    : { globalLoss: 0.361, globalAuc: 0.866 };

  const lossReductionPct = (((prevStats.globalLoss - latestStats.globalLoss) / prevStats.globalLoss) * 100).toFixed(1);

  // Topology node locations in SVG viewBox 0 0 700 360
  // Central Server: (350, 180)
  // Hospital A: (120, 80)
  // Hospital B: (580, 80)
  // Hospital C: (350, 310)
  const serverPos = { x: 350, y: 165 };
  const nodeAPos = { x: 120, y: 85 };
  const nodeBPos = { x: 580, y: 85 };
  const nodeCPos = { x: 350, y: 295 };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Global Rounds Progress */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg relative overflow-hidden backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              Global Rounds
            </span>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/40">
              Round {currentRound} / {maxRounds}
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold text-white tracking-tight">
              {currentRound}
            </span>
            <span className="text-xs text-slate-400 font-mono">/ {maxRounds} rounds completed</span>
          </div>
          {/* Progress Bar */}
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-2.5">
            <div 
              className="bg-gradient-to-r from-cyan-500 to-teal-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${(currentRound / maxRounds) * 100}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 font-mono">
            <span>Payload / Round: <strong className="text-cyan-300">~142.6 KB</strong></span>
            <ClinicalTooltip 
              title="Bandwidth Optimization"
              content="Instead of uploading 2.4 GB of raw electronic health records (DICOM/EHR) violating patient privacy laws, only gradient weights (142 KB) are transmitted."
            >
              <span className="text-emerald-400 font-semibold cursor-help">2.4 GB Raw Saved</span>
            </ClinicalTooltip>
          </div>
        </div>

        {/* Global Convergence Loss */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg relative overflow-hidden backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-mono uppercase tracking-wider flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-teal-400" />
              Global Cross-Entropy Loss
            </span>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/40">
              -{lossReductionPct}% vs last
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold text-teal-300 tracking-tight font-mono">
              {latestStats.globalLoss.toFixed(3)}
            </span>
            <span className="text-xs text-emerald-400 flex items-center font-medium">
              <ArrowUpRight className="w-3.5 h-3.5 rotate-90 text-emerald-400" />
              Converging
            </span>
          </div>
          <p className="text-xs text-slate-400 mb-2.5">
            Synchronized via Federated Averaging (FedAvg) with momentum.
          </p>
          <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 font-mono">
            <span>Target Threshold: <strong className="text-slate-300">&lt; 0.350</strong></span>
            <span className="text-teal-400 font-medium">Optimal</span>
          </div>
        </div>

        {/* Global Model Accuracy & ROC-AUC */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg relative overflow-hidden backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              Diagnostic Discrimination
            </span>
            <span className="text-[11px] font-mono text-indigo-300 bg-indigo-950/60 px-1.5 py-0.5 rounded border border-indigo-800/40">
              F1: {(latestStats.globalF1 * 100).toFixed(1)}%
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold text-indigo-200 tracking-tight font-mono">
              {(latestStats.globalAuc * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-slate-400 font-sans font-medium">ROC-AUC</span>
          </div>
          <p className="text-xs text-slate-400 mb-2.5">
            Multi-center clinical validation cohort (n=1,050 total patients).
          </p>
          <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 font-mono">
            <span>Brier Calibration: <strong className="text-indigo-300">0.126</strong></span>
            <span className="text-indigo-400 font-semibold">SaMD Ready</span>
          </div>
        </div>

        {/* Privacy Budget Gauge (RDP) */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-lg relative overflow-hidden backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span className="font-mono uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Privacy Budget (RDP)
            </span>
            <span className="text-[11px] font-mono text-emerald-300 bg-emerald-950/70 px-1.5 py-0.5 rounded border border-emerald-800/40 font-semibold">
              SAFE TIER
            </span>
          </div>
          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold text-emerald-300 tracking-tight font-mono">
              ε = {dpEpsilon}
            </span>
            <span className="text-xs text-slate-400 font-mono">δ = 10⁻⁵</span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden mb-2.5">
            <div 
              className="bg-emerald-500 h-full rounded-full"
              style={{ width: `${Math.min(100, (dpEpsilon / 5.0) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-800/60 pt-2 font-mono">
            <span>Noise: <strong className="text-slate-300">{differentialPrivacyEnabled ? 'Gaussian Active' : 'Off'}</strong></span>
            <span className="text-emerald-400">Zero Patient Egress</span>
          </div>
        </div>
      </div>

      {/* Live Training & Interactive Topology Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Server className="w-5 h-5 text-cyan-400" />
                Live Federated Topology & Weight Stream Transmission Map
              </h2>
              <p className="text-xs text-slate-400">
                Real-time gRPC weight tensor synchronization between Flower Central Aggregator and distributed hospital silos.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={resetSimulation}
                className="flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
                title="Reset Simulation to Round 1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset FL</span>
              </button>
            </div>
          </div>

          {/* SVG Topology Visualizer Canvas */}
          <div className="relative w-full aspect-[16/9] min-h-[320px] max-h-[420px] bg-slate-950/80 rounded-xl mt-4 border border-slate-800/80 overflow-hidden flex items-center justify-center bg-grid-pattern">
            <svg className="w-full h-full" viewBox="0 0 700 360" fill="none">
              <defs>
                {/* Glow Filter */}
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <linearGradient id="gradCyanTeal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
                <linearGradient id="gradIndigo" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>

              {/* Connecting Channels */}
              {/* Central to Hospital A */}
              <path
                d={`M ${serverPos.x} ${serverPos.y} L ${nodeAPos.x} ${nodeAPos.y}`}
                stroke="#0d9488"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeOpacity="0.6"
              />
              {/* Central to Hospital B */}
              <path
                d={`M ${serverPos.x} ${serverPos.y} L ${nodeBPos.x} ${nodeBPos.y}`}
                stroke="#6366f1"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeOpacity="0.6"
              />
              {/* Central to Hospital C */}
              <path
                d={`M ${serverPos.x} ${serverPos.y} L ${nodeCPos.x} ${nodeCPos.y}`}
                stroke={isHospitalCOffline ? '#ef4444' : '#f59e0b'}
                strokeWidth={isHospitalCOffline ? '1.5' : '2'}
                strokeDasharray={isHospitalCOffline ? '2 6' : '4 4'}
                strokeOpacity={isHospitalCOffline ? '0.3' : '0.6'}
              />

              {/* Animated Weight Transmission Particles */}
              {weightsInFlight && (
                <>
                  {/* Upstream ΔW to Server from A */}
                  <circle r="4" fill="#2dd4bf" filter="url(#glow)">
                    <animateMotion
                      path={`M ${nodeAPos.x} ${nodeAPos.y} L ${serverPos.x} ${serverPos.y}`}
                      dur="1.2s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  {/* Downstream W_t+1 broadcast to A */}
                  <circle r="3.5" fill="#06b6d4" filter="url(#glow)">
                    <animateMotion
                      path={`M ${serverPos.x} ${serverPos.y} L ${nodeAPos.x} ${nodeAPos.y}`}
                      dur="1.2s"
                      begin="0.6s"
                      repeatCount="indefinite"
                    />
                  </circle>

                  {/* Upstream ΔW to Server from B */}
                  <circle r="4" fill="#818cf8" filter="url(#glow)">
                    <animateMotion
                      path={`M ${nodeBPos.x} ${nodeBPos.y} L ${serverPos.x} ${serverPos.y}`}
                      dur="1.5s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle r="3.5" fill="#06b6d4" filter="url(#glow)">
                    <animateMotion
                      path={`M ${serverPos.x} ${serverPos.y} L ${nodeBPos.x} ${nodeBPos.y}`}
                      dur="1.5s"
                      begin="0.75s"
                      repeatCount="indefinite"
                    />
                  </circle>

                  {/* Hospital C (only if online) */}
                  {!isHospitalCOffline && (
                    <>
                      <circle r="4" fill="#fbbf24" filter="url(#glow)">
                        <animateMotion
                          path={`M ${nodeCPos.x} ${nodeCPos.y} L ${serverPos.x} ${serverPos.y}`}
                          dur="2.2s"
                          repeatCount="indefinite"
                        />
                      </circle>
                      <circle r="3.5" fill="#06b6d4" filter="url(#glow)">
                        <animateMotion
                          path={`M ${serverPos.x} ${serverPos.y} L ${nodeCPos.x} ${nodeCPos.y}`}
                          dur="2.2s"
                          begin="1.1s"
                          repeatCount="indefinite"
                        />
                      </circle>
                    </>
                  )}
                </>
              )}

              {/* Central Flower Aggregator Node */}
              <g transform={`translate(${serverPos.x}, ${serverPos.y})`}>
                <circle r="42" fill="#090d16" stroke="#06b6d4" strokeWidth="2.5" filter="url(#glow)" />
                <circle r="32" fill="#06b6d4" fillOpacity="0.12" />
                <circle r="22" fill="#0891b2" fillOpacity="0.3" />
                <text y="-5" textAnchor="middle" fill="#22d3ee" fontSize="12" fontWeight="bold" fontFamily="sans-serif">
                  FLOWER
                </text>
                <text y="10" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  FedAvg Hub
                </text>
                <text y="22" textAnchor="middle" fill="#38bdf8" fontSize="8" fontFamily="monospace">
                  R{currentRound} / 10
                </text>
              </g>

              {/* Hospital A Node */}
              <g transform={`translate(${nodeAPos.x}, ${nodeAPos.y})`}>
                <circle r="34" fill="#090d16" stroke="#0d9488" strokeWidth="2" />
                <circle r="26" fill="#0d9488" fillOpacity="0.15" />
                <text y="-4" textAnchor="middle" fill="#2dd4bf" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
                  Hospital A
                </text>
                <text y="9" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                  Cardiology
                </text>
                <text y="19" textAnchor="middle" fill="#5eead4" fontSize="8" fontFamily="monospace">
                  n=450
                </text>
              </g>

              {/* Hospital B Node */}
              <g transform={`translate(${nodeBPos.x}, ${nodeBPos.y})`}>
                <circle r="34" fill="#090d16" stroke="#6366f1" strokeWidth="2" />
                <circle r="26" fill="#6366f1" fillOpacity="0.15" />
                <text y="-4" textAnchor="middle" fill="#a5b4fc" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
                  Hospital B
                </text>
                <text y="9" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                  Metro General
                </text>
                <text y="19" textAnchor="middle" fill="#c7d2fe" fontSize="8" fontFamily="monospace">
                  n=320
                </text>
              </g>

              {/* Hospital C Node */}
              <g transform={`translate(${nodeCPos.x}, ${nodeCPos.y})`}>
                <circle 
                  r="34" 
                  fill="#090d16" 
                  stroke={isHospitalCOffline ? '#ef4444' : '#f59e0b'} 
                  strokeWidth="2" 
                />
                <circle 
                  r="26" 
                  fill={isHospitalCOffline ? '#ef4444' : '#f59e0b'} 
                  fillOpacity="0.15" 
                />
                <text 
                  y="-4" 
                  textAnchor="middle" 
                  fill={isHospitalCOffline ? '#fca5a5' : '#fcd34d'} 
                  fontSize="11" 
                  fontWeight="bold" 
                  fontFamily="sans-serif"
                >
                  Hospital C
                </text>
                <text y="9" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                  {isHospitalCOffline ? 'STRAGGLER' : 'Rural Clinic'}
                </text>
                <text 
                  y="19" 
                  textAnchor="middle" 
                  fill={isHospitalCOffline ? '#ef4444' : '#fde68a'} 
                  fontSize="8" 
                  fontFamily="monospace"
                >
                  {isHospitalCOffline ? 'OFFLINE' : 'n=280'}
                </text>
              </g>
            </svg>

            {/* Overlaid Status Badges */}
            <div className="absolute top-3 left-3 bg-slate-900/90 border border-slate-700/80 px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-slate-300 backdrop-blur-md">
              <span className="text-cyan-400 font-semibold">Federation Mode:</span> Synchronous FedAvg with RDP
            </div>

            <div className="absolute bottom-3 right-3 bg-slate-900/90 border border-slate-700/80 px-2.5 py-1.5 rounded-lg text-[11px] font-mono text-slate-300 backdrop-blur-md flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>TLS 1.3 End-to-End Tunnel Active</span>
            </div>
          </div>

          {/* Node Summary Sub-grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
            {nodes.filter(n => n.type === 'client').map(node => (
              <div 
                key={node.id}
                className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-xs text-white truncate">{node.name.split(' (')[0]}</span>
                  <span 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: node.status === 'offline' ? '#ef4444' : node.color }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400">
                  <div>
                    <span className="text-slate-500 block">Latency</span>
                    <span className="text-slate-200">{node.latencyMs} ms</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Local Epochs</span>
                    <span className="text-slate-200">{node.localEpochs} / rnd</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Gradient Norm</span>
                    <span className="text-slate-200">{node.gradientNorm}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">DP Epsilon</span>
                    <span className="text-teal-400">ε={node.privacyEpsilon}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time Multi-Series Loss & Weight Divergence Chart */}
        <div className="lg:col-span-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-cyan-400" />
                Convergence Curves by Silo
              </h3>
              <span className="text-[10px] font-mono bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">
                Cross-Entropy
              </span>
            </div>

            <p className="text-xs text-slate-400 my-3">
              Validation loss trajectories comparing local hospital SGD progress against the aggregated global FedAvg model.
            </p>

            <div className="h-60 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={convergenceHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="round" stroke="#64748b" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => `R${v}`} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10, fill: '#64748b' }} domain={[0.25, 0.8]} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                    labelStyle={{ color: '#22d3ee', fontWeight: 'bold' }}
                  />
                  <Line type="monotone" dataKey="globalLoss" name="Global FedAvg" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="hospitalALoss" name="Hospital A" stroke="#0d9488" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                  <Line type="monotone" dataKey="hospitalBLoss" name="Hospital B" stroke="#6366f1" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                  <Line type="monotone" dataKey="hospitalCLoss" name="Hospital C" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Weight Divergence Drift Metric ||W_k - W_G|| */}
          <div className="mt-4 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-mono text-slate-400 flex items-center gap-1">
                <span>Weight Divergence Drift</span>
                <ClinicalTooltip 
                  title="Parameter Drift Metric: ||W_k - W_G||"
                  content="Measures the Euclidean distance between local client weights and the global aggregated weight vector. Decreasing drift confirms convergence despite statistical Non-IID heterogeneity."
                >
                  <span className="text-cyan-400 cursor-help">ⓘ</span>
                </ClinicalTooltip>
              </span>
              <span className="font-mono text-cyan-300 font-bold">{latestStats.weightDivergence.toFixed(3)}</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-cyan-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, (latestStats.weightDivergence / 0.3) * 100)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 font-mono">
              Drift reduced by 73.2% since initialization (stabilized client gradients).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

