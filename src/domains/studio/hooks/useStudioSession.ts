import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import {
  framePromptForFormat,
  getFormatConfig,
  type FormatCatalogEntry,
} from '@/domains/studio/catalog/formatCatalog';
import {
  getLocaleCoachingDisplay,
  getLocaleConfig,
  type LocaleCatalogEntry,
} from '@/domains/studio/catalog/localeCatalog';
import {
  applyPersonalityProbeFraming,
  getPersonalityConfig,
  type PersonalityCatalogEntry,
} from '@/domains/studio/catalog/personalityCatalog';
import {
  detectBandwidthState,
  subscribeBandwidthChanges,
  type BandwidthState,
} from '@/domains/studio/engine/bandwidthDetector';
import {
  applyDifficultyFraming,
  computeNextDifficulty,
  getDifficultyConfig,
  type DifficultyConfig,
  type DifficultyTransition,
} from '@/domains/studio/engine/difficultyEngine';
import type {
  AnswerAttempt,
  CodingArtifact,
  DifficultyLevel,
  InterviewQuestion,
  InterviewSessionRecord,
  PresentationTelemetry,
  SessionDeliveryMode,
  SessionStudioConfig,
  TranscriptSegment,
  WhiteboardArtifact,
} from '@/domains/interview/types/interview.types';

export const DEFAULT_STUDIO_CONFIG: SessionStudioConfig = {
  formatId: 'behavioral',
  personality: 'supportive-mentor',
  difficulty: 'standard',
  deliveryMode: 'avatar',
  locale: 'en-IN',
  bilingualEvalMode: 'bilingual-coaching',
};

function deriveInitialStudioConfig(session: InterviewSessionRecord | null): SessionStudioConfig {
  if (!session) {
    return DEFAULT_STUDIO_CONFIG;
  }
  const existing = session.studioConfig;
  const inferredFormat =
    existing?.formatId ??
    session.profile.formatId ??
    (session.profile.roundType === 'technical'
      ? 'technical'
      : session.profile.roundType === 'managerial'
        ? 'managerial'
        : 'behavioral');

  return {
    formatId: inferredFormat,
    personality: existing?.personality ?? DEFAULT_STUDIO_CONFIG.personality,
    difficulty: existing?.difficulty ?? DEFAULT_STUDIO_CONFIG.difficulty,
    deliveryMode: existing?.deliveryMode ?? DEFAULT_STUDIO_CONFIG.deliveryMode,
    locale: existing?.locale ?? session.profile.practiceLocale ?? DEFAULT_STUDIO_CONFIG.locale,
    bilingualEvalMode:
      existing?.bilingualEvalMode ?? DEFAULT_STUDIO_CONFIG.bilingualEvalMode,
    targetCompany: existing?.targetCompany ?? session.profile.targetCompany,
  };
}

export interface EnrichAttemptPayload {
  attemptId: string;
  difficultyAtTurn: DifficultyLevel;
  transcriptSegments: TranscriptSegment[];
  telemetry: PresentationTelemetry;
  codingArtifact?: CodingArtifact | null;
  whiteboardArtifact?: WhiteboardArtifact | null;
}

export interface UseStudioSessionResult {
  studioConfig: SessionStudioConfig;
  effectiveDeliveryMode: SessionDeliveryMode;
  bandwidthState: BandwidthState;
  manualDataSaver: boolean;
  setManualDataSaver: (enabled: boolean) => void;
  updateStudioConfig: (patch: Partial<SessionStudioConfig>) => Promise<void>;
  formatConfig: FormatCatalogEntry;
  personalityConfig: PersonalityCatalogEntry;
  localeConfig: LocaleCatalogEntry;
  difficultyConfig: DifficultyConfig;
  difficultyTransition: DifficultyTransition;
  localeCoaching: ReturnType<typeof getLocaleCoachingDisplay>;
  frameQuestion: (question: InterviewQuestion) => string;
  frameFollowUpProbe: (probeQuestion: string) => string;
  pendingCodingArtifact: CodingArtifact | null;
  setPendingCodingArtifact: (artifact: CodingArtifact | null) => void;
  pendingWhiteboardArtifact: WhiteboardArtifact | null;
  setPendingWhiteboardArtifact: (artifact: WhiteboardArtifact | null) => void;
  enrichAttemptArtifacts: (payload: EnrichAttemptPayload) => Promise<AnswerAttempt | null>;
}

export function useStudioSession(
  session: InterviewSessionRecord | null
): UseStudioSessionResult {
  const { sessionRepository } = useStudioEngine();

  const [localConfig, setLocalConfig] = useState<SessionStudioConfig>(() =>
    deriveInitialStudioConfig(session)
  );
  const [syncedSessionId, setSyncedSessionId] = useState<string | null>(
    () => session?.id ?? null
  );
  const [manualDataSaver, setManualDataSaver] = useState<boolean>(
    () => session?.studioConfig?.deliveryMode === 'low-bandwidth'
  );
  const [bandwidthTick, setBandwidthTick] = useState(0);
  const [pendingCodingArtifact, setPendingCodingArtifact] = useState<CodingArtifact | null>(null);
  const [pendingWhiteboardArtifact, setPendingWhiteboardArtifact] =
    useState<WhiteboardArtifact | null>(null);

  const resolvedConfig = useMemo(() => {
    if (session && syncedSessionId !== session.id) {
      return deriveInitialStudioConfig(session);
    }
    return localConfig;
  }, [session, syncedSessionId, localConfig]);

  useEffect(() => {
    if (!session) return;
    setLocalConfig(deriveInitialStudioConfig(session));
    setSyncedSessionId(session.id);
    if (session.studioConfig?.deliveryMode === 'low-bandwidth') {
      setManualDataSaver(true);
    }
  }, [session]);

  useEffect(() => {
    return subscribeBandwidthChanges(() => {
      setBandwidthTick((tick) => tick + 1);
    });
  }, []);

  const bandwidthState = useMemo(() => {
    void bandwidthTick;
    return detectBandwidthState(manualDataSaver);
  }, [manualDataSaver, bandwidthTick]);

  const effectiveDeliveryMode: SessionDeliveryMode = bandwidthState.isLowBandwidth
    ? 'low-bandwidth'
    : resolvedConfig.deliveryMode;

  // Compute dynamic difficulty progression from completed prior attempts in this session
  const { activeDifficulty, difficultyTransition } = useMemo(() => {
    const baseDifficulty = resolvedConfig.difficulty;
    if (!session || session.attempts.length === 0) {
      return {
        activeDifficulty: baseDifficulty,
        difficultyTransition: computeNextDifficulty(baseDifficulty, null),
      };
    }

    const currentQId = session.gapMatrix.roadmap[session.currentQuestionIndex]?.id;
    const priorAttempts = session.attempts
      .filter((a) => a.attemptNumber === 1 && a.questionId !== currentQId)
      .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));

    if (priorAttempts.length === 0) {
      return {
        activeDifficulty: baseDifficulty,
        difficultyTransition: computeNextDifficulty(baseDifficulty, null),
      };
    }

    const latestPrior = priorAttempts[priorAttempts.length - 1]!;
    const prevLevel = latestPrior.difficultyAtTurn ?? baseDifficulty;
    const transition = computeNextDifficulty(prevLevel, latestPrior.rubric.overallScore);
    return {
      activeDifficulty: transition.nextDifficulty,
      difficultyTransition: transition,
    };
  }, [session, resolvedConfig.difficulty]);

  const updateStudioConfig = useCallback(
    async (patch: Partial<SessionStudioConfig>) => {
      const next: SessionStudioConfig = {
        ...resolvedConfig,
        ...patch,
      };
      if (patch.deliveryMode === 'low-bandwidth') {
        setManualDataSaver(true);
      } else if (patch.deliveryMode) {
        setManualDataSaver(false);
      }

      setLocalConfig(next);
      if (session) {
        setSyncedSessionId(session.id);
      }

      const active = await sessionRepository.loadActiveSession();
      if (active) {
        const updatedSession: InterviewSessionRecord = {
          ...active,
          profile: {
            ...active.profile,
            formatId: next.formatId,
            practiceLocale: next.locale,
            targetCompany: next.targetCompany,
          },
          studioConfig: next,
          updatedAt: new Date().toISOString(),
        };
        await sessionRepository.saveActiveSession(updatedSession);
      }
    },
    [resolvedConfig, session, sessionRepository]
  );

  const handleSetManualDataSaver = useCallback(
    (enabled: boolean) => {
      setManualDataSaver(enabled);
      void updateStudioConfig({
        deliveryMode: enabled
          ? 'low-bandwidth'
          : resolvedConfig.deliveryMode === 'low-bandwidth'
            ? 'text'
            : resolvedConfig.deliveryMode,
      });
    },
    [resolvedConfig.deliveryMode, updateStudioConfig]
  );

  const enrichAttemptArtifacts = useCallback(
    async (payload: EnrichAttemptPayload): Promise<AnswerAttempt | null> => {
      const active = await sessionRepository.loadActiveSession();
      if (!active) return null;

      let updatedAttempt: AnswerAttempt | null = null;
      const nextAttempts = active.attempts.map((attempt) => {
        if (attempt.id !== payload.attemptId) {
          return attempt;
        }
        updatedAttempt = {
          ...attempt,
          difficultyAtTurn: payload.difficultyAtTurn,
          transcriptSegments: payload.transcriptSegments,
          telemetry: payload.telemetry,
          ...(payload.codingArtifact ? { codingArtifact: payload.codingArtifact } : {}),
          ...(payload.whiteboardArtifact
            ? { whiteboardArtifact: payload.whiteboardArtifact }
            : {}),
        };
        return updatedAttempt;
      });

      if (!updatedAttempt) {
        return null;
      }

      const nextSession: InterviewSessionRecord = {
        ...active,
        studioConfig: resolvedConfig,
        attempts: nextAttempts,
        updatedAt: new Date().toISOString(),
      };
      await sessionRepository.saveActiveSession(nextSession);
      return updatedAttempt;
    },
    [resolvedConfig, sessionRepository]
  );

  const formatConfig = useMemo(
    () => getFormatConfig(resolvedConfig.formatId),
    [resolvedConfig.formatId]
  );
  const personalityConfig = useMemo(
    () => getPersonalityConfig(resolvedConfig.personality),
    [resolvedConfig.personality]
  );
  const localeConfig = useMemo(() => getLocaleConfig(resolvedConfig.locale), [resolvedConfig.locale]);
  const difficultyConfig = useMemo(
    () => getDifficultyConfig(activeDifficulty),
    [activeDifficulty]
  );
  const localeCoaching = useMemo(
    () =>
      getLocaleCoachingDisplay(
        resolvedConfig.locale,
        resolvedConfig.bilingualEvalMode ?? 'bilingual-coaching'
      ),
    [resolvedConfig.locale, resolvedConfig.bilingualEvalMode]
  );

  const frameQuestion = useCallback(
    (question: InterviewQuestion): string => {
      const formatted = framePromptForFormat(
        question.prompt,
        resolvedConfig.formatId,
        resolvedConfig.targetCompany
      );
      return applyDifficultyFraming(formatted, activeDifficulty, resolvedConfig.formatId);
    },
    [resolvedConfig.formatId, resolvedConfig.targetCompany, activeDifficulty]
  );

  const frameFollowUpProbe = useCallback(
    (probeQuestion: string): string =>
      applyPersonalityProbeFraming(probeQuestion, resolvedConfig.personality),
    [resolvedConfig.personality]
  );

  return {
    studioConfig: resolvedConfig,
    effectiveDeliveryMode,
    bandwidthState,
    manualDataSaver,
    setManualDataSaver: handleSetManualDataSaver,
    updateStudioConfig,
    formatConfig,
    personalityConfig,
    localeConfig,
    difficultyConfig,
    difficultyTransition,
    localeCoaching,
    frameQuestion,
    frameFollowUpProbe,
    pendingCodingArtifact,
    setPendingCodingArtifact,
    pendingWhiteboardArtifact,
    setPendingWhiteboardArtifact,
    enrichAttemptArtifacts,
  };
}
