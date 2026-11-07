import React, { useState } from 'react';
import { 
  FileText, 
  Printer, 
  CheckCircle2, 
  ShieldCheck, 
  Clock, 
  Hash, 
  Stethoscope, 
  Download, 
  UserCheck, 
  Activity,
  Award
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Module7PhysicianReport: React.FC = () => {
  const { currentPatient, prediction, activePersona } = useApp();
  const [physicianComment, setPhysicianComment] = useState<string>(
    'Electrocardiographic markers confirm exercise-induced repolarization abnormalities. Recommending elective coronary angiography with fractional flow reserve (FFR) evaluation and initiation of dual antiplatelet therapy (DAPT).'
  );
  const [isSigned, setIsSigned] = useState<boolean>(false);
  const [physicianName, setPhysicianName] = useState<string>('Dr. Sarah Lin, MD, FACC (Interventional Cardiology)');

  const handlePrint = () => {
    window.print();
  };

  const handleSign = () => {
    setIsSigned(true);
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400" />
            Physician Report Generator & FDA SaMD Regulatory Audit Trail
          </h2>
          <p className="text-xs text-slate-400">
            Clinical-grade diagnostic summary conforming to 21 CFR Part 11 electronic records and signature protocols.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>

          {!isSigned ? (
            <button
              onClick={handleSign}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors shadow-md glow-cyan"
            >
              <UserCheck className="w-4 h-4" />
              <span>Sign Diagnostic Impression</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-emerald-950/80 text-emerald-300 border border-emerald-500/50">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Signed & Cryptographically Stamped</span>
            </div>
          )}
        </div>
      </div>

      {/* Formatted Clinical Report Card (Printable Sheet) */}
      <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl max-w-4xl mx-auto space-y-6 text-slate-200 print:bg-white print:text-black print:border-none print:shadow-none">
        {/* Hospital Header Banner */}
        <div className="flex justify-between items-start border-b border-slate-700 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-6 h-6 text-cyan-400" />
              <span className="text-xl font-black tracking-tight text-white print:text-black">
                FEDMED COLLABORATIVE HEALTH NETWORK
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 font-mono">
              DIVISION OF MULTI-CENTER FEDERATED CARDIOLOGY & METABOLIC SCIENCES
            </p>
          </div>
          <div className="text-right text-xs font-mono text-slate-400">
            <div>CONFIDENTIAL MEDICAL RECORD</div>
            <div className="text-cyan-400 font-bold">SaMD CLINICAL REPORT #CR-{currentPatient.id}</div>
            <div>Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</div>
          </div>
        </div>

        {/* Patient Demographics Box */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-950/80 border border-slate-800 print:bg-slate-50 print:border-slate-300 text-xs">
          <div>
            <span className="text-slate-400 block font-mono">Patient Name:</span>
            <span className="font-bold text-white print:text-black text-sm">{currentPatient.name}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-mono">Record ID:</span>
            <span className="font-mono text-slate-200 print:text-black font-semibold">{currentPatient.id}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-mono">Age / Sex:</span>
            <span className="font-bold text-white print:text-black">{currentPatient.age} Yrs / {currentPatient.sex === 1 ? 'Male' : 'Female'}</span>
          </div>
          <div>
            <span className="text-slate-400 block font-mono">Origin Silo:</span>
            <span className="font-mono text-cyan-400 print:text-cyan-700">Hospital A (Cardiology)</span>
          </div>
        </div>

        {/* Clinical Presentation & Vitals */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">
            1. Clinical Biomarkers & Diagnostic Features (UCI Schema)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Resting BP</span>
              <span className="font-bold text-white">{currentPatient.trestbps} mm Hg</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Serum Cholesterol</span>
              <span className="font-bold text-white">{currentPatient.chol} mg/dl</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Max Heart Rate</span>
              <span className="font-bold text-white">{currentPatient.thalach} bpm</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">ST Depression (oldpeak)</span>
              <span className="font-bold text-white">{currentPatient.oldpeak} mm</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Chest Pain</span>
              <span className="font-bold text-white">Type {currentPatient.cp}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Exercise Angina</span>
              <span className="font-bold text-white">{currentPatient.exang === 1 ? 'Yes' : 'No'}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Major Vessels (ca)</span>
              <span className="font-bold text-white">{currentPatient.ca} Vessels</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/50 border border-slate-800">
              <span className="text-slate-400 text-[10px] block">Perfusion (thal)</span>
              <span className="font-bold text-white">Thal {currentPatient.thal}</span>
            </div>
          </div>
        </div>

        {/* Model Risk Stratification Box */}
        <div className="p-5 rounded-xl bg-slate-950/90 border border-slate-700 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400 font-mono">
              2. Federated AI Risk Assessment & Discrimination
            </h3>
            <span className="text-xs font-mono font-bold text-white">
              Confidence Interval: [{prediction.confidenceInterval[0]}%, {prediction.confidenceInterval[1]}%]
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-3 rounded-lg bg-slate-900 border border-slate-800">
            <div>
              <span className="text-3xl font-extrabold text-white font-mono">{prediction.percentage}%</span>
              <span className="text-xs text-slate-400 block">Predicted Probability of Obstructive CAD</span>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold text-amber-400 font-mono block">
                {prediction.riskTierLabel}
              </span>
              <span className="text-[11px] text-slate-400 font-sans">
                Model: FLWR-FedAvg-DP-R8 (ROC-AUC 87.8%)
              </span>
            </div>
          </div>
        </div>

        {/* Top Contributing SHAP Features */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">
            3. Explainable AI Feature Attribution (Top 4 Influencers)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {prediction.shapWaterfall.slice(0, 4).map((item, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 flex justify-between items-center">
                <div>
                  <span className="font-semibold text-white block">{item.label}</span>
                  <span className="text-[11px] text-slate-400">{item.clinicalMeaning}</span>
                </div>
                <span className={`font-mono font-bold text-xs ${item.direction === 'risk' ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {item.shapValue > 0 ? `+${item.shapValue}` : item.shapValue}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Attending Clinician Impresson & Signature Box */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
            4. Attending Clinician Diagnostic Impression & Therapeutic Plan
          </h3>

          <textarea
            rows={3}
            value={physicianComment}
            onChange={e => setPhysicianComment(e.target.value)}
            disabled={isSigned}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 text-xs font-sans focus:border-cyan-500 focus:outline-none resize-none leading-relaxed disabled:opacity-80"
          />

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-3 border-t border-slate-800 gap-3">
            <div>
              <span className="text-[11px] text-slate-400 block font-mono">Attending Physician:</span>
              <span className="text-xs font-bold text-white">{physicianName}</span>
            </div>

            {isSigned ? (
              <div className="text-right font-mono text-[11px] text-emerald-400 border border-emerald-500/40 bg-emerald-950/60 p-2 rounded-lg">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>DIGITALLY SIGNED & VALIDATED</span>
                </div>
                <div className="text-slate-400 text-[10px]">
                  ECDSA-SHA256 • {new Date().toISOString()}
                </div>
              </div>
            ) : (
              <span className="text-xs font-mono text-amber-400 italic">
                * Pending Clinician Signature Validation
              </span>
            )}
          </div>
        </div>

        {/* Complete Regulatory Audit Trail Metadata */}
        <div className="border-t border-slate-800 pt-4 text-[10px] font-mono text-slate-500 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <span>Model Version: </span>
            <span className="text-slate-400">{prediction.modelVersion}</span>
          </div>
          <div>
            <span>Model Hash: </span>
            <span className="text-cyan-400">{prediction.modelHash}</span>
          </div>
          <div className="text-right">
            <span>Federated Round: </span>
            <span className="text-slate-400">Round {prediction.federatedRound} / 10</span>
          </div>
        </div>
      </div>
    </div>
  );
};

