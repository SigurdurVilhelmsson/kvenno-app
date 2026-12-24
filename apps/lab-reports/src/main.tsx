import React from 'react';

import ReactDOM from 'react-dom/client';

import { MsalProvider } from '@azure/msal-react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthCallback } from './components/AuthCallback';
import { AuthGuard } from './components/AuthGuard';
import { Paused } from './components/Paused';
import { LAB_REPORTS_PAUSED } from './config/paused';
import { ReportsPage } from './pages/ReportsPage';
import { msalInstance, initializeMsal } from './utils/msalInstance';
import './index.css';

function App() {
  // Get base path from environment or use default
  const basePath = import.meta.env.VITE_BASE_PATH || '/lab-reports';

  // Check if we're on the auth callback route (no basename prefix)
  // This handles the centralized /auth/callback endpoint
  if (window.location.pathname === '/auth/callback') {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
        </Routes>
      </BrowserRouter>
    );
  }

  // One page for everyone. Who is a teacher is decided on the server, by the sign-in, so there
  // is no teacher's address to open; the addresses of the old tool's pages lead here.
  return (
    <BrowserRouter basename={basePath}>
      <AuthGuard>
        <Routes>
          <Route path="/" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthGuard>
    </BrowserRouter>
  );
}

if (LAB_REPORTS_PAUSED) {
  // No sign-in while paused: the page only says so.
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Paused />
    </React.StrictMode>
  );
} else {
  // Initialize MSAL before rendering
  initializeMsal().then(() => {
    ReactDOM.createRoot(document.getElementById('root')!).render(
      <React.StrictMode>
        <MsalProvider instance={msalInstance}>
          <App />
        </MsalProvider>
      </React.StrictMode>
    );
  });
}
