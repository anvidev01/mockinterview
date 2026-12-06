import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { triggerFileDownload } from '@/domains/analytics/engine/reportExporter';
import {
  buildCohortSnapshot,
  buildPlacementCohortCsv,
  PLACEMENT_UPDATED_EVENT,
  placementRepository,
  type CompanyTier,
  type EngineeringBranch,
  type PlacementCohortSnapshot,
  type PlacementFilterState,
} from '@/domains/analytics/repositories/placementRepository';
import { SESSION_UPDATED_EVENT } from '@/domains/interview/repositories/localSessionRepository';
import type { InterviewSessionRecord } from '@/domains/interview/types/interview.types';

export interface UsePlacementAnalyticsResult {
  snapshot: PlacementCohortSnapshot;
  filters: PlacementFilterState;
  setBranchFilter: (branch: EngineeringBranch | 'ALL') => void;
  setTierFilter: (tier: CompanyTier | 'ALL') => void;
  assignBatchDrill: (gapId: string, topic: string) => void;
  exportCohortCsv: () => boolean;
  isLoading: boolean;
}

export function usePlacementAnalytics(): UsePlacementAnalyticsResult {
  const { sessionRepository } = useStudioEngine();

  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSessionRecord | null>(null);
  const [assignedGapIds, setAssignedGapIds] = useState<string[]>(() =>
    placementRepository.loadAssignedGapIds()
  );
  const [filters, setFilters] = useState<PlacementFilterState>({
    branch: 'ALL',
    tier: 'ALL',
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadSessions = useCallback(async () => {
    try {
      const [active, history] = await Promise.all([
        sessionRepository.loadActiveSession(),
        sessionRepository.listSessionHistory
          ? sessionRepository.listSessionHistory()
          : Promise.resolve([]),
      ]);
      setActiveSession(active);
      setSessions(history);
      setAssignedGapIds(placementRepository.loadAssignedGapIds());
    } finally {
      setIsLoading(false);
    }
  }, [sessionRepository]);

  useEffect(() => {
    void loadSessions();

    const handleSessionEvent = () => {
      void loadSessions();
    };
    const handlePlacementEvent = () => {
      setAssignedGapIds(placementRepository.loadAssignedGapIds());
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_UPDATED_EVENT, handleSessionEvent);
      window.addEventListener(PLACEMENT_UPDATED_EVENT, handlePlacementEvent);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener(SESSION_UPDATED_EVENT, handleSessionEvent);
        window.removeEventListener(PLACEMENT_UPDATED_EVENT, handlePlacementEvent);
      }
    };
  }, [loadSessions]);

  const snapshot = useMemo(
    () =>
      buildCohortSnapshot({
        sessions,
        activeSession,
        filters,
        assignedGapIds,
      }),
    [sessions, activeSession, filters, assignedGapIds]
  );

  const setBranchFilter = useCallback((branch: EngineeringBranch | 'ALL') => {
    setFilters((prev) => ({ ...prev, branch }));
  }, []);

  const setTierFilter = useCallback((tier: CompanyTier | 'ALL') => {
    setFilters((prev) => ({ ...prev, tier }));
  }, []);

  const assignBatchDrill = useCallback((gapId: string, topic: string) => {
    const next = placementRepository.assignBatchGapDrill(gapId, topic);
    setAssignedGapIds(next);
  }, []);

  const exportCohortCsv = useCallback(() => {
    const csv = buildPlacementCohortCsv(snapshot);
    const branchSlug = filters.branch.toLowerCase();
    return triggerFileDownload(
      `mocklingo-placement-cohort-${branchSlug}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  }, [snapshot, filters.branch]);

  return {
    snapshot,
    filters,
    setBranchFilter,
    setTierFilter,
    assignBatchDrill,
    exportCohortCsv,
    isLoading,
  };
}
