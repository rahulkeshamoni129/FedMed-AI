import React from 'react';
import { useApp } from './context/AppContext';
import { AppSidebar } from './components/navigation/AppSidebar';
import { TopBar } from './components/navigation/TopBar';
import { HomeDashboardView } from './components/modules/HomeDashboardView';
import { FederatedLearningView } from './components/modules/FederatedLearningView';
import { DiseasePredictionView } from './components/modules/DiseasePredictionView';
import { AIExplainabilityView } from './components/modules/AIExplainabilityView';
import { ModelEvaluationView } from './components/modules/ModelEvaluationView';
import { PrivacyReportsView } from './components/modules/PrivacyReportsView';
import { DeveloperToolsView } from './components/modules/DeveloperToolsView';
import { AlertCircle, Home } from 'lucide-react';

export const NotFoundView: React.FC = () => {
  const { setActiveModule, theme } = useApp();
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6 space-y-4">
      <div className={`p-4 rounded-2xl border ${
        theme === 'light' ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#E11D48]' : 'bg-rose-950/40 border-rose-800 text-rose-400'
      }`}>
        <AlertCircle className="w-12 h-12 mx-auto" />
      </div>
      <h1 className="text-2xl font-bold font-mono">404 — Route Not Found</h1>
      <p className={`max-w-md text-xs font-sans leading-relaxed ${
        theme === 'light' ? 'text-[#526176]' : 'text-slate-400'
      }`}>
        The requested URL path does not correspond to a valid module in the FedMed AI research platform. Please return to the primary navigation.
      </p>
      <button
        onClick={() => setActiveModule('dashboard')}
        className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#0891B2] hover:bg-[#0E7490] text-white shadow-md transition-all"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Return to Home Dashboard</span>
      </button>
    </div>
  );
};

export const MainDashboard: React.FC = () => {
  const { activeModule, theme } = useApp();

  // Render the exact single page selected
  const renderActivePage = () => {
    switch (activeModule) {
      case 'dashboard':
      case 'home':
        return <HomeDashboardView />;
      case 'federated-learning':
      case 'orchestrator':
      case 'federation':
        return <FederatedLearningView />;
      case 'prediction':
      case 'decision_support':
        return <DiseasePredictionView />;
      case 'explainability':
      case 'shap_xai':
        return <AIExplainabilityView />;
      case 'evaluation':
      case 'benchmark':
        return <ModelEvaluationView />;
      case 'privacy-reports':
      case 'privacy_defense':
      case 'physician_report':
        return <PrivacyReportsView />;
      case 'developer-tools':
      case 'logs_api':
        return <DeveloperToolsView />;
      default:
        return <NotFoundView />;
    }
  };

  return (
    <div className={`flex h-screen font-sans overflow-hidden transition-colors duration-200 ${
      theme === 'light' ? 'bg-[#F4F7FB] text-[#172033]' : 'bg-slate-950 text-slate-100'
    }`}>
      {/* Persistent Left Sidebar Navigation */}
      <AppSidebar />

      {/* Main Content Area with Top Header */}
      <div className={`flex-1 flex flex-col h-full overflow-hidden ${
        theme === 'light' ? 'bg-[#F4F7FB]' : 'bg-slate-950'
      }`}>
        {/* Top Header Bar */}
        <TopBar />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          <div className="max-w-6xl mx-auto">
            {renderActivePage()}
          </div>
        </main>

        {/* Clean Footer */}
        <footer className={`h-9 border-t px-6 flex items-center justify-between text-[11px] font-mono transition-colors ${
          theme === 'light' 
            ? 'border-[#E2E8F0] bg-[#FFFFFF] text-[#526176]' 
            : 'border-slate-900 bg-slate-950 text-slate-500'
        }`}>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>FedMed AI Research Platform • PyTorch In-Process Federated Simulation (FedAvg + RDP)</span>
          </div>
          <div>
            <span>Academic Research Software Prototype • Privacy-Preserving Architecture (No Raw Patient Data Exchange)</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

export function App() {
  return <MainDashboard />;
}

export default App;
