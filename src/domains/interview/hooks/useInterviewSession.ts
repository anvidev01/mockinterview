import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import type { EngineStreamStatus } from '@/domains/interview/contracts/interview-service.contract';
import { SESSION_UPDATED_EVENT } from '@/domains/interview/repositories/localSessionRepository';
import type {
  AnswerAttempt,
  InterviewQuestion,
  InterviewSessionRecord,
} from '@/domains/interview/types/interview.types';

const MICRO_TRANSITION_MS = 120;

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export interface SubmitPrimaryAnswerInput {
  answerText: string;
  durationSeconds: number;
}

export interface SubmitFollowUpAnswerInput {
  followUpAnswerText: string;
}

export interface UseInterviewSessionResult {
  session: InterviewSessionRecord | null;
  currentQuestion: InterviewQuestion | null;
  currentAttempt: AnswerAttempt | null;
  streamStatus: EngineStreamStatus;
  error: string | null;
  submitPrimaryAnswer: (input: SubmitPrimaryAnswerInput) => Promise<AnswerAttempt | null>;
  submitFollowUpAnswer: (input: SubmitFollowUpAnswerInput) => Promise<AnswerAttempt | null>;
  advanceQuestion: () => Promise<InterviewSessionRecord | null>;
  refreshSession: () => Promise<InterviewSessionRecord | null>;
}

export function useInterviewSession(): UseInterviewSessionResult {
  const { adaptiveInterviewer, rubricEvaluator, sessionRepository } = useStudioEngine();

  const [session, setSession] = useState<InterviewSessionRecord | null>(null);
  const [streamStatus, setStreamStatus] = useState<EngineStreamStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<InterviewSessionRecord | null>(null);
  sessionRef.current = session;

  const refreshSession = useCallback(async (): Promise<InterviewSessionRecord | null> => {
    try {
      const loaded = await sessionRepository.loadActiveSession();
      setSession(loaded);
      sessionRef.current = loaded;
      return loaded;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load interview session');
      return null;
    }
  }, [sessionRepository]);

  useEffect(() => {
    let cancelled = false;

    void sessionRepository
      .loadActiveSession()
      .then((loaded) => {
        if (!cancelled) {
          setSession(loaded);
          sessionRef.current = loaded;
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load session');
        }
      });

    const handleSessionUpdated = () => {
      void sessionRepository.loadActiveSession().then((loaded) => {
        if (!cancelled) {
          setSession(loaded);
          sessionRef.current = loaded;
        }
      });
    };

    if (typeof window !== 'undefined') {
      window.addEventListener(SESSION_UPDATED_EVENT, handleSessionUpdated);
    }

    return () => {
      cancelled = true;
      if (typeof window !== 'undefined') {
        window.removeEventListener(SESSION_UPDATED_EVENT, handleSessionUpdated);
      }
    };
  }, [sessionRepository]);

  const currentQuestion = useMemo<InterviewQuestion | null>(() => {
    if (!session) {
      return null;
    }
    return session.gapMatrix.roadmap[session.currentQuestionIndex] ?? null;
  }, [session]);

  const currentAttempt = useMemo<AnswerAttempt | null>(() => {
    if (!session || !currentQuestion) {
      return null;
    }
    const matching = session.attempts.filter(
      (a) => a.questionId === currentQuestion.id && a.attemptNumber === 1
    );
    return matching[matching.length - 1] ?? null;
  }, [session, currentQuestion]);

  const submitPrimaryAnswer = useCallback(
    async ({ answerText, durationSeconds }: SubmitPrimaryAnswerInput): Promise<AnswerAttempt | null> => {
      const active = sessionRef.current ?? (await sessionRepository.loadActiveSession());
      if (!active) {
        setError('No active interview session found.');
        setStreamStatus('error');
        return null;
      }

      const question = active.gapMatrix.roadmap[active.currentQuestionIndex];
      if (!question) {
        setError('No active question found for this session.');
        setStreamStatus('error');
        return null;
      }

      if (!answerText.trim()) {
        setError('Enter or dictate an answer before submitting for probing.');
        return null;
      }

      setError(null);
      setStreamStatus('analyzing');

      try {
        await pause(MICRO_TRANSITION_MS);
        setStreamStatus('streaming');

        const [followUp, rubric] = await Promise.all([
          adaptiveInterviewer.generateFollowUp({
            question,
            answerText,
            profile: active.profile,
            gapMatrix: active.gapMatrix,
          }),
          rubricEvaluator.evaluateAnswer({
            question,
            answerText,
            profile: active.profile,
            gapMatrix: active.gapMatrix,
          }),
        ]);

        await pause(MICRO_TRANSITION_MS);

        const attempt: AnswerAttempt = {
          id: `attempt-1-${question.id}-${Date.now()}`,
          questionId: question.id,
          attemptNumber: 1,
          answerText: answerText.trim(),
          durationSeconds: Math.max(0, Math.round(durationSeconds)),
          submittedAt: new Date().toISOString(),
          followUp,
          rubric,
        };

        const filteredAttempts = active.attempts.filter(
          (a) => !(a.questionId === question.id && a.attemptNumber === 1)
        );

        const updatedSession: InterviewSessionRecord = {
          ...active,
          attempts: [...filteredAttempts, attempt],
          status: 'in-progress',
          updatedAt: new Date().toISOString(),
        };

        await sessionRepository.saveActiveSession(updatedSession);
        setSession(updatedSession);
        sessionRef.current = updatedSession;
        setStreamStatus('ready');
        return attempt;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to evaluate answer');
        setStreamStatus('error');
        return null;
      }
    },
    [adaptiveInterviewer, rubricEvaluator, sessionRepository]
  );

  const submitFollowUpAnswer = useCallback(
    async ({ followUpAnswerText }: SubmitFollowUpAnswerInput): Promise<AnswerAttempt | null> => {
      const active = sessionRef.current ?? (await sessionRepository.loadActiveSession());
      if (!active) {
        setError('No active interview session found.');
        return null;
      }

      const question = active.gapMatrix.roadmap[active.currentQuestionIndex];
      if (!question) {
        setError('No active question found.');
        return null;
      }

      const existingAttempt = active.attempts.find(
        (a) => a.questionId === question.id && a.attemptNumber === 1
      );
      if (!existingAttempt) {
        setError('Submit your primary answer before answering the adaptive follow-up.');
        return null;
      }

      if (!followUpAnswerText.trim()) {
        setError('Enter a follow-up response or skip to the next question.');
        return null;
      }

      setError(null);
      setStreamStatus('analyzing');

      try {
        await pause(MICRO_TRANSITION_MS);
        setStreamStatus('streaming');

        const updatedRubric = await rubricEvaluator.evaluateAnswer({
          question,
          answerText: existingAttempt.answerText,
          followUpAnswerText: followUpAnswerText.trim(),
          profile: active.profile,
          gapMatrix: active.gapMatrix,
        });

        await pause(MICRO_TRANSITION_MS);

        const updatedAttempt: AnswerAttempt = {
          ...existingAttempt,
          followUpAnswerText: followUpAnswerText.trim(),
          rubric: updatedRubric,
        };

        const updatedSession: InterviewSessionRecord = {
          ...active,
          attempts: active.attempts.map((a) =>
            a.id === existingAttempt.id ? updatedAttempt : a
          ),
          updatedAt: new Date().toISOString(),
        };

        await sessionRepository.saveActiveSession(updatedSession);
        setSession(updatedSession);
        sessionRef.current = updatedSession;
        setStreamStatus('ready');
        return updatedAttempt;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to score follow-up response');
        setStreamStatus('error');
        return null;
      }
    },
    [rubricEvaluator, sessionRepository]
  );

  const advanceQuestion = useCallback(async (): Promise<InterviewSessionRecord | null> => {
    const active = sessionRef.current ?? (await sessionRepository.loadActiveSession());
    if (!active) {
      setError('No active interview session found.');
      return null;
    }

    setError(null);
    const nextIndex = active.currentQuestionIndex + 1;
    const isFinished = nextIndex >= active.gapMatrix.roadmap.length;

    const updatedSession: InterviewSessionRecord = {
      ...active,
      currentQuestionIndex: isFinished ? active.currentQuestionIndex : nextIndex,
      status: isFinished ? 'completed' : 'in-progress',
      updatedAt: new Date().toISOString(),
    };

    try {
      await sessionRepository.saveActiveSession(updatedSession);
      setSession(updatedSession);
      sessionRef.current = updatedSession;
      setStreamStatus('idle');
      return updatedSession;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to advance question');
      return null;
    }
  }, [sessionRepository]);

  return {
    session,
    currentQuestion,
    currentAttempt,
    streamStatus,
    error,
    submitPrimaryAnswer,
    submitFollowUpAnswer,
    advanceQuestion,
    refreshSession,
  };
}
