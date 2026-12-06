/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { StudioEngineServices } from '@/domains/interview/contracts/interview-service.contract';
import { createLocalAdaptiveInterviewer } from '@/domains/interview/engine/adaptiveFollowUp';
import { createLocalGapAnalyzer } from '@/domains/interview/engine/gapAnalyzer';
import { createLocalRubricEvaluator } from '@/domains/interview/engine/rubricScorer';
import { createLocalSessionRepository } from '@/domains/interview/repositories/localSessionRepository';

const StudioEngineContext = createContext<StudioEngineServices | null>(null);

export interface StudioEngineProviderProps {
  children: ReactNode;
  services?: Partial<StudioEngineServices>;
}

export function createDefaultStudioServices(): StudioEngineServices {
  return {
    mode: 'phase1-local-simulation',
    gapAnalyzer: createLocalGapAnalyzer(),
    adaptiveInterviewer: createLocalAdaptiveInterviewer(),
    rubricEvaluator: createLocalRubricEvaluator(),
    sessionRepository: createLocalSessionRepository(),
  };
}

export function StudioEngineProvider({ children, services }: StudioEngineProviderProps) {
  const value = useMemo<StudioEngineServices>(() => {
    const defaults = createDefaultStudioServices();
    return {
      mode: services?.mode ?? defaults.mode,
      gapAnalyzer: services?.gapAnalyzer ?? defaults.gapAnalyzer,
      adaptiveInterviewer: services?.adaptiveInterviewer ?? defaults.adaptiveInterviewer,
      rubricEvaluator: services?.rubricEvaluator ?? defaults.rubricEvaluator,
      sessionRepository: services?.sessionRepository ?? defaults.sessionRepository,
    };
  }, [services]);

  return (
    <StudioEngineContext.Provider value={value}>{children}</StudioEngineContext.Provider>
  );
}

export function useStudioEngine(): StudioEngineServices {
  const ctx = useContext(StudioEngineContext);
  if (!ctx) {
    throw new Error('useStudioEngine must be used within a StudioEngineProvider');
  }
  return ctx;
}
