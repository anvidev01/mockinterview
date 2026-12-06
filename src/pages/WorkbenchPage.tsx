import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStudioWorkspace } from '@/domains/interview/hooks/useStudioWorkspace';
import type { CandidateProfile } from '@/domains/interview/types/interview.types';
import { useResumeAudit } from '@/domains/resume/hooks/useResumeAudit';
import { applicationTrackerRepository } from '@/domains/resume/repositories/applicationTrackerRepository';
import { ClaimCredibilityPanel } from '@/features/workbench/ClaimCredibilityPanel';
import { GapProbeMatrix } from '@/features/workbench/GapProbeMatrix';
import { IntakeForm } from '@/features/workbench/IntakeForm';
import { QuestionRoadmap } from '@/features/workbench/QuestionRoadmap';
import { ResumeImproverPanel } from '@/features/workbench/ResumeImproverPanel';
import { PageShell } from '@/shared/layout/PageShell';
import { BackendStatusBadge } from '@/shared/ui/BackendStatusBadge';
import { Button } from '@/shared/ui/Button';
import { cn } from '@/shared/ui/cn';

export function WorkbenchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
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
  } = useStudioWorkspace();

  const [highlightedGapId, setHighlightedGapId] = useState<string | null>(null);
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [linkedAppNotice, setLinkedAppNotice] = useState<string | null>(null);
  const appliedPresetParamRef = useRef<string | null>(null);
  const appliedAppParamRef = useRef<string | null>(null);

  const {
    parsedResume,
    compatibility,
    credibility,
    improvementPlan,
    applyBulletSuggestion,
    insertMissingKeyword,
  } = useResumeAudit(profile, (patch) => {
    const nextProfile: CandidateProfile = { ...profile, ...patch };
    updateProfile(patch);
    void runGapAnalysis(nextProfile);
  });

  useEffect(() => {
    const presetParam = searchParams.get('preset');
    if (!presetParam || appliedPresetParamRef.current === presetParam) {
      return;
    }
    appliedPresetParamRef.current = presetParam;
    void selectPreset(presetParam).then(() => {
      setSearchParams({}, { replace: true });
    });
  }, [searchParams, selectPreset, setSearchParams]);

  useEffect(() => {
    const appParam = searchParams.get('appId');
    if (!appParam || appliedAppParamRef.current === appParam) {
      return;
    }
    appliedAppParamRef.current = appParam;
    const trackedApp = applicationTrackerRepository.getById(appParam);
    if (!trackedApp) {
      setSearchParams({}, { replace: true });
      return;
    }

    const nextProfile: CandidateProfile = {
      ...profile,
      presetId: null,
      roleTitle: `${trackedApp.roleTitle} (${trackedApp.company})`,
      targetCompany: trackedApp.company,
      formatId: trackedApp.formatId,
      roundType: trackedApp.roundType,
      seniority: trackedApp.seniority,
      jobDescriptionText: trackedApp.jobDescriptionText,
    };

    updateProfile(nextProfile);
    setLinkedAppNotice(`Loaded target role from Tracker: ${trackedApp.company} (${trackedApp.roleTitle})`);
    void runGapAnalysis(nextProfile).then(() => {
      setSearchParams({}, { replace: true });
    });
  }, [profile, runGapAnalysis, searchParams, setSearchParams, updateProfile]);

  const handleApplyPresetProfile = (patch: Partial<CandidateProfile>) => {
    setHighlightedGapId(null);
    setLinkedAppNotice(null);
    const nextProfile: CandidateProfile = { ...profile, ...patch };
    updateProfile(patch);
    void runGapAnalysis(nextProfile);
  };

  const handleStartSession = async () => {
    setIsStartingSession(true);
    try {
      const created = await startNewSession();
      if (created) {
        navigate('/session');
      }
    } finally {
      setIsStartingSession(false);
    }
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-8">
        {/* Compact Studio Control Header */}
        <header className="grid grid-cols-1 gap-6 border-b border-hairline pb-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8 space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-terracotta">
                Resume + Target JD Workbench
              </span>
              <span className="hidden sm:inline text-hairline-strong">·</span>
              <span className="font-mono text-[11px] text-subtle">
                Local browser storage · Zero-login calibration
              </span>
              <BackendStatusBadge compact />
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-[-0.03em] text-ink leading-[1.06]">
              Map the discrepancies between your resume and the job description.
            </h1>
            <p className="max-w-2xl text-sm sm:text-[15px] leading-relaxed text-muted">
              Load a preset or paste your own material. Mocklingo isolates missing JD proof and
              under-leveraged resume metrics, then generates a tailored 3-question round built to
              probe those exact lines.
            </p>
          </div>

          <div className="lg:col-span-4 lg:flex lg:justify-end">
            {activeSession ? (
              <div className="w-full rounded-[4px] border border-hairline-strong bg-surface p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                    Saved Session Found
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-ink">
                    {new Set(activeSession.attempts.map((a) => a.questionId)).size} /{' '}
                    {activeSession.gapMatrix.roadmap.length} answered
                  </span>
                </div>
                <p className="text-xs font-medium text-ink truncate">
                  {activeSession.profile.roleTitle}
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <Link
                    to={activeSession.status === 'completed' ? '/debrief' : '/session'}
                    className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline"
                  >
                    <span>
                      {activeSession.status === 'completed' ? 'Open Debrief' : 'Resume Session'}
                    </span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                  <span className="text-hairline-strong">|</span>
                  <button
                    type="button"
                    onClick={() => void clearSession()}
                    className="text-xs text-muted hover:text-ink cursor-pointer"
                  >
                    Clear saved
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full rounded-[4px] border border-hairline bg-surface px-4 py-3 text-xs text-muted">
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink mb-1">
                  Supported Formats
                </p>
                <p>
                  Paste plain text or upload local <code className="font-mono text-ink">.txt</code> /{' '}
                  <code className="font-mono text-ink">.md</code> files directly below.
                </p>
              </div>
            )}
          </div>
        </header>

        {error ? (
          <div
            role="alert"
            className="rounded-[4px] border border-crimson/40 bg-crimson-soft px-4 py-3 text-sm text-crimson"
          >
            {error}
          </div>
        ) : null}

        {linkedAppNotice ? (
          <div className="rounded-[4px] border border-forest/35 bg-forest-soft px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink">
            <span className="font-medium text-forest">{linkedAppNotice}</span>
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleStartSession()}
              disabled={isStartingSession || isAnalyzing}
            >
              <span>Start Mock Interview Now</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        ) : null}

        {/* Intake Form */}
        <IntakeForm
          profile={profile}
          presets={presets}
          isAnalyzing={isAnalyzing}
          onSelectPreset={(presetId) => {
            setHighlightedGapId(null);
            setLinkedAppNotice(null);
            void selectPreset(presetId);
          }}
          onUpdateProfile={updateProfile}
          onApplyPresetProfile={handleApplyPresetProfile}
          onRunGapAnalysis={() => {
            setHighlightedGapId(null);
            void runGapAnalysis();
          }}
        />

        {/* Quick-Launch Bar */}
        <section
          aria-label="Quick-launch mock interview"
          className="border border-hairline-strong bg-surface-raised rounded-[4px] grid grid-cols-1 divide-y divide-hairline md:grid-cols-12 md:divide-y-0 md:divide-x overflow-hidden"
        >
          <div className="md:col-span-3 px-4 py-3 flex items-center justify-between gap-2 bg-paper">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
              JD Match
            </span>
            <span
              className={cn(
                'font-mono text-base font-semibold tabular-nums',
                !gapMatrix
                  ? 'text-subtle'
                  : gapMatrix.matchCoveragePercent >= 70
                    ? 'text-forest'
                    : gapMatrix.matchCoveragePercent >= 45
                      ? 'text-amber'
                      : 'text-crimson'
              )}
            >
              {gapMatrix ? `${gapMatrix.matchCoveragePercent}%` : '--'}
            </span>
          </div>

          <div className="md:col-span-5 px-4 py-3 flex items-center justify-between gap-2 bg-paper">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
              Exposed Gaps
            </span>
            <span className="font-mono text-xs tabular-nums text-ink truncate">
              {gapMatrix
                ? `${gapMatrix.missingCount} missing · ${gapMatrix.underLeveragedCount} under-leveraged · ${gapMatrix.matchedCount} matched`
                : 'Analyzing resume vs. JD...'}
            </span>
          </div>

          <div className="md:col-span-4 px-4 py-2.5 flex items-center justify-end bg-surface">
            <Button
              variant="primary"
              size="md"
              className="w-full md:w-auto"
              onClick={() => void handleStartSession()}
              disabled={isStartingSession || isAnalyzing || !gapMatrix}
            >
              <span>{isStartingSession ? 'Starting Round...' : 'Start 3-Question Round'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </section>

        {/* Campus Compatibility & Claim Credibility Audit */}
        <ClaimCredibilityPanel
          parsedResume={parsedResume}
          compatibility={compatibility}
          credibility={credibility}
        />

        {/* AI Resume Bullet Improver */}
        <ResumeImproverPanel
          plan={improvementPlan}
          resumeText={profile.resumeText}
          onApplySuggestion={applyBulletSuggestion}
          onInsertMissingKeyword={insertMissingKeyword}
        />

        {/* Computed Gap Matrix & Roadmap */}
        {gapMatrix ? (
          <div className="space-y-8">
            <GapProbeMatrix
              gapMatrix={gapMatrix}
              highlightedGapId={highlightedGapId}
              onSelectGap={setHighlightedGapId}
            />

            <QuestionRoadmap
              roadmap={gapMatrix.roadmap}
              highlightedGapId={highlightedGapId}
              onSelectQuestionGap={setHighlightedGapId}
              onStartSession={() => void handleStartSession()}
              isStarting={isStartingSession || isAnalyzing}
            />
          </div>
        ) : (
          <div className="rounded-[4px] border border-hairline bg-surface text-center py-10 px-4 space-y-3">
            <p className="font-editorial text-lg text-ink">
              Computing your Resume-to-JD Gap Matrix...
            </p>
            <div>
              <Button variant="outline" size="sm" onClick={() => void runGapAnalysis()}>
                Run gap analysis now
              </Button>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
