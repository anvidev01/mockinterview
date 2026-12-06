import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ApplicationStage } from '@/domains/interview/types/interview.types';
import {
  applicationTrackerRepository,
  JOB_TRACKER_UPDATED_EVENT,
  type CreateJobApplicationInput,
  type JobApplicationRecord,
} from '@/domains/resume/repositories/applicationTrackerRepository';

export interface UseJobTrackerResult {
  applications: JobApplicationRecord[];
  stageCounts: Record<ApplicationStage, number>;
  createApplication: (input: CreateJobApplicationInput) => JobApplicationRecord;
  updateApplication: (id: string, patch: Partial<JobApplicationRecord>) => void;
  updateStage: (id: string, stage: ApplicationStage) => void;
  removeApplication: (id: string) => void;
  linkSession: (id: string, sessionId: string, readinessScore: number) => void;
  resetSeeds: () => void;
}

const STAGES: ApplicationStage[] = ['saved', 'applied', 'oa', 'interview', 'offer', 'rejected'];

export function useJobTracker(): UseJobTrackerResult {
  const [applications, setApplications] = useState<JobApplicationRecord[]>(() =>
    applicationTrackerRepository.list()
  );

  const refresh = useCallback(() => {
    setApplications(applicationTrackerRepository.list());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener(JOB_TRACKER_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener(JOB_TRACKER_UPDATED_EVENT, refresh);
    };
  }, [refresh]);

  const stageCounts = useMemo(() => {
    const counts: Record<ApplicationStage, number> = {
      saved: 0,
      applied: 0,
      oa: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };
    for (const app of applications) {
      if (STAGES.includes(app.stage)) {
        counts[app.stage] += 1;
      }
    }
    return counts;
  }, [applications]);

  const createApplication = useCallback((input: CreateJobApplicationInput) => {
    const created = applicationTrackerRepository.create(input);
    setApplications(applicationTrackerRepository.list());
    return created;
  }, []);

  const updateApplication = useCallback((id: string, patch: Partial<JobApplicationRecord>) => {
    applicationTrackerRepository.update(id, patch);
    setApplications(applicationTrackerRepository.list());
  }, []);

  const updateStage = useCallback((id: string, stage: ApplicationStage) => {
    applicationTrackerRepository.updateStage(id, stage);
    setApplications(applicationTrackerRepository.list());
  }, []);

  const removeApplication = useCallback((id: string) => {
    applicationTrackerRepository.remove(id);
    setApplications(applicationTrackerRepository.list());
  }, []);

  const linkSession = useCallback((id: string, sessionId: string, readinessScore: number) => {
    applicationTrackerRepository.linkSession(id, sessionId, readinessScore);
    setApplications(applicationTrackerRepository.list());
  }, []);

  const resetSeeds = useCallback(() => {
    const seeded = applicationTrackerRepository.resetSeeds();
    setApplications(seeded);
  }, []);

  return {
    applications,
    stageCounts,
    createApplication,
    updateApplication,
    updateStage,
    removeApplication,
    linkSession,
    resetSeeds,
  };
}
