import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppLayout } from './layouts/AppLayout';
import { PwaUpdatePrompt } from './components/PwaUpdatePrompt';
import { LandingPage } from './pages/LandingPage';
import { HomePage } from './pages/HomePage';
import { ScannerPage } from './pages/ScannerPage';
import { ConfirmationPage } from './pages/ConfirmationPage';
import { ResultPage } from './pages/ResultPage';
import { AlertDatabasePage } from './pages/AlertDatabasePage';
import { AlertDetailPage } from './pages/AlertDetailPage';
import { DatabaseManagementPage } from './pages/DatabaseManagementPage';
import { HoldDetailPage, HoldLogPage } from './pages/HoldLogPage';
import { ScanHistoryPage } from './pages/ScanHistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route path="/app" element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="scan" element={<ScannerPage />} />
            <Route path="confirm/ocr" element={<ConfirmationPage isOcrMode={true} />} />
            <Route path="manual" element={<ConfirmationPage isOcrMode={false} />} />
            <Route path="result" element={<ResultPage />} />
            <Route path="database" element={<AlertDatabasePage />} />
            <Route path="database/:recordId" element={<AlertDetailPage />} />
            <Route path="db-management" element={<DatabaseManagementPage />} />
            <Route path="hold-log" element={<HoldLogPage />} />
            <Route path="hold-log/:holdId" element={<HoldDetailPage />} />
            <Route path="history" element={<ScanHistoryPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="about" element={<AboutPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <PwaUpdatePrompt />
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
