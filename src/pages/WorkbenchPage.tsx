import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStudioWorkspace } from '@/domains/interview/hooks/useStudioWorkspace';
import { GapProbeMatrix } from '@/features/workbench/GapProbeMatrix';
import { IntakeForm } from '@/features/workbench/IntakeForm';
import { QuestionRoadmap } from '@/features/workbench/QuestionRoadmap';
import { PageShell } from '@/shared/layout/PageShell';
import { Button } from '@/shared/ui/Button';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';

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
  const appliedPresetParamRef = useRef<string | null>(null);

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
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 space-y-10">
        {/* Editorial Page Header */}
        <header className="grid grid-cols-1 gap-6 border-b border-hairline pb-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta">
                Resume + Target JD Workbench
              </span>
              <span className="hidden sm:inline text-hairline-strong">·</span>
              <span className="font-mono text-[11px] text-muted">
                Local browser storage · Zero-login calibration
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl tracking-tight text-ink leading-[1.06]">
              Map the discrepancies between your{' '}
              <span className="italic text-terracotta">resume</span> and the{' '}
              <span className="italic">job description</span>.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-muted">
              Load a preset or paste your own material. Mocklingo isolates missing JD proof and
              under-leveraged resume metrics, then generates a tailored 3-question round built to
              probe those exact lines.
            </p>
          </div>

          <div className="lg:col-span-4 lg:flex lg:justify-end">
            {activeSession ? (
              <HairlinePanel tone="surface" padded={false} className="p-3.5 w-full space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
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
              </HairlinePanel>
            ) : (
              <div className="rounded-sm border border-hairline bg-surface/50 px-4 py-3 text-xs text-muted">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink mb-1">
                  Supported Formats
                </p>
                <p>
                  Paste plain text or upload local <code className="font-mono">.txt</code> /{' '}
                  <code className="font-mono">.md</code> files. PDF/DOCX server extraction arrives in
                  Phase 2.
                </p>
              </div>
            )}
          </div>
        </header>

        {error ? (
          <div
            role="alert"
            className="rounded-sm border border-crimson/40 bg-crimson/8 px-4 py-3 text-sm text-crimson"
          >
            {error}
          </div>
        ) : null}

        {/* Intake Form */}
        <IntakeForm
          profile={profile}
          presets={presets}
          isAnalyzing={isAnalyzing}
          onSelectPreset={(presetId) => {
            setHighlightedGapId(null);
            void selectPreset(presetId);
          }}
          onUpdateProfile={updateProfile}
          onRunGapAnalysis={() => {
            setHighlightedGapId(null);
            void runGapAnalysis();
          }}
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
          <HairlinePanel tone="surface" className="text-center py-10 space-y-3">
            <p className="font-editorial text-lg text-ink">
              Computing your Resume-to-JD Gap Matrix…
            </p>
            <div>
              <Button variant="outline" size="sm" onClick={() => void runGapAnalysis()}>
                Run gap analysis now
              </Button>
            </div>
          </HairlinePanel>
        )}
      </div>
    </PageShell>
  );
}
