import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Lock, 
  Sliders, 
  AlertTriangle, 
  CheckCircle2, 
  Cpu, 
  Fingerprint, 
  FileCode,
  Zap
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

export const Module6PrivacyDefense: React.FC = () => {
  const { 
    differentialPrivacyEnabled, 
    toggleDifferentialPrivacy, 
    dpEpsilon, 
    setDpEpsilon, 
    dpClipThreshold, 
    setDpClipThreshold 
  } = useApp();

  // Simulated DP Noise scale (sigma)
  const [noiseSigma, setNoiseSigma] = useState<number>(0.85);

  // Trade-off Curve Data: Accuracy vs Privacy Loss (Epsilon)
  // Higher Epsilon = weaker privacy, higher accuracy
  // Lower Epsilon = stronger privacy, slightly lower accuracy
  const dpTradeoffData = [
    { epsilon: 0.2, accuracy: 78.4, privacyScore: 98, leakageRisk: 4.1 },
    { epsilon: 0.5, accuracy: 82.1, privacyScore: 92, leakageRisk: 8.5 },
    { epsilon: 0.8, accuracy: 85.3, privacyScore: 86, leakageRisk: 12.0 },
    { epsilon: 1.2, accuracy: 87.8, privacyScore: 80, leakageRisk: 18.2 }, // Current default
    { epsilon: 1.8, accuracy: 88.3, privacyScore: 68, leakageRisk: 28.4 },
    { epsilon: 2.5, accuracy: 88.7, privacyScore: 54, leakageRisk: 41.0 },
    { epsilon: 4.0, accuracy: 88.9, privacyScore: 35, leakageRisk: 62.5 },
    { epsilon: 6.0, accuracy: 89.0, privacyScore: 18, leakageRisk: 84.0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white tracking-tight">
              Privacy Defense & Reconstruction Attack Resilience Suite
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-3xl">
            Mathematical privacy guarantees against gradient inversion (Deep Leakage from Gradients - DLG) 
            and membership inference attacks via Rényi Differential Privacy (RDP) gradient clipping and Gaussian noise perturbation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Formal (ε, δ)-DP Bound</span>
          </span>
        </div>
      </div>

      {/* Simulator Controls & Trade-off Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Differential Privacy Controls */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              Differential Privacy (DP-SGD) Parameter Tuning
            </h3>
            <button
              onClick={toggleDifferentialPrivacy}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${
                differentialPrivacyEnabled
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600/30 text-rose-300 border border-rose-500'
              }`}
            >
              {differentialPrivacyEnabled ? 'DP Noise ACTIVE' : 'DP DEACTIVATED'}
            </button>
          </div>

          {/* Noise Scale (sigma) Slider */}
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-white">Gaussian Noise Scale (&sigma;)</span>
              <span className="font-mono text-emerald-400 font-bold">&sigma; = {noiseSigma}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.05"
              value={noiseSigma}
              onChange={e => {
                const val = parseFloat(e.target.value);
                setNoiseSigma(val);
                // Inverse relation: higher noise = lower epsilon (stronger privacy)
                setDpEpsilon(+((1.0 / val) * 1.02).toFixed(2));
              }}
              className="w-full accent-emerald-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0.1 (Minimal Noise / High Leakage)</span>
              <span>2.0 (Heavy Noise / Maximum Privacy)</span>
            </div>
          </div>

          {/* L2 Gradient Clipping Threshold (C) Slider */}
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-white">L2 Norm Gradient Clipping Bound (C)</span>
              <span className="font-mono text-cyan-400 font-bold">C = {dpClipThreshold}</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="3.0"
              step="0.1"
              value={dpClipThreshold}
              onChange={e => setDpClipThreshold(parseFloat(e.target.value))}
              className="w-full accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0.2 (Aggressive Clipping)</span>
              <span>3.0 (Permissive Gradients)</span>
            </div>
          </div>

          {/* Calculated Renyi DP Budget */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-2 gap-3 text-xs font-mono">
            <div>
              <span className="text-slate-400 block text-[11px]">Cumulative Privacy Loss (&epsilon;)</span>
              <span className="text-xl font-bold text-emerald-400">&epsilon; = {dpEpsilon}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Failure Probability (&delta;)</span>
              <span className="text-xl font-bold text-slate-200">&delta; = 10⁻⁵</span>
            </div>
          </div>
        </div>

        {/* Right: Accuracy vs Privacy Loss Curve */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-2">
              <h3 className="text-sm font-bold text-white">The Pareto Frontier: Accuracy vs. Privacy Loss (&epsilon;)</h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                Operating Point: &epsilon; = {dpEpsilon}
              </span>
            </div>

            <p className="text-xs text-slate-400 mb-3">
              Illustrates the fundamental trade-off: maintaining high clinical utility (ROC-AUC) while bounding worst-case individual patient re-identification.
            </p>

            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={dpTradeoffData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="epsilon" stroke="#64748b" tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => `ε=${v}`} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 10, fill: '#64748b' }} domain={[75, 95]} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Line type="monotone" dataKey="accuracy" name="ROC-AUC (%)" stroke="#06b6d4" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="leakageRisk" name="Reconstruction Vulnerability (%)" stroke="#f43f5e" strokeWidth={1.5} strokeDasharray="3 3" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 font-mono mt-3">
            <span className="text-cyan-300 font-bold">Clinical Sweet Spot:</span> At &epsilon;=1.2, FedMed AI maintains 87.8% ROC-AUC while pushing the reconstruction success probability below the random baseline.
          </div>
        </div>
      </div>

      {/* Threat Model Audit Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Gradient Inversion Attack Audit */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-teal-400" />
              <h3 className="font-bold text-sm text-white">Gradient Inversion Attack</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
              PASSED
            </span>
          </div>

          <p className="text-xs text-slate-300 font-sans leading-relaxed">
            Simulated DLG attack attempting to reconstruct pixel-level biometrics from shared gradient tensors.
          </p>

          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Reconstruction Error:</span>
              <span className="text-emerald-400 font-bold">MSE &gt; 0.892 (High Error)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Reconstruction Status:</span>
              <span className="text-slate-200">Pixel Noise Only</span>
            </div>
          </div>
        </div>

        {/* Membership Inference Attack */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-indigo-400" />
              <h3 className="font-bold text-sm text-white">Membership Inference Defense</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
              LOW RISK
            </span>
          </div>

          <p className="text-xs text-slate-300 font-sans leading-relaxed">
            Evaluates whether an adversary can predict if a specific patient was part of Hospital A, B, or C training partition.
          </p>

          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Adversary Accuracy:</span>
              <span className="text-emerald-400 font-bold">51.2% (~Random Guess)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Overfitting Gap:</span>
              <span className="text-slate-200">&lt; 0.015 Log-Loss</span>
            </div>
          </div>
        </div>

        {/* Cryptographic Transport Security */}
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5 text-cyan-400" />
              <h3 className="font-bold text-sm text-white">Cryptographic Transport</h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
              ACTIVE
            </span>
          </div>

          <p className="text-xs text-slate-300 font-sans leading-relaxed">
            Mutual TLS (mTLS) with Curve25519 key exchange protecting gRPC weight payloads between Flower server and hospital nodes.
          </p>

          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Cipher Suite:</span>
              <span className="text-cyan-400 truncate max-w-[130px]" title="TLS_AES_256_GCM_SHA384">AES-256-GCM</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Payload Integrity:</span>
              <span className="text-slate-200">SHA-256 Checksums</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

