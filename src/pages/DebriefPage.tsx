import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { useDebriefReport } from '@/domains/analytics/hooks/useDebriefReport';
import { getHireCalibration } from '@/domains/interview/engine/rubricScorer';
import { useInterviewSession } from '@/domains/interview/hooks/useInterviewSession';
import type { SubmitRetakeResult } from '@/domains/interview/hooks/useMicroRetake';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import { getLocaleConfig } from '@/domains/studio/catalog/localeCatalog';
import type {
  AnswerAttempt,
  CandidateProfile,
  GapMatrix,
  InterviewQuestion,
  InterviewSessionRecord,
  RolePreset,
  RubricAxisId,
} from '@/domains/interview/types/interview.types';
import { ActionableStepsPanel } from '@/features/debrief/ActionableStepsPanel';
import { CitedTranscriptViewer } from '@/features/debrief/CitedTranscriptViewer';
import { MicroRetakePanel } from '@/features/debrief/MicroRetakePanel';
import { ReportExportBar } from '@/features/debrief/ReportExportBar';
import { RubricScorecard } from '@/features/debrief/RubricScorecard';
import { PageShell } from '@/shared/layout/PageShell';
import { Button } from '@/shared/ui/Button';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/ui/cn';

function buildDynamicSampleAnswer(
  preset: RolePreset,
  matrix: GapMatrix,
  question: InterviewQuestion,
  index: number
): string {
  if (index === 0) {
    return preset.heroSampleWeakAnswer;
  }

  const targetGap = matrix.items.find((item) => item.id === question.targetGapId);
  const theme = targetGap?.skillOrTheme ?? preset.title;
  const cleanedAnchor = question.resumeAnchorSnippet.replace(/^\s*[-*•]+\s*/, '').trim();
  const loweredAnchor =
    cleanedAnchor.length > 0
      ? cleanedAnchor.charAt(0).toLowerCase() + cleanedAnchor.slice(1).replace(/\.+$/, '')
      : `owned key improvements for ${theme}`;

  if (index === 1) {
    return `In my ${preset.title} work, I stepped in when ${theme.toLowerCase()} became a bottleneck. Specifically, I ${loweredAnchor}, choosing an incremental rollout over a risky full rewrite to protect baseline stability.`;
  }

  return `Around ${theme.toLowerCase()}, our team discussed several options for ${question.prompt.slice(0, 72).replace(/\?+$/, '').toLowerCase()} and we shipped a partial update, though we mostly watched high-level dashboards rather than locking in strict baseline metrics.`;
}

export function DebriefPage() {
  const { gapAnalyzer, adaptiveInterviewer, rubricEvaluator, sessionRepository } =
    useStudioEngine();
  const { session, refreshSession } = useInterviewSession();

  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [selectedAxisId, setSelectedAxisId] = useState<RubricAxisId | null>(null);
  const [viewedAttemptNumber, setViewedAttemptNumber] = useState<1 | 2>(1);
  const [selectedSamplePresetId, setSelectedSamplePresetId] = useState<string>(
    ROLE_PRESETS[0]!.id
  );
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [openRetakeSignal, setOpenRetakeSignal] = useState(0);
  const microRetakeRef = useRef<HTMLDivElement | null>(null);

  const selectedSamplePreset = useMemo(
    () => ROLE_PRESETS.find((p) => p.id === selectedSamplePresetId) ?? ROLE_PRESETS[0]!,
    [selectedSamplePresetId]
  );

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

  const { report, exportMarkdown, exportJson, printPdf } = useDebriefReport({
    session,
    activeAttempt: displayedAttempt,
    activeQuestion,
  });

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

  const hireCalibration = useMemo(
    () => getHireCalibration(averageScore),
    [averageScore]
  );

  const handleLoadSampleCompletedSession = async () => {
    setIsLoadingSample(true);
    try {
      const preset = selectedSamplePreset;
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
        const answerText = buildDynamicSampleAnswer(preset, gapMatrix, question, i);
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
          <section className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden">
            <div className="p-6 sm:p-8 space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-medium">
                Cited Rubric Debrief &amp; Micro-Retakes
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-tight">
                No scored answers in this workspace yet.
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-muted">
                Complete a question in the Adaptive Session Room to generate sentence-level rubric
                citations, or select a sample track below to inspect a completed 3-question debrief.
              </p>
            </div>

            <div className="bg-surface px-6 py-4 space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                Select Sample Track
              </div>
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Sample debrief track">
                {ROLE_PRESETS.map((preset) => {
                  const active = preset.id === selectedSamplePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedSamplePresetId(preset.id)}
                      className={cn(
                        'rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
                        active
                          ? 'border-ink bg-ink text-paper'
                          : 'border-hairline-strong bg-paper text-muted hover:text-ink'
                      )}
                    >
                      {preset.title}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 p-5 sm:p-6 bg-paper">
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
          </section>
        </div>
      </PageShell>
    );
  }

  const totalRoadmap = session.gapMatrix.roadmap.length;
  const hasRemainingQuestions =
    session.status !== 'completed' && answeredQuestions.length < totalRoadmap;

  const activeLocaleEntry = getLocaleConfig(
    session.studioConfig?.locale ?? session.profile.practiceLocale ?? 'en-IN'
  );

  const strongAnnotation = displayedAttempt.rubric.annotations.find(
    (a) => a.tag === 'strong-ownership'
  );
  const topAxis = [...displayedAttempt.rubric.axes].sort((a, b) => b.score - a.score)[0];
  const whatWorkedText = strongAnnotation
    ? `${strongAnnotation.label}: ${strongAnnotation.coachingNote}`
    : topAxis && topAxis.score >= 60
      ? `${topAxis.label} (${topAxis.score}/100): ${topAxis.summary}`
      : 'Responded on topic to the interview prompt. Build on this opening with clear "I" ownership and one verified number.';

  const negativeAnnotation = displayedAttempt.rubric.annotations.find(
    (a) => a.tag !== 'strong-ownership'
  );
  const oneThingToFixText = negativeAnnotation
    ? `${negativeAnnotation.label}: ${negativeAnnotation.coachingNote}`
    : displayedAttempt.rubric.missedResumeOpportunity ??
      displayedAttempt.rubric.retakeConstraintPrompt;

  const handleTriggerInstantRedo = () => {
    setOpenRetakeSignal((prev) => prev + 1);
    microRetakeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {/* Debrief Masthead */}
        <header className="border-b border-hairline pb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-subtle">
                <span className="text-terracotta font-semibold">Cited Rubric Debrief</span>
                <span aria-hidden="true">·</span>
                <span className="text-muted">{session.profile.roleTitle}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {answeredQuestions.length}/{totalRoadmap} Questions Scored
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                Transcript Citations &amp; 90-Second Retake Studio
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  'inline-flex items-center rounded-[2px] border px-2.5 py-1 font-mono text-xs font-medium',
                  hireCalibration.tone === 'forest'
                    ? 'border-forest bg-forest-soft text-forest'
                    : hireCalibration.tone === 'amber'
                      ? 'border-amber bg-amber-soft text-amber'
                      : 'border-crimson bg-crimson-soft text-crimson'
                )}
              >
                {hireCalibration.label}
              </span>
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
          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1">
            <div
              className="flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto pb-1 sm:pb-0 max-w-full"
              role="tablist"
              aria-label="Answered questions"
            >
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
                      'inline-flex shrink-0 items-center gap-2 rounded-[4px] border px-3 py-1.5 text-xs transition-colors cursor-pointer',
                      isSelected
                        ? 'border-terracotta bg-surface-raised text-ink font-medium'
                        : 'border-hairline bg-surface text-muted hover:text-ink hover:border-hairline-strong'
                    )}
                  >
                    <span className="font-mono tabular-nums">
                      Q{String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {latestScore}/100
                    </span>
                    {qAttempt2 ? (
                      <span className="font-mono text-[10px] text-forest">· Retaken</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Attempt 1 vs Attempt 2 inspector toggle when Attempt 2 exists */}
            {attempt2 ? (
              <div className="inline-flex items-center rounded-[4px] border border-hairline-strong bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setViewedAttemptNumber(1)}
                  className={cn(
                    'px-2.5 py-1 font-mono text-[11px] rounded-[2px] transition-colors cursor-pointer',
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
                    'px-2.5 py-1 font-mono text-[11px] rounded-[2px] transition-colors cursor-pointer',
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

        {report ? (
          <ReportExportBar
            onExportMarkdown={exportMarkdown}
            onExportJson={exportJson}
            onPrintPdf={printPdf}
          />
        ) : null}

        {/* Active Prompt Context Strip */}
        <section className="border border-hairline-strong bg-surface rounded-[4px] divide-y divide-hairline overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
              Prompt Reviewed
            </span>
            <span className="font-mono text-[11px] text-subtle tabular-nums">
              Recorded in {displayedAttempt.durationSeconds}s
            </span>
          </div>
          <div className="bg-surface-raised px-5 py-4 space-y-2">
            <p className="font-editorial text-xl leading-snug text-ink">{activeQuestion.prompt}</p>
            <p className="text-xs text-muted">
              <span className="font-mono text-[10px] uppercase tracking-wider text-amber font-medium mr-1.5">
                Resume Anchor:
              </span>
              {activeQuestion.resumeAnchorSnippet}
            </p>
          </div>
        </section>

        {/* Per-Answer Diagnostic Ledger */}
        <section
          aria-label="Per-answer diagnostic ledger"
          className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta font-semibold">
                Per-Answer Diagnostic Ledger
              </span>
              <span className="font-mono text-[11px] tabular-nums text-subtle">
                Attempt {displayedAttempt.attemptNumber} · {displayedAttempt.rubric.overallScore}/100
              </span>
            </div>
            <Button
              variant="primary"
              size="sm"
              className="no-print"
              onClick={handleTriggerInstantRedo}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Instant Redo (90s)</span>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-hairline bg-paper">
            <div className="md:col-span-3 px-5 py-3.5 bg-surface/50">
              <span className="font-mono text-[11px] uppercase tracking-wider text-forest font-semibold">
                What Worked
              </span>
            </div>
            <div className="md:col-span-9 px-5 py-3.5 text-sm leading-relaxed text-ink">
              {whatWorkedText}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-hairline bg-paper">
            <div className="md:col-span-3 px-5 py-3.5 bg-surface/50">
              <span className="font-mono text-[11px] uppercase tracking-wider text-crimson font-semibold">
                One Thing to Fix
              </span>
            </div>
            <div className="md:col-span-9 px-5 py-3.5 text-sm leading-relaxed text-ink">
              {oneThingToFixText}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-hairline bg-paper">
            <div className="md:col-span-3 px-5 py-3.5 bg-surface/50">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink font-semibold">
                Stronger Answer Rewrite
              </span>
            </div>
            <div className="md:col-span-9 px-5 py-3.5 font-editorial text-[16px] leading-relaxed text-ink">
              &ldquo;{displayedAttempt.rubric.strongerRewrite}&rdquo;
            </div>
          </div>
        </section>

        {/* Asymmetric 5/7 Scorecard + Cited Transcript Split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <RubricScorecard
              rubric={displayedAttempt.rubric}
              selectedAxisId={selectedAxisId}
              onSelectAxis={setSelectedAxisId}
              attemptLabel={`Attempt ${displayedAttempt.attemptNumber}`}
              extendedAxes={report?.activeAttemptExtendedAxes}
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
              timestampedSegments={report?.activeTimestampedSegments}
              telemetrySummary={report?.activeTelemetrySummary}
            />
          </div>
        </div>

        {report ? <ActionableStepsPanel report={report} /> : null}

        {/* 90-Second Micro-Retake Panel */}
        <div ref={microRetakeRef} id="micro-retake-panel">
          <MicroRetakePanel
            question={activeQuestion}
            attempt1={attempt1}
            attempt2={attempt2}
            delta={activeDelta}
            externalOpenSignal={openRetakeSignal}
            speechLang={activeLocaleEntry.speechRecognitionLang}
            alternateSpeechLang={activeLocaleEntry.alternateSpeechLang}
            onRetakeSaved={handleRetakeSaved}
          />
        </div>
      </div>
    </PageShell>
  );
}
