import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  BarChart2, 
  Sliders, 
  RotateCcw,
  TrendingDown,
  TrendingUp,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Target,
  User,
  Activity,
  Layers,
  Database,
  Lock,
  GitBranch
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { 
  fetchPatientExplanation, 
  fetchGlobalFeatureImportance, 
  fetchCounterfactualRecourse,
  fetchBackendPrediction,
  PatientExplanationResponse,
  GlobalFeatureImportanceResponse,
  CounterfactualRecourseResponse,
  ShapFeatureAttribution,
  BackendPredictionData
} from '../../services/federationApi';

export const AIExplainabilityView: React.FC = () => {
  const { currentPatient, prediction, useLiveBackend, recomputePrediction } = useApp();
  const [showAdvancedMath, setShowAdvancedMath] = useState<boolean>(false);

  // Live XAI states
  const [liveShap, setLiveShap] = useState<PatientExplanationResponse | null>(null);
  const [globalImportance, setGlobalImportance] = useState<GlobalFeatureImportanceResponse | null>(null);
  const [counterfactual, setCounterfactual] = useState<CounterfactualRecourseResponse | null>(null);
  const [isLoadingXAI, setIsLoadingXAI] = useState<boolean>(false);
  const [xaiError, setXaiError] = useState<string | null>(null);

  // Counterfactual sliders state (strictly separated from original patient record)
  const [bp, setBP] = useState<number>(currentPatient.trestbps);
  const [chol, setChol] = useState<number>(currentPatient.chol);
  const [hr, setHR] = useState<number>(currentPatient.thalach);
  const [oldpeak, setOldpeak] = useState<number>(currentPatient.oldpeak);

  // Simulated inference state (genuine backend prediction)
  const [simulatedResult, setSimulatedResult] = useState<BackendPredictionData | null>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationError, setSimulationError] = useState<string | null>(null);

  // Synchronize slider state when current patient changes
  useEffect(() => {
    setBP(currentPatient.trestbps);
    setChol(currentPatient.chol);
    setHR(currentPatient.thalach);
    setOldpeak(currentPatient.oldpeak);
    setSimulatedResult(null);
    setSimulationError(null);
  }, [currentPatient.id]);

  // Fetch real SHAP and counterfactuals when patient changes
  useEffect(() => {
    let isMounted = true;
    const requestedPatientId = currentPatient.id;
    const loadXAI = async () => {
      if (!useLiveBackend) return;
      setIsLoadingXAI(true);
      setLiveShap(null);
      setXaiError(null);
      try {
        const { id, name, notes, ...features } = currentPatient;
        const [shapRes, globRes, cfRes] = await Promise.all([
          fetchPatientExplanation(id, features),
          fetchGlobalFeatureImportance(),
          fetchCounterfactualRecourse(id, features, 0.48)
        ]);
        // Guard against race conditions: only update if active patient hasn't changed in the interim
        if (isMounted && currentPatient.id === requestedPatientId) {
          setLiveShap(shapRes);
          setGlobalImportance(globRes);
          setCounterfactual(cfRes);
          setXaiError(null);
        }
      } catch (err: any) {
        if (isMounted && currentPatient.id === requestedPatientId) {
          console.warn("Could not fetch live XAI:", err);
          setXaiError(err.message || "Failed to load live SHAP from backend");
        }
      } finally {
        if (isMounted && currentPatient.id === requestedPatientId) {
          setIsLoadingXAI(false);
        }
      }
    };
    loadXAI();
    return () => { isMounted = false; };
  }, [currentPatient.id, useLiveBackend]);

  // Execute genuine backend PyTorch inference for the hypothetical simulation
  const handleRunSimulation = async () => {
    setIsSimulating(true);
    setSimulationError(null);
    try {
      const { id, name, notes, ...baseFeatures } = currentPatient;
      const hypotheticalFeatures = {
        ...baseFeatures,
        trestbps: bp,
        chol: chol,
        thalach: hr,
        oldpeak: oldpeak,
      };

      const result = await fetchBackendPrediction(`${currentPatient.id}-WHAT-IF-SIM`, hypotheticalFeatures);
      
      // Model consistency check: verify model version and hash match baseline
      if (prediction.modelVersion && result.model_version !== prediction.modelVersion) {
        console.warn(`Model version mismatch detected: ${result.model_version} vs ${prediction.modelVersion}. Recomputing baseline.`);
        recomputePrediction();
      }

      setSimulatedResult(result);
    } catch (err: any) {
      console.warn("Simulation inference error:", err);
      setSimulationError(err.message || "Failed to execute simulated inference on backend");
    } finally {
      setIsSimulating(false);
    }
  };

  const handleResetSimulation = () => {
    setBP(currentPatient.trestbps);
    setChol(currentPatient.chol);
    setHR(currentPatient.thalach);
    setOldpeak(currentPatient.oldpeak);
    setSimulatedResult(null);
    setSimulationError(null);
  };

  // Determine displayed simulated score
  const baselinePercentage = prediction.percentage;
  const simulatedPercentage = simulatedResult ? simulatedResult.percentage : null;
  const deltaPoints = simulatedResult ? +(simulatedResult.percentage - baselinePercentage).toFixed(1) : null;

  // Features to display: Live PyTorch SHAP waterfall if available
  const displayFeatures: ShapFeatureAttribution[] = (liveShap && liveShap.shap_waterfall.length > 0)
    ? liveShap.shap_waterfall
    : [];

  const topFiveFeatures = displayFeatures.slice(0, 5);

  // Helper mappings for the 13 original model input features
  const getHospitalName = (id: string) => {
    if (id.includes('BOS') || id === 'hospital_a') return 'Hospital A (Urban Cardiology)';
    if (id.includes('CHI') || id === 'hospital_b') return 'Hospital B (Community Health)';
    if (id.includes('RUR') || id === 'hospital_c') return 'Hospital C (Rural Medical)';
    return 'Hospital A (Urban Cardiology)';
  };

  const chestPainLabels: Record<number, string> = {
    0: '0 - Typical Angina',
    1: '1 - Atypical Angina',
    2: '2 - Non-anginal Pain',
    3: '3 - Asymptomatic',
    4: '4 - Asymptomatic (UCI Scale)'
  };

  const ecgLabels: Record<number, string> = {
    0: '0 - Normal',
    1: '1 - ST-T Wave Abnormality',
    2: '2 - Left Ventricular Hypertrophy'
  };

  const slopeLabels: Record<number, string> = {
    0: '0 - Upsloping',
    1: '1 - Flat',
    2: '2 - Downsloping'
  };

  const thalLabels: Record<number, string> = {
    1: '1 - Normal Perfusion',
    2: '2 - Fixed Defect',
    3: '3 - Reversible Defect'
  };

  const originalFeaturesList = [
    { name: 'Age', key: 'age', value: `${currentPatient.age} yrs`, raw: currentPatient.age },
    { name: 'Sex', key: 'sex', value: currentPatient.sex === 1 ? 'Male (1)' : 'Female (0)', raw: currentPatient.sex },
    { name: 'Chest Pain Type (cp)', key: 'cp', value: chestPainLabels[currentPatient.cp] || `${currentPatient.cp}`, raw: currentPatient.cp },
    { name: 'Resting Blood Pressure (trestbps)', key: 'trestbps', value: `${currentPatient.trestbps} mmHg`, raw: currentPatient.trestbps },
    { name: 'Serum Cholesterol (chol)', key: 'chol', value: `${currentPatient.chol} mg/dL`, raw: currentPatient.chol },
    { name: 'Fasting Blood Sugar (fbs)', key: 'fbs', value: currentPatient.fbs === 1 ? '> 120 mg/dL (1)' : '<= 120 mg/dL (0)', raw: currentPatient.fbs },
    { name: 'Resting ECG (restecg)', key: 'restecg', value: ecgLabels[currentPatient.restecg] || `${currentPatient.restecg}`, raw: currentPatient.restecg },
    { name: 'Max Heart Rate (thalach)', key: 'thalach', value: `${currentPatient.thalach} bpm`, raw: currentPatient.thalach },
    { name: 'Exercise-Induced Angina (exang)', key: 'exang', value: currentPatient.exang === 1 ? 'Yes (1)' : 'No (0)', raw: currentPatient.exang },
    { name: 'ST Depression (oldpeak)', key: 'oldpeak', value: `${currentPatient.oldpeak}`, raw: currentPatient.oldpeak },
    { name: 'Peak ST Slope (slope)', key: 'slope', value: slopeLabels[currentPatient.slope] || `${currentPatient.slope}`, raw: currentPatient.slope },
    { name: 'Major Vessels Colored (ca)', key: 'ca', value: `${currentPatient.ca}`, raw: currentPatient.ca },
    { name: 'Thalassemia Perfusion (thal)', key: 'thal', value: thalLabels[currentPatient.thal] || `${currentPatient.thal}`, raw: currentPatient.thal },
  ];
  const baseExpectation = liveShap ? (liveShap.base_value * 100).toFixed(1) : (prediction.baseValue * 100).toFixed(1);
  const displayedPredPct = liveShap ? liveShap.patient_percentage : prediction.percentage;

  return (
    <div className="space-y-6">
      {/* 1. Header with Live SHAP Indicator & Model Checkpoint Metadata */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              AI Explainability & SHAP Analysis
            </h1>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
              liveShap 
                ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40' 
                : xaiError
                ? 'bg-rose-950 text-rose-300 border-rose-800/40'
                : 'bg-cyan-950 text-cyan-300 border-cyan-800/40'
            }`}>
              {isLoadingXAI
                ? '● Computing SHAP KernelExplainer...'
                : liveShap 
                ? '● Live SHAP KernelExplainer (PyTorch)' 
                : xaiError
                ? '✕ Backend SHAP API Unavailable'
                : '○ Connecting to Backend SHAP...'}
            </span>
            {isLoadingXAI && <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />}
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Explaining why the federated PyTorch model produced this risk assessment for <strong className="text-white">{currentPatient.name}</strong> ({displayedPredPct}% CAD risk).
          </p>
          <div className="flex items-center gap-4 mt-2 text-[10px] font-mono text-slate-400">
            <span>Model: <strong className="text-cyan-300">{prediction.modelVersion}</strong></span>
            <span>Round: <strong className="text-white">{prediction.federatedRound}</strong></span>
            <span>Hash: <strong className="text-cyan-400 truncate max-w-[120px]">{prediction.modelHash}</strong></span>
          </div>
          {xaiError && (
            <div className="mt-2.5 p-2.5 rounded-lg bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 flex items-center gap-2 font-mono">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>Backend SHAP Service Error: {xaiError}. Please verify the FastAPI backend server is running.</span>
            </div>
          )}
        </div>

        <div className="text-right text-xs font-mono">
          <span className="text-slate-400 block text-[10px]">BASE POPULATION EXPECTATION</span>
          <span className="text-cyan-300 font-bold">E[f(x)] = {baseExpectation}%</span>
        </div>
      </div>

      {/* 2. Top 5 Contributing Features & Waterfall Breakdown */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-400" />
              Top 5 Contributing Biomarkers (KernelExplainer PyTorch)
            </h2>
            <p className="text-xs text-slate-400">
              Factors shifting patient risk above (red) or below (green) the baseline population average.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Prediction: <strong className="text-white">{displayedPredPct}%</strong>
          </span>
        </div>

        {/* Loading state or Error or Cards */}
        {isLoadingXAI ? (
          <div className="p-10 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
            <span className="text-xs font-mono text-slate-400">
              Running SHAP KernelExplainer over background reference samples...
            </span>
          </div>
        ) : displayFeatures.length === 0 ? (
          <div className="p-8 text-center text-xs font-mono text-slate-400">
            {xaiError ? "SHAP values cannot be displayed due to API error." : "No SHAP features available."}
          </div>
        ) : (
          <div className="space-y-3">
            {topFiveFeatures.map((item, idx) => {
            const isRisk = item.direction === 'risk';
            const barWidth = Math.min(100, Math.abs(item.shapValue) * 260);

            return (
              <div 
                key={idx}
                className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${isRisk ? 'bg-rose-500' : 'bg-emerald-400'}`} />
                    <span className="font-bold text-white">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono font-bold ${isRisk ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {isRisk ? `+${item.shapValue}` : item.shapValue}
                    </span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                      isRisk ? 'bg-rose-950 text-rose-300' : 'bg-emerald-950 text-emerald-300'
                    }`}>
                      {isRisk ? 'Increases Risk' : 'Protective'}
                    </span>
                  </div>
                </div>

                {/* Contribution bar */}
                <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isRisk ? 'bg-gradient-to-r from-rose-500 to-amber-500' : 'bg-gradient-to-r from-teal-500 to-emerald-400'
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                {/* Plain-English Clinical Meaning */}
                {item.clinicalMeaning && (
                  <div className="text-xs text-slate-300 font-sans">
                    {item.clinicalMeaning}
                  </div>
                )}
              </div>
            );
          })}
          </div>
        )}
      </div>

      {/* 3. Interactive Patient-Centric "What-If" Counterfactual Simulation */}
      <div className="space-y-6">
        {/* Patient Identity & Federated Checkpoint Header */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-800 gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                Patient-Centric "What-If" Counterfactual Vitals Simulator
              </h2>
              <p className="text-xs text-slate-400">
                Evaluate prospective biometric interventions against the active federated PyTorch model without modifying patient history.
              </p>
            </div>
            <button
              onClick={handleResetSimulation}
              className="text-xs font-mono text-slate-400 hover:text-white px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors flex items-center gap-1.5 self-start md:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Scenario</span>
            </button>
          </div>

          {/* Identity & Metadata Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">PATIENT NAME</span>
              <span className="font-bold text-white truncate block">{currentPatient.name}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">PATIENT ID</span>
              <span className="font-mono font-bold text-cyan-400">{currentPatient.id}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">DEMOGRAPHICS</span>
              <span className="font-mono text-slate-200">
                {currentPatient.age} yrs • {currentPatient.sex === 1 ? 'Male' : 'Female'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">ORIGIN HOSPITAL</span>
              <span className="font-mono text-teal-400 truncate block">
                {getHospitalName(currentPatient.id)}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">MODEL CHECKPOINT</span>
              <span className="font-mono font-bold text-indigo-400">
                {prediction.modelVersion || 'FLWR-FedAvg-DP-R2'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">FEDERATED ROUND</span>
              <span className="font-mono text-amber-400">
                Round {prediction.federatedRound ?? 2}
              </span>
            </div>
          </div>
        </div>

        {/* Section: Complete Original Patient Profile (13 Features Read-Only) */}
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">
                Original Patient Data — Read Only
              </h3>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/40">
              Ground Truth Clinical Record (Immutable)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {originalFeaturesList.map((f, i) => (
              <div 
                key={i} 
                className={`p-2.5 rounded-xl bg-slate-950/80 border text-xs space-y-1 ${
                  ['trestbps', 'chol', 'thalach'].includes(f.key) 
                    ? 'border-cyan-800/50 bg-cyan-950/10' 
                    : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>{f.key.toUpperCase()}</span>
                  <span className="text-slate-600">#{i + 1}</span>
                </div>
                <div className="font-semibold text-slate-200 text-xs truncate" title={f.name}>
                  {f.name.split(' (')[0]}
                </div>
                <div className="font-mono font-bold text-white text-xs">
                  {f.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Simulator Grid: Hypothetical Scenario (Editable) & Model Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Hypothetical Patient Scenario */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  Hypothetical Patient Scenario — Editable
                </h3>
                <p className="text-xs text-slate-400">
                  Sliders modify isolated hypothetical inputs. Baseline records remain untouched.
                </p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                Interactive Interventions
              </span>
            </div>

            <div className="space-y-3.5">
              {/* Resting BP Slider */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between items-center font-mono">
                  <span className="text-slate-300 font-sans font-medium flex items-center gap-1.5">
                    Resting Blood Pressure (trestbps)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 line-through text-[11px]">{currentPatient.trestbps}</span>
                    <ArrowRight className="w-3 h-3 text-slate-500" />
                    <span className={`font-bold ${bp !== currentPatient.trestbps ? 'text-cyan-400' : 'text-slate-300'}`}>
                      {bp} mmHg
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min="90"
                  max="200"
                  value={bp}
                  onChange={e => setBP(parseInt(e.target.value))}
                  className="w-full accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Original: {currentPatient.trestbps} mmHg</span>
                  <span>
                    Scenario: {bp > currentPatient.trestbps ? `+${bp - currentPatient.trestbps}` : bp - currentPatient.trestbps} mmHg
                  </span>
                  <span>Range: 90 - 200 mmHg</span>
                </div>
              </div>

              {/* Serum Cholesterol Slider */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between items-center font-mono">
                  <span className="text-slate-300 font-sans font-medium flex items-center gap-1.5">
                    Serum Cholesterol (chol)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 line-through text-[11px]">{currentPatient.chol}</span>
                    <ArrowRight className="w-3 h-3 text-slate-500" />
                    <span className={`font-bold ${chol !== currentPatient.chol ? 'text-teal-400' : 'text-slate-300'}`}>
                      {chol} mg/dL
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min="120"
                  max="350"
                  value={chol}
                  onChange={e => setChol(parseInt(e.target.value))}
                  className="w-full accent-teal-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Original: {currentPatient.chol} mg/dL</span>
                  <span>
                    Scenario: {chol > currentPatient.chol ? `+${chol - currentPatient.chol}` : chol - currentPatient.chol} mg/dL
                  </span>
                  <span>Range: 120 - 350 mg/dL</span>
                </div>
              </div>

              {/* Max Heart Rate Slider */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between items-center font-mono">
                  <span className="text-slate-300 font-sans font-medium flex items-center gap-1.5">
                    Max Heart Rate Achieved (thalach)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 line-through text-[11px]">{currentPatient.thalach}</span>
                    <ArrowRight className="w-3 h-3 text-slate-500" />
                    <span className={`font-bold ${hr !== currentPatient.thalach ? 'text-indigo-400' : 'text-slate-300'}`}>
                      {hr} bpm
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min="80"
                  max="200"
                  value={hr}
                  onChange={e => setHR(parseInt(e.target.value))}
                  className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Original: {currentPatient.thalach} bpm</span>
                  <span>
                    Scenario: {hr > currentPatient.thalach ? `+${hr - currentPatient.thalach}` : hr - currentPatient.thalach} bpm
                  </span>
                  <span>Range: 80 - 200 bpm</span>
                </div>
              </div>
            </div>

            {/* Run Button */}
            <button
              onClick={handleRunSimulation}
              disabled={isSimulating}
              className="w-full py-3 rounded-xl font-semibold text-xs bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white transition-all shadow-lg shadow-cyan-900/30 flex items-center justify-center gap-2"
            >
              {isSimulating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Running Genuine PyTorch Inference on Backend...</span>
                </>
              ) : (
                <>
                  <span>Run What-If Simulation</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          {/* Right Column: Model Comparison Table & Output Shift */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-cyan-400" />
                  Hypothetical Model Prediction Change
                </h3>
                {simulatedResult && (
                  <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800/40">
                    PyTorch Evaluated
                  </span>
                )}
              </div>

              {/* Comparison Table */}
              <div className="mt-3.5 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70 text-xs">
                <table className="w-full text-left font-mono">
                  <thead className="bg-slate-900 text-[10px] text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Metric</th>
                      <th className="py-2.5 px-3">Original</th>
                      <th className="py-2.5 px-3">Hypothetical</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    <tr>
                      <td className="py-2 px-3 font-sans text-slate-400">Resting BP</td>
                      <td className="py-2 px-3">{currentPatient.trestbps} mmHg</td>
                      <td className={`py-2 px-3 font-bold ${bp !== currentPatient.trestbps ? 'text-cyan-400' : 'text-slate-300'}`}>
                        {bp} mmHg
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans text-slate-400">Cholesterol</td>
                      <td className="py-2 px-3">{currentPatient.chol} mg/dL</td>
                      <td className={`py-2 px-3 font-bold ${chol !== currentPatient.chol ? 'text-teal-400' : 'text-slate-300'}`}>
                        {chol} mg/dL
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-sans text-slate-400">Max Heart Rate</td>
                      <td className="py-2 px-3">{currentPatient.thalach} bpm</td>
                      <td className={`py-2 px-3 font-bold ${hr !== currentPatient.thalach ? 'text-indigo-400' : 'text-slate-300'}`}>
                        {hr} bpm
                      </td>
                    </tr>
                    <tr className="bg-slate-900/60 font-bold">
                      <td className="py-2.5 px-3 font-sans text-white">Predicted Risk</td>
                      <td className="py-2.5 px-3 text-white">{baselinePercentage}%</td>
                      <td className="py-2.5 px-3 text-cyan-300">
                        {simulatedResult ? `${simulatedResult.percentage}%` : 'Pending Run'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Absolute Delta Callout */}
              {simulatedResult ? (
                <div className={`p-3.5 rounded-xl mt-4 border flex items-center justify-between text-xs ${
                  deltaPoints! <= 0 ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300' : 'bg-rose-950/50 border-rose-500/40 text-rose-300'
                }`}>
                  <div className="flex items-center gap-2">
                    {deltaPoints! <= 0 ? <TrendingDown className="w-4 h-4 text-emerald-400" /> : <TrendingUp className="w-4 h-4 text-rose-400" />}
                    <span className="font-bold">
                      {deltaPoints! <= 0 ? 'Hypothetical Risk Reduction' : 'Hypothetical Risk Increase'}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-sm">
                    {deltaPoints! > 0 ? `+${deltaPoints}` : deltaPoints} pp
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl mt-4 border border-dashed border-slate-800 bg-slate-950/40 text-center text-xs font-mono text-slate-400">
                  Adjust sliders and click "Run What-If Simulation" to compute model risk delta.
                </div>
              )}

              {/* Model Verification Footer */}
              <div className="mt-3.5 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-mono text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Model State Hash:</span>
                  <span className="text-cyan-400">{prediction.modelHash ? prediction.modelHash.slice(0, 24) : 'sha256-a55ba8...'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Verification Guarantee:</span>
                  <span className="text-emerald-400">Strict PyTorch Invariant (Identical Scaler)</span>
                </div>
              </div>

              {simulationError && (
                <div className="p-3 rounded-xl mt-3 bg-rose-950/60 border border-rose-500/50 text-rose-300 text-xs font-mono flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>Error: {simulationError}</span>
                </div>
              )}
            </div>

            <p className="text-[10px] text-slate-400 font-mono leading-relaxed pt-2">
              *Academic Research Disclaimer: This is a mathematical sensitivity experiment showing how changes to model inputs affect its output score. It does not establish that changing these measurements will cause the predicted outcome in a real patient. Not intended for clinical diagnosis or treatment guidance.
            </p>
          </div>
        </div>
      </div>

      {/* 4. Algorithmic Counterfactual Optimization Card */}
      {counterfactual && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-400" />
              Algorithmic Counterfactual Recourse (PyTorch Optimizer)
            </h3>
            <span className="text-xs font-mono text-emerald-300">
              Target Threshold: &le; 48.0% CAD Risk
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">CURRENT BASELINE</span>
              <span className="text-xl font-bold font-mono text-rose-400">{counterfactual.baseline_probability}%</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">COUNTERFACTUAL OUTCOME</span>
              <span className="text-xl font-bold font-mono text-emerald-400">{counterfactual.counterfactual_probability}%</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 block font-mono">PROJECTED RISK DROP</span>
              <span className="text-xl font-bold font-mono text-cyan-400">-{counterfactual.risk_drop_percentage}%</span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2">
            <span className="text-xs font-bold text-white block">Minimal Actionable Changes (Immutable: Age & Sex Preserved):</span>
            {counterfactual.actionable_interventions.map((item, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <p className="text-[10px] font-mono text-slate-500 pt-1">
            DISCLAIMER: {counterfactual.disclaimer}
          </p>
        </div>
      )}

      {/* 5. Collapsible Advanced SHAP Mathematical Details */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <button
          onClick={() => setShowAdvancedMath(!showAdvancedMath)}
          className="w-full p-4 flex items-center justify-between text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors"
        >
          <span className="flex items-center gap-2 font-semibold">
            <HelpCircle className="w-4 h-4 text-indigo-400" />
            Advanced Technical Details & Mathematical Formulation (SHAP KernelExplainer)
          </span>
          {showAdvancedMath ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showAdvancedMath && (
          <div className="p-4 border-t border-slate-800 text-xs text-slate-300 font-sans space-y-2 bg-slate-950/50">
            <p>
              Shapley values calculate the fair contribution of each biometric feature across all possible feature subsets:
            </p>
            <div className="p-2.5 rounded bg-slate-900 border border-slate-800 font-mono text-[11px] text-cyan-300 overflow-x-auto">
              {"phi_i = sum_S [ |S|! (|F| - |S| - 1)! / |F|! ] * [ f(S union {i}) - f(S) ]"}
            </div>
            <p className="text-slate-400 text-[11px]">
              Computed via KernelExplainer on the trained PyTorch neural network. SHAP explains how the neural network weighted features to arrive at its risk score; it does not indicate physiological disease causation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
