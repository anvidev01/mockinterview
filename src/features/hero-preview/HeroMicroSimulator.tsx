import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CornerDownRight, Play } from 'lucide-react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import { useStudioWorkspace } from '@/domains/interview/hooks/useStudioWorkspace';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import type {
  AdaptiveFollowUp,
  CandidateProfile,
  CitedAnnotation,
  GapMatrix,
  RolePreset,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { HairlinePanel } from '@/shared/ui/HairlinePanel';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';
import { cn } from '@/shared/ui/cn';

const SHORT_PRESET_LABELS: Record<string, string> = {
  'backend-systems': 'Backend Systems',
  'growth-pm': 'Growth PM',
  'data-analyst': 'Data Analyst',
};

function toCandidateProfile(preset: RolePreset): CandidateProfile {
  return {
    presetId: preset.id,
    roleTitle: preset.title,
    seniority: preset.seniority,
    roundType: preset.roundType,
    resumeText: preset.resumeText,
    jobDescriptionText: preset.jobDescriptionText,
  };
}

interface ProbeOutput {
  followUp: AdaptiveFollowUp;
  rubric: RubricBreakdown;
}

export function HeroMicroSimulator() {
  const navigate = useNavigate();
  const { gapAnalyzer, adaptiveInterviewer, rubricEvaluator } = useStudioEngine();
  const { startNewSession, isAnalyzing: isStartingSession } = useStudioWorkspace();

  const [selectedPresetId, setSelectedPresetId] = useState<string>(ROLE_PRESETS[0]!.id);
  const selectedPreset = useMemo(
    () => ROLE_PRESETS.find((preset) => preset.id === selectedPresetId) ?? ROLE_PRESETS[0]!,
    [selectedPresetId]
  );

  const [gapMatrix, setGapMatrix] = useState<GapMatrix | null>(null);
  const [answerText, setAnswerText] = useState<string>(selectedPreset.heroSampleWeakAnswer);
  const [activeSampleKind, setActiveSampleKind] = useState<'weak' | 'strong' | 'custom'>('weak');
  const [probeOutput, setProbeOutput] = useState<ProbeOutput | null>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [isStale, setIsStale] = useState<boolean>(false);

  const runProbeFor = useCallback(
    async (preset: RolePreset, matrix: GapMatrix, text: string) => {
      const question = matrix.roadmap[0];
      if (!question || !text.trim()) return;

      setIsProbing(true);
      try {
        const profile = toCandidateProfile(preset);
        const [followUp, rubric] = await Promise.all([
          adaptiveInterviewer.generateFollowUp({
            question,
            answerText: text,
            profile,
            gapMatrix: matrix,
          }),
          rubricEvaluator.evaluateAnswer({
            question,
            answerText: text,
            profile,
            gapMatrix: matrix,
          }),
        ]);
        setProbeOutput({ followUp, rubric });
        setSelectedAnnotationId(rubric.annotations[0]?.id ?? null);
        setIsStale(false);
      } finally {
        setIsProbing(false);
      }
    },
    [adaptiveInterviewer, rubricEvaluator]
  );

  useEffect(() => {
    let cancelled = false;
    async function hydratePreset() {
      const profile = toCandidateProfile(selectedPreset);
      const matrix = await gapAnalyzer.analyzeProfile(profile);
      if (cancelled) return;
      setGapMatrix(matrix);
      setAnswerText(selectedPreset.heroSampleWeakAnswer);
      setActiveSampleKind('weak');
      await runProbeFor(selectedPreset, matrix, selectedPreset.heroSampleWeakAnswer);
    }
    void hydratePreset();
    return () => {
      cancelled = true;
    };
  }, [gapAnalyzer, runProbeFor, selectedPreset]);

  const highlightedGap = useMemo(() => {
    if (!gapMatrix) return null;
    return (
      gapMatrix.items.find((item) => item.category === 'missing-jd-requirement') ??
      gapMatrix.items.find((item) => item.category === 'under-leveraged-resume') ??
      gapMatrix.items[0] ??
      null
    );
  }, [gapMatrix]);

  const primaryQuestion = gapMatrix?.roadmap[0] ?? null;

  const activeAnnotation: CitedAnnotation | null = useMemo(() => {
    if (!probeOutput) return null;
    return (
      probeOutput.rubric.annotations.find((item) => item.id === selectedAnnotationId) ??
      probeOutput.rubric.annotations[0] ??
      null
    );
  }, [probeOutput, selectedAnnotationId]);

  const handleLoadSample = (kind: 'weak' | 'strong') => {
    const nextText =
      kind === 'weak'
        ? selectedPreset.heroSampleWeakAnswer
        : selectedPreset.heroSampleStrongAnswer;
    setAnswerText(nextText);
    setActiveSampleKind(kind);
    setIsStale(true);
  };

  const handleRunProbeClick = async () => {
    if (!gapMatrix || !answerText.trim()) return;
    await runProbeFor(selectedPreset, gapMatrix, answerText);
  };

  const handleStartFullRound = async () => {
    const session = await startNewSession(toCandidateProfile(selectedPreset));
    if (session) {
      navigate('/session');
    }
  };

  return (
    <HairlinePanel
      tone="raised"
      padded={false}
      className="overflow-hidden border-hairline-strong"
      aria-label="30-second interactive interview micro-simulation"
    >
      {/* Top Studio Strip + Preset Tabs */}
      <div className="border-b border-hairline bg-surface/75 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-terracotta" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink">
              30-Second Micro-Probe
            </span>
          </div>
          <span className="font-mono text-[11px] text-muted">
            Live local rubric engine
          </span>
        </div>

        <div
          className="mt-2.5 flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Switch sample role preset"
        >
          {ROLE_PRESETS.map((preset) => {
            const active = preset.id === selectedPreset.id;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedPresetId(preset.id)}
                className={cn(
                  'rounded-sm border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-hairline-strong bg-paper text-muted hover:text-ink'
                )}
              >
                {SHORT_PRESET_LABELS[preset.id] ?? preset.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Extracted Resume-vs-JD Gap Snippet */}
      <div className="border-b border-hairline bg-paper px-4 py-3.5 sm:px-5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta">
            Extracted Resume vs. JD Gap
          </span>
          {gapMatrix ? (
            <span className="font-mono text-[11px] tabular-nums text-muted">
              {gapMatrix.matchCoveragePercent}% JD coverage · {gapMatrix.missingCount} gap
              {gapMatrix.missingCount === 1 ? '' : 's'} flagged
            </span>
          ) : null}
        </div>

        {highlightedGap ? (
          <div className="rounded-sm border border-hairline bg-surface/50 px-3 py-2 text-xs space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-1.5">
              <span className="font-semibold text-ink">{highlightedGap.skillOrTheme}</span>
              <span className="font-mono text-[10px] uppercase text-crimson">
                {highlightedGap.category === 'missing-jd-requirement'
                  ? 'Missing JD Proof'
                  : 'Under-Leveraged Bullet'}
              </span>
            </div>
            <p className="text-muted leading-snug">
              <span className="font-mono text-[10px] uppercase text-ink/70 mr-1.5">JD:</span>
              {highlightedGap.jdRequirement}
            </p>
          </div>
        ) : null}

        {primaryQuestion ? (
          <p className="font-editorial text-[16px] leading-snug text-ink pt-0.5">
            &ldquo;{primaryQuestion.prompt}&rdquo;
          </p>
        ) : null}
      </div>

      {/* Candidate Draft Composer & Sample Switcher */}
      <div className="border-b border-hairline bg-surface-raised px-4 py-3.5 sm:px-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="hero-micro-answer"
            className="font-mono text-[10px] uppercase tracking-wider text-muted"
          >
            Your Draft Response
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleLoadSample('weak')}
              className={cn(
                'rounded-sm border px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer',
                activeSampleKind === 'weak'
                  ? 'border-crimson/40 bg-crimson/10 text-crimson'
                  : 'border-hairline-strong bg-paper text-muted hover:text-ink'
              )}
            >
              Sample weak answer
            </button>
            <button
              type="button"
              onClick={() => handleLoadSample('strong')}
              className={cn(
                'rounded-sm border px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer',
                activeSampleKind === 'strong'
                  ? 'border-forest/40 bg-forest/10 text-forest'
                  : 'border-hairline-strong bg-paper text-muted hover:text-ink'
              )}
            >
              Sample strong answer
            </button>
          </div>
        </div>

        <textarea
          id="hero-micro-answer"
          rows={4}
          value={answerText}
          onChange={(e) => {
            setAnswerText(e.target.value);
            setActiveSampleKind('custom');
            setIsStale(true);
          }}
          placeholder="Type your own answer or load a sample above..."
          className="w-full rounded-sm border border-hairline-strong bg-paper px-3 py-2 text-xs sm:text-[13px] leading-relaxed text-ink focus:border-terracotta focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-muted">
            {isStale ? 'Draft changed — run probe to update citations' : 'Citations synced to draft'}
          </span>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleRunProbeClick()}
            disabled={isProbing || !answerText.trim()}
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            <span>{isProbing ? 'Probing…' : 'Run adaptive probe'}</span>
          </Button>
        </div>
      </div>

      {/* Live Adaptive Probe + Cited Tags + Compact 5-Axis Hairline Summary */}
      {probeOutput ? (
        <div
          className={cn(
            'bg-paper px-4 py-4 sm:px-5 space-y-4 transition-opacity',
            isStale && 'opacity-80'
          )}
        >
          {/* Adaptive Follow-Up */}
          <div className="rounded-sm border border-hairline-strong bg-surface/65 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-terracotta">
                <CornerDownRight className="h-3 w-3" aria-hidden="true" />
                Adaptive Follow-Up Triggered
              </span>
              <ScoreBadge score={probeOutput.rubric.overallScore} label="Overall" />
            </div>
            <p className="font-mono text-[11px] text-muted">
              Reason: {probeOutput.followUp.triggerReason}
            </p>
            <p className="font-editorial text-[15px] leading-snug text-ink">
              &ldquo;{probeOutput.followUp.probeQuestion}&rdquo;
            </p>
          </div>

          {/* Inline Cited TranscriptTag Badges */}
          {probeOutput.rubric.annotations.length > 0 ? (
            <div className="space-y-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
                Cited Transcript Signals (click to inspect)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {probeOutput.rubric.annotations.map((annotation) => (
                  <TranscriptTag
                    key={annotation.id}
                    tag={annotation.tag}
                    label={annotation.label}
                    active={activeAnnotation?.id === annotation.id}
                    onClick={() => setSelectedAnnotationId(annotation.id)}
                  />
                ))}
              </div>
              {activeAnnotation ? (
                <div className="rounded-sm border border-hairline bg-surface-raised px-3 py-2 text-xs space-y-1">
                  <p className="font-editorial italic text-ink/90">
                    &ldquo;{activeAnnotation.excerpt}&rdquo;
                  </p>
                  <p className="text-muted leading-snug">{activeAnnotation.coachingNote}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Compact 5-Axis Hairline Score Summary */}
          <div className="space-y-2 pt-1 border-t border-hairline">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-muted">
              5-Axis Rubric Breakdown
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {probeOutput.rubric.axes.map((axis) => (
                <div key={axis.axisId} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-ink/90 truncate pr-2">{axis.label}</span>
                    <span className="font-mono tabular-nums text-ink font-medium">
                      {axis.score}
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-sm bg-surface overflow-hidden">
                    <div
                      className={cn(
                        'h-full',
                        axis.score >= 80
                          ? 'bg-forest'
                          : axis.score >= 62
                            ? 'bg-ochre'
                            : 'bg-crimson'
                      )}
                      style={{ width: `${axis.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dual Studio Handoff CTAs */}
          <div className="flex flex-col gap-2 border-t border-hairline pt-3 sm:flex-row">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => navigate(`/workbench?preset=${selectedPreset.id}`)}
            >
              <span>Load in Gap Workbench</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="flex-1 whitespace-nowrap"
              onClick={() => void handleStartFullRound()}
              disabled={isStartingSession}
            >
              <span>
                {isStartingSession ? 'Starting session…' : 'Start 3-question round'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </HairlinePanel>
  );
}
