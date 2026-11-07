import React from 'react';
import { 
  LayoutDashboard,
  Network, 
  Layers, 
  Stethoscope, 
  Sparkles, 
  BarChart3, 
  ShieldAlert, 
  FileText, 
  Terminal
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ModuleTab } from '../../types';

interface TabItem {
  id: ModuleTab;
  code: string;
  shortLabel: string;
  fullTitle: string;
  icon: React.ReactNode;
}

export const ModuleTabBar: React.FC = () => {
  const { activeModule, setActiveModule } = useApp();

  const tabs: TabItem[] = [
    {
      id: 'home',
      code: 'HOME',
      shortLabel: 'Overview',
      fullTitle: 'Platform Central Overview',
      icon: <LayoutDashboard className="w-3.5 h-3.5" />
    },
    {
      id: 'orchestrator',
      code: 'M1',
      shortLabel: 'Orchestrator',
      fullTitle: 'Global Orchestrator & Federated Convergence Cockpit',
      icon: <Network className="w-3.5 h-3.5" />
    },
    {
      id: 'federation',
      code: 'M2',
      shortLabel: 'Node Federation',
      fullTitle: 'Hospital Node Federation & Non-IID Inspector',
      icon: <Layers className="w-3.5 h-3.5" />
    },
    {
      id: 'decision_support',
      code: 'M3',
      shortLabel: 'Decision Support',
      fullTitle: 'Clinical Decision Support / Patient Risk Predictor',
      icon: <Stethoscope className="w-3.5 h-3.5" />
    },
    {
      id: 'shap_xai',
      code: 'M4',
      shortLabel: 'SHAP Transparency',
      fullTitle: 'Explainable AI / SHAP Transparency',
      icon: <Sparkles className="w-3.5 h-3.5" />
    },
    {
      id: 'benchmark',
      code: 'M5',
      shortLabel: 'Research Benchmark',
      fullTitle: 'Research Benchmark & Fairness Audit',
      icon: <BarChart3 className="w-3.5 h-3.5" />
    },
    {
      id: 'privacy_defense',
      code: 'M6',
      shortLabel: 'Privacy Defense',
      fullTitle: 'Privacy Defense & Reconstruction Resilience',
      icon: <ShieldAlert className="w-3.5 h-3.5" />
    },
    {
      id: 'physician_report',
      code: 'M7',
      shortLabel: 'Physician Report',
      fullTitle: 'Physician Report & Audit Trail',
      icon: <FileText className="w-3.5 h-3.5" />
    },
    {
      id: 'logs_api',
      code: 'M8',
      shortLabel: 'Logs & OpenAPI',
      fullTitle: 'Live System Logs & OpenAPI Sandbox',
      icon: <Terminal className="w-3.5 h-3.5" />
    }
  ];

  return (
    <nav aria-label="Module Navigation" className="w-full bg-slate-900/90 border-b border-slate-800 px-4 py-1.5 overflow-x-auto scrollbar-none">
      <div className="flex items-center gap-1.5 min-w-max">
        {tabs.map(tab => {
          const isActive = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveModule(tab.id)}
              title={tab.fullTitle}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 border ${
                isActive
                  ? 'bg-slate-800 text-cyan-300 border-cyan-500/50 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border-transparent'
              }`}
            >
              <div className={`p-1 rounded ${isActive ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-400'}`}>
                {tab.icon}
              </div>
              <div className="flex items-center gap-1.5 text-left">
                <span className={`text-[10px] font-mono px-1 rounded font-bold ${
                  isActive ? 'bg-cyan-950 text-cyan-300' : 'text-slate-500'
                }`}>
                  {tab.code}
                </span>
                <span className="font-semibold tracking-wide">
                  {tab.shortLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
