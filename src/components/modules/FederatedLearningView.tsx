import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Server, 
  Play, 
  HelpCircle, 
  RotateCcw, 
  Activity, 
  TrendingDown, 
  CheckCircle2, 
  WifiOff,
  Cpu,
  Layers,
  ArrowRight,
  ShieldCheck,
  Database,
  BarChart2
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
import { ClinicalTooltip } from '../common/ClinicalTooltip';
import { fetchHospitalView, HospitalSpecificViewResponse } from '../../services/federationApi';

export const FederatedLearningView: React.FC = () => {
  const { 
    nodes, 
    currentRound, 
    maxRounds, 
    convergenceHistory, 
    isSimulatingRound, 
    simulateLiveRound, 
    resetSimulation, 
    toggleNodeAvailability,
    useLiveBackend,
    backendError,
    activePersona
  } = useApp();

  const [hospitalData, setHospitalData] = useState<HospitalSpecificViewResponse | null>(null);
  const [isLoadingHospital, setIsLoadingHospital] = useState<boolean>(false);

  const isHospitalView = activePersona === 'hospital_a' || activePersona === 'hospital_b' || activePersona === 'hospital_c';

  useEffect(() => {
    if (!isHospitalView || !useLiveBackend) {
      setHospitalData(null);
      return;
    }
    const loadData = async () => {
      setIsLoadingHospital(true);
      try {
        const res = await fetchHospitalView(activePersona);
        setHospitalData(res);
      } catch (err) {
        console.warn("Failed to load hospital-specific view:", err);
      } finally {
        setIsLoadingHospital(false);
      }
    };
    loadData();
  }, [activePersona, currentRound, useLiveBackend]);

  const latestStats = convergenceHistory[convergenceHistory.length - 1] || {
    globalLoss: 0.693,
    globalAuc: 0.500,
    weightDivergence: 0.000,
  };


  return (
    <div className="space-y-6">
      {/* 1. Header with Start Training & Concept Explanation */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              Federated Learning Orchestration
            </h1>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
              useLiveBackend 
                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40' 
                : 'bg-amber-950 text-amber-300 border-amber-800/40'
            }`}>
              {useLiveBackend ? '● LIVE BACKEND (SQLite & Checkpoints)' : '○ DEMO MODE (Client Simulation)'}
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Coordinating local model training on private hospital data. Parameter updates are persisted to SQLite and PyTorch checkpoints after each aggregated FedAvg round.
          </p>
          {backendError && (
            <p className="text-xs text-rose-400 mt-1 font-mono">
              Backend Notice: {backendError} (Running fallback mode)
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={resetSimulation}
            className="px-3 py-2 rounded-xl text-xs font-mono text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
            title="Reset training simulation to Round 0"
          >
            <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
            <span>Reset FL</span>
          </button>

          <button
            onClick={simulateLiveRound}
            disabled={isSimulatingRound || currentRound >= maxRounds}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-all shadow-md glow-cyan disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isSimulatingRound ? 'Executing Local SGD...' : `Start Training (Round ${currentRound}/${maxRounds})`}</span>
          </button>
        </div>
      </div>

      {/* 2. Educational "How Federated Learning Works" & FedAvg Math Breakdown Accordion Card */}
      <div className="p-4 rounded-xl bg-cyan-950/20 border border-cyan-500/20 text-xs text-slate-300 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="font-bold text-cyan-300 flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            How Global Model Aggregation (FedAvg) Works in Healthcare:
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/40">
            W_global = Σ (n_k / N) × W_k
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-[11px] font-sans">
          <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <span className="text-cyan-400 font-bold block mb-1">1. Local SGD Training (n_k)</span>
            Each hospital trains locally for 4–5 epochs on its private patient records ($n_k$). Raw patient biometrics never leave the local node silo.
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <span className="text-teal-400 font-bold block mb-1">2. DP-SGD Noise & Weight Transfer</span>
            Model parameter deltas ($W_k$) are clipped ($C=1.0$) and perturbed with Gaussian noise ($\sigma=0.85$) under Rényi Differential Privacy before sending.
          </div>
          <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
            <span className="text-indigo-400 font-bold block mb-1">3. Weighted FedAvg Aggregation (N)</span>
            The central orchestrator calculates W_global = Σ (n_k / N) * W_k over active nodes. If a node disconnects, weights dynamically re-normalize over active nodes.
          </div>
        </div>

        {/* Dynamic Aggregation Weights Display */}
        <div className="pt-2 border-t border-cyan-800/30 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
          <span className="text-slate-400">
            Current Active Training Cohort ($N$): <strong className="text-white">{nodes.filter(n => n.type === 'client' && n.status !== 'offline').reduce((acc, curr) => acc + (curr.recordsCount || 0), 0)} records</strong>
          </span>
          <div className="flex items-center gap-3">
            {nodes.filter(n => n.type === 'client').map(n => {
              const activeTotal = nodes.filter(c => c.type === 'client' && c.status !== 'offline').reduce((acc, curr) => acc + (curr.recordsCount || 0), 0);
              const pct = n.status === 'offline' ? 0 : activeTotal > 0 ? ((n.recordsCount || 0) / activeTotal * 100).toFixed(1) : '0.0';
              return (
                <span key={n.id} className={n.status === 'offline' ? 'text-slate-500 line-through' : 'text-cyan-300'}>
                  {n.name.split(' ')[0]}: {pct}% weight ({n.recordsCount} samples)
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Three Hospital Nodes Grid */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-400" />
              Participating Hospital Nodes (Silos)
            </h2>
            <span className="text-[11px] font-mono text-slate-400">
              Toggle any hospital online/offline to simulate realistic network dropouts and verify FedAvg weight re-balancing.
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {nodes.filter(n => n.type === 'client').map(node => {
              const isNodeOffline = node.status === 'offline';
              return (
                <button
                  key={node.id}
                  onClick={() => toggleNodeAvailability(node.id)}
                  className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1.5 ${
                    isNodeOffline
                      ? 'bg-rose-950/70 border-rose-600 text-rose-300 hover:bg-rose-900/80'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
                  title={`Toggle availability for ${node.name}`}
                >
                  <span className={`w-2 h-2 rounded-full ${isNodeOffline ? 'bg-rose-500' : 'bg-emerald-400'}`} />
                  <span>{node.name.split(' (')[0].replace('Hospital ', 'Node ')}: {isNodeOffline ? 'Offline' : 'Online'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {nodes.filter(n => n.type === 'client').map(node => {
            const isOffline = node.status === 'offline';
            const nodeStatus = isOffline 
              ? 'OFFLINE' 
              : isSimulatingRound 
                ? 'TRAINING' 
                : 'SYNCED';

            return (
              <div 
                key={node.id}
                className={`p-4 rounded-xl border transition-all ${
                  isOffline 
                    ? 'bg-rose-950/20 border-rose-800/60' 
                    : isSimulatingRound
                      ? 'bg-cyan-950/20 border-cyan-500/50 shadow-md'
                      : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span 
                      className={`w-2.5 h-2.5 rounded-full ${isSimulatingRound && !isOffline ? 'animate-ping' : ''}`} 
                      style={{ backgroundColor: isOffline ? '#ef4444' : node.color }}
                    />
                    <span className="font-bold text-sm text-white">{node.name.split(' (')[0]}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${
                      isOffline 
                        ? 'bg-rose-950 text-rose-300 border-rose-800' 
                        : nodeStatus === 'TRAINING'
                          ? 'bg-cyan-950 text-cyan-300 border-cyan-500'
                          : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                    }`}>
                      {nodeStatus}
                    </span>
                    <button
                      onClick={() => toggleNodeAvailability(node.id)}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors ${
                        isOffline
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700 hover:bg-emerald-900'
                          : 'bg-rose-950/80 text-rose-300 border-rose-700 hover:bg-rose-900'
                      }`}
                    >
                      {isOffline ? 'Reconnect' : 'Disconnect'}
                    </button>
                  </div>
                </div>

                <div className="text-xs text-slate-400 mb-3 font-mono">
                  {node.specialty} • {node.location.split(' — ')[0]}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-slate-800">
                  <div>
                    <span className="text-slate-500 text-[10px] block">Local Dataset</span>
                    <span className="text-white font-semibold">{node.recordsCount} records</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Disease Ratio</span>
                    <span className="text-teal-400 font-semibold">{(node.highRiskRatio * 100).toFixed(0)}% CAD</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Local SGD Epochs</span>
                    <span className="text-slate-200">{node.localEpochs} iters</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Network Latency</span>
                    <span className="text-slate-200">{isOffline ? 'Disconnected' : `${node.latencyMs} ms`}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Central Aggregator OR Hospital Client Specific View based on activePersona */}
      {isHospitalView && hospitalData ? (
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-teal-400" />
                <h2 className="text-base font-bold text-white tracking-wide">
                  {hospitalData.hospital_name}
                </h2>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  hospitalData.status === 'offline' 
                    ? 'bg-rose-950 text-rose-300 border-rose-800' 
                    : 'bg-emerald-950 text-emerald-300 border-emerald-800'
                }`}>
                  {hospitalData.status.toUpperCase()}
                </span>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {hospitalData.specialty} • Isolated Private Enclave
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-mono text-slate-400 block">FedAvg Contribution Weight</span>
              <span className="text-lg font-black font-mono text-cyan-300">{hospitalData.aggregation_weight_pct}%</span>
            </div>
          </div>

          {/* 4 Summary Stat Cards for this Hospital */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-slate-400 text-xs block mb-1">Local Training Samples</span>
              <span className="text-2xl font-black text-white font-mono">{hospitalData.training_samples}</span>
              <span className="text-[10px] text-teal-400 font-mono block mt-1">{(hospitalData.disease_positive_ratio * 100).toFixed(1)}% CAD Prevalence</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-slate-400 text-xs block mb-1">Latest Local Loss</span>
              <span className="text-2xl font-black text-teal-300 font-mono">{hospitalData.local_training_loss.toFixed(3)}</span>
              <span className="text-[10px] text-slate-400 font-mono block mt-1">Local SGD Objective</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-slate-400 text-xs block mb-1">Local ROC-AUC</span>
              <span className="text-2xl font-black text-indigo-300 font-mono">{(hospitalData.local_roc_auc * 100).toFixed(1)}%</span>
              <span className="text-[10px] text-slate-400 font-mono block mt-1">On Local Patient Cohort</span>
            </div>
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-slate-400 text-xs block mb-1">Gradient L2 Norm</span>
              <span className="text-2xl font-black text-amber-300 font-mono">{hospitalData.local_gradient_norm.toFixed(3)}</span>
              <span className="text-[10px] text-slate-400 font-mono block mt-1">Clipped at C={hospitalData.differential_privacy.clipping_norm}</span>
            </div>
          </div>

          {/* Local State Hash & Differential Privacy Envelope */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 text-xs font-mono">
            <div>
              <span className="text-slate-400 block">Local Client Model Weight Hash (Isolated):</span>
              <span className="text-cyan-400 font-bold">{hospitalData.local_state_hash}</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-300">
                DP-SGD Active (σ={hospitalData.differential_privacy.noise_multiplier}, ε={hospitalData.differential_privacy.epsilon})
              </span>
            </div>
          </div>

          {/* Local Training History Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-300 font-mono uppercase">
              {hospitalData.hospital_name} — Local Round History
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Round</th>
                    <th className="py-2 px-3">Local Training Loss</th>
                    <th className="py-2 px-3">Aggregation Status</th>
                    <th className="py-2 px-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {hospitalData.history.map((h, i) => (
                    <tr key={i} className="hover:bg-slate-950/40">
                      <td className="py-2 px-3 text-white font-bold">Round {h.round}</td>
                      <td className="py-2 px-3 text-teal-300">{h.local_loss.toFixed(3)}</td>
                      <td className="py-2 px-3">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800">
                          Contributed ({hospitalData.aggregation_weight_pct}%)
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-400">{h.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Central Aggregator & Multi-Round Trajectory (Global View) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Central Aggregator Card */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-cyan-400" />
                Central Federated Aggregator (FedAvg)
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                Consensus Active
              </span>
            </div>

            <div className="space-y-2.5 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Current Global Round:</span>
                <span className="text-white font-bold text-sm">Round {currentRound} / {maxRounds}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Global Cross-Entropy Loss:</span>
                <span className="text-teal-300 font-bold text-sm">{latestStats.globalLoss.toFixed(3)}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Multi-Center ROC-AUC:</span>
                <span className="text-indigo-300 font-bold text-sm">{(latestStats.globalAuc * 100).toFixed(1)}%</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                <span className="text-slate-400">Weight Divergence (||W_k - W_G||):</span>
                <span className="text-cyan-300 font-bold text-sm">{latestStats.weightDivergence.toFixed(3)}</span>
              </div>
            </div>
          </div>

          {/* Training Convergence Progress Chart */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-teal-400" />
                  Multi-Round Convergence Trajectory
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  FedAvg Loss Curve
                </span>
              </div>

              <div className="h-56 w-full mt-3">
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
                    <Line type="monotone" dataKey="hospitalCLoss" name="Hospital C" stroke="#f59e0b" strokeWidth={1} strokeDasharray="2 2" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-400 mt-2">
              Aggregated consensus across all active hospital silos. Individual patient data remains strictly isolated.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
