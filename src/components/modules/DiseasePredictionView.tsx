import React, { useState, useEffect } from 'react';
import { 
  Stethoscope, 
  Heart, 
  AlertTriangle, 
  FileCheck2, 
  User, 
  RefreshCw, 
  Printer, 
  Download,
  Info,
  AlertCircle,
  Activity,
  Database,
  Search,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  Sparkles,
  Edit3
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PATIENT_PRESETS } from '../../utils/mockData';
import { fetchUCICohortPatients, UCICohortPatientItem } from '../../services/federationApi';

// Numerical feature constraints based on UCI schema & model training boundaries
const FEATURE_BOUNDS = {
  age: { min: 18, max: 100, label: 'Age', unit: 'years', integer: true },
  trestbps: { min: 70, max: 240, label: 'Resting Blood Pressure', unit: 'mmHg', integer: true },
  chol: { min: 100, max: 600, label: 'Serum Cholesterol', unit: 'mg/dl', integer: true },
  thalach: { min: 60, max: 220, label: 'Maximum Heart Rate', unit: 'bpm', integer: true },
  oldpeak: { min: 0.0, max: 7.0, label: 'ST Depression (oldpeak)', unit: 'mm', integer: false }
} as const;

export const DiseasePredictionView: React.FC = () => {
  const { 
    currentPatient, 
    setCurrentPatient, 
    loadPatientPreset, 
    prediction, 
    recomputePrediction 
  } = useApp();

  const [selectedDisease, setSelectedDisease] = useState<'cardio' | 'diabetes'>('cardio');

  // UCI Dataset Cohort Explorer states
  const [activeTab, setActiveTab] = useState<'presets' | 'uci_cohort' | 'hypothetical'>('presets');
  const [uciPatients, setUciPatients] = useState<UCICohortPatientItem[]>([]);
  const [uciTotalRecords, setUciTotalRecords] = useState<number>(920);
  const [uciInstCounts, setUciInstCounts] = useState<Record<string, number>>({});
  const [selectedInstitution, setSelectedInstitution] = useState<string>('all');
  const [selectedDiagnosisFilter, setSelectedDiagnosisFilter] = useState<'all' | 'cad_positive' | 'cad_negative'>('all');
  const [uciPage, setUciPage] = useState<number>(0);
  const [isLoadingUci, setIsLoadingUci] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Fetch UCI Cohort Records when tab or filters change
  useEffect(() => {
    if (activeTab === 'uci_cohort') {
      setIsLoadingUci(true);
      const targetParam = selectedDiagnosisFilter === 'cad_positive' ? 1 : selectedDiagnosisFilter === 'cad_negative' ? 0 : undefined;
      fetchUCICohortPatients(selectedInstitution, targetParam, 12, uciPage * 12)
        .then(res => {
          setUciPatients(res.patients);
          setUciTotalRecords(res.total_records);
          setUciInstCounts(res.institution_counts);
          setIsLoadingUci(false);
        })
        .catch(err => {
          console.warn('Failed to load UCI cohort patients:', err);
          setIsLoadingUci(false);
        });
    }
  }, [activeTab, selectedInstitution, selectedDiagnosisFilter, uciPage]);

  // Load a verified UCI Dataset Patient Record into the clinical prediction form
  const handleSelectUciPatient = (item: UCICohortPatientItem) => {
    setCurrentPatient({
      id: item.record_id,
      name: `UCI Subject #${item.dataset_index}`,
      ...item.features,
      notes: `Verified record from the official 920-patient UCI multi-center dataset (${item.institution} cohort). Ground-truth pathology: ${item.actual_diagnosis}.`,
      sourceType: 'dataset',
      institution: `${item.institution} Cohort (UCI Multi-Center)`,
      actualDiagnosis: item.actual_diagnosis as any
    });
  };

  const handleCreateHypothetical = () => {
    setActiveTab('hypothetical');
    setCurrentPatient(prev => ({
      ...prev,
      id: `SIM-HYPO-${Math.floor(1000 + Math.random() * 9000)}`,
      name: 'Custom Hypothetical Scenario',
      sourceType: 'manual',
      institution: 'User-Defined Biometrics',
      actualDiagnosis: 'Unlabeled / Hypothetical'
    }));
  };

  // Local string-based form state allowing free typing, clearing, and decimal entries
  const [formValues, setFormValues] = useState<{
    age: string;
    trestbps: string;
    chol: string;
    thalach: string;
    oldpeak: string;
  }>({
    age: String(currentPatient.age ?? 50),
    trestbps: String(currentPatient.trestbps ?? 120),
    chol: String(currentPatient.chol ?? 200),
    thalach: String(currentPatient.thalach ?? 140),
    oldpeak: String(currentPatient.oldpeak ?? 0.0)
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isInputStale, setIsInputStale] = useState<boolean>(false);

  // Synchronize local form strings when a new patient preset is loaded or currentPatient ID changes
  useEffect(() => {
    setFormValues({
      age: String(currentPatient.age ?? ''),
      trestbps: String(currentPatient.trestbps ?? ''),
      chol: String(currentPatient.chol ?? ''),
      thalach: String(currentPatient.thalach ?? ''),
      oldpeak: String(currentPatient.oldpeak ?? '')
    });
    setValidationErrors({});
    setIsInputStale(false);
  }, [currentPatient.id]);

  const handleNumericalChange = (field: keyof typeof formValues, text: string) => {
    // Allow any text change immediately without triggering immediate backend prediction calls
    setFormValues(prev => ({
      ...prev,
      [field]: text
    }));
    setIsInputStale(true);

    // Clear validation error on field once user types
    if (validationErrors[field]) {
      setValidationErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSelectChange = (field: keyof typeof currentPatient, value: number) => {
    setIsInputStale(true);
    setCurrentPatient(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePredictClick = () => {
    const errors: Record<string, string> = {};
    const parsedValues: Partial<typeof currentPatient> = {};

    // Validate Age
    const ageStr = formValues.age.trim();
    if (ageStr === '') {
      errors.age = 'Age is required.';
    } else {
      const ageNum = Number(ageStr);
      if (isNaN(ageNum) || !Number.isInteger(ageNum)) {
        errors.age = 'Age must be a valid whole number.';
      } else if (ageNum < FEATURE_BOUNDS.age.min || ageNum > FEATURE_BOUNDS.age.max) {
        errors.age = `Age must be between ${FEATURE_BOUNDS.age.min} and ${FEATURE_BOUNDS.age.max} years.`;
      } else {
        parsedValues.age = ageNum;
      }
    }

    // Validate Resting BP
    const bpStr = formValues.trestbps.trim();
    if (bpStr === '') {
      errors.trestbps = 'Resting BP is required.';
    } else {
      const bpNum = Number(bpStr);
      if (isNaN(bpNum) || !Number.isInteger(bpNum)) {
        errors.trestbps = 'Resting BP must be a valid whole number.';
      } else if (bpNum < FEATURE_BOUNDS.trestbps.min || bpNum > FEATURE_BOUNDS.trestbps.max) {
        errors.trestbps = `Resting BP must be between ${FEATURE_BOUNDS.trestbps.min} and ${FEATURE_BOUNDS.trestbps.max} mmHg.`;
      } else {
        parsedValues.trestbps = bpNum;
      }
    }

    // Validate Cholesterol
    const cholStr = formValues.chol.trim();
    if (cholStr === '') {
      errors.chol = 'Cholesterol is required.';
    } else {
      const cholNum = Number(cholStr);
      if (isNaN(cholNum) || !Number.isInteger(cholNum)) {
        errors.chol = 'Cholesterol must be a valid whole number.';
      } else if (cholNum < FEATURE_BOUNDS.chol.min || cholNum > FEATURE_BOUNDS.chol.max) {
        errors.chol = `Cholesterol must be between ${FEATURE_BOUNDS.chol.min} and ${FEATURE_BOUNDS.chol.max} mg/dl.`;
      } else {
        parsedValues.chol = cholNum;
      }
    }

    // Validate Max Heart Rate
    const hrStr = formValues.thalach.trim();
    if (hrStr === '') {
      errors.thalach = 'Max heart rate is required.';
    } else {
      const hrNum = Number(hrStr);
      if (isNaN(hrNum) || !Number.isInteger(hrNum)) {
        errors.thalach = 'Max heart rate must be a valid whole number.';
      } else if (hrNum < FEATURE_BOUNDS.thalach.min || hrNum > FEATURE_BOUNDS.thalach.max) {
        errors.thalach = `Max heart rate must be between ${FEATURE_BOUNDS.thalach.min} and ${FEATURE_BOUNDS.thalach.max} bpm.`;
      } else {
        parsedValues.thalach = hrNum;
      }
    }

    // Validate ST Depression (oldpeak)
    const opStr = formValues.oldpeak.trim();
    if (opStr === '') {
      errors.oldpeak = 'ST Depression is required.';
    } else {
      const opNum = parseFloat(opStr);
      if (isNaN(opNum)) {
        errors.oldpeak = 'ST Depression must be a valid numerical value.';
      } else if (opNum < FEATURE_BOUNDS.oldpeak.min || opNum > FEATURE_BOUNDS.oldpeak.max) {
        errors.oldpeak = `ST Depression must be between ${FEATURE_BOUNDS.oldpeak.min} and ${FEATURE_BOUNDS.oldpeak.max} mm.`;
      } else {
        parsedValues.oldpeak = Math.round(opNum * 10) / 10;
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    // Update currentPatient with validated numbers and trigger inference
    setValidationErrors({});
    setIsInputStale(false);
    setCurrentPatient(prev => ({
      ...prev,
      ...parsedValues
    }));
    recomputePrediction();
  };

  const getTierColor = (tier: number) => {
    switch (tier) {
      case 4: return { text: 'text-rose-400', bg: 'bg-rose-950/60', border: 'border-rose-500/50' };
      case 3: return { text: 'text-amber-400', bg: 'bg-amber-950/60', border: 'border-amber-500/50' };
      case 2: return { text: 'text-indigo-400', bg: 'bg-indigo-950/60', border: 'border-indigo-500/50' };
      case 1:
      default: return { text: 'text-emerald-400', bg: 'bg-emerald-950/60', border: 'border-emerald-500/50' };
    }
  };

  const tierStyles = getTierColor(prediction.riskTier);

  return (
    <div className="space-y-6">
      {/* 1. Disease Selection & Presets Header */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              Clinical Disease Prediction Engine
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/40">
              SaMD Decision Support
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Multi-center federated model predicting cardiovascular risk from clinical biomarkers without sharing patient records.
          </p>
        </div>

        {/* Disease Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs text-slate-400 font-mono">Disease Model:</label>
          <select
            value={selectedDisease}
            onChange={e => setSelectedDisease(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white font-mono focus:border-cyan-500 focus:outline-none"
          >
            <option value="cardio">Cardiovascular CAD (UCI 13-Feature Schema)</option>
            <option value="diabetes" disabled>Type 2 Diabetes (Coming in v1.8)</option>
          </select>
        </div>
      </div>

      {/* Patient Selection Tabs (Presets vs 920-Record UCI Dataset Cohort vs Custom Hypothetical) */}
      <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 font-sans">
              <User className="w-4 h-4 text-cyan-400" />
              Patient Cohort Mode:
            </span>
            <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setActiveTab('presets')}
                className={`px-3 py-1 rounded-md text-xs font-mono transition-all flex items-center gap-1.5 ${
                  activeTab === 'presets'
                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Representative Presets (3)</span>
              </button>
              <button
                onClick={() => setActiveTab('uci_cohort')}
                className={`px-3 py-1 rounded-md text-xs font-mono transition-all flex items-center gap-1.5 ${
                  activeTab === 'uci_cohort'
                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5 text-teal-400" />
                <span>UCI Research Cohort (920 Records)</span>
              </button>
              <button
                onClick={handleCreateHypothetical}
                className={`px-3 py-1 rounded-md text-xs font-mono transition-all flex items-center gap-1.5 ${
                  activeTab === 'hypothetical'
                    ? 'bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5 text-indigo-400" />
                <span>Enter Patient Data Manually</span>
              </button>
            </div>
          </div>

          {/* Active Record Source Tag */}
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="text-slate-400">Selected Source:</span>
            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
              currentPatient.sourceType === 'dataset'
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/50'
                : currentPatient.sourceType === 'manual'
                ? 'bg-amber-950/80 text-amber-300 border-amber-700/50'
                : 'bg-cyan-950/80 text-cyan-300 border-cyan-700/50'
            }`}>
              {currentPatient.sourceType === 'dataset'
                ? 'Original UCI Record'
                : currentPatient.sourceType === 'manual'
                ? 'Hypothetical Manual'
                : 'Representative Preset'}
            </span>
          </div>
        </div>

        {/* Tab 1: Representative Research Cases */}
        {activeTab === 'presets' && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400">
              Curated clinical benchmarks representing distinct cardiovascular risk archetypes for standard demonstration:
            </p>
            <div className="flex flex-wrap gap-2.5">
              {PATIENT_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => loadPatientPreset(idx)}
                  className={`px-3 py-2 rounded-xl border text-xs font-mono transition-all text-left flex flex-col gap-0.5 ${
                    currentPatient.id === preset.patient.id
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-500 shadow-md ring-1 ring-cyan-500/30'
                      : 'bg-slate-950 text-slate-400 hover:text-white border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{preset.name.split(' (')[0]}</span>
                    <span className="text-[10px] text-slate-400 font-normal">({preset.patient.id})</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-sans">
                    {preset.patient.age}y {preset.patient.sex === 1 ? 'Male' : 'Female'} • BP: {preset.patient.trestbps} • Chol: {preset.patient.chol}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Full 920-Patient UCI Multi-Center Dataset Explorer */}
        {activeTab === 'uci_cohort' && (
          <div className="space-y-3">
            {/* Filter controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs font-mono">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-400">Center:</span>
                  <select
                    value={selectedInstitution}
                    onChange={e => { setSelectedInstitution(e.target.value); setUciPage(0); }}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-[11px] focus:outline-none focus:border-cyan-500"
                  >
                    <option value="all">All Hospitals ({uciTotalRecords})</option>
                    <option value="cleveland">Cleveland Clinic (303)</option>
                    <option value="hungarian">Hungarian Inst. of Cardiology (294)</option>
                    <option value="va">VA Medical Center Long Beach (200)</option>
                    <option value="switzerland">University Hospital Zurich (123)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">Diagnosis:</span>
                  <select
                    value={selectedDiagnosisFilter}
                    onChange={e => { setSelectedDiagnosisFilter(e.target.value as any); setUciPage(0); }}
                    className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-[11px] focus:outline-none focus:border-cyan-500"
                  >
                    <option value="all">All Diagnoses</option>
                    <option value="cad_positive">CAD Positive (Target=1)</option>
                    <option value="cad_negative">CAD Negative (Target=0)</option>
                  </select>
                </div>
              </div>

              {/* Pagination info & buttons */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">
                  Page {uciPage + 1} of {Math.max(1, Math.ceil(uciTotalRecords / 12))}
                </span>
                <button
                  disabled={uciPage === 0 || isLoadingUci}
                  onClick={() => setUciPage(p => Math.max(0, p - 1))}
                  className="p-1 rounded bg-slate-900 border border-slate-700 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  disabled={(uciPage + 1) * 12 >= uciTotalRecords || isLoadingUci}
                  onClick={() => setUciPage(p => p + 1)}
                  className="p-1 rounded bg-slate-900 border border-slate-700 text-slate-300 disabled:opacity-40 hover:bg-slate-800"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Patients Grid */}
            {isLoadingUci ? (
              <div className="p-8 text-center text-xs text-slate-400 font-mono">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-cyan-400" />
                Loading authentic UCI hospital records...
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {uciPatients.map((item) => {
                  const isSelected = currentPatient.id === item.record_id;
                  return (
                    <button
                      key={item.record_id}
                      onClick={() => handleSelectUciPatient(item)}
                      className={`p-2 rounded-xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'bg-teal-950/80 border-teal-500 shadow-lg ring-1 ring-teal-500/50'
                          : 'bg-slate-950/90 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                        <strong className={isSelected ? 'text-teal-300' : 'text-slate-200'}>
                          #{item.dataset_index}
                        </strong>
                        <span className={`text-[9px] px-1 rounded ${
                          item.actual_target === 1 
                            ? 'bg-rose-950/80 text-rose-300 border border-rose-800/50' 
                            : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/50'
                        }`}>
                          {item.actual_target === 1 ? 'CAD+' : 'CAD-'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono truncate">
                        {item.institution}
                      </div>
                      <div className="text-[9px] text-slate-400 font-sans mt-1 pt-1 border-t border-slate-800/60 flex justify-between">
                        <span>{item.features.age}y {item.features.sex === 1 ? 'M' : 'F'}</span>
                        <span>BP {item.features.trestbps}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Custom / Manual Hypothetical Scenario */}
        {activeTab === 'hypothetical' && (
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
            <div className="flex items-center gap-2 text-indigo-300 font-bold font-mono">
              <Edit3 className="w-4 h-4 text-indigo-400" />
              <span>Interactive Clinical Scenario Builder</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
              You are currently editing a hypothetical patient scenario (<code className="text-indigo-300">{currentPatient.id}</code>). Feel free to modify any biomarker below. All predictions will be evaluated deterministically against the global federated checkpoint without modifying the original research dataset.
            </p>
          </div>
        )}
      </div>

      {/* 2. Main Form & Risk Display Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Patient Health Input Form */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-cyan-400" />
                  Patient Biometric Markers
                </h2>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  currentPatient.sourceType === 'dataset'
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-800/40'
                    : currentPatient.sourceType === 'manual'
                    ? 'bg-amber-950 text-amber-300 border-amber-800/40'
                    : 'bg-cyan-950 text-cyan-300 border-cyan-800/40'
                }`}>
                  {currentPatient.sourceType === 'dataset'
                    ? 'UCI Dataset Record'
                    : currentPatient.sourceType === 'manual'
                    ? 'Hypothetical Scenario'
                    : 'Representative Research Case'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Record: <strong className="text-white">{currentPatient.name}</strong> ({currentPatient.id})
                {currentPatient.institution && (
                  <span className="text-slate-400 ml-2">• Source: {currentPatient.institution}</span>
                )}
                {currentPatient.actualDiagnosis && currentPatient.actualDiagnosis !== 'Unlabeled / Hypothetical' && (
                  <span className={`ml-2 px-1.5 py-0.2 rounded text-[10px] font-mono ${
                    currentPatient.actualDiagnosis.includes('Positive')
                      ? 'bg-rose-950/80 text-rose-300 border border-rose-800/50'
                      : 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/50'
                  }`}>
                    Ground Truth: {currentPatient.actualDiagnosis}
                  </span>
                )}
              </p>
            </div>
            <button
              onClick={handlePredictClick}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-cyan-600 hover:bg-cyan-500 text-white transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Predict Risk</span>
            </button>
          </div>

          {/* Validation Errors Global Banner */}
          {Object.keys(validationErrors).length > 0 && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-rose-200">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>Please correct the biometric marker errors below:</span>
              </div>
              <ul className="list-disc list-inside text-[11px] text-rose-300/90 pl-1">
                {Object.values(validationErrors).map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            {/* Age */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300">Age (Years)</label>
                <span className="text-[10px] text-slate-500 font-mono">18–100</span>
              </div>
              <input
                type="number"
                min={FEATURE_BOUNDS.age.min}
                max={FEATURE_BOUNDS.age.max}
                value={formValues.age}
                onChange={e => handleNumericalChange('age', e.target.value)}
                placeholder="e.g. 55"
                className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none transition-colors ${
                  validationErrors.age 
                    ? 'border-rose-500 focus:border-rose-400' 
                    : 'border-slate-800 focus:border-cyan-500'
                }`}
              />
              {validationErrors.age && (
                <span className="text-[10px] text-rose-400 block mt-0.5">{validationErrors.age}</span>
              )}
            </div>

            {/* Sex */}
            <div>
              <label className="text-slate-300 block mb-1">Biological Sex</label>
              <select
                value={currentPatient.sex}
                onChange={e => handleSelectChange('sex', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={1}>Male</option>
                <option value={0}>Female</option>
              </select>
            </div>

            {/* Chest Pain */}
            <div>
              <label className="text-slate-300 block mb-1">Chest Pain</label>
              <select
                value={currentPatient.cp}
                onChange={e => handleSelectChange('cp', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>Typical Angina</option>
                <option value={1}>Atypical Angina</option>
                <option value={2}>Non-Anginal Pain</option>
                <option value={3}>Asymptomatic</option>
              </select>
            </div>

            {/* Resting BP */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300">Resting BP (mmHg)</label>
                <span className="text-[10px] text-slate-500 font-mono">70–240</span>
              </div>
              <input
                type="number"
                min={FEATURE_BOUNDS.trestbps.min}
                max={FEATURE_BOUNDS.trestbps.max}
                value={formValues.trestbps}
                onChange={e => handleNumericalChange('trestbps', e.target.value)}
                placeholder="e.g. 120"
                className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none transition-colors ${
                  validationErrors.trestbps 
                    ? 'border-rose-500 focus:border-rose-400' 
                    : 'border-slate-800 focus:border-cyan-500'
                }`}
              />
              {validationErrors.trestbps && (
                <span className="text-[10px] text-rose-400 block mt-0.5">{validationErrors.trestbps}</span>
              )}
            </div>

            {/* Cholesterol */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300">Cholesterol (mg/dl)</label>
                <span className="text-[10px] text-slate-500 font-mono">100–600</span>
              </div>
              <input
                type="number"
                min={FEATURE_BOUNDS.chol.min}
                max={FEATURE_BOUNDS.chol.max}
                value={formValues.chol}
                onChange={e => handleNumericalChange('chol', e.target.value)}
                placeholder="e.g. 210"
                className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none transition-colors ${
                  validationErrors.chol 
                    ? 'border-rose-500 focus:border-rose-400' 
                    : 'border-slate-800 focus:border-cyan-500'
                }`}
              />
              {validationErrors.chol && (
                <span className="text-[10px] text-rose-400 block mt-0.5">{validationErrors.chol}</span>
              )}
            </div>

            {/* Fasting Blood Sugar */}
            <div>
              <label className="text-slate-300 block mb-1">Fasting Sugar &gt; 120</label>
              <select
                value={currentPatient.fbs}
                onChange={e => handleSelectChange('fbs', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>No (&le; 120 mg/dl)</option>
                <option value={1}>Yes (&gt; 120 mg/dl)</option>
              </select>
            </div>

            {/* Resting ECG */}
            <div>
              <label className="text-slate-300 block mb-1">Resting ECG</label>
              <select
                value={currentPatient.restecg}
                onChange={e => handleSelectChange('restecg', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>Normal</option>
                <option value={1}>ST-T Wave Abnormality</option>
                <option value={2}>LV Hypertrophy</option>
              </select>
            </div>

            {/* Max HR */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300">Max Heart Rate (bpm)</label>
                <span className="text-[10px] text-slate-500 font-mono">60–220</span>
              </div>
              <input
                type="number"
                min={FEATURE_BOUNDS.thalach.min}
                max={FEATURE_BOUNDS.thalach.max}
                value={formValues.thalach}
                onChange={e => handleNumericalChange('thalach', e.target.value)}
                placeholder="e.g. 150"
                className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none transition-colors ${
                  validationErrors.thalach 
                    ? 'border-rose-500 focus:border-rose-400' 
                    : 'border-slate-800 focus:border-cyan-500'
                }`}
              />
              {validationErrors.thalach && (
                <span className="text-[10px] text-rose-400 block mt-0.5">{validationErrors.thalach}</span>
              )}
            </div>

            {/* Exercise Angina */}
            <div>
              <label className="text-slate-300 block mb-1">Exercise Angina</label>
              <select
                value={currentPatient.exang}
                onChange={e => handleSelectChange('exang', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>No (Absent)</option>
                <option value={1}>Yes (Induced)</option>
              </select>
            </div>

            {/* ST Depression */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-slate-300">ST Depression (oldpeak)</label>
                <span className="text-[10px] text-slate-500 font-mono">0.0–7.0</span>
              </div>
              <input
                type="number"
                step="0.1"
                min={FEATURE_BOUNDS.oldpeak.min}
                max={FEATURE_BOUNDS.oldpeak.max}
                value={formValues.oldpeak}
                onChange={e => handleNumericalChange('oldpeak', e.target.value)}
                placeholder="e.g. 1.2"
                className={`w-full bg-slate-950 border rounded-lg px-2.5 py-1.5 text-white font-mono focus:outline-none transition-colors ${
                  validationErrors.oldpeak 
                    ? 'border-rose-500 focus:border-rose-400' 
                    : 'border-slate-800 focus:border-cyan-500'
                }`}
              />
              {validationErrors.oldpeak && (
                <span className="text-[10px] text-rose-400 block mt-0.5">{validationErrors.oldpeak}</span>
              )}
            </div>

            {/* Slope */}
            <div>
              <label className="text-slate-300 block mb-1">ST Slope</label>
              <select
                value={currentPatient.slope}
                onChange={e => handleSelectChange('slope', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>Upsloping</option>
                <option value={1}>Flat</option>
                <option value={2}>Downsloping</option>
              </select>
            </div>

            {/* Fluro Major Vessels */}
            <div>
              <label className="text-slate-300 block mb-1">Fluro Vessels (ca)</label>
              <select
                value={currentPatient.ca}
                onChange={e => handleSelectChange('ca', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={0}>0 Vessels</option>
                <option value={1}>1 Vessel</option>
                <option value={2}>2 Vessels</option>
                <option value={3}>3 Vessels</option>
              </select>
            </div>

            {/* Thallium Stress Test */}
            <div>
              <label className="text-slate-300 block mb-1">Thallium Perfusion (thal)</label>
              <select
                value={currentPatient.thal}
                onChange={e => handleSelectChange('thal', parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white font-mono focus:border-cyan-500 focus:outline-none"
              >
                <option value={1}>1: Normal</option>
                <option value={2}>2: Fixed Defect</option>
                <option value={3}>3: Reversible Defect</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right: Risk Result Card & Donut */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`p-6 rounded-2xl border shadow-xl ${tierStyles.bg} ${tierStyles.border}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-mono uppercase text-slate-300 flex items-center gap-1.5 font-bold">
                <Heart className={`w-4 h-4 ${tierStyles.text}`} />
                CAD Risk Stratification
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-cyan-800/40">
                {prediction.modelVersion || `FedAvg R${prediction.federatedRound}`}
              </span>
            </div>

            {/* Radial score */}
            <div className="flex flex-col items-center justify-center my-6">
              {isInputStale && (
                <div className="mb-2 px-2.5 py-1 rounded bg-amber-950/80 border border-amber-600/50 text-[10px] font-mono text-amber-300 flex items-center gap-1.5 animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Inputs Modified — Click "Predict Risk" to update score</span>
                </div>
              )}
              <div className="text-5xl font-black font-mono tracking-tight text-white mb-1">
                {prediction.percentage}%
              </div>
              <span className="text-xs text-cyan-300 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <span>Estimated Model Risk Score {isInputStale ? '(Prior Assessment)' : ''}</span>
              </span>
              <span className="text-[10px] text-slate-400 font-sans mt-0.5 text-center">
                Estimated class probability computed in deterministic evaluation mode. Not a clinically calibrated real-world diagnosis.
              </span>

              {/* Monte Carlo Uncertainty Box */}
              <div className="mt-4 p-3 rounded-xl bg-slate-950/90 border border-slate-800/80 w-full text-center space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-slate-300">
                  <Activity className="w-3.5 h-3.5 text-teal-400" />
                  <span>Estimated Uncertainty Interval:</span>
                  <strong className="text-white">[{prediction.confidenceInterval[0]}%, {prediction.confidenceInterval[1]}%]</strong>
                  
                  {/* Tooltip trigger */}
                  <div className="group relative inline-block">
                    <Info className="w-3.5 h-3.5 text-slate-400 hover:text-cyan-300 cursor-pointer ml-0.5" />
                    <div className="invisible group-hover:visible absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 bg-slate-900 border border-slate-700 rounded-lg text-[10px] text-slate-300 font-sans shadow-2xl text-left leading-relaxed pointer-events-none">
                      <strong className="text-cyan-300 block mb-1">Monte Carlo Dropout Uncertainty:</strong>
                      This interval is an experimental epistemic uncertainty estimate computed over 100 stochastic forward passes with dropout active ($p=0.25$). It quantifies model parameter sensitivity, NOT a clinically calibrated frequentist confidence interval.
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 font-sans">
                  Monte Carlo Dropout (100 forward passes) • {
                    (prediction.confidenceInterval[1] - prediction.confidenceInterval[0]) > 40
                      ? 'Uncertainty Level: High (Wide predictive dispersion)'
                      : (prediction.confidenceInterval[1] - prediction.confidenceInterval[0]) > 20
                      ? 'Uncertainty Level: Moderate'
                      : 'Uncertainty Level: Low'
                  }
                </div>
              </div>
            </div>

            {/* Tier Badge */}
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-center mb-3">
              <div className={`text-xs font-bold font-mono ${tierStyles.text}`}>
                {prediction.riskTierLabel}
              </div>
              <div className="text-[10px] text-slate-400 font-sans mt-0.5">
                Statistical categorization only. Professional physician review required.
              </div>
            </div>

            <div className="text-[11px] font-mono text-slate-400 flex justify-between border-t border-slate-800 pt-2">
              <span>Model Hash:</span>
              <span className="text-cyan-400 truncate max-w-[150px]">{prediction.modelHash}</span>
            </div>
          </div>

          {/* Mandatory Medical Disclaimer */}
          <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-600/40 text-amber-200 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">
              <strong className="block text-amber-300">Academic Prototype Notice:</strong>
              This application is an academic research software prototype designed to evaluate federated machine learning and model explainability. It is not an FDA-cleared medical device, does not provide autonomous clinical diagnoses, and does not prescribe medical treatments.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

