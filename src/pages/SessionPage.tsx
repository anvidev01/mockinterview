import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useInterviewSession } from '@/domains/interview/hooks/useInterviewSession';
import { useStudioWorkspace } from '@/domains/interview/hooks/useStudioWorkspace';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import { AdaptiveFollowUpCard } from '@/features/session/AdaptiveFollowUpCard';
import { RehearsalStage } from '@/features/session/RehearsalStage';
import { ResponseComposer } from '@/features/session/ResponseComposer';
import { PageShell } from '@/shared/layout/PageShell';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

function buildBackendPresetProfile(): CandidateProfile {
  const preset = ROLE_PRESETS[0]!;
  return {
    presetId: preset.id,
    roleTitle: preset.title,
    seniority: preset.seniority,
    roundType: preset.roundType,
    resumeText: preset.resumeText,
    jobDescriptionText: preset.jobDescriptionText,
  };
}

export function SessionPage() {
  const navigate = useNavigate();
  const { startNewSession, isAnalyzing } = useStudioWorkspace();
  const {
    session,
    currentQuestion,
    currentAttempt,
    streamStatus,
    error,
    submitPrimaryAnswer,
    submitFollowUpAnswer,
    advanceQuestion,
    refreshSession,
  } = useInterviewSession();

  const [draftAnswer, setDraftAnswer] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [skippedAttemptId, setSkippedAttemptId] = useState<string | null>(null);
  const [isStartingPreset, setIsStartingPreset] = useState(false);

  const isProbingOrScored =
    streamStatus === 'analyzing' ||
    streamStatus === 'streaming' ||
    currentAttempt !== null;

  const isFollowUpResolved =
    currentAttempt !== null &&
    (Boolean(currentAttempt.followUpAnswerText) || skippedAttemptId === currentAttempt.id);

  // Reset local draft & timer when moving between questions
  useEffect(() => {
    setDraftAnswer('');
    setElapsedSeconds(0);
    setSkippedAttemptId(null);
  }, [currentQuestion?.id]);

  // Run question timer only while drafting the primary response
  useEffect(() => {
    if (!session || session.status === 'completed' || !currentQuestion || isProbingOrScored) {
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, currentQuestion, isProbingOrScored]);

  const handleLoadBackendAndBegin = async () => {
    setIsStartingPreset(true);
    try {
      await startNewSession(buildBackendPresetProfile());
      await refreshSession();
    } finally {
      setIsStartingPreset(false);
    }
  };

  const handleRestartCurrentProfile = async () => {
    if (!session) return;
    setIsStartingPreset(true);
    try {
      await startNewSession(session.profile);
      await refreshSession();
    } finally {
      setIsStartingPreset(false);
    }
  };

  const handleSubmitPrimary = async () => {
    if (!draftAnswer.trim()) return;
    await submitPrimaryAnswer({
      answerText: draftAnswer.trim(),
      durationSeconds: elapsedSeconds,
    });
  };

  const handleSubmitFollowUp = async (followUpAnswerText: string) => {
    await submitFollowUpAnswer({ followUpAnswerText });
  };

  const handleSkipFollowUp = async () => {
    if (currentAttempt) {
      setSkippedAttemptId(currentAttempt.id);
    }
  };

  const handleAdvanceNext = async () => {
    await advanceQuestion();
  };

  const handleFinishToDebrief = async () => {
    await advanceQuestion();
    navigate('/debrief');
  };

  // Empty state: no active session in storage yet
  if (!session || !currentQuestion) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
            <div className="p-6 sm:p-8 space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-medium">
                Adaptive Session Room
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-tight">
                No active rehearsal round loaded yet.
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-muted">
                Begin immediately with our Senior Backend Systems preset (3 gap-calibrated
                questions) or configure your own Resume and Target Job Description first.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-surface">
              <div className="p-5 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                  Immediate Start
                </div>
                <div className="text-sm font-semibold text-ink">
                  Senior Backend Engineer (Distributed Systems)
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Tests idempotency latency, PostgreSQL locking, and multi-region failover gaps.
                </p>
              </div>

              <div className="p-5 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                  Custom Tailoring
                </div>
                <div className="text-sm font-semibold text-ink">
                  Paste or Upload Your Own Resume + JD
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Inspect matched evidence, missing JD requirements, and custom probe questions
                  before starting.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 p-5 sm:p-6 bg-paper">
              <Button
                variant="primary"
                size="lg"
                onClick={() => void handleLoadBackendAndBegin()}
                disabled={isStartingPreset || isAnalyzing}
              >
                {isStartingPreset || isAnalyzing
                  ? 'Preparing 3-question round...'
                  : 'Load Backend Systems preset & begin'}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Link to="/workbench">
                <Button variant="outline" size="lg">
                  Configure custom Resume + JD in Workbench
                </Button>
              </Link>
            </div>
          </section>
        </div>
      </PageShell>
    );
  }

  const totalQuestions = session.gapMatrix.roadmap.length;
  const isLastQuestion = session.currentQuestionIndex >= totalQuestions - 1;
  const answeredCount = session.attempts.filter((a) => a.attemptNumber === 1).length;

  // Completed session state
  if (session.status === 'completed') {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
            <div className="p-6 sm:p-8 space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-forest font-medium">
                Round Completed · {answeredCount} of {totalQuestions} Answered
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-tight">
                Your 3-question rehearsal is ready for cited debrief.
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-muted">
                Review sentence-level rubric citations, inspect missed resume metrics, and re-drill
                any weak spot with a 90-second micro-retake.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 p-5 sm:p-6 bg-paper">
              <Link to="/debrief">
                <Button variant="primary" size="lg">
                  Open Cited Rubric Debrief
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="lg"
                onClick={() => void handleRestartCurrentProfile()}
                disabled={isStartingPreset}
              >
                <RotateCcw className="h-4 w-4" />
                Start fresh 3-question drill
              </Button>
              <Link to="/workbench">
                <Button variant="ghost" size="lg">
                  Edit Resume / JD
                </Button>
              </Link>
            </div>
          </section>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        {/* Compact Question Stepper Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" aria-label="Session progress">
            {session.gapMatrix.roadmap.map((q, idx) => {
              const isCurrent = idx === session.currentQuestionIndex;
              const isDone = session.attempts.some(
                (a) => a.questionId === q.id && a.attemptNumber === 1
              );
              return (
                <div
                  key={q.id}
                  className={cn(
                    'flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-xs tabular-nums',
                    isCurrent
                      ? 'border-terracotta bg-accent-soft text-terracotta font-semibold'
                      : isDone
                        ? 'border-forest bg-forest-soft text-forest'
                        : 'border-hairline bg-surface text-muted'
                  )}
                >
                  <span>Q{String(idx + 1).padStart(2, '0')}</span>
                  {isDone && !isCurrent ? <span>✓</span> : null}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs">
            {answeredCount > 0 ? (
              <Link
                to="/debrief"
                className="font-mono text-muted hover:text-terracotta transition-colors"
              >
                Open debrief ({answeredCount}) →
              </Link>
            ) : null}
            <Link
              to="/workbench"
              className="font-mono text-muted hover:text-ink transition-colors"
            >
              Change Resume / JD
            </Link>
          </div>
        </div>

        {error ? (
          <div
            className="border border-crimson bg-crimson-soft rounded-[4px] px-4 py-3 text-sm text-crimson"
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <RehearsalStage
          profile={session.profile}
          question={currentQuestion}
          questionIndex={session.currentQuestionIndex}
          totalQuestions={totalQuestions}
          elapsedSeconds={currentAttempt ? currentAttempt.durationSeconds : elapsedSeconds}
          liveAnswerText={currentAttempt ? currentAttempt.answerText : draftAnswer}
          liveFollowUpText={currentAttempt?.followUpAnswerText}
        >
          {!isProbingOrScored ? (
            <ResponseComposer
              value={draftAnswer}
              onChange={setDraftAnswer}
              onSubmit={() => void handleSubmitPrimary()}
              isSubmitting={false}
              expectedMetricsHint={currentQuestion.expectedMetricsHint}
            />
          ) : (
            <div className="space-y-5">
              {currentAttempt ? (
                <section className="border border-hairline-strong bg-paper rounded-[4px] divide-y divide-hairline overflow-hidden">
                  <div className="flex items-center justify-between bg-surface px-5 py-2.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                      Submitted Primary Response
                    </span>
                    <span className="font-mono text-[11px] text-subtle tabular-nums">
                      {currentAttempt.durationSeconds}s
                    </span>
                  </div>
                  <p className="font-editorial text-[16px] leading-relaxed text-ink p-5">
                    {currentAttempt.answerText}
                  </p>
                </section>
              ) : null}

              <AdaptiveFollowUpCard
                streamStatus={streamStatus}
                followUp={currentAttempt?.followUp ?? null}
                scoredAttempt={isFollowUpResolved ? currentAttempt : null}
                isLastQuestion={isLastQuestion}
                nextQuestionNumber={session.currentQuestionIndex + 2}
                onSubmitFollowUp={handleSubmitFollowUp}
                onSkipFollowUp={handleSkipFollowUp}
                onAdvanceNext={() => void handleAdvanceNext()}
                onFinishToDebrief={() => void handleFinishToDebrief()}
              />
            </div>
          )}
        </RehearsalStage>
      </div>
    </PageShell>
  );
}
