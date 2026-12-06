import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HomePage } from '@/pages/HomePage';
import { WorkbenchPage } from '@/pages/WorkbenchPage';
import { SessionPage } from '@/pages/SessionPage';
import { DebriefPage } from '@/pages/DebriefPage';
import { RoadmapPage } from '@/pages/RoadmapPage';
import { TrackerPage } from '@/pages/TrackerPage';
import { PlacementPage } from '@/pages/PlacementPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { CharterPage } from '@/pages/CharterPage';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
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
        <Route path="/roadmap" element={<RoadmapPage />} />
        <Route path="/tracker" element={<TrackerPage />} />
        <Route path="/placement" element={<PlacementPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/charter" element={<CharterPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
