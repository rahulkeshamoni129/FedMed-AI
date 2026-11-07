import React from 'react';
import {
  Building2,
  Server,
  UserCheck,
  Stethoscope,
  Play,
  Loader2,
  ShieldCheck,
  Radio,
  AlertTriangle,
  Sun,
  Moon
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PersonaType } from '../../types';

export const TopBar: React.FC = () => {
  const {
    activePersona,
    setActivePersona,
    activeModule,
    currentRound,
    maxRounds,
    isSimulatingRound,
    simulateLiveRound,
    differentialPrivacyEnabled,
    toggleDifferentialPrivacy,
    dpEpsilon,
    isHospitalCOffline,
    useLiveBackend,
    nodes,
    theme,
    setTheme
  } = useApp();

  const personas: { id: PersonaType; label: string; icon: React.ReactNode }[] = [
    {
      id: 'central_server',
      label: 'FedAvg Central Aggregator',
      icon: <Server className="w-3.5 h-3.5 text-cyan-400" />
    },
    {
      id: 'hospital_a',
      label: 'Hospital A (Cardio)',
      icon: <Building2 className="w-3.5 h-3.5 text-teal-400" />
    },
    {
      id: 'hospital_b',
      label: 'Hospital B (Metro)',
      icon: <Building2 className="w-3.5 h-3.5 text-indigo-400" />
    },
    {
      id: 'hospital_c',
      label: 'Hospital C (Rural)',
      icon: <Building2 className="w-3.5 h-3.5 text-amber-400" />
    },
    {
      id: 'clinician',
      label: 'Clinician Portal',
      icon: <Stethoscope className="w-3.5 h-3.5 text-cyan-300" />
    }
  ];

  const onlineNodesCount = nodes.filter(n => n.status !== 'offline').length;

  return (
    <header className={`h-14 border-b px-6 flex items-center justify-between gap-4 select-none transition-colors duration-200 ${theme === 'light'
        ? 'bg-[#FFFFFF] border-[#E2E8F0] shadow-sm'
        : 'bg-slate-900/90 border-slate-800 backdrop-blur-md'
      }`}>
      {/* Left: Persona Switcher Pills (relevant on Federated Learning & Hospital-Specific views) */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
        {(activeModule === 'federated-learning' || activeModule === 'orchestrator' || activeModule === 'federation' || activeModule === 'dashboard' || activeModule === 'home') ? (
          <>
            <span className={`text-[11px] font-mono uppercase hidden xl:inline font-bold ${theme === 'light' ? 'text-[#718096]' : 'text-slate-400'}`}>
              Perspective:
            </span>
            {personas.map(p => {
              const isActive = activePersona === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setActivePersona(p.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${isActive
                      ? theme === 'light'
                        ? 'bg-[#ECFEFF] text-[#0891B2] border border-[#A5F3FC] shadow-sm font-semibold'
                        : 'bg-slate-800 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : theme === 'light'
                        ? 'text-[#526176] hover:text-[#172033] hover:bg-[#F4F7FB] border border-transparent'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                    }`}
                >
                  {p.icon}
                  <span>{p.label}</span>
                </button>
              );
            })}
          </>
        ) : (
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className={`px-2 py-0.5 rounded border text-[11px] ${
              theme === 'light' 
                ? 'bg-[#F8FAFC] text-[#526176] border-[#E2E8F0]' 
                : 'bg-slate-900 text-slate-400 border-slate-800'
            }`}>
              Active Module: <strong className={theme === 'light' ? 'text-[#0891B2]' : 'text-cyan-300'}>{activeModule.replace('-', ' ').toUpperCase()}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Right Controls: Status & Simulate Round Action */}
      <div className="flex items-center gap-3">
        {/* Environment Status Badge */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono">
          {useLiveBackend ? (
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-medium border ${theme === 'light'
                ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
                : 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
              }`}>
              <Radio className="w-2.5 h-2.5 animate-pulse text-emerald-500" />
              Live API
            </span>
          ) : (
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border ${theme === 'light'
                ? 'bg-[#F8FAFC] text-[#718096] border-[#E2E8F0]'
                : 'bg-slate-950 text-slate-400 border border-slate-800'
              }`}>
              Simulation Mode
            </span>
          )}
        </div>

        {/* Theme Toggle Button */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${theme === 'light'
              ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#172033] hover:bg-[#ECFEFF] hover:border-[#A5F3FC] shadow-sm'
              : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 text-slate-300'
            }`}
          title={`Switch to ${theme === 'dark' ? 'Clinical Light' : 'Deep Space Dark'} Mode`}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline font-medium">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#0891B2]" />
              <span className="hidden md:inline font-medium">Dark</span>
            </>
          )}
        </button>

        {/* DP status toggle button */}
        <button
          onClick={toggleDifferentialPrivacy}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono border transition-colors ${differentialPrivacyEnabled
              ? theme === 'light'
                ? 'bg-[#F0FDFA] border-[#5EEAD4] text-[#0D9488] shadow-sm'
                : 'bg-teal-950/60 border-teal-500/40 text-teal-300'
              : theme === 'light'
                ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#E11D48]'
                : 'bg-rose-950/50 border-rose-800 text-rose-300'
            }`}
          title="Differential Privacy: Target ε=1.20 | Click to toggle DP-SGD"
        >
          <ShieldCheck className={`w-3.5 h-3.5 ${theme === 'light' ? 'text-[#0D9488]' : 'text-teal-400'}`} />
          <span className="font-semibold">DP Target ε={dpEpsilon}</span>
        </button>

        {/* Context-Aware Simulate Round Action (prominent in Federated Learning module) */}
        {(activeModule === 'federated-learning' || activeModule === 'orchestrator' || activeModule === 'federation') && (
          <button
            onClick={simulateLiveRound}
            disabled={isSimulatingRound || currentRound >= maxRounds}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-[#0891B2] hover:bg-[#0E7490] text-white transition-all shadow-sm glow-cyan disabled:opacity-50"
          >
            {isSimulatingRound ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin text-cyan-200" />
                <span>Round {currentRound + 1}...</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>Simulate Round ({currentRound}/{maxRounds})</span>
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
};

