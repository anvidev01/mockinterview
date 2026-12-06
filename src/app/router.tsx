import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HomePage } from '@/pages/HomePage';
import { WorkbenchPage } from '@/pages/WorkbenchPage';
import { SessionPage } from '@/pages/SessionPage';
import { DebriefPage } from '@/pages/DebriefPage';
import { CharterPage } from '@/pages/CharterPage';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/workbench" element={<WorkbenchPage />} />
        <Route path="/session" element={<SessionPage />} />
        <Route path="/debrief" element={<DebriefPage />} />
        <Route path="/charter" element={<CharterPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
