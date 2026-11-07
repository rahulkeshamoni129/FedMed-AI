import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  PersonaType, 
  ModuleTab, 
  FLNode, 
  ConvergenceRound, 
  PatientRecord, 
  PredictionResult, 
  SystemLogEntry 
} from '../types';
import { 
  INITIAL_NODES, 
  INITIAL_CONVERGENCE_ROUNDS, 
  PATIENT_PRESETS, 
  INITIAL_SYSTEM_LOGS 
} from '../utils/mockData';
import { computeFedMedPrediction } from '../utils/clinicalModel';
import { 
  fetchFederationStatus, 
  executeBackendSimulateRound, 
  resetBackendFederation,
  toggleBackendNode
} from '../services/federationApi';

interface AppContextType {
  // Navigation
  activePersona: PersonaType;
  setActivePersona: (p: PersonaType) => void;
  activeModule: ModuleTab;
  setActiveModule: (m: ModuleTab) => void;
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;

  // Federation State
  nodes: FLNode[];
  currentRound: number;
  maxRounds: number;
  isSimulatingRound: boolean;
  differentialPrivacyEnabled: boolean;
  toggleDifferentialPrivacy: () => void;
  dpEpsilon: number;
  setDpEpsilon: (val: number) => void;
  dpClipThreshold: number;
  setDpClipThreshold: (val: number) => void;
  isHospitalCOffline: boolean;
  toggleHospitalCStraggler: () => void;
  toggleNodeAvailability: (nodeId: string) => Promise<void>;
  convergenceHistory: ConvergenceRound[];
  simulateLiveRound: () => void;
  resetSimulation: () => void;

  // Clinical Decision Support State
  currentPatient: PatientRecord;
  setCurrentPatient: (p: PatientRecord | ((prev: PatientRecord) => PatientRecord)) => void;
  loadPatientPreset: (presetIndex: number) => void;
  prediction: PredictionResult;
  recomputePrediction: () => void;

  // System & API
  useLiveBackend: boolean;
  setUseLiveBackend: (val: boolean) => void;
  backendError: string | null;
  refreshBackendState: () => Promise<void>;
  logs: SystemLogEntry[];
  addLog: (level: SystemLogEntry['level'], source: SystemLogEntry['source'], message: string, metadata?: any) => void;
  clearLogs: () => void;

  // Active transmission animation
  weightsInFlight: boolean;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePersona, setActivePersona] = useState<PersonaType>('central_server');
  
  // URL routing helper: parse path from window.location.pathname
  const getModuleFromPath = (): ModuleTab => {
    if (typeof window === 'undefined') return 'dashboard';
    const path = window.location.pathname.replace(/^\/+|\/+$/g, '');
    const validModules: Record<string, ModuleTab> = {
      '': 'dashboard',
      'dashboard': 'dashboard',
      'home': 'dashboard',
      'federated-learning': 'federated-learning',
      'orchestrator': 'federated-learning',
      'federation': 'federated-learning',
      'prediction': 'prediction',
      'decision_support': 'prediction',
      'explainability': 'explainability',
      'shap_xai': 'explainability',
      'evaluation': 'evaluation',
      'benchmark': 'evaluation',
      'privacy-reports': 'privacy-reports',
      'privacy_defense': 'privacy-reports',
      'developer-tools': 'developer-tools',
      'logs_api': 'developer-tools'
    };
    return validModules[path] || ('not-found' as any);
  };

  const [activeModule, setActiveModuleState] = useState<ModuleTab>(() => getModuleFromPath());

  // Safe navigation function updating state and URL history
  const setActiveModule = (m: ModuleTab) => {
    setActiveModuleState(m);
    if (typeof window !== 'undefined') {
      const targetPath = m === 'dashboard' ? '/' : `/${m}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ module: m }, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Listen to popstate (browser Back and Forward buttons)
  useEffect(() => {
    const handlePopState = () => {
      const m = getModuleFromPath();
      setActiveModuleState(m);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('fedmed_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {
      // fallback
    }
    return 'dark';
  });

  // Federation states - defaults to live backend mode
  const [useLiveBackend, setUseLiveBackend] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [nodes, setNodes] = useState<FLNode[]>(INITIAL_NODES);
  const [currentRound, setCurrentRound] = useState<number>(0);
  const [maxRounds, setMaxRounds] = useState<number>(10);
  const [isSimulatingRound, setIsSimulatingRound] = useState<boolean>(false);
  const [differentialPrivacyEnabled, setDifferentialPrivacyEnabled] = useState<boolean>(true);
  const [dpEpsilon, setDpEpsilon] = useState<number>(1.2);
  const [dpClipThreshold, setDpClipThreshold] = useState<number>(1.0);
  const [isHospitalCOffline, setIsHospitalCOffline] = useState<boolean>(false);
  const [convergenceHistory, setConvergenceHistory] = useState<ConvergenceRound[]>([]);
  const [weightsInFlight, setWeightsInFlight] = useState<boolean>(false);

  // Patient / Decision Support
  const [currentPatient, setCurrentPatient] = useState<PatientRecord>(PATIENT_PRESETS[0].patient);
  const [prediction, setPrediction] = useState<PredictionResult>(() => computeFedMedPrediction(PATIENT_PRESETS[0].patient));

  // Logs
  const [logs, setLogs] = useState<SystemLogEntry[]>(INITIAL_SYSTEM_LOGS);

  // Update theme class on HTML element & persist
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try {
      localStorage.setItem('fedmed_theme', theme);
    } catch (e) {
      // ignore
    }
  }, [theme]);

  // Sync predictions when current patient changes
  useEffect(() => {
    let isMounted = true;
    if (useLiveBackend) {
      const { id, name, notes, ...features } = currentPatient;
      import('../services/federationApi').then(({ fetchBackendPrediction }) => {
        fetchBackendPrediction(id, features)
          .then(data => {
            if (!isMounted) return;
            setPrediction({
              probability: data.probability,
              percentage: data.percentage,
              riskTier: data.risk_tier,
              riskTierLabel: data.risk_tier_label,
              confidenceInterval: data.confidence_interval,
              shapWaterfall: data.shap_waterfall.map(s => ({
                feature: s.feature,
                label: s.label,
                value: s.raw_value,
                shapValue: s.shapValue,
                direction: s.direction,
                clinicalMeaning: s.direction === 'risk' ? 'Elevated biomarker contributing to risk' : 'Protective biometric profile',
              })),
              baseValue: data.base_value,
              outputValue: data.output_value,
              modelVersion: data.model_version,
              federatedRound: data.federated_round,
              modelHash: data.model_hash,
              inferenceTimestamp: new Date().toISOString(),
            });
          })
          .catch(err => {
            console.warn('Backend inference failed, using local model fallback:', err);
            if (isMounted) {
              setPrediction(computeFedMedPrediction(currentPatient));
            }
          });
      });
    } else {
      setPrediction(computeFedMedPrediction(currentPatient));
    }
    return () => {
      isMounted = false;
    };
  }, [currentPatient, useLiveBackend, currentRound]);

  const addLog = (level: SystemLogEntry['level'], source: SystemLogEntry['source'], message: string, metadata?: any) => {
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    const newEntry: SystemLogEntry = {
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
      timestamp: timeStr,
      level,
      source,
      message,
      metadata,
    };
    setLogs(prev => [newEntry, ...prev.slice(0, 199)]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const toggleDifferentialPrivacy = () => {
    setDifferentialPrivacyEnabled(prev => {
      const next = !prev;
      addLog(
        'SECURITY',
        'Flower-Server',
        `Differential Privacy ${next ? 'ACTIVATED (ε=1.2, δ=1e-5 Laplace/Gaussian Noise)' : 'DEACTIVATED (Warning: Vulnerable to Reconstruction Attacks)'}`
      );
      return next;
    });
  };

  const toggleHospitalCStraggler = () => {
    toggleNodeAvailability('hospital_c');
  };

  const toggleNodeAvailability = async (nodeId: string) => {
    if (useLiveBackend) {
      try {
        const res = await toggleBackendNode(nodeId);
        const newStatus = res.status as 'online' | 'offline';
        setNodes(currNodes => currNodes.map(n => {
          if (n.id === nodeId) {
            return {
              ...n,
              status: newStatus
            };
          }
          return n;
        }));
        if (nodeId === 'hospital_c') {
          setIsHospitalCOffline(newStatus === 'offline');
        }
        addLog(
          newStatus === 'offline' ? 'WARN' : 'INFO',
          'Flower-Server',
          `Hospital node [${nodeId}] availability updated to: ${newStatus.toUpperCase()}`
        );
        return;
      } catch (err: any) {
        console.warn(`Failed to toggle node ${nodeId} on backend:`, err);
      }
    }

    // Client fallback
    setNodes(currNodes => currNodes.map(n => {
      if (n.id === nodeId) {
        const nextStatus = n.status === 'offline' ? 'online' : 'offline';
        if (nodeId === 'hospital_c') {
          setIsHospitalCOffline(nextStatus === 'offline');
        }
        addLog(
          nextStatus === 'offline' ? 'WARN' : 'INFO',
          'Flower-Server',
          `Hospital node [${nodeId}] availability toggled to: ${nextStatus.toUpperCase()}`
        );
        return {
          ...n,
          status: nextStatus
        };
      }
      return n;
    }));
  };

  // Synchronize state from FastAPI backend
  const refreshBackendState = async () => {
    try {
      const data = await fetchFederationStatus();
      setCurrentRound(data.current_round);
      setMaxRounds(data.max_rounds);
      setDifferentialPrivacyEnabled(data.differential_privacy_enabled);
      setDpEpsilon(data.dp_epsilon);
      if (data.convergence_history && data.convergence_history.length > 0) {
        setConvergenceHistory(data.convergence_history);
      }
      if (data.nodes && data.nodes.length > 0) {
        setNodes(currNodes => {
          return data.nodes.map(bn => {
            const existing = currNodes.find(cn => cn.id === bn.id);
            return {
              ...(existing || INITIAL_NODES.find(inNode => inNode.id === bn.id) || INITIAL_NODES[0]),
              id: bn.id,
              name: bn.name,
              type: bn.type as any,
              status: bn.status as any,
              recordsCount: bn.recordsCount,
              highRiskRatio: bn.diseaseRatio ?? 0.5,
              latencyMs: bn.latencyMs
            };
          });
        });
      }
      setBackendError(null);
    } catch (err: any) {
      console.warn("Backend offline or unreachable, falling back to simulated mode:", err);
      setBackendError(err.message || "Failed to connect to FastAPI backend");
    }
  };

  // Initial load: Fetch live backend status
  useEffect(() => {
    refreshBackendState();
  }, []);

  const simulateLiveRound = async () => {
    if (isSimulatingRound) return;
    if (currentRound >= maxRounds) {
      addLog('INFO', 'Flower-Server', `Target federated rounds reached (${maxRounds}/${maxRounds}). Reset experiment to run fresh rounds.`);
      return;
    }

    setIsSimulatingRound(true);
    setWeightsInFlight(true);
    const targetRound = currentRound + 1;

    // Set nodes to transmitting state
    setNodes(curr => curr.map(n => {
      if (n.id === 'server') return { ...n, status: 'transmitting' };
      if (n.id === 'hospital_c' && isHospitalCOffline) return n;
      return { ...n, status: 'transmitting' };
    }));

    addLog('FLWR', 'Flower-Server', `Starting Round ${targetRound}: Dispatching global weights W_${currentRound} to hospital nodes...`);

    if (useLiveBackend) {
      try {
        const result = await executeBackendSimulateRound();
        const nextRound = result.round;
        const newLoss = result.global_loss;
        const newAuc = result.global_auc;
        const newF1 = result.global_f1 ?? +(newAuc * 0.96).toFixed(3);

        const newHistoryEntry: ConvergenceRound = {
          round: nextRound,
          globalLoss: newLoss,
          globalAuc: newAuc,
          globalF1: newF1,
          hospitalALoss: +(newLoss * 1.02).toFixed(3),
          hospitalBLoss: +(newLoss * 0.98).toFixed(3),
          hospitalCLoss: isHospitalCOffline ? 0.38 : +(newLoss * 1.06).toFixed(3),
          weightDivergence: +(result.divergence || 0.065).toFixed(3),
          payloadKB: 142.6,
          timestamp: new Date().toTimeString().split(' ')[0],
        };

        setConvergenceHistory(prev => [...prev, newHistoryEntry]);
        setCurrentRound(nextRound);
        setBackendError(null);

        addLog(
          'FLWR',
          'Flower-Server',
          `✓ Round ${nextRound} FedAvg completed! Loss: ${newLoss}, ROC-AUC: ${(newAuc * 100).toFixed(1)}%, State Hash: ${result.state_hash}`
        );
      } catch (err: any) {
        setBackendError(err.message || 'Federated round execution error');
        addLog('WARN', 'Flower-Server', `Federated round execution error: ${err.message}`);
      } finally {
        setIsSimulatingRound(false);
        setWeightsInFlight(false);
        setNodes(curr => curr.map(n => {
          if (n.id === 'server') return { ...n, status: 'online' };
          if (n.id === 'hospital_c' && isHospitalCOffline) return { ...n, status: 'offline' };
          return { ...n, status: 'online', gradientNorm: +(n.gradientNorm * 0.92).toFixed(3) };
        }));
      }
      return;
    }

    // Client-side Fallback Simulation
    setTimeout(() => {
      addLog('FLWR', 'Hospital_A', `Client_A computed local epochs. ΔW encrypted.`);
    }, 700);

    setTimeout(() => {
      addLog('FLWR', 'Hospital_B', `Client_B local SGD finished. DP noise (σ=0.85) injected.`);
    }, 1200);

    setTimeout(() => {
      const activeCount = isHospitalCOffline ? 2 : 3;
      const lastEntry = convergenceHistory[convergenceHistory.length - 1] || { globalLoss: 0.693, globalAuc: 0.50, globalF1: 0.50 };
      const newLoss = +(lastEntry.globalLoss * 0.92).toFixed(3);
      const newAuc = Math.min(0.915, +(lastEntry.globalAuc + 0.012).toFixed(3));
      const newF1 = Math.min(0.880, +(lastEntry.globalF1 + 0.011).toFixed(3));
      const divergence = +(0.076 * (0.85 ** targetRound)).toFixed(3);

      const newHistoryEntry: ConvergenceRound = {
        round: targetRound,
        globalLoss: newLoss,
        globalAuc: newAuc,
        globalF1: newF1,
        hospitalALoss: +(newLoss * 1.02).toFixed(3),
        hospitalBLoss: +(newLoss * 0.98).toFixed(3),
        hospitalCLoss: isHospitalCOffline ? 0.380 : +(newLoss * 1.06).toFixed(3),
        weightDivergence: divergence,
        payloadKB: +(142.0 + Math.random() * 2).toFixed(1),
        timestamp: new Date().toTimeString().split(' ')[0],
      };

      setConvergenceHistory(prev => [...prev, newHistoryEntry]);
      setCurrentRound(targetRound);
      setIsSimulatingRound(false);
      setWeightsInFlight(false);

      setNodes(curr => curr.map(n => {
        if (n.id === 'server') return { ...n, status: 'online' };
        if (n.id === 'hospital_c' && isHospitalCOffline) return { ...n, status: 'offline' };
        return { ...n, status: 'online', gradientNorm: +(n.gradientNorm * 0.92).toFixed(3) };
      }));

      addLog(
        'FLWR',
        'Flower-Server',
        `Simulated Round ${targetRound} FedAvg completed across ${activeCount} active client nodes! Loss: ${newLoss} (ROC-AUC: ${(newAuc * 100).toFixed(1)}%).`
      );
    }, 2000);
  };

  const resetSimulation = async () => {
    if (useLiveBackend) {
      try {
        await resetBackendFederation();
        await refreshBackendState();
        addLog('INFO', 'Flower-Server', 'Federation experiment reset to Round 0 in backend SQLite database.');
        return;
      } catch (err: any) {
        console.warn("Failed to reset backend state:", err);
      }
    }
    setCurrentRound(0);
    setConvergenceHistory([]);
    addLog('INFO', 'Flower-Server', 'Federation experiment reset to baseline state.');
  };

  const loadPatientPreset = (presetIndex: number) => {
    if (PATIENT_PRESETS[presetIndex]) {
      const preset = PATIENT_PRESETS[presetIndex];
      setCurrentPatient(preset.patient);
      addLog('INFO', 'Inference-API', `Loaded preset: ${preset.name} (${preset.patient.name}, ${preset.patient.age}y).`);
    }
  };

  const recomputePrediction = () => {
    if (useLiveBackend) {
      const { id, name, notes, ...features } = currentPatient;
      import('../services/federationApi').then(({ fetchBackendPrediction }) => {
        fetchBackendPrediction(id, features)
          .then(data => {
            setPrediction({
              probability: data.probability,
              percentage: data.percentage,
              riskTier: data.risk_tier,
              riskTierLabel: data.risk_tier_label,
              confidenceInterval: data.confidence_interval,
              shapWaterfall: data.shap_waterfall.map(s => ({
                feature: s.feature,
                label: s.label,
                value: s.raw_value,
                shapValue: s.shapValue,
                direction: s.direction,
                clinicalMeaning: s.direction === 'risk' ? 'Elevated biomarker contributing to risk' : 'Protective biometric profile',
              })),
              baseValue: data.base_value,
              outputValue: data.output_value,
              modelVersion: data.model_version,
              federatedRound: data.federated_round,
              modelHash: data.model_hash,
              inferenceTimestamp: new Date().toISOString(),
            });
            addLog('INFO', 'Inference-API', `Live PyTorch inference computed for ${currentPatient.id} (${data.percentage}%).`);
          })
          .catch(err => {
            console.warn('Backend inference failed, using fallback:', err);
            setPrediction(computeFedMedPrediction(currentPatient));
          });
      });
    } else {
      setPrediction(computeFedMedPrediction(currentPatient));
      addLog('INFO', 'Inference-API', `Manual clinical re-scoring triggered for patient ${currentPatient.id}.`);
    }
  };

  return (
    <AppContext.Provider
      value={{
        activePersona,
        setActivePersona,
        activeModule,
        setActiveModule,
        theme,
        setTheme,
        nodes,
        currentRound,
        maxRounds,
        isSimulatingRound,
        differentialPrivacyEnabled,
        toggleDifferentialPrivacy,
        dpEpsilon,
        setDpEpsilon,
        dpClipThreshold,
        setDpClipThreshold,
        isHospitalCOffline,
        toggleHospitalCStraggler,
        toggleNodeAvailability,
        convergenceHistory,
        simulateLiveRound,
        resetSimulation,
        currentPatient,
        setCurrentPatient,
        loadPatientPreset,
        prediction,
        recomputePrediction,
        useLiveBackend,
        setUseLiveBackend,
        backendError,
        refreshBackendState,
        logs,
        addLog,
        clearLogs,
        weightsInFlight,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};

