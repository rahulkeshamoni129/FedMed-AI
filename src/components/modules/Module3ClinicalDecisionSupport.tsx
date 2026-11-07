import React from 'react';
import { 
  Stethoscope, 
  AlertTriangle, 
  CheckCircle2, 
  ShieldAlert, 
  Heart, 
  Activity, 
  User, 
  RefreshCw, 
  FileCheck2,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PATIENT_PRESETS } from '../../utils/mockData';
import { ClinicalTooltip } from '../common/ClinicalTooltip';

export const Module3ClinicalDecisionSupport: React.FC = () => {
  const { 
    currentPatient, 
    setCurrentPatient, 
    loadPatientPreset, 
    prediction, 
    recomputePrediction 
  } = useApp();

  const handleFieldChange = (field: keyof typeof currentPatient, value: any) => {
    setCurrentPatient(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const getTierColor = (tier: number) => {
    switch (tier) {
      case 4: return { text: 'text-rose-400', bg: 'bg-rose-950/60', border: 'border-rose-500/50', glow: 'glow-rose' };
      case 3: return { text: 'text-amber-400', bg: 'bg-amber-950/60', border: 'border-amber-500/50', glow: 'glow-amber' };
      case 2: return { text: 'text-indigo-400', bg: 'bg-indigo-950/60', border: 'border-indigo-500/50', glow: 'glow-indigo' };
      case 1:
      default: return { text: 'text-emerald-400', bg: 'bg-emerald-950/60', border: 'border-emerald-500/50', glow: 'glow-teal' };
    }
  };

  const tierStyles = getTierColor(prediction.riskTier);

  return (
    <div className="space-y-6">
      {/* Top Quick Patient Preset Buttons */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white tracking-wide">
              Quick Patient Preset Loaders (Clinical Phenotypes)
            </h3>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Current Case: <strong className="text-cyan-300">{currentPatient.name} ({currentPatient.id})</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PATIENT_PRESETS.map((preset, idx) => {
            const isSelected = currentPatient.id === preset.patient.id;
            return (
              <button
                key={idx}
                onClick={() => loadPatientPreset(idx)}
                className={`p-2.5 rounded-xl text-left border transition-all duration-200 text-xs ${
                  isSelected
                    ? 'bg-cyan-950/60 border-cyan-500/60 text-cyan-200 shadow-md'
                    : 'bg-slate-950/50 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-850'
                }`}
              >
                <div className="font-semibold text-white flex items-center justify-between mb-0.5">
                  <span>{preset.name.split(' (')[0]}</span>
                  <span className="text-[10px] font-mono text-cyan-400">Preset #{idx + 1}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {preset.patient.age}y {preset.patient.sex === 1 ? 'M' : 'F'} • {preset.name.split('(')[1]?.replace(')', '') || ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Biometric Input Form vs Risk Predictor Display */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive Biometric Input Form (UCI Schema) */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-cyan-400" />
                Biometric & Hemodynamic Biomarker Form
              </h3>
              <p className="text-xs text-slate-400">
                13 validated diagnostic parameters adhering to the UCI Heart Disease international schema.
              </p>
            </div>
            <button
              onClick={recomputePrediction}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-600/30 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Recalculate</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
            {/* Age */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Age (Years)</label>
              <input
                type="number"
                min="20"
                max="95"
                value={currentPatient.age}
                onChange={e => handleFieldChange('age', parseInt(e.target.value) || 20)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {/* Sex */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Biological Sex</label>
              <select
                value={currentPatient.sex}
                onChange={e => handleFieldChange('sex', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={1}>Male (1)</option>
                <option value={0}>Female (0)</option>
              </select>
            </div>

            {/* Chest Pain Type (cp) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Chest Pain Type</label>
              <select
                value={currentPatient.cp}
                onChange={e => handleFieldChange('cp', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>0: Typical Angina</option>
                <option value={1}>1: Atypical Angina</option>
                <option value={2}>2: Non-Anginal Pain</option>
                <option value={3}>3: Asymptomatic</option>
              </select>
            </div>

            {/* Resting BP (trestbps) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Resting BP (mm Hg)</label>
              <input
                type="number"
                min="80"
                max="220"
                value={currentPatient.trestbps}
                onChange={e => handleFieldChange('trestbps', parseInt(e.target.value) || 120)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {/* Cholesterol (chol) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Serum Chol (mg/dl)</label>
              <input
                type="number"
                min="100"
                max="580"
                value={currentPatient.chol}
                onChange={e => handleFieldChange('chol', parseInt(e.target.value) || 200)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {/* Fasting Blood Sugar (fbs) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Fasting Sugar &gt;120</label>
              <select
                value={currentPatient.fbs}
                onChange={e => handleFieldChange('fbs', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>No (&le; 120 mg/dl)</option>
                <option value={1}>Yes (&gt; 120 mg/dl)</option>
              </select>
            </div>

            {/* Resting ECG */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Resting ECG</label>
              <select
                value={currentPatient.restecg}
                onChange={e => handleFieldChange('restecg', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>0: Normal Sinus</option>
                <option value={1}>1: ST-T Wave Abnormality</option>
                <option value={2}>2: LV Hypertrophy</option>
              </select>
            </div>

            {/* Max Heart Rate (thalach) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Max Heart Rate (bpm)</label>
              <input
                type="number"
                min="60"
                max="220"
                value={currentPatient.thalach}
                onChange={e => handleFieldChange('thalach', parseInt(e.target.value) || 140)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {/* Exercise Induced Angina (exang) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Exercise Angina</label>
              <select
                value={currentPatient.exang}
                onChange={e => handleFieldChange('exang', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>No (Absent)</option>
                <option value={1}>Yes (Induced)</option>
              </select>
            </div>

            {/* ST Depression (oldpeak) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">ST Depression (oldpeak)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="6.2"
                value={currentPatient.oldpeak}
                onChange={e => handleFieldChange('oldpeak', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {/* ST Slope */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Peak ST Slope</label>
              <select
                value={currentPatient.slope}
                onChange={e => handleFieldChange('slope', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>0: Upsloping</option>
                <option value={1}>1: Flat</option>
                <option value={2}>2: Downsloping</option>
              </select>
            </div>

            {/* Fluoroscopy Vessels (ca) */}
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Fluro Major Vessels (0-3)</label>
              <select
                value={currentPatient.ca}
                onChange={e => handleFieldChange('ca', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>0 Vessels Stenosed</option>
                <option value={1}>1 Vessel Stenosed</option>
                <option value={2}>2 Vessels Stenosed</option>
                <option value={3}>3 Vessels Stenosed</option>
              </select>
            </div>

            {/* Thalassemia / Perfusion (thal) */}
            <div className="sm:col-span-2 md:col-span-3">
              <label className="text-slate-300 block mb-1 font-medium">Thallium Stress Scintigraphy (thal)</label>
              <select
                value={currentPatient.thal}
                onChange={e => handleFieldChange('thal', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={1}>1: Normal Perfusion</option>
                <option value={2}>2: Fixed Defect (Prior Myocardial Infarction Scar)</option>
                <option value={3}>3: Reversible Defect (Viable Ischemic Myocardium)</option>
              </select>
            </div>
          </div>

          {/* Clinician Notes Box */}
          <div className="pt-2">
            <label className="text-slate-300 block mb-1 text-xs font-medium">Attending Clinician Case Notes</label>
            <textarea
              rows={2}
              value={currentPatient.notes || ''}
              onChange={e => handleFieldChange('notes', e.target.value)}
              placeholder="Clinical observation, symptoms timeline, medication adherence..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-300 text-xs font-sans focus:border-cyan-500 focus:outline-none resize-none"
            />
          </div>
        </div>

        {/* Right: Clinical Output Display & Donut Gauge */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className={`p-6 rounded-2xl border shadow-2xl relative overflow-hidden backdrop-blur-md ${tierStyles.bg} ${tierStyles.border}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Heart className={`w-4 h-4 ${tierStyles.text}`} />
                Federated Risk Prediction Engine
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/80 text-cyan-300 border border-cyan-800/50">
                FedAvg R8 Model
              </span>
            </div>

            {/* Circular Risk Score Display */}
            <div className="flex flex-col items-center justify-center my-6">
              <div className="relative w-44 h-44 flex items-center justify-center">
                {/* SVG Radial Gauge */}
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="#1e293b"
                    strokeWidth="9"
                    fill="none"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="9"
                    fill="none"
                    strokeDasharray={263.89}
                    strokeDashoffset={263.89 - (263.89 * prediction.percentage) / 100}
                    strokeLinecap="round"
                    className={`transition-all duration-700 ${tierStyles.text}`}
                  />
                </svg>

                {/* Score in center */}
                <div className="absolute flex flex-col items-center text-center">
                  <span className={`text-4xl font-extrabold tracking-tight font-mono ${tierStyles.text}`}>
                    {prediction.percentage}%
                  </span>
                  <span className="text-[11px] font-sans font-semibold text-slate-300 uppercase tracking-wider">
                    CAD Probability
                  </span>
                </div>
              </div>

              {/* Confidence Interval */}
              <div className="mt-3 text-xs font-mono text-slate-400 flex items-center gap-2">
                <span>95% Confidence Interval:</span>
                <span className="text-white font-bold bg-slate-950/80 px-2 py-0.5 rounded border border-slate-800">
                  [{prediction.confidenceInterval[0]}%, {prediction.confidenceInterval[1]}%]
                </span>
              </div>
            </div>

            {/* Risk Stratification Badge */}
            <div className={`p-3 rounded-xl border ${tierStyles.border} bg-slate-950/80 text-center mb-4`}>
              <div className={`text-xs font-bold font-mono tracking-wide mb-1 ${tierStyles.text}`}>
                {prediction.riskTierLabel}
              </div>
              <p className="text-[11px] text-slate-400 font-sans">
                {prediction.percentage >= 50 
                  ? 'High probability of significant hemodynamically relevant coronary artery disease.'
                  : 'Low to moderate probability. Routine lifestyle modification and surveillance indicated.'}
              </p>
            </div>

            {/* Model Hash & Provenance */}
            <div className="border-t border-slate-800/80 pt-3 text-[11px] font-mono text-slate-400 space-y-1">
              <div className="flex justify-between">
                <span>Model Hash:</span>
                <span className="text-cyan-400">{prediction.modelHash}</span>
              </div>
              <div className="flex justify-between">
                <span>Inference Timestamp:</span>
                <span className="text-slate-300">{new Date(prediction.inferenceTimestamp).toLocaleTimeString()} UTC</span>
              </div>
            </div>
          </div>

          {/* Mandatory Clinical AI Regulatory Disclaimer Callout */}
          <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-600/40 text-amber-200 text-xs flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <span className="font-bold text-amber-300 block">
                FDA SaMD Class II & CE Clinical AI Advisory:
              </span>
              <p className="text-slate-300 text-[11px]">
                Research Decision-Support Tool — Not an autonomous clinical diagnosis. Must be reviewed by a board-certified physician in conjunction with complete clinical presentation, laboratory work, and imaging.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

