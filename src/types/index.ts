export type PersonaType = 
  | 'central_server' 
  | 'hospital_a' 
  | 'hospital_b' 
  | 'hospital_c' 
  | 'clinician';

// Clean 6 Main App Pages + Developer Tools Secondary View
export type AppPage = 
  | 'dashboard'
  | 'federated-learning'
  | 'prediction'
  | 'explainability'
  | 'evaluation'
  | 'privacy-reports'
  | 'developer-tools';

// Retain compatibility alias for modules
export type ModuleTab = AppPage | 'home' | 'orchestrator' | 'federation' | 'decision_support' | 'shap_xai' | 'benchmark' | 'privacy_defense' | 'physician_report' | 'logs_api' | 'not-found';

export interface FLNode {
  id: string;
  name: string;
  type: 'server' | 'client';
  specialty: string;
  location: string;
  recordsCount: number;
  highRiskRatio: number;
  status: 'online' | 'transmitting' | 'offline' | 'aggregating';
  latencyMs: number;
  localEpochs: number;
  privacyEpsilon: number;
  gradientNorm: number;
  lastDeltaKB: number;
  color: string;
  cohortDescription: string;
  dataQuality: {
    missingValuePct: number;
    imputationMethod: string;
    scalingMethod: string;
    leakageAudited: boolean;
  };
}

export interface ConvergenceRound {
  round: number;
  globalLoss: number;
  globalAuc: number;
  globalF1: number;
  heldOutAccuracy?: number;
  hospitalALoss: number;
  hospitalBLoss: number;
  hospitalCLoss: number;
  weightDivergence: number;
  payloadKB: number;
  timestamp: string;
}

export interface PatientRecord {
  id: string;
  name: string;
  age: number;
  sex: 0 | 1;
  cp: number;
  trestbps: number;
  chol: number;
  fbs: 0 | 1;
  restecg: number;
  thalach: number;
  exang: 0 | 1;
  oldpeak: number;
  slope: number;
  ca: number;
  thal: number;
  notes?: string;
  sourceType?: 'preset' | 'dataset' | 'manual';
  institution?: string;
  actualDiagnosis?: 'CAD Positive (Target=1)' | 'CAD Negative (Target=0)' | 'Unlabeled / Hypothetical';
}

export interface ShapValue {
  feature: string;
  label: string;
  value: string | number;
  shapValue: number;
  direction: 'risk' | 'protective';
  clinicalMeaning: string;
}

export interface PredictionResult {
  probability: number;
  percentage: number;
  riskTier: 1 | 2 | 3 | 4;
  riskTierLabel: string;
  confidenceInterval: [number, number];
  shapWaterfall: ShapValue[];
  baseValue: number;
  outputValue: number;
  modelVersion: string;
  federatedRound: number;
  modelHash: string;
  inferenceTimestamp: string;
}

export interface BenchmarkModelMetric {
  name: string;
  category: 'isolated' | 'federated' | 'centralized';
  rocAuc: number;
  precision: number;
  recall: number;
  f1Score: number;
  brierScore: number;
  privacyPreserving: boolean;
  hipaaCompliant: boolean;
  description: string;
}

export interface SubgroupFairness {
  subgroup: string;
  cohort: string;
  localAuc: number;
  centralizedAuc: number;
  federatedAuc: number;
  disparityGap: number;
  fairnessStatus: 'PASSED' | 'WARNING' | 'ALERT';
}

export interface SystemLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'SECURITY' | 'FLWR';
  source: 'FedAvg-Server' | 'Flower-Server' | 'Hospital_A' | 'Hospital_B' | 'Hospital_C' | 'Inference-API';
  message: string;
  metadata?: Record<string, any>;
}
