import { useCallback, useState } from 'react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import type {
  AnswerAttempt,
  InterviewSessionRecord,
  RetakeDelta,
} from '@/domains/interview/types/interview.types';

export interface SubmitRetakeInput {
  questionId: string;
  answerText: string;
  durationSeconds: number;
}

export interface SubmitRetakeResult {
  attempt2: AnswerAttempt;
  delta: RetakeDelta;
  session: InterviewSessionRecord;
}

export interface UseMicroRetakeResult {
  isEvaluating: boolean;
  error: string | null;
  submitRetake: (input: SubmitRetakeInput) => Promise<SubmitRetakeResult | null>;
}

export function useMicroRetake(): UseMicroRetakeResult {
  const { rubricEvaluator, sessionRepository } = useStudioEngine();
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitRetake = useCallback(
    async ({
      questionId,
      answerText,
      durationSeconds,
    }: SubmitRetakeInput): Promise<SubmitRetakeResult | null> => {
      if (!answerText.trim()) {
        setError('Enter your revised 90-second response before evaluating.');
        return null;
      }

      setIsEvaluating(true);
      setError(null);

      try {
        const active = await sessionRepository.loadActiveSession();
        if (!active) {
          setError('No active interview session found for retake.');
          return null;
        }

        const question = active.gapMatrix.roadmap.find((q) => q.id === questionId);
        if (!question) {
          setError('Question not found in active session.');
          return null;
        }

        const attempt1 = active.attempts.find(
          (a) => a.questionId === questionId && a.attemptNumber === 1
        );
        if (!attempt1) {
          setError('Complete Attempt 1 before running a 90-second micro-retake.');
          return null;
        }

        const attempt2Rubric = await rubricEvaluator.evaluateAnswer({
          question,
          answerText: answerText.trim(),
          profile: active.profile,
          gapMatrix: active.gapMatrix,
          isMicroRetake: true,
        });

        const attempt2: AnswerAttempt = {
          id: `attempt-2-${questionId}-${Date.now()}`,
          questionId,
          attemptNumber: 2,
          answerText: answerText.trim(),
          durationSeconds: Math.max(0, Math.round(durationSeconds)),
          submittedAt: new Date().toISOString(),
          followUp: null,
          rubric: attempt2Rubric,
        };

        const delta = rubricEvaluator.computeRetakeDelta({
          questionId,
          attempt1,
          attempt2,
        });

        const updatedAttempts = [
          ...active.attempts.filter(
            (a) => !(a.questionId === questionId && a.attemptNumber === 2)
          ),
          attempt2,
        ];

        const updatedDeltas = [
          ...active.retakeDeltas.filter((d) => d.questionId !== questionId),
          delta,
        ];

        const updatedSession: InterviewSessionRecord = {
          ...active,
          attempts: updatedAttempts,
          retakeDeltas: updatedDeltas,
          updatedAt: new Date().toISOString(),
        };

        await sessionRepository.saveActiveSession(updatedSession);
        return { attempt2, delta, session: updatedSession };
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to evaluate micro-retake');
        return null;
      } finally {
        setIsEvaluating(false);
      }
    },
    [rubricEvaluator, sessionRepository]
  );

  return {
    isEvaluating,
    error,
    submitRetake,
  };
}
