import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Server, 
  ArrowRight, 
  Activity, 
  ShieldCheck, 
  Clock, 
  Play, 
  ChevronRight,
  TrendingDown, 
  Stethoscope, 
  Sparkles, 
  BarChart3, 
  FileText, 
  Terminal,
  AlertCircle,
  HelpCircle,
  Info,
  Database,
  Lock,
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  Compass
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppPage } from '../../types';
import { ClinicalTooltip } from '../common/ClinicalTooltip';
import { fetchDatasetMetadata, DatasetMetadataResponse } from '../../services/federationApi';

export const HomeDashboardView: React.FC = () => {
  const { 
    setActiveModule, 
    nodes, 
    currentRound, 
    maxRounds, 
    convergenceHistory,
    isHospitalCOffline,
    simulateLiveRound,
    isSimulatingRound,
    useLiveBackend,
    logs
  } = useApp();

  const [meta, setMeta] = useState<DatasetMetadataResponse | null>(null);
  const [showDatasetExplainer, setShowDatasetExplainer] = useState<boolean>(false);
  const [showGuidedTour, setShowGuidedTour] = useState<boolean>(false);
  const [tourStep, setTourStep] = useState<number>(1);

  useEffect(() => {
    fetchDatasetMetadata()
      .then(data => setMeta(data))
      .catch(err => console.warn("Could not load dataset metadata:", err));
  }, []);

  const hospitalNodes = nodes.filter(n => n.type === 'client');
  const activeHospitalCount = hospitalNodes.filter(n => n.status !== 'offline').length;
  const totalPatientRecords = hospitalNodes.reduce((sum, n) => sum + (n.recordsCount || 0), 0);

  const latestStats = convergenceHistory[convergenceHistory.length - 1] || {
    globalLoss: 0.457,
    globalAuc: 0.901,
    globalF1: 0.850,
    heldOutAccuracy: 0.832
  };

  const mainNavigationCards: {
    id: AppPage;
    title: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    tag: string;
  }[] = [
    {
      id: 'federated-learning',
      title: 'Federated Learning',
      description: 'Observe multi-center FedAvg aggregation, node synchronizations, and round loss trajectories.',
      icon: <Server className="w-5 h-5 text-cyan-400" />,
      color: 'border-cyan-500/30 hover:border-cyan-400',
      tag: 'Training Hub'
    },
    {
      id: 'prediction',
      title: 'Disease Prediction',
      description: 'Input clinical patient biometrics and calculate cardiovascular risk stratification score.',
      icon: <Stethoscope className="w-5 h-5 text-teal-400" />,
      color: 'border-teal-500/30 hover:border-teal-400',
      tag: 'Clinical SaMD'
    },
    {
      id: 'explainability',
      title: 'AI Explainability',
      description: 'Inspect localized SHAP waterfall attributions and simulated counterfactual vital shifts.',
      icon: <Sparkles className="w-5 h-5 text-indigo-400" />,
      color: 'border-indigo-500/30 hover:border-indigo-400',
      tag: 'SHAP XAI'
    },
    {
      id: 'evaluation',
      title: 'Model Evaluation',
      description: 'Compare isolated hospital models, pooled centralized benchmarks, and demographic parity.',
      icon: <BarChart3 className="w-5 h-5 text-teal-300" />,
      color: 'border-teal-400/30 hover:border-teal-300',
      tag: 'Benchmark'
    },
    {
      id: 'privacy-reports',
      title: 'Privacy & Reports',
      description: 'Inspect differential privacy parameters, gradient leakage defense, and generate physician reports.',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
      color: 'border-emerald-500/30 hover:border-emerald-400',
      tag: 'Security & PDF'
    },
    {
      id: 'developer-tools',
      title: 'Developer Tools',
      description: 'Live distributed telemetry logs, OpenAPI v1 REST sandbox, and backend configuration.',
      icon: <Terminal className="w-5 h-5 text-purple-400" />,
      color: 'border-purple-500/30 hover:border-purple-400',
      tag: 'API Sandbox'
    }
  ];

  return (
    <div className="space-y-6">
      {/* 0. Simple Introduction for First-Time Users */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-slate-900 to-slate-900 border border-cyan-800/40 shadow-xl space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold block mb-0.5">
              Welcome to FedMed AI
            </span>
            <h2 className="text-base font-bold text-white tracking-tight">
              Collaborative AI Training Without Sharing Patient Records
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowGuidedTour(true);
                setTourStep(1);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-cyan-600 hover:bg-cyan-500 text-white transition-all shadow"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>First-Time Guided Tour</span>
            </button>
            <button
              onClick={() => setShowDatasetExplainer(!showDatasetExplainer)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-teal-400" />
              <span>Dataset Provenance</span>
              {showDatasetExplainer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
          FedMed AI allows multiple hospitals to collaboratively train an AI model without sharing their original patient records. 
          Each hospital trains locally and shares mathematical model updates with a central aggregator. 
          The combined model can then be evaluated and used for experimental risk prediction.
        </p>

        {/* 3-Step Simple Infographic */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-cyan-900/60 text-cyan-300 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <div>
              <span className="text-xs font-bold text-white block">Local Training</span>
              <p className="text-[11px] text-slate-400 leading-normal">
                Hospitals A, B, and C compute local gradient updates on their own sovereign patient datasets.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-cyan-900/60 text-cyan-300 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <div>
              <span className="text-xs font-bold text-white block">Updates Only</span>
              <p className="text-[11px] text-slate-400 leading-normal">
                Only model weight deltas with Differential Privacy noise (RDP) leave the hospital—no raw PHI is ever transferred.
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-cyan-900/60 text-cyan-300 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <div>
              <span className="text-xs font-bold text-white block">FedAvg Consensus</span>
              <p className="text-[11px] text-slate-400 leading-normal">
                The central coordinator securely aggregates weights using FedAvg and broadcasts the improved global model.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Dataset Provenance Drawer */}
      {showDatasetExplainer && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-3 animate-in fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-teal-400" />
              <h3 className="text-sm font-bold text-white">
                Dataset Metadata & Multi-Center Silo Provenance
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-950 text-teal-300 border border-teal-800">
              UCI Repository ID: 45
            </span>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-200">Academic Prototype Notice:</strong> The patient data used in this platform comes from the 
            publicly available <strong>UCI Multi-Center Heart Disease Dataset</strong> (Cleveland, Hungarian, Switzerland, and VA Long Beach). 
            These benchmark records are partitioned using a Dirichlet distribution (&alpha; = 0.5) to simulate real-world hospital demographic skews. 
            They do not represent real proprietary patient partnerships or active clinical deployments.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono pt-1">
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Total UCI Records</span>
              <span className="text-sm font-bold text-white">920 Cases</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Training Subset (80%)</span>
              <span className="text-sm font-bold text-cyan-300">736 Cases</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Fixed Holdout Test (20%)</span>
              <span className="text-sm font-bold text-emerald-300">184 Cases</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Clinical Features</span>
              <span className="text-sm font-bold text-purple-300">13 Biomarkers</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <span className="font-semibold text-slate-300 block font-sans">Understanding Sample Counts Across Screens:</span>
            <ul className="list-disc list-inside space-y-0.5 text-slate-400">
              <li><strong className="text-slate-300">Live Simulation Silos (920 cases):</strong> Hospital A = 437, Hospital B = 384, Hospital C = 99 (Dirichlet partition of entire dataset).</li>
              <li><strong className="text-slate-300">Model Evaluation Benchmarks (736 training cases):</strong> Hospital A = 401, Hospital B = 52, Hospital C = 283 (Dirichlet partition of training split evaluated on the separate 184-record held-out test split).</li>
            </ul>
          </div>
        </div>
      )}

      {/* Guided Tour Modal */}
      {showGuidedTour && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  FedMed AI Guided Tour — Step {tourStep} of 6
                </h3>
              </div>
              <button 
                onClick={() => setShowGuidedTour(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {tourStep === 1 && (
              <div className="space-y-2 text-xs text-slate-300">
                <h4 className="font-bold text-cyan-300 text-sm">Step 1: Home Dashboard Overview</h4>
                <p>
                  Start here to observe the entire federated network topology: sovereign hospital silos (Hospital A, B, and C) 
                  collaborating with the central FedAvg aggregator.
                </p>
                <p className="text-slate-400">
                  Tip: Look at the top-right button <strong className="text-white">Simulate Round</strong> to trigger an authentic federated communication round.
                </p>
              </div>
            )}

            {tourStep === 2 && (
              <div className="space-y-2 text-xs text-slate-300">
                <h4 className="font-bold text-cyan-300 text-sm">Step 2: Federated Learning Orchestration</h4>
                <p>
                  Switch between <strong>Central Aggregator</strong> and individual hospital views (Hospital A, B, or C) using the <strong>View As</strong> pills in the top bar.
                </p>
                <p className="text-slate-400">
                  Simulate hospital node dropouts by clicking the Online/Offline toggle buttons. Watch how the aggregator recalculates FedAvg weights based only on active hospitals.
                </p>
              </div>
            )}

            {tourStep === 3 && (
              <div className="space-y-2 text-xs text-slate-300">
                <h4 className="font-bold text-cyan-300 text-sm">Step 3: Disease Prediction</h4>
                <p>
                  Select representative research profiles (Patient #104, #218, or #305) to evaluate cardiovascular risk 
                  stratification using the active global PyTorch checkpoint.
                </p>
                <p className="text-slate-400">
                  Observe the predicted probability, statistical risk tier (Tier 1–4), and Monte Carlo Dropout uncertainty intervals.
                </p>
              </div>
            )}

            {tourStep === 4 && (
              <div className="space-y-2 text-xs text-slate-300">
                <h4 className="font-bold text-cyan-300 text-sm">Step 4: AI Explainability & What-If Simulation</h4>
                <p>
                  Inspect SHAP KernelExplainer attributions to see which biometrics pushed risk scores higher or lower.
                </p>
                <p className="text-slate-400">
                  In the <strong>What-If Simulator</strong>, adjust resting blood pressure, cholesterol, and heart rate to see how the trained model responds to hypothetical changes without modifying original patient data.
                </p>
              </div>
            )}

            {tourStep === 5 && (
              <div className="space-y-2 text-xs text-slate-300">
                <h4 className="font-bold text-cyan-300 text-sm">Step 5: Model Evaluation & Benchmarks</h4>
                <p>
                  Compare the collaborative federated consensus against isolated local hospital models and the theoretical centralized pooled upper bound.
                </p>
                <p className="text-slate-400">
                  All models are scientifically evaluated against the exact same 184 held-out test cases.
                </p>
              </div>
            )}

            {tourStep === 6 && (
              <div className="space-y-2 text-xs text-slate-300">
                <h4 className="font-bold text-cyan-300 text-sm">Step 6: Privacy, Reports & Audit Trail</h4>
                <p>
                  Review Opacus Rényi Differential Privacy expenditures, empirical attack evaluations (MIA & DLG), export printable patient research reports, and verify the SHA-256 tamper-evident audit hash chain.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                disabled={tourStep === 1}
                onClick={() => setTourStep(s => s - 1)}
                className="px-3 py-1.5 rounded-lg text-xs font-mono bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40"
              >
                &larr; Previous
              </button>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <span 
                    key={i} 
                    className={`w-2 h-2 rounded-full ${tourStep === i ? 'bg-cyan-400' : 'bg-slate-700'}`}
                  />
                ))}
              </div>
              {tourStep < 6 ? (
                <button
                  onClick={() => setTourStep(s => s + 1)}
                  className="px-3 py-1.5 rounded-lg text-xs font-mono bg-cyan-600 hover:bg-cyan-500 text-white"
                >
                  Next &rarr;
                </button>
              ) : (
                <button
                  onClick={() => setShowGuidedTour(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-mono bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  Finish Tour
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 1. Page Header & Live Simulation Context */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              Clinical Federated Intelligence Overview
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/40">
              PyTorch In-Process FL Simulation
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Collaborative, privacy-preserving machine learning for multi-center hospital networks. 
            Patient records stay strictly within hospital firewalls while mathematical model updates are federated globally.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right text-xs font-mono hidden sm:block">
            <span className="text-slate-400 block text-[10px]">CURRENT ROUND</span>
            <span className="text-cyan-300 font-bold">Round {currentRound} of {maxRounds}</span>
          </div>
          <button
            onClick={simulateLiveRound}
            disabled={isSimulatingRound || currentRound >= maxRounds}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-all shadow-md glow-cyan disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isSimulatingRound ? 'Training...' : 'Simulate Round'}</span>
          </button>
        </div>
      </div>

      {/* 2. Four Clean Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Connected Hospital Nodes */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-mono">
            <span className="flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-teal-400" />
              Hospital Nodes
            </span>
            <span className="text-emerald-400 font-semibold">
              {activeHospitalCount} / {hospitalNodes.length} Active
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono mb-1">
            {hospitalNodes.length} Silos
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            {totalPatientRecords.toLocaleString()} total private patient cases
          </div>
        </div>

        {/* Global Federated Training Status */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-mono">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              FL Training Status
            </span>
            <span className="text-cyan-400 font-semibold">{currentRound * 10}%</span>
          </div>
          <div className="text-2xl font-black text-white font-mono mb-1">
            Round {currentRound} / {maxRounds}
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            FedAvg with momentum synchronization
          </div>
        </div>

        {/* Global Model Performance */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-mono">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              Held-Out ROC-AUC
            </span>
            <span className="text-indigo-300 font-semibold font-mono">184 Test Cases</span>
          </div>
          <div className="text-2xl font-black text-indigo-200 font-mono mb-1">
            {(latestStats.globalAuc * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400 font-sans flex justify-between">
            <span>F1: {(latestStats.globalF1 * 100).toFixed(1)}%</span>
            <span>Acc: {((latestStats.heldOutAccuracy || 0.832) * 100).toFixed(1)}%</span>
          </div>
        </div>

        {/* Global Convergence Loss */}
        <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2 font-mono">
            <span className="flex items-center gap-1.5">
              <TrendingDown className="w-3.5 h-3.5 text-emerald-400" />
              Client SGD Loss
            </span>
            <span className="text-emerald-400 font-semibold">Consensus</span>
          </div>
          <div className="text-2xl font-black text-emerald-300 font-mono mb-1">
            {latestStats.globalLoss.toFixed(3)}
          </div>
          <div className="text-[11px] text-slate-400 font-sans">
            Average local client cross-entropy
          </div>
        </div>
      </div>

      {/* 3. Simple & Understandable Architecture Diagram */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-cyan-400" />
              Federated Network Topology
            </h2>
            <p className="text-xs text-slate-400">
              Clear distributed architecture showing sovereign hospital nodes transmitting only encrypted model weights ($W_k$) to the Central PyTorch FedAvg Aggregator.
            </p>
          </div>
          <button
            onClick={() => setActiveModule('federated-learning')}
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
          >
            <span>Training Details</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Clean, readable SVG architecture diagram */}
        <div className="w-full bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 flex items-center justify-center">
          <svg className="w-full max-w-2xl h-56" viewBox="0 0 600 240" fill="none">
            {/* Connector Lines */}
            <path d="M 300 140 L 120 70" stroke="#0d9488" strokeWidth="2" strokeDasharray="4 4" strokeOpacity="0.7" />
            <path d="M 300 140 L 480 70" stroke="#6366f1" strokeWidth="2" strokeDasharray="4 4" strokeOpacity="0.7" />
            <path d="M 300 140 L 300 45" stroke={isHospitalCOffline ? '#ef4444' : '#f59e0b'} strokeWidth="2" strokeDasharray="4 4" strokeOpacity="0.7" />

            {/* Central Aggregator Box */}
            <g transform="translate(220, 120)">
              <rect width="160" height="90" rx="12" fill="#090d16" stroke="#06b6d4" strokeWidth="2" />
              <text x="80" y="30" textAnchor="middle" fill="#22d3ee" fontSize="12" fontWeight="bold">
                CENTRAL AGGREGATOR
              </text>
              <text x="80" y="48" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                FedAvg Parameter Sync
              </text>
              <text x="80" y="66" textAnchor="middle" fill="#34d399" fontSize="9" fontFamily="monospace">
                Global W_(t+1) Checkpoint
              </text>
            </g>

            {/* Hospital A Node */}
            <g transform="translate(40, 25)">
              <rect width="150" height="75" rx="10" fill="#090d16" stroke="#0d9488" strokeWidth="2" />
              <text x="75" y="24" textAnchor="middle" fill="#2dd4bf" fontSize="11" fontWeight="bold">
                Hospital A
              </text>
              <text x="75" y="40" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                Urban Cardiology Center
              </text>
              <text x="75" y="56" textAnchor="middle" fill="#5eead4" fontSize="8" fontFamily="monospace">
                437 Private Cases
              </text>
            </g>

            {/* Hospital C Node */}
            <g transform="translate(225, 5)">
              <rect 
                width="150" 
                height="70" 
                rx="10" 
                fill="#090d16" 
                stroke={isHospitalCOffline ? '#ef4444' : '#f59e0b'} 
                strokeWidth="2" 
              />
              <text 
                x="75" 
                y="22" 
                textAnchor="middle" 
                fill={isHospitalCOffline ? '#fca5a5' : '#fcd34d'} 
                fontSize="11" 
                fontWeight="bold"
              >
                Hospital C
              </text>
              <text x="75" y="38" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                {isHospitalCOffline ? 'Straggler (Offline)' : 'Rural Community Clinic'}
              </text>
              <text x="75" y="54" textAnchor="middle" fill="#fde68a" fontSize="8" fontFamily="monospace">
                99 Private Cases
              </text>
            </g>

            {/* Hospital B Node */}
            <g transform="translate(410, 25)">
              <rect width="150" height="75" rx="10" fill="#090d16" stroke="#6366f1" strokeWidth="2" />
              <text x="75" y="24" textAnchor="middle" fill="#a5b4fc" fontSize="11" fontWeight="bold">
                Hospital B
              </text>
              <text x="75" y="40" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
                Metro Health General
              </text>
              <text x="75" y="56" textAnchor="middle" fill="#c7d2fe" fontSize="8" fontFamily="monospace">
                384 Private Cases
              </text>
            </g>
          </svg>
        </div>

        {/* Clarification Note */}
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono px-1">
          <span>Privacy-Preserving Architecture: Raw patient records remain in local hospital storage</span>
          <span className="text-teal-400">Model parameter updates only</span>
        </div>
      </div>

      {/* 4. Quick Navigation Cards to Six Main Pages */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white tracking-wide">
          Application Workspaces
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mainNavigationCards.map(card => (
            <button
              key={card.id}
              onClick={() => setActiveModule(card.id)}
              className={`p-4 rounded-xl bg-slate-900/80 border text-left transition-all hover:-translate-y-0.5 shadow-sm group ${card.color}`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                  {card.icon}
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  {card.tag}
                </span>
              </div>
              <div className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors mb-1 flex items-center justify-between">
                <span>{card.title}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {card.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* 5. Recent Activity List */}
      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            Recent Platform Activity
          </span>
          <button
            onClick={() => setActiveModule('developer-tools')}
            className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300"
          >
            All Logs &rarr;
          </button>
        </div>

        <div className="space-y-1.5 text-xs font-mono">
          {logs.slice(0, 3).map(log => (
            <div key={log.id} className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center gap-2">
              <span className="text-[10px] text-slate-400">{log.timestamp}</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-slate-800 text-cyan-300 font-bold">
                {log.level}
              </span>
              <span className="text-slate-300 truncate">{log.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

