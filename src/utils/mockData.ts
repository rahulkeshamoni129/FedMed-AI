import { FLNode, ConvergenceRound, PatientRecord, BenchmarkModelMetric, SubgroupFairness, SystemLogEntry } from '../types';

export const INITIAL_NODES: FLNode[] = [
  {
    id: 'server',
    name: 'Central Federated Aggregator (FedAvg)',
    type: 'server',
    specialty: 'Federated Orchestration Engine',
    location: 'Central Simulated Enclave (Academic Prototype)',
    recordsCount: 920, // total federated
    highRiskRatio: 0.55,
    status: 'online',
    latencyMs: 14,
    localEpochs: 0,
    privacyEpsilon: 1.42,
    gradientNorm: 0.042,
    lastDeltaKB: 142.6,
    color: '#06b6d4',
    cohortDescription: 'Global aggregation hub applying secure FedAvg parameter synchronization and differential privacy clipping.',
    dataQuality: {
      missingValuePct: 0.0,
      imputationMethod: 'Central Validation Partition (No training overlap)',
      scalingMethod: 'Quantile Robust Scaler',
      leakageAudited: true,
    }
  },
  {
    id: 'hospital_a',
    name: 'Hospital A (Urban Cardiology Institute)',
    type: 'client',
    specialty: 'Tertiary Cardiovascular Care',
    location: 'Boston, MA — Metro Medical Center',
    recordsCount: 437,
    highRiskRatio: 0.28,
    status: 'online',
    latencyMs: 38,
    localEpochs: 5,
    privacyEpsilon: 1.20,
    gradientNorm: 0.068,
    lastDeltaKB: 144.2,
    color: '#0d9488',
    cohortDescription: 'Elderly cohort with high prevalence of severe coronary artery disease, prior bypass history, and calcified lesions.',
    dataQuality: {
      missingValuePct: 1.2,
      imputationMethod: 'KNN Multi-imputation (Local enclave)',
      scalingMethod: 'Standard Z-Score (Zero egress)',
      leakageAudited: true,
    }
  },
  {
    id: 'hospital_b',
    name: 'Hospital B (Metro Health General & University)',
    type: 'client',
    specialty: 'Academic Health System',
    location: 'Chicago, IL — Level-1 Trauma Hospital',
    recordsCount: 384,
    highRiskRatio: 0.97,
    status: 'online',
    latencyMs: 52,
    localEpochs: 5,
    privacyEpsilon: 1.25,
    gradientNorm: 0.051,
    lastDeltaKB: 139.8,
    color: '#6366f1',
    cohortDescription: 'Balanced urban adult cohort with diverse demographic distribution, outpatient stress testing, and metabolic screens.',
    dataQuality: {
      missingValuePct: 2.8,
      imputationMethod: 'Iterative MICE Imputation',
      scalingMethod: 'Robust Median/IQR Scaler',
      leakageAudited: true,
    }
  },
  {
    id: 'hospital_c',
    name: 'Hospital C (Rural Community Health Alliance)',
    type: 'client',
    specialty: 'Primary & Rural Community Medicine',
    location: 'Appalachian Region, WV — Rural Outpatient Clinics',
    recordsCount: 99,
    highRiskRatio: 0.11,
    status: 'online',
    latencyMs: 112,
    localEpochs: 4,
    privacyEpsilon: 1.15,
    gradientNorm: 0.083,
    lastDeltaKB: 141.5,
    color: '#f59e0b',
    cohortDescription: 'Younger rural cohort, high incidence of smoking and metabolic syndrome, but limited access to advanced fluoroscopy suites.',
    dataQuality: {
      missingValuePct: 6.4,
      imputationMethod: 'Domain-guided Median Imputation (Local)',
      scalingMethod: 'MinMax Scaler [0, 1]',
      leakageAudited: true,
    }
  }
];

export const INITIAL_CONVERGENCE_ROUNDS: ConvergenceRound[] = [
  { round: 1, globalLoss: 0.692, globalAuc: 0.641, globalF1: 0.582, hospitalALoss: 0.710, hospitalBLoss: 0.685, hospitalCLoss: 0.740, weightDivergence: 0.284, payloadKB: 138.2, timestamp: '11:42:10' },
  { round: 2, globalLoss: 0.584, globalAuc: 0.712, globalF1: 0.688, hospitalALoss: 0.598, hospitalBLoss: 0.572, hospitalCLoss: 0.635, weightDivergence: 0.231, payloadKB: 140.1, timestamp: '11:44:22' },
  { round: 3, globalLoss: 0.512, globalAuc: 0.768, globalF1: 0.742, hospitalALoss: 0.521, hospitalBLoss: 0.498, hospitalCLoss: 0.554, weightDivergence: 0.187, payloadKB: 141.8, timestamp: '11:46:35' },
  { round: 4, globalLoss: 0.463, globalAuc: 0.804, globalF1: 0.783, hospitalALoss: 0.472, hospitalBLoss: 0.449, hospitalCLoss: 0.495, weightDivergence: 0.152, payloadKB: 142.4, timestamp: '11:48:50' },
  { round: 5, globalLoss: 0.419, globalAuc: 0.835, globalF1: 0.812, hospitalALoss: 0.428, hospitalBLoss: 0.407, hospitalCLoss: 0.452, weightDivergence: 0.124, payloadKB: 142.0, timestamp: '11:51:04' },
  { round: 6, globalLoss: 0.388, globalAuc: 0.852, globalF1: 0.828, hospitalALoss: 0.395, hospitalBLoss: 0.378, hospitalCLoss: 0.421, weightDivergence: 0.103, payloadKB: 143.1, timestamp: '11:53:18' },
  { round: 7, globalLoss: 0.361, globalAuc: 0.866, globalF1: 0.839, hospitalALoss: 0.370, hospitalBLoss: 0.352, hospitalCLoss: 0.394, weightDivergence: 0.088, payloadKB: 142.5, timestamp: '11:55:31' },
  { round: 8, globalLoss: 0.342, globalAuc: 0.878, globalF1: 0.849, hospitalALoss: 0.351, hospitalBLoss: 0.334, hospitalCLoss: 0.372, weightDivergence: 0.076, payloadKB: 142.6, timestamp: '11:57:45' }
];

export const PATIENT_PRESETS: { name: string; patient: PatientRecord }[] = [
  {
    name: 'Load Patient #104 (Elderly Diabetic - Severe Angina)',
    patient: {
      id: 'PT-104-BOS',
      name: 'Arthur Pendelton',
      age: 67,
      sex: 1, // Male
      cp: 0, // Typical Angina
      trestbps: 160,
      chol: 286,
      fbs: 1, // High fasting blood sugar (>120)
      restecg: 2, // Left ventricular hypertrophy
      thalach: 108, // Low peak heart rate
      exang: 1, // Exercise induced angina
      oldpeak: 2.8, // Marked ST depression
      slope: 1, // Flat slope
      ca: 2, // 2 major vessels stenosed
      thal: 3, // Reversible defect
      notes: 'Patient exhibits classic severe angina provoked by mild exertion. History of Type-2 diabetes and poorly controlled hypertension.',
      sourceType: 'preset',
      institution: 'Boston Metro Medical Enclave',
      actualDiagnosis: 'CAD Positive (Target=1)'
    }
  },
  {
    name: 'Load Patient #218 (Middle-aged - Borderline Ischemia)',
    patient: {
      id: 'PT-218-CHI',
      name: 'Elena Rostova',
      age: 54,
      sex: 0, // Female
      cp: 1, // Atypical Angina
      trestbps: 134,
      chol: 238,
      fbs: 0,
      restecg: 1, // ST-T wave abnormality
      thalach: 146,
      exang: 0,
      oldpeak: 1.2,
      slope: 1,
      ca: 1,
      thal: 2, // Fixed defect
      notes: 'Occasional exertional tightness. Borderline dyslipidemia. Family history of premature coronary artery disease.',
      sourceType: 'preset',
      institution: 'Chicago Regional Hospital',
      actualDiagnosis: 'CAD Negative (Target=0)'
    }
  },
  {
    name: 'Load Patient #305 (Young Athlete - Normal Baseline)',
    patient: {
      id: 'PT-305-RUR',
      name: 'Marcus Vance',
      age: 32,
      sex: 1, // Male
      cp: 3, // Asymptomatic
      trestbps: 118,
      chol: 172,
      fbs: 0,
      restecg: 0, // Normal
      thalach: 182, // Robust max heart rate
      exang: 0,
      oldpeak: 0.0,
      slope: 0, // Upsloping
      ca: 0,
      thal: 1, // Normal
      notes: 'Screening for competitive athletics. Outstanding metabolic fitness, normal resting and stress ECG parameters.',
      sourceType: 'preset',
      institution: 'Rural Health Cardiovascular Network',
      actualDiagnosis: 'CAD Negative (Target=0)'
    }
  }
];

export const BENCHMARK_MODELS: BenchmarkModelMetric[] = [
  {
    name: 'Hospital A Local Model (Cardiology)',
    category: 'isolated',
    rocAuc: 0.812,
    precision: 0.794,
    recall: 0.781,
    f1Score: 0.787,
    brierScore: 0.168,
    privacyPreserving: true,
    hipaaCompliant: true,
    description: 'Overfits on severe elderly cases; performs poorly when evaluating general or asymptomatic patients (Domain shift).'
  },
  {
    name: 'Hospital B Local Model (Metro Health)',
    category: 'isolated',
    rocAuc: 0.796,
    precision: 0.771,
    recall: 0.762,
    f1Score: 0.766,
    brierScore: 0.179,
    privacyPreserving: true,
    hipaaCompliant: true,
    description: 'Moderate general performance, but suffers from insufficient sample size (n=320) for edge-case diagnostics.'
  },
  {
    name: 'Hospital C Local Model (Rural Clinic)',
    category: 'isolated',
    rocAuc: 0.742,
    precision: 0.718,
    recall: 0.695,
    f1Score: 0.706,
    brierScore: 0.204,
    privacyPreserving: true,
    hipaaCompliant: true,
    description: 'Severely data-starved (n=280); lacks angiographic feature depth and shows high variance on complex presentations.'
  },
  {
    name: 'Centralized Pooled Benchmark (Violates Data-Locality Architecture)',
    category: 'centralized',
    rocAuc: 0.891,
    precision: 0.865,
    recall: 0.858,
    f1Score: 0.861,
    brierScore: 0.119,
    privacyPreserving: false,
    hipaaCompliant: false,
    description: 'Theoretical upper bound achieved by copying all raw protected health records into a central repository. Violates hospital privacy boundaries and data governance.'
  },
  {
    name: 'FedMed AI (PyTorch FedAvg + Differential Privacy)',
    category: 'federated',
    rocAuc: 0.878,
    precision: 0.852,
    recall: 0.846,
    f1Score: 0.849,
    brierScore: 0.126,
    privacyPreserving: true,
    hipaaCompliant: true,
    description: 'Captures 98.5% of centralized performance while maintaining complete data isolation, DP noise guarantees, and zero PHI egress.'
  }
];

export const SUBGROUP_FAIRNESS_DATA: SubgroupFairness[] = [
  { subgroup: 'Age < 50', cohort: 'Younger Adults', localAuc: 0.738, centralizedAuc: 0.872, federatedAuc: 0.865, disparityGap: 0.007, fairnessStatus: 'PASSED' },
  { subgroup: 'Age ≥ 50', cohort: 'Elderly / Geriatric', localAuc: 0.795, centralizedAuc: 0.895, federatedAuc: 0.884, disparityGap: 0.011, fairnessStatus: 'PASSED' },
  { subgroup: 'Sex: Female', cohort: 'Female Cohort (Historical Underepresentation)', localAuc: 0.729, centralizedAuc: 0.861, federatedAuc: 0.858, disparityGap: 0.003, fairnessStatus: 'PASSED' },
  { subgroup: 'Sex: Male', cohort: 'Male Cohort', localAuc: 0.814, centralizedAuc: 0.899, federatedAuc: 0.887, disparityGap: 0.012, fairnessStatus: 'PASSED' },
  { subgroup: 'Rural Setting', cohort: 'Hospital C Geographic Catchment', localAuc: 0.742, centralizedAuc: 0.874, federatedAuc: 0.868, disparityGap: 0.006, fairnessStatus: 'PASSED' }
];

export const INITIAL_SYSTEM_LOGS: SystemLogEntry[] = [
  {
    id: 'log-1',
    timestamp: '11:57:45.102',
    level: 'FLWR',
    source: 'Flower-Server',
    message: 'Global Round 8: FedAvg aggregation of 3 model deltas completed. Updated global parameter hash: 0x9f4a...e12',
    metadata: { round: 8, clients: 3, loss: 0.342 }
  },
  {
    id: 'log-2',
    timestamp: '11:57:42.840',
    level: 'SECURITY',
    source: 'Hospital_A',
    message: 'Client_A sent encrypted weights payload (144.2 KB). SHA-256 validation hash verified. TLS 1.3 channel.',
    metadata: { size: '144.2 KB', cipher: 'TLS_AES_256_GCM_SHA384' }
  },
  {
    id: 'log-3',
    timestamp: '11:57:41.310',
    level: 'SECURITY',
    source: 'Hospital_B',
    message: 'Client_B Renyi DP clipping applied (C=1.0, sigma=0.85). Effective local epsilon: 1.25. Zero record leakage.',
    metadata: { epsilon: 1.25, delta: '1e-5' }
  },
  {
    id: 'log-4',
    timestamp: '11:57:39.920',
    level: 'FLWR',
    source: 'Hospital_C',
    message: 'Client_C finished 4 local epochs over 280 private records. Gradient norm: 0.083.',
    metadata: { epochs: 4, norm: 0.083 }
  },
  {
    id: 'log-5',
    timestamp: '11:56:15.004',
    level: 'INFO',
    source: 'Inference-API',
    message: 'Inference request served for Patient PT-104-BOS. Real-time SHAP explanation generated in 24ms.',
    metadata: { latency_ms: 24, status: 200 }
  },
  {
    id: 'log-6',
    timestamp: '11:55:00.120',
    level: 'SECURITY',
    source: 'Flower-Server',
    message: 'Automated Gradient Inversion Attack test simulated against Client_A update. Reconstruction MSE > 0.89 (PASSED).',
    metadata: { defense: 'Differential Privacy', status: 'Passed' }
  }
];

export const GLOBAL_SHAP_RANKINGS = [
  { feature: 'oldpeak', label: 'ST Depression (oldpeak)', importance: 0.28, description: 'Marker of ischemic myocardial strain' },
  { feature: 'ca', label: 'Fluoroscopy Vessels (ca)', importance: 0.25, description: 'Direct visual confirmation of coronary stenosis' },
  { feature: 'cp', label: 'Chest Pain Type (cp)', importance: 0.21, description: 'Substernal symptomatic presentation' },
  { feature: 'thal', label: 'Thalassemia / Perfusion Defect', importance: 0.19, description: 'Nuclear stress perfusion viability' },
  { feature: 'thalach', label: 'Max Heart Rate (thalach)', importance: 0.17, description: 'Functional exercise chronotropic capacity' },
  { feature: 'exang', label: 'Exercise Induced Angina', importance: 0.15, description: 'Workload-induced coronary hypoperfusion' },
  { feature: 'age', label: 'Patient Age', importance: 0.12, description: 'Cumulative vascular aging and stiffness' },
  { feature: 'trestbps', label: 'Resting Blood Pressure', importance: 0.10, description: 'Afterload and arterial wall shear stress' },
  { feature: 'chol', label: 'Serum Cholesterol', importance: 0.08, description: 'Atherosclerotic plaque substrate' },
  { feature: 'restecg', label: 'Resting ECG Morphology', importance: 0.06, description: 'Underlying repolarization or hypertrophy' }
];

export const NON_IID_DISTRIBUTIONS = {
  hospitals: [
    { name: 'Hospital A (Cardiology)', total: 450, normal: 144, disease: 306, diseaseRate: '68%', primaryCohort: 'Severe CAD, Elderly, ICU' },
    { name: 'Hospital B (Metro General)', total: 320, normal: 170, disease: 150, diseaseRate: '47%', primaryCohort: 'Diverse Outpatients, Trauma' },
    { name: 'Hospital C (Rural Clinic)', total: 280, normal: 179, disease: 101, diseaseRate: '36%', primaryCohort: 'Primary Care, Underscreened' },
  ],
  dirichletAlpha: 0.5,
  featureHeterogeneity: [
    { feature: 'Mean Age', hospitalA: '64.2 yrs', hospitalB: '53.8 yrs', hospitalC: '46.1 yrs', pValue: '< 0.001' },
    { feature: 'Fluoroscopy ca > 0', hospitalA: '61.4%', hospitalB: '38.2%', hospitalC: '14.8%', pValue: '< 0.001' },
    { feature: 'Prior Angina (exang)', hospitalA: '58.0%', hospitalB: '32.5%', hospitalC: '24.1%', pValue: '< 0.001' },
    { feature: 'High Fasting Sugar (fbs)', hospitalA: '24.6%', hospitalB: '14.2%', hospitalC: '28.9%', pValue: '0.004' },
    { feature: 'Avg Cholesterol', hospitalA: '264 mg/dl', hospitalB: '235 mg/dl', hospitalC: '252 mg/dl', pValue: '0.012' }
  ]
};

