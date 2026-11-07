import React from 'react';
import { 
  LayoutDashboard, 
  Network, 
  Stethoscope, 
  Sparkles, 
  BarChart3, 
  ShieldCheck, 
  Terminal, 
  Activity, 
  ChevronRight,
  Sun,
  Moon,
  Building2,
  Server
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppPage, FLNode } from '../../types';

interface SidebarProps {
  collapsed?: boolean;
}

export const AppSidebar: React.FC<SidebarProps> = () => {
  const { 
    activeModule, 
    setActiveModule, 
    nodes, 
    currentRound, 
    useLiveBackend,
    theme,
    setTheme
  } = useApp();

  const mainPages: {
    id: AppPage;
    label: string;
    description: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'dashboard',
      label: 'Home Dashboard',
      description: 'System overview & hospital network',
      icon: <LayoutDashboard className="w-4 h-4" />
    },
    {
      id: 'federated-learning',
      label: 'Federated Learning',
      description: 'Multi-node FedAvg training',
      icon: <Network className="w-4 h-4" />
    },
    {
      id: 'prediction',
      label: 'Disease Prediction',
      description: 'Biometrics & patient risk tier',
      icon: <Stethoscope className="w-4 h-4" />
    },
    {
      id: 'explainability',
      label: 'AI Explainability',
      description: 'SHAP feature contributions',
      icon: <Sparkles className="w-4 h-4" />
    },
    {
      id: 'evaluation',
      label: 'Model Evaluation',
      description: 'Benchmarking & fairness audit',
      icon: <BarChart3 className="w-4 h-4" />
    },
    {
      id: 'privacy-reports',
      label: 'Privacy & Reports',
      description: 'Differential privacy & PDF export',
      icon: <ShieldCheck className="w-4 h-4" />
    }
  ];

  const devPages: {
    id: AppPage;
    label: string;
    description: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'developer-tools',
      label: 'Developer Tools',
      description: 'API sandbox & telemetry logs',
      icon: <Terminal className="w-4 h-4" />
    }
  ];

  const onlineNodes = nodes.filter((n: FLNode) => n.status !== 'offline').length;

  return (
    <aside className={`w-64 flex-shrink-0 flex flex-col justify-between select-none transition-colors duration-200 ${
      theme === 'light'
        ? 'bg-[#FFFFFF] border-r border-[#E2E8F0] shadow-sm'
        : 'bg-slate-900/95 border-r border-slate-800'
    }`}>
      {/* Brand Header */}
      <div>
        <div className={`p-4 border-b flex items-center justify-between transition-colors ${
          theme === 'light' ? 'border-[#E5EAF1]' : 'border-slate-800'
        }`}>
          <div 
            onClick={() => setActiveModule('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
              theme === 'light'
                ? 'bg-[#ECFEFF] border border-[#A5F3FC] shadow-sm group-hover:scale-105'
                : 'bg-gradient-to-br from-cyan-500/20 via-teal-500/10 to-indigo-500/20 border border-cyan-500/40 glow-cyan group-hover:scale-105'
            }`}>
              <Activity className="w-5 h-5 text-[#0891B2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className={`font-extrabold text-base tracking-tight transition-colors ${
                  theme === 'light' 
                    ? 'text-[#172033] group-hover:text-[#0891B2]' 
                    : 'text-white group-hover:text-cyan-300'
                }`}>
                  FedMed AI
                </span>
                <span className={`text-[9px] font-mono uppercase px-1 rounded border ${
                  theme === 'light'
                    ? 'bg-[#ECFEFF] text-[#0891B2] border-[#A5F3FC]'
                    : 'bg-cyan-950 text-cyan-300 border-cyan-800/40'
                }`}>
                  SaMD
                </span>
              </div>
              <p className={`text-[11px] truncate max-w-[150px] ${
                theme === 'light' ? 'text-[#526176]' : 'text-slate-400'
              }`}>
                Clinical Federated AI
              </p>
            </div>
          </div>
        </div>

        {/* Primary Navigation Section */}
        <div className="p-3">
          <div className={`text-[10px] uppercase font-mono tracking-wider px-3 py-1.5 font-bold ${
            theme === 'light' ? 'text-[#718096]' : 'text-slate-400'
          }`}>
            Main Platform
          </div>

          <nav className="space-y-1">
            {mainPages.map(page => {
              const isActive = activeModule === page.id || (page.id === 'dashboard' && activeModule === 'home');
              return (
                <button
                  key={page.id}
                  onClick={() => setActiveModule(page.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    isActive
                      ? theme === 'light'
                        ? 'bg-[#ECFEFF] text-[#0891B2] border border-[#A5F3FC] shadow-sm font-semibold'
                        : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-sm'
                      : theme === 'light'
                        ? 'text-[#526176] hover:text-[#172033] hover:bg-[#F4F7FB] border border-transparent'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className={
                      isActive 
                        ? theme === 'light' ? 'text-[#0891B2]' : 'text-cyan-400'
                        : theme === 'light' ? 'text-[#718096] group-hover:text-[#0891B2]' : 'text-slate-400 group-hover:text-slate-200'
                    }>
                      {page.icon}
                    </span>
                    <div>
                      <div className={`font-semibold text-xs leading-none mb-1 ${
                        isActive
                          ? theme === 'light' ? 'text-[#0891B2]' : 'text-cyan-300'
                          : theme === 'light' ? 'text-[#172033]' : 'text-white'
                      }`}>
                        {page.label}
                      </div>
                      <div className={`text-[10px] font-sans leading-none truncate max-w-[140px] ${
                        theme === 'light' ? 'text-[#718096]' : 'text-slate-400'
                      }`}>
                        {page.description}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 ${
                      theme === 'light' ? 'text-[#0891B2]' : 'text-cyan-400'
                    }`} />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Secondary Developer Tools Section */}
          <div className={`text-[10px] uppercase font-mono tracking-wider px-3 pt-5 pb-1.5 font-bold ${
            theme === 'light' ? 'text-[#718096]' : 'text-slate-400'
          }`}>
            Secondary / Engineering
          </div>

          <nav className="space-y-1">
            {devPages.map(page => {
              const isActive = activeModule === page.id;
              return (
                <button
                  key={page.id}
                  onClick={() => setActiveModule(page.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                    isActive
                      ? theme === 'light'
                        ? 'bg-[#FAF5FF] text-[#7C3AED] border border-[#DDD6FE] shadow-sm font-semibold'
                        : 'bg-purple-500/15 text-purple-300 border border-purple-500/30 shadow-sm'
                      : theme === 'light'
                        ? 'text-[#526176] hover:text-[#172033] hover:bg-[#F4F7FB] border border-transparent'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className={
                      isActive 
                        ? theme === 'light' ? 'text-[#7C3AED]' : 'text-purple-400'
                        : theme === 'light' ? 'text-[#718096] group-hover:text-[#7C3AED]' : 'text-slate-400 group-hover:text-slate-200'
                    }>
                      {page.icon}
                    </span>
                    <div>
                      <div className={`font-semibold text-xs leading-none mb-1 ${
                        isActive
                          ? theme === 'light' ? 'text-[#7C3AED]' : 'text-purple-300'
                          : theme === 'light' ? 'text-[#172033]' : 'text-white'
                      }`}>
                        {page.label}
                      </div>
                      <div className={`text-[10px] font-sans leading-none truncate max-w-[140px] ${
                        theme === 'light' ? 'text-[#718096]' : 'text-slate-400'
                      }`}>
                        {page.description}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <ChevronRight className={`w-3.5 h-3.5 flex-shrink-0 ${
                      theme === 'light' ? 'text-[#7C3AED]' : 'text-purple-400'
                    }`} />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Sidebar Footer Status Card */}
      <div className={`p-3 border-t space-y-2 transition-colors ${
        theme === 'light' ? 'border-[#E5EAF1] bg-[#FFFFFF]' : 'border-slate-800'
      }`}>
        <div className={`p-2.5 rounded-xl text-[11px] font-mono space-y-1.5 border transition-colors ${
          theme === 'light'
            ? 'bg-[#F8FAFC] border-[#E2E8F0] shadow-sm'
            : 'bg-slate-950/80 border-slate-800'
        }`}>
          <div className="flex justify-between items-center">
            <span className={theme === 'light' ? 'text-[#526176]' : 'text-slate-400'}>Nodes Status:</span>
            <span className={onlineNodes === 4 ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-amber-600 dark:text-amber-400 font-bold"}>
              {onlineNodes} / 4 Active
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className={theme === 'light' ? 'text-[#526176]' : 'text-slate-400'}>FL Round:</span>
            <span className={theme === 'light' ? 'text-[#0891B2] font-bold' : 'text-cyan-300 font-bold'}>
              Round {currentRound}/10
            </span>
          </div>
          <div className={`flex justify-between items-center pt-1 border-t ${
            theme === 'light' ? 'border-[#E2E8F0]' : 'border-slate-850'
          }`}>
            <span className={theme === 'light' ? 'text-[#526176]' : 'text-slate-400'}>Backend:</span>
            <span className={useLiveBackend ? (theme === 'light' ? "text-emerald-600 font-semibold" : "text-emerald-400 font-semibold") : (theme === 'light' ? "text-[#718096]" : "text-slate-400")}>
              {useLiveBackend ? "Live API" : "Simulated"}
            </span>
          </div>
        </div>

        {/* Theme and Mode Bar */}
        <div className={`flex items-center justify-between text-xs px-1 ${
          theme === 'light' ? 'text-[#526176]' : 'text-slate-400'
        }`}>
          <span className="text-[10px] font-mono">v1.7.4 Clinical FL</span>
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className={`p-1.5 rounded-lg border transition-all flex items-center gap-1.5 text-[11px] font-mono font-medium ${
              theme === 'light'
                ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#172033] hover:bg-[#ECFEFF] hover:border-[#A5F3FC]'
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Toggle Clinical Theme"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#0891B2]" />}
            <span className="capitalize">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
