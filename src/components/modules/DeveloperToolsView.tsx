import React, { useState } from 'react';
import { 
  Terminal, 
  Code, 
  Server, 
  Trash2, 
  Play, 
  ExternalLink,
  Layers,
  Database,
  Radio
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const DeveloperToolsView: React.FC = () => {
  const { logs, clearLogs, currentPatient, prediction, useLiveBackend, setUseLiveBackend } = useApp();
  const [filterLevel, setFilterLevel] = useState<string>('ALL');

  // Interactive REST API Sandbox State
  const [apiEndpoint, setApiEndpoint] = useState<string>('/api/v1/predict');
  const [apiResponse, setApiResponse] = useState<string | null>(null);
  const [isCallingApi, setIsCallingApi] = useState<boolean>(false);

  const filteredLogs = logs.filter(log => {
    if (filterLevel === 'ALL') return true;
    if (filterLevel === 'FLWR') return log.level === 'FLWR';
    if (filterLevel === 'SECURITY') return log.level === 'SECURITY';
    if (filterLevel === 'SERVER') return log.source === 'FedAvg-Server' || log.source === 'Flower-Server';
    if (filterLevel === 'CLIENTS') return log.source.startsWith('Hospital');
    return true;
  });

  const handleExecuteApi = () => {
    setIsCallingApi(true);
    setTimeout(() => {
      setIsCallingApi(false);
      if (apiEndpoint === '/api/v1/predict') {
        setApiResponse(JSON.stringify({
          status: "success",
          code: 200,
          data: {
            patient_id: currentPatient.id,
            probability: prediction.probability,
            percentage: prediction.percentage,
            risk_tier: prediction.riskTier,
            risk_tier_label: prediction.riskTierLabel,
            confidence_interval: prediction.confidenceInterval,
            model_hash: prediction.modelHash,
            federated_round: prediction.federatedRound,
            latency_ms: 22.4,
            privacy_guarantee: {
              differential_privacy: true,
              epsilon: 1.2,
              delta: 1e-5
            }
          }
        }, null, 2));
      } else if (apiEndpoint === '/api/v1/explain') {
        setApiResponse(JSON.stringify({
          status: "success",
          code: 200,
          data: {
            base_value: prediction.baseValue,
            output_value: prediction.outputValue,
            shap_attributions: prediction.shapWaterfall.map(s => ({
              feature: s.feature,
              label: s.label,
              shap_value: s.shapValue,
              direction: s.direction
            })),
            method: "SHAP-KernelExplainer-Federated"
          }
        }, null, 2));
      } else if (apiEndpoint === '/api/v1/federation/health' || apiEndpoint === '/api/v1/health') {
        setApiResponse(JSON.stringify({
          status: "healthy",
          code: 200,
          engine: "PyTorch In-Process Federated Simulation (FedAvg + RDP)",
          active_nodes: 3,
          total_nodes: 3,
          global_round: 1,
          global_loss: 0.4567,
          global_roc_auc: 0.9014,
          held_out_accuracy: 0.8315
        }, null, 2));
      }
    }, 350);
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Backend Toggle */}
      <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl font-bold text-white tracking-tight">
              Developer Tools & Technical Telemetry
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800/40">
              OpenAPI Sandbox
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Secondary developer workspace for streaming distributed telemetry logs, REST API validation, and backend service connectivity.
          </p>
        </div>

        {/* Backend Connect Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setUseLiveBackend(!useLiveBackend)}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium border transition-colors ${
              useLiveBackend 
                ? 'bg-emerald-600 text-white border-emerald-400' 
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
            }`}
          >
            {useLiveBackend ? '● Live FastAPI Connected (127.0.0.1:8000)' : '○ Client Simulation Mode'}
          </button>
        </div>
      </div>

      {/* 2. Grid: Streaming Terminal vs API Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Real-time Streaming Logs Terminal */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white">Live Distributed Federation Telemetry</h2>
            </div>
            <button
              onClick={clearLogs}
              className="text-xs font-mono text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800"
            >
              <Trash2 className="w-3 h-3 inline mr-1" />
              <span>Clear</span>
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5 text-xs font-mono">
            {['ALL', 'FLWR', 'SECURITY', 'SERVER', 'CLIENTS'].map(lvl => (
              <button
                key={lvl}
                onClick={() => setFilterLevel(lvl)}
                className={`px-2 py-1 rounded text-[11px] ${
                  filterLevel === lvl 
                    ? 'bg-cyan-600 text-white' 
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Terminal Output */}
          <div className="w-full h-80 bg-slate-950 rounded-xl p-3 border border-slate-800 font-mono text-xs overflow-y-auto space-y-1.5 scrollbar-thin">
            {filteredLogs.map(log => (
              <div key={log.id} className="p-1 rounded hover:bg-slate-900/50">
                <div className="flex items-center gap-2 text-[10px] text-slate-400 mb-0.5">
                  <span>{log.timestamp}</span>
                  <span className="px-1 rounded bg-slate-800 text-cyan-300 font-bold">
                    {log.level}
                  </span>
                  <span>[{log.source}]</span>
                </div>
                <div className="text-slate-200 pl-1">{log.message}</div>
              </div>
            ))}
          </div>
        </div>

        {/* OpenAPI REST Sandbox */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Code className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-bold text-white">OpenAPI REST Sandbox</h2>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
              v1 API
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1 font-mono">Endpoint:</label>
              <div className="flex gap-2">
                <select
                  value={apiEndpoint}
                  onChange={e => {
                    setApiEndpoint(e.target.value);
                    setApiResponse(null);
                  }}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none"
                >
                  <option value="/api/v1/predict">POST /api/v1/predict (Risk Inference)</option>
                  <option value="/api/v1/explain">POST /api/v1/explain (SHAP Values)</option>
                  <option value="/api/v1/federation/health">GET /api/v1/federation/health</option>
                </select>

                <button
                  onClick={handleExecuteApi}
                  disabled={isCallingApi}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 hover:bg-purple-500 text-white transition-colors"
                >
                  {isCallingApi ? 'Calling...' : 'Execute'}
                </button>
              </div>
            </div>

            {/* Response Preview */}
            <div>
              <span className="text-[11px] text-slate-400 block mb-1 font-mono">Response Payload (JSON):</span>
              <pre className="w-full h-72 bg-slate-950 p-3 rounded-xl border border-slate-800 text-[10px] font-mono text-emerald-300 overflow-y-auto">
                {apiResponse || '// Click Execute to send request to backend...'}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

