import React, { useEffect, useState } from 'react';
import { ThemeProvider } from './ThemeContext';

import LandingPage           from './pages/LandingPage';
import AppLayout             from './components/AppLayout';
import Dashboard             from './pages/Dashboard';
import InvestigationWorkspace from './pages/InvestigationWorkspace';
import HistoryPage           from './pages/HistoryPage';
import SavedReportsPage      from './pages/SavedReportsPage';
import EvidenceExplorerPage  from './pages/EvidenceExplorerPage';
import BenchmarksPage        from './pages/BenchmarksPage';
import ReverseImageSearchPage from './pages/ReverseImageSearchPage';
import SettingsPage          from './pages/SettingsPage';
import HelpPage              from './pages/HelpPage';

/* ------------------------------------------------------------------ */
/* Lightweight hash router                                             */
/* ------------------------------------------------------------------ */
function getHash() {
  return window.location.hash.replace(/^#/, '') || '/';
}

function AppShell() {
  const [hash, setHash]           = useState(getHash);
  const [activeView, setActiveView] = useState('dashboard');
  const [apiStatus, setApiStatus]   = useState('connecting');

  // Listen for hash changes (Back button)
  useEffect(() => {
    const onHash = () => setHash(getHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Health-check
  useEffect(() => {
    fetch('/api/v1/health')
      .then(r => r.json())
      .then(() => setApiStatus('online'))
      .catch(() => setApiStatus('offline'));
  }, []);

  const navigate = (path) => {
    window.location.hash = path;
    setHash(path);
  };

  /* ---- Landing page ---- */
  if (!hash.startsWith('/app')) {
    return (
      <LandingPage
        onEnterApp={() => {
          navigate('/app');
          setActiveView('dashboard');
        }}
      />
    );
  }

  /* ---- App shell ---- */
  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <Dashboard
            apiStatus={apiStatus}
            onNewInvestigation={() => setActiveView('investigate')}
          />
        );
      case 'investigate':
      case 'forensics':
        return <InvestigationWorkspace />;
      case 'history':
        return (
          <HistoryPage
            onNewInvestigation={() => setActiveView('investigate')}
          />
        );
      case 'saved':
        return <SavedReportsPage />;
      case 'reverse-image':
        return <ReverseImageSearchPage />;
      case 'evidence':
        return <EvidenceExplorerPage />;
      case 'benchmarks':
        return <BenchmarksPage />;
      case 'settings':
        return <SettingsPage />;
      case 'help':
        return <HelpPage />;
      default:
        return (
          <Dashboard
            apiStatus={apiStatus}
            onNewInvestigation={() => setActiveView('investigate')}
          />
        );
    }
  };

  return (
    <AppLayout
      activeView={activeView}
      onViewChange={setActiveView}
      apiStatus={apiStatus}
    >
      {renderView()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  );
}
