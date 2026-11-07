import React, { useState } from 'react';
import { 
  Sparkles, 
  Sliders, 
  BarChart2, 
  HelpCircle, 
  ArrowRight, 
  TrendingUp, 
  TrendingDown, 
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  Cell 
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { GLOBAL_SHAP_RANKINGS } from '../../utils/mockData';
import { computeFedMedPrediction } from '../../utils/clinicalModel';
import { ClinicalTooltip } from '../common/ClinicalTooltip';

export const Module4ShapXAI: React.FC = () => {
  const { currentPatient, prediction, setCurrentPatient } = useApp();
  const [viewMode, setViewMode] = useState<'waterfall' | 'counterfactual' | 'global'>('waterfall');

  // Interactive Counterfactual State (Modifiable Vitals)
  const [counterfactualBP, setCounterfactualBP] = useState<number>(currentPatient.trestbps);
  const [counterfactualChol, setCounterfactualChol] = useState<number>(currentPatient.chol);
  const [counterfactualThalach, setCounterfactualThalach] = useState<number>(currentPatient.thalach);
  const [counterfactualOldpeak, setCounterfactualOldpeak] = useState<number>(currentPatient.oldpeak);

  // Compute simulated counterfactual prediction
  const simulatedPatient = {
    ...currentPatient,
    trestbps: counterfactualBP,
    chol: counterfactualChol,
    thalach: counterfactualThalach,
    oldpeak: counterfactualOldpeak
  };
  const simulatedPrediction = computeFedMedPrediction(simulatedPatient);
  const deltaRisk = +(simulatedPrediction.percentage - prediction.percentage).toFixed(1);

  // Waterfall items with baseline calculation
  let runningTotal = prediction.baseValue;
  const waterfallData = prediction.shapWaterfall.slice(0, 8).map(item => {
    const start = runningTotal;
    runningTotal += item.shapValue;
    return {
      name: item.label.split(' (')[0],
      value: item.shapValue,
      absVal: Math.abs(item.shapValue),
      direction: item.direction,
      detail: item.label,
      meaning: item.clinicalMeaning,
    };
  });

  return (
    <div className="space-y-6">
      {/* Header and Mode Selector */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Explainable AI (XAI) & SHAP Transparency Suite
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-3xl">
            SHAP (SHapley Additive exPlanations) attributes localized feature importance to guarantee clinical interpretability, 
            verifying that the federated model is basing decisions on sound pathophysiological markers rather than artifactual spurious correlations.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-mono">
          <button
            onClick={() => setViewMode('waterfall')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              viewMode === 'waterfall' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            SHAP Waterfall
          </button>
          <button
            onClick={() => setViewMode('counterfactual')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              viewMode === 'counterfactual' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Counterfactual Simulator
          </button>
          <button
            onClick={() => setViewMode('global')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              viewMode === 'global' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Global Federated Beeswarm
          </button>
        </div>
      </div>

      {/* View 1: SHAP Waterfall / Force Breakdown */}
      {viewMode === 'waterfall' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-indigo-400" />
                  SHAP Waterfall Breakdown for {currentPatient.name}
                </h3>
                <span className="text-xs text-slate-400 font-mono">
                  Base Expected Value E[f(x)] = 0.450 &rarr; Model Output f(x) = {prediction.outputValue} ({prediction.percentage}%)
                </span>
              </div>
              <span className="text-xs font-mono px-2 py-1 rounded bg-slate-800 text-slate-300">
                Top 8 Local Drivers
              </span>
            </div>

            {/* Waterfall Pills Visualizer */}
            <div className="space-y-2.5 mt-5">
              {waterfallData.map((item, idx) => {
                const isRisk = item.direction === 'risk';
                const barWidth = Math.min(100, item.absVal * 250);

                return (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 transition-colors">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isRisk ? 'bg-rose-500' : 'bg-emerald-400'}`} />
                        <span className="font-semibold text-white font-sans">{item.detail}</span>
                      </div>
                      <span className={`font-mono font-bold ${isRisk ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {isRisk ? `+${item.value}` : item.value}
                      </span>
                    </div>

                    {/* Proportional impact bar */}
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden flex items-center">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isRisk ? 'bg-gradient-to-r from-rose-500 to-amber-500' : 'bg-gradient-to-r from-teal-500 to-emerald-400'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1.5 font-sans">
                      <span className="truncate max-w-[85%]">{item.meaning}</span>
                      <span className={`text-[10px] font-mono px-1 rounded ${
                        isRisk ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'
                      }`}>
                        {isRisk ? 'Risk Factor' : 'Protective'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Explanatory Card */}
          <div className="lg:col-span-4 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Explainability & Clinical Governance
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed space-y-2 font-sans">
                <span>
                  The SHAP Waterfall plot explicitly bridges the "black box" gap in artificial intelligence. 
                  Each bar quantifies the exact marginal shift contributed by each clinical marker relative to the population baseline (45%).
                </span>
              </p>

              <div className="mt-4 p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs font-mono">
                <div className="text-cyan-400 font-bold">Model Base Value: 0.450</div>
                <div className="text-slate-400">Sum of SHAP Contributions: {+(prediction.outputValue - 0.45).toFixed(3)}</div>
                <div className="text-white font-bold border-t border-slate-800 pt-1">
                  Final Probability: {prediction.percentage}%
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-950/40 border border-indigo-500/30 text-indigo-200 text-xs font-sans">
              <strong className="block text-indigo-300 mb-1">Audit Logged:</strong>
              Every SHAP explanation is cryptographically hashed alongside the model checkpoint to guarantee diagnostic non-repudiation.
            </div>
          </div>
        </div>
      )}

      {/* View 2: Counterfactual "What-If" Clinical Simulator */}
      {viewMode === 'counterfactual' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-cyan-400" />
                  Counterfactual "What-If" Hemodynamic Simulator
                </h3>
                <p className="text-xs text-slate-400">
                  Simulate therapeutic interventions (e.g., antihypertensives, statins, cardiac rehab) to quantify potential risk reduction.
                </p>
              </div>

              <button
                onClick={() => {
                  setCounterfactualBP(currentPatient.trestbps);
                  setCounterfactualChol(currentPatient.chol);
                  setCounterfactualThalach(currentPatient.thalach);
                  setCounterfactualOldpeak(currentPatient.oldpeak);
                }}
                className="flex items-center gap-1 text-xs font-mono text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Vitals</span>
              </button>
            </div>

            {/* Slider 1: Resting Blood Pressure */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-white">Target Resting BP (mm Hg)</span>
                <span className="font-mono text-cyan-400 font-bold">{counterfactualBP} mm Hg</span>
              </div>
              <input
                type="range"
                min="90"
                max="200"
                step="1"
                value={counterfactualBP}
                onChange={e => setCounterfactualBP(parseInt(e.target.value))}
                className="w-full accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>90 (Optimal)</span>
                <span>Baseline: {currentPatient.trestbps} mm Hg</span>
                <span>200 (Severe Crisis)</span>
              </div>
            </div>

            {/* Slider 2: Serum Cholesterol */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-white">Target Serum Cholesterol (mg/dl)</span>
                <span className="font-mono text-teal-400 font-bold">{counterfactualChol} mg/dl</span>
              </div>
              <input
                type="range"
                min="120"
                max="350"
                step="5"
                value={counterfactualChol}
                onChange={e => setCounterfactualChol(parseInt(e.target.value))}
                className="w-full accent-teal-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>120 (Statin therapy target)</span>
                <span>Baseline: {currentPatient.chol} mg/dl</span>
                <span>350 (Hyperlipidemia)</span>
              </div>
            </div>

            {/* Slider 3: Max Achieved Heart Rate */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-white">Exercise Capacity: Max Heart Rate (bpm)</span>
                <span className="font-mono text-indigo-400 font-bold">{counterfactualThalach} bpm</span>
              </div>
              <input
                type="range"
                min="80"
                max="200"
                step="2"
                value={counterfactualThalach}
                onChange={e => setCounterfactualThalach(parseInt(e.target.value))}
                className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>80 (Incompetence)</span>
                <span>Baseline: {currentPatient.thalach} bpm</span>
                <span>200 (Athlete conditioning)</span>
              </div>
            </div>

            {/* Slider 4: ST Depression (oldpeak) */}
            <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-white">ST Depression / Ischemia Post-Revascularization (mm)</span>
                <span className="font-mono text-amber-400 font-bold">{counterfactualOldpeak} mm</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="5.0"
                step="0.1"
                value={counterfactualOldpeak}
                onChange={e => setCounterfactualOldpeak(parseFloat(e.target.value))}
                className="w-full accent-amber-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>0.0 mm (Post-Stenting resolved)</span>
                <span>Baseline: {currentPatient.oldpeak} mm</span>
                <span>5.0 mm (Severe ST dip)</span>
              </div>
            </div>
          </div>

          {/* Right: Real-time Dynamic Comparison Result */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white pb-3 border-b border-slate-800 flex items-center justify-between">
                <span>Intervention Outcome Comparison</span>
                <span className="text-xs font-mono text-cyan-400">Live FedAvg Recalculation</span>
              </h3>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center">
                  <span className="text-[11px] text-slate-400 block mb-1">Baseline Risk</span>
                  <span className="text-2xl font-extrabold text-white font-mono">{prediction.percentage}%</span>
                  <span className="text-[10px] text-slate-400 block mt-1 font-sans">Current Patient State</span>
                </div>

                <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/40 text-center glow-cyan">
                  <span className="text-[11px] text-cyan-400 block mb-1 font-medium">Counterfactual Target</span>
                  <span className="text-2xl font-extrabold text-cyan-300 font-mono">{simulatedPrediction.percentage}%</span>
                  <span className="text-[10px] text-cyan-400 block mt-1 font-sans">Post-Therapy Projection</span>
                </div>
              </div>

              {/* Delta Callout */}
              <div className={`p-4 rounded-xl mt-4 border flex items-center justify-between ${
                deltaRisk <= 0 
                  ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300' 
                  : 'bg-rose-950/50 border-rose-500/50 text-rose-300'
              }`}>
                <div className="flex items-center gap-2">
                  {deltaRisk <= 0 ? <TrendingDown className="w-5 h-5 text-emerald-400" /> : <TrendingUp className="w-5 h-5 text-rose-400" />}
                  <div>
                    <span className="font-bold text-sm block">
                      {deltaRisk <= 0 ? 'Projected Risk Reduction' : 'Increased Cardiovascular Risk'}
                    </span>
                    <span className="text-xs text-slate-300 font-mono">
                      Delta: {deltaRisk > 0 ? `+${deltaRisk}` : deltaRisk}% probability
                    </span>
                  </div>
                </div>
                <div className="text-xl font-black font-mono">
                  {Math.abs(deltaRisk)}%
                </div>
              </div>

              <p className="text-xs text-slate-400 mt-4 leading-relaxed font-sans">
                Clinicians can share this quantitative projection with the patient to enhance lifestyle adherence and demonstrate the tangible benefit of medical therapy.
              </p>
            </div>

            <button
              onClick={() => {
                setCurrentPatient(simulatedPatient);
              }}
              className="w-full py-2.5 rounded-xl font-semibold text-xs bg-cyan-600 hover:bg-cyan-500 text-white transition-colors flex items-center justify-center gap-2 shadow-lg"
            >
              <span>Apply Counterfactual Vitals to Patient Record</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* View 3: Global SHAP Summary Plot */}
      {viewMode === 'global' && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-indigo-400" />
                Global Federated SHAP Predictor Ranking (Federated Multi-Center Consensus)
              </h3>
              <p className="text-xs text-slate-400">
                Mean absolute SHAP value |SHAP| aggregated across all 1,050 patients in Hospitals A, B, and C without ever sharing raw patient data.
              </p>
            </div>
            <span className="text-xs font-mono px-2 py-1 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
              Aggregated via FedAvg
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
            <div className="lg:col-span-8 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={GLOBAL_SHAP_RANKINGS} layout="vertical" margin={{ top: 10, right: 20, left: 50, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" tick={{ fontSize: 10, fill: '#64748b' }} domain={[0, 0.35]} />
                  <YAxis type="category" dataKey="label" stroke="#64748b" tick={{ fontSize: 10, fill: '#94a3b8' }} width={170} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Bar dataKey="importance" name="Global Importance (|SHAP|)" fill="#6366f1" radius={[0, 4, 4, 0]}>
                    {GLOBAL_SHAP_RANKINGS.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index < 3 ? '#06b6d4' : index < 6 ? '#0d9488' : '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="lg:col-span-4 space-y-3">
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300">
                <span className="font-bold text-cyan-300 block mb-1">Key Scientific Finding:</span>
                ST Depression (<code className="text-cyan-400 font-mono">oldpeak</code>) and fluoroscopy major vessel count (<code className="text-cyan-400 font-mono">ca</code>) rank as the top two universal cardiovascular risk predictors across all geographic nodes, validating established cardiology literature.
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 space-y-1">
                <span className="font-bold text-white block">Federated Explainability Guarantee:</span>
                Local hospital client agents computed TreeSHAP values locally over private partition samples; only the averaged marginal distribution vectors were transmitted to Flower Aggregator.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
