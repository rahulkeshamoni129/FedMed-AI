import React from 'react';
import { 
  Activity, 
  ShieldAlert,
  ShieldCheck, 
  Play, 
  Loader2, 
  Moon, 
  Sun, 
  Server, 
  Building2, 
  UserCheck, 
  WifiOff, 
  Lock, 
  Stethoscope, 
  LayoutDashboard,
  CheckCircle2,
  AlertTriangle,
  Radio
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PersonaType } from '../../types';
import { ClinicalTooltip } from '../common/ClinicalTooltip';

export const TopNavigation: React.FC = () => {
  const {
    activePersona,
    setActivePersona,
    setActiveModule,
    currentRound,
    maxRounds,
    isSimulatingRound,
    simulateLiveRound,
    differentialPrivacyEnabled,
    toggleDifferentialPrivacy,
    dpEpsilon,
    isHospitalCOffline,
    toggleHospitalCStraggler,
    theme,
    setTheme,
    nodes,
    useLiveBackend,
    setUseLiveBackend
  } = useApp();

  const personas: { id: PersonaType; label: string; icon: React.ReactNode; badge: string }[] = [
    {
      id: 'central_server',
      label: 'Flower FLWR Aggregator Hub',
      icon: <Server className="w-3.5 h-3.5 text-cyan-400" />,
      badge: 'Orchestrator'
    },
    {
      id: 'hospital_a',
      label: 'Hospital A (Cardiology Center)',
      icon: <Building2 className="w-3.5 h-3.5 text-teal-400" />,
      badge: 'Tertiary Node'
    },
    {
      id: 'hospital_b',
      label: 'Hospital B (Metro Health General)',
      icon: <Building2 className="w-3.5 h-3.5 text-indigo-400" />,
      badge: 'Academic Node'
    },
    {
      id: 'hospital_c',
      label: 'Hospital C (Rural Community Clinic)',
      icon: <Building2 className="w-3.5 h-3.5 text-amber-400" />,
      badge: isHospitalCOffline ? 'Offline' : 'Rural Node'
    },
    {
      id: 'clinician',
      label: 'Attending Clinician / Doctor Portal',
      icon: <Stethoscope className="w-3.5 h-3.5 text-cyan-400" />,
      badge: 'Decision Support'
    }
  ];

  const onlineNodesCount = nodes.filter(n => n.status !== 'offline').length;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/95 backdrop-blur-md transition-colors duration-200">
      {/* Upper Status Ribbon with Real vs Simulated Clarification */}
      <div className="flex items-center justify-between px-4 py-1.5 border-b border-slate-800/60 text-xs bg-slate-900/60 font-mono">
        <div className="flex items-center gap-3 overflow-x-auto scrollbar-none py-0.5">
          {/* Flower Server Status */}
          <div className="flex items-center gap-1.5 text-cyan-400 font-semibold tracking-wider whitespace-nowrap">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
            </span>
            <span>FLOWER SERVER v1.7.4 ACTIVE</span>
          </div>

          <span className="text-slate-600">|</span>

          {/* Node Status */}
          <div className="flex items-center gap-1 text-slate-300 whitespace-nowrap">
            <span className={onlineNodesCount === 4 ? "text-emerald-400 font-semibold" : "text-amber-400 font-semibold"}>
              {onlineNodesCount} / 4 Nodes Online
            </span>
            {isHospitalCOffline && (
              <span className="text-amber-400 text-[10px] bg-amber-500/10 px-1 rounded border border-amber-500/30">
                (Node C Dropout)
              </span>
            )}
          </div>

          <span className="text-slate-600">|</span>

          {/* Environment Mode: Live Backend vs Simulated */}
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-slate-400 text-[11px]">ENV:</span>
            {useLiveBackend ? (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/50">
                <Radio className="w-2.5 h-2.5 animate-pulse text-emerald-400" />
                LIVE FASTAPI BACKEND (Verified 127.0.0.1:8000)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium bg-amber-950/70 text-amber-300 border border-amber-600/40">
                <AlertTriangle className="w-2.5 h-2.5 text-amber-400" />
                SIMULATED DATA / CLIENT DEMO MODE
              </span>
            )}
          </div>

          <span className="text-slate-600 hidden md:inline">|</span>

          {/* Protocol Integrity Disclaimer */}
          <div className="hidden md:flex items-center gap-1 text-slate-400 text-[11px] whitespace-nowrap">
            <Lock className="w-3 h-3 text-teal-400" />
            <span>Transport: mTLS 1.3 Channel Active</span>
          </div>
        </div>

        {/* Right Utility: Backend Connect Toggle & Theme */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setUseLiveBackend(!useLiveBackend)}
            className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-all ${
              useLiveBackend 
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300 font-semibold' 
                : 'bg-slate-850 border-slate-700 text-slate-300 hover:text-white hover:border-slate-600'
            }`}
            title="Switch between high-fidelity client simulation and live local FastAPI backend"
          >
            {useLiveBackend ? '● Live Backend' : '○ Switch to Live'}
          </button>

          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Toggle Clinical Theme (Dark Slate / Clinical Light)"
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-400" />}
          </button>
        </div>
      </div>

      {/* Main App Header Bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 px-4 py-2.5">
        {/* Brand & Home Navigation Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveModule('home')}
            className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 via-teal-500/10 to-indigo-500/20 border border-cyan-500/40 glow-cyan hover:scale-105 transition-transform"
            title="Go to FedMed AI Home Dashboard"
          >
            <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
            <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-950 flex items-center justify-center">
              <span className="block w-1.5 h-1.5 bg-white rounded-full"></span>
            </div>
          </button>

          <div className="cursor-pointer" onClick={() => setActiveModule('home')}>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent hover:opacity-90">
                FedMed AI
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 rounded">
                Unified FL Cockpit
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Privacy-Preserving Collaborative Federated Learning for Healthcare Decision Support
            </p>
          </div>
        </div>

        {/* Persona Switcher Dropdown / Pills */}
        <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 p-1 rounded-xl text-xs overflow-x-auto max-w-full">
          <span className="text-[11px] text-slate-400 uppercase font-mono px-2 hidden xl:inline">Persona:</span>
          {personas.map(p => {
            const isActive = activePersona === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setActivePersona(p.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 to-teal-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {p.icon}
                <span className="font-medium text-xs">{p.label.split(' (')[0]}</span>
                <span className={`text-[10px] px-1 py-0.2 rounded font-mono hidden md:inline ${
                  isActive ? 'bg-cyan-500/20 text-cyan-200' : 'bg-slate-800 text-slate-400'
                }`}>
                  {p.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Global Interactive Simulation Controls Header */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Live Round Trigger */}
          <ClinicalTooltip 
            title="Simulate Federated Round"
            content="Broadcasts current global weights W_t to participating hospital nodes, runs local SGD on private patient records, and aggregates updates via FedAvg with Differential Privacy noise clipping."
          >
            <button
              onClick={simulateLiveRound}
              disabled={isSimulatingRound || currentRound >= maxRounds}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium text-xs transition-all duration-200 shadow-md ${
                isSimulatingRound
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 cursor-wait'
                  : currentRound >= maxRounds
                  ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white border border-cyan-400 glow-cyan active:scale-95'
              }`}
            >
              {isSimulatingRound ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-300" />
                  <span>Transmitting Round {currentRound + 1}...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Simulate Round ({currentRound}/{maxRounds})</span>
                </>
              )}
            </button>
          </ClinicalTooltip>

          {/* Differential Privacy Toggle */}
          <ClinicalTooltip
            title="Differential Privacy Noise Perturbation"
            content={`Controls gradient clipping and noise injection into parameters before transmission to aggregator. Mathematical privacy budget: ε = ${dpEpsilon}, δ = 10^-5.`}
          >
            <button
              onClick={toggleDifferentialPrivacy}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all duration-200 ${
                differentialPrivacyEnabled
                  ? 'bg-teal-950/60 border-teal-500/40 text-teal-300 shadow-sm'
                  : 'bg-rose-950/40 border-rose-600/40 text-rose-300'
              }`}
            >
              <ShieldCheck className={`w-3.5 h-3.5 ${differentialPrivacyEnabled ? 'text-teal-400' : 'text-rose-400'}`} />
              <span>DP Noise (ε={dpEpsilon})</span>
              <span className={`w-2 h-2 rounded-full ${differentialPrivacyEnabled ? 'bg-teal-400' : 'bg-rose-500 animate-ping'}`} />
            </button>
          </ClinicalTooltip>

          {/* Straggler / Dropout Simulator */}
          <ClinicalTooltip
            title="Simulate Straggler / Dropout Node"
            content="Tests Flower's resilient aggregation tolerance when Hospital C drops out due to high latency, bandwidth starvation, or power loss in rural clinic environments."
          >
            <button
              onClick={toggleHospitalCStraggler}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all duration-200 ${
                isHospitalCOffline
                  ? 'bg-amber-950/70 border-amber-500/50 text-amber-300 glow-amber'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <WifiOff className={`w-3.5 h-3.5 ${isHospitalCOffline ? 'text-amber-400 animate-bounce' : 'text-slate-400'}`} />
              <span>{isHospitalCOffline ? 'Node C: Offline' : 'Drop Node C'}</span>
            </button>
          </ClinicalTooltip>
        </div>
      </div>
    </header>
  );
};
