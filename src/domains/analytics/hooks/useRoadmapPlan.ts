import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import {
  computeReadinessMetrics,
  type ReadinessMetrics,
} from '@/domains/analytics/engine/readinessGamifier';
import {
  buildPersonalizedRoadmap,
  type PersonalizedRoadmapPlan,
} from '@/domains/analytics/engine/roadmapEngine';
import {
  ROADMAP_UPDATED_EVENT,
  roadmapRepository,
  type RoadmapPersistenceState,
} from '@/domains/analytics/repositories/roadmapRepository';
import { SESSION_UPDATED_EVENT } from '@/domains/interview/repositories/localSessionRepository';
import type { InterviewSessionRecord } from '@/domains/interview/types/interview.types';

export interface UseRoadmapPlanResult {
  plan: PersonalizedRoadmapPlan;
  readiness: ReadinessMetrics;
  isLoading: boolean;
  toggleTask: (taskId: string) => void;
  assignTopic: (topic: string) => void;
  resetProgress: () => void;
  refresh: () => Promise<void>;
}

export function useRoadmapPlan(): UseRoadmapPlanResult {
  const { sessionRepository } = useStudioEngine();

  const [sessions, setSessions] = useState<InterviewSessionRecord[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSessionRecord | null>(null);
  const [persisted, setPersisted] = useState<RoadmapPersistenceState>(() =>
    roadmapRepository.loadState()
  );
  const [isLoading, setIsLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [active, history] = await Promise.all([
        sessionRepository.loadActiveSession(),
        sessionRepository.listSessionHistory ? sessionRepository.listSessionHistory() : Promise.resolve([]),
      ]);
      setActiveSession(active);
      setSessions(history);
      setPersisted(roadmapRepository.loadState());
    } finally {
      setIsLoading(false);
    }
  }, [sessionRepository]);

  useEffect(() => {
    void loadAll();

    const handleSessionEvent = () => {
      void loadAll();
    };
    const handleRoadmapEvent = () => {
      setPersisted(roadmapRepository.loadState());
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_UPDATED_EVENT, handleSessionEvent);
      window.addEventListener(ROADMAP_UPDATED_EVENT, handleRoadmapEvent);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener(SESSION_UPDATED_EVENT, handleSessionEvent);
        window.removeEventListener(ROADMAP_UPDATED_EVENT, handleRoadmapEvent);
      }
    };
  }, [loadAll]);

  const plan = useMemo(
    () =>
      buildPersonalizedRoadmap({
        sessions,
        activeSession,
        completedTaskIds: persisted.completedTaskIds,
        assignedTopics: persisted.assignedTopics,
      }),
    [sessions, activeSession, persisted.completedTaskIds, persisted.assignedTopics]
  );

  const readiness = useMemo(
    () =>
      computeReadinessMetrics({
        sessions,
        activeSession,
        completedTaskIds: persisted.completedTaskIds,
        totalRoadmapTasks: plan.totalTasks,
      }),
    [sessions, activeSession, persisted.completedTaskIds, plan.totalTasks]
  );

  const toggleTask = useCallback((taskId: string) => {
    const next = roadmapRepository.toggleTaskCompletion(taskId);
    setPersisted(next);
  }, []);

  const assignTopic = useCallback((topic: string) => {
    const next = roadmapRepository.assignTopic(topic);
    setPersisted(next);
  }, []);

  const resetProgress = useCallback(() => {
    roadmapRepository.clearState();
    setPersisted(roadmapRepository.loadState());
  }, []);

  return {
    plan,
    readiness,
    isLoading,
    toggleTask,
    assignTopic,
    resetProgress,
    refresh: loadAll,
  };
}
