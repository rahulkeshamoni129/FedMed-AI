const rawApiBase = (import.meta.env.VITE_API_BASE_URL as string) || 'https://fedmed-ai-backend-production.up.railway.app';
// Strip any trailing slash so template strings `${API_BASE}/api/...` never produce a double-slash `//api/...` (which causes FastAPI 404)
const API_BASE = rawApiBase.replace(/\/+$/, '');

export interface HospitalSpecificViewResponse {
  hospital_id: string;
  hospital_name: string;
  specialty: string;
  status: string;
  training_samples: number;
  disease_positive_ratio: number;
  fedavg_aggregation_weight: number;
  aggregation_weight_pct: number;
  current_round: number;
  local_training_loss: number;
  local_roc_auc: number;
  local_gradient_norm: number;
  local_state_hash: string;
  global_state_hash: string;
  differential_privacy: {
    dp_enabled: boolean;
    noise_multiplier: number;
    clipping_norm: number;
    epsilon: number;
    delta: number;
  };
  history: Array<{
    round: number;
    local_loss: number;
    global_round: number;
    timestamp: string;
  }>;
}

export async function fetchHospitalView(hospitalId: string): Promise<HospitalSpecificViewResponse> {
  const res = await fetch(`${API_BASE}/api/v1/federation/hospital/${hospitalId}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch hospital view for ${hospitalId}: ${res.status}`);
  }
  const body = await res.json();
  return body.data;
}

export async function fetchFederationHealth(): Promise<BackendHealthResponse> {
  const res = await fetch(`${API_BASE}/api/v1/health`);
  if (!res.ok) {
    throw new Error(`Failed to fetch backend health: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function fetchFederationStatus(): Promise<BackendFederationStatusResponse> {
  const res = await fetch(`${API_BASE}/api/v1/federation/status`);
  if (!res.ok) {
    throw new Error(`Failed to fetch federation status: ${res.status} ${res.statusText}`);
  }
  return res.json();
}


export interface BackendHealthResponse {
  status: string;
  code: number;
  flower_version: string;
  grpc_port: number;
  tls_cipher: string;
  active_nodes: number;
  total_nodes: number;
  global_round: number;
  global_loss: number;
  global_roc_auc: number;
  differential_privacy: {
    enabled: boolean;
    epsilon: number;
    delta: number;
  };
}

export interface BackendFederationStatusResponse {
  current_round: number;
  max_rounds: number;
  global_loss: number;
  global_roc_auc: number;
  global_f1: number;
  weight_divergence: number;
  differential_privacy_enabled: boolean;
  dp_epsilon: number;
  dp_delta: number;
  nodes: Array<{
    id: string;
    name: string;
    type: string;
    status: string;
    latencyMs: number;
    recordsCount: number;
    diseaseRatio?: number;
    localEpochs?: number;
    color?: string;
  }>;
  convergence_history: Array<{
    round: number;
    globalLoss: number;
    globalAuc: number;
    globalF1: number;
    hospitalALoss: number;
    hospitalBLoss: number;
    hospitalCLoss: number;
    weightDivergence: number;
    payloadKB: number;
    timestamp: string;
  }>;
}

export interface SimulateRoundResponse {
  status: string;
  round: number;
  global_loss: number;
  global_auc: number;
  global_f1?: number;
  state_hash: string;
  divergence: number;
  checkpoint?: string;
}

export async function executeBackendSimulateRound(): Promise<SimulateRoundResponse> {
  const res = await fetch(`${API_BASE}/api/v1/federation/simulate-round`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    throw new Error(`Simulation failed: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function resetBackendFederation(): Promise<{ status: string; round: number }> {
  const res = await fetch(`${API_BASE}/api/v1/federation/reset`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  if (!res.ok) {
    throw new Error(`Reset failed: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function toggleBackendNode(nodeId: string): Promise<{ node_id: string; status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/federation/toggle-node`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ node_id: nodeId }),
  });
  if (!res.ok) {
    throw new Error(`Toggle node failed: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export interface BenchmarkComparisonModel {
  name: string;
  category: 'isolated' | 'centralized' | 'federated';
  rocAuc: number;
  precision: number;
  recall: number;
  f1Score: number;
  accuracy?: number;
  brierScore: number;
  privacyPreserving: boolean;
  hipaaCompliant: boolean;
  description: string;
  modelVersion?: string;
  trainingRound?: number;
  lastEvaluated?: string;
  isStale?: boolean;
  evaluationStatus?: string;
  confusionMatrix?: {
    TN: number;
    FP: number;
    FN: number;
    TP: number;
  };
}

export interface EvaluationHistoryEntry {
  round: number;
  modelVersion: string;
  modelHash: string;
  accuracy: number;
  rocAuc: number;
  precision: number;
  recall: number;
  f1Score: number;
  brierScore: number;
  timestamp: string;
  isStale?: boolean;
  status: string;
}

export interface ResearchBenchmarksResponse {
  evaluationDataset: string;
  totalHoldoutRecords: number;
  models: BenchmarkComparisonModel[];
  currentRound?: number;
  lastEvaluationTimestamp?: string;
  evaluationError?: string | null;
  evaluationHistory?: EvaluationHistoryEntry[];
  fairnessDisparity: {
    isolatedDisparityGap: number;
    federatedDisparityGap: number;
    improvement: string;
  };
  systemThroughput: {
    trainingTimeSeconds: number;
    predictionLatencyMs: number;
    modelStateHash: string;
  };
}

export interface ShapFeatureAttribution {
  feature: string;
  label: string;
  raw_value?: any;
  shapValue: number;
  direction: 'risk' | 'protective';
  clinicalMeaning?: string;
}

export async function fetchResearchBenchmarks(): Promise<ResearchBenchmarksResponse> {
  const res = await fetch(`${API_BASE}/api/v1/benchmarks`);
  if (!res.ok) {
    throw new Error(`Failed to fetch benchmarks: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export interface PatientExplanationResponse {
  patient_id: string;
  base_value: number;
  patient_prediction: number;
  patient_percentage: number;
  shap_waterfall: ShapFeatureAttribution[];
  shap_sum: number;
  method: string;
}

export interface GlobalFeatureImportanceResponse {
  features_analyzed: number;
  global_importance: Array<{
    feature: string;
    label: string;
    mean_abs_shap: number;
  }>;
  method: string;
}

export interface CounterfactualRecourseResponse {
  already_below_threshold: boolean;
  baseline_probability: number;
  counterfactual_probability: number;
  target_probability: number;
  risk_drop_percentage: number;
  actionable_interventions: string[];
  target_features?: Record<string, any>;
  disclaimer: string;
}

export async function fetchPatientExplanation(patientId: string, features: Record<string, any>): Promise<PatientExplanationResponse> {
  const res = await fetch(`${API_BASE}/api/v1/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patient_id: patientId, features }),
  });
  if (!res.ok) {
    throw new Error(`Explanation fetch failed: ${res.status}`);
  }
  const body = await res.json();
  return body.data;
}

export async function fetchGlobalFeatureImportance(): Promise<GlobalFeatureImportanceResponse> {
  const res = await fetch(`${API_BASE}/api/v1/explain/global`);
  if (!res.ok) {
    throw new Error(`Global importance fetch failed: ${res.status}`);
  }
  const body = await res.json();
  return body.data;
}

export interface PrivacyAuditReportResponse {
  timestamp: string;
  dataset: string;
  audit_standard: string;
  formal_accounting: {
    differential_privacy: boolean;
    epsilon: number;
    delta: number;
    noise_multiplier: number;
    clipping_norm: number;
    subsampling_ratio_q: number;
    steps_per_round: number;
    total_sgd_steps: number;
    round_expenditures: Array<{
      round: number;
      cumulative_steps: number;
      cumulative_epsilon: number;
    }>;
    mechanism: string;
    privacy_guarantee_level: string;
  };
  privacy_utility_tradeoff: Array<{
    noise_multiplier: number;
    clipping_norm: number;
    accuracy: number;
    roc_auc: number;
    f1_score: number;
    epsilon: any;
    delta: number;
    formal_guarantee: string;
    configuration_label: string;
  }>;
  attack_evaluations: {
    membership_inference: {
      unprotected: {
        attack_type: string;
        attacker_accuracy: number;
        attacker_auc: number;
        random_baseline: number;
        vulnerability_tier: string;
      };
      protected: {
        attack_type: string;
        attacker_accuracy: number;
        attacker_auc: number;
        random_baseline: number;
        vulnerability_tier: string;
      };
      risk_mitigation: string;
    };
    gradient_inversion: {
      unprotected: {
        attack_type: string;
        reconstruction_mse: number;
        reconstruction_status: string;
        defense_active: boolean;
      };
      protected: {
        attack_type: string;
        reconstruction_mse: number;
        reconstruction_status: string;
        defense_active: boolean;
      };
      risk_mitigation: string;
    };
  };
}

export async function fetchPrivacyAuditReport(): Promise<PrivacyAuditReportResponse> {
  const res = await fetch(`${API_BASE}/api/v1/privacy/audit`);
  if (!res.ok) {
    throw new Error(`Privacy audit fetch failed: ${res.status}`);
  }
  return res.json();
}

export async function fetchCounterfactualRecourse(patientId: string, features: Record<string, any>, targetProb: number = 0.48): Promise<CounterfactualRecourseResponse> {
  const res = await fetch(`${API_BASE}/api/v1/counterfactual`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ patient_id: patientId, features, target_probability: targetProb }),
  });
  if (!res.ok) {
    throw new Error(`Counterfactual fetch failed: ${res.status}`);
  }
  const body = await res.json();
  return body.data;
}

export interface AuditTrailEvent {
  id: number;
  event_type: string;
  entity_id: string | null;
  model_version: string | null;
  state_hash: string | null;
  details: Record<string, any>;
  timestamp: string;
  prev_event_hash?: string | null;
  event_hash?: string | null;
}

export interface AuditIntegrityStatus {
  is_valid: boolean;
  status: 'Verified' | 'Verification Failed' | 'Not Verified';
  total_events: number;
  broken_event_id: number | null;
  broken_reason: string | null;
  latest_event_hash: string | null;
  message?: string;
}

export interface AuditTrailResponse {
  status: string;
  total_events: number;
  integrity?: AuditIntegrityStatus;
  events: AuditTrailEvent[];
}

export async function fetchAuditTrail(limit: number = 50): Promise<AuditTrailResponse> {
  const res = await fetch(`${API_BASE}/api/v1/audit/trail?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch audit trail: ${res.status}`);
  }
  return res.json();
}

export async function logReportExport(patientId: string, features: Record<string, any>): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/v1/report/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patient_id: patientId, features }),
    });
  } catch (e) {
    console.warn('Failed to log report export to backend:', e);
  }
}

export interface BackendPredictionData {
  patient_id: string;
  probability: number;
  percentage: number;
  risk_tier: 1 | 2 | 3 | 4;
  risk_tier_label: string;
  confidence_interval: [number, number];
  shap_waterfall: Array<{
    feature: string;
    label: string;
    raw_value: any;
    shapValue: number;
    direction: 'risk' | 'protective';
  }>;
  base_value: number;
  output_value: number;
  model_version: string;
  federated_round: number;
  model_hash: string;
  latency_ms: number;
  privacy_guarantee: {
    differential_privacy: boolean;
    epsilon: number;
    delta: number;
  };
}

export async function fetchBackendPrediction(patientId: string, features: Record<string, any>): Promise<BackendPredictionData> {
  const res = await fetch(`${API_BASE}/api/v1/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patient_id: patientId,
      features: features,
    }),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch prediction: ${res.status}`);
  }
  const body = await res.json();
  return body.data;
}

export interface DatasetMetadataResponse {
  dataset_name: string;
  source: string;
  license: string;
  disclaimer: string;
  splits: {
    total_records: number;
    training_subset: number;
    held_out_test_subset: number;
    features_count: number;
    target_variable: string;
    random_seed: number;
  };
  partitions: {
    live_simulation_silos: Record<string, {
      name: string;
      records: number;
      disease_prevalence_pct: number;
      partition_strategy: string;
    }>;
    empirical_benchmark_silos: {
      hospital_a_train: number;
      hospital_b_train: number;
      hospital_c_train: number;
      total_train: number;
      held_out_test: number;
      note: string;
    };
  };
  raw_institutional_sources: Record<string, number>;
}

export async function fetchDatasetMetadata(): Promise<DatasetMetadataResponse> {
  const res = await fetch(`${API_BASE}/api/v1/metadata/dataset`);
  if (!res.ok) {
    throw new Error(`Failed to fetch dataset metadata: ${res.status}`);
  }
  return res.json();
}

export interface UCICohortPatientItem {
  record_id: string;
  dataset_index: number;
  institution: string;
  actual_target: number;
  actual_diagnosis: string;
  features: {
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
  };
}

export interface UCICohortListResponse {
  status: string;
  code: number;
  total_records: number;
  limit: number;
  offset: number;
  institution_counts: Record<string, number>;
  patients: UCICohortPatientItem[];
}

export async function fetchUCICohortPatients(
  institution?: string,
  target?: number,
  limit: number = 30,
  offset: number = 0
): Promise<UCICohortListResponse> {
  const params = new URLSearchParams();
  if (institution && institution !== 'all') params.append('institution', institution);
  if (target !== undefined && target !== null) params.append('target', String(target));
  params.append('limit', String(limit));
  params.append('offset', String(offset));

  const res = await fetch(`${API_BASE}/api/v1/patients/uci-cohort?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch UCI cohort patients: ${res.status}`);
  }
  return res.json();
}






