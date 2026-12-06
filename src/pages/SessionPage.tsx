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
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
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
          <HairlinePanel tone="raised" className="space-y-6">
            <div className="space-y-2 border-b border-hairline pb-5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                Adaptive Session Room
              </div>
              <h1 className="font-display text-4xl text-ink leading-tight">
                No active rehearsal round loaded yet.
              </h1>
              <p className="font-editorial text-lg leading-relaxed text-muted">
                Begin immediately with our Senior Backend Systems preset (3 gap-calibrated
                questions) or configure your own Resume and Target Job Description first.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-sm border border-hairline bg-surface p-4 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Immediate Start
                </div>
                <div className="text-sm font-semibold text-ink">
                  Senior Backend Engineer (Distributed Systems)
                </div>
                <p className="text-xs leading-relaxed text-muted">
                  Tests idempotency latency, PostgreSQL locking, and multi-region failover gaps.
                </p>
              </div>

              <div className="rounded-sm border border-hairline bg-paper p-4 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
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

            <div className="flex flex-wrap items-center gap-3 pt-1">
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
          </HairlinePanel>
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
          <HairlinePanel tone="raised" className="space-y-6">
            <div className="space-y-2 border-b border-hairline pb-5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-forest">
                Round Completed • {answeredCount} of {totalQuestions} Answered
              </div>
              <h1 className="font-display text-4xl text-ink leading-tight">
                Your 3-question rehearsal is ready for cited debrief.
              </h1>
              <p className="font-editorial text-lg text-muted">
                Review sentence-level rubric citations, inspect missed resume metrics, and re-drill
                any weak spot with a 90-second micro-retake.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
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
          </HairlinePanel>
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
                    'flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-xs tabular-nums',
                    isCurrent
                      ? 'border-terracotta bg-terracotta/10 text-terracotta font-semibold'
                      : isDone
                        ? 'border-forest/35 bg-forest/8 text-forest'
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
          <HairlinePanel tone="surface" className="border-crimson/40 text-sm text-crimson" role="alert">
            {error}
          </HairlinePanel>
        ) : null}

        <RehearsalStage
          profile={session.profile}
          question={currentQuestion}
          questionIndex={session.currentQuestionIndex}
          totalQuestions={totalQuestions}
          elapsedSeconds={currentAttempt ? currentAttempt.durationSeconds : elapsedSeconds}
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
                <HairlinePanel tone="paper" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      Submitted Primary Response
                    </span>
                    <span className="font-mono text-[11px] text-muted tabular-nums">
                      {currentAttempt.durationSeconds}s
                    </span>
                  </div>
                  <p className="font-editorial text-[16px] leading-relaxed text-ink/90">
                    {currentAttempt.answerText}
                  </p>
                </HairlinePanel>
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
