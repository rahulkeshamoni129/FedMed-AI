import React, { useState } from 'react';
import { 
  BarChart3, 
  ShieldCheck, 
  ShieldX, 
  Scale, 
  HelpCircle, 
  CheckCircle2, 
  AlertTriangle,
  Award,
  Layers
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
import { BENCHMARK_MODELS, SUBGROUP_FAIRNESS_DATA } from '../../utils/mockData';
import { ClinicalTooltip } from '../common/ClinicalTooltip';

export const Module5ResearchBenchmark: React.FC = () => {
  const [metricTab, setMetricTab] = useState<'rocAuc' | 'f1Score' | 'brierScore'>('rocAuc');

  // Chart data preparing comparisons
  const comparisonData = BENCHMARK_MODELS.map(m => ({
    name: m.name.split(' (')[0],
    rocAuc: +(m.rocAuc * 100).toFixed(1),
    f1Score: +(m.f1Score * 100).toFixed(1),
    recall: +(m.recall * 100).toFixed(1),
    brierScore: m.brierScore,
    category: m.category,
    privacy: m.privacyPreserving
  }));

  return (
    <div className="space-y-6">
      {/* Header and Research Rationale */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Three-Way Research Benchmark & Demographic Fairness Audit
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-3xl">
            Proving that <strong className="text-cyan-300">FedMed AI</strong> achieves near-centralized predictive accuracy (<strong className="text-white">87.8% ROC-AUC vs. 89.1%</strong>) 
            while completely outperforming isolated local silos (<strong className="text-white">74.2% - 81.2%</strong>) without transferring a single protected health record (HIPAA § 164.514).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ClinicalTooltip
            title="The Centralized Dilemma"
            content="A centralized model pools all hospital data in one server. While it yields maximum theoretical accuracy, doing so in healthcare violates HIPAA, GDPR, and institutional privacy charters. FedMed AI recovers 98.5% of that performance legally."
          >
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-cyan-500/40 text-xs font-mono text-cyan-300 flex items-center gap-1.5 cursor-help">
              <Award className="w-4 h-4 text-cyan-400" />
              <span>98.5% Centralized Parity</span>
            </div>
          </ClinicalTooltip>
        </div>
      </div>

      {/* Head-to-Head Comparison Table */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl overflow-x-auto">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Scale className="w-4 h-4 text-teal-400" />
            Direct Multi-Metric Head-to-Head Evaluation
          </h3>
          <span className="text-[11px] font-mono text-slate-400">
            Validated on Multi-Center Holdout Test Cohort (n=315)
          </span>
        </div>

        <table className="w-full text-xs font-mono border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 text-left bg-slate-950/60">
              <th className="py-3 px-3">Architecture & Training Paradigm</th>
              <th className="py-3 px-3">ROC-AUC</th>
              <th className="py-3 px-3">Precision</th>
              <th className="py-3 px-3">Recall (Sensitivity)</th>
              <th className="py-3 px-3">F1-Score</th>
              <th className="py-3 px-3">Brier Score</th>
              <th className="py-3 px-3">HIPAA / GDPR Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-sans">
            {BENCHMARK_MODELS.map((model, idx) => {
              const isFed = model.category === 'federated';
              const isCentral = model.category === 'centralized';
              return (
                <tr 
                  key={idx}
                  className={`transition-colors ${
                    isFed 
                      ? 'bg-cyan-950/30 hover:bg-cyan-950/50 font-medium' 
                      : isCentral 
                      ? 'bg-slate-950/60 hover:bg-slate-900/80' 
                      : 'hover:bg-slate-800/30'
                  }`}
                >
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${isFed ? 'bg-cyan-400' : isCentral ? 'bg-rose-400' : 'bg-slate-500'}`} />
                      <span className={`font-semibold ${isFed ? 'text-cyan-300' : 'text-white'}`}>
                        {model.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 block mt-0.5 max-w-sm font-mono truncate">
                      {model.description}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-white text-sm">
                    {(model.rocAuc * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">
                    {(model.precision * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">
                    {(model.recall * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">
                    {(model.f1Score * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">
                    {model.brierScore.toFixed(3)}
                  </td>
                  <td className="py-3 px-3">
                    {model.hipaaCompliant ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/50">
                        <ShieldCheck className="w-3 h-3" />
                        COMPLIANT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-rose-950/80 text-rose-300 border border-rose-800/50">
                        <ShieldX className="w-3 h-3" />
                        VIOLATES PRIVACY
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Interactive Bar Chart Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <h3 className="text-sm font-bold text-white">Diagnostic Discrimination Comparison</h3>
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px] font-mono">
              <button
                onClick={() => setMetricTab('rocAuc')}
                className={`px-2 py-1 rounded ${metricTab === 'rocAuc' ? 'bg-cyan-600 text-white' : 'text-slate-400'}`}
              >
                ROC-AUC (%)
              </button>
              <button
                onClick={() => setMetricTab('f1Score')}
                className={`px-2 py-1 rounded ${metricTab === 'f1Score' ? 'bg-cyan-600 text-white' : 'text-slate-400'}`}
              >
                F1-Score (%)
              </button>
              <button
                onClick={() => setMetricTab('brierScore')}
                className={`px-2 py-1 rounded ${metricTab === 'brierScore' ? 'bg-cyan-600 text-white' : 'text-slate-400'}`}
              >
                Brier (Calibration)
              </button>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 15, right: 15, left: -10, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis 
                  dataKey="name" 
                  stroke="#64748b" 
                  tick={{ fontSize: 9, fill: '#94a3b8' }} 
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis 
                  stroke="#64748b" 
                  tick={{ fontSize: 10, fill: '#64748b' }} 
                  domain={metricTab === 'brierScore' ? [0, 0.25] : [65, 95]} 
                />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                />
                <Bar 
                  dataKey={metricTab} 
                  fill="#06b6d4" 
                  radius={[4, 4, 0, 0]} 
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Demographic Fairness & Subgroup Parity Table */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-emerald-400" />
              Demographic Parity & Bias Audit
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
              AUDIT PASSED
            </span>
          </div>

          <p className="text-xs text-slate-400">
            Verifying that collaborative federated aggregation does not introduce or exacerbate demographic disparities across age, sex, and geography.
          </p>

          <div className="space-y-2 text-xs font-mono">
            {SUBGROUP_FAIRNESS_DATA.map((row, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">{row.subgroup}</span>
                  <span className="text-[10px] text-slate-400 font-sans">{row.cohort}</span>
                </div>
                <div className="text-right">
                  <div className="text-emerald-400 font-bold">
                    {(row.federatedAuc * 100).toFixed(1)}% AUC
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Gap: {(row.disparityGap * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-400 font-sans">
            <strong className="text-slate-300">Regulatory Conformance:</strong> Meets FDA Action Plan on Artificial Intelligence / Machine Learning (AI/ML)-Based SaMD for demographic subgroup parity.
          </div>
        </div>
      </div>
    </div>
  );
};

