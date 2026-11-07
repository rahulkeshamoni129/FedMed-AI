import React, { useState } from 'react';
import { 
  Terminal, 
  Send, 
  Code, 
  Server, 
  ShieldCheck, 
  Trash2, 
  Play, 
  CheckCircle2, 
  ExternalLink,
  Layers,
  Database
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Module8LogsAndApi: React.FC = () => {
  const { logs, clearLogs, currentPatient, prediction, useLiveBackend, setUseLiveBackend } = useApp();
  const [filterLevel, setFilterLevel] = useState<string>('ALL');

  // Interactive REST API Sandbox State
  const [apiEndpoint, setApiEndpoint] = useState<string>('/api/v1/predict');
  const [requestMethod, setRequestMethod] = useState<'GET' | 'POST'>('POST');
  const [apiResponse, setApiResponse] = useState<string | null>(null);
  const [isCallingApi, setIsCallingApi] = useState<boolean>(false);

  const filteredLogs = logs.filter(log => {
    if (filterLevel === 'ALL') return true;
    if (filterLevel === 'FLWR') return log.level === 'FLWR';
    if (filterLevel === 'SECURITY') return log.level === 'SECURITY';
    if (filterLevel === 'SERVER') return log.source === 'Flower-Server';
    if (filterLevel === 'CLIENTS') return log.source.startsWith('Hospital');
    if (filterLevel === 'INFERENCE') return log.source === 'Inference-API';
    return true;
  });

  const samplePredictBody = JSON.stringify({
    patient_id: currentPatient.id,
    features: {
      age: currentPatient.age,
      sex: currentPatient.sex,
      cp: currentPatient.cp,
      trestbps: currentPatient.trestbps,
      chol: currentPatient.chol,
      fbs: currentPatient.fbs,
      restecg: currentPatient.restecg,
      thalach: currentPatient.thalach,
      exang: currentPatient.exang,
      oldpeak: currentPatient.oldpeak,
      slope: currentPatient.slope,
      ca: currentPatient.ca,
      thal: currentPatient.thal
    },
    federated_checkpoint: "FLWR-FedAvg-DP-R8"
  }, null, 2);

  const handleTestApi = () => {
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
            method: "TreeSHAP-Federated-Consensus"
          }
        }, null, 2));
      } else if (apiEndpoint === '/api/v1/federation/health') {
        setApiResponse(JSON.stringify({
          status: "healthy",
          code: 200,
          flower_version: "1.7.4",
          grpc_port: 8080,
          tls_cipher: "TLS_AES_256_GCM_SHA384",
          active_nodes: 3,
          straggler_nodes: 1,
          global_round: 8,
          global_loss: 0.342,
          global_roc_auc: 0.878
        }, null, 2));
      }
    }, 400);
  };

  return (
    <div className="space-y-6">
      {/* Live Backend Connection Toggle Ribbon */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-500/40 text-cyan-400">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Backend Connection Environment</h3>
            <p className="text-xs text-slate-400">
              Toggle between high-fidelity deterministic client mock mode and a live FastAPI / Flower gRPC backend.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-slate-300">
            Mode: <strong className={useLiveBackend ? 'text-emerald-400' : 'text-cyan-400'}>
              {useLiveBackend ? 'Live FastAPI Backend (http://127.0.0.1:8000)' : 'Client-Side High-Fidelity Simulation'}
            </strong>
          </span>
          <button
            onClick={() => setUseLiveBackend(!useLiveBackend)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium border transition-colors ${
              useLiveBackend
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {useLiveBackend ? 'Disconnect Live' : 'Connect Live Backend'}
          </button>
        </div>
      </div>

      {/* Grid: Live Streaming Log Terminal vs OpenAPI Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Real-Time Streaming Logs Terminal */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-800 gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Live Distributed Federation Telemetry Logs</h3>
              </div>
              <button
                onClick={clearLogs}
                className="flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800 transition-colors"
                title="Clear current log buffer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono mb-3">
              {[
                { id: 'ALL', label: 'All Logs' },
                { id: 'FLWR', label: 'Flower (FLWR)' },
                { id: 'SECURITY', label: 'Security & DP' },
                { id: 'SERVER', label: 'Server Hub' },
                { id: 'CLIENTS', label: 'Client Nodes' },
                { id: 'INFERENCE', label: 'Inference API' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilterLevel(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] transition-colors ${
                    filterLevel === tab.id
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Terminal Window */}
            <div className="w-full h-80 bg-slate-950 rounded-xl p-3 border border-slate-800/80 font-mono text-xs overflow-y-auto space-y-2 select-text scrollbar-thin">
              {filteredLogs.length === 0 ? (
                <div className="text-slate-500 italic text-center py-10">No matching log records found.</div>
              ) : (
                filteredLogs.map(log => {
                  let badgeColor = 'text-cyan-400 bg-cyan-950/60 border-cyan-800/50';
                  if (log.level === 'FLWR') badgeColor = 'text-teal-300 bg-teal-950/60 border-teal-800/50';
                  if (log.level === 'SECURITY') badgeColor = 'text-emerald-300 bg-emerald-950/60 border-emerald-800/50';
                  if (log.level === 'WARN') badgeColor = 'text-amber-300 bg-amber-950/60 border-amber-800/50';
                  if (log.level === 'ERROR') badgeColor = 'text-rose-300 bg-rose-950/60 border-rose-800/50';

                  return (
                    <div key={log.id} className="leading-relaxed hover:bg-slate-900/50 p-1 rounded transition-colors">
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mb-0.5">
                        <span className="text-slate-400">{log.timestamp}</span>
                        <span className={`px-1.5 py-0.2 rounded border text-[9px] font-bold ${badgeColor}`}>
                          {log.level}
                        </span>
                        <span className="text-slate-400">[{log.source}]</span>
                      </div>
                      <div className="text-slate-200 pl-1">{log.message}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-400 mt-3 flex justify-between items-center">
            <span>Buffer: {filteredLogs.length} events logged</span>
            <span className="text-cyan-400">Streaming: Active</span>
          </div>
        </div>

        {/* Right: Interactive REST API Sandbox */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">OpenAPI REST Sandbox (v1)</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                Swagger 3.0 Ready
              </span>
            </div>

            {/* Endpoint Selector */}
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1 font-mono">Select Clinical Endpoint:</label>
                <div className="flex gap-2">
                  <select
                    value={apiEndpoint}
                    onChange={e => {
                      const ep = e.target.value;
                      setApiEndpoint(ep);
                      setRequestMethod(ep === '/api/v1/federation/health' ? 'GET' : 'POST');
                      setApiResponse(null);
                    }}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="/api/v1/predict">POST /api/v1/predict (Patient Risk Inference)</option>
                    <option value="/api/v1/explain">POST /api/v1/explain (SHAP Attributions)</option>
                    <option value="/api/v1/federation/health">GET /api/v1/federation/health (Flower Telemetry)</option>
                  </select>

                  <button
                    onClick={handleTestApi}
                    disabled={isCallingApi}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors disabled:opacity-50"
                  >
                    {isCallingApi ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Play className="w-3 h-3 fill-current" />}
                    <span>Execute</span>
                  </button>
                </div>
              </div>

              {/* Request Payload View (for POST) */}
              {requestMethod === 'POST' && (
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1 font-mono">Request Payload (JSON):</span>
                  <pre className="w-full h-32 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 text-[10px] font-mono text-cyan-300 overflow-y-auto">
                    {samplePredictBody}
                  </pre>
                </div>
              )}

              {/* Response Output Box */}
              <div>
                <span className="text-[11px] text-slate-400 block mb-1 font-mono">Response (200 OK):</span>
                <pre className="w-full h-36 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 text-[10px] font-mono text-emerald-300 overflow-y-auto">
                  {apiResponse || '// Click Execute to send request...'}
                </pre>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800/80 text-[11px] font-mono text-slate-400 flex justify-between">
            <span>Auth: Bearer JWT (Clinical Scope)</span>
            <span className="text-emerald-400">gRPC FastProxy</span>
          </div>
        </div>
      </div>
    </div>
  );
};

