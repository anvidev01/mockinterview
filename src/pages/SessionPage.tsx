import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { useInterviewSession } from '@/domains/interview/hooks/useInterviewSession';
import { useStudioWorkspace } from '@/domains/interview/hooks/useStudioWorkspace';
import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import { useLiveCaptions } from '@/domains/studio/hooks/useLiveCaptions';
import { usePresentationTelemetry } from '@/domains/studio/hooks/usePresentationTelemetry';
import { useStudioSession } from '@/domains/studio/hooks/useStudioSession';
import { AdaptiveFollowUpCard } from '@/features/session/AdaptiveFollowUpCard';
import { CodingSandboxPanel } from '@/features/session/CodingSandboxPanel';
import { InterviewerStage, type InterviewerState } from '@/features/session/InterviewerStage';
import { RehearsalStage } from '@/features/session/RehearsalStage';
import { ResponseComposer } from '@/features/session/ResponseComposer';
import { SessionSetupBar } from '@/features/session/SessionSetupBar';
import { SystemDesignWhiteboard } from '@/features/session/SystemDesignWhiteboard';
import { TelemetryStrip } from '@/features/session/TelemetryStrip';
import { PageShell } from '@/shared/layout/PageShell';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

type WorkspaceTab = 'response' | 'coding' | 'whiteboard';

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
  const [searchParams, setSearchParams] = useSearchParams();
  const { sessionRepository } = useStudioEngine();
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
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('response');
  const [isMicListening, setIsMicListening] = useState(false);

  const sessionClockStartRef = useRef<number>(Date.now());
  const recordedPromptQuestionIdRef = useRef<string | null>(null);
  const autostartTriggeredRef = useRef(false);

  useEffect(() => {
    if (searchParams.get('autostart') !== '1' || autostartTriggeredRef.current) {
      return;
    }
    autostartTriggeredRef.current = true;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('autostart');
    setSearchParams(nextParams, { replace: true });

    void (async () => {
      const existing = await sessionRepository.loadActiveSession();
      if (existing) {
        await refreshSession();
        return;
      }
      setIsStartingPreset(true);
      try {
        await startNewSession(buildBackendPresetProfile());
        await refreshSession();
      } finally {
        setIsStartingPreset(false);
      }
    })();
  }, [searchParams, setSearchParams, sessionRepository, startNewSession, refreshSession]);

  const {
    studioConfig,
    effectiveDeliveryMode,
    bandwidthState,
    manualDataSaver,
    setManualDataSaver,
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
  } = useStudioSession(session);

  const {
    segments,
    activeCaption,
    speechSynthesisSupported,
    isSpeakingPrompt,
    speakPrompt,
    stopSpeaking,
    recordInterviewerSegment,
    recordCandidateSegment,
    setLiveCandidateCaption,
    clearSegments,
  } = useLiveCaptions();

  const {
    telemetry,
    fillerBreakdown,
    cameraSupported,
    cameraActive,
    cameraError,
    toggleCamera,
  } = usePresentationTelemetry({
    text: draftAnswer,
    durationSeconds: elapsedSeconds,
    micActive: isMicListening,
    isLowBandwidth: bandwidthState.isLowBandwidth,
  });

  const framedPrompt = useMemo(() => {
    if (!currentQuestion) return '';
    return frameQuestion(currentQuestion);
  }, [currentQuestion, frameQuestion]);

  const isProbingOrScored =
    streamStatus === 'analyzing' ||
    streamStatus === 'streaming' ||
    currentAttempt !== null;

  const isFollowUpResolved =
    currentAttempt !== null &&
    (Boolean(currentAttempt.followUpAnswerText) || skippedAttemptId === currentAttempt.id);

  // Reset session-scoped caption clock when session id changes
  useEffect(() => {
    sessionClockStartRef.current = Date.now();
    recordedPromptQuestionIdRef.current = null;
    clearSegments();
  }, [session?.id, clearSegments]);

  // Reset local draft & timer when moving between questions
  useEffect(() => {
    setDraftAnswer('');
    setElapsedSeconds(0);
    setSkippedAttemptId(null);
    setActiveTab('response');
    setPendingCodingArtifact(null);
    setPendingWhiteboardArtifact(null);
    stopSpeaking();
  }, [currentQuestion?.id, stopSpeaking, setPendingCodingArtifact, setPendingWhiteboardArtifact]);

  // Record interviewer question into timestamped transcript when entering a question
  useEffect(() => {
    if (!session || session.status === 'completed' || !currentQuestion || !framedPrompt) {
      return;
    }
    if (recordedPromptQuestionIdRef.current === currentQuestion.id) {
      return;
    }
    recordedPromptQuestionIdRef.current = currentQuestion.id;
    const offsetMs = Date.now() - sessionClockStartRef.current;
    recordInterviewerSegment({
      text: framedPrompt,
      startOffsetMs: offsetMs,
      locale: studioConfig.locale,
    });
  }, [
    session,
    currentQuestion,
    framedPrompt,
    studioConfig.locale,
    recordInterviewerSegment,
  ]);

  // Stream live draft text into live captions only during active mic dictation
  useEffect(() => {
    if (isMicListening && draftAnswer.trim() && !isSpeakingPrompt) {
      setLiveCandidateCaption(draftAnswer.trim());
    }
  }, [isMicListening, draftAnswer, isSpeakingPrompt, setLiveCandidateCaption]);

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
    const trimmed = draftAnswer.trim();
    const endOffsetMs = Date.now() - sessionClockStartRef.current;
    const startOffsetMs = Math.max(0, endOffsetMs - elapsedSeconds * 1000);
    const candidateSeg = recordCandidateSegment({
      text: trimmed,
      startOffsetMs,
      endOffsetMs,
      locale: studioConfig.locale,
    });

    const createdAttempt = await submitPrimaryAnswer({
      answerText: trimmed,
      durationSeconds: elapsedSeconds,
    });

    if (createdAttempt) {
      const updatedSegments = [...segments, candidateSeg];
      if (createdAttempt.followUp) {
        const followUpOffset = Date.now() - sessionClockStartRef.current;
        const followUpSeg = recordInterviewerSegment({
          text: frameFollowUpProbe(createdAttempt.followUp.probeQuestion),
          startOffsetMs: followUpOffset,
          locale: studioConfig.locale,
        });
        updatedSegments.push(followUpSeg);
      }
      await enrichAttemptArtifacts({
        attemptId: createdAttempt.id,
        difficultyAtTurn: difficultyConfig.id,
        transcriptSegments: updatedSegments,
        telemetry,
        codingArtifact: pendingCodingArtifact,
        whiteboardArtifact: pendingWhiteboardArtifact,
      });
      await refreshSession();
    }
  };

  const handleSubmitFollowUp = async (followUpAnswerText: string) => {
    const endOffsetMs = Date.now() - sessionClockStartRef.current;
    recordCandidateSegment({
      text: followUpAnswerText,
      startOffsetMs: Math.max(0, endOffsetMs - 15000),
      endOffsetMs,
      locale: studioConfig.locale,
    });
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

  const interviewerState: InterviewerState =
    streamStatus === 'analyzing' || streamStatus === 'streaming'
      ? 'thinking'
      : isSpeakingPrompt
        ? 'speaking'
        : isMicListening
          ? 'listening'
          : 'idle';

  const liveStageCaption =
    activeCaption &&
    activeCaption.trim() !== framedPrompt.trim() &&
    (isMicListening || (isSpeakingPrompt && Boolean(currentAttempt?.followUp)))
      ? activeCaption
      : '';

  return (
    <PageShell>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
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

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {answeredCount > 0 ? (
              <Link
                to="/debrief"
                className="font-mono text-muted hover:text-terracotta transition-colors whitespace-nowrap"
              >
                Open debrief ({answeredCount}) →
              </Link>
            ) : null}
            <Link
              to="/workbench"
              className="font-mono text-muted hover:text-ink transition-colors whitespace-nowrap"
            >
              Change Resume / JD
            </Link>
          </div>
        </div>

        {/* Studio Calibration Bar (12 Formats, 4 Personalities, Difficulty Ramp, 8 Locales, Data-Saver) */}
        <SessionSetupBar
          studioConfig={studioConfig}
          effectiveDeliveryMode={effectiveDeliveryMode}
          bandwidthState={bandwidthState}
          manualDataSaver={manualDataSaver}
          difficultyTransition={difficultyTransition}
          onToggleDataSaver={setManualDataSaver}
          onUpdateConfig={(patch) => void updateStudioConfig(patch)}
        />

        {/* Editorial Interviewer Presence Bar & Timestamped Live Log */}
        <InterviewerStage
          personality={personalityConfig}
          deliveryMode={effectiveDeliveryMode}
          interviewerState={interviewerState}
          activeCaption={liveStageCaption}
          framedPrompt={framedPrompt}
          segments={segments}
          speechSynthesisSupported={speechSynthesisSupported}
          isSpeakingPrompt={isSpeakingPrompt}
          onSpeakPrompt={() => speakPrompt(framedPrompt, studioConfig.locale)}
          onStopSpeaking={stopSpeaking}
          dataSaverNotice={bandwidthState.statusNotice}
        />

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
          framedPrompt={framedPrompt}
          formatLabel={formatConfig.label}
          difficultyLabel={difficultyConfig.label}
          difficultyReason={difficultyTransition.reason}
          bilingualHint={localeCoaching.comprehensionHint}
          coachingModeLabel={localeCoaching.modeLabel}
        >
          {!isProbingOrScored ? (
            <div className="space-y-4">
              {/* Live Verbal + Optional Camera Telemetry Strip */}
              <TelemetryStrip
                telemetry={telemetry}
                fillerBreakdown={fillerBreakdown}
                cameraSupported={cameraSupported}
                cameraActive={cameraActive}
                cameraError={cameraError}
                isLowBandwidth={bandwidthState.isLowBandwidth}
                dataSaverNotice={bandwidthState.statusNotice}
                onToggleCamera={() => void toggleCamera()}
              />

              {/* Response / Coding Sandbox / Design Whiteboard Workspace Tabs */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2"
                role="tablist"
                aria-label="Session workspace tools"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'response'}
                    onClick={() => setActiveTab('response')}
                    className={cn(
                      'rounded-[4px] border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer',
                      activeTab === 'response'
                        ? 'border-terracotta bg-accent-soft text-terracotta font-semibold'
                        : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
                    )}
                  >
                    Response
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'coding'}
                    onClick={() => setActiveTab('coding')}
                    className={cn(
                      'rounded-[4px] border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer',
                      activeTab === 'coding'
                        ? 'border-terracotta bg-accent-soft text-terracotta font-semibold'
                        : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
                    )}
                  >
                    Coding Sandbox
                    {pendingCodingArtifact ? ' (Attached)' : ''}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'whiteboard'}
                    onClick={() => setActiveTab('whiteboard')}
                    className={cn(
                      'rounded-[4px] border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer',
                      activeTab === 'whiteboard'
                        ? 'border-terracotta bg-accent-soft text-terracotta font-semibold'
                        : 'border-hairline-strong bg-surface-raised text-muted hover:text-ink'
                    )}
                  >
                    Design Whiteboard
                    {pendingWhiteboardArtifact ? ' (Attached)' : ''}
                  </button>
                </div>

                <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                  {localeCoaching.coachingNote}
                </span>
              </div>

              {activeTab === 'response' ? (
                <ResponseComposer
                  value={draftAnswer}
                  onChange={setDraftAnswer}
                  onSubmit={() => void handleSubmitPrimary()}
                  isSubmitting={false}
                  expectedMetricsHint={currentQuestion.expectedMetricsHint}
                  speechLang={localeConfig.speechRecognitionLang}
                  alternateSpeechLang={localeConfig.alternateSpeechLang}
                  onListeningChange={setIsMicListening}
                  attachedCodingArtifact={pendingCodingArtifact}
                  attachedWhiteboardArtifact={pendingWhiteboardArtifact}
                />
              ) : null}

              {activeTab === 'coding' ? (
                <CodingSandboxPanel
                  attachedArtifact={pendingCodingArtifact}
                  onAttachArtifact={setPendingCodingArtifact}
                />
              ) : null}

              {activeTab === 'whiteboard' ? (
                <SystemDesignWhiteboard
                  attachedArtifact={pendingWhiteboardArtifact}
                  onAttachArtifact={setPendingWhiteboardArtifact}
                  isLowBandwidth={bandwidthState.isLowBandwidth}
                />
              ) : null}
            </div>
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
                personalityLabel={personalityConfig.label}
                framedProbeQuestion={
                  currentAttempt?.followUp
                    ? frameFollowUpProbe(currentAttempt.followUp.probeQuestion)
                    : undefined
                }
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
