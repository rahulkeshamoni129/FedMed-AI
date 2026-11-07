import React, { useState } from 'react';
import { 
  Layers, 
  Database, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle, 
  Split, 
  Sliders, 
  Sparkles,
  FileSpreadsheet
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  Legend 
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { NON_IID_DISTRIBUTIONS } from '../../utils/mockData';
import { ClinicalTooltip } from '../common/ClinicalTooltip';

export const Module2NodeFederation: React.FC = () => {
  const { nodes, isHospitalCOffline } = useApp();
  const [activeTab, setActiveTab] = useState<'distribution' | 'heterogeneity' | 'quality'>('distribution');

  // Chart data for Disease vs Normal distribution across hospitals
  const labelSkewData = NON_IID_DISTRIBUTIONS.hospitals.map(h => ({
    name: h.name.split(' (')[0],
    Normal: h.normal,
    Disease: h.disease,
    total: h.total,
    rate: h.diseaseRate
  }));

  return (
    <div className="space-y-6">
      {/* Module Header & Concept Brief */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-5 h-5 text-teal-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Hospital Node Federation & Non-IID Data Heterogeneity Inspector
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-3xl">
            In clinical federated learning, data is naturally <strong className="text-teal-300">Non-IID (Not Independent & Identically Distributed)</strong>. 
            Hospitals treat distinct patient demographics, disease severities, and clinical protocols. 
            FedMed AI handles this statistical divergence via adaptive client weighing and Dirichlet distribution modeling ($\alpha = 0.5$).
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <ClinicalTooltip
            title="Dirichlet Skew Parameter α = 0.5"
            content="A lower alpha parameter signifies severe non-identical distribution among hospital partitions. At α=0.5, local nodes observe heavily skewed class proportions, requiring resilient aggregation algorithms like FedAvg + FedProx."
          >
            <div className="px-3 py-1.5 rounded-lg bg-teal-950/60 border border-teal-500/40 font-mono text-xs text-teal-300 flex items-center gap-1.5 cursor-help">
              <Sparkles className="w-3.5 h-3.5 text-teal-400" />
              <span>Dirichlet α = 0.5 (Severe Skew)</span>
            </div>
          </ClinicalTooltip>
        </div>
      </div>

      {/* Hospital Node Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {nodes.filter(n => n.type === 'client').map((node, index) => {
          const isOffline = node.id === 'hospital_c' && isHospitalCOffline;
          return (
            <div 
              key={node.id}
              className={`p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden backdrop-blur-sm ${
                isOffline 
                  ? 'bg-rose-950/20 border-rose-800/60 opacity-80' 
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 shadow-lg'
              }`}
            >
              {/* Top Accent Strip */}
              <div 
                className="absolute top-0 left-0 right-0 h-1"
                style={{ backgroundColor: isOffline ? '#ef4444' : node.color }}
              />

              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span 
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: isOffline ? '#ef4444' : node.color }}
                    />
                    <h3 className="font-bold text-sm text-white">{node.name}</h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{node.location}</p>
                </div>
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  isOffline 
                    ? 'bg-rose-950/80 border-rose-500/50 text-rose-300' 
                    : 'bg-slate-800/90 border-slate-700 text-slate-300'
                }`}>
                  {isOffline ? 'STRAGGLER' : 'ONLINE'}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs mb-3 text-slate-300 leading-relaxed font-sans">
                {node.cohortDescription}
              </div>

              {/* Node Stats */}
              <div className="grid grid-cols-2 gap-2 text-xs font-mono mb-4">
                <div className="p-2 rounded-lg bg-slate-800/50 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block font-sans">Private EHR Records</span>
                  <span className="text-sm font-bold text-white">{node.recordsCount} cases</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/50 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block font-sans">Disease Prevalence</span>
                  <span className="text-sm font-bold text-teal-400">{(node.highRiskRatio * 100).toFixed(0)}% CAD</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/50 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block font-sans">Local Epochs</span>
                  <span className="text-sm font-bold text-slate-200">{node.localEpochs} SGD iter</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/50 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block font-sans">Data Quality</span>
                  <span className="text-sm font-bold text-emerald-400">
                    {(100 - node.dataQuality.missingValuePct).toFixed(1)}% clean
                  </span>
                </div>
              </div>

              {/* Data Pipeline & Imputation */}
              <div className="border-t border-slate-800/80 pt-3 text-[11px] space-y-1.5 font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>Imputation:</span>
                  <span className="text-slate-200 text-right truncate max-w-[170px]" title={node.dataQuality.imputationMethod}>
                    {node.dataQuality.imputationMethod.split(' ')[0]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Scaling:</span>
                  <span className="text-slate-200">{node.dataQuality.scalingMethod.split(' ')[0]}</span>
                </div>
                <div className="flex justify-between items-center text-emerald-400">
                  <span className="flex items-center gap-1 font-sans">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Leakage Audit:
                  </span>
                  <span className="font-bold">PASSED (Zero Egress)</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Non-IID Distribution Matrix & Feature Heterogeneity Heatmap */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Split className="w-4 h-4 text-teal-400" />
              Non-IID Cross-Silo Heterogeneity Analysis
            </h3>
            <p className="text-xs text-slate-400">
              Examining label skew and clinical feature distributions that would cause isolated single-center models to fail on other cohorts.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-mono">
            <button
              onClick={() => setActiveTab('distribution')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === 'distribution' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Label Skew
            </button>
            <button
              onClick={() => setActiveTab('heterogeneity')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === 'heterogeneity' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Feature Drift Heatmap
            </button>
            <button
              onClick={() => setActiveTab('quality')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                activeTab === 'quality' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Zero-Leakage Audit
            </button>
          </div>
        </div>

        {/* Tab 1: Label Skew Chart */}
        {activeTab === 'distribution' && (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={labelSkewData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Normal" fill="#06b6d4" name="Normal (No CAD)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Disease" fill="#f59e0b" name="Cardiovascular Disease" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300">
                <span className="font-bold text-teal-400 block mb-1">Clinical Insight on Label Skew:</span>
                Hospital A has a <strong className="text-white">68% CAD positive rate</strong> due to being a tertiary referral center. 
                Hospital C (Rural Clinic) has only <strong className="text-white">36% CAD</strong>. 
                If trained locally without federation, Hospital A's model would overpredict disease on healthy individuals, while Hospital C would underdiagnose subtle ischemia.
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-teal-950/30 border border-teal-800/40">
                  <span className="text-[10px] text-teal-400 block">Hospital A</span>
                  <span className="font-bold text-white text-sm">68% CAD</span>
                </div>
                <div className="p-2.5 rounded-lg bg-indigo-950/30 border border-indigo-800/40">
                  <span className="text-[10px] text-indigo-400 block">Hospital B</span>
                  <span className="font-bold text-white text-sm">47% CAD</span>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/40">
                  <span className="text-[10px] text-amber-400 block">Hospital C</span>
                  <span className="font-bold text-white text-sm">36% CAD</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Feature Heterogeneity Heatmap Table */}
        {activeTab === 'heterogeneity' && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-left bg-slate-950/60">
                  <th className="py-2.5 px-3">Clinical Biomarker / Feature</th>
                  <th className="py-2.5 px-3 text-teal-300">Hospital A (Cardiology)</th>
                  <th className="py-2.5 px-3 text-indigo-300">Hospital B (Metro General)</th>
                  <th className="py-2.5 px-3 text-amber-300">Hospital C (Rural Clinic)</th>
                  <th className="py-2.5 px-3">ANOVA p-value</th>
                  <th className="py-2.5 px-3">Statistical Disparity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {NON_IID_DISTRIBUTIONS.featureHeterogeneity.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 px-3 text-white font-medium font-sans">{row.feature}</td>
                    <td className="py-2.5 px-3 text-slate-200">{row.hospitalA}</td>
                    <td className="py-2.5 px-3 text-slate-200">{row.hospitalB}</td>
                    <td className="py-2.5 px-3 text-slate-200">{row.hospitalC}</td>
                    <td className="py-2.5 px-3 text-cyan-400 font-bold">{row.pValue}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-amber-950/60 text-amber-300 border border-amber-800/40">
                        Significant Non-IID
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Zero-Leakage Audit */}
        {activeTab === 'quality' && (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>Feature Normalization Egress Check</span>
              </div>
              <p className="text-xs text-slate-300 font-sans">
                Standard scalers (mean, std dev) are computed strictly inside local hospital VPC boundaries. 
                No global mean or raw feature statistics are shared across nodes.
              </p>
              <div className="text-[11px] font-mono text-emerald-400 pt-1">
                Audit Result: ZERO LEAKAGE
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>Missing Value Imputation Isolation</span>
              </div>
              <p className="text-xs text-slate-300 font-sans">
                Hospitals impute missing laboratory markers using local k-Nearest Neighbors. 
                Cross-institution imputation models are strictly blocked by cryptographic sidecars.
              </p>
              <div className="text-[11px] font-mono text-emerald-400 pt-1">
                Audit Result: COMPLIANT (HIPAA § 164.514)
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4" />
                <span>Data Boundary Enforcement</span>
              </div>
              <p className="text-xs text-slate-300 font-sans">
                Hardware-enforced secure enclaves (Intel SGX / AWS Nitro) verify gradient tensors contain only floating-point weights, never embedded text or patient IDs.
              </p>
              <div className="text-[11px] font-mono text-emerald-400 pt-1">
                Audit Result: VERIFIED ENCLAVE
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

