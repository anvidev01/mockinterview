import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { SESSION_UPDATED_EVENT } from '@/domains/interview/repositories/localSessionRepository';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import type {
  CandidateProfile,
  GapMatrix,
  InterviewSessionRecord,
  RolePreset,
} from '@/domains/interview/types/interview.types';

function presetToProfile(preset: RolePreset): CandidateProfile {
  return {
    presetId: preset.id,
    roleTitle: preset.title,
    seniority: preset.seniority,
    roundType: preset.roundType,
    resumeText: preset.resumeText,
    jobDescriptionText: preset.jobDescriptionText,
  };
}

const DEFAULT_PRESET = ROLE_PRESETS[0]!;
const DEFAULT_PROFILE: CandidateProfile = presetToProfile(DEFAULT_PRESET);

export interface UseStudioWorkspaceResult {
  presets: RolePreset[];
  profile: CandidateProfile;
  gapMatrix: GapMatrix | null;
  activeSession: InterviewSessionRecord | null;
  isAnalyzing: boolean;
  error: string | null;
  selectPreset: (presetId: string) => Promise<GapMatrix | null>;
  updateProfile: (patch: Partial<CandidateProfile>) => void;
  runGapAnalysis: (overrideProfile?: CandidateProfile) => Promise<GapMatrix | null>;
  startNewSession: (overrideProfile?: CandidateProfile) => Promise<InterviewSessionRecord | null>;
  clearSession: () => Promise<void>;
}

export function useStudioWorkspace(): UseStudioWorkspaceResult {
  const { gapAnalyzer, sessionRepository } = useStudioEngine();

  const [presets, setPresets] = useState<RolePreset[]>(ROLE_PRESETS);
  const [profile, setProfile] = useState<CandidateProfile>(DEFAULT_PROFILE);
  const [gapMatrix, setGapMatrix] = useState<GapMatrix | null>(null);
  const [activeSession, setActiveSession] = useState<InterviewSessionRecord | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;
  const hasUserMutatedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function hydrateWorkspace() {
      try {
        const [loadedPresets, existingSession] = await Promise.all([
          sessionRepository.listPresets(),
          sessionRepository.loadActiveSession(),
        ]);

        if (cancelled) {
          return;
        }

        if (loadedPresets.length > 0) {
          setPresets(loadedPresets);
        }

        if (existingSession) {
          setActiveSession(existingSession);
          if (!hasUserMutatedRef.current) {
            setProfile(existingSession.profile);
            profileRef.current = existingSession.profile;
            setGapMatrix(existingSession.gapMatrix);
          }
          return;
        }

        if (!hasUserMutatedRef.current) {
          const initialMatrix = await gapAnalyzer.analyzeProfile(profileRef.current);
          if (!cancelled && !hasUserMutatedRef.current) {
            setGapMatrix(initialMatrix);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to initialize workspace');
        }
      }
    }

    void hydrateWorkspace();

    const handleExternalUpdate = () => {
      void sessionRepository.loadActiveSession().then((latest) => {
        if (!cancelled) {
          setActiveSession(latest);
        }
      });
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_UPDATED_EVENT, handleExternalUpdate);
    }

    return () => {
      cancelled = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener(SESSION_UPDATED_EVENT, handleExternalUpdate);
      }
    };
  }, [gapAnalyzer, sessionRepository]);

  const runGapAnalysis = useCallback(
    async (overrideProfile?: CandidateProfile): Promise<GapMatrix | null> => {
      hasUserMutatedRef.current = true;
      const targetProfile = overrideProfile ?? profileRef.current;
      if (!targetProfile.resumeText.trim() || !targetProfile.jobDescriptionText.trim()) {
        setError('Provide both a resume and a target job description to analyze gaps.');
        return null;
      }

      setIsAnalyzing(true);
      setError(null);
      try {
        const matrix = await gapAnalyzer.analyzeProfile(targetProfile);
        setGapMatrix(matrix);
        return matrix;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gap analysis failed');
        return null;
      } finally {
        setIsAnalyzing(false);
      }
    },
    [gapAnalyzer]
  );

  const selectPreset = useCallback(
    async (presetId: string): Promise<GapMatrix | null> => {
      const found =
        presets.find((p) => p.id === presetId) ??
        ROLE_PRESETS.find((p) => p.id === presetId);
      if (!found) {
        setError(`Unknown preset "${presetId}"`);
        return null;
      }
      hasUserMutatedRef.current = true;
      const nextProfile = presetToProfile(found);
      setProfile(nextProfile);
      profileRef.current = nextProfile;
      return runGapAnalysis(nextProfile);
    },
    [presets, runGapAnalysis]
  );

  const updateProfile = useCallback((patch: Partial<CandidateProfile>) => {
    hasUserMutatedRef.current = true;
    setError(null);
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      profileRef.current = next;
      return next;
    });
  }, []);

  const startNewSession = useCallback(
    async (overrideProfile?: CandidateProfile): Promise<InterviewSessionRecord | null> => {
      const targetProfile = overrideProfile ?? profileRef.current;
      if (!targetProfile.resumeText.trim() || !targetProfile.jobDescriptionText.trim()) {
        setError('Provide both a resume and a target job description before starting.');
        return null;
      }

      setIsAnalyzing(true);
      setError(null);
      try {
        const computedMatrix = await gapAnalyzer.analyzeProfile(targetProfile);
        const newSession: InterviewSessionRecord = {
          id: `session-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          profile: targetProfile,
          gapMatrix: computedMatrix,
          currentQuestionIndex: 0,
          attempts: [],
          retakeDeltas: [],
          status: 'in-progress',
          updatedAt: new Date().toISOString(),
        };
        await sessionRepository.saveActiveSession(newSession);
        setProfile(targetProfile);
        profileRef.current = targetProfile;
        setGapMatrix(computedMatrix);
        setActiveSession(newSession);
        return newSession;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not start interview session');
        return null;
      } finally {
        setIsAnalyzing(false);
      }
    },
    [gapAnalyzer, sessionRepository]
  );

  const clearSession = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      await sessionRepository.clearActiveSession();
      setActiveSession(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear session');
    }
  }, [sessionRepository]);

  return {
    presets,
    profile,
    gapMatrix,
    activeSession,
    isAnalyzing,
    error,
    selectPreset,
    updateProfile,
    runGapAnalysis,
    startNewSession,
    clearSession,
  };
}
