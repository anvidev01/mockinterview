import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, CornerDownRight, Play, SlidersHorizontal } from 'lucide-react';
import { useStudioEngine } from '@/app/StudioEngineProvider';
import {
  evaluateRequirementCoverage,
  getHireCalibration,
} from '@/domains/interview/engine/rubricScorer';
import { useStudioWorkspace } from '@/domains/interview/hooks/useStudioWorkspace';
import { ROLE_PRESETS } from '@/domains/interview/repositories/presets';
import type {
  AdaptiveFollowUp,
  CandidateProfile,
  CandidateSeniority,
  CitedAnnotation,
  GapMatrix,
  RolePreset,
  RubricBreakdown,
} from '@/domains/interview/types/interview.types';
import { Button } from '@/shared/ui/Button';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { TranscriptTag } from '@/shared/ui/TranscriptTag';
import { cn } from '@/shared/ui/cn';

const SHORT_PRESET_LABELS: Record<string, string> = {
  'backend-systems': 'Backend Systems',
  'growth-pm': 'Growth PM',
  'data-analyst': 'Data Analyst',
};

const SENIORITY_OPTIONS: Array<{ value: CandidateSeniority; label: string }> = [
  { value: 'early-career', label: 'Early Career' },
  { value: 'mid-senior', label: 'Mid-Senior' },
  { value: 'staff-lead', label: 'Staff / Lead' },
];

const DEFAULT_CUSTOM_RESUME = [
  '- Built event-driven billing reconciliation jobs in Go and PostgreSQL processing $1.4M/day with 99.95% reliability.',
  '- Cut checkout API p99 latency from 310ms to 95ms by introducing bounded Redis read-through caching.',
].join('\n');

const DEFAULT_CUSTOM_JD = [
  '- Design idempotent payment workflows with sub-120ms p99 latency and strict ledger consistency.',
  '- Architect multi-region active-active database failover and automated dead-letter replay tooling.',
].join('\n');

function presetToProfile(preset: RolePreset, seniority: CandidateSeniority): CandidateProfile {
  return {
    presetId: preset.id,
    roleTitle: preset.title,
    seniority,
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

  const [inputMode, setInputMode] = useState<'preset' | 'custom'>('preset');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ROLE_PRESETS[0]!.id);
  const selectedPreset = useMemo(
    () => ROLE_PRESETS.find((preset) => preset.id === selectedPresetId) ?? ROLE_PRESETS[0]!,
    [selectedPresetId]
  );

  const [seniority, setSeniority] = useState<CandidateSeniority>(selectedPreset.seniority);
  const [customRoleTitle, setCustomRoleTitle] = useState<string>('Platform Software Engineer');
  const [customResumeText, setCustomResumeText] = useState<string>(DEFAULT_CUSTOM_RESUME);
  const [customJdText, setCustomJdText] = useState<string>(DEFAULT_CUSTOM_JD);

  const [gapMatrix, setGapMatrix] = useState<GapMatrix | null>(null);
  const [answerText, setAnswerText] = useState<string>(selectedPreset.heroSampleWeakAnswer);
  const [activeSampleKind, setActiveSampleKind] = useState<'weak' | 'strong' | 'custom'>('weak');
  const [probeOutput, setProbeOutput] = useState<ProbeOutput | null>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [isAnalyzingMatch, setIsAnalyzingMatch] = useState<boolean>(false);
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [isStale, setIsStale] = useState<boolean>(false);

  const activeProfile: CandidateProfile = useMemo(() => {
    if (inputMode === 'custom') {
      return {
        presetId: null,
        roleTitle: customRoleTitle.trim() || 'Target Role',
        seniority,
        roundType: 'technical',
        resumeText: customResumeText,
        jobDescriptionText: customJdText,
      };
    }
    return presetToProfile(selectedPreset, seniority);
  }, [inputMode, customRoleTitle, customResumeText, customJdText, selectedPreset, seniority]);

  const runProbeFor = useCallback(
    async (profile: CandidateProfile, matrix: GapMatrix, text: string) => {
      const question = matrix.roadmap[0];
      if (!question || !text.trim()) return;

      setIsProbing(true);
      try {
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

  // Hydrate preset mode changes (preset or seniority)
  useEffect(() => {
    if (inputMode !== 'preset') return;
    let cancelled = false;

    async function hydratePreset() {
      const profile = presetToProfile(selectedPreset, seniority);
      const matrix = await gapAnalyzer.analyzeProfile(profile);
      if (cancelled) return;
      setGapMatrix(matrix);
      const nextDraft =
        activeSampleKind === 'strong'
          ? selectedPreset.heroSampleStrongAnswer
          : selectedPreset.heroSampleWeakAnswer;
      setAnswerText(nextDraft);
      await runProbeFor(profile, matrix, nextDraft);
    }

    void hydratePreset();
    return () => {
      cancelled = true;
    };
  }, [gapAnalyzer, inputMode, runProbeFor, selectedPreset, seniority]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSwitchPreset = (preset: RolePreset) => {
    setSelectedPresetId(preset.id);
    setSeniority(preset.seniority);
    setActiveSampleKind('weak');
    setInputMode('preset');
  };

  const handleAnalyzeCustomMatch = async () => {
    if (!customResumeText.trim() || !customJdText.trim()) return;
    setIsAnalyzingMatch(true);
    try {
      const matrix = await gapAnalyzer.analyzeProfile(activeProfile);
      setGapMatrix(matrix);
      const draftToProbe =
        answerText.trim() ||
        'We updated the backend services to handle higher traffic and improve reliability for our users.';
      if (!answerText.trim()) {
        setAnswerText(draftToProbe);
      }
      await runProbeFor(activeProfile, matrix, draftToProbe);
    } finally {
      setIsAnalyzingMatch(false);
    }
  };

  const handleSwitchMode = async (nextMode: 'preset' | 'custom') => {
    setInputMode(nextMode);
    if (nextMode === 'custom') {
      const customProfile: CandidateProfile = {
        presetId: null,
        roleTitle: customRoleTitle.trim() || 'Target Role',
        seniority,
        roundType: 'technical',
        resumeText: customResumeText,
        jobDescriptionText: customJdText,
      };
      setIsAnalyzingMatch(true);
      try {
        const matrix = await gapAnalyzer.analyzeProfile(customProfile);
        setGapMatrix(matrix);
        const initialCustomDraft =
          'We updated the payment APIs and caching layer to handle higher checkout load and keep latency steady.';
        setAnswerText(initialCustomDraft);
        setActiveSampleKind('custom');
        await runProbeFor(customProfile, matrix, initialCustomDraft);
      } finally {
        setIsAnalyzingMatch(false);
      }
    }
  };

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

  const coverageSteps = useMemo(
    () => evaluateRequirementCoverage(answerText),
    [answerText]
  );

  const hireCalibration = useMemo(
    () => (probeOutput ? getHireCalibration(probeOutput.rubric.overallScore) : null),
    [probeOutput]
  );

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
    await runProbeFor(activeProfile, gapMatrix, answerText);
  };

  const handleStartFullRound = async () => {
    const session = await startNewSession(activeProfile);
    if (session) {
      navigate('/session');
    }
  };

  return (
    <section
      className="border border-hairline-strong bg-surface-raised rounded-[4px] divide-y divide-hairline overflow-hidden"
      aria-label="Interactive Resume and Job Description micro-simulation"
    >
      {/* Band 1: Studio Mode Switch, Role Presets / Custom Inputs & Seniority Bar */}
      <div className="bg-surface px-4 py-3.5 sm:px-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-terracotta" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink font-medium">
              Live Gap &amp; Probe Stage
            </span>
          </div>

          {/* Preset vs. Custom Resume + JD Mode Switch */}
          <div
            className="inline-flex items-center rounded-[4px] border border-hairline-strong bg-paper p-0.5"
            role="tablist"
            aria-label="Input source mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'preset'}
              onClick={() => void handleSwitchMode('preset')}
              className={cn(
                'rounded-[2px] px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
                inputMode === 'preset'
                  ? 'bg-ink text-paper font-medium'
                  : 'text-muted hover:text-ink'
              )}
            >
              Presets
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'custom'}
              onClick={() => void handleSwitchMode('custom')}
              className={cn(
                'rounded-[2px] px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
                inputMode === 'custom'
                  ? 'bg-ink text-paper font-medium'
                  : 'text-muted hover:text-ink'
              )}
            >
              Custom Resume + JD
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {inputMode === 'preset' ? (
            <div
              className="flex flex-wrap gap-1.5"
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
                    onClick={() => handleSwitchPreset(preset)}
                    className={cn(
                      'rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer',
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
          ) : (
            <span className="font-mono text-[11px] text-muted">
              Paste your resume bullets and target JD to compute live gap signals.
            </span>
          )}

          {/* Seniority / Calibration Bar Selector */}
          <div
            className="inline-flex items-center rounded-[4px] border border-hairline-strong bg-paper p-0.5"
            role="group"
            aria-label="Target seniority bar"
          >
            {SENIORITY_OPTIONS.map((option) => {
              const active = seniority === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeniority(option.value)}
                  className={cn(
                    'rounded-[2px] px-2 py-0.5 font-mono text-[10px] transition-colors cursor-pointer',
                    active
                      ? 'bg-accent-soft text-terracotta font-semibold'
                      : 'text-subtle hover:text-ink'
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Custom Resume + JD Snippets */}
        {inputMode === 'custom' ? (
          <div className="space-y-2.5 pt-1 border-t border-hairline">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="hero-custom-role" className="sr-only">
                Target Role Title
              </label>
              <input
                id="hero-custom-role"
                type="text"
                value={customRoleTitle}
                onChange={(e) => setCustomRoleTitle(e.target.value)}
                placeholder="Target role title (e.g., Staff Backend Engineer)"
                className="flex-1 min-w-[200px] rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1.5 text-xs text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleAnalyzeCustomMatch()}
                  disabled={isAnalyzingMatch || !customResumeText.trim() || !customJdText.trim()}
                >
                  <SlidersHorizontal className="h-3 w-3 text-terracotta" aria-hidden="true" />
                  <span>{isAnalyzingMatch ? 'Analyzing...' : 'Analyze match'}</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleStartFullRound()}
                  disabled={isStartingSession || !customResumeText.trim() || !customJdText.trim()}
                >
                  <span>{isStartingSession ? 'Starting...' : 'Start 3-question round'}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="hero-custom-resume"
                  className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  Resume Bullets
                </label>
                <textarea
                  id="hero-custom-resume"
                  rows={3}
                  value={customResumeText}
                  onChange={(e) => setCustomResumeText(e.target.value)}
                  placeholder="Paste 2-4 resume bullets with metrics..."
                  className="w-full rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1.5 text-xs leading-relaxed text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="hero-custom-jd"
                  className="block font-mono text-[10px] uppercase tracking-wider text-subtle"
                >
                  Target JD Requirements
                </label>
                <textarea
                  id="hero-custom-jd"
                  rows={3}
                  value={customJdText}
                  onChange={(e) => setCustomJdText(e.target.value)}
                  placeholder="Paste 2-4 key job requirements..."
                  className="w-full rounded-[4px] border border-hairline-strong bg-paper px-2.5 py-1.5 text-xs leading-relaxed text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Band 2: Extracted Resume-vs-JD Gap Signal & Tailored Q1 */}
      <div className="bg-paper px-4 py-3.5 sm:px-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-terracotta font-medium">
            Extracted Resume vs. JD Gap
          </span>
          {gapMatrix ? (
            <span className="font-mono text-[11px] tabular-nums text-subtle">
              {gapMatrix.matchCoveragePercent}% JD match · {gapMatrix.matchedCount} matched ·{' '}
              {gapMatrix.missingCount} gap{gapMatrix.missingCount === 1 ? '' : 's'}
            </span>
          ) : null}
        </div>

        {highlightedGap ? (
          <div className="border-l-2 border-l-crimson bg-surface px-3 py-2 text-xs space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-1.5">
              <span className="font-semibold text-ink">{highlightedGap.skillOrTheme}</span>
              <span
                className={cn(
                  'font-mono text-[10px] uppercase tracking-wider font-medium',
                  highlightedGap.category === 'missing-jd-requirement'
                    ? 'text-crimson'
                    : highlightedGap.category === 'under-leveraged-resume'
                      ? 'text-amber'
                      : 'text-forest'
                )}
              >
                {highlightedGap.category === 'missing-jd-requirement'
                  ? 'Missing JD Proof'
                  : highlightedGap.category === 'under-leveraged-resume'
                    ? 'Under-Leveraged Bullet'
                    : 'Matched Evidence'}
              </span>
            </div>
            <p className="text-muted leading-snug">
              <span className="font-mono text-[10px] uppercase text-subtle mr-1.5">JD:</span>
              {highlightedGap.jdRequirement}
            </p>
            {highlightedGap.resumeEvidence ? (
              <p className="text-muted leading-snug">
                <span className="font-mono text-[10px] uppercase text-forest mr-1.5">Resume:</span>
                {highlightedGap.resumeEvidence}
              </p>
            ) : null}
          </div>
        ) : null}

        {primaryQuestion ? (
          <p className="font-editorial text-[16px] leading-snug text-ink pt-0.5">
            &ldquo;{primaryQuestion.prompt}&rdquo;
          </p>
        ) : null}
      </div>

      {/* Band 3: Candidate Draft Composer & Sample Switcher */}
      <div className="bg-surface-raised px-4 py-3.5 sm:px-5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="hero-micro-answer"
            className="font-mono text-[10px] uppercase tracking-wider text-subtle"
          >
            Your Draft Response
          </label>
          {inputMode === 'preset' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleLoadSample('weak')}
                className={cn(
                  'rounded-[4px] border px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer',
                  activeSampleKind === 'weak'
                    ? 'border-crimson bg-crimson-soft text-crimson font-medium'
                    : 'border-hairline-strong bg-paper text-muted hover:text-ink'
                )}
              >
                Sample weak answer
              </button>
              <button
                type="button"
                onClick={() => handleLoadSample('strong')}
                className={cn(
                  'rounded-[4px] border px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer',
                  activeSampleKind === 'strong'
                    ? 'border-forest bg-forest-soft text-forest font-medium'
                    : 'border-hairline-strong bg-paper text-muted hover:text-ink'
                )}
              >
                Sample strong answer
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAnswerText('');
                setActiveSampleKind('custom');
                setIsStale(true);
              }}
              className="font-mono text-[11px] text-subtle hover:text-ink cursor-pointer"
            >
              Clear draft
            </button>
          )}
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
          placeholder="Type your response covering context, personal mechanics, trade-offs, and metrics..."
          className="w-full rounded-[4px] border border-hairline-strong bg-paper px-3 py-2 text-xs sm:text-[13px] leading-relaxed text-ink placeholder:text-subtle focus:border-terracotta focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] text-subtle">
            {isStale
              ? 'Draft edited. Run probe to sync score & citations.'
              : 'Citations synced to draft'}
          </span>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleRunProbeClick()}
            disabled={isProbing || !answerText.trim()}
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            <span>{isProbing ? 'Probing...' : 'Run adaptive probe'}</span>
          </Button>
        </div>
      </div>

      {/* Band 4: Live 4-Step Requirement Coverage Bar */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-hairline bg-surface"
        aria-label="Answer requirement coverage"
      >
        {coverageSteps.map((step, index) => (
          <div key={step.id} className="flex items-center justify-between gap-2 px-3.5 py-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={cn(
                  'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[2px] font-mono text-[10px]',
                  step.covered
                    ? 'bg-forest-soft text-forest'
                    : 'bg-paper text-subtle border border-hairline'
                )}
                aria-hidden="true"
              >
                {step.covered ? <Check className="h-2.5 w-2.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  'font-mono text-[11px] truncate',
                  step.covered ? 'text-ink font-medium' : 'text-subtle'
                )}
              >
                {step.label}
              </span>
            </div>
            <span
              className={cn(
                'font-mono text-[10px] uppercase',
                step.covered ? 'text-forest' : 'text-subtle'
              )}
            >
              {step.covered ? 'Hit' : 'Gap'}
            </span>
          </div>
        ))}
      </div>

      {/* Band 5: Live Adaptive Probe + Cited Tags + 5-Axis Bars + Footer CTAs */}
      {probeOutput ? (
        <div className="bg-paper divide-y divide-hairline">
          {/* Adaptive Follow-Up + Score + Hire Calibration */}
          <div className="px-4 py-3.5 sm:px-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-terracotta font-medium">
                <CornerDownRight className="h-3 w-3" aria-hidden="true" />
                Adaptive Follow-Up Triggered
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {hireCalibration ? (
                  <span
                    className={cn(
                      'inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-medium',
                      hireCalibration.tone === 'forest'
                        ? 'border-forest bg-forest-soft text-forest'
                        : hireCalibration.tone === 'amber'
                          ? 'border-amber bg-amber-soft text-amber'
                          : 'border-crimson bg-crimson-soft text-crimson'
                    )}
                  >
                    {hireCalibration.label}
                  </span>
                ) : null}
                <ScoreBadge score={probeOutput.rubric.overallScore} label="Score" />
              </div>
            </div>

            <div className="border-l-2 border-l-terracotta pl-3 space-y-1">
              <p className="font-mono text-[11px] text-subtle">
                Trigger: {probeOutput.followUp.triggerReason}
              </p>
              <p className="font-editorial text-[15px] leading-snug text-ink">
                &ldquo;{probeOutput.followUp.probeQuestion}&rdquo;
              </p>
            </div>
          </div>

          {/* Inline Cited TranscriptTag Badges */}
          {probeOutput.rubric.annotations.length > 0 ? (
            <div className="px-4 py-3.5 sm:px-5 space-y-2">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-subtle">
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
                <div className="border-l-2 border-l-terracotta bg-surface px-3 py-2 text-xs space-y-1">
                  <p className="font-editorial italic text-ink">
                    &ldquo;{activeAnnotation.excerpt}&rdquo;
                  </p>
                  <p className="text-muted leading-snug">{activeAnnotation.coachingNote}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Compact 5-Axis Hairline Score Summary */}
          <div className="px-4 py-3.5 sm:px-5 space-y-2">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-subtle">
              5-Axis Rubric Breakdown
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {probeOutput.rubric.axes.map((axis) => (
                <div key={axis.axisId} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-ink truncate pr-2">{axis.label}</span>
                    <span className="font-mono tabular-nums text-ink font-medium">
                      {axis.score}
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-[2px] bg-surface overflow-hidden">
                    <div
                      className={cn(
                        'h-full',
                        axis.score >= 80
                          ? 'bg-forest'
                          : axis.score >= 62
                            ? 'bg-amber'
                            : 'bg-crimson'
                      )}
                      style={{ width: `${axis.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Single-Row Footer CTAs */}
          <div className="flex flex-col gap-2 bg-surface px-4 py-3 sm:px-5 sm:flex-row">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() =>
                navigate(
                  inputMode === 'preset'
                    ? `/workbench?preset=${selectedPreset.id}`
                    : '/workbench'
                )
              }
            >
              <span>Open in Workbench</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="flex-1 whitespace-nowrap"
              onClick={() => void handleStartFullRound()}
              disabled={isStartingSession}
            >
              <span>
                {isStartingSession ? 'Starting session...' : 'Start 3-question round'}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
