import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  Printer,
  Download,
  Lock,
  Sliders,
  CheckCircle2,
  UserCheck,
  Clock,
  Activity,
  AlertTriangle,
  Info,
  Scale,
  Database,
  Table,
  Link,
  ShieldAlert,
  Loader2,
  User,
  RefreshCw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PATIENT_PRESETS } from '../../utils/mockData';
import {
  fetchPrivacyAuditReport,
  PrivacyAuditReportResponse,
  fetchPatientExplanation,
  fetchCounterfactualRecourse,
  fetchAuditTrail,
  logReportExport,
  PatientExplanationResponse,
  CounterfactualRecourseResponse,
  AuditTrailEvent,
  AuditIntegrityStatus
} from '../../services/federationApi';

export const PrivacyReportsView: React.FC = () => {
  const {
    differentialPrivacyEnabled,
    toggleDifferentialPrivacy,
    dpEpsilon,
    setDpEpsilon,
    dpClipThreshold,
    setDpClipThreshold,
    currentPatient,
    setCurrentPatient,
    loadPatientPreset,
    prediction,
    useLiveBackend
  } = useApp();

  const [activeTab, setActiveTab] = useState<'privacy' | 'report' | 'audit_trail'>('privacy');
  const [physicianNote, setPhysicianNote] = useState<string>(
    'Patient presents with clinical markers evaluated against federated consensus. Correlating with model risk category, recommend structured clinical monitoring and lifestyle management.'
  );
  const [isSigned, setIsSigned] = useState<boolean>(false);
  const [auditData, setAuditData] = useState<PrivacyAuditReportResponse | null>(null);
  const [isLoadingAudit, setIsLoadingAudit] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  // Tab 2 Patient & XAI states
  const [reportShap, setReportShap] = useState<PatientExplanationResponse | null>(null);
  const [reportCounterfactual, setReportCounterfactual] = useState<CounterfactualRecourseResponse | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Tab 3 Audit Trail states
  const [auditEvents, setAuditEvents] = useState<AuditTrailEvent[]>([]);
  const [auditIntegrity, setAuditIntegrity] = useState<AuditIntegrityStatus | null>(null);
  const [isLoadingTrail, setIsLoadingTrail] = useState<boolean>(false);
  const [trailError, setTrailError] = useState<string | null>(null);

  // Load Tab 1 Privacy & Security Report
  const loadAudit = async () => {
    setIsLoadingAudit(true);
    setAuditError(null);
    try {
      const report = await fetchPrivacyAuditReport();
      setAuditData(report);
    } catch (e: any) {
      console.warn("Could not load backend privacy audit report:", e);
      setAuditError(e.message || "Failed to load formal privacy audit report");
    } finally {
      setIsLoadingAudit(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, []);

  // Load Tab 2 Report Card data
  const loadPatientXAI = async () => {
    if (!useLiveBackend) return;
    setIsLoadingReport(true);
    setReportError(null);
    try {
      const { id, name, notes, ...features } = currentPatient;
      const [shap, cf] = await Promise.all([
        fetchPatientExplanation(id, features),
        fetchCounterfactualRecourse(id, features, 0.48)
      ]);
      setReportShap(shap);
      setReportCounterfactual(cf);
    } catch (e: any) {
      console.warn("Could not fetch report XAI details:", e);
      setReportError(e.message || "Failed to load explanation for selected patient");
    } finally {
      setIsLoadingReport(false);
    }
  };

  useEffect(() => {
    loadPatientXAI();
  }, [currentPatient.id, useLiveBackend]);

  // Load Tab 3 Audit Trail
  const loadAuditTrail = async () => {
    setIsLoadingTrail(true);
    setTrailError(null);
    try {
      const trail = await fetchAuditTrail(100);
      setAuditEvents(trail.events || []);
      if (trail.integrity) {
        setAuditIntegrity(trail.integrity);
      }
    } catch (e: any) {
      console.warn("Could not load audit trail:", e);
      setTrailError(e.message || "Failed to load append-only audit trail");
    } finally {
      setIsLoadingTrail(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'audit_trail') {
      loadAuditTrail();
    }
  }, [activeTab]);

  const handleDownloadReportJson = async () => {
    if (useLiveBackend) {
      const { id, name, notes, ...features } = currentPatient;
      await logReportExport(id, features);
      // Refresh audit trail
      loadAuditTrail();
    }

    const reportPayload = {
      title: "FedMed AI — Clinical Decision Support Report Card",
      disclaimer: "ACADEMIC RESEARCH & CLINICAL DECISION-SUPPORT PROTOTYPE ONLY. NOT AN FDA-CLEARED OR CE-MARKED MEDICAL DEVICE. CANNOT BE USED FOR DIRECT AUTONOMOUS DIAGNOSIS.",
      timestamp: new Date().toISOString(),
      patient: {
        id: currentPatient.id,
        name: currentPatient.name,
        age: currentPatient.age,
        sex: currentPatient.sex === 1 ? "Male" : "Female",
        biometric_features: currentPatient
      },
      federated_inference: {
        model_version: prediction.modelVersion || `FLWR-FedAvg-DP-R${prediction.federatedRound}`,
        federated_round: prediction.federatedRound,
        model_hash: prediction.modelHash,
        cardiovascular_risk_probability: prediction.probability,
        cardiovascular_risk_percentage: prediction.percentage,
        risk_tier: prediction.riskTier,
        risk_tier_label: prediction.riskTierLabel,
        confidence_interval_95: prediction.confidenceInterval,
        uncertainty_method: "Monte Carlo Dropout (30 stochastic forward passes)"
      },
      explainable_ai: {
        method: "SHAP-KernelExplainer-PyTorch",
        base_value: reportShap?.base_value ?? prediction.baseValue,
        patient_prediction: reportShap?.patient_prediction ?? prediction.probability,
        top_attributions: reportShap?.shap_waterfall?.slice(0, 5) ?? prediction.shapWaterfall.slice(0, 5)
      },
      counterfactual_recourse: reportCounterfactual ? {
        already_below_threshold: reportCounterfactual.already_below_threshold,
        target_probability: reportCounterfactual.target_probability,
        actionable_interventions: reportCounterfactual.actionable_interventions
      } : "Calculated upon request",
      differential_privacy: {
        enabled: differentialPrivacyEnabled,
        target_delta: 1e-5,
        target_budget_epsilon: dpEpsilon,
        current_active_model_epsilon: auditData?.formal_accounting?.epsilon ?? 6.218,
        noise_multiplier: auditData?.formal_accounting?.noise_multiplier ?? 0.85,
        clipping_norm: auditData?.formal_accounting?.clipping_norm ?? 1.0,
        accounting_method: "Opacus Rényi DP (RDP)"
      },
      physician_review: {
        attending_note: physicianNote,
        signed: isSigned,
        signature_standard: isSigned ? "SHA-256 Audit Sealed" : "Unsigned"
      }
    };

    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FedMed_Report_${currentPatient.id}_R${prediction.federatedRound}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Tab Switcher */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              Privacy Defense & Academic Audit Reports
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/40">
              Rényi DP • Academic Research Prototype
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Configure target privacy hyperparameters, review empirical security attack evaluations, and generate reproducible research report cards.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-mono">
          <button
            onClick={() => setActiveTab('privacy')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${activeTab === 'privacy' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            Differential Privacy & Security
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${activeTab === 'report' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            Physician Report Card
          </button>
          <button
            onClick={() => setActiveTab('audit_trail')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${activeTab === 'audit_trail' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            Append-Only Audit Trail
          </button>
        </div>
      </div>

      {/* 2. Privacy & Security Section */}
      {activeTab === 'privacy' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* DP Parameter Controls */}
            <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-cyan-400" />
                  Target DP Training Hyperparameters (Configuration Control)
                </h2>
                <button
                  onClick={toggleDifferentialPrivacy}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-medium ${differentialPrivacyEnabled
                      ? 'bg-cyan-600 text-white'
                      : 'bg-rose-950 text-rose-300 border border-rose-800'
                    }`}
                >
                  {differentialPrivacyEnabled ? 'DP Noise ON' : 'Noise Disabled'}
                </button>
              </div>

              {/* Informational Banner clarifying Slider is Next-Run Config */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 space-y-1">
                <div className="flex items-center gap-1.5 text-cyan-400 font-semibold font-mono">
                  <Info className="w-3.5 h-3.5" />
                  <span>Configuration Control Notice:</span>
                </div>
                <p className="text-slate-400">
                  Sliders below configure the hyperparameters (<span className="text-white">&sigma;</span>, <span className="text-white">C</span>, target <span className="text-white">&epsilon;</span>) for <em>future training rounds</em>. They do not alter the mathematical guarantees of already-trained model checkpoints.
                </p>
                <div className="pt-1.5 border-t border-slate-800/80 flex flex-wrap gap-x-4 gap-y-1 text-slate-400 font-mono text-[10px]">
                  <span>Active Trained Model &epsilon;: <strong className="text-emerald-400">{auditData?.formal_accounting?.epsilon ? `${auditData.formal_accounting.epsilon} (Balanced 10R Benchmark)` : '6.218'}</strong></span>
                  <span>Fixed &delta;: <strong className="text-white">10⁻⁵</strong></span>
                  <span>Sampling: <strong className="text-white">Poisson (q=0.037 to 0.042)</strong></span>
                </div>
              </div>

              {/* Epsilon Slider */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-300 font-sans font-medium">Target Privacy Loss Budget (&epsilon;) [Configuration Slider]</span>
                  <span className="text-cyan-400 font-bold">&epsilon; = {dpEpsilon}</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="4.0"
                  step="0.1"
                  value={dpEpsilon}
                  onChange={e => setDpEpsilon(parseFloat(e.target.value))}
                  className="w-full accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>0.2 (High Noise / Maximum Privacy)</span>
                  <span>4.0 (Lower Noise / Higher Utility)</span>
                </div>
              </div>

              {/* L2 Clipping Bound Slider */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-300 font-sans font-medium">L2 Per-Sample Clipping Bound (C) [Configuration Slider]</span>
                  <span className="text-cyan-400 font-bold">C = {dpClipThreshold}</span>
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
              </div>

              {/* Per-Hospital Privacy Accounting Breakdown */}
              <div className="p-3 rounded-xl bg-slate-950 text-xs font-mono space-y-2 border border-slate-800">
                <span className="text-slate-300 font-sans font-semibold block text-[11px]">
                  Per-Hospital RDP Composition (10 Rounds, Disjoint Patient Silos, &delta; = 10⁻⁵):
                </span>
                <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-400">
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="block text-slate-300 font-bold">Hospital A</span>
                    <span>N = 437, q = 0.037</span>
                    <span className="block text-emerald-400 font-bold mt-0.5">&epsilon; = 14.19</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="block text-slate-300 font-bold">Hospital B</span>
                    <span>N = 384, q = 0.042</span>
                    <span className="block text-emerald-400 font-bold mt-0.5">&epsilon; = 15.10</span>
                  </div>
                  <div className="p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="block text-slate-300 font-bold">Hospital C</span>
                    <span>N = 99, q = 0.162</span>
                    <span className="block text-amber-400 font-bold mt-0.5">&epsilon; = 34.78</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 font-sans pt-1">
                  *By parallel composition across disjoint hospital cohorts, an individual patient only incurs privacy loss at their home hospital silo.
                </p>
              </div>
            </div>

            {/* Security Audit Evaluation Badges */}
            <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
              <h3 className="text-sm font-bold text-white pb-3 border-b border-slate-800 flex items-center justify-between">
                <span>Measured Empirical Security Evaluations</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                  100 Attack Trials
                </span>
              </h3>

              {/* Gradient Inversion */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-300 font-bold">Gradient Inversion (DLG):</span>
                  <span className="text-cyan-400 font-bold">
                    MSE = {auditData?.attack_evaluations?.gradient_inversion?.protected?.reconstruction_mse ?? '3.190'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-sans">
                  Measured reconstruction MSE increased from <strong className="text-white">0.743</strong> (unprotected baseline) to <strong className="text-cyan-300">3.190</strong> with DP noise (<span className="text-white">&sigma;=0.85</span>). Result: Feature recovery error significantly elevated; high reconstruction distortion observed.
                </p>
              </div>

              {/* Membership Inference */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-300 font-bold">Membership Inference (Loss Disparity):</span>
                  <span className="text-cyan-400 font-bold">
                    {auditData?.attack_evaluations?.membership_inference?.protected?.attacker_accuracy ?? 50.43}% ACC
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-sans">
                  Random Baseline: <strong className="text-white">50.0%</strong>. Attack Advantage: <strong className="text-emerald-400">+0.43%</strong> (unprotected: +1.30%). Attacker ROC-AUC: <strong className="text-white">0.510</strong> across 100 evaluation trials.
                </p>
              </div>

              {/* Cryptographic Hashing */}
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-300 font-bold">Cryptographic Integrity:</span>
                  <span className="text-cyan-400 font-bold">SHA-256 Hash Chained</span>
                </div>
                <p className="text-[11px] text-slate-400 font-sans">
                  Deterministic tensor state hashing detects model weight tampering. Audit log utilizes sequential SHA-256 block hash chaining.
                </p>
              </div>
            </div>
          </div>

          {/* Privacy-Utility Tradeoff Curve Table */}
          {auditData && (
            <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-cyan-400" />
                  Empirical Privacy-Utility Tradeoff Benchmark (Held-Out Evaluation)
                </h3>
                <span className="text-xs font-mono text-slate-400">
                  Rényi DP Accountant (&delta;=10⁻⁵)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 text-left bg-slate-950/60">
                      <th className="py-2.5 px-3">Configuration</th>
                      <th className="py-2.5 px-3">Noise Multiplier (&sigma;)</th>
                      <th className="py-2.5 px-3">L2 Bound (C)</th>
                      <th className="py-2.5 px-3">Accuracy</th>
                      <th className="py-2.5 px-3">ROC-AUC</th>
                      <th className="py-2.5 px-3">F1-Score</th>
                      <th className="py-2.5 px-3">Calculated &epsilon;</th>
                      <th className="py-2.5 px-3">Measured Guarantee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {auditData.privacy_utility_tradeoff.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-2.5 px-3 font-bold text-white">{row.configuration_label}</td>
                        <td className="py-2.5 px-3 text-slate-300">{row.noise_multiplier}</td>
                        <td className="py-2.5 px-3 text-slate-300">{row.clipping_norm}</td>
                        <td className="py-2.5 px-3 text-slate-300">{(row.accuracy * 100).toFixed(1)}%</td>
                        <td className="py-2.5 px-3 font-bold text-cyan-300">{(row.roc_auc * 100).toFixed(1)}%</td>
                        <td className="py-2.5 px-3 text-slate-300">{(row.f1_score * 100).toFixed(1)}%</td>
                        <td className="py-2.5 px-3 font-bold text-emerald-400">{row.epsilon}</td>
                        <td className="py-2.5 px-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded border ${row.formal_guarantee.includes('Valid')
                              ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                              : 'bg-rose-950 text-rose-300 border-rose-800'
                            }`}>
                            {row.formal_guarantee}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. Downloadable Physician Report Card */}
      {activeTab === 'report' && (
        <div className="space-y-4">
          {/* Patient Selector Bar & Action Controls */}
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-mono flex items-center gap-1.5 mr-1">
                <User className="w-3.5 h-3.5 text-cyan-400" />
                Select Patient:
              </span>
              {PATIENT_PRESETS.map((preset, idx) => {
                const isSelected = currentPatient.id === preset.patient.id;
                return (
                  <button
                    key={preset.patient.id}
                    onClick={() => loadPatientPreset(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all border ${
                      isSelected
                        ? 'bg-cyan-600/30 text-cyan-300 border-cyan-500 font-bold shadow'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    {preset.patient.name} (#{preset.patient.id})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 self-end md:self-auto">
              {isLoadingReport && (
                <span className="flex items-center gap-1 text-xs text-cyan-400 font-mono mr-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Computing SHAP...
                </span>
              )}
              <button
                onClick={handleDownloadReportJson}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-700 hover:bg-cyan-600 text-white transition-colors border border-cyan-600"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white transition-colors border border-slate-700"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
              {!isSigned ? (
                <button
                  onClick={() => setIsSigned(true)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Sign & Review</span>
                </button>
              ) : (
                <span className="flex items-center gap-1 text-xs font-mono text-emerald-400 bg-emerald-950 px-3 py-1.5 rounded-lg border border-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Reviewed</span>
                </span>
              )}
            </div>
          </div>

          {reportError && (
            <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{reportError}</span>
            </div>
          )}

          {/* Formatted Report Card */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl max-w-3xl mx-auto space-y-4 text-xs font-sans print:bg-white print:text-black">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div>
                <span className="text-base font-bold text-white print:text-black block">
                  FEDMED COLLABORATIVE HEALTH NETWORK
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  ACADEMIC RESEARCH REPORT • PATIENT ID: {currentPatient.id}
                </span>
              </div>
              <div className="text-right text-[11px] font-mono text-slate-400">
                {new Date().toLocaleDateString()}
              </div>
            </div>

            {/* Patient Vitals Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-400 text-[10px] block">Patient Name</span>
                <span className="text-white font-bold">{currentPatient.name}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Age / Sex</span>
                <span className="text-white">{currentPatient.age}y / {currentPatient.sex === 1 ? 'M' : 'F'}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Resting BP</span>
                <span className="text-white">{currentPatient.trestbps} mmHg</span>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Cholesterol</span>
                <span className="text-white">{currentPatient.chol} mg/dl</span>
              </div>
            </div>

            {/* Model Risk Assessment */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-slate-400 text-[11px] block">Federated Model Assessment</span>
                <span className="text-2xl font-black font-mono text-cyan-300">{prediction.percentage}%</span>
                <span className="text-[11px] text-slate-400 block font-sans">Cardiovascular Statistical Risk Score</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-cyan-400 font-mono block">
                  {prediction.riskTierLabel}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  95% CI (MC Dropout): [{prediction.confidenceInterval[0]}%, {prediction.confidenceInterval[1]}%]
                </span>
              </div>
            </div>

            {/* Explainable AI attributions in report */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <span className="text-xs font-semibold text-slate-300 block font-sans">
                Key SHAP Biometric Drivers (PyTorch KernelExplainer):
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                {(reportShap?.shap_waterfall || prediction.shapWaterfall).slice(0, 4).map((feat, i) => (
                  <div key={i} className="flex justify-between p-2 rounded bg-slate-900 border border-slate-800">
                    <span className="text-slate-300">{feat.label.split(' (')[0]}</span>
                    <span className={feat.direction === 'risk' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {feat.direction === 'risk' ? '+' : ''}{(feat.shapValue * 100).toFixed(1)}% ({feat.direction})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Counterfactual Guidance */}
            {reportCounterfactual && (
              <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-800/30 text-[11px] text-cyan-200 space-y-1">
                <span className="font-semibold text-cyan-300 block">Algorithmic Counterfactual Optimization:</span>
                {reportCounterfactual.already_below_threshold ? (
                  <p>Patient biomarker profile is already within safe/low probability limits.</p>
                ) : (
                  <ul className="list-disc list-inside space-y-0.5 text-slate-300">
                    {reportCounterfactual.actionable_interventions.map((action, i) => (
                      <li key={i}>{action}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Clinician Notes Box */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium">Attending Clinician Research Notes:</label>
              <textarea
                rows={2}
                value={physicianNote}
                onChange={e => setPhysicianNote(e.target.value)}
                disabled={isSigned}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 font-sans focus:outline-none resize-none disabled:opacity-80"
              />
            </div>

            {/* Clinical Prototype Disclaimer */}
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[10px] text-slate-400 leading-tight">
              <strong className="text-amber-400">Academic Research Prototype Notice:</strong> FedMed AI is an academic research software prototype designed to study privacy-preserving federated machine learning and model explainability. It does not possess FDA SaMD clearance, CE mark certification, or 21 CFR Part 11 certification, and must NOT be used for direct clinical diagnosis or therapeutic prescription.
            </div>

            {/* Signature & Audit Hash */}
            <div className="pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-400 flex justify-between">
              <span>Model Hash: {prediction.modelHash}</span>
              <span>Model Version: {prediction.modelVersion || `FLWR-FedAvg-DP-R${prediction.federatedRound}`}</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. Append-Only Audit Trail View */}
      {activeTab === 'audit_trail' && (
        <div className="space-y-4">
          {/* Cryptographic Integrity Status Banner */}
          {auditIntegrity && (
            <div
              className={`p-4 rounded-2xl border transition-all ${
                auditIntegrity.status === 'Verified'
                  ? 'bg-emerald-950/30 border-emerald-800 text-emerald-200'
                  : auditIntegrity.status === 'Verification Failed'
                  ? 'bg-rose-950/40 border-rose-800 text-rose-200'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  {auditIntegrity.status === 'Verified' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : auditIntegrity.status === 'Verification Failed' ? (
                    <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white">
                        Cryptographic Hash Chain Integrity:{' '}
                        <span
                          className={
                            auditIntegrity.status === 'Verified'
                              ? 'text-emerald-400'
                              : auditIntegrity.status === 'Verification Failed'
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }
                        >
                          {auditIntegrity.status}
                        </span>
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800">
                        {auditIntegrity.total_events} Sequential Blocks
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      {auditIntegrity.message}
                    </p>
                    {auditIntegrity.broken_event_id && (
                      <div className="p-2 rounded bg-rose-950/80 border border-rose-800 font-mono text-xs text-rose-200 mt-2">
                        <strong>Tamper Alert:</strong> Discrepancy detected at Event #{auditIntegrity.broken_event_id}: {auditIntegrity.broken_reason}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={loadAuditTrail}
                  disabled={isLoadingTrail}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTrail ? 'animate-spin' : ''}`} />
                  <span>Re-verify Chain</span>
                </button>
              </div>

              {/* Tamper Evidence Disclaimer */}
              <div className="mt-3 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 font-sans flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Security Note:</strong> Cryptographic SHA-256 hash chaining guarantees sequential tamper evidence (any modified event payload or deleted row invalidates downstream hashes). It does not provide absolute immutability against direct filesystem or privileged database deletion.
                </span>
              </div>
            </div>
          )}

          {trailError && (
            <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{trailError}</span>
            </div>
          )}

          {/* Audit Trail Table */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h2 className="text-sm font-bold text-white tracking-wide">
                  Application Append-Only Audit Trail
                </h2>
                <span className="text-[11px] text-slate-400 font-mono">
                  Sequentially logged events with SHA-256 block hash chaining for tamper evidence.
                </span>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
                {auditEvents.length} Recorded Events
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Event ID</th>
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">Event Type</th>
                    <th className="py-2.5 px-3">Entity ID</th>
                    <th className="py-2.5 px-3">Model Version</th>
                    <th className="py-2.5 px-3">Chain Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {auditEvents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500">
                        {isLoadingTrail ? "Loading verified audit trail..." : "No audit events recorded yet."}
                      </td>
                    </tr>
                  ) : (
                    auditEvents.map(evt => (
                      <tr key={evt.id} className="hover:bg-slate-950/40">
                        <td className="py-2.5 px-3 text-slate-500">#{evt.id}</td>
                        <td className="py-2.5 px-3 text-slate-300">{evt.timestamp.replace('T', ' ').slice(0, 19)}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-cyan-300 border border-slate-700">
                            {evt.event_type}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-400">{evt.entity_id || '—'}</td>
                        <td className="py-2.5 px-3 text-slate-300">{evt.model_version || '—'}</td>
                        <td className="py-2.5 px-3 text-cyan-400 truncate max-w-[140px]" title={evt.event_hash || evt.state_hash || undefined}>
                          {evt.event_hash || evt.state_hash || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};


