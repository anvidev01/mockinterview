import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { useInterviewSession } from '@/domains/interview/hooks/useInterviewSession';
import type { SubmitRetakeResult } from '@/domains/interview/hooks/useMicroRetake';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import type {
  AnswerAttempt,
  CandidateProfile,
  InterviewSessionRecord,
  RubricAxisId,
} from '@/domains/interview/types/interview.types';
import { CitedTranscriptViewer } from '@/features/debrief/CitedTranscriptViewer';
import { MicroRetakePanel } from '@/features/debrief/MicroRetakePanel';
import { RubricScorecard } from '@/features/debrief/RubricScorecard';
import { PageShell } from '@/shared/layout/PageShell';
import { Button } from '@/shared/ui/Button';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/ui/cn';

const SAMPLE_ANSWERS_BY_ORDER = [
  null, // Uses preset.heroSampleWeakAnswer for Q1 so retake potential is clear
  'We noticed database CPU spiking during high merchant payout windows, so I audited PostgreSQL active connections and introduced PgBouncer transaction pooling. That reduced database CPU saturation by 62% and stabilized tail latency under load.',
  'For regional failover, our team talked about active-active writes across regions, though in practice we mostly kept backups and tested failover scripts occasionally during maintenance windows.',
];

export function DebriefPage() {
  const { gapAnalyzer, adaptiveInterviewer, rubricEvaluator, sessionRepository } =
    useStudioEngine();
  const { session, refreshSession } = useInterviewSession();

  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [selectedAxisId, setSelectedAxisId] = useState<RubricAxisId | null>(null);
  const [viewedAttemptNumber, setViewedAttemptNumber] = useState<1 | 2>(1);
  const [isLoadingSample, setIsLoadingSample] = useState(false);

  const answeredQuestions = useMemo(() => {
    if (!session) return [];
    return session.gapMatrix.roadmap.filter((q) =>
      session.attempts.some((a) => a.questionId === q.id && a.attemptNumber === 1)
    );
  }, [session]);

  useEffect(() => {
    if (answeredQuestions.length === 0) {
      setSelectedQuestionId(null);
      return;
    }
    const stillValid = answeredQuestions.some((q) => q.id === selectedQuestionId);
    if (!stillValid) {
      setSelectedQuestionId(answeredQuestions[0]?.id ?? null);
      setSelectedAxisId(null);
      setViewedAttemptNumber(1);
    }
  }, [answeredQuestions, selectedQuestionId]);

  const activeQuestion = useMemo(() => {
    if (!selectedQuestionId) return answeredQuestions[0] ?? null;
    return answeredQuestions.find((q) => q.id === selectedQuestionId) ?? answeredQuestions[0] ?? null;
  }, [answeredQuestions, selectedQuestionId]);

  const attempt1: AnswerAttempt | null = useMemo(() => {
    if (!session || !activeQuestion) return null;
    return (
      session.attempts.find(
        (a) => a.questionId === activeQuestion.id && a.attemptNumber === 1
      ) ?? null
    );
  }, [session, activeQuestion]);

  const attempt2: AnswerAttempt | null = useMemo(() => {
    if (!session || !activeQuestion) return null;
    return (
      session.attempts.find(
        (a) => a.questionId === activeQuestion.id && a.attemptNumber === 2
      ) ?? null
    );
  }, [session, activeQuestion]);

  const activeDelta = useMemo(() => {
    if (!session || !activeQuestion) return null;
    return session.retakeDeltas.find((d) => d.questionId === activeQuestion.id) ?? null;
  }, [session, activeQuestion]);

  const displayedAttempt =
    viewedAttemptNumber === 2 && attempt2 ? attempt2 : attempt1;

  const averageScore = useMemo(() => {
    if (!session || answeredQuestions.length === 0) return 0;
    const latestPerQuestion = answeredQuestions
      .map((q) => {
        const a2 = session.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 2);
        const a1 = session.attempts.find((a) => a.questionId === q.id && a.attemptNumber === 1);
        return (a2 ?? a1)?.rubric.overallScore ?? 0;
      })
      .filter((s) => s > 0);

    if (latestPerQuestion.length === 0) return 0;
    const sum = latestPerQuestion.reduce((acc, s) => acc + s, 0);
    return Math.round(sum / latestPerQuestion.length);
  }, [session, answeredQuestions]);

  const handleLoadSampleCompletedSession = async () => {
    setIsLoadingSample(true);
    try {
      const preset = ROLE_PRESETS[0]!;
      const profile: CandidateProfile = {
        presetId: preset.id,
        roleTitle: preset.title,
        seniority: preset.seniority,
        roundType: preset.roundType,
        resumeText: preset.resumeText,
        jobDescriptionText: preset.jobDescriptionText,
      };
      const gapMatrix = await gapAnalyzer.analyzeProfile(profile);

      const attempts: AnswerAttempt[] = [];
      for (let i = 0; i < gapMatrix.roadmap.length; i += 1) {
        const question = gapMatrix.roadmap[i];
        if (!question) continue;
        const answerText = SAMPLE_ANSWERS_BY_ORDER[i] ?? preset.heroSampleWeakAnswer;
        const [followUp, rubric] = await Promise.all([
          adaptiveInterviewer.generateFollowUp({
            question,
            answerText,
            profile,
            gapMatrix,
          }),
          rubricEvaluator.evaluateAnswer({
            question,
            answerText,
            profile,
            gapMatrix,
          }),
        ]);
        attempts.push({
          id: `sample-attempt-1-${question.id}`,
          questionId: question.id,
          attemptNumber: 1,
          answerText,
          durationSeconds: 72 + i * 11,
          submittedAt: new Date().toISOString(),
          followUp,
          rubric,
        });
      }

      const sampleSession: InterviewSessionRecord = {
        id: `sample-session-${Date.now()}`,
        profile,
        gapMatrix,
        currentQuestionIndex: Math.max(0, gapMatrix.roadmap.length - 1),
        attempts,
        retakeDeltas: [],
        status: 'completed',
        updatedAt: new Date().toISOString(),
      };

      await sessionRepository.saveActiveSession(sampleSession);
      await refreshSession();
      setSelectedQuestionId(gapMatrix.roadmap[0]?.id ?? null);
      setViewedAttemptNumber(1);
    } finally {
      setIsLoadingSample(false);
    }
  };

  const handleRetakeSaved = (result: SubmitRetakeResult) => {
    void refreshSession();
    setViewedAttemptNumber(2);
    setSelectedAxisId(null);
    void result;
  };

  // Empty state: no attempts recorded yet
  if (!session || answeredQuestions.length === 0 || !activeQuestion || !attempt1 || !displayedAttempt) {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
          <HairlinePanel tone="raised" className="space-y-6">
            <div className="space-y-2 border-b border-hairline pb-5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                Cited Rubric Debrief &amp; Micro-Retakes
              </div>
              <h1 className="font-display text-4xl text-ink leading-tight">
                No scored answers in this workspace yet.
              </h1>
              <p className="font-editorial text-lg leading-relaxed text-muted">
                Complete a question in the Adaptive Session Room to generate sentence-level rubric
                citations, or load a sample completed Backend Systems debrief to test the 90-second
                micro-retake loop right away.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="lg"
                onClick={() => void handleLoadSampleCompletedSession()}
                disabled={isLoadingSample}
              >
                {isLoadingSample ? 'Evaluating sample round...' : 'Load sample completed session'}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Link to="/session">
                <Button variant="outline" size="lg">
                  Go to Session Room
                </Button>
              </Link>
              <Link to="/workbench">
                <Button variant="ghost" size="lg">
                  Open Gap Workbench
                </Button>
              </Link>
            </div>
          </HairlinePanel>
        </div>
      </PageShell>
    );
  }

  const totalRoadmap = session.gapMatrix.roadmap.length;
  const hasRemainingQuestions =
    session.status !== 'completed' && answeredQuestions.length < totalRoadmap;

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {/* Debrief Masthead */}
        <header className="border-b border-hairline pb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted">
                <span className="text-terracotta font-semibold">Cited Rubric Debrief</span>
                <span>•</span>
                <span>{session.profile.roleTitle}</span>
                <span>•</span>
                <span>
                  {answeredQuestions.length}/{totalRoadmap} Questions Scored
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl text-ink">
                Transcript Citations &amp; 90-Second Retake Studio
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <ScoreBadge score={averageScore} label="Round Avg" />
              {hasRemainingQuestions ? (
                <Link to="/session">
                  <Button variant="outline" size="sm">
                    Resume Session
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              ) : (
                <Link to="/workbench">
                  <Button variant="outline" size="sm">
                    New Setup in Workbench
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Question Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Answered questions">
              {answeredQuestions.map((question, idx) => {
                const isSelected = question.id === activeQuestion.id;
                const qAttempt2 = session.attempts.find(
                  (a) => a.questionId === question.id && a.attemptNumber === 2
                );
                const qAttempt1 = session.attempts.find(
                  (a) => a.questionId === question.id && a.attemptNumber === 1
                );
                const latestScore = (qAttempt2 ?? qAttempt1)?.rubric.overallScore ?? 0;

                return (
                  <button
                    key={question.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedQuestionId(question.id);
                      setSelectedAxisId(null);
                      setViewedAttemptNumber(qAttempt2 ? 2 : 1);
                    }}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-sm border px-3 py-1.5 text-xs transition-colors cursor-pointer',
                      isSelected
                        ? 'border-terracotta bg-surface-raised text-ink font-medium'
                        : 'border-hairline bg-surface/65 text-muted hover:text-ink hover:border-hairline-strong'
                    )}
                  >
                    <span className="font-mono tabular-nums">
                      Q{String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {latestScore}/100
                    </span>
                    {qAttempt2 ? (
                      <span className="font-mono text-[10px] text-forest">• Retaken</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Attempt 1 vs Attempt 2 inspector toggle when Attempt 2 exists */}
            {attempt2 ? (
              <div className="inline-flex items-center rounded-sm border border-hairline-strong bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setViewedAttemptNumber(1)}
                  className={cn(
                    'px-2.5 py-1 font-mono text-[11px] rounded-xs transition-colors cursor-pointer',
                    viewedAttemptNumber === 1
                      ? 'bg-surface-raised text-ink font-medium border border-hairline'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  Attempt 1 ({attempt1.rubric.overallScore})
                </button>
                <button
                  type="button"
                  onClick={() => setViewedAttemptNumber(2)}
                  className={cn(
                    'px-2.5 py-1 font-mono text-[11px] rounded-xs transition-colors cursor-pointer',
                    viewedAttemptNumber === 2
                      ? 'bg-surface-raised text-forest font-medium border border-hairline'
                      : 'text-muted hover:text-ink'
                  )}
                >
                  Attempt 2 ({attempt2.rubric.overallScore})
                </button>
              </div>
            ) : null}
          </div>
        </header>

        {/* Active Prompt Context Strip */}
        <HairlinePanel tone="surface" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Prompt Reviewed
            </span>
            <span className="font-mono text-[11px] text-muted tabular-nums">
              Recorded in {displayedAttempt.durationSeconds}s
            </span>
          </div>
          <p className="font-editorial text-xl leading-snug text-ink">{activeQuestion.prompt}</p>
          <p className="text-xs text-muted">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ochre mr-1.5">
              Resume Anchor:
            </span>
            {activeQuestion.resumeAnchorSnippet}
          </p>
        </HairlinePanel>

        {/* Asymmetric 5/7 Scorecard + Cited Transcript Split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <RubricScorecard
              rubric={displayedAttempt.rubric}
              selectedAxisId={selectedAxisId}
              onSelectAxis={setSelectedAxisId}
              attemptLabel={`Attempt ${displayedAttempt.attemptNumber}`}
            />
          </div>

          <div className="lg:col-span-7">
            <CitedTranscriptViewer
              answerText={displayedAttempt.answerText}
              followUp={displayedAttempt.followUp}
              followUpAnswerText={displayedAttempt.followUpAnswerText}
              rubric={displayedAttempt.rubric}
              selectedAxisId={selectedAxisId}
              onSelectAxis={setSelectedAxisId}
            />
          </div>
        </div>

        {/* 90-Second Micro-Retake Panel */}
        <MicroRetakePanel
          question={activeQuestion}
          attempt1={attempt1}
          attempt2={attempt2}
          delta={activeDelta}
          onRetakeSaved={handleRetakeSaved}
        />
      </div>
    </PageShell>
  );
}
